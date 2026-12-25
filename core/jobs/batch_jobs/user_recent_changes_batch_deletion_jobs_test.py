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

"""Unit tests for jobs.batch_jobs.user_recent_changes_batch_deletion_jobs."""

from __future__ import annotations

from core.jobs import job_test_utils
from core.jobs.batch_jobs import user_recent_changes_batch_deletion_jobs
from core.jobs.types import job_run_result
from core.platform import models

from typing import Final, Type

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import user_models

(user_models,) = models.Registry.import_models([models.Names.USER])


class DeleteUserRecentChangesBatchModelsJobTests(job_test_utils.JobTestBase):
    """Tests for DeleteUserRecentChangesBatchModelsJob."""

    JOB_CLASS: Type[
        user_recent_changes_batch_deletion_jobs.DeleteUserRecentChangesBatchModelsJob
    ] = user_recent_changes_batch_deletion_jobs.DeleteUserRecentChangesBatchModelsJob

    USER_ID_1: Final = 'user_id_1'
    USER_ID_2: Final = 'user_id_2'

    def _create_user_recent_changes_batch_model(
        self, user_id: str, deleted: bool = False
    ) -> user_models.UserRecentChangesBatchModel:
        """Creates a UserRecentChangesBatchModel for the given user.

        Args:
            user_id: str. The ID of the user that the model belongs to.
            deleted: bool. Whether the model is marked as deleted.

        Returns:
            UserRecentChangesBatchModel. The created model.
        """
        return self.create_model(
            user_models.UserRecentChangesBatchModel,
            id=user_id,
            output=[
                {
                    'type': 'exploration_commit',
                    'activity_id': 'exp_id',
                    'activity_title': 'Exploration title',
                    'last_updated_ms': 1000000000000.0,
                    'author_id': 'author_id',
                    'subject': 'Commit message',
                }
            ],
            job_queued_msec=1000000000000.0,
            deleted=deleted,
        )

    def test_run_with_no_models_produces_no_output(self) -> None:
        self.assert_job_output_is_empty()

    def test_run_with_models_deletes_them_and_reports_count(self) -> None:
        self.put_multi(
            [
                self._create_user_recent_changes_batch_model(self.USER_ID_1),
                self._create_user_recent_changes_batch_model(self.USER_ID_2),
            ]
        )

        self.assert_job_output_is(
            [
                job_run_result.JobRunResult(
                    stdout='USER RECENT CHANGES BATCH MODELS SUCCESS: 2'
                )
            ]
        )

        self.assertIsNone(
            user_models.UserRecentChangesBatchModel.get_by_id(self.USER_ID_1)
        )
        self.assertIsNone(
            user_models.UserRecentChangesBatchModel.get_by_id(self.USER_ID_2)
        )

    def test_run_with_model_marked_as_deleted_deletes_it(self) -> None:
        self.put_multi(
            [
                self._create_user_recent_changes_batch_model(
                    self.USER_ID_1, deleted=True
                )
            ]
        )

        self.assert_job_output_is(
            [
                job_run_result.JobRunResult(
                    stdout='USER RECENT CHANGES BATCH MODELS SUCCESS: 1'
                )
            ]
        )

        self.assertIsNone(
            user_models.UserRecentChangesBatchModel.get_by_id(self.USER_ID_1)
        )

    def test_run_with_other_user_models_does_not_delete_them(self) -> None:
        self.put_multi(
            [
                self._create_user_recent_changes_batch_model(self.USER_ID_1),
                self.create_model(
                    user_models.UserSettingsModel,
                    id=self.USER_ID_1,
                    email='test@example.com',
                ),
            ]
        )

        self.assert_job_output_is(
            [
                job_run_result.JobRunResult(
                    stdout='USER RECENT CHANGES BATCH MODELS SUCCESS: 1'
                )
            ]
        )

        self.assertIsNone(
            user_models.UserRecentChangesBatchModel.get_by_id(self.USER_ID_1)
        )
        self.assertIsNotNone(
            user_models.UserSettingsModel.get_by_id(self.USER_ID_1)
        )


class AuditDeleteUserRecentChangesBatchModelsJobTests(
    job_test_utils.JobTestBase
):
    """Tests for AuditDeleteUserRecentChangesBatchModelsJob."""

    JOB_CLASS: Type[
        user_recent_changes_batch_deletion_jobs.AuditDeleteUserRecentChangesBatchModelsJob
    ] = user_recent_changes_batch_deletion_jobs.AuditDeleteUserRecentChangesBatchModelsJob

    USER_ID_1: Final = 'user_id_1'
    USER_ID_2: Final = 'user_id_2'

    def test_run_with_no_models_produces_no_output(self) -> None:
        self.assert_job_output_is_empty()

    def test_run_with_models_reports_count_without_deleting(self) -> None:
        self.put_multi(
            [
                self.create_model(
                    user_models.UserRecentChangesBatchModel,
                    id=self.USER_ID_1,
                    output=[],
                    job_queued_msec=1000000000000.0,
                ),
                self.create_model(
                    user_models.UserRecentChangesBatchModel,
                    id=self.USER_ID_2,
                    output=[],
                    job_queued_msec=1000000000000.0,
                ),
            ]
        )

        self.assert_job_output_is(
            [
                job_run_result.JobRunResult(
                    stdout='USER RECENT CHANGES BATCH MODELS SUCCESS: 2'
                )
            ]
        )

        self.assertIsNotNone(
            user_models.UserRecentChangesBatchModel.get_by_id(self.USER_ID_1)
        )
        self.assertIsNotNone(
            user_models.UserRecentChangesBatchModel.get_by_id(self.USER_ID_2)
        )
