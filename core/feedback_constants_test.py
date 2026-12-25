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

"""Tests for constants shared by feedback modules."""

from __future__ import annotations

from core import feedback_constants
from core.tests import test_utils


class FeedbackConstantsTests(test_utils.GenericTestBase):
    """Tests feedback status constants."""

    def test_status_choices_contain_all_supported_statuses(self) -> None:
        self.assertEqual(
            feedback_constants.STATUS_CHOICES,
            [
                feedback_constants.STATUS_CHOICES_OPEN,
                feedback_constants.STATUS_CHOICES_FIXED,
                feedback_constants.STATUS_CHOICES_IGNORED,
                feedback_constants.STATUS_CHOICES_COMPLIMENT,
                feedback_constants.STATUS_CHOICES_NOT_ACTIONABLE,
            ],
        )
