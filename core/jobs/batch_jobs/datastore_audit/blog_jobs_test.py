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

"""Tests for blog model validation jobs."""

from __future__ import annotations

import datetime
from concurrent import futures

from core.domain import blog_services, user_services, wipeout_service
from core.jobs import job_test_utils
from core.jobs.batch_jobs.datastore_audit import blog_jobs
from core.jobs.types import (
    base_validation_errors,
    blog_validation_errors,
    model_property,
)
from core.platform import models
from core.platform.auth import firebase_auth_services_test

from typing import List, Optional, Tuple, Type

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import blog_models, user_models

(blog_models, user_models) = models.Registry.import_models(
    [models.Names.BLOG, models.Names.USER]
)


class BlogPostSummaryModelValidationJobTests(job_test_utils.JobTestBase):
    """Tests BlogPostSummaryModelValidationJob."""

    JOB_CLASS: Type[blog_jobs.BlogPostSummaryModelValidationJob] = (
        blog_jobs.BlogPostSummaryModelValidationJob
    )

    BLOG_POST_ID = 'validblogid1'
    AUTHOR_ID = 'uid_%s' % ('a' * 32)
    PSEUDONYMOUS_AUTHOR_ID = 'pid_%s' % ('a' * 32)

    def setUp(self) -> None:
        super().setUp()
        # Deleting a user also deletes their Firebase account.
        firebase_sdk_stub = firebase_auth_services_test.FirebaseAdminSdkStub()
        firebase_sdk_stub.install(self)
        self.addCleanup(firebase_sdk_stub.uninstall)
        self.author = self.create_model(
            user_models.UserSettingsModel,
            id=self.AUTHOR_ID,
            email='author@example.com',
        )
        self.blog_post = self.create_model(
            blog_models.BlogPostModel,
            id=self.BLOG_POST_ID,
            author_id=self.AUTHOR_ID,
            title='Sample Title',
            content='<p>Hello</p>',
            url_fragment='sample-title-validblogid1',
            tags=['Math', 'Science'],
            thumbnail_filename='thumbnail.svg',
            published_on=self.NOW,
        )

    def create_summary(
        self,
        author_id: str = AUTHOR_ID,
        title: str = 'Sample Title',
        summary: str = 'Hello',
        url_fragment: str = 'sample-title-validblogid1',
        tags: Optional[List[str]] = None,
        thumbnail_filename: Optional[str] = 'thumbnail.svg',
        published_on: Optional[datetime.datetime] = (
            job_test_utils.JobTestBase.NOW
        ),
    ) -> blog_models.BlogPostSummaryModel:
        """Creates a summary that matches self.blog_post by default.

        Args:
            author_id: str. The user ID of the author.
            title: str. The title.
            summary: str. The summary text.
            url_fragment: str. The URL fragment.
            tags: list(str)|None. The tags, or None to use the default tags.
            thumbnail_filename: str|None. The thumbnail filename.
            published_on: datetime.datetime|None. The date of publication, or
                None for a draft.

        Returns:
            BlogPostSummaryModel. The new model.
        """
        return self.create_model(
            blog_models.BlogPostSummaryModel,
            id=self.BLOG_POST_ID,
            author_id=author_id,
            title=title,
            summary=summary,
            url_fragment=url_fragment,
            tags=['Math', 'Science'] if tags is None else tags,
            thumbnail_filename=thumbnail_filename,
            published_on=published_on,
        )

    def test_empty_datastore_produces_no_errors(self) -> None:
        self.assert_job_output_is_empty()

    def test_valid_summary_produces_no_errors(self) -> None:
        self.put_multi([self.author, self.blog_post, self.create_summary()])

        self.assert_job_output_is_empty()

    def test_missing_blog_post_produces_relationship_error(self) -> None:
        summary = self.create_summary()
        self.put_multi([self.author, summary])
        expected_error = base_validation_errors.ModelRelationshipError(
            id_property=model_property.ModelProperty(
                blog_models.BlogPostSummaryModel,
                blog_models.BlogPostSummaryModel.id,
            ),
            model=summary,
            target_kind='BlogPostModel',
            target_id=self.BLOG_POST_ID,
        )

        self.assert_job_output_is(
            [{'ModelRelationshipError': [expected_error.stderr]}]
        )

    def test_missing_author_produces_relationship_error(self) -> None:
        summary = self.create_summary()
        self.put_multi([self.blog_post, summary])
        expected_error = base_validation_errors.ModelRelationshipError(
            id_property=model_property.ModelProperty(
                blog_models.BlogPostSummaryModel,
                blog_models.BlogPostSummaryModel.author_id,
            ),
            model=summary,
            target_kind='UserSettingsModel',
            target_id=self.AUTHOR_ID,
        )

        self.assert_job_output_is(
            [{'ModelRelationshipError': [expected_error.stderr]}]
        )

    def test_malformed_pseudonymous_author_produces_relationship_error(
        self,
    ) -> None:
        self.blog_post.author_id = 'pid_short'
        summary = self.create_summary(author_id='pid_short')
        self.put_multi([self.blog_post, summary])
        expected_error = base_validation_errors.ModelRelationshipError(
            id_property=model_property.ModelProperty(
                blog_models.BlogPostSummaryModel,
                blog_models.BlogPostSummaryModel.author_id,
            ),
            model=summary,
            target_kind='UserSettingsModel',
            target_id='pid_short',
        )

        self.assert_job_output_is(
            [{'ModelRelationshipError': [expected_error.stderr]}]
        )

    def test_overlong_pseudonymous_author_produces_relationship_error(
        self,
    ) -> None:
        author_id = 'pid_%s' % ('a' * 33)
        self.blog_post.author_id = author_id
        summary = self.create_summary(author_id=author_id)
        self.put_multi([self.blog_post, summary])
        expected_error = base_validation_errors.ModelRelationshipError(
            id_property=model_property.ModelProperty(
                blog_models.BlogPostSummaryModel,
                blog_models.BlogPostSummaryModel.author_id,
            ),
            model=summary,
            target_kind='UserSettingsModel',
            target_id=author_id,
        )

        self.assert_job_output_is(
            [{'ModelRelationshipError': [expected_error.stderr]}]
        )

    def test_each_copied_property_that_differs_produces_error(self) -> None:
        self.blog_post.author_id = self.PSEUDONYMOUS_AUTHOR_ID
        self.blog_post.title = 'New Title'
        self.blog_post.url_fragment = 'new-title-validblogid1'
        self.blog_post.tags = ['Science', 'Math']
        self.blog_post.thumbnail_filename = 'new.svg'
        summary = self.create_summary()
        self.put_multi([self.author, self.blog_post, summary])
        expected_errors = [
            blog_validation_errors.InconsistentBlogPostSummaryError(
                summary, property_name, summary_value, blog_post_value
            ).stderr
            for property_name, summary_value, blog_post_value in (
                ('author_id', self.AUTHOR_ID, self.PSEUDONYMOUS_AUTHOR_ID),
                ('title', 'Sample Title', 'New Title'),
                (
                    'url_fragment',
                    'sample-title-validblogid1',
                    'new-title-validblogid1',
                ),
                ('tags', ['Math', 'Science'], ['Science', 'Math']),
                ('thumbnail_filename', 'thumbnail.svg', 'new.svg'),
            )
        ]

        self.assert_job_output_is(
            [{'InconsistentBlogPostSummaryError': sorted(expected_errors)}]
        )

    def test_published_summary_is_validated_strictly(self) -> None:
        summary = self.create_summary(summary='')
        self.put_multi([self.author, self.blog_post, summary])
        expected_error = base_validation_errors.ModelDomainObjectValidateError(
            summary, 'EmptySummaryError: Summary can not be empty'
        )

        self.assert_job_output_is(
            [{'ModelDomainObjectValidateError': [expected_error.stderr]}]
        )

    def test_related_models_are_read_without_an_ndb_context(self) -> None:
        summary = self.create_summary()
        self.put_multi([summary])
        job = self.JOB_CLASS(self.pipeline)

        # NDB contexts are local to a thread, so a new thread has none. Beam
        # workers run validation functions in the same situation.
        with futures.ThreadPoolExecutor(max_workers=1) as executor:
            blog_post_errors = executor.submit(
                lambda: list(job.validate_blog_post(summary))
            ).result()
            author_errors = executor.submit(
                lambda: list(job.validate_author_id(summary))
            ).result()

        self.assertEqual(len(blog_post_errors), 1)
        self.assertEqual(len(author_errors), 1)

    def test_incomplete_draft_produces_no_errors(self) -> None:
        self.blog_post.published_on = None
        summary = self.create_summary(summary='', published_on=None)
        self.put_multi([self.author, self.blog_post, summary])

        self.assert_job_output_is_empty()

    def test_invalid_draft_produces_domain_error(self) -> None:
        self.blog_post.tags = ['Math', 'Math']
        summary = self.create_summary(tags=['Math', 'Math'], published_on=None)
        self.put_multi([self.author, self.blog_post, summary])
        expected_error = base_validation_errors.ModelDomainObjectValidateError(
            summary, 'DuplicateTagsError: Some tags duplicate each other'
        )

        self.assert_job_output_is(
            [{'ModelDomainObjectValidateError': [expected_error.stderr]}]
        )

    def _publish_blog_post_with_services(self) -> Tuple[str, str]:
        """Creates and publishes a blog post through the blog services.

        Returns:
            tuple(str, str). The blog post ID and the user ID of the author.
        """
        author_id = user_services.create_new_user(
            'auth_id', 'blogeditor@example.com'
        ).user_id
        user_services.set_username(author_id, 'blogeditor')
        blog_post_id = blog_services.create_new_blog_post(author_id).id
        blog_services.update_blog_post(
            blog_post_id,
            {
                'title': 'Sample Title',
                'thumbnail_filename': 'thumbnail.svg',
                'content': '<p>Hello</p>',
                'tags': ['Math', 'Science'],
            },
        )
        blog_services.publish_blog_post(blog_post_id)
        return blog_post_id, author_id

    def test_blog_post_saved_by_services_produces_no_errors(self) -> None:
        self._publish_blog_post_with_services()

        self.assert_job_output_is_empty()

    def test_author_pending_deletion_produces_no_errors(self) -> None:
        _, author_id = self._publish_blog_post_with_services()
        user_services.mark_user_for_deletion(author_id)

        self.assert_job_output_is_empty()

    def test_author_deleted_by_wipeout_produces_no_errors(self) -> None:
        blog_post_id, author_id = self._publish_blog_post_with_services()
        wipeout_service.pre_delete_user(author_id)
        wipeout_service.delete_user(
            wipeout_service.get_pending_deletion_request(author_id)
        )
        summary = blog_models.BlogPostSummaryModel.get(
            blog_post_id, strict=True
        )
        self.assertRegex(summary.author_id, '^pid_')
        self.assertIsNone(
            user_models.PseudonymizedUserModel.get(
                summary.author_id, strict=False
            )
        )

        self.assert_job_output_is_empty()
