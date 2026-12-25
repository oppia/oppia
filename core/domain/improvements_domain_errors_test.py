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
"""Tests for improvements domain error classes."""

from __future__ import annotations

from core import utils
from core.domain import improvements_domain_errors
from core.tests import test_utils


class ImprovementsDomainErrorsTests(test_utils.GenericTestBase):
    """Tests improvements domain error inheritance."""

    def test_improvements_errors_are_validation_errors(self) -> None:
        error_classes = [
            improvements_domain_errors.InvalidEntityTypeError,
            improvements_domain_errors.InvalidEntityIdError,
            improvements_domain_errors.InvalidEntityVersionError,
            improvements_domain_errors.InvalidTaskTypeError,
            improvements_domain_errors.InvalidTargetTypeError,
            improvements_domain_errors.InvalidTargetIdError,
            improvements_domain_errors.InvalidIssueDescriptionError,
            improvements_domain_errors.InvalidTaskStatusError,
            improvements_domain_errors.InvalidResolutionDetailsError,
        ]
        for error_class in error_classes:
            self.assertTrue(issubclass(error_class, utils.ValidationError))
