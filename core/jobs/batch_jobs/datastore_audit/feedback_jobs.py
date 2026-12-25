# Copyright 2026 The Oppia Authors. All Rights Reserved.
#
# Licensed under the Apache License, Version 2.0 (the "License");
# you may not use this file except in compliance with the License.
# You may obtain a copy of the License at
#
#      http://www.apache.org/licenses/LICENSE-2.0
#
# Unless required by applicable law or agreed to in writing, software
# distributed under the License is distributed on an "AS IS" BASIS,
# WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
# See the License for the specific language governing permissions and
# limitations under the License.

"""Validation jobs for feedback models."""

from __future__ import annotations

from core import feconf, utils
from core.domain import feedback_domain
from core.jobs.batch_jobs.datastore_audit import base_validation_jobs
from core.jobs.types import (
    base_validation_errors,
    feedback_validation_errors,
    job_run_result,
    model_property,
)
from core.platform import models

import apache_beam as beam
from typing import Callable, Dict, Iterator, List, Optional, Type

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import (
        base_models,
        blog_models,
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
    blog_models,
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
        models.Names.BLOG,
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
    feconf.ENTITY_TYPE_BLOG_POST: blog_models.BlogPostModel,
    feconf.ENTITY_TYPE_EXPLORATION: exp_models.ExplorationModel,
    feconf.ENTITY_TYPE_QUESTION: question_models.QuestionModel,
    feconf.ENTITY_TYPE_SKILL: skill_models.SkillModel,
    feconf.ENTITY_TYPE_TOPIC: topic_models.TopicModel,
}


class GeneralFeedbackThreadModelValidationJob(
    base_validation_jobs.BaseValidationJob
):
    """Validates GeneralFeedbackThreadModel instances."""

    def run(self) -> beam.PCollection[job_run_result.JobRunResult]:
        """Reports grouped validation errors and an aggregate count."""
        results = super().run()

        errors = results | 'Select feedback errors' >> beam.Filter(
            lambda result: bool(result.stderr)
        )

        skipped = results | 'Select skipped feedback histories' >> beam.Filter(
            lambda result: bool(result.stdout)
        )

        skipped_summary = (
            skipped
            | 'Count skipped feedback histories'
            >> beam.combiners.Count.Globally()
            | 'Report nonzero skipped counts'
            >> beam.Filter(lambda count: count > 0)
            | 'Format skipped feedback summary'
            >> beam.Map(
                lambda count: job_run_result.JobRunResult.as_stdout(
                    f'Feedback histories skipped: {count}'
                )
            )
        )

        summary = (
            errors
            | 'Count feedback validation error groups'
            >> beam.combiners.Count.Globally()
            | 'Report feedback validation summary'
            >> beam.Map(
                lambda count: job_run_result.JobRunResult.as_stdout(
                    f'Feedback validation error groups: {count}'
                )
            )
        )

        return (
            errors,
            summary,
            skipped_summary,
        ) | 'Combine feedback validation results' >> beam.Flatten()

    def get_model_query(self) -> datastore_services.Query:
        """Returns only feedback thread models for validation."""
        return feedback_models.GeneralFeedbackThreadModel.get_all(
            include_deleted=True
        )

    def get_validation_fns(
        self,
    ) -> List[
        Callable[[base_models.BaseModel], Iterator[job_run_result.JobRunResult]]
    ]:
        return [
            self.validate_target_model,
            self.validate_message_history,
            self.validate_suggestion,
        ]

    def validate_domain_object(
        self, model: base_models.BaseModel
    ) -> Iterator[base_validation_errors.ModelDomainObjectValidateError]:
        """Validates the domain object represented by a feedback thread."""
        if not isinstance(model, feedback_models.GeneralFeedbackThreadModel):
            return

        domain_object = feedback_domain.FeedbackThread(
            model.id,
            model.entity_type,
            model.entity_id,
            None,
            model.original_author_id,
            model.status,
            model.subject,
            model.summary,
            model.has_suggestion,
            model.message_count,
            model.created_on,
            model.last_updated,
            model.last_nonempty_message_text,
            model.last_nonempty_message_author_id,
        )
        try:
            domain_object.validate()
        except utils.ValidationError as error:
            yield base_validation_errors.ModelDomainObjectValidateError(
                model, str(error)
            )

    def get_validate_domain_object_fn(
        self,
    ) -> Callable[
        [base_models.BaseModel], Iterator[job_run_result.JobRunResult]
    ]:
        return self.validate_domain_object

    def validate_target_model(
        self, model: base_models.BaseModel
    ) -> Iterator[base_validation_errors.ModelRelationshipError]:
        """Validates that the thread's target entity exists."""
        if (
            not isinstance(model, feedback_models.GeneralFeedbackThreadModel)
            or model.deleted
        ):
            return

        # Invalid entity IDs are reported by domain validation.
        if not isinstance(model.entity_id, str) or not model.entity_id:
            return

        target_model_class = TARGET_TYPE_TO_TARGET_MODEL.get(model.entity_type)
        with datastore_services.get_ndb_context():
            target_is_missing = (
                target_model_class is not None
                and target_model_class.get_by_id(model.entity_id) is None
            )
        if target_model_class is not None and target_is_missing:
            yield base_validation_errors.ModelRelationshipError(
                id_property=model_property.ModelProperty(
                    feedback_models.GeneralFeedbackThreadModel,
                    feedback_models.GeneralFeedbackThreadModel.entity_id,
                ),
                model=model,
                target_kind=target_model_class.__name__,
                target_id=model.entity_id,
            )

    def _validate_user_ids(
        self,
        model: feedback_models.GeneralFeedbackThreadModel,
        message_models: List[feedback_models.GeneralFeedbackMessageModel],
    ) -> Iterator[base_validation_errors.ModelRelationshipError]:
        """Validates regular user IDs referenced by the thread and messages.

        Args:
            model: GeneralFeedbackThreadModel. The thread being validated.
            message_models: list(GeneralFeedbackMessageModel). The complete
                message history for the thread.

        Yields:
            ModelRelationshipError. An error for each missing regular user.
        """
        author_ids = list(
            dict.fromkeys(
                author_id
                for author_id in [
                    model.original_author_id,
                    model.last_nonempty_message_author_id,
                ]
                + [message.author_id for message in message_models]
                if author_id is not None
                and not utils.is_pseudonymous_id(author_id)
                and (
                    author_id not in feconf.SYSTEM_USERS
                    or author_id == model.original_author_id
                )
            )
        )
        with datastore_services.get_ndb_context():
            author_models = user_models.UserSettingsModel.get_multi(author_ids)
        author_model_by_id = dict(zip(author_ids, author_models))
        for author_id, property_obj in (
            (
                model.original_author_id,
                feedback_models.GeneralFeedbackThreadModel.original_author_id,
            ),
            (
                model.last_nonempty_message_author_id,
                feedback_models.GeneralFeedbackThreadModel.last_nonempty_message_author_id,
            ),
        ):
            if (
                author_id is not None
                and not utils.is_pseudonymous_id(author_id)
                and (
                    author_id not in feconf.SYSTEM_USERS
                    or property_obj
                    is feedback_models.GeneralFeedbackThreadModel.original_author_id
                )
                and author_model_by_id[author_id] is None
            ):
                yield base_validation_errors.ModelRelationshipError(
                    id_property=model_property.ModelProperty(
                        feedback_models.GeneralFeedbackThreadModel, property_obj
                    ),
                    model=model,
                    target_kind='UserSettingsModel',
                    target_id=author_id,
                )
        for message_model in message_models:
            author_id = message_model.author_id
            if (
                author_id is not None
                and not utils.is_pseudonymous_id(author_id)
                and author_id not in feconf.SYSTEM_USERS
                and author_model_by_id[author_id] is None
            ):
                yield base_validation_errors.ModelRelationshipError(
                    id_property=model_property.ModelProperty(
                        feedback_models.GeneralFeedbackMessageModel,
                        feedback_models.GeneralFeedbackMessageModel.author_id,
                    ),
                    model=message_model,
                    target_kind='UserSettingsModel',
                    target_id=author_id,
                )

    def _get_complete_message_history(
        self, thread_id: str
    ) -> List[feedback_models.GeneralFeedbackMessageModel]:
        """Returns all messages, including deleted ones, without a row cap."""
        with datastore_services.get_ndb_context():
            messages: List[feedback_models.GeneralFeedbackMessageModel] = list(
                feedback_models.GeneralFeedbackMessageModel.get_all(
                    include_deleted=True
                )
                .filter(
                    feedback_models.GeneralFeedbackMessageModel.thread_id
                    == thread_id
                )
                .fetch()
            )
        return sorted(messages, key=lambda message: int(message.message_id))

    def validate_message_history(
        self, model: base_models.BaseModel
    ) -> Iterator[job_run_result.JobRunResult]:
        """Validates message identity, sequence, and thread cache fields."""
        if (
            not isinstance(model, feedback_models.GeneralFeedbackThreadModel)
            or model.deleted
        ):
            return

        messages = self._get_complete_message_history(model.id)

        # Avoid reporting stale validation errors when a thread changes
        # while its message history is being retrieved.
        with datastore_services.get_ndb_context():
            current_model = (
                feedback_models.GeneralFeedbackThreadModel.get_by_id(
                    model.id,
                    use_cache=False,
                    use_global_cache=False,
                )
            )

        if (
            current_model is None
            or current_model.deleted
            or current_model.message_count != model.message_count
            or current_model.last_updated != model.last_updated
        ):
            yield job_run_result.JobRunResult.as_stdout(
                'Feedback history validation skipped due to concurrent changes.'
            )
            return

        yield from self._validate_user_ids(model, messages)

        if not messages:
            yield feedback_validation_errors.FeedbackThreadMessageHistoryError(
                model, 'Active feedback thread has no initial message.'
            )

        if model.message_count != len(messages):
            yield feedback_validation_errors.FeedbackThreadCachedValueError(
                model,
                'message_count=%s does not match the independently counted '
                'message total %s.' % (model.message_count, len(messages)),
            )

        for expected_id, message in enumerate(messages):
            expected_full_id = '%s.%s' % (model.id, message.message_id)
            if message.thread_id != model.id or message.id != expected_full_id:
                yield feedback_validation_errors.FeedbackThreadMessageHistoryError(
                    model,
                    'Message %s does not belong to thread %s.'
                    % (message.id, model.id),
                )
            if message.message_id != expected_id:
                yield feedback_validation_errors.FeedbackThreadMessageHistoryError(
                    model,
                    'Message IDs are not a contiguous zero-based sequence.',
                )

        latest_status: Optional[str] = None
        latest_subject: Optional[str] = None
        latest_nonempty_message: Optional[
            feedback_models.GeneralFeedbackMessageModel
        ] = None
        for message in messages:
            if message.message_id == 0 and (
                message.updated_status is None
                or message.updated_subject is None
            ):
                yield (
                    feedback_validation_errors.FeedbackThreadMessageHistoryError(
                        model,
                        'First message must specify status and subject.',
                    )
                )
            if message.updated_status is not None:
                latest_status = message.updated_status
            if message.updated_subject is not None:
                latest_subject = message.updated_subject
            if message.text:
                latest_nonempty_message = message

        if latest_status is not None and model.status != latest_status:
            yield feedback_validation_errors.FeedbackThreadCachedValueError(
                model, 'Cached status does not match the latest message update.'
            )
        if latest_subject is not None and model.subject != latest_subject:
            yield feedback_validation_errors.FeedbackThreadCachedValueError(
                model,
                'Cached subject does not match the latest message update.',
            )

        expected_text = (
            latest_nonempty_message.text
            if latest_nonempty_message is not None
            else None
        )
        expected_author_id = (
            latest_nonempty_message.author_id
            if latest_nonempty_message is not None
            else None
        )
        if model.last_nonempty_message_text != expected_text:
            yield feedback_validation_errors.FeedbackThreadCachedValueError(
                model, 'Cached last non-empty message text is stale.'
            )
        if model.last_nonempty_message_author_id != expected_author_id:
            yield feedback_validation_errors.FeedbackThreadCachedValueError(
                model, 'Cached last non-empty message author is stale.'
            )

    def validate_suggestion(
        self, model: base_models.BaseModel
    ) -> Iterator[base_validation_errors.ModelRelationshipError]:
        """Validates that suggestion threads reference a suggestion."""
        if (
            not isinstance(model, feedback_models.GeneralFeedbackThreadModel)
            or model.deleted
            or not model.has_suggestion
        ):
            return

        with datastore_services.get_ndb_context():
            suggestion_model: Optional[
                suggestion_models.GeneralSuggestionModel
            ] = suggestion_models.GeneralSuggestionModel.get_by_id(model.id)
        if suggestion_model is None:
            yield base_validation_errors.ModelRelationshipError(
                id_property=model_property.ModelProperty(
                    feedback_models.GeneralFeedbackThreadModel,
                    feedback_models.GeneralFeedbackThreadModel.id,
                ),
                model=model,
                target_kind='GeneralSuggestionModel',
                target_id=model.id,
            )
