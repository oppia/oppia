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

"""Tests for the blog reading-time audit."""

from __future__ import annotations

from concurrent import futures

from core.domain import blog_services
from core.jobs import job_test_utils
from core.jobs.batch_jobs.datastore_audit import blog_statistics_jobs
from core.jobs.types import base_validation_errors, blog_validation_errors
from core.platform import models

from typing import Type

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import blog_models, blog_stats_models

(blog_models, blog_stats_models) = models.Registry.import_models(
    [models.Names.BLOG, models.Names.BLOG_STATISTICS]
)


class BlogPostReadingTimeModelValidationJobTests(job_test_utils.JobTestBase):
    """Tests the audit against stored summaries and their parent posts."""

    JOB_CLASS: Type[
        blog_statistics_jobs.BlogPostReadingTimeModelValidationJob
    ] = blog_statistics_jobs.BlogPostReadingTimeModelValidationJob

    def setUp(self) -> None:
        super().setUp()
        self.create_post_and_summary('sampleId2345')

    def create_post_and_summary(self, post_id: str) -> None:
        """Creates an unsaved post and its reading-time summary.

        Args:
            post_id: str. The key for both models.
        """
        self.post = self.create_model(
            blog_models.BlogPostModel,
            id=post_id,
            author_id='author',
            title='Reading time',
            content='Post content',
            url_fragment='reading-time',
        )
        self.summary = self.create_model(
            blog_stats_models.BlogPostReadingTimeModel,
            id=self.post.id,
            zero_to_one_min=0,
            one_to_two_min=0,
            two_to_three_min=0,
            three_to_four_min=0,
            four_to_five_min=0,
            five_to_six_min=0,
            six_to_seven_min=0,
            seven_to_eight_min=0,
            eight_to_nine_min=0,
            nine_to_ten_min=0,
            more_than_ten_min=0,
        )

    def test_valid_summary_produces_no_errors(self) -> None:
        self.put_multi([self.post, self.summary])
        self.assert_job_output_is([])

    def test_missing_post_and_invalid_count_are_both_reported(self) -> None:
        self.summary.more_than_ten_min = -1
        self.put_multi([self.summary])
        missing = blog_validation_errors.MissingReadingTimePostError(
            'Blog post is missing', self.summary
        )
        invalid = base_validation_errors.ModelDomainObjectValidateError(
            self.summary,
            'NegativeReadingTimeCountError: more_than_ten_min must be '
            'non-negative',
        )
        self.assert_job_output_is(
            [
                {'MissingReadingTimePostError': [missing.stderr]},
                {'ModelDomainObjectValidateError': [invalid.stderr]},
            ]
        )

        self.assertIsNone(blog_models.BlogPostModel.get_by_id(self.post.id))
        stored = blog_stats_models.BlogPostReadingTimeModel.get(self.post.id)
        self.assertEqual(stored.more_than_ten_min, -1)

    def test_invalid_post_id_is_reported(self) -> None:
        self.create_post_and_summary('short')
        self.put_multi([self.post, self.summary])
        invalid = base_validation_errors.ModelDomainObjectValidateError(
            self.summary,
            'InvalidBlogPostIdLengthError: Blog Post ID short is invalid',
        )
        self.assert_job_output_is(
            [{'ModelDomainObjectValidateError': [invalid.stderr]}]
        )

    def test_soft_deleted_post_is_distinct_from_missing_post(self) -> None:
        self.post.deleted = True
        self.put_multi([self.post, self.summary])
        deleted = blog_validation_errors.DeletedReadingTimePostError(
            'Blog post is soft-deleted', self.summary
        )
        self.assert_job_output_is(
            [{'DeletedReadingTimePostError': [deleted.stderr]}]
        )

    def test_parent_lookup_does_not_need_an_existing_ndb_context(self) -> None:
        self.put_multi([self.summary])
        job = self.JOB_CLASS(self.pipeline)

        # NDB contexts are local to a thread, so a new thread has none. Beam
        # workers run validation functions in the same situation.
        with futures.ThreadPoolExecutor(max_workers=1) as executor:
            errors = executor.submit(
                lambda: list(job.validate_parent(self.summary))
            ).result()

        self.assertEqual(
            errors,
            [
                blog_validation_errors.MissingReadingTimePostError(
                    'Blog post is missing', self.summary
                )
            ],
        )

    def test_other_models_are_ignored(self) -> None:
        job = self.JOB_CLASS(self.pipeline)
        self.assertEqual(list(job.validate_parent(self.post)), [])
        self.assertEqual(list(job.validate_domain_object(self.post)), [])


class BlogPostReadsAggregatedStatsModelValidationJobTests(
    job_test_utils.JobTestBase
):
    """Tests the audit against stored summaries and their parent posts."""

    JOB_CLASS: Type[
        blog_statistics_jobs.BlogPostReadsAggregatedStatsModelValidationJob
    ] = blog_statistics_jobs.BlogPostReadsAggregatedStatsModelValidationJob

    def setUp(self) -> None:
        super().setUp()
        self.create_post_and_summary('sampleId2345')

    def create_post_and_summary(self, post_id: str) -> None:
        """Creates an unsaved post and its read count summary.

        Args:
            post_id: str. The key for both models.
        """
        self.post = self.create_model(
            blog_models.BlogPostModel,
            id=post_id,
            author_id='author',
            title='Reading time',
            content='Post content',
            url_fragment='read-count',
        )
        self.summary = self.create_model(
            blog_stats_models.BlogPostReadsAggregatedStatsModel,
            id=self.post.id,
            reads_by_hour={},
            reads_by_date={},
            reads_by_month={},
        )

    def test_empty_windows_are_valid(self) -> None:
        self.put_multi([self.post, self.summary])
        self.assert_job_output_is_empty()

    def test_deleted_post_is_informational(self) -> None:
        self.post.deleted = True
        self.put_multi([self.post, self.summary])
        self.assert_job_output_is(
            [
                {
                    'SoftDeletedReadsPostInfo': [
                        'Soft-deleted blog post: sampleId2345'
                    ]
                }
            ]
        )

    def test_permanently_deleted_post_is_informational(self) -> None:
        blog_models.BlogAuthorDetailsModel.create('author', 'blogger', '')
        post_id = blog_services.create_new_blog_post('author').id
        blog_stats_models.BlogPostReadsAggregatedStatsModel.create(post_id)

        blog_services.delete_blog_post(post_id)

        self.assertIsNone(blog_models.BlogPostModel.get_by_id(post_id))
        self.assert_job_output_is(
            [{'MissingReadsPostInfo': ['Missing blog post: %s' % post_id]}]
        )

    def test_missing_post_and_bad_count_are_both_reported(self) -> None:
        self.summary.reads_by_month = {'2024': {'1': -1}}
        self.put_multi([self.summary])
        invalid = base_validation_errors.ModelDomainObjectValidateError(
            self.summary, 'InvalidReadCountError: reads_by_month'
        )
        self.assert_job_output_is(
            [
                {'MissingReadsPostInfo': ['Missing blog post: sampleId2345']},
                {'ModelDomainObjectValidateError': [invalid.stderr]},
            ]
        )

    def test_other_models_are_ignored(self) -> None:
        job = self.JOB_CLASS(self.pipeline)
        self.assertEqual(list(job.validate_parent(self.post)), [])
        self.assertEqual(list(job.validate_domain_object(self.post)), [])
