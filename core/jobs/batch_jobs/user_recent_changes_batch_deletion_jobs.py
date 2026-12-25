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

"""Jobs that audit and delete all UserRecentChangesBatchModel instances.

UserRecentChangesBatchModel stored the output of the batch job behind the
old notifications page. That page, along with the code that wrote to and
read from this model, was removed in #13180, so the model is no longer
used. These jobs remove its remaining instances from the datastore, so that
the model class can then be removed. See issue #21970 for details.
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
    from mypy_imports import user_models

(user_models,) = models.Registry.import_models([models.Names.USER])


class DeleteUserRecentChangesBatchModelsJob(base_jobs.JobBase):
    """Job that deletes all UserRecentChangesBatchModel instances.

    When DATASTORE_UPDATES_ALLOWED is False, this job only reports the number
    of models that would be deleted, and does not delete them.
    """

    DATASTORE_UPDATES_ALLOWED = True

    def run(self) -> beam.PCollection[job_run_result.JobRunResult]:
        """Returns a PCollection with the number of
        UserRecentChangesBatchModel instances that were found (and deleted,
        if datastore updates are allowed).

        Returns:
            PCollection. A PCollection with one JobRunResult containing the
            number of models found, or an empty PCollection if no models were
            found.
        """
        models_to_delete = (
            self.pipeline
            | 'Get all UserRecentChangesBatchModels'
            >> ndb_io.GetModels(
                user_models.UserRecentChangesBatchModel.get_all(
                    include_deleted=True
                )
            )
        )

        if self.DATASTORE_UPDATES_ALLOWED:
            unused_delete_result = (
                models_to_delete
                | 'Extract keys' >> beam.Map(lambda model: model.key)
                | 'Delete models' >> ndb_io.DeleteModels()
            )

        return (
            models_to_delete
            | 'Count models'
            >> job_result_transforms.CountObjectsToJobRunResult(
                'USER RECENT CHANGES BATCH MODELS'
            )
        )


class AuditDeleteUserRecentChangesBatchModelsJob(
    DeleteUserRecentChangesBatchModelsJob
):
    """Audit job for DeleteUserRecentChangesBatchModelsJob."""

    DATASTORE_UPDATES_ALLOWED = False
