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

"""Tests for suggestion domain error classes."""

from __future__ import annotations

from core import utils
from core.domain import suggestion_domain_errors
from core.tests import test_utils


class SuggestionDomainErrorsTests(test_utils.GenericTestBase):
    """Tests suggestion domain error inheritance."""

    def test_suggestion_errors_inherit_from_base_and_validation_error(
        self,
    ) -> None:
        error_classes = [
            suggestion_domain_errors.InvalidSuggestionTypeError,
            suggestion_domain_errors.InvalidSuggestionTargetTypeError,
            suggestion_domain_errors.InvalidSuggestionTargetIdTypeError,
            suggestion_domain_errors.InvalidSuggestionTargetIdError,
            suggestion_domain_errors.InvalidSuggestionTargetVersionTypeError,
            suggestion_domain_errors.InvalidSuggestionStatusError,
            suggestion_domain_errors.InvalidSuggestionAuthorIdTypeError,
            suggestion_domain_errors.InvalidSuggestionAuthorIdError,
            suggestion_domain_errors.InvalidSuggestionFinalReviewerIdTypeError,
            suggestion_domain_errors.InvalidSuggestionFinalReviewerIdError,
            suggestion_domain_errors.InvalidSuggestionScoreCategoryTypeError,
            suggestion_domain_errors.InvalidSuggestionScoreCategoryFormatError,
            suggestion_domain_errors.InvalidSuggestionScoreTypeError,
            suggestion_domain_errors.InvalidSuggestionChangeCmdTypeError,
            suggestion_domain_errors.InvalidSuggestionChangeCmdError,
            suggestion_domain_errors.InvalidSuggestionLanguageCodeError,
            suggestion_domain_errors.SuggestionLanguageCodeMismatchError,
            suggestion_domain_errors.SuggestionTranslationLengthError,
            suggestion_domain_errors.InvalidSuggestionSkillDifficultyError,
            suggestion_domain_errors.InvalidSuggestionStateSchemaVersionError,
            suggestion_domain_errors.SuggestionPreUpdateValidationError,
            suggestion_domain_errors.SuggestionPreAcceptValidationError,
        ]
        for error_class in error_classes:
            self.assertTrue(
                issubclass(
                    error_class,
                    suggestion_domain_errors.SuggestionDomainError,
                )
            )
            self.assertTrue(issubclass(error_class, utils.ValidationError))
            error = error_class('Sample error message.')
            self.assertEqual(str(error), 'Sample error message.')
