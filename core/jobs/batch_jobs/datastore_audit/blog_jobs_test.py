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

from core import feconf
from core.jobs import job_test_utils
from core.jobs.batch_jobs.datastore_audit import blog_jobs
from core.jobs.types import (
    base_validation_errors,
    blog_validation_errors,
    model_property,
)
from core.platform import models

from typing import Optional, Type

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import blog_models, config_models, user_models

(blog_models, config_models, user_models) = models.Registry.import_models(
    [models.Names.BLOG, models.Names.CONFIG, models.Names.USER]
)

VALID_USER_ID = 'uid_%s' % ('a' * feconf.USER_ID_RANDOM_PART_LENGTH)
VALID_PSEUDONYMOUS_ID = 'pid_%s' % ('b' * feconf.USER_ID_RANDOM_PART_LENGTH)
VALID_MODEL_ID_1 = 'authorid0001'
VALID_MODEL_ID_2 = 'authorid0002'


class BlogAuthorDetailsModelValidationJobTests(job_test_utils.JobTestBase):
    """Tests BlogAuthorDetailsModelValidationJob."""

    JOB_CLASS: Type[blog_jobs.BlogAuthorDetailsModelValidationJob] = (
        blog_jobs.BlogAuthorDetailsModelValidationJob
    )

    def _create_user_settings_model(
        self, user_id: str = VALID_USER_ID
    ) -> user_models.UserSettingsModel:
        """Creates a UserSettingsModel for a job test.

        Args:
            user_id: str. The user ID for the model.

        Returns:
            UserSettingsModel. The newly created model.
        """
        return self.create_model(
            user_models.UserSettingsModel,
            id=user_id,
            email='author@example.com',
        )

    def _create_blog_author_details_model(
        self,
        model_id: str = VALID_MODEL_ID_1,
        author_id: str = VALID_USER_ID,
        displayed_author_name: str = 'Valid Author',
        author_bio: Optional[str] = 'Author bio text.',
    ) -> blog_models.BlogAuthorDetailsModel:
        """Creates a BlogAuthorDetailsModel for a job test.

        Args:
            model_id: str. The model instance ID.
            author_id: str. The author user ID.
            displayed_author_name: str. The displayed author name.
            author_bio: str|None. The author biography.

        Returns:
            BlogAuthorDetailsModel. The newly created model.
        """
        return self.create_model(
            blog_models.BlogAuthorDetailsModel,
            id=model_id,
            author_id=author_id,
            displayed_author_name=displayed_author_name,
            author_bio=author_bio,
        )

    def test_valid_model_with_existing_user_produces_no_errors(self) -> None:
        user_model = self._create_user_settings_model()
        author_model = self._create_blog_author_details_model()
        self.put_multi([user_model, author_model])

        self.assert_job_output_is([])

    def test_valid_model_with_pseudonymous_id_produces_no_errors(self) -> None:
        author_model = self._create_blog_author_details_model(
            author_id=VALID_PSEUDONYMOUS_ID
        )
        self.put_multi([author_model])

        self.assert_job_output_is([])

    def test_malformed_pseudonymous_id_reports_domain_error(self) -> None:
        malformed_pids = [
            'pid_',
            'pid_%s' % ('a' * (feconf.USER_ID_RANDOM_PART_LENGTH - 1)),
            'pid_%s' % ('a' * (feconf.USER_ID_RANDOM_PART_LENGTH + 1)),
            'pid_%s' % ('A' * feconf.USER_ID_RANDOM_PART_LENGTH),
            'pid_%s' % ('1' * feconf.USER_ID_RANDOM_PART_LENGTH),
        ]
        author_models = []
        expected_errors = []
        for index, malformed_pid in enumerate(malformed_pids):
            author_model = self._create_blog_author_details_model(
                model_id='authorid001%d' % index,
                author_id=malformed_pid,
            )
            author_models.append(author_model)
            expected_errors.append(
                base_validation_errors.ModelDomainObjectValidateError(
                    author_model,
                    'Invalid author ID: %s.' % malformed_pid,
                ).stderr
            )
        self.put_multi(author_models)

        self.assert_job_output_is(
            [{'ModelDomainObjectValidateError': sorted(expected_errors)}]
        )

    def test_empty_author_id_reports_domain_error_without_lookup_error(
        self,
    ) -> None:
        author_model = self._create_blog_author_details_model(author_id='')
        self.put_multi([author_model])
        expected_error = base_validation_errors.ModelDomainObjectValidateError(
            author_model,
            'Expected author ID to be a non-empty string, received: .',
        )

        self.assert_job_output_is(
            [{'ModelDomainObjectValidateError': [expected_error.stderr]}]
        )

    def test_malformed_non_pid_author_id_reports_only_domain_error(
        self,
    ) -> None:
        malformed_author_ids = [
            'invalid_user_id',
            'uid_%s' % ('a' * (feconf.USER_ID_RANDOM_PART_LENGTH + 1)),
        ]
        author_models = []
        expected_errors = []
        for index, malformed_author_id in enumerate(malformed_author_ids):
            author_model = self._create_blog_author_details_model(
                model_id='authorid002%d' % index,
                author_id=malformed_author_id,
            )
            author_models.append(author_model)
            expected_errors.append(
                base_validation_errors.ModelDomainObjectValidateError(
                    author_model,
                    'Invalid author ID: %s.' % malformed_author_id,
                ).stderr
            )
        self.put_multi(author_models)

        self.assert_job_output_is(
            [{'ModelDomainObjectValidateError': sorted(expected_errors)}]
        )

    def test_missing_user_settings_model_reports_relationship_error(
        self,
    ) -> None:
        author_model = self._create_blog_author_details_model()
        self.put_multi([author_model])
        expected_error = base_validation_errors.ModelRelationshipError(
            id_property=model_property.ModelProperty(
                blog_models.BlogAuthorDetailsModel,
                blog_models.BlogAuthorDetailsModel.author_id,
            ),
            model=author_model,
            target_kind='UserSettingsModel',
            target_id=VALID_USER_ID,
        )

        self.assert_job_output_is(
            [{'ModelRelationshipError': [expected_error.stderr]}]
        )

    def test_duplicate_author_id_reports_duplicate_error(self) -> None:
        user_model = self._create_user_settings_model()
        author_model_1 = self._create_blog_author_details_model(
            model_id=VALID_MODEL_ID_1,
            author_id=VALID_USER_ID,
        )
        author_model_2 = self._create_blog_author_details_model(
            model_id=VALID_MODEL_ID_2,
            author_id=VALID_USER_ID,
        )
        self.put_multi([user_model, author_model_1, author_model_2])
        expected_errors = sorted(
            [
                blog_validation_errors.DuplicateBlogAuthorModelError(
                    author_model_1
                ).stderr,
                blog_validation_errors.DuplicateBlogAuthorModelError(
                    author_model_2
                ).stderr,
            ]
        )

        self.assert_job_output_is(
            [{'DuplicateBlogAuthorModelError': expected_errors}]
        )

    def test_invalid_model_id_length_reports_domain_error(self) -> None:
        user_model = self._create_user_settings_model()
        author_model = self._create_blog_author_details_model(
            model_id='short_id'
        )
        self.put_multi([user_model, author_model])
        expected_error = base_validation_errors.ModelDomainObjectValidateError(
            author_model,
            'Blog author details ID short_id should have length 12.',
        )

        self.assert_job_output_is(
            [{'ModelDomainObjectValidateError': [expected_error.stderr]}]
        )

    def test_invalid_displayed_author_name_reports_domain_error(self) -> None:
        user_model = self._create_user_settings_model()
        author_model = self._create_blog_author_details_model(
            displayed_author_name='invalid_name!'
        )
        self.put_multi([user_model, author_model])
        expected_error = base_validation_errors.ModelDomainObjectValidateError(
            author_model,
            'Author name can only have alphanumeric characters and spaces.',
        )

        self.assert_job_output_is(
            [{'ModelDomainObjectValidateError': [expected_error.stderr]}]
        )

    def test_none_author_bio_reports_domain_error(self) -> None:
        user_model = self._create_user_settings_model()
        author_model = self._create_blog_author_details_model(author_bio=None)
        self.put_multi([user_model, author_model])
        expected_error = base_validation_errors.ModelDomainObjectValidateError(
            author_model,
            'Expected Author Bio to be a string, received None',
        )

        self.assert_job_output_is(
            [{'ModelDomainObjectValidateError': [expected_error.stderr]}]
        )

    def test_inconsistent_timestamps_reports_error(self) -> None:
        now = datetime.datetime.now()
        user_model = self._create_user_settings_model()
        author_model = self._create_blog_author_details_model()
        author_model.created_on = now + datetime.timedelta(days=1)
        author_model.last_updated = now
        self.put_multi([user_model, author_model])

        self.assert_job_output_is(
            [
                {
                    'InconsistentTimestampsError': [
                        base_validation_errors.InconsistentTimestampsError(
                            author_model
                        ).stderr
                    ]
                }
            ]
        )

    def test_unrelated_model_is_ignored(self) -> None:
        unrelated_model = self.create_model(
            config_models.FeatureFlagConfigModel,
            id='unrelated_flag',
            force_enable_for_all_users=False,
            rollout_percentage=0,
            user_group_ids=[],
        )
        self.put_multi([unrelated_model])

        self.assert_job_output_is([])
