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

"""Migration job for web platform parameter config models."""

from __future__ import annotations

from core.jobs import base_jobs
from core.jobs.io import ndb_io
from core.jobs.types import job_run_result
from core.platform import models
from core.storage.config import gae_models as config_models

import apache_beam as beam
from typing import Dict, Iterable, List, Optional, Tuple, Union

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import datastore_services

datastore_services = models.Registry.import_datastore_services()

_AuditModel = Union[
    config_models.PlatformParameterModel,
    config_models.WebPlatformParameterConfigModel,
    config_models.PlatformParameterSnapshotMetadataModel,
    config_models.WebPlatformParameterConfigSnapshotMetadataModel,
    config_models.PlatformParameterSnapshotContentModel,
    config_models.WebPlatformParameterConfigSnapshotContentModel,
]


def _audit_migrated_model_pair(
    model_key: Tuple[Optional[str], str],
    models_by_type: Dict[str, Iterable[_AuditModel]],
    record_type: str,
    target_model_type: str,
) -> List[job_run_result.JobRunResult]:
    """Checks whether a legacy model and its migrated copy have the same data."""
    legacy_model = next(iter(models_by_type['legacy']), None)
    if legacy_model is None:
        return []

    model_id = model_key[1]
    web_model = next(iter(models_by_type['web']), None)
    if web_model is None:
        return [
            job_run_result.JobRunResult.as_stdout(
                '%s MIGRATION FAILED: %s (missing %s).'
                % (record_type, model_id, target_model_type)
            )
        ]

    legacy_data = legacy_model.to_dict()
    web_data = web_model.to_dict()
    mismatched_fields = sorted(
        field
        for field in set(legacy_data) | set(web_data)
        if legacy_data.get(field) != web_data.get(field)
    )
    if mismatched_fields:
        return [
            job_run_result.JobRunResult.as_stdout(
                '%s MIGRATION FAILED: %s (mismatched fields: %s).'
                % (record_type, model_id, ', '.join(mismatched_fields))
            )
        ]

    return [
        job_run_result.JobRunResult.as_stdout(
            'VERIFIED %s: %s.' % (record_type, model_id)
        )
    ]


def _audit_model_collections(
    legacy_models: beam.PCollection[_AuditModel],
    web_models: beam.PCollection[_AuditModel],
    record_type: str,
    target_model_type: str,
) -> beam.PCollection[job_run_result.JobRunResult]:
    """Joins legacy and web models and verifies each legacy record."""
    legacy_models_by_key = (
        legacy_models
        | 'Key legacy %s records for audit' % record_type
        # Pylint does not recognize the input piped into this transform.
        >> beam.WithKeys(  # pylint: disable=no-value-for-parameter
            lambda model: (model.key.namespace(), model.id)
        )
    )
    web_models_by_key = (
        web_models
        | 'Key web %s records for audit' % record_type
        # Pylint does not recognize the input piped into this transform.
        >> beam.WithKeys(  # pylint: disable=no-value-for-parameter
            lambda model: (model.key.namespace(), model.id)
        )
    )
    models_by_key = {
        'legacy': legacy_models_by_key,
        'web': web_models_by_key,
    } | 'Group %s records for audit' % record_type >> beam.CoGroupByKey()
    return (
        models_by_key
        | 'Audit %s records' % record_type
        >> beam.FlatMapTuple(
            lambda model_key, models_by_type: _audit_migrated_model_pair(
                model_key,
                models_by_type,
                record_type,
                target_model_type,
            )
        )
    )


class MigrateWebPlatformParameterConfigJob(base_jobs.JobBase):
    """Migrates legacy platform parameter models to the web config kind."""

    DATASTORE_UPDATES_ALLOWED = True

    def _migrate_legacy_model(
        self, legacy_model: config_models.PlatformParameterModel
    ) -> config_models.WebPlatformParameterConfigModel:
        """Returns the matching web config model, migrating it if necessary."""
        with datastore_services.get_ndb_context():
            web_model_key = datastore_services.Key(
                config_models.WebPlatformParameterConfigModel,
                legacy_model.id,
                namespace=legacy_model.key.namespace(),
            )
            existing_web_model = web_model_key.get()
            if existing_web_model is not None:
                assert isinstance(
                    existing_web_model,
                    config_models.WebPlatformParameterConfigModel,
                )
                return existing_web_model

            migrated_config = config_models.WebPlatformParameterConfigModel(
                key=web_model_key,
                rules=legacy_model.rules,
                rule_schema_version=legacy_model.rule_schema_version,
                default_value=legacy_model.default_value,
                version=legacy_model.version,
                created_on=legacy_model.created_on,
                last_updated=legacy_model.last_updated,
            )
            migrated_config.update_timestamps(update_last_updated_time=False)
            if self.DATASTORE_UPDATES_ALLOWED:
                datastore_services.put_multi([migrated_config])
            return migrated_config

    def run(self) -> beam.PCollection[job_run_result.JobRunResult]:
        """Runs the migration from old to web parameter config models."""
        legacy_models = (
            self.pipeline
            | 'Get legacy PlatformParameterModels'
            >> ndb_io.GetModels(
                config_models.PlatformParameterModel.get_all(
                    include_deleted=False
                )
            )
        )
        migrated_models = (
            legacy_models
            | 'Migrate legacy models to WebPlatformParameterConfigModel'
            >> beam.Map(self._migrate_legacy_model)
        )

        count_result = (
            migrated_models
            | 'Count migrated models' >> beam.combiners.Count.Globally()
            | 'Omit empty migration counts'
            >> beam.Filter(lambda count: count > 0)
            | 'Format migrated model count'
            >> beam.Map(
                lambda count: job_run_result.JobRunResult.as_stdout(
                    'PROCESSED WEB PLATFORM PARAMETER CONFIG MODEL COUNT: %d.'
                    % count
                )
            )
        )

        migrated_model_results = (
            migrated_models
            | 'Log migrated model IDs'
            >> beam.Map(
                lambda model: job_run_result.JobRunResult.as_stdout(
                    'PROCESSED WEB PLATFORM PARAMETER CONFIG MODEL: %s.'
                    % model.id
                )
            )
        )

        return (count_result, migrated_model_results) | beam.Flatten()


class AuditMigrateWebPlatformParameterConfigJob(
    MigrateWebPlatformParameterConfigJob
):
    """Audit-only variant of the web parameter config migration job."""

    DATASTORE_UPDATES_ALLOWED = False


class MigrateWebPlatformParameterConfigSnapshotModelsJob(base_jobs.JobBase):
    """Migrates platform parameter snapshots to web config snapshot kinds."""

    DATASTORE_UPDATES_ALLOWED = True

    def _migrate_snapshot_metadata_model(
        self,
        legacy_model: config_models.PlatformParameterSnapshotMetadataModel,
    ) -> config_models.WebPlatformParameterConfigSnapshotMetadataModel:
        """Copies legacy snapshot metadata to the web config kind."""
        with datastore_services.get_ndb_context():
            return (
                config_models.WebPlatformParameterConfigSnapshotMetadataModel(
                    id=legacy_model.id, **legacy_model.to_dict()
                )
            )

    def _migrate_snapshot_content_model(
        self,
        legacy_model: config_models.PlatformParameterSnapshotContentModel,
    ) -> config_models.WebPlatformParameterConfigSnapshotContentModel:
        """Copies legacy snapshot content to the web config kind."""
        with datastore_services.get_ndb_context():
            return config_models.WebPlatformParameterConfigSnapshotContentModel(
                id=legacy_model.id, **legacy_model.to_dict()
            )

    def run(self) -> beam.PCollection[job_run_result.JobRunResult]:
        """Moves legacy snapshot metadata and content to web config kinds."""
        legacy_metadata_models = (
            self.pipeline
            | 'Get legacy platform parameter snapshot metadata'
            >> ndb_io.GetModels(
                config_models.PlatformParameterSnapshotMetadataModel.get_all(
                    include_deleted=True
                )
            )
        )
        migrated_metadata_models = (
            legacy_metadata_models
            | 'Migrate platform parameter snapshot metadata'
            >> beam.Map(self._migrate_snapshot_metadata_model)
        )
        legacy_content_models = (
            self.pipeline
            | 'Get legacy platform parameter snapshot content'
            >> ndb_io.GetModels(
                config_models.PlatformParameterSnapshotContentModel.get_all(
                    include_deleted=True
                )
            )
        )
        migrated_content_models = (
            legacy_content_models
            | 'Migrate platform parameter snapshot content'
            >> beam.Map(self._migrate_snapshot_content_model)
        )

        if self.DATASTORE_UPDATES_ALLOWED:
            _ = (
                migrated_metadata_models
                | 'Put web snapshot metadata' >> ndb_io.PutModels()
            )
            _ = (
                migrated_content_models
                | 'Put web snapshot content' >> ndb_io.PutModels()
            )

        metadata_results = (
            migrated_metadata_models
            | 'Format migrated metadata IDs'
            >> beam.Map(
                lambda model: job_run_result.JobRunResult.as_stdout(
                    'MIGRATED WEB PLATFORM PARAMETER CONFIG SNAPSHOT METADATA: '
                    '%s.' % model.id
                )
            )
        )
        content_results = (
            migrated_content_models
            | 'Format migrated content IDs'
            >> beam.Map(
                lambda model: job_run_result.JobRunResult.as_stdout(
                    'MIGRATED WEB PLATFORM PARAMETER CONFIG SNAPSHOT CONTENT: '
                    '%s.' % model.id
                )
            )
        )
        return (
            metadata_results,
            content_results,
        ) | 'Flatten migrated snapshot results' >> beam.Flatten()


class AuditMigrateWebPlatformParameterConfigSnapshotModelsJob(
    MigrateWebPlatformParameterConfigSnapshotModelsJob
):
    """Audit-only variant of the snapshot migration job."""

    DATASTORE_UPDATES_ALLOWED = False


class AuditWebPlatformParameterConfigModelsJob(base_jobs.JobBase):
    """Checks that migrated web parameter config models match legacy data."""

    def run(self) -> beam.PCollection[job_run_result.JobRunResult]:
        """Checks that each active legacy model was copied correctly."""
        legacy_models = (
            self.pipeline
            | 'Get legacy platform parameter configs for audit'
            >> ndb_io.GetModels(
                config_models.PlatformParameterModel.get_all(
                    include_deleted=False
                )
            )
        )
        web_models = (
            self.pipeline
            | 'Get web platform parameter configs for audit'
            >> ndb_io.GetModels(
                config_models.WebPlatformParameterConfigModel.get_all(
                    include_deleted=False
                )
            )
        )
        return _audit_model_collections(
            legacy_models,
            web_models,
            'WEB PLATFORM PARAMETER CONFIG MODEL',
            'WebPlatformParameterConfigModel',
        )


class AuditWebPlatformParameterConfigSnapshotModelsJob(base_jobs.JobBase):
    """Checks migrated web parameter snapshot models against legacy data."""

    def run(self) -> beam.PCollection[job_run_result.JobRunResult]:
        """Checks that all legacy snapshot data was copied correctly."""
        legacy_metadata_models = (
            self.pipeline
            | 'Get legacy platform parameter snapshot metadata for audit'
            >> ndb_io.GetModels(
                config_models.PlatformParameterSnapshotMetadataModel.get_all(
                    include_deleted=True
                )
            )
        )
        web_metadata_models = (
            self.pipeline
            | 'Get web platform parameter snapshot metadata for audit'
            >> ndb_io.GetModels(
                config_models.WebPlatformParameterConfigSnapshotMetadataModel.get_all(
                    include_deleted=True
                )
            )
        )

        legacy_content_models = (
            self.pipeline
            | 'Get legacy platform parameter snapshot content for audit'
            >> ndb_io.GetModels(
                config_models.PlatformParameterSnapshotContentModel.get_all(
                    include_deleted=True
                )
            )
        )
        web_content_models = (
            self.pipeline
            | 'Get web platform parameter snapshot content for audit'
            >> ndb_io.GetModels(
                config_models.WebPlatformParameterConfigSnapshotContentModel.get_all(
                    include_deleted=True
                )
            )
        )
        metadata_results = _audit_model_collections(
            legacy_metadata_models,
            web_metadata_models,
            'WEB PLATFORM PARAMETER CONFIG SNAPSHOT METADATA',
            'WebPlatformParameterConfigSnapshotMetadataModel',
        )
        content_results = _audit_model_collections(
            legacy_content_models,
            web_content_models,
            'WEB PLATFORM PARAMETER CONFIG SNAPSHOT CONTENT',
            'WebPlatformParameterConfigSnapshotContentModel',
        )
        return (
            (
                metadata_results,
                content_results,
            )
            | 'Flatten platform parameter snapshot audit results'
            >> beam.Flatten()
        )
