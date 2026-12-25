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

"""Error classes for suggestion domain objects."""

from __future__ import annotations

from core import utils


class SuggestionDomainError(utils.ValidationError):
    """Base class for suggestion domain validation errors."""

    pass


class InvalidSuggestionTypeError(SuggestionDomainError):
    """Raised when a suggestion_type is not among allowed choices."""

    pass


class InvalidSuggestionTargetTypeError(SuggestionDomainError):
    """Raised when a target_type is not among allowed choices."""

    pass


class InvalidSuggestionTargetIdTypeError(SuggestionDomainError):
    """Raised when a target_id is not a string."""

    pass


class InvalidSuggestionTargetIdError(SuggestionDomainError):
    """Raised when a target_id is empty."""

    pass


class InvalidSuggestionTargetVersionTypeError(SuggestionDomainError):
    """Raised when a target_version_at_submission is not an int."""

    pass


class InvalidSuggestionStatusError(SuggestionDomainError):
    """Raised when a suggestion status is not among allowed choices."""

    pass


class InvalidSuggestionAuthorIdTypeError(SuggestionDomainError):
    """Raised when an author_id is not a string."""

    pass


class InvalidSuggestionAuthorIdError(SuggestionDomainError):
    """Raised when an author_id is not in a valid user ID format."""

    pass


class InvalidSuggestionFinalReviewerIdTypeError(SuggestionDomainError):
    """Raised when a final_reviewer_id is not a string."""

    pass


class InvalidSuggestionFinalReviewerIdError(SuggestionDomainError):
    """Raised when a final_reviewer_id is not in a valid user ID format."""

    pass


class InvalidSuggestionScoreCategoryTypeError(SuggestionDomainError):
    """Raised when a score_category is not a string."""

    pass


class InvalidSuggestionScoreCategoryFormatError(SuggestionDomainError):
    """Raised when a score_category is not of the expected delimited form."""

    pass


class InvalidSuggestionScoreTypeError(SuggestionDomainError):
    """Raised when the score type part of score_category is invalid."""

    pass


class InvalidSuggestionChangeCmdTypeError(SuggestionDomainError):
    """Raised when a change_cmd is not an instance of the expected class."""

    pass


class InvalidSuggestionChangeCmdError(SuggestionDomainError):
    """Raised when a change_cmd attribute is missing or invalid."""

    pass


class InvalidSuggestionLanguageCodeError(SuggestionDomainError):
    """Raised when a suggestion language_code is missing or invalid."""

    pass


class SuggestionLanguageCodeMismatchError(SuggestionDomainError):
    """Raised when suggestion and nested language codes do not match."""

    pass


class SuggestionTranslationLengthError(SuggestionDomainError):
    """Raised when a translation exceeds the allowed character limit."""

    pass


class InvalidSuggestionSkillDifficultyError(SuggestionDomainError):
    """Raised when a question suggestion skill_difficulty is invalid."""

    pass


class InvalidSuggestionStateSchemaVersionError(SuggestionDomainError):
    """Raised when a question suggestion state schema version is invalid."""

    pass


class SuggestionPreUpdateValidationError(SuggestionDomainError):
    """Raised when a pre-update suggestion validation check fails."""

    pass


class SuggestionPreAcceptValidationError(SuggestionDomainError):
    """Raised when a pre-accept or target referential check fails."""

    pass
