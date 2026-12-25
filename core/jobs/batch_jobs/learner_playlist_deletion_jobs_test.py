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

"""Unit tests for jobs.batch_jobs.learner_playlist_deletion_jobs."""

from __future__ import annotations

from core.jobs import job_test_utils
from core.jobs.batch_jobs import learner_playlist_deletion_jobs
from core.jobs.types import job_run_result
from core.platform import models

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import user_models

(user_models,) = models.Registry.import_models([models.Names.USER])


class DeleteLearnerPlaylistModelsJobTests(job_test_utils.JobTestBase):
    """Tests for DeleteLearnerPlaylistModelsJob."""

    JOB_CLASS = learner_playlist_deletion_jobs.DeleteLearnerPlaylistModelsJob

    def test_job_with_no_models(self) -> None:
        self.assert_job_output_is_empty()

    def test_job_deletes_learner_playlist_models(self) -> None:
        model_1 = self.create_model(
            user_models.LearnerPlaylistModel,
            id='user_1',
            exploration_ids=['exp_1'],
            collection_ids=['col_1'],
        )
        model_2 = self.create_model(
            user_models.LearnerPlaylistModel,
            id='user_2',
            exploration_ids=['exp_2'],
            collection_ids=[],
        )
        model_1.update_timestamps()
        model_2.update_timestamps()
        self.put_multi([model_1, model_2])

        self.assert_job_output_is(
            [
                job_run_result.JobRunResult.as_stdout(
                    'LEARNER PLAYLIST MODELS DELETED SUCCESS: 2'
                )
            ]
        )

        self.assertIsNone(user_models.LearnerPlaylistModel.get_by_id('user_1'))
        self.assertIsNone(user_models.LearnerPlaylistModel.get_by_id('user_2'))


class AuditDeleteLearnerPlaylistModelsJobTests(job_test_utils.JobTestBase):
    """Tests for AuditDeleteLearnerPlaylistModelsJob."""

    JOB_CLASS = (
        learner_playlist_deletion_jobs.AuditDeleteLearnerPlaylistModelsJob
    )

    def test_job_with_no_models(self) -> None:
        self.assert_job_output_is_empty()

    def test_job_reports_learner_playlist_models_without_deleting(self) -> None:
        model_1 = self.create_model(
            user_models.LearnerPlaylistModel,
            id='user_1',
            exploration_ids=['exp_1'],
            collection_ids=['col_1'],
        )
        model_2 = self.create_model(
            user_models.LearnerPlaylistModel,
            id='user_2',
            exploration_ids=['exp_2'],
            collection_ids=[],
        )
        model_1.update_timestamps()
        model_2.update_timestamps()
        self.put_multi([model_1, model_2])

        self.assert_job_output_is(
            [
                job_run_result.JobRunResult.as_stdout(
                    'LEARNER PLAYLIST MODELS TO DELETE SUCCESS: 2'
                )
            ]
        )

        self.assertIsNotNone(
            user_models.LearnerPlaylistModel.get_by_id('user_1')
        )
        self.assertIsNotNone(
            user_models.LearnerPlaylistModel.get_by_id('user_2')
        )
