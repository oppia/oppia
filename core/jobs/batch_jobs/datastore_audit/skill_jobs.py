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

"""Validation jobs for skill models."""

from __future__ import annotations

from core import utils
from core.domain import skill_domain
from core.jobs.batch_jobs.datastore_audit import base_validation_jobs
from core.jobs.types import (
    base_validation_errors,
    job_run_result,
    model_property,
    skill_validation_errors,
)
from core.platform import models

from typing import Callable, Iterator, List, Tuple

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import base_models, datastore_services, skill_models

(base_models, skill_models) = models.Registry.import_models(
    [models.Names.BASE_MODEL, models.Names.SKILL]
)

datastore_services = models.Registry.import_datastore_services()


class SkillSummaryModelValidationJob(base_validation_jobs.BaseValidationJob):
    """Validates SkillSummaryModel instances."""

    def get_validation_fns(
        self,
    ) -> List[
        Callable[[base_models.BaseModel], Iterator[job_run_result.JobRunResult]]
    ]:
        return [
            self.validate_skill_model_consistency,
        ]

    def get_validate_domain_object_fn(
        self,
    ) -> Callable[
        [base_models.BaseModel], Iterator[job_run_result.JobRunResult]
    ]:
        return self.validate_domain_object

    def validate_domain_object(
        self, model: base_models.BaseModel
    ) -> Iterator[base_validation_errors.ModelDomainObjectValidateError]:
        """Validates the SkillSummary domain object of the model.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            ModelDomainObjectValidateError. The domain validation error.
        """
        if not isinstance(model, skill_models.SkillSummaryModel):
            return

        domain_object = skill_domain.SkillSummary(
            model.id,
            model.description,
            model.language_code,
            model.version,
            model.misconception_count,
            model.skill_model_created_on,
            model.skill_model_last_updated,
        )
        try:
            domain_object.validate()
        except utils.ValidationError as error:
            yield base_validation_errors.ModelDomainObjectValidateError(
                model, str(error)
            )

    def validate_skill_model_consistency(
        self, model: base_models.BaseModel
    ) -> Iterator[job_run_result.JobRunResult]:
        """Validates that a corresponding SkillModel exists and its properties
        match the SkillSummaryModel.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            JobRunResult. Any relationship or property mismatch errors found.
        """
        if not isinstance(model, skill_models.SkillSummaryModel):
            return

        if model.deleted:
            return

        with datastore_services.get_ndb_context():
            skill_model = skill_models.SkillModel.get(model.id, strict=False)

        if skill_model is None:
            yield base_validation_errors.ModelRelationshipError(
                id_property=model_property.ModelProperty(
                    skill_models.SkillSummaryModel,
                    skill_models.SkillSummaryModel.id,
                ),
                model=model,
                target_kind='SkillModel',
                target_id=model.id,
            )
            return

        property_pairs: List[
            Tuple[
                str,
                skill_validation_errors.SkillSummaryPropertyValueType,
                skill_validation_errors.SkillSummaryPropertyValueType,
            ]
        ] = [
            ('description', model.description, skill_model.description),
            ('language_code', model.language_code, skill_model.language_code),
            ('version', model.version, skill_model.version),
            (
                'misconception_count',
                model.misconception_count,
                len(skill_model.misconceptions),
            ),
            (
                'skill_model_created_on',
                model.skill_model_created_on,
                skill_model.created_on,
            ),
            (
                'skill_model_last_updated',
                model.skill_model_last_updated,
                skill_model.last_updated,
            ),
        ]
        for property_name, summary_value, skill_value in property_pairs:
            if summary_value != skill_value:
                yield skill_validation_errors.SkillSummaryPropertyMismatchError(
                    model, property_name, summary_value, skill_value
                )
