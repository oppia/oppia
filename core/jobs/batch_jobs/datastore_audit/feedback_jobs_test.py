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

"""Tests for feedback model validation jobs."""

from __future__ import annotations

import datetime

from core import feconf
from core.jobs import job_test_utils
from core.jobs.batch_jobs.datastore_audit import (
    base_validation_jobs,
    feedback_jobs,
)
from core.jobs.types import job_run_result
from core.platform import models

import apache_beam as beam
from typing import List, Optional, Type

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import (
        blog_models,
        exp_models,
        feedback_models,
        suggestion_models,
        user_models,
    )

(
    blog_models,
    exp_models,
    feedback_models,
    suggestion_models,
    user_models,
) = models.Registry.import_models(
    [
        models.Names.BLOG,
        models.Names.EXPLORATION,
        models.Names.FEEDBACK,
        models.Names.SUGGESTION,
        models.Names.USER,
    ]
)


class GeneralFeedbackThreadModelValidationJobTests(job_test_utils.JobTestBase):
    """Tests GeneralFeedbackThreadModelValidationJob."""

    JOB_CLASS: Type[feedback_jobs.GeneralFeedbackThreadModelValidationJob] = (
        feedback_jobs.GeneralFeedbackThreadModelValidationJob
    )
    EXP_ID = 'exp_id'
    THREAD_ID = 'exploration.exp_id.thread_id'
    OWNER_ID = 'uid_%s' % ('a' * 32)

    def setUp(self) -> None:
        super().setUp()
        self.owner_id = self.OWNER_ID
        self.put_multi(
            [
                self.create_model(
                    user_models.UserSettingsModel,
                    id=self.owner_id,
                    email='owner@example.com',
                ),
                self.create_model(
                    exp_models.ExplorationModel,
                    id=self.EXP_ID,
                    title='Title',
                    category='Category',
                    init_state_name='Introduction',
                ),
            ]
        )

    def create_thread(
        self,
        message_count: int = 1,
        has_suggestion: bool = False,
        original_author_id: Optional[str] = None,
        entity_id: str = EXP_ID,
    ) -> feedback_models.GeneralFeedbackThreadModel:
        """Creates a valid feedback thread model."""
        thread_id = 'exploration.%s.thread_id' % entity_id
        return self.create_model(
            feedback_models.GeneralFeedbackThreadModel,
            id=thread_id,
            entity_type=feconf.ENTITY_TYPE_EXPLORATION,
            entity_id=entity_id,
            original_author_id=original_author_id or self.owner_id,
            status=feedback_models.STATUS_CHOICES_OPEN,
            subject='Subject',
            summary=None,
            has_suggestion=has_suggestion,
            message_count=message_count,
            last_nonempty_message_text='Text' if message_count else None,
            last_nonempty_message_author_id=(
                self.owner_id if message_count else None
            ),
        )

    def create_message(
        self,
        message_id: int = 0,
        thread_id: Optional[str] = None,
        text: Optional[str] = 'Text',
        author_id: Optional[str] = None,
        updated_status: Optional[str] = feedback_models.STATUS_CHOICES_OPEN,
        updated_subject: Optional[str] = 'Subject',
        full_message_id: Optional[str] = None,
    ) -> feedback_models.GeneralFeedbackMessageModel:
        """Creates a feedback message model."""
        selected_thread_id = thread_id or self.THREAD_ID
        return self.create_model(
            feedback_models.GeneralFeedbackMessageModel,
            id=(
                full_message_id
                if full_message_id is not None
                else '%s.%s' % (selected_thread_id, message_id)
            ),
            thread_id=selected_thread_id,
            message_id=message_id,
            author_id=author_id or self.owner_id,
            updated_status=updated_status,
            updated_subject=updated_subject,
            text=text,
            received_via_email=False,
        )

    def assert_error_names_are(self, expected_error_names: List[str]) -> None:
        """Asserts validation error groups and the aggregate summary."""
        results = self.run_job() | 'Extract validation results' >> beam.Map(
            lambda result: (
                result.stdout
                if result.stdout
                else result.stderr.split(chr(39), 2)[1]
            )
        )

        expected_results = expected_error_names + [
            f'Feedback validation error groups: {len(expected_error_names)}'
        ]

        self.assert_pcoll_equal(results, expected_results)

    def test_unrelated_model_timestamp_error_is_ignored(self) -> None:
        now = datetime.datetime.now()
        unrelated_model = self.create_model(
            exp_models.ExplorationModel,
            id='unrelated_exp',
            title='Unrelated exploration',
            category='Category',
            init_state_name='Introduction',
            created_on=now + datetime.timedelta(days=1),
            last_updated=now,
        )
        self.put_multi(
            [
                unrelated_model,
                self.create_thread(),
                self.create_message(),
            ]
        )

        self.assert_job_output_is(
            [
                job_run_result.JobRunResult.as_stdout(
                    'Feedback validation error groups: 0'
                )
            ]
        )

    def test_validate_domain_object_ignores_unrelated_model(self) -> None:
        unrelated_model = self.create_model(
            exp_models.ExplorationModel,
            id='unrelated_exp',
            title='Unrelated exploration',
            category='Category',
            init_state_name='Introduction',
        )
        job = self.JOB_CLASS(beam.Pipeline())

        results = list(job.validate_domain_object(unrelated_model))

        self.assertEqual(results, [])

    def test_valid_thread_produces_no_errors(self) -> None:
        self.put_multi([self.create_thread(), self.create_message()])
        self.assert_job_output_is(
            [
                job_run_result.JobRunResult.as_stdout(
                    'Feedback validation error groups: 0'
                )
            ]
        )

    def test_active_thread_without_messages_produces_history_error(
        self,
    ) -> None:
        thread = self.create_thread(message_count=0)
        self.put_multi([thread])
        self.assert_error_names_are(['FeedbackThreadMessageHistoryError'])

    def test_missing_history_with_stale_count_produces_errors(
        self,
    ) -> None:
        thread = self.create_thread(message_count=1)
        self.put_multi([thread])
        self.assert_error_names_are(
            [
                'FeedbackThreadCachedValueError',
                'FeedbackThreadMessageHistoryError',
            ]
        )

    def test_missing_target_produces_relationship_error(self) -> None:
        thread = self.create_thread(entity_id='missing')
        self.put_multi([thread, self.create_message(thread_id=thread.id)])
        self.assert_error_names_are(['ModelRelationshipError'])

    def test_empty_entity_id_produces_domain_validation_error(self) -> None:
        thread = self.create_thread(entity_id='')
        message = self.create_message(thread_id=thread.id)
        self.put_multi([thread, message])

        self.assert_error_names_are(['ModelDomainObjectValidateError'])

    def test_missing_regular_user_produces_relationship_error(self) -> None:
        thread = self.create_thread(original_author_id='uid_%s' % ('b' * 32))
        self.put_multi([thread, self.create_message()])
        self.assert_error_names_are(['ModelRelationshipError'])

    def test_system_message_author_does_not_require_user_model(self) -> None:
        thread = self.create_thread()
        thread.last_nonempty_message_author_id = feconf.SUGGESTION_BOT_USER_ID
        message = self.create_message(author_id=feconf.SUGGESTION_BOT_USER_ID)
        self.put_multi([thread, message])
        self.assert_job_output_is(
            [
                job_run_result.JobRunResult.as_stdout(
                    'Feedback validation error groups: 0'
                )
            ]
        )

    def test_missing_message_author_produces_relationship_error(self) -> None:
        self.put_multi(
            [
                self.create_thread(),
                self.create_message(author_id='uid_%s' % ('b' * 32)),
            ]
        )
        self.assert_error_names_are(
            ['FeedbackThreadCachedValueError', 'ModelRelationshipError']
        )

    def test_pseudonymous_user_does_not_require_user_model(self) -> None:
        thread = self.create_thread(
            message_count=1,
            original_author_id='pid_%s' % ('a' * 32),
        )
        self.put_multi([thread, self.create_message()])
        self.assert_job_output_is(
            [
                job_run_result.JobRunResult.as_stdout(
                    'Feedback validation error groups: 0'
                )
            ]
        )

    def test_run_reports_skipped_histories_separately(self) -> None:
        warning = job_run_result.JobRunResult.as_stdout(
            'Feedback history validation skipped due to concurrent changes.'
        )
        error = job_run_result.JobRunResult.as_stderr(
            {'FeedbackThreadCachedValueError': ['Invalid message count']}
        )

        def mock_base_run(
            job: base_validation_jobs.BaseValidationJob,
        ) -> beam.PCollection[job_run_result.JobRunResult]:
            return job.pipeline | 'Create mock validation results' >> (
                beam.Create([warning, warning, error])
            )

        with self.swap(
            base_validation_jobs.BaseValidationJob,
            'run',
            mock_base_run,
        ):
            self.assert_job_output_is(
                [
                    error,
                    job_run_result.JobRunResult.as_stdout(
                        'Feedback validation error groups: 1'
                    ),
                    job_run_result.JobRunResult.as_stdout(
                        'Feedback histories skipped: 2'
                    ),
                ]
            )

    def test_changed_thread_skips_stale_history_validation(
        self,
    ) -> None:
        thread = self.create_thread()
        self.put_multi([thread, self.create_message()])

        stale_thread = self.create_thread(message_count=2)
        job = self.JOB_CLASS(beam.Pipeline())

        results = list(job.validate_message_history(stale_thread))

        self.assertEqual(
            results,
            [
                job_run_result.JobRunResult.as_stdout(
                    'Feedback history validation skipped due to concurrent changes.'
                )
            ],
        )

    def test_existing_blog_post_produces_no_errors(self) -> None:
        blog_id = 'blogpost0001'
        blog = self.create_model(
            blog_models.BlogPostModel,
            id=blog_id,
            author_id=self.owner_id,
            title='Test blog',
            content='Test content',
            url_fragment='test-blog',
        )
        thread = self.create_model(
            feedback_models.GeneralFeedbackThreadModel,
            id='blog_post.%s.thread_id' % blog_id,
            entity_type=feconf.ENTITY_TYPE_BLOG_POST,
            entity_id=blog_id,
            original_author_id=self.owner_id,
            status=feedback_models.STATUS_CHOICES_OPEN,
            subject='Subject',
            has_suggestion=False,
            message_count=1,
            last_nonempty_message_text='Text',
            last_nonempty_message_author_id=self.owner_id,
        )
        message = self.create_message(thread_id=thread.id)
        self.put_multi([blog, thread, message])
        self.assert_job_output_is(
            [
                job_run_result.JobRunResult.as_stdout(
                    'Feedback validation error groups: 0'
                )
            ]
        )

    def test_missing_blog_post_produces_relationship_error(
        self,
    ) -> None:
        thread = self.create_model(
            feedback_models.GeneralFeedbackThreadModel,
            id='blog_post.missing.thread_id',
            entity_type=feconf.ENTITY_TYPE_BLOG_POST,
            entity_id='missing',
            original_author_id=self.owner_id,
            status=feedback_models.STATUS_CHOICES_OPEN,
            subject='Subject',
            has_suggestion=False,
            message_count=1,
            last_nonempty_message_text='Text',
            last_nonempty_message_author_id=self.owner_id,
        )
        self.put_multi([thread, self.create_message(thread_id=thread.id)])
        self.assert_error_names_are(['ModelRelationshipError'])

    def test_wrong_message_count_produces_cached_value_error(self) -> None:
        self.put_multi(
            [self.create_thread(message_count=2), self.create_message()]
        )
        self.assert_error_names_are(['FeedbackThreadCachedValueError'])

    def test_complete_history_is_not_capped_by_default_query_limit(
        self,
    ) -> None:
        self.put_multi(
            [
                self.create_thread(message_count=2),
                self.create_message(message_id=0),
                self.create_message(message_id=1),
            ]
        )
        with self.swap(feconf, 'DEFAULT_QUERY_LIMIT', 1):
            self.assert_job_output_is(
                [
                    job_run_result.JobRunResult.as_stdout(
                        'Feedback validation error groups: 0'
                    )
                ]
            )

    def test_non_contiguous_message_ids_produce_history_error(self) -> None:
        thread = self.create_thread()
        self.put_multi([thread, self.create_message(message_id=1)])
        self.assert_error_names_are(['FeedbackThreadMessageHistoryError'])

    def test_message_with_inconsistent_full_id_produces_history_error(
        self,
    ) -> None:
        message = self.create_message(
            full_message_id='exploration.exp_id.other_thread.0'
        )
        self.put_multi([self.create_thread(), message])
        self.assert_error_names_are(['FeedbackThreadMessageHistoryError'])

    def test_first_message_without_updates_produces_history_error(self) -> None:
        thread = self.create_thread()
        thread.last_nonempty_message_text = None
        thread.last_nonempty_message_author_id = None
        message = self.create_message(
            text=None, updated_status=None, updated_subject=None
        )
        self.put_multi([thread, message])
        self.assert_error_names_are(['FeedbackThreadMessageHistoryError'])

    def test_reply_without_updates_produces_no_errors(self) -> None:
        self.put_multi(
            [
                self.create_thread(message_count=2),
                self.create_message(message_id=0),
                self.create_message(
                    message_id=1,
                    text=None,
                    updated_status=None,
                    updated_subject=None,
                ),
            ]
        )
        self.assert_job_output_is(
            [
                job_run_result.JobRunResult.as_stdout(
                    'Feedback validation error groups: 0'
                )
            ]
        )

    def test_first_message_without_status_produces_error(self) -> None:
        self.put_multi(
            [
                self.create_thread(),
                self.create_message(updated_status=None),
            ]
        )
        self.assert_error_names_are(['FeedbackThreadMessageHistoryError'])

    def test_first_message_without_subject_produces_error(self) -> None:
        self.put_multi(
            [
                self.create_thread(),
                self.create_message(updated_subject=None),
            ]
        )
        self.assert_error_names_are(['FeedbackThreadMessageHistoryError'])

    def test_stale_message_caches_produce_cached_value_error(self) -> None:
        thread = self.create_thread()
        thread.status = feedback_models.STATUS_CHOICES_FIXED
        thread.subject = 'Stale subject'
        thread.last_nonempty_message_text = 'Stale text'
        thread.last_nonempty_message_author_id = None
        self.put_multi([thread, self.create_message()])
        self.assert_error_names_are(['FeedbackThreadCachedValueError'])

    def test_missing_suggestion_produces_relationship_error(self) -> None:
        self.put_multi(
            [self.create_thread(has_suggestion=True), self.create_message()]
        )
        self.assert_error_names_are(['ModelRelationshipError'])

    def test_existing_suggestion_produces_no_errors(self) -> None:
        suggestion = self.create_model(
            suggestion_models.GeneralSuggestionModel,
            id=self.THREAD_ID,
            suggestion_type=feconf.SUGGESTION_TYPE_EDIT_STATE_CONTENT,
            target_type=feconf.ENTITY_TYPE_EXPLORATION,
            target_id=self.EXP_ID,
            target_version_at_submission=1,
            status=suggestion_models.STATUS_IN_REVIEW,
            author_id=self.owner_id,
            change_cmd={},
            score_category='content.category',
            language_code='en',
            edited_by_reviewer=False,
        )
        self.put_multi(
            [
                self.create_thread(has_suggestion=True),
                self.create_message(),
                suggestion,
            ]
        )
        self.assert_job_output_is(
            [
                job_run_result.JobRunResult.as_stdout(
                    'Feedback validation error groups: 0'
                )
            ]
        )

    def test_deleted_message_is_included_in_history_and_count(self) -> None:
        message = self.create_message()
        message.deleted = True
        self.put_multi([self.create_thread(), message])
        self.assert_job_output_is(
            [
                job_run_result.JobRunResult.as_stdout(
                    'Feedback validation error groups: 0'
                )
            ]
        )

    def test_invalid_domain_object_produces_domain_error(self) -> None:
        thread = self.create_thread()
        thread.entity_type = 'invalid'
        self.put_multi([thread, self.create_message()])
        self.assert_error_names_are(['ModelDomainObjectValidateError'])

    def test_deleted_thread_skips_relationship_validations(self) -> None:
        thread = self.create_thread(message_count=0, has_suggestion=True)
        thread.deleted = True
        thread.original_author_id = 'uid_%s' % ('b' * 32)
        self.put_multi([thread])
        self.assert_job_output_is(
            [
                job_run_result.JobRunResult.as_stdout(
                    'Feedback validation error groups: 0'
                )
            ]
        )
