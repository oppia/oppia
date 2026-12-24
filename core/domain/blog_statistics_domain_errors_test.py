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

"""Tests for blog statistics validation errors."""

from __future__ import annotations

from core import utils
from core.domain import blog_statistics_domain_errors as errors
from core.tests import test_utils


class BlogStatisticsDomainErrorsTests(test_utils.GenericTestBase):
    """Verifies that callers can catch all reading-time validation errors."""

    def test_typed_errors_preserve_validation_error_contract(self) -> None:
        for error_type in (
            errors.MissingBlogPostIdError,
            errors.InvalidBlogPostIdTypeError,
            errors.InvalidBlogPostIdLengthError,
            errors.InvalidReadingTimeCountTypeError,
            errors.NegativeReadingTimeCountError,
            errors.InvalidReadBucketError,
            errors.InvalidReadPeriodError,
            errors.InvalidReadCountError,
        ):
            with self.subTest(error_type=error_type):
                error = error_type('Invalid summary')
                self.assertIsInstance(error, errors.BlogStatisticsDomainError)
                self.assertIsInstance(error, utils.ValidationError)
                self.assertEqual(str(error), 'Invalid summary')
