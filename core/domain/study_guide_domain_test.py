# coding: utf-8
#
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

"""Tests for study guide domain objects."""

from __future__ import annotations

from core import feconf, utils
from core.constants import constants
from core.domain import (
    state_domain,
    study_guide_domain,
    study_guide_domain_errors,
)
from core.tests import test_utils


class StudyGuideSectionDomainUnitTests(test_utils.GenericTestBase):
    """Tests for StudyGuideSection domain objects."""

    def setUp(self) -> None:
        super().setUp()
        self.heading = state_domain.SubtitledUnicode(
            'section_heading_0', 'Test Heading'
        )
        self.content = state_domain.SubtitledHtml(
            'section_content_1', '<p>Test content</p>'
        )
        self.study_guide_section = study_guide_domain.StudyGuideSection(
            self.heading, self.content
        )

    def test_validate_valid_section(self) -> None:
        """Test validation of a valid study guide section."""
        # Should not raise any exception.
        self.study_guide_section.validate()

    def test_create_study_guide_section(self) -> None:
        """Test creation of a study guide section."""
        section = (
            study_guide_domain.StudyGuideSection.create_study_guide_section(
                'section_heading_2',
                'Sample Heading',
                'section_content_3',
                '<p>Sample content</p>',
            )
        )

        self.assertEqual(section.heading.content_id, 'section_heading_2')
        self.assertEqual(section.heading.unicode_str, 'Sample Heading')
        self.assertEqual(section.content.content_id, 'section_content_3')
        self.assertEqual(section.content.html, '<p>Sample content</p>')

    def test_to_dict(self) -> None:
        """Test conversion of study guide section to dictionary."""
        expected_dict = {
            'heading': self.heading.to_dict(),
            'content': self.content.to_dict(),
        }
        self.assertEqual(self.study_guide_section.to_dict(), expected_dict)

    def test_from_dict(self) -> None:
        """Test creation of study guide section from dictionary."""
        section_dict: study_guide_domain.StudyGuideSectionDict = {
            'heading': {
                'content_id': 'section_heading_2',
                'unicode_str': 'Test Heading',
            },
            'content': {
                'content_id': 'section_content_3',
                'html': '<p>Test content</p>',
            },
        }

        section = study_guide_domain.StudyGuideSection.from_dict(section_dict)
        self.assertEqual(section.heading.content_id, 'section_heading_2')
        self.assertEqual(section.heading.unicode_str, 'Test Heading')
        self.assertEqual(section.content.content_id, 'section_content_3')
        self.assertEqual(section.content.html, '<p>Test content</p>')


class StudyGuideDomainUnitTests(test_utils.GenericTestBase):
    """Tests for StudyGuide domain objects."""

    topic_id: str = 'topic_id'
    subtopic_id: int = 1

    def setUp(self) -> None:
        super().setUp()
        self.study_guide = study_guide_domain.StudyGuide.create_study_guide(
            self.subtopic_id,
            self.topic_id,
            'Test Heading',
            '<p>Test content</p>',
        )

    def test_create_study_guide(self) -> None:
        """Test creation of a default study guide."""
        study_guide = study_guide_domain.StudyGuide.create_study_guide(
            2, 'topic_123', 'Sample Heading', '<p>Sample content</p>'
        )

        self.assertEqual(study_guide.id, 'topic_123-2')
        self.assertEqual(study_guide.topic_id, 'topic_123')
        self.assertEqual(len(study_guide.sections), 1)
        self.assertEqual(
            study_guide.sections[0].heading.unicode_str, 'Sample Heading'
        )
        self.assertEqual(
            study_guide.sections[0].content.html, '<p>Sample content</p>'
        )
        self.assertEqual(
            study_guide.language_code, constants.DEFAULT_LANGUAGE_CODE
        )
        self.assertEqual(study_guide.version, feconf.INITIAL_ENTITY_VERSION)

    def test_get_study_guide_id(self) -> None:
        """Test generation of study guide ID."""
        page_id = study_guide_domain.StudyGuide.get_study_guide_id('abc', 5)
        self.assertEqual(page_id, 'abc-5')

    def test_get_subtopic_id_from_study_guide_id(self) -> None:
        """Test extraction of subtopic ID from study guide ID."""
        subtopic_id = self.study_guide.get_subtopic_id_from_study_guide_id()
        self.assertEqual(subtopic_id, self.subtopic_id)

    def test_to_dict(self) -> None:
        """Test conversion of study guide to dictionary."""
        study_guide_dict = self.study_guide.to_dict()

        expected_keys = {
            'id',
            'next_content_id_index',
            'topic_id',
            'sections',
            'sections_schema_version',
            'language_code',
            'version',
        }
        self.assertEqual(set(study_guide_dict.keys()), expected_keys)
        self.assertEqual(
            study_guide_dict['id'], f'{self.topic_id}-{self.subtopic_id}'
        )
        self.assertEqual(study_guide_dict['topic_id'], self.topic_id)

    def test_to_subtopic_page_dict_for_android(self) -> None:
        """Test conversion to Android-compatible format."""
        # Add another section to test concatenation.
        self.study_guide.add_section('Second Heading', '<p>Second content</p>')

        android_dict = self.study_guide.to_subtopic_page_dict_for_android()

        expected_keys = {
            'id',
            'topic_id',
            'page_contents',
            'page_contents_schema_version',
            'language_code',
            'version',
        }
        self.assertEqual(set(android_dict.keys()), expected_keys)

        # Check that HTML is concatenated properly.
        page_contents = android_dict['page_contents']
        self.assertIn('subtitled_html', page_contents)
        self.assertIn('recorded_voiceovers', page_contents)
        self.assertIn('written_translations', page_contents)

        recorded_voiceovers = page_contents['recorded_voiceovers']
        self.assertIn('voiceovers_mapping', recorded_voiceovers)

        written_translations = page_contents['written_translations']
        self.assertIn('translations_mapping', written_translations)

        html_content = page_contents['subtitled_html']['html']
        self.assertIn('<p><strong>Test Heading</strong></p>', html_content)
        self.assertIn('<p>Test content</p>', html_content)
        self.assertIn('<p><strong>Second Heading</strong></p>', html_content)
        self.assertIn('<p>Second content</p>', html_content)

    def test_update_sections(self) -> None:
        """Test updating sections of a study guide."""
        # Adding a section.
        section_to_add = (
            study_guide_domain.StudyGuideSection.create_study_guide_section
        )(
            'section_heading_2',
            'added section heading',
            'section_content_3',
            '<p>added section content</p>',
        )
        old_section = self.study_guide.sections[0]
        new_sections = [old_section, section_to_add]
        self.study_guide.update_sections(new_sections)
        self.assertEqual(len(self.study_guide.sections), 2)
        new_section = self.study_guide.sections[-1]
        self.assertEqual(
            new_section.heading.unicode_str, 'added section heading'
        )
        self.assertEqual(
            new_section.content.html, '<p>added section content</p>'
        )

        # Updating a section.
        section_to_update = (
            study_guide_domain.StudyGuideSection.create_study_guide_section
        )(
            'section_heading_2',
            'updated added section heading',
            'section_content_3',
            '<p>added section content</p>',
        )
        old_section = self.study_guide.sections[0]
        new_sections = [old_section, section_to_update]
        self.study_guide.update_sections(new_sections)
        self.assertEqual(len(self.study_guide.sections), 2)
        new_section = self.study_guide.sections[-1]
        self.assertEqual(
            new_section.heading.unicode_str, 'updated added section heading'
        )
        self.assertEqual(
            new_section.content.html, '<p>added section content</p>'
        )

        # Deleting a section in the middle.
        section_to_update = (
            study_guide_domain.StudyGuideSection.create_study_guide_section
        )(
            'section_heading_2',
            'updated added section heading',
            'section_content_3',
            '<p>added section content</p>',
        )
        new_sections = [section_to_update]
        self.study_guide.update_sections(new_sections)
        self.assertEqual(len(self.study_guide.sections), 1)
        new_section = self.study_guide.sections[0]
        self.assertEqual(
            new_section.heading.unicode_str, 'updated added section heading'
        )
        self.assertEqual(
            new_section.content.html, '<p>added section content</p>'
        )

        # Adding a section.
        section_to_add = (
            study_guide_domain.StudyGuideSection.create_study_guide_section
        )(
            'section_heading_4',
            'another section heading',
            'section_content_5',
            '<p>another section content</p>',
        )
        old_section = self.study_guide.sections[0]
        new_sections = [old_section, section_to_add]
        self.study_guide.update_sections(new_sections)
        self.assertEqual(len(self.study_guide.sections), 2)
        new_section = self.study_guide.sections[-1]
        self.assertEqual(
            new_section.heading.unicode_str, 'another section heading'
        )
        self.assertEqual(
            new_section.content.html, '<p>another section content</p>'
        )

        # Deleting a section in the end.
        section_to_update = (
            study_guide_domain.StudyGuideSection.create_study_guide_section
        )(
            'section_heading_2',
            'updated added section heading',
            'section_content_3',
            '<p>added section content</p>',
        )
        new_sections = [section_to_update]
        self.study_guide.update_sections(new_sections)
        self.assertEqual(len(self.study_guide.sections), 1)
        new_section = self.study_guide.sections[0]
        self.assertEqual(
            new_section.heading.unicode_str, 'updated added section heading'
        )
        self.assertEqual(
            new_section.content.html, '<p>added section content</p>'
        )

    def test_add_section(self) -> None:
        """Test adding a new section to the study guide."""
        initial_count = len(self.study_guide.sections)
        self.study_guide.add_section('New Heading', '<p>New content</p>')

        self.assertEqual(len(self.study_guide.sections), initial_count + 1)
        new_section = self.study_guide.sections[-1]
        self.assertEqual(new_section.heading.unicode_str, 'New Heading')
        self.assertEqual(new_section.content.html, '<p>New content</p>')

    def test_delete_section(self) -> None:
        """Test deleting a section from the study guide."""
        # Add a second section first.
        self.study_guide.add_section('Second Heading', '<p>Second content</p>')

        # Get the content IDs of the first section.
        old_section = self.study_guide.sections[1]
        heading_content_id = old_section.heading.content_id
        content_content_id = old_section.content.content_id

        initial_count = len(self.study_guide.sections)
        self.study_guide.delete_section(heading_content_id, content_content_id)

        self.assertEqual(len(self.study_guide.sections), initial_count - 1)
        # The remaining section should be the second one.
        self.assertEqual(
            self.study_guide.sections[0].heading.unicode_str, 'Test Heading'
        )

    def test_delete_section_with_invalid_content_ids(self) -> None:
        """Test deleting a section with invalid content IDs raises exception."""
        with self.assertRaisesRegex(
            Exception,
            (
                'Invalid section content_ids: heading=invalid_heading, '
                'content=invalid_content'
            ),
        ):
            self.study_guide.delete_section(
                'invalid_heading', 'invalid_content'
            )

    def test_update_section_heading(self) -> None:
        """Test updating a section heading."""
        self.study_guide.add_section('Second Heading', '<p>Second content</p>')
        old_section = self.study_guide.sections[1]
        old_content_id = old_section.heading.content_id
        new_heading = 'Updated Heading'

        self.study_guide.update_section_heading(new_heading, old_content_id)

        updated_section = self.study_guide.sections[1]
        self.assertEqual(updated_section.heading.unicode_str, 'Updated Heading')

    def test_update_section_heading_with_invalid_content_id(self) -> None:
        """Test updating section heading with invalid
        content ID raises exception.
        """
        new_heading = 'Updated Heading'

        with self.assertRaisesRegex(
            Exception, 'Invalid heading content_id: invalid_id'
        ):
            self.study_guide.update_section_heading(new_heading, 'invalid_id')

    def test_update_section_content(self) -> None:
        """Test updating a section's content."""
        # Add a second section to have multiple sections to test with.
        self.study_guide.add_section('Second Heading', '<p>Second content</p>')

        old_section = self.study_guide.sections[1]
        old_content_id = old_section.content.content_id

        new_content = '<p>Updated content</p>'

        self.study_guide.update_section_content(new_content, old_content_id)

        updated_section = self.study_guide.sections[1]
        self.assertEqual(updated_section.content.html, '<p>Updated content</p>')

    def test_update_section_content_with_invalid_content_id(self) -> None:
        """Test updating section content with invalid content ID
        raises exception.
        """
        new_content = '<p>Updated content</p>'

        with self.assertRaisesRegex(
            Exception, 'Invalid content content_id: invalid_id'
        ):
            self.study_guide.update_section_content(new_content, 'invalid_id')

    def test_topic_id_validation(self) -> None:
        """Test validation of topic_id field."""
        # Here we use MyPy ignore because we are assigning an integer
        # value where string is expected, and this is done to replace
        # the stored instance with an integer in order to trigger the
        # validation error during update.
        self.study_guide.topic_id = 1  # type: ignore[assignment]
        with self.assertRaisesRegex(
            study_guide_domain_errors.InvalidTopicIdError,
            'Expected topic_id to be a string',
        ):
            self.study_guide.validate()

        self.study_guide.topic_id = ''
        with self.assertRaisesRegex(
            study_guide_domain_errors.InvalidTopicIdError,
            'Expected topic_id to be a non-empty string, received \'\'',
        ):
            self.study_guide.validate()

        self.study_guide.topic_id = '   '
        with self.assertRaisesRegex(
            study_guide_domain_errors.InvalidTopicIdError,
            'Expected topic_id to be a non-empty string, received \'   \'',
        ):
            self.study_guide.validate()

        # Here we use MyPy ignore because we are assigning None where a string
        # is expected in order to trigger the validation error.
        self.study_guide.topic_id = None  # type: ignore[assignment]
        with self.assertRaisesRegex(
            study_guide_domain_errors.InvalidTopicIdError,
            'Expected topic_id to be a string',
        ):
            self.study_guide.validate()

    def test_version_validation(self) -> None:
        """Test validation of version field."""
        # Version 0 is valid on domain objects before the first save.
        self.study_guide.version = 0
        self.study_guide.validate()

        # Here we use MyPy ignore because we are assigning a string
        # value where an integer is expected, and this is done to
        # replace the stored instance with a string in order to
        # trigger the validation error during update.
        self.study_guide.version = 'invalid_version'  # type: ignore[assignment]
        with self.assertRaisesRegex(
            study_guide_domain_errors.InvalidVersionError,
            'Expected version number to be an int',
        ):
            self.study_guide.validate()

        self.study_guide.version = True
        with self.assertRaisesRegex(
            study_guide_domain_errors.InvalidVersionError,
            'Expected version number to be an int',
        ):
            self.study_guide.validate()

        self.study_guide.version = -1
        with self.assertRaisesRegex(
            study_guide_domain_errors.InvalidVersionError,
            'Expected version number to be non-negative',
        ):
            self.study_guide.validate()

    def test_next_content_id_index_validation(self) -> None:
        """Test validation of next_content_id_index field."""
        # Here we use MyPy ignore because we are assigning a string
        # value where an integer is expected in order to trigger the
        # validation error.
        self.study_guide.next_content_id_index = 'invalid'  # type: ignore[assignment]
        with self.assertRaisesRegex(
            study_guide_domain_errors.InvalidNextContentIdIndexError,
            'Expected next_content_id_index to be an int',
        ):
            self.study_guide.validate()

        self.study_guide.next_content_id_index = True
        with self.assertRaisesRegex(
            study_guide_domain_errors.InvalidNextContentIdIndexError,
            'Expected next_content_id_index to be an int',
        ):
            self.study_guide.validate()

        self.study_guide.next_content_id_index = -1
        with self.assertRaisesRegex(
            study_guide_domain_errors.InvalidNextContentIdIndexError,
            'Expected next_content_id_index to be non-negative',
        ):
            self.study_guide.validate()

        # Section content IDs are section_heading_0 and section_content_1, so
        # next_content_id_index must be strictly greater than 1.
        self.study_guide.next_content_id_index = 1
        with self.assertRaisesRegex(
            study_guide_domain_errors.InvalidNextContentIdIndexError,
            r'Expected next_content_id_index \(1\) to be greater than '
            'content id index in section_content_1',
        ):
            self.study_guide.validate()

        # Heading content ID index must also be strictly less than next index.
        self.study_guide.sections[0].heading.content_id = 'section_heading_2'
        self.study_guide.sections[0].content.content_id = 'section_content_0'
        self.study_guide.next_content_id_index = 2
        with self.assertRaisesRegex(
            study_guide_domain_errors.InvalidNextContentIdIndexError,
            r'Expected next_content_id_index \(2\) to be greater than '
            'content id index in section_heading_2',
        ):
            self.study_guide.validate()

        # Excessively long ASCII digit suffix must not crash int() conversion.
        long_content_id = 'section_content_%s' % ('9' * 5000)
        self.study_guide.sections[0].heading.content_id = 'section_heading_0'
        self.study_guide.sections[0].content.content_id = long_content_id
        self.study_guide.next_content_id_index = 2
        with self.assertRaisesRegex(
            study_guide_domain_errors.InvalidNextContentIdIndexError,
            r'Expected next_content_id_index \(2\) to be greater than '
            'content id index in section_content_',
        ):
            self.study_guide.validate()

        # Non-ASCII digits and non-section prefixes must not crash validation.
        self.study_guide.sections[
            0
        ].heading.content_id = 'section_heading_\u00b2'
        self.study_guide.sections[0].content.content_id = 'custom_id_99'
        self.study_guide.next_content_id_index = 0
        self.study_guide.validate()

        self.study_guide.next_content_id_index = 0
        self.study_guide.sections = []
        self.study_guide.validate()

    def test_sections_validation(self) -> None:
        """Test validation of sections list, elements, and duplicate IDs."""
        # Here we use MyPy ignore because we are assigning a dict where a list
        # is expected in order to trigger the validation error.
        self.study_guide.sections = {}  # type: ignore[assignment]
        with self.assertRaisesRegex(
            study_guide_domain_errors.InvalidSectionsError,
            'Expected sections to be a list',
        ):
            self.study_guide.validate()

        # Here we use MyPy ignore because we are assigning a string element
        # where StudyGuideSection is expected in order to trigger the error.
        self.study_guide.sections = ['invalid']  # type: ignore[list-item]
        with self.assertRaisesRegex(
            study_guide_domain_errors.InvalidSectionsError,
            'Expected each section to be a StudyGuideSection',
        ):
            self.study_guide.validate()

        # Duplicate content_id within a single section.
        self.study_guide.sections = [
            study_guide_domain.StudyGuideSection.create_study_guide_section(
                'section_heading_0', 'Heading', 'section_heading_0', '<p>Hi</p>'
            )
        ]
        self.study_guide.next_content_id_index = 2
        with self.assertRaisesRegex(
            study_guide_domain_errors.InvalidSectionsError,
            'Duplicate content_id \'section_heading_0\' found',
        ):
            self.study_guide.validate()

        # Duplicate content_id across two sections.
        self.study_guide.sections = [
            study_guide_domain.StudyGuideSection.create_study_guide_section(
                'section_heading_0', 'H1', 'section_content_1', '<p>C1</p>'
            ),
            study_guide_domain.StudyGuideSection.create_study_guide_section(
                'section_heading_0', 'H2', 'section_content_2', '<p>C2</p>'
            ),
        ]
        self.study_guide.next_content_id_index = 3
        with self.assertRaisesRegex(
            study_guide_domain_errors.InvalidSectionsError,
            'Duplicate content_id \'section_heading_0\' found',
        ):
            self.study_guide.validate()

    def test_schema_version_checked_before_sections(self) -> None:
        """Test schema version error precedes section validation errors."""
        self.study_guide.sections_schema_version = 0
        # Here we use MyPy ignore because we are assigning a dict where a list
        # is expected to verify schema version is validated first.
        self.study_guide.sections = {}  # type: ignore[assignment]
        with self.assertRaisesRegex(
            study_guide_domain_errors.InvalidSectionsSchemaVersionError,
            'Expected sections schema version to be %s'
            % feconf.CURRENT_STUDY_GUIDE_SECTIONS_SCHEMA_VERSION,
        ):
            self.study_guide.validate()

    def test_sections_schema_version_type_validation(self) -> None:
        """Test validation of sections schema version type."""
        # Here we use MyPy ignore because we are assigning a string
        # value where an integer is expected, and this is done to
        # replace the stored instance with a string in order to
        # trigger the validation error during update.
        self.study_guide.sections_schema_version = 'invalid_version'  # type: ignore[assignment]
        with self.assertRaisesRegex(
            study_guide_domain_errors.InvalidSectionsSchemaVersionError,
            'Expected sections schema version to be an integer',
        ):
            self.study_guide.validate()

        self.study_guide.sections_schema_version = True
        with self.assertRaisesRegex(
            study_guide_domain_errors.InvalidSectionsSchemaVersionError,
            'Expected sections schema version to be an integer',
        ):
            self.study_guide.validate()

    def test_sections_schema_version_value_validation(self) -> None:
        """Test validation of sections schema version value."""
        self.study_guide.sections_schema_version = 0
        with self.assertRaisesRegex(
            study_guide_domain_errors.InvalidSectionsSchemaVersionError,
            'Expected sections schema version to be %s'
            % feconf.CURRENT_STUDY_GUIDE_SECTIONS_SCHEMA_VERSION,
        ):
            self.study_guide.validate()

    def test_language_code_validation(self) -> None:
        """Test validation of language_code field."""
        # Here we use MyPy ignore because we are assigning an integer
        # value where string is expected, and this is done to replace
        # the stored instance with an integer in order to trigger the
        # validation error during update.
        self.study_guide.language_code = 0  # type: ignore[assignment]
        with self.assertRaisesRegex(
            study_guide_domain_errors.InvalidLanguageCodeError,
            'Expected language code to be a string',
        ):
            self.study_guide.validate()

        self.study_guide.language_code = 'xz'
        with self.assertRaisesRegex(
            study_guide_domain_errors.InvalidLanguageCodeError,
            'Invalid language code',
        ):
            self.study_guide.validate()


class StudyGuideChangeDomainUnitTests(test_utils.GenericTestBase):
    """Tests for StudyGuideChange domain objects."""

    def test_study_guide_change_object_with_missing_cmd(self) -> None:
        """Test StudyGuideChange with missing cmd raises validation error."""
        with self.assertRaisesRegex(
            utils.ValidationError, 'Missing cmd key in change dict'
        ):
            study_guide_domain.StudyGuideChange({'invalid': 'data'})

    def test_study_guide_change_object_with_invalid_cmd(self) -> None:
        """Test StudyGuideChange with invalid cmd raises validation error."""
        with self.assertRaisesRegex(
            utils.ValidationError, 'Command invalid is not allowed'
        ):
            study_guide_domain.StudyGuideChange({'cmd': 'invalid'})

    def test_study_guide_change_object_with_missing_attributes(self) -> None:
        """Test StudyGuideChange with missing required attributes."""
        with self.assertRaisesRegex(
            utils.ValidationError,
            'The following required attributes are missing',
        ):
            study_guide_domain.StudyGuideChange(
                {
                    'cmd': study_guide_domain.CMD_UPDATE_STUDY_GUIDE_PROPERTY,
                    'property_name': 'sections_heading',
                }
            )

    def test_study_guide_change_object_with_extra_attributes(self) -> None:
        """Test StudyGuideChange with extra attributes."""
        with self.assertRaisesRegex(
            utils.ValidationError,
            'The following extra attributes are present: invalid',
        ):
            study_guide_domain.StudyGuideChange(
                {
                    'cmd': study_guide_domain.CMD_CREATE_NEW,
                    'topic_id': 'topic_id',
                    'subtopic_id': 1,
                    'invalid': 'invalid',
                }
            )

    def test_study_guide_change_object_with_invalid_property(self) -> None:
        """Test StudyGuideChange with invalid property name."""
        with self.assertRaisesRegex(
            utils.ValidationError,
            'Value for property_name in cmd update_study_guide_property: '
            'invalid is not allowed',
        ):
            study_guide_domain.StudyGuideChange(
                {
                    'cmd': study_guide_domain.CMD_UPDATE_STUDY_GUIDE_PROPERTY,
                    'subtopic_id': 1,
                    'property_name': 'invalid',
                    'old_value': {
                        'content_id': 'section_heading_0',
                        'unicode_str': 'old',
                    },
                    'new_value': {
                        'content_id': 'section_heading_2',
                        'unicode_str': 'new',
                    },
                }
            )

    def test_create_new_study_guide_change(self) -> None:
        """Test creation of CreateNewStudyGuideCmd."""
        change_object = study_guide_domain.StudyGuideChange(
            {'cmd': 'create_new', 'topic_id': 'topic_id', 'subtopic_id': 1}
        )

        self.assertEqual(change_object.cmd, study_guide_domain.CMD_CREATE_NEW)
        self.assertEqual(change_object.topic_id, 'topic_id')
        self.assertEqual(change_object.subtopic_id, 1)

    def test_update_study_guide_property_sections_heading_change(self) -> None:
        """Test creation of UpdateStudyGuidePropertySectionsHeadingCmd."""

        change_object = study_guide_domain.StudyGuideChange(
            {
                'cmd': 'update_study_guide_property',
                'subtopic_id': 1,
                'property_name': 'sections_heading',
                'old_value': {
                    'content_id': 'section_heading_0',
                    'unicode_str': 'Old Heading',
                },
                'new_value': {
                    'content_id': 'section_heading_2',
                    'unicode_str': 'New Heading',
                },
            }
        )

        self.assertEqual(
            change_object.cmd,
            study_guide_domain.CMD_UPDATE_STUDY_GUIDE_PROPERTY,
        )
        self.assertEqual(change_object.subtopic_id, 1)
        self.assertEqual(change_object.property_name, 'sections_heading')
        self.assertEqual(
            change_object.old_value,
            {'content_id': 'section_heading_0', 'unicode_str': 'Old Heading'},
        )
        self.assertEqual(
            change_object.new_value,
            {'content_id': 'section_heading_2', 'unicode_str': 'New Heading'},
        )

    def test_update_study_guide_property_sections_content_change(self) -> None:
        """Test creation of UpdateStudyGuidePropertySectionsContentCmd."""

        change_object = study_guide_domain.StudyGuideChange(
            {
                'cmd': 'update_study_guide_property',
                'subtopic_id': 1,
                'property_name': 'sections_content',
                'old_value': {
                    'content_id': 'section_content_1',
                    'html': '<p>Old content</p>',
                },
                'new_value': {
                    'content_id': 'section_content_3',
                    'html': '<p>New content</p>',
                },
            }
        )

        self.assertEqual(
            change_object.cmd,
            study_guide_domain.CMD_UPDATE_STUDY_GUIDE_PROPERTY,
        )
        self.assertEqual(change_object.subtopic_id, 1)
        self.assertEqual(change_object.property_name, 'sections_content')
        self.assertEqual(
            change_object.old_value,
            {'content_id': 'section_content_1', 'html': '<p>Old content</p>'},
        )
        self.assertEqual(
            change_object.new_value,
            {'content_id': 'section_content_3', 'html': '<p>New content</p>'},
        )

    def test_migrate_study_guide_sections_schema_change(self) -> None:
        """Test creation of migration command."""
        change_object = study_guide_domain.StudyGuideChange(
            {
                'cmd': 'migrate_study_guide_sections_schema_to_latest_version',
                'from_version': 1,
                'to_version': 2,
            }
        )

        self.assertEqual(
            change_object.cmd,
            (
                study_guide_domain.CMD_MIGRATE_STUDY_GUIDE_SECTIONS_SCHEMA_TO_LATEST_VERSION
            ),
        )
        self.assertEqual(change_object.from_version, 1)
        self.assertEqual(change_object.to_version, 2)

    def test_to_dict(self) -> None:
        """Test StudyGuideChange to_dict method."""
        change_object = study_guide_domain.StudyGuideChange(
            {'cmd': 'create_new', 'topic_id': 'topic_id', 'subtopic_id': 1}
        )
        self.assertEqual(
            change_object.to_dict(),
            {'cmd': 'create_new', 'topic_id': 'topic_id', 'subtopic_id': 1},
        )


class StudyGuideSummaryDomainUnitTests(test_utils.GenericTestBase):
    """Tests for StudyGuideSummary domain objects."""

    SUBTOPIC_ID = 1
    SUBTOPIC_TITLE = 'subtopic_title'
    PARENT_TOPIC_ID = 'topic_id'
    PARENT_TOPIC_NAME = 'topic_title'
    SUBTOPIC_MASTERY = 0.75

    def setUp(self) -> None:
        super().setUp()
        self.study_guide_summary = study_guide_domain.StudyGuideSummary(
            self.SUBTOPIC_ID,
            self.SUBTOPIC_TITLE,
            self.PARENT_TOPIC_ID,
            self.PARENT_TOPIC_NAME,
            'thumbnail_filename',
            'blue',
            self.SUBTOPIC_MASTERY,
            'topic-url',
            'classroom-url',
        )

    def test_to_dict(self) -> None:
        """Test StudyGuideSummary to_dict method."""
        study_guide_summary_dict = self.study_guide_summary.to_dict()

        expected_dict = {
            'subtopic_id': self.SUBTOPIC_ID,
            'subtopic_title': self.SUBTOPIC_TITLE,
            'parent_topic_id': self.PARENT_TOPIC_ID,
            'parent_topic_name': self.PARENT_TOPIC_NAME,
            'thumbnail_filename': 'thumbnail_filename',
            'thumbnail_bg_color': 'blue',
            'subtopic_mastery': self.SUBTOPIC_MASTERY,
            'parent_topic_url_fragment': 'topic-url',
            'classroom_url_fragment': 'classroom-url',
        }

        self.assertEqual(study_guide_summary_dict, expected_dict)

    def test_to_dict_with_none_values(self) -> None:
        """Test StudyGuideSummary to_dict with None values."""
        study_guide_summary = study_guide_domain.StudyGuideSummary(
            self.SUBTOPIC_ID,
            self.SUBTOPIC_TITLE,
            self.PARENT_TOPIC_ID,
            self.PARENT_TOPIC_NAME,
            None,
            None,
            None,
            None,
            None,
        )

        study_guide_summary_dict = study_guide_summary.to_dict()

        expected_dict = {
            'subtopic_id': self.SUBTOPIC_ID,
            'subtopic_title': self.SUBTOPIC_TITLE,
            'parent_topic_id': self.PARENT_TOPIC_ID,
            'parent_topic_name': self.PARENT_TOPIC_NAME,
            'thumbnail_filename': None,
            'thumbnail_bg_color': None,
            'subtopic_mastery': None,
            'parent_topic_url_fragment': None,
            'classroom_url_fragment': None,
        }

        self.assertEqual(study_guide_summary_dict, expected_dict)
