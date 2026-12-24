# Copyright 2019 The Oppia Authors. All Rights Reserved.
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

"""Tests for the contributor dashboard controllers."""

from __future__ import annotations

import datetime
import unittest.mock

from core import feature_flag_list, feconf, utils
from core.constants import constants
from core.domain import (
    change_domain,
    classroom_config_services,
    exp_domain,
    exp_fetchers,
    exp_services,
    opportunity_services,
    question_domain,
    skill_fetchers,
    state_domain,
    subtopic_page_domain,
    subtopic_page_services,
    suggestion_services,
    topic_domain,
    topic_fetchers,
    topic_services,
    translation_domain,
    translation_services,
    user_services,
)
from core.platform import models
from core.tests import test_utils

from typing import Dict, List, Union, cast

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import opportunity_models, suggestion_models, user_models

opportunity_models, suggestion_models, user_models = (
    models.Registry.import_models(
        [models.Names.OPPORTUNITY, models.Names.SUGGESTION, models.Names.USER]
    )
)


class ContributionOpportunitiesHandlerTest(test_utils.GenericTestBase):
    """Unit test for the ContributionOpportunitiesHandler."""

    def setUp(self) -> None:
        super().setUp()
        self.signup(self.CURRICULUM_ADMIN_EMAIL, self.CURRICULUM_ADMIN_USERNAME)
        self.signup(self.OWNER_EMAIL, self.OWNER_USERNAME)

        self.admin_id = self.get_user_id_from_email(self.CURRICULUM_ADMIN_EMAIL)
        self.owner_id = self.get_user_id_from_email(self.OWNER_EMAIL)

        self.set_curriculum_admins([self.CURRICULUM_ADMIN_USERNAME])
        user_services.allow_user_to_review_translation_in_language(
            self.admin_id, 'hi'
        )
        user_services.allow_user_to_review_translation_in_language(
            self.admin_id, 'es'
        )

        explorations = [
            self.save_new_valid_exploration(
                '%s' % i,
                self.owner_id,
                title='title %d' % i,
                category=constants.ALL_CATEGORIES[i],
                end_state_name='End State',
                content_html='Content',
            )
            for i in range(3)
        ]

        for exp in explorations:
            self.publish_exploration(self.owner_id, exp.id)

        self.topic_id = '0'
        topic = topic_domain.Topic.create_default_topic(
            self.topic_id, 'topic', 'abbrev', 'description', 'fragm'
        )
        self.skill_id_0 = 'skill_id_0'
        self.skill_id_1 = 'skill_id_1'
        self._publish_valid_topic(topic, [self.skill_id_0, self.skill_id_1])

        self.create_story_for_translation_opportunity(
            self.owner_id, self.admin_id, 'story_id_0', self.topic_id, '0'
        )
        self.create_story_for_translation_opportunity(
            self.owner_id, self.admin_id, 'story_id_1', self.topic_id, '1'
        )
        topic_services.generate_topic_summary(self.topic_id)

        self.topic_id_1 = '1'
        topic = topic_domain.Topic.create_default_topic(
            self.topic_id_1, 'topic1', 'url-fragment', 'description', 'fragm'
        )
        self.skill_id_2 = 'skill_id_2'
        self._publish_valid_topic(topic, [self.skill_id_2])

        self.create_story_for_translation_opportunity(
            self.owner_id, self.admin_id, 'story_id_2', self.topic_id_1, '2'
        )
        topic_services.generate_topic_summary(self.topic_id_1)

        # Add skill opportunity topic to a classroom.
        self.classroom_id = classroom_config_services.get_new_classroom_id()
        self.save_new_valid_classroom(
            classroom_id=self.classroom_id,
            topic_id_to_prerequisite_topic_ids={self.topic_id: []},
        )

        self.expected_skill_opportunity_dict_0 = {
            'id': self.skill_id_0,
            'skill_description': 'skill_description',
            'question_count': 0,
            'topic_name': 'topic',
            'questions_in_review_count': 0,
        }
        self.expected_skill_opportunity_dict_1 = {
            'id': self.skill_id_1,
            'skill_description': 'skill_description',
            'question_count': 0,
            'topic_name': 'topic',
            'questions_in_review_count': 0,
        }
        self.expected_skill_opportunity_dict_2 = {
            'id': self.skill_id_2,
            'skill_description': 'skill_description',
            'question_count': 0,
            'topic_name': 'topic1',
            'questions_in_review_count': 0,
        }

        # The content_count is 2 for the expected dicts below since each
        # corresponding exploration has one initial state and one end state.
        self.expected_opportunity_dict_1 = {
            'id': '0',
            'topic_id': self.topic_id,
            'topic_name': 'topic',
            'story_title': 'title story_id_0',
            'chapter_title': 'Node1',
            'content_count': 2,
            'translation_counts': {},
            'translation_in_review_counts': {},
            'reviewer_only_content_count': 0,
            'is_pinned': False,
        }
        self.expected_opportunity_dict_2 = {
            'id': '1',
            'topic_id': self.topic_id,
            'topic_name': 'topic',
            'story_title': 'title story_id_1',
            'chapter_title': 'Node1',
            'content_count': 2,
            'translation_counts': {},
            'translation_in_review_counts': {},
            'reviewer_only_content_count': 0,
            'is_pinned': False,
        }
        self.expected_opportunity_dict_3 = {
            'id': '2',
            'topic_id': self.topic_id_1,
            'topic_name': 'topic1',
            'story_title': 'title story_id_2',
            'chapter_title': 'Node1',
            'content_count': 2,
            'translation_counts': {},
            'translation_in_review_counts': {},
            'reviewer_only_content_count': 0,
            'is_pinned': False,
        }

    def test_get_skill_opportunity_data(self) -> None:
        response = self.get_json(
            '%s/skill' % feconf.CONTRIBUTOR_OPPORTUNITIES_DATA_URL, params={}
        )
        self.assertEqual(
            response['opportunities'],
            [
                self.expected_skill_opportunity_dict_0,
                self.expected_skill_opportunity_dict_1,
            ],
        )
        self.assertFalse(response['more'])
        self.assertIsInstance(response['next_cursor'], str)

    def test_get_skill_opportunity_data_with_in_review_suggestions(
        self,
    ) -> None:
        # Here we use cast because we need to bypass TypedDict checks for the
        # empty question state data dict in the test context.
        change_cmd: Dict[
            str, Union[str, question_domain.QuestionDict, float]
        ] = {
            'cmd': 'create_new_fully_specified_question',
            'question_dict': {
                'id': 'test_id',
                'version': 12,
                'question_state_data': cast(state_domain.StateDict, {}),
                'language_code': 'en',
                'question_state_data_schema_version': (
                    feconf.CURRENT_STATE_SCHEMA_VERSION
                ),
                'linked_skill_ids': [self.skill_id_0],
                'inapplicable_skill_misconception_ids': [],
                'next_content_id_index': 0,
            },
            'skill_id': self.skill_id_0,
            'skill_difficulty': 0.3,
        }
        suggestion_models.GeneralSuggestionModel.create(
            feconf.SUGGESTION_TYPE_ADD_QUESTION,
            feconf.ENTITY_TYPE_SKILL,
            self.skill_id_0,
            1,
            suggestion_models.STATUS_IN_REVIEW,
            self.owner_id,
            self.OWNER_USERNAME,
            change_cmd,
            'score_category',
            'suggestion_id_1',
            constants.DEFAULT_LANGUAGE_CODE,
        )

        response = self.get_json(
            '%s/skill' % feconf.CONTRIBUTOR_OPPORTUNITIES_DATA_URL, params={}
        )
        self.assertEqual(len(response['opportunities']), 2)
        expected_dict = self.expected_skill_opportunity_dict_0.copy()
        expected_dict['questions_in_review_count'] = 1
        self.assertEqual(
            response['opportunities'],
            [
                expected_dict,
                self.expected_skill_opportunity_dict_1,
            ],
        )
        self.assertFalse(response['more'])
        self.assertIsInstance(response['next_cursor'], str)

    def test_get_skill_opportunity_with_search_query(self) -> None:
        topic_id = '20'
        topic_name = 'algebra'
        topic = topic_domain.Topic.create_default_topic(
            topic_id,
            topic_name,
            'url-fragment-twenty',
            'description',
            'fragm-t',
        )
        skill_id_math = 'skill_id_math'
        skill_id_other = 'skill_id_other'
        self._publish_valid_topic(topic, [])

        self.save_new_skill(
            skill_id_math, self.admin_id, description='A math skill'
        )
        topic_services.add_uncategorized_skill(
            self.admin_id, topic.id, skill_id_math
        )

        self.save_new_skill(
            skill_id_other, self.admin_id, description='Another skill'
        )
        topic_services.add_uncategorized_skill(
            self.admin_id, topic.id, skill_id_other
        )

        self.save_new_valid_classroom(
            classroom_id=classroom_config_services.get_new_classroom_id(),
            topic_id_to_prerequisite_topic_ids={topic_id: []},
        )

        # Test matching against the skill_description (e.g. 'A math skill').
        response = self.get_json(
            '%s/skill' % feconf.CONTRIBUTOR_OPPORTUNITIES_DATA_URL,
            params={'search_query': 'math'},
        )

        self.assertEqual(len(response['opportunities']), 1)
        self.assertEqual(response['opportunities'][0]['id'], skill_id_math)

        # Test matching against the topic_name (e.g. 'ALGEBRA' matches 'algebra').
        response_case = self.get_json(
            '%s/skill' % feconf.CONTRIBUTOR_OPPORTUNITIES_DATA_URL,
            params={'search_query': 'ALGEBRA'},
        )

        self.assertEqual(len(response_case['opportunities']), 2)
        returned_ids = [opp['id'] for opp in response_case['opportunities']]
        self.assertItemsEqual(returned_ids, [skill_id_math, skill_id_other])

    def test_get_skill_opportunity_data_does_not_return_non_classroom_topics(
        self,
    ) -> None:
        classroom_config_services.delete_classroom(self.classroom_id)

        response = self.get_json(
            '%s/skill' % feconf.CONTRIBUTOR_OPPORTUNITIES_DATA_URL, params={}
        )

        self.assertEqual(response['opportunities'], [])
        self.assertFalse(response['more'])
        self.assertIsInstance(response['next_cursor'], str)

    def test_get_skill_opportunity_data_does_not_throw_for_deleted_topics(
        self,
    ) -> None:
        topic_services.delete_topic(self.admin_id, self.topic_id)

        response = self.get_json(
            '%s/skill' % feconf.CONTRIBUTOR_OPPORTUNITIES_DATA_URL, params={}
        )

        self.assertEqual(response['opportunities'], [])
        self.assertFalse(response['more'])
        self.assertIsInstance(response['next_cursor'], str)

    def test_get_translation_opportunities_via_legacy_endpoint_fails(
        self,
    ) -> None:
        self.get_json(
            '%s/translation' % feconf.CONTRIBUTOR_OPPORTUNITIES_DATA_URL,
            params={'language_code': 'hi', 'topic_id': self.topic_id},
            expected_status_int=404,
        )

    def test_get_skill_opportunity_data_pagination(self) -> None:
        with self.swap(constants, 'OPPORTUNITIES_PAGE_SIZE', 1):
            response = self.get_json(
                '%s/skill' % feconf.CONTRIBUTOR_OPPORTUNITIES_DATA_URL,
                params={},
            )
            self.assertEqual(len(response['opportunities']), 1)
            self.assertEqual(
                response['opportunities'],
                [self.expected_skill_opportunity_dict_0],
            )
            self.assertTrue(response['more'])
            self.assertIsInstance(response['next_cursor'], str)

            next_cursor = response['next_cursor']
            next_response = self.get_json(
                '%s/skill' % feconf.CONTRIBUTOR_OPPORTUNITIES_DATA_URL,
                params={'cursor': next_cursor},
            )

            self.assertEqual(len(next_response['opportunities']), 1)
            self.assertEqual(
                next_response['opportunities'],
                [self.expected_skill_opportunity_dict_1],
            )
            self.assertTrue(next_response['more'])
            self.assertIsInstance(next_response['next_cursor'], str)

            next_cursor = next_response['next_cursor']
            next_response = self.get_json(
                '%s/skill' % feconf.CONTRIBUTOR_OPPORTUNITIES_DATA_URL,
                params={'cursor': next_cursor},
            )

            # Skill 2 is not part of a Classroom topic and so its corresponding
            # opportunity is not returned.
            self.assertEqual(len(next_response['opportunities']), 0)
            self.assertFalse(next_response['more'])
            self.assertIsInstance(next_response['next_cursor'], str)

    def test_get_skill_opportunity_data_pagination_multiple_fetches(
        self,
    ) -> None:
        # Unassign topic 0 from the classroom.
        classroom_config_services.delete_classroom(self.classroom_id)

        # Create a new topic.
        topic_id = '9'
        topic_name = 'topic9'
        topic = topic_domain.Topic.create_default_topic(
            topic_id, topic_name, 'url-fragment-nine', 'description', 'fragm'
        )
        skill_id_3 = 'skill_id_3'
        skill_id_4 = 'skill_id_4'
        skill_id_5 = 'skill_id_5'
        self._publish_valid_topic(topic, [skill_id_3, skill_id_4, skill_id_5])

        # Add new topic to a classroom.
        self.save_new_valid_classroom(
            classroom_id=self.classroom_id,
            topic_id_to_prerequisite_topic_ids={topic_id: []},
        )

        # Opportunities with IDs skill_id_0, skill_id_1, skill_id_2 will be
        # fetched first. Since skill_id_0, skill_id_1, skill_id_2 are not linked
        # to a classroom, another fetch will be made to retrieve skill_id_3,
        # skill_id_4, skill_id_5 to fulfill the page size.
        with self.swap(constants, 'OPPORTUNITIES_PAGE_SIZE', 3):
            response = self.get_json(
                '%s/skill' % feconf.CONTRIBUTOR_OPPORTUNITIES_DATA_URL,
                params={},
            )
            self.assertEqual(len(response['opportunities']), 3)
            self.assertEqual(
                response['opportunities'],
                [
                    {
                        'id': skill_id_3,
                        'skill_description': 'skill_description',
                        'question_count': 0,
                        'topic_name': topic_name,
                        'questions_in_review_count': 0,
                    },
                    {
                        'id': skill_id_4,
                        'skill_description': 'skill_description',
                        'question_count': 0,
                        'topic_name': topic_name,
                        'questions_in_review_count': 0,
                    },
                    {
                        'id': skill_id_5,
                        'skill_description': 'skill_description',
                        'question_count': 0,
                        'topic_name': topic_name,
                        'questions_in_review_count': 0,
                    },
                ],
            )
            self.assertFalse(response['more'])
            self.assertIsInstance(response['next_cursor'], str)

    def test_get_skill_opportunity_with_zero_page_size_returns_no_opportunity(
        self,
    ) -> None:
        # Unassign topic 0 from the classroom.
        classroom_config_services.delete_classroom(self.classroom_id)

        # Create a new topic.
        topic_id = '10'
        topic_name = 'topic10'
        topic = topic_domain.Topic.create_default_topic(
            topic_id, topic_name, 'url-fragment-ten', 'description', 'fragm-t'
        )
        skill_id_6 = 'skill_id_6'
        skill_id_7 = 'skill_id_7'
        skill_id_8 = 'skill_id_8'
        self._publish_valid_topic(topic, [skill_id_6, skill_id_7, skill_id_8])

        # Add new topic to a classroom.
        self.save_new_valid_classroom(
            classroom_id=self.classroom_id,
            topic_id_to_prerequisite_topic_ids={topic_id: []},
        )

        # Test when no opportunities are returned.
        with self.swap(constants, 'OPPORTUNITIES_PAGE_SIZE', 0):
            response = self.get_json(
                '%s/skill' % feconf.CONTRIBUTOR_OPPORTUNITIES_DATA_URL,
                params={},
            )

            # Verify that no opportunities are returned.
            self.assertEqual(len(response['opportunities']), 0)
            self.assertTrue(response['more'])
            self.assertIsInstance(response['next_cursor'], str)

    def test_pin_translation_opportunity(self) -> None:
        self.login(self.OWNER_EMAIL)
        language_code = 'en'
        opportunity_id = 'opp123'
        csrf_token = self.get_new_csrf_token()

        # 1. Test pinning exploration with default entity type.
        request_dict = {
            'topic_id': self.topic_id,
            'language_code': language_code,
            'opportunity_id': opportunity_id,
        }
        self.put_json(
            '%s' % feconf.PINNED_OPPORTUNITIES_URL,
            request_dict,
            csrf_token=csrf_token,
            expected_status_int=200,
        )

        # The pinned opportunity is stored against the topic's ID.
        pinned_opportunity = user_models.PinnedOpportunityModel.get_model(
            self.owner_id, language_code, self.topic_id
        )
        assert pinned_opportunity is not None
        self.assertEqual(pinned_opportunity.opportunity_id, opportunity_id)
        self.assertEqual(
            pinned_opportunity.entity_type, feconf.ENTITY_TYPE_EXPLORATION
        )

        # 2. Test pinning with a different valid entity type ('story').
        request_dict = {
            'topic_id': self.topic_id,
            'language_code': language_code,
            'opportunity_id': opportunity_id,
            'entity_type': feconf.ENTITY_TYPE_STORY,
        }
        self.put_json(
            '%s' % feconf.PINNED_OPPORTUNITIES_URL,
            request_dict,
            csrf_token=csrf_token,
            expected_status_int=200,
        )
        pinned_opportunity = user_models.PinnedOpportunityModel.get_model(
            self.owner_id, language_code, self.topic_id
        )
        assert pinned_opportunity is not None
        self.assertEqual(
            pinned_opportunity.entity_type, feconf.ENTITY_TYPE_STORY
        )

        # 3. Test pinning with an invalid entity type returns 400.
        request_dict = {
            'topic_id': self.topic_id,
            'language_code': language_code,
            'opportunity_id': opportunity_id,
            'entity_type': 'invalid_type',
        }
        self.put_json(
            '%s' % feconf.PINNED_OPPORTUNITIES_URL,
            request_dict,
            csrf_token=csrf_token,
            expected_status_int=400,
        )

    def test_pin_translation_opportunity_with_invalid_topic_id(self) -> None:
        self.login(self.OWNER_EMAIL)
        csrf_token = self.get_new_csrf_token()

        # A topic name is not accepted in place of a topic ID.
        response = self.put_json(
            '%s' % feconf.PINNED_OPPORTUNITIES_URL,
            {
                'topic_id': 'topic',
                'language_code': 'en',
                'opportunity_id': 'opp123',
            },
            csrf_token=csrf_token,
            expected_status_int=400,
        )

        self.assertEqual(
            response['error'],
            'The supplied input topic ID: topic is not valid',
        )
        self.assertIsNone(
            user_models.PinnedOpportunityModel.get_model(
                self.owner_id, 'en', 'topic'
            )
        )

    def test_pin_translation_opportunity_with_language_code_set_to_none(
        self,
    ) -> None:

        self.login(self.OWNER_EMAIL)
        topic_id = ''
        language_code = ''
        opportunity_id = 'opp123'

        request_dict = {
            'topic_id': topic_id,
            'language_code': language_code,
            'opportunity_id': opportunity_id,
        }
        csrf_token = self.get_new_csrf_token()

        self.put_json(
            '%s' % feconf.PINNED_OPPORTUNITIES_URL,
            request_dict,
            csrf_token=csrf_token,
            expected_status_int=200,
        )

    def test_unpin_translation_opportunity(self) -> None:
        self.login(self.OWNER_EMAIL)
        language_code = 'en'
        csrf_token = self.get_new_csrf_token()
        opportunity_services.update_pinned_opportunity_model(
            self.owner_id, language_code, self.topic_id, 'opp123'
        )

        request_dict = {
            'topic_id': self.topic_id,
            'language_code': language_code,
            'opportunity_id': None,
        }
        self.put_json(
            '%s' % feconf.PINNED_OPPORTUNITIES_URL,
            request_dict,
            csrf_token=csrf_token,
            expected_status_int=200,
        )

        pinned_opportunity = user_models.PinnedOpportunityModel.get_model(
            self.owner_id, language_code, self.topic_id
        )
        assert pinned_opportunity is not None
        self.assertIsNone(pinned_opportunity.opportunity_id)

    def _publish_valid_topic(
        self, topic: topic_domain.Topic, uncategorized_skill_ids: List[str]
    ) -> None:
        """Saves and publishes a valid topic with linked skills and subtopic.

        Args:
            topic: Topic. The topic to be saved and published.
            uncategorized_skill_ids: list(str). List of uncategorized skills IDs
                to add to the supplied topic.
        """
        topic.thumbnail_filename = 'thumbnail.svg'
        topic.thumbnail_bg_color = '#C6DCDA'
        subtopic_id = 1
        subtopic_skill_id = 'subtopic_skill_id' + topic.id
        topic.subtopics = [
            topic_domain.Subtopic(
                subtopic_id,
                'Title',
                [subtopic_skill_id],
                'image.svg',
                constants.ALLOWED_THUMBNAIL_BG_COLORS['subtopic'][0],
                21131,
                'dummy-subtopic',
            )
        ]
        topic.next_subtopic_id = 2
        topic.skill_ids_for_diagnostic_test = [subtopic_skill_id]
        subtopic_page = (
            subtopic_page_domain.SubtopicPage.create_default_subtopic_page(
                subtopic_id, topic.id
            )
        )
        subtopic_page_services.save_subtopic_page(
            self.owner_id,
            subtopic_page,
            'Added subtopic',
            [
                topic_domain.TopicChange(
                    {
                        'cmd': topic_domain.CMD_ADD_SUBTOPIC,
                        'subtopic_id': 1,
                        'title': 'Sample',
                        'url_fragment': 'sample-fragment',
                    }
                )
            ],
        )
        topic_services.save_new_topic(self.owner_id, topic)
        topic_services.publish_topic(topic.id, self.admin_id)

        for skill_id in uncategorized_skill_ids:
            self.save_new_skill(
                skill_id, self.admin_id, description='skill_description'
            )
            topic_services.add_uncategorized_skill(
                self.admin_id, topic.id, skill_id
            )


class MachineTranslationStateTextsHandlerTests(test_utils.GenericTestBase):
    """Tests for MachineTranslationStateTextsHandler"""

    def setUp(self) -> None:
        super().setUp()
        self.signup(self.CURRICULUM_ADMIN_EMAIL, self.CURRICULUM_ADMIN_USERNAME)
        self.signup(self.OWNER_EMAIL, self.OWNER_USERNAME)

        self.admin_id = self.get_user_id_from_email(self.CURRICULUM_ADMIN_EMAIL)
        self.owner_id = self.get_user_id_from_email(self.OWNER_EMAIL)

        self.set_curriculum_admins([self.CURRICULUM_ADMIN_USERNAME])

        self.exp_id = exp_fetchers.get_new_exploration_id()
        exp = self.save_new_valid_exploration(
            self.exp_id,
            self.owner_id,
            title='title',
            category='category',
            end_state_name='End State',
        )

        self.publish_exploration(self.owner_id, exp.id)

    def test_handler_with_invalid_language_code_raises_exception(self) -> None:
        output = self.get_json(
            '/machine_translated_state_texts_handler',
            params={
                'exp_id': self.exp_id,
                'state_name': 'End State',
                'content_ids': '["content"]',
                'target_language_code': 'invalid_language_code',
            },
            expected_status_int=400,
        )

        error_msg = (
            'Schema validation for \'target_language_code\' failed: '
            'Validation failed: is_supported_audio_language_code ({}) for '
            'object invalid_language_code'
        )
        self.assertIn(error_msg, output['error'])

    def test_handler_with_no_target_language_code_raises_exception(
        self,
    ) -> None:
        output = self.get_json(
            '/machine_translated_state_texts_handler',
            params={
                'exp_id': self.exp_id,
                'state_name': 'End State',
                'content_ids': '["content"]',
            },
            expected_status_int=400,
        )

        self.assertIn(
            'Missing key in handler args: target_language_code.',
            output['error'],
        )

    def test_handler_with_invalid_exploration_id_returns_not_found(
        self,
    ) -> None:
        self.get_json(
            '/machine_translated_state_texts_handler',
            params={
                'exp_id': 'invalid_exploration_id',
                'state_name': 'End State',
                'content_ids': '["content"]',
                'target_language_code': 'es',
            },
            expected_status_int=404,
        )

    def test_handler_with_no_exploration_id_raises_exception(self) -> None:
        output = self.get_json(
            '/machine_translated_state_texts_handler',
            params={
                'state_name': 'End State',
                'content_ids': '["content"]',
                'target_language_code': 'es',
            },
            expected_status_int=400,
        )

        error_msg = 'Missing key in handler args: exp_id.'
        self.assertIn(error_msg, output['error'])

    def test_handler_with_invalid_state_name_returns_not_found(self) -> None:
        self.get_json(
            '/machine_translated_state_texts_handler',
            params={
                'exp_id': self.exp_id,
                'state_name': 'invalid_state_name',
                'content_ids': '["content"]',
                'target_language_code': 'es',
            },
            expected_status_int=404,
        )

    def test_handler_with_no_state_name_raises_exception(self) -> None:
        output = self.get_json(
            '/machine_translated_state_texts_handler',
            params={
                'exp_id': self.exp_id,
                'content_ids': '["content"]',
                'target_language_code': 'es',
            },
            expected_status_int=400,
        )

        error_msg = 'Missing key in handler args: state_name.'
        self.assertIn(error_msg, output['error'])

    def test_handler_with_invalid_content_ids_returns_none(self) -> None:
        exp_services.update_exploration(
            self.owner_id,
            self.exp_id,
            [
                exp_domain.ExplorationChange(
                    {
                        'cmd': exp_domain.CMD_EDIT_STATE_PROPERTY,
                        'property_name': exp_domain.STATE_PROPERTY_CONTENT,
                        'state_name': 'End State',
                        'new_value': {
                            'content_id': 'content_0',
                            'html': 'Please continue.',
                        },
                    }
                )
            ],
            'Changes content.',
        )

        output = self.get_json(
            '/machine_translated_state_texts_handler',
            params={
                'exp_id': self.exp_id,
                'state_name': 'End State',
                'content_ids': '["invalid_content_id", "content_0"]',
                'target_language_code': 'es',
            },
            expected_status_int=200,
        )

        expected_output = {
            'translated_texts': {
                'content_0': 'Por favor continua.',
                'invalid_content_id': None,
            }
        }
        self.assertEqual(output, expected_output)

    def test_handler_with_invalid_content_ids_format_raises_exception(
        self,
    ) -> None:
        output = self.get_json(
            '/machine_translated_state_texts_handler',
            params={
                'exp_id': self.exp_id,
                'state_name': 'End State',
                'content_ids': 'invalid_format',
                'target_language_code': 'es',
            },
            expected_status_int=400,
        )
        self.assertEqual(
            output['error'], 'Improperly formatted content_ids: invalid_format'
        )

    def test_handler_with_empty_content_ids_returns_empty_response_dict(
        self,
    ) -> None:
        output = self.get_json(
            '/machine_translated_state_texts_handler',
            params={
                'exp_id': self.exp_id,
                'state_name': 'End State',
                'content_ids': '[]',
                'target_language_code': 'es',
            },
            expected_status_int=200,
        )
        expected_output: Dict[str, Dict[str, str]] = {'translated_texts': {}}
        self.assertEqual(output, expected_output)

    def test_handler_with_missing_content_ids_parameter_raises_exception(
        self,
    ) -> None:
        output = self.get_json(
            '/machine_translated_state_texts_handler',
            params={
                'exp_id': self.exp_id,
                'state_name': 'End State',
                'target_language_code': 'en',
            },
            expected_status_int=400,
        )

        error_msg = 'Missing key in handler args: content_ids.'
        self.assertIn(error_msg, output['error'])

    def test_handler_with_valid_input_returns_translation(self) -> None:
        exp_services.update_exploration(
            self.owner_id,
            self.exp_id,
            [
                exp_domain.ExplorationChange(
                    {
                        'cmd': exp_domain.CMD_EDIT_STATE_PROPERTY,
                        'property_name': exp_domain.STATE_PROPERTY_CONTENT,
                        'state_name': 'Introduction',
                        'new_value': {
                            'content_id': 'content_0',
                            'html': 'Please continue.',
                        },
                    }
                )
            ],
            'Changes content.',
        )

        output = self.get_json(
            '/machine_translated_state_texts_handler',
            params={
                'exp_id': self.exp_id,
                'state_name': 'Introduction',
                'content_ids': '["content_0"]',
                'target_language_code': 'es',
            },
            expected_status_int=200,
        )

        expected_output = {
            'translated_texts': {'content_0': 'Por favor continua.'}
        }
        self.assertEqual(output, expected_output)

    def test_handler_skips_machine_translation_for_list_content(self) -> None:
        """Test that list content is skipped while string content is translated."""
        translatable_contents = {
            'Introduction': {
                'normalized_strings': translation_domain.TranslatableContent(
                    'normalized_strings',
                    translation_domain.ContentType.RULE,
                    translation_domain.TranslatableContentFormat.SET_OF_NORMALIZED_STRING,
                    ['one', 'two'],
                ),
                'unicode_strings': translation_domain.TranslatableContent(
                    'unicode_strings',
                    translation_domain.ContentType.RULE,
                    translation_domain.TranslatableContentFormat.SET_OF_UNICODE_STRING,
                    ['three', 'four'],
                ),
                'text': translation_domain.TranslatableContent(
                    'text',
                    translation_domain.ContentType.CONTENT,
                    translation_domain.TranslatableContentFormat.HTML,
                    '<p>Please continue.</p>',
                ),
            }
        }

        with (
            unittest.mock.patch.object(
                translation_services,
                'get_translatable_text',
                return_value=translatable_contents,
            ),
            unittest.mock.patch.object(
                translation_services,
                'get_and_cache_machine_translation',
                return_value='<p>Por favor continua.</p>',
            ) as mock_machine_translation,
        ):
            output = self.get_json(
                '/machine_translated_state_texts_handler',
                params={
                    'exp_id': self.exp_id,
                    'state_name': 'Introduction',
                    'content_ids': (
                        '["normalized_strings", "unicode_strings", "text"]'
                    ),
                    'target_language_code': 'es',
                },
                expected_status_int=200,
            )

        self.assertEqual(
            output,
            {
                'translated_texts': {
                    'normalized_strings': None,
                    'unicode_strings': None,
                    'text': '<p>Por favor continua.</p>',
                }
            },
        )
        mock_machine_translation.assert_called_once_with(
            'en', 'es', '<p>Please continue.</p>'
        )


class UserContributionRightsDataHandlerTest(test_utils.GenericTestBase):
    """Test for the UserContributionRightsDataHandler."""

    def test_guest_user_check_contribution_rights(self) -> None:
        response = self.get_json('/usercontributionrightsdatahandler')

        self.assertEqual(
            response,
            {
                'can_review_translation_for_language_codes': [],
                'can_review_voiceover_for_language_codes': [],
                'can_review_questions': False,
                'can_suggest_questions': False,
            },
        )

    def test_user_check_contribution_rights(self) -> None:
        user_email = 'user@example.com'
        self.signup(user_email, 'user')
        user_id = self.get_user_id_from_email(user_email)
        self.login(user_email)

        response = self.get_json('/usercontributionrightsdatahandler')
        self.assertEqual(
            response,
            {
                'can_review_translation_for_language_codes': [],
                'can_review_voiceover_for_language_codes': [],
                'can_review_questions': False,
                'can_suggest_questions': False,
            },
        )

        user_services.allow_user_to_review_question(user_id)

        response = self.get_json('/usercontributionrightsdatahandler')
        self.assertEqual(
            response,
            {
                'can_review_translation_for_language_codes': [],
                'can_review_voiceover_for_language_codes': [],
                'can_review_questions': True,
                'can_suggest_questions': False,
            },
        )

    def test_can_suggest_questions_flag_in_response(self) -> None:
        user_email = 'user@example.com'
        self.signup(user_email, 'user')
        user_id = self.get_user_id_from_email(user_email)
        self.login(user_email)

        response = self.get_json('/usercontributionrightsdatahandler')
        self.assertEqual(
            response,
            {
                'can_review_translation_for_language_codes': [],
                'can_review_voiceover_for_language_codes': [],
                'can_review_questions': False,
                'can_suggest_questions': False,
            },
        )

        user_services.allow_user_to_submit_question(user_id)

        response = self.get_json('/usercontributionrightsdatahandler')
        self.assertEqual(
            response,
            {
                'can_review_translation_for_language_codes': [],
                'can_review_voiceover_for_language_codes': [],
                'can_review_questions': False,
                'can_suggest_questions': True,
            },
        )


class FeaturedTranslationLanguagesHandlerTest(test_utils.GenericTestBase):
    """Test for the FeaturedTranslationLanguagesHandler."""

    def test_get_featured_translation_languages(self) -> None:
        response = self.get_json('/retrievefeaturedtranslationlanguages')
        expected_response = {
            'featured_translation_languages': [
                {
                    'language_code': 'pt',
                    'explanation': 'For learners in Brazil, Angola '
                    'and Mozambique.',
                },
                {
                    'language_code': 'ar',
                    'explanation': 'For learners in Arabic-speaking countries '
                    'in the Middle East.',
                },
                {
                    'language_code': 'pcm',
                    'explanation': 'For learners in Nigeria.',
                },
                {
                    'language_code': 'es',
                    'explanation': 'For learners in Latin America and South '
                    'America.',
                },
                {
                    'language_code': 'sw',
                    'explanation': 'For learners in Kenya and Tanzania.',
                },
                {'language_code': 'hi', 'explanation': 'For learners in India'},
                {
                    'language_code': 'ha',
                    'explanation': 'For learners in Nigeria.',
                },
                {
                    'language_code': 'ig',
                    'explanation': 'For learners in Nigeria.',
                },
                {
                    'language_code': 'yo',
                    'explanation': 'For learners in Nigeria.',
                },
                {
                    'language_code': 'ne',
                    'explanation': 'For learners in Nepal.',
                },
            ]
        }
        self.assertEqual(response, expected_response)

    def test_featured_translation_langs_are_present_in_supported_audio_langs(
        self,
    ) -> None:
        featured_languages = constants.FEATURED_TRANSLATION_LANGUAGES
        suported_audio_langs_codes = [
            lang['id'] for lang in constants.SUPPORTED_AUDIO_LANGUAGES
        ]
        for language in featured_languages:
            self.assertIn(
                language['language_code'],
                suported_audio_langs_codes,
                'We expect all the featured languages to be present in the '
                'SUPPORTED_AUDIO_LANGUAGES list present in constants.ts file, '
                'but the language with language code %s is not present in the '
                'list' % (language['language_code']),
            )

    def test_get_returns_datastore_configured_featured_translation_languages(
        self,
    ) -> None:
        translation_services.save_featured_translation_languages(
            [{'language_code': 'hi', 'explanation': 'For learners in India.'}]
        )

        response = self.get_json('/retrievefeaturedtranslationlanguages')

        self.assertEqual(
            response,
            {
                'featured_translation_languages': [
                    {
                        'language_code': 'hi',
                        'explanation': 'For learners in India.',
                    }
                ]
            },
        )


class TranslatableTopicNamesHandlerTest(test_utils.GenericTestBase):
    """Test for the TranslatableTopicNamesHandler."""

    def setUp(self) -> None:
        super().setUp()
        self.signup(self.CURRICULUM_ADMIN_EMAIL, self.CURRICULUM_ADMIN_USERNAME)
        self.signup(self.OWNER_EMAIL, self.OWNER_USERNAME)

        self.admin_id = self.get_user_id_from_email(self.CURRICULUM_ADMIN_EMAIL)
        self.owner_id = self.get_user_id_from_email(self.OWNER_EMAIL)

        self.set_curriculum_admins([self.CURRICULUM_ADMIN_USERNAME])

    def test_get_translatable_topics(self) -> None:
        response = self.get_json('/gettranslatabletopicnames')
        self.assertEqual(response, {'topics': []})

        topic_id = '0'
        topic = topic_domain.Topic.create_default_topic(
            topic_id, 'topic', 'abbrev', 'description', 'fragm'
        )
        topic.thumbnail_filename = 'thumbnail.svg'
        topic.thumbnail_bg_color = '#C6DCDA'
        topic.subtopics = [
            topic_domain.Subtopic(
                1,
                'Title',
                ['skill_id_3'],
                'image.svg',
                constants.ALLOWED_THUMBNAIL_BG_COLORS['subtopic'][0],
                21131,
                'dummy-subtopic-three',
            )
        ]
        topic.next_subtopic_id = 2
        topic.skill_ids_for_diagnostic_test = ['skill_id_3']
        topic_services.save_new_topic(self.owner_id, topic)

        # Unpublished topics should be translatable.
        response = self.get_json('/gettranslatabletopicnames')
        self.assertEqual(response, {'topics': [{'id': '0', 'name': 'topic'}]})

        topic_services.publish_topic(topic_id, self.admin_id)

        # Published topics should be translatable.
        response = self.get_json('/gettranslatabletopicnames')
        self.assertEqual(response, {'topics': [{'id': '0', 'name': 'topic'}]})

        topic_services.update_topic_and_subtopic_pages(
            self.admin_id,
            topic_id,
            [
                topic_domain.TopicChange(
                    {
                        'cmd': topic_domain.CMD_UPDATE_TOPIC_PROPERTY,
                        'property_name': topic_domain.TOPIC_PROPERTY_NAME,
                        'old_value': 'topic',
                        'new_value': 'renamed topic',
                    }
                )
            ],
            'Rename topic.',
        )

        # A renamed topic keeps its ID.
        response = self.get_json('/gettranslatabletopicnames')
        self.assertEqual(
            response, {'topics': [{'id': '0', 'name': 'renamed topic'}]}
        )


class TranslatableTopicNamesPerClassroomHandlerTest(test_utils.GenericTestBase):
    """Test for the TranslatableTopicNamesByClassroomHandlerTest."""

    def setUp(self) -> None:
        super().setUp()
        self.signup(self.CURRICULUM_ADMIN_EMAIL, self.CURRICULUM_ADMIN_USERNAME)
        self.signup(self.OWNER_EMAIL, self.OWNER_USERNAME)

        self.admin_id = self.get_user_id_from_email(self.CURRICULUM_ADMIN_EMAIL)
        self.owner_id = self.get_user_id_from_email(self.OWNER_EMAIL)

        self.set_curriculum_admins([self.CURRICULUM_ADMIN_USERNAME])

    def test_no_topic_name_should_be_returned_when_no_topic_exists(
        self,
    ) -> None:
        response = self.get_json('/gettranslatabletopicnamesperclassroom')
        self.assertEqual(response, {'topics_per_classroom': []})

    def test_topic_name_should_be_returned_when_topic_is_not_published(
        self,
    ) -> None:
        # Create a topic.
        subtopic = topic_domain.Subtopic(
            1,
            'Title',
            ['skill_id_3'],
            'image.svg',
            constants.ALLOWED_THUMBNAIL_BG_COLORS['subtopic'][0],
            21131,
            'dummy-subtopic-three',
        )
        topic_id_1 = topic_fetchers.get_new_topic_id()
        self.save_new_topic(
            topic_id_1,
            self.admin_id,
            name='topic 1',
            abbreviated_name='abbrev-one',
            url_fragment='topic-a',
            description='description',
            canonical_story_ids=[],
            additional_story_ids=[],
            uncategorized_skill_ids=[],
            subtopics=[subtopic],
            next_subtopic_id=2,
        )

        # Create a classroom.
        classroom_id_1 = classroom_config_services.get_new_classroom_id()
        self.save_new_valid_classroom(
            classroom_id=classroom_id_1,
            name='Class 1',
            topic_id_to_prerequisite_topic_ids={topic_id_1: []},
        )

        response = self.get_json('/gettranslatabletopicnamesperclassroom')
        self.assertEqual(
            response,
            {
                'topics_per_classroom': [
                    {
                        'classroom': 'Class 1',
                        'topics': [
                            {
                                'id': topic_id_1,
                                'name': 'topic 1',
                                'completeness': None,
                            }
                        ],
                    }
                ]
            },
        )

    def test_topic_name_should_be_returned_when_topic_is_published(
        self,
    ) -> None:
        # Create a topic.
        subtopic = topic_domain.Subtopic(
            1,
            'Title',
            ['skill_id_3'],
            'image.svg',
            constants.ALLOWED_THUMBNAIL_BG_COLORS['subtopic'][0],
            21131,
            'dummy-subtopic-three',
        )
        topic_id_1 = topic_fetchers.get_new_topic_id()
        self.save_new_topic(
            topic_id_1,
            self.admin_id,
            name='topic 1',
            abbreviated_name='abbrev-one',
            url_fragment='topic-a',
            description='description',
            canonical_story_ids=[],
            additional_story_ids=[],
            uncategorized_skill_ids=[],
            subtopics=[subtopic],
            next_subtopic_id=2,
        )

        # Create a classroom.
        classroom_id_1 = classroom_config_services.get_new_classroom_id()
        self.save_new_valid_classroom(
            classroom_id=classroom_id_1,
            name='Class 1',
            topic_id_to_prerequisite_topic_ids={topic_id_1: []},
        )

        # Publish the topic.
        topic_services.publish_topic(topic_id_1, self.admin_id)

        response = self.get_json('/gettranslatabletopicnamesperclassroom')
        self.assertEqual(
            response,
            {
                'topics_per_classroom': [
                    {
                        'classroom': 'Class 1',
                        'topics': [
                            {
                                'id': topic_id_1,
                                'name': 'topic 1',
                                'completeness': None,
                            }
                        ],
                    }
                ]
            },
        )

    def test_topics_are_annotated_and_sorted_by_completeness_with_language(
        self,
    ) -> None:
        topic_id_1 = topic_fetchers.get_new_topic_id()
        self.save_new_topic(
            topic_id_1,
            self.admin_id,
            name='topic low',
            abbreviated_name='abbrev-low',
            url_fragment='topic-low',
            description='description',
            canonical_story_ids=[],
            additional_story_ids=[],
            uncategorized_skill_ids=[],
            subtopics=[],
            next_subtopic_id=1,
        )
        topic_id_2 = topic_fetchers.get_new_topic_id()
        self.save_new_topic(
            topic_id_2,
            self.admin_id,
            name='topic high',
            abbreviated_name='abbrev-high',
            url_fragment='topic-high',
            description='description',
            canonical_story_ids=[],
            additional_story_ids=[],
            uncategorized_skill_ids=[],
            subtopics=[],
            next_subtopic_id=1,
        )
        classroom_id = classroom_config_services.get_new_classroom_id()
        self.save_new_valid_classroom(
            classroom_id=classroom_id,
            name='Class 1',
            topic_id_to_prerequisite_topic_ids={topic_id_1: [], topic_id_2: []},
        )

        opportunity_models.TranslationOpportunityModel.create_new(
            entity_type=feconf.ENTITY_TYPE_EXPLORATION,
            entity_id='exp_low',
            topic_ids=[topic_id_1],
            content_count=10,
            incomplete_translation_language_codes=['hi'],
            translation_counts={'hi': 2},
        ).put()
        opportunity_models.TranslationOpportunityModel.create_new(
            entity_type=feconf.ENTITY_TYPE_EXPLORATION,
            entity_id='exp_high',
            topic_ids=[topic_id_2],
            content_count=10,
            incomplete_translation_language_codes=['hi'],
            translation_counts={'hi': 9},
        ).put()

        response = self.get_json(
            '/gettranslatabletopicnamesperclassroom',
            params={'language_code': 'hi'},
        )

        topics = response['topics_per_classroom'][0]['topics']
        # Highest completeness first: topic high (90%) before topic low (20%).
        self.assertEqual(topics[0]['name'], 'topic high')
        self.assertEqual(topics[0]['completeness'], 90.0)
        self.assertEqual(topics[1]['name'], 'topic low')
        self.assertEqual(topics[1]['completeness'], 20.0)

    def test_topic_without_classroom_should_also_be_returned(self) -> None:
        # Create topics.
        subtopic = topic_domain.Subtopic(
            1,
            'Title',
            ['skill_id_3'],
            'image.svg',
            constants.ALLOWED_THUMBNAIL_BG_COLORS['subtopic'][0],
            21131,
            'dummy-subtopic-three',
        )
        topic_id_1 = topic_fetchers.get_new_topic_id()
        self.save_new_topic(
            topic_id_1,
            self.admin_id,
            name='topic 1',
            abbreviated_name='abbrev-one',
            url_fragment='topic-a',
            description='description',
            canonical_story_ids=[],
            additional_story_ids=[],
            uncategorized_skill_ids=[],
            subtopics=[subtopic],
            next_subtopic_id=2,
        )
        topic_id_2 = topic_fetchers.get_new_topic_id()
        self.save_new_topic(
            topic_id_2,
            self.admin_id,
            name='topic 2',
            abbreviated_name='abbrev-two',
            url_fragment='topic-b',
            description='description',
            canonical_story_ids=[],
            additional_story_ids=[],
            uncategorized_skill_ids=[],
            subtopics=[subtopic],
            next_subtopic_id=2,
        )
        topic_id_3 = topic_fetchers.get_new_topic_id()
        self.save_new_topic(
            topic_id_3,
            self.admin_id,
            name='topic 3',
            abbreviated_name='abbrev-three',
            url_fragment='topic-c',
            description='description',
            canonical_story_ids=[],
            additional_story_ids=[],
            uncategorized_skill_ids=[],
            subtopics=[subtopic],
            next_subtopic_id=2,
        )

        # Create classrooms.
        classroom_id_1 = classroom_config_services.get_new_classroom_id()
        self.save_new_valid_classroom(
            classroom_id=classroom_id_1,
            name='Class 1',
            topic_id_to_prerequisite_topic_ids={topic_id_1: []},
        )
        classroom_id_2 = classroom_config_services.get_new_classroom_id()
        self.save_new_valid_classroom(
            classroom_id=classroom_id_2,
            name='Class 2',
            topic_id_to_prerequisite_topic_ids={topic_id_2: []},
        )

        # Publish the topics.
        topic_services.publish_topic(topic_id_1, self.admin_id)
        topic_services.publish_topic(topic_id_2, self.admin_id)
        topic_services.publish_topic(topic_id_3, self.admin_id)

        response = self.get_json('/gettranslatabletopicnamesperclassroom')
        self.assertItemsEqual(
            response['topics_per_classroom'],
            [
                {
                    'classroom': '',
                    'topics': [
                        {
                            'id': topic_id_3,
                            'name': 'topic 3',
                            'completeness': None,
                        }
                    ],
                },
                {
                    'classroom': 'Class 1',
                    'topics': [
                        {
                            'id': topic_id_1,
                            'name': 'topic 1',
                            'completeness': None,
                        }
                    ],
                },
                {
                    'classroom': 'Class 2',
                    'topics': [
                        {
                            'id': topic_id_2,
                            'name': 'topic 2',
                            'completeness': None,
                        }
                    ],
                },
            ],
        )


class TranslationPreferenceHandlerTest(test_utils.GenericTestBase):
    """Test for the TranslationPreferenceHandler."""

    def test_get_preferred_translation_language_when_user_is_logged_in(
        self,
    ) -> None:
        user_email = 'user@example.com'
        self.signup(user_email, 'user')
        self.login(user_email)

        response = self.get_json('/preferredtranslationlanguage')
        self.assertIsNone(response['preferred_translation_language_code'])

        csrf_token = self.get_new_csrf_token()
        self.post_json(
            '/preferredtranslationlanguage',
            {'language_code': 'en'},
            csrf_token=csrf_token,
        )

        response = self.get_json('/preferredtranslationlanguage')
        self.assertEqual(response['preferred_translation_language_code'], 'en')
        self.logout()

    def test_handler_with_guest_user_raises_exception(self) -> None:
        response = self.get_json(
            '/preferredtranslationlanguage', expected_status_int=401
        )

        error_msg = 'You must be logged in to access this resource.'
        self.assertEqual(response['error'], error_msg)


class ContributorStatsSummariesHandlerTest(test_utils.GenericTestBase):
    """Test for the ContributorStatsSummariesHandler."""

    def setUp(self) -> None:
        super().setUp()
        self.signup(self.OWNER_EMAIL, self.OWNER_USERNAME)
        self.signup(self.CURRICULUM_ADMIN_EMAIL, self.CURRICULUM_ADMIN_USERNAME)

        self.owner_id = self.get_user_id_from_email(self.OWNER_EMAIL)
        self.admin_id = self.get_user_id_from_email(self.CURRICULUM_ADMIN_EMAIL)
        self.set_curriculum_admins([self.CURRICULUM_ADMIN_USERNAME])

    def _publish_topic(self, topic_id: str, topic_name: str) -> None:
        """Creates and publishes a topic.

        Args:
            topic_id: str. Topic ID.
            topic_name: str. Topic name.
        """
        topic = topic_domain.Topic.create_default_topic(
            topic_id, topic_name, 'abbrev', 'description', 'fragm'
        )
        topic.thumbnail_filename = 'thumbnail.svg'
        topic.thumbnail_bg_color = '#C6DCDA'
        topic.subtopics = [
            topic_domain.Subtopic(
                1,
                'Title',
                ['skill_id_3'],
                'image.svg',
                constants.ALLOWED_THUMBNAIL_BG_COLORS['subtopic'][0],
                21131,
                'dummy-subtopic-three',
            )
        ]
        topic.next_subtopic_id = 2
        topic.skill_ids_for_diagnostic_test = ['skill_id_3']
        topic_services.save_new_topic(self.admin_id, topic)
        topic_services.publish_topic(topic_id, self.admin_id)

    def test_get_translation_contribution_stats(self) -> None:
        # Create and publish a topic.
        published_topic_id = 'topic_id'
        published_topic_name = 'published_topic_name'
        self._publish_topic(published_topic_id, published_topic_name)
        suggestion_models.TranslationContributionStatsModel.create(
            language_code='es',
            contributor_user_id=self.owner_id,
            topic_id='topic_id',
            submitted_translations_count=2,
            submitted_translation_word_count=100,
            accepted_translations_count=1,
            accepted_translations_without_reviewer_edits_count=0,
            accepted_translation_word_count=50,
            rejected_translations_count=0,
            rejected_translation_word_count=0,
            contribution_dates=[datetime.date.fromtimestamp(1616173836)],
        )
        self.login(self.OWNER_EMAIL)

        response = self.get_json(
            '/contributorstatssummaries/translation/submission/%s'
            % (self.OWNER_USERNAME)
        )

        self.assertEqual(
            response,
            {
                'translation_contribution_stats': [
                    {
                        'language_code': 'es',
                        'topic_name': 'published_topic_name',
                        'submitted_translations_count': 2,
                        'submitted_translation_word_count': 100,
                        'accepted_translations_count': 1,
                        'accepted_translations_without_reviewer_edits_count': (
                            0
                        ),
                        'accepted_translation_word_count': 50,
                        'rejected_translations_count': 0,
                        'rejected_translation_word_count': 0,
                        'first_contribution_date': 'Mar 2021',
                        'last_contribution_date': 'Mar 2021',
                    }
                ]
            },
        )

        self.logout()

    def test_get_translation_review_stats(self) -> None:
        # Create and publish a topic.
        published_topic_id = 'topic_id'
        published_topic_name = 'published_topic_name'
        self._publish_topic(published_topic_id, published_topic_name)
        suggestion_models.TranslationReviewStatsModel.create(
            language_code='es',
            reviewer_user_id=self.owner_id,
            topic_id='topic_id',
            reviewed_translations_count=1,
            reviewed_translation_word_count=1,
            accepted_translations_count=1,
            accepted_translations_with_reviewer_edits_count=0,
            accepted_translation_word_count=1,
            first_contribution_date=datetime.date.fromtimestamp(1616173836),
            last_contribution_date=datetime.date.fromtimestamp(1616173836),
        )
        self.login(self.OWNER_EMAIL)

        response = self.get_json(
            '/contributorstatssummaries/translation/review/%s'
            % (self.OWNER_USERNAME)
        )

        self.assertEqual(
            response,
            {
                'translation_review_stats': [
                    {
                        'language_code': 'es',
                        'topic_name': 'published_topic_name',
                        'reviewed_translations_count': 1,
                        'reviewed_translation_word_count': 1,
                        'accepted_translations_count': 1,
                        'accepted_translations_with_reviewer_edits_count': 0,
                        'accepted_translation_word_count': 1,
                        'first_contribution_date': 'Mar 2021',
                        'last_contribution_date': 'Mar 2021',
                    }
                ]
            },
        )

        self.logout()

    def test_get_question_contribution_stats(self) -> None:
        # Create and publish a topic.
        published_topic_id = 'topic_id'
        published_topic_name = 'published_topic_name'
        self._publish_topic(published_topic_id, published_topic_name)
        suggestion_models.QuestionContributionStatsModel.create(
            contributor_user_id=self.owner_id,
            topic_id='topic_id',
            submitted_questions_count=1,
            accepted_questions_count=1,
            accepted_questions_without_reviewer_edits_count=0,
            first_contribution_date=datetime.date.fromtimestamp(1616173836),
            last_contribution_date=datetime.date.fromtimestamp(1616173836),
        )
        self.login(self.OWNER_EMAIL)

        response = self.get_json(
            '/contributorstatssummaries/question/submission/%s'
            % (self.OWNER_USERNAME)
        )

        self.assertEqual(
            response,
            {
                'question_contribution_stats': [
                    {
                        'topic_name': 'published_topic_name',
                        'submitted_questions_count': 1,
                        'accepted_questions_count': 1,
                        'accepted_questions_without_reviewer_edits_count': 0,
                        'first_contribution_date': 'Mar 2021',
                        'last_contribution_date': 'Mar 2021',
                    }
                ]
            },
        )

        self.logout()

    def test_get_question_review_stats(self) -> None:
        # Create and publish a topic.
        published_topic_id = 'topic_id'
        published_topic_name = 'published_topic_name'
        self._publish_topic(published_topic_id, published_topic_name)
        suggestion_models.QuestionReviewStatsModel.create(
            reviewer_user_id=self.owner_id,
            topic_id='topic_id',
            reviewed_questions_count=1,
            accepted_questions_count=1,
            accepted_questions_with_reviewer_edits_count=1,
            first_contribution_date=datetime.date.fromtimestamp(1616173836),
            last_contribution_date=datetime.date.fromtimestamp(1616173836),
        )
        self.login(self.OWNER_EMAIL)

        response = self.get_json(
            '/contributorstatssummaries/question/review/%s'
            % (self.OWNER_USERNAME)
        )

        self.assertEqual(
            response,
            {
                'question_review_stats': [
                    {
                        'topic_name': 'published_topic_name',
                        'reviewed_questions_count': 1,
                        'accepted_questions_count': 1,
                        'accepted_questions_with_reviewer_edits_count': 1,
                        'first_contribution_date': 'Mar 2021',
                        'last_contribution_date': 'Mar 2021',
                    }
                ]
            },
        )

        self.logout()

    def test_get_stats_with_invalid_contribution_type_raises_error(
        self,
    ) -> None:
        self.login(self.OWNER_EMAIL)
        response = self.get_json(
            '/contributorstatssummaries/a/review/%s' % (self.OWNER_USERNAME),
            expected_status_int=400,
        )

        self.assertEqual(response['error'], 'Invalid contribution type a.')

        self.logout()

    def test_get_stats_with_invalid_contribution_subtype_raises_error(
        self,
    ) -> None:
        self.login(self.OWNER_EMAIL)
        response = self.get_json(
            '/contributorstatssummaries/question/a/%s' % (self.OWNER_USERNAME),
            expected_status_int=400,
        )

        self.assertEqual(response['error'], 'Invalid contribution subtype a.')

        self.logout()

    def test_get_stats_without_logging_in_error(self) -> None:
        response = self.get_json(
            '/contributorstatssummaries/question/a/abc', expected_status_int=401
        )

        self.assertEqual(
            response['error'], 'You must be logged in to access this resource.'
        )

    def test_get_all_stats_of_other_users_raises_error(self) -> None:
        self.login(self.OWNER_EMAIL)

        response = self.get_json(
            '/contributorstatssummaries/question/review/abc',
            expected_status_int=401,
        )

        self.assertEqual(
            response['error'],
            'The user %s is not allowed to fetch the stats of other users.'
            % (self.OWNER_USERNAME),
        )

        self.logout()


class ContributorAllStatsSummariesHandlerTest(test_utils.GenericTestBase):
    """Test for the ContributorAllStatsSummariesHandler."""

    def setUp(self) -> None:
        super().setUp()
        self.signup(self.OWNER_EMAIL, self.OWNER_USERNAME)
        self.signup(self.NEW_USER_EMAIL, self.NEW_USER_USERNAME)
        self.signup(self.CURRICULUM_ADMIN_EMAIL, self.CURRICULUM_ADMIN_USERNAME)

        self.owner_id = self.get_user_id_from_email(self.OWNER_EMAIL)
        self.new_user_id = self.get_user_id_from_email(self.NEW_USER_EMAIL)
        self.admin_id = self.get_user_id_from_email(self.CURRICULUM_ADMIN_EMAIL)
        self.set_curriculum_admins([self.CURRICULUM_ADMIN_USERNAME])

        published_topic_id = 'topic_id'
        published_topic_name = 'published_topic_name'
        self._publish_topic(published_topic_id, published_topic_name)
        suggestion_models.TranslationContributionStatsModel.create(
            language_code='es',
            contributor_user_id=self.owner_id,
            topic_id='topic_id',
            submitted_translations_count=2,
            submitted_translation_word_count=100,
            accepted_translations_count=1,
            accepted_translations_without_reviewer_edits_count=0,
            accepted_translation_word_count=50,
            rejected_translations_count=0,
            rejected_translation_word_count=0,
            contribution_dates=[datetime.date.fromtimestamp(1616173836)],
        )
        suggestion_models.TranslationReviewStatsModel.create(
            language_code='es',
            reviewer_user_id=self.owner_id,
            topic_id='topic_id',
            reviewed_translations_count=1,
            reviewed_translation_word_count=1,
            accepted_translations_count=1,
            accepted_translations_with_reviewer_edits_count=0,
            accepted_translation_word_count=1,
            first_contribution_date=datetime.date.fromtimestamp(1616173836),
            last_contribution_date=datetime.date.fromtimestamp(1616173836),
        )
        suggestion_models.QuestionContributionStatsModel.create(
            contributor_user_id=self.owner_id,
            topic_id='topic_id',
            submitted_questions_count=1,
            accepted_questions_count=1,
            accepted_questions_without_reviewer_edits_count=0,
            first_contribution_date=datetime.date.fromtimestamp(1616173836),
            last_contribution_date=datetime.date.fromtimestamp(1616173836),
        )
        suggestion_models.QuestionReviewStatsModel.create(
            reviewer_user_id=self.owner_id,
            topic_id='topic_id',
            reviewed_questions_count=1,
            accepted_questions_count=1,
            accepted_questions_with_reviewer_edits_count=1,
            first_contribution_date=datetime.date.fromtimestamp(1616173836),
            last_contribution_date=datetime.date.fromtimestamp(1616173836),
        )

    def _publish_topic(self, topic_id: str, topic_name: str) -> None:
        """Creates and publishes a topic.

        Args:
            topic_id: str. Topic ID.
            topic_name: str. Topic name.
        """
        topic = topic_domain.Topic.create_default_topic(
            topic_id, topic_name, 'abbrev', 'description', 'fragm'
        )
        topic.thumbnail_filename = 'thumbnail.svg'
        topic.thumbnail_bg_color = '#C6DCDA'
        topic.subtopics = [
            topic_domain.Subtopic(
                1,
                'Title',
                ['skill_id_3'],
                'image.svg',
                constants.ALLOWED_THUMBNAIL_BG_COLORS['subtopic'][0],
                21131,
                'dummy-subtopic-three',
            )
        ]
        topic.next_subtopic_id = 2
        topic.skill_ids_for_diagnostic_test = ['skill_id_3']
        topic_services.save_new_topic(self.admin_id, topic)
        topic_services.publish_topic(topic_id, self.admin_id)

    def test_stats_for_new_user_are_empty(self) -> None:
        self.login(self.NEW_USER_EMAIL)

        class MockStats:
            translation_contribution_stats = None
            translation_review_stats = None
            question_contribution_stats = None
            question_review_stats = None

        swap_get_stats = self.swap_with_checks(
            suggestion_services,
            'get_all_contributor_stats',
            lambda _: MockStats(),
            expected_args=((self.new_user_id,),),
        )

        with swap_get_stats:
            response = self.get_json(
                '/contributorallstatssummaries/%s' % self.NEW_USER_USERNAME
            )
        self.assertEqual(response, {})

    def test_get_all_stats(self) -> None:
        self.login(self.OWNER_EMAIL)

        response = self.get_json(
            '/contributorallstatssummaries/%s' % self.OWNER_USERNAME
        )

        self.assertEqual(
            response,
            {
                'translation_contribution_stats': [
                    {
                        'language_code': 'es',
                        'topic_name': 'published_topic_name',
                        'submitted_translations_count': 2,
                        'submitted_translation_word_count': 100,
                        'accepted_translations_count': 1,
                        'accepted_translations_without_reviewer_edits_count': (
                            0
                        ),
                        'accepted_translation_word_count': 50,
                        'rejected_translations_count': 0,
                        'rejected_translation_word_count': 0,
                        'first_contribution_date': 'Mar 2021',
                        'last_contribution_date': 'Mar 2021',
                    }
                ],
                'translation_review_stats': [
                    {
                        'language_code': 'es',
                        'topic_name': 'published_topic_name',
                        'reviewed_translations_count': 1,
                        'reviewed_translation_word_count': 1,
                        'accepted_translations_count': 1,
                        'accepted_translations_with_reviewer_edits_count': 0,
                        'accepted_translation_word_count': 1,
                        'first_contribution_date': 'Mar 2021',
                        'last_contribution_date': 'Mar 2021',
                    }
                ],
                'question_contribution_stats': [
                    {
                        'topic_name': 'published_topic_name',
                        'submitted_questions_count': 1,
                        'accepted_questions_count': 1,
                        'accepted_questions_without_reviewer_edits_count': 0,
                        'first_contribution_date': 'Mar 2021',
                        'last_contribution_date': 'Mar 2021',
                    }
                ],
                'question_review_stats': [
                    {
                        'topic_name': 'published_topic_name',
                        'reviewed_questions_count': 1,
                        'accepted_questions_count': 1,
                        'accepted_questions_with_reviewer_edits_count': 1,
                        'first_contribution_date': 'Mar 2021',
                        'last_contribution_date': 'Mar 2021',
                    }
                ],
            },
        )

        self.logout()

    def test_get_stats_without_logging_in_error(self) -> None:
        response = self.get_json(
            '/contributorallstatssummaries/abc', expected_status_int=401
        )

        self.assertEqual(
            response['error'], 'You must be logged in to access this resource.'
        )

    def test_get_all_stats_of_other_users_raises_error(self) -> None:
        self.login(self.OWNER_EMAIL)

        response = self.get_json(
            '/contributorallstatssummaries/abc', expected_status_int=401
        )

        self.assertEqual(
            response['error'],
            'The user %s is not allowed to fetch the stats of other users.'
            % (self.OWNER_USERNAME),
        )

        self.logout()

    def test_get_contributor_certificate(self) -> None:
        score_category: str = '%s%sEnglish' % (
            suggestion_models.SCORE_TYPE_TRANSLATION,
            suggestion_models.SCORE_CATEGORY_DELIMITER,
        )
        change_cmd = {
            'cmd': 'add_written_translation',
            'content_id': 'content',
            'language_code': 'hi',
            'content_html': '',
            'state_name': 'Introduction',
            'translation_html': '<p>Translation for content.</p>',
            'data_format': 'html',
        }
        suggestion_models.GeneralSuggestionModel.create(
            feconf.SUGGESTION_TYPE_TRANSLATE_CONTENT,
            feconf.ENTITY_TYPE_EXPLORATION,
            'exp1',
            1,
            suggestion_models.STATUS_ACCEPTED,
            self.owner_id,
            self.OWNER_USERNAME,
            change_cmd,
            score_category,
            'exploration.exp1.thread_6',
            'hi',
        )
        current_date = utils.get_current_utc_date()
        from_date = current_date - datetime.timedelta(days=1)
        from_date_str = from_date.strftime('%Y-%m-%d')
        to_date = current_date
        to_date_str = to_date.strftime('%Y-%m-%d')

        self.login(self.OWNER_EMAIL)

        with self.swap(utils, 'get_current_utc_date', lambda: current_date):
            response = self.get_json(
                '/contributorcertificate/%s/%s?language=%s&'
                'from_date=%s&to_date=%s'
                % (
                    self.OWNER_USERNAME,
                    feconf.SUGGESTION_TYPE_TRANSLATE_CONTENT,
                    'hi',
                    from_date_str,
                    to_date_str,
                )
            )

        self.assertEqual(
            response['certificate_data'],
            {
                'from_date': from_date.strftime('%d %b %Y'),
                'to_date': to_date.strftime('%d %b %Y'),
                'contribution_hours': 0.01,
                'contribution_word_count': 3,
                'team_lead': feconf.TRANSLATION_TEAM_LEAD,
                'language': 'Hindi',
                'certificate_profile_name': self.OWNER_USERNAME,
                'translated_word_count': 3,
                'reviewed_word_count': 0,
            },
        )

        self.logout()

    def test_get_contributor_certificate_raises_invalid_date_exception(
        self,
    ) -> None:
        from_date = utils.get_current_local_datetime() - datetime.timedelta(
            days=1
        )
        from_date_str = from_date.strftime('%Y-%m-%d')
        to_date = utils.get_current_local_datetime() + datetime.timedelta(
            days=1
        )
        to_date_str = to_date.strftime('%Y-%m-%d')

        self.login(self.OWNER_EMAIL)

        response = self.get_json(
            '/contributorcertificate/%s/%s?language=hi&'
            'from_date=%s&to_date=%s'
            % (
                self.OWNER_USERNAME,
                feconf.SUGGESTION_TYPE_TRANSLATE_CONTENT,
                from_date_str,
                to_date_str,
            ),
            expected_status_int=400,
        )

        self.assertEqual(
            response['error'], 'To date should not be a future date.'
        )

        self.logout()


class TranslationOpportunitiesHandlerTest(test_utils.GenericTestBase):
    """Unit test for the TranslationOpportunitiesHandler."""

    def setUp(self) -> None:
        super().setUp()
        self.signup(self.CURRICULUM_ADMIN_EMAIL, self.CURRICULUM_ADMIN_USERNAME)
        self.admin_id = self.get_user_id_from_email(self.CURRICULUM_ADMIN_EMAIL)
        self.set_curriculum_admins([self.CURRICULUM_ADMIN_USERNAME])
        self.login(self.CURRICULUM_ADMIN_EMAIL)

    def test_handler_returns_200(self) -> None:
        response = self.get_json(
            '%s?language_code=hi&entity_type=exploration'
            % feconf.TRANSLATION_OPPORTUNITIES_URL
        )
        self.assertIn('opportunities', response)
        self.assertIn('next_cursor', response)
        self.assertIn('more', response)

    def test_handler_returns_opportunities(self) -> None:
        self.save_new_valid_exploration('exp_1', self.admin_id)
        opportunity_models.TranslationOpportunityModel.create_new(
            entity_type=feconf.ENTITY_TYPE_EXPLORATION,
            entity_id='exp_1',
            topic_ids=['topic_id_1'],
            content_count=2,
            incomplete_translation_language_codes=['hi'],
            translation_counts={},
        ).put()

        response = self.get_json(
            '%s?language_code=hi&entity_type=exploration'
            % feconf.TRANSLATION_OPPORTUNITIES_URL
        )
        self.assertEqual(len(response['opportunities']), 1)
        self.assertEqual(response['opportunities'][0]['entity_id'], 'exp_1')

    def test_handler_filters_by_topic_id_after_topic_rename(self) -> None:
        self.save_new_topic(
            'topic_id_1',
            self.admin_id,
            name='Topic 1',
            abbreviated_name='topic-one',
            url_fragment='topic-one',
        )
        self.save_new_valid_exploration('exp_1', self.admin_id)
        opportunity_models.TranslationOpportunityModel.create_new(
            entity_type=feconf.ENTITY_TYPE_EXPLORATION,
            entity_id='exp_1',
            topic_ids=['topic_id_1'],
            content_count=2,
            incomplete_translation_language_codes=['hi'],
            translation_counts={},
        ).put()
        topic_services.update_topic_and_subtopic_pages(
            self.admin_id,
            'topic_id_1',
            [
                topic_domain.TopicChange(
                    {
                        'cmd': topic_domain.CMD_UPDATE_TOPIC_PROPERTY,
                        'property_name': topic_domain.TOPIC_PROPERTY_NAME,
                        'old_value': 'Topic 1',
                        'new_value': 'Renamed topic',
                    }
                )
            ],
            'Rename topic.',
        )

        response = self.get_json(
            '%s?language_code=hi&entity_type=exploration&topic_id=topic_id_1'
            % feconf.TRANSLATION_OPPORTUNITIES_URL
        )

        self.assertEqual(len(response['opportunities']), 1)
        self.assertEqual(
            response['opportunities'][0]['topic_name'], 'Renamed topic'
        )

    def test_handler_does_not_accept_topic_name_param(self) -> None:
        self.get_json(
            '%s?language_code=hi&topic_name=topic'
            % feconf.TRANSLATION_OPPORTUNITIES_URL,
            expected_status_int=400,
        )

    def test_handler_returns_400_for_missing_required_params(self) -> None:
        self.get_json(
            '%s?entity_type=exploration' % feconf.TRANSLATION_OPPORTUNITIES_URL,
            expected_status_int=400,
        )


class ReviewableOpportunitiesHandlerTest(test_utils.GenericTestBase):
    """Unit test for the ReviewableOpportunitiesHandler."""

    def setUp(self) -> None:
        super().setUp()
        self.signup(self.CURRICULUM_ADMIN_EMAIL, self.CURRICULUM_ADMIN_USERNAME)
        self.admin_id = self.get_user_id_from_email(self.CURRICULUM_ADMIN_EMAIL)
        self.set_curriculum_admins([self.CURRICULUM_ADMIN_USERNAME])
        self.login(self.CURRICULUM_ADMIN_EMAIL)

    def test_handler_returns_200_when_feature_flag_enabled(self) -> None:
        response = self.get_json(
            '%s?language_code=hi&entity_type=exploration'
            % feconf.REVIEWABLE_OPPORTUNITIES_URL
        )
        self.assertIn('opportunities', response)

    def test_handler_returns_reviewable_opportunities(self) -> None:
        user_services.allow_user_to_review_translation_in_language(
            self.admin_id, 'hi'
        )
        self.signup('suggester@example.com', 'suggester')
        suggester_id = self.get_user_id_from_email('suggester@example.com')
        change_dict: Dict[str, change_domain.AcceptableChangeDictTypes] = {
            'cmd': exp_domain.CMD_ADD_WRITTEN_TRANSLATION,
            'state_name': 'Introduction',
            'content_id': 'content_0',
            'language_code': 'hi',
            'content_html': '<p>Content</p>',
            'translation_html': '<p>Translation</p>',
            'data_format': 'html',
        }
        self.save_new_valid_exploration('exp_1', self.admin_id)
        exp = exp_fetchers.get_exploration_by_id('exp_1')
        # Here we use cast because change_dict values are AcceptableChangeDictTypes
        # (Union), but state_name is always a str for this change cmd.
        state_name = cast(str, change_dict['state_name'])
        # Here we use cast because change_dict values are AcceptableChangeDictTypes
        # (Union), but content_id is always a str for this change cmd.
        content_id = cast(str, change_dict['content_id'])
        change_dict['content_html'] = exp.get_content_html(
            state_name, content_id
        )
        suggestion_services.create_suggestion(
            feconf.SUGGESTION_TYPE_TRANSLATE_CONTENT,
            feconf.ENTITY_TYPE_EXPLORATION,
            'exp_1',
            exp.version,
            suggester_id,
            change_dict,
            'Translation suggestion',
        )

        opportunity_models.TranslationOpportunityModel.create_new(
            entity_type=feconf.ENTITY_TYPE_EXPLORATION,
            entity_id='exp_1',
            topic_ids=['topic_id_1'],
            content_count=2,
            incomplete_translation_language_codes=['hi'],
            translation_counts={},
        ).put()

        # The signup() helper temporarily logs in as the newly created user;
        # ensure we are logged in as the reviewer when calling the handler.
        self.login(self.CURRICULUM_ADMIN_EMAIL)

        response = self.get_json(
            '%s?language_code=hi&entity_type=exploration'
            % feconf.REVIEWABLE_OPPORTUNITIES_URL
        )
        self.assertEqual(len(response['opportunities']), 1)
        self.assertEqual(response['opportunities'][0]['entity_id'], 'exp_1')
        self.assertEqual(
            response['opportunities'][0]['translation_in_review_counts'],
            {'hi': 1},
        )

    def test_handler_returns_400_for_invalid_topic_id(self) -> None:
        response = self.get_json(
            '%s?language_code=hi&entity_type=exploration&topic_id=invalid'
            % feconf.REVIEWABLE_OPPORTUNITIES_URL,
            expected_status_int=400,
        )
        self.assertEqual(
            response['error'],
            'The supplied input topic ID: invalid is not valid',
        )

    def test_handler_returns_empty_opportunities_when_logged_out(self) -> None:
        self.logout()
        response = self.get_json(
            '%s?language_code=hi&entity_type=exploration'
            % feconf.REVIEWABLE_OPPORTUNITIES_URL
        )
        self.assertEqual(response['opportunities'], [])

    def test_handler_handles_language_code_none(self) -> None:
        user_services.allow_user_to_review_translation_in_language(
            self.admin_id, 'hi'
        )
        self.signup('suggester@example.com', 'suggester')
        suggester_id = self.get_user_id_from_email('suggester@example.com')
        change_dict: Dict[str, change_domain.AcceptableChangeDictTypes] = {
            'cmd': exp_domain.CMD_ADD_WRITTEN_TRANSLATION,
            'state_name': 'Introduction',
            'content_id': 'content_0',
            'language_code': 'hi',
            'content_html': '<p>Content</p>',
            'translation_html': '<p>Translation</p>',
            'data_format': 'html',
        }

        subtopics_1 = [
            topic_domain.Subtopic(
                1,
                'Title 1',
                ['skill_id_1'],
                'image.svg',
                constants.ALLOWED_THUMBNAIL_BG_COLORS['subtopic'][0],
                21131,
                'dummy-subtopic-one',
            )
        ]
        self.save_new_topic(
            'topic_id_1',
            self.admin_id,
            name='Topic 1',
            abbreviated_name='topic-one',
            url_fragment='topic-one',
            subtopics=subtopics_1,
            next_subtopic_id=2,
        )
        topic_services.publish_topic('topic_id_1', self.admin_id)

        self.save_new_valid_exploration('exp_1', self.admin_id)
        exp = exp_fetchers.get_exploration_by_id('exp_1')
        # Here we use cast because change_dict values are AcceptableChangeDictTypes
        # (Union), but state_name is always a str for this change cmd.
        state_name = cast(str, change_dict['state_name'])
        # Here we use cast because change_dict values are AcceptableChangeDictTypes
        # (Union), but content_id is always a str for this change cmd.
        content_id = cast(str, change_dict['content_id'])
        change_dict['content_html'] = exp.get_content_html(
            state_name, content_id
        )
        suggestion_services.create_suggestion(
            feconf.SUGGESTION_TYPE_TRANSLATE_CONTENT,
            feconf.ENTITY_TYPE_EXPLORATION,
            'exp_1',
            exp.version,
            suggester_id,
            change_dict,
            'Translation suggestion',
        )

        opportunity_models.TranslationOpportunityModel.create_new(
            entity_type=feconf.ENTITY_TYPE_EXPLORATION,
            entity_id='exp_1',
            topic_ids=['topic_id_1'],
            content_count=2,
            incomplete_translation_language_codes=['hi'],
            translation_counts={},
        ).put()

        self.login(self.CURRICULUM_ADMIN_EMAIL)

        response = self.get_json(
            '%s?entity_type=exploration' % feconf.REVIEWABLE_OPPORTUNITIES_URL
        )
        self.assertEqual(len(response['opportunities']), 1)
        self.assertEqual(response['opportunities'][0]['entity_id'], 'exp_1')

    def test_handler_filters_opportunities_by_topic_id(self) -> None:
        user_services.allow_user_to_review_translation_in_language(
            self.admin_id, 'hi'
        )
        self.signup('suggester@example.com', 'suggester')
        suggester_id = self.get_user_id_from_email('suggester@example.com')
        change_dict: Dict[str, change_domain.AcceptableChangeDictTypes] = {
            'cmd': exp_domain.CMD_ADD_WRITTEN_TRANSLATION,
            'state_name': 'Introduction',
            'content_id': 'content_0',
            'language_code': 'hi',
            'content_html': '<p>Content</p>',
            'translation_html': '<p>Translation</p>',
            'data_format': 'html',
        }

        subtopics_1 = [
            topic_domain.Subtopic(
                1,
                'Title 1',
                ['skill_id_1'],
                'image.svg',
                constants.ALLOWED_THUMBNAIL_BG_COLORS['subtopic'][0],
                21131,
                'dummy-subtopic-one',
            )
        ]
        self.save_new_topic(
            'topic_id_1',
            self.admin_id,
            name='Topic 1',
            abbreviated_name='topic-one',
            url_fragment='topic-one',
            subtopics=subtopics_1,
            next_subtopic_id=2,
        )
        topic_services.publish_topic('topic_id_1', self.admin_id)

        subtopics_2 = [
            topic_domain.Subtopic(
                1,
                'Title 2',
                ['skill_id_2'],
                'image.svg',
                constants.ALLOWED_THUMBNAIL_BG_COLORS['subtopic'][0],
                21131,
                'dummy-subtopic-two',
            )
        ]
        self.save_new_topic(
            'topic_id_2',
            self.admin_id,
            name='Topic 2',
            abbreviated_name='topic-two',
            url_fragment='topic-two',
            subtopics=subtopics_2,
            next_subtopic_id=2,
        )
        topic_services.publish_topic('topic_id_2', self.admin_id)

        self.save_new_valid_exploration('exp_1', self.admin_id)
        exp = exp_fetchers.get_exploration_by_id('exp_1')
        # Here we use cast because change_dict values are AcceptableChangeDictTypes
        # (Union), but state_name is always a str for this change cmd.
        state_name = cast(str, change_dict['state_name'])
        # Here we use cast because change_dict values are AcceptableChangeDictTypes
        # (Union), but content_id is always a str for this change cmd.
        content_id = cast(str, change_dict['content_id'])
        change_dict['content_html'] = exp.get_content_html(
            state_name, content_id
        )
        suggestion_services.create_suggestion(
            feconf.SUGGESTION_TYPE_TRANSLATE_CONTENT,
            feconf.ENTITY_TYPE_EXPLORATION,
            'exp_1',
            exp.version,
            suggester_id,
            change_dict,
            'Translation suggestion',
        )

        opportunity_model = (
            opportunity_models.TranslationOpportunityModel.create_new(
                entity_type=feconf.ENTITY_TYPE_EXPLORATION,
                entity_id='exp_1',
                topic_ids=['topic_id_1'],
                content_count=2,
                incomplete_translation_language_codes=['hi'],
                translation_counts={},
            )
        )
        opportunity_model.put()

        self.login(self.CURRICULUM_ADMIN_EMAIL)

        # Query filtering by the ID of 'Topic 1'.
        response = self.get_json(
            '%s?language_code=hi&entity_type=exploration&topic_id=topic_id_1'
            % feconf.REVIEWABLE_OPPORTUNITIES_URL
        )
        self.assertEqual(len(response['opportunities']), 1)
        self.assertEqual(response['opportunities'][0]['entity_id'], 'exp_1')

        # Query filtering by the ID of 'Topic 2', which should return an empty
        # list.
        response = self.get_json(
            '%s?language_code=hi&entity_type=exploration&topic_id=topic_id_2'
            % feconf.REVIEWABLE_OPPORTUNITIES_URL
        )
        self.assertEqual(response['opportunities'], [])

        # Once the opportunity is also linked to 'Topic 2', it is returned
        # when filtering by that topic, even though its topic_name still
        # reflects 'Topic 1'.
        opportunity_model.topic_ids = ['topic_id_1', 'topic_id_2']
        opportunity_model.update_timestamps()
        opportunity_model.put()
        response = self.get_json(
            '%s?language_code=hi&entity_type=exploration&topic_id=topic_id_2'
            % feconf.REVIEWABLE_OPPORTUNITIES_URL
        )
        self.assertEqual(len(response['opportunities']), 1)
        self.assertEqual(response['opportunities'][0]['entity_id'], 'exp_1')
        self.assertEqual(response['opportunities'][0]['topic_name'], 'Topic 1')

    def test_handler_handles_empty_topic_id(self) -> None:
        user_services.allow_user_to_review_translation_in_language(
            self.admin_id, 'hi'
        )
        self.signup('suggester@example.com', 'suggester')
        suggester_id = self.get_user_id_from_email('suggester@example.com')
        subtopics = [
            topic_domain.Subtopic(
                1,
                'Title 1',
                ['skill_id_1'],
                'image.svg',
                constants.ALLOWED_THUMBNAIL_BG_COLORS['subtopic'][0],
                21131,
                'dummy-subtopic-one',
            )
        ]
        self.save_new_topic(
            'topic_id_1',
            self.admin_id,
            name='Topic 1',
            abbreviated_name='topic-one',
            url_fragment='topic-one',
            subtopics=subtopics,
            next_subtopic_id=2,
        )
        topic_services.publish_topic('topic_id_1', self.admin_id)
        self.save_new_valid_exploration('exp_1', self.admin_id)
        exp = exp_fetchers.get_exploration_by_id('exp_1')
        suggestion_services.create_suggestion(
            feconf.SUGGESTION_TYPE_TRANSLATE_CONTENT,
            feconf.ENTITY_TYPE_EXPLORATION,
            'exp_1',
            exp.version,
            suggester_id,
            {
                'cmd': exp_domain.CMD_ADD_WRITTEN_TRANSLATION,
                'state_name': 'Introduction',
                'content_id': 'content_0',
                'language_code': 'hi',
                'content_html': exp.get_content_html(
                    'Introduction', 'content_0'
                ),
                'translation_html': '<p>Translation</p>',
                'data_format': 'html',
            },
            'Translation suggestion',
        )
        opportunity_models.TranslationOpportunityModel.create_new(
            entity_type=feconf.ENTITY_TYPE_EXPLORATION,
            entity_id='exp_1',
            topic_ids=['topic_id_1'],
            content_count=2,
            incomplete_translation_language_codes=['hi'],
            translation_counts={},
        ).put()

        self.login(self.CURRICULUM_ADMIN_EMAIL)
        # An empty topic ID means "all topics", so the opportunity is returned
        # even though it belongs to a topic.
        response = self.get_json(
            '%s?language_code=hi&entity_type=exploration&topic_id='
            % feconf.REVIEWABLE_OPPORTUNITIES_URL
        )

        self.assertEqual(len(response['opportunities']), 1)
        self.assertEqual(response['opportunities'][0]['entity_id'], 'exp_1')
        self.assertEqual(response['opportunities'][0]['topic_name'], 'Topic 1')

    def test_handler_returns_every_entity_type_when_no_entity_type_is_given(
        self,
    ) -> None:
        user_services.allow_user_to_review_translation_in_language(
            self.admin_id, 'hi'
        )
        self.signup('suggester@example.com', 'suggester')
        suggester_id = self.get_user_id_from_email('suggester@example.com')
        self.save_new_valid_exploration('exp_1', self.admin_id)
        exp = exp_fetchers.get_exploration_by_id('exp_1')
        suggestion_services.create_suggestion(
            feconf.SUGGESTION_TYPE_TRANSLATE_CONTENT,
            feconf.ENTITY_TYPE_EXPLORATION,
            'exp_1',
            exp.version,
            suggester_id,
            {
                'cmd': exp_domain.CMD_ADD_WRITTEN_TRANSLATION,
                'state_name': 'Introduction',
                'content_id': 'content_0',
                'language_code': 'hi',
                'content_html': exp.get_content_html(
                    'Introduction', 'content_0'
                ),
                'translation_html': '<p>Translation</p>',
                'data_format': 'html',
            },
            'Translation suggestion',
        )
        opportunity_models.TranslationOpportunityModel.create_new(
            entity_type=feconf.ENTITY_TYPE_EXPLORATION,
            entity_id='exp_1',
            topic_ids=['topic_id_1'],
            content_count=2,
            incomplete_translation_language_codes=['hi'],
            translation_counts={},
        ).put()

        # A skill with a reviewable translation suggestion of its own, so the
        # response has to span two entity types.
        skill_id = 'skill_id_1234'
        self.save_new_skill(skill_id, self.admin_id, description='Skill one')
        skill = skill_fetchers.get_skill_by_id(skill_id)
        suggestion_services.create_suggestion(
            feconf.SUGGESTION_TYPE_TRANSLATE_CONTENT,
            feconf.ENTITY_TYPE_SKILL,
            skill_id,
            skill.version,
            suggester_id,
            {
                'cmd': exp_domain.CMD_ADD_WRITTEN_TRANSLATION,
                'state_name': constants.DEFAULT_SUGGESTION_STATE_NAME,
                'content_id': feconf.SKILL_DESCRIPTION_CONTENT_ID,
                'language_code': 'hi',
                'content_html': 'Skill one',
                'translation_html': 'Skill one in Hindi',
                'data_format': 'html',
            },
            'Translation suggestion',
        )
        opportunity_models.TranslationOpportunityModel.create_new(
            entity_type=feconf.ENTITY_TYPE_SKILL,
            entity_id=skill_id,
            topic_ids=['topic_id_1'],
            content_count=2,
            incomplete_translation_language_codes=['hi'],
            translation_counts={},
        ).put()

        self.login(self.CURRICULUM_ADMIN_EMAIL)
        response = self.get_json(
            '%s?language_code=hi' % feconf.REVIEWABLE_OPPORTUNITIES_URL
        )

        entity_id_to_entity_type = {
            opportunity['entity_id']: opportunity['entity_type']
            for opportunity in response['opportunities']
        }
        self.assertEqual(
            entity_id_to_entity_type,
            {
                'exp_1': feconf.ENTITY_TYPE_EXPLORATION,
                skill_id: feconf.ENTITY_TYPE_SKILL,
            },
        )

        # Asking for one entity type narrows the same list down to it.
        response = self.get_json(
            '%s?language_code=hi&entity_type=skill'
            % feconf.REVIEWABLE_OPPORTUNITIES_URL
        )
        self.assertEqual(len(response['opportunities']), 1)
        self.assertEqual(response['opportunities'][0]['entity_id'], skill_id)


class TranslatableContentsHandlerTest(test_utils.GenericTestBase):
    """Unit test for the TranslatableContentsHandler."""

    def setUp(self) -> None:
        super().setUp()
        self.signup(self.CURRICULUM_ADMIN_EMAIL, self.CURRICULUM_ADMIN_USERNAME)
        self.admin_id = self.get_user_id_from_email(self.CURRICULUM_ADMIN_EMAIL)
        self.set_curriculum_admins([self.CURRICULUM_ADMIN_USERNAME])
        self.login(self.CURRICULUM_ADMIN_EMAIL)

        self.exp_id = 'exp1'
        self.save_new_valid_exploration(
            self.exp_id, self.admin_id, content_html='<p>Content HTML</p>'
        )

        self.skill_id = 'skill1'
        self.save_new_skill(
            self.skill_id, self.admin_id, description='Skill Description'
        )

        self.topic_id = 'topic1'
        self.save_new_topic(self.topic_id, self.admin_id, name='Topic Name')

        self.story_id = 'story1'
        self.save_new_story(
            self.story_id, self.admin_id, self.topic_id, title='Story Title'
        )

    def test_handler_returns_400_for_invalid_entity_id(self) -> None:
        response = self.get_json(
            '%s?language_code=hi&entity_type=exploration&entity_id=invalid_id'
            % feconf.TRANSLATABLE_CONTENTS_URL,
            expected_status_int=400,
        )
        self.assertEqual(response['error'], 'Invalid entity_id: invalid_id')

    def test_handler_returns_200_for_exploration(self) -> None:
        response = self.get_json(
            '%s?language_code=hi&entity_type=exploration&entity_id=%s'
            % (feconf.TRANSLATABLE_CONTENTS_URL, self.exp_id)
        )
        self.assertIn('translatable_contents', response)
        self.assertIn('version', response)

    def test_handler_returns_correct_fields_for_translatable_contents(
        self,
    ) -> None:
        response = self.get_json(
            '%s?language_code=hi&entity_type=exploration&entity_id=%s'
            % (feconf.TRANSLATABLE_CONTENTS_URL, self.exp_id)
        )
        self.assertEqual(response['version'], 1)
        self.assertEqual(len(response['translatable_contents']), 3)

        content = response['translatable_contents'][0]
        self.assertEqual(content['content_id'], 'content_0')
        self.assertEqual(content['content_type'], 'content')
        self.assertEqual(content['content_format'], 'html')
        self.assertEqual(content['content_value'], '<p>Content HTML</p>')
        self.assertEqual(content['grouping_key'], 'Introduction')

        # Ensure exploration-specific/unwanted fields are NOT returned.
        self.assertNotIn('state_name', content)
        self.assertIsNone(content['interaction_id'])
        self.assertIsNone(content['rule_type'])

    def test_handler_returns_200_for_skill(self) -> None:
        response = self.get_json(
            '%s?language_code=hi&entity_type=skill&entity_id=%s'
            % (feconf.TRANSLATABLE_CONTENTS_URL, self.skill_id),
        )
        self.assertIn('translatable_contents', response)
        self.assertIn('version', response)

    @test_utils.enable_feature_flags(
        [
            feature_flag_list.FeatureNames.ENABLE_TOPIC_METADATA_TRANSLATION_OPPORTUNITIES
        ]
    )
    def test_handler_returns_topic_name_and_description(self) -> None:
        response = self.get_json(
            '%s?language_code=hi&entity_type=topic&entity_id=%s'
            % (feconf.TRANSLATABLE_CONTENTS_URL, self.topic_id),
        )
        self.assertEqual(
            [
                content['content_id']
                for content in response['translatable_contents']
            ],
            [feconf.TOPIC_NAME_CONTENT_ID, feconf.TOPIC_DESCRIPTION_CONTENT_ID],
        )
        self.assertEqual(
            response['translatable_contents'][0]['content_value'], 'Topic Name'
        )
        self.assertEqual(
            response['translatable_contents'][0]['content_type'], 'metadata'
        )

    def test_handler_returns_404_for_topic_when_flag_disabled(self) -> None:
        self.get_json(
            '%s?language_code=hi&entity_type=topic&entity_id=%s'
            % (feconf.TRANSLATABLE_CONTENTS_URL, self.topic_id),
            expected_status_int=404,
        )

    def test_handler_returns_400_for_story(self) -> None:
        response = self.get_json(
            '%s?language_code=hi&entity_type=story&entity_id=%s'
            % (feconf.TRANSLATABLE_CONTENTS_URL, self.story_id),
            expected_status_int=400,
        )
        self.assertEqual(
            response['error'],
            'Translation for entity_type story is not supported yet.',
        )

    def test_handler_filters_out_in_review_suggestions(self) -> None:
        self.signup('suggester@example.com', 'suggester')
        suggester_id = self.get_user_id_from_email('suggester@example.com')
        exp = exp_fetchers.get_exploration_by_id(self.exp_id)
        state_name = list(exp.states.keys())[0]
        content_id = list(
            exp.states[state_name]
            .get_translatable_contents_collection()
            .content_id_to_translatable_content.keys()
        )[0]

        change_dict: Dict[str, change_domain.AcceptableChangeDictTypes] = {
            'cmd': exp_domain.CMD_ADD_WRITTEN_TRANSLATION,
            'state_name': state_name,
            'content_id': content_id,
            'language_code': 'hi',
            'content_html': '<p>Content HTML</p>',
            'translation_html': '<p>Translation</p>',
            'data_format': 'html',
        }

        # Check that it returns the translatable content before creating the suggestion.
        response = self.get_json(
            '%s?language_code=hi&entity_type=exploration&entity_id=%s'
            % (feconf.TRANSLATABLE_CONTENTS_URL, self.exp_id)
        )
        self.assertEqual(len(response['translatable_contents']), 3)
        # Verify content_0 is in the translatable contents.
        self.assertTrue(
            any(
                c['content_id'] == content_id
                for c in response['translatable_contents']
            )
        )

        # Create suggestion.
        suggestion_services.create_suggestion(
            feconf.SUGGESTION_TYPE_TRANSLATE_CONTENT,
            feconf.ENTITY_TYPE_EXPLORATION,
            self.exp_id,
            exp.version,
            suggester_id,
            change_dict,
            'Translation suggestion',
        )

        # Check that the translatable content is now filtered out.
        response = self.get_json(
            '%s?language_code=hi&entity_type=exploration&entity_id=%s'
            % (feconf.TRANSLATABLE_CONTENTS_URL, self.exp_id)
        )
        self.assertEqual(len(response['translatable_contents']), 2)

    def test_handler_filters_out_already_translated_contents(self) -> None:
        exp = exp_fetchers.get_exploration_by_id(self.exp_id)
        state_name = list(exp.states.keys())[0]
        content_id = list(
            exp.states[state_name]
            .get_translatable_contents_collection()
            .content_id_to_translatable_content.keys()
        )[0]

        # Check that it returns the translatable content before translating.
        response = self.get_json(
            '%s?language_code=hi&entity_type=exploration&entity_id=%s'
            % (feconf.TRANSLATABLE_CONTENTS_URL, self.exp_id)
        )
        self.assertEqual(len(response['translatable_contents']), 3)

        # Add translation.
        translated_content = translation_domain.TranslatedContent(
            '<p>Translation HTML</p>',
            translation_domain.TranslatableContentFormat.HTML,
            needs_update=False,
        )
        translation_services.add_new_translation(
            feconf.TranslatableEntityType.EXPLORATION,
            self.exp_id,
            exp.version,
            'hi',
            content_id,
            translated_content,
        )

        # Check that the translatable content is now filtered out.
        response = self.get_json(
            '%s?language_code=hi&entity_type=exploration&entity_id=%s'
            % (feconf.TRANSLATABLE_CONTENTS_URL, self.exp_id)
        )
        self.assertEqual(len(response['translatable_contents']), 2)

    def test_handler_filters_out_list_formats_for_non_reviewer(self) -> None:
        self.logout()
        # Create a new user who is NOT a reviewer for language 'hi'.
        self.signup('contributor@example.com', 'contributor')
        contributor_id = self.get_user_id_from_email('contributor@example.com')
        self.login('contributor@example.com')

        # Mock get_all_contents_which_need_translations to return a list format content.
        mock_get_translatable_content_return_value = {
            'content_0': translation_domain.TranslatableContent(
                content_id='content_0',
                content_type=translation_domain.ContentType.CONTENT,
                content_format=(
                    translation_domain.TranslatableContentFormat.SET_OF_NORMALIZED_STRING
                ),
                content_value=['string1', 'string2'],
            )
        }

        with unittest.mock.patch.object(
            exp_domain.Exploration,
            'get_all_contents_which_need_translations',
            return_value=mock_get_translatable_content_return_value,
        ):
            # Check that list format content is skipped for non-reviewer.
            response = self.get_json(
                '%s?language_code=hi&entity_type=exploration&entity_id=%s'
                % (feconf.TRANSLATABLE_CONTENTS_URL, self.exp_id)
            )
            self.assertEqual(len(response['translatable_contents']), 0)

            # Mark user as a reviewer for 'hi'.
            user_services.allow_user_to_review_translation_in_language(
                contributor_id, 'hi'
            )

            # Check that list format content is now returned since they are a reviewer.
            response = self.get_json(
                '%s?language_code=hi&entity_type=exploration&entity_id=%s'
                % (feconf.TRANSLATABLE_CONTENTS_URL, self.exp_id)
            )
            self.assertEqual(len(response['translatable_contents']), 1)


class OpportunitiesCountHandlerTest(test_utils.GenericTestBase):
    """Unit tests for the OpportunitiesCountHandler."""

    def _publish_valid_topic(
        self, topic: topic_domain.Topic, uncategorized_skill_ids: List[str]
    ) -> None:
        """Saves and publishes a valid topic with linked skills and subtopic.

        Args:
            topic: Topic. The topic to be saved and published.
            uncategorized_skill_ids: list(str). List of uncategorized skills IDs
                to add to the supplied topic.
        """
        topic.thumbnail_filename = 'thumbnail.svg'
        topic.thumbnail_bg_color = '#C6DCDA'
        topic.subtopics = [
            topic_domain.Subtopic(
                1,
                'Title',
                ['skill_id_1'],
                'image.svg',
                constants.ALLOWED_THUMBNAIL_BG_COLORS['subtopic'][0],
                21131,
                'dummy-subtopic-three',
            )
        ]
        topic.next_subtopic_id = 2
        topic.skill_ids_for_diagnostic_test = uncategorized_skill_ids
        topic.uncategorized_skill_ids = uncategorized_skill_ids
        topic_services.save_new_topic(self.owner_id, topic)
        topic_services.publish_topic(topic.id, self.admin_id)

    def setUp(self) -> None:
        super().setUp()
        self.signup(self.CURRICULUM_ADMIN_EMAIL, self.CURRICULUM_ADMIN_USERNAME)
        self.admin_id = self.get_user_id_from_email(self.CURRICULUM_ADMIN_EMAIL)
        self.signup(self.OWNER_EMAIL, self.OWNER_USERNAME)
        self.owner_id = self.get_user_id_from_email(self.OWNER_EMAIL)
        self.set_curriculum_admins([self.CURRICULUM_ADMIN_USERNAME])

        # Create a skill opportunity.
        self.save_new_skill('skill_1', self.owner_id, description='A skill')

        # Create an exploration for translation opportunity.
        self.save_new_valid_exploration(
            'exp_1',
            self.owner_id,
            title='title 1',
            category=constants.ALL_CATEGORIES[0],
            end_state_name='End State',
        )
        self.publish_exploration(self.owner_id, 'exp_1')

        topic = topic_domain.Topic.create_default_topic(
            'topic_id_1', 'topic', 'abbrev', 'description', 'fragm'
        )
        self._publish_valid_topic(topic, ['skill_1'])

        self.create_story_for_translation_opportunity(
            self.owner_id, self.admin_id, 'story_1', 'topic_id_1', 'exp_1'
        )

        # Add the skill opportunity to a classroom so it shows up in counts.
        self.classroom_id = classroom_config_services.get_new_classroom_id()
        self.save_new_valid_classroom(
            classroom_id=self.classroom_id,
            topic_id_to_prerequisite_topic_ids={'topic_id_1': []},
        )

    @test_utils.enable_feature_flags(
        [feature_flag_list.FeatureNames.ENABLE_DROPDOWN_PAGINATION]
    )
    def test_get_skill_opportunities_count(self) -> None:
        response = self.get_json('/opportunitiescounthandler/skill')
        self.assertEqual(response['total_count'], 1)

    @test_utils.enable_feature_flags(
        [feature_flag_list.FeatureNames.ENABLE_DROPDOWN_PAGINATION]
    )
    def test_get_translation_opportunities_count(self) -> None:
        response = self.get_json(
            '/opportunitiescounthandler/translation?language_code=hi'
        )
        self.assertEqual(response['total_count'], 1)

    @test_utils.enable_feature_flags(
        [feature_flag_list.FeatureNames.ENABLE_DROPDOWN_PAGINATION]
    )
    def test_get_translation_opportunities_count_filtered_by_topic_id(
        self,
    ) -> None:
        response = self.get_json(
            '/opportunitiescounthandler/translation',
            params={'language_code': 'hi', 'topic_id': 'topic_id_1'},
        )
        self.assertEqual(response['total_count'], 1)

        # The topic's name is not a valid topic ID filter.
        response = self.get_json(
            '/opportunitiescounthandler/translation',
            params={'language_code': 'hi', 'topic_id': 'topic'},
        )
        self.assertEqual(response['total_count'], 0)

    @test_utils.enable_feature_flags(
        [feature_flag_list.FeatureNames.ENABLE_DROPDOWN_PAGINATION]
    )
    def test_get_translation_opportunities_count_rejects_topic_name_param(
        self,
    ) -> None:
        self.get_json(
            '/opportunitiescounthandler/translation',
            params={'language_code': 'hi', 'topic_name': 'topic'},
            expected_status_int=400,
        )

    @test_utils.enable_feature_flags(
        [feature_flag_list.FeatureNames.ENABLE_DROPDOWN_PAGINATION]
    )
    def test_get_translation_count_missing_language_code(self) -> None:
        self.get_json(
            '/opportunitiescounthandler/translation', expected_status_int=400
        )

    @test_utils.enable_feature_flags(
        [feature_flag_list.FeatureNames.ENABLE_DROPDOWN_PAGINATION]
    )
    def test_get_invalid_opportunity_type(self) -> None:
        self.get_json(
            '/opportunitiescounthandler/invalid_type', expected_status_int=404
        )

    def test_feature_flag_disabled(self) -> None:
        self.get_json(
            '/opportunitiescounthandler/skill', expected_status_int=404
        )
