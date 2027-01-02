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

"""Validation jobs for collection models."""

from __future__ import annotations

from core import utils
from core.domain import collection_services
from core.jobs.batch_jobs.datastore_audit import base_validation_jobs
from core.jobs.types import (
    base_validation_errors,
    collection_validation_errors,
    job_run_result,
    model_property,
)
from core.platform import models

from typing import Callable, Iterator, List, Tuple

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import base_models, collection_models, datastore_services

(base_models, collection_models) = models.Registry.import_models(
    [models.Names.BASE_MODEL, models.Names.COLLECTION]
)

datastore_services = models.Registry.import_datastore_services()


class CollectionSummaryModelValidationJob(
    base_validation_jobs.BaseValidationJob
):
    """Validates CollectionSummaryModel instances."""

    def get_validation_fns(
        self,
    ) -> List[
        Callable[[base_models.BaseModel], Iterator[job_run_result.JobRunResult]]
    ]:
        """Returns the model-level validation functions for this job.

        Returns:
            list(callable). Validation functions applied to every model.
        """
        return [self.validate_collection_summary_consistency]

    def get_validate_domain_object_fn(
        self,
    ) -> Callable[
        [base_models.BaseModel], Iterator[job_run_result.JobRunResult]
    ]:
        """Returns a function that validates the domain object for a model.

        Returns:
            callable. Validates the CollectionSummary domain object that
            corresponds to the given storage model.
        """
        return self.validate_domain_object

    def validate_domain_object(
        self, model: base_models.BaseModel
    ) -> Iterator[base_validation_errors.ModelDomainObjectValidateError]:
        """Validates the CollectionSummary domain object of the model.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            ModelDomainObjectValidateError. The domain validation error.
        """
        if not isinstance(model, collection_models.CollectionSummaryModel):
            return

        summary = collection_services.get_collection_summary_from_model(model)
        try:
            summary.validate()
        except utils.ValidationError as e:
            yield base_validation_errors.ModelDomainObjectValidateError(
                model, str(e)
            )

    def validate_collection_summary_consistency(
        self, model: base_models.BaseModel
    ) -> Iterator[job_run_result.JobRunResult]:
        """Validates that the parent CollectionModel and CollectionRightsModel
        exist and that the summary's properties match them.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            JobRunResult. Any relationship or property mismatch errors found.
        """
        if not isinstance(model, collection_models.CollectionSummaryModel):
            return

        if model.deleted:
            return

        with datastore_services.get_ndb_context():
            collection_model = collection_models.CollectionModel.get(
                model.id, strict=False
            )
        if collection_model is None:
            yield base_validation_errors.ModelRelationshipError(
                id_property=model_property.ModelProperty(
                    collection_models.CollectionSummaryModel,
                    collection_models.CollectionSummaryModel.id,
                ),
                model=model,
                target_kind='CollectionModel',
                target_id=model.id,
            )
        else:
            yield from self._validate_collection_model_consistency(
                model, collection_model
            )

        with datastore_services.get_ndb_context():
            rights_model = collection_models.CollectionRightsModel.get(
                model.id, strict=False
            )
        if rights_model is None:
            yield base_validation_errors.ModelRelationshipError(
                id_property=model_property.ModelProperty(
                    collection_models.CollectionSummaryModel,
                    collection_models.CollectionSummaryModel.id,
                ),
                model=model,
                target_kind='CollectionRightsModel',
                target_id=model.id,
            )
        else:
            yield from self._validate_rights_model_consistency(
                model, rights_model
            )

    def _validate_collection_model_consistency(
        self,
        model: collection_models.CollectionSummaryModel,
        collection_model: collection_models.CollectionModel,
    ) -> Iterator[
        collection_validation_errors.CollectionSummaryPropertyMismatchError
    ]:
        """Validates that the summary properties match the CollectionModel.

        Args:
            model: CollectionSummaryModel. The summary model to validate.
            collection_model: CollectionModel. The corresponding collection.

        Yields:
            CollectionSummaryPropertyMismatchError. Each property mismatch.
        """
        collection = collection_services.get_collection_from_model(
            collection_model
        )
        property_pairs: List[
            Tuple[
                str,
                collection_validation_errors.CollectionSummaryPropertyValueType,
                collection_validation_errors.CollectionSummaryPropertyValueType,
            ]
        ] = [
            ('title', model.title, collection_model.title),
            ('category', model.category, collection_model.category),
            ('objective', model.objective, collection_model.objective),
            (
                'language_code',
                model.language_code,
                collection_model.language_code,
            ),
            ('tags', model.tags, collection_model.tags),
            ('version', model.version, collection_model.version),
            ('node_count', model.node_count, len(collection.nodes)),
            (
                'collection_model_created_on',
                model.collection_model_created_on,
                collection_model.created_on,
            ),
            (
                'collection_model_last_updated',
                model.collection_model_last_updated,
                collection_model.last_updated,
            ),
        ]
        for property_name, summary_value, collection_value in property_pairs:
            if summary_value != collection_value:
                yield (
                    collection_validation_errors.CollectionSummaryPropertyMismatchError(
                        model,
                        property_name,
                        summary_value,
                        collection_value,
                        'CollectionModel',
                    )
                )

    def _validate_rights_model_consistency(
        self,
        model: collection_models.CollectionSummaryModel,
        rights_model: collection_models.CollectionRightsModel,
    ) -> Iterator[
        collection_validation_errors.CollectionSummaryPropertyMismatchError
    ]:
        """Validates that the summary properties match the
        CollectionRightsModel.

        Args:
            model: CollectionSummaryModel. The summary model to validate.
            rights_model: CollectionRightsModel. The corresponding rights.

        Yields:
            CollectionSummaryPropertyMismatchError. Each property mismatch.
        """
        property_pairs: List[
            Tuple[
                str,
                collection_validation_errors.CollectionSummaryPropertyValueType,
                collection_validation_errors.CollectionSummaryPropertyValueType,
            ]
        ] = [
            ('status', model.status, rights_model.status),
            (
                'community_owned',
                model.community_owned,
                rights_model.community_owned,
            ),
            ('owner_ids', model.owner_ids, rights_model.owner_ids),
            ('editor_ids', model.editor_ids, rights_model.editor_ids),
            ('viewer_ids', model.viewer_ids, rights_model.viewer_ids),
        ]
        for property_name, summary_value, rights_value in property_pairs:
            if summary_value != rights_value:
                yield (
                    collection_validation_errors.CollectionSummaryPropertyMismatchError(
                        model,
                        property_name,
                        summary_value,
                        rights_value,
                        'CollectionRightsModel',
                    )
                )
