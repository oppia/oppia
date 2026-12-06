# Copyright 2021 The Oppia Authors. All Rights Reserved.
#
# Licensed under the Apache License, Version 2.0 (the "License");
# you may not use this file except in compliance with the License.
# You may obtain a copy of the License at
#
#      http://www.apache.org/licenses/LICENSE-2.0
#
# Unless required by applicable law or agreed to in writing, software
# distributed under the License is distributed on an "AS-IS" BASIS,
# WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
# See the License for the specific language governing permissions and
# limitations under the License.

"""Controllers for the oppia root page."""

from __future__ import annotations

import os
import urllib.parse

from core import feconf
from core.constants import constants
from core.controllers import acl_decorators, base
from core.domain import feature_flag_services

from typing import Any, Dict, Optional

# The static pages are rendered by Angular once per language during the
# production build. The keys are the route paths and the values are the file
# name prefixes used by the renderer.
_PRERENDERED_STATIC_PAGES = {
    '/maintenance': 'maintenance',
    '/terms': 'terms',
}

_SUPPORTED_LANGUAGE_CODES = frozenset(
    language['id'] for language in constants.SUPPORTED_SITE_LANGUAGES
)


def get_prerendered_page_template(
    pathname: str, language_code: Optional[str]
) -> Optional[str]:
    """Returns the prerendered template for a static page, if one exists.

    Angular generates `prerendered/<page>.<language>.html` for every supported
    language. If the requested language has not been rendered (for example
    because the build only produced a subset), the English document is used as
    a fallback so the page still renders instead of dropping back to the plain
    application shell.

    Args:
        pathname: str. The request path, such as `/terms`.
        language_code: str or None. The requested site language code.

    Returns:
        str or None. The path of the prerendered template relative to the
        frontend templates directory, or None if no prerendered page matches.
    """
    filename_prefix = _PRERENDERED_STATIC_PAGES.get(pathname.rstrip('/'))
    if filename_prefix is None:
        return None

    requested_language = (
        language_code if language_code in _SUPPORTED_LANGUAGE_CODES else 'en'
    )
    candidate_languages = [requested_language]
    if requested_language != 'en':
        candidate_languages.append('en')

    for candidate_language in candidate_languages:
        relative_filepath = os.path.join(
            'prerendered',
            '%s.%s.html' % (filename_prefix, candidate_language),
        )
        if os.path.exists(
            os.path.join(feconf.FRONTEND_TEMPLATES_DIR, relative_filepath)
        ):
            return relative_filepath

    return None


class OppiaRootPage(base.BaseHandler[Dict[str, str], Dict[str, str]]):
    """Renders oppia root page (unified entry point) for all routes registered
    with angular router.
    """

    # Using type ignore[misc] here because untyped decorator makes function
    # "get" also untyped.
    # The '**kwargs' argument is needed because some routes pass keyword
    # arguments and even when we don't use them we need to allow them so that
    # there is no error in the callsite.
    @acl_decorators.open_access
    def get(self, **_kwargs: Dict[str, str]) -> None:
        """Handles GET requests."""
        url = self.request.uri

        # Feature flags are evaluated here so that they arrive with the initial
        # page load, instead of requiring a separate blocking request to the
        # feature flags evaluation handler during frontend bootstrap. This
        # removes an extra network round-trip and a redundant auth/user lookup.
        feature_flag_dict = (
            feature_flag_services.evaluate_all_feature_flag_configs(
                self.user_id
            )
        )
        # Here we use type Any because the values dict contains the feature
        # flag mapping, whose values are JSON-serializable but not a single
        # concrete type.
        render_values: Dict[str, Any] = {
            'OPPIA_FEATURE_FLAGS': feature_flag_dict,
        }

        if 'explore' in url or 'embed' in url:
            self.render_template(
                'oppia-root.mainpage.html',
                iframe_restriction=None,
                values=render_values,
            )
            return

        url_parts = urllib.parse.urlsplit(url)
        languages = urllib.parse.parse_qs(url_parts.query).get('lang')
        language_code = languages[0] if languages else None
        prerendered_template = get_prerendered_page_template(
            url_parts.path, language_code
        )
        if prerendered_template is not None:
            cookie_timestamp = self.request.cookies.get(
                'OPPIA_COOKIES_ACKNOWLEDGED', ''
            )
            try:
                cookies_acknowledged = (
                    int(cookie_timestamp)
                    > constants.COOKIE_POLICY_LAST_UPDATED_MSECS
                )
            except ValueError:
                cookies_acknowledged = False
            render_values['OPPIA_COOKIES_ACKNOWLEDGED'] = cookies_acknowledged
            self.render_template(
                prerendered_template,
                values=render_values,
            )
            return

        self.render_template(
            'oppia-root.mainpage.html',
            values=render_values,
        )
