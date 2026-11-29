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

"""Unit tests for core.domain.static_asset_services."""

from __future__ import annotations

from core.constants import constants
from core.domain import platform_parameter_list, static_asset_services
from core.platform import models
from core.tests import test_utils

from typing import TYPE_CHECKING

if TYPE_CHECKING:  # pragma: no cover
    from mypy_imports import app_identity_services

app_identity_services = models.Registry.import_app_identity_services()


class GetStaticAssetUrlTests(test_utils.GenericTestBase):
    """Unit tests for get_static_asset_url."""

    def test_function_returns_correct_url_for_emulator_mode(self) -> None:
        with self.swap(constants, 'EMULATOR_MODE', True):
            self.assertEqual(
                static_asset_services.get_static_asset_url('robots.txt'),
                'http://localhost:8181/assetsstatic/robots.txt',
            )

    @test_utils.set_platform_parameters(
        [
            (
                platform_parameter_list.ParamName.OPPIA_SITE_URL_FOR_EMAILS,
                'test-url',
            ),
        ]
    )
    def test_function_returns_correct_url_for_non_emulator_mode(self) -> None:
        with self.swap(constants, 'EMULATOR_MODE', False):
            with self.swap(
                app_identity_services,
                'get_application_id',
                lambda: 'project-id',
            ):
                self.assertEqual(
                    static_asset_services.get_static_asset_url(
                        'test/image.png'
                    ),
                    'https://storage.googleapis.com/project-id-static/'
                    'test/image.png',
                )
