# Copyright 2014 The Oppia Authors. All Rights Reserved.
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

"""Controllers for Oppia resources (templates, images)."""

from __future__ import annotations

import io
import logging
import re
import urllib

from core import feconf
from core.constants import constants
from core.controllers import acl_decorators, base
from core.domain import (
    fs_services,
    platform_parameter_domain,
    platform_parameter_list,
    platform_parameter_services,
    value_generators_domain,
)
from core.domain import platform_parameter_registry as registry

from typing import Dict, Final, Optional, Tuple, TypedDict

_BYTE_RANGE_UNIT_PATTERN: Final = r'bytes='
_EXPLICIT_BYTE_RANGE_PATTERN: Final = r'(?P<start>[0-9]+)-(?P<end>[0-9]*)'
_SUFFIX_BYTE_RANGE_PATTERN: Final = r'-(?P<suffix>[0-9]+)'
_BYTE_RANGE_HEADER_REGEX: Final = re.compile(
    r'%s(?:%s|%s)'
    % (
        _BYTE_RANGE_UNIT_PATTERN,
        _EXPLICIT_BYTE_RANGE_PATTERN,
        _SUFFIX_BYTE_RANGE_PATTERN,
    ),
    re.IGNORECASE,
)


class ValueGeneratorHandler(base.BaseHandler[Dict[str, str], Dict[str, str]]):
    """Retrieves the HTML template for a value generator editor."""

    GET_HANDLER_ERROR_RETURN_TYPE = feconf.HANDLER_TYPE_JSON
    URL_PATH_ARGS_SCHEMAS = {
        'generator_id': {
            'schema': {
                'type': 'basestring',
                'choices': ['Copier', 'RandomSelector'],
            }
        }
    }
    HANDLER_ARGS_SCHEMAS: Dict[str, Dict[str, str]] = {'GET': {}}

    @acl_decorators.open_access
    def get(self, generator_id: str) -> None:
        """Handles GET requests."""
        self.response.write(
            value_generators_domain.Registry.get_generator_class_by_id(
                generator_id
            ).get_html_template()
        )


class AssetDevHandler(base.BaseHandler[Dict[str, str], Dict[str, str]]):
    """Handles image and audio retrievals (only in dev -- in production,
    image and audio files are served from GCS).
    """

    _SUPPORTED_TYPES = ['image', 'audio', 'thumbnail']
    _SUPPORTED_PAGE_CONTEXTS = [
        feconf.ENTITY_TYPE_EXPLORATION,
        feconf.ENTITY_TYPE_SKILL,
        feconf.ENTITY_TYPE_BLOG_POST,
        feconf.ENTITY_TYPE_TOPIC,
        feconf.ENTITY_TYPE_STORY,
        feconf.ENTITY_TYPE_QUESTION,
        feconf.IMAGE_CONTEXT_QUESTION_SUGGESTIONS,
        feconf.IMAGE_CONTEXT_EXPLORATION_SUGGESTIONS,
        feconf.ENTITY_TYPE_CLASSROOM,
        feconf.ENTITY_TYPE_FEEDBACK,
    ]

    GET_HANDLER_ERROR_RETURN_TYPE = feconf.HANDLER_TYPE_JSON
    URL_PATH_ARGS_SCHEMAS = {
        'page_context': {
            'schema': {
                'type': 'basestring',
                'choices': _SUPPORTED_PAGE_CONTEXTS,
            }
        },
        'page_identifier': {'schema': {'type': 'basestring'}},
        'asset_type': {
            'schema': {'type': 'basestring', 'choices': _SUPPORTED_TYPES}
        },
        'encoded_filename': {
            'schema': {
                'type': 'basestring',
                'validators': [
                    {'id': 'is_regex_matched', 'regex_pattern': r'[-\w]+[.]\w+'}
                ],
            }
        },
    }
    HANDLER_ARGS_SCHEMAS: Dict[str, Dict[str, str]] = {'GET': {}}

    @acl_decorators.open_access
    def get(
        self,
        page_context: str,
        page_identifier: str,
        asset_type: str,
        encoded_filename: str,
    ) -> None:
        """Returns an asset file.

        Args:
            page_context: str. The context of the page where the asset is
                required.
            page_identifier: str. The unique identifier for the particular
                context. Valid page_context: page_identifier pairs:
                exploration: exp_id
                story: story_id
                topic: topic_id
                skill: skill_id
                subtopic: topic_name of the topic that it is part of.
            asset_type: str. Type of the asset, either image or audio.
            encoded_filename: str. The asset filename. This
                string is encoded in the frontend using encodeURIComponent().

        Raises:
            NotFoundException. The page cannot be found.
            Exception. File not found.
        """
        if not constants.EMULATOR_MODE:
            raise self.NotFoundException

        try:
            filename = urllib.parse.unquote(encoded_filename)
            file_format = filename[(filename.rfind('.') + 1) :]

            # If the following is not cast to str, an error occurs in the wsgi
            # library because unicode gets used.
            content_type = (
                'image/svg+xml'
                if file_format == 'svg'
                else '%s/%s' % (asset_type, file_format)
            )
            self.response.headers['Content-Type'] = content_type

            fs = fs_services.GcsFileSystem(page_context, page_identifier)
            raw = fs.get('%s/%s' % (asset_type, filename))
        except Exception as e:
            logging.exception('File not found: %s. %s' % (encoded_filename, e))
            raise self.NotFoundException

        self.response.cache_control.no_cache = None
        self.response.cache_control.public = True
        self.response.cache_control.max_age = 600
        self.response.headers['Accept-Ranges'] = 'bytes'

        range_header = self.request.headers.get('Range')
        if not range_header or not range_header.strip():
            self.response.body_file = io.BytesIO(raw)
            return

        file_size = len(raw)
        byte_range = self._parse_byte_range(range_header, file_size)
        if byte_range is None:
            self.response.status = 416
            self.response.headers['Content-Range'] = 'bytes */%d' % file_size
            return

        start, end = byte_range
        self.response.status = 206
        self.response.headers['Content-Range'] = 'bytes %d-%d/%d' % (
            start,
            end,
            file_size,
        )
        self.response.headers['Content-Length'] = str(end - start + 1)
        self.response.body_file = io.BytesIO(raw[start : end + 1])

    @staticmethod
    def _parse_byte_range(
        range_header: str, file_size: int
    ) -> Optional[Tuple[int, int]]:
        """Parses and validates a single HTTP Range header against file_size.

        Args:
            range_header: str. The raw HTTP Range header value.
            file_size: int. Total size of the asset in bytes.

        Returns:
            tuple(int, int)|None. Inclusive (start, end) byte indices if valid
            and satisfiable, or None otherwise.
        """
        match = _BYTE_RANGE_HEADER_REGEX.fullmatch(range_header.strip())
        if not match or file_size == 0:
            return None

        def parse_bounded_number(value: str) -> int:
            # Values beyond the asset size have the same range semantics as
            # the asset size itself. Avoid converting arbitrarily long digits.
            normalized = value.lstrip('0') or '0'
            size_str = str(file_size)
            if len(normalized) > len(size_str):
                return file_size
            return min(int(normalized), file_size)

        suffix_str = match.group('suffix')
        if suffix_str is not None:
            # Suffix range (bytes=-N): serve the last N bytes.
            suffix_len = parse_bounded_number(suffix_str)
            if suffix_len == 0:
                return None
            return max(0, file_size - suffix_len), file_size - 1

        # Explicit or open-ended range (bytes=start-end or bytes=start-).
        start = parse_bounded_number(match.group('start'))
        end_str = match.group('end')
        end = (
            min(parse_bounded_number(end_str), file_size - 1)
            if end_str
            else file_size - 1
        )
        if start >= file_size or start > end:
            return None
        return start, end


class PromoBarHandlerNormalizedPayloadDict(TypedDict):
    """Dict representation of PromoBarHandler's
    normalized_payload dictionary.
    """

    promo_bar_enabled: bool
    promo_bar_message: str


class PromoBarHandler(
    base.BaseHandler[PromoBarHandlerNormalizedPayloadDict, Dict[str, str]]
):
    """Handler for the promo-bar."""

    URL_PATH_ARGS_SCHEMAS: Dict[str, str] = {}
    HANDLER_ARGS_SCHEMAS = {
        'GET': {},
        'PUT': {
            'promo_bar_enabled': {
                'schema': {'type': 'bool'},
            },
            'promo_bar_message': {'schema': {'type': 'basestring'}},
        },
    }

    GET_HANDLER_ERROR_RETURN_TYPE = feconf.HANDLER_TYPE_JSON
    # This prevents partially logged in user from being logged out
    # during user registration.
    REDIRECT_UNFINISHED_SIGNUPS = False

    @acl_decorators.open_access
    def get(self) -> None:
        """Retrieves the configuration values for a promotional bar."""
        self.render_json(
            {
                'promo_bar_enabled': (
                    platform_parameter_services.get_platform_parameter_value(
                        'promo_bar_enabled'
                    )
                ),
                'promo_bar_message': (
                    platform_parameter_services.get_platform_parameter_value(
                        'promo_bar_message'
                    )
                ),
            }
        )

    @acl_decorators.can_access_release_coordinator_page
    def put(self) -> None:
        """Updates the configuration values for a promotional bar."""
        assert self.user_id is not None
        assert self.normalized_payload is not None
        promo_bar_enabled_value = self.normalized_payload['promo_bar_enabled']
        promo_bar_message_value = self.normalized_payload['promo_bar_message']

        logging.info(
            '[RELEASE COORDINATOR] %s saved promo-bar config property values: '
            '%s' % (self.user_id, promo_bar_message_value)
        )

        rules_for_promo_bar_enabled_value = [
            platform_parameter_domain.PlatformParameterRule.from_dict(
                {'filters': [], 'value_when_matched': promo_bar_enabled_value}
            )
        ]
        rules_for_promo_bar_message_value = [
            platform_parameter_domain.PlatformParameterRule.from_dict(
                {'filters': [], 'value_when_matched': promo_bar_message_value}
            )
        ]

        promo_bar_enabled_parameter = registry.Registry.get_platform_parameter(
            platform_parameter_list.ParamName.PROMO_BAR_ENABLED.value
        )

        promo_bar_message_parameter = registry.Registry.get_platform_parameter(
            platform_parameter_list.ParamName.PROMO_BAR_MESSAGE.value
        )

        registry.Registry.update_platform_parameter(
            'promo_bar_enabled',
            self.user_id,
            'Update promo_bar_enabled property from release coordinator page.',
            rules_for_promo_bar_enabled_value,
            promo_bar_enabled_parameter.default_value,
        )

        registry.Registry.update_platform_parameter(
            'promo_bar_message',
            self.user_id,
            'Update promo_bar_message property from release coordinator page.',
            rules_for_promo_bar_message_value,
            promo_bar_message_parameter.default_value,
        )

        self.render_json({})


class FaviconHandler(base.BaseHandler[Dict[str, str], Dict[str, str]]):
    """Handles favicon image redirection·"""

    GET_HANDLER_ERROR_RETURN_TYPE = feconf.HANDLER_TYPE_JSON
    URL_PATH_ARGS_SCHEMAS: Dict[str, str] = {}
    HANDLER_ARGS_SCHEMAS: Dict[str, Dict[str, str]] = {'GET': {}}

    @acl_decorators.open_access
    def get(self) -> None:
        """Redirects to correct favicon for particular deployment."""
        self.redirect(fs_services.get_static_asset_url('favicon.ico'))


class RobotsTxtHandler(base.BaseHandler[Dict[str, str], Dict[str, str]]):
    """Handles robots.txt redirection·"""

    GET_HANDLER_ERROR_RETURN_TYPE = feconf.HANDLER_TYPE_JSON
    URL_PATH_ARGS_SCHEMAS: Dict[str, str] = {}
    HANDLER_ARGS_SCHEMAS: Dict[str, Dict[str, str]] = {'GET': {}}

    @acl_decorators.open_access
    def get(self) -> None:
        """Redirects to correct robots.txt for particular deployment."""
        self.redirect(fs_services.get_static_asset_url('robots.txt'))


class CopyrightImagesHandler(base.BaseHandler[Dict[str, str], Dict[str, str]]):
    """Handles copyrighted images redirection·"""

    GET_HANDLER_ERROR_RETURN_TYPE = feconf.HANDLER_TYPE_JSON
    URL_PATH_ARGS_SCHEMAS = {
        'folder': {'schema': {'type': 'basestring'}},
        'filename': {'schema': {'type': 'basestring'}},
    }
    HANDLER_ARGS_SCHEMAS: Dict[str, Dict[str, str]] = {'GET': {}}

    @acl_decorators.open_access
    def get(self, folder: str, filename: str) -> None:
        """Redirects to correct copyrighted image for particular deployment.

        Args:
            folder: str. The folder in which the image is.
            filename: str. The filename of the image.
        """
        self.redirect(
            fs_services.get_static_asset_url(
                'copyrighted-images/%s/%s' % (folder, filename)
            )
        )
