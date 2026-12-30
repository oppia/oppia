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

"""Unit tests for core.domain.contributor_dashboard_stats_services."""

from __future__ import annotations

import datetime

from core import feconf
from core.domain import (
    classroom_config_domain,
    classroom_config_services,
    contributor_dashboard_stats_services,
    topic_domain,
)
from core.storage.base_model import gae_models as base_models
from core.storage.exploration import gae_models as exp_models
from core.storage.opportunity import gae_models as opportunity_models
from core.storage.question import gae_models as question_models
from core.storage.suggestion import gae_models as suggestion_models
from core.storage.topic import gae_models as topic_models
from core.tests import test_utils

from typing import List, Optional


class ContributorDashboardStatsServicesTest(test_utils.GenericTestBase):
    """Unit tests for contributor dashboard stats service operations."""

    def setUp(self) -> None:
        super().setUp()
        self.topic_id = 'test_topic_id'
        self.topic = topic_models.TopicModel(
            id=self.topic_id,
            name='Algebra',
            canonical_name='algebra',
            url_fragment='algebra',
            description='Learn algebra fundamentals.',
            language_code='en',
            subtopic_schema_version=1,
            story_reference_schema_version=1,
            next_subtopic_id=2,
            subtopics=[],
            canonical_story_references=[],
            additional_story_references=[],
            uncategorized_skill_ids=['skill_1', 'skill_2', 'skill_3'],
            page_title_fragment_for_web='algebra',
        )
        self.rights = topic_models.TopicRightsModel(
            id=self.topic_id, topic_is_published=True
        )
        self.rights.commit(
            'committer_id',
            'Created new topic rights',
            [{'cmd': topic_domain.CMD_CREATE_NEW}],
        )
        self.topic.commit(
            'committer_id',
            'Created new topic',
            [{'cmd': topic_domain.CMD_CREATE_NEW}],
        )

        self.unpub_topic_id = 'unpub_topic_id'
        self.unpub_rights = topic_models.TopicRightsModel(
            id=self.unpub_topic_id, topic_is_published=False
        )
        self.unpub_rights.commit(
            'committer_id',
            'Created unpublished topic rights',
            [{'cmd': topic_domain.CMD_CREATE_NEW}],
        )
        self.unpub_opp = opportunity_models.ExplorationOpportunitySummaryModel(
            id='exp_unpub',
            topic_id=self.unpub_topic_id,
            topic_name='Unpublished Topic',
            story_id='story_unpub',
            story_title='Story Unpub',
            chapter_title='Chapter Unpub',
            content_count=10,
            incomplete_translation_language_codes=['hi'],
            translation_counts={'hi': 5},
            language_codes_with_assigned_voice_artists=[],
            language_codes_needing_voice_artists=[],
        )
        self.unpub_opp.put()

        now = datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None)
        future_time = now + datetime.timedelta(hours=2)
        self.exp_opp = opportunity_models.ExplorationOpportunitySummaryModel(
            id='exp_1',
            topic_id=self.topic_id,
            topic_name='Algebra',
            story_id='story_1',
            story_title='Story 1',
            chapter_title='Chapter 1: Equations',
            content_count=20,
            incomplete_translation_language_codes=['hi'],
            translation_counts={'hi': 15},
            language_codes_with_assigned_voice_artists=[],
            language_codes_needing_voice_artists=[],
        )
        self.exp_opp.last_updated = future_time
        self.exp_opp.update_timestamps(update_last_updated_time=False)
        self.exp_opp.put()

        self.exp_opp_2 = opportunity_models.ExplorationOpportunitySummaryModel(
            id='exp_2',
            topic_id=self.topic_id,
            topic_name='Algebra',
            story_id='story_1',
            story_title='Story 1',
            chapter_title='Chapter 2: Formulas',
            content_count=10,
            incomplete_translation_language_codes=[],
            translation_counts={'hi': 10},
            language_codes_with_assigned_voice_artists=[],
            language_codes_needing_voice_artists=[],
        )
        self.exp_opp_2.put()

        self.exp_opp_3 = opportunity_models.ExplorationOpportunitySummaryModel(
            id='exp_3',
            topic_id=self.topic_id,
            topic_name='Algebra',
            story_id='story_1',
            story_title='Story 1',
            chapter_title='Chapter 3: Graphs',
            content_count=10,
            incomplete_translation_language_codes=['hi'],
            translation_counts={},
            language_codes_with_assigned_voice_artists=[],
            language_codes_needing_voice_artists=[],
        )
        self.exp_opp_3.put()

        suggestion_models.GeneralSuggestionModel(
            id='sug_trans_in_review',
            suggestion_type=feconf.SUGGESTION_TYPE_TRANSLATE_CONTENT,
            target_type=feconf.ENTITY_TYPE_EXPLORATION,
            target_id='exp_1',
            target_version_at_submission=1,
            status=suggestion_models.STATUS_IN_REVIEW,
            author_id='author_1',
            language_code='hi',
            change_cmd={'language_code': 'hi'},
            score_category=suggestion_models.SCORE_TYPE_CONTENT,
        ).put()

        suggestion_models.GeneralSuggestionModel(
            id='sug_trans_accepted',
            suggestion_type=feconf.SUGGESTION_TYPE_TRANSLATE_CONTENT,
            target_type=feconf.ENTITY_TYPE_EXPLORATION,
            target_id='exp_1',
            target_version_at_submission=1,
            status=suggestion_models.STATUS_ACCEPTED,
            author_id='author_1',
            language_code='hi',
            change_cmd={'language_code': 'hi'},
            score_category=suggestion_models.SCORE_TYPE_CONTENT,
        ).put()

        suggestion_models.GeneralSuggestionModel(
            id='sug_q_in_review',
            suggestion_type=feconf.SUGGESTION_TYPE_ADD_QUESTION,
            target_type=feconf.ENTITY_TYPE_SKILL,
            target_id='skill_2',
            target_version_at_submission=1,
            status=suggestion_models.STATUS_IN_REVIEW,
            author_id='author_2',
            change_cmd={},
            score_category=suggestion_models.SCORE_TYPE_CONTENT,
        ).put()

        suggestion_models.GeneralSuggestionModel(
            id='sug_other',
            suggestion_type=feconf.SUGGESTION_TYPE_EDIT_STATE_CONTENT,
            target_type=feconf.ENTITY_TYPE_EXPLORATION,
            target_id='exp_1',
            target_version_at_submission=1,
            status=suggestion_models.STATUS_IN_REVIEW,
            author_id='author_3',
            change_cmd={},
            score_category=suggestion_models.SCORE_TYPE_CONTENT,
        ).put()

        self.skill_opp_1 = opportunity_models.SkillOpportunityModel(
            id='skill_1',
            skill_description='Solving Linear Equations',
            question_count=12,
        )
        self.skill_opp_1.put()

        self.skill_opp_2 = opportunity_models.SkillOpportunityModel(
            id='skill_2',
            skill_description='Quadratic Formula',
            question_count=5,
        )
        self.skill_opp_2.put()

        self.skill_opp_3 = opportunity_models.SkillOpportunityModel(
            id='skill_3',
            skill_description='Polynomials',
            question_count=0,
        )
        self.skill_opp_3.put()
        for exp_id in ('exp_1', 'exp_2', 'exp_3'):
            self._save_exploration_summary(exp_id, 'en')
        self._save_topic_summary(
            self.topic, 'story_1', ['exp_1', 'exp_2', 'exp_3']
        )

    def _save_exploration_summary(
        self, exp_id: str, language_code: str
    ) -> None:
        """Creates the lightweight source-language metadata for a test chapter."""
        exp_models.ExpSummaryModel(
            id=exp_id,
            title='Chapter',
            category='Algebra',
            objective='Learn algebra',
            language_code=language_code,
            community_owned=False,
        ).put()

    def test_classroom_scope_limits_topic_statistics(self) -> None:
        image = classroom_config_domain.ImageData(
            'thumbnail.svg', 'transparent', 1000
        )
        classroom = classroom_config_domain.Classroom(
            'math',
            'Math',
            'math',
            'user@example.com',
            'Details',
            'Teaser',
            'Intro',
            {self.topic_id: []},
            True,
            False,
            image,
            image,
            0,
        )
        other_classroom = classroom_config_domain.Classroom(
            'science',
            'Science',
            'science',
            'user@example.com',
            'Details',
            'Teaser',
            'Intro',
            {},
            True,
            False,
            image,
            image,
            1,
        )
        with self.swap(
            classroom_config_services,
            'get_all_classrooms',
            lambda: [classroom, other_classroom],
        ):
            math = contributor_dashboard_stats_services.get_contributor_dashboard_stats(
                classroom_id='math'
            )
            science = contributor_dashboard_stats_services.get_contributor_dashboard_stats(
                classroom_id='science'
            )
        self.assertEqual(math['summary_stats']['total_topics_count'], 1)
        self.assertEqual(math['summary_stats']['total_chapters_count'], 3)
        self.assertEqual(science['summary_stats']['total_topics_count'], 0)
        self.assertEqual(science['summary_stats']['total_questions_count'], 0)
        self.assertEqual(len(math['classrooms']), 2)

    def test_translation_section_skips_question_lookups(self) -> None:
        def fail_get_multi(
            _ids: List[str],
        ) -> List[Optional[opportunity_models.SkillOpportunityModel]]:
            self.fail(
                'Translation requests must not fetch skill opportunities.'
            )

        with self.swap(
            opportunity_models.SkillOpportunityModel,
            'get_multi',
            fail_get_multi,
        ):
            stats = contributor_dashboard_stats_services.get_contributor_dashboard_stats(
                section='translations'
            )
        self.assertIsNone(stats['topic_stats'][0]['question_stats'])
        self.assertIn(
            'hi', stats['topic_stats'][0]['translation_stats_by_language']
        )

    def test_question_section_skips_translation_lookups(self) -> None:
        def fail_get_multi(
            _ids: List[str],
        ) -> List[
            Optional[opportunity_models.ExplorationOpportunitySummaryModel]
        ]:
            self.fail('Question requests must not fetch chapter opportunities.')

        with self.swap(
            opportunity_models.ExplorationOpportunitySummaryModel,
            'get_multi',
            fail_get_multi,
        ):
            stats = contributor_dashboard_stats_services.get_contributor_dashboard_stats(
                section='questions'
            )
        self.assertIsNotNone(stats['topic_stats'][0]['question_stats'])
        self.assertEqual(
            stats['topic_stats'][0]['translation_stats_by_language'], {}
        )

    def test_summary_counts_unique_questions(self) -> None:
        questions = [
            question_models.QuestionModel(
                id='question_1',
                question_state_data={},
                question_state_data_schema_version=feconf.CURRENT_STATE_SCHEMA_VERSION,
                language_code='en',
                linked_skill_ids=['skill_1', 'skill_2'],
            ),
            question_models.QuestionModel(
                id='question_2',
                question_state_data={},
                question_state_data_schema_version=feconf.CURRENT_STATE_SCHEMA_VERSION,
                language_code='en',
                linked_skill_ids=['skill_1'],
            ),
            question_models.QuestionModel(
                id='unrelated_question',
                question_state_data={},
                question_state_data_schema_version=feconf.CURRENT_STATE_SCHEMA_VERSION,
                language_code='en',
                linked_skill_ids=['unrelated_skill'],
            ),
        ]
        question_models.QuestionModel.put_multi_questions(questions)
        stats = contributor_dashboard_stats_services.get_contributor_dashboard_stats()
        self.assertEqual(stats['summary_stats']['total_questions_count'], 2)

    def test_excludes_chapters_in_target_language(self) -> None:
        self._save_exploration_summary('exp_1', 'hi')
        stats = contributor_dashboard_stats_services.get_contributor_dashboard_stats(
            'hi'
        )
        topic = stats['topic_stats'][0]
        translation = topic['translation_stats_by_language']['hi']
        self.assertEqual(topic['total_chapters_count'], 3)
        self.assertEqual(translation['total_chapters_count'], 2)
        self.assertEqual(translation['total_cards_count'], 20)
        self.assertEqual(translation['translated_cards_count'], 10)

    def _save_topic_summary(
        self, topic: topic_models.TopicModel, story_id: str, exp_ids: List[str]
    ) -> None:
        """Creates a topic summary containing only published test chapters."""
        topic_models.TopicSummaryModel(
            id=topic.id,
            name=topic.name,
            canonical_name=topic.canonical_name,
            language_code=topic.language_code,
            url_fragment=topic.url_fragment,
            topic_model_last_updated=topic.last_updated,
            topic_model_created_on=topic.created_on,
            canonical_story_count=1,
            additional_story_count=0,
            total_skill_count=len(topic.uncategorized_skill_ids),
            total_published_node_count=len(exp_ids),
            uncategorized_skill_count=len(topic.uncategorized_skill_ids),
            subtopic_count=0,
            version=topic.version,
            published_story_exploration_mapping={story_id: exp_ids},
        ).put()

    def test_excludes_opportunities_for_unpublished_stories(self) -> None:
        opportunity_models.ExplorationOpportunitySummaryModel(
            id='exp_unpublished_story',
            topic_id=self.topic_id,
            topic_name='Algebra',
            story_id='unpublished_story',
            story_title='Temporarily Unpublished',
            chapter_title='Unpublished Chapter',
            content_count=10,
            incomplete_translation_language_codes=['hi'],
            translation_counts={},
            language_codes_with_assigned_voice_artists=[],
            language_codes_needing_voice_artists=[],
        ).put()
        self._save_topic_summary(self.topic, 'story_1', ['exp_2'])
        stats = contributor_dashboard_stats_services.get_contributor_dashboard_stats()
        topic_stat = stats['topic_stats'][0]
        self.assertEqual(topic_stat['total_chapters_count'], 1)
        self.assertEqual(topic_stat['total_cards_count'], 10)
        self.assertTrue(
            topic_stat['translation_stats_by_language']['hi'][
                'is_topic_completed'
            ]
        )

    def test_get_contributor_dashboard_stats_returns_expected_structure(
        self,
    ) -> None:
        stats = contributor_dashboard_stats_services.get_contributor_dashboard_stats()

        self.assertIn('topic_stats', stats)
        self.assertIn('summary_stats', stats)
        self.assertIn('supported_languages', stats)
        self.assertEqual(stats['selected_language_code'], 'hi')
        spanish_stats = contributor_dashboard_stats_services.get_contributor_dashboard_stats(
            'es'
        )
        self.assertEqual(spanish_stats['selected_language_code'], 'es')

        self.assertEqual(len(stats['topic_stats']), 1)
        topic_stat = stats['topic_stats'][0]
        self.assertEqual(topic_stat['topic_id'], self.topic_id)
        self.assertEqual(topic_stat['topic_name'], 'Algebra')
        self.assertEqual(topic_stat['total_chapters_count'], 3)
        self.assertEqual(topic_stat['total_cards_count'], 40)

        hi_stats = topic_stat['translation_stats_by_language']['hi']
        self.assertEqual(hi_stats['language_code'], 'hi')
        self.assertEqual(hi_stats['translated_cards_count'], 25)
        self.assertEqual(hi_stats['submitted_cards_count'], 26)
        self.assertEqual(hi_stats['completed_chapters_count'], 1)
        self.assertEqual(hi_stats['in_progress_chapters_count'], 1)
        self.assertEqual(hi_stats['unstarted_chapters_count'], 1)
        self.assertEqual(len(hi_stats['chapters']), 3)

        q_stats = topic_stat['question_stats']
        assert q_stats is not None
        self.assertEqual(q_stats['total_skills_count'], 3)
        self.assertEqual(q_stats['total_questions_reviewed'], 17)
        self.assertEqual(q_stats['total_questions_submitted'], 18)
        self.assertEqual(q_stats['capped_questions_reviewed'], 15)
        self.assertEqual(q_stats['capped_questions_submitted'], 16)
        self.assertEqual(q_stats['pending_review_count'], 1)
        self.assertEqual(q_stats['progress_percentage'], 50.0)
        self.assertEqual(q_stats['submission_progress_percentage'], 53.3)
        self.assertEqual(q_stats['completed_skills_count'], 1)
        self.assertEqual(q_stats['in_progress_skills_count'], 1)
        self.assertEqual(q_stats['unstarted_skills_count'], 1)

        summary = stats['summary_stats']
        self.assertGreaterEqual(summary['total_topics_count'], 1)
        self.assertGreaterEqual(summary['total_chapters_count'], 3)

    def test_includes_subtopic_skills_and_fetches_only_topic_skills(
        self,
    ) -> None:
        subtopic = topic_domain.Subtopic.create_default_subtopic(
            1, 'Equations', 'equations'
        )
        subtopic.skill_ids = ['skill_2', 'skill_3']
        self.topic.subtopics = [subtopic.to_dict()]
        self.topic.subtopic_schema_version = (
            feconf.CURRENT_SUBTOPIC_SCHEMA_VERSION
        )
        self.topic.uncategorized_skill_ids = ['skill_1']
        self.topic.update_timestamps()
        base_models.BaseModel.put_multi([self.topic])
        opportunity_models.SkillOpportunityModel(
            id='unrelated_skill',
            skill_description='Unrelated',
            question_count=10,
        ).put()
        original_get_multi = opportunity_models.SkillOpportunityModel.get_multi

        def get_multi(
            skill_ids: List[str],
        ) -> List[Optional[opportunity_models.SkillOpportunityModel]]:
            self.assertEqual(skill_ids, ['skill_1', 'skill_2', 'skill_3'])
            return original_get_multi(skill_ids)

        with self.swap(
            opportunity_models.SkillOpportunityModel, 'get_multi', get_multi
        ):
            stats = contributor_dashboard_stats_services.get_contributor_dashboard_stats()

        q_stats = stats['topic_stats'][0]['question_stats']
        assert q_stats is not None
        self.assertEqual(q_stats['total_skills_count'], 3)
        self.assertEqual(q_stats['target_questions_count'], 30)
        self.assertEqual(q_stats['total_questions_reviewed'], 17)
        self.assertEqual(q_stats['total_questions_submitted'], 18)
        self.assertEqual(q_stats['progress_percentage'], 50.0)
        self.assertEqual(q_stats['submission_progress_percentage'], 53.3)

    def test_get_contributor_dashboard_stats_stalled_and_completed_topic(
        self,
    ) -> None:
        stalled_topic_id = 'stalled_topic_id'
        past_time = datetime.datetime.now(datetime.timezone.utc).replace(
            tzinfo=None
        ) - datetime.timedelta(days=40)

        topic = topic_models.TopicModel(
            id=stalled_topic_id,
            name='Geometry',
            canonical_name='geometry',
            url_fragment='geometry',
            description='Learn geometry.',
            language_code='en',
            subtopic_schema_version=1,
            story_reference_schema_version=1,
            next_subtopic_id=1,
            subtopics=[],
            canonical_story_references=[],
            additional_story_references=[],
            uncategorized_skill_ids=[],
            page_title_fragment_for_web='geometry',
        )
        rights = topic_models.TopicRightsModel(
            id=stalled_topic_id, topic_is_published=True
        )
        rights.commit(
            'committer_id',
            'Created rights',
            [{'cmd': topic_domain.CMD_CREATE_NEW}],
        )
        topic.commit(
            'committer_id',
            'Created topic',
            [{'cmd': topic_domain.CMD_CREATE_NEW}],
        )
        topic.last_updated = past_time
        topic.update_timestamps(update_last_updated_time=False)
        base_models.BaseModel.put_multi([topic])

        exp_opp = opportunity_models.ExplorationOpportunitySummaryModel(
            id='exp_geom',
            topic_id=stalled_topic_id,
            topic_name='Geometry',
            story_id='story_geom',
            story_title='Story Geom',
            chapter_title='Chapter Geom',
            content_count=10,
            incomplete_translation_language_codes=[],
            translation_counts={'hi': 10},
            language_codes_with_assigned_voice_artists=[],
            language_codes_needing_voice_artists=[],
        )
        exp_opp.last_updated = past_time
        exp_opp.update_timestamps(update_last_updated_time=False)
        exp_opp.put()
        self._save_exploration_summary('exp_geom', 'en')
        self._save_topic_summary(topic, 'story_geom', ['exp_geom'])
        old_suggestion = suggestion_models.GeneralSuggestionModel(
            id='geom_translation',
            suggestion_type=feconf.SUGGESTION_TYPE_TRANSLATE_CONTENT,
            target_type=feconf.ENTITY_TYPE_EXPLORATION,
            target_id='exp_geom',
            target_version_at_submission=1,
            status=suggestion_models.STATUS_ACCEPTED,
            author_id='author_1',
            language_code='hi',
            change_cmd={'language_code': 'hi'},
            score_category=suggestion_models.SCORE_TYPE_CONTENT,
        )
        old_suggestion.last_updated = past_time
        old_suggestion.update_timestamps(update_last_updated_time=False)
        old_suggestion.put()

        stats = contributor_dashboard_stats_services.get_contributor_dashboard_stats()
        geom_stat = next(
            t for t in stats['topic_stats'] if t['topic_id'] == stalled_topic_id
        )
        self.assertTrue(
            geom_stat['translation_stats_by_language']['hi']['is_stalled']
        )
        self.assertTrue(
            geom_stat['translation_stats_by_language']['hi'][
                'is_topic_completed'
            ]
        )

        es_stats = contributor_dashboard_stats_services.get_contributor_dashboard_stats(
            language_code='es'
        )
        es_topic = es_stats['topic_stats'][0]
        self.assertEqual(
            list(es_topic['translation_stats_by_language'].keys()), ['es']
        )
        self.assertFalse(
            es_topic['translation_stats_by_language']['es']['is_stalled']
        )

    def test_excludes_deleted_models(
        self,
    ) -> None:
        deleted_rights = topic_models.TopicRightsModel(
            id='deleted_topic',
            topic_is_published=True,
        )
        deleted_rights.commit(
            'committer_id',
            'Created deleted topic rights',
            [{'cmd': topic_domain.CMD_CREATE_NEW}],
        )
        deleted_rights.delete('committer_id', 'Deleted topic rights')
        suggestion_models.GeneralSuggestionModel(
            id='sug_deleted',
            suggestion_type=feconf.SUGGESTION_TYPE_TRANSLATE_CONTENT,
            target_type=feconf.ENTITY_TYPE_EXPLORATION,
            target_id='exp_1',
            target_version_at_submission=1,
            status=suggestion_models.STATUS_IN_REVIEW,
            author_id='author_1',
            language_code='hi',
            change_cmd={'language_code': 'hi'},
            score_category=suggestion_models.SCORE_TYPE_CONTENT,
            deleted=True,
        ).put()

        stats = contributor_dashboard_stats_services.get_contributor_dashboard_stats()
        topic_ids = [t['topic_id'] for t in stats['topic_stats']]
        self.assertNotIn('deleted_topic', topic_ids)
        self.assertEqual(
            stats['topic_stats'][0]['translation_stats_by_language']['hi'][
                'pending_review_count'
            ],
            1,
        )

    def test_skips_deleted_chapter_opportunities(self) -> None:
        self.exp_opp_3.deleted = True
        self.exp_opp_3.update_timestamps()
        self.exp_opp_3.put()
        stats = contributor_dashboard_stats_services.get_contributor_dashboard_stats()
        self.assertEqual(stats['topic_stats'][0]['total_chapters_count'], 2)

    def test_newer_question_suggestion_takes_precedence_over_old_skill_activity(
        self,
    ) -> None:
        past = datetime.datetime.now(datetime.timezone.utc).replace(
            tzinfo=None
        ) - datetime.timedelta(days=45)
        self.skill_opp_2.last_updated = past
        self.skill_opp_2.update_timestamps(update_last_updated_time=False)
        self.skill_opp_2.put()
        stats = contributor_dashboard_stats_services.get_contributor_dashboard_stats()
        question_stats = stats['topic_stats'][0]['question_stats']
        assert question_stats is not None
        self.assertFalse(question_stats['is_stalled'])
        skill = next(
            skill
            for skill in question_stats['skills']
            if skill['skill_id'] == 'skill_2'
        )
        self.assertNotEqual(
            skill['last_activity_date'], past.strftime('%Y-%m-%d')
        )

    def test_latest_translation_activity_uses_newest_suggestion(self) -> None:
        old = suggestion_models.GeneralSuggestionModel.get_by_id(
            'sug_trans_in_review'
        )
        new = suggestion_models.GeneralSuggestionModel.get_by_id(
            'sug_trans_accepted'
        )
        assert old is not None and new is not None
        now = datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None)
        old.last_updated = now - datetime.timedelta(days=45)
        old.update_timestamps(update_last_updated_time=False)
        old.put()
        new.last_updated = now - datetime.timedelta(days=2)
        new.update_timestamps(update_last_updated_time=False)
        new.put()
        topic = contributor_dashboard_stats_services.get_contributor_dashboard_stats()[
            'topic_stats'
        ][0]
        translation = topic['translation_stats_by_language']['hi']
        self.assertEqual(
            translation['last_progress_date'],
            (now - datetime.timedelta(days=2)).strftime('%Y-%m-%d'),
        )
        self.assertFalse(translation['is_stalled'])

    def test_question_activity_is_independent_of_translation_activity(
        self,
    ) -> None:
        old_date = datetime.datetime.now(datetime.timezone.utc).replace(
            tzinfo=None
        ) - datetime.timedelta(days=45)
        self.topic.last_updated = old_date
        self.topic.update_timestamps(update_last_updated_time=False)
        base_models.BaseModel.put_multi([self.topic])
        stats = contributor_dashboard_stats_services.get_contributor_dashboard_stats(
            'es'
        )
        question_stats = stats['topic_stats'][0]['question_stats']
        assert question_stats is not None
        translation_stats = stats['topic_stats'][0][
            'translation_stats_by_language'
        ]['es']
        self.assertFalse(question_stats['is_stalled'])
        self.assertTrue(question_stats['last_progress_date'])
        self.assertEqual(translation_stats['last_progress_date'], '')
