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

"""Validation jobs for statistics models."""

from __future__ import annotations

from core import utils
from core.domain import stats_services
from core.jobs.batch_jobs.datastore_audit import base_validation_jobs
from core.jobs.io import ndb_io
from core.jobs.types import (
    base_validation_errors,
    job_run_result,
    model_property,
    statistics_validation_errors,
)
from core.platform import models

import apache_beam as beam
from typing import Callable, Iterable, Iterator, List, Tuple, TypedDict, Union

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import base_models, exp_models, stats_models

(base_models, exp_models, stats_models) = models.Registry.import_models(
    [
        models.Names.BASE_MODEL,
        models.Names.EXPLORATION,
        models.Names.STATISTICS,
    ]
)

STATS_MODEL = stats_models.ExplorationStatsModel


class StatsAndExplorationModels(TypedDict):
    """The stats and exploration models that share an exploration ID, as
    grouped by CoGroupByKey.
    """

    stats: Iterable[stats_models.ExplorationStatsModel]
    explorations: Iterable[exp_models.ExplorationModel]


class ExplorationStatsModelValidationJob(
    base_validation_jobs.BaseValidationJob
):
    """Validates ExplorationStatsModel instances."""

    def get_validation_fns(
        self,
    ) -> List[
        Callable[[base_models.BaseModel], Iterator[job_run_result.JobRunResult]]
    ]:
        return [
            self.validate_model_id,
        ]

    def validate_model_id(
        self, model: base_models.BaseModel
    ) -> Iterator[statistics_validation_errors.InvalidExplorationStatsIdError]:
        """Validates that the model ID is [exp_id].[exp_version].

        Args:
            model: BaseModel. The model to validate.

        Yields:
            InvalidExplorationStatsIdError. The error for a mismatched ID.
        """
        if not isinstance(model, STATS_MODEL):
            return

        if model.id != STATS_MODEL.get_entity_id(
            model.exp_id, model.exp_version
        ):
            yield statistics_validation_errors.InvalidExplorationStatsIdError(
                model
            )

    def get_reference_validation_results(
        self,
    ) -> List[beam.PCollection[job_run_result.JobRunResult]]:
        """Checks the stats against the explorations they refer to.

        The stats and exploration models are loaded with ndb_io.GetModels and
        joined by exploration ID, because the datastore cannot be read from
        inside a pipeline step.

        Returns:
            list(PCollection). The validation errors found.
        """
        stats_by_exp_id = (
            self.pipeline
            | 'Get ExplorationStatsModels'
            >> ndb_io.GetModels(STATS_MODEL.get_all(include_deleted=False))
            | 'Key stats by exploration ID'
            >> beam.Map(lambda model: (model.exp_id, model))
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
        return [
            {'stats': stats_by_exp_id, 'explorations': explorations_by_id}
            | 'Join stats with explorations' >> beam.CoGroupByKey()
            | 'Validate exploration references'
            >> beam.FlatMap(validate_exploration_references)
        ]

    def validate_domain_object(
        self, model: base_models.BaseModel
    ) -> Iterator[base_validation_errors.ModelDomainObjectValidateError]:
        """Validates the ExplorationStats domain object built from the model,
        including the StateStats of each state.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            ModelDomainObjectValidateError. The domain validation error.
        """
        if not isinstance(model, STATS_MODEL):
            return

        try:
            # Building the domain object fails with a KeyError or TypeError
            # when the stored state_stats_mapping is malformed.
            exploration_stats = stats_services.get_exploration_stats_from_model(
                model
            )
            exploration_stats.validate()
            for state_stats in exploration_stats.state_stats_mapping.values():
                state_stats.validate()
        except (utils.ValidationError, KeyError, TypeError) as error:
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
    exp_id_and_models: Tuple[str, StatsAndExplorationModels],
) -> Iterator[
    Union[
        base_validation_errors.ModelRelationshipError,
        statistics_validation_errors.ExpVersionTooHighError,
        statistics_validation_errors.StateNamesNotInExplorationInfo,
    ]
]:
    """Validates that the stats of an exploration refer to an existing
    exploration and an existing version of it. For stats of the exploration's
    current version, also reports state names that the exploration does not
    have. Older versions are not compared, since their states may have
    changed legitimately since then.

    Args:
        exp_id_and_models: tuple(str, StatsAndExplorationModels). The
            exploration ID, and the stats and exploration models that have
            that ID.

    Yields:
        ModelRelationshipError. The error for a missing exploration.
        ExpVersionTooHighError. The error for an exp_version newer than the
        exploration's version.
        StateNamesNotInExplorationInfo. Information about state names that
        are not in the current version of the exploration.
    """
    exp_id, models_by_kind = exp_id_and_models
    exploration_model = next(iter(models_by_kind['explorations']), None)
    for model in models_by_kind['stats']:
        if exploration_model is None:
            yield base_validation_errors.ModelRelationshipError(
                id_property=model_property.ModelProperty(
                    STATS_MODEL, STATS_MODEL.exp_id
                ),
                model=model,
                target_kind='ExplorationModel',
                target_id=exp_id,
            )
            continue

        if model.exp_version > exploration_model.version:
            yield statistics_validation_errors.ExpVersionTooHighError(
                model, exploration_model.version
            )
            continue

        if model.exp_version == exploration_model.version:
            unknown_state_names = [
                state_name
                for state_name in model.state_stats_mapping
                if state_name not in exploration_model.states
            ]
            if unknown_state_names:
                yield (
                    statistics_validation_errors.StateNamesNotInExplorationInfo(
                        model, unknown_state_names
                    )
                )
