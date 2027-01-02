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

"""Unit tests for skill domain error classes."""

from __future__ import annotations

import datetime

from core.domain import skill_domain_errors
from core.tests import test_utils


class SkillSummaryDomainErrorTests(test_utils.GenericTestBase):
    """Unit tests for SkillSummary domain error classes."""

    def test_error_messages(self) -> None:
        self.assertEqual(
            str(skill_domain_errors.InvalidSkillSummaryIdTypeError()),
            'Skill id should be a string.',
        )
        self.assertEqual(
            str(skill_domain_errors.InvalidSkillSummaryIdError()),
            'Invalid skill id.',
        )
        self.assertEqual(
            str(skill_domain_errors.InvalidSkillSummaryDescriptionTypeError()),
            'Description should be a string.',
        )
        self.assertEqual(
            str(skill_domain_errors.EmptySkillSummaryDescriptionError()),
            'Description field should not be empty',
        )
        self.assertEqual(
            str(
                skill_domain_errors.InvalidSkillSummaryLanguageCodeTypeError(0)
            ),
            'Expected language code to be a string, received 0',
        )
        self.assertEqual(
            str(
                skill_domain_errors.InvalidSkillSummaryLanguageCodeError(
                    'invalid'
                )
            ),
            'Invalid language code: invalid',
        )
        self.assertEqual(
            str(
                skill_domain_errors.InvalidSkillSummaryMisconceptionCountTypeError(
                    '10'
                )
            ),
            'Expected misconception_count to be an int, received \'10\'',
        )
        self.assertEqual(
            str(
                skill_domain_errors.NegativeSkillSummaryMisconceptionCountError(
                    -1
                )
            ),
            'Expected misconception_count to be non-negative, received \'-1\'',
        )
        self.assertEqual(
            str(skill_domain_errors.InvalidSkillSummaryVersionTypeError('1')),
            'Expected version to be an int, received 1',
        )
        self.assertEqual(
            str(skill_domain_errors.InvalidSkillSummaryVersionError(0)),
            'Expected version to be greater than or equal to 1, received 0',
        )
        self.assertEqual(
            str(
                skill_domain_errors.InvalidSkillSummaryTimestampTypeError(
                    'skill_model_created_on', 'not_a_dt'
                )
            ),
            'Expected skill_model_created_on to be a datetime, received not_a_dt',
        )
        dt1 = datetime.datetime(2026, 1, 2, tzinfo=datetime.timezone.utc)
        dt2 = datetime.datetime(2026, 1, 1, tzinfo=datetime.timezone.utc)
        self.assertEqual(
            str(
                skill_domain_errors.InconsistentSkillSummaryTimestampsError(
                    dt1, dt2
                )
            ),
            'Expected skill_model_created_on (%s) to be less than or equal to '
            'skill_model_last_updated (%s)' % (dt1, dt2),
        )
