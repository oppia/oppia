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

"""Validation errors for blog statistics."""

from __future__ import annotations

from core import utils


class BlogStatisticsDomainError(utils.ValidationError):
    """Base error for invalid blog statistics."""

    pass


class MissingBlogPostIdError(BlogStatisticsDomainError):
    """Raised when the post ID is empty."""

    pass


class InvalidBlogPostIdTypeError(BlogStatisticsDomainError):
    """Raised when the post ID is not a string."""

    pass


class InvalidBlogPostIdLengthError(BlogStatisticsDomainError):
    """Raised when the post ID has the wrong length."""

    pass


class InvalidReadingTimeCountTypeError(BlogStatisticsDomainError):
    """Raised when a reading-time count is not an integer."""

    pass


class NegativeReadingTimeCountError(BlogStatisticsDomainError):
    """Raised when a reading-time count is negative."""

    pass


class InvalidReadBucketError(BlogStatisticsDomainError):
    """The stored read buckets are not nested dictionaries."""

    pass


class InvalidReadPeriodError(BlogStatisticsDomainError):
    """A bucket key is not a valid UTC period."""

    pass


class InvalidReadCountError(BlogStatisticsDomainError):
    """A read count is not a non-negative integer."""

    pass
