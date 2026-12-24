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

"""Validation jobs for audit models."""

from __future__ import annotations

import re

from core import utils
from core.domain import role_domain
from core.jobs.batch_jobs.datastore_audit import base_validation_jobs
from core.jobs.types import base_validation_errors, job_run_result
from core.platform import models

from typing import Callable, Iterator, List

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import audit_models, base_models, datastore_services

(audit_models, base_models) = models.Registry.import_models(
    [models.Names.AUDIT, models.Names.BASE_MODEL]
)
datastore_services = models.Registry.import_datastore_services()

ROLE_QUERY_AUDIT_ID_REGEX = r'[^.]+\.[0-9]+\.[^.]+\.[0-9]+'


class RoleQueryAuditModelIdMismatchError(
    base_validation_errors.BaseValidationError
):
    """Error for a key whose user ID or intent differs from its payload."""

    def __init__(self, model: audit_models.RoleQueryAuditModel) -> None:
        super().__init__(
            'Key user ID or intent differs from the payload', model
        )


class RoleQueryAuditModelValidationJob(base_validation_jobs.BaseValidationJob):
    """Validates current and historical RoleQueryAuditModel rows."""

    def get_models_query(self) -> datastore_services.Query:
        return audit_models.RoleQueryAuditModel.query()

    def get_validation_fns(
        self,
    ) -> List[
        Callable[[base_models.BaseModel], Iterator[job_run_result.JobRunResult]]
    ]:
        return [self.validate_model_id]

    def get_validate_domain_object_fn(
        self,
    ) -> Callable[
        [base_models.BaseModel], Iterator[job_run_result.JobRunResult]
    ]:
        return self.validate_domain_object

    def validate_model_id(
        self, model: base_models.BaseModel
    ) -> Iterator[base_validation_errors.BaseValidationError]:
        """Validates the shape of the key and consistency with the payload.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            BaseValidationError. An invalid or inconsistent key error.
        """
        assert isinstance(model, audit_models.RoleQueryAuditModel)
        if not re.fullmatch(ROLE_QUERY_AUDIT_ID_REGEX, model.id):
            yield base_validation_errors.ModelIdRegexError(
                model, ROLE_QUERY_AUDIT_ID_REGEX
            )
            return

        user_id, _, intent, _ = model.id.split('.')
        if user_id != model.user_id or intent != model.intent:
            yield RoleQueryAuditModelIdMismatchError(model)

    def validate_domain_object(
        self, model: base_models.BaseModel
    ) -> Iterator[base_validation_errors.ModelDomainObjectValidateError]:
        """Validates the stored payload without looking up users.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            ModelDomainObjectValidateError. The invalid payload error.
        """
        assert isinstance(model, audit_models.RoleQueryAuditModel)
        audit = role_domain.RoleQueryAudit(
            model.user_id, model.intent, model.role, model.username
        )
        try:
            audit.validate_for_storage_audit()
        except utils.ValidationError as error:
            yield base_validation_errors.ModelDomainObjectValidateError(
                model, str(error)
            )
