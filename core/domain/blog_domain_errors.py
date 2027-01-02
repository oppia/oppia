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

"""Error classes for blog domain objects."""

from __future__ import annotations

from core import utils


class BlogDomainError(utils.ValidationError):
    """Base class for blog domain validation errors."""

    pass


class InvalidTitleTypeError(BlogDomainError):
    """Raised when a blog title is not a string."""

    pass


class TitleTooLongError(BlogDomainError):
    """Raised when a blog title exceeds the maximum length."""

    pass


class EmptyTitleError(BlogDomainError):
    """Raised when a published blog title is empty."""

    pass


class InvalidTagTypeError(BlogDomainError):
    """Raised when a blog tag is not a string."""

    pass


class EmptyTagError(BlogDomainError):
    """Raised when a blog tag is empty."""

    pass


class InvalidTagCharactersError(BlogDomainError):
    """Raised when a blog tag contains characters that are not allowed."""

    pass


class TagSurroundingWhitespaceError(BlogDomainError):
    """Raised when a blog tag starts or ends with whitespace."""

    pass


class TagAdjacentWhitespaceError(BlogDomainError):
    """Raised when a blog tag contains adjacent whitespace."""

    pass


class MissingTagsError(BlogDomainError):
    """Raised when a published blog summary has no tags."""

    pass


class DuplicateTagsError(BlogDomainError):
    """Raised when a blog tag appears more than once."""

    pass


class InvalidUrlFragmentTypeError(BlogDomainError):
    """Raised when a blog URL fragment is not a string."""

    pass


class EmptyUrlFragmentError(BlogDomainError):
    """Raised when a blog URL fragment is empty."""

    pass


class UrlFragmentTooLongError(BlogDomainError):
    """Raised when a blog URL fragment exceeds the maximum length."""

    pass


class InvalidUrlFragmentCharactersError(BlogDomainError):
    """Raised when a blog URL fragment contains characters that are not allowed."""

    pass


class InvalidThumbnailFilenameTypeError(BlogDomainError):
    """Raised when a blog thumbnail filename is not a string."""

    pass


class EmptyThumbnailFilenameError(BlogDomainError):
    """Raised when a blog thumbnail filename is empty."""

    pass


class InvalidThumbnailFilenameError(BlogDomainError):
    """Raised when a blog thumbnail filename is malformed."""

    pass


class InvalidSummaryTypeError(BlogDomainError):
    """Raised when blog summary text is not a string."""

    pass


class EmptySummaryError(BlogDomainError):
    """Raised when published blog summary text is empty."""

    pass
