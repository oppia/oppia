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

"""Models for machine translation."""

from __future__ import annotations

from core import feconf, utils
from core.platform import models

from typing import TYPE_CHECKING, Dict, List, Optional, Sequence, TypedDict

if TYPE_CHECKING:  # pragma: no cover
    from mypy_imports import base_models, datastore_services

(base_models,) = models.Registry.import_models([models.Names.BASE_MODEL])

datastore_services = models.Registry.import_datastore_services()


class EntityTranslationReferenceDict(TypedDict):
    """Dictionary representing the reference to an entity translation model."""

    entity_type: feconf.TranslatableEntityType
    entity_id: str
    entity_version: int
    language_code: str


class EntityTranslationsModel(base_models.BaseModel):
    """Model for storing entity translations."""

    # The id of the corresponding entity.
    entity_id = datastore_services.StringProperty(required=True, indexed=True)
    # The type of the corresponding entity.
    entity_type = datastore_services.StringProperty(
        required=True,
        indexed=True,
        choices=[t.value for t in feconf.TranslatableEntityType],
    )
    # The version of the corresponding entity.
    entity_version = datastore_services.IntegerProperty(
        required=True, indexed=True
    )
    # The ISO 639-1 code for the language an entity is written in.
    language_code = datastore_services.StringProperty(
        required=True, indexed=True
    )
    # A dict representing content-id as keys and dict(TranslatedContent)
    # as values.
    translations = datastore_services.JsonProperty(required=True)

    @staticmethod
    def get_deletion_policy() -> base_models.DELETION_POLICY:
        """Model doesn't contain any data directly corresponding to a user."""
        return base_models.DELETION_POLICY.NOT_APPLICABLE

    @staticmethod
    def get_model_association_to_user() -> (
        base_models.MODEL_ASSOCIATION_TO_USER
    ):
        """Model does not contain user data."""
        return base_models.MODEL_ASSOCIATION_TO_USER.NOT_CORRESPONDING_TO_USER

    @classmethod
    def get_export_policy(cls) -> Dict[str, base_models.EXPORT_POLICY]:
        """Model doesn't contain any data directly corresponding to a user."""
        return dict(
            super(cls, cls).get_export_policy(),
            **{
                'entity_id': base_models.EXPORT_POLICY.NOT_APPLICABLE,
                'entity_type': base_models.EXPORT_POLICY.NOT_APPLICABLE,
                'entity_version': base_models.EXPORT_POLICY.NOT_APPLICABLE,
                'language_code': base_models.EXPORT_POLICY.NOT_APPLICABLE,
                'translations': base_models.EXPORT_POLICY.NOT_APPLICABLE,
            },
        )

    @staticmethod
    def _generate_id(
        entity_type: feconf.TranslatableEntityType,
        entity_id: str,
        entity_version: int,
        language_code: str,
    ) -> str:
        """Generates the ID for an entity translations model.

        Args:
            entity_type: TranslatableEntityType. The type of the entity.
            entity_id: str. The ID of the entity.
            entity_version: int. The version of the entity.
            language_code: str. The language code for the entity.

        Returns:
            str. Returns a unique id of the form
            [entity_type]-[entity_id]-[entity_version]-[language_code].
        """
        return '%s-%s-%s-%s' % (
            entity_type.value,
            entity_id,
            str(entity_version),
            language_code,
        )

    @classmethod
    def get_model(
        cls,
        entity_type: feconf.TranslatableEntityType,
        entity_id: str,
        entity_version: int,
        language_code: str,
    ) -> EntityTranslationsModel:
        """Gets EntityTranslationsModel by help of entity_type, entity_id,
        entity_version and language_code.

        Args:
            entity_type: TranslatableEntityType. The type of the entity whose
                translations are to be fetched.
            entity_id: str. The ID of the entity whose translations are to be
                fetched.
            entity_version: int. The version of the entity whose translations
                are to be fetched.
            language_code: str. The language code of the entity whose
                translations are to be fetched.

        Returns:
            EntityTranslationsModel. The EntityTranslationsModel
            instance corresponding to the given inputs, if such a translation
            exists, or None if no translation is found.
        """
        model_id = cls._generate_id(
            entity_type, entity_id, entity_version, language_code
        )
        return cls.get_by_id(model_id)

    @classmethod
    def get_model_multi(
        cls, entity_translation_references: List[EntityTranslationReferenceDict]
    ) -> List[Optional[EntityTranslationsModel]]:
        """Gets multiple EntityTranslationsModels by their references.

        Args:
            entity_translation_references: List[EntityTranslationReferenceDict].
                List of dictionaries containing entity translation references.

        Returns:
            List[Optional[EntityTranslationsModel]]. List of entity translation
            models corresponding to the given references.
        """
        model_ids = [
            cls._generate_id(
                reference['entity_type'],
                reference['entity_id'],
                reference['entity_version'],
                reference['language_code'],
            )
            for reference in entity_translation_references
        ]
        return cls.get_multi(model_ids)

    @classmethod
    def get_all_for_entity(
        cls,
        entity_type: feconf.TranslatableEntityType,
        entity_id: str,
        entity_version: int,
    ) -> Sequence[EntityTranslationsModel]:
        """Gets EntityTranslationsModels corresponding to the given entity, for
        all languages in which such models exist.

        Args:
            entity_type: TranslatableEntityType. The type of the entity whose
                translations are to be fetched.
            entity_id: str. The ID of the entity whose translations are to be
                fetched.
            entity_version: int. The version of the entity whose translations
                are to be fetched.

        Returns:
            list(EntityTranslationsModel|None). The EntityTranslationsModel
            instances corresponding to the given inputs, if such translations
            exist.
        """
        return cls.query(
            cls.entity_type == entity_type.value,
            cls.entity_id == entity_id,
            cls.entity_version == entity_version,
        ).fetch()

    @classmethod
    def create_new(
        cls,
        entity_type: str,
        entity_id: str,
        entity_version: int,
        language_code: str,
        translations: Dict[str, feconf.TranslatedContentDict],
    ) -> EntityTranslationsModel:
        """Creates and returns a new EntityTranslationsModel instance.

        Args:
            entity_type: TranslatableEntityType. The type of the entity.
            entity_id: str. The ID of the entity.
            entity_version: int. The version of the entity.
            language_code: str. The language code for the entity.
            translations: dict(str, TranslatedContentDict). A dict representing
                content-id as keys and dict(TranslatedContent) as values.

        Returns:
            EntityTranslationsModel. Returns a new EntityTranslationsModel.
        """
        return cls(
            id=cls._generate_id(
                feconf.TranslatableEntityType(entity_type),
                entity_id,
                entity_version,
                language_code,
            ),
            entity_type=entity_type,
            entity_id=entity_id,
            entity_version=entity_version,
            language_code=language_code,
            translations=translations,
        )


MACHINE_TRANSLATION_POLICY_ID = 'machine_translation_policy'
FEATURED_TRANSLATION_LANGUAGES_MODEL_ID = 'featured_translation_languages'


class MachineTranslationModel(base_models.BaseModel):
    """Model for storing machine generated translations for the purpose of
    preventing duplicate generation. Machine translations are used for reference
    purpose only and therefore are context agnostic. Model instances are mapped
    by a deterministic key generated from the source and target language codes,
    followed by a SHA-1 hash of the untranslated source text formated as
    follows:

        [source_language_code].[target_language_code].[hashed_source_text]

    See MachineTranslationModel._generate_id() below for details.
    The same origin text, source_language_code, and target_language_code always
    maps to the same key and therefore always returns the same translated_text.
    """

    # The untranslated source text.
    source_text = datastore_services.TextProperty(required=True, indexed=False)
    # A SHA-1 hash of the source text. This can be used to index the datastore
    # by source text.
    hashed_source_text = datastore_services.StringProperty(
        required=True, indexed=True
    )
    # The language code for the source text language. Must be different from
    # target_language_code.
    source_language_code = datastore_services.StringProperty(
        required=True, indexed=True
    )
    # The language code for the target translation language. Must be different
    # from source_language_code.
    target_language_code = datastore_services.StringProperty(
        required=True, indexed=True
    )
    # The machine generated translation of the source text into the target
    # language.
    translated_text = datastore_services.TextProperty(
        required=True, indexed=False
    )

    @classmethod
    def create(
        cls,
        source_language_code: str,
        target_language_code: str,
        source_text: str,
        translated_text: str,
    ) -> Optional[str]:
        """Creates a new MachineTranslationModel instance and returns its ID.

        Args:
            source_language_code: str. The language code for the source text
                language. Must be different from target_language_code.
            target_language_code: str. The language code for the target
                translation language. Must be different from
                source_language_code.
            source_text: str. The untranslated source text.
            translated_text: str. The machine generated translation of the
                source text into the target language.

        Returns:
            str|None. The id of the newly created
            MachineTranslationModel instance, or None if the inputs are
            invalid.
        """
        if source_language_code is target_language_code:
            return None
        # SHA-1 always produces a 40 digit hash. 50 is chosen here to prevent
        # convert_to_hash from truncating the hash.
        hashed_source_text = utils.convert_to_hash(source_text, 50)
        entity_id = cls._generate_id(
            source_language_code, target_language_code, hashed_source_text
        )
        translation_entity = cls(
            id=entity_id,
            hashed_source_text=hashed_source_text,
            source_language_code=source_language_code,
            target_language_code=target_language_code,
            source_text=source_text,
            translated_text=translated_text,
        )
        translation_entity.put()
        return entity_id

    @staticmethod
    def _generate_id(
        source_language_code: str,
        target_language_code: str,
        hashed_source_text: str,
    ) -> str:
        """Generates a valid, deterministic key for a MachineTranslationModel
        instance.

        Args:
            source_language_code: str. The language code for the source text
                language. Must be different from target_language_code.
            target_language_code: str. The language code for the target
                translation language. Must be different from
                source_language_code.
            hashed_source_text: str. An SHA-1 hash of the untranslated source
                text.

        Returns:
            str. The deterministically generated identifier for this entity of
            the form:

            [source_language_code].[target_language_code].[hashed_source_text]
        """
        return '%s.%s.%s' % (
            source_language_code,
            target_language_code,
            hashed_source_text,
        )

    @classmethod
    def get_machine_translation(
        cls,
        source_language_code: str,
        target_language_code: str,
        source_text: str,
    ) -> Optional[MachineTranslationModel]:
        """Gets MachineTranslationModel by language codes and source text.

        Args:
            source_language_code: str. The language code for the source text
                language. Must be different from target_language_code.
            target_language_code: str. The language code for the target
                translation language. Must be different from
                source_language_code.
            source_text: str. The untranslated source text.

        Returns:
            MachineTranslationModel|None. The MachineTranslationModel
            instance corresponding to the given inputs, if such a translation
            exists, or None if no translation is found.
        """
        hashed_source_text = utils.convert_to_hash(source_text, 50)
        instance_id = cls._generate_id(
            source_language_code, target_language_code, hashed_source_text
        )
        return cls.get(instance_id, strict=False)

    @staticmethod
    def get_deletion_policy() -> base_models.DELETION_POLICY:
        """Model is not associated with users."""
        return base_models.DELETION_POLICY.NOT_APPLICABLE

    @staticmethod
    def get_model_association_to_user() -> (
        base_models.MODEL_ASSOCIATION_TO_USER
    ):
        """Model is not associated with users."""
        return base_models.MODEL_ASSOCIATION_TO_USER.NOT_CORRESPONDING_TO_USER

    @classmethod
    def get_export_policy(cls) -> Dict[str, base_models.EXPORT_POLICY]:
        """Model is not associated with users."""
        return dict(
            super(cls, cls).get_export_policy(),
            **{
                'source_text': base_models.EXPORT_POLICY.NOT_APPLICABLE,
                'hashed_source_text': base_models.EXPORT_POLICY.NOT_APPLICABLE,
                'source_language_code': base_models.EXPORT_POLICY.NOT_APPLICABLE,
                'target_language_code': base_models.EXPORT_POLICY.NOT_APPLICABLE,
                'translated_text': base_models.EXPORT_POLICY.NOT_APPLICABLE,
            },
        )


class MachineTranslationPolicyModel(base_models.BaseModel):
    """Singleton model for storing machine translation policy configuration.
    There should only be one instance of this model, identified by
    MACHINE_TRANSLATION_POLICY_ID.
    """

    automatic_translation_is_enabled = datastore_services.BooleanProperty(
        required=True, indexed=False, default=False
    )
    # A dict mapping language codes to their translation provider identifiers.
    # E.g. {'hi': 'azure', 'es': 'gcp'}
    language_to_provider_mapping = datastore_services.JsonProperty(
        required=True, default={}
    )

    @staticmethod
    def get_deletion_policy() -> base_models.DELETION_POLICY:
        """Model doesn't contain any data directly corresponding to a user."""
        return base_models.DELETION_POLICY.NOT_APPLICABLE

    @staticmethod
    def get_model_association_to_user() -> (
        base_models.MODEL_ASSOCIATION_TO_USER
    ):
        """Model does not contain user data."""
        return base_models.MODEL_ASSOCIATION_TO_USER.NOT_CORRESPONDING_TO_USER

    @classmethod
    def get_export_policy(cls) -> Dict[str, base_models.EXPORT_POLICY]:
        """Model doesn't contain any data directly corresponding to a user."""
        return dict(
            super(cls, cls).get_export_policy(),
            **{
                'automatic_translation_is_enabled': (
                    base_models.EXPORT_POLICY.NOT_APPLICABLE
                ),
                'language_to_provider_mapping': (
                    base_models.EXPORT_POLICY.NOT_APPLICABLE
                ),
            },
        )


class FeaturedTranslationLanguagesModel(base_models.BaseModel):
    """Singleton model storing the featured ('Most needed') translation
    languages shown on the Contributor Dashboard translation tab.

    There should be exactly one instance of this model, identified by
    FEATURED_TRANSLATION_LANGUAGES_MODEL_ID.
    """

    # A list of dicts, each of the form:
    #   {'language_code': str, 'explanation': str}.
    # List order is significant: it is the display order of the featured
    # ('Most needed') languages on the Contributor Dashboard.
    featured_translation_languages = datastore_services.JsonProperty(
        required=True, default=[]
    )

    @staticmethod
    def get_deletion_policy() -> base_models.DELETION_POLICY:
        """Model doesn't contain any data directly corresponding to a user."""
        return base_models.DELETION_POLICY.NOT_APPLICABLE

    @staticmethod
    def get_model_association_to_user() -> (
        base_models.MODEL_ASSOCIATION_TO_USER
    ):
        """Model does not contain user data."""
        return base_models.MODEL_ASSOCIATION_TO_USER.NOT_CORRESPONDING_TO_USER

    @classmethod
    def get_export_policy(cls) -> Dict[str, base_models.EXPORT_POLICY]:
        """Model doesn't contain any data directly corresponding to a user."""
        return dict(
            super(cls, cls).get_export_policy(),
            **{
                'featured_translation_languages': (
                    base_models.EXPORT_POLICY.NOT_APPLICABLE
                ),
            },
        )

    # Here we use MyPy ignore because we intentionally drop the entity_id
    # argument of the base method: this is a singleton, whose id is always
    # FEATURED_TRANSLATION_LANGUAGES_MODEL_ID.
    @classmethod
    def get(  # type: ignore[override]
        cls, strict: bool = True
    ) -> Optional[FeaturedTranslationLanguagesModel]:
        """Retrieves the singleton featured translation languages model.

        Args:
            strict: bool. Whether to fail noisily if no model exists.

        Returns:
            FeaturedTranslationLanguagesModel|None. The singleton instance, or
            None if it does not exist and strict is False.
        """
        return super().get(
            FEATURED_TRANSLATION_LANGUAGES_MODEL_ID, strict=strict
        )

    @classmethod
    def create(
        cls, featured_translation_languages: List[Dict[str, str]]
    ) -> FeaturedTranslationLanguagesModel:
        """Creates the singleton instance.

        Args:
            featured_translation_languages: list(dict). The ordered list of
                featured translation languages, each a dict with keys
                'language_code' and 'explanation'.

        Returns:
            FeaturedTranslationLanguagesModel. The newly created instance.

        Raises:
            Exception. The singleton instance already exists.
        """
        if cls.get(strict=False) is not None:
            raise Exception(
                'The featured translation languages model already exists.'
            )
        entity = cls(
            id=FEATURED_TRANSLATION_LANGUAGES_MODEL_ID,
            featured_translation_languages=featured_translation_languages,
        )
        entity.update_timestamps()
        entity.put()
        return entity

    @classmethod
    def upsert(
        cls, featured_translation_languages: List[Dict[str, str]]
    ) -> FeaturedTranslationLanguagesModel:
        """Creates the singleton instance if it does not yet exist, otherwise
        updates the existing instance's featured translation languages.

        Args:
            featured_translation_languages: list(dict). The ordered list of
                featured translation languages, each a dict with keys
                'language_code' and 'explanation'.

        Returns:
            FeaturedTranslationLanguagesModel. The created or updated instance.
        """
        model = cls.get(strict=False)
        if model is None:
            model = cls(id=FEATURED_TRANSLATION_LANGUAGES_MODEL_ID)
        model.featured_translation_languages = featured_translation_languages
        model.update_timestamps()
        model.put()
        return model

    # Here we use MyPy ignore because we constrain the base put() to enforce
    # that this model can only ever be stored under the fixed singleton id.
    def put(self) -> None:  # type: ignore[override]
        """Saves the singleton instance, enforcing the fixed id."""
        if self.id != FEATURED_TRANSLATION_LANGUAGES_MODEL_ID:
            raise Exception(
                'The featured translation languages model id must be \'%s\'.'
                % FEATURED_TRANSLATION_LANGUAGES_MODEL_ID
            )
        super().put()


class AutoTranslationCacheModel(base_models.BaseModel):
    """Model for caching AI-generated translations to avoid duplicate
    API calls. Model instances are mapped by a deterministic key generated
    from the source and target language codes, followed by a SHA-1 hash
    of the source text, formatted as:

        [source_language_code].[target_language_code].[hashed_source_text]

    See AutoTranslationCacheModel._generate_id() below for details.
    """

    # The untranslated source text.
    source_text = datastore_services.TextProperty(required=True, indexed=False)
    # The language code for the source text language.
    source_language_code = datastore_services.StringProperty(
        required=True, indexed=True
    )
    # The language code for the target translation language.
    target_language_code = datastore_services.StringProperty(
        required=True, indexed=True
    )
    # The AI-generated translation of the source text into the target language.
    translated_text = datastore_services.TextProperty(
        required=True, indexed=False
    )

    @staticmethod
    def _generate_id(
        source_language_code: str,
        target_language_code: str,
        hashed_source_text: str,
    ) -> str:
        """Generates a deterministic key for an AutoTranslationCacheModel
        instance.

        Args:
            source_language_code: str. The language code for the source text.
            target_language_code: str. The language code for the translation.
            hashed_source_text: str. A SHA-1 hash of the source text.

        Returns:
            str. The deterministically generated identifier of the form:
            [source_language_code].[target_language_code].[hashed_source_text]
        """
        return '%s.%s.%s' % (
            source_language_code,
            target_language_code,
            hashed_source_text,
        )

    @classmethod
    def get_translation(
        cls,
        source_language_code: str,
        target_language_code: str,
        source_text: str,
    ) -> Optional[AutoTranslationCacheModel]:
        """Gets a cached translation by language codes and source text.

        Args:
            source_language_code: str. The language code for the source text.
            target_language_code: str. The language code for the translation.
            source_text: str. The untranslated source text.

        Returns:
            AutoTranslationCacheModel|None. The cached model instance if
            found, or None if no cached translation exists.
        """
        hashed_source_text = utils.convert_to_hash(source_text, 50)
        instance_id = cls._generate_id(
            source_language_code, target_language_code, hashed_source_text
        )
        return cls.get(instance_id, strict=False)

    @classmethod
    def create(
        cls,
        source_language_code: str,
        target_language_code: str,
        source_text: str,
        translated_text: str,
    ) -> str:
        """Creates a new AutoTranslationCacheModel instance.

        Args:
            source_language_code: str. The language code for the source text.
            target_language_code: str. The language code for the translation.
            source_text: str. The untranslated source text.
            translated_text: str. The sanitized AI-generated translation.

        Returns:
            str. The ID of the newly created model instance.
        """
        hashed_source_text = utils.convert_to_hash(source_text, 50)
        entity_id = cls._generate_id(
            source_language_code, target_language_code, hashed_source_text
        )
        cache_entity = cls(
            id=entity_id,
            source_text=source_text,
            source_language_code=source_language_code,
            target_language_code=target_language_code,
            translated_text=translated_text,
        )
        cache_entity.put()
        return entity_id

    @staticmethod
    def get_deletion_policy() -> base_models.DELETION_POLICY:
        """Model is not associated with users."""
        return base_models.DELETION_POLICY.NOT_APPLICABLE

    @staticmethod
    def get_model_association_to_user() -> (
        base_models.MODEL_ASSOCIATION_TO_USER
    ):
        """Model is not associated with users."""
        return base_models.MODEL_ASSOCIATION_TO_USER.NOT_CORRESPONDING_TO_USER

    @classmethod
    def get_export_policy(cls) -> Dict[str, base_models.EXPORT_POLICY]:
        """Model is not associated with users."""
        return dict(
            super(cls, cls).get_export_policy(),
            **{
                'source_text': base_models.EXPORT_POLICY.NOT_APPLICABLE,
                'source_language_code': (
                    base_models.EXPORT_POLICY.NOT_APPLICABLE
                ),
                'target_language_code': (
                    base_models.EXPORT_POLICY.NOT_APPLICABLE
                ),
                'translated_text': base_models.EXPORT_POLICY.NOT_APPLICABLE,
            },
        )
