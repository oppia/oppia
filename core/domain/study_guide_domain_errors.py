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

"""Error classes for study guide domain objects."""

from __future__ import annotations

from core import utils


class InvalidTopicIdError(utils.ValidationError):
    """Raised when a study guide topic_id is invalid."""

    pass


class InvalidVersionError(utils.ValidationError):
    """Raised when a study guide version is invalid."""

    pass


class InvalidNextContentIdIndexError(utils.ValidationError):
    """Raised when a study guide next_content_id_index is invalid."""

    pass


class InvalidSectionsError(utils.ValidationError):
    """Raised when study guide sections are malformed or contain duplicates."""

    pass


class InvalidSectionsSchemaVersionError(utils.ValidationError):
    """Raised when a study guide sections_schema_version is invalid."""

    pass


class InvalidLanguageCodeError(utils.ValidationError):
    """Raised when a study guide language_code is invalid."""

    pass
