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

"""Tests for skill model validation jobs."""

from __future__ import annotations

import datetime

from core.jobs import job_test_utils
from core.jobs.batch_jobs.datastore_audit import skill_jobs
from core.jobs.types import (
    base_validation_errors,
    model_property,
    skill_validation_errors,
)
from core.platform import models

from typing import Dict, List, Optional, Type, Union

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import skill_models

(skill_models,) = models.Registry.import_models([models.Names.SKILL])


class SkillSummaryModelValidationJobTests(job_test_utils.JobTestBase):
    """Tests SkillSummaryModelValidationJob."""

    JOB_CLASS: Type[skill_jobs.SkillSummaryModelValidationJob] = (
        skill_jobs.SkillSummaryModelValidationJob
    )

    SKILL_ID = 'skill_id_123'

    def _create_skill_model(
        self,
        skill_id: str = SKILL_ID,
        description: str = 'Skill description',
        language_code: str = 'en',
        version: int = 1,
        misconceptions: Optional[List[Dict[str, Union[int, str]]]] = None,
        deleted: bool = False,
    ) -> skill_models.SkillModel:
        """Creates a SkillModel instance for testing."""
        return self.create_model(
            skill_models.SkillModel,
            id=skill_id,
            description=description,
            language_code=language_code,
            version=version,
            misconceptions=misconceptions if misconceptions is not None else [],
            misconceptions_schema_version=5,
            rubric_schema_version=1,
            rubrics=[],
            skill_contents_schema_version=4,
            skill_contents={},
            next_misconception_id=0,
            all_questions_merged=False,
            deleted=deleted,
            created_on=self.YEAR_AGO,
            last_updated=self.NOW,
        )

    def _create_skill_summary_model(
        self,
        skill_id: str = SKILL_ID,
        description: str = 'Skill description',
        language_code: str = 'en',
        version: int = 1,
        misconception_count: int = 0,
        skill_model_created_on: Optional[datetime.datetime] = None,
        skill_model_last_updated: Optional[datetime.datetime] = None,
        deleted: bool = False,
    ) -> skill_models.SkillSummaryModel:
        """Creates a SkillSummaryModel instance for testing."""
        return self.create_model(
            skill_models.SkillSummaryModel,
            id=skill_id,
            description=description,
            language_code=language_code,
            version=version,
            misconception_count=misconception_count,
            skill_model_created_on=(
                skill_model_created_on
                if skill_model_created_on is not None
                else self.YEAR_AGO
            ),
            skill_model_last_updated=(
                skill_model_last_updated
                if skill_model_last_updated is not None
                else self.NOW
            ),
            deleted=deleted,
            created_on=self.YEAR_AGO,
            last_updated=self.NOW,
        )

    def test_valid_skill_summary_produces_no_errors(self) -> None:
        skill_model = self._create_skill_model(
            misconceptions=[{'id': 0, 'name': 'm1'}]
        )
        summary_model = self._create_skill_summary_model(misconception_count=1)
        self.put_multi([skill_model, summary_model])

        self.assert_job_output_is([])

    def test_deleted_skill_summary_skips_relationship_check(self) -> None:
        summary_model = self._create_skill_summary_model(deleted=True)
        self.put_multi([summary_model])

        self.assert_job_output_is([])

    def test_non_skill_summary_model_produces_no_errors(self) -> None:
        skill_model = self._create_skill_model()
        self.put_multi([skill_model])

        self.assert_job_output_is([])

    def test_missing_skill_model_produces_relationship_error(self) -> None:
        summary_model = self._create_skill_summary_model()
        self.put_multi([summary_model])

        expected_error = base_validation_errors.ModelRelationshipError(
            id_property=model_property.ModelProperty(
                skill_models.SkillSummaryModel,
                skill_models.SkillSummaryModel.id,
            ),
            model=summary_model,
            target_kind='SkillModel',
            target_id=self.SKILL_ID,
        )
        self.assert_job_output_is(
            [{'ModelRelationshipError': [expected_error.stderr]}]
        )

    def test_invalid_domain_object_produces_domain_validate_error(self) -> None:
        skill_model = self._create_skill_model(
            skill_id='short_id', description=''
        )
        summary_model = self._create_skill_summary_model(
            skill_id='short_id', description=''
        )
        self.put_multi([skill_model, summary_model])

        expected_error = base_validation_errors.ModelDomainObjectValidateError(
            summary_model, 'Invalid skill id.'
        )
        self.assert_job_output_is(
            [{'ModelDomainObjectValidateError': [expected_error.stderr]}]
        )

    def test_property_mismatches_produce_mismatch_errors(self) -> None:
        skill_model = self._create_skill_model(
            description='Skill desc',
            language_code='en',
            version=2,
            misconceptions=[{'id': 0}],
        )
        mismatched_created_on = self.YEAR_AGO - datetime.timedelta(days=1)
        mismatched_last_updated = self.NOW - datetime.timedelta(days=1)
        summary_model = self._create_skill_summary_model(
            description='Summary desc',
            language_code='hi',
            version=1,
            misconception_count=0,
            skill_model_created_on=mismatched_created_on,
            skill_model_last_updated=mismatched_last_updated,
        )
        self.put_multi([skill_model, summary_model])

        expected_errors = [
            skill_validation_errors.SkillSummaryPropertyMismatchError(
                summary_model, 'description', 'Summary desc', 'Skill desc'
            ).stderr,
            skill_validation_errors.SkillSummaryPropertyMismatchError(
                summary_model, 'language_code', 'hi', 'en'
            ).stderr,
            skill_validation_errors.SkillSummaryPropertyMismatchError(
                summary_model, 'version', 1, 2
            ).stderr,
            skill_validation_errors.SkillSummaryPropertyMismatchError(
                summary_model, 'misconception_count', 0, 1
            ).stderr,
            skill_validation_errors.SkillSummaryPropertyMismatchError(
                summary_model,
                'skill_model_created_on',
                mismatched_created_on,
                self.YEAR_AGO,
            ).stderr,
            skill_validation_errors.SkillSummaryPropertyMismatchError(
                summary_model,
                'skill_model_last_updated',
                mismatched_last_updated,
                self.NOW,
            ).stderr,
        ]
        self.assert_job_output_is(
            [{'SkillSummaryPropertyMismatchError': sorted(expected_errors)}]
        )
