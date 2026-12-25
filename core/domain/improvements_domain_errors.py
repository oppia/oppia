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

"""Error classes for improvements domain objects."""

from __future__ import annotations

from core import utils


class InvalidEntityTypeError(utils.ValidationError):
    """Raised when a task entry has an unsupported entity type."""

    pass


class InvalidEntityIdError(utils.ValidationError):
    """Raised when a task entry has a malformed entity ID."""

    pass


class InvalidEntityVersionError(utils.ValidationError):
    """Raised when a task entry has an entity version below 1."""

    pass


class InvalidTaskTypeError(utils.ValidationError):
    """Raised when a task entry has an unsupported task type."""

    pass


class InvalidTargetTypeError(utils.ValidationError):
    """Raised when a task entry has an unsupported target type."""

    pass


class InvalidTargetIdError(utils.ValidationError):
    """Raised when a task entry has an empty target ID."""

    pass


class InvalidIssueDescriptionError(utils.ValidationError):
    """Raised when a task entry has an empty issue description."""

    pass


class InvalidTaskStatusError(utils.ValidationError):
    """Raised when a task entry has an unsupported status."""

    pass


class InvalidResolutionDetailsError(utils.ValidationError):
    """Raised when a task entry's resolver_id or resolved_on does not match
    its status.
    """

    pass
