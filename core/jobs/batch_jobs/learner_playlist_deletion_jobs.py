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

"""Jobs for deleting LearnerPlaylistModel data."""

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


class DeleteLearnerPlaylistModelsJobBase(base_jobs.JobBase):
    """Base class for jobs that delete or audit LearnerPlaylistModel entities."""

    DATASTORE_UPDATES_ALLOWED = False

    def _get_learner_playlist_models(
        self,
    ) -> beam.PCollection[user_models.LearnerPlaylistModel]:
        """Returns all LearnerPlaylistModel entities.

        Returns:
            PCollection. A PCollection containing all LearnerPlaylistModel
            entities, including soft-deleted ones.
        """
        return (
            self.pipeline
            | 'Get all LearnerPlaylistModels'
            >> ndb_io.GetModels(
                user_models.LearnerPlaylistModel.get_all(include_deleted=True)
            )
        )

    def _get_count_result_prefix(self) -> str:
        """Returns the prefix used for the count job run result.

        Returns:
            str. The prefix describing whether models were deleted or would be
            deleted.
        """
        if self.DATASTORE_UPDATES_ALLOWED:
            return 'LEARNER PLAYLIST MODELS DELETED'
        return 'LEARNER PLAYLIST MODELS TO DELETE'

    def run(self) -> beam.PCollection[job_run_result.JobRunResult]:
        """Deletes LearnerPlaylistModel entities from the datastore.

        Returns:
            PCollection. A PCollection containing the count of deleted models.
        """
        learner_playlist_models = self._get_learner_playlist_models()

        if self.DATASTORE_UPDATES_ALLOWED:
            unused_delete_result = (
                learner_playlist_models
                | 'Extract keys' >> beam.Map(lambda model: model.key)
                | 'Delete all models' >> ndb_io.DeleteModels()
            )

        return (
            learner_playlist_models
            | 'Count learner playlist models'
            >> job_result_transforms.CountObjectsToJobRunResult(
                self._get_count_result_prefix()
            )
        )


class DeleteLearnerPlaylistModelsJob(DeleteLearnerPlaylistModelsJobBase):
    """Job that deletes LearnerPlaylistModel entities."""

    DATASTORE_UPDATES_ALLOWED = True


class AuditDeleteLearnerPlaylistModelsJob(DeleteLearnerPlaylistModelsJobBase):
    """Job that audits LearnerPlaylistModel entities pending deletion."""

    pass
