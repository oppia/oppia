# coding: utf-8
#
# Copyright 2024 The Oppia Authors. All Rights Reserved.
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

"""Unit tests for web_platform_parameter_services.py."""

from __future__ import annotations

import enum

from core import feconf
from core.constants import constants
from core.domain import (
    caching_services,
    web_platform_parameter_domain,
    web_platform_parameter_list,
)
from core.domain import web_platform_parameter_registry as registry
from core.domain import web_platform_parameter_services as parameter_services
from core.tests import test_utils


class ParamName(enum.Enum):
    """Enum for parameter names."""

    PARAM_A = 'param_a'
    PARAM_B = 'param_b'
    PARAM_C = 'param_c'


ServerMode = web_platform_parameter_domain.ServerMode
FeatureStages = web_platform_parameter_domain.FeatureStages


class PlatformFeatureServiceTest(test_utils.GenericTestBase):
    """Test for the platform feature services."""

    def setUp(self) -> None:
        super().setUp()

        self.signup(self.OWNER_EMAIL, self.OWNER_USERNAME)
        self.user_id = self.get_user_id_from_email(self.OWNER_EMAIL)

        self.original_parameter_registry = (
            registry.Registry.parameter_registry.copy()
        )
        registry.Registry.parameter_registry.clear()

        # Parameter names that might be used in following tests.
        self.param_names = ['param_a', 'param_b', 'param_c']
        self.param_name_enums = [
            ParamName.PARAM_A,
            ParamName.PARAM_B,
            ParamName.PARAM_C,
        ]
        caching_services.delete_multi(
            caching_services.CACHE_NAMESPACE_PLATFORM_PARAMETER,
            None,
            self.param_names,
        )

        # Here we use MyPy ignore because we use dummy platform parameter
        # names for our tests and create_web_platform_parameter only accepts
        # platform parameter name of type web_platform_parameter_list.ParamName.
        self.param_a = registry.Registry.create_web_platform_parameter(
            ParamName.PARAM_A,  # type: ignore[arg-type]
            'Parameter named a',
            web_platform_parameter_domain.DataTypes.STRING,
        )
        # Here we use MyPy ignore because we use dummy platform parameter
        # names for our tests and create_web_platform_parameter only accepts
        # platform parameter name of type web_platform_parameter_list.ParamName.
        self.param_b = registry.Registry.create_web_platform_parameter(
            ParamName.PARAM_B,  # type: ignore[arg-type]
            'Parameter named b',
            web_platform_parameter_domain.DataTypes.BOOL,
        )
        # Here we use MyPy ignore because we use dummy platform parameter
        # names for our tests and create_web_platform_parameter only accepts
        # platform parameter name of type web_platform_parameter_list.ParamName.
        self.param_c = registry.Registry.create_web_platform_parameter(
            ParamName.PARAM_C,  # type: ignore[arg-type]
            'Parameter named c',
            web_platform_parameter_domain.DataTypes.NUMBER,
        )

        self.swap_all_platform_params_list = self.swap(
            web_platform_parameter_list,
            'ALL_PLATFORM_PARAMS_LIST',
            self.param_name_enums,
        )

    def tearDown(self) -> None:
        super().tearDown()
        registry.Registry.parameter_registry = self.original_parameter_registry

    def test_get_all_platform_parameters_dicts(self) -> None:
        expected_dicts = [
            self.param_a.to_dict(),
            self.param_b.to_dict(),
            self.param_c.to_dict(),
        ]
        with self.swap_all_platform_params_list:
            self.assertEqual(
                parameter_services.get_all_web_platform_parameters_dicts(),
                expected_dicts,
            )

    def test_get_platform_parameter_value(self) -> None:
        with self.swap_all_platform_params_list:
            self.assertEqual(
                parameter_services.get_web_platform_parameter_value(
                    self.param_b.name
                ),
                False,
            )

    def test_get_unknown_platform_param_value_results_in_error(self) -> None:
        with self.assertRaisesRegex(
            Exception, 'Unknown platform parameter: unknown_platform_param'
        ):
            with self.swap_all_platform_params_list:
                parameter_services.get_web_platform_parameter_value(
                    'unknown_platform_param'
                )

    def test_create_evaluation_context_for_client_returns_correct_context(
        self,
    ) -> None:
        with self.swap(constants, 'DEV_MODE', True):
            context = parameter_services.create_web_platform_parameter_evaluation_context_for_client(
                {
                    'platform_type': 'Android',
                    'app_version': '1.0.0',
                }
            )
            self.assertEqual(context.server_mode, FeatureStages.DEV)
            self.assertEqual(context.platform_type, 'Android')
            self.assertEqual(context.app_version, '1.0.0')

    def test_evaluation_context_for_app_version_works_as_expected(self) -> None:
        with self.swap_all_platform_params_list:
            self.assertFalse(
                parameter_services.get_web_platform_parameter_value(
                    self.param_c.name
                )
            )

            registry.Registry.update_web_platform_parameter(
                self.param_c.name,
                self.user_id,
                'edit rules',
                [
                    web_platform_parameter_domain.PlatformParameterRule.from_dict(
                        {
                            'filters': [
                                {
                                    'type': 'app_version',
                                    'conditions': [['>=', '3.3.1']],
                                }
                            ],
                            'value_when_matched': True,
                        }
                    )
                ],
                False,
            )

            with self.swap(constants, 'BRANCH_NAME', ''):
                self.assertTrue(
                    parameter_services.get_web_platform_parameter_value(
                        self.param_c.name
                    )
                )

            with self.swap(constants, 'BRANCH_NAME', 'release-3-3-1-hotfix-5'):
                self.assertTrue(
                    parameter_services.get_web_platform_parameter_value(
                        self.param_c.name
                    )
                )

            with self.swap(constants, 'BRANCH_NAME', 'release-3-3-1'):
                self.assertTrue(
                    parameter_services.get_web_platform_parameter_value(
                        self.param_c.name
                    )
                )

    def test_platform_parameter_schema_acc_to_data_type(self) -> None:
        with self.swap_all_platform_params_list:
            self.assertEqual(
                {'type': 'unicode'},
                parameter_services.get_web_platform_parameter_schema(
                    self.param_a.name
                ),
            )

            self.assertEqual(
                {'type': 'bool'},
                parameter_services.get_web_platform_parameter_schema(
                    self.param_b.name
                ),
            )

            self.assertEqual(
                {'type': 'float'},
                parameter_services.get_web_platform_parameter_schema(
                    self.param_c.name
                ),
            )

    def test_raise_exception_when_invalid_data_type_trying_to_get_schema(
        self,
    ) -> None:
        param_dict = {
            'name': 'param_name',
            'description': 'param description',
            'data_type': 'unknown',
            'rules': [],
            'rule_schema_version': (
                feconf.CURRENT_PLATFORM_PARAMETER_RULE_SCHEMA_VERSION
            ),
            'default_value': 'abc',
            'is_feature': False,
            'feature_stage': None,
        }
        # Here we use MyPy ignore because we want to create a platform parameter
        # with an invalid 'data_type' field to test that the exception
        # gets raised.
        parameter = web_platform_parameter_domain.PlatformParameter.from_dict(
            param_dict  # type: ignore[arg-type]
        )
        swap_get_platform_parameter = self.swap_to_always_return(
            registry.Registry, 'get_web_platform_parameter', parameter
        )

        with (
            swap_get_platform_parameter,
            self.assertRaisesRegex(
                Exception,
                (
                    'The param_name platform parameter has a data type of unknown '
                    'which is not valid. Please use one of these data types instead: '
                    'typing.Union\\[str, int, bool, float].'
                ),
            ),
        ):
            parameter_services.get_web_platform_parameter_schema(parameter.name)

    def test_create_client_context_returns_evaluation_context(self) -> None:
        context = parameter_services.create_web_platform_parameter_evaluation_context_for_client(
            {'platform_type': 'Web', 'app_version': '1.0.0'}
        )
        self.assertEqual(context.platform_type, 'Web')

    def test_server_context_uses_release_branch_version(self) -> None:
        with self.swap(constants, 'BRANCH_NAME', 'release-3-3-1'):
            # Calling protected method directly for unit testing.
            context = (
                parameter_services._create_web_platform_parameter_evaluation_context_for_server()  # pylint: disable=protected-access
            )
        self.assertEqual(context.app_version, '3.3.1')

    def test_server_context_uses_hotfix_branch_version(self) -> None:
        with self.swap(constants, 'BRANCH_NAME', 'release-3-3-1-hotfix-5'):
            # Calling protected method directly for unit testing.
            context = (
                parameter_services._create_web_platform_parameter_evaluation_context_for_server()  # pylint: disable=protected-access
            )
        self.assertEqual(context.app_version, '3.3.1-hotfix-5')

    def test_get_value_of_unknown_parameter_raises(self) -> None:
        with self.assertRaisesRegex(
            parameter_services.WebPlatformParameterNotFoundException,
            'Unknown platform parameter: nonexistent.',
        ):
            parameter_services.get_web_platform_parameter_value('nonexistent')

    def test_get_schema_with_unsupported_data_type_raises(self) -> None:
        param_name = web_platform_parameter_list.ParamName.DUMMY_PARAMETER.value
        with self.swap(parameter_services, 'DATA_TYPE_TO_SCHEMA_TYPE', {}):
            with self.assertRaisesRegex(Exception, 'which is not valid'):
                parameter_services.get_web_platform_parameter_schema(param_name)
