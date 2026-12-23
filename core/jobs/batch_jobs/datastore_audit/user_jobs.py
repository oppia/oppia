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

"""Validation jobs for user models."""

from __future__ import annotations

from core import feconf, utils
from core.domain import collection_domain
from core.jobs import job_options
from core.jobs.batch_jobs.datastore_audit import base_validation_jobs
from core.jobs.types import (
    base_validation_errors,
    job_run_result,
    model_property,
    user_validation_errors,
)
from core.platform import models

import apache_beam as beam
from typing import Callable, Dict, Iterator, List

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import (
        base_models,
        collection_models,
        exp_models,
        user_models,
    )

(base_models, collection_models, exp_models, user_models) = (
    models.Registry.import_models(
        [
            models.Names.BASE_MODEL,
            models.Names.COLLECTION,
            models.Names.EXPLORATION,
            models.Names.USER,
        ]
    )
)

datastore_services = models.Registry.import_datastore_services()


def _format_error_group(
    error_group: Dict[str, List[str]],
) -> job_run_result.JobRunResult:
    """Formats a group of validation errors as a job run result.

    Args:
        error_group: dict(str, list(str)). A mapping from error type name to
            the list of truncated error messages for that type.

    Returns:
        JobRunResult. The errors written to stderr.
    """
    return job_run_result.JobRunResult.as_stderr(error_group, use_repr=True)


class CollectionProgressModelValidationJob(
    base_validation_jobs.BaseValidationJob
):
    """Validates CollectionProgressModel instances."""

    def __init__(self, pipeline: beam.Pipeline) -> None:
        """Initializes the job.

        The pipeline's namespace is stored here because pipeline options are
        not reliably accessible from within Beam worker threads, where the
        validation functions run.

        Args:
            pipeline: beam.Pipeline. The pipeline that manages the job.
        """
        super().__init__(pipeline)
        self._namespace = pipeline.options.view_as(
            job_options.JobOptions
        ).namespace

    def run(self) -> beam.PCollection[job_run_result.JobRunResult]:
        """Runs the validation job and converts grouped errors into results.

        BaseValidationJob.run() emits dictionaries of errors grouped by type,
        but the job runner expects JobRunResult objects, so they are converted
        here.

        Returns:
            PCollection. A PCollection of JobRunResult objects.
        """
        return super().run() | 'Format validation errors' >> beam.Map(
            _format_error_group
        )

    def get_validation_fns(
        self,
    ) -> List[
        Callable[[base_models.BaseModel], Iterator[job_run_result.JobRunResult]]
    ]:
        return [
            self.validate_collection_progress_id,
            self.validate_user_id,
            self.validate_collection_id,
            self.validate_completed_explorations,
        ]

    def validate_collection_progress_id(
        self, model: base_models.BaseModel
    ) -> Iterator[user_validation_errors.InvalidCollectionProgressIdError]:
        """Validates that the model ID matches '[user_id].[collection_id]'.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            InvalidCollectionProgressIdError. The error for a mismatched ID.
        """
        if not isinstance(model, user_models.CollectionProgressModel):
            return

        expected_id = '%s.%s' % (model.user_id, model.collection_id)
        if model.id != expected_id:
            yield user_validation_errors.InvalidCollectionProgressIdError(model)

    def validate_user_id(
        self, model: base_models.BaseModel
    ) -> Iterator[base_validation_errors.ModelRelationshipError]:
        """Validates that the referenced user exists.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            ModelRelationshipError. The error for a missing user model.
        """
        if not isinstance(model, user_models.CollectionProgressModel):
            return

        if model.user_id in feconf.SYSTEM_USERS:
            return

        # Pseudonymized user IDs are generated via
        # PseudonymizedUserModel.get_new_id() and stored only on the pending
        # deletion request, never as PseudonymizedUserModel entities. Returning
        # early avoids false missing-model errors for valid pid_* IDs and lets
        # validate_domain_object() report malformed ones.
        if model.user_id.startswith('pid_'):
            return

        with datastore_services.get_ndb_context(namespace=self._namespace):
            user_settings_model = user_models.UserSettingsModel.get_by_id(
                model.user_id
            )
        if user_settings_model is None:
            yield base_validation_errors.ModelRelationshipError(
                id_property=model_property.ModelProperty(
                    user_models.CollectionProgressModel,
                    user_models.CollectionProgressModel.user_id,
                ),
                model=model,
                target_kind='UserSettingsModel',
                target_id=model.user_id,
            )

    def validate_collection_id(
        self, model: base_models.BaseModel
    ) -> Iterator[base_validation_errors.ModelRelationshipError]:
        """Validates that the referenced collection exists.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            ModelRelationshipError. The error for a missing collection model.
        """
        if not isinstance(model, user_models.CollectionProgressModel):
            return

        with datastore_services.get_ndb_context(namespace=self._namespace):
            collection_model = collection_models.CollectionModel.get_by_id(
                model.collection_id
            )
        if collection_model is None:
            yield base_validation_errors.ModelRelationshipError(
                id_property=model_property.ModelProperty(
                    user_models.CollectionProgressModel,
                    user_models.CollectionProgressModel.collection_id,
                ),
                model=model,
                target_kind='CollectionModel',
                target_id=model.collection_id,
            )

    def validate_completed_explorations(
        self, model: base_models.BaseModel
    ) -> Iterator[base_validation_errors.ModelRelationshipError]:
        """Validates that all referenced explorations exist.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            ModelRelationshipError. The error for each missing exploration.
        """
        if not isinstance(model, user_models.CollectionProgressModel):
            return

        with datastore_services.get_ndb_context(namespace=self._namespace):
            exploration_models = exp_models.ExplorationModel.get_multi(
                model.completed_explorations
            )
        for exploration_id, exploration_model in zip(
            model.completed_explorations, exploration_models
        ):
            if exploration_model is None:
                model_cls = user_models.CollectionProgressModel
                yield base_validation_errors.ModelRelationshipError(
                    id_property=model_property.ModelProperty(
                        model_cls,
                        model_cls.completed_explorations,
                    ),
                    model=model,
                    target_kind='ExplorationModel',
                    target_id=exploration_id,
                )

    def validate_domain_object(
        self, model: base_models.BaseModel
    ) -> Iterator[base_validation_errors.ModelDomainObjectValidateError]:
        """Validates the domain object represented by a collection progress
        model.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            ModelDomainObjectValidateError. The domain validation error.
        """
        if not isinstance(model, user_models.CollectionProgressModel):
            return

        domain_object = collection_domain.CollectionProgress(
            model.user_id,
            model.collection_id,
            model.completed_explorations,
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
