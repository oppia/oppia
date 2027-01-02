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

"""Tests for subtopic viewer page"""

from __future__ import annotations

from core import feconf
from core.domain import (
    state_domain,
    study_guide_domain,
    study_guide_services,
    subtopic_page_domain,
    subtopic_page_services,
    topic_domain,
    topic_services,
    translation_domain,
    user_services,
)
from core.tests import test_utils


class BaseSubtopicViewerControllerTests(test_utils.GenericTestBase):
    def setUp(self) -> None:
        super().setUp()
        self.signup(self.CURRICULUM_ADMIN_EMAIL, self.CURRICULUM_ADMIN_USERNAME)
        self.admin_id = self.get_user_id_from_email(self.CURRICULUM_ADMIN_EMAIL)
        self.set_curriculum_admins([self.CURRICULUM_ADMIN_USERNAME])
        self.admin = user_services.get_user_actions_info(self.admin_id)
        self.topic_id = 'topic_id'
        self.subtopic_id_1 = 1
        self.subtopic_id_2 = 2
        self.subtopic_page_1 = (
            subtopic_page_domain.SubtopicPage.create_default_subtopic_page(
                self.subtopic_id_1, self.topic_id
            )
        )
        self.subtopic_page_2 = (
            subtopic_page_domain.SubtopicPage.create_default_subtopic_page(
                self.subtopic_id_2, self.topic_id
            )
        )
        subtopic_page_services.save_subtopic_page(
            self.admin_id,
            self.subtopic_page_1,
            'Added subtopic',
            [
                topic_domain.TopicChange(
                    {
                        'cmd': topic_domain.CMD_ADD_SUBTOPIC,
                        'subtopic_id': self.subtopic_id_1,
                        'title': 'Sample',
                        'url_fragment': 'sample-fragment',
                    }
                )
            ],
        )
        subtopic_page_services.save_subtopic_page(
            self.admin_id,
            self.subtopic_page_2,
            'Added subtopic',
            [
                topic_domain.TopicChange(
                    {
                        'cmd': topic_domain.CMD_ADD_SUBTOPIC,
                        'subtopic_id': self.subtopic_id_2,
                        'title': 'Sample',
                        'url_fragment': 'dummy-fragment',
                    }
                )
            ],
        )
        subtopic_page_private_topic = (
            subtopic_page_domain.SubtopicPage.create_default_subtopic_page(
                self.subtopic_id_1, 'topic_id_2'
            )
        )
        subtopic_page_services.save_subtopic_page(
            self.admin_id,
            subtopic_page_private_topic,
            'Added subtopic',
            [
                topic_domain.TopicChange(
                    {
                        'cmd': topic_domain.CMD_ADD_SUBTOPIC,
                        'subtopic_id': self.subtopic_id_1,
                        'title': 'Sample',
                        'url_fragment': 'dummy-fragment-one',
                    }
                )
            ],
        )
        subtopic = topic_domain.Subtopic.create_default_subtopic(
            1, 'Subtopic Title', 'url-frag'
        )
        subtopic.skill_ids = ['skill_id_1']
        subtopic.url_fragment = 'sub-url-frag-one'
        subtopic2 = topic_domain.Subtopic.create_default_subtopic(
            2, 'Subtopic Title 2', 'url-frag-two'
        )
        subtopic2.skill_ids = ['skill_id_2']
        subtopic2.url_fragment = 'sub-url-frag-two'

        self.save_new_topic(
            self.topic_id,
            self.admin_id,
            name='Name',
            abbreviated_name='name',
            url_fragment='name',
            description='Description',
            canonical_story_ids=[],
            additional_story_ids=[],
            uncategorized_skill_ids=[],
            subtopics=[subtopic, subtopic2],
            next_subtopic_id=3,
        )
        topic_services.publish_topic(self.topic_id, self.admin_id)
        self.save_new_topic(
            'topic_id_2',
            self.admin_id,
            name='Private_Name',
            abbreviated_name='pvttopic',
            url_fragment='pvttopic',
            description='Description',
            canonical_story_ids=[],
            additional_story_ids=[],
            uncategorized_skill_ids=[],
            subtopics=[subtopic],
            next_subtopic_id=2,
        )
        self.recorded_voiceovers_dict: state_domain.RecordedVoiceoversDict = {
            'voiceovers_mapping': {
                'content': {
                    'en': {
                        'filename': 'test.mp3',
                        'file_size_bytes': 100,
                        'needs_update': False,
                        'duration_secs': 0.34234,
                    }
                }
            }
        }
        self.written_translations_dict: translation_domain.WrittenTranslationsDict = {
            'translations_mapping': {'content': {}}
        }
        self.subtopic_page_1.update_page_contents_html(
            state_domain.SubtitledHtml.from_dict(
                {'html': '<p>hello world</p>', 'content_id': 'content'}
            )
        )
        self.subtopic_page_1.update_page_contents_audio(
            state_domain.RecordedVoiceovers.from_dict(
                self.recorded_voiceovers_dict
            )
        )
        subtopic_page_services.save_subtopic_page(
            self.admin_id,
            self.subtopic_page_1,
            'Updated page contents',
            [
                subtopic_page_domain.SubtopicPageChange(
                    {
                        'cmd': subtopic_page_domain.CMD_UPDATE_SUBTOPIC_PAGE_PROPERTY,
                        'subtopic_id': self.subtopic_id_1,
                        'property_name': 'page_contents_html',
                        'new_value': '<p>hello world</p>',
                        'old_value': '',
                    }
                )
            ],
        )
        self.subtopic_page_2.update_page_contents_html(
            state_domain.SubtitledHtml.from_dict(
                {'html': '<p>hello world 2</p>', 'content_id': 'content'}
            )
        )
        self.subtopic_page_2.update_page_contents_audio(
            state_domain.RecordedVoiceovers.from_dict(
                self.recorded_voiceovers_dict
            )
        )
        subtopic_page_services.save_subtopic_page(
            self.admin_id,
            self.subtopic_page_2,
            'Updated page contents',
            [
                subtopic_page_domain.SubtopicPageChange(
                    {
                        'cmd': subtopic_page_domain.CMD_UPDATE_SUBTOPIC_PAGE_PROPERTY,
                        'subtopic_id': self.subtopic_id_2,
                        'property_name': 'page_contents_html',
                        'new_value': '<p>hello world 2</p>',
                        'old_value': '',
                    }
                )
            ],
        )

        self.topic_id_2 = 'topic_id_2'
        self.subtopic_id_3 = 1
        self.subtopic_id_4 = 2
        self.study_guide_1 = study_guide_domain.StudyGuide.create_study_guide(
            self.subtopic_id_3, self.topic_id_2, 'heading', 'content'
        )
        self.study_guide_2 = study_guide_domain.StudyGuide.create_study_guide(
            self.subtopic_id_4, self.topic_id_2, 'heading 2', 'content 2'
        )
        study_guide_services.save_study_guide(
            self.admin_id,
            self.study_guide_1,
            'Added study guide',
            [
                topic_domain.TopicChange(
                    {
                        'cmd': topic_domain.CMD_ADD_SUBTOPIC,
                        'subtopic_id': self.subtopic_id_3,
                        'title': 'Sample',
                        'url_fragment': 'sample-fragment-three',
                    }
                )
            ],
        )
        study_guide_services.save_study_guide(
            self.admin_id,
            self.study_guide_2,
            'Added study guide',
            [
                topic_domain.TopicChange(
                    {
                        'cmd': topic_domain.CMD_ADD_SUBTOPIC,
                        'subtopic_id': self.subtopic_id_4,
                        'title': 'Sample',
                        'url_fragment': 'dummy-fragment-four',
                    }
                )
            ],
        )
        study_guide_private_topic = (
            study_guide_domain.StudyGuide.create_study_guide(
                self.subtopic_id_3, 'topic_id_3', 'private', 'private content'
            )
        )
        study_guide_services.save_study_guide(
            self.admin_id,
            study_guide_private_topic,
            'Added study guide',
            [
                topic_domain.TopicChange(
                    {
                        'cmd': topic_domain.CMD_ADD_SUBTOPIC,
                        'subtopic_id': self.subtopic_id_3,
                        'title': 'Sample',
                        'url_fragment': 'dummy-fragment-three',
                    }
                )
            ],
        )
        subtopic = topic_domain.Subtopic.create_default_subtopic(
            1, 'Subtopic Title', 'url-frag-one'
        )
        subtopic.skill_ids = ['skill_id_one']
        subtopic.url_fragment = 'sub-url-frag-onee'
        subtopic2 = topic_domain.Subtopic.create_default_subtopic(
            2, 'Subtopic Title 2', 'url-frag-twoo'
        )
        subtopic2.skill_ids = ['skill_id_two']
        subtopic2.url_fragment = 'sub-url-frag-twoo'

        self.save_new_topic(
            self.topic_id_2,
            self.admin_id,
            name='Name new',
            abbreviated_name='name',
            url_fragment='nameone',
            description='Description',
            canonical_story_ids=[],
            additional_story_ids=[],
            uncategorized_skill_ids=[],
            subtopics=[subtopic, subtopic2],
            next_subtopic_id=3,
        )
        topic_services.publish_topic(self.topic_id_2, self.admin_id)
        self.save_new_topic(
            'topic_id_3',
            self.admin_id,
            name='Private_Name new',
            abbreviated_name='pvttopic',
            url_fragment='pvttopicone',
            description='Description',
            canonical_story_ids=[],
            additional_story_ids=[],
            uncategorized_skill_ids=[],
            subtopics=[subtopic],
            next_subtopic_id=2,
        )
        self.study_guide_1.update_sections(
            [
                study_guide_domain.StudyGuideSection.create_study_guide_section(
                    'section_heading_0',
                    'hello',
                    'section_content_1',
                    'How are ya?',
                )
            ]
        )
        study_guide_services.save_study_guide(
            self.admin_id,
            self.study_guide_1,
            'Updated sections',
            [
                study_guide_domain.StudyGuideChange(
                    {
                        'cmd': study_guide_domain.CMD_UPDATE_STUDY_GUIDE_PROPERTY,
                        'subtopic_id': self.subtopic_id_3,
                        'property_name': 'sections',
                        'new_value': [
                            {
                                'heading': {
                                    'content_id': 'section_heading_0',
                                    'unicode_str': 'hello',
                                },
                                'content': {
                                    'content_id': 'section_content_1',
                                    'html': 'How are ya?',
                                },
                            }
                        ],
                        'old_value': [
                            {
                                'heading': {
                                    'content_id': 'section_heading_0',
                                    'unicode_str': 'hello',
                                },
                                'content': {
                                    'content_id': 'section_content_1',
                                    'html': 'How are ya?',
                                },
                            }
                        ],
                    }
                )
            ],
        )
        self.study_guide_2.update_sections(
            [
                study_guide_domain.StudyGuideSection.create_study_guide_section(
                    'section_heading_0',
                    'hello 2',
                    'section_content_1',
                    'How are ya? 2',
                )
            ]
        )
        study_guide_services.save_study_guide(
            self.admin_id,
            self.study_guide_2,
            'Updated sections',
            [
                study_guide_domain.StudyGuideChange(
                    {
                        'cmd': study_guide_domain.CMD_UPDATE_STUDY_GUIDE_PROPERTY,
                        'subtopic_id': self.subtopic_id_4,
                        'property_name': 'sections',
                        'new_value': [
                            {
                                'heading': {
                                    'content_id': 'section_heading_0',
                                    'unicode_str': 'hello 2',
                                },
                                'content': {
                                    'content_id': 'section_content_1',
                                    'html': 'How are ya? 2',
                                },
                            }
                        ],
                        'old_value': [
                            {
                                'heading': {
                                    'content_id': 'section_heading_0',
                                    'unicode_str': 'hello 2',
                                },
                                'content': {
                                    'content_id': 'section_content_1',
                                    'html': 'How are ya? 2',
                                },
                            }
                        ],
                    }
                )
            ],
        )


class SubtopicPageDataHandlerTests(BaseSubtopicViewerControllerTests):
    def test_get_renders_legacy_page_without_study_guide(self) -> None:
        legacy_html = '<p>Legacy lesson with unique content.</p>'
        page = subtopic_page_services.get_subtopic_page_by_id(
            self.topic_id_2, 1
        )
        page.update_page_contents_html(
            state_domain.SubtitledHtml('content', legacy_html)
        )
        subtopic_page_services.save_subtopic_page(
            self.admin_id,
            page,
            'Update legacy content',
            [
                subtopic_page_domain.SubtopicPageChange(
                    {
                        'cmd': subtopic_page_domain.CMD_UPDATE_SUBTOPIC_PAGE_PROPERTY,
                        'subtopic_id': 1,
                        'property_name': 'page_contents_html',
                        'old_value': '',
                        'new_value': legacy_html,
                    }
                )
            ],
        )
        study_guide_services.delete_study_guide(
            self.admin_id, self.topic_id_2, 1
        )
        response = self.get_json(
            '%s/staging/%s/%s'
            % (feconf.SUBTOPIC_DATA_HANDLER, 'nameone', 'sub-url-frag-onee')
        )
        self.assertEqual(
            response['sections'][0]['heading']['unicode_str'], 'Subtopic Title'
        )
        self.assertEqual(
            response['sections'][0]['content']['html'], legacy_html
        )
        self.assertEqual(
            response['page_contents']['subtitled_html']['html'], legacy_html
        )

    def test_get_renders_guide_only_headings_and_bodies_in_order(self) -> None:
        sections = [
            study_guide_domain.StudyGuideSection.create_study_guide_section(
                'section_heading_0',
                'First & <heading>',
                'section_content_1',
                '<p>First body</p>',
            ),
            study_guide_domain.StudyGuideSection.create_study_guide_section(
                'section_heading_2',
                'Second heading',
                'section_content_3',
                '<p>Second body</p>',
            ),
        ]
        guide = study_guide_services.get_study_guide_by_id(self.topic_id_2, 2)
        old_sections = [section.to_dict() for section in guide.sections]
        guide.update_sections(sections[:1])
        guide.add_section('Second heading', '<p>Second body</p>')
        study_guide_services.save_study_guide(
            self.admin_id,
            guide,
            'Update sections',
            [
                study_guide_domain.StudyGuideChange(
                    {
                        'cmd': study_guide_domain.CMD_UPDATE_STUDY_GUIDE_PROPERTY,
                        'subtopic_id': 2,
                        'property_name': 'sections',
                        'old_value': old_sections,
                        'new_value': [
                            section.to_dict() for section in guide.sections
                        ],
                    }
                )
            ],
        )
        response = self.get_json(
            '%s/staging/%s/%s'
            % (feconf.SUBTOPIC_DATA_HANDLER, 'nameone', 'sub-url-frag-twoo')
        )
        self.assertEqual(
            response['page_contents']['subtitled_html']['html'],
            '<h3>First &amp; &lt;heading&gt;</h3><p>First body</p>'
            '<h3>Second heading</h3><p>Second body</p>',
        )

    def test_get_renders_legacy_html_for_guide_only_subtopic(self) -> None:
        response = self.get_json(
            '%s/staging/%s/%s'
            % (feconf.SUBTOPIC_DATA_HANDLER, 'nameone', 'sub-url-frag-twoo')
        )
        self.assertEqual(
            response['page_contents']['subtitled_html']['html'],
            '<h3>%s</h3>%s'
            % (
                response['sections'][0]['heading']['unicode_str'],
                response['sections'][0]['content']['html'],
            ),
        )
        self.assertTrue(response['page_contents']['subtitled_html']['html'])

    def test_get_for_only_subtopic_in_topic(self) -> None:
        topic_id = 'single_subtopic_topic_id'
        subtopic_id = 1
        subtopic_page = (
            subtopic_page_domain.SubtopicPage.create_default_subtopic_page(
                subtopic_id, topic_id
            )
        )
        subtopic_page_services.save_subtopic_page(
            self.admin_id,
            subtopic_page,
            'Added subtopic',
            [
                topic_domain.TopicChange(
                    {
                        'cmd': topic_domain.CMD_ADD_SUBTOPIC,
                        'subtopic_id': subtopic_id,
                        'title': 'Only Subtopic',
                        'url_fragment': 'only-subtopic-fragment',
                    }
                )
            ],
        )

        only_subtopic = topic_domain.Subtopic.create_default_subtopic(
            subtopic_id, 'Only Subtopic', 'only-subtopic-fragment'
        )
        only_subtopic.skill_ids = ['skill_id_only']

        self.save_new_topic(
            topic_id,
            self.admin_id,
            name='Single Subtopic Topic',
            abbreviated_name='single-subtopic-topic',
            url_fragment='single-subtopic',
            description='Description',
            canonical_story_ids=[],
            additional_story_ids=[],
            uncategorized_skill_ids=[],
            subtopics=[only_subtopic],
            next_subtopic_id=2,
        )
        study_guide = study_guide_domain.StudyGuide.create_study_guide(
            subtopic_id, topic_id, 'heading', 'content'
        )
        study_guide_services.save_study_guide(
            self.admin_id,
            study_guide,
            'Added study guide',
            [
                topic_domain.TopicChange(
                    {
                        'cmd': topic_domain.CMD_ADD_SUBTOPIC,
                        'subtopic_id': subtopic_id,
                        'title': 'Only Subtopic',
                        'url_fragment': 'only-subtopic-fragment',
                    }
                )
            ],
        )
        topic_services.publish_topic(topic_id, self.admin_id)

        json_response = self.get_json(
            '%s/staging/%s/%s'
            % (
                feconf.SUBTOPIC_DATA_HANDLER,
                'single-subtopic',
                'only-subtopic-fragment',
            )
        )

        self.assertEqual(json_response['next_subtopic_dict'], None)
        self.assertEqual(json_response['prev_subtopic_dict'], None)

    def test_get_with_valid_skill_ids(self) -> None:
        skill_id = 'test_skill_id'
        self.save_new_skill(skill_id, self.admin_id, description='Test Skill')
        json_response = self.get_json(
            '%s/staging/%s/%s'
            % (feconf.SUBTOPIC_DATA_HANDLER, 'nameone', 'sub-url-frag-onee'),
            params={'skill_ids': '["test_skill_id"]'},
        )
        self.assertEqual(json_response['skill_ids'], ['test_skill_id'])

    def test_get_fails_with_nonexistent_skill_ids(self) -> None:
        response = self.get_json(
            '%s/staging/%s/%s'
            % (feconf.SUBTOPIC_DATA_HANDLER, 'nameone', 'sub-url-frag-onee'),
            params={'skill_ids': '["nonexistent_skill"]'},
            expected_status_int=404,
        )
        self.assertIn('Could not find the resource', response['error'])

    def test_get_fails_with_invalid_skill_ids_shape(self) -> None:
        response = self.get_json(
            '%s/staging/%s/%s'
            % (feconf.SUBTOPIC_DATA_HANDLER, 'nameone', 'sub-url-frag-onee'),
            params={'skill_ids': '[1, 2]'},
            expected_status_int=400,
        )
        self.assertIn(
            'Invalid skill IDs',
            response['error'],
        )

    def test_get_with_valid_skill_ids_and_study_guides(self) -> None:
        skill_id_one = 'skill_id_one'
        self.save_new_skill(
            skill_id_one, self.admin_id, description='Skill One'
        )
        json_response = self.get_json(
            '%s/staging/%s/%s'
            % (
                feconf.SUBTOPIC_DATA_HANDLER,
                'nameone',
                'sub-url-frag-onee',
            ),
            params={'skill_ids': '["skill_id_one"]'},
        )
        self.assertEqual(json_response['skill_ids'], ['skill_id_one'])

    def test_get_for_first_subtopic_in_topic(self) -> None:
        json_response = self.get_json(
            '%s/staging/%s/%s'
            % (feconf.SUBTOPIC_DATA_HANDLER, 'nameone', 'sub-url-frag-onee')
        )
        expected_sections_dicts_list = [
            {
                'heading': {
                    'content_id': 'section_heading_0',
                    'unicode_str': 'hello',
                },
                'content': {
                    'content_id': 'section_content_1',
                    'html': 'How are ya?',
                },
            }
        ]
        expected_next_subtopic_dict = {
            'thumbnail_bg_color': None,
            'skill_ids': ['skill_id_two'],
            'id': 2,
            'thumbnail_filename': None,
            'thumbnail_size_in_bytes': None,
            'title': 'Subtopic Title 2',
            'url_fragment': 'sub-url-frag-twoo',
        }

        expected_dict = {
            'topic_id': 'topic_id_2',
            'sections': expected_sections_dicts_list,
            # The stored legacy page remains available to older clients.
            'page_contents': {
                'subtitled_html': {'content_id': 'content', 'html': ''},
                'recorded_voiceovers': {'voiceovers_mapping': {'content': {}}},
                'written_translations': {
                    'translations_mapping': {'content': {}}
                },
            },
            'subtopic_title': 'Subtopic Title',
            'current_subtopic_id': 1,
            'next_subtopic_dict': expected_next_subtopic_dict,
            'prev_subtopic_dict': None,
        }
        self.assertDictContainsSubset(expected_dict, json_response)

    def test_get_for_last_subtopic_in_topic(self) -> None:
        json_response = self.get_json(
            '%s/staging/%s/%s'
            % (feconf.SUBTOPIC_DATA_HANDLER, 'nameone', 'sub-url-frag-twoo')
        )

        expected_prev_subtopic_dict = {
            'thumbnail_bg_color': None,
            'skill_ids': ['skill_id_one'],
            'id': 1,
            'thumbnail_filename': None,
            'thumbnail_size_in_bytes': None,
            'title': 'Subtopic Title',
            'url_fragment': 'sub-url-frag-onee',
        }

        expected_dict = {
            'topic_id': 'topic_id_2',
            'sections': [
                {
                    'heading': {
                        'content_id': 'section_heading_0',
                        'unicode_str': 'hello 2',
                    },
                    'content': {
                        'content_id': 'section_content_1',
                        'html': 'How are ya? 2',
                    },
                }
            ],
            'subtopic_title': 'Subtopic Title 2',
            'current_subtopic_id': 2,
            'next_subtopic_dict': None,
            'prev_subtopic_dict': expected_prev_subtopic_dict,
        }
        self.assertDictContainsSubset(expected_dict, json_response)

    def test_cannot_get_with_unpublished_topic(self) -> None:
        topic_services.unpublish_topic(self.topic_id, self.admin_id)
        response = self.get_json(
            '%s/staging/%s/%s'
            % (feconf.SUBTOPIC_DATA_HANDLER, 'name', 'sub-url-frag-one'),
            expected_status_int=404,
        )
        self.assertIn('Could not find the resource', response['error'])

    def test_cannot_get_with_invalid_topic_name(self) -> None:
        response = self.get_json(
            '%s/staging/%s/%s'
            % (
                feconf.SUBTOPIC_DATA_HANDLER,
                'Invalid Name',
                'sub-url-frag-one',
            ),
            expected_status_int=400,
        )
        self.assertIn(
            '\nSchema validation for \'topic_url_fragment\' failed',
            response['error'],
        )

    def test_cannot_get_with_invalid_subtopic_id(self) -> None:
        response = self.get_json(
            '%s/staging/%s/%s'
            % (feconf.SUBTOPIC_DATA_HANDLER, 'name', 'sub-url-frag-zero'),
            expected_status_int=404,
        )
        self.assertIn('Could not find the resource', response['error'])

    def test_cannot_get_with_deleted_study_guide(self) -> None:
        study_guide_services.delete_study_guide(
            self.admin_id, self.topic_id_2, 1
        )
        subtopic_page_services.delete_subtopic_page(
            self.admin_id, self.topic_id_2, 1
        )
        response = self.get_json(
            '%s/staging/%s/%s'
            % (feconf.SUBTOPIC_DATA_HANDLER, 'nameone', 'sub-url-frag-onee'),
            expected_status_int=404,
        )
        self.assertIn('Could not find the resource', response['error'])
