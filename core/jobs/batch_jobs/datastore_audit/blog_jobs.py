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
from core.jobs.types import (
    base_validation_errors,
    blog_validation_errors,
    job_run_result,
    model_property,
)
from core.platform import models

from typing import Callable, Final, Iterator, List

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import (
        base_models,
        blog_models,
        datastore_services,
        user_models,
    )

(base_models, blog_models, user_models) = models.Registry.import_models(
    [models.Names.BASE_MODEL, models.Names.BLOG, models.Names.USER]
)

datastore_services = models.Registry.import_datastore_services()


class BlogPostSummaryModelValidationJob(base_validation_jobs.BaseValidationJob):
    """Validates BlogPostSummaryModel instances without changing them."""

    # The properties that compute_summary_of_blog_post() copies unchanged from
    # the blog post.
    COPIED_PROPERTY_NAMES: Final = (
        'author_id',
        'title',
        'url_fragment',
        'tags',
        'thumbnail_filename',
    )

    def get_validation_fns(
        self,
    ) -> List[
        Callable[[base_models.BaseModel], Iterator[job_run_result.JobRunResult]]
    ]:
        return [self.validate_blog_post, self.validate_author_id]

    def validate_blog_post(
        self, model: base_models.BaseModel
    ) -> Iterator[base_validation_errors.BaseValidationError]:
        """Validates that the blog post exists and matches its summary.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            BaseValidationError. The error for a missing blog post, or for each
            property that differs from the blog post.
        """
        if not isinstance(model, blog_models.BlogPostSummaryModel):
            return

        # Beam runs this outside the request's NDB context, so the read needs
        # its own.
        with datastore_services.get_ndb_context():
            blog_post_model = blog_models.BlogPostModel.get(
                model.id, strict=False
            )
        if blog_post_model is None:
            yield base_validation_errors.ModelRelationshipError(
                id_property=model_property.ModelProperty(
                    blog_models.BlogPostSummaryModel,
                    blog_models.BlogPostSummaryModel.id,
                ),
                model=model,
                target_kind='BlogPostModel',
                target_id=model.id,
            )
            return

        for property_name in self.COPIED_PROPERTY_NAMES:
            summary_value = getattr(model, property_name)
            blog_post_value = getattr(blog_post_model, property_name)
            if summary_value != blog_post_value:
                yield blog_validation_errors.InconsistentBlogPostSummaryError(
                    model, property_name, summary_value, blog_post_value
                )

    def validate_author_id(
        self, model: base_models.BaseModel
    ) -> Iterator[base_validation_errors.ModelRelationshipError]:
        """Validates that the author exists or has been pseudonymized.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            ModelRelationshipError. The error for an author without a
            UserSettingsModel.
        """
        if not isinstance(model, blog_models.BlogPostSummaryModel):
            return

        # Wipeout replaces the author ID with a generated pseudonymous ID, but
        # does not store a PseudonymizedUserModel for it. There is therefore no
        # model to look up, and only the format of the ID can be checked.
        if re.fullmatch(feconf.PSEUDONYMOUS_ID_REGEX, model.author_id):
            return

        # The settings of a user whose deletion is pending are marked as
        # deleted before wipeout pseudonymizes the user's blog post summaries.
        with datastore_services.get_ndb_context():
            [user_settings_model] = user_models.UserSettingsModel.get_multi(
                [model.author_id], include_deleted=True
            )
        if user_settings_model is None:
            yield base_validation_errors.ModelRelationshipError(
                id_property=model_property.ModelProperty(
                    blog_models.BlogPostSummaryModel,
                    blog_models.BlogPostSummaryModel.author_id,
                ),
                model=model,
                target_kind='UserSettingsModel',
                target_id=model.author_id,
            )

    def validate_domain_object(
        self, model: base_models.BaseModel
    ) -> Iterator[base_validation_errors.ModelDomainObjectValidateError]:
        """Validates the BlogPostSummary domain object for the model.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            ModelDomainObjectValidateError. The domain validation error.
        """
        if not isinstance(model, blog_models.BlogPostSummaryModel):
            return

        blog_post_summary = blog_domain.BlogPostSummary(
            model.id,
            model.author_id,
            model.title,
            model.summary,
            model.url_fragment,
            model.tags,
            model.thumbnail_filename,
            model.last_updated,
            model.published_on,
            model.deleted,
        )
        try:
            # Drafts can be incomplete, so only published summaries are
            # validated strictly.
            blog_post_summary.validate(strict=model.published_on is not None)
        except utils.ValidationError as error:
            yield base_validation_errors.ModelDomainObjectValidateError(
                model, '%s: %s' % (type(error).__name__, error)
            )

    def get_validate_domain_object_fn(
        self,
    ) -> Callable[
        [base_models.BaseModel], Iterator[job_run_result.JobRunResult]
    ]:
        return self.validate_domain_object
