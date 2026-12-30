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

"""Migration jobs for the feature flag config model rename."""

from __future__ import annotations

import logging

from core.jobs import base_jobs
from core.jobs.io import ndb_io
from core.jobs.types import job_run_result
from core.platform import models
from core.storage.config import gae_models as config_models

import apache_beam as beam
from typing import Dict, Iterable, List, Tuple, Union

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import datastore_services

datastore_services = models.Registry.import_datastore_services()


class MigrateFeatureFlagConfigModelsJob(base_jobs.JobBase):
    """Migrates FeatureFlagConfigModel rows to WebFeatureFlagConfigModel."""

    DATASTORE_UPDATES_ALLOWED = True

    def _migrate_legacy_model(
        self,
        legacy_model: config_models.FeatureFlagConfigModel,
    ) -> List[config_models.WebFeatureFlagConfigModel]:
        """Returns a list with the new model, or empty list if already migrated."""
        model_id = legacy_model.key.id()
        migrated_models: List[config_models.WebFeatureFlagConfigModel] = []
        with datastore_services.get_ndb_context():
            existing_model = config_models.WebFeatureFlagConfigModel.get_by_id(
                model_id, use_cache=False
            )
            if existing_model is not None:
                logging.info(
                    'Skipping migration for feature flag %s because '
                    'WebFeatureFlagConfigModel already exists.',
                    model_id,
                )
            else:
                migrated_config = config_models.WebFeatureFlagConfigModel(
                    id=model_id,
                    force_enable_for_all_users=legacy_model.force_enable_for_all_users,
                    rollout_percentage=legacy_model.rollout_percentage,
                    user_group_ids=legacy_model.user_group_ids,
                    created_on=legacy_model.created_on,
                    last_updated=legacy_model.last_updated,
                    deleted=legacy_model.deleted,
                )
                migrated_config.update_timestamps(
                    update_last_updated_time=False
                )
                migrated_models.append(migrated_config)
        return migrated_models

    def run(self) -> beam.PCollection[job_run_result.JobRunResult]:
        """Runs the migration from old to new feature flag config models."""
        legacy_models = (
            self.pipeline
            | 'Get legacy FeatureFlagConfigModels'
            >> ndb_io.GetModels(
                config_models.FeatureFlagConfigModel.get_all(
                    include_deleted=False
                )
            )
        )

        migrated_models = (
            legacy_models
            | 'Migrate legacy models to WebFeatureFlagConfigModel'
            >> beam.FlatMap(self._migrate_legacy_model)
        )

        if self.DATASTORE_UPDATES_ALLOWED:
            _ = (
                migrated_models
                | 'Put migrated WebFeatureFlagConfigModels'
                >> ndb_io.PutModels()
            )

        count_result = (
            migrated_models
            | 'Count migrated models'
            >> beam.combiners.Count.Globally().with_defaults(0)
            | 'Format migrated model count'
            >> beam.Map(
                lambda count: job_run_result.JobRunResult.as_stdout(
                    'MIGRATED FEATURE FLAG CONFIG MODEL COUNT: %d.' % count
                )
            )
        )

        count_results: List[beam.PCollection[job_run_result.JobRunResult]] = [
            count_result
        ]
        if not self.DATASTORE_UPDATES_ALLOWED:
            source_count_result = (
                legacy_models
                | 'Count legacy feature flag configs'
                >> beam.combiners.Count.Globally().with_defaults(0)
                | 'Format legacy feature flag config count'
                >> beam.Map(
                    lambda count: job_run_result.JobRunResult.as_stdout(
                        'LEGACY FEATURE FLAG CONFIG MODEL COUNT: %d.' % count
                    )
                )
            )
            target_models = (
                self.pipeline
                | 'Get existing WebFeatureFlagConfigModels'
                >> ndb_io.GetModels(
                    config_models.WebFeatureFlagConfigModel.get_all(
                        include_deleted=False
                    )
                )
            )
            target_count_result = (
                target_models
                | 'Count existing web feature flag configs'
                >> beam.combiners.Count.Globally().with_defaults(0)
                | 'Format existing web feature flag config count'
                >> beam.Map(
                    lambda count: job_run_result.JobRunResult.as_stdout(
                        'WEB FEATURE FLAG CONFIG MODEL COUNT: %d.' % count
                    )
                )
            )
            count_results.extend([source_count_result, target_count_result])

        migrated_model_results = (
            migrated_models
            | 'Log migrated model IDs'
            >> beam.Map(
                lambda model: job_run_result.JobRunResult.as_stdout(
                    'MIGRATED FEATURE FLAG CONFIG MODEL: %s' % model.key.id()
                )
            )
        )

        return (count_results + [migrated_model_results]) | beam.Flatten()


class AuditFeatureFlagConfigModelsMigrationJob(
    MigrateFeatureFlagConfigModelsJob
):
    """Audit-only variant of the feature flag config model migration job."""

    DATASTORE_UPDATES_ALLOWED = False


class VerifyFeatureFlagConfigModelsMigrationJob(base_jobs.JobBase):
    """Verifies that legacy feature flag configs match their web config copy."""

    @staticmethod
    def _audit_model_pair(
        model_id: str,
        models_by_type: Dict[
            str,
            Iterable[
                Union[
                    config_models.FeatureFlagConfigModel,
                    config_models.WebFeatureFlagConfigModel,
                ]
            ],
        ],
    ) -> Tuple[bool, job_run_result.JobRunResult]:
        """Returns whether models with the same ID were verified and the result."""
        legacy_model = next(iter(models_by_type['legacy']), None)
        web_model = next(iter(models_by_type['web']), None)

        if legacy_model is None:
            return (
                False,
                job_run_result.JobRunResult.as_stdout(
                    'FEATURE FLAG CONFIG MODEL MIGRATION FAILED: %s '
                    '(missing FeatureFlagConfigModel).' % model_id
                ),
            )
        if web_model is None:
            return (
                False,
                job_run_result.JobRunResult.as_stdout(
                    'FEATURE FLAG CONFIG MODEL MIGRATION FAILED: %s '
                    '(missing WebFeatureFlagConfigModel).' % model_id
                ),
            )

        mismatched_fields = []
        if (
            legacy_model.force_enable_for_all_users
            != web_model.force_enable_for_all_users
        ):
            mismatched_fields.append('force_enable_for_all_users')
        if legacy_model.rollout_percentage != web_model.rollout_percentage:
            mismatched_fields.append('rollout_percentage')
        if legacy_model.user_group_ids != web_model.user_group_ids:
            mismatched_fields.append('user_group_ids')
        if mismatched_fields:
            return (
                False,
                job_run_result.JobRunResult.as_stdout(
                    'FEATURE FLAG CONFIG MODEL MIGRATION FAILED: %s '
                    '(mismatched fields: %s).'
                    % (model_id, ', '.join(mismatched_fields))
                ),
            )

        return (
            True,
            job_run_result.JobRunResult.as_stdout(
                'FEATURE FLAG CONFIG MODEL MIGRATION VERIFIED: %s' % model_id
            ),
        )

    def run(self) -> beam.PCollection[job_run_result.JobRunResult]:
        """Compares active legacy and web config models by ID and config data."""
        legacy_models = (
            self.pipeline
            | 'Get legacy feature flag configs for verification'
            >> ndb_io.GetModels(
                config_models.FeatureFlagConfigModel.get_all(
                    include_deleted=False
                )
            )
            | 'Key legacy feature flag configs'
            >> beam.WithKeys(  # pylint: disable=no-value-for-parameter
                lambda model: model.key.id()
            )
        )
        web_models = (
            self.pipeline
            | 'Get web feature flag configs for verification'
            >> ndb_io.GetModels(
                config_models.WebFeatureFlagConfigModel.get_all(
                    include_deleted=False
                )
            )
            | 'Key web feature flag configs'
            >> beam.WithKeys(  # pylint: disable=no-value-for-parameter
                lambda model: model.key.id()
            )
        )

        models_by_id = {
            'legacy': legacy_models,
            'web': web_models,
        } | 'Group feature flag config models by ID' >> beam.CoGroupByKey()
        verification_results = (
            models_by_id
            | 'Verify feature flag config model pairs'
            >> beam.MapTuple(self._audit_model_pair)
        )
        verification_count_inputs = (
            verification_results
            | 'Create feature flag verification count inputs'
            >> beam.Map(lambda result: (result[0], 1))
        )
        default_count_inputs = (
            self.pipeline
            | 'Create default feature flag verification counts'
            >> beam.Create([(True, 0), (False, 0)])
        )
        verification_counts = (
            (verification_count_inputs, default_count_inputs)
            | 'Include zero feature flag verification counts' >> beam.Flatten()
            | 'Sum feature flag verification counts' >> beam.CombinePerKey(sum)
            | 'Format feature flag verification counts'
            >> beam.Map(
                lambda status_and_count: job_run_result.JobRunResult.as_stdout(
                    'FEATURE FLAG CONFIG MODEL MIGRATION %s COUNT: %d.'
                    % (
                        'VERIFIED' if status_and_count[0] else 'FAILED',
                        status_and_count[1],
                    )
                )
            )
        )
        verification_details = (
            verification_results
            | 'Extract feature flag verification details'
            >> beam.Map(lambda result: result[1])
        )
        return (verification_counts, verification_details) | (
            'Return verification counts before model details' >> beam.Flatten()
        )
