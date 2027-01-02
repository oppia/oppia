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

"""Tests for blog domain error classes."""

from __future__ import annotations

from core import utils
from core.domain import blog_domain_errors
from core.tests import test_utils


class BlogDomainErrorsTests(test_utils.GenericTestBase):
    """Tests blog domain error inheritance."""

    def test_all_errors_are_blog_domain_validation_errors(self) -> None:
        self.assertTrue(
            issubclass(
                blog_domain_errors.BlogDomainError, utils.ValidationError
            )
        )
        for error_class in (
            blog_domain_errors.InvalidTitleTypeError,
            blog_domain_errors.TitleTooLongError,
            blog_domain_errors.EmptyTitleError,
            blog_domain_errors.InvalidTagTypeError,
            blog_domain_errors.EmptyTagError,
            blog_domain_errors.InvalidTagCharactersError,
            blog_domain_errors.TagSurroundingWhitespaceError,
            blog_domain_errors.TagAdjacentWhitespaceError,
            blog_domain_errors.MissingTagsError,
            blog_domain_errors.DuplicateTagsError,
            blog_domain_errors.InvalidUrlFragmentTypeError,
            blog_domain_errors.EmptyUrlFragmentError,
            blog_domain_errors.UrlFragmentTooLongError,
            blog_domain_errors.InvalidUrlFragmentCharactersError,
            blog_domain_errors.InvalidThumbnailFilenameTypeError,
            blog_domain_errors.EmptyThumbnailFilenameError,
            blog_domain_errors.InvalidThumbnailFilenameError,
            blog_domain_errors.InvalidSummaryTypeError,
            blog_domain_errors.EmptySummaryError,
        ):
            with self.subTest(error_class.__name__):
                self.assertTrue(
                    issubclass(error_class, blog_domain_errors.BlogDomainError)
                )
