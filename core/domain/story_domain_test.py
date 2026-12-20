# Copyright 2018 The Oppia Authors. All Rights Reserved.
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

"""Tests for story domain objects and methods defined on them."""

from __future__ import annotations

import datetime
import os

from core import feconf, utils
from core.constants import constants
from core.domain import (
    fs_services,
    story_domain,
    story_fetchers,
    story_services,
)
from core.tests import test_utils

from typing import Final


class StoryChangeTests(test_utils.GenericTestBase):
    def test_story_change_object_with_missing_cmd(self) -> None:
        with self.assertRaisesRegex(
            utils.ValidationError, 'Missing cmd key in change dict'
        ):
            story_domain.StoryChange({'invalid': 'data'})

    def test_story_change_object_with_invalid_cmd(self) -> None:
        with self.assertRaisesRegex(
            utils.ValidationError, 'Command invalid is not allowed'
        ):
            story_domain.StoryChange({'cmd': 'invalid'})

    def test_story_change_object_with_missing_attribute_in_cmd(self) -> None:
        with self.assertRaisesRegex(
            utils.ValidationError,
            (
                'The following required attributes are missing: '
                'new_value, old_value'
            ),
        ):
            story_domain.StoryChange(
                {
                    'cmd': 'update_story_property',
                    'property_name': 'title',
                }
            )

    def test_story_change_object_with_extra_attribute_in_cmd(self) -> None:
        with self.assertRaisesRegex(
            utils.ValidationError,
            ('The following extra attributes are present: invalid'),
        ):
            story_domain.StoryChange(
                {
                    'cmd': 'add_story_node',
                    'node_id': 'node_id',
                    'invalid': 'invalid',
                }
            )

    def test_story_change_object_with_invalid_story_property(self) -> None:
        with self.assertRaisesRegex(
            utils.ValidationError,
            (
                'Value for property_name in cmd update_story_property: '
                'invalid is not allowed'
            ),
        ):
            story_domain.StoryChange(
                {
                    'cmd': 'update_story_property',
                    'property_name': 'invalid',
                    'old_value': 'old_value',
                    'new_value': 'new_value',
                }
            )

    def test_story_change_object_with_invalid_story_node_property(self) -> None:
        with self.assertRaisesRegex(
            utils.ValidationError,
            (
                'Value for property_name in cmd update_story_node_property: '
                'invalid is not allowed'
            ),
        ):
            story_domain.StoryChange(
                {
                    'cmd': 'update_story_node_property',
                    'node_id': 'node_id',
                    'property_name': 'invalid',
                    'old_value': 'old_value',
                    'new_value': 'new_value',
                }
            )

    def test_story_change_object_with_invalid_story_contents_property(
        self,
    ) -> None:
        with self.assertRaisesRegex(
            utils.ValidationError,
            (
                'Value for property_name in cmd update_story_contents_property:'
                ' invalid is not allowed'
            ),
        ):
            story_domain.StoryChange(
                {
                    'cmd': 'update_story_contents_property',
                    'property_name': 'invalid',
                    'old_value': 'old_value',
                    'new_value': 'new_value',
                }
            )

    def test_story_change_object_with_add_story_node(self) -> None:
        story_change_object = story_domain.StoryChange(
            {'cmd': 'add_story_node', 'node_id': 'node_id', 'title': 'title'}
        )

        self.assertEqual(story_change_object.cmd, 'add_story_node')
        self.assertEqual(story_change_object.node_id, 'node_id')
        self.assertEqual(story_change_object.title, 'title')

    def test_story_change_object_with_delete_story_node(self) -> None:
        story_change_object = story_domain.StoryChange(
            {'cmd': 'delete_story_node', 'node_id': 'node_id'}
        )

        self.assertEqual(story_change_object.cmd, 'delete_story_node')
        self.assertEqual(story_change_object.node_id, 'node_id')

    def test_story_change_object_with_update_story_node_property(self) -> None:
        story_change_object = story_domain.StoryChange(
            {
                'cmd': 'update_story_node_property',
                'node_id': 'node_id',
                'property_name': 'title',
                'new_value': 'new_value',
                'old_value': 'old_value',
            }
        )

        self.assertEqual(story_change_object.cmd, 'update_story_node_property')
        self.assertEqual(story_change_object.node_id, 'node_id')
        self.assertEqual(story_change_object.property_name, 'title')
        self.assertEqual(story_change_object.new_value, 'new_value')
        self.assertEqual(story_change_object.old_value, 'old_value')

    def test_story_change_object_with_update_story_property(self) -> None:
        story_change_object = story_domain.StoryChange(
            {
                'cmd': 'update_story_property',
                'property_name': 'title',
                'new_value': 'new_value',
                'old_value': 'old_value',
            }
        )

        self.assertEqual(story_change_object.cmd, 'update_story_property')
        self.assertEqual(story_change_object.property_name, 'title')
        self.assertEqual(story_change_object.new_value, 'new_value')
        self.assertEqual(story_change_object.old_value, 'old_value')

    def test_story_change_object_with_update_story_contents_property(
        self,
    ) -> None:
        story_change_object = story_domain.StoryChange(
            {
                'cmd': 'update_story_contents_property',
                'property_name': 'initial_node_id',
                'new_value': 'new_value',
                'old_value': 'old_value',
            }
        )

        self.assertEqual(
            story_change_object.cmd, 'update_story_contents_property'
        )
        self.assertEqual(story_change_object.property_name, 'initial_node_id')
        self.assertEqual(story_change_object.new_value, 'new_value')
        self.assertEqual(story_change_object.old_value, 'old_value')

    def test_story_change_object_with_update_story_node_outline_status(
        self,
    ) -> None:
        story_change_object = story_domain.StoryChange(
            {
                'cmd': 'update_story_node_outline_status',
                'node_id': 'node_id',
                'old_value': 'old_value',
                'new_value': 'new_value',
            }
        )

        self.assertEqual(
            story_change_object.cmd, 'update_story_node_outline_status'
        )
        self.assertEqual(story_change_object.node_id, 'node_id')
        self.assertEqual(story_change_object.old_value, 'old_value')
        self.assertEqual(story_change_object.new_value, 'new_value')

    def test_story_change_object_with_create_new(self) -> None:
        story_change_object = story_domain.StoryChange(
            {
                'cmd': 'create_new',
                'title': 'title',
            }
        )

        self.assertEqual(story_change_object.cmd, 'create_new')
        self.assertEqual(story_change_object.title, 'title')

    def test_story_change_object_with_migrate_schema_to_latest_version(
        self,
    ) -> None:
        story_change_object = story_domain.StoryChange(
            {
                'cmd': 'migrate_schema_to_latest_version',
                'from_version': 'from_version',
                'to_version': 'to_version',
            }
        )

        self.assertEqual(
            story_change_object.cmd, 'migrate_schema_to_latest_version'
        )
        self.assertEqual(story_change_object.from_version, 'from_version')
        self.assertEqual(story_change_object.to_version, 'to_version')

    def test_to_dict(self) -> None:
        story_change_dict = {'cmd': 'create_new', 'title': 'title'}
        story_change_object = story_domain.StoryChange(story_change_dict)
        self.assertEqual(story_change_object.to_dict(), story_change_dict)


class StoryDomainUnitTests(test_utils.GenericTestBase):
    """Test the story domain object."""

    STORY_ID: Final = 'story_id'
    NODE_ID_1: Final = '%s1' % story_domain.NODE_ID_PREFIX
    NODE_ID_2: Final = 'node_2'
    SKILL_ID_1: Final = 'skill_id_1'
    SKILL_ID_2: Final = 'skill_id_2'
    EXP_ID: Final = 'exp_id'
    USER_ID: Final = 'user'
    USER_ID_1: Final = 'user1'

    def setUp(self) -> None:
        super().setUp()
        self.story_id = story_services.get_new_story_id()
        self.TOPIC_ID = utils.generate_random_string(12)
        self.story = self.save_new_story(
            self.story_id,
            self.USER_ID,
            self.TOPIC_ID,
            url_fragment='story-frag',
        )
        self.story.add_node(self.NODE_ID_1, 'Node title')
        self.story.add_node(self.NODE_ID_2, 'Node title 2')
        self.story.story_contents.nodes[0].exploration_id = 'exp 1'
        self.story.story_contents.nodes[1].exploration_id = 'exp 2'
        self.story.update_node_destination_node_ids(
            self.NODE_ID_1, [self.NODE_ID_2]
        )
        self.signup('user@example.com', 'user')
        self.signup('user1@example.com', 'user1')

    # Here we use MyPy ignore because the signature of this method
    # doesn't match with TestBase._assert_validation_error().
    def _assert_validation_error(self, expected_error_substring: str) -> None:  # type: ignore[override]
        """Checks that the story passes validation.

        Args:
            expected_error_substring: str. String that should be a substring
                of the expected error message.
        """
        with self.assertRaisesRegex(
            utils.ValidationError, expected_error_substring
        ):
            self.story.validate()

    def _assert_valid_story_id(
        self, expected_error_substring: str, story_id: str
    ) -> None:
        """Checks that the story id is valid.

        Args:
            expected_error_substring: str. String that should be a substring
                of the expected error message.
            story_id: str. The story ID to validate.
        """
        with self.assertRaisesRegex(
            utils.ValidationError, expected_error_substring
        ):
            story_domain.Story.require_valid_story_id(story_id)

    def test_serialize_and_deserialize_returns_unchanged_story(self) -> None:
        """Checks that serializing and then deserializing a default story
        works as intended by leaving the story unchanged.
        """
        topic_id = utils.generate_random_string(12)
        story = story_domain.Story.create_default_story(
            self.STORY_ID, 'Title', 'Description', topic_id, 'title'
        )
        self.assertEqual(
            story.to_dict(),
            story_domain.Story.deserialize(story.serialize()).to_dict(),
        )

    def test_valid_story_id(self) -> None:
        # TODO(#13059): Here we use MyPy ignore because after we fully type the
        # codebase we plan to get rid of the tests that intentionally test wrong
        # inputs that we can normally catch by typing.
        self._assert_valid_story_id('Story id should be a string', 10)  # type: ignore[arg-type]
        self._assert_valid_story_id('Invalid story id', 'abc')
        constants.STORY_ID_LENGTH = 3
        try:
            story_domain.Story.require_valid_story_id('abc')
        except utils.ValidationError:
            self.fail(
                'require_valid_story_id() raised ExceptionType unexpectedly!'
            )

    def _assert_valid_thumbnail_filename_for_story(
        self, expected_error_substring: str, thumbnail_filename: str
    ) -> None:
        """Checks that story passes validation for thumbnail filename."""
        with self.assertRaisesRegex(
            utils.ValidationError, expected_error_substring
        ):
            story_domain.Story.require_valid_thumbnail_filename(
                thumbnail_filename
            )

    def _assert_valid_thumbnail_filename_for_story_node(
        self, expected_error_substring: str, thumbnail_filename: str
    ) -> None:
        """Checks that story node passes validation for thumbnail filename."""
        with self.assertRaisesRegex(
            utils.ValidationError, expected_error_substring
        ):
            story_domain.StoryNode.require_valid_thumbnail_filename(
                thumbnail_filename
            )

    def test_thumbnail_filename_validation_for_story(self) -> None:
        # TODO(#13059): Here we use MyPy ignore because after we fully type the
        # codebase we plan to get rid of the tests that intentionally test wrong
        # inputs that we can normally catch by typing.
        self._assert_valid_thumbnail_filename_for_story(
            'Expected thumbnail filename to be a string, received 10',
            10,  # type: ignore[arg-type]
        )
        self._assert_valid_thumbnail_filename_for_story(
            'Thumbnail filename should not start with a dot.', '.name'
        )
        self._assert_valid_thumbnail_filename_for_story(
            'Thumbnail filename should not include slashes or '
            'consecutive dot characters.',
            'file/name',
        )
        self._assert_valid_thumbnail_filename_for_story(
            'Thumbnail filename should not include slashes or '
            'consecutive dot characters.',
            'file..name',
        )
        self._assert_valid_thumbnail_filename_for_story(
            'Thumbnail filename should include an extension.', 'name'
        )
        self._assert_valid_thumbnail_filename_for_story(
            'Expected a filename ending in svg, received name.jpg', 'name.jpg'
        )

    def test_thumbnail_filename_validation_for_story_node(self) -> None:
        # TODO(#13059): Here we use MyPy ignore because after we fully type the
        # codebase we plan to get rid of the tests that intentionally test wrong
        # inputs that we can normally catch by typing.
        self._assert_valid_thumbnail_filename_for_story_node(
            'Expected thumbnail filename to be a string, received 10',
            10,  # type: ignore[arg-type]
        )
        self._assert_valid_thumbnail_filename_for_story_node(
            'Thumbnail filename should not start with a dot.', '.name'
        )
        self._assert_valid_thumbnail_filename_for_story_node(
            'Thumbnail filename should not include slashes or '
            'consecutive dot characters.',
            'file/name',
        )
        self._assert_valid_thumbnail_filename_for_story_node(
            'Thumbnail filename should not include slashes or '
            'consecutive dot characters.',
            'file..name',
        )
        self._assert_valid_thumbnail_filename_for_story_node(
            'Thumbnail filename should include an extension.', 'name'
        )
        self._assert_valid_thumbnail_filename_for_story_node(
            'Expected a filename ending in svg, received name.jpg', 'name.jpg'
        )

    def test_story_node_thumbnail_size_in_bytes_validation(self) -> None:
        self.story.story_contents.nodes[0].thumbnail_filename = 'image.svg'
        self.story.story_contents.nodes[
            0
        ].thumbnail_bg_color = constants.ALLOWED_THUMBNAIL_BG_COLORS['chapter'][
            0
        ]
        self.story.story_contents.nodes[0].thumbnail_size_in_bytes = 0
        self._assert_validation_error(
            'Story node thumbnail size in bytes cannot be zero.'
        )

    def test_story_node_update_thumbnail_filename(self) -> None:
        # Test exception when thumbnail is not found on filesystem.
        with self.assertRaisesRegex(
            Exception,
            'The thumbnail img.svg for story node with id %s does not exist'
            ' in the filesystem.' % (self.story_id),
        ):
            self.story.update_node_thumbnail_filename(self.NODE_ID_1, 'img.svg')

        # Test successful update of thumbnail_filename when the thumbnail
        # is found in the filesystem.
        with open(
            os.path.join(feconf.TESTS_DATA_DIR, 'test_svg.svg'),
            'rb',
            encoding=None,
        ) as f:
            raw_image = f.read()
        fs = fs_services.GcsFileSystem(feconf.ENTITY_TYPE_STORY, self.story.id)
        fs.commit(
            '%s/new_image.svg' % (constants.ASSET_TYPE_THUMBNAIL),
            raw_image,
            mimetype='image/svg+xml',
        )

        self.story.update_node_thumbnail_filename(
            self.NODE_ID_1, 'new_image.svg'
        )
        node_index = self.story.story_contents.get_node_index(self.NODE_ID_1)
        self.assertEqual(
            self.story.story_contents.nodes[node_index].thumbnail_filename,
            'new_image.svg',
        )
        self.assertEqual(
            self.story.story_contents.nodes[node_index].thumbnail_size_in_bytes,
            len(raw_image),
        )

        with self.assertRaisesRegex(
            Exception, 'The node with id invalid_id is not part of this story.'
        ):
            self.story.update_node_thumbnail_filename(
                'invalid_id', 'invalid_thumbnail.svg'
            )

    # TODO(#13059): Here we use MyPy ignore because after we fully type the
    # codebase we plan to get rid of the tests that intentionally test wrong
    # inputs that we can normally catch by typing.
    def test_story_description_validation(self) -> None:
        self.story.description = 1  # type: ignore[assignment]
        self._assert_validation_error(
            'Expected description to be a string, received 1'
        )

        self.story.description = ''
        self._assert_validation_error(
            'Expected description field not to be empty'
        )

        self.story.description = 'a' * 1001
        self._assert_validation_error(
            'Expected description to be less than %d chars, received %s'
            % (1000, 1001)
        )

    def test_to_human_readable_dict(self) -> None:
        story_summary = story_fetchers.get_story_summary_by_id(self.story_id)
        expected_dict: story_domain.HumanReadableStorySummaryDict = {
            'id': self.story_id,
            'title': 'Title',
            'description': 'Description',
            'node_titles': [],
            'thumbnail_bg_color': None,
            'thumbnail_filename': None,
            'url_fragment': 'story-frag',
        }

        self.assertEqual(expected_dict, story_summary.to_human_readable_dict())

    def test_defaults(self) -> None:
        """Test the create_default_story and create_default_story_node
        method of class Story.
        """
        topic_id = utils.generate_random_string(12)
        story = story_domain.Story.create_default_story(
            self.STORY_ID,
            'Title',
            'Description',
            topic_id,
            'story-frag-default',
        )
        expected_story_dict: story_domain.StoryDict = {
            'id': self.STORY_ID,
            'title': 'Title',
            'thumbnail_filename': None,
            'thumbnail_bg_color': None,
            'thumbnail_size_in_bytes': None,
            'description': 'Description',
            'notes': feconf.DEFAULT_STORY_NOTES,
            'story_contents': {
                'nodes': [],
                'initial_node_id': None,
                'next_node_id': self.NODE_ID_1,
                'arcs': [],
            },
            'story_contents_schema_version': (
                feconf.CURRENT_STORY_CONTENTS_SCHEMA_VERSION
            ),
            'language_code': constants.DEFAULT_LANGUAGE_CODE,
            'corresponding_topic_id': topic_id,
            'version': 0,
            'url_fragment': 'story-frag-default',
            'meta_tag_content': '',
        }
        self.assertEqual(story.to_dict(), expected_story_dict)

    def test_to_dict_for_android(self) -> None:
        """Test that to_dict_for_android returns a dict without arcs."""
        topic_id = utils.generate_random_string(12)
        story = story_domain.Story.create_default_story(
            self.STORY_ID,
            'Title',
            'Description',
            topic_id,
            'story-frag-default',
        )
        expected_story_dict: story_domain.StoryDictForAndroid = {
            'id': self.STORY_ID,
            'title': 'Title',
            'thumbnail_filename': None,
            'thumbnail_bg_color': None,
            'thumbnail_size_in_bytes': None,
            'description': 'Description',
            'notes': feconf.DEFAULT_STORY_NOTES,
            'story_contents': {
                'nodes': [],
                'initial_node_id': None,
                'next_node_id': self.NODE_ID_1,
            },
            'story_contents_schema_version': (
                feconf.CURRENT_STORY_CONTENTS_SCHEMA_VERSION
            ),
            'language_code': constants.DEFAULT_LANGUAGE_CODE,
            'corresponding_topic_id': topic_id,
            'version': 0,
            'url_fragment': 'story-frag-default',
            'meta_tag_content': '',
        }
        self.assertEqual(story.to_dict_for_android(), expected_story_dict)
        # Verify arcs field is not present in the Android dict.
        self.assertNotIn('arcs', story.to_dict_for_android()['story_contents'])

    def test_get_acquired_skill_ids_for_node_ids(self) -> None:
        self.story.story_contents.nodes[0].acquired_skill_ids = ['skill_1']
        self.story.story_contents.nodes[1].acquired_skill_ids = ['skill_2']
        self.assertEqual(
            self.story.get_acquired_skill_ids_for_node_ids(
                [self.NODE_ID_1, self.NODE_ID_2]
            ),
            ['skill_1', 'skill_2'],
        )

    def test_get_acquired_skill_ids_for_node_ids_empty(self) -> None:
        self.story.story_contents.nodes[0].acquired_skill_ids = []
        self.story.story_contents.nodes[1].acquired_skill_ids = []
        self.assertEqual(
            self.story.get_acquired_skill_ids_for_node_ids(
                [self.NODE_ID_1, self.NODE_ID_2]
            ),
            [],
        )

    def test_get_acquired_skill_ids_for_node_ids_multi_skills(self) -> None:
        # Test cases when there are multiple acquired skill ids linked to
        # one node.
        self.story.story_contents.nodes[0].acquired_skill_ids = [
            'skill_1',
            'skill_2',
        ]
        self.story.story_contents.nodes[1].acquired_skill_ids = ['skill_3']
        self.assertEqual(
            self.story.get_acquired_skill_ids_for_node_ids(
                [self.NODE_ID_1, self.NODE_ID_2]
            ),
            ['skill_1', 'skill_2', 'skill_3'],
        )

    def test_get_acquired_skill_ids_for_node_ids_overlapping_skills(
        self,
    ) -> None:
        # Test cases when there are and multiple nodes have overlapping
        # skill ids.
        self.story.story_contents.nodes[0].acquired_skill_ids = [
            'skill_1',
            'skill_2',
        ]
        self.story.story_contents.nodes[1].acquired_skill_ids = ['skill_1']
        self.assertEqual(
            self.story.get_acquired_skill_ids_for_node_ids(
                [self.NODE_ID_1, self.NODE_ID_2]
            ),
            ['skill_1', 'skill_2'],
        )

    def test_get_acquired_skill_ids_with_empty_node_ids_ids_is_empty_list(
        self,
    ) -> None:
        self.story.story_contents.nodes[0].acquired_skill_ids = [
            'skill_1',
            'skill_2',
        ]
        self.story.story_contents.nodes[1].acquired_skill_ids = ['skill_1']
        self.assertEqual(self.story.get_acquired_skill_ids_for_node_ids([]), [])

    # TODO(#13059): Here we use MyPy ignore because after we fully type the
    # codebase we plan to get rid of the tests that intentionally test wrong
    # inputs that we can normally catch by typing.
    def test_title_validation(self) -> None:
        self.story.title = 1  # type: ignore[assignment]
        self._assert_validation_error('Title should be a string')
        self.story.title = (
            'abcdefghijklmnopqrstuvwxyzabcdefghijklmnopqrstuvwxyz'
        )
        self._assert_validation_error(
            'Story title should be less than 39 chars'
        )

    # TODO(#13059): Here we use MyPy ignore because after we fully type the
    # codebase we plan to get rid of the tests that intentionally test wrong
    # inputs that we can normally catch by typing.
    def test_thumbnail_filename_validation(self) -> None:
        self.story.thumbnail_filename = []  # type: ignore[assignment]
        self._assert_validation_error(
            'Expected thumbnail filename to be a string, received'
        )

    def test_thumbnail_bg_validation(self) -> None:
        self.story.thumbnail_bg_color = '#FFFFFF'
        self._assert_validation_error(
            'Story thumbnail background color #FFFFFF is not supported.'
        )

    def test_thumbnail_filename_or_thumbnail_bg_color_is_none(self) -> None:
        self.story.thumbnail_bg_color = '#F8BF74'
        self.story.thumbnail_filename = None
        self._assert_validation_error('Story thumbnail image is not provided.')
        self.story.thumbnail_bg_color = None
        self.story.thumbnail_filename = 'test.svg'
        self._assert_validation_error(
            'Story thumbnail background color is not specified.'
        )

    def test_update_thumbnail_filename(self) -> None:
        self.assertEqual(self.story.thumbnail_filename, None)
        # Test exception when thumbnail is not found on filesystem.
        with self.assertRaisesRegex(
            Exception,
            'The thumbnail img.svg for story with id %s does not exist'
            ' in the filesystem.' % (self.story_id),
        ):
            self.story.update_thumbnail_filename('img.svg')

        # Save the dummy image to the filesystem to be used as thumbnail.
        with open(
            os.path.join(feconf.TESTS_DATA_DIR, 'test_svg.svg'),
            'rb',
            encoding=None,
        ) as f:
            raw_image = f.read()
        fs = fs_services.GcsFileSystem(feconf.ENTITY_TYPE_STORY, self.story.id)
        fs.commit(
            '%s/img.svg' % (constants.ASSET_TYPE_THUMBNAIL),
            raw_image,
            mimetype='image/svg+xml',
        )

        # Test successful update of thumbnail present in the filesystem.
        self.story.update_thumbnail_filename('img.svg')
        self.assertEqual(self.story.thumbnail_filename, 'img.svg')
        self.assertEqual(self.story.thumbnail_size_in_bytes, len(raw_image))

    # TODO(#13059): Here we use MyPy ignore because after we fully type the
    # codebase we plan to get rid of the tests that intentionally test wrong
    # inputs that we can normally catch by typing.
    def test_notes_validation(self) -> None:
        self.story.notes = 1  # type: ignore[assignment]
        self._assert_validation_error(
            'Expected notes to be a string, received 1'
        )

    # TODO(#13059): Here we use MyPy ignore because after we fully type the
    # codebase we plan to get rid of the tests that intentionally test wrong
    # inputs that we can normally catch by typing.
    def test_language_code_validation(self) -> None:
        self.story.language_code = 0  # type: ignore[assignment]
        self._assert_validation_error(
            'Expected language code to be a string, received 0'
        )

        self.story.language_code = 'xz'
        self._assert_validation_error('Invalid language code')

    # TODO(#13059): Here we use MyPy ignore because after we fully type the
    # codebase we plan to get rid of the tests that intentionally test wrong
    # inputs that we can normally catch by typing.
    def test_schema_version_validation(self) -> None:
        self.story.story_contents_schema_version = 'schema_version'  # type: ignore[assignment]
        self._assert_validation_error(
            'Expected story contents schema version to be an integer, received '
            'schema_version'
        )

        self.story.story_contents_schema_version = 100
        self._assert_validation_error(
            'Expected story contents schema version to be %s, received %s'
            % (
                feconf.CURRENT_STORY_CONTENTS_SCHEMA_VERSION,
                self.story.story_contents_schema_version,
            )
        )

    def test_corresponding_topic_id_validation(self) -> None:
        # Generating valid topic id of type str.
        valid_topic_id = utils.generate_random_string(12)
        self.assertIsInstance(valid_topic_id, str)
        self.story.corresponding_topic_id = valid_topic_id
        self.story.validate()

        # TODO(#13059): Here we use MyPy ignore because after we fully type the
        # codebase we plan to get rid of the tests that intentionally test wrong
        # inputs that we can normally catch by typing.
        # Setting invalid topic id type.
        invalid_topic_id = 123
        self.story.corresponding_topic_id = invalid_topic_id  # type: ignore[assignment]
        self._assert_validation_error(
            'Expected corresponding_topic_id should be a string, received: %s'
            % (invalid_topic_id)
        )

    def test_add_node_validation(self) -> None:
        with self.assertRaisesRegex(
            Exception,
            'The node id node_4 does not match the expected '
            'next node id for the story',
        ):
            self.story.add_node('node_4', 'Title 4')

    def test_delete_node_with_two_nodes_must_in_order(self) -> None:
        self.assertEqual(len(self.story.story_contents.nodes), 2)
        with self.assertRaisesRegex(
            ValueError,
            'The node with id %s is the starting node for the story, '
            'change the starting node before deleting it.' % self.NODE_ID_1,
        ):
            self.story.delete_node(self.NODE_ID_1)
        self.story.delete_node(self.NODE_ID_2)
        self.assertEqual(self.story.story_contents.nodes[0].id, 'node_1')
        self.story.delete_node(self.NODE_ID_1)
        self.assertIsNone(self.story.story_contents.initial_node_id)

    def test_delete_node_with_three_nodes_must_in_order(self) -> None:
        self.story.add_node('node_3', 'Node title 3')
        self.story.story_contents.nodes[0].exploration_id = 'exp 3'
        self.story.update_node_destination_node_ids(self.NODE_ID_2, ['node_3'])
        self.story.delete_node(self.NODE_ID_2)
        self.assertEqual(
            self.story.story_contents.nodes[0].destination_node_ids, ['node_3']
        )

    def test_get_number_from_node_id(self) -> None:
        self.assertEqual(
            story_domain.StoryNode.get_number_from_node_id('node_10'), 10
        )

    # TODO(#13059): Here we use MyPy ignore because after we fully type the
    # codebase we plan to get rid of the tests that intentionally test wrong
    # inputs that we can normally catch by typing.
    def test_node_outline_finalized_validation(self) -> None:
        self.story.story_contents.nodes[0].outline_is_finalized = 'abs'  # type: ignore[assignment]
        self._assert_validation_error(
            'Expected outline_is_finalized to be a boolean'
        )
        self.story.update_node_outline('node_1', 'new outline')
        self.assertEqual(
            self.story.story_contents.nodes[0].outline, 'new outline'
        )

    # TODO(#13059): Here we use MyPy ignore because after we fully type the
    # codebase we plan to get rid of the tests that intentionally test wrong
    # inputs that we can normally catch by typing.
    def test_node_title_validation(self) -> None:
        self.story.story_contents.nodes[0].title = 1  # type: ignore[assignment]
        self._assert_validation_error(
            'Expected title to be a string, received 1'
        )

        self.story.story_contents.nodes[
            0
        ].title = 'abcdefghijklmnopqrstuvwxyzabcdefghijklmnopqrstuvwxyz'
        self._assert_validation_error(
            'Chapter title should be less than 36 chars'
        )

    # TODO(#13059): Here we use MyPy ignore because after we fully type the
    # codebase we plan to get rid of the tests that intentionally test wrong
    # inputs that we can normally catch by typing.
    def test_node_description_validation(self) -> None:
        self.story.story_contents.nodes[0].description = 1  # type: ignore[assignment]
        self._assert_validation_error(
            'Expected description to be a string, received 1'
        )

        self.story.story_contents.nodes[0].description = (
            'Lorem ipsum dolor sit amet, consectetuer '
            'adipiscing elit. Aenean commodo ligula eget dolor. Aenean massa. '
            'Dum sociis natoque penatibus et magnis dis parturient montes, '
            'nascetur ridiculus mus. Donec quam felis, ultricies nec, '
            'pellentesque eu,'
        )
        self._assert_validation_error(
            'Chapter description should be less than 152 chars'
        )

        self.story.update_node_description('node_1', 'new description')
        self.assertEqual(
            self.story.story_contents.nodes[0].description, 'new description'
        )

        self.story.update_node_title('node_1', 'new title')
        self.assertEqual(self.story.story_contents.nodes[0].title, 'new title')

    def test_story_node_update_status(self) -> None:
        self.story.story_contents.nodes[0].status = 'Draft'
        self.story.update_node_status('node_1', 'Published')
        self.assertEqual(self.story.story_contents.nodes[0].status, 'Published')

    def test_story_node_update_planned_publication_date(self) -> None:
        self.story.story_contents.nodes[0].planned_publication_date = None
        current_time = datetime.datetime.now(datetime.timezone.utc)
        current_time_msecs = utils.get_time_in_millisecs(current_time)
        self.story.update_node_planned_publication_date(
            'node_1', current_time_msecs
        )
        self.assertEqual(
            self.story.story_contents.nodes[0].planned_publication_date,
            current_time,
        )

    def test_story_node_update_last_modified(self) -> None:
        self.story.story_contents.nodes[0].last_modified = None
        current_time = datetime.datetime.now(datetime.timezone.utc)
        current_time_msecs = utils.get_time_in_millisecs(current_time)
        self.story.update_node_last_modified('node_1', current_time_msecs)
        self.assertEqual(
            self.story.story_contents.nodes[0].last_modified, current_time
        )

    def test_story_node_update_first_publication_date(self) -> None:
        self.story.story_contents.nodes[0].first_publication_date = None
        current_time = datetime.datetime.now(datetime.timezone.utc)
        current_time_msecs = utils.get_time_in_millisecs(current_time)
        self.story.update_node_first_publication_date(
            'node_1', current_time_msecs
        )
        self.assertEqual(
            self.story.story_contents.nodes[0].first_publication_date,
            current_time,
        )

    def test_story_node_update_unpublishing_reason(self) -> None:
        self.story.story_contents.nodes[0].unpublishing_reason = None
        self.story.update_node_unpublishing_reason('node_1', 'BAD CONTENT')
        self.assertEqual(
            self.story.story_contents.nodes[0].unpublishing_reason,
            'BAD CONTENT',
        )

    def test_node_thumbnail_bg_validation(self) -> None:
        self.story.story_contents.nodes[0].thumbnail_bg_color = '#FFFFFF'
        self._assert_validation_error(
            'Chapter thumbnail background color #FFFFFF is not supported.'
        )

    def test_node_thumbnail_filename_or_thumbnail_bg_color_is_none(
        self,
    ) -> None:
        self.story.story_contents.nodes[0].thumbnail_bg_color = '#F8BF74'
        self.story.story_contents.nodes[0].thumbnail_filename = None
        self._assert_validation_error(
            'Chapter thumbnail image is not provided.'
        )
        self.story.story_contents.nodes[0].thumbnail_bg_color = None
        self.story.story_contents.nodes[0].thumbnail_filename = 'test.svg'
        self._assert_validation_error(
            'Chapter thumbnail background color is not specified.'
        )

    def test_node_status_validation(self) -> None:
        self.story.story_contents.nodes[0].status = 'Complete'
        self._assert_validation_error('Chapter status cannot be Complete')

    def test_node_unpublishing_reason_validation(self) -> None:
        self.story.story_contents.nodes[0].unpublishing_reason = 'Outdated'
        self._assert_validation_error(
            'Chapter unpublishing reason cannot be Outdated'
        )

    def test_nodes_validation(self) -> None:
        self.story.story_contents.initial_node_id = 'node_10'
        self._assert_validation_error('Expected starting node to exist')
        self.story.story_contents.initial_node_id = 'node_id_1'
        self._assert_validation_error('Invalid node_id: node_id_1')
        self.story.story_contents.initial_node_id = 'node_abc'
        self._assert_validation_error('Invalid node_id: node_abc')
        self.story.update_initial_node('node_1')

        self.story.story_contents.initial_node_id = 'node_1'

        # TODO(#13059): Here we use MyPy ignore because after we fully type the
        # codebase we plan to get rid of the tests that intentionally test wrong
        # inputs that we can normally catch by typing.
        self.story.story_contents.nodes = {}  # type: ignore[assignment]
        self._assert_validation_error(
            'Expected nodes field to be a list, received {}'
        )

        # TODO(#13059): Here we use MyPy ignore because after we fully type the
        # codebase we plan to get rid of the tests that intentionally test wrong
        # inputs that we can normally catch by typing.
        self.story.story_contents.nodes = ['node_1']  # type: ignore[list-item]
        self._assert_validation_error(
            'Expected each node to be a StoryNode object, received node_1'
        )

        self.story.story_contents.nodes = [
            story_domain.StoryNode.from_dict(
                {
                    'id': 'node_1',
                    'thumbnail_filename': None,
                    'thumbnail_bg_color': None,
                    'thumbnail_size_in_bytes': None,
                    'title': 'Title 1',
                    'description': 'Description 1',
                    'destination_node_ids': [self.NODE_ID_2],
                    'prerequisite_skill_ids': [],
                    'acquired_skill_ids': [],
                    'outline': 'Outline',
                    'outline_is_finalized': False,
                    'exploration_id': 'exploration_id',
                    'status': None,
                    'planned_publication_date_msecs': None,
                    'last_modified_msecs': None,
                    'first_publication_date_msecs': None,
                    'unpublishing_reason': 'BAD_CONTENT',
                }
            )
        ]
        self._assert_validation_error('Expected all destination nodes to exist')
        # The following line is to remove the 'Expected all destination nodes to
        # exist' error for the remaining tests.
        self.story.story_contents.nodes.append(
            story_domain.StoryNode.create_default_story_node(
                self.NODE_ID_2, 'Title 2'
            )
        )
        self.story.story_contents.nodes[0].acquired_skill_ids = [
            'skill_id',
            'skill_id',
            'skill_id_1',
        ]
        self._assert_validation_error(
            'Expected all acquired skills to be distinct.'
        )

        # TODO(#13059): Here we use MyPy ignore because after we fully type the
        # codebase we plan to get rid of the tests that intentionally test wrong
        # inputs that we can normally catch by typing.
        self.story.story_contents.nodes[0].acquired_skill_ids = [1]  # type: ignore[list-item]
        self._assert_validation_error(
            'Expected each acquired skill id to be a string, received 1'
        )

        # TODO(#13059): Here we use MyPy ignore because after we fully type the
        # codebase we plan to get rid of the tests that intentionally test wrong
        # inputs that we can normally catch by typing.
        self.story.story_contents.nodes[0].acquired_skill_ids = 1  # type: ignore[assignment]
        self._assert_validation_error(
            'Expected acquired skill ids to be a list, received 1'
        )
        self.story.story_contents.nodes[0].acquired_skill_ids = ['3']
        self.assertEqual(
            self.story.story_contents.nodes[0].acquired_skill_ids, ['3']
        )
        self.story.update_node_acquired_skill_ids('node_1', ['3', '4'])
        self.assertEqual(
            self.story.story_contents.nodes[0].acquired_skill_ids, ['3', '4']
        )

        self.story.story_contents.nodes[0].prerequisite_skill_ids = [
            'skill_id',
            'skill_id',
            'skill_id_1',
        ]
        self._assert_validation_error(
            'Expected all prerequisite skills to be distinct.'
        )

        # TODO(#13059): Here we use MyPy ignore because after we fully type the
        # codebase we plan to get rid of the tests that intentionally test wrong
        # inputs that we can normally catch by typing.
        self.story.story_contents.nodes[0].prerequisite_skill_ids = [1]  # type: ignore[list-item]
        self._assert_validation_error(
            'Expected each prerequisite skill id to be a string, received 1'
        )

        # TODO(#13059): Here we use MyPy ignore because after we fully type the
        # codebase we plan to get rid of the tests that intentionally test wrong
        # inputs that we can normally catch by typing.
        self.story.story_contents.nodes[0].prerequisite_skill_ids = 1  # type: ignore[assignment]
        self._assert_validation_error(
            'Expected prerequisite skill ids to be a list, received 1'
        )
        self.story.story_contents.nodes[0].prerequisite_skill_ids = ['1']
        self.story.update_node_prerequisite_skill_ids('node_1', ['1', '2'])
        self.assertEqual(
            self.story.story_contents.nodes[0].prerequisite_skill_ids,
            ['1', '2'],
        )
        self.story.mark_node_outline_as_finalized('node_1')
        self.assertTrue(self.story.story_contents.nodes[0].outline_is_finalized)
        self.story.mark_node_outline_as_unfinalized('node_1')
        self.assertFalse(
            self.story.story_contents.nodes[0].outline_is_finalized
        )
        self.story.update_node_thumbnail_bg_color('node_1', 'Red')
        self.assertEqual(
            self.story.story_contents.nodes[0].thumbnail_bg_color, 'Red'
        )
        self.story.update_node_thumbnail_bg_color('node_1', '#F8BF74')

        # TODO(#13059): Here we use MyPy ignore because after we fully type the
        # codebase we plan to get rid of the tests that intentionally test wrong
        # inputs that we can normally catch by typing.
        self.story.story_contents.nodes[0].thumbnail_filename = []  # type: ignore[assignment]
        self._assert_validation_error(
            'Expected thumbnail filename to be a string, received'
        )
        self.story.story_contents.nodes[0].thumbnail_filename = 'test.svg'

        # TODO(#13059): Here we use MyPy ignore because after we fully type the
        # codebase we plan to get rid of the tests that intentionally test wrong
        # inputs that we can normally catch by typing.
        self.story.story_contents.nodes[0].status = 2  # type: ignore[assignment]
        self._assert_validation_error(
            'Expected status to be a string, received 2'
        )
        self.story.story_contents.nodes[0].status = 'Draft'

        # TODO(#13059): Here we use MyPy ignore because after we fully type the
        # codebase we plan to get rid of the tests that intentionally test wrong
        # inputs that we can normally catch by typing.
        self.story.story_contents.nodes[0].planned_publication_date = '10 July'  # type: ignore[assignment]
        self._assert_validation_error(
            'Expected planned publication date to be a datetime, received '
            '10 July'
        )
        self.story.story_contents.nodes[
            0
        ].planned_publication_date = datetime.datetime.now()

        # TODO(#13059): Here we use MyPy ignore because after we fully type the
        # codebase we plan to get rid of the tests that intentionally test wrong
        # inputs that we can normally catch by typing.
        self.story.story_contents.nodes[0].last_modified = 1  # type: ignore[assignment]
        self._assert_validation_error(
            'Expected last modified to be a datetime, received 1'
        )
        self.story.story_contents.nodes[
            0
        ].last_modified = datetime.datetime.now()

        # TODO(#13059): Here we use MyPy ignore because after we fully type the
        # codebase we plan to get rid of the tests that intentionally test wrong
        # inputs that we can normally catch by typing.
        self.story.story_contents.nodes[0].first_publication_date = 1  # type: ignore[assignment]
        self._assert_validation_error(
            'Expected first publication date to be a datetime, received 1'
        )
        self.story.story_contents.nodes[0].first_publication_date = None

    def test_node_is_upcoming(self) -> None:
        self.story.story_contents.nodes[
            0
        ].status = constants.STORY_NODE_STATUS_DRAFT
        self.story.story_contents.nodes[
            0
        ].planned_publication_date = datetime.datetime(2023, 1, 1)
        self.story.story_contents.nodes[
            1
        ].status = constants.STORY_NODE_STATUS_READY_TO_PUBLISH
        self.story.story_contents.nodes[
            1
        ].planned_publication_date = datetime.datetime(2022, 12, 29)

        def _mock_get_current_time_in_millisecs() -> int:
            return 1672483686000

        with self.swap(
            utils,
            'get_current_time_in_millisecs',
            _mock_get_current_time_in_millisecs,
        ):
            self.assertEqual(
                self.story.story_contents.nodes[0].is_node_upcoming(), True
            )
            self.assertEqual(
                self.story.story_contents.nodes[1].is_node_upcoming(), False
            )

    def test_node_is_behind_schedule(self) -> None:
        self.story.story_contents.nodes[
            0
        ].status = constants.STORY_NODE_STATUS_DRAFT
        self.story.story_contents.nodes[
            0
        ].planned_publication_date = datetime.datetime(2023, 1, 1)
        self.story.story_contents.nodes[
            1
        ].status = constants.STORY_NODE_STATUS_READY_TO_PUBLISH
        self.story.story_contents.nodes[
            1
        ].planned_publication_date = datetime.datetime(2022, 12, 29)

        def _mock_get_current_time_in_millisecs() -> int:
            return 1672483686000

        with self.swap(
            utils,
            'get_current_time_in_millisecs',
            _mock_get_current_time_in_millisecs,
        ):
            self.assertEqual(
                self.story.story_contents.nodes[0].is_node_behind_schedule(),
                False,
            )
            self.assertEqual(
                self.story.story_contents.nodes[1].is_node_behind_schedule(),
                True,
            )

    def test_validate_non_string_unpublishing_reason(self) -> None:
        # TODO(#13059): Here we use MyPy ignore because after we fully type the
        # codebase we plan to get rid of the tests that intentionally test wrong
        # inputs that we can normally catch by typing.
        self.story.story_contents.nodes[0].unpublishing_reason = 1  # type: ignore[assignment]
        self._assert_validation_error(
            'Expected unpublishing reason to be string, received 1'
        )

    def test_acquired_prerequisite_skill_intersection_validation(self) -> None:
        self.story.story_contents.nodes[0].prerequisite_skill_ids = [
            'skill_id',
            'skill_id_1',
        ]
        self.story.story_contents.nodes[0].acquired_skill_ids = [
            'skill_id',
            'skill_id_2',
        ]
        self._assert_validation_error(
            'Expected prerequisite skill ids and acquired skill ids '
            'to be mutually exclusive.'
        )

    def test_get_ordered_nodes_when_nodes_exist(self) -> None:
        self.story.story_contents.next_node_id = 'node_4'
        node_1: story_domain.StoryNodeDict = {
            'id': 'node_1',
            'thumbnail_filename': 'image1.svg',
            'thumbnail_bg_color': constants.ALLOWED_THUMBNAIL_BG_COLORS[
                'chapter'
            ][0],
            'thumbnail_size_in_bytes': 21131,
            'title': 'Title 1',
            'description': 'Description 1',
            'destination_node_ids': ['node_3'],
            'acquired_skill_ids': [],
            'prerequisite_skill_ids': [],
            'outline': '',
            'outline_is_finalized': False,
            'exploration_id': None,
            'status': 'Draft',
            'planned_publication_date_msecs': 100,
            'last_modified_msecs': 100,
            'first_publication_date_msecs': None,
            'unpublishing_reason': None,
        }
        node_2: story_domain.StoryNodeDict = {
            'id': 'node_2',
            'thumbnail_filename': 'image2.svg',
            'thumbnail_bg_color': constants.ALLOWED_THUMBNAIL_BG_COLORS[
                'chapter'
            ][0],
            'thumbnail_size_in_bytes': 21131,
            'title': 'Title 2',
            'description': 'Description 2',
            'destination_node_ids': ['node_1'],
            'acquired_skill_ids': [],
            'prerequisite_skill_ids': [],
            'outline': '',
            'outline_is_finalized': False,
            'exploration_id': None,
            'status': 'Draft',
            'planned_publication_date_msecs': 100,
            'last_modified_msecs': 100,
            'first_publication_date_msecs': None,
            'unpublishing_reason': None,
        }
        node_3: story_domain.StoryNodeDict = {
            'id': 'node_3',
            'thumbnail_filename': 'image3.svg',
            'thumbnail_bg_color': constants.ALLOWED_THUMBNAIL_BG_COLORS[
                'chapter'
            ][0],
            'thumbnail_size_in_bytes': 21131,
            'title': 'Title 3',
            'description': 'Description 3',
            'destination_node_ids': [],
            'acquired_skill_ids': [],
            'prerequisite_skill_ids': [],
            'outline': '',
            'outline_is_finalized': False,
            'exploration_id': None,
            'status': 'Draft',
            'planned_publication_date_msecs': 100,
            'last_modified_msecs': 100,
            'first_publication_date_msecs': None,
            'unpublishing_reason': None,
        }
        self.story.story_contents.initial_node_id = 'node_2'
        self.story.story_contents.nodes = [
            story_domain.StoryNode.from_dict(node_1),
            story_domain.StoryNode.from_dict(node_2),
            story_domain.StoryNode.from_dict(node_3),
        ]
        expected_list = [
            story_domain.StoryNode.from_dict(node_2),
            story_domain.StoryNode.from_dict(node_1),
            story_domain.StoryNode.from_dict(node_3),
        ]

        calculated_list = self.story.story_contents.get_ordered_nodes()
        self.assertEqual(calculated_list[0].id, expected_list[0].id)
        self.assertEqual(calculated_list[1].id, expected_list[1].id)
        self.assertEqual(calculated_list[2].id, expected_list[2].id)

    def test_get_ordered_nodes_when_no_nodes_exist(self) -> None:
        self.story.story_contents.nodes = []
        calculated_list = self.story.story_contents.get_ordered_nodes()
        self.assertEqual(calculated_list, [])

    def test_update_node_exploration_id_changes_node_exploration_id(
        self,
    ) -> None:
        self.story.story_contents.next_node_id = 'node_3'
        node_1: story_domain.StoryNodeDict = {
            'id': 'node_1',
            'thumbnail_filename': 'image.svg',
            'thumbnail_bg_color': constants.ALLOWED_THUMBNAIL_BG_COLORS[
                'chapter'
            ][0],
            'thumbnail_size_in_bytes': 21131,
            'title': 'Title 1',
            'description': 'Description 1',
            'destination_node_ids': ['node_3'],
            'acquired_skill_ids': [],
            'prerequisite_skill_ids': [],
            'outline': '',
            'outline_is_finalized': False,
            'exploration_id': 'exp_1',
            'status': 'Published',
            'planned_publication_date_msecs': 100,
            'last_modified_msecs': 100,
            'first_publication_date_msecs': 100,
            'unpublishing_reason': None,
        }
        node_2: story_domain.StoryNodeDict = {
            'id': 'node_2',
            'thumbnail_filename': 'image.svg',
            'thumbnail_bg_color': constants.ALLOWED_THUMBNAIL_BG_COLORS[
                'chapter'
            ][0],
            'thumbnail_size_in_bytes': 21131,
            'title': 'Title 2',
            'description': 'Description 2',
            'destination_node_ids': ['node_1'],
            'acquired_skill_ids': [],
            'prerequisite_skill_ids': [],
            'outline': '',
            'outline_is_finalized': False,
            'exploration_id': 'exp_2',
            'status': 'Published',
            'planned_publication_date_msecs': 100,
            'last_modified_msecs': 100,
            'first_publication_date_msecs': 100,
            'unpublishing_reason': None,
        }
        self.story.story_contents.initial_node_id = 'node_2'
        self.story.story_contents.nodes = [
            story_domain.StoryNode.from_dict(node_1),
            story_domain.StoryNode.from_dict(node_2),
        ]

        self.story.update_node_exploration_id('node_1', 'exp_3')

        self.assertEqual(
            self.story.story_contents.get_all_linked_exp_ids(),
            ['exp_3', 'exp_2'],
        )

    def test_update_node_exploration_id_with_same_exploration_id_does_nothing(
        self,
    ) -> None:
        self.story.story_contents.next_node_id = 'node_3'
        node_1: story_domain.StoryNodeDict = {
            'id': 'node_1',
            'thumbnail_filename': 'image.svg',
            'thumbnail_bg_color': constants.ALLOWED_THUMBNAIL_BG_COLORS[
                'chapter'
            ][0],
            'thumbnail_size_in_bytes': 21131,
            'title': 'Title 1',
            'description': 'Description 1',
            'destination_node_ids': ['node_3'],
            'acquired_skill_ids': [],
            'prerequisite_skill_ids': [],
            'outline': '',
            'outline_is_finalized': False,
            'exploration_id': 'exp_1',
            'status': 'Published',
            'planned_publication_date_msecs': 100,
            'last_modified_msecs': 100,
            'first_publication_date_msecs': 100,
            'unpublishing_reason': None,
        }
        node_2: story_domain.StoryNodeDict = {
            'id': 'node_2',
            'thumbnail_filename': 'image.svg',
            'thumbnail_bg_color': constants.ALLOWED_THUMBNAIL_BG_COLORS[
                'chapter'
            ][0],
            'thumbnail_size_in_bytes': 21131,
            'title': 'Title 2',
            'description': 'Description 2',
            'destination_node_ids': ['node_1'],
            'acquired_skill_ids': [],
            'prerequisite_skill_ids': [],
            'outline': '',
            'outline_is_finalized': False,
            'exploration_id': 'exp_2',
            'status': 'Published',
            'planned_publication_date_msecs': 100,
            'last_modified_msecs': 100,
            'first_publication_date_msecs': 100,
            'unpublishing_reason': None,
        }
        self.story.story_contents.initial_node_id = 'node_2'
        self.story.story_contents.nodes = [
            story_domain.StoryNode.from_dict(node_1),
            story_domain.StoryNode.from_dict(node_2),
        ]

        self.story.update_node_exploration_id('node_1', 'exp_1')

        self.assertEqual(
            self.story.story_contents.get_all_linked_exp_ids(),
            ['exp_1', 'exp_2'],
        )

    def test_update_node_exploration_id_raises_error_when_introducing_duplicate_exploration_id(  # pylint: disable=line-too-long
        self,
    ) -> None:
        self.story.story_contents.next_node_id = 'node_3'
        node_1: story_domain.StoryNodeDict = {
            'id': 'node_1',
            'thumbnail_filename': 'image.svg',
            'thumbnail_bg_color': constants.ALLOWED_THUMBNAIL_BG_COLORS[
                'chapter'
            ][0],
            'thumbnail_size_in_bytes': 21131,
            'title': 'Title 1',
            'description': 'Description 1',
            'destination_node_ids': ['node_3'],
            'acquired_skill_ids': [],
            'prerequisite_skill_ids': [],
            'outline': '',
            'outline_is_finalized': False,
            'exploration_id': 'exp_1',
            'status': 'Published',
            'planned_publication_date_msecs': 100,
            'last_modified_msecs': 100,
            'first_publication_date_msecs': 100,
            'unpublishing_reason': None,
        }
        node_2: story_domain.StoryNodeDict = {
            'id': 'node_2',
            'thumbnail_filename': 'image.svg',
            'thumbnail_bg_color': constants.ALLOWED_THUMBNAIL_BG_COLORS[
                'chapter'
            ][0],
            'thumbnail_size_in_bytes': 21131,
            'title': 'Title 2',
            'description': 'Description 2',
            'destination_node_ids': ['node_1'],
            'acquired_skill_ids': [],
            'prerequisite_skill_ids': [],
            'outline': '',
            'outline_is_finalized': False,
            'exploration_id': 'exp_2',
            'status': 'Published',
            'planned_publication_date_msecs': 100,
            'last_modified_msecs': 100,
            'first_publication_date_msecs': 100,
            'unpublishing_reason': None,
        }
        self.story.story_contents.initial_node_id = 'node_2'
        self.story.story_contents.nodes = [
            story_domain.StoryNode.from_dict(node_1),
            story_domain.StoryNode.from_dict(node_2),
        ]

        with self.assertRaisesRegex(
            ValueError, 'A node with exploration id exp_2 already exists.'
        ):
            self.story.update_node_exploration_id('node_1', 'exp_2')

    def test_get_all_linked_exp_ids_lists_each_exp_id_linked_to_each_story_node(
        self,
    ) -> None:
        self.story.story_contents.next_node_id = 'node_3'
        node_1: story_domain.StoryNodeDict = {
            'id': 'node_1',
            'thumbnail_filename': 'image.svg',
            'thumbnail_bg_color': constants.ALLOWED_THUMBNAIL_BG_COLORS[
                'chapter'
            ][0],
            'thumbnail_size_in_bytes': 21131,
            'title': 'Title 1',
            'description': 'Description 1',
            'destination_node_ids': ['node_3'],
            'acquired_skill_ids': [],
            'prerequisite_skill_ids': [],
            'outline': '',
            'outline_is_finalized': False,
            'exploration_id': 'exp_1',
            'status': 'Published',
            'planned_publication_date_msecs': 100,
            'last_modified_msecs': 100,
            'first_publication_date_msecs': 100,
            'unpublishing_reason': None,
        }
        node_2: story_domain.StoryNodeDict = {
            'id': 'node_2',
            'thumbnail_filename': 'image.svg',
            'thumbnail_bg_color': constants.ALLOWED_THUMBNAIL_BG_COLORS[
                'chapter'
            ][0],
            'thumbnail_size_in_bytes': 21131,
            'title': 'Title 2',
            'description': 'Description 2',
            'destination_node_ids': ['node_1'],
            'acquired_skill_ids': [],
            'prerequisite_skill_ids': [],
            'outline': '',
            'outline_is_finalized': False,
            'exploration_id': 'exp_2',
            'status': 'Published',
            'planned_publication_date_msecs': 100,
            'last_modified_msecs': 100,
            'first_publication_date_msecs': 100,
            'unpublishing_reason': None,
        }
        self.story.story_contents.initial_node_id = 'node_2'
        self.story.story_contents.nodes = [
            story_domain.StoryNode.from_dict(node_1),
            story_domain.StoryNode.from_dict(node_2),
        ]

        linked_exp_ids = self.story.story_contents.get_all_linked_exp_ids()

        self.assertEqual(linked_exp_ids, ['exp_1', 'exp_2'])

    def test_get_all_linked_exp_ids_ignores_nodes_without_linked_exp_id(
        self,
    ) -> None:
        self.story.story_contents.next_node_id = 'node_3'
        node_1: story_domain.StoryNodeDict = {
            'id': 'node_1',
            'thumbnail_filename': 'image.svg',
            'thumbnail_bg_color': constants.ALLOWED_THUMBNAIL_BG_COLORS[
                'chapter'
            ][0],
            'thumbnail_size_in_bytes': 21131,
            'title': 'Title 1',
            'description': 'Description 1',
            'destination_node_ids': ['node_3'],
            'acquired_skill_ids': [],
            'prerequisite_skill_ids': [],
            'outline': '',
            'outline_is_finalized': False,
            'exploration_id': None,
            'status': 'Published',
            'planned_publication_date_msecs': 100,
            'last_modified_msecs': 100,
            'first_publication_date_msecs': 100,
            'unpublishing_reason': None,
        }
        node_2: story_domain.StoryNodeDict = {
            'id': 'node_2',
            'thumbnail_filename': 'image.svg',
            'thumbnail_bg_color': constants.ALLOWED_THUMBNAIL_BG_COLORS[
                'chapter'
            ][0],
            'thumbnail_size_in_bytes': 21131,
            'title': 'Title 2',
            'description': 'Description 2',
            'destination_node_ids': ['node_1'],
            'acquired_skill_ids': [],
            'prerequisite_skill_ids': [],
            'outline': '',
            'outline_is_finalized': False,
            'exploration_id': 'exp_2',
            'status': 'Published',
            'planned_publication_date_msecs': 100,
            'last_modified_msecs': 100,
            'first_publication_date_msecs': 100,
            'unpublishing_reason': None,
        }
        self.story.story_contents.initial_node_id = 'node_2'
        self.story.story_contents.nodes = [
            story_domain.StoryNode.from_dict(node_1),
            story_domain.StoryNode.from_dict(node_2),
        ]

        linked_exp_ids = self.story.story_contents.get_all_linked_exp_ids()

        self.assertEqual(linked_exp_ids, ['exp_2'])

    def test_get_linked_exp_ids_of_published_nodes(self) -> None:
        self.story.story_contents.next_node_id = 'node_4'
        node_1: story_domain.StoryNodeDict = {
            'id': 'node_1',
            'thumbnail_filename': 'image.svg',
            'thumbnail_bg_color': constants.ALLOWED_THUMBNAIL_BG_COLORS[
                'chapter'
            ][0],
            'thumbnail_size_in_bytes': 21131,
            'title': 'Title 1',
            'description': 'Description 1',
            'destination_node_ids': ['node_2'],
            'acquired_skill_ids': [],
            'prerequisite_skill_ids': [],
            'outline': 'a',
            'outline_is_finalized': False,
            'exploration_id': 'exp_1',
            'status': 'Published',
            'planned_publication_date_msecs': 100,
            'last_modified_msecs': 100,
            'first_publication_date_msecs': None,
            'unpublishing_reason': None,
        }
        node_2: story_domain.StoryNodeDict = {
            'id': 'node_2',
            'thumbnail_filename': 'image.svg',
            'thumbnail_bg_color': constants.ALLOWED_THUMBNAIL_BG_COLORS[
                'chapter'
            ][0],
            'thumbnail_size_in_bytes': 21131,
            'title': 'Title 1',
            'description': 'Description 1',
            'destination_node_ids': ['node_3'],
            'acquired_skill_ids': [],
            'prerequisite_skill_ids': [],
            'outline': 'a',
            'outline_is_finalized': False,
            'exploration_id': 'exp_2',
            'status': 'Published',
            'planned_publication_date_msecs': 100,
            'last_modified_msecs': 100,
            'first_publication_date_msecs': None,
            'unpublishing_reason': None,
        }
        node_3: story_domain.StoryNodeDict = {
            'id': 'node_3',
            'thumbnail_filename': 'image.svg',
            'thumbnail_bg_color': constants.ALLOWED_THUMBNAIL_BG_COLORS[
                'chapter'
            ][0],
            'thumbnail_size_in_bytes': 21131,
            'title': 'Title 1',
            'description': 'Description 1',
            'destination_node_ids': ['node_4'],
            'acquired_skill_ids': [],
            'prerequisite_skill_ids': [],
            'outline': 'a',
            'outline_is_finalized': False,
            'exploration_id': 'exp_3',
            'status': 'Ready to Publish',
            'planned_publication_date_msecs': 100,
            'last_modified_msecs': 100,
            'first_publication_date_msecs': None,
            'unpublishing_reason': None,
        }
        self.story.story_contents.nodes = [
            story_domain.StoryNode.from_dict(node_1),
            story_domain.StoryNode.from_dict(node_2),
            story_domain.StoryNode.from_dict(node_3),
        ]

        exp_ids = (
            self.story.story_contents.get_linked_exp_ids_of_published_nodes()
        )

        self.assertEqual(exp_ids, ['exp_1', 'exp_2'])

    def test_get_published_node_count_counts_all_nodes_when_all_nodes_published(  # pylint: disable=line-too-long
        self,
    ) -> None:
        self.story.story_contents.next_node_id = 'node_3'
        node_1: story_domain.StoryNodeDict = {
            'id': 'node_1',
            'thumbnail_filename': 'image.svg',
            'thumbnail_bg_color': constants.ALLOWED_THUMBNAIL_BG_COLORS[
                'chapter'
            ][0],
            'thumbnail_size_in_bytes': 21131,
            'title': 'Title 1',
            'description': 'Description 1',
            'destination_node_ids': ['node_2'],
            'acquired_skill_ids': [],
            'prerequisite_skill_ids': [],
            'outline': 'a',
            'outline_is_finalized': False,
            'exploration_id': 'exp_1',
            'status': 'Published',
            'planned_publication_date_msecs': 100,
            'last_modified_msecs': 100,
            'first_publication_date_msecs': None,
            'unpublishing_reason': None,
        }
        node_2: story_domain.StoryNodeDict = {
            'id': 'node_2',
            'thumbnail_filename': 'image.svg',
            'thumbnail_bg_color': constants.ALLOWED_THUMBNAIL_BG_COLORS[
                'chapter'
            ][0],
            'thumbnail_size_in_bytes': 21131,
            'title': 'Title 1',
            'description': 'Description 1',
            'destination_node_ids': ['node_3'],
            'acquired_skill_ids': [],
            'prerequisite_skill_ids': [],
            'outline': 'a',
            'outline_is_finalized': False,
            'exploration_id': 'exp_2',
            'status': 'Published',
            'planned_publication_date_msecs': 100,
            'last_modified_msecs': 100,
            'first_publication_date_msecs': None,
            'unpublishing_reason': None,
        }
        self.story.story_contents.nodes = [
            story_domain.StoryNode.from_dict(node_1),
            story_domain.StoryNode.from_dict(node_2),
        ]

        published_node_count = (
            self.story.story_contents.get_published_node_count()
        )

        self.assertEqual(published_node_count, 2)

    def test_get_published_node_count_counts_only_published_nodes(self) -> None:
        self.story.story_contents.next_node_id = 'node_4'
        node_1: story_domain.StoryNodeDict = {
            'id': 'node_1',
            'thumbnail_filename': 'image.svg',
            'thumbnail_bg_color': constants.ALLOWED_THUMBNAIL_BG_COLORS[
                'chapter'
            ][0],
            'thumbnail_size_in_bytes': 21131,
            'title': 'Title 1',
            'description': 'Description 1',
            'destination_node_ids': ['node_2'],
            'acquired_skill_ids': [],
            'prerequisite_skill_ids': [],
            'outline': 'a',
            'outline_is_finalized': False,
            'exploration_id': 'exp_1',
            'status': 'Published',
            'planned_publication_date_msecs': 100,
            'last_modified_msecs': 100,
            'first_publication_date_msecs': None,
            'unpublishing_reason': None,
        }
        node_2: story_domain.StoryNodeDict = {
            'id': 'node_2',
            'thumbnail_filename': 'image.svg',
            'thumbnail_bg_color': constants.ALLOWED_THUMBNAIL_BG_COLORS[
                'chapter'
            ][0],
            'thumbnail_size_in_bytes': 21131,
            'title': 'Title 1',
            'description': 'Description 1',
            'destination_node_ids': ['node_3'],
            'acquired_skill_ids': [],
            'prerequisite_skill_ids': [],
            'outline': 'a',
            'outline_is_finalized': False,
            'exploration_id': 'exp_2',
            'status': 'Published',
            'planned_publication_date_msecs': 100,
            'last_modified_msecs': 100,
            'first_publication_date_msecs': None,
            'unpublishing_reason': None,
        }
        node_3: story_domain.StoryNodeDict = {
            'id': 'node_3',
            'thumbnail_filename': 'image.svg',
            'thumbnail_bg_color': constants.ALLOWED_THUMBNAIL_BG_COLORS[
                'chapter'
            ][0],
            'thumbnail_size_in_bytes': 21131,
            'title': 'Title 1',
            'description': 'Description 1',
            'destination_node_ids': ['node_4'],
            'acquired_skill_ids': [],
            'prerequisite_skill_ids': [],
            'outline': 'a',
            'outline_is_finalized': False,
            'exploration_id': 'exp_3',
            'status': 'Ready to Publish',
            'planned_publication_date_msecs': 100,
            'last_modified_msecs': 100,
            'first_publication_date_msecs': None,
            'unpublishing_reason': None,
        }
        self.story.story_contents.nodes = [
            story_domain.StoryNode.from_dict(node_1),
            story_domain.StoryNode.from_dict(node_2),
            story_domain.StoryNode.from_dict(node_3),
        ]

        published_node_count = (
            self.story.story_contents.get_published_node_count()
        )

        self.assertEqual(published_node_count, 2)

    def test_update_story_contents_from_model_with_all_versions(self) -> None:
        node_1: story_domain.StoryNodeDict = {
            'id': 'node_1',
            'thumbnail_filename': 'image.svg',
            'thumbnail_bg_color': constants.ALLOWED_THUMBNAIL_BG_COLORS[
                'chapter'
            ][0],
            'thumbnail_size_in_bytes': 21131,
            'title': 'Title 1',
            'description': 'Description 1',
            'destination_node_ids': ['node_3'],
            'acquired_skill_ids': [],
            'prerequisite_skill_ids': [],
            'outline': 'a',
            'outline_is_finalized': False,
            'exploration_id': 'exp_1',
            'status': 'Draft',
            'planned_publication_date_msecs': 100,
            'last_modified_msecs': 100,
            'first_publication_date_msecs': None,
            'unpublishing_reason': None,
        }
        story_contents_dict_1: story_domain.StoryContentsDict = {
            'nodes': [node_1],
            'initial_node_id': 'node_1',
            'next_node_id': 'node_4',
        }
        version_dict: story_domain.VersionedStoryContentsDict = {
            'schema_version': 0,
            'story_contents': story_contents_dict_1,
        }

        self.assertEqual(version_dict['schema_version'], 0)
        story_domain.Story.update_story_contents_from_model(
            version_dict, 1, 'node_1'
        )
        self.assertEqual(version_dict['schema_version'], 2)
        self.assertIsNone(
            version_dict['story_contents']['nodes'][0]['thumbnail_filename']
        )
        self.assertIsNone(
            version_dict['story_contents']['nodes'][0]['thumbnail_bg_color']
        )
        self.assertEqual(
            version_dict['story_contents']['nodes'][0]['description'],
            'Description 1',
        )
        story_domain.Story.update_story_contents_from_model(
            version_dict, 2, 'node_1'
        )
        self.assertEqual(version_dict['schema_version'], 3)
        self.assertEqual(
            version_dict['story_contents']['nodes'][0]['description'], ''
        )
        story_domain.Story.update_story_contents_from_model(
            version_dict, 3, 'node_1'
        )
        self.assertEqual(version_dict['schema_version'], 4)
        self.assertEqual(
            version_dict['story_contents']['nodes'][0][
                'thumbnail_size_in_bytes'
            ],
            21131,
        )
        story_domain.Story.update_story_contents_from_model(
            version_dict, 4, 'node_1'
        )
        self.assertEqual(version_dict['schema_version'], 5)
        self.assertIsNone(
            version_dict['story_contents']['nodes'][0][
                'thumbnail_size_in_bytes'
            ]
        )

    def test_story_info_update(self) -> None:
        topic_id = utils.generate_random_string(12)
        story = story_domain.Story.create_default_story(
            self.STORY_ID,
            'Title',
            'Description',
            topic_id,
            'story-frag-default',
        )
        self.assertEqual(story.title, 'Title')
        story.update_title('Updated title')
        self.assertEqual(story.title, 'Updated title')

        self.assertIsNone(story.thumbnail_bg_color)
        story.update_thumbnail_bg_color('Updated thumbnail_bg_color')
        self.assertEqual(story.thumbnail_bg_color, 'Updated thumbnail_bg_color')

        self.assertEqual(story.description, 'Description')
        story.update_description('Updated Description')
        self.assertEqual(story.description, 'Updated Description')

        self.assertEqual(story.notes, '')
        story.update_notes('Updated notes')
        self.assertEqual(story.notes, 'Updated notes')

        self.assertEqual(story.language_code, 'en')
        story.update_language_code('Updated language_code')
        self.assertEqual(story.language_code, 'Updated language_code')

        self.assertEqual(story.meta_tag_content, '')
        story.update_meta_tag_content('Updated meta_tag_content')
        self.assertEqual(story.meta_tag_content, 'Updated meta_tag_content')

    def test_get_node_with_corresponding_exp_id_with_valid_exp_id(self) -> None:
        self.story.story_contents.next_node_id = 'node_4'
        node_1: story_domain.StoryNodeDict = {
            'id': 'node_1',
            'thumbnail_filename': 'image.svg',
            'thumbnail_bg_color': constants.ALLOWED_THUMBNAIL_BG_COLORS[
                'chapter'
            ][0],
            'thumbnail_size_in_bytes': 21131,
            'title': 'Title 1',
            'description': 'Description 1',
            'destination_node_ids': ['node_3'],
            'acquired_skill_ids': [],
            'prerequisite_skill_ids': [],
            'outline': '',
            'outline_is_finalized': False,
            'exploration_id': 'exp_1',
            'status': None,
            'planned_publication_date_msecs': None,
            'last_modified_msecs': None,
            'first_publication_date_msecs': None,
            'unpublishing_reason': None,
        }
        self.story.story_contents.initial_node_id = 'node_1'
        self.story.story_contents.nodes = [
            story_domain.StoryNode.from_dict(node_1)
        ]

        node_with_exp_1 = (
            self.story.story_contents.get_node_with_corresponding_exp_id(
                'exp_1'
            )
        )

        self.assertEqual(node_with_exp_1.to_dict(), node_1)

    def test_get_node_with_corresponding_exp_id_with_invalid_exp_id(
        self,
    ) -> None:
        self.story.story_contents.next_node_id = 'node_4'
        node_1: story_domain.StoryNodeDict = {
            'id': 'node_1',
            'thumbnail_filename': 'image.svg',
            'thumbnail_bg_color': constants.ALLOWED_THUMBNAIL_BG_COLORS[
                'chapter'
            ][0],
            'thumbnail_size_in_bytes': 21131,
            'title': 'Title 1',
            'description': 'Description 1',
            'destination_node_ids': ['node_3'],
            'acquired_skill_ids': [],
            'prerequisite_skill_ids': [],
            'outline': '',
            'outline_is_finalized': False,
            'exploration_id': 'exp_1',
            'status': 'Published',
            'planned_publication_date_msecs': 100,
            'last_modified_msecs': 100,
            'first_publication_date_msecs': 100,
            'unpublishing_reason': None,
        }
        self.story.story_contents.initial_node_id = 'node_1'
        self.story.story_contents.nodes = [
            story_domain.StoryNode.from_dict(node_1)
        ]
        with self.assertRaisesRegex(
            Exception,
            'Unable to find the exploration id in any node: invalid_id',
        ):
            self.story.story_contents.get_node_with_corresponding_exp_id(
                'invalid_id'
            )

    def test_all_nodes_visited(self) -> None:
        self.story.story_contents.next_node_id = 'node_4'
        # Case 1: Disconnected graph.
        node_1: story_domain.StoryNodeDict = {
            'id': 'node_1',
            'thumbnail_filename': 'image.svg',
            'thumbnail_bg_color': constants.ALLOWED_THUMBNAIL_BG_COLORS[
                'chapter'
            ][0],
            'thumbnail_size_in_bytes': 21131,
            'title': 'Title 1',
            'description': 'Description 1',
            'destination_node_ids': ['node_2'],
            'acquired_skill_ids': ['skill_2'],
            'prerequisite_skill_ids': ['skill_1'],
            'outline': '',
            'outline_is_finalized': False,
            'exploration_id': 'exp_1',
            'status': 'Draft',
            'planned_publication_date_msecs': 100,
            'last_modified_msecs': 100,
            'first_publication_date_msecs': None,
            'unpublishing_reason': None,
        }
        node_2: story_domain.StoryNodeDict = {
            'id': 'node_2',
            'thumbnail_filename': 'image.svg',
            'thumbnail_bg_color': constants.ALLOWED_THUMBNAIL_BG_COLORS[
                'chapter'
            ][0],
            'thumbnail_size_in_bytes': 21131,
            'title': 'Title 2',
            'description': 'Description 2',
            'destination_node_ids': [],
            'acquired_skill_ids': ['skill_3'],
            'prerequisite_skill_ids': ['skill_2'],
            'outline': '',
            'outline_is_finalized': False,
            'exploration_id': 'exp_2',
            'status': 'Draft',
            'planned_publication_date_msecs': 100,
            'last_modified_msecs': 100,
            'first_publication_date_msecs': None,
            'unpublishing_reason': None,
        }
        node_3: story_domain.StoryNodeDict = {
            'id': 'node_3',
            'thumbnail_filename': 'image.svg',
            'thumbnail_bg_color': constants.ALLOWED_THUMBNAIL_BG_COLORS[
                'chapter'
            ][0],
            'thumbnail_size_in_bytes': 21131,
            'title': 'Title 3',
            'description': 'Description 3',
            'destination_node_ids': [],
            'acquired_skill_ids': ['skill_4'],
            'prerequisite_skill_ids': ['skill_3'],
            'outline': '',
            'outline_is_finalized': False,
            'exploration_id': 'exp_3',
            'status': 'Draft',
            'planned_publication_date_msecs': 100,
            'last_modified_msecs': 100,
            'first_publication_date_msecs': None,
            'unpublishing_reason': None,
        }
        self.story.story_contents.nodes = [
            story_domain.StoryNode.from_dict(node_1),
            story_domain.StoryNode.from_dict(node_2),
            story_domain.StoryNode.from_dict(node_3),
        ]

        # Case 2: Graph with duplicate nodes.
        node_1 = {
            'id': 'node_1',
            'thumbnail_filename': 'image.svg',
            'thumbnail_bg_color': constants.ALLOWED_THUMBNAIL_BG_COLORS[
                'chapter'
            ][0],
            'thumbnail_size_in_bytes': 21131,
            'title': 'Title 1',
            'description': 'Description 1',
            'destination_node_ids': ['node_2'],
            'acquired_skill_ids': ['skill_2'],
            'prerequisite_skill_ids': ['skill_1'],
            'outline': '',
            'outline_is_finalized': False,
            'exploration_id': 'exp_1',
            'status': 'Draft',
            'planned_publication_date_msecs': 100,
            'last_modified_msecs': 100,
            'first_publication_date_msecs': None,
            'unpublishing_reason': None,
        }
        node_2 = {
            'id': 'node_2',
            'thumbnail_filename': 'image.svg',
            'thumbnail_bg_color': constants.ALLOWED_THUMBNAIL_BG_COLORS[
                'chapter'
            ][0],
            'thumbnail_size_in_bytes': 21131,
            'title': 'Title 2',
            'description': 'Description 2',
            'destination_node_ids': [],
            'acquired_skill_ids': ['skill_3'],
            'prerequisite_skill_ids': ['skill_2'],
            'outline': '',
            'outline_is_finalized': False,
            'exploration_id': 'exp_2',
            'status': 'Draft',
            'planned_publication_date_msecs': 100,
            'last_modified_msecs': 100,
            'first_publication_date_msecs': None,
            'unpublishing_reason': None,
        }
        node_3 = {
            'id': 'node_2',
            'thumbnail_filename': 'image.svg',
            'thumbnail_bg_color': constants.ALLOWED_THUMBNAIL_BG_COLORS[
                'chapter'
            ][0],
            'thumbnail_size_in_bytes': 21131,
            'title': 'Title 2',
            'description': 'Description 2',
            'destination_node_ids': [],
            'acquired_skill_ids': ['skill_4'],
            'prerequisite_skill_ids': ['skill_3'],
            'outline': '',
            'outline_is_finalized': False,
            'exploration_id': 'exp_3',
            'status': 'Draft',
            'planned_publication_date_msecs': 100,
            'last_modified_msecs': 100,
            'first_publication_date_msecs': None,
            'unpublishing_reason': None,
        }
        self.story.story_contents.nodes = [
            story_domain.StoryNode.from_dict(node_1),
            story_domain.StoryNode.from_dict(node_2),
            story_domain.StoryNode.from_dict(node_3),
        ]
        self._assert_validation_error('Expected all node ids to be distinct')

        # Case 3: Graph with duplicate titles.
        node_1 = {
            'id': 'node_1',
            'title': 'Title 1',
            'description': 'Description 1',
            'thumbnail_filename': 'image.svg',
            'thumbnail_bg_color': constants.ALLOWED_THUMBNAIL_BG_COLORS[
                'chapter'
            ][0],
            'thumbnail_size_in_bytes': 21131,
            'destination_node_ids': ['node_2'],
            'acquired_skill_ids': ['skill_2'],
            'prerequisite_skill_ids': ['skill_1'],
            'outline': '',
            'outline_is_finalized': False,
            'exploration_id': 'exp_1',
            'status': 'Draft',
            'planned_publication_date_msecs': 100,
            'last_modified_msecs': 100,
            'first_publication_date_msecs': None,
            'unpublishing_reason': None,
        }
        node_2 = {
            'id': 'node_2',
            'title': 'Title 2',
            'description': 'Description 2',
            'thumbnail_filename': 'image.svg',
            'thumbnail_bg_color': constants.ALLOWED_THUMBNAIL_BG_COLORS[
                'chapter'
            ][0],
            'thumbnail_size_in_bytes': 21131,
            'destination_node_ids': ['node_3'],
            'acquired_skill_ids': ['skill_3'],
            'prerequisite_skill_ids': ['skill_2'],
            'outline': '',
            'outline_is_finalized': False,
            'exploration_id': 'exp_2',
            'status': 'Draft',
            'planned_publication_date_msecs': 100,
            'last_modified_msecs': 100,
            'first_publication_date_msecs': None,
            'unpublishing_reason': None,
        }
        node_3 = {
            'id': 'node_3',
            'title': 'Title 2',
            'description': 'Description 3',
            'thumbnail_filename': 'image.svg',
            'thumbnail_bg_color': constants.ALLOWED_THUMBNAIL_BG_COLORS[
                'chapter'
            ][0],
            'thumbnail_size_in_bytes': 21131,
            'destination_node_ids': [],
            'acquired_skill_ids': ['skill_4'],
            'prerequisite_skill_ids': ['skill_3'],
            'outline': '',
            'outline_is_finalized': False,
            'exploration_id': 'exp_3',
            'status': 'Draft',
            'planned_publication_date_msecs': 100,
            'last_modified_msecs': 100,
            'first_publication_date_msecs': None,
            'unpublishing_reason': None,
        }
        self.story.story_contents.nodes = [
            story_domain.StoryNode.from_dict(node_1),
            story_domain.StoryNode.from_dict(node_2),
            story_domain.StoryNode.from_dict(node_3),
        ]
        self._assert_validation_error(
            'Expected all chapter titles to be distinct.'
        )

        self.story.story_contents.next_node_id = 'node_5'
        # Case 4: A valid graph.
        node_1 = {
            'id': 'node_1',
            'thumbnail_filename': 'image.svg',
            'thumbnail_bg_color': constants.ALLOWED_THUMBNAIL_BG_COLORS[
                'chapter'
            ][0],
            'thumbnail_size_in_bytes': 21131,
            'title': 'Title 1',
            'description': 'Description 1',
            'destination_node_ids': ['node_2'],
            'acquired_skill_ids': ['skill_2'],
            'prerequisite_skill_ids': ['skill_1', 'skill_0'],
            'outline': '',
            'outline_is_finalized': False,
            'exploration_id': 'exp_1',
            'status': 'Draft',
            'planned_publication_date_msecs': 100,
            'last_modified_msecs': 100,
            'first_publication_date_msecs': None,
            'unpublishing_reason': None,
        }
        node_2 = {
            'id': 'node_2',
            'thumbnail_filename': 'image.svg',
            'thumbnail_bg_color': constants.ALLOWED_THUMBNAIL_BG_COLORS[
                'chapter'
            ][0],
            'thumbnail_size_in_bytes': 21131,
            'title': 'Title 2',
            'description': 'Description 2',
            'destination_node_ids': ['node_4', 'node_3'],
            'acquired_skill_ids': ['skill_3', 'skill_4'],
            'prerequisite_skill_ids': ['skill_2'],
            'outline': '',
            'outline_is_finalized': False,
            'exploration_id': 'exp_2',
            'status': 'Draft',
            'planned_publication_date_msecs': 100,
            'last_modified_msecs': 100,
            'first_publication_date_msecs': None,
            'unpublishing_reason': None,
        }
        node_3 = {
            'id': 'node_3',
            'thumbnail_filename': 'image.svg',
            'thumbnail_bg_color': constants.ALLOWED_THUMBNAIL_BG_COLORS[
                'chapter'
            ][0],
            'thumbnail_size_in_bytes': 21131,
            'title': 'Title 3',
            'description': 'Description 3',
            'destination_node_ids': [],
            'acquired_skill_ids': [],
            'prerequisite_skill_ids': ['skill_4'],
            'outline': '',
            'outline_is_finalized': False,
            'exploration_id': 'exp_3',
            'status': 'Draft',
            'planned_publication_date_msecs': 100,
            'last_modified_msecs': 100,
            'first_publication_date_msecs': None,
            'unpublishing_reason': None,
        }
        node_4: story_domain.StoryNodeDict = {
            'id': 'node_4',
            'thumbnail_filename': 'image.svg',
            'thumbnail_bg_color': constants.ALLOWED_THUMBNAIL_BG_COLORS[
                'chapter'
            ][0],
            'thumbnail_size_in_bytes': 21131,
            'title': 'Title 4',
            'description': 'Description 4',
            'destination_node_ids': [],
            'acquired_skill_ids': [],
            'prerequisite_skill_ids': ['skill_2'],
            'outline': '',
            'outline_is_finalized': False,
            'exploration_id': 'exp_4',
            'status': 'Draft',
            'planned_publication_date_msecs': 100,
            'last_modified_msecs': 100,
            'first_publication_date_msecs': None,
            'unpublishing_reason': None,
        }
        self.story.story_contents.nodes = [
            story_domain.StoryNode.from_dict(node_1),
            story_domain.StoryNode.from_dict(node_2),
            story_domain.StoryNode.from_dict(node_3),
            story_domain.StoryNode.from_dict(node_4),
        ]
        self.story.validate()

    def test_rearrange_node_in_story_fail_with_invalid_from_index_value(
        self,
    ) -> None:
        # TODO(#13059): Here we use MyPy ignore because after we fully type the
        # codebase we plan to get rid of the tests that intentionally test wrong
        # inputs that we can normally catch by typing.
        with self.assertRaisesRegex(
            Exception, 'Expected from_index value to be a number, received None'
        ):
            self.story.rearrange_node_in_story(None, 2)  # type: ignore[arg-type]

        # TODO(#13059): Here we use MyPy ignore because after we fully type the
        # codebase we plan to get rid of the tests that intentionally test wrong
        # inputs that we can normally catch by typing.
        with self.assertRaisesRegex(
            Exception, 'Expected from_index value to be a number, received a'
        ):
            self.story.rearrange_node_in_story('a', 2)  # type: ignore[arg-type]

    def test_rearrange_node_in_story_fail_with_invalid_to_index_value(
        self,
    ) -> None:
        # TODO(#13059): Here we use MyPy ignore because after we fully type the
        # codebase we plan to get rid of the tests that intentionally test wrong
        # inputs that we can normally catch by typing.
        with self.assertRaisesRegex(
            Exception, 'Expected to_index value to be a number, received None'
        ):
            self.story.rearrange_node_in_story(1, None)  # type: ignore[arg-type]

        # TODO(#13059): Here we use MyPy ignore because after we fully type the
        # codebase we plan to get rid of the tests that intentionally test wrong
        # inputs that we can normally catch by typing.
        with self.assertRaisesRegex(
            Exception, 'Expected to_index value to be a number, received a'
        ):
            self.story.rearrange_node_in_story(1, 'a')  # type: ignore[arg-type]

    def test_rearrange_canonical_story_fail_with_out_of_bound_indexes(
        self,
    ) -> None:
        node_1: story_domain.StoryNodeDict = {
            'id': 'node_1',
            'thumbnail_filename': 'image.svg',
            'thumbnail_bg_color': constants.ALLOWED_THUMBNAIL_BG_COLORS[
                'chapter'
            ][0],
            'thumbnail_size_in_bytes': 21131,
            'title': 'Title 1',
            'description': 'Description 1',
            'destination_node_ids': ['node_2'],
            'acquired_skill_ids': ['skill_2'],
            'prerequisite_skill_ids': ['skill_1', 'skill_0'],
            'outline': '',
            'outline_is_finalized': False,
            'exploration_id': None,
            'status': 'Draft',
            'planned_publication_date_msecs': 100,
            'last_modified_msecs': 100,
            'first_publication_date_msecs': None,
            'unpublishing_reason': None,
        }
        node_2: story_domain.StoryNodeDict = {
            'id': 'node_2',
            'thumbnail_filename': 'image.svg',
            'thumbnail_bg_color': constants.ALLOWED_THUMBNAIL_BG_COLORS[
                'chapter'
            ][0],
            'thumbnail_size_in_bytes': 21131,
            'title': 'Title 2',
            'description': 'Description 2',
            'destination_node_ids': ['node_4', 'node_3'],
            'acquired_skill_ids': ['skill_3', 'skill_4'],
            'prerequisite_skill_ids': ['skill_2'],
            'outline': '',
            'outline_is_finalized': False,
            'exploration_id': None,
            'status': 'Draft',
            'planned_publication_date_msecs': 100,
            'last_modified_msecs': 100,
            'first_publication_date_msecs': None,
            'unpublishing_reason': None,
        }
        self.story.story_contents.nodes = [
            story_domain.StoryNode.from_dict(node_1),
            story_domain.StoryNode.from_dict(node_2),
        ]
        with self.assertRaisesRegex(
            Exception, 'Expected from_index value to be with-in bounds.'
        ):
            self.story.rearrange_node_in_story(10, 0)

        with self.assertRaisesRegex(
            Exception, 'Expected from_index value to be with-in bounds.'
        ):
            self.story.rearrange_node_in_story(-1, 0)

        with self.assertRaisesRegex(
            Exception, 'Expected to_index value to be with-in bounds.'
        ):
            self.story.rearrange_node_in_story(0, 10)

        with self.assertRaisesRegex(
            Exception, 'Expected to_index value to be with-in bounds.'
        ):
            self.story.rearrange_node_in_story(0, -1)

    def test_update_url_fragment(self) -> None:
        self.assertEqual(self.story.url_fragment, 'story-frag')
        self.story.update_url_fragment('updated-title')
        self.assertEqual(self.story.url_fragment, 'updated-title')

    def test_rearrange_node_in_story_fail_with_identical_index_values(
        self,
    ) -> None:
        with self.assertRaisesRegex(
            Exception,
            'Expected from_index and to_index values to be different.',
        ):
            self.story.rearrange_node_in_story(1, 1)

    def test_rearrange_node_in_story(self) -> None:
        node_1: story_domain.StoryNodeDict = {
            'id': 'node_1',
            'thumbnail_filename': 'image.svg',
            'thumbnail_bg_color': constants.ALLOWED_THUMBNAIL_BG_COLORS[
                'chapter'
            ][0],
            'thumbnail_size_in_bytes': 21131,
            'title': 'Title 1',
            'description': 'Description 1',
            'destination_node_ids': ['node_2'],
            'acquired_skill_ids': ['skill_2'],
            'prerequisite_skill_ids': ['skill_1', 'skill_0'],
            'outline': '',
            'outline_is_finalized': False,
            'exploration_id': None,
            'status': 'Draft',
            'planned_publication_date_msecs': 100,
            'last_modified_msecs': 100,
            'first_publication_date_msecs': None,
            'unpublishing_reason': None,
        }
        node_2: story_domain.StoryNodeDict = {
            'id': 'node_2',
            'thumbnail_filename': 'image.svg',
            'thumbnail_bg_color': constants.ALLOWED_THUMBNAIL_BG_COLORS[
                'chapter'
            ][0],
            'thumbnail_size_in_bytes': 21131,
            'title': 'Title 2',
            'description': 'Description 2',
            'destination_node_ids': ['node_3'],
            'acquired_skill_ids': ['skill_3', 'skill_4'],
            'prerequisite_skill_ids': ['skill_2'],
            'outline': '',
            'outline_is_finalized': False,
            'exploration_id': None,
            'status': 'Draft',
            'planned_publication_date_msecs': 100,
            'last_modified_msecs': 100,
            'first_publication_date_msecs': None,
            'unpublishing_reason': None,
        }
        node_3: story_domain.StoryNodeDict = {
            'id': 'node_3',
            'thumbnail_filename': 'image.svg',
            'thumbnail_bg_color': constants.ALLOWED_THUMBNAIL_BG_COLORS[
                'chapter'
            ][0],
            'thumbnail_size_in_bytes': 21131,
            'title': 'Title 3',
            'description': 'Description 3',
            'destination_node_ids': [],
            'acquired_skill_ids': [],
            'prerequisite_skill_ids': ['skill_4'],
            'outline': '',
            'outline_is_finalized': False,
            'exploration_id': None,
            'status': 'Draft',
            'planned_publication_date_msecs': 100,
            'last_modified_msecs': 100,
            'first_publication_date_msecs': None,
            'unpublishing_reason': None,
        }
        self.story.story_contents.nodes = [
            story_domain.StoryNode.from_dict(node_1),
            story_domain.StoryNode.from_dict(node_2),
            story_domain.StoryNode.from_dict(node_3),
        ]

        nodes = self.story.story_contents.nodes

        self.assertEqual(nodes[0].id, 'node_1')
        self.assertEqual(nodes[1].id, 'node_2')
        self.assertEqual(nodes[2].id, 'node_3')
        self.assertEqual(nodes[0].destination_node_ids, ['node_2'])
        self.assertEqual(nodes[1].destination_node_ids, ['node_3'])
        self.assertEqual(len(nodes[2].destination_node_ids), 0)

        self.story.rearrange_node_in_story(1, 0)
        self.assertEqual(nodes[0].id, 'node_2')
        self.assertEqual(nodes[1].id, 'node_1')
        self.assertEqual(nodes[2].id, 'node_3')
        self.assertEqual(nodes[0].destination_node_ids, ['node_1'])
        self.assertEqual(nodes[1].destination_node_ids, ['node_3'])
        self.assertEqual(len(nodes[2].destination_node_ids), 0)

        self.story.rearrange_node_in_story(2, 1)
        self.assertEqual(nodes[0].id, 'node_2')
        self.assertEqual(nodes[1].id, 'node_3')
        self.assertEqual(nodes[2].id, 'node_1')
        self.assertEqual(nodes[0].destination_node_ids, ['node_3'])
        self.assertEqual(nodes[1].destination_node_ids, ['node_1'])
        self.assertEqual(len(nodes[2].destination_node_ids), 0)

        self.story.rearrange_node_in_story(2, 0)
        self.assertEqual(nodes[0].id, 'node_1')
        self.assertEqual(nodes[1].id, 'node_2')
        self.assertEqual(nodes[2].id, 'node_3')
        self.assertEqual(nodes[0].destination_node_ids, ['node_2'])
        self.assertEqual(nodes[1].destination_node_ids, ['node_3'])
        self.assertEqual(len(nodes[2].destination_node_ids), 0)

        self.story.rearrange_node_in_story(0, 2)
        self.assertEqual(nodes[0].id, 'node_2')
        self.assertEqual(nodes[1].id, 'node_3')
        self.assertEqual(nodes[2].id, 'node_1')
        self.assertEqual(nodes[0].destination_node_ids, ['node_3'])
        self.assertEqual(nodes[1].destination_node_ids, ['node_1'])
        self.assertEqual(len(nodes[2].destination_node_ids), 0)

    def test_story_contents_export_import(self) -> None:
        """Test that to_dict and from_dict preserve all data within a
        story_contents object.
        """
        story_node = story_domain.StoryNode(
            self.NODE_ID_1,
            'Title',
            'Description',
            None,
            constants.ALLOWED_THUMBNAIL_BG_COLORS['chapter'][0],
            None,
            [self.NODE_ID_2],
            [self.SKILL_ID_1],
            [self.SKILL_ID_2],
            'Outline',
            False,
            self.EXP_ID,
            'Draft',
            None,
            None,
            None,
            None,
        )
        story_contents = story_domain.StoryContents(
            [story_node], self.NODE_ID_1, '2'
        )
        story_contents_dict = story_contents.to_dict()
        story_contents_from_dict = story_domain.StoryContents.from_dict(
            story_contents_dict
        )
        self.assertEqual(
            story_contents_from_dict.to_dict(), story_contents_dict
        )

    def test_story_contents_to_dict_for_android(self) -> None:
        """Test that StoryContents.to_dict_for_android returns a dict
        without arcs.
        """
        story_node = story_domain.StoryNode.create_default_story_node(
            self.NODE_ID_1,
            'Node title',
        )
        story_contents = story_domain.StoryContents(
            [story_node], self.NODE_ID_1, '2'
        )
        story_contents_dict = story_contents.to_dict_for_android()
        self.assertNotIn('arcs', story_contents_dict)
        self.assertIn('nodes', story_contents_dict)
        self.assertIn('initial_node_id', story_contents_dict)
        self.assertIn('next_node_id', story_contents_dict)

    # TODO(#13059): Here we use MyPy ignore because after we fully type the
    # codebase we plan to get rid of the tests that intentionally test wrong
    # inputs that we can normally catch by typing.
    def test_validate_non_str_exploration_id(self) -> None:
        self.story.story_contents.nodes[0].exploration_id = 1  # type: ignore[assignment]
        self._assert_validation_error('Expected exploration ID to be a string')

    def test_validate_empty_str_exploration_id(self) -> None:
        self.story.story_contents.nodes[0].exploration_id = ''
        self._assert_validation_error(
            'Expected exploration ID to not be an empty string'
        )

    def test_validate_exploration_id_whose_value_is_none(self) -> None:
        self.story.story_contents.nodes[0].exploration_id = None
        self._assert_validation_error('Expected exploration ID to not be None')

    # TODO(#13059): Here we use MyPy ignore because after we fully type the
    # codebase we plan to get rid of the tests that intentionally test wrong
    # inputs that we can normally catch by typing.
    def test_validate_non_str_outline(self) -> None:
        self.story.story_contents.nodes[0].outline = 0  # type: ignore[assignment]
        self._assert_validation_error('Expected outline to be a string')

    # TODO(#13059): Here we use MyPy ignore because after we fully type the
    # codebase we plan to get rid of the tests that intentionally test wrong
    # inputs that we can normally catch by typing.
    def test_validate_non_list_destination_node_ids(self) -> None:
        self.story.story_contents.nodes[0].destination_node_ids = 0  # type: ignore[assignment]
        self._assert_validation_error(
            'Expected destination node ids to be a list'
        )

    def test_validate_node_id(self) -> None:
        self.story.story_contents.nodes[0].destination_node_ids = [
            self.NODE_ID_1
        ]
        self._assert_validation_error(
            'The story node with ID %s points to itself.' % self.NODE_ID_1
        )

    # TODO(#13059): Here we use MyPy ignore because after we fully type the
    # codebase we plan to get rid of the tests that intentionally test wrong
    # inputs that we can normally catch by typing.
    def test_validate_non_str_node_id(self) -> None:
        self.story.story_contents.nodes[0].destination_node_ids = [0]  # type: ignore[list-item]
        self._assert_validation_error('Expected node ID to be a string')

    def test_validate_out_of_bounds_node_id(self) -> None:
        self.story.story_contents.nodes[0].id = 'node_3'
        self._assert_validation_error(
            'The node with id node_3 is out of bounds.'
        )

    def test_get_node_index_with_invalid_node_id(self) -> None:
        self.assertIsNone(
            self.story.story_contents.get_node_index(
                'invalid_node_id', strict=False
            )
        )

    def test_validate_empty_title(self) -> None:
        self.story.title = ''
        self._assert_validation_error('Title field should not be empty')

    def test_arc_validate_invalid_arc_id(self) -> None:
        self.story.story_contents.add_arc(
            story_domain.Arc('arc_1', 'Title', 'Desc', ['node_1'])
        )
        # Here we use MyPy ignore because we are intentionally assigning an
        # invalid type to test validation.
        self.story.story_contents.arcs[0].id = 123  # type: ignore[assignment]
        self._assert_validation_error(
            'Expected arc id to be a string, received 123'
        )

    def test_arc_validate_empty_arc_id(self) -> None:
        self.story.story_contents.add_arc(
            story_domain.Arc('', 'Title', 'Desc', ['node_1'])
        )
        self._assert_validation_error('Arc id field should not be empty')

    def test_arc_validate_invalid_title(self) -> None:
        self.story.story_contents.add_arc(
            # Here we use MyPy ignore because we are intentionally passing an
            # invalid title type to test validation.
            story_domain.Arc('arc_1', 123, 'Desc', ['node_1'])  # type: ignore[arg-type]
        )
        self._assert_validation_error(
            'Expected arc title to be a string, received 123'
        )

    def test_arc_validate_empty_title(self) -> None:
        self.story.story_contents.add_arc(
            story_domain.Arc('arc_1', '', 'Desc', ['node_1'])
        )
        self._assert_validation_error('Arc title field should not be empty')

    def test_arc_validate_invalid_description(self) -> None:
        self.story.story_contents.add_arc(
            # Here we use MyPy ignore because we are intentionally passing an
            # invalid description type to test validation.
            story_domain.Arc('arc_1', 'Title', 456, ['node_1'])  # type: ignore[arg-type]
        )
        self._assert_validation_error(
            'Expected arc description to be a string, received 456'
        )

    def test_arc_validate_invalid_node_ids(self) -> None:
        self.story.story_contents.add_arc(
            # Here we use MyPy ignore because we are intentionally passing a
            # non-list value for node_ids to test validation.
            story_domain.Arc('arc_1', 'Title', 'Desc', 'not_a_list')  # type: ignore[arg-type]
        )
        self._assert_validation_error(
            'Expected arc node_ids to be a list, received not_a_list'
        )

    def test_arc_validate_non_string_node_id(self) -> None:
        self.story.story_contents.add_arc(
            # Here we use MyPy ignore because we are intentionally passing a
            # list with non-string items to test validation.
            story_domain.Arc('arc_1', 'Title', 'Desc', [123])  # type: ignore[list-item]
        )
        self._assert_validation_error(
            'Expected each arc node_id to be a string, received 123'
        )

    def test_non_list_arcs_field(self) -> None:
        # Here we use MyPy ignore because we are intentionally assigning an
        # invalid type to arcs to test validation.
        self.story.story_contents.arcs = 'invalid'  # type: ignore[assignment]
        self._assert_validation_error(
            'Expected arcs field to be a list, received invalid'
        )

    def test_arc_not_arc_object(self) -> None:
        # Here we use MyPy ignore because we are intentionally assigning a
        # list with non-Arc items to test validation.
        self.story.story_contents.arcs = ['not_an_arc']  # type: ignore[list-item]
        self._assert_validation_error(
            'Expected each arc to be an Arc object, received not_an_arc'
        )

    def test_node_covered_by_multiple_arcs(self) -> None:
        self.story.story_contents.add_arc(
            story_domain.Arc('arc_1', 'Adventure 1', '', ['node_1'])
        )
        self.story.story_contents.add_arc(
            story_domain.Arc('arc_2', 'Adventure 2', '', ['node_1'])
        )
        self._assert_validation_error(
            'Node node_1 is covered by multiple arcs.'
        )

    def test_duplicate_arc_ids(self) -> None:
        self.story.story_contents.add_arc(
            story_domain.Arc('arc_1', 'Adventure 1', '', ['node_2'])
        )
        self.story.story_contents.add_arc(
            story_domain.Arc('arc_1', 'Adventure 1 dup', '', ['node_1'])
        )
        self._assert_validation_error('Expected all arc ids to be distinct.')

    def test_arc_refers_to_non_existent_node(self) -> None:
        self.story.story_contents.add_arc(
            story_domain.Arc('arc_1', 'Adventure 1', '', ['nonexistent_node'])
        )
        self._assert_validation_error(
            'Arc refers to non-existent node nonexistent_node.'
        )

    def test_nodes_not_covered_by_any_arc(self) -> None:
        self.story.story_contents.add_arc(
            story_domain.Arc('arc_1', 'Adventure 1', '', ['node_2'])
        )
        self._assert_validation_error(
            'Nodes \\[\'node_1\'\\] are not covered by any arc.'
        )

    def test_get_arc_index(self) -> None:
        self.story.story_contents.add_arc(
            story_domain.Arc('arc_1', 'Adventure 1', '', ['node_1'])
        )
        self.story.story_contents.add_arc(
            story_domain.Arc('arc_2', 'Adventure 2', '', ['node_2'])
        )
        self.assertEqual(self.story.story_contents.get_arc_index('arc_1'), 0)
        self.assertEqual(self.story.story_contents.get_arc_index('arc_2'), 1)

    def test_get_arc_index_with_nonexistent_arc(self) -> None:
        with self.assertRaisesRegex(
            ValueError,
            'The arc with id nonexistent_arc is not part of this story.',
        ):
            self.story.story_contents.get_arc_index('nonexistent_arc')

    def test_get_arc(self) -> None:
        arc = story_domain.Arc('arc_1', 'Adventure 1', '', ['node_1'])
        self.story.story_contents.add_arc(arc)
        self.assertEqual(self.story.story_contents.get_arc('arc_1'), arc)

    def test_add_arc(self) -> None:
        arc = story_domain.Arc('arc_1', 'Adventure 1', '', ['node_1', 'node_2'])
        self.story.story_contents.add_arc(arc)
        self.assertIn(arc, self.story.story_contents.arcs)
        self.assertEqual(len(self.story.story_contents.arcs), 1)

    def test_delete_arc(self) -> None:
        self.story.story_contents.add_arc(
            story_domain.Arc('arc_1', 'Adventure 1', '', ['node_1'])
        )
        self.story.story_contents.add_arc(
            story_domain.Arc('arc_2', 'Adventure 2', '', ['node_2'])
        )
        self.story.story_contents.delete_arc('arc_1')
        self.assertEqual(len(self.story.story_contents.arcs), 1)
        self.assertEqual(self.story.story_contents.arcs[0].id, 'arc_2')

    def test_rearrange_arcs(self) -> None:
        self.story.story_contents.add_arc(
            story_domain.Arc('arc_1', 'Adventure 1', '', ['node_1'])
        )
        self.story.story_contents.add_arc(
            story_domain.Arc('arc_2', 'Adventure 2', '', ['node_2'])
        )
        self.story.story_contents.rearrange_arcs(['arc_2', 'arc_1'])
        self.assertEqual(
            [a.id for a in self.story.story_contents.arcs], ['arc_2', 'arc_1']
        )

    def test_rearrange_arcs_with_invalid_arc_list(self) -> None:
        self.story.story_contents.add_arc(
            story_domain.Arc('arc_1', 'Adventure 1', '', ['node_1'])
        )
        with self.assertRaisesRegex(
            ValueError,
            'Expected arc_ids_order to contain each existing arc exactly once.',
        ):
            self.story.story_contents.rearrange_arcs(['arc_1', 'nonexistent'])

    def test_rearrange_arcs_with_unknown_arc_id(self) -> None:
        self.story.story_contents.add_arc(
            story_domain.Arc('arc_1', 'Adventure 1', '', ['node_1'])
        )
        self.story.story_contents.add_arc(
            story_domain.Arc('arc_2', 'Adventure 2', '', ['node_2'])
        )
        with self.assertRaisesRegex(
            ValueError,
            'Expected arc_ids_order to contain each existing arc exactly once.',
        ):
            self.story.story_contents.rearrange_arcs(['arc_1', 'nonexistent'])

    def test_move_node_to_arc(self) -> None:
        self.story.story_contents.add_arc(
            story_domain.Arc('arc_1', 'Adventure 1', '', ['node_1'])
        )
        self.story.story_contents.add_arc(
            story_domain.Arc('arc_2', 'Adventure 2', '', ['node_2'])
        )
        self.story.story_contents.move_node_to_arc('node_1', 'arc_2')
        self.assertNotIn(
            'node_1', self.story.story_contents.get_arc('arc_1').node_ids
        )
        self.assertIn(
            'node_1', self.story.story_contents.get_arc('arc_2').node_ids
        )

    def test_story_delete_arc(self) -> None:
        self.story.story_contents.add_arc(
            story_domain.Arc('arc_1', 'Adventure 1', '', ['node_1'])
        )
        self.story.delete_arc('arc_1')
        self.assertEqual(len(self.story.story_contents.arcs), 0)

    def test_story_rearrange_arcs(self) -> None:
        self.story.story_contents.add_arc(
            story_domain.Arc('arc_1', 'Adventure 1', '', ['node_1'])
        )
        self.story.story_contents.add_arc(
            story_domain.Arc('arc_2', 'Adventure 2', '', ['node_2'])
        )
        self.story.rearrange_arcs(['arc_2', 'arc_1'])
        self.assertEqual(
            [a.id for a in self.story.story_contents.arcs], ['arc_2', 'arc_1']
        )

    def test_convert_story_contents_v5_dict_to_v6_dict(self) -> None:
        v5_dict = {
            'nodes': [
                {
                    'id': 'node_3',
                    'destination_node_ids': [],
                    'title': 'Title 3',
                },
                {
                    'id': 'node_2',
                    'destination_node_ids': [],
                    'title': 'Title 2',
                },
                {
                    'id': 'node_1',
                    'destination_node_ids': [],
                    'title': 'Title 1',
                },
            ],
            'next_node_id': 'node_4',
        }
        result = story_domain.Story._convert_story_contents_v5_dict_to_v6_dict(  # pylint: disable=protected-access
            # Here we use MyPy ignore because the v5_dict doesn't match the
            # v6 dict type, which is exactly what we're converting from.
            v5_dict  # type: ignore[arg-type]
        )
        self.assertEqual(result['nodes'][0]['destination_node_ids'], ['node_2'])
        self.assertEqual(result['nodes'][1]['destination_node_ids'], ['node_1'])
        self.assertEqual(result['nodes'][2]['destination_node_ids'], [])

    def test_convert_story_contents_v6_dict_to_v7_dict(self) -> None:
        v6_dict = {
            'nodes': [
                {
                    'id': 'node_1',
                    'title': 'Chapter 1',
                },
                {
                    'id': 'node_2',
                    'title': 'Chapter 2',
                },
            ],
            'initial_node_id': 'node_1',
            'next_node_id': 'node_3',
        }
        result = story_domain.Story._convert_story_contents_v6_dict_to_v7_dict(  # pylint: disable=protected-access
            # Here we use MyPy ignore because the v6_dict doesn't match the
            # v7 dict type, which is exactly what we're converting from.
            v6_dict  # type: ignore[arg-type]
        )
        self.assertIn('arcs', result)
        self.assertEqual(len(result['arcs']), 1)
        self.assertEqual(result['arcs'][0]['id'], 'arc_default')
        self.assertEqual(result['arcs'][0]['title'], 'All Chapters')
        self.assertEqual(result['arcs'][0]['description'], '')
        self.assertEqual(result['arcs'][0]['node_ids'], ['node_1', 'node_2'])

    def test_delete_node_with_destination_ids_merge(self) -> None:
        self.story.add_node('node_3', 'Title 3')
        self.story.story_contents.nodes[0].destination_node_ids = ['node_2']
        self.story.story_contents.nodes[1].destination_node_ids = ['node_3']
        self.story.story_contents.nodes[2].destination_node_ids = []
        self.story.delete_node('node_2')
        self.assertIn(
            'node_3', self.story.story_contents.nodes[0].destination_node_ids
        )

    def test_delete_node_with_duplicate_destination_ids_merge(self) -> None:
        self.story.add_node('node_3', 'Title 3')
        self.story.story_contents.nodes[0].destination_node_ids = [
            'node_2',
            'node_3',
        ]
        self.story.story_contents.nodes[1].destination_node_ids = ['node_3']
        self.story.story_contents.nodes[2].destination_node_ids = []
        self.story.delete_node('node_2')
        self.assertIn(
            'node_3', self.story.story_contents.nodes[0].destination_node_ids
        )

    def test_story_summary_creation(self) -> None:
        curr_time = utils.get_current_utc_datetime()
        story_summary = story_domain.StorySummary(
            'story_id',
            'title',
            'description',
            'en',
            1,
            ['Title 1'],
            '#F8BF74',
            'image.svg',
            'story-frag-two',
            curr_time,
            curr_time,
        )

        expected_dict = {
            'id': 'story_id',
            'title': 'title',
            'description': 'description',
            'language_code': 'en',
            'version': 1,
            'node_titles': ['Title 1'],
            'thumbnail_bg_color': '#F8BF74',
            'thumbnail_filename': 'image.svg',
            'url_fragment': 'story-frag-two',
            'story_model_created_on': utils.get_time_in_millisecs(curr_time),
            'story_model_last_updated': utils.get_time_in_millisecs(curr_time),
        }

        self.assertEqual(story_summary.to_dict(), expected_dict)

    def test_story_export_import_returns_original_object(self) -> None:
        """Checks that to_dict and from_dict preserves all the data within a
        Story during export and import.
        """
        topic_id = utils.generate_random_string(12)
        story = story_domain.Story.create_default_story(
            self.STORY_ID, 'Title', 'Description', topic_id, 'title'
        )
        story_dict = story.to_dict()
        story_from_dict = story_domain.Story.from_dict(
            story_dict, story_version=0
        )
        self.assertEqual(story_from_dict.to_dict(), story_dict)

    def test_validate_arc(self) -> None:
        arc = story_domain.Arc('arc_1', 'Title', 'Description', ['node_1'])
        arc.validate()

    def test_validate_arc_with_duplicate_node_ids(self) -> None:
        arc = story_domain.Arc(
            'arc_1', 'Title', 'Description', ['node_1', 'node_1']
        )
        arc.validate()

    def test_move_node_to_arc_when_node_not_in_any_arc(self) -> None:
        self.story.story_contents.add_arc(
            story_domain.Arc('arc_1', 'Adventure 1', '', ['node_2'])
        )
        self.story.story_contents.move_node_to_arc('node_1', 'arc_1')
        self.assertIn(
            'node_1', self.story.story_contents.get_arc('arc_1').node_ids
        )
        self.assertIn(
            'node_2', self.story.story_contents.get_arc('arc_1').node_ids
        )

    def test_move_node_to_arc_with_invalid_arc_id(self) -> None:
        with self.assertRaisesRegex(
            ValueError,
            'The arc with id nonexistent_arc is not part of this story.',
        ):
            self.story.story_contents.move_node_to_arc(
                'node_1', 'nonexistent_arc'
            )

    def test_delete_node_removes_from_arc(self) -> None:
        self.story.story_contents.add_arc(
            story_domain.Arc('arc_1', 'Adventure 1', '', ['node_2'])
        )
        self.story.delete_node(self.NODE_ID_2)
        self.assertEqual(len(self.story.story_contents.nodes), 1)

    def test_create_arc(self) -> None:
        arc = story_domain.Arc('arc_1', 'Adventure 1', '', ['node_1', 'node_2'])
        self.story.add_arc(arc)
        self.assertIn(arc, self.story.story_contents.arcs)
        self.assertEqual(len(self.story.story_contents.arcs), 1)

    def test_update_arc_property(self) -> None:
        self.story.story_contents.add_arc(
            story_domain.Arc('arc_1', 'Adventure 1', '', ['node_1'])
        )
        self.story.story_contents.get_arc('arc_1').title = 'Updated Title'
        self.story.story_contents.get_arc(
            'arc_1'
        ).description = 'Updated Description'
        self.assertEqual(
            self.story.story_contents.get_arc('arc_1').title, 'Updated Title'
        )
        self.assertEqual(
            self.story.story_contents.get_arc('arc_1').description,
            'Updated Description',
        )


class StorySummaryTests(test_utils.GenericTestBase):
    def setUp(self) -> None:
        super().setUp()
        current_time = utils.get_current_utc_datetime()
        time_in_millisecs = utils.get_time_in_millisecs(current_time)
        self.story_summary_dict = {
            'story_model_created_on': time_in_millisecs,
            'version': 1,
            'story_model_last_updated': time_in_millisecs,
            'description': 'description',
            'title': 'title',
            'node_titles': ['Title 1', 'Title 2'],
            'thumbnail_bg_color': '#F8BF74',
            'thumbnail_filename': 'image.svg',
            'language_code': 'en',
            'id': 'story_id',
            'url_fragment': 'story-summary-frag',
        }

        self.story_summary = story_domain.StorySummary(
            'story_id',
            'title',
            'description',
            'en',
            1,
            ['Title 1', 'Title 2'],
            '#F8BF74',
            'image.svg',
            'story-summary-frag',
            current_time,
            current_time,
        )

    def test_story_summary_gets_created(self) -> None:
        self.assertEqual(self.story_summary.to_dict(), self.story_summary_dict)

    # Here we use MyPy ignore because the signature of this method
    # doesn't match with TestBase._assert_validation_error().
    def _assert_validation_error(self, expected_error_substring: str) -> None:  # type: ignore[override]
        """Checks that the story summary passes validation.

        Args:
            expected_error_substring: str. String that should be a substring
                of the expected error message.
        """
        with self.assertRaisesRegex(
            utils.ValidationError, expected_error_substring
        ):
            self.story_summary.validate()

    # TODO(#13059): Here we use MyPy ignore because after we fully type the
    # codebase we plan to get rid of the tests that intentionally test wrong
    # inputs that we can normally catch by typing.
    def test_thumbnail_filename_validation(self) -> None:
        self.story_summary.thumbnail_filename = []  # type: ignore[assignment]
        self._assert_validation_error(
            'Expected thumbnail filename to be a string, received'
        )

    def test_thumbnail_bg_validation(self) -> None:
        self.story_summary.thumbnail_bg_color = '#FFFFFF'
        self._assert_validation_error(
            'Story thumbnail background color #FFFFFF is not supported.'
        )

    def test_thumbnail_filename_or_thumbnail_bg_color_is_none(self) -> None:
        self.story_summary.thumbnail_bg_color = '#F8BF74'
        self.story_summary.thumbnail_filename = None
        self._assert_validation_error('Story thumbnail image is not provided.')
        self.story_summary.thumbnail_bg_color = None
        self.story_summary.thumbnail_filename = 'test.svg'
        self._assert_validation_error(
            'Story thumbnail background color is not specified.'
        )

    def test_validation_passes_with_valid_properties(self) -> None:
        self.story_summary.validate()

    # TODO(#13059): Here we use MyPy ignore because after we fully type the
    # codebase we plan to get rid of the tests that intentionally test wrong
    # inputs that we can normally catch by typing.
    def test_validation_fails_with_invalid_title(self) -> None:
        self.story_summary.title = 0  # type: ignore[assignment]
        with self.assertRaisesRegex(
            utils.ValidationError, 'Expected title to be a string, received 0'
        ):
            self.story_summary.validate()

    def test_validation_fails_with_empty_title(self) -> None:
        self.story_summary.title = ''
        with self.assertRaisesRegex(
            utils.ValidationError, 'Title field should not be empty'
        ):
            self.story_summary.validate()

    def test_validation_fails_with_empty_url_fragment(self) -> None:
        self.story_summary.url_fragment = ''
        with self.assertRaisesRegex(
            utils.ValidationError,
            'Story Url Fragment field should not be empty',
        ):
            self.story_summary.validate()

    # TODO(#13059): Here we use MyPy ignore because after we fully type the
    # codebase we plan to get rid of the tests that intentionally test wrong
    # inputs that we can normally catch by typing.
    def test_validation_fails_with_nonstring_url_fragment(self) -> None:
        self.story_summary.url_fragment = 0  # type: ignore[assignment]
        with self.assertRaisesRegex(
            utils.ValidationError,
            'Story Url Fragment field must be a string. Received 0.',
        ):
            self.story_summary.validate()

    def test_validation_fails_with_lengthy_url_fragment(self) -> None:
        self.story_summary.url_fragment = 'abcd' * 10
        with self.assertRaisesRegex(
            utils.ValidationError,
            'Story Url Fragment field should not exceed %d characters, '
            'received %s.'
            % (
                constants.MAX_CHARS_IN_STORY_URL_FRAGMENT,
                self.story_summary.url_fragment,
            ),
        ):
            self.story_summary.validate()

    def test_validation_fails_with_invalid_chars_in_url_fragment(self) -> None:
        self.story_summary.url_fragment = 'Abc Def!'
        with self.assertRaisesRegex(
            utils.ValidationError,
            'Story Url Fragment field contains invalid characters. '
            'Only lowercase words separated by hyphens are allowed. '
            'Received Abc Def!.',
        ):
            self.story_summary.validate()

    # TODO(#13059): Here we use MyPy ignore because after we fully type the
    # codebase we plan to get rid of the tests that intentionally test wrong
    # inputs that we can normally catch by typing.
    def test_validation_fails_with_invalid_description(self) -> None:
        self.story_summary.description = 0  # type: ignore[assignment]
        with self.assertRaisesRegex(
            utils.ValidationError,
            'Expected description to be a string, received 0',
        ):
            self.story_summary.validate()

    def test_validation_fails_with_invalid_node_titles(self) -> None:
        # TODO(#13059): Here we use MyPy ignore because after we fully type the
        # codebase we plan to get rid of the tests that intentionally test wrong
        # inputs that we can normally catch by typing.
        self.story_summary.node_titles = '10'  # type: ignore[assignment]
        with self.assertRaisesRegex(
            utils.ValidationError,
            'Expected node_titles to be a list, received \'10\'',
        ):
            self.story_summary.validate()

        # TODO(#13059): Here we use MyPy ignore because after we fully type the
        # codebase we plan to get rid of the tests that intentionally test wrong
        # inputs that we can normally catch by typing.
        self.story_summary.node_titles = [5]  # type: ignore[list-item]
        with self.assertRaisesRegex(
            utils.ValidationError,
            'Expected each chapter title to be a string, received 5',
        ):
            self.story_summary.validate()

    # TODO(#13059): Here we use MyPy ignore because after we fully type the
    # codebase we plan to get rid of the tests that intentionally test wrong
    # inputs that we can normally catch by typing.
    def test_validation_fails_with_invalid_language_code(self) -> None:
        self.story_summary.language_code = 0  # type: ignore[assignment]
        with self.assertRaisesRegex(
            utils.ValidationError,
            'Expected language code to be a string, received 0',
        ):
            self.story_summary.validate()

    def test_validation_fails_with_unallowed_language_code(self) -> None:
        self.story_summary.language_code = 'invalid'
        with self.assertRaisesRegex(
            utils.ValidationError, 'Invalid language code: invalid'
        ):
            self.story_summary.validate()


class StoryPublicationTimelinessTest(test_utils.GenericTestBase):
    """Test the story publication timeliness domain object."""

    def test_story_publication_timeliness_gets_created(self) -> None:
        story_publication_timeliness = story_domain.StoryPublicationTimeliness(
            'story_id', 'Story', 'Topic', ['Chapter 1'], ['Chapter 2']
        )
        self.assertEqual(story_publication_timeliness.id, 'story_id')
        self.assertEqual(story_publication_timeliness.story_name, 'Story')
        self.assertEqual(story_publication_timeliness.topic_name, 'Topic')
        self.assertEqual(
            story_publication_timeliness.overdue_chapters, ['Chapter 1']
        )
        self.assertEqual(
            story_publication_timeliness.upcoming_chapters, ['Chapter 2']
        )


class StoryCommitLogEntryTests(test_utils.GenericTestBase):
    """Tests for the StoryCommitLogEntry domain object."""

    USER_ID: Final = 'uid_%s' % ('a' * feconf.USER_ID_RANDOM_PART_LENGTH)

    def setUp(self) -> None:
        super().setUp()
        self.created_on = datetime.datetime(
            2026, 1, 1, tzinfo=datetime.timezone.utc
        )
        self.last_updated = datetime.datetime(
            2026, 1, 2, tzinfo=datetime.timezone.utc
        )
        self.commit_log_entry = story_domain.StoryCommitLogEntry(
            'abcdefghijkl',
            self.USER_ID,
            feconf.COMMIT_TYPE_CREATE,
            'Created new story.',
            [{'cmd': story_domain.CMD_CREATE_NEW, 'title': 'Title'}],
            1,
            constants.ACTIVITY_STATUS_PRIVATE,
            False,
            True,
            self.created_on,
            self.last_updated,
        )

    # Here we use MyPy ignore because the signature of this method
    # doesn't match with TestBase._assert_validation_error().
    def _assert_validation_error(  # type: ignore[override]
        self, expected_error_substring: str
    ) -> None:
        """Checks that the commit log entry fails validation.

        Args:
            expected_error_substring: str. String that should be a substring
                of the expected error message.
        """
        with self.assertRaisesRegex(
            utils.ValidationError, expected_error_substring
        ):
            self.commit_log_entry.validate()

    def test_valid_story_commit_log_entry_passes_validation(self) -> None:
        self.commit_log_entry.validate()

    def test_to_dict_and_from_dict_round_trip(self) -> None:
        commit_log_entry_dict = self.commit_log_entry.to_dict()
        self.assertEqual(
            commit_log_entry_dict,
            {
                'story_id': 'abcdefghijkl',
                'user_id': self.USER_ID,
                'commit_type': feconf.COMMIT_TYPE_CREATE,
                'commit_message': 'Created new story.',
                'commit_cmds': [
                    {'cmd': story_domain.CMD_CREATE_NEW, 'title': 'Title'}
                ],
                'version': 1,
                'post_commit_status': constants.ACTIVITY_STATUS_PRIVATE,
                'post_commit_community_owned': False,
                'post_commit_is_private': True,
                'created_on': self.created_on,
                'last_updated': self.last_updated,
            },
        )
        self.assertEqual(
            story_domain.StoryCommitLogEntry.from_dict(
                commit_log_entry_dict
            ).to_dict(),
            commit_log_entry_dict,
        )

    def test_get_storage_id(self) -> None:
        self.assertEqual(
            self.commit_log_entry.get_storage_id(), 'story-abcdefghijkl-1'
        )

    def test_non_string_story_id_fails_validation(self) -> None:
        # TODO(#13059): Here we use MyPy ignore because after we fully type
        # the codebase we plan to get rid of the tests that intentionally
        # test wrong inputs that we can normally catch by typing.
        self.commit_log_entry.story_id = 123  # type: ignore[assignment]
        self._assert_validation_error(
            'Expected story_id to be a string, received 123'
        )

    def test_story_id_with_wrong_length_fails_validation(self) -> None:
        self.commit_log_entry.story_id = 'short'
        self._assert_validation_error('Invalid story id.')

    def test_non_string_user_id_fails_validation(self) -> None:
        # TODO(#13059): Here we use MyPy ignore because after we fully type
        # the codebase we plan to get rid of the tests that intentionally
        # test wrong inputs that we can normally catch by typing.
        self.commit_log_entry.user_id = 123  # type: ignore[assignment]
        self._assert_validation_error(
            'Expected user_id to be a valid user ID, received 123'
        )

    def test_invalid_user_id_fails_validation(self) -> None:
        self.commit_log_entry.user_id = 'invalid_user_id'
        self._assert_validation_error(
            'Expected user_id to be a valid user ID, received invalid_user_id'
        )

    def test_system_and_pseudonymous_user_ids_pass_validation(self) -> None:
        self.commit_log_entry.user_id = feconf.SYSTEM_COMMITTER_ID
        self.commit_log_entry.validate()
        self.commit_log_entry.user_id = self.PSEUDONYMOUS_ID
        self.commit_log_entry.validate()

    def test_revert_commit_type_fails_validation(self) -> None:
        self.commit_log_entry.commit_type = feconf.COMMIT_TYPE_REVERT
        self._assert_validation_error(
            'Expected commit_type to be one of .*, received revert'
        )

    def test_none_commit_message_passes_validation(self) -> None:
        self.commit_log_entry.commit_message = None
        self.commit_log_entry.validate()

    def test_non_string_commit_message_fails_validation(self) -> None:
        # TODO(#13059): Here we use MyPy ignore because after we fully type
        # the codebase we plan to get rid of the tests that intentionally
        # test wrong inputs that we can normally catch by typing.
        self.commit_log_entry.commit_message = 123  # type: ignore[assignment]
        self._assert_validation_error(
            'Expected commit_message to be a string or None, received 123'
        )

    def test_non_list_commit_cmds_fails_validation(self) -> None:
        # TODO(#13059): Here we use MyPy ignore because after we fully type
        # the codebase we plan to get rid of the tests that intentionally
        # test wrong inputs that we can normally catch by typing.
        self.commit_log_entry.commit_cmds = {}  # type: ignore[assignment]
        self._assert_validation_error(
            'Expected commit_cmds to be a list, received {}'
        )

    def test_non_dict_commit_cmd_fails_validation(self) -> None:
        # TODO(#13059): Here we use MyPy ignore because after we fully type
        # the codebase we plan to get rid of the tests that intentionally
        # test wrong inputs that we can normally catch by typing.
        self.commit_log_entry.commit_cmds = ['cmd']  # type: ignore[list-item]
        self._assert_validation_error(
            'Expected each commit command to be a dict, received cmd'
        )

    def test_invalid_commit_cmd_fails_validation(self) -> None:
        self.commit_log_entry.commit_cmds = [{'cmd': 'invalid_cmd'}]
        self._assert_validation_error('Commit command .* is not valid')

    def test_non_int_version_fails_validation(self) -> None:
        # TODO(#13059): Here we use MyPy ignore because after we fully type
        # the codebase we plan to get rid of the tests that intentionally
        # test wrong inputs that we can normally catch by typing.
        self.commit_log_entry.version = '1'  # type: ignore[assignment]
        self._assert_validation_error(
            'Expected version to be an int, received 1'
        )

    def test_bool_version_fails_validation(self) -> None:
        self.commit_log_entry.version = True
        self._assert_validation_error(
            'Expected version to be an int, received True'
        )

    def test_non_positive_version_fails_validation(self) -> None:
        self.commit_log_entry.version = 0
        self._assert_validation_error(
            'Expected version to be greater than 0, received 0'
        )

    def test_invalid_post_commit_status_fails_validation(self) -> None:
        self.commit_log_entry.post_commit_status = 'unknown'
        self._assert_validation_error(
            'Expected post_commit_status to be one of .*, received unknown'
        )

    def test_non_bool_post_commit_is_private_fails_validation(self) -> None:
        # TODO(#13059): Here we use MyPy ignore because after we fully type
        # the codebase we plan to get rid of the tests that intentionally
        # test wrong inputs that we can normally catch by typing.
        self.commit_log_entry.post_commit_is_private = (
            None  # type: ignore[assignment]
        )
        self._assert_validation_error(
            'Expected post_commit_is_private to be a bool, received None'
        )

    def test_mismatched_post_commit_is_private_fails_validation(self) -> None:
        self.commit_log_entry.post_commit_is_private = False
        self._assert_validation_error(
            'Expected post_commit_is_private to be True when '
            'post_commit_status is private, received False'
        )

    def test_community_owned_entry_fails_validation(self) -> None:
        self.commit_log_entry.post_commit_community_owned = True
        self._assert_validation_error(
            'Expected post_commit_community_owned to be False, received True'
        )

    def test_none_community_owned_fails_validation(self) -> None:
        # TODO(#13059): Here we use MyPy ignore because after we fully type
        # the codebase we plan to get rid of the tests that intentionally
        # test wrong inputs that we can normally catch by typing.
        self.commit_log_entry.post_commit_community_owned = (
            None  # type: ignore[assignment]
        )
        self._assert_validation_error(
            'Expected post_commit_community_owned to be False, received None'
        )

    def test_edit_and_delete_entries_pass_validation(self) -> None:
        self.commit_log_entry.commit_type = feconf.COMMIT_TYPE_EDIT
        self.commit_log_entry.commit_cmds = [
            {
                'cmd': story_domain.CMD_ADD_STORY_NODE,
                'node_id': 'node_1',
                'title': 'Title 1',
            }
        ]
        self.commit_log_entry.validate()

        self.commit_log_entry.commit_type = feconf.COMMIT_TYPE_DELETE
        self.commit_log_entry.commit_cmds = [{'cmd': feconf.CMD_DELETE_COMMIT}]
        self.commit_log_entry.validate()

    def test_public_post_commit_status_validation(self) -> None:
        self.commit_log_entry.post_commit_status = (
            constants.ACTIVITY_STATUS_PUBLIC
        )
        self.commit_log_entry.post_commit_is_private = False
        self.commit_log_entry.validate()

        self.commit_log_entry.post_commit_is_private = True
        self._assert_validation_error(
            'Expected post_commit_is_private to be False when '
            'post_commit_status is public, received True'
        )

    def test_non_datetime_created_on_fails_validation(self) -> None:
        # TODO(#13059): Here we use MyPy ignore because after we fully type
        # the codebase we plan to get rid of the tests that intentionally
        # test wrong inputs that we can normally catch by typing.
        self.commit_log_entry.created_on = 'today'  # type: ignore[assignment]
        self._assert_validation_error(
            'Expected created_on to be a timezone-aware datetime, '
            'received today'
        )

    def test_naive_created_on_fails_validation(self) -> None:
        self.commit_log_entry.created_on = datetime.datetime(2026, 1, 1)
        self._assert_validation_error(
            'Expected created_on to be a timezone-aware datetime'
        )

    def test_non_datetime_last_updated_fails_validation(self) -> None:
        # TODO(#13059): Here we use MyPy ignore because after we fully type
        # the codebase we plan to get rid of the tests that intentionally
        # test wrong inputs that we can normally catch by typing.
        self.commit_log_entry.last_updated = 'today'  # type: ignore[assignment]
        self._assert_validation_error(
            'Expected last_updated to be a timezone-aware datetime, '
            'received today'
        )

    def test_naive_last_updated_fails_validation(self) -> None:
        self.commit_log_entry.last_updated = datetime.datetime(2026, 1, 2)
        self._assert_validation_error(
            'Expected last_updated to be a timezone-aware datetime'
        )

    def test_aware_non_utc_last_updated_comparison(self) -> None:
        plus_two = datetime.timezone(datetime.timedelta(hours=2))
        self.commit_log_entry.created_on = datetime.datetime(
            2026, 1, 1, 10, 0, tzinfo=datetime.timezone.utc
        )
        self.commit_log_entry.last_updated = datetime.datetime(
            2026, 1, 1, 12, 0, tzinfo=plus_two
        )
        self.commit_log_entry.validate()

        self.commit_log_entry.last_updated = datetime.datetime(
            2026, 1, 1, 11, 59, tzinfo=plus_two
        )
        self._assert_validation_error(
            'Expected last_updated .* to not be earlier than created_on'
        )

    def test_last_updated_before_created_on_fails_validation(self) -> None:
        self.commit_log_entry.last_updated = datetime.datetime(
            2025, 1, 1, tzinfo=datetime.timezone.utc
        )
        self._assert_validation_error(
            'Expected last_updated .* to not be earlier than created_on'
        )
