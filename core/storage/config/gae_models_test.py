# coding: utf-8
#
# Copyright 2018 The Oppia Authors. All Rights Reserved.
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

"""Tests for core.storage.config.gae_models."""

from __future__ import annotations

from core import feconf
from core.platform import models
from core.tests import test_utils

from typing import List

MYPY = False
if MYPY:  # pragma: no cover
    # These imports are only needed for type checking.
    from core.domain import (
        android_platform_parameter_domain,
        web_platform_parameter_domain,
    )
    from mypy_imports import base_models, config_models

(base_models, config_models) = models.Registry.import_models(
    [models.Names.BASE_MODEL, models.Names.CONFIG]
)


class PlatformParameterSnapshotContentModelTests(test_utils.GenericTestBase):

    def test_get_deletion_policy_is_not_applicable(self) -> None:
        self.assertEqual(
            config_models.PlatformParameterSnapshotContentModel.get_deletion_policy(),
            base_models.DELETION_POLICY.NOT_APPLICABLE,
        )


class WebPlatformParameterConfigSnapshotMetadataModelTests(
    test_utils.GenericTestBase
):
    """Tests for WebPlatformParameterConfigSnapshotMetadataModel."""

    def test_get_deletion_policy_is_locally_pseudonymize(self) -> None:
        self.assertEqual(
            config_models.WebPlatformParameterConfigSnapshotMetadataModel.get_deletion_policy(),
            base_models.DELETION_POLICY.LOCALLY_PSEUDONYMIZE,
        )

    def test_create_model(self) -> None:
        snapshot_model = config_models.WebPlatformParameterConfigSnapshotMetadataModel.create(
            'parameter_name-1',
            'committer_id',
            feconf.COMMIT_TYPE_CREATE,
            'initial commit',
            [],
        )

        self.assertIsInstance(
            snapshot_model,
            config_models.WebPlatformParameterConfigSnapshotMetadataModel,
        )
        self.assertEqual(snapshot_model.id, 'parameter_name-1')
        self.assertEqual(snapshot_model.committer_id, 'committer_id')
        self.assertEqual(snapshot_model.commit_message, 'initial commit')


class WebPlatformParameterConfigSnapshotContentModelTests(
    test_utils.GenericTestBase
):
    """Tests for WebPlatformParameterConfigSnapshotContentModel."""

    def test_get_deletion_policy_is_not_applicable(self) -> None:
        self.assertEqual(
            config_models.WebPlatformParameterConfigSnapshotContentModel.get_deletion_policy(),
            base_models.DELETION_POLICY.NOT_APPLICABLE,
        )

    def test_create_model(self) -> None:
        snapshot_content = (
            config_models.WebPlatformParameterConfigSnapshotContentModel.create(
                'parameter_name-1', {'default_value': False}
            )
        )

        self.assertIsInstance(
            snapshot_content,
            config_models.WebPlatformParameterConfigSnapshotContentModel,
        )
        self.assertEqual(snapshot_content.id, 'parameter_name-1')
        self.assertEqual(snapshot_content.content, {'default_value': False})


class PlatformParameterModelUnitTests(test_utils.GenericTestBase):
    """Test PlatformParameterModel class."""

    def test_get_deletion_policy_is_not_applicable(self) -> None:
        self.assertEqual(
            config_models.PlatformParameterModel.get_deletion_policy(),
            base_models.DELETION_POLICY.NOT_APPLICABLE,
        )

    def test_create_model(self) -> None:
        param_model = config_models.PlatformParameterModel.create(
            param_name='parameter_name',
            rule_dicts=[{'filters': [], 'value_when_matched': False}],
            rule_schema_version=(
                feconf.CURRENT_PLATFORM_PARAMETER_RULE_SCHEMA_VERSION
            ),
            default_value=False,
        )
        self.assertEqual(param_model.id, 'parameter_name')
        self.assertEqual(
            param_model.rule_schema_version,
            feconf.CURRENT_PLATFORM_PARAMETER_RULE_SCHEMA_VERSION,
        )
        self.assertEqual(
            param_model.rules, [{'filters': [], 'value_when_matched': False}]
        )
        self.assertEqual(param_model.default_value, False)

    def test_commit(self) -> None:
        parameter_name = 'parameter_name'
        rule_dicts: List[
            web_platform_parameter_domain.PlatformParameterRuleDict
        ] = [{'filters': [], 'value_when_matched': False}]

        param_model = config_models.PlatformParameterModel.create(
            param_name=parameter_name,
            rule_dicts=rule_dicts,
            rule_schema_version=(
                feconf.CURRENT_PLATFORM_PARAMETER_RULE_SCHEMA_VERSION
            ),
            default_value=False,
        )

        param_model.commit(feconf.SYSTEM_COMMITTER_ID, 'commit message', [])

        retrieved_model1 = config_models.PlatformParameterModel.get_version(
            parameter_name, 1
        )
        # Ruling out the possibility of None for mypy type checking.
        assert retrieved_model1 is not None

        self.assertEqual(retrieved_model1.rules, rule_dicts)

        new_rules: List[
            web_platform_parameter_domain.PlatformParameterRuleDict
        ] = [
            {
                'filters': [
                    {'type': 'app_version', 'conditions': [['>', '1.2.3']]}
                ],
                'value_when_matched': True,
            },
            {'filters': [], 'value_when_matched': False},
        ]

        retrieved_model1.rules = new_rules
        retrieved_model1.commit(
            feconf.SYSTEM_COMMITTER_ID, 'commit message', []
        )
        retrieved_model2 = config_models.PlatformParameterModel.get_version(
            parameter_name, 2
        )
        # Ruling out the possibility of None for mypy type checking.
        assert retrieved_model2 is not None

        self.assertEqual(retrieved_model2.rules, new_rules)

    def test_commit_is_persistent_in_storage(self) -> None:
        parameter_name = 'parameter_name'
        rule_dicts: List[
            web_platform_parameter_domain.PlatformParameterRuleDict
        ] = [{'filters': [], 'value_when_matched': False}]

        param_model = config_models.PlatformParameterModel.create(
            param_name=parameter_name,
            rule_dicts=rule_dicts,
            rule_schema_version=(
                feconf.CURRENT_PLATFORM_PARAMETER_RULE_SCHEMA_VERSION
            ),
            default_value=False,
        )

        param_model.commit(feconf.SYSTEM_COMMITTER_ID, 'commit message', [])

        retrieved_model1 = config_models.PlatformParameterModel.get_version(
            parameter_name, 1
        )
        # Ruling out the possibility of None for mypy type checking.
        assert retrieved_model1 is not None
        self.assertEqual(retrieved_model1.rules, rule_dicts)

    def test_commit_with_updated_rules(self) -> None:
        parameter_name = 'parameter_name'
        rule_dicts: List[
            web_platform_parameter_domain.PlatformParameterRuleDict
        ] = [{'filters': [], 'value_when_matched': False}]

        param_model = config_models.PlatformParameterModel.create(
            param_name=parameter_name,
            rule_dicts=rule_dicts,
            rule_schema_version=(
                feconf.CURRENT_PLATFORM_PARAMETER_RULE_SCHEMA_VERSION
            ),
            default_value=False,
        )
        param_model.commit(feconf.SYSTEM_COMMITTER_ID, 'commit message', [])

        new_rules: List[
            web_platform_parameter_domain.PlatformParameterRuleDict
        ] = [
            {
                'filters': [
                    {'type': 'app_version', 'conditions': [['>', '1.2.3']]}
                ],
                'value_when_matched': True,
            },
            {'filters': [], 'value_when_matched': False},
        ]

        param_model.rules = new_rules
        param_model.commit(feconf.SYSTEM_COMMITTER_ID, 'commit message', [])
        retrieved_model = config_models.PlatformParameterModel.get_version(
            parameter_name, 2
        )
        # Ruling out the possibility of None for mypy type checking.
        assert retrieved_model is not None

        self.assertEqual(retrieved_model.rules, new_rules)

    def test_get_model_association_to_user(self) -> None:
        self.assertEqual(
            config_models.PlatformParameterModel.get_model_association_to_user(),  # pylint: disable=line-too-long
            base_models.MODEL_ASSOCIATION_TO_USER.NOT_CORRESPONDING_TO_USER,
        )

    def test_get_export_policy(self) -> None:
        expected_export_policy_dict = {
            'created_on': base_models.EXPORT_POLICY.NOT_APPLICABLE,
            'last_updated': base_models.EXPORT_POLICY.NOT_APPLICABLE,
            'deleted': base_models.EXPORT_POLICY.NOT_APPLICABLE,
            'version': base_models.EXPORT_POLICY.NOT_APPLICABLE,
            'rules': base_models.EXPORT_POLICY.NOT_APPLICABLE,
            'rule_schema_version': base_models.EXPORT_POLICY.NOT_APPLICABLE,
            'default_value': base_models.EXPORT_POLICY.NOT_APPLICABLE,
        }
        self.assertEqual(
            config_models.PlatformParameterModel.get_export_policy(),
            expected_export_policy_dict,
        )


class WebPlatformParameterConfigModelUnitTests(test_utils.GenericTestBase):
    """Test WebPlatformParameterConfigModel class."""

    def test_model_extends_base_platform_parameter_config_model(self) -> None:
        self.assertTrue(
            issubclass(
                config_models.WebPlatformParameterConfigModel,
                base_models.BasePlatformParameterConfigModel,
            )
        )

    def test_get_deletion_policy_is_not_applicable(self) -> None:
        self.assertEqual(
            config_models.WebPlatformParameterConfigModel.get_deletion_policy(),
            base_models.DELETION_POLICY.NOT_APPLICABLE,
        )

    def test_get_model_association_to_user(self) -> None:
        self.assertEqual(
            config_models.WebPlatformParameterConfigModel.get_model_association_to_user(),
            base_models.MODEL_ASSOCIATION_TO_USER.NOT_CORRESPONDING_TO_USER,
        )

    def test_get_export_policy(self) -> None:
        self.assertEqual(
            config_models.WebPlatformParameterConfigModel.get_export_policy(),
            config_models.PlatformParameterModel.get_export_policy(),
        )

    def test_create_model_uses_distinct_storage_kind(self) -> None:
        param_model = config_models.WebPlatformParameterConfigModel.create(
            param_name='parameter_name',
            rule_dicts=[{'filters': [], 'value_when_matched': False}],
            rule_schema_version=(
                feconf.CURRENT_PLATFORM_PARAMETER_RULE_SCHEMA_VERSION
            ),
            default_value=False,
        )
        legacy_model = config_models.PlatformParameterModel.create(
            param_name='parameter_name',
            rule_dicts=[{'filters': [], 'value_when_matched': False}],
            rule_schema_version=(
                feconf.CURRENT_PLATFORM_PARAMETER_RULE_SCHEMA_VERSION
            ),
            default_value=False,
        )

        self.assertIsInstance(
            param_model, config_models.WebPlatformParameterConfigModel
        )
        self.assertNotEqual(param_model.key.kind(), legacy_model.key.kind())
        self.assertEqual(param_model.id, legacy_model.id)


class AndroidPlatformParameterConfigSnapshotContentModelTests(
    test_utils.GenericTestBase
):
    """Tests for Android platform parameter snapshot models."""

    def test_content_model_get_deletion_policy_is_not_applicable(self) -> None:
        snapshot_content_model = (
            config_models.AndroidPlatformParameterConfigSnapshotContentModel
        )
        self.assertEqual(
            snapshot_content_model.get_deletion_policy(),
            base_models.DELETION_POLICY.NOT_APPLICABLE,
        )

    def test_android_config_uses_android_snapshot_models(self) -> None:
        self.assertIs(
            config_models.AndroidPlatformParameterConfigModel.SNAPSHOT_METADATA_CLASS,
            config_models.AndroidPlatformParameterConfigSnapshotMetadataModel,
        )
        self.assertIs(
            config_models.AndroidPlatformParameterConfigModel.SNAPSHOT_CONTENT_CLASS,
            config_models.AndroidPlatformParameterConfigSnapshotContentModel,
        )


class AndroidPlatformParameterConfigModelTests(test_utils.GenericTestBase):
    """Tests for AndroidPlatformParameterConfigModel."""

    def test_policies(self) -> None:
        self.assertEqual(
            config_models.AndroidPlatformParameterConfigModel.get_deletion_policy(),
            base_models.DELETION_POLICY.NOT_APPLICABLE,
        )
        self.assertEqual(
            config_models.AndroidPlatformParameterConfigModel.get_model_association_to_user(),  # pylint: disable=line-too-long
            base_models.MODEL_ASSOCIATION_TO_USER.NOT_CORRESPONDING_TO_USER,
        )

    def test_create_model(self) -> None:
        model = config_models.AndroidPlatformParameterConfigModel.create(
            param_name='android_parameter',
            rule_dicts=[
                {
                    'filters': [
                        {
                            'type': 'app_min_version',
                            'conditions': [['=', '12.5']],
                        }
                    ],
                    'value_when_matched': True,
                }
            ],
            rule_schema_version=(
                feconf.CURRENT_PLATFORM_PARAMETER_RULE_SCHEMA_VERSION
            ),
            default_value=False,
        )

        self.assertEqual(model.id, 'android_parameter')
        self.assertEqual(model.rules[0]['value_when_matched'], True)
        self.assertEqual(
            model.rule_schema_version,
            feconf.CURRENT_PLATFORM_PARAMETER_RULE_SCHEMA_VERSION,
        )
        self.assertFalse(model.default_value)

    def test_commit_persists_android_config(self) -> None:
        rules: List[
            android_platform_parameter_domain.AndroidPlatformParameterRuleDict
        ] = [
            {
                'filters': [
                    {
                        'type': 'app_min_version',
                        'conditions': [['=', '12.5']],
                    }
                ],
                'value_when_matched': True,
            }
        ]
        model = config_models.AndroidPlatformParameterConfigModel.create(
            param_name='android_parameter',
            rule_dicts=rules,
            rule_schema_version=(
                feconf.CURRENT_PLATFORM_PARAMETER_RULE_SCHEMA_VERSION
            ),
            default_value=False,
        )

        model.commit(feconf.SYSTEM_COMMITTER_ID, 'commit message', [])

        retrieved_model = (
            config_models.AndroidPlatformParameterConfigModel.get_version(
                'android_parameter', 1
            )
        )
        assert retrieved_model is not None
        self.assertEqual(retrieved_model.rules, rules)
        self.assertFalse(retrieved_model.default_value)

        updated_rules: List[
            android_platform_parameter_domain.AndroidPlatformParameterRuleDict
        ] = [{'filters': [], 'value_when_matched': False}]
        retrieved_model.rules = updated_rules
        retrieved_model.default_value = True
        retrieved_model.commit(feconf.SYSTEM_COMMITTER_ID, 'updated config', [])

        retrieved_model_v1 = (
            config_models.AndroidPlatformParameterConfigModel.get_version(
                'android_parameter', 1
            )
        )
        retrieved_model_v2 = (
            config_models.AndroidPlatformParameterConfigModel.get_version(
                'android_parameter', 2
            )
        )
        assert retrieved_model_v1 is not None
        assert retrieved_model_v2 is not None
        self.assertEqual(retrieved_model_v1.rules, rules)
        self.assertFalse(retrieved_model_v1.default_value)
        self.assertEqual(retrieved_model_v2.rules, updated_rules)
        self.assertTrue(retrieved_model_v2.default_value)

    def test_commit_without_default_value_raises_exception(self) -> None:
        model = config_models.AndroidPlatformParameterConfigModel(
            id='android_parameter',
            rules=[],
            rule_schema_version=(
                feconf.CURRENT_PLATFORM_PARAMETER_RULE_SCHEMA_VERSION
            ),
        )

        with self.assertRaisesRegex(Exception, 'default_value'):
            model.commit(feconf.SYSTEM_COMMITTER_ID, 'missing default', [])

    def test_get_export_policy(self) -> None:
        self.assertEqual(
            config_models.AndroidPlatformParameterConfigModel.get_export_policy(),
            {
                'created_on': base_models.EXPORT_POLICY.NOT_APPLICABLE,
                'last_updated': base_models.EXPORT_POLICY.NOT_APPLICABLE,
                'deleted': base_models.EXPORT_POLICY.NOT_APPLICABLE,
                'version': base_models.EXPORT_POLICY.NOT_APPLICABLE,
                'rules': base_models.EXPORT_POLICY.NOT_APPLICABLE,
                'rule_schema_version': (
                    base_models.EXPORT_POLICY.NOT_APPLICABLE
                ),
                'default_value': base_models.EXPORT_POLICY.NOT_APPLICABLE,
            },
        )


class FeatureFlagConfigModelUnitTests(test_utils.GenericTestBase):
    """Test FeatureFlagConfigModel class."""

    def test_get_deletion_policy_is_not_applicable(self) -> None:
        self.assertEqual(
            config_models.FeatureFlagConfigModel.get_deletion_policy(),
            base_models.DELETION_POLICY.NOT_APPLICABLE,
        )

    def test_create_model(self) -> None:
        feature_model = config_models.FeatureFlagConfigModel.create(
            feature_flag_name='feature_name',
            force_enable_for_all_users=False,
            rollout_percentage=50,
            user_group_ids=['User Group 1', 'User Group 2'],
        )
        self.assertEqual(feature_model.id, 'feature_name')
        self.assertEqual(feature_model.rollout_percentage, 50)
        self.assertEqual(
            feature_model.user_group_ids, ['User Group 1', 'User Group 2']
        )
        self.assertEqual(feature_model.force_enable_for_all_users, False)

    def test_get_model_association_to_user(self) -> None:
        self.assertEqual(
            config_models.FeatureFlagConfigModel.get_model_association_to_user(),  # pylint: disable=line-too-long
            base_models.MODEL_ASSOCIATION_TO_USER.NOT_CORRESPONDING_TO_USER,
        )

    def test_get_export_policy(self) -> None:
        expected_export_policy_dict = {
            'created_on': base_models.EXPORT_POLICY.NOT_APPLICABLE,
            'last_updated': base_models.EXPORT_POLICY.NOT_APPLICABLE,
            'deleted': base_models.EXPORT_POLICY.NOT_APPLICABLE,
            'force_enable_for_all_users': (
                base_models.EXPORT_POLICY.NOT_APPLICABLE
            ),
            'rollout_percentage': base_models.EXPORT_POLICY.NOT_APPLICABLE,
            'user_group_ids': base_models.EXPORT_POLICY.NOT_APPLICABLE,
        }
        self.assertEqual(
            config_models.FeatureFlagConfigModel.get_export_policy(),
            expected_export_policy_dict,
        )


class AndroidFeatureFlagConfigModelUnitTests(test_utils.GenericTestBase):
    """Test AndroidFeatureFlagConfigModel class."""

    def test_get_deletion_policy_is_not_applicable(self) -> None:
        self.assertEqual(
            config_models.AndroidFeatureFlagConfigModel.get_deletion_policy(),
            base_models.DELETION_POLICY.NOT_APPLICABLE,
        )

    def test_create_model(self) -> None:
        model = config_models.AndroidFeatureFlagConfigModel.create(
            android_feature_flag_name='android_feature',
            state='enabled',
            min_app_version='10',
            max_app_version='20',
            rollout_percentage=50,
        )
        self.assertEqual(model.id, 'android_feature')
        self.assertEqual(model.state, 'enabled')
        self.assertEqual(model.min_app_version, '10')
        self.assertEqual(model.max_app_version, '20')
        self.assertEqual(model.rollout_percentage, 50)

    def test_get_model_association_to_user(self) -> None:
        self.assertEqual(
            config_models.AndroidFeatureFlagConfigModel.get_model_association_to_user(),  # pylint: disable=line-too-long
            base_models.MODEL_ASSOCIATION_TO_USER.NOT_CORRESPONDING_TO_USER,
        )

    def test_get_export_policy(self) -> None:
        self.assertEqual(
            config_models.AndroidFeatureFlagConfigModel.get_export_policy(),
            {
                'created_on': base_models.EXPORT_POLICY.NOT_APPLICABLE,
                'last_updated': base_models.EXPORT_POLICY.NOT_APPLICABLE,
                'deleted': base_models.EXPORT_POLICY.NOT_APPLICABLE,
                'state': base_models.EXPORT_POLICY.NOT_APPLICABLE,
                'min_app_version': base_models.EXPORT_POLICY.NOT_APPLICABLE,
                'max_app_version': base_models.EXPORT_POLICY.NOT_APPLICABLE,
                'rollout_percentage': base_models.EXPORT_POLICY.NOT_APPLICABLE,
            },
        )
