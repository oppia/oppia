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
    """Tests suggestion domain error inheritance and messages."""

    def test_suggestion_errors_inherit_and_format_messages(self) -> None:
        cases = [
            (
                suggestion_domain_errors.InvalidSuggestionFieldTypeError(
                    field_name='target_id',
                    expected='a string',
                    received_type=int,
                ),
                'Expected target_id to be a string, received <class \'int\'>',
            ),
            (
                suggestion_domain_errors.InvalidSuggestionFieldTypeError(
                    field_name='change_cmd',
                    expected='an instance of QuestionSuggestionChange',
                ),
                'Expected change_cmd to be an instance of '
                'QuestionSuggestionChange',
            ),
            (
                suggestion_domain_errors.InvalidSuggestionStatusError(
                    status='bad'
                ),
                'Expected status to be among allowed choices, received bad',
            ),
            (
                suggestion_domain_errors.InvalidSuggestionFieldValueError(
                    field_name='target_id',
                    expected='non-empty',
                    received='empty string',
                ),
                'Expected target_id to be non-empty, received empty string',
            ),
            (
                suggestion_domain_errors.InvalidSuggestionFieldValueError(
                    field_name='change_cmd',
                    expected='contain cmd',
                ),
                'Expected change_cmd to contain cmd',
            ),
            (
                suggestion_domain_errors.InvalidSuggestionUserIdError(
                    field_name='author_id',
                    user_id='bad_id',
                ),
                'Expected author_id to be in a valid user ID format, '
                'received bad_id',
            ),
            (
                suggestion_domain_errors.InvalidSuggestionLanguageCodeError(
                    received='fr',
                    expected='en',
                ),
                'Expected language_code to be en, received fr',
            ),
            (
                suggestion_domain_errors.InvalidSuggestionLanguageCodeError(
                    received='fr',
                    question_language_code='en',
                ),
                'Expected question language_code(en) to be same as suggestion '
                'language_code(fr)',
            ),
            (
                suggestion_domain_errors.InvalidSuggestionLanguageCodeError(),
                'language_code cannot be None',
            ),
            (
                suggestion_domain_errors.InvalidSuggestionLanguageCodeError(
                    received='zz'
                ),
                'Invalid language_code: zz',
            ),
            (
                suggestion_domain_errors.SuggestionTranslationLengthError(
                    limit=500
                ),
                'Translation exceeds the allowed character limit. The '
                'translation for the above content must be 500 characters or '
                'fewer.',
            ),
            (
                suggestion_domain_errors.SuggestionPreUpdateValidationError(
                    field_name='change_cmd cmd',
                    expected='edit_state_property',
                ),
                'The new change_cmd cmd must be equal to edit_state_property',
            ),
            (
                suggestion_domain_errors.SuggestionPreUpdateValidationError(
                    detail='The new html must not match the old html'
                ),
                'The new html must not match the old html',
            ),
            (
                suggestion_domain_errors.SuggestionPreAcceptValidationError(
                    detail='Expected bad to be a valid state name'
                ),
                'Expected bad to be a valid state name',
            ),
        ]
        for error, expected_message in cases:
            self.assertIsInstance(
                error, suggestion_domain_errors.SuggestionDomainError
            )
            self.assertIsInstance(error, utils.ValidationError)
            self.assertEqual(str(error), expected_message)
