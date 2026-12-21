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

from core import utils


class CollectionDomainError(utils.ValidationError):
    """Base error class for collection domain validation errors."""

    pass


class InvalidUserIdError(CollectionDomainError):
    """Raised when a user ID in collection progress is invalid."""

    pass


class InvalidCollectionIdError(CollectionDomainError):
    """Raised when a collection ID in collection progress is invalid."""

    pass


class InvalidCompletedExplorationsTypeError(CollectionDomainError):
    """Raised when completed explorations is not a list."""

    pass


class InvalidCompletedExplorationIdError(CollectionDomainError):
    """Raised when a completed exploration ID is invalid."""

    pass


class DuplicateCompletedExplorationIdsError(CollectionDomainError):
    """Raised when completed explorations contains duplicate IDs."""

    pass
