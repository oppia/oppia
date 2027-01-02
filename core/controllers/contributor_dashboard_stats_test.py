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

"""Tests for contributor dashboard stats controller."""

from __future__ import annotations

import json

from core import feconf
from core.domain import topic_domain
from core.storage.exploration import gae_models as exp_models
from core.storage.opportunity import gae_models as opportunity_models
from core.storage.topic import gae_models as topic_models
from core.tests import test_utils


class ContributorDashboardStatsPageTest(test_utils.GenericTestBase):
    """Test for ContributorDashboardStatsPage."""

    def test_get_page_returns_200(self) -> None:
        response = self.get_html_response(
            feconf.CONTRIBUTOR_DASHBOARD_STATS_URL
        )
        self.assertEqual(response.status_int, 200)
        start_marker = 'id="oppia-feature-flags">'
        html = response.text
        start = html.index(start_marker) + len(start_marker)
        end = html.index('</script>', start)
        self.assertIsInstance(json.loads(html[start:end]), dict)
        self.assertNotIn('___OPPIA_FEATURE_FLAGS___', html)


class ContributorDashboardStatsDataHandlerTest(test_utils.GenericTestBase):
    """Test for ContributorDashboardStatsDataHandler."""

    def test_get_data_returns_200_and_expected_keys(self) -> None:
        json_response = self.get_json(
            feconf.CONTRIBUTOR_DASHBOARD_STATS_DATA_URL
        )
        self.assertIn('topic_stats', json_response)
        self.assertIn('summary_stats', json_response)
        self.assertIn('supported_languages', json_response)
        self.assertEqual(json_response['selected_language_code'], 'hi')

    def test_get_data_accepts_explicit_section_and_classroom(self) -> None:
        response = self.get_json(
            feconf.CONTRIBUTOR_DASHBOARD_STATS_DATA_URL,
            {
                'language_code': 'es',
                'section': 'translations',
                'classroom_id': 'math',
            },
        )
        self.assertEqual(response['selected_language_code'], 'es')
        self.assertEqual(response['topic_stats'], [])

    def test_get_data_with_seeded_datastore_returns_accurate_stats(
        self,
    ) -> None:
        topic_id = 'topic_algebra'
        rights = topic_models.TopicRightsModel(
            id=topic_id, topic_is_published=True
        )
        rights.commit(
            'committer_id',
            'Created topic rights',
            [{'cmd': topic_domain.CMD_CREATE_NEW}],
        )
        topic = topic_models.TopicModel(
            id=topic_id,
            name='Algebra',
            canonical_name='algebra',
            url_fragment='algebra',
            description='Learn algebra fundamentals.',
            language_code='en',
            subtopic_schema_version=1,
            story_reference_schema_version=1,
            next_subtopic_id=1,
            subtopics=[],
            canonical_story_references=[],
            additional_story_references=[],
            uncategorized_skill_ids=['skill_1'],
            page_title_fragment_for_web='algebra',
        )
        topic.commit(
            'committer_id',
            'Created topic',
            [{'cmd': topic_domain.CMD_CREATE_NEW}],
        )
        topic_models.TopicSummaryModel(
            id=topic_id,
            name=topic.name,
            canonical_name=topic.canonical_name,
            language_code=topic.language_code,
            url_fragment=topic.url_fragment,
            topic_model_last_updated=topic.last_updated,
            topic_model_created_on=topic.created_on,
            canonical_story_count=1,
            additional_story_count=0,
            total_skill_count=1,
            total_published_node_count=1,
            uncategorized_skill_count=1,
            subtopic_count=0,
            version=topic.version,
            published_story_exploration_mapping={'story_1': ['exp_1']},
        ).put()
        exp_opp = opportunity_models.ExplorationOpportunitySummaryModel(
            id='exp_1',
            topic_id=topic_id,
            topic_name='Algebra',
            story_id='story_1',
            story_title='Equations',
            chapter_title='Chapter 1',
            content_count=10,
            incomplete_translation_language_codes=['hi'],
            translation_counts={'hi': 5},
            language_codes_with_assigned_voice_artists=[],
            language_codes_needing_voice_artists=[],
        )
        exp_opp.put()
        exp_models.ExpSummaryModel(
            id='exp_1',
            title='Chapter 1',
            category='Algebra',
            objective='Learn algebra',
            language_code='en',
            community_owned=False,
        ).put()

        skill_opp = opportunity_models.SkillOpportunityModel(
            id='skill_1',
            skill_description='Linear equations',
            question_count=6,
        )
        skill_opp.put()

        json_response = self.get_json(
            feconf.CONTRIBUTOR_DASHBOARD_STATS_DATA_URL
        )
        self.assertEqual(len(json_response['topic_stats']), 1)
        topic_stat = json_response['topic_stats'][0]
        self.assertEqual(topic_stat['topic_id'], topic_id)
        self.assertEqual(topic_stat['topic_name'], 'Algebra')
        self.assertEqual(topic_stat['total_chapters_count'], 1)
        self.assertEqual(topic_stat['total_cards_count'], 10)
        self.assertEqual(
            json_response['summary_stats']['total_topics_count'], 1
        )
        self.assertEqual(
            json_response['summary_stats']['total_chapters_count'], 1
        )
