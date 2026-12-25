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

"""Validation jobs for topic models."""

from __future__ import annotations

from core import utils
from core.domain import story_fetchers, topic_domain, topic_fetchers
from core.jobs.batch_jobs.datastore_audit import base_validation_jobs
from core.jobs.types import (
    base_validation_errors,
    job_run_result,
    model_property,
    topic_validation_errors,
)
from core.platform import models

from typing import Callable, Dict, Iterator, List, Tuple

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import (
        base_models,
        datastore_services,
        story_models,
        topic_models,
    )

(base_models, story_models, topic_models) = models.Registry.import_models(
    [models.Names.BASE_MODEL, models.Names.STORY, models.Names.TOPIC]
)

datastore_services = models.Registry.import_datastore_services()


class TopicSummaryModelValidationJob(base_validation_jobs.BaseValidationJob):
    """Validates TopicSummaryModel instances."""

    def get_validation_fns(
        self,
    ) -> List[
        Callable[[base_models.BaseModel], Iterator[job_run_result.JobRunResult]]
    ]:
        return [
            self.validate_topic_model_consistency,
        ]

    def get_validate_domain_object_fn(
        self,
    ) -> Callable[
        [base_models.BaseModel], Iterator[job_run_result.JobRunResult]
    ]:
        return self.validate_domain_object

    def validate_domain_object(
        self, model: base_models.BaseModel
    ) -> Iterator[base_validation_errors.ModelDomainObjectValidateError]:
        """Validates the TopicSummary domain object of the model.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            ModelDomainObjectValidateError. The domain validation error.
        """
        if not isinstance(model, topic_models.TopicSummaryModel):
            return

        domain_object = topic_domain.TopicSummary(
            model.id,
            model.name,
            model.canonical_name,
            model.language_code,
            model.description,
            model.version,
            model.canonical_story_count,
            model.additional_story_count,
            model.uncategorized_skill_count,
            model.subtopic_count,
            model.total_skill_count,
            model.total_published_node_count,
            model.thumbnail_filename,
            model.thumbnail_bg_color,
            model.url_fragment,
            model.published_story_exploration_mapping,
            model.topic_model_created_on,
            model.topic_model_last_updated,
        )
        try:
            domain_object.validate()
        except utils.ValidationError as error:
            yield base_validation_errors.ModelDomainObjectValidateError(
                model, str(error)
            )

    def validate_topic_model_consistency(
        self, model: base_models.BaseModel
    ) -> Iterator[job_run_result.JobRunResult]:
        """Validates that a corresponding TopicModel exists and that the
        summary's properties match the TopicModel and its published stories.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            JobRunResult. Any relationship or property mismatch errors found.
        """
        if not isinstance(model, topic_models.TopicSummaryModel):
            return

        if model.deleted:
            return

        with datastore_services.get_ndb_context():
            topic_model = topic_models.TopicModel.get(model.id, strict=False)

        if topic_model is None:
            yield base_validation_errors.ModelRelationshipError(
                id_property=model_property.ModelProperty(
                    topic_models.TopicSummaryModel,
                    topic_models.TopicSummaryModel.id,
                ),
                model=model,
                target_kind='TopicModel',
                target_id=model.id,
            )
            return

        topic = topic_fetchers.get_topic_from_model(topic_model)
        published_canonical_story_ids = [
            reference.story_id
            for reference in topic.canonical_story_references
            if reference.story_is_published
        ]
        published_additional_story_ids = [
            reference.story_id
            for reference in topic.additional_story_references
            if reference.story_is_published
        ]
        total_skill_count = len(topic.uncategorized_skill_ids) + sum(
            len(subtopic.skill_ids) for subtopic in topic.subtopics
        )

        property_pairs: List[
            Tuple[
                str,
                topic_validation_errors.TopicSummaryPropertyValueType,
                topic_validation_errors.TopicSummaryPropertyValueType,
            ]
        ] = [
            ('name', model.name, topic_model.name),
            (
                'canonical_name',
                model.canonical_name,
                topic_model.canonical_name,
            ),
            ('language_code', model.language_code, topic_model.language_code),
            ('description', model.description, topic_model.description),
            ('version', model.version, topic_model.version),
            ('url_fragment', model.url_fragment, topic_model.url_fragment),
            (
                'thumbnail_filename',
                model.thumbnail_filename,
                topic_model.thumbnail_filename,
            ),
            (
                'thumbnail_bg_color',
                model.thumbnail_bg_color,
                topic_model.thumbnail_bg_color,
            ),
            (
                'topic_model_created_on',
                model.topic_model_created_on,
                topic_model.created_on,
            ),
            (
                'topic_model_last_updated',
                model.topic_model_last_updated,
                topic_model.last_updated,
            ),
            (
                'canonical_story_count',
                model.canonical_story_count,
                len(published_canonical_story_ids),
            ),
            (
                'additional_story_count',
                model.additional_story_count,
                len(published_additional_story_ids),
            ),
            (
                'uncategorized_skill_count',
                model.uncategorized_skill_count,
                len(topic.uncategorized_skill_ids),
            ),
            ('subtopic_count', model.subtopic_count, len(topic.subtopics)),
            ('total_skill_count', model.total_skill_count, total_skill_count),
        ]
        for property_name, summary_value, topic_value in property_pairs:
            if summary_value != topic_value:
                yield topic_validation_errors.TopicSummaryPropertyMismatchError(
                    model, property_name, summary_value, topic_value
                )

        yield from self._validate_published_story_data(
            model, published_canonical_story_ids, published_additional_story_ids
        )

    def _validate_published_story_data(
        self,
        model: topic_models.TopicSummaryModel,
        published_canonical_story_ids: List[str],
        published_additional_story_ids: List[str],
    ) -> Iterator[job_run_result.JobRunResult]:
        """Validates total_published_node_count and
        published_story_exploration_mapping against the topic's published
        stories.

        The summary is only regenerated when its topic or one of its stories
        changes, so a summary can still hold values computed before the
        SERIAL_CHAPTER_LAUNCH_CURRICULUM_ADMIN_VIEW flag was flipped. The
        expected values are therefore computed for both flag states, and the
        summary passes if both fields match the same flag state.

        Args:
            model: TopicSummaryModel. The model to validate.
            published_canonical_story_ids: list(str). The IDs of the topic's
                published canonical stories.
            published_additional_story_ids: list(str). The IDs of the topic's
                published additional stories.

        Yields:
            TopicSummaryStoryDataMismatchError. The error raised if
            the fields match neither flag state.
        """
        with datastore_services.get_ndb_context():
            story_model_list = story_models.StoryModel.get_multi(
                published_canonical_story_ids + published_additional_story_ids
            )
        # Like compute_summary_of_topic(), stories that do not exist are
        # skipped.
        stories = [
            story_fetchers.get_story_from_model(story_model)
            for story_model in story_model_list
            if story_model is not None
        ]

        flag_on_node_count = 0
        flag_off_node_count = 0
        flag_on_mapping: Dict[str, List[str]] = {}
        flag_off_mapping: Dict[str, List[str]] = {}
        for story in stories:
            story_contents = story.story_contents
            flag_on_mapping[story.id] = (
                story_contents.get_linked_exp_ids_of_published_nodes()
            )
            flag_off_mapping[story.id] = story_contents.get_all_linked_exp_ids()
            # Only canonical stories count toward the published node count.
            if story.id in published_canonical_story_ids:
                flag_on_node_count += story_contents.get_published_node_count()
                flag_off_node_count += len(story_contents.nodes)

        node_count = model.total_published_node_count
        mapping = model.published_story_exploration_mapping
        matches_flag_on = (
            node_count == flag_on_node_count and mapping == flag_on_mapping
        )
        matches_flag_off = (
            node_count == flag_off_node_count and mapping == flag_off_mapping
        )
        if not matches_flag_on and not matches_flag_off:
            yield topic_validation_errors.TopicSummaryStoryDataMismatchError(
                model,
                flag_on_node_count,
                flag_on_mapping,
                flag_off_node_count,
                flag_off_mapping,
            )
