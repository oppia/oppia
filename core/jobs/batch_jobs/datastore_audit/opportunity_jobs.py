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

"""Validation jobs for opportunity models."""

from __future__ import annotations

from core import utils
from core.domain import opportunity_services
from core.jobs.batch_jobs.datastore_audit import base_validation_jobs
from core.jobs.types import (
    base_validation_errors,
    job_run_result,
    model_property,
)
from core.platform import models

from typing import Callable, Iterator, List

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import base_models, opportunity_models, skill_models

(base_models, opportunity_models, skill_models) = models.Registry.import_models(
    [models.Names.BASE_MODEL, models.Names.OPPORTUNITY, models.Names.SKILL]
)


class SkillOpportunityModelValidationJob(
    base_validation_jobs.BaseValidationJob
):
    """Validates SkillOpportunityModel instances."""

    def get_validation_fns(
        self,
    ) -> List[
        Callable[[base_models.BaseModel], Iterator[job_run_result.JobRunResult]]
    ]:
        return [self.validate_skill_id]

    def validate_skill_id(
        self, model: base_models.BaseModel
    ) -> Iterator[base_validation_errors.ModelRelationshipError]:
        """Validates that the corresponding skill exists.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            ModelRelationshipError. The error for a missing skill.
        """
        if not isinstance(model, opportunity_models.SkillOpportunityModel):
            return

        # Deleted opportunities no longer require an active skill.
        if model.deleted:
            return

        if skill_models.SkillModel.get(model.id, strict=False) is None:
            yield base_validation_errors.ModelRelationshipError(
                id_property=model_property.ModelProperty(
                    opportunity_models.SkillOpportunityModel,
                    opportunity_models.SkillOpportunityModel.id,
                ),
                model=model,
                target_kind='SkillModel',
                target_id=model.id,
            )

    def validate_domain_object(
        self, model: base_models.BaseModel
    ) -> Iterator[base_validation_errors.ModelDomainObjectValidateError]:
        """Validates the skill opportunity domain object.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            ModelDomainObjectValidateError. The domain validation error.
        """
        if not isinstance(model, opportunity_models.SkillOpportunityModel):
            return

        try:
            opportunity_services.get_skill_opportunity_from_model(model)
        except utils.ValidationError as error:
            yield base_validation_errors.ModelDomainObjectValidateError(
                model, str(error)
            )

    def get_validate_domain_object_fn(
        self,
    ) -> Callable[
        [base_models.BaseModel], Iterator[job_run_result.JobRunResult]
    ]:
        return self.validate_domain_object
