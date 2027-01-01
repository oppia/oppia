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

"""Domain objects for the pages for subtopics, and related models."""

from __future__ import annotations

import datetime

from core import feconf, utils
from core.constants import constants
from core.domain import (  # pylint: disable=invalid-import-from
    change_domain,
    html_validation_service,
    state_domain,
    translation_domain,
)

from typing import (
    Callable,
    Dict,
    Final,
    List,
    Literal,
    Optional,
    TypedDict,
    Union,
)

# TODO(#14537): Refactor this file and remove imports marked
# with 'invalid-import-from'.

SUBTOPIC_PAGE_PROPERTY_PAGE_CONTENTS_HTML: Final = 'page_contents_html'
SUBTOPIC_PAGE_PROPERTY_PAGE_CONTENTS_AUDIO: Final = 'page_contents_audio'
SUBTOPIC_PAGE_PROPERTY_PAGE_WRITTEN_TRANSLATIONS: Final = (
    'page_written_translations'
)

CMD_CREATE_NEW: Final = 'create_new'
# These take additional 'property_name' and 'new_value' parameters and,
# optionally, 'old_value'.
CMD_UPDATE_SUBTOPIC_PAGE_PROPERTY: Final = 'update_subtopic_page_property'
CMD_MIGRATE_SUBTOPIC_PAGE_CONTENTS_SCHEMA_TO_LATEST_VERSION: Final = (
    'migrate_subtopic_page_contents_schema_to_latest_version'
)


class SubtopicPageChange(change_domain.BaseChange):
    """Domain object for changes made to subtopic_page object.

    The allowed commands, together with the attributes:
        - 'create_new' (with topic_id, subtopic_id)
        - 'update_subtopic_page_property' (
            with property_name, new_value, old_value, subtopic_id).
    """

    # The allowed list of subtopic page properties which can be used in
    # update_subtopic_page_property command.
    SUBTOPIC_PAGE_PROPERTIES: List[str] = [
        SUBTOPIC_PAGE_PROPERTY_PAGE_CONTENTS_HTML,
        SUBTOPIC_PAGE_PROPERTY_PAGE_CONTENTS_AUDIO,
        SUBTOPIC_PAGE_PROPERTY_PAGE_WRITTEN_TRANSLATIONS,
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
            'name': CMD_UPDATE_SUBTOPIC_PAGE_PROPERTY,
            'required_attribute_names': [
                'property_name',
                'new_value',
                'old_value',
                'subtopic_id',
            ],
            'optional_attribute_names': [],
            'user_id_attribute_names': [],
            'allowed_values': {'property_name': SUBTOPIC_PAGE_PROPERTIES},
            'deprecated_values': {},
        },
        {
            'name': CMD_MIGRATE_SUBTOPIC_PAGE_CONTENTS_SCHEMA_TO_LATEST_VERSION,
            'required_attribute_names': ['from_version', 'to_version'],
            'optional_attribute_names': [],
            'user_id_attribute_names': [],
            'allowed_values': {},
            'deprecated_values': {},
        },
    ]


AllowedUpdateSubtopicPagePropertyCmdTypes = Union[
    state_domain.SubtitledHtmlDict,
    state_domain.RecordedVoiceoversDict,
    translation_domain.WrittenTranslationsDict,
]


class CreateNewSubtopicPageCmd(SubtopicPageChange):
    """Class representing the SubtopicPageChange's
    CMD_CREATE_NEW command.
    """

    topic_id: str
    subtopic_id: int


class UpdateSubtopicPagePropertyCmd(SubtopicPageChange):
    """Class representing the SubtopicPageChange's
    CMD_UPDATE_SUBTOPIC_PAGE_PROPERTY command.
    """

    subtopic_id: int
    property_name: str
    new_value: AllowedUpdateSubtopicPagePropertyCmdTypes
    old_value: AllowedUpdateSubtopicPagePropertyCmdTypes


class UpdateSubtopicPagePropertyPageContentsHtmlCmd(SubtopicPageChange):
    """Class representing the SubtopicPageChange's
    CMD_UPDATE_SUBTOPIC_PAGE_PROPERTY command with
    SUBTOPIC_PAGE_PROPERTY_PAGE_CONTENTS_HTML as
    allowed value.
    """

    subtopic_id: int
    property_name: Literal['page_contents_html']
    new_value: state_domain.SubtitledHtmlDict
    old_value: state_domain.SubtitledHtmlDict


class UpdateSubtopicPagePropertyPageContentsAudioCmd(SubtopicPageChange):
    """Class representing the SubtopicPageChange's
    CMD_UPDATE_SUBTOPIC_PAGE_PROPERTY command with
    SUBTOPIC_PAGE_PROPERTY_PAGE_CONTENTS_AUDIO as
    allowed value.
    """

    subtopic_id: int
    property_name: Literal['page_contents_audio']
    new_value: state_domain.RecordedVoiceoversDict
    old_value: state_domain.RecordedVoiceoversDict


class UpdateSubtopicPagePropertyPageWrittenTranslationsCmd(SubtopicPageChange):
    """Class representing the SubtopicPageChange's
    CMD_UPDATE_SUBTOPIC_PAGE_PROPERTY command with
    SUBTOPIC_PAGE_PROPERTY_PAGE_WRITTEN_TRANSLATIONS
    as allowed value.
    """

    subtopic_id: int
    property_name: Literal['page_written_translations']
    new_value: translation_domain.WrittenTranslationsDict
    old_value: translation_domain.WrittenTranslationsDict


class SubtopicPageContentsDict(TypedDict):
    """Dictionary representing the SubtopicPageContents object."""

    subtitled_html: state_domain.SubtitledHtmlDict
    recorded_voiceovers: state_domain.RecordedVoiceoversDict
    written_translations: translation_domain.WrittenTranslationsDict


class VersionedSubtopicPageContentsDict(TypedDict):
    """Dictionary representing the versioned SubtopicPageContents object."""

    schema_version: int
    page_contents: SubtopicPageContentsDict


class SubtopicPageContents:
    """Domain object for the contents on a subtopic page."""

    def __init__(
        self,
        subtitled_html: state_domain.SubtitledHtml,
        recorded_voiceovers: state_domain.RecordedVoiceovers,
        written_translations: translation_domain.WrittenTranslations,
    ) -> None:
        """Constructs a SubtopicPageContents domain object.

        Args:
            subtitled_html: SubtitledHtml. The html data being displayed on
                the page.
            recorded_voiceovers: RecordedVoiceovers. The recorded voiceovers for
                the subtopic page content and their translations in different
                languages.
            written_translations: WrittenTranslations. The text translations of
                the subtopic page content.
        """
        self.subtitled_html = subtitled_html
        self.recorded_voiceovers = recorded_voiceovers
        self.written_translations = written_translations

    def validate(self) -> None:
        """Validates the SubtopicPageContentsObject, verifying that all
        fields are of the correct type.
        """
        self.subtitled_html.validate()
        content_ids = [self.subtitled_html.content_id]
        self.recorded_voiceovers.validate(content_ids)
        self.written_translations.validate(content_ids)

    @classmethod
    def create_default_subtopic_page_contents(cls) -> SubtopicPageContents:
        """Creates a default subtopic page contents object.

        Returns:
            SubtopicPageContents. A default object.
        """
        content_id = feconf.DEFAULT_SUBTOPIC_PAGE_CONTENT_ID
        return cls(
            state_domain.SubtitledHtml.create_default_subtitled_html(
                content_id
            ),
            state_domain.RecordedVoiceovers.from_dict(
                {'voiceovers_mapping': {content_id: {}}}
            ),
            translation_domain.WrittenTranslations.from_dict(
                {'translations_mapping': {content_id: {}}}
            ),
        )

    def to_dict(self) -> SubtopicPageContentsDict:
        """Returns a dict representing this SubtopicPageContents domain object.

        Returns:
            dict. A dict, mapping all fields of SubtopicPageContents instance.
        """
        return {
            'subtitled_html': self.subtitled_html.to_dict(),
            'recorded_voiceovers': self.recorded_voiceovers.to_dict(),
            'written_translations': self.written_translations.to_dict(),
        }

    @classmethod
    def from_dict(
        cls, page_contents_dict: SubtopicPageContentsDict
    ) -> SubtopicPageContents:
        """Creates a subtopic page contents object from a dictionary.

        Args:
            page_contents_dict: dict. The dict representation of
                SubtopicPageContents object.

        Returns:
            SubtopicPageContents. The corresponding object.
        """
        page_contents = state_domain.SubtitledHtml.from_dict(
            page_contents_dict['subtitled_html']
        )
        page_contents.validate()
        return cls(
            page_contents,
            state_domain.RecordedVoiceovers.from_dict(
                page_contents_dict['recorded_voiceovers']
            ),
            translation_domain.WrittenTranslations.from_dict(
                page_contents_dict['written_translations']
            ),
        )


class SubtopicPageDict(TypedDict):
    """Dictionary representing the SubtopicPage object."""

    id: str
    topic_id: str
    page_contents: SubtopicPageContentsDict
    page_contents_schema_version: int
    language_code: str
    version: int


class SubtopicPage:
    """Domain object for a Subtopic page."""

    def __init__(
        self,
        subtopic_page_id: str,
        topic_id: str,
        page_contents: SubtopicPageContents,
        page_contents_schema_version: int,
        language_code: str,
        version: int,
    ) -> None:
        """Constructs a SubtopicPage domain object.

        Args:
            subtopic_page_id: str. The unique ID of the subtopic page.
            topic_id: str. The ID of the topic that this subtopic is a part of.
            page_contents: SubtopicPageContents. The html and audio
                translations to be surfaced to the learner.
            page_contents_schema_version: int. The schema version for the page
                contents object.
            language_code: str. The ISO 639-1 code for the language this
                subtopic page is written in.
            version: int. The current version of the subtopic.
        """
        self.id = subtopic_page_id
        self.topic_id = topic_id
        self.page_contents = page_contents
        self.page_contents_schema_version = page_contents_schema_version
        self.language_code = language_code
        self.version = version

    def to_dict(self) -> SubtopicPageDict:
        """Returns a dict representing this SubtopicPage domain object.

        Returns:
            dict. A dict, mapping all fields of SubtopicPage instance.
        """
        return {
            'id': self.id,
            'topic_id': self.topic_id,
            'page_contents': self.page_contents.to_dict(),
            'page_contents_schema_version': self.page_contents_schema_version,
            'language_code': self.language_code,
            'version': self.version,
        }

    @classmethod
    def get_subtopic_page_id(cls, topic_id: str, subtopic_id: int) -> str:
        """Returns the subtopic page id from the topic_id and subtopic_id.

        Args:
            topic_id: str. The id of the topic that the subtopic is a part of.
            subtopic_id: int. The id of the subtopic.

        Returns:
            str. The subtopic_page_id calculated from the given values.
        """
        return '%s-%s' % (topic_id, subtopic_id)

    @classmethod
    def create_default_subtopic_page(
        cls, subtopic_id: int, topic_id: str
    ) -> SubtopicPage:
        """Creates a SubtopicPage object with default values.

        Args:
            subtopic_id: int. ID of the subtopic.
            topic_id: str. The Id of the topic to which this page is linked
                with.

        Returns:
            SubtopicPage. A subtopic object with given id, topic_id and default
            page contents field.
        """
        subtopic_page_id = cls.get_subtopic_page_id(topic_id, subtopic_id)
        return cls(
            subtopic_page_id,
            topic_id,
            SubtopicPageContents.create_default_subtopic_page_contents(),
            feconf.CURRENT_SUBTOPIC_PAGE_CONTENTS_SCHEMA_VERSION,
            constants.DEFAULT_LANGUAGE_CODE,
            feconf.INITIAL_ENTITY_VERSION,
        )

    @classmethod
    def convert_html_fields_in_subtopic_page_contents(
        cls,
        subtopic_page_contents_dict: SubtopicPageContentsDict,
        conversion_fn: Callable[[str], str],
    ) -> SubtopicPageContentsDict:
        """Applies a conversion function on all the html strings in subtopic
        page contents to migrate them to a desired state.

        Args:
            subtopic_page_contents_dict: dict. The dict representation of
                subtopic page contents.
            conversion_fn: function. The conversion function to be applied on
                the subtopic_page_contents_dict.

        Returns:
            dict. The converted subtopic_page_contents_dict.
        """
        subtopic_page_contents_dict['subtitled_html']['html'] = conversion_fn(
            subtopic_page_contents_dict['subtitled_html']['html']
        )
        return subtopic_page_contents_dict

    @classmethod
    def _convert_page_contents_v1_dict_to_v2_dict(
        cls, page_contents_dict: SubtopicPageContentsDict
    ) -> SubtopicPageContentsDict:
        """Converts v1 SubtopicPage Contents schema to the v2 schema.
        v2 schema introduces the new schema for Math components.

        Args:
            page_contents_dict: dict. A dict used to initialize a SubtopicPage
                domain object.

        Returns:
            dict. The converted page_contents_dict.
        """
        return cls.convert_html_fields_in_subtopic_page_contents(
            page_contents_dict,
            html_validation_service.add_math_content_to_math_rte_components,
        )

    @classmethod
    def _convert_page_contents_v2_dict_to_v3_dict(
        cls, page_contents_dict: SubtopicPageContentsDict
    ) -> SubtopicPageContentsDict:
        """Converts v2 SubtopicPage Contents schema to the v3 schema.
        v3 schema deprecates oppia-noninteractive-svgdiagram tag and converts
        existing occurences of it to oppia-noninteractive-image tag.

        Args:
            page_contents_dict: dict. A dict used to initialize a SubtopicPage
                domain object.

        Returns:
            dict. The converted page_contents_dict.
        """
        return cls.convert_html_fields_in_subtopic_page_contents(
            page_contents_dict,
            html_validation_service.convert_svg_diagram_tags_to_image_tags,
        )

    @classmethod
    def _convert_page_contents_v3_dict_to_v4_dict(
        cls, page_contents_dict: SubtopicPageContentsDict
    ) -> SubtopicPageContentsDict:
        """Converts v3 SubtopicPage Contents schema to the v4 schema.
        v4 schema fixes HTML encoding issues.

        Args:
            page_contents_dict: dict. A dict used to initialize a SubtopicPage
                domain object.

        Returns:
            dict. The converted page_contents_dict.
        """
        return cls.convert_html_fields_in_subtopic_page_contents(
            page_contents_dict,
            html_validation_service.fix_incorrectly_encoded_chars,
        )

    @classmethod
    def update_page_contents_from_model(
        cls,
        versioned_page_contents: VersionedSubtopicPageContentsDict,
        current_version: int,
    ) -> None:
        """Converts the page_contents blob contained in the given
        versioned_page_contents dict from current_version to
        current_version + 1. Note that the versioned_page_contents being
        passed in is modified in-place.

        Args:
            versioned_page_contents: dict. A dict with two keys:
                - schema_version: str. The schema version for the
                    page_contents dict.
                - page_contents: dict. The dict comprising the subtopic page
                    contents.
            current_version: int. The current schema version of page_contents.
        """
        versioned_page_contents['schema_version'] = current_version + 1

        conversion_fn = getattr(
            cls,
            '_convert_page_contents_v%s_dict_to_v%s_dict'
            % (current_version, current_version + 1),
        )
        versioned_page_contents['page_contents'] = conversion_fn(
            versioned_page_contents['page_contents']
        )

    def get_subtopic_id_from_subtopic_page_id(self) -> int:
        """Returns the id from the subtopic page id of the object.

        Returns:
            int. The subtopic_id of the object.
        """
        return int(self.id[len(self.topic_id) + 1 :])

    def update_page_contents_html(
        self, new_page_contents_html: state_domain.SubtitledHtml
    ) -> None:
        """The new value for the html data field.

        Args:
            new_page_contents_html: SubtitledHtml. The new html for the subtopic
                page.
        """
        self.page_contents.subtitled_html = new_page_contents_html

    def update_page_contents_audio(
        self, new_page_contents_audio: state_domain.RecordedVoiceovers
    ) -> None:
        """The new value for the recorded_voiceovers data field.

        Args:
            new_page_contents_audio: RecordedVoiceovers. The new audio for
                the subtopic page.
        """
        self.page_contents.recorded_voiceovers = new_page_contents_audio

    def update_page_contents_written_translations(
        self,
        new_page_written_translations_dict: (
            translation_domain.WrittenTranslationsDict
        ),
    ) -> None:
        """The new value for the written_translations data field.

        Args:
            new_page_written_translations_dict: dict. The new translation for
                the subtopic page.
        """
        self.page_contents.written_translations = (
            translation_domain.WrittenTranslations.from_dict(
                new_page_written_translations_dict
            )
        )

    def validate(self) -> None:
        """Validates various properties of the SubtopicPage object.

        Raises:
            ValidationError. One or more attributes of the subtopic page are
                invalid.
        """
        if not isinstance(self.topic_id, str):
            raise utils.ValidationError(
                'Expected topic_id to be a string, received %s' % self.topic_id
            )
        if not isinstance(self.version, int):
            raise utils.ValidationError(
                'Expected version number to be an int, received %s'
                % self.version
            )
        self.page_contents.validate()

        if not isinstance(self.page_contents_schema_version, int):
            raise utils.ValidationError(
                'Expected page contents schema version to be an integer, '
                'received %s' % self.page_contents_schema_version
            )
        if (
            self.page_contents_schema_version
            != feconf.CURRENT_SUBTOPIC_PAGE_CONTENTS_SCHEMA_VERSION
        ):
            raise utils.ValidationError(
                'Expected page contents schema version to be %s, received %s'
                % (
                    feconf.CURRENT_SUBTOPIC_PAGE_CONTENTS_SCHEMA_VERSION,
                    self.page_contents_schema_version,
                )
            )

        if not isinstance(self.language_code, str):
            raise utils.ValidationError(
                'Expected language code to be a string, received %s'
                % self.language_code
            )
        if not any(
            self.language_code == lc['code']
            for lc in constants.SUPPORTED_CONTENT_LANGUAGES
        ):
            raise utils.ValidationError(
                'Invalid language code: %s' % self.language_code
            )


class SubtopicPageSummaryDict(TypedDict):
    """Dictionary representation of SubtopicPageSummary domain object."""

    subtopic_id: int
    subtopic_title: str
    parent_topic_id: str
    parent_topic_name: str
    thumbnail_filename: Optional[str]
    thumbnail_bg_color: Optional[str]
    subtopic_mastery: Optional[float]
    parent_topic_url_fragment: Optional[str]
    classroom_url_fragment: Optional[str]


class SubtopicPageSummary:
    """Domain object for Subtopic Page Summary."""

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
        """Initialize a SubtopicPageSummary object.

        Args:
            subtopic_id: str. The id of the subtopic.
            subtopic_title: str. The title of the subtopic.
            parent_topic_id: str. The id of the parent topic.
            parent_topic_name: str. The name of the parent topic.
            thumbnail_filename: str. The filename of the thumbnail image.
            thumbnail_bg_color: str. The background color of the thumbnail
                image.
            subtopic_mastery: float. The mastery score of a user in the
                subtopic.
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

    def to_dict(self) -> SubtopicPageSummaryDict:
        """Returns a dict representing this SubtopicPageSummary domain object.

        Returns:
            dict. A dict, mapping all fields of SubtopicPageSummary instance.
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


# The list of supported commit types for a snapshot metadata model.
# Matches VersionedModel.COMMIT_TYPE_CHOICES.
SUPPORTED_COMMIT_TYPES: Final[List[str]] = [
    feconf.COMMIT_TYPE_CREATE,
    feconf.COMMIT_TYPE_REVERT,
    feconf.COMMIT_TYPE_EDIT,
    feconf.COMMIT_TYPE_DELETE,
]


class SubtopicPageSnapshotMetadataDict(TypedDict):
    """Dictionary representing the SubtopicPageSnapshotMetadata object."""

    subtopic_page_id: str
    version: int
    committer_id: str
    commit_type: str
    commit_message: Optional[str]
    commit_cmds: List[Dict[str, change_domain.AcceptableChangeDictTypes]]
    commit_cmds_user_ids: List[str]
    content_user_ids: List[str]
    created_on: datetime.datetime
    last_updated: datetime.datetime
    deleted: bool


class SubtopicPageSnapshotMetadata:
    """Domain object for subtopic page snapshot metadata."""

    # The list of supported commit types for a snapshot metadata model.
    # Matches VersionedModel.COMMIT_TYPE_CHOICES.
    SUPPORTED_COMMIT_TYPES: Final[List[str]] = SUPPORTED_COMMIT_TYPES

    def __init__(
        self,
        subtopic_page_id: str,
        version: int,
        committer_id: str,
        commit_type: str,
        commit_message: Optional[str],
        commit_cmds: List[Dict[str, change_domain.AcceptableChangeDictTypes]],
        commit_cmds_user_ids: List[str],
        content_user_ids: List[str],
        created_on: datetime.datetime,
        last_updated: datetime.datetime,
        deleted: bool,
    ) -> None:
        """Constructs a SubtopicPageSnapshotMetadata domain object.

        Args:
            subtopic_page_id: str. The id of the subtopic page, in the form
                '[topic_id]-[subtopic_id]'.
            version: int. The version of the subtopic page.
            committer_id: str. The user ID of the committer.
            commit_type: str. The type of commit.
            commit_message: str|None. The commit description message, or None.
            commit_cmds: list(dict). A list of commands describing changes.
            commit_cmds_user_ids: list(str). List of user IDs in commit_cmds.
            content_user_ids: list(str). List of user IDs in the content.
            created_on: datetime.datetime. The creation time of the snapshot.
            last_updated: datetime.datetime. The last updated time of the
                snapshot.
            deleted: bool. Whether the snapshot model was deleted.
        """
        self.subtopic_page_id = subtopic_page_id
        self.version = version
        self.committer_id = committer_id
        self.commit_type = commit_type
        self.commit_message = commit_message
        self.commit_cmds = commit_cmds
        self.commit_cmds_user_ids = commit_cmds_user_ids
        self.content_user_ids = content_user_ids
        self.created_on = created_on
        self.last_updated = last_updated
        self.deleted = deleted

    def to_dict(self) -> SubtopicPageSnapshotMetadataDict:
        """Returns a dict representing this SubtopicPageSnapshotMetadata
        domain object.

        Returns:
            SubtopicPageSnapshotMetadataDict. A dict, mapping all fields of
            SubtopicPageSnapshotMetadata instance.
        """
        return {
            'subtopic_page_id': self.subtopic_page_id,
            'version': self.version,
            'committer_id': self.committer_id,
            'commit_type': self.commit_type,
            'commit_message': self.commit_message,
            'commit_cmds': self.commit_cmds,
            'commit_cmds_user_ids': self.commit_cmds_user_ids,
            'content_user_ids': self.content_user_ids,
            'created_on': self.created_on,
            'last_updated': self.last_updated,
            'deleted': self.deleted,
        }

    @classmethod
    def from_dict(
        cls,
        snapshot_metadata_dict: SubtopicPageSnapshotMetadataDict,
    ) -> SubtopicPageSnapshotMetadata:
        """Returns a SubtopicPageSnapshotMetadata domain object from a dict.

        Args:
            snapshot_metadata_dict: SubtopicPageSnapshotMetadataDict. The dict
                representation of the SubtopicPageSnapshotMetadata object.

        Returns:
            SubtopicPageSnapshotMetadata. The corresponding
            SubtopicPageSnapshotMetadata domain object.
        """
        return cls(
            snapshot_metadata_dict['subtopic_page_id'],
            snapshot_metadata_dict['version'],
            snapshot_metadata_dict['committer_id'],
            snapshot_metadata_dict['commit_type'],
            snapshot_metadata_dict['commit_message'],
            snapshot_metadata_dict['commit_cmds'],
            snapshot_metadata_dict['commit_cmds_user_ids'],
            snapshot_metadata_dict['content_user_ids'],
            snapshot_metadata_dict['created_on'],
            snapshot_metadata_dict['last_updated'],
            snapshot_metadata_dict['deleted'],
        )

    def _validate_subtopic_page_id(self) -> None:
        """Validates that the subtopic page id has the form
        '[topic_id]-[subtopic_id]', where topic_id is a nonempty alphanumeric
        string and subtopic_id is a positive integer.

        Raises:
            ValidationError. The subtopic page id is invalid.
        """
        if not isinstance(self.subtopic_page_id, str):
            raise utils.ValidationError(
                'Expected subtopic_page_id to be a string, received %s'
                % self.subtopic_page_id
            )
        topic_id, _, subtopic_id = self.subtopic_page_id.rpartition('-')
        if (
            not topic_id.isalnum()
            or not subtopic_id.isdigit()
            or int(subtopic_id) <= 0
        ):
            raise utils.ValidationError(
                'Expected subtopic_page_id to be of the form '
                '[topic_id]-[subtopic_id], with a nonempty alphanumeric '
                'topic_id and a positive integer subtopic_id, received %s'
                % self.subtopic_page_id
            )

    def _validate_user_id_list(
        self, field_name: str, user_ids: List[str]
    ) -> None:
        """Validates that the given value is a list of valid user IDs.

        Args:
            field_name: str. The name of the field being validated.
            user_ids: list(str). The value of the field.

        Raises:
            ValidationError. The value is not a list of valid user IDs.
        """
        if not isinstance(user_ids, list):
            raise utils.ValidationError(
                'Expected %s to be a list, received %s' % (field_name, user_ids)
            )
        for user_id in user_ids:
            if not isinstance(user_id, str) or not utils.is_user_id_valid(
                user_id
            ):
                raise utils.ValidationError(
                    'Expected %s to contain valid user IDs, received %s'
                    % (field_name, user_id)
                )

    def validate(self) -> None:
        """Validates various properties of the SubtopicPageSnapshotMetadata.

        Raises:
            ValidationError. One or more attributes of the
                SubtopicPageSnapshotMetadata are invalid.
        """
        self._validate_subtopic_page_id()

        # Here we check isinstance(..., bool) explicitly because bool is a
        # subclass of int in Python, and we want to strictly reject bools.
        if not isinstance(self.version, int) or isinstance(self.version, bool):
            raise utils.ValidationError(
                'Expected version to be an int, received %s' % self.version
            )
        if self.version <= 0:
            raise utils.ValidationError(
                'Expected version to be greater than 0, received %s'
                % self.version
            )

        if not isinstance(self.committer_id, str):
            raise utils.ValidationError(
                'Expected committer_id to be a string, received %s'
                % self.committer_id
            )
        if not utils.is_user_id_valid(
            self.committer_id,
            allow_system_user_id=True,
            allow_pseudonymous_id=True,
        ):
            raise utils.ValidationError(
                'Expected committer_id to be a valid user ID, received %s'
                % self.committer_id
            )

        if not isinstance(self.commit_type, str):
            raise utils.ValidationError(
                'Expected commit_type to be a string, received %s'
                % self.commit_type
            )
        if self.commit_type not in self.SUPPORTED_COMMIT_TYPES:
            raise utils.ValidationError(
                'Invalid commit_type: %s. Must be one of %s'
                % (self.commit_type, self.SUPPORTED_COMMIT_TYPES)
            )

        if self.commit_message is not None and not isinstance(
            self.commit_message, str
        ):
            raise utils.ValidationError(
                'Expected commit_message to be a string or None, received %s'
                % self.commit_message
            )

        if not isinstance(self.commit_cmds, list):
            raise utils.ValidationError(
                'Expected commit_cmds to be a list, received %s'
                % self.commit_cmds
            )
        for commit_cmd in self.commit_cmds:
            if not isinstance(commit_cmd, dict):
                raise utils.ValidationError(
                    'Expected commit_cmd to be a dict, received %s' % commit_cmd
                )
            try:
                SubtopicPageChange(commit_cmd)
            except Exception as e:
                raise utils.ValidationError(
                    'Commit command %s is not valid: %s' % (commit_cmd, e)
                ) from e

        self._validate_user_id_list(
            'commit_cmds_user_ids', self.commit_cmds_user_ids
        )
        self._validate_user_id_list('content_user_ids', self.content_user_ids)

        if not isinstance(self.created_on, datetime.datetime):
            raise utils.ValidationError(
                'Expected created_on to be a datetime.datetime, received %s'
                % self.created_on
            )

        if not isinstance(self.last_updated, datetime.datetime):
            raise utils.ValidationError(
                'Expected last_updated to be a datetime.datetime, received %s'
                % self.last_updated
            )
        if self.last_updated < self.created_on:
            raise utils.ValidationError(
                'Expected last_updated %s to be greater than or equal to '
                'created_on %s' % (self.last_updated, self.created_on)
            )

        if not isinstance(self.deleted, bool):
            raise utils.ValidationError(
                'Expected deleted to be a bool, received %s' % self.deleted
            )
