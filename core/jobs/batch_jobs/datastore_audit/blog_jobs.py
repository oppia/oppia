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

"""Validation jobs for blog models."""

from __future__ import annotations

import re

from core import feconf, utils
from core.domain import blog_domain
from core.jobs.batch_jobs.datastore_audit import base_validation_jobs
from core.jobs.io import ndb_io
from core.jobs.types import (
    base_validation_errors,
    blog_validation_errors,
    job_run_result,
    model_property,
)
from core.platform import models

import apache_beam as beam
from typing import Callable, Dict, Iterable, Iterator, List, Tuple

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import base_models, blog_models, user_models

(base_models, blog_models, user_models) = models.Registry.import_models(
    [models.Names.BASE_MODEL, models.Names.BLOG, models.Names.USER]
)


def _get_duplicate_author_id_errors(
    group: Tuple[str, Iterable[blog_models.BlogAuthorDetailsModel]],
) -> Iterator[blog_validation_errors.DuplicateBlogAuthorModelError]:
    """Yields errors for BlogAuthorDetailsModels sharing the same author_id.

    Args:
        group: tuple(str, iterable(BlogAuthorDetailsModel)). A tuple mapping an
            author_id to the models referencing it.

    Yields:
        DuplicateBlogAuthorModelError. Error for each model whose author_id
        appears more than once.
    """
    _, models_iterable = group
    author_models = list(models_iterable)
    if len(author_models) > 1:
        for model in author_models:
            yield blog_validation_errors.DuplicateBlogAuthorModelError(model)


class BlogAuthorDetailsModelValidationJob(
    base_validation_jobs.BaseValidationJob
):
    """Validates BlogAuthorDetailsModel instances."""

    def run(self) -> beam.PCollection[Dict[str, List[str]]]:
        """Runs the validation job, including author_id uniqueness checks.

        Returns:
            PCollection. A PCollection of dictionaries, where keys are error
            types and values are truncated lists of error messages.
        """
        base_results = super().run()
        duplicate_errors = (
            self.pipeline
            | 'Get all BlogAuthorDetailsModels'
            >> ndb_io.GetModels(blog_models.BlogAuthorDetailsModel.query())
            | 'Discard models with empty author_id'
            >> beam.Filter(lambda model: bool(model.author_id))
            | 'Key by author_id'
            >> beam.WithKeys(  # pylint: disable=no-value-for-parameter
                lambda model: model.author_id
            )
            | 'Group models by author_id' >> beam.GroupByKey()
            | 'Yield DuplicateBlogAuthorModelError for duplicates'
            >> beam.FlatMap(_get_duplicate_author_id_errors)
        )
        duplicate_results = (
            duplicate_errors
            | 'Group Duplicate Errors by Type'
            >> beam.GroupBy(lambda error: type(error).__name__)
            | 'Extract Duplicate Error Messages'
            >> beam.Map(
                lambda group: {
                    group[0]: sorted([error.stderr for error in group[1]])[
                        : base_validation_jobs.ERROR_TRUNCATION_LIMIT
                    ]
                }
            )
        )
        return (base_results, duplicate_results) | (
            'Merge validation results' >> beam.Flatten()
        )

    def get_validation_fns(
        self,
    ) -> List[
        Callable[[base_models.BaseModel], Iterator[job_run_result.JobRunResult]]
    ]:
        return [
            self.validate_author_id,
        ]

    def validate_author_id(
        self, model: base_models.BaseModel
    ) -> Iterator[base_validation_errors.ModelRelationshipError]:
        """Validates that regular user author IDs reference existing users.

        Only author IDs that full-match feconf.USER_ID_REGEX are looked up in
        UserSettingsModel. Pseudonymized author IDs (starting with 'pid_') are
        not looked up because wipeout never persists PseudonymizedUserModel
        entities. Malformed IDs (empty, malformed 'pid_', or malformed
        non-'pid_' IDs) return early because validate_domain_object already
        reports them via BlogAuthorDetails.validate(), avoiding duplicate
        errors.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            ModelRelationshipError. Error if the referenced UserSettingsModel
            does not exist.
        """
        if not isinstance(model, blog_models.BlogAuthorDetailsModel):
            return

        if not model.author_id or not re.fullmatch(
            feconf.USER_ID_REGEX, model.author_id
        ):
            return

        user_settings_models = user_models.UserSettingsModel.get_multi(
            [model.author_id]
        )
        if user_settings_models[0] is None:
            yield base_validation_errors.ModelRelationshipError(
                id_property=model_property.ModelProperty(
                    blog_models.BlogAuthorDetailsModel,
                    blog_models.BlogAuthorDetailsModel.author_id,
                ),
                model=model,
                target_kind='UserSettingsModel',
                target_id=model.author_id,
            )

    def validate_domain_object(
        self, model: base_models.BaseModel
    ) -> Iterator[base_validation_errors.ModelDomainObjectValidateError]:
        """Validates the domain object represented by BlogAuthorDetailsModel.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            ModelDomainObjectValidateError. The domain validation error.
        """
        if not isinstance(model, blog_models.BlogAuthorDetailsModel):
            return

        # Pass model.author_bio directly without coalescing None to '' to match
        # blog_services.get_blog_author_details() and flag None values that
        # violate the BlogAuthorDetails domain contract expecting a str.
        domain_object = blog_domain.BlogAuthorDetails(
            model.id,
            model.author_id,
            model.displayed_author_name,
            model.author_bio,
            model.last_updated,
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
