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

"""Tests for the Android platform parameter registry."""

from __future__ import annotations

from core import feconf, utils
from core.domain import (
    android_platform_parameter_domain,
    android_platform_parameter_list,
    android_platform_parameter_registry,
    caching_services,
)
from core.tests import test_utils

parameter_domain = android_platform_parameter_domain
registry = android_platform_parameter_registry


class AndroidPlatformParameterRegistryTests(test_utils.GenericTestBase):
    """Tests for the Android platform parameter Registry."""

    def setUp(self) -> None:
        """Sets up test state."""
        super().setUp()
        self.original_parameter_registry = (
            registry.Registry.parameter_registry.copy()
        )
        registry.Registry.parameter_registry.clear()
        parameter_names = [
            parameter_name.value
            for parameter_name in (
                android_platform_parameter_list.ALL_ANDROID_PLATFORM_PARAMS_LIST
            )
        ]
        caching_services.delete_multi(
            caching_services.CACHE_NAMESPACE_ANDROID_PLATFORM_PARAMETER,
            None,
            parameter_names,
        )

    def tearDown(self) -> None:
        """Restores test state."""
        registry.Registry.parameter_registry = self.original_parameter_registry
        super().tearDown()

    def _create_parameter(
        self, name: str = 'automatically_update_topic'
    ) -> None:
        """Creates and registers a test parameter."""
        registry.Registry.init_platform_parameter_from_dict(
            {
                'name': name,
                'description': 'Test Android parameter',
                'data_type': 'string',
                'rules': [],
                'rule_schema_version': (
                    feconf.CURRENT_ANDROID_PLATFORM_PARAMETER_RULE_SCHEMA_VERSION
                ),
                'default_value': 'default',
            }
        )

    def test_get_unregistered_parameter_failure(self) -> None:
        """An unknown parameter name raises an exception."""
        with self.assertRaisesRegex(
            Exception, 'Android platform parameter not found'
        ):
            registry.Registry.get_platform_parameter(
                'unknown_android_parameter'
            )

    def test_default_fallback_and_caching(self) -> None:
        """A missing stored model uses the default and is cached."""
        self._create_parameter()
        parameter = registry.Registry.get_platform_parameter(
            'automatically_update_topic'
        )

        self.assertEqual(parameter.default_value, 'default')
        self.assertIsNotNone(
            registry.Registry.load_platform_parameter_from_memcache(
                'automatically_update_topic'
            )
        )
        cached_parameter = registry.Registry.get_platform_parameter(
            'automatically_update_topic'
        )
        self.assertEqual(cached_parameter.to_dict(), parameter.to_dict())

    def test_update_parameter(self) -> None:
        """Updating a parameter persists rules and invalidates its cache."""
        self._create_parameter()
        rules = [
            parameter_domain.AndroidPlatformParameterRule(
                [
                    parameter_domain.AndroidPlatformParameterFilter(
                        'app_version_flavour',
                        [['=', 'beta']],
                    )
                ],
                'updated',
            )
        ]

        registry.Registry.update_platform_parameter(
            'automatically_update_topic',
            feconf.SYSTEM_COMMITTER_ID,
            'Update test Android parameter',
            rules,
            'updated-default',
        )

        self.assertIsNone(
            registry.Registry.load_platform_parameter_from_memcache(
                'automatically_update_topic'
            )
        )
        parameter = registry.Registry.get_platform_parameter(
            'automatically_update_topic'
        )
        self.assertEqual(parameter.default_value, 'updated-default')
        self.assertEqual(
            parameter.rules[0].value_when_matched,
            'updated',
        )

    def test_update_parameter_with_mismatched_type_failure(self) -> None:
        """Updating with a mismatched rule type raises ValidationError."""
        self._create_parameter()

        with self.assertRaisesRegex(utils.ValidationError, 'Expected string'):
            registry.Registry.update_platform_parameter(
                'automatically_update_topic',
                feconf.SYSTEM_COMMITTER_ID,
                'Invalid update',
                [parameter_domain.AndroidPlatformParameterRule([], True)],
                'default',
            )
