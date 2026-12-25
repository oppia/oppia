# coding: utf-8
#
# Copyright 2025 The Oppia Authors. All Rights Reserved.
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

"""Domain objects for the pages for study guides, and related models."""

from __future__ import annotations

import re

from core import feconf
from core.constants import constants
from core.domain import (
    change_domain,
    state_domain,
    study_guide_domain_errors,
    translation_domain,
)

from typing import (
    Any,
    Callable,
    Dict,
    Final,
    List,
    Literal,
    Optional,
    TypedDict,
    Union,
)

STUDY_GUIDE_PROPERTY_SECTIONS: Final = 'sections'
SECTION_CONTENT_ID_REGEX: Final = re.compile(
    r'\Asection_(?:heading|content)_([0-9]+)\Z'
)

# These will be deprecated once we shift to using just study guides.
STUDY_GUIDE_PROPERTY_SECTIONS_HEADING: Final = 'sections_heading'
STUDY_GUIDE_PROPERTY_SECTIONS_CONTENT: Final = 'sections_content'


CMD_CREATE_NEW: Final = 'create_new'
# This takes additional 'heading_plaintext' and 'content_html' parameters.
# These take additional 'property_name', 'new_value' and 'old_value' parameters.
CMD_UPDATE_STUDY_GUIDE_PROPERTY: Final = 'update_study_guide_property'
CMD_MIGRATE_STUDY_GUIDE_SECTIONS_SCHEMA_TO_LATEST_VERSION: Final = (
    'migrate_study_guide_sections_schema_to_latest_version'
)


class StudyGuideChange(change_domain.BaseChange):
    """Domain object for changes made to study_guide object.

    The allowed commands, together with the attributes:
        - 'create_new' (with topic_id, subtopic_id).
        - 'update_study_guide_property' (
            with property_name, new_value, old_value, subtopic_id).
    """

    # The allowed list of study guide properties which can be used in
    # update_study_guide_property command.
    STUDY_GUIDE_PROPERTIES: List[str] = [
        STUDY_GUIDE_PROPERTY_SECTIONS,
        STUDY_GUIDE_PROPERTY_SECTIONS_HEADING,
        STUDY_GUIDE_PROPERTY_SECTIONS_CONTENT,
    ]

    ALLOWED_COMMANDS: List[feconf.ValidCmdDict] = [
        {
            'name': CMD_CREATE_NEW,
            'required_attribute_names': ['topic_id', 'subtopic_id'],
            'optional_attribute_names': [],
            'user_id_attribute_names': [],
            'allowed_values': {},
            'deprecated_values': {},
        },
        {
            'name': CMD_UPDATE_STUDY_GUIDE_PROPERTY,
            'required_attribute_names': [
                'property_name',
                'new_value',
                'old_value',
                'subtopic_id',
            ],
            'optional_attribute_names': [],
            'user_id_attribute_names': [],
            'allowed_values': {'property_name': STUDY_GUIDE_PROPERTIES},
            'deprecated_values': {},
        },
        {
            'name': CMD_MIGRATE_STUDY_GUIDE_SECTIONS_SCHEMA_TO_LATEST_VERSION,
            'required_attribute_names': ['from_version', 'to_version'],
            'optional_attribute_names': [],
            'user_id_attribute_names': [],
            'allowed_values': {},
            'deprecated_values': {},
        },
    ]


AllowedUpdateStudyGuidePropertyCmdTypes = Union[
    state_domain.SubtitledUnicodeDict,
    state_domain.SubtitledHtmlDict,
]


class CreateNewStudyGuideCmd(StudyGuideChange):
    """Class representing the StudyGuideChange's
    CMD_CREATE_NEW command.
    """

    topic_id: str
    subtopic_id: int


class UpdateStudyGuidePropertyCmd(StudyGuideChange):
    """Class representing the StudyGuideChange's
    CMD_UPDATE_STUDY_GUIDE_PROPERTY command.
    """

    subtopic_id: int
    property_name: str
    new_value: (
        List[StudyGuideSectionDict] | AllowedUpdateStudyGuidePropertyCmdTypes
    )
    old_value: (
        List[StudyGuideSectionDict] | AllowedUpdateStudyGuidePropertyCmdTypes
    )


class UpdateStudyGuidePropertySectionsHeadingCmd(StudyGuideChange):
    """Class representing the StudyGuideChange's
    CMD_UPDATE_STUDY_GUIDE_PROPERTY command with
    STUDY_GUIDE_PROPERTY_SECTIONS_HEADING as
    allowed value.
    """

    subtopic_id: int
    property_name: Literal['sections_heading']
    new_value: str
    old_value: str


class UpdateStudyGuidePropertySectionsContentCmd(StudyGuideChange):
    """Class representing the StudyGuideChange's
    CMD_UPDATE_STUDY_GUIDE_PROPERTY command with
    STUDY_GUIDE_PROPERTY_SECTIONS_CONTENT as
    allowed value.
    """

    subtopic_id: int
    property_name: Literal['sections_content']
    new_value: state_domain.SubtitledHtmlDict
    old_value: state_domain.SubtitledHtmlDict


class StudyGuideSectionDict(TypedDict):
    """Dictionary representing the StudyGuideSectionDict object."""

    heading: state_domain.SubtitledUnicodeDict
    content: state_domain.SubtitledHtmlDict


class VersionedStudyGuideSectionsDict(TypedDict):
    """Dictionary representing the versioned StudyGuideSectionsDict object."""

    schema_version: int
    sections: List[StudyGuideSectionDict]


class StudyGuideSection:
    """Domain object for the section of a study guide."""

    def __init__(
        self,
        heading: state_domain.SubtitledUnicode,
        content: state_domain.SubtitledHtml,
    ) -> None:
        """Constructs a StudyGuideSection domain object.

        Args:
            heading: SubtitledUnicode. The heading of the section being
                displayed on the page.
            content: SubtitledHtml. The content of the section being displayed
                on the page.
        """
        self.heading = heading
        self.content = content

    def validate(self) -> None:
        """Validates the StudyGuideSectionObject, verifying that all
        fields are of the correct type.
        """
        self.heading.validate()
        self.content.validate()

    @classmethod
    def create_study_guide_section(
        cls,
        heading_content_id: str,
        heading_plaintext: str,
        content_content_id: str,
        content_html: str,
    ) -> StudyGuideSection:
        """Creates a default study guide section object.

        Returns:
            StudyGuideSection. A default object.
        """
        return cls(
            state_domain.SubtitledUnicode(
                heading_content_id, heading_plaintext
            ),
            state_domain.SubtitledHtml(content_content_id, content_html),
        )

    def to_dict(self) -> StudyGuideSectionDict:
        """Returns a dict representing this StudyGuideSection domain object.

        Returns:
            dict. A dict, mapping all fields of StudyGuideSection instance.
        """
        return {
            'heading': self.heading.to_dict(),
            'content': self.content.to_dict(),
        }

    @classmethod
    def from_dict(
        cls, section_dict: StudyGuideSectionDict
    ) -> StudyGuideSection:
        """Creates a study guide section object from a dictionary.

        Args:
            section_dict: dict. The dict representation of
                StudyGuideSection object.

        Returns:
            StudyGuideSection. The corresponding object.
        """
        heading = state_domain.SubtitledUnicode.from_dict(
            section_dict['heading']
        )
        content = state_domain.SubtitledHtml.from_dict(section_dict['content'])
        heading.validate()
        content.validate()
        return cls(heading, content)


class StudyGuideDict(TypedDict):
    """Dictionary representing the StudyGuide object."""

    id: str
    topic_id: str
    sections: List[StudyGuideSectionDict]
    sections_schema_version: int
    next_content_id_index: int
    language_code: str
    version: int


class StudyGuidePageContentsDict(TypedDict):
    """Dictionary representing the Android Study Guide
    PageContents object.
    """

    subtitled_html: state_domain.SubtitledHtmlDict
    # Here we use type Any because dict 'recorded_voiceovers' is a
    # legacy field that will always be empty for study guides.
    recorded_voiceovers: Dict[str, Any]
    # Here we use type Any because dict 'written_translations' is a
    # legacy field that will always be empty for study guides.
    written_translations: Dict[str, Any]


class StudyGuideAndroidDict(TypedDict):
    """Dictionary representing the Android StudyGuide object."""

    id: str
    topic_id: str
    page_contents: StudyGuidePageContentsDict
    page_contents_schema_version: int
    language_code: str
    version: int


class StudyGuide:
    """Domain object for a Study Guide."""

    def __init__(
        self,
        study_guide_id: str,
        topic_id: str,
        sections: List[StudyGuideSection],
        sections_schema_version: int,
        next_content_id_index: int,
        language_code: str,
        version: int,
    ) -> None:
        """Constructs a StudyGuide domain object.

        Args:
            study_guide_id: str. The unique ID of the study guide.
            topic_id: str. The ID of the topic that the subtopic containing
                this study guide is a part of.
            sections: StudyGuideSection. List of sections consisting of heading
                and content pairs of the to be shown to the user.
            sections_schema_version: int. The schema version for the sections
                object.
            next_content_id_index: int. The content id for the next created
                section.
            language_code: str. The ISO 639-1 code for the language this
                study guide is written in.
            version: int. The current version of the study guide.
        """
        self.id = study_guide_id
        self.next_content_id_index = next_content_id_index
        self.topic_id = topic_id
        self.sections = sections
        self.sections_schema_version = sections_schema_version
        self.language_code = language_code
        self.version = version

    def to_dict(self) -> StudyGuideDict:
        """Returns a dict representing this StudyGuide domain object.

        Returns:
            dict. A dict, mapping all fields of StudyGuide instance.
        """
        sections_dicts = []
        for section in self.sections:
            sections_dicts.append(section.to_dict())
        return {
            'id': self.id,
            'next_content_id_index': self.next_content_id_index,
            'topic_id': self.topic_id,
            'sections': sections_dicts,
            'sections_schema_version': self.sections_schema_version,
            'language_code': self.language_code,
            'version': self.version,
        }

    def to_subtopic_page_dict_for_android(self) -> StudyGuideAndroidDict:
        """Returns a dict formatted for Android compatibility.

        Returns:
            dict. A dictionary containing the study guide data formatted
            for Android with a single 'subtitled_html' field.
        """
        concatenated_html_parts = []

        for section in self.sections:
            section_dict = section.to_dict()
            heading_html = (
                '<p><strong>%s</strong></p>'
                % section_dict['heading']['unicode_str']
            )
            concatenated_html_parts.append(heading_html)
            concatenated_html_parts.append(section_dict['content']['html'])

        concatenated_html = '\n\n'.join(concatenated_html_parts)

        return {
            'id': self.id,
            'topic_id': self.topic_id,
            'page_contents': {
                'subtitled_html': {
                    'content_id': 'content',
                    'html': concatenated_html,
                },
                'recorded_voiceovers': {'voiceovers_mapping': {}},
                'written_translations': {'translations_mapping': {}},
            },
            'page_contents_schema_version': self.sections_schema_version,
            'language_code': self.language_code,
            'version': self.version,
        }

    # Remove no cover comment once migrations for study guides are available.
    @classmethod
    def update_sections_from_model(
        cls,
        versioned_sections: VersionedStudyGuideSectionsDict,
        current_version: int,
    ) -> None:  # pragma: no cover
        """Converts the sections in the sections list contained
        in the given versioned_sections dict from current_version to
        current_version + 1. Note that the versioned_sections being
        passed in is modified in-place.

        Args:
            versioned_sections: dict. A dict with two keys:
                - schema_version: str. The schema version for the
                    sections dict.
                - sections: List. The list comprising of the study guide
                    section dicts.
            current_version: int. The current schema version of sections.
        """
        versioned_sections['schema_version'] = current_version + 1

        for i, _ in enumerate(versioned_sections['sections']):
            conversion_fn = getattr(
                cls,
                '_convert_section_v%s_dict_to_v%s_dict'
                % (current_version, current_version + 1),
            )
            versioned_sections['sections'][i] = conversion_fn(
                versioned_sections['sections'][i]
            )

    # Remove no cover comment once migrations for study guides are available.
    @classmethod
    def convert_html_fields_in_study_guide_section(
        cls,
        study_guide_section_dict: StudyGuideSectionDict,
        conversion_fn: Callable[[str], str],
    ) -> StudyGuideSectionDict:  # pragma: no cover
        """Applies a conversion function on all the html strings in a study
        guide section to migrate them to a desired state.

        Args:
            study_guide_section_dict: dict. The dict containing the
                study guide section.
            conversion_fn: function. The conversion function to be applied on
                the study_guide_section_dict.

        Returns:
            dict. The converted subtopic_page_contents_dict.
        """
        study_guide_section_dict['content']['html'] = conversion_fn(
            study_guide_section_dict['content']['html']
        )
        return study_guide_section_dict

    # Remove no cover comment once migrations for study guides are available.
    @classmethod
    def convert_unicode_fields_in_study_guide_section(
        cls,
        study_guide_section_dict: StudyGuideSectionDict,
        conversion_fn: Callable[[str], str],
    ) -> StudyGuideSectionDict:  # pragma: no cover
        """Applies a conversion function on all the unicode strings in study
        guide section to migrate them to a desired state.

        Args:
            study_guide_section_dict: dict. The dict containing the
                study guide section.
            conversion_fn: function. The conversion function to be applied on
                the study_guide_section_dict.

        Returns:
            dict. The converted subtopic_page_contents_dict.
        """
        study_guide_section_dict['heading']['unicode_str'] = conversion_fn(
            study_guide_section_dict['heading']['unicode_str']
        )
        return study_guide_section_dict

    @classmethod
    def get_study_guide_id(cls, topic_id: str, subtopic_id: int) -> str:
        """Returns the study_guide_id from the topic_id and subtopic_id.

        Args:
            topic_id: str. The id of the topic that the study guide
                is a part of.
            subtopic_id: int. The id of the subtopic which contains
                the study guide.

        Returns:
            str. The study_guide_id calculated from the given values.
        """
        return '%s-%s' % (topic_id, subtopic_id)

    @classmethod
    def create_study_guide(
        cls,
        subtopic_id: int,
        topic_id: str,
        heading_plaintext: str,
        content_html: str,
    ) -> StudyGuide:
        """Creates a StudyGuide object with default values.

        Args:
            subtopic_id: int. ID of the subtopic which contains
                the study guide.
            topic_id: str. The Id of the topic to which this study guide
                is linked with.
            heading_plaintext: str. The heading of the first section.
            content_html: str. The content of the first section.

        Returns:
            StudyGuide. A study guide object with given id, topic_id and
            sections field.
        """
        content_id_generator = translation_domain.ContentIdGenerator()
        study_guide_id = cls.get_study_guide_id(topic_id, subtopic_id)
        sections = []
        section = StudyGuideSection.create_study_guide_section(
            content_id_generator.generate(
                translation_domain.ContentType.SECTION, 'heading'
            ),
            heading_plaintext,
            content_id_generator.generate(
                translation_domain.ContentType.SECTION, 'content'
            ),
            content_html,
        )
        sections.append(section)
        return cls(
            study_guide_id,
            topic_id,
            sections,
            feconf.CURRENT_STUDY_GUIDE_SECTIONS_SCHEMA_VERSION,
            content_id_generator.next_content_id_index,
            constants.DEFAULT_LANGUAGE_CODE,
            feconf.INITIAL_ENTITY_VERSION,
        )

    def get_subtopic_id_from_study_guide_id(self) -> int:
        """Returns the subtopic_id from the study_guide_id
            of the object.

        Returns:
            int. The subtopic_id of the object.
        """
        return int(self.id[len(self.topic_id) + 1 :])

    def update_section_heading(
        self, new_section_heading: str, old_section_heading_content_id: str
    ) -> None:
        """The new value for the heading data field.

        Args:
            new_section_heading: str. The new heading for a
                section of the study guide.
            old_section_heading_content_id: str. The content id of the
                old heading for a section of the study guide to be
                updated.

        Raises:
            Exception. The provided old_section_heading_content_id
                does not exist.
        """
        for section in self.sections:
            if old_section_heading_content_id == section.heading.content_id:
                section.heading.unicode_str = new_section_heading
                return

        raise Exception(
            'Invalid heading content_id: %s; '
            'it is not in the list of sections for '
            'this study guide' % (old_section_heading_content_id)
        )

    def update_section_content(
        self, new_section_content: str, old_section_content_content_id: str
    ) -> None:
        """The new value for the content data field.

        Args:
            new_section_content: str. The new content
                for a section of the study guide.
            old_section_content_content_id: str. The content id
                of the old content for a section of the study
                guide to be updated.

        Raises:
            Exception. The provided old_section_content_content_id
                does not exist.
        """
        for section in self.sections:
            if old_section_content_content_id == section.content.content_id:
                section.content.html = new_section_content
                return

        raise Exception(
            'Invalid content content_id: %s; '
            'it is not in the list of sections for '
            'this study guide' % (old_section_content_content_id)
        )

    def update_sections(self, new_sections: List[StudyGuideSection]) -> None:
        """Updates the study guide sections.

        Args:
            new_sections: list(StudyGuideSection). The new list of
                sections.
        """
        if len(new_sections) == len(self.sections):
            for new_section, old_section in zip(new_sections, self.sections):
                if new_section.heading.unicode_str != (
                    old_section.heading.unicode_str
                ):
                    old_section.heading.unicode_str = (
                        new_section.heading.unicode_str
                    )
                if new_section.content.html != (old_section.content.html):
                    old_section.content.html = new_section.content.html
        elif len(new_sections) < len(self.sections):
            for i, new_section in enumerate(new_sections):
                old_section = self.sections[i]
                if new_section.heading.content_id != (
                    old_section.heading.content_id
                ) and new_section.content.content_id != (
                    old_section.content.content_id
                ):
                    self.delete_section(
                        old_section.heading.content_id,
                        old_section.content.content_id,
                    )
                    return
            self.delete_section(
                self.sections[-1].heading.content_id,
                self.sections[-1].content.content_id,
            )
        else:
            new_section = new_sections[-1]
            self.add_section(
                new_section.heading.unicode_str, new_section.content.html
            )

    def add_section(self, heading_plaintext: str, content_html: str) -> None:
        """Adds a section to the study guide.

        Args:
            heading_plaintext: str. The heading of the new section.
            content_html: str. The content of the new section.
        """
        content_id_generator = translation_domain.ContentIdGenerator(
            self.next_content_id_index
        )
        new_section = StudyGuideSection.create_study_guide_section(
            content_id_generator.generate(
                translation_domain.ContentType.SECTION, 'heading'
            ),
            heading_plaintext,
            content_id_generator.generate(
                translation_domain.ContentType.SECTION, 'content'
            ),
            content_html,
        )
        self.next_content_id_index = content_id_generator.next_content_id_index
        self.sections.append(new_section)

    def delete_section(
        self, heading_content_id: str, content_content_id: str
    ) -> None:
        """Deletes a section from the study guide.

        Args:
            heading_content_id: str. The content id of the heading of the
                section to be deleted.
            content_content_id: str. The content id of the content of the
                section to be deleted.

        Raises:
            Exception. The provided heading_content_id or
                content_content_id does not exist.
        """
        for i, section in enumerate(self.sections):
            if (
                section.heading.content_id == heading_content_id
                and section.content.content_id == content_content_id
            ):
                del self.sections[i]
                return

        raise Exception(
            'Invalid section content_ids: heading=%s, content=%s; '
            'no matching section found in this study guide'
            % (heading_content_id, content_content_id)
        )

    def validate(self) -> None:
        """Validates various properties of the StudyGuide object.

        Raises:
            InvalidTopicIdError. The topic_id is not a non-empty string.
            InvalidVersionError. The version is not a non-negative integer.
            InvalidSectionsSchemaVersionError. The sections_schema_version is
                not an integer matching the current schema version.
            InvalidNextContentIdIndexError. The next_content_id_index is not a
                non-negative integer or is not greater than existing section
                content ID indices.
            InvalidSectionsError. The sections field is not a list of
                StudyGuideSection objects or contains duplicate content IDs.
            InvalidLanguageCodeError. The language_code is not a supported
                content language string.
            ValidationError. One or more sections fail validation.
        """
        if not isinstance(self.topic_id, str):
            raise study_guide_domain_errors.InvalidTopicIdError(
                'Expected topic_id to be a string, received %s' % self.topic_id
            )
        if not self.topic_id.strip():
            raise study_guide_domain_errors.InvalidTopicIdError(
                'Expected topic_id to be a non-empty string, received %r'
                % (self.topic_id,)
            )
        if isinstance(self.version, bool) or not isinstance(self.version, int):
            raise study_guide_domain_errors.InvalidVersionError(
                'Expected version number to be an int, received %s'
                % self.version
            )
        if self.version < 0:
            raise study_guide_domain_errors.InvalidVersionError(
                'Expected version number to be non-negative, received %s'
                % self.version
            )
        if isinstance(self.sections_schema_version, bool) or not isinstance(
            self.sections_schema_version, int
        ):
            raise study_guide_domain_errors.InvalidSectionsSchemaVersionError(
                'Expected sections schema version to be an integer, '
                'received %s' % self.sections_schema_version
            )
        if (
            self.sections_schema_version
            != feconf.CURRENT_STUDY_GUIDE_SECTIONS_SCHEMA_VERSION
        ):
            raise study_guide_domain_errors.InvalidSectionsSchemaVersionError(
                'Expected sections schema version to be %s, received %s'
                % (
                    feconf.CURRENT_STUDY_GUIDE_SECTIONS_SCHEMA_VERSION,
                    self.sections_schema_version,
                )
            )
        if isinstance(self.next_content_id_index, bool) or not isinstance(
            self.next_content_id_index, int
        ):
            raise study_guide_domain_errors.InvalidNextContentIdIndexError(
                'Expected next_content_id_index to be an int, received %s'
                % self.next_content_id_index
            )
        if self.next_content_id_index < 0:
            raise study_guide_domain_errors.InvalidNextContentIdIndexError(
                'Expected next_content_id_index to be non-negative, received %s'
                % self.next_content_id_index
            )
        if not isinstance(self.sections, list):
            raise study_guide_domain_errors.InvalidSectionsError(
                'Expected sections to be a list, received %r' % (self.sections,)
            )
        seen_content_ids = set()
        next_index_str = str(self.next_content_id_index)
        for section in self.sections:
            if not isinstance(section, StudyGuideSection):
                raise study_guide_domain_errors.InvalidSectionsError(
                    'Expected each section to be a StudyGuideSection, '
                    'received %r' % (section,)
                )
            section.validate()
            for content_id in (
                section.heading.content_id,
                section.content.content_id,
            ):
                if content_id in seen_content_ids:
                    raise study_guide_domain_errors.InvalidSectionsError(
                        'Duplicate content_id %r found in study guide sections'
                        % (content_id,)
                    )
                seen_content_ids.add(content_id)
                match = SECTION_CONTENT_ID_REGEX.fullmatch(content_id)
                if match is not None:
                    # Compare normalized ASCII digit strings to avoid int()
                    # conversion failures on excessively long digit strings.
                    normalized_index = match.group(1).lstrip('0') or '0'
                    if (len(normalized_index), normalized_index) >= (
                        len(next_index_str),
                        next_index_str,
                    ):
                        raise (
                            study_guide_domain_errors.InvalidNextContentIdIndexError(
                                'Expected next_content_id_index (%s) to be '
                                'greater than content id index in %s'
                                % (self.next_content_id_index, content_id)
                            )
                        )

        if not isinstance(self.language_code, str):
            raise study_guide_domain_errors.InvalidLanguageCodeError(
                'Expected language code to be a string, received %s'
                % self.language_code
            )
        if not any(
            self.language_code == lc['code']
            for lc in constants.SUPPORTED_CONTENT_LANGUAGES
        ):
            raise study_guide_domain_errors.InvalidLanguageCodeError(
                'Invalid language code: %s' % self.language_code
            )


class StudyGuideSummaryDict(TypedDict):
    """Dictionary representation of StudyGuideSummary domain object."""

    subtopic_id: int
    subtopic_title: str
    parent_topic_id: str
    parent_topic_name: str
    thumbnail_filename: Optional[str]
    thumbnail_bg_color: Optional[str]
    subtopic_mastery: Optional[float]
    parent_topic_url_fragment: Optional[str]
    classroom_url_fragment: Optional[str]


class StudyGuideSummary:
    """Domain object for Study Guide Summary."""

    def __init__(
        self,
        subtopic_id: int,
        subtopic_title: str,
        parent_topic_id: str,
        parent_topic_name: str,
        thumbnail_filename: Optional[str],
        thumbnail_bg_color: Optional[str],
        subtopic_mastery: Optional[float],
        parent_topic_url_fragment: Optional[str],
        classroom_url_fragment: Optional[str],
    ):
        """Initialize a StudyGuideSummary object.

        Args:
            subtopic_id: str. The id of the study guide.
            subtopic_title: str. The title of the study guide.
            parent_topic_id: str. The id of the parent topic.
            parent_topic_name: str. The name of the parent topic.
            thumbnail_filename: str. The filename of the thumbnail image.
            thumbnail_bg_color: str. The background color of the thumbnail
                image.
            subtopic_mastery: float. The mastery score of a user in the
                study guide.
            parent_topic_url_fragment: str. The url fragment of the parent
                topic.
            classroom_url_fragment: str. The url fragment of the classroom
                to which the parent topic belongs.
        """
        self.subtopic_id = subtopic_id
        self.subtopic_title = subtopic_title
        self.parent_topic_id = parent_topic_id
        self.parent_topic_name = parent_topic_name
        self.thumbnail_filename = thumbnail_filename
        self.thumbnail_bg_color = thumbnail_bg_color
        self.subtopic_mastery = subtopic_mastery
        self.parent_topic_url_fragment = parent_topic_url_fragment
        self.classroom_url_fragment = classroom_url_fragment

    def to_dict(self) -> StudyGuideSummaryDict:
        """Returns a dict representing this StudyGuideSummary domain object.

        Returns:
            dict. A dict, mapping all fields of StudyGuideSummary instance.
        """
        return {
            'subtopic_id': self.subtopic_id,
            'subtopic_title': self.subtopic_title,
            'parent_topic_id': self.parent_topic_id,
            'parent_topic_name': self.parent_topic_name,
            'thumbnail_filename': self.thumbnail_filename,
            'thumbnail_bg_color': self.thumbnail_bg_color,
            'subtopic_mastery': self.subtopic_mastery,
            'parent_topic_url_fragment': self.parent_topic_url_fragment,
            'classroom_url_fragment': self.classroom_url_fragment,
        }
