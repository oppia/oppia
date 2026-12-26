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

"""Validation jobs for user models."""

from __future__ import annotations

from core import utils
from core.domain import user_domain
from core.jobs.batch_jobs.datastore_audit import base_validation_jobs
from core.jobs.types import (
    base_validation_errors,
    job_run_result,
    model_property,
    user_validation_errors,
)
from core.platform import models

from typing import Callable, Iterator, List

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import (
        base_models,
        datastore_services,
        topic_models,
        user_models,
    )

(base_models, topic_models, user_models) = models.Registry.import_models(
    [models.Names.BASE_MODEL, models.Names.TOPIC, models.Names.USER]
)

datastore_services = models.Registry.import_datastore_services()


class LearnerGoalsModelValidationJob(base_validation_jobs.BaseValidationJob):
    """Validates LearnerGoalsModel instances."""

    def get_validation_fns(
        self,
    ) -> List[
        Callable[[base_models.BaseModel], Iterator[job_run_result.JobRunResult]]
    ]:
        return [
            self.validate_user_relation,
            self.validate_topic_relations,
            self.validate_topics_to_learn_are_not_learnt,
        ]

    def get_validate_domain_object_fn(
        self,
    ) -> Callable[
        [base_models.BaseModel], Iterator[job_run_result.JobRunResult]
    ]:
        return self.validate_domain_object

    def validate_domain_object(
        self, model: base_models.BaseModel
    ) -> Iterator[base_validation_errors.ModelDomainObjectValidateError]:
        """Validates the LearnerGoals domain object of the model.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            ModelDomainObjectValidateError. The domain validation error.
        """
        if not isinstance(model, user_models.LearnerGoalsModel):
            return
        domain_object = user_domain.LearnerGoals(
            model.id, model.topic_ids_to_learn, model.topic_ids_to_master
        )
        try:
            domain_object.validate()
        except utils.ValidationError as e:
            yield base_validation_errors.ModelDomainObjectValidateError(
                model, str(e)
            )

    def validate_user_relation(
        self, model: base_models.BaseModel
    ) -> Iterator[base_validation_errors.ModelRelationshipError]:
        """Validates that a UserSettingsModel exists for the model ID, which
        is the ID of the user.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            ModelRelationshipError. The error for a missing user.
        """
        if not isinstance(model, user_models.LearnerGoalsModel):
            return

        with datastore_services.get_ndb_context():
            user_settings_model = user_models.UserSettingsModel.get(
                model.id, strict=False
            )
        if user_settings_model is None:
            yield base_validation_errors.ModelRelationshipError(
                model_property.ModelProperty(
                    user_models.LearnerGoalsModel,
                    user_models.LearnerGoalsModel.id,
                ),
                model,
                'UserSettingsModel',
                model.id,
            )

    def validate_topic_relations(
        self, model: base_models.BaseModel
    ) -> Iterator[base_validation_errors.ModelRelationshipError]:
        """Validates that every topic in topic_ids_to_learn and
        topic_ids_to_master has an existing TopicModel.

        Topics that were unpublished after the learner added them are not
        reported, since the learner dashboard already hides them.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            ModelRelationshipError. The error for each missing topic.
        """
        if not isinstance(model, user_models.LearnerGoalsModel):
            return

        for topic_ids_property in (
            user_models.LearnerGoalsModel.topic_ids_to_learn,
            user_models.LearnerGoalsModel.topic_ids_to_master,
        ):
            id_property = model_property.ModelProperty(
                user_models.LearnerGoalsModel, topic_ids_property
            )
            # IDs that are not non-empty strings cannot be looked up in the
            # datastore, and are reported by the domain object validation.
            # Duplicates are also reported there, so each missing topic is
            # only reported once here.
            topic_ids = list(
                dict.fromkeys(
                    topic_id
                    for topic_id in id_property.yield_value_from_model(model)
                    if isinstance(topic_id, str) and topic_id
                )
            )
            if not topic_ids:
                continue
            with datastore_services.get_ndb_context():
                topic_models_list = topic_models.TopicModel.get_multi(topic_ids)
            for topic_id, topic_model in zip(topic_ids, topic_models_list):
                if topic_model is None:
                    yield base_validation_errors.ModelRelationshipError(
                        id_property, model, 'TopicModel', topic_id
                    )

    def validate_topics_to_learn_are_not_learnt(
        self, model: base_models.BaseModel
    ) -> Iterator[user_validation_errors.LearntTopicInLearnerGoalsError]:
        """Validates that no topic in topic_ids_to_learn is in the user's
        learnt topics. A topic is removed from the learner goals when it is
        marked as learnt, and a learnt topic cannot be added to the goals.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            LearntTopicInLearnerGoalsError. The error for topics to learn that
            have already been learnt.
        """
        if not isinstance(model, user_models.LearnerGoalsModel):
            return

        with datastore_services.get_ndb_context():
            completed_activities_model = (
                user_models.CompletedActivitiesModel.get(model.id, strict=False)
            )
        if completed_activities_model is None:
            return

        learnt_topic_ids = sorted(
            set(model.topic_ids_to_learn)
            & set(completed_activities_model.learnt_topic_ids)
        )
        if learnt_topic_ids:
            yield user_validation_errors.LearntTopicInLearnerGoalsError(
                model, learnt_topic_ids
            )
