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

"""Tests for user model validation jobs."""

from __future__ import annotations

import datetime

from core import feconf
from core.jobs import job_test_utils
from core.jobs.batch_jobs.datastore_audit import user_jobs
from core.jobs.types import (
    base_validation_errors,
    job_run_result,
    model_property,
    user_validation_errors,
)
from core.platform import models

from typing import List, Optional, Type

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import collection_models, exp_models, user_models

(collection_models, exp_models, user_models) = models.Registry.import_models(
    [models.Names.COLLECTION, models.Names.EXPLORATION, models.Names.USER]
)


class CollectionProgressModelValidationJobTests(job_test_utils.JobTestBase):
    """Tests CollectionProgressModelValidationJob."""

    JOB_CLASS: Type[user_jobs.CollectionProgressModelValidationJob] = (
        user_jobs.CollectionProgressModelValidationJob
    )
    USER_ID = 'uid_%s' % ('a' * feconf.USER_ID_RANDOM_PART_LENGTH)
    PSEUDONYMOUS_USER_ID = 'pid_%s' % ('a' * feconf.USER_ID_RANDOM_PART_LENGTH)
    COLLECTION_ID = 'collection_1'
    EXPLORATION_ID = 'exploration_1'

    def _create_user_model(
        self, user_id: str = USER_ID
    ) -> user_models.UserSettingsModel:
        """Creates a UserSettingsModel for testing."""
        return self.create_model(
            user_models.UserSettingsModel,
            id=user_id,
            username='username',
            email='user@example.com',
        )

    def _create_collection_model(
        self, collection_id: str = COLLECTION_ID
    ) -> collection_models.CollectionModel:
        """Creates a CollectionModel for testing."""
        return self.create_model(
            collection_models.CollectionModel,
            id=collection_id,
            title='Collection Title',
            category='Category',
        )

    def _create_exploration_model(
        self, exploration_id: str = EXPLORATION_ID
    ) -> exp_models.ExplorationModel:
        """Creates an ExplorationModel for testing."""
        return self.create_model(
            exp_models.ExplorationModel,
            id=exploration_id,
            title='Exploration Title',
            category='Category',
            init_state_name='Introduction',
        )

    def _create_progress_model(
        self,
        model_id: Optional[str] = None,
        user_id: str = USER_ID,
        collection_id: str = COLLECTION_ID,
        completed_explorations: Optional[List[str]] = None,
    ) -> user_models.CollectionProgressModel:
        """Creates a CollectionProgressModel for testing."""
        return self.create_model(
            user_models.CollectionProgressModel,
            id=model_id or '%s.%s' % (user_id, collection_id),
            user_id=user_id,
            collection_id=collection_id,
            completed_explorations=completed_explorations or [],
        )

    def test_valid_collection_progress_produces_no_errors(self) -> None:
        user_model = self._create_user_model()
        collection_model = self._create_collection_model()
        exploration_model = self._create_exploration_model()
        progress_model = self._create_progress_model(
            completed_explorations=[self.EXPLORATION_ID]
        )
        self.put_multi(
            [user_model, collection_model, exploration_model, progress_model]
        )

        self.assert_job_output_is([])

    def test_valid_pseudonymous_and_system_users_produce_no_errors(
        self,
    ) -> None:
        collection_model = self._create_collection_model()
        pseudo_progress = self._create_progress_model(
            user_id=self.PSEUDONYMOUS_USER_ID
        )
        system_progress = self._create_progress_model(
            user_id=feconf.SYSTEM_COMMITTER_ID
        )
        self.put_multi(
            [
                collection_model,
                pseudo_progress,
                system_progress,
            ]
        )

        self.assert_job_output_is([])

    def test_malformed_pseudonymous_user_id_produces_domain_error(self) -> None:
        collection_model = self._create_collection_model()
        pseudo_progress = self._create_progress_model(user_id='pid_invalid')
        self.put_multi([collection_model, pseudo_progress])

        expected_error = base_validation_errors.ModelDomainObjectValidateError(
            pseudo_progress,
            'Invalid user ID: pid_invalid',
        )
        self.assert_job_output_is(
            [
                job_run_result.JobRunResult.as_stderr(
                    {'ModelDomainObjectValidateError': [expected_error.stderr]},
                    use_repr=True,
                )
            ]
        )

    def test_mismatched_model_id_produces_error(self) -> None:
        user_model = self._create_user_model()
        collection_model = self._create_collection_model()
        progress_model = self._create_progress_model(model_id='wrong.id')
        self.put_multi([user_model, collection_model, progress_model])

        expected_error = (
            user_validation_errors.InvalidCollectionProgressIdError(
                progress_model
            )
        )
        self.assert_job_output_is(
            [
                job_run_result.JobRunResult.as_stderr(
                    {
                        'InvalidCollectionProgressIdError': [
                            expected_error.stderr
                        ]
                    },
                    use_repr=True,
                )
            ]
        )

    def test_missing_user_model_produces_relationship_error(self) -> None:
        collection_model = self._create_collection_model()
        regular_progress = self._create_progress_model()
        self.put_multi([collection_model, regular_progress])

        regular_error = base_validation_errors.ModelRelationshipError(
            id_property=model_property.ModelProperty(
                user_models.CollectionProgressModel,
                user_models.CollectionProgressModel.user_id,
            ),
            model=regular_progress,
            target_kind='UserSettingsModel',
            target_id=self.USER_ID,
        )
        self.assert_job_output_is(
            [
                job_run_result.JobRunResult.as_stderr(
                    {'ModelRelationshipError': [regular_error.stderr]},
                    use_repr=True,
                )
            ]
        )

    def test_missing_collection_produces_relationship_error(self) -> None:
        user_model = self._create_user_model()
        progress_model = self._create_progress_model()
        self.put_multi([user_model, progress_model])

        expected_error = base_validation_errors.ModelRelationshipError(
            id_property=model_property.ModelProperty(
                user_models.CollectionProgressModel,
                user_models.CollectionProgressModel.collection_id,
            ),
            model=progress_model,
            target_kind='CollectionModel',
            target_id=self.COLLECTION_ID,
        )
        self.assert_job_output_is(
            [
                job_run_result.JobRunResult.as_stderr(
                    {'ModelRelationshipError': [expected_error.stderr]},
                    use_repr=True,
                )
            ]
        )

    def test_missing_exploration_produces_relationship_error(self) -> None:
        user_model = self._create_user_model()
        collection_model = self._create_collection_model()
        progress_model = self._create_progress_model(
            completed_explorations=['missing_exp']
        )
        self.put_multi([user_model, collection_model, progress_model])

        expected_error = base_validation_errors.ModelRelationshipError(
            id_property=model_property.ModelProperty(
                user_models.CollectionProgressModel,
                user_models.CollectionProgressModel.completed_explorations,
            ),
            model=progress_model,
            target_kind='ExplorationModel',
            target_id='missing_exp',
        )
        self.assert_job_output_is(
            [
                job_run_result.JobRunResult.as_stderr(
                    {'ModelRelationshipError': [expected_error.stderr]},
                    use_repr=True,
                )
            ]
        )

    def test_invalid_domain_object_produces_error(self) -> None:
        user_model = self._create_user_model()
        collection_model = self._create_collection_model()
        exploration_model = self._create_exploration_model()
        progress_model = self._create_progress_model(
            completed_explorations=[self.EXPLORATION_ID, self.EXPLORATION_ID]
        )
        self.put_multi(
            [user_model, collection_model, exploration_model, progress_model]
        )

        expected_error = base_validation_errors.ModelDomainObjectValidateError(
            progress_model,
            'Completed explorations must not contain duplicate IDs.',
        )
        self.assert_job_output_is(
            [
                job_run_result.JobRunResult.as_stderr(
                    {'ModelDomainObjectValidateError': [expected_error.stderr]},
                    use_repr=True,
                )
            ]
        )

    def test_inconsistent_timestamps_produces_error(self) -> None:
        now = datetime.datetime.now()
        user_model = self._create_user_model()
        collection_model = self._create_collection_model()
        progress_model = self._create_progress_model()
        progress_model.created_on = now + datetime.timedelta(days=1)
        progress_model.last_updated = now
        self.put_multi([user_model, collection_model, progress_model])

        self.assert_job_output_is(
            [
                job_run_result.JobRunResult.as_stderr(
                    {
                        'InconsistentTimestampsError': [
                            base_validation_errors.InconsistentTimestampsError(
                                progress_model
                            ).stderr
                        ]
                    },
                    use_repr=True,
                )
            ]
        )
