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

"""Tests for suggestion validation error classes."""

from __future__ import annotations

from core import feconf
from core.jobs.types import (
    base_validation_errors_test,
    suggestion_validation_errors,
)
from core.platform import models

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import suggestion_models

(suggestion_models,) = models.Registry.import_models([models.Names.SUGGESTION])


class SuggestionValidationErrorsTests(
    base_validation_errors_test.AuditErrorsTestBase
):
    """Tests suggestion validation error formatting."""

    def setUp(self) -> None:
        super().setUp()
        self.model = suggestion_models.GeneralSuggestionModel(
            id='exploration.exp_id.thread_1',
            suggestion_type=feconf.SUGGESTION_TYPE_TRANSLATE_CONTENT,
            target_type=feconf.ENTITY_TYPE_EXPLORATION,
            target_id='exp_id',
            target_version_at_submission=1,
            status=suggestion_models.STATUS_REJECTED,
            author_id='uid_%s' % ('a' * 32),
            final_reviewer_id=None,
            change_cmd={},
            score_category='translation.Algebra',
            language_code='hi',
            created_on=self.YEAR_AGO,
            last_updated=self.NOW,
        )

    def test_missing_final_reviewer_id_error_message(self) -> None:
        error = suggestion_validation_errors.MissingFinalReviewerIdError(
            self.model
        )
        self.assertEqual(
            error.stderr,
            'MissingFinalReviewerIdError in GeneralSuggestionModel'
            '(id="exploration.exp_id.thread_1"): Final reviewer ID is missing '
            'for rejected suggestion',
        )

    def test_feedback_thread_mismatch_error_message(self) -> None:
        error = (
            suggestion_validation_errors.SuggestionFeedbackThreadMismatchError(
                self.model, 'Feedback thread has_suggestion must be True.'
            )
        )
        self.assertEqual(
            error.stderr,
            'SuggestionFeedbackThreadMismatchError in GeneralSuggestionModel'
            '(id="exploration.exp_id.thread_1"): Feedback thread '
            'has_suggestion must be True.',
        )
