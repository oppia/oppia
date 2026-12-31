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

"""Tests for web_platform_parameter_config_migration_jobs."""

from __future__ import annotations

from core import feconf
from core.jobs import job_test_utils
from core.jobs.batch_jobs import web_platform_parameter_config_migration_jobs
from core.jobs.types import job_run_result
from core.storage.config import gae_models as config_models

from typing import Type


class MigrateWebPlatformParameterConfigJobTests(job_test_utils.JobTestBase):
    """Tests for MigrateWebPlatformParameterConfigJob."""

    JOB_CLASS: Type[
        web_platform_parameter_config_migration_jobs.MigrateWebPlatformParameterConfigJob
    ] = web_platform_parameter_config_migration_jobs.MigrateWebPlatformParameterConfigJob

    def test_empty_storage(self) -> None:
        self.assert_job_output_is_empty()

    def test_migrates_legacy_model(self) -> None:
        legacy_model = config_models.PlatformParameterModel.create(
            param_name='parameter_name',
            rule_dicts=[{'filters': [], 'value_when_matched': False}],
            rule_schema_version=1,
            default_value=False,
        )
        legacy_model.update_timestamps()
        self.put_multi([legacy_model])

        self.assert_job_output_is(
            [
                job_run_result.JobRunResult.as_stdout(
                    'PROCESSED WEB PLATFORM PARAMETER CONFIG MODEL COUNT: 1.'
                ),
                job_run_result.JobRunResult.as_stdout(
                    'PROCESSED WEB PLATFORM PARAMETER CONFIG MODEL: '
                    'parameter_name.'
                ),
            ]
        )

        migrated_model = config_models.WebPlatformParameterConfigModel.get(
            'parameter_name'
        )
        self.assertIsNotNone(migrated_model)
        self.assertEqual(migrated_model.version, legacy_model.version)
        self.assertEqual(migrated_model.created_on, legacy_model.created_on)
        self.assertEqual(migrated_model.last_updated, legacy_model.last_updated)
        self.assertEqual(
            migrated_model.rules,
            [{'filters': [], 'value_when_matched': False}],
        )
        self.assertEqual(migrated_model.rule_schema_version, 1)
        self.assertFalse(migrated_model.default_value)
        self.assertIsNotNone(
            config_models.PlatformParameterModel.get('parameter_name')
        )

    def test_does_not_overwrite_existing_web_config(self) -> None:
        parameter_name = 'existing_parameter_name'
        legacy_model = config_models.PlatformParameterModel.create(
            param_name=parameter_name,
            rule_dicts=[{'filters': [], 'value_when_matched': False}],
            rule_schema_version=1,
            default_value=False,
        )
        legacy_model.update_timestamps()
        web_model = config_models.WebPlatformParameterConfigModel.create(
            param_name=parameter_name,
            rule_dicts=[{'filters': [], 'value_when_matched': True}],
            rule_schema_version=1,
            default_value=True,
        )
        web_model.update_timestamps()
        self.put_multi([legacy_model, web_model])

        self.assert_job_output_is(
            [
                job_run_result.JobRunResult.as_stdout(
                    'PROCESSED WEB PLATFORM PARAMETER CONFIG MODEL COUNT: 1.'
                ),
                job_run_result.JobRunResult.as_stdout(
                    'PROCESSED WEB PLATFORM PARAMETER CONFIG MODEL: '
                    '%s.' % parameter_name
                ),
            ]
        )

        migrated_model = config_models.WebPlatformParameterConfigModel.get(
            parameter_name
        )
        self.assertTrue(migrated_model.default_value)
        self.assertEqual(
            migrated_model.rules,
            [{'filters': [], 'value_when_matched': True}],
        )

    def test_migrates_legacy_version_history(self) -> None:
        legacy_model = config_models.PlatformParameterModel.create(
            param_name='parameter_name',
            rule_dicts=[{'filters': [], 'value_when_matched': False}],
            rule_schema_version=1,
            default_value=False,
        )
        legacy_model.commit('committer_id', 'initial', [])
        legacy_model.rules = [{'filters': [], 'value_when_matched': True}]
        legacy_model.commit('committer_id', 'update', [])

        snapshot_migration_job = web_platform_parameter_config_migration_jobs.MigrateWebPlatformParameterConfigSnapshotModelsJob(
            self.pipeline
        )
        snapshot_migration_job.run()

        self.assert_job_output_is(
            [
                job_run_result.JobRunResult.as_stdout(
                    'PROCESSED WEB PLATFORM PARAMETER CONFIG MODEL COUNT: 1.'
                ),
                job_run_result.JobRunResult.as_stdout(
                    'PROCESSED WEB PLATFORM PARAMETER CONFIG MODEL: '
                    'parameter_name.'
                ),
            ]
        )

        migrated_model = config_models.WebPlatformParameterConfigModel.get(
            'parameter_name'
        )
        self.assertIsNotNone(migrated_model)
        self.assertEqual(migrated_model.version, legacy_model.version)
        first_version = (
            config_models.WebPlatformParameterConfigModel.get_version(
                'parameter_name', 1
            )
        )
        self.assertIsNotNone(first_version)
        self.assertEqual(
            first_version.rules,
            [{'filters': [], 'value_when_matched': False}],
        )


class AuditMigrateWebPlatformParameterConfigJobTests(
    job_test_utils.JobTestBase
):
    """Tests for AuditMigrateWebPlatformParameterConfigJob."""

    JOB_CLASS: Type[
        web_platform_parameter_config_migration_jobs.AuditMigrateWebPlatformParameterConfigJob
    ] = web_platform_parameter_config_migration_jobs.AuditMigrateWebPlatformParameterConfigJob

    def test_audit_job_does_not_mutate_storage(self) -> None:
        legacy_model = config_models.PlatformParameterModel.create(
            param_name='parameter_name',
            rule_dicts=[{'filters': [], 'value_when_matched': False}],
            rule_schema_version=1,
            default_value=False,
        )
        legacy_model.update_timestamps()
        self.put_multi([legacy_model])

        self.assert_job_output_is(
            [
                job_run_result.JobRunResult.as_stdout(
                    'PROCESSED WEB PLATFORM PARAMETER CONFIG MODEL COUNT: 1.'
                ),
                job_run_result.JobRunResult.as_stdout(
                    'PROCESSED WEB PLATFORM PARAMETER CONFIG MODEL: '
                    'parameter_name.'
                ),
            ]
        )

        self.assertIsNotNone(
            config_models.PlatformParameterModel.get('parameter_name')
        )
        self.assertIsNone(
            config_models.WebPlatformParameterConfigModel.get(
                'parameter_name', strict=False
            )
        )


class MigrateWebPlatformParameterConfigSnapshotModelsJobTests(
    job_test_utils.JobTestBase
):
    """Tests for MigrateWebPlatformParameterConfigSnapshotModelsJob."""

    JOB_CLASS: Type[
        web_platform_parameter_config_migration_jobs.MigrateWebPlatformParameterConfigSnapshotModelsJob
    ] = web_platform_parameter_config_migration_jobs.MigrateWebPlatformParameterConfigSnapshotModelsJob

    def test_migrates_legacy_snapshot_models(self) -> None:
        snapshot_id = 'parameter_name-1'
        legacy_metadata = (
            config_models.PlatformParameterSnapshotMetadataModel.create(
                snapshot_id,
                'committer_id',
                feconf.COMMIT_TYPE_CREATE,
                'initial commit',
                [],
            )
        )
        legacy_content = (
            config_models.PlatformParameterSnapshotContentModel.create(
                snapshot_id, {'rules': [], 'default_value': False}
            )
        )
        legacy_metadata.update_timestamps()
        legacy_content.update_timestamps()
        self.put_multi([legacy_metadata, legacy_content])

        self.assert_job_output_is(
            [
                job_run_result.JobRunResult.as_stdout(
                    'MIGRATED WEB PLATFORM PARAMETER CONFIG SNAPSHOT METADATA: '
                    '%s.' % snapshot_id
                ),
                job_run_result.JobRunResult.as_stdout(
                    'MIGRATED WEB PLATFORM PARAMETER CONFIG SNAPSHOT CONTENT: '
                    '%s.' % snapshot_id
                ),
            ]
        )

        migrated_metadata = (
            config_models.WebPlatformParameterConfigSnapshotMetadataModel.get(
                snapshot_id
            )
        )
        migrated_content = (
            config_models.WebPlatformParameterConfigSnapshotContentModel.get(
                snapshot_id
            )
        )
        self.assertEqual(migrated_metadata.committer_id, 'committer_id')
        self.assertEqual(migrated_metadata.commit_message, 'initial commit')
        self.assertEqual(
            migrated_metadata.created_on, legacy_metadata.created_on
        )
        self.assertEqual(
            migrated_content.content,
            {'rules': [], 'default_value': False},
        )
        self.assertEqual(migrated_content.created_on, legacy_content.created_on)
        self.assertIsNotNone(
            config_models.PlatformParameterSnapshotMetadataModel.get(
                snapshot_id
            )
        )
        self.assertIsNotNone(
            config_models.PlatformParameterSnapshotContentModel.get(snapshot_id)
        )


class AuditMigrateWebPlatformParameterConfigSnapshotModelsJobTests(
    job_test_utils.JobTestBase
):
    """Tests for AuditMigrateWebPlatformParameterConfigSnapshotModelsJob."""

    JOB_CLASS: Type[
        web_platform_parameter_config_migration_jobs.AuditMigrateWebPlatformParameterConfigSnapshotModelsJob
    ] = web_platform_parameter_config_migration_jobs.AuditMigrateWebPlatformParameterConfigSnapshotModelsJob

    def test_audit_job_does_not_mutate_snapshot_storage(self) -> None:
        snapshot_id = 'parameter_name-1'
        legacy_metadata = (
            config_models.PlatformParameterSnapshotMetadataModel.create(
                snapshot_id,
                'committer_id',
                feconf.COMMIT_TYPE_CREATE,
                'initial commit',
                [],
            )
        )
        legacy_content = (
            config_models.PlatformParameterSnapshotContentModel.create(
                snapshot_id, {'rules': [], 'default_value': False}
            )
        )
        legacy_metadata.update_timestamps()
        legacy_content.update_timestamps()
        self.put_multi([legacy_metadata, legacy_content])

        self.assert_job_output_is(
            [
                job_run_result.JobRunResult.as_stdout(
                    'MIGRATED WEB PLATFORM PARAMETER CONFIG SNAPSHOT METADATA: '
                    '%s.' % snapshot_id
                ),
                job_run_result.JobRunResult.as_stdout(
                    'MIGRATED WEB PLATFORM PARAMETER CONFIG SNAPSHOT CONTENT: '
                    '%s.' % snapshot_id
                ),
            ]
        )

        self.assertIsNotNone(
            config_models.PlatformParameterSnapshotMetadataModel.get(
                snapshot_id
            )
        )
        self.assertIsNotNone(
            config_models.PlatformParameterSnapshotContentModel.get(snapshot_id)
        )
        self.assertIsNone(
            config_models.WebPlatformParameterConfigSnapshotMetadataModel.get(
                snapshot_id, strict=False
            )
        )
        self.assertIsNone(
            config_models.WebPlatformParameterConfigSnapshotContentModel.get(
                snapshot_id, strict=False
            )
        )


class AuditWebPlatformParameterConfigModelsJobTests(job_test_utils.JobTestBase):
    """Tests for AuditWebPlatformParameterConfigModelsJob."""

    JOB_CLASS: Type[
        web_platform_parameter_config_migration_jobs.AuditWebPlatformParameterConfigModelsJob
    ] = web_platform_parameter_config_migration_jobs.AuditWebPlatformParameterConfigModelsJob

    def _save_config_models(self, web_default_value: bool) -> None:
        """Stores a legacy model and a web copy for audit testing."""
        legacy_model = config_models.PlatformParameterModel.create(
            param_name='parameter_name',
            rule_dicts=[{'filters': [], 'value_when_matched': False}],
            rule_schema_version=1,
            default_value=False,
        )
        legacy_model.update_timestamps()
        web_model = config_models.WebPlatformParameterConfigModel.create(
            param_name='parameter_name',
            rule_dicts=[{'filters': [], 'value_when_matched': False}],
            rule_schema_version=1,
            default_value=web_default_value,
        )
        web_model.version = legacy_model.version
        web_model.created_on = legacy_model.created_on
        web_model.last_updated = legacy_model.last_updated
        web_model.update_timestamps(update_last_updated_time=False)
        self.put_multi([legacy_model, web_model])

    def test_audit_verifies_matching_models(self) -> None:
        self._save_config_models(web_default_value=False)

        self.assert_job_output_is(
            [
                job_run_result.JobRunResult.as_stdout(
                    'VERIFIED WEB PLATFORM PARAMETER CONFIG MODEL: '
                    'parameter_name.'
                ),
            ]
        )

    def test_audit_reports_mismatched_model_data(self) -> None:
        self._save_config_models(web_default_value=True)

        self.assert_job_output_is(
            [
                job_run_result.JobRunResult.as_stdout(
                    'WEB PLATFORM PARAMETER CONFIG MODEL MIGRATION FAILED: '
                    'parameter_name (mismatched fields: default_value).'
                ),
            ]
        )

    def test_audit_reports_missing_web_model(self) -> None:
        legacy_model = config_models.PlatformParameterModel.create(
            param_name='parameter_name',
            rule_dicts=[],
            rule_schema_version=1,
            default_value=False,
        )
        legacy_model.update_timestamps()
        self.put_multi([legacy_model])

        self.assert_job_output_is(
            [
                job_run_result.JobRunResult.as_stdout(
                    'WEB PLATFORM PARAMETER CONFIG MODEL MIGRATION FAILED: '
                    'parameter_name (missing '
                    'WebPlatformParameterConfigModel).'
                ),
            ]
        )


class AuditWebPlatformParameterConfigSnapshotModelsJobTests(
    job_test_utils.JobTestBase
):
    """Tests for AuditWebPlatformParameterConfigSnapshotModelsJob."""

    JOB_CLASS: Type[
        web_platform_parameter_config_migration_jobs.AuditWebPlatformParameterConfigSnapshotModelsJob
    ] = web_platform_parameter_config_migration_jobs.AuditWebPlatformParameterConfigSnapshotModelsJob

    def _save_snapshot_models(self, commit_message: str) -> None:
        """Stores legacy snapshots and corresponding web copies."""
        snapshot_id = 'parameter_name-1'
        legacy_metadata = (
            config_models.PlatformParameterSnapshotMetadataModel.create(
                snapshot_id,
                'committer_id',
                feconf.COMMIT_TYPE_CREATE,
                'initial commit',
                [],
            )
        )
        legacy_content = (
            config_models.PlatformParameterSnapshotContentModel.create(
                snapshot_id, {'rules': [], 'default_value': False}
            )
        )
        legacy_metadata.update_timestamps()
        legacy_content.update_timestamps()
        metadata_data = legacy_metadata.to_dict()
        metadata_data['commit_message'] = commit_message
        web_metadata = (
            config_models.WebPlatformParameterConfigSnapshotMetadataModel(
                id=snapshot_id, **metadata_data
            )
        )
        web_content = (
            config_models.WebPlatformParameterConfigSnapshotContentModel(
                id=snapshot_id, **legacy_content.to_dict()
            )
        )
        web_metadata.update_timestamps(update_last_updated_time=False)
        web_content.update_timestamps(update_last_updated_time=False)
        self.put_multi(
            [legacy_metadata, legacy_content, web_metadata, web_content]
        )

    def test_audit_verifies_matching_snapshot_models(self) -> None:
        self._save_snapshot_models(commit_message='initial commit')

        self.assert_job_output_is(
            [
                job_run_result.JobRunResult.as_stdout(
                    'VERIFIED WEB PLATFORM PARAMETER CONFIG SNAPSHOT '
                    'METADATA: parameter_name-1.'
                ),
                job_run_result.JobRunResult.as_stdout(
                    'VERIFIED WEB PLATFORM PARAMETER CONFIG SNAPSHOT '
                    'CONTENT: parameter_name-1.'
                ),
            ]
        )

    def test_audit_reports_mismatched_snapshot_data(self) -> None:
        self._save_snapshot_models(commit_message='changed commit')

        self.assert_job_output_is(
            [
                job_run_result.JobRunResult.as_stdout(
                    'WEB PLATFORM PARAMETER CONFIG SNAPSHOT METADATA '
                    'MIGRATION FAILED: parameter_name-1 '
                    '(mismatched fields: commit_message).'
                ),
                job_run_result.JobRunResult.as_stdout(
                    'VERIFIED WEB PLATFORM PARAMETER CONFIG SNAPSHOT '
                    'CONTENT: parameter_name-1.'
                ),
            ]
        )

    def test_audit_reports_missing_web_snapshots(self) -> None:
        snapshot_id = 'parameter_name-1'
        legacy_metadata = (
            config_models.PlatformParameterSnapshotMetadataModel.create(
                snapshot_id,
                'committer_id',
                feconf.COMMIT_TYPE_CREATE,
                'initial commit',
                [],
            )
        )
        legacy_content = (
            config_models.PlatformParameterSnapshotContentModel.create(
                snapshot_id, {'rules': [], 'default_value': False}
            )
        )
        legacy_metadata.update_timestamps()
        legacy_content.update_timestamps()
        self.put_multi([legacy_metadata, legacy_content])

        self.assert_job_output_is(
            [
                job_run_result.JobRunResult.as_stdout(
                    'WEB PLATFORM PARAMETER CONFIG SNAPSHOT METADATA '
                    'MIGRATION FAILED: parameter_name-1 (missing '
                    'WebPlatformParameterConfigSnapshotMetadataModel).'
                ),
                job_run_result.JobRunResult.as_stdout(
                    'WEB PLATFORM PARAMETER CONFIG SNAPSHOT CONTENT '
                    'MIGRATION FAILED: parameter_name-1 (missing '
                    'WebPlatformParameterConfigSnapshotContentModel).'
                ),
            ]
        )
