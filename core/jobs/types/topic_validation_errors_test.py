# coding: utf-8
#
# Copyright 2021 The Oppia Authors. All Rights Reserved.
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

"""Unit tests for topic model validator errors."""

from __future__ import annotations

from core.jobs.types import base_validation_errors_test, topic_validation_errors
from core.platform import models

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import topic_models

(topic_models,) = models.Registry.import_models([models.Names.TOPIC])

datastore_services = models.Registry.import_datastore_services()


class ModelCanonicalNameMismatchErrorTests(
    base_validation_errors_test.AuditErrorsTestBase
):
    def test_message(self) -> None:
        model = topic_models.TopicModel(
            id='test',
            name='name',
            url_fragment='name-two',
            canonical_name='canonical_name',
            next_subtopic_id=1,
            language_code='en',
            subtopic_schema_version=0,
            story_reference_schema_version=0,
        )
        error = topic_validation_errors.ModelCanonicalNameMismatchError(model)

        self.assertEqual(
            error.stderr,
            'ModelCanonicalNameMismatchError in TopicModel(id="test"): '
            'Entity name %s in lowercase does not match canonical name %s'
            % (model.name, model.canonical_name),
        )


class TopicSummaryPropertyMismatchErrorTests(
    base_validation_errors_test.AuditErrorsTestBase
):
    def _create_summary_model(self) -> topic_models.TopicSummaryModel:
        """Creates a TopicSummaryModel for the error tests."""
        return topic_models.TopicSummaryModel(
            id='topic_id_123',
            name='Topic',
            canonical_name='topic',
            language_code='en',
            description='',
            url_fragment='topic',
            topic_model_created_on=self.YEAR_AGO,
            topic_model_last_updated=self.NOW,
            canonical_story_count=0,
            additional_story_count=0,
            total_skill_count=0,
            total_published_node_count=0,
            uncategorized_skill_count=0,
            subtopic_count=0,
            version=1,
            published_story_exploration_mapping={},
        )

    def test_message(self) -> None:
        model = self._create_summary_model()
        error = topic_validation_errors.TopicSummaryPropertyMismatchError(
            model, 'name', 'Topic', 'Other topic'
        )

        self.assertEqual(
            error.stderr,
            'TopicSummaryPropertyMismatchError in TopicSummaryModel'
            '(id="topic_id_123"): name \'Topic\' does not match '
            'TopicModel value \'Other topic\'',
        )

    def test_datetime_message(self) -> None:
        model = self._create_summary_model()
        error = topic_validation_errors.TopicSummaryPropertyMismatchError(
            model, 'topic_model_created_on', self.YEAR_AGO, self.NOW
        )

        self.assertEqual(
            error.stderr,
            'TopicSummaryPropertyMismatchError in TopicSummaryModel'
            '(id="topic_id_123"): topic_model_created_on %s does not match '
            'TopicModel value %s'
            % (self.YEAR_AGO.isoformat(), self.NOW.isoformat()),
        )


class TopicSummaryStoryDataMismatchErrorTests(
    base_validation_errors_test.AuditErrorsTestBase
):
    def test_message(self) -> None:
        model = topic_models.TopicSummaryModel(
            id='topic_id_123',
            name='Topic',
            canonical_name='topic',
            language_code='en',
            description='',
            url_fragment='topic',
            topic_model_created_on=self.YEAR_AGO,
            topic_model_last_updated=self.NOW,
            canonical_story_count=1,
            additional_story_count=0,
            total_skill_count=0,
            total_published_node_count=3,
            uncategorized_skill_count=0,
            subtopic_count=0,
            version=1,
            published_story_exploration_mapping={'story_1': ['exp_1']},
        )
        error = topic_validation_errors.TopicSummaryStoryDataMismatchError(
            model, 1, {'story_1': ['exp_1']}, 2, {'story_1': ['exp_1', 'exp_2']}
        )

        self.assertEqual(
            error.stderr,
            'TopicSummaryStoryDataMismatchError in TopicSummaryModel'
            '(id="topic_id_123"): total_published_node_count 3 and '
            'published_story_exploration_mapping {"story_1": ["exp_1"]} '
            'match neither the flag-on values (1, {"story_1": ["exp_1"]}) '
            'nor the flag-off values (2, {"story_1": ["exp_1", "exp_2"]})',
        )
