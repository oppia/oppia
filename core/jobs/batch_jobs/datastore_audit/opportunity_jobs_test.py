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

"""Tests for opportunity model validation jobs."""

from __future__ import annotations

from core import feconf
from core.jobs import job_test_utils
from core.jobs.batch_jobs.datastore_audit import opportunity_jobs
from core.jobs.types import base_validation_errors, model_property
from core.platform import models

from typing import Type

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import opportunity_models, skill_models

(opportunity_models, skill_models) = models.Registry.import_models(
    [models.Names.OPPORTUNITY, models.Names.SKILL]
)


class SkillOpportunityModelValidationJobTests(job_test_utils.JobTestBase):
    """Tests SkillOpportunityModelValidationJob."""

    JOB_CLASS: Type[opportunity_jobs.SkillOpportunityModelValidationJob] = (
        opportunity_jobs.SkillOpportunityModelValidationJob
    )

    def setUp(self) -> None:
        super().setUp()
        self.skill = self.create_model(
            skill_models.SkillModel,
            id='skill_id',
            description='A skill',
            language_code='en',
            misconceptions_schema_version=(
                feconf.CURRENT_MISCONCEPTIONS_SCHEMA_VERSION
            ),
            rubric_schema_version=feconf.CURRENT_RUBRIC_SCHEMA_VERSION,
            skill_contents_schema_version=(
                feconf.CURRENT_SKILL_CONTENTS_SCHEMA_VERSION
            ),
            next_misconception_id=0,
            all_questions_merged=False,
        )
        self.opportunity = self.create_model(
            opportunity_models.SkillOpportunityModel,
            id='skill_id',
            skill_description='A skill',
            question_count=0,
        )

    def test_valid_opportunity_produces_no_errors(self) -> None:
        self.put_multi([self.skill, self.opportunity])

        self.assert_job_output_is([])

    def test_missing_skill_produces_relationship_error(self) -> None:
        self.put_multi([self.opportunity])
        expected_error = base_validation_errors.ModelRelationshipError(
            id_property=model_property.ModelProperty(
                opportunity_models.SkillOpportunityModel,
                opportunity_models.SkillOpportunityModel.id,
            ),
            model=self.opportunity,
            target_kind='SkillModel',
            target_id='skill_id',
        )

        self.assert_job_output_is(
            [{'ModelRelationshipError': [expected_error.stderr]}]
        )

    def test_deleted_opportunity_with_deleted_skill_produces_no_errors(
        self
    ) -> None:
        self.skill.deleted = True
        self.opportunity.deleted = True
        self.put_multi([self.skill, self.opportunity])

        self.assert_job_output_is([])

    def test_active_opportunity_with_deleted_skill_produces_relationship_error(
        self
    ) -> None:
        self.skill.deleted = True
        self.put_multi([self.skill, self.opportunity])

        expected_error = base_validation_errors.ModelRelationshipError(
            id_property=model_property.ModelProperty(
                opportunity_models.SkillOpportunityModel,
                opportunity_models.SkillOpportunityModel.id,
            ),
            model=self.opportunity,
            target_kind='SkillModel',
            target_id='skill_id',
        )
        self.assert_job_output_is(
            [{'ModelRelationshipError': [expected_error.stderr]}]
        )

    def test_invalid_question_count_produces_domain_error(self) -> None:
        self.opportunity.question_count = -1
        self.put_multi([self.skill, self.opportunity])
        expected_error = base_validation_errors.ModelDomainObjectValidateError(
            self.opportunity,
            'Expected question_count to be a non-negative integer, received -1',
        )

        self.assert_job_output_is(
            [{'ModelDomainObjectValidateError': [expected_error.stderr]}]
        )

    def test_invalid_description_produces_domain_error(self) -> None:
        self.opportunity.skill_description = ''
        self.put_multi([self.skill, self.opportunity])
        expected_error = base_validation_errors.ModelDomainObjectValidateError(
            self.opportunity, 'Description field should not be empty'
        )

        self.assert_job_output_is(
            [{'ModelDomainObjectValidateError': [expected_error.stderr]}]
        )
