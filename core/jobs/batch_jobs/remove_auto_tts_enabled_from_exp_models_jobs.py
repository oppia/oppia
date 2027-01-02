# coding: utf-8
#
# Copyright 2023 The Oppia Authors. All Rights Reserved.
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

"""Remove auto_tts_enabled field from ExplorationModel and
ExplorationSnapshotContentModel.
"""

from __future__ import annotations

from core.jobs import base_jobs, job_options, job_utils
from core.jobs.io import ndb_io
from core.jobs.transforms import job_result_transforms
from core.jobs.types import job_run_result
from core.platform import models

import apache_beam as beam
from apache_beam.io.gcp.datastore.v1new import datastoreio
from apache_beam.io.gcp.datastore.v1new import types as beam_datastore_types

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import app_identity_services, exp_models

app_identity_services = models.Registry.import_app_identity_services()
(exp_models,) = models.Registry.import_models([models.Names.EXPLORATION])


class RemoveAutoTtsEnabledFieldJob(base_jobs.JobBase):
    """Remove auto_tts_enabled from ExplorationModel and
    ExplorationSnapshotContentModel.

    When DATASTORE_UPDATES_ALLOWED is False, this job behaves as an audit job
    and runs the entire pipeline except writing to the datastore.
    """

    DATASTORE_UPDATES_ALLOWED = True

    @staticmethod
    def _has_auto_tts_enabled_in_exp_entity(
        exp_entity: beam_datastore_types.Entity,
    ) -> bool:
        """Checks whether the exploration Beam entity has auto_tts_enabled.

        Args:
            exp_entity: beam_datastore_types.Entity. The exploration Beam
                entity.

        Returns:
            bool. Whether auto_tts_enabled is present in the entity's
            properties.
        """
        return 'auto_tts_enabled' in exp_entity.properties

    @staticmethod
    def _has_auto_tts_enabled_in_snapshot_model(
        snapshot_model: exp_models.ExplorationSnapshotContentModel,
    ) -> bool:
        """Checks whether the snapshot content model has auto_tts_enabled.

        Args:
            snapshot_model: ExplorationSnapshotContentModel. The snapshot
                content model.

        Returns:
            bool. Whether auto_tts_enabled is present in the snapshot content
            dictionary.
        """
        return (
            isinstance(snapshot_model.content, dict)
            and 'auto_tts_enabled' in snapshot_model.content
        )

    @staticmethod
    def _remove_auto_tts_enabled_from_exp_entity(
        exp_entity: beam_datastore_types.Entity,
    ) -> beam_datastore_types.Entity:
        """Returns a copy of the exploration Beam entity without the
        auto_tts_enabled property.

        Args:
            exp_entity: beam_datastore_types.Entity. The exploration Beam
                entity.

        Returns:
            beam_datastore_types.Entity. The updated exploration Beam entity.
        """
        # Work with raw Beam entities instead of NDB ExplorationModel instances
        # so we don't mutate the shared ExplorationModel._properties dict
        # across entities processed on the same worker.
        new_entity = beam_datastore_types.Entity(
            exp_entity.key,
            exclude_from_indexes=(
                exp_entity.exclude_from_indexes - {'auto_tts_enabled'}
            ),
        )
        new_properties = dict(exp_entity.properties)
        new_properties.pop('auto_tts_enabled', None)
        new_entity.set_properties(new_properties)
        return new_entity

    @staticmethod
    def _remove_auto_tts_enabled_from_snapshot_model(
        snapshot_model: exp_models.ExplorationSnapshotContentModel,
    ) -> exp_models.ExplorationSnapshotContentModel:
        """Remove auto_tts_enabled field from the snapshot content model.

        Args:
            snapshot_model: ExplorationSnapshotContentModel. The snapshot
                content model.

        Returns:
            ExplorationSnapshotContentModel. The updated snapshot content
            model.
        """
        updated_content = dict(snapshot_model.content)
        updated_content.pop('auto_tts_enabled', None)
        snapshot_model.content = updated_content
        return snapshot_model

    def run(self) -> beam.PCollection[job_run_result.JobRunResult]:
        """Returns a PCollection of job run results from removing or auditing
        the auto_tts_enabled field.

        Returns:
            PCollection. The cleanup or audit job run results.
        """
        exp_query = job_utils.get_beam_query_from_ndb_query(
            exp_models.ExplorationModel.get_all(include_deleted=True),
            namespace=self.pipeline.options.view_as(
                job_options.JobOptions
            ).namespace,
        )
        exp_entities_with_updated_fields = (
            self.pipeline
            | 'Get all ExplorationModel entities'
            >> datastoreio.ReadFromDatastore(exp_query)
            | 'Filter ExplorationModel entities with auto_tts_enabled'
            >> beam.Filter(self._has_auto_tts_enabled_in_exp_entity)
            | 'Remove auto_tts_enabled from ExplorationModel entities'
            >> beam.Map(self._remove_auto_tts_enabled_from_exp_entity)
        )

        snapshot_models_with_updated_fields = (
            self.pipeline
            | 'Get all ExplorationSnapshotContentModels'
            >> ndb_io.GetModels(
                exp_models.ExplorationSnapshotContentModel.get_all(
                    include_deleted=True
                )
            )
            | 'Filter ExplorationSnapshotContentModels with auto_tts_enabled'
            >> beam.Filter(self._has_auto_tts_enabled_in_snapshot_model)
            | 'Remove the auto_tts_enabled field from snapshot models'
            >> beam.Map(self._remove_auto_tts_enabled_from_snapshot_model)
        )

        exp_label_prefix = (
            'UPDATED EXPLORATION MODELS'
            if self.DATASTORE_UPDATES_ALLOWED
            else 'WOULD UPDATE EXPLORATION MODELS'
        )
        snapshot_label_prefix = (
            'UPDATED SNAPSHOT MODELS'
            if self.DATASTORE_UPDATES_ALLOWED
            else 'WOULD UPDATE SNAPSHOT MODELS'
        )

        count_exp_models_updated = (
            exp_entities_with_updated_fields
            | 'Total count for exploration models'
            >> (
                job_result_transforms.CountObjectsToJobRunResult(
                    exp_label_prefix
                )
            )
        )

        count_snapshot_models_updated = (
            snapshot_models_with_updated_fields
            | 'Total count for snapshot models'
            >> (
                job_result_transforms.CountObjectsToJobRunResult(
                    snapshot_label_prefix
                )
            )
        )

        if self.DATASTORE_UPDATES_ALLOWED:
            oppia_project_id = app_identity_services.get_application_id()
            unused_put_exp_results = (
                exp_entities_with_updated_fields
                | 'Put exp entities into the datastore'
                >> datastoreio.WriteToDatastore(oppia_project_id)
            )

            unused_put_snapshot_results = (
                snapshot_models_with_updated_fields
                | 'Put snapshot models into the datastore' >> ndb_io.PutModels()
            )

        return (
            count_exp_models_updated,
            count_snapshot_models_updated,
        ) | 'Merge results' >> beam.Flatten()


class AuditRemoveAutoTtsEnabledFieldJob(RemoveAutoTtsEnabledFieldJob):
    """Job that audits RemoveAutoTtsEnabledFieldJob."""

    DATASTORE_UPDATES_ALLOWED = False
