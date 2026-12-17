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

"""Functions for retrieving machine translations."""

from __future__ import annotations

import logging

from core import feconf
from core.constants import constants
from core.domain import exp_domain, translation_domain, translation_fetchers
from core.platform import models

from typing import Dict, List, Optional, Tuple, Union, cast

MYPY = False
if MYPY:  # pragma: no cover
    from core.domain import skill_domain, story_domain, topic_domain
    from mypy_imports import translate_services, translation_models


translate_services = models.Registry.import_translate_services()

(translation_models,) = models.Registry.import_models(
    [models.Names.TRANSLATION]
)


def get_and_cache_machine_translation(
    source_language_code: str, target_language_code: str, source_text: str
) -> Optional[str]:
    """Gets a machine translation of the source text for the given source and
    target languages. If no translation exists in the datastore for the given
    input, generates a machine translation using cloud_translate_services and
    saves the translation to the datastore.

    Args:
        source_language_code: str. The language code for the source text
            language. Must be different from target_language_code.
        target_language_code: str. The language code for the target
            translation language. Must be different from source_language_code.
        source_text: str. The untranslated source text.

    Returns:
        str|None. The translated text or None if no translation is found.
    """
    translation = translation_fetchers.get_machine_translation(
        source_language_code, target_language_code, source_text.strip()
    )
    if translation is not None:
        return translation.translated_text

    translated_text = None
    try:
        translated_text = translate_services.translate_text(
            source_text, source_language_code, target_language_code
        )
    # An error here indicates a valid, but not allowlisted language code, or an
    # error raised by the Google Cloud Translate API. The error is logged
    # instead of raised to provide an uninterrupted end user experience while
    # still providing error context on the back-end.
    except ValueError as e:
        logging.error(e)

    if translated_text is not None:
        translation_models.MachineTranslationModel.create(
            source_language_code,
            target_language_code,
            source_text,
            translated_text,
        )

    return translated_text


def add_new_translation(
    entity_type: feconf.TranslatableEntityType,
    entity_id: str,
    entity_version: int,
    language_code: str,
    content_id: str,
    translated_content: translation_domain.TranslatedContent,
) -> None:
    """Adds new translated content for the entity in the EntityTranslation
    model.

    Args:
        entity_type: TranslatableEntityType. The type of the entity.
        entity_id: str. The ID of the entity.
        entity_version: int. The version of the entity.
        language_code: str. The language code for the entity.
        content_id: str. The Id of the content.
        translated_content: TranslatedContent. The translated content object.
    """
    entity_translation = translation_fetchers.get_entity_translation(
        entity_type, entity_id, entity_version, language_code
    )
    entity_translation.translations[content_id] = translated_content
    entity_translation.validate()

    model = translation_models.EntityTranslationsModel.create_new(
        entity_type.value,
        entity_id,
        entity_version,
        language_code,
        entity_translation.to_dict()['translations'],
    )
    model.update_timestamps()
    model.put()


def compute_carried_forward_topic_translations(
    old_topic: topic_domain.Topic, updated_topic: topic_domain.Topic
) -> List[translation_models.EntityTranslationsModel]:
    """Computes topic translations to carry forward to the next version,
    marking changed text stale.

    Args:
        old_topic: Topic. The original topic domain object.
        updated_topic: Topic. The updated topic domain object.

    Returns:
        list(EntityTranslationsModel). The list of entity translations models.
    """
    old_contents = old_topic.get_translatable_contents_collection().content_id_to_translatable_content
    updated_contents = updated_topic.get_translatable_contents_collection().content_id_to_translatable_content
    translation_models_to_save = []
    for (
        entity_translation
    ) in translation_fetchers.get_all_entity_translations_for_entity(
        feconf.TranslatableEntityType.TOPIC,
        old_topic.id,
        old_topic.version,
    ):
        for content_id in list(entity_translation.translations):
            if content_id not in updated_contents:
                del entity_translation.translations[content_id]
            elif (
                content_id not in old_contents
                or old_contents[content_id].content_value
                != updated_contents[content_id].content_value
            ):
                entity_translation.translations[content_id].needs_update = True
        translation_models_to_save.append(
            translation_models.EntityTranslationsModel.create_new(
                feconf.ENTITY_TYPE_TOPIC,
                updated_topic.id,
                updated_topic.version,
                entity_translation.language_code,
                entity_translation.to_dict()['translations'],
            )
        )
    return translation_models_to_save


def carry_forward_topic_translations(
    old_topic: topic_domain.Topic, updated_topic: topic_domain.Topic
) -> None:
    """Copies topic translations to the next version, marking changed text
    stale.

    Args:
        old_topic: Topic. The original topic domain object.
        updated_topic: Topic. The updated topic domain object.
    """
    translation_models_to_save = compute_carried_forward_topic_translations(
        old_topic, updated_topic
    )
    if translation_models_to_save:
        translation_models.EntityTranslationsModel.update_timestamps_multi(
            translation_models_to_save
        )
        translation_models.EntityTranslationsModel.put_multi(
            translation_models_to_save
        )


def _apply_changes(
    entity_translation: translation_domain.EntityTranslation,
    translation_changes: List[exp_domain.ExplorationChange],
) -> None:
    """Applies the changes to the entity_translation object.

    Args:
        entity_translation: EntityTranslation. The entity translation object.
        translation_changes: list(ExplorationChange). The list of changes to be
            applied.

    Raises:
        Exception. Invalid translation change cmd.
    """
    for change in translation_changes:
        if change.cmd == exp_domain.CMD_EDIT_TRANSLATION:
            # Here we use cast because we are narrowing down the type of
            # 'change' from exp_domain.ExplorationChange to specific type of
            # change EditTranslationsChangesCmd.
            change = cast(exp_domain.EditTranslationsChangesCmd, change)

            if entity_translation.language_code != change.language_code:
                continue
            entity_translation.translations[change.content_id] = (
                translation_domain.TranslatedContent.from_dict(
                    change.translation
                )
            )
        elif change.cmd == exp_domain.CMD_REMOVE_TRANSLATIONS:
            entity_translation.remove_translations([change.content_id])
        elif change.cmd == exp_domain.CMD_MARK_TRANSLATIONS_NEEDS_UPDATE:
            entity_translation.mark_translations_needs_update(
                [change.content_id]
            )
        elif change.cmd == (
            exp_domain.CMD_MARK_TRANSLATION_NEEDS_UPDATE_FOR_LANGUAGE
        ):
            if entity_translation.language_code == change.language_code:
                entity_translation.mark_translations_needs_update(
                    [change.content_id]
                )
        else:
            raise Exception('Invalid translation change cmd: %s' % change.cmd)

    entity_translation.validate()


def compute_translation_related_change(
    updated_exploration: exp_domain.Exploration,
    translation_changes: List[exp_domain.ExplorationChange],
) -> Tuple[List[translation_models.EntityTranslationsModel], Dict[str, int]]:
    """Create new EntityTranslation models corresponding to translation related
    changes.

    Args:
        updated_exploration: Exploration. The updated exploration object.
        translation_changes: list(ExplorationChange). The list of changes to be
            applied.

    Returns:
        Tuple(list(EntityTranslationsModel), dict(str, int)). A tuple containing
        list of new EntityTranslationsModel and a dict with count of translated
        contents as value and the languages as key.
    """
    language_code_to_entity_translation = {
        entity_translation.language_code: entity_translation
        for entity_translation in (
            translation_fetchers.get_all_entity_translations_for_entity(
                feconf.TranslatableEntityType.EXPLORATION,
                updated_exploration.id,
                updated_exploration.version - 1,
            )
        )
    }

    # Create EntityTranslation object for new languages.
    for change in translation_changes:
        if change.cmd != exp_domain.CMD_EDIT_TRANSLATION:
            continue
        if change.language_code in language_code_to_entity_translation:
            continue

        language_code_to_entity_translation[change.language_code] = (
            translation_domain.EntityTranslation.create_empty(
                feconf.TranslatableEntityType.EXPLORATION,
                updated_exploration.id,
                change.language_code,
                updated_exploration.version - 1,
            )
        )

    # Create entity_translation models for all languages.
    new_translation_models = []
    translation_counts = {}
    for entity_translation in language_code_to_entity_translation.values():
        _apply_changes(entity_translation, translation_changes)

        translation_counts[entity_translation.language_code] = (
            updated_exploration.get_translation_count(entity_translation)
        )

        new_translation_models.append(
            translation_models.EntityTranslationsModel.create_new(
                entity_translation.entity_type,
                entity_translation.entity_id,
                entity_translation.entity_version + 1,
                entity_translation.language_code,
                entity_translation.to_dict()['translations'],
            )
        )
    return new_translation_models, translation_counts


def compute_translation_related_changes_upon_revert(
    reverted_exploration: exp_domain.Exploration, revert_to_version: int
) -> Tuple[List[translation_models.EntityTranslationsModel], Dict[str, int]]:
    """Create new EntityTranslation models corresponding to translation related
    changes upon exploration revert.

    Args:
        reverted_exploration: Exploration. The reverted explortaion. Note that
            this object should already reflect the revert.
        revert_to_version: int. The version of the exploration to which the
            exploration is getting reverted to.

    Returns:
        Tuple(list(EntityTranslationsModel), dict(str, int)). A tuple containing
        list of new EntityTranslationsModel and a dict with count of translated
        contents as value and the languages as key.
    """
    language_code_to_entity_translation = {
        entity_translation.language_code: entity_translation
        for entity_translation in (
            translation_fetchers.get_all_entity_translations_for_entity(
                feconf.TranslatableEntityType.EXPLORATION,
                reverted_exploration.id,
                revert_to_version,
            )
        )
    }

    # Create entity_translation models for all languages.
    new_translation_models = []
    translation_counts = {}
    for entity_translation in language_code_to_entity_translation.values():
        translation_counts[entity_translation.language_code] = (
            reverted_exploration.get_translation_count(entity_translation)
        )

        new_translation_models.append(
            translation_models.EntityTranslationsModel.create_new(
                entity_translation.entity_type,
                entity_translation.entity_id,
                reverted_exploration.version,
                entity_translation.language_code,
                entity_translation.to_dict()['translations'],
            )
        )
    return new_translation_models, translation_counts


def get_languages_with_complete_translation(
    exploration: exp_domain.Exploration,
) -> List[str]:
    """Returns a list of language codes in which the exploration translation
    is 100%.

    Returns:
        list(str). A list of language codes in which the translation for the
        exploration is complete i.e, 100%.
    """
    content_count = exploration.get_content_count()
    language_code_list = []
    for language_code, count in get_translation_counts(
        feconf.TranslatableEntityType.EXPLORATION, exploration
    ).items():
        if count == content_count:
            language_code_list.append(language_code)

    return language_code_list


def get_displayable_translation_languages(
    entity_type: feconf.TranslatableEntityType, entity: exp_domain.Exploration
) -> List[str]:
    """Returns a list of language codes in which the exploration translation
    is 100%.

    Returns:
        list(str). A list of language codes in which the translation for the
        exploration is complete i.e, 100%.
    """
    language_code_list = []
    entity_translations = (
        translation_fetchers.get_all_entity_translations_for_entity(
            entity_type, entity.id, entity.version
        )
    )

    for entity_translation in entity_translations:
        if entity.are_translations_displayable(entity_translation):
            language_code_list.append(entity_translation.language_code)

    return language_code_list


def get_translation_counts(
    entity_type: feconf.TranslatableEntityType,
    entity: Union[
        exp_domain.Exploration,
        story_domain.Story,
        skill_domain.Skill,
        topic_domain.Topic,
    ],
) -> Dict[str, int]:
    """Returns a dict representing the number of translations available in a
    language for which there exists at least one translation in the
    entity.

    Returns:
        dict(str, int). A dict with language code as a key and number of
        translation available in that language as the value.
    """
    entity_translations = (
        translation_fetchers.get_all_entity_translations_for_entity(
            entity_type, entity.id, entity.version
        )
    )
    return {
        entity_translation.language_code: (
            entity.get_translation_count(entity_translation)
            if isinstance(entity, translation_domain.BaseTranslatableObject)
            else len(entity_translation.translations)
        )
        for entity_translation in entity_translations
    }


def get_translation_missing_reasons(
    exploration: exp_domain.Exploration,
    new_translation_models: Optional[
        List[translation_models.EntityTranslationsModel]
    ] = None,
) -> Dict[str, List[str]]:
    """Returns a dict mapping language codes to a list of missing reasons
    ('new' or 'update') for that language.

    Args:
        exploration: Exploration. The Exploration object.
        new_translation_models: list(EntityTranslationsModel)|None. Optional list of
            new translation models that haven't been saved to the datastore yet.

    Returns:
        dict(str, list(str)). A dict mapping language code to reasons.
    """
    if new_translation_models is not None:
        entity_translations = [
            translation_fetchers.get_entity_translation_from_model(model)
            for model in new_translation_models
            if model.entity_id == exploration.id
        ]
    else:
        entity_translations = (
            translation_fetchers.get_all_entity_translations_for_entity(
                feconf.TranslatableEntityType.EXPLORATION,
                exploration.id,
                exploration.version,
            )
        )

    missing_reasons = {}
    for entity_translation in entity_translations:
        reasons: set[str] = set()
        for state in exploration.states.values():
            pending_contents = state.get_all_contents_which_need_translations(
                entity_translation
            ).values()
            for content in pending_contents:
                reasons.add(content.status.value)
        if reasons:
            missing_reasons[entity_translation.language_code] = sorted(
                list(reasons)
            )

    return missing_reasons


def get_translatable_text(
    exploration: exp_domain.Exploration, language_code: str
) -> Dict[str, Dict[str, translation_domain.PendingTranslationContent]]:
    """Returns all the contents which needs translation in the given
    language.

    Args:
        exploration: Exploration. The Exploration object.
        language_code: str. The language code in which translation is
            required.

    Returns:
        dict(str, dict(str, PendingTranslationContent)). A dict with state names
        as keys and a dict mapping content IDs to PendingTranslationContent as values.
    """
    entity_translations = translation_fetchers.get_entity_translation(
        feconf.TranslatableEntityType.EXPLORATION,
        exploration.id,
        exploration.version,
        language_code,
    )
    state_names_to_content_id_mapping = {}
    for state_name, state in exploration.states.items():
        state_names_to_content_id_mapping[state_name] = (
            state.get_all_contents_which_need_translations(entity_translations)
        )

    return state_names_to_content_id_mapping


def is_automatic_translation_enabled() -> bool:
    """Returns whether the automatic translation feature is enabled.

    Returns:
        bool. True if automatic translation is enabled, False otherwise.
    """
    model = translation_models.MachineTranslationPolicyModel.get(
        translation_models.MACHINE_TRANSLATION_POLICY_ID, strict=False
    )
    if model is None:
        return False
    # Here we use cast because BooleanProperty returns Any type at the
    # type-checking level, but we know the stored value is always bool.
    return cast(bool, model.automatic_translation_is_enabled)


def get_machine_translation_provider_mapping() -> Dict[str, str]:
    """Returns the current language-to-provider mapping.

    Returns:
        dict. A dict mapping language codes to provider identifiers.
        Returns an empty dict if no configuration exists yet.
    """
    model = translation_models.MachineTranslationPolicyModel.get(
        translation_models.MACHINE_TRANSLATION_POLICY_ID, strict=False
    )
    if model is None:
        return {}
    # Here we use cast because JsonProperty returns Any type at the
    # type-checking level, but we know the stored value is always
    # Dict[str, str].
    return cast(Dict[str, str], model.language_to_provider_mapping)


def update_automatic_translation_status(
    automatic_translation_is_enabled: bool,
) -> None:
    """Updates the automatic translation enabled/disabled flag.

    Args:
        automatic_translation_is_enabled: bool. Whether to enable or
            disable automatic translation suggestions.
    """
    model = translation_models.MachineTranslationPolicyModel.get(
        translation_models.MACHINE_TRANSLATION_POLICY_ID, strict=False
    )
    if model is None:
        model = translation_models.MachineTranslationPolicyModel(
            id=translation_models.MACHINE_TRANSLATION_POLICY_ID,
            automatic_translation_is_enabled=automatic_translation_is_enabled,
            language_to_provider_mapping={},
        )
    else:
        model.automatic_translation_is_enabled = (
            automatic_translation_is_enabled
        )
    model.update_timestamps()
    model.put()


def save_machine_translation_provider_mapping(
    language_to_provider_mapping: Dict[str, str],
) -> None:
    """Validates and saves the language-to-provider mapping.

    Args:
        language_to_provider_mapping: dict. A dict mapping language codes
            to translation provider identifiers.
            E.g. {'hi': 'azure', 'es': 'gcp'}.

    Raises:
        utils.ValidationError. If the mapping contains invalid language
            codes or unsupported providers.
    """
    mapping_domain_object = (
        translation_domain.MachineTranslationProviderMapping(
            language_to_provider_mapping
        )
    )
    mapping_domain_object.validate()

    model = translation_models.MachineTranslationPolicyModel.get(
        translation_models.MACHINE_TRANSLATION_POLICY_ID, strict=False
    )
    if model is None:
        model = translation_models.MachineTranslationPolicyModel(
            id=translation_models.MACHINE_TRANSLATION_POLICY_ID,
            automatic_translation_is_enabled=False,
            language_to_provider_mapping=language_to_provider_mapping,
        )
    else:
        model.language_to_provider_mapping = language_to_provider_mapping
    model.update_timestamps()
    model.put()


def update_machine_translation_policy(
    language_to_provider_mapping: Optional[Dict[str, str]] = None,
    automatic_translation_is_enabled: Optional[bool] = None,
) -> None:
    """Updates the machine translation policy settings.

    Args:
        language_to_provider_mapping: dict|None, optional. The new
            mapping from language codes to provider identifiers.
        automatic_translation_is_enabled: bool|None, optional. The new
            toggle status for automatic translation suggestions.
    """
    if language_to_provider_mapping is not None:
        mapping_domain_object = (
            translation_domain.MachineTranslationProviderMapping(
                language_to_provider_mapping
            )
        )
        mapping_domain_object.validate()

    model = translation_models.MachineTranslationPolicyModel.get(
        translation_models.MACHINE_TRANSLATION_POLICY_ID, strict=False
    )
    if model is None:
        model = translation_models.MachineTranslationPolicyModel(
            id=translation_models.MACHINE_TRANSLATION_POLICY_ID,
            automatic_translation_is_enabled=(
                automatic_translation_is_enabled
                if automatic_translation_is_enabled is not None
                else False
            ),
            language_to_provider_mapping=(
                language_to_provider_mapping
                if language_to_provider_mapping is not None
                else {}
            ),
        )
    else:
        if language_to_provider_mapping is not None:
            model.language_to_provider_mapping = language_to_provider_mapping
        if automatic_translation_is_enabled is not None:
            model.automatic_translation_is_enabled = (
                automatic_translation_is_enabled
            )

    model.update_timestamps()
    model.put()


def get_up_to_date_translation(
    entity_translation: translation_domain.EntityTranslation,
    content_id: str,
) -> Optional[str]:
    """Returns the translation of the given content ID, if it is usable.

    Args:
        entity_translation: EntityTranslation. The entity's translations.
        content_id: str. The content ID to look up.

    Returns:
        str or None. The translated value, or None when there is no translation
        or the translation is stale.
    """
    translated_content = entity_translation.translations.get(content_id)
    # A translation that needs an update is stale because the English content
    # changed after it was accepted, so it is not shown.
    if (
        translated_content is not None
        and not translated_content.needs_update
        and isinstance(translated_content.content_value, str)
    ):
        return translated_content.content_value
    return None


def get_featured_translation_languages() -> List[
    translation_domain.FeaturedTranslationLanguageDict
]:
    """Returns the configured featured ('Most needed') translation languages.

    Falls back to the initial default configuration defined in
    constants.FEATURED_TRANSLATION_LANGUAGES when no configuration row exists
    yet (e.g. fresh installations, or environments where an admin has not yet
    saved a configuration). Once an admin saves, the datastore row is the
    source of truth and this default is no longer consulted.

    Returns:
        list(FeaturedTranslationLanguageDict). The ordered list of featured
        translation languages.
    """
    model = translation_models.FeaturedTranslationLanguagesModel.get(
        strict=False,
    )
    if model is None:
        # TODO(#27937): Remove this fallback to the
        # FEATURED_TRANSLATION_LANGUAGES constant (and the constant itself) once
        # every server has run the transition step and the datastore row is the
        # sole source of truth.
        return [
            {
                'language_code': language['language_code'],
                'explanation': language['explanation'],
            }
            for language in constants.FEATURED_TRANSLATION_LANGUAGES
        ]
    # Here we use cast because JsonProperty returns Any at the type-checking
    # level, but we know the stored value is always a list of
    # FeaturedTranslationLanguageDict. Returned as-is (no defensive copy) to
    # match get_machine_translation_provider_mapping.
    return cast(
        List[translation_domain.FeaturedTranslationLanguageDict],
        model.featured_translation_languages,
    )


def save_featured_translation_languages(
    featured_translation_languages: List[
        translation_domain.FeaturedTranslationLanguageDict
    ],
) -> None:
    """Validates and saves the featured translation languages configuration.

    Args:
        featured_translation_languages: list(FeaturedTranslationLanguageDict).
            The new ordered list of featured translation languages.

    Raises:
        utils.ValidationError. The provided configuration is invalid (e.g.
            unsupported language code, duplicate language, or empty
            explanation).
    """
    featured_languages_domain_object = (
        translation_domain.FeaturedTranslationLanguages(
            featured_translation_languages
        )
    )
    featured_languages_domain_object.validate()

    # Here we use cast because the stored dicts have the same shape as
    # FeaturedTranslationLanguageDict, but the model's upsert() takes the
    # generic List[Dict[str, str]] type to avoid a storage->domain import.
    translation_models.FeaturedTranslationLanguagesModel.upsert(
        cast(List[Dict[str, str]], featured_translation_languages)
    )
