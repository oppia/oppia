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

from core.jobs import base_jobs
from core.jobs.io import ndb_io
from core.jobs.transforms import job_result_transforms
from core.jobs.types import job_run_result
from core.platform import models

import apache_beam as beam

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import exp_models

(exp_models,) = models.Registry.import_models([models.Names.EXPLORATION])


class RemoveAutoTtsEnabledFieldJob(base_jobs.JobBase):
    """Remove auto_tts_enabled from ExplorationModel and
    ExplorationSnapshotContentModel.

    When DATASTORE_UPDATES_ALLOWED is False, this job behaves as an audit job
    and reports how many models would be updated without modifying the
    datastore.
    """

    DATASTORE_UPDATES_ALLOWED = True

    @staticmethod
    def _has_auto_tts_enabled_in_exp_model(
        exp_model: exp_models.ExplorationModel,
    ) -> bool:
        """Checks whether the exploration model has auto_tts_enabled.

        Args:
            exp_model: ExplorationModel. The exploration model.

        Returns:
            bool. Whether auto_tts_enabled is present in the model's stored
            values.
        """
        return (
            'auto_tts_enabled'
            in exp_model._values  # pylint: disable=protected-access
        )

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
    def _remove_auto_tts_enabled_from_exploration_model(
        exp_model: exp_models.ExplorationModel,
    ) -> exp_models.ExplorationModel:
        """Remove auto_tts_enabled field from the model.

        Args:
            exp_model: ExplorationModel. The exploration model.

        Returns:
            ExplorationModel. The updated exploration model.
        """
        exp_model._properties = dict(  # pylint: disable=protected-access
            exp_model._properties  # pylint: disable=protected-access
        )
        if (
            'auto_tts_enabled'
            in exp_model._properties  # pylint: disable=protected-access
        ):
            del exp_model._properties[  # pylint: disable=protected-access
                'auto_tts_enabled'
            ]
        if (
            'auto_tts_enabled'
            in exp_model._values  # pylint: disable=protected-access
        ):
            del exp_model._values[  # pylint: disable=protected-access
                'auto_tts_enabled'
            ]
        return exp_model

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
        if (
            isinstance(snapshot_model.content, dict)
            and 'auto_tts_enabled' in snapshot_model.content
        ):
            del snapshot_model.content['auto_tts_enabled']
        return snapshot_model

    def run(self) -> beam.PCollection[job_run_result.JobRunResult]:
        """Returns a PCollection of job run results from removing or auditing
        the auto_tts_enabled field.

        Returns:
            PCollection. The cleanup or audit job run results.
        """
        exp_models_to_update = (
            self.pipeline
            | 'Get all ExplorationModels'
            >> ndb_io.GetModels(
                exp_models.ExplorationModel.get_all(include_deleted=True)
            )
            | 'Filter ExplorationModels with auto_tts_enabled'
            >> beam.Filter(self._has_auto_tts_enabled_in_exp_model)
        )

        snapshot_models_to_update = (
            self.pipeline
            | 'Get all ExplorationSnapshotContentModels'
            >> ndb_io.GetModels(
                exp_models.ExplorationSnapshotContentModel.get_all(
                    include_deleted=True
                )
            )
            | 'Filter ExplorationSnapshotContentModels with auto_tts_enabled'
            >> beam.Filter(self._has_auto_tts_enabled_in_snapshot_model)
        )

        if self.DATASTORE_UPDATES_ALLOWED:
            exp_models_with_updated_fields = (
                exp_models_to_update
                | 'Remove the auto_tts_enabled field from exp models'
                >> beam.Map(
                    self._remove_auto_tts_enabled_from_exploration_model
                )
            )

            snapshot_models_with_updated_fields = (
                snapshot_models_to_update
                | 'Remove the auto_tts_enabled field from snapshot models'
                >> beam.Map(self._remove_auto_tts_enabled_from_snapshot_model)
            )

            count_exp_models_updated = (
                exp_models_with_updated_fields
                | 'Total count for updated exploration models'
                >> (
                    job_result_transforms.CountObjectsToJobRunResult(
                        'UPDATED EXPLORATION MODELS'
                    )
                )
            )

            count_snapshot_models_updated = (
                snapshot_models_with_updated_fields
                | 'Total count for updated snapshot models'
                >> (
                    job_result_transforms.CountObjectsToJobRunResult(
                        'UPDATED SNAPSHOT MODELS'
                    )
                )
            )

            unused_put_exp_results = (
                exp_models_with_updated_fields
                | 'Put exp models into the datastore' >> ndb_io.PutModels()
            )

            unused_put_snapshot_results = (
                snapshot_models_with_updated_fields
                | 'Put snapshot models into the datastore' >> ndb_io.PutModels()
            )

            return (
                count_exp_models_updated,
                count_snapshot_models_updated,
            ) | 'Merge update results' >> beam.Flatten()

        count_exp_models_to_update = (
            exp_models_to_update
            | 'Total count for exploration models to update'
            >> (
                job_result_transforms.CountObjectsToJobRunResult(
                    'WOULD UPDATE EXPLORATION MODELS'
                )
            )
        )

        count_snapshot_models_to_update = (
            snapshot_models_to_update
            | 'Total count for snapshot models to update'
            >> (
                job_result_transforms.CountObjectsToJobRunResult(
                    'WOULD UPDATE SNAPSHOT MODELS'
                )
            )
        )

        return (
            count_exp_models_to_update,
            count_snapshot_models_to_update,
        ) | 'Merge audit results' >> beam.Flatten()


class AuditRemoveAutoTtsEnabledFieldJob(RemoveAutoTtsEnabledFieldJob):
    """Job that audits RemoveAutoTtsEnabledFieldJob."""

    DATASTORE_UPDATES_ALLOWED = False
