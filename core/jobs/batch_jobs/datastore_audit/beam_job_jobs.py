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

"""Validation jobs for Apache Beam job models."""

from __future__ import annotations

import re

from core import utils
from core.domain import beam_job_domain
from core.jobs.batch_jobs.datastore_audit import base_validation_jobs
from core.jobs.types import (
    base_validation_errors,
    beam_job_validation_errors,
    job_run_result,
    model_property,
)
from core.platform import models

from typing import Callable, Iterator, List

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import base_models, beam_job_models

(base_models, beam_job_models) = models.Registry.import_models(
    [models.Names.BASE_MODEL, models.Names.BEAM_JOB]
)

_RESULT_ID_PATTERN = re.compile(r'^[A-Za-z0-9-_]{22}$')


class BeamJobRunResultModelValidationJob(
    base_validation_jobs.BaseValidationJob
):
    """Validates BeamJobRunResultModel instances."""

    def get_validation_fns(
        self,
    ) -> List[
        Callable[[base_models.BaseModel], Iterator[job_run_result.JobRunResult]]
    ]:
        return [
            self.validate_id_format,
            self.validate_job_id_relationship,
        ]

    def validate_id_format(
        self, model: base_models.BaseModel
    ) -> Iterator[beam_job_validation_errors.InvalidBeamJobRunResultIdError]:
        """Validates that the model ID matches get_new_id() format.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            InvalidBeamJobRunResultIdError. The error for an invalid ID format.
        """
        if not isinstance(model, beam_job_models.BeamJobRunResultModel):
            return

        if not _RESULT_ID_PATTERN.fullmatch(model.id):
            yield beam_job_validation_errors.InvalidBeamJobRunResultIdError(
                model
            )

    def validate_job_id_relationship(
        self, model: base_models.BaseModel
    ) -> Iterator[base_validation_errors.ModelRelationshipError]:
        """Validates that job_id references an existing, non-deleted
        BeamJobRunModel.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            ModelRelationshipError. The error when the parent BeamJobRunModel
            is missing or deleted.
        """
        if not isinstance(model, beam_job_models.BeamJobRunResultModel):
            return

        if not isinstance(model.job_id, str) or not model.job_id:
            return

        parent_model = beam_job_models.BeamJobRunModel.get(
            model.job_id, strict=False
        )
        if parent_model is None or parent_model.deleted:
            yield base_validation_errors.ModelRelationshipError(
                id_property=model_property.ModelProperty(
                    beam_job_models.BeamJobRunResultModel,
                    beam_job_models.BeamJobRunResultModel.job_id,
                ),
                model=model,
                target_kind='BeamJobRunModel',
                target_id=model.job_id,
            )

    def validate_domain_object(
        self, model: base_models.BaseModel
    ) -> Iterator[base_validation_errors.ModelDomainObjectValidateError]:
        """Validates the domain object represented by a BeamJobRunResultModel.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            ModelDomainObjectValidateError. The domain validation error.
        """
        if not isinstance(model, beam_job_models.BeamJobRunResultModel):
            return

        domain_object = beam_job_domain.BeamJobRunResult(
            job_id=model.job_id,
            stdout=model.stdout,
            stderr=model.stderr,
            validate_on_init=False,
        )
        try:
            domain_object.validate()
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
