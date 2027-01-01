# coding: utf-8
#
# Copyright 2027 The Oppia Authors. All Rights Reserved.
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

from core.jobs import job_test_utils
from core.jobs.batch_jobs.datastore_audit import suggestion_jobs
from core.jobs.types import base_validation_errors
from core.platform import models

from typing import Type

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import suggestion_models, user_models

(suggestion_models, user_models) = models.Registry.import_models(
    [models.Names.SUGGESTION, models.Names.USER]
)


class TranslationReviewStatsModelValidationJobTests(job_test_utils.JobTestBase):
    """Tests the audit of translation review counts and dates."""

    JOB_CLASS: Type[
        suggestion_jobs.TranslationReviewStatsModelValidationJob
    ] = suggestion_jobs.TranslationReviewStatsModelValidationJob

    def create_stats_model(
        self,
    ) -> suggestion_models.TranslationReviewStatsModel:
        """Returns valid statistics for a single reviewer."""
        return self.create_model(
            suggestion_models.TranslationReviewStatsModel,
            id='es.reviewer.topic',
            language_code='es',
            reviewer_user_id='reviewer',
            topic_id='topic',
            reviewed_translations_count=2,
            reviewed_translation_word_count=20,
            accepted_translations_count=1,
            accepted_translation_word_count=8,
            accepted_translations_with_reviewer_edits_count=1,
            first_contribution_date=datetime.date(2025, 1, 1),
            last_contribution_date=datetime.date(2025, 1, 2),
        )

    def test_valid_stats_and_unrelated_models_produce_no_errors(self) -> None:
        group = self.create_model(
            user_models.UserGroupModel,
            id='group_id',
            name='Group name',
            user_ids=[],
        )
        self.put_multi([self.create_stats_model(), group])
        self.assert_job_output_is_empty()

    def test_optional_dates_can_be_missing(self) -> None:
        model = self.create_stats_model()
        model.first_contribution_date = None
        self.put_multi([model])
        self.assert_job_output_is_empty()

    def test_invalid_word_count_produces_domain_error(self) -> None:
        model = self.create_stats_model()
        model.accepted_translation_word_count = 21
        self.put_multi([model])
        error = base_validation_errors.ModelDomainObjectValidateError(
            model, 'Accepted words cannot exceed reviewed words.'
        )
        self.assert_job_output_is(
            [{'ModelDomainObjectValidateError': [error.stderr]}]
        )
