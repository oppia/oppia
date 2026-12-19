# coding: utf-8
#
# Copyright 2026 The Oppia Authors. All Rights Reserved.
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

"""Services for resolving static asset URLs."""

from __future__ import annotations

import logging

from core.constants import constants
from core.domain import platform_parameter_list, platform_parameter_services
from core.platform import models

from typing import TYPE_CHECKING

if TYPE_CHECKING:  # pragma: no cover
    from mypy_imports import app_identity_services

app_identity_services = models.Registry.import_app_identity_services()


def get_static_asset_url(filepath: str) -> str:
    """Returns the URL for the static assets that differ between
    deployment.

    Args:
        filepath: str. The filepath to the file for which the URL
            should be returned.

    Returns:
        str. The URL of the file.
    """
    # TODO(release-scripts#137): Remove once site URL is verified on all
    # servers.
    oppia_site_url = platform_parameter_services.get_platform_parameter_value(
        platform_parameter_list.ParamName.OPPIA_SITE_URL_FOR_EMAILS.value
    )
    logging.info(
        'Logging OPPIA_SITE_URL_FOR_EMAILS for debugging: %s' % oppia_site_url
    )
    if constants.EMULATOR_MODE:
        # By using assetsstatic the app returns the requested
        # files in assets folder by that it bypasses
        # the handlers that call this method, thus preventing
        # loop.
        return 'http://localhost:8181/assetsstatic/%s' % (filepath)
    return 'https://storage.googleapis.com/%s-static/%s' % (
        app_identity_services.get_application_id(),
        filepath,
    )
