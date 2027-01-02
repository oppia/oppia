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

from typing import Any, Optional, Union


class SuggestionDomainError(utils.ValidationError):
    """Base class for suggestion domain validation errors."""

    pass


class InvalidSuggestionFieldTypeError(SuggestionDomainError):
    """Raised when a suggestion field has an unexpected type."""

    def __init__(
        self,
        field_name: str,
        expected: str,
        received_type: Optional[type] = None,
    ) -> None:
        if received_type is None:
            super().__init__(f'Expected {field_name} to be {expected}')
        else:
            super().__init__(
                f'Expected {field_name} to be {expected}, '
                f'received {received_type}'
            )


class InvalidSuggestionStatusError(SuggestionDomainError):
    """Raised when a suggestion status is not among allowed choices."""

    def __init__(self, status: Optional[Union[str, int, float]]) -> None:
        super().__init__(
            f'Expected status to be among allowed choices, received {status}'
        )


class InvalidSuggestionFieldValueError(SuggestionDomainError):
    """Raised when a suggestion field value is missing or invalid."""

    # Here we use type Any because invalid suggestion field values can hold
    # any runtime type when formatting validation error messages.
    def __init__(
        self,
        field_name: str,
        expected: str,
        received: Any = None,
    ) -> None:
        if received is None:
            super().__init__(f'Expected {field_name} to {expected}')
        else:
            super().__init__(
                f'Expected {field_name} to be {expected}, received {received}'
            )


class InvalidSuggestionUserIdError(SuggestionDomainError):
    """Raised when a user ID field is not in a valid user ID format."""

    def __init__(self, field_name: str, user_id: str) -> None:
        super().__init__(
            f'Expected {field_name} to be in a valid user ID format, '
            f'received {user_id}'
        )


class InvalidSuggestionLanguageCodeError(SuggestionDomainError):
    """Raised when a suggestion language code is invalid or mismatched."""

    def __init__(
        self,
        received: Optional[str] = None,
        expected: Optional[str] = None,
        question_language_code: Optional[str] = None,
    ) -> None:
        if question_language_code is not None:
            super().__init__(
                f'Expected question language_code({question_language_code}) '
                f'to be same as suggestion language_code({received})'
            )
        elif expected is not None:
            super().__init__(
                f'Expected language_code to be {expected}, received {received}'
            )
        elif received is None:
            super().__init__('language_code cannot be None')
        else:
            super().__init__(f'Invalid language_code: {received}')


class SuggestionTranslationLengthError(SuggestionDomainError):
    """Raised when a translation exceeds the allowed character limit."""

    def __init__(self, limit: int) -> None:
        super().__init__(
            'Translation exceeds the allowed character limit. The translation '
            f'for the above content must be {limit} characters or fewer.'
        )


class SuggestionPreUpdateValidationError(SuggestionDomainError):
    """Raised when a pre-update suggestion validation check fails."""

    # Here we use type Any because change_cmd attributes can hold arbitrary
    # runtime values when formatting pre-update error messages.
    def __init__(
        self,
        field_name: Optional[str] = None,
        expected: Any = None,
        detail: Optional[str] = None,
    ) -> None:
        if detail is not None:
            super().__init__(detail)
        else:
            super().__init__(
                f'The new {field_name} must be equal to {expected}'
            )


class SuggestionPreAcceptValidationError(SuggestionDomainError):
    """Raised when a pre-accept or target referential check fails."""

    def __init__(self, detail: str) -> None:
        super().__init__(detail)
