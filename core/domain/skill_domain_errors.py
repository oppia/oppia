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

"""Domain error classes for skill domain objects."""

from __future__ import annotations

import datetime

from core import utils


class SkillSummaryDomainError(utils.ValidationError):
    """Base class for SkillSummary domain errors."""

    pass


class InvalidSkillSummaryIdTypeError(SkillSummaryDomainError):
    """Error class for a skill summary id that is not a string."""

    def __init__(self) -> None:
        super().__init__('Skill id should be a string.')


class InvalidSkillSummaryIdError(SkillSummaryDomainError):
    """Error class for a skill summary id with an invalid length."""

    def __init__(self) -> None:
        super().__init__('Invalid skill id.')


class InvalidSkillSummaryDescriptionTypeError(SkillSummaryDomainError):
    """Error class for a skill summary description that is not a string."""

    def __init__(self) -> None:
        super().__init__('Description should be a string.')


class EmptySkillSummaryDescriptionError(SkillSummaryDomainError):
    """Error class for an empty skill summary description."""

    def __init__(self) -> None:
        super().__init__('Description field should not be empty')


class InvalidSkillSummaryLanguageCodeTypeError(SkillSummaryDomainError):
    """Error class for a skill summary language code that is not a string."""

    # Here we use object because language_code may receive values of any type
    # during validation.
    def __init__(self, language_code: object) -> None:
        message = 'Expected language code to be a string, received %s' % (
            language_code
        )
        super().__init__(message)


class InvalidSkillSummaryLanguageCodeError(SkillSummaryDomainError):
    """Error class for an invalid skill summary language code."""

    def __init__(self, language_code: str) -> None:
        message = 'Invalid language code: %s' % language_code
        super().__init__(message)


class InvalidSkillSummaryMisconceptionCountTypeError(SkillSummaryDomainError):
    """Error class for a misconception_count that is not an int."""

    # Here we use object because misconception_count may receive values of any
    # type during validation.
    def __init__(self, misconception_count: object) -> None:
        message = (
            'Expected misconception_count to be an int, received \'%s\''
            % misconception_count
        )
        super().__init__(message)


class NegativeSkillSummaryMisconceptionCountError(SkillSummaryDomainError):
    """Error class for a negative misconception_count."""

    def __init__(self, misconception_count: int) -> None:
        message = (
            'Expected misconception_count to be non-negative, '
            'received \'%s\'' % misconception_count
        )
        super().__init__(message)


class InvalidSkillSummaryVersionTypeError(SkillSummaryDomainError):
    """Error class for a skill summary version that is not an int."""

    # Here we use object because version may receive values of any type during
    # validation.
    def __init__(self, version: object) -> None:
        message = 'Expected version to be an int, received %s' % version
        super().__init__(message)


class InvalidSkillSummaryVersionError(SkillSummaryDomainError):
    """Error class for a skill summary version less than 1."""

    def __init__(self, version: int) -> None:
        message = (
            'Expected version to be greater than or equal to 1, received %s'
            % version
        )
        super().__init__(message)


class InvalidSkillSummaryTimestampTypeError(SkillSummaryDomainError):
    """Error class for a skill summary timestamp that is not a datetime."""

    # Here we use object because timestamp may receive values of any type
    # during validation.
    def __init__(self, field_name: str, timestamp: object) -> None:
        message = 'Expected %s to be a datetime, received %s' % (
            field_name,
            timestamp,
        )
        super().__init__(message)


class InconsistentSkillSummaryTimestampsError(SkillSummaryDomainError):
    """Error class for skill summary timestamps where created_on > last_updated."""

    def __init__(
        self, created_on: datetime.datetime, last_updated: datetime.datetime
    ) -> None:
        message = (
            'Expected skill_model_created_on (%s) to be less than or equal to '
            'skill_model_last_updated (%s)' % (created_on, last_updated)
        )
        super().__init__(message)
