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

"""Validation jobs for translation models."""

from __future__ import annotations

from core import utils
from core.domain import translation_fetchers
from core.jobs.batch_jobs.datastore_audit import base_validation_jobs
from core.jobs.types import (
    base_validation_errors,
    job_run_result,
    translation_validation_errors,
)
from core.platform import models

from typing import Callable, Iterator, List

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import base_models, translation_models

(base_models, translation_models) = models.Registry.import_models(
    [models.Names.BASE_MODEL, models.Names.TRANSLATION]
)


class MachineTranslationModelValidationJob(
    base_validation_jobs.BaseValidationJob
):
    """Validates MachineTranslationModel instances."""

    def get_validation_fns(
        self,
    ) -> List[
        Callable[[base_models.BaseModel], Iterator[job_run_result.JobRunResult]]
    ]:
        return [
            self.validate_hashed_source_text,
            self.validate_model_id,
        ]

    def validate_hashed_source_text(
        self, model: base_models.BaseModel
    ) -> Iterator[translation_validation_errors.InvalidHashedSourceTextError]:
        """Validates that hashed_source_text is the hash of source_text.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            InvalidHashedSourceTextError. The error for an incorrect hash.
        """
        if not isinstance(model, translation_models.MachineTranslationModel):
            return

        # The max length must match MachineTranslationModel.create().
        expected_hash = utils.convert_to_hash(model.source_text, 50)
        if model.hashed_source_text != expected_hash:
            yield translation_validation_errors.InvalidHashedSourceTextError(
                model, expected_hash
            )

    def validate_model_id(
        self, model: base_models.BaseModel
    ) -> Iterator[
        translation_validation_errors.InvalidMachineTranslationIdError
    ]:
        """Validates that the ID matches the language codes and the hash.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            InvalidMachineTranslationIdError. The error for an incorrect ID.
        """
        if not isinstance(model, translation_models.MachineTranslationModel):
            return

        expected_id = '%s.%s.%s' % (
            model.source_language_code,
            model.target_language_code,
            model.hashed_source_text,
        )
        if model.id != expected_id:
            yield translation_validation_errors.InvalidMachineTranslationIdError(
                model, expected_id
            )

    def validate_domain_object(
        self, model: base_models.BaseModel
    ) -> Iterator[base_validation_errors.ModelDomainObjectValidateError]:
        """Validates the domain object represented by a machine translation.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            ModelDomainObjectValidateError. The domain validation error.
        """
        if not isinstance(model, translation_models.MachineTranslationModel):
            return

        domain_object = translation_fetchers.get_translation_from_model(model)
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
