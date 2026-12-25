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

"""Validation jobs for improvements models."""

from __future__ import annotations

from core import utils
from core.constants import constants
from core.domain import improvements_services
from core.jobs.batch_jobs.datastore_audit import base_validation_jobs
from core.jobs.types import (
    base_validation_errors,
    improvements_validation_errors,
    job_run_result,
    model_property,
)
from core.platform import models

from typing import Callable, Iterator, List, Union

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import (
        base_models,
        exp_models,
        improvements_models,
        user_models,
    )

(base_models, exp_models, improvements_models, user_models) = (
    models.Registry.import_models(
        [
            models.Names.BASE_MODEL,
            models.Names.EXPLORATION,
            models.Names.IMPROVEMENTS,
            models.Names.USER,
        ]
    )
)

TASK_ENTRY_MODEL = improvements_models.ExplorationStatsTaskEntryModel


class ExplorationStatsTaskEntryModelValidationJob(
    base_validation_jobs.BaseValidationJob
):
    """Validates ExplorationStatsTaskEntryModel instances."""

    def get_validation_fns(
        self,
    ) -> List[
        Callable[[base_models.BaseModel], Iterator[job_run_result.JobRunResult]]
    ]:
        return [
            self.validate_exploration_reference,
            self.validate_resolver_id,
        ]

    def validate_exploration_reference(
        self, model: base_models.BaseModel
    ) -> Iterator[
        Union[
            base_validation_errors.ModelRelationshipError,
            improvements_validation_errors.EntityVersionTooHighError,
        ]
    ]:
        """Validates that the task refers to an existing exploration, and
        that its entity_version is not newer than that exploration.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            ModelRelationshipError. The error for a missing exploration.
            EntityVersionTooHighError. The error for a task whose
            entity_version is newer than the exploration's version.
        """
        if not isinstance(
            model, improvements_models.ExplorationStatsTaskEntryModel
        ):
            return

        exploration_model = exp_models.ExplorationModel.get(
            model.entity_id, strict=False
        )
        if exploration_model is None:
            yield base_validation_errors.ModelRelationshipError(
                id_property=model_property.ModelProperty(
                    TASK_ENTRY_MODEL, TASK_ENTRY_MODEL.entity_id
                ),
                model=model,
                target_kind='ExplorationModel',
                target_id=model.entity_id,
            )
            return

        if model.entity_version > exploration_model.version:
            yield improvements_validation_errors.EntityVersionTooHighError(
                model, exploration_model.version
            )

    def validate_resolver_id(
        self, model: base_models.BaseModel
    ) -> Iterator[base_validation_errors.ModelRelationshipError]:
        """Validates that the resolver of a resolved task is an existing user.

        Pseudonymous IDs are skipped, since wipeout puts them in place of
        deleted users and they have no UserSettingsModel.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            ModelRelationshipError. The error for a missing resolver.
        """
        if not isinstance(
            model, improvements_models.ExplorationStatsTaskEntryModel
        ):
            return

        if (
            model.status != constants.TASK_STATUS_RESOLVED
            or model.resolver_id is None
            or utils.is_pseudonymous_id(model.resolver_id)
        ):
            return

        if (
            user_models.UserSettingsModel.get(model.resolver_id, strict=False)
            is None
        ):
            yield base_validation_errors.ModelRelationshipError(
                id_property=model_property.ModelProperty(
                    TASK_ENTRY_MODEL, TASK_ENTRY_MODEL.resolver_id
                ),
                model=model,
                target_kind='UserSettingsModel',
                target_id=model.resolver_id,
            )

    def validate_domain_object(
        self, model: base_models.BaseModel
    ) -> Iterator[base_validation_errors.ModelDomainObjectValidateError]:
        """Validates the TaskEntry domain object built from the model.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            ModelDomainObjectValidateError. The domain validation error.
        """
        if not isinstance(
            model, improvements_models.ExplorationStatsTaskEntryModel
        ):
            return

        task_entry = improvements_services.get_task_entry_from_model(model)
        try:
            task_entry.validate()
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
