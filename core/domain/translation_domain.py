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

"""Domain objects related to translations."""

from __future__ import annotations

import enum
import json

from core import feconf, utils
from core.constants import constants
from core.domain import (  # pylint: disable=invalid-import-from
    translatable_object_registry,
)

import bs4
from typing import Any, Dict, Final, List, Optional, Set, TypedDict, Union


class ContentType(enum.Enum):
    """Represents all possible content types in the State."""

    CONTENT = 'content'
    INTERACTION = 'interaction'
    DEFAULT_OUTCOME = 'default_outcome'
    CUSTOMIZATION_ARG = 'ca'
    RULE = 'rule'
    FEEDBACK = 'feedback'
    HINT = 'hint'
    SOLUTION = 'solution'
    SECTION = 'section'
    METADATA = 'metadata'
    SKILL_DESCRIPTION = 'skill_description'
    SKILL_EXPLANATION = 'skill_explanation'
    MISCONCEPTION_FEEDBACK = 'misconception_feedback'


class TranslatableContentFormat(enum.Enum):
    """Represents all possible data types for any translatable content."""

    HTML = 'html'
    UNICODE_STRING = 'unicode'
    SET_OF_NORMALIZED_STRING = 'set_of_normalized_string'
    SET_OF_UNICODE_STRING = 'set_of_unicode_string'

    @classmethod
    def is_data_format_list(cls, data_format: str) -> bool:
        """Checks whether the content of translation with given format is of
        a list type.

        Args:
            data_format: str. The format of the translation.

        Returns:
            bool. Whether the content of translation is a list.
        """
        return data_format in (
            cls.SET_OF_NORMALIZED_STRING.value,
            cls.SET_OF_UNICODE_STRING.value,
        )


class TranslatableContentDict(TypedDict):
    """Dictionary representing TranslatableContent object."""

    content_id: str
    content_value: feconf.ContentValueType
    content_type: str
    content_format: str
    interaction_id: Optional[str]
    rule_type: Optional[str]


class TranslationStatus(enum.Enum):
    """Enum for translation status types."""

    NEW = 'new'
    UPDATE_NEEDED = 'update'


class PendingTranslationDict(TranslatableContentDict):
    """Dictionary representing PendingTranslationContent object."""

    status: str


class PendingTranslationContent:
    """PendingTranslationContent wraps a TranslatableContent and its status."""

    def __init__(
        self,
        translatable_content: TranslatableContent,
        status: TranslationStatus,
    ) -> None:
        """Constructs a PendingTranslationContent domain object.

        Args:
            translatable_content: TranslatableContent. The translatable content.
            status: TranslationStatus. The status of the translation.
        """
        self.translatable_content = translatable_content
        self.status = status

    @property
    def content_value(self) -> feconf.ContentValueType:
        """Returns the content value of the translatable content.

        Returns:
            ContentValueType. The content value.
        """
        return self.translatable_content.content_value

    @property
    def content_id(self) -> str:
        """Returns the content id of the translatable content.

        Returns:
            str. The content id.
        """
        return self.translatable_content.content_id

    @property
    def content_type(self) -> ContentType:
        """Returns the content type of the translatable content.

        Returns:
            ContentType. The content type.
        """
        return self.translatable_content.content_type

    @property
    def content_format(self) -> TranslatableContentFormat:
        """Returns the content format of the translatable content.

        Returns:
            TranslatableContentFormat. The content format.
        """
        return self.translatable_content.content_format

    def is_data_format_list(self) -> bool:
        """Checks whether the content is of a list type.

        Returns:
            bool. Whether the content is a list.
        """
        return self.translatable_content.is_data_format_list()

    def is_reviewer_only(self) -> bool:
        """Checks whether the content is translatable only by reviewers.

        Returns:
            bool. Whether the content is translatable only by reviewers.
        """
        return self.translatable_content.is_reviewer_only()

    def to_dict(self) -> PendingTranslationDict:
        """Returns the dict representation of PendingTranslationContent object.

        Returns:
            PendingTranslationDict. The dict representation of
            PendingTranslationContent.
        """
        content_dict = self.translatable_content.to_dict()
        pending_dict: PendingTranslationDict = {
            'content_id': content_dict['content_id'],
            'content_value': content_dict['content_value'],
            'content_type': content_dict['content_type'],
            'content_format': content_dict['content_format'],
            'interaction_id': content_dict['interaction_id'],
            'rule_type': content_dict['rule_type'],
            'status': self.status.value,
        }
        return pending_dict


class TranslatableContent:
    """TranslatableContent represents a content of a translatable object which
    can be translated into multiple languages.
    """

    def __init__(
        self,
        content_id: str,
        content_type: ContentType,
        content_format: TranslatableContentFormat,
        content_value: feconf.ContentValueType,
        interaction_id: Optional[str] = None,
        rule_type: Optional[str] = None,
    ) -> None:
        """Constructs an TranslatableContent domain object.

        Args:
            content_id: str. The id of the corresponding translatable content
                value.
            content_type: TranslatableContentFormat. The type of the
                corresponding content value.
            content_format: TranslatableContentFormat. The format of the
                content.
            content_value: ContentValueType. The content value which can be
                translated.
            interaction_id: str|None. The ID of the interaction in which the
                content is used.
            rule_type: str|None. The rule type of the answer group in which the
                content is used.
        """
        self.content_id = content_id
        self.content_type = content_type
        self.content_format = content_format
        self.content_value = content_value
        self.interaction_id = interaction_id
        self.rule_type = rule_type

    def to_dict(self) -> TranslatableContentDict:
        """Returns the dict representation of TranslatableContent object.

        Returns:
            TranslatableContentDict. The dict representation of
            TranslatableContent.
        """
        return {
            'content_id': self.content_id,
            'content_type': self.content_type.value,
            'content_format': self.content_format.value,
            'content_value': self.content_value,
            'interaction_id': self.interaction_id,
            'rule_type': self.rule_type,
        }

    def is_data_format_list(self) -> bool:
        """Checks whether the content is of a list type.

        Returns:
            bool. Whether the content is a list.
        """
        return TranslatableContentFormat.is_data_format_list(
            self.content_format.value
        )

    def is_reviewer_only(self) -> bool:
        """Checks whether the content is translatable only by reviewers.

        Returns:
            bool. Whether the content is translatable only by reviewers.
        """
        return (
            self.is_data_format_list() or self.content_type == ContentType.RULE
        )

    def is_content_empty(self) -> bool:
        """Checks whether the translatable content has no visible text or
        embedded RTE components to translate.

        Returns:
            bool. Whether the content is effectively empty.
        """
        if self.is_data_format_list():
            return False

        assert isinstance(self.content_value, str)
        if self.content_value.replace('\u200b', '').strip() == '':
            return True

        if self.content_format != TranslatableContentFormat.HTML:
            return False

        soup = bs4.BeautifulSoup(self.content_value, 'html.parser')
        for tag in soup.find_all():
            if tag.name.startswith('oppia-noninteractive-'):
                return False
        plain_text: str = soup.get_text()
        return plain_text.replace('\u200b', '').strip() == ''


class TranslatedContent:
    """Class representing a translation of translatable content. For example,
    if translatable content 'A' is translated into 'B' in a language other than
    English, then 'B' is a TranslatedContent instance that represents this
    class.
    A (TranslatableContent) -----(translation)-----> B (TranslatedContent).
    """

    def __init__(
        self,
        content_value: feconf.ContentValueType,
        content_format: TranslatableContentFormat,
        needs_update: bool,
    ) -> None:
        """Constructor for the TranslatedContent object.

        Args:
            content_value: ContentValueType. The content value which can be
                translated.
            content_format: TranslatableContentFormat. The format of the
                content.
            needs_update: bool. Whether the translated content needs an update.
        """
        self.content_value = content_value
        self.content_format = content_format
        self.needs_update = needs_update

    def to_dict(self) -> feconf.TranslatedContentDict:
        """Returns the dict representation of TranslatedContent object.

        Returns:
            TranslatedContentDict. A dict, mapping content_value and
            needs_update of a TranslatableContent instance to
            corresponding keys 'content_value' and 'needs_update'.
        """
        return {
            'content_value': self.content_value,
            'content_format': self.content_format.value,
            'needs_update': self.needs_update,
        }

    @classmethod
    def from_dict(
        cls, translated_content_dict: feconf.TranslatedContentDict
    ) -> TranslatedContent:
        """Returns the TranslatedContent object."""
        return cls(
            translated_content_dict['content_value'],
            TranslatableContentFormat(
                translated_content_dict['content_format']
            ),
            translated_content_dict['needs_update'],
        )


class TranslatableContentsCollection:
    """A class to collect all TranslatableContents from a translatable object
    and map them with their corresponding content-ids.
    """

    content_id_to_translatable_content: Dict[str, TranslatableContent]

    def __init__(self) -> None:
        """Constructs a TranslatableContentsCollection object."""
        self.content_id_to_translatable_content = {}

    def add_translatable_field(
        self,
        content_id: str,
        content_type: ContentType,
        content_format: TranslatableContentFormat,
        content_value: feconf.ContentValueType,
        interaction_id: Optional[str] = None,
        rule_type: Optional[str] = None,
    ) -> None:
        """Adds translatable field parameter to
        'content_id_to_translatable_content' dict.

        Args:
            content_id: str. The id of the corresponding translatable content
                value.
            content_type: TranslatableContentFormat. The type of the
                corresponding content value.
            content_format: TranslatableContentFormat. The format of the
                content.
            content_value: ContentValueType. The content value which can be
                translated.
            interaction_id: str|None. The ID of the interaction in which the
                content is used.
            rule_type: str|None. The rule type of the answer group in which the
                content is used.

        Raises:
            Exception. The content_id_to_translatable_content dict already
                contains the content_id.
        """
        if content_id in self.content_id_to_translatable_content:
            raise Exception(
                'Content_id %s already exists in the '
                'TranslatableContentsCollection.' % content_id
            )

        self.content_id_to_translatable_content[content_id] = (
            TranslatableContent(
                content_id,
                content_type,
                content_format,
                content_value,
                interaction_id,
                rule_type,
            )
        )

    def add_fields_from_translatable_object(
        self,
        translatable_object: BaseTranslatableObject,
        # Here we use type Any because the keyword arguments vary
        # depending on the specific translatable object subclass.
        **kwargs: Any,
    ) -> None:
        """Adds translatable fields from a translatable object parameter to
        'content_id_to_translatable_content' dict.

        NOTE: The functions take the entire translatable object as a param, as
        the process to fetch translatable collections from different objects
        are the same, and keeping this logic in one place will help avoid
        duplicate patterns in the callsite. It will also help the callsite
        look cleaner.

        Args:
            translatable_object: BaseTranslatableObject. An instance of
                BaseTranslatableObject class.
            **kwargs: *. The keyword args for registring translatable object.
        """
        self.content_id_to_translatable_content.update(
            translatable_object.get_translatable_contents_collection(
                **kwargs
            ).content_id_to_translatable_content
        )


class BaseTranslatableObject:
    """Base class for all translatable objects which contain translatable
    fields/objects. For example, a State is a translatable object in
    Exploration, a Hint is a translatable object in State, and a hint_content
    is a translatable field in Hint. So Exploration, State, and Hint all should
    be child classes of BaseTranslatableObject.
    """

    def get_translatable_contents_collection(
        # Here we use type Any because the keyword arguments vary
        # depending on the specific translatable object subclass.
        self,
        **kwargs: Any,
    ) -> TranslatableContentsCollection:
        """Get all translatable fields in a translatable object.

        Raises:
            NotImplementedError. The derived child class must implement the
                necessary logic to get all translatable fields in a
                translatable object.
        """
        raise NotImplementedError('Must be implemented in subclasses.')

    def get_translatable_content_ids(self) -> List[str]:
        """Get all translatable content's Ids.

        Returns:
            list(str). A list of translatable content's Id.
        """
        content_collection = self.get_translatable_contents_collection()

        return list(
            content_collection.content_id_to_translatable_content.keys()
        )

    def get_all_contents_which_need_translations(
        self,
        entity_translation: Union[EntityTranslation, None] = None,
        override_metadata_feature_flag: bool = False,
    ) -> Dict[str, PendingTranslationContent]:
        """Returns a list of PendingTranslationContent instances which need new or
        updated translations.

        Args:
            entity_translation: EntityTranslation. An object storing the
                existing translations of an entity.
            override_metadata_feature_flag: bool. Whether to override the
                metadata feature flag check.

        Returns:
            dict(str, PendingTranslationContent). Returns a dict of PendingTranslationContent.
        """
        if entity_translation is None:
            entity_translation = EntityTranslation.create_empty(
                entity_type=feconf.TranslatableEntityType.EXPLORATION,
                entity_id='',
                language_code='',
            )

        translatable_content_list = self.get_translatable_contents_collection(
            override_metadata_feature_flag=override_metadata_feature_flag
        ).content_id_to_translatable_content.values()

        content_id_to_translatable_content = {}

        for translatable_content in translatable_content_list:
            if translatable_content.is_content_empty():
                continue

            if (
                translatable_content.content_id
                not in entity_translation.translations
            ):
                content_id_to_translatable_content[
                    translatable_content.content_id
                ] = PendingTranslationContent(
                    translatable_content, TranslationStatus.NEW
                )
            elif entity_translation.translations[
                translatable_content.content_id
            ].needs_update:
                content_id_to_translatable_content[
                    translatable_content.content_id
                ] = PendingTranslationContent(
                    translatable_content, TranslationStatus.UPDATE_NEEDED
                )

        return content_id_to_translatable_content

    def get_translation_count(
        self,
        entity_translation: EntityTranslation,
        override_metadata_feature_flag: bool = False,
    ) -> int:
        """Returs the number of updated translations avialable.

        Args:
            entity_translation: EntityTranslation. The translation object
                containing translations.
            override_metadata_feature_flag: bool. Whether to override the
                metadata feature flag check.

        Returns:
            int. The number of translatable contnet for which translations are
            available in the given translation object.
        """
        count = 0
        for content_id in self.get_all_contents_which_need_translations(
            override_metadata_feature_flag=override_metadata_feature_flag
        ):
            if not content_id in entity_translation.translations:
                continue

            if not entity_translation.translations[content_id].needs_update:
                count += 1

        return count

    def are_translations_displayable(
        self,
        entity_translation: EntityTranslation,
        override_metadata_feature_flag: bool = False,
    ) -> bool:
        """Whether the given EntityTranslation in the given lanaguage is
        displayable.

        A language's translations are ready to be displayed if there are less
        than five missing or update-needed translations. In addition, all
        rule-related translations must be present.

        Args:
            entity_translation: EntityTranslation. An object storing the
                existing translations of an entity.
            override_metadata_feature_flag: bool. Whether to override the
                metadata feature flag check.

        Returns:
            list(TranslatableContent). Returns a list of TranslatableContent.
        """
        content_id_to_translatable_content = (
            self.get_translatable_contents_collection(
                override_metadata_feature_flag=override_metadata_feature_flag
            ).content_id_to_translatable_content
        )
        for (
            content_id,
            translatable_content,
        ) in content_id_to_translatable_content.items():
            if (
                translatable_content.content_type == ContentType.RULE
                and not content_id in entity_translation.translations
            ):
                # Rule-related translations cannot be missing.
                return False

        translatable_content_count = self.get_content_count(
            override_metadata_feature_flag=override_metadata_feature_flag
        )
        translated_content_count = self.get_translation_count(
            entity_translation,
            override_metadata_feature_flag=override_metadata_feature_flag,
        )

        translations_missing_count = (
            translatable_content_count - translated_content_count
        )
        return translations_missing_count < (
            feconf.MIN_ALLOWED_MISSING_OR_UPDATE_NEEDED_WRITTEN_TRANSLATIONS
        )

    def get_content_count(
        self, override_metadata_feature_flag: bool = False
    ) -> int:
        """Returns the total number of distinct content fields available in the
        exploration which are user facing and can be translated into
        different languages.

        (The content field includes state content, feedback, hints, solutions.)

        Args:
            override_metadata_feature_flag: bool. Whether to override the
                metadata feature flag check.

        Returns:
            int. The total number of distinct content fields available inside
            the exploration.
        """
        return len(
            self.get_all_contents_which_need_translations(
                override_metadata_feature_flag=override_metadata_feature_flag
            )
        )

    def get_reviewer_only_content_count(self) -> int:
        """Returns the total number of content items in the exploration that
        are only translatable by reviewers (e.g. rule inputs, content with
        'set_of_strings' data format).

        Returns:
            int. The number of reviewer-only content items.
        """
        count = 0
        content_id_to_translatable_content = self.get_translatable_contents_collection().content_id_to_translatable_content
        for (
            _,
            translatable_content,
        ) in content_id_to_translatable_content.items():
            if translatable_content.is_reviewer_only():
                count += 1
        return count

    def get_all_html_content_strings(self) -> List[str]:
        """Gets all html content strings used in the object.

        Returns:
            list(str). The list of html content strings.
        """
        html_list = []
        content_collection = self.get_translatable_contents_collection()
        translatable_contents = (
            content_collection.content_id_to_translatable_content.values()
        )
        for translatable_content in translatable_contents:
            if translatable_content.content_format == (
                TranslatableContentFormat.HTML
            ):
                # Ruling out the possibility of any other type for MyPy type
                # checking because content_value for rules can be a list of
                # strings.
                assert isinstance(translatable_content.content_value, str)
                html_list.append(translatable_content.content_value)

        return html_list

    def validate_translatable_contents(
        self, next_content_id_index: int
    ) -> None:
        """Validates the content Ids of the translatable contents.

        Args:
            next_content_id_index: int. The index for generating the Id
                for a content.
        """
        content_id_to_translatable_content = self.get_translatable_contents_collection().content_id_to_translatable_content

        for content_id in content_id_to_translatable_content.keys():
            content_id_suffix = content_id.split('_')[-1]

            if (
                content_id_suffix.isdigit()
                and int(content_id_suffix) > next_content_id_index
            ):
                raise utils.ValidationError(
                    'Expected all content id indexes to be less than the "next '
                    'content id index(%s)", but received content id %s'
                    % (next_content_id_index, content_id)
                )


class EntityTranslationDict(TypedDict):
    """Dictionary representing the EntityTranslation object."""

    entity_id: str
    entity_type: str
    entity_version: int
    language_code: str
    translations: Dict[str, feconf.TranslatedContentDict]


class EntityTranslation:
    """A domain object to store all translations for a given versioned-entity
    in a given language.

    NOTE: This domain object corresponds to EntityTranslationsModel in the
    storage layer.
    """

    def __init__(
        self,
        entity_id: str,
        entity_type: feconf.TranslatableEntityType,
        entity_version: int,
        language_code: str,
        translations: Dict[str, TranslatedContent],
    ):
        """Constructs an TranslatableContent domain object.

        Args:
            entity_id: str. The ID of the corresponding entity.
            entity_type: TranslatableEntityType. The type of the corresponding
                entity.
            entity_version: int. The version of the corresponding entity.
            language_code: str. The language code for the translations.
            translations: dict(str, TranslatedContent). A dict mapping each
                content_id in the entity to its TranslatedContent.
        """
        self.entity_id = entity_id
        self.entity_type = entity_type.value
        self.entity_version = entity_version
        self.language_code = language_code
        self.translations = translations

    def to_dict(self) -> EntityTranslationDict:
        """Returns the dict representation of the EntityTranslation object.

        Returns:
            EntityTranslationDict. The dict representation of the
            EntityTranslation object.
        """
        translations_dict = {
            content_id: translated_content.to_dict()
            for content_id, translated_content in self.translations.items()
        }

        return {
            'entity_id': self.entity_id,
            'entity_type': self.entity_type,
            'entity_version': self.entity_version,
            'language_code': self.language_code,
            'translations': translations_dict,
        }

    @classmethod
    def from_dict(
        cls, entity_translation_dict: EntityTranslationDict
    ) -> EntityTranslation:
        """Creates the EntityTranslation from the given dict.

        Args:
            entity_translation_dict: EntityTranslationDict. The dict
                representation of the EntityTranslation object.

        Returns:
            EntityTranslation. The EntityTranslation object created using the
            given dict.
        """
        translations_dict = entity_translation_dict['translations']
        content_id_to_translated_content = {}
        for content_id, translated_content in translations_dict.items():
            content_id_to_translated_content[content_id] = (
                TranslatedContent.from_dict(translated_content)
            )

        return cls(
            entity_translation_dict['entity_id'],
            feconf.TranslatableEntityType(
                entity_translation_dict['entity_type']
            ),
            entity_translation_dict['entity_version'],
            entity_translation_dict['language_code'],
            content_id_to_translated_content,
        )

    def validate(self) -> None:
        """Validates the EntityTranslation object.

        Raises:
            utils.ValidationError. One or more attributes of the
                EntityTranslation are invalid.
        """
        if not isinstance(self.entity_type, str):
            raise utils.ValidationError(
                'entity_type must be a string, recieved %r' % self.entity_type
            )
        if not isinstance(self.entity_id, str):
            raise utils.ValidationError(
                'entity_id must be a string, recieved %r' % self.entity_id
            )
        if not isinstance(self.entity_version, int):
            raise utils.ValidationError(
                'entity_version must be an int, recieved %r'
                % self.entity_version
            )
        if not isinstance(self.language_code, str):
            raise utils.ValidationError(
                'language_code must be a string, recieved %r'
                % self.language_code
            )

        for content_id, translated_content in self.translations.items():
            if not isinstance(content_id, str):
                raise utils.ValidationError(
                    'content_id must be a string, recieved %r' % content_id
                )
            if not isinstance(translated_content.needs_update, bool):
                raise utils.ValidationError(
                    'needs_update must be a bool, recieved %r'
                    % translated_content.needs_update
                )

    def add_translation(
        self,
        content_id: str,
        content_value: feconf.ContentValueType,
        content_format: TranslatableContentFormat,
        needs_update: bool,
    ) -> None:
        """Adds new TranslatedContent in the object.

        Args:
            content_id: str. The ID of the content.
            content_value: ContentValueType. The translation content.
            content_format: TranslatableContentFormat. The format of the
                content.
            needs_update: bool. Whether the translation needs update.
        """
        self.translations[content_id] = TranslatedContent(
            content_value, content_format, needs_update
        )

    def remove_translations(self, content_ids: List[str]) -> None:
        """Remove translations for the given list of content Ids.

        Args:
            content_ids: list(str). The list of content Ids for removing
                translations.
        """
        for content_id in content_ids:
            if content_id in self.translations:
                del self.translations[content_id]

    def mark_translations_needs_update(self, content_ids: List[str]) -> None:
        """Marks translation needs update for the given list of content Ids.

        Args:
            content_ids: list(str). The list of content Ids for to mark their
                translation needs update.
        """
        for content_id in content_ids:
            if content_id in self.translations:
                self.translations[content_id].needs_update = True

    @classmethod
    def create_empty(
        cls,
        entity_type: feconf.TranslatableEntityType,
        entity_id: str,
        language_code: str,
        entity_version: int = 0,
    ) -> EntityTranslation:
        """Creates a new and empty EntityTranslation object."""
        return cls(
            entity_id=entity_id,
            entity_type=entity_type,
            entity_version=entity_version,
            language_code=language_code,
            translations={},
        )


class MachineTranslation:
    """Domain object for machine translation of exploration content."""

    def __init__(
        self,
        source_language_code: str,
        target_language_code: str,
        source_text: str,
        translated_text: str,
    ) -> None:
        """Initializes a MachineTranslation domain object.

        Args:
            source_language_code: str. The language code for the source text
                language. Must be different from target_language_code.
            target_language_code: str. The language code for the target
                translation language. Must be different from
                source_language_code.
            source_text: str. The untranslated source text.
            translated_text: str. The machine generated translation of the
                source text into the target language.
        """
        self.source_language_code = source_language_code
        self.target_language_code = target_language_code
        self.source_text = source_text
        self.translated_text = translated_text

    def validate(self) -> None:
        """Validates properties of the MachineTranslation.

        Raises:
            ValidationError. One or more attributes of the MachineTranslation
                are invalid.
        """
        # TODO(#12341): Tidy up this logic once we have a canonical list of
        # language codes.
        if not utils.is_supported_audio_language_code(
            self.source_language_code
        ) and not utils.is_valid_language_code(self.source_language_code):
            raise utils.ValidationError(
                'Invalid source language code: %s' % self.source_language_code
            )

        # TODO(#12341): Tidy up this logic once we have a canonical list of
        # language codes.
        if not utils.is_supported_audio_language_code(
            self.target_language_code
        ) and not utils.is_valid_language_code(self.target_language_code):
            raise utils.ValidationError(
                'Invalid target language code: %s' % self.target_language_code
            )

        if self.source_language_code == self.target_language_code:
            raise utils.ValidationError(
                (
                    'Expected source_language_code to be different from '
                    'target_language_code: "%s" = "%s"'
                )
                % (self.source_language_code, self.target_language_code)
            )

    def to_dict(self) -> Dict[str, str]:
        """Converts the MachineTranslation domain instance into a dictionary
        form with its keys as the attributes of this class.

        Returns:
            dict. A dictionary containing the MachineTranslation class
            information in a dictionary form.
        """
        return {
            'source_language_code': self.source_language_code,
            'target_language_code': self.target_language_code,
            'source_text': self.source_text,
            'translated_text': self.translated_text,
        }


class FeaturedTranslationLanguageDict(TypedDict):
    """Dictionary representing a single featured translation language."""

    language_code: str
    explanation: str


class FeaturedTranslationLanguages:
    """Domain object representing the ordered list of featured ('Most needed')
    translation languages shown on the Contributor Dashboard.
    """

    def __init__(
        self,
        featured_translation_languages: List[FeaturedTranslationLanguageDict],
    ) -> None:
        """Initializes a FeaturedTranslationLanguages instance.

        Args:
            featured_translation_languages: list(FeaturedTranslationLanguageDict).
                The ordered list of featured translation languages, each a dict
                with keys 'language_code' and 'explanation'.
        """
        self.featured_translation_languages = featured_translation_languages

    def validate(self) -> None:
        """Validates the FeaturedTranslationLanguages domain object.

        Raises:
            utils.ValidationError. The value is not a list.
            utils.ValidationError. An entry is not a dict.
            utils.ValidationError. An entry is missing 'language_code' or
                'explanation'.
            utils.ValidationError. A language code is not a supported
                audio/voiceover language code.
            utils.ValidationError. A language code appears more than once.
            utils.ValidationError. An explanation is missing, empty, or
                whitespace-only.
        """
        if not isinstance(self.featured_translation_languages, list):
            raise utils.ValidationError(
                'Expected featured_translation_languages to be a list, '
                'received: %s' % self.featured_translation_languages
            )

        # Featured translation languages are drawn from the same set as
        # voiceover/audio languages (mirrors WrittenTranslations.validate()).
        allowed_language_codes = {
            language['id'] for language in constants.SUPPORTED_AUDIO_LANGUAGES
        }

        seen_language_codes: Set[str] = set()
        for featured_language in self.featured_translation_languages:
            if not isinstance(featured_language, dict):
                raise utils.ValidationError(
                    'Expected each featured language to be a dict, '
                    'received: %s' % featured_language
                )

            if (
                'language_code' not in featured_language
                or 'explanation' not in featured_language
            ):
                raise utils.ValidationError(
                    'Each featured language must contain \'language_code\' '
                    'and \'explanation\'.'
                )

            language_code = featured_language['language_code']
            explanation = featured_language['explanation']

            if not isinstance(language_code, str):
                raise utils.ValidationError(
                    'Expected language_code to be a string, received: %s'
                    % language_code
                )

            if language_code not in allowed_language_codes:
                raise utils.ValidationError(
                    'Invalid language code: %s' % language_code
                )

            if language_code in seen_language_codes:
                raise utils.ValidationError(
                    'Duplicate language code: %s' % language_code
                )
            seen_language_codes.add(language_code)

            if not isinstance(explanation, str) or not explanation.strip():
                raise utils.ValidationError(
                    'Expected a non-empty explanation for language %s.'
                    % language_code
                )


# WrittenTrasnlation and WrittenTranslations class is still used in topic and
# subtopic entity and will be removed from here as well once Topic and subtopic
# will also support translation feature.


class WrittenTranslationDict(TypedDict):
    """Dictionary representing the WrittenTranslation object."""

    data_format: str
    translation: Union[str, List[str]]
    needs_update: bool


class WrittenTranslation:
    """Value object representing a written translation for a content.

    Here, "content" could mean a string or a list of strings. The latter arises,
    for example, in the case where we are checking for equality of a learner's
    answer against a given set of strings. In such cases, the number of strings
    in the translation of the original object may not be the same as the number
    of strings in the original object.
    """

    DATA_FORMAT_HTML: Final = 'html'
    DATA_FORMAT_UNICODE_STRING: Final = 'unicode'
    DATA_FORMAT_SET_OF_NORMALIZED_STRING: Final = 'set_of_normalized_string'
    DATA_FORMAT_SET_OF_UNICODE_STRING: Final = 'set_of_unicode_string'

    DATA_FORMAT_TO_TRANSLATABLE_OBJ_TYPE: Dict[
        str, translatable_object_registry.TranslatableObjectNames
    ] = {
        DATA_FORMAT_HTML: 'TranslatableHtml',
        DATA_FORMAT_UNICODE_STRING: 'TranslatableUnicodeString',
        DATA_FORMAT_SET_OF_NORMALIZED_STRING: (
            'TranslatableSetOfNormalizedString'
        ),
        DATA_FORMAT_SET_OF_UNICODE_STRING: 'TranslatableSetOfUnicodeString',
    }

    def __init__(
        self,
        data_format: str,
        translation: Union[str, List[str]],
        needs_update: bool,
    ) -> None:
        """Initializes a WrittenTranslation domain object.

        Args:
            data_format: str. One of the keys in
                DATA_FORMAT_TO_TRANSLATABLE_OBJ_TYPE. Indicates the
                type of the field (html, unicode, etc.).
            translation: str|list(str). A user-submitted string or list of
                strings that matches the given data format.
            needs_update: bool. Whether the translation is marked as needing
                review.
        """
        self.data_format = data_format
        self.translation = translation
        self.needs_update = needs_update

    def to_dict(self) -> WrittenTranslationDict:
        """Returns a dict representing this WrittenTranslation domain object.

        Returns:
            dict. A dict, mapping all fields of WrittenTranslation instance.
        """
        return {
            'data_format': self.data_format,
            'translation': self.translation,
            'needs_update': self.needs_update,
        }

    @classmethod
    def from_dict(
        cls, written_translation_dict: WrittenTranslationDict
    ) -> WrittenTranslation:
        """Return a WrittenTranslation domain object from a dict.

        Args:
            written_translation_dict: dict. The dict representation of
                WrittenTranslation object.

        Returns:
            WrittenTranslation. The corresponding WrittenTranslation domain
            object.
        """
        return cls(
            written_translation_dict['data_format'],
            written_translation_dict['translation'],
            written_translation_dict['needs_update'],
        )

    def validate(self) -> None:
        """Validates properties of the WrittenTranslation, normalizing the
        translation if needed.

        Raises:
            ValidationError. One or more attributes of the WrittenTranslation
                are invalid.
        """
        if self.data_format not in (self.DATA_FORMAT_TO_TRANSLATABLE_OBJ_TYPE):
            raise utils.ValidationError(
                'Invalid data_format: %s' % self.data_format
            )

        translatable_class_name = self.DATA_FORMAT_TO_TRANSLATABLE_OBJ_TYPE[
            self.data_format
        ]
        translatable_obj_class = (
            translatable_object_registry.Registry.get_object_class(
                translatable_class_name
            )
        )
        self.translation = translatable_obj_class.normalize_value(
            self.translation
        )

        if not isinstance(self.needs_update, bool):
            raise utils.ValidationError(
                'Expected needs_update to be a bool, received %s'
                % self.needs_update
            )


class WrittenTranslationsDict(TypedDict):
    """Dictionary representing the WrittenTranslations object."""

    translations_mapping: Dict[str, Dict[str, WrittenTranslationDict]]


class WrittenTranslations:
    """Value object representing a content translations which stores
    translated contents of all state contents (like hints, feedback etc.) in
    different languages linked through their content_id.
    """

    def __init__(
        self, translations_mapping: Dict[str, Dict[str, WrittenTranslation]]
    ) -> None:
        """Initializes a WrittenTranslations domain object.

        Args:
            translations_mapping: dict. A dict mapping the content Ids
                to the dicts which is the map of abbreviated code of the
                languages to WrittenTranslation objects.
        """
        self.translations_mapping = translations_mapping

    def to_dict(self) -> WrittenTranslationsDict:
        """Returns a dict representing this WrittenTranslations domain object.

        Returns:
            dict. A dict, mapping all fields of WrittenTranslations instance.
        """
        translations_mapping: Dict[str, Dict[str, WrittenTranslationDict]] = {}
        for (
            content_id,
            language_code_to_written_translation,
        ) in self.translations_mapping.items():
            translations_mapping[content_id] = {}
            for (
                language_code,
                written_translation,
            ) in language_code_to_written_translation.items():
                translations_mapping[content_id][language_code] = (
                    written_translation.to_dict()
                )
        written_translations_dict: WrittenTranslationsDict = {
            'translations_mapping': translations_mapping
        }

        return written_translations_dict

    @classmethod
    def from_dict(
        cls, written_translations_dict: WrittenTranslationsDict
    ) -> WrittenTranslations:
        """Returns a WrittenTranslations domain object from a dict.

        Args:
            written_translations_dict: dict. The dict representation of
                WrittenTranslations object.

        Returns:
            WrittenTranslations. The corresponding WrittenTranslations domain
            object.
        """
        translations_mapping: Dict[str, Dict[str, WrittenTranslation]] = {}
        for (
            content_id,
            language_code_to_written_translation,
        ) in written_translations_dict['translations_mapping'].items():
            translations_mapping[content_id] = {}
            for (
                language_code,
                written_translation,
            ) in language_code_to_written_translation.items():
                translations_mapping[content_id][language_code] = (
                    WrittenTranslation.from_dict(written_translation)
                )

        return cls(translations_mapping)

    def validate(self, expected_content_id_list: Optional[List[str]]) -> None:
        """Validates properties of the WrittenTranslations.

        Args:
            expected_content_id_list: list(str)|None. A list of content id which
                are expected to be inside they WrittenTranslations.

        Raises:
            ValidationError. One or more attributes of the WrittenTranslations
                are invalid.
        """
        if expected_content_id_list is not None:
            if not set(self.translations_mapping.keys()) == (
                set(expected_content_id_list)
            ):
                raise utils.ValidationError(
                    'Expected state written_translations to match the listed '
                    'content ids %s, found %s'
                    % (
                        expected_content_id_list,
                        list(self.translations_mapping.keys()),
                    )
                )

        for (
            content_id,
            language_code_to_written_translation,
        ) in self.translations_mapping.items():
            if not isinstance(content_id, str):
                raise utils.ValidationError(
                    'Expected content_id to be a string, received %s'
                    % content_id
                )
            if not isinstance(language_code_to_written_translation, dict):
                raise utils.ValidationError(
                    'Expected content_id value to be a dict, received %s'
                    % language_code_to_written_translation
                )
            for (
                language_code,
                written_translation,
            ) in language_code_to_written_translation.items():
                if not isinstance(language_code, str):
                    raise utils.ValidationError(
                        'Expected language_code to be a string, received %s'
                        % language_code
                    )
                # Currently, we assume written translations are used by the
                # voice-artist to voiceover the translated text so written
                # translations can be in supported audio/voiceover languages.
                allowed_language_codes = [
                    language['id']
                    for language in (constants.SUPPORTED_AUDIO_LANGUAGES)
                ]
                if language_code not in allowed_language_codes:
                    raise utils.ValidationError(
                        'Invalid language_code: %s' % language_code
                    )

                written_translation.validate()

    def add_content_id_for_translation(self, content_id: str) -> None:
        """Adds a content id as a key for the translation into the
        content_translation dict.

        Args:
            content_id: str. The id representing a subtitled html.

        Raises:
            Exception. The content id isn't a string.
        """
        if not isinstance(content_id, str):
            raise Exception(
                'Expected content_id to be a string, received %s' % content_id
            )
        if content_id in self.translations_mapping:
            raise Exception('The content_id %s already exist.' % content_id)

        self.translations_mapping[content_id] = {}

    def delete_content_id_for_translation(self, content_id: str) -> None:
        """Deletes a content id from the content_translation dict.

        Args:
            content_id: str. The id representing a subtitled html.

        Raises:
            Exception. The content id isn't a string.
        """
        if not isinstance(content_id, str):
            raise Exception(
                'Expected content_id to be a string, received %s' % content_id
            )
        if content_id not in self.translations_mapping:
            raise Exception('The content_id %s does not exist.' % content_id)

        self.translations_mapping.pop(content_id, None)


class ContentIdGenerator:
    """Class to generate the content-id for a translatable content based on the
    next_content_id_index variable.
    """

    def __init__(self, start_index: int = 0) -> None:
        """Constructs an ContentIdGenerator object."""
        self.next_content_id_index = start_index

    def generate(
        self, content_type: ContentType, extra_prefix: Optional[str] = None
    ) -> str:
        """Generates the new content-id from the next content id."""
        content_id = content_type.value + '_'
        if extra_prefix:
            content_id += extra_prefix + '_'
        content_id += str(self.next_content_id_index)

        self.next_content_id_index += 1
        return content_id


class MachineTranslationProviderMapping:
    """Domain object representing the mapping of language codes to their
    configured translation providers.
    """

    def __init__(self, language_to_provider_mapping: Dict[str, str]) -> None:
        """Initializes a MachineTranslationProviderMapping instance.

        Args:
            language_to_provider_mapping: dict. A dict mapping
                ISO 639-1 language codes to translation provider identifiers.
                E.g. {'hi': 'azure', 'es': 'gcp'}.
        """
        self.language_to_provider_mapping = language_to_provider_mapping

    def validate(self) -> None:
        """Validates the language-to-provider mapping.

        Raises:
            utils.ValidationError. If the mapping is not a dictionary.
            utils.ValidationError. If any language code is invalid.
            utils.ValidationError. If any provider does not support the
                given language.
        """

        if not isinstance(self.language_to_provider_mapping, dict):
            raise utils.ValidationError(
                'language_to_provider_mapping must be a dictionary.'
            )
        machine_translation_providers = json.loads(
            utils.get_file_contents(
                'assets/auto_translation_provider_mapping.json'
            )
        )

        for (
            language_code,
            provider,
        ) in self.language_to_provider_mapping.items():
            if not utils.is_supported_audio_language_code(
                language_code
            ) and not utils.is_valid_language_code(language_code):
                raise utils.ValidationError(
                    'Invalid language code: %s' % language_code
                )
            supported_providers = machine_translation_providers.get(
                language_code, []
            )

            if provider not in supported_providers:
                raise utils.ValidationError(
                    'Provider %s does not support language %s.'
                    % (provider, language_code)
                )
