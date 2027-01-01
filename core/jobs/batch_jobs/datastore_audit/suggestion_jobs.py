# coding: utf-8
#
# Copyright 2027 The Oppia Authors. All Rights Reserved.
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

"""Validation jobs for suggestion models."""

from __future__ import annotations

from core.domain import suggestion_domain_errors, suggestion_services
from core.jobs.batch_jobs.datastore_audit import base_validation_jobs
from core.jobs.types import base_validation_errors, job_run_result
from core.platform import models

from typing import Callable, Iterator, List

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import base_models, suggestion_models

(base_models, suggestion_models) = models.Registry.import_models(
    [models.Names.BASE_MODEL, models.Names.SUGGESTION]
)


class TranslationReviewStatsModelValidationJob(
    base_validation_jobs.BaseValidationJob
):
    """Audits translation review statistics without changing them."""

    def get_validation_fns(
        self,
    ) -> List[
        Callable[[base_models.BaseModel], Iterator[job_run_result.JobRunResult]]
    ]:
        return []

    def validate_domain_object(
        self, model: base_models.BaseModel
    ) -> Iterator[base_validation_errors.ModelDomainObjectValidateError]:
        """Validates the review statistics for one language, reviewer and topic.

        Args:
            model: BaseModel. Entity to check.

        Yields:
            ModelDomainObjectValidateError. The failed consistency check.
        """
        if not isinstance(model, suggestion_models.TranslationReviewStatsModel):
            return

        stats = suggestion_services.create_translation_review_stats_from_model(
            model
        )
        try:
            stats.validate()
        except suggestion_domain_errors.TranslationReviewStatsError as error:
            yield base_validation_errors.ModelDomainObjectValidateError(
                model, str(error)
            )

    def get_validate_domain_object_fn(
        self,
    ) -> Callable[
        [base_models.BaseModel], Iterator[job_run_result.JobRunResult]
    ]:
        return self.validate_domain_object
