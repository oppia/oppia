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

"""Error classes for collection domain objects."""

from __future__ import annotations

import datetime

from core import utils


class CollectionSummaryDomainError(utils.ValidationError):
    """Base class for errors raised when validating a CollectionSummary."""

    pass


class InvalidCollectionTitleError(CollectionSummaryDomainError):
    """Raised when a collection summary has an invalid title."""

    def __init__(self, message: str) -> None:
        super().__init__(message)


class InvalidCollectionCategoryError(CollectionSummaryDomainError):
    """Raised when a collection summary has an invalid category."""

    def __init__(self, message: str) -> None:
        super().__init__(message)


class InvalidCollectionObjectiveError(CollectionSummaryDomainError):
    """Raised when a collection summary has an invalid objective."""

    # Here we use object because the objective may receive values of any type
    # during validation.
    def __init__(self, objective: object) -> None:
        super().__init__(
            'Expected objective to be a string, received %s' % objective
        )


class InvalidCollectionLanguageCodeError(CollectionSummaryDomainError):
    """Raised when a collection summary has an invalid language code."""

    def __init__(self, language_code: str) -> None:
        super().__init__('Invalid language code: %s' % language_code)


class InvalidCollectionTagError(CollectionSummaryDomainError):
    """Raised when a collection summary has a malformed tag."""

    def __init__(self, message: str) -> None:
        super().__init__(message)


class DuplicateCollectionTagError(CollectionSummaryDomainError):
    """Raised when a collection summary has duplicate tags."""

    def __init__(self) -> None:
        super().__init__('Expected tags to be unique, but found duplicates')


class InvalidCollectionStatusError(CollectionSummaryDomainError):
    """Raised when a collection summary has an invalid status."""

    # Here we use object because the status may receive values of any type
    # during validation.
    def __init__(self, status: object) -> None:
        super().__init__(
            'Expected status to be one of private or public, received %s'
            % status
        )


class InvalidCollectionVersionError(CollectionSummaryDomainError):
    """Raised when a collection summary has an invalid version."""

    # Here we use object because the version may receive values of any type
    # during validation.
    def __init__(self, version: object) -> None:
        super().__init__(
            'Expected version to be an int greater than or equal to 1, '
            'received %s' % version
        )


class InvalidCollectionNodeCountError(CollectionSummaryDomainError):
    """Raised when a collection summary has an invalid node count."""

    # Here we use object because node_count may receive values of any type
    # during validation.
    def __init__(self, node_count: object) -> None:
        super().__init__(
            'Expected node_count to be a non-negative int, received %s'
            % node_count
        )


class InvalidCollectionTimestampError(CollectionSummaryDomainError):
    """Raised when a collection summary has an invalid timestamp."""

    # Here we use object because the timestamp may receive values of any type
    # during validation.
    def __init__(self, field_name: str, timestamp: object) -> None:
        super().__init__(
            'Expected %s to be a datetime, received %s'
            % (field_name, timestamp)
        )


class InvalidCollectionCommunityOwnedError(CollectionSummaryDomainError):
    """Raised when a collection summary has a non-bool community_owned."""

    # Here we use object because community_owned may receive values of any type
    # during validation.
    def __init__(self, community_owned: object) -> None:
        super().__init__(
            'Expected community_owned to be a bool, received %s'
            % community_owned
        )


class InvalidCollectionUserIdsError(CollectionSummaryDomainError):
    """Raised when a collection summary has an invalid list of user ids."""

    # Here we use object because user ids may receive values of any type
    # during validation.
    def __init__(self, field_name: str, value: object) -> None:
        super().__init__(
            'Expected %s to be a list of strings, received %s'
            % (field_name, value)
        )


class InconsistentCollectionSummaryTimestampsError(
    CollectionSummaryDomainError
):
    """Raised when the summary's created_on is after its last_updated."""

    def __init__(
        self,
        created_on: datetime.datetime,
        last_updated: datetime.datetime,
    ) -> None:
        super().__init__(
            'Expected collection_model_created_on (%s) to be less than or '
            'equal to collection_model_last_updated (%s)'
            % (created_on, last_updated)
        )
