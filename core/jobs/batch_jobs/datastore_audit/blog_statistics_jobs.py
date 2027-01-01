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

"""Read-only validation jobs for blog statistics."""

from __future__ import annotations

from core.domain import blog_statistics_domain, blog_statistics_domain_errors
from core.jobs.batch_jobs.datastore_audit import base_validation_jobs
from core.jobs.types import (
    base_validation_errors,
    blog_validation_errors,
    job_run_result,
)
from core.platform import models

from typing import Callable, Iterator, List

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import (
        base_models,
        blog_models,
        blog_stats_models,
        datastore_services,
    )

(base_models, blog_models, blog_stats_models) = models.Registry.import_models(
    [models.Names.BASE_MODEL, models.Names.BLOG, models.Names.BLOG_STATISTICS]
)

datastore_services = models.Registry.import_datastore_services()


class BlogPostReadingTimeModelValidationJob(
    base_validation_jobs.BaseValidationJob
):
    """Audits reading-time summaries without changing posts or statistics."""

    def get_model_query(self) -> datastore_services.Query:
        return blog_stats_models.BlogPostReadingTimeModel.query()

    def get_validation_fns(
        self,
    ) -> List[
        Callable[[base_models.BaseModel], Iterator[job_run_result.JobRunResult]]
    ]:
        return [self.validate_parent]

    def validate_parent(
        self, model: base_models.BaseModel
    ) -> Iterator[base_validation_errors.BaseValidationError]:
        """Reports missing and soft-deleted posts separately.

        Args:
            model: BaseModel. A reading-time summary keyed by post ID.

        Yields:
            BaseValidationError. The post is missing or soft-deleted.
        """
        if not isinstance(model, blog_stats_models.BlogPostReadingTimeModel):
            return

        # Normal post deletion removes the post key, so an absent parent
        # alone does not establish that the reading-time counts are invalid.
        with datastore_services.get_ndb_context():
            [post] = blog_models.BlogPostModel.get_multi(
                [model.id], include_deleted=True
            )
        if post is None:
            yield blog_validation_errors.MissingReadingTimePostError(
                'Blog post is missing', model
            )
        elif post.deleted:
            yield blog_validation_errors.DeletedReadingTimePostError(
                'Blog post is soft-deleted', model
            )

    def get_validate_domain_object_fn(
        self,
    ) -> Callable[
        [base_models.BaseModel], Iterator[job_run_result.JobRunResult]
    ]:
        return self.validate_domain_object

    def validate_domain_object(
        self, model: base_models.BaseModel
    ) -> Iterator[base_validation_errors.ModelDomainObjectValidateError]:
        """Validates the summary independently of parent availability.

        Args:
            model: BaseModel. The stored reading-time summary.

        Yields:
            ModelDomainObjectValidateError. The ID or a counter is invalid.
        """
        if not isinstance(model, blog_stats_models.BlogPostReadingTimeModel):
            return

        summary = blog_statistics_domain.BlogPostReadingTime(
            blog_post_id=model.id,
            zero_to_one_min=model.zero_to_one_min,
            one_to_two_min=model.one_to_two_min,
            two_to_three_min=model.two_to_three_min,
            three_to_four_min=model.three_to_four_min,
            four_to_five_min=model.four_to_five_min,
            five_to_six_min=model.five_to_six_min,
            six_to_seven_min=model.six_to_seven_min,
            seven_to_eight_min=model.seven_to_eight_min,
            eight_to_nine_min=model.eight_to_nine_min,
            nine_to_ten_min=model.nine_to_ten_min,
            more_than_ten_min=model.more_than_ten_min,
        )
        try:
            summary.validate()
        except blog_statistics_domain_errors.BlogStatisticsDomainError as error:
            yield base_validation_errors.ModelDomainObjectValidateError(
                model, '%s: %s' % (type(error).__name__, error)
            )


class MissingReadsPostInfo(job_run_result.JobRunResult):
    """Read statistics have no matching post, possibly due to deletion."""

    pass


class SoftDeletedReadsPostInfo(job_run_result.JobRunResult):
    """Informational result for retained statistics after post deletion."""

    pass


class BlogPostReadsAggregatedStatsModelValidationJob(
    base_validation_jobs.BaseValidationJob
):
    """Audits read counts without rewriting stored statistics."""

    def get_model_query(self) -> datastore_services.Query:
        return blog_stats_models.BlogPostReadsAggregatedStatsModel.query()

    def get_validation_fns(
        self,
    ) -> List[
        Callable[[base_models.BaseModel], Iterator[job_run_result.JobRunResult]]
    ]:
        return [self.validate_parent]

    def validate_parent(
        self, model: base_models.BaseModel
    ) -> Iterator[job_run_result.JobRunResult]:
        """Reports missing and soft-deleted posts as separate notices.

        Args:
            model: BaseModel. Read statistics keyed by post ID.

        Yields:
            JobRunResult. An informational notice if the post is absent or deleted.
        """
        if not isinstance(
            model, blog_stats_models.BlogPostReadsAggregatedStatsModel
        ):
            return
        with datastore_services.get_ndb_context():
            [post] = blog_models.BlogPostModel.get_multi(
                [model.id], include_deleted=True
            )
        if post is None:
            # delete_blog_post() removes the post entirely. A missing key
            # cannot distinguish normal deletion from a never-created post.
            yield MissingReadsPostInfo(
                stdout='Missing blog post: %s' % model.id
            )
        elif post.deleted:
            yield SoftDeletedReadsPostInfo(
                stdout='Soft-deleted blog post: %s' % model.id
            )

    def get_validate_domain_object_fn(
        self,
    ) -> Callable[
        [base_models.BaseModel], Iterator[job_run_result.JobRunResult]
    ]:
        return self.validate_domain_object

    def validate_domain_object(
        self, model: base_models.BaseModel
    ) -> Iterator[base_validation_errors.ModelDomainObjectValidateError]:
        """Validates read buckets independently of post availability.

        Args:
            model: BaseModel. Stored read statistics.

        Yields:
            ModelDomainObjectValidateError. A domain validation failure.
        """
        if not isinstance(
            model, blog_stats_models.BlogPostReadsAggregatedStatsModel
        ):
            return
        stats = blog_statistics_domain.BlogPostReadsAggregatedStats(
            model.id,
            model.reads_by_hour,
            model.reads_by_date,
            model.reads_by_month,
            model.created_on,
        )
        try:
            stats.validate()
        except blog_statistics_domain_errors.BlogStatisticsDomainError as error:
            yield base_validation_errors.ModelDomainObjectValidateError(
                model, '%s: %s' % (type(error).__name__, error)
            )
