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

"""Unit tests for jobs.batch_jobs.datastore_audit.user_jobs."""

from __future__ import annotations

from core.jobs import job_test_utils
from core.jobs.batch_jobs.datastore_audit import base_validation_jobs, user_jobs
from core.jobs.types import (
    base_validation_errors,
    job_run_result,
    model_property,
    user_validation_errors,
)
from core.platform import models
from core.tests import test_utils

from typing import Final, List, Optional

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import user_models

(user_models,) = models.Registry.import_models([models.Names.USER])


class LearnerGoalsModelValidationJobTests(
    test_utils.GenericTestBase, job_test_utils.JobTestBase
):

    JOB_CLASS = user_jobs.LearnerGoalsModelValidationJob

    LEARNER_EMAIL: Final = 'learner@example.com'
    LEARNER_USERNAME: Final = 'learner'
    TOPIC_ID_1: Final = 'topic_id_1'
    TOPIC_ID_2: Final = 'topic_id_2'
    TOPIC_ID_3: Final = 'topic_id_3'
    MISSING_TOPIC_ID_1: Final = 'missing_topic_id_1'
    MISSING_TOPIC_ID_2: Final = 'missing_topic_id_2'
    # A valid user ID that does not belong to any signed-up user.
    MISSING_USER_ID: Final = 'uid_%s' % ('b' * 32)

    def setUp(self) -> None:
        super().setUp()
        self.signup(self.OWNER_EMAIL, self.OWNER_USERNAME)
        self.signup(self.LEARNER_EMAIL, self.LEARNER_USERNAME)
        self.owner_id = self.get_user_id_from_email(self.OWNER_EMAIL)
        self.learner_id = self.get_user_id_from_email(self.LEARNER_EMAIL)

        for index, topic_id in enumerate(
            (self.TOPIC_ID_1, self.TOPIC_ID_2, self.TOPIC_ID_3)
        ):
            self.save_new_topic(
                topic_id,
                self.owner_id,
                name='Topic %s' % index,
                abbreviated_name='topic-%s' % index,
                url_fragment='topic-%s' % 'abc'[index],
            )

    def _create_learner_goals_model(
        self,
        user_id: Optional[str] = None,
        topic_ids_to_learn: Optional[List[str]] = None,
        topic_ids_to_master: Optional[List[str]] = None,
    ) -> user_models.LearnerGoalsModel:
        """Creates a LearnerGoalsModel.

        Args:
            user_id: str|None. The ID of the user, which is also the model ID.
                Defaults to the learner.
            topic_ids_to_learn: list(str)|None. The topics to learn. Defaults
                to the first topic.
            topic_ids_to_master: list(str)|None. The topics to master.
                Defaults to no topics.

        Returns:
            LearnerGoalsModel. The created model.
        """
        return self.create_model(
            user_models.LearnerGoalsModel,
            id=self.learner_id if user_id is None else user_id,
            topic_ids_to_learn=(
                [self.TOPIC_ID_1]
                if topic_ids_to_learn is None
                else topic_ids_to_learn
            ),
            topic_ids_to_master=(
                [] if topic_ids_to_master is None else topic_ids_to_master
            ),
        )

    def _create_completed_activities_model(
        self, learnt_topic_ids: List[str]
    ) -> user_models.CompletedActivitiesModel:
        """Creates a CompletedActivitiesModel for the learner.

        Args:
            learnt_topic_ids: list(str). The topics that the learner has
                learnt.

        Returns:
            CompletedActivitiesModel. The created model.
        """
        return self.create_model(
            user_models.CompletedActivitiesModel,
            id=self.learner_id,
            learnt_topic_ids=learnt_topic_ids,
        )

    def _get_job_output(
        self, *errors: base_validation_errors.BaseValidationError
    ) -> job_run_result.JobRunResult:
        """Returns the job output for errors of a single type, in the format
        of BaseValidationJob.

        Args:
            *errors: BaseValidationError. The errors, all of the same type.

        Returns:
            JobRunResult. A result whose stderr maps the error type to its
            sorted, truncated error messages.
        """
        return job_run_result.JobRunResult.as_stderr(
            {
                errors[0].__class__.__name__: sorted(
                    error.stderr for error in errors
                )[: base_validation_jobs.ERROR_TRUNCATION_LIMIT]
            }
        )

    def test_empty_storage(self) -> None:
        self.assert_job_output_is_empty()

    def test_valid_model(self) -> None:
        self.put_multi(
            [
                self._create_learner_goals_model(
                    topic_ids_to_learn=[self.TOPIC_ID_1, self.TOPIC_ID_2],
                    topic_ids_to_master=[self.TOPIC_ID_3],
                ),
                self._create_completed_activities_model([self.TOPIC_ID_3]),
            ]
        )

        self.assert_job_output_is([])

    def test_valid_model_without_completed_activities(self) -> None:
        self.put_multi([self._create_learner_goals_model()])

        self.assert_job_output_is([])

    def test_valid_model_without_topics(self) -> None:
        self.put_multi(
            [self._create_learner_goals_model(topic_ids_to_learn=[])]
        )

        self.assert_job_output_is([])

    def test_invalid_domain_object(self) -> None:
        model = self._create_learner_goals_model(
            topic_ids_to_learn=[self.TOPIC_ID_1, self.TOPIC_ID_1]
        )
        self.put_multi([model])

        # The duplicated topic exists, so only the domain validation error is
        # reported.
        self.assert_job_output_is(
            [
                self._get_job_output(
                    base_validation_errors.ModelDomainObjectValidateError(
                        model,
                        'Expected topic_ids_to_learn to contain no '
                        'duplicates, but topic ID %s appears more than once'
                        % self.TOPIC_ID_1,
                    )
                ),
            ]
        )

    def test_empty_topic_id_is_only_reported_by_domain_validation(
        self,
    ) -> None:
        model = self._create_learner_goals_model(
            topic_ids_to_learn=[self.TOPIC_ID_1, '']
        )
        self.put_multi([model])

        # An empty topic ID cannot be looked up, so no relationship error is
        # reported for it.
        self.assert_job_output_is(
            [
                self._get_job_output(
                    base_validation_errors.ModelDomainObjectValidateError(
                        model,
                        'Expected every topic ID in topic_ids_to_learn to be '
                        'a non-empty string, received ',
                    )
                ),
            ]
        )

    def test_model_with_missing_user(self) -> None:
        model = self._create_learner_goals_model(user_id=self.MISSING_USER_ID)
        self.put_multi([model])

        self.assert_job_output_is(
            [
                self._get_job_output(
                    base_validation_errors.ModelRelationshipError(
                        model_property.ModelProperty(
                            user_models.LearnerGoalsModel,
                            user_models.LearnerGoalsModel.id,
                        ),
                        model,
                        'UserSettingsModel',
                        self.MISSING_USER_ID,
                    )
                ),
            ]
        )

    def test_model_with_missing_topics(self) -> None:
        model = self._create_learner_goals_model(
            topic_ids_to_learn=[self.MISSING_TOPIC_ID_1, self.TOPIC_ID_1],
            topic_ids_to_master=[self.MISSING_TOPIC_ID_2],
        )
        self.put_multi([model])

        self.assert_job_output_is(
            [
                self._get_job_output(
                    base_validation_errors.ModelRelationshipError(
                        model_property.ModelProperty(
                            user_models.LearnerGoalsModel,
                            user_models.LearnerGoalsModel.topic_ids_to_learn,
                        ),
                        model,
                        'TopicModel',
                        self.MISSING_TOPIC_ID_1,
                    ),
                    base_validation_errors.ModelRelationshipError(
                        model_property.ModelProperty(
                            user_models.LearnerGoalsModel,
                            user_models.LearnerGoalsModel.topic_ids_to_master,
                        ),
                        model,
                        'TopicModel',
                        self.MISSING_TOPIC_ID_2,
                    ),
                ),
            ]
        )

    def test_model_with_topic_to_learn_that_was_learnt(self) -> None:
        model = self._create_learner_goals_model(
            topic_ids_to_learn=[self.TOPIC_ID_1, self.TOPIC_ID_2]
        )
        self.put_multi(
            [
                model,
                self._create_completed_activities_model(
                    [self.TOPIC_ID_2, self.TOPIC_ID_3]
                ),
            ]
        )

        self.assert_job_output_is(
            [
                self._get_job_output(
                    user_validation_errors.LearntTopicInLearnerGoalsError(
                        model, [self.TOPIC_ID_2]
                    )
                ),
            ]
        )

    def test_model_with_several_errors(self) -> None:
        model = self._create_learner_goals_model(
            user_id=self.MISSING_USER_ID,
            topic_ids_to_learn=[self.MISSING_TOPIC_ID_1],
        )
        self.put_multi([model])

        self.assert_job_output_is(
            [
                self._get_job_output(
                    base_validation_errors.ModelRelationshipError(
                        model_property.ModelProperty(
                            user_models.LearnerGoalsModel,
                            user_models.LearnerGoalsModel.id,
                        ),
                        model,
                        'UserSettingsModel',
                        self.MISSING_USER_ID,
                    ),
                    base_validation_errors.ModelRelationshipError(
                        model_property.ModelProperty(
                            user_models.LearnerGoalsModel,
                            user_models.LearnerGoalsModel.topic_ids_to_learn,
                        ),
                        model,
                        'TopicModel',
                        self.MISSING_TOPIC_ID_1,
                    ),
                ),
            ]
        )
