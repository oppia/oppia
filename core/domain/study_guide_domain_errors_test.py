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

"""Tests for study guide domain error classes."""

from __future__ import annotations

from core import utils
from core.domain import study_guide_domain_errors
from core.tests import test_utils


class StudyGuideDomainErrorsTests(test_utils.GenericTestBase):
    """Tests study guide domain error inheritance."""

    def test_study_guide_errors_are_validation_errors(self) -> None:
        for error_class in (
            study_guide_domain_errors.InvalidTopicIdError,
            study_guide_domain_errors.InvalidVersionError,
            study_guide_domain_errors.InvalidNextContentIdIndexError,
            study_guide_domain_errors.InvalidSectionsError,
            study_guide_domain_errors.InvalidSectionsSchemaVersionError,
            study_guide_domain_errors.InvalidLanguageCodeError,
        ):
            self.assertTrue(issubclass(error_class, utils.ValidationError))
