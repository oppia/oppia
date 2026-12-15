# Copyright 2026 The Oppia Authors. All Rights Reserved.
#
# Licensed under the Apache License, Version 2.0 (the "License");
# you may not use this file except in compliance with the License.
# You may obtain a copy of the License at
#
#      http://www.apache.org/licenses/LICENSE-2.0
#
# Unless required by applicable law or agreed to in writing, software
# distributed under the License is distributed on an "AS IS" BASIS,
# WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
# See the License for the specific language governing permissions and
# limitations under the License.

"""Error classes for feedback domain objects."""

from __future__ import annotations

from core import utils


class InvalidFeedbackThreadIdError(utils.ValidationError):
    """Raised when a feedback thread ID is inconsistent with its fields."""

    pass


class InvalidFeedbackThreadEntityError(utils.ValidationError):
    """Raised when a feedback thread has invalid entity information."""

    pass


class InvalidFeedbackThreadAuthorError(utils.ValidationError):
    """Raised when a feedback thread has an invalid cached author ID."""

    pass


class InvalidFeedbackThreadStatusError(utils.ValidationError):
    """Raised when a feedback thread has an unsupported status."""

    pass


class InvalidFeedbackThreadPropertyError(utils.ValidationError):
    """Raised when a feedback thread property has an invalid type or value."""

    pass
