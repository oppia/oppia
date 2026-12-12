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

"""Unit tests for skill model audit error classes."""

from __future__ import annotations

from core.jobs.types import base_validation_errors_test, skill_validation_errors
from core.platform import models

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import skill_models

(skill_models,) = models.Registry.import_models([models.Names.SKILL])


class SkillSummaryPropertyMismatchErrorTests(
    base_validation_errors_test.AuditErrorsTestBase
):

    def test_message(self) -> None:
        model = skill_models.SkillSummaryModel(
            id='skill_id_123',
            description='Summary desc',
            misconception_count=1,
            language_code='en',
            skill_model_last_updated=self.NOW,
            skill_model_created_on=self.YEAR_AGO,
            version=1,
            created_on=self.YEAR_AGO,
            last_updated=self.NOW,
        )
        error = skill_validation_errors.SkillSummaryPropertyMismatchError(
            model, 'description', 'Summary desc', 'Skill desc'
        )

        self.assertEqual(
            error.stderr,
            'SkillSummaryPropertyMismatchError in SkillSummaryModel'
            '(id="skill_id_123"): description \'Summary desc\' does not match '
            'SkillModel value \'Skill desc\'',
        )

    def test_datetime_message(self) -> None:
        model = skill_models.SkillSummaryModel(
            id='skill_id_123',
            description='Summary desc',
            misconception_count=1,
            language_code='en',
            skill_model_last_updated=self.NOW,
            skill_model_created_on=self.YEAR_AGO,
            version=1,
            created_on=self.YEAR_AGO,
            last_updated=self.NOW,
        )
        error = skill_validation_errors.SkillSummaryPropertyMismatchError(
            model, 'skill_model_created_on', self.YEAR_AGO, self.NOW
        )

        self.assertEqual(
            error.stderr,
            'SkillSummaryPropertyMismatchError in SkillSummaryModel'
            '(id="skill_id_123"): skill_model_created_on %s does not match '
            'SkillModel value %s'
            % (self.YEAR_AGO.isoformat(), self.NOW.isoformat()),
        )
