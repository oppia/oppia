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

"""Tests for topic model validation jobs."""

from __future__ import annotations

import datetime

from core import feconf
from core.domain import story_domain, topic_domain, topic_domain_errors
from core.jobs import job_test_utils
from core.jobs.batch_jobs.datastore_audit import topic_jobs
from core.jobs.types import (
    base_validation_errors,
    model_property,
    topic_validation_errors,
)
from core.platform import models

from typing import Dict, List, Optional, Tuple, Type

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import base_models, story_models, topic_models

(base_models, story_models, topic_models) = models.Registry.import_models(
    [models.Names.BASE_MODEL, models.Names.STORY, models.Names.TOPIC]
)


class TopicSummaryModelValidationJobTests(job_test_utils.JobTestBase):
    """Tests TopicSummaryModelValidationJob."""

    JOB_CLASS: Type[topic_jobs.TopicSummaryModelValidationJob] = (
        topic_jobs.TopicSummaryModelValidationJob
    )

    TOPIC_ID = 'topic_id_123'

    def _create_topic_model(
        self,
        topic_id: str = TOPIC_ID,
        name: str = 'Topic one',
        version: int = 1,
        canonical_story_ids: Optional[List[Tuple[str, bool]]] = None,
        additional_story_ids: Optional[List[Tuple[str, bool]]] = None,
        uncategorized_skill_ids: Optional[List[str]] = None,
        subtopic_skill_ids: Optional[List[str]] = None,
    ) -> topic_models.TopicModel:
        """Creates a TopicModel instance for testing.

        Args:
            topic_id: str. The topic ID.
            name: str. The topic name.
            version: int. The topic version.
            canonical_story_ids: list(tuple(str, bool)) or None. The canonical
                story IDs, each with whether the story is published.
            additional_story_ids: list(tuple(str, bool)) or None. The additional
                story IDs, each with whether the story is published.
            uncategorized_skill_ids: list(str)|None. The uncategorized skill
                IDs.
            subtopic_skill_ids: list(str)|None. If given, the topic gets one
                subtopic with these skill IDs.

        Returns:
            TopicModel. The new model.
        """
        subtopics: List[topic_domain.SubtopicDict] = []
        if subtopic_skill_ids is not None:
            subtopics.append(
                topic_domain.Subtopic(
                    1,
                    'Subtopic',
                    subtopic_skill_ids,
                    None,
                    None,
                    None,
                    'subtopic-one',
                ).to_dict()
            )
        return self.create_model(
            topic_models.TopicModel,
            id=topic_id,
            name=name,
            canonical_name=name.lower(),
            abbreviated_name='',
            description='Topic description',
            url_fragment='topic-one',
            canonical_story_references=[
                topic_domain.StoryReference(story_id, is_published).to_dict()
                for story_id, is_published in (canonical_story_ids or [])
            ],
            additional_story_references=[
                topic_domain.StoryReference(story_id, is_published).to_dict()
                for story_id, is_published in (additional_story_ids or [])
            ],
            story_reference_schema_version=(
                feconf.CURRENT_STORY_REFERENCE_SCHEMA_VERSION
            ),
            uncategorized_skill_ids=uncategorized_skill_ids or [],
            subtopics=subtopics,
            subtopic_schema_version=feconf.CURRENT_SUBTOPIC_SCHEMA_VERSION,
            next_subtopic_id=2,
            language_code='en',
            meta_tag_content='',
            practice_tab_is_displayed=False,
            page_title_fragment_for_web='Topic one page',
            skill_ids_for_diagnostic_test=[],
            version=version,
            created_on=self.YEAR_AGO,
            last_updated=self.NOW,
        )

    def _create_story_model(
        self, story_id: str, nodes: List[Tuple[Optional[str], str]]
    ) -> story_models.StoryModel:
        """Creates a StoryModel instance for testing.

        Args:
            story_id: str. The story ID.
            nodes: list(tuple(str|None, str)). The story's chapters in order,
                each as its linked exploration ID and its status.

        Returns:
            StoryModel. The new model.
        """
        story_nodes = []
        for index, (exploration_id, status) in enumerate(nodes):
            node = story_domain.StoryNode.create_default_story_node(
                'node_%s' % (index + 1), 'Chapter %s' % (index + 1)
            )
            node.exploration_id = exploration_id
            node.status = status
            story_nodes.append(node)
        story_contents = story_domain.StoryContents(
            story_nodes, 'node_1', 'node_%s' % (len(nodes) + 1)
        )
        return self.create_model(
            story_models.StoryModel,
            id=story_id,
            title='Story',
            description='',
            notes='',
            language_code='en',
            story_contents=story_contents.to_dict(),
            story_contents_schema_version=(
                feconf.CURRENT_STORY_CONTENTS_SCHEMA_VERSION
            ),
            corresponding_topic_id=self.TOPIC_ID,
            url_fragment='story',
            meta_tag_content='',
            version=1,
            created_on=self.YEAR_AGO,
            last_updated=self.NOW,
        )

    def _create_topic_summary_model(
        self,
        topic_id: str = TOPIC_ID,
        name: str = 'Topic one',
        version: int = 1,
        canonical_story_count: int = 0,
        additional_story_count: int = 0,
        uncategorized_skill_count: int = 0,
        subtopic_count: int = 0,
        total_skill_count: int = 0,
        total_published_node_count: int = 0,
        published_story_exploration_mapping: Optional[
            Dict[str, List[str]]
        ] = None,
        topic_model_last_updated: Optional[datetime.datetime] = None,
        deleted: bool = False,
    ) -> topic_models.TopicSummaryModel:
        """Creates a TopicSummaryModel instance for testing."""
        return self.create_model(
            topic_models.TopicSummaryModel,
            id=topic_id,
            name=name,
            canonical_name=name.lower(),
            language_code='en',
            description='Topic description',
            url_fragment='topic-one',
            topic_model_created_on=self.YEAR_AGO,
            topic_model_last_updated=(
                topic_model_last_updated
                if topic_model_last_updated is not None
                else self.NOW
            ),
            canonical_story_count=canonical_story_count,
            additional_story_count=additional_story_count,
            total_skill_count=total_skill_count,
            total_published_node_count=total_published_node_count,
            uncategorized_skill_count=uncategorized_skill_count,
            subtopic_count=subtopic_count,
            version=version,
            published_story_exploration_mapping=(
                published_story_exploration_mapping
                if published_story_exploration_mapping is not None
                else {}
            ),
            deleted=deleted,
            created_on=self.YEAR_AGO,
            last_updated=self.NOW,
        )

    def _create_models_with_stories(self) -> List[base_models.BaseModel]:
        """Creates a topic with one published canonical story (one published
        and one draft chapter), one unpublished canonical story and one
        published additional story.

        With the flag on, the summary should have 1 published node and the
        mapping {'story_1': ['exp_1'], 'story_3': ['exp_3']}. With the flag
        off, it should have 2 published nodes and the mapping
        {'story_1': ['exp_1', 'exp_2'], 'story_3': ['exp_3']}.

        Returns:
            list(BaseModel). The topic and story models.
        """
        return [
            self._create_topic_model(
                canonical_story_ids=[('story_1', True), ('story_2', False)],
                additional_story_ids=[('story_3', True)],
            ),
            self._create_story_model(
                'story_1', [('exp_1', 'Published'), ('exp_2', 'Draft')]
            ),
            self._create_story_model('story_2', [('exp_4', 'Published')]),
            self._create_story_model('story_3', [('exp_3', 'Published')]),
        ]

    def test_valid_topic_summary_produces_no_errors(self) -> None:
        topic_model = self._create_topic_model()
        summary_model = self._create_topic_summary_model()
        self.put_multi([topic_model, summary_model])

        self.assert_job_output_is([])

    def test_deleted_topic_summary_skips_topic_model_check(self) -> None:
        summary_model = self._create_topic_summary_model(deleted=True)
        self.put_multi([summary_model])

        self.assert_job_output_is([])

    def test_non_topic_summary_models_produce_no_errors(self) -> None:
        self.put_multi(self._create_models_with_stories())

        self.assert_job_output_is([])

    def test_missing_topic_model_produces_relationship_error(self) -> None:
        summary_model = self._create_topic_summary_model()
        self.put_multi([summary_model])

        expected_error = base_validation_errors.ModelRelationshipError(
            id_property=model_property.ModelProperty(
                topic_models.TopicSummaryModel,
                topic_models.TopicSummaryModel.id,
            ),
            model=summary_model,
            target_kind='TopicModel',
            target_id=self.TOPIC_ID,
        )
        self.assert_job_output_is(
            [{'ModelRelationshipError': [expected_error.stderr]}]
        )

    def test_invalid_domain_object_produces_domain_validate_error(self) -> None:
        topic_model = self._create_topic_model(topic_id='short_id')
        summary_model = self._create_topic_summary_model(topic_id='short_id')
        self.put_multi([topic_model, summary_model])

        expected_error = base_validation_errors.ModelDomainObjectValidateError(
            summary_model,
            str(topic_domain_errors.InvalidTopicSummaryIdError('short_id')),
        )
        self.assert_job_output_is(
            [{'ModelDomainObjectValidateError': [expected_error.stderr]}]
        )

    def test_property_mismatches_produce_mismatch_errors(self) -> None:
        topic_model = self._create_topic_model(
            name='Topic one',
            version=2,
            uncategorized_skill_ids=['skill_1'],
            subtopic_skill_ids=['skill_2'],
        )
        mismatched_last_updated = self.NOW - datetime.timedelta(days=1)
        summary_model = self._create_topic_summary_model(
            name='Old name',
            version=1,
            topic_model_last_updated=mismatched_last_updated,
        )
        self.put_multi([topic_model, summary_model])

        expected_errors = [
            topic_validation_errors.TopicSummaryPropertyMismatchError(
                summary_model, 'name', 'Old name', 'Topic one'
            ).stderr,
            topic_validation_errors.TopicSummaryPropertyMismatchError(
                summary_model, 'canonical_name', 'old name', 'topic one'
            ).stderr,
            topic_validation_errors.TopicSummaryPropertyMismatchError(
                summary_model, 'version', 1, 2
            ).stderr,
            topic_validation_errors.TopicSummaryPropertyMismatchError(
                summary_model,
                'topic_model_last_updated',
                mismatched_last_updated,
                self.NOW,
            ).stderr,
            topic_validation_errors.TopicSummaryPropertyMismatchError(
                summary_model, 'uncategorized_skill_count', 0, 1
            ).stderr,
            topic_validation_errors.TopicSummaryPropertyMismatchError(
                summary_model, 'subtopic_count', 0, 1
            ).stderr,
            topic_validation_errors.TopicSummaryPropertyMismatchError(
                summary_model, 'total_skill_count', 0, 2
            ).stderr,
        ]
        self.assert_job_output_is(
            [{'TopicSummaryPropertyMismatchError': sorted(expected_errors)}]
        )

    def test_story_counts_only_count_published_references(self) -> None:
        topic_model = self._create_topic_model(
            canonical_story_ids=[('story_1', True), ('story_2', False)],
            additional_story_ids=[('story_3', False)],
        )
        summary_model = self._create_topic_summary_model(
            canonical_story_count=2, additional_story_count=1
        )
        self.put_multi([topic_model, summary_model])

        expected_errors = [
            topic_validation_errors.TopicSummaryPropertyMismatchError(
                summary_model, 'canonical_story_count', 2, 1
            ).stderr,
            topic_validation_errors.TopicSummaryPropertyMismatchError(
                summary_model, 'additional_story_count', 1, 0
            ).stderr,
        ]
        self.assert_job_output_is(
            [{'TopicSummaryPropertyMismatchError': sorted(expected_errors)}]
        )

    def test_summary_built_with_flag_on_produces_no_errors(self) -> None:
        summary_model = self._create_topic_summary_model(
            canonical_story_count=1,
            additional_story_count=1,
            total_published_node_count=1,
            published_story_exploration_mapping={
                'story_1': ['exp_1'],
                'story_3': ['exp_3'],
            },
        )
        self.put_multi(self._create_models_with_stories() + [summary_model])

        self.assert_job_output_is([])

    def test_summary_built_with_flag_off_produces_no_errors(self) -> None:
        summary_model = self._create_topic_summary_model(
            canonical_story_count=1,
            additional_story_count=1,
            total_published_node_count=2,
            published_story_exploration_mapping={
                'story_1': ['exp_1', 'exp_2'],
                'story_3': ['exp_3'],
            },
        )
        self.put_multi(self._create_models_with_stories() + [summary_model])

        self.assert_job_output_is([])

    def test_summary_mixing_flag_states_produces_error(self) -> None:
        # The node count comes from the flag-on state and the mapping from
        # the flag-off state, which one call to compute_summary_of_topic()
        # can never produce.
        summary_model = self._create_topic_summary_model(
            canonical_story_count=1,
            additional_story_count=1,
            total_published_node_count=1,
            published_story_exploration_mapping={
                'story_1': ['exp_1', 'exp_2'],
                'story_3': ['exp_3'],
            },
        )
        self.put_multi(self._create_models_with_stories() + [summary_model])

        expected_error = (
            topic_validation_errors.TopicSummaryStoryDataMismatchError(
                summary_model,
                1,
                {'story_1': ['exp_1'], 'story_3': ['exp_3']},
                2,
                {'story_1': ['exp_1', 'exp_2'], 'story_3': ['exp_3']},
            )
        )
        self.assert_job_output_is(
            [{'TopicSummaryStoryDataMismatchError': [expected_error.stderr]}]
        )

    def test_reverse_flag_state_mix_produces_error(self) -> None:
        # The node count comes from the flag-off state and the mapping from
        # the flag-on state, the reverse of the test above.
        summary_model = self._create_topic_summary_model(
            canonical_story_count=1,
            additional_story_count=1,
            total_published_node_count=2,
            published_story_exploration_mapping={
                'story_1': ['exp_1'],
                'story_3': ['exp_3'],
            },
        )
        self.put_multi(self._create_models_with_stories() + [summary_model])

        expected_error = (
            topic_validation_errors.TopicSummaryStoryDataMismatchError(
                summary_model,
                1,
                {'story_1': ['exp_1'], 'story_3': ['exp_3']},
                2,
                {'story_1': ['exp_1', 'exp_2'], 'story_3': ['exp_3']},
            )
        )
        self.assert_job_output_is(
            [{'TopicSummaryStoryDataMismatchError': [expected_error.stderr]}]
        )

    def test_missing_story_model_is_skipped(self) -> None:
        topic_model = self._create_topic_model(
            canonical_story_ids=[('missing_story', True)]
        )
        summary_model = self._create_topic_summary_model(
            canonical_story_count=1
        )
        self.put_multi([topic_model, summary_model])

        self.assert_job_output_is([])
