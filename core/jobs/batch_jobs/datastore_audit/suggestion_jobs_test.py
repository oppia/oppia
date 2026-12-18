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

"""Tests for suggestion model validation jobs."""

from __future__ import annotations

import datetime

from core import feconf
from core.domain import change_domain, exp_domain, suggestion_registry
from core.jobs import job_test_utils
from core.jobs.batch_jobs.datastore_audit import suggestion_jobs
from core.jobs.types import (
    base_validation_errors,
    model_property,
    suggestion_validation_errors,
)
from core.platform import models

from typing import Dict, Final, Optional, Type

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import (
        exp_models,
        feedback_models,
        skill_models,
        suggestion_models,
        topic_models,
        user_models,
    )

(
    exp_models,
    feedback_models,
    skill_models,
    suggestion_models,
    topic_models,
    user_models,
) = models.Registry.import_models(
    [
        models.Names.EXPLORATION,
        models.Names.FEEDBACK,
        models.Names.SKILL,
        models.Names.SUGGESTION,
        models.Names.TOPIC,
        models.Names.USER,
    ]
)

VALID_CHANGE_CMD: Final[Dict[str, change_domain.AcceptableChangeDictTypes]] = {
    'cmd': exp_domain.CMD_ADD_WRITTEN_TRANSLATION,
    'state_name': 'Introduction',
    'content_id': 'content',
    'language_code': 'hi',
    'content_html': '<p>Original content.</p>',
    'translation_html': '<p>Translated content.</p>',
    'data_format': 'html',
}


class GeneralSuggestionModelValidationJobTests(job_test_utils.JobTestBase):
    """Tests GeneralSuggestionModelValidationJob."""

    JOB_CLASS: Type[suggestion_jobs.GeneralSuggestionModelValidationJob] = (
        suggestion_jobs.GeneralSuggestionModelValidationJob
    )

    AUTHOR_ID: Final = 'uid_%s' % ('a' * 32)
    REVIEWER_ID: Final = 'uid_%s' % ('b' * 32)
    PSEUDONYMOUS_AUTHOR_ID: Final = 'pid_%s' % ('c' * 32)
    PSEUDONYMOUS_REVIEWER_ID: Final = 'pid_%s' % ('d' * 32)
    EXP_ID: Final = 'exp_id_1'
    TOPIC_ID: Final = 'topic_id_123'
    SKILL_ID: Final = 'skill_id_123'
    QUESTION_ID: Final = 'question_id1'
    THREAD_ID: Final = 'exploration.exp_id_1.thread_1'

    def _create_user_settings_model(
        self, user_id: str, email: str, deleted: bool = False
    ) -> user_models.UserSettingsModel:
        """Creates a UserSettingsModel for testing."""
        return self.create_model(
            user_models.UserSettingsModel,
            id=user_id,
            email=email,
            deleted=deleted,
        )

    def _create_pending_deletion_request_model(
        self, user_id: str, email: str, deleted: bool = False
    ) -> user_models.PendingDeletionRequestModel:
        """Creates a PendingDeletionRequestModel for testing."""
        return self.create_model(
            user_models.PendingDeletionRequestModel,
            id=user_id,
            email=email,
            deleted=deleted,
        )

    def _create_exploration_model(
        self, exp_id: str = EXP_ID, deleted: bool = False
    ) -> exp_models.ExplorationModel:
        """Creates an ExplorationModel for testing."""
        return self.create_model(
            exp_models.ExplorationModel,
            id=exp_id,
            title='Sample Exploration',
            category='Algebra',
            states_schema_version=feconf.CURRENT_STATE_SCHEMA_VERSION,
            init_state_name='Introduction',
            next_content_id_index=1,
            deleted=deleted,
        )

    def _create_topic_model(
        self, topic_id: str = TOPIC_ID, deleted: bool = False
    ) -> topic_models.TopicModel:
        """Creates a TopicModel for testing."""
        return self.create_model(
            topic_models.TopicModel,
            id=topic_id,
            name='Sample Topic',
            canonical_name='sample topic',
            story_reference_schema_version=(
                feconf.CURRENT_STORY_REFERENCE_SCHEMA_VERSION
            ),
            subtopic_schema_version=feconf.CURRENT_SUBTOPIC_SCHEMA_VERSION,
            next_subtopic_id=1,
            language_code='en',
            url_fragment='sample-topic',
            page_title_fragment_for_web='Sample Topic',
            deleted=deleted,
        )

    def _create_skill_model(
        self, skill_id: str = SKILL_ID, deleted: bool = False
    ) -> skill_models.SkillModel:
        """Creates a SkillModel for testing."""
        return self.create_model(
            skill_models.SkillModel,
            id=skill_id,
            description='Sample Skill',
            misconceptions_schema_version=(
                feconf.CURRENT_MISCONCEPTIONS_SCHEMA_VERSION
            ),
            rubric_schema_version=feconf.CURRENT_RUBRIC_SCHEMA_VERSION,
            language_code='en',
            skill_contents_schema_version=(
                feconf.CURRENT_SKILL_CONTENTS_SCHEMA_VERSION
            ),
            next_misconception_id=0,
            all_questions_merged=False,
            deleted=deleted,
        )

    def _create_feedback_thread_model(
        self,
        thread_id: str = THREAD_ID,
        entity_type: str = feconf.ENTITY_TYPE_EXPLORATION,
        entity_id: str = EXP_ID,
        has_suggestion: bool = True,
        deleted: bool = False,
    ) -> feedback_models.GeneralFeedbackThreadModel:
        """Creates a GeneralFeedbackThreadModel for testing."""
        return self.create_model(
            feedback_models.GeneralFeedbackThreadModel,
            id=thread_id,
            entity_type=entity_type,
            entity_id=entity_id,
            original_author_id=self.AUTHOR_ID,
            status=feedback_models.STATUS_CHOICES_OPEN,
            subject='Suggestion from a learner',
            has_suggestion=has_suggestion,
            deleted=deleted,
        )

    def _create_suggestion_model(
        self,
        suggestion_id: str = THREAD_ID,
        suggestion_type: str = feconf.SUGGESTION_TYPE_TRANSLATE_CONTENT,
        target_type: str = feconf.ENTITY_TYPE_EXPLORATION,
        target_id: str = EXP_ID,
        status: str = suggestion_models.STATUS_ACCEPTED,
        author_id: str = AUTHOR_ID,
        final_reviewer_id: Optional[str] = REVIEWER_ID,
        change_cmd: Optional[
            Dict[str, change_domain.AcceptableChangeDictTypes]
        ] = None,
        score_category: str = 'translation.Algebra',
        language_code: Optional[str] = 'hi',
        deleted: bool = False,
    ) -> suggestion_models.GeneralSuggestionModel:
        """Creates a GeneralSuggestionModel for testing."""
        return self.create_model(
            suggestion_models.GeneralSuggestionModel,
            id=suggestion_id,
            suggestion_type=suggestion_type,
            target_type=target_type,
            target_id=target_id,
            target_version_at_submission=1,
            status=status,
            author_id=author_id,
            final_reviewer_id=final_reviewer_id,
            change_cmd=(
                dict(VALID_CHANGE_CMD) if change_cmd is None else change_cmd
            ),
            score_category=score_category,
            language_code=language_code,
            edited_by_reviewer=False,
            deleted=deleted,
        )

    def _put_valid_exploration_dependencies(self) -> None:
        """Stores valid user, exploration, and feedback thread models."""
        self.put_multi(
            [
                self._create_user_settings_model(
                    self.AUTHOR_ID, 'author@example.com'
                ),
                self._create_user_settings_model(
                    self.REVIEWER_ID, 'reviewer@example.com'
                ),
                self._create_exploration_model(),
                self._create_feedback_thread_model(),
            ]
        )

    def test_valid_translation_suggestion_produces_no_errors(self) -> None:
        self._put_valid_exploration_dependencies()
        self.put_multi([self._create_suggestion_model()])

        self.assert_job_output_is([])

    def test_valid_edit_state_content_suggestion_produces_no_errors(
        self,
    ) -> None:
        self._put_valid_exploration_dependencies()
        change_cmd: Dict[str, change_domain.AcceptableChangeDictTypes] = {
            'cmd': exp_domain.CMD_EDIT_STATE_PROPERTY,
            'state_name': 'Introduction',
            'property_name': exp_domain.STATE_PROPERTY_CONTENT,
            'new_value': {'content_id': 'content', 'html': '<p>New</p>'},
            'old_value': {'content_id': 'content', 'html': '<p>Old</p>'},
        }
        self.put_multi(
            [
                self._create_suggestion_model(
                    suggestion_type=feconf.SUGGESTION_TYPE_EDIT_STATE_CONTENT,
                    change_cmd=change_cmd,
                    score_category='content.Algebra',
                    language_code=None,
                )
            ]
        )

        self.assert_job_output_is([])

    def test_in_review_suggestion_with_no_reviewer_produces_no_errors(
        self,
    ) -> None:
        self._put_valid_exploration_dependencies()
        self.put_multi(
            [
                self._create_suggestion_model(
                    status=suggestion_models.STATUS_IN_REVIEW,
                    final_reviewer_id=None,
                )
            ]
        )

        self.assert_job_output_is([])

    def test_resubmitted_in_review_suggestion_retaining_reviewer_is_valid(
        self,
    ) -> None:
        self._put_valid_exploration_dependencies()
        self.put_multi(
            [
                self._create_suggestion_model(
                    status=suggestion_models.STATUS_IN_REVIEW,
                    final_reviewer_id=self.REVIEWER_ID,
                )
            ]
        )

        self.assert_job_output_is([])

    def test_accepted_suggestion_missing_final_reviewer_id_is_reported(
        self,
    ) -> None:
        self._put_valid_exploration_dependencies()
        suggestion = self._create_suggestion_model(
            status=suggestion_models.STATUS_ACCEPTED,
            final_reviewer_id=None,
        )
        self.put_multi([suggestion])
        expected_error = (
            suggestion_validation_errors.MissingFinalReviewerIdError(suggestion)
        )

        self.assert_job_output_is(
            [{'MissingFinalReviewerIdError': [expected_error.stderr]}]
        )
        # Ensure job is read-only and does not mutate stored suggestion.
        stored = suggestion_models.GeneralSuggestionModel.get_by_id(
            suggestion.id
        )
        # Ruling out the possibility of None for mypy type checking.
        assert stored is not None
        self.assertIsNone(stored.final_reviewer_id)

    def test_rejected_suggestion_missing_final_reviewer_id_is_reported(
        self,
    ) -> None:
        self._put_valid_exploration_dependencies()
        suggestion = self._create_suggestion_model(
            status=suggestion_models.STATUS_REJECTED,
            final_reviewer_id=None,
        )
        self.put_multi([suggestion])
        expected_error = (
            suggestion_validation_errors.MissingFinalReviewerIdError(suggestion)
        )

        self.assert_job_output_is(
            [{'MissingFinalReviewerIdError': [expected_error.stderr]}]
        )

    def test_rejected_suggestion_empty_final_reviewer_id_is_reported(
        self,
    ) -> None:
        self._put_valid_exploration_dependencies()
        suggestion = self._create_suggestion_model(
            status=suggestion_models.STATUS_REJECTED,
            final_reviewer_id='',
        )
        self.put_multi([suggestion])
        expected_missing = (
            suggestion_validation_errors.MissingFinalReviewerIdError(suggestion)
        )
        expected_domain = base_validation_errors.ModelDomainObjectValidateError(
            suggestion,
            'Expected final_reviewer_id to be in a valid user ID format, '
            'received ',
        )

        self.assert_job_output_is(
            [
                {'MissingFinalReviewerIdError': [expected_missing.stderr]},
                {'ModelDomainObjectValidateError': [expected_domain.stderr]},
            ]
        )

    def test_system_user_final_reviewer_id_is_valid(self) -> None:
        self._put_valid_exploration_dependencies()
        self.put_multi(
            [
                self._create_suggestion_model(
                    status=suggestion_models.STATUS_REJECTED,
                    final_reviewer_id=feconf.SUGGESTION_BOT_USER_ID,
                )
            ]
        )

        self.assert_job_output_is([])

    def test_pseudonymous_author_and_reviewer_ids_are_valid(self) -> None:
        self.put_multi(
            [
                self._create_exploration_model(),
                self._create_feedback_thread_model(),
                self._create_suggestion_model(
                    author_id=self.PSEUDONYMOUS_AUTHOR_ID,
                    final_reviewer_id=self.PSEUDONYMOUS_REVIEWER_ID,
                ),
            ]
        )

        self.assert_job_output_is([])

    def test_deleted_user_with_pending_deletion_request_is_valid(self) -> None:
        self.put_multi(
            [
                self._create_user_settings_model(
                    self.AUTHOR_ID, 'author@example.com', deleted=True
                ),
                self._create_pending_deletion_request_model(
                    self.AUTHOR_ID, 'author@example.com'
                ),
                self._create_pending_deletion_request_model(
                    self.REVIEWER_ID, 'reviewer@example.com'
                ),
                self._create_exploration_model(),
                self._create_feedback_thread_model(),
                self._create_suggestion_model(),
            ]
        )

        self.assert_job_output_is([])

    def test_missing_author_and_reviewer_without_pending_deletion_are_reported(
        self,
    ) -> None:
        self.put_multi(
            [
                self._create_user_settings_model(
                    self.AUTHOR_ID, 'author@example.com', deleted=True
                ),
                self._create_exploration_model(),
                self._create_feedback_thread_model(),
            ]
        )
        suggestion = self._create_suggestion_model()
        self.put_multi([suggestion])
        suggestion_model_cls = suggestion_models.GeneralSuggestionModel
        expected_errors = sorted(
            [
                base_validation_errors.ModelRelationshipError(
                    id_property=model_property.ModelProperty(
                        suggestion_model_cls,
                        suggestion_model_cls.author_id,
                    ),
                    model=suggestion,
                    target_kind='UserSettingsModel',
                    target_id=self.AUTHOR_ID,
                ).stderr,
                base_validation_errors.ModelRelationshipError(
                    id_property=model_property.ModelProperty(
                        suggestion_model_cls,
                        suggestion_model_cls.final_reviewer_id,
                    ),
                    model=suggestion,
                    target_kind='UserSettingsModel',
                    target_id=self.REVIEWER_ID,
                ).stderr,
            ]
        )

        self.assert_job_output_is([{'ModelRelationshipError': expected_errors}])

    def test_system_user_author_id_reports_domain_error_without_crash(
        self,
    ) -> None:
        self._put_valid_exploration_dependencies()
        suggestion = self._create_suggestion_model(
            author_id=feconf.SUGGESTION_BOT_USER_ID
        )
        self.put_multi([suggestion])
        expected_domain = base_validation_errors.ModelDomainObjectValidateError(
            suggestion,
            'Expected author_id to be in a valid user ID format, '
            'received %s' % feconf.SUGGESTION_BOT_USER_ID,
        )

        self.assert_job_output_is(
            [{'ModelDomainObjectValidateError': [expected_domain.stderr]}]
        )

    def test_missing_feedback_thread_is_reported(self) -> None:
        self.put_multi(
            [
                self._create_user_settings_model(
                    self.AUTHOR_ID, 'author@example.com'
                ),
                self._create_user_settings_model(
                    self.REVIEWER_ID, 'reviewer@example.com'
                ),
                self._create_exploration_model(),
            ]
        )
        suggestion = self._create_suggestion_model()
        self.put_multi([suggestion])
        expected_error = base_validation_errors.ModelRelationshipError(
            id_property=model_property.ModelProperty(
                suggestion_models.GeneralSuggestionModel,
                suggestion_models.GeneralSuggestionModel.id,
            ),
            model=suggestion,
            target_kind='GeneralFeedbackThreadModel',
            target_id=suggestion.id,
        )

        self.assert_job_output_is(
            [{'ModelRelationshipError': [expected_error.stderr]}]
        )

    def test_mismatched_feedback_thread_reports_all_inconsistencies(
        self,
    ) -> None:
        self.put_multi(
            [
                self._create_user_settings_model(
                    self.AUTHOR_ID, 'author@example.com'
                ),
                self._create_user_settings_model(
                    self.REVIEWER_ID, 'reviewer@example.com'
                ),
                self._create_exploration_model(),
                self._create_feedback_thread_model(
                    entity_type=feconf.ENTITY_TYPE_TOPIC,
                    entity_id='other_entity',
                    has_suggestion=False,
                    deleted=True,
                ),
            ]
        )
        suggestion = self._create_suggestion_model()
        self.put_multi([suggestion])
        mismatch_error = (
            suggestion_validation_errors.SuggestionFeedbackThreadMismatchError
        )
        expected_errors = sorted(
            [
                mismatch_error(
                    suggestion,
                    'Associated GeneralFeedbackThreadModel is marked as '
                    'deleted.',
                ).stderr,
                mismatch_error(
                    suggestion, 'Feedback thread has_suggestion must be True.'
                ).stderr,
                mismatch_error(
                    suggestion,
                    'Feedback thread entity_type \'topic\' does not match '
                    'suggestion target_type \'exploration\'.',
                ).stderr,
                mismatch_error(
                    suggestion,
                    'Feedback thread entity_id \'other_entity\' does not match '
                    'suggestion target_id \'%s\'.' % self.EXP_ID,
                ).stderr,
            ]
        )

        self.assert_job_output_is(
            [{'SuggestionFeedbackThreadMismatchError': expected_errors}]
        )

    def test_deleted_exploration_target_is_reported(self) -> None:
        self.put_multi(
            [
                self._create_user_settings_model(
                    self.AUTHOR_ID, 'author@example.com'
                ),
                self._create_user_settings_model(
                    self.REVIEWER_ID, 'reviewer@example.com'
                ),
                self._create_exploration_model(deleted=True),
                self._create_feedback_thread_model(),
            ]
        )
        suggestion = self._create_suggestion_model()
        self.put_multi([suggestion])
        expected_error = base_validation_errors.ModelRelationshipError(
            id_property=model_property.ModelProperty(
                suggestion_models.GeneralSuggestionModel,
                suggestion_models.GeneralSuggestionModel.target_id,
            ),
            model=suggestion,
            target_kind='ExplorationModel',
            target_id=self.EXP_ID,
        )

        self.assert_job_output_is(
            [{'ModelRelationshipError': [expected_error.stderr]}]
        )

    def test_existing_topic_target_produces_no_errors(self) -> None:
        thread_id = 'topic.%s.thread_1' % self.TOPIC_ID
        self.put_multi(
            [
                self._create_user_settings_model(
                    self.AUTHOR_ID, 'author@example.com'
                ),
                self._create_user_settings_model(
                    self.REVIEWER_ID, 'reviewer@example.com'
                ),
                self._create_topic_model(),
                self._create_feedback_thread_model(
                    thread_id=thread_id,
                    entity_type=feconf.ENTITY_TYPE_TOPIC,
                    entity_id=self.TOPIC_ID,
                ),
                self._create_suggestion_model(
                    suggestion_id=thread_id,
                    target_type=feconf.ENTITY_TYPE_TOPIC,
                    target_id=self.TOPIC_ID,
                    score_category='translation.topic',
                ),
            ]
        )

        self.assert_job_output_is([])

    def test_missing_topic_target_is_reported(self) -> None:
        missing_topic_id = 'missing_topic'
        missing_thread_id = 'topic.%s.thread_2' % missing_topic_id
        missing_suggestion = self._create_suggestion_model(
            suggestion_id=missing_thread_id,
            target_type=feconf.ENTITY_TYPE_TOPIC,
            target_id=missing_topic_id,
            score_category='translation.topic',
        )
        self.put_multi(
            [
                self._create_user_settings_model(
                    self.AUTHOR_ID, 'author@example.com'
                ),
                self._create_user_settings_model(
                    self.REVIEWER_ID, 'reviewer@example.com'
                ),
                self._create_feedback_thread_model(
                    thread_id=missing_thread_id,
                    entity_type=feconf.ENTITY_TYPE_TOPIC,
                    entity_id=missing_topic_id,
                ),
                missing_suggestion,
            ]
        )
        expected_error = base_validation_errors.ModelRelationshipError(
            id_property=model_property.ModelProperty(
                suggestion_models.GeneralSuggestionModel,
                suggestion_models.GeneralSuggestionModel.target_id,
            ),
            model=missing_suggestion,
            target_kind='TopicModel',
            target_id=missing_topic_id,
        )

        self.assert_job_output_is(
            [{'ModelRelationshipError': [expected_error.stderr]}]
        )

    def test_skill_target_missing_is_flagged_only_when_in_review(self) -> None:
        thread_in_review = 'skill.%s.thread_1' % self.SKILL_ID
        thread_accepted = 'skill.%s.thread_2' % self.SKILL_ID
        thread_rejected = 'skill.%s.thread_3' % self.SKILL_ID
        in_review_suggestion = self._create_suggestion_model(
            suggestion_id=thread_in_review,
            target_type=feconf.ENTITY_TYPE_SKILL,
            target_id=self.SKILL_ID,
            status=suggestion_models.STATUS_IN_REVIEW,
            final_reviewer_id=None,
            score_category='translation.skill',
        )
        self.put_multi(
            [
                self._create_user_settings_model(
                    self.AUTHOR_ID, 'author@example.com'
                ),
                self._create_user_settings_model(
                    self.REVIEWER_ID, 'reviewer@example.com'
                ),
                self._create_feedback_thread_model(
                    thread_id=thread_in_review,
                    entity_type=feconf.ENTITY_TYPE_SKILL,
                    entity_id=self.SKILL_ID,
                ),
                self._create_feedback_thread_model(
                    thread_id=thread_accepted,
                    entity_type=feconf.ENTITY_TYPE_SKILL,
                    entity_id=self.SKILL_ID,
                ),
                self._create_feedback_thread_model(
                    thread_id=thread_rejected,
                    entity_type=feconf.ENTITY_TYPE_SKILL,
                    entity_id=self.SKILL_ID,
                ),
                in_review_suggestion,
                self._create_suggestion_model(
                    suggestion_id=thread_accepted,
                    target_type=feconf.ENTITY_TYPE_SKILL,
                    target_id=self.SKILL_ID,
                    status=suggestion_models.STATUS_ACCEPTED,
                    score_category='translation.skill',
                ),
                self._create_suggestion_model(
                    suggestion_id=thread_rejected,
                    target_type=feconf.ENTITY_TYPE_SKILL,
                    target_id=self.SKILL_ID,
                    status=suggestion_models.STATUS_REJECTED,
                    score_category='translation.skill',
                ),
            ]
        )
        expected_error = base_validation_errors.ModelRelationshipError(
            id_property=model_property.ModelProperty(
                suggestion_models.GeneralSuggestionModel,
                suggestion_models.GeneralSuggestionModel.target_id,
            ),
            model=in_review_suggestion,
            target_kind='SkillModel',
            target_id=self.SKILL_ID,
        )

        self.assert_job_output_is(
            [{'ModelRelationshipError': [expected_error.stderr]}]
        )

    def test_existing_skill_target_when_in_review_produces_no_errors(
        self,
    ) -> None:
        thread_id = 'skill.%s.thread_1' % self.SKILL_ID
        self.put_multi(
            [
                self._create_user_settings_model(
                    self.AUTHOR_ID, 'author@example.com'
                ),
                self._create_skill_model(),
                self._create_feedback_thread_model(
                    thread_id=thread_id,
                    entity_type=feconf.ENTITY_TYPE_SKILL,
                    entity_id=self.SKILL_ID,
                ),
                self._create_suggestion_model(
                    suggestion_id=thread_id,
                    target_type=feconf.ENTITY_TYPE_SKILL,
                    target_id=self.SKILL_ID,
                    status=suggestion_models.STATUS_IN_REVIEW,
                    final_reviewer_id=None,
                    score_category='translation.skill',
                ),
            ]
        )

        self.assert_job_output_is([])

    def test_missing_question_target_is_allowed(self) -> None:
        thread_id = 'question.%s.thread_1' % self.QUESTION_ID
        self.put_multi(
            [
                self._create_user_settings_model(
                    self.AUTHOR_ID, 'author@example.com'
                ),
                self._create_feedback_thread_model(
                    thread_id=thread_id,
                    entity_type=feconf.ENTITY_TYPE_QUESTION,
                    entity_id=self.QUESTION_ID,
                ),
                self._create_suggestion_model(
                    suggestion_id=thread_id,
                    target_type=feconf.ENTITY_TYPE_QUESTION,
                    target_id=self.QUESTION_ID,
                    status=suggestion_models.STATUS_IN_REVIEW,
                    final_reviewer_id=None,
                    score_category='translation.question',
                ),
            ]
        )

        self.assert_job_output_is([])

    def test_malformed_change_cmd_and_empty_target_id_do_not_crash(
        self,
    ) -> None:
        self._put_valid_exploration_dependencies()
        bad_thread_id = 'exploration..thread_bad'
        malformed_suggestion = self._create_suggestion_model(
            suggestion_id=bad_thread_id,
            target_id='',
            author_id='',
            change_cmd={'invalid': 'payload'},
        )
        self.put_multi(
            [
                self._create_feedback_thread_model(
                    thread_id=bad_thread_id,
                    entity_id='',
                ),
                malformed_suggestion,
                self._create_suggestion_model(),
            ]
        )
        expected_error = base_validation_errors.ModelDomainObjectValidateError(
            malformed_suggestion, 'Missing cmd key in change dict'
        )

        self.assert_job_output_is(
            [{'ModelDomainObjectValidateError': [expected_error.stderr]}]
        )

    def test_empty_target_id_with_valid_change_cmd_is_reported(self) -> None:
        self._put_valid_exploration_dependencies()
        bad_thread_id = 'exploration..thread_empty_target'
        suggestion = self._create_suggestion_model(
            suggestion_id=bad_thread_id,
            target_id='',
        )
        self.put_multi(
            [
                self._create_feedback_thread_model(
                    thread_id=bad_thread_id,
                    entity_id='',
                ),
                suggestion,
            ]
        )
        expected_error = base_validation_errors.ModelDomainObjectValidateError(
            suggestion,
            'Expected target_id to be non-empty, received empty string',
        )

        self.assert_job_output_is(
            [{'ModelDomainObjectValidateError': [expected_error.stderr]}]
        )
        # Ensure job is read-only and does not mutate stored suggestion.
        stored = suggestion_models.GeneralSuggestionModel.get_by_id(
            suggestion.id
        )
        # Ruling out the possibility of None for mypy type checking.
        assert stored is not None
        self.assertEqual(stored.target_id, '')

    def test_unknown_suggestion_and_target_types_are_handled_safely(
        self,
    ) -> None:
        suggestion = self._create_suggestion_model()
        job = suggestion_jobs.GeneralSuggestionModelValidationJob(self.pipeline)
        with self.swap(
            suggestion_registry, 'SUGGESTION_TYPES_TO_DOMAIN_CLASSES', {}
        ):
            errors = list(job.validate_domain_object(suggestion))
        self.assertEqual(len(errors), 1)
        self.assertIsInstance(
            errors[0], base_validation_errors.ModelDomainObjectValidateError
        )
        with self.swap(suggestion_jobs, 'TARGET_TYPE_TO_TARGET_MODEL', {}):
            self.assertEqual(
                list(job.validate_target_reference(suggestion)), []
            )

    def test_deleted_suggestion_and_unrelated_models_are_skipped(self) -> None:
        deleted_suggestion = self._create_suggestion_model(
            status=suggestion_models.STATUS_REJECTED,
            final_reviewer_id=None,
            deleted=True,
        )
        unrelated_model = self._create_exploration_model()
        self.put_multi([deleted_suggestion, unrelated_model])

        self.assert_job_output_is([])

    def test_inconsistent_timestamps_produces_error(self) -> None:
        self._put_valid_exploration_dependencies()
        now = datetime.datetime.now()
        suggestion = self._create_suggestion_model()
        suggestion.created_on = now + datetime.timedelta(days=1)
        suggestion.last_updated = now
        self.put_multi([suggestion])

        self.assert_job_output_is(
            [
                {
                    'InconsistentTimestampsError': [
                        base_validation_errors.InconsistentTimestampsError(
                            suggestion
                        ).stderr
                    ]
                }
            ]
        )
