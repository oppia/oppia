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
from core.jobs.io import ndb_io
from core.jobs.types import (
    base_validation_errors,
    improvements_validation_errors,
    job_run_result,
    model_property,
)
from core.platform import models

import apache_beam as beam
from typing import Callable, Dict, Iterator, List, Tuple, Union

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
        return []

    def get_reference_validation_results(
        self,
    ) -> List[beam.PCollection[job_run_result.JobRunResult]]:
        """Checks the tasks against the explorations and users they refer to.

        The models are loaded with ndb_io.GetModels and joined by ID, because
        the datastore cannot be read from inside a pipeline step.

        Returns:
            list(PCollection). The validation errors found.
        """
        tasks = self.pipeline | 'Get ExplorationStatsTaskEntryModels' >> (
            ndb_io.GetModels(TASK_ENTRY_MODEL.get_all(include_deleted=False))
        )
        tasks_by_exp_id = tasks | 'Key tasks by exploration ID' >> beam.Map(
            lambda model: (model.entity_id, model)
        )
        explorations_by_id = (
            self.pipeline
            | 'Get ExplorationModels'
            >> ndb_io.GetModels(
                exp_models.ExplorationModel.get_all(include_deleted=False)
            )
            | 'Key explorations by ID'
            >> beam.Map(lambda model: (model.id, model))
        )
        tasks_by_resolver_id = (
            tasks
            | 'Keep tasks with a resolver to check'
            >> beam.Filter(has_resolver_to_check)
            | 'Key tasks by resolver ID'
            >> beam.Map(lambda model: (model.resolver_id, model))
        )
        user_ids = (
            self.pipeline
            | 'Get UserSettingsModels'
            >> ndb_io.GetModels(
                user_models.UserSettingsModel.get_all(include_deleted=False)
            )
            | 'Key users by ID' >> beam.Map(lambda model: (model.id, model.id))
        )
        return [
            {'tasks': tasks_by_exp_id, 'explorations': explorations_by_id}
            | 'Join tasks with explorations' >> beam.CoGroupByKey()
            | 'Validate exploration references'
            >> beam.FlatMap(validate_exploration_references),
            {'tasks': tasks_by_resolver_id, 'users': user_ids}
            | 'Join tasks with resolvers' >> beam.CoGroupByKey()
            | 'Validate resolver references'
            >> beam.FlatMap(validate_resolver_references),
        ]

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


def validate_exploration_references(
    exp_id_and_models: Tuple[
        str,
        Dict[
            str,
            List[
                Union[
                    improvements_models.ExplorationStatsTaskEntryModel,
                    exp_models.ExplorationModel,
                ]
            ],
        ],
    ],
) -> Iterator[
    Union[
        base_validation_errors.ModelRelationshipError,
        improvements_validation_errors.EntityVersionTooHighError,
    ]
]:
    """Validates that the tasks of an exploration refer to an existing
    exploration, and that their entity_version is not newer than that
    exploration.

    Args:
        exp_id_and_models: tuple(str, dict). The exploration ID, and a dict
            with the task models ('tasks') and exploration models
            ('explorations') that have that ID.

    Yields:
        ModelRelationshipError. The error for a missing exploration.
        EntityVersionTooHighError. The error for a task whose entity_version
        is newer than the exploration's version.
    """
    exp_id, models_by_kind = exp_id_and_models
    explorations = models_by_kind['explorations']
    exploration_model = explorations[0] if explorations else None
    for model in models_by_kind['tasks']:
        assert isinstance(model, TASK_ENTRY_MODEL)
        if exploration_model is None:
            yield base_validation_errors.ModelRelationshipError(
                id_property=model_property.ModelProperty(
                    TASK_ENTRY_MODEL, TASK_ENTRY_MODEL.entity_id
                ),
                model=model,
                target_kind='ExplorationModel',
                target_id=exp_id,
            )
            continue

        assert isinstance(exploration_model, exp_models.ExplorationModel)
        if model.entity_version > exploration_model.version:
            yield improvements_validation_errors.EntityVersionTooHighError(
                model, exploration_model.version
            )


def has_resolver_to_check(
    model: improvements_models.ExplorationStatsTaskEntryModel,
) -> bool:
    """Returns whether the resolver of the task should be checked. Only
    resolved tasks have a resolver. Pseudonymous IDs are skipped, since
    wipeout puts them in place of deleted users and they have no
    UserSettingsModel.

    Args:
        model: ExplorationStatsTaskEntryModel. The task model.

    Returns:
        bool. Whether the resolver of the task should be checked.
    """
    return (
        model.status == constants.TASK_STATUS_RESOLVED
        and model.resolver_id is not None
        and not utils.is_pseudonymous_id(model.resolver_id)
    )


def validate_resolver_references(
    resolver_id_and_models: Tuple[
        str,
        Dict[
            str,
            List[
                Union[improvements_models.ExplorationStatsTaskEntryModel, str]
            ],
        ],
    ],
) -> Iterator[base_validation_errors.ModelRelationshipError]:
    """Validates that the resolver of each resolved task is an existing user.

    Args:
        resolver_id_and_models: tuple(str, dict). The resolver ID, and a dict
            with the task models ('tasks') resolved by that user and the
            matching user IDs ('users').

    Yields:
        ModelRelationshipError. The error for a missing resolver.
    """
    resolver_id, models_by_kind = resolver_id_and_models
    if models_by_kind['users']:
        return
    for model in models_by_kind['tasks']:
        assert isinstance(model, TASK_ENTRY_MODEL)
        yield base_validation_errors.ModelRelationshipError(
            id_property=model_property.ModelProperty(
                TASK_ENTRY_MODEL, TASK_ENTRY_MODEL.resolver_id
            ),
            model=model,
            target_kind='UserSettingsModel',
            target_id=resolver_id,
        )
