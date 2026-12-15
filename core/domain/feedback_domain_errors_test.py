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

"""Tests for feedback domain error classes."""

from __future__ import annotations

from core import utils
from core.domain import feedback_domain_errors
from core.tests import test_utils


class FeedbackDomainErrorsTests(test_utils.GenericTestBase):
    """Tests feedback domain error inheritance."""

    def test_feedback_domain_errors_are_validation_errors(self) -> None:
        error_classes = [
            feedback_domain_errors.InvalidFeedbackThreadIdError,
            feedback_domain_errors.InvalidFeedbackThreadEntityError,
            feedback_domain_errors.InvalidFeedbackThreadAuthorError,
            feedback_domain_errors.InvalidFeedbackThreadStatusError,
            feedback_domain_errors.InvalidFeedbackThreadPropertyError,
        ]

        for error_class in error_classes:
            self.assertTrue(issubclass(error_class, utils.ValidationError))
