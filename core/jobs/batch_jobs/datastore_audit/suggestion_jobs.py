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

"""Validation jobs for suggestion models."""

from __future__ import annotations

from core import feconf, utils
from core.domain import suggestion_registry
from core.jobs.batch_jobs.datastore_audit import base_validation_jobs
from core.jobs.types import (
    base_validation_errors,
    job_run_result,
    model_property,
    suggestion_validation_errors,
)
from core.platform import models

from typing import Callable, Dict, Iterator, List, Optional, Type

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import (
        base_models,
        datastore_services,
        exp_models,
        feedback_models,
        question_models,
        skill_models,
        suggestion_models,
        topic_models,
        user_models,
    )

(
    base_models,
    exp_models,
    feedback_models,
    question_models,
    skill_models,
    suggestion_models,
    topic_models,
    user_models,
) = models.Registry.import_models(
    [
        models.Names.BASE_MODEL,
        models.Names.EXPLORATION,
        models.Names.FEEDBACK,
        models.Names.QUESTION,
        models.Names.SKILL,
        models.Names.SUGGESTION,
        models.Names.TOPIC,
        models.Names.USER,
    ]
)

datastore_services = models.Registry.import_datastore_services()

TARGET_TYPE_TO_TARGET_MODEL: Dict[str, Type[base_models.BaseModel]] = {
    feconf.ENTITY_TYPE_EXPLORATION: exp_models.ExplorationModel,
    feconf.ENTITY_TYPE_QUESTION: question_models.QuestionModel,
    feconf.ENTITY_TYPE_SKILL: skill_models.SkillModel,
    feconf.ENTITY_TYPE_TOPIC: topic_models.TopicModel,
}


class GeneralSuggestionModelValidationJob(
    base_validation_jobs.BaseValidationJob
):
    """Read-only validation job for GeneralSuggestionModel instances."""

    def get_validation_fns(
        self,
    ) -> List[
        Callable[[base_models.BaseModel], Iterator[job_run_result.JobRunResult]]
    ]:
        return [
            self.validate_final_reviewer_id,
            self.validate_feedback_thread,
            self.validate_user_references,
            self.validate_target_reference,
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
        """Validates the domain object represented by a suggestion model.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            ModelDomainObjectValidateError. The domain validation error.
        """
        if (
            not isinstance(model, suggestion_models.GeneralSuggestionModel)
            or model.deleted
        ):
            return

        suggestion_domain_class = (
            suggestion_registry.SUGGESTION_TYPES_TO_DOMAIN_CLASSES.get(
                model.suggestion_type
            )
        )
        if suggestion_domain_class is None:
            yield base_validation_errors.ModelDomainObjectValidateError(
                model,
                'Expected suggestion_type to be among allowed choices, '
                'received %s' % model.suggestion_type,
            )
            return

        # Construct the domain object directly rather than calling
        # suggestion_services.get_suggestion_from_model so that malformed stored
        # suggestion records are reported instead of aborting the audit job.
        try:
            domain_object = suggestion_domain_class(
                model.id,
                model.target_id,
                model.target_version_at_submission,
                model.status,
                model.author_id,
                model.final_reviewer_id,
                model.change_cmd,
                model.score_category,
                model.language_code,
                model.edited_by_reviewer,
                model.last_updated,
                model.created_on,
                target_type=model.target_type,
            )
            domain_object.validate()
        except (utils.ValidationError, KeyError, TypeError, ValueError) as err:
            yield base_validation_errors.ModelDomainObjectValidateError(
                model, str(err)
            )

    def validate_final_reviewer_id(
        self, model: base_models.BaseModel
    ) -> Iterator[suggestion_validation_errors.MissingFinalReviewerIdError]:
        """Validates that accepted and rejected suggestions have a reviewer ID.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            MissingFinalReviewerIdError. Error when an accepted or rejected
            suggestion has a missing or empty final_reviewer_id.
        """
        if (
            not isinstance(model, suggestion_models.GeneralSuggestionModel)
            or model.deleted
        ):
            return

        # Resubmitted rejected suggestions return to STATUS_IN_REVIEW while
        # retaining their previous final_reviewer_id, so in-review suggestions
        # are allowed to have either None or a retained reviewer ID.
        if model.status in (
            suggestion_models.STATUS_ACCEPTED,
            suggestion_models.STATUS_REJECTED,
        ) and (
            model.final_reviewer_id is None
            or not utils.is_user_id_valid(
                model.final_reviewer_id,
                allow_system_user_id=True,
                allow_pseudonymous_id=True,
            )
        ):
            yield suggestion_validation_errors.MissingFinalReviewerIdError(
                model
            )

    def validate_feedback_thread(
        self, model: base_models.BaseModel
    ) -> Iterator[job_run_result.JobRunResult]:
        """Validates the reverse relationship to GeneralFeedbackThreadModel.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            JobRunResult. Relationship or mismatch errors for the linked
            feedback thread.
        """
        if (
            not isinstance(model, suggestion_models.GeneralSuggestionModel)
            or model.deleted
        ):
            return

        # GeneralSuggestionModel.id is required to equal the linked thread ID;
        # get_by_id() guarantees the returned model has that exact ID.
        with datastore_services.get_ndb_context():
            thread_model: Optional[
                feedback_models.GeneralFeedbackThreadModel
            ] = feedback_models.GeneralFeedbackThreadModel.get_by_id(model.id)

        if thread_model is None:
            yield base_validation_errors.ModelRelationshipError(
                id_property=model_property.ModelProperty(
                    suggestion_models.GeneralSuggestionModel,
                    suggestion_models.GeneralSuggestionModel.id,
                ),
                model=model,
                target_kind='GeneralFeedbackThreadModel',
                target_id=model.id,
            )
            return

        mismatch_error = (
            suggestion_validation_errors.SuggestionFeedbackThreadMismatchError
        )
        if thread_model.deleted:
            yield mismatch_error(
                model,
                'Associated GeneralFeedbackThreadModel is marked as deleted.',
            )
        if not thread_model.has_suggestion:
            yield mismatch_error(
                model, 'Feedback thread has_suggestion must be True.'
            )
        if thread_model.entity_type != model.target_type:
            yield mismatch_error(
                model,
                'Feedback thread entity_type %r does not match suggestion '
                'target_type %r.'
                % (thread_model.entity_type, model.target_type),
            )
        if thread_model.entity_id != model.target_id:
            yield mismatch_error(
                model,
                'Feedback thread entity_id %r does not match suggestion '
                'target_id %r.' % (thread_model.entity_id, model.target_id),
            )

    def _validate_user_id_reference(
        self,
        model: suggestion_models.GeneralSuggestionModel,
        id_property: model_property.ModelProperty,
        user_id: str,
        allow_system_user_id: bool,
    ) -> Iterator[base_validation_errors.ModelRelationshipError]:
        """Validates a single user ID reference with wipeout exceptions.

        Args:
            model: GeneralSuggestionModel. The suggestion model being audited.
            id_property: ModelProperty. The user ID property on the model.
            user_id: str. The referenced user ID.
            allow_system_user_id: bool. Whether registered system user IDs are
                valid for this property.

        Yields:
            ModelRelationshipError. Error when a valid ordinary user ID has no
            active UserSettingsModel and no active wipeout request.
        """
        if not user_id:
            return
        if allow_system_user_id and user_id in feconf.SYSTEM_USERS:
            return
        # PseudonymizedUserModel entities are never stored in Datastore;
        # PseudonymizedUserModel.get_new_id() only returns a unique pid_ string.
        if utils.is_pseudonymous_id(user_id):
            return
        if not utils.is_user_id_valid(user_id):
            return

        with datastore_services.get_ndb_context():
            user_settings = user_models.UserSettingsModel.get_by_id(user_id)
        if user_settings is not None and not user_settings.deleted:
            return
        # During wipeout, pre_delete_user() marks UserSettingsModel.deleted
        # True while PendingDeletionRequestModel exists, and delete_user()
        # handles a missing UserSettingsModel prior to pseudonymization.
        with datastore_services.get_ndb_context():
            pending_deletion = (
                user_models.PendingDeletionRequestModel.get_by_id(user_id)
            )
        if pending_deletion is not None and not pending_deletion.deleted:
            return

        yield base_validation_errors.ModelRelationshipError(
            id_property=id_property,
            model=model,
            target_kind='UserSettingsModel',
            target_id=user_id,
        )

    def validate_user_references(
        self, model: base_models.BaseModel
    ) -> Iterator[base_validation_errors.ModelRelationshipError]:
        """Validates author_id and final_reviewer_id user references.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            ModelRelationshipError. Error for missing non-exempt user models.
        """
        if (
            not isinstance(model, suggestion_models.GeneralSuggestionModel)
            or model.deleted
        ):
            return

        yield from self._validate_user_id_reference(
            model,
            model_property.ModelProperty(
                suggestion_models.GeneralSuggestionModel,
                suggestion_models.GeneralSuggestionModel.author_id,
            ),
            model.author_id,
            allow_system_user_id=False,
        )
        if model.final_reviewer_id is not None:
            yield from self._validate_user_id_reference(
                model,
                model_property.ModelProperty(
                    suggestion_models.GeneralSuggestionModel,
                    suggestion_models.GeneralSuggestionModel.final_reviewer_id,
                ),
                model.final_reviewer_id,
                allow_system_user_id=True,
            )

    def validate_target_reference(
        self, model: base_models.BaseModel
    ) -> Iterator[base_validation_errors.ModelRelationshipError]:
        """Validates that the target model exists where deletion removes links.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            ModelRelationshipError. Error for missing or deleted targets where
            the deletion flow does not legitimately leave the suggestion.
        """
        if (
            not isinstance(model, suggestion_models.GeneralSuggestionModel)
            or model.deleted
        ):
            return

        target_model_class = TARGET_TYPE_TO_TARGET_MODEL.get(model.target_type)
        if target_model_class is None or not model.target_id:
            return

        # question_services.delete_question() does not delete or reject
        # suggestions targeting the deleted question.
        if model.target_type == feconf.ENTITY_TYPE_QUESTION:
            return

        # skill_services.delete_skill() auto-rejects in-review suggestions
        # without deleting accepted or rejected suggestions.
        if model.target_type == feconf.ENTITY_TYPE_SKILL and model.status in (
            suggestion_models.STATUS_ACCEPTED,
            suggestion_models.STATUS_REJECTED,
        ):
            return

        # exp_services.delete_explorations() and topic_services.delete_topic()
        # delete linked threads and suggestions via
        # feedback_services.delete_threads_for_multiple_entities().
        with datastore_services.get_ndb_context():
            target_model = target_model_class.get_by_id(model.target_id)

        if target_model is None or target_model.deleted:
            yield base_validation_errors.ModelRelationshipError(
                id_property=model_property.ModelProperty(
                    suggestion_models.GeneralSuggestionModel,
                    suggestion_models.GeneralSuggestionModel.target_id,
                ),
                model=model,
                target_kind=target_model_class.__name__,
                target_id=model.target_id,
            )
