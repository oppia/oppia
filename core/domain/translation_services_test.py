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

"""Tests for translation service functions."""

from __future__ import annotations

import json

from core import feconf, utils
from core.constants import constants
from core.domain import (
    exp_domain,
    exp_fetchers,
    topic_domain,
    translation_domain,
    translation_fetchers,
    translation_services,
)
from core.platform import models
from core.tests import test_utils

from typing import List, Sequence

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import translate_services, translation_models


translate_services = models.Registry.import_translate_services()

(translation_models,) = models.Registry.import_models(
    [models.Names.TRANSLATION]
)


class TranslationServiceTests(test_utils.GenericTestBase):
    def setUp(self) -> None:
        super().setUp()
        translation_models.MachineTranslationModel.create(
            'en', 'es', 'text to translate', 'texto para traducir'
        )

    def test_get_machine_translation_with_same_source_and_target_language_code(
        self,
    ) -> None:
        translated_text = (
            translation_services.get_and_cache_machine_translation(
                'en', 'en', 'text to translate'
            )
        )
        self.assertEqual(translated_text, 'text to translate')
        translation = translation_fetchers.get_machine_translation(
            'en', 'en', 'text to translate'
        )
        self.assertIsNone(translation)

    def test_machine_translation_with_non_allowlisted_language_returns_none(
        self,
    ) -> None:
        translated_text = (
            translation_services.get_and_cache_machine_translation(
                'en', 'hi', 'text to translate'
            )
        )
        self.assertIsNone(translated_text)
        translated_text = (
            translation_services.get_and_cache_machine_translation(
                'hi', 'en', 'text to translate'
            )
        )
        self.assertIsNone(translated_text)
        # Ensure that no translation is cached when returning none (no
        # translation found).
        self.assertIsNone(
            translation_models.MachineTranslationModel.get_machine_translation(
                'en', 'hi', 'text to translated'
            )
        )
        self.assertIsNone(
            translation_models.MachineTranslationModel.get_machine_translation(
                'hi', 'en', 'text to translated'
            )
        )

    def test_get_machine_translation_checks_datastore_first(self) -> None:
        with self.swap_to_always_raise(
            translate_services.CLIENT, 'translate', error=AssertionError
        ):
            self.assertEqual(
                translation_services.get_and_cache_machine_translation(
                    'en', 'es', 'text to translate'
                ),
                'texto para traducir',
            )

    def test_get_machine_translation_with_new_translation_saves_translation(
        self,
    ) -> None:
        translated_text = (
            translation_services.get_and_cache_machine_translation(
                'en', 'fr', 'hello world'
            )
        )
        self.assertEqual(translated_text, 'Bonjour le monde')
        translation = translation_fetchers.get_machine_translation(
            'en', 'fr', 'hello world'
        )
        self.assertIsNotNone(translation)
        # Ruling out the possibility of None for mypy type checking.
        assert translation is not None
        self.assertEqual(translation.translated_text, 'Bonjour le monde')


class EntityTranslationServicesTest(test_utils.GenericTestBase):
    """Test class for the entity translation services."""

    def setUp(self) -> None:
        super().setUp()

        self.signup(self.OWNER_EMAIL, self.OWNER_USERNAME)
        self.owner_id = self.get_user_id_from_email(self.OWNER_EMAIL)

        self.EXP_ID = 'exp_id_123'
        self.exp = self.save_new_valid_exploration(self.EXP_ID, self.owner_id)

    def test_add_new_translation_creats_new_model_if_needed(self) -> None:
        entity_translation_models: Sequence[
            translation_models.EntityTranslationsModel
        ] = translation_models.EntityTranslationsModel.get_all().fetch()
        self.assertEqual(len(entity_translation_models), 0)

        translation_services.add_new_translation(
            feconf.TranslatableEntityType.EXPLORATION,
            self.EXP_ID,
            5,
            'hi',
            'content_5',
            translation_domain.TranslatedContent(
                'Translations in Hindi!',
                translation_domain.TranslatableContentFormat.HTML,
                False,
            ),
        )

        entity_translation_models = (
            translation_models.EntityTranslationsModel.get_all().fetch()
        )
        self.assertEqual(len(entity_translation_models), 1)
        self.assertEqual(entity_translation_models[0].entity_id, self.EXP_ID)
        self.assertEqual(entity_translation_models[0].language_code, 'hi')

    def test_add_new_translation_adds_translations_to_existing_model(
        self,
    ) -> None:
        translation_services.add_new_translation(
            feconf.TranslatableEntityType.EXPLORATION,
            self.EXP_ID,
            5,
            'hi',
            'content_5',
            translation_domain.TranslatedContent(
                'Translations in Hindi!',
                translation_domain.TranslatableContentFormat.HTML,
                False,
            ),
        )

        entity_translation_models: Sequence[
            translation_models.EntityTranslationsModel
        ] = translation_models.EntityTranslationsModel.get_all().fetch()
        self.assertEqual(len(entity_translation_models), 1)
        entity_translation_model = entity_translation_models[0]
        self.assertEqual(entity_translation_model.entity_id, self.EXP_ID)
        self.assertEqual(entity_translation_model.language_code, 'hi')
        self.assertEqual(
            list(entity_translation_model.translations), ['content_5']
        )

        translation_services.add_new_translation(
            feconf.TranslatableEntityType.EXPLORATION,
            self.EXP_ID,
            5,
            'hi',
            'default_outcome_2',
            translation_domain.TranslatedContent(
                'Translations in Hindi!',
                translation_domain.TranslatableContentFormat.HTML,
                False,
            ),
        )

        entity_translation_models = (
            translation_models.EntityTranslationsModel.get_all().fetch()
        )
        self.assertEqual(len(entity_translation_models), 1)
        entity_translation_model = entity_translation_models[0]
        self.assertEqual(entity_translation_model.entity_id, self.EXP_ID)
        self.assertEqual(entity_translation_model.language_code, 'hi')
        self.assertEqual(
            list(entity_translation_model.translations.keys()),
            ['content_5', 'default_outcome_2'],
        )

    def test_compute_translation_related_change_removes_translations(
        self,
    ) -> None:
        translation_services.add_new_translation(
            feconf.TranslatableEntityType.EXPLORATION,
            self.EXP_ID,
            5,
            'hi',
            'content_5',
            translation_domain.TranslatedContent(
                'Translations in Hindi!',
                translation_domain.TranslatableContentFormat.HTML,
                False,
            ),
        )
        translation_services.add_new_translation(
            feconf.TranslatableEntityType.EXPLORATION,
            self.EXP_ID,
            5,
            'hi',
            'content_6',
            translation_domain.TranslatedContent(
                'Translations in Hindi!',
                translation_domain.TranslatableContentFormat.HTML,
                False,
            ),
        )

        entity_translation_models: Sequence[
            translation_models.EntityTranslationsModel
        ] = translation_models.EntityTranslationsModel.get_all().fetch()
        self.assertEqual(len(entity_translation_models), 1)
        entity_translation_model = entity_translation_models[0]
        self.assertEqual(entity_translation_model.entity_version, 5)
        self.assertEqual(
            list(entity_translation_model.translations.keys()),
            ['content_5', 'content_6'],
        )

        self.exp.version = 6
        change_list = [
            exp_domain.ExplorationChange(
                {
                    'cmd': exp_domain.CMD_REMOVE_TRANSLATIONS,
                    'content_id': 'content_5',
                }
            )
        ]
        entity_translations, _ = (
            translation_services.compute_translation_related_change(
                self.exp, change_list
            )
        )

        self.assertEqual(len(entity_translations), 1)
        entity_translation = entity_translations[0]
        self.assertEqual(
            list(entity_translation.translations.keys()), ['content_6']
        )

    def test_compute_translation_related_change_mark_translation_needs_update(
        self,
    ) -> None:
        translation_services.add_new_translation(
            feconf.TranslatableEntityType.EXPLORATION,
            self.EXP_ID,
            5,
            'hi',
            'content_5',
            translation_domain.TranslatedContent(
                'Translations in Hindi!',
                translation_domain.TranslatableContentFormat.HTML,
                False,
            ),
        )
        translation_services.add_new_translation(
            feconf.TranslatableEntityType.EXPLORATION,
            self.EXP_ID,
            5,
            'hi',
            'content_6',
            translation_domain.TranslatedContent(
                'Translations in Hindi!',
                translation_domain.TranslatableContentFormat.HTML,
                False,
            ),
        )

        entity_translation_models: Sequence[
            translation_models.EntityTranslationsModel
        ] = translation_models.EntityTranslationsModel.get_all().fetch()
        self.assertEqual(len(entity_translation_models), 1)
        entity_translation_model = entity_translation_models[0]
        self.assertEqual(entity_translation_model.entity_version, 5)
        self.assertEqual(
            [
                t['needs_update']
                for t in entity_translation_model.translations.values()
            ],
            [False, False],
        )

        self.exp.version = 6
        change_list = [
            exp_domain.ExplorationChange(
                {
                    'cmd': exp_domain.CMD_MARK_TRANSLATIONS_NEEDS_UPDATE,
                    'content_id': 'content_5',
                }
            )
        ]

        entity_translation_models, _ = (
            translation_services.compute_translation_related_change(
                self.exp, change_list
            )
        )

        self.assertEqual(len(entity_translation_models), 1)
        entity_translation = entity_translation_models[0]
        self.assertItemsEqual(
            [
                t['needs_update']
                for t in entity_translation.translations.values()
            ],
            [False, True],
        )

    def test_compute_translation_related_change_needs_update_for_language(
        self,
    ) -> None:
        translation_services.add_new_translation(
            feconf.TranslatableEntityType.EXPLORATION,
            self.EXP_ID,
            5,
            'hi',
            'content_5',
            translation_domain.TranslatedContent(
                'Translations in Hindi!',
                translation_domain.TranslatableContentFormat.HTML,
                False,
            ),
        )
        translation_services.add_new_translation(
            feconf.TranslatableEntityType.EXPLORATION,
            self.EXP_ID,
            5,
            'hi',
            'content_6',
            translation_domain.TranslatedContent(
                'Translations in Hindi!',
                translation_domain.TranslatableContentFormat.HTML,
                False,
            ),
        )
        translation_services.add_new_translation(
            feconf.TranslatableEntityType.EXPLORATION,
            self.EXP_ID,
            5,
            'ar',
            'content_5',
            translation_domain.TranslatedContent(
                'Translations in Arabic!',
                translation_domain.TranslatableContentFormat.HTML,
                False,
            ),
        )

        entity_translation_models: Sequence[
            translation_models.EntityTranslationsModel
        ] = translation_models.EntityTranslationsModel.get_all().fetch()
        self.assertEqual(len(entity_translation_models), 2)
        entity_translation_model_hi = next(
            et for et in entity_translation_models if et.language_code == 'hi'
        )
        self.assertEqual(entity_translation_model_hi.entity_version, 5)
        self.assertEqual(
            [
                translation['needs_update']
                for translation in entity_translation_model_hi.translations.values()
            ],
            [False, False],
        )
        entity_translation_model_ar = next(
            et for et in entity_translation_models if et.language_code == 'ar'
        )
        self.assertEqual(entity_translation_model_ar.entity_version, 5)
        self.assertEqual(
            [
                translation['needs_update']
                for translation in entity_translation_model_ar.translations.values()
            ],
            [False],
        )

        self.exp.version = 6
        change_list = [
            exp_domain.ExplorationChange(
                {
                    'cmd': exp_domain.CMD_MARK_TRANSLATION_NEEDS_UPDATE_FOR_LANGUAGE,
                    'content_id': 'content_5',
                    'language_code': 'hi',
                }
            )
        ]

        entity_translation_models, _ = (
            translation_services.compute_translation_related_change(
                self.exp, change_list
            )
        )

        self.assertEqual(len(entity_translation_models), 2)

        # Hindi translation should be marked as needs update.
        entity_translation_hi = next(
            et for et in entity_translation_models if et.language_code == 'hi'
        )
        self.assertItemsEqual(
            [
                translation['needs_update']
                for translation in entity_translation_hi.translations.values()
            ],
            [False, True],
        )

        # Arabic translation should NOT be marked as needs update.
        entity_translation_ar = next(
            et for et in entity_translation_models if et.language_code == 'ar'
        )
        self.assertItemsEqual(
            [
                translation['needs_update']
                for translation in entity_translation_ar.translations.values()
            ],
            [False],
        )

    def test_compute_translation_related_change_edits_existing_translation(
        self,
    ) -> None:
        translation_services.add_new_translation(
            feconf.TranslatableEntityType.EXPLORATION,
            self.EXP_ID,
            5,
            'hi',
            'content_5',
            translation_domain.TranslatedContent(
                'Translations in Hindi!',
                translation_domain.TranslatableContentFormat.HTML,
                False,
            ),
        )
        translation_services.add_new_translation(
            feconf.TranslatableEntityType.EXPLORATION,
            self.EXP_ID,
            5,
            'hi',
            'content_6',
            translation_domain.TranslatedContent(
                'Translations in Hindi!',
                translation_domain.TranslatableContentFormat.HTML,
                False,
            ),
        )

        entity_translation_models: Sequence[
            translation_models.EntityTranslationsModel
        ] = translation_models.EntityTranslationsModel.get_all().fetch()
        self.assertEqual(len(entity_translation_models), 1)
        entity_translation_model = entity_translation_models[0]
        self.assertEqual(entity_translation_model.entity_version, 5)
        self.assertEqual(
            [
                t['needs_update']
                for t in entity_translation_model.translations.values()
            ],
            [False, False],
        )

        self.exp.version = 6
        change_list = [
            exp_domain.ExplorationChange(
                {
                    'cmd': exp_domain.CMD_EDIT_TRANSLATION,
                    'content_id': 'content_5',
                    'language_code': 'hi',
                    'translation': translation_domain.TranslatedContent(
                        'Updated translations in Hindi!',
                        translation_domain.TranslatableContentFormat.HTML,
                        False,
                    ).to_dict(),
                }
            )
        ]

        entity_translation_models, _ = (
            translation_services.compute_translation_related_change(
                self.exp, change_list
            )
        )

        self.assertEqual(len(entity_translation_models), 1)
        entity_translation = entity_translation_models[0]
        self.assertEqual(
            entity_translation.translations['content_5']['content_value'],
            'Updated translations in Hindi!',
        )

    def test_compute_translation_related_change_adds_new_translation_model(
        self,
    ) -> None:
        translation_services.add_new_translation(
            feconf.TranslatableEntityType.EXPLORATION,
            self.EXP_ID,
            5,
            'hi',
            'content_5',
            translation_domain.TranslatedContent(
                'Translations in Hindi!',
                translation_domain.TranslatableContentFormat.HTML,
                False,
            ),
        )
        translation_services.add_new_translation(
            feconf.TranslatableEntityType.EXPLORATION,
            self.EXP_ID,
            5,
            'hi',
            'content_6',
            translation_domain.TranslatedContent(
                'Translations in Hindi!',
                translation_domain.TranslatableContentFormat.HTML,
                False,
            ),
        )

        entity_translation_models: Sequence[
            translation_models.EntityTranslationsModel
        ] = translation_models.EntityTranslationsModel.get_all().fetch()
        self.assertEqual(len(entity_translation_models), 1)
        entity_translation_model = entity_translation_models[0]
        self.assertEqual(entity_translation_model.entity_version, 5)
        self.assertEqual(
            [
                t['needs_update']
                for t in entity_translation_model.translations.values()
            ],
            [False, False],
        )

        self.exp.version = 6
        change_list = [
            exp_domain.ExplorationChange(
                {
                    'cmd': exp_domain.CMD_EDIT_TRANSLATION,
                    'content_id': 'content_5',
                    'language_code': 'ar',
                    'translation': translation_domain.TranslatedContent(
                        'Updated translations in Hindi!',
                        translation_domain.TranslatableContentFormat.HTML,
                        False,
                    ).to_dict(),
                }
            )
        ]

        entity_translation_models, _ = (
            translation_services.compute_translation_related_change(
                self.exp, change_list
            )
        )

        self.assertEqual(len(entity_translation_models), 2)
        self.assertTrue(
            'ar' in [et.language_code for et in entity_translation_models]
        )

    def test_compute_translation_related_changes_upon_revert(self) -> None:
        translation_services.add_new_translation(
            feconf.TranslatableEntityType.EXPLORATION,
            self.EXP_ID,
            5,
            'hi',
            'content_1',
            translation_domain.TranslatedContent(
                'Translations in Hindi!',
                translation_domain.TranslatableContentFormat.HTML,
                False,
            ),
        )
        translation_services.add_new_translation(
            feconf.TranslatableEntityType.EXPLORATION,
            self.EXP_ID,
            5,
            'hi',
            'content_2',
            translation_domain.TranslatedContent(
                'Translations in Hindi!',
                translation_domain.TranslatableContentFormat.HTML,
                False,
            ),
        )
        translation_services.add_new_translation(
            feconf.TranslatableEntityType.EXPLORATION,
            self.EXP_ID,
            6,
            'hi',
            'content_3',
            translation_domain.TranslatedContent(
                'Translations in Hindi!',
                translation_domain.TranslatableContentFormat.HTML,
                False,
            ),
        )
        translation_services.add_new_translation(
            feconf.TranslatableEntityType.EXPLORATION,
            self.EXP_ID,
            6,
            'hi',
            'content_4',
            translation_domain.TranslatedContent(
                'Translations in Hindi!',
                translation_domain.TranslatableContentFormat.HTML,
                False,
            ),
        )
        translation_services.add_new_translation(
            feconf.TranslatableEntityType.EXPLORATION,
            self.EXP_ID,
            6,
            'hi',
            'content_5',
            translation_domain.TranslatedContent(
                'Translations in Hindi!',
                translation_domain.TranslatableContentFormat.HTML,
                False,
            ),
        )

        self.exp.version = 6
        entity_translation_models: Sequence[
            translation_models.EntityTranslationsModel
        ] = translation_models.EntityTranslationsModel.get_all().fetch()

        self.assertEqual(len(entity_translation_models), 2)
        self.assertEqual(len(entity_translation_models[0].translations), 2)
        self.assertEqual(len(entity_translation_models[1].translations), 3)

        current_exploration = exp_fetchers.get_exploration_by_id(self.EXP_ID)
        entity_translation_models, _ = (
            translation_services.compute_translation_related_changes_upon_revert(  # pylint: disable=line-too-long
                current_exploration, 5
            )
        )

        self.assertEqual(len(entity_translation_models), 1)
        self.assertEqual(len(entity_translation_models[0].translations), 2)
        self.assertTrue(
            'hi' in [et.language_code for et in entity_translation_models]
        )

    def test_invalid_translation_change_raise_error(self) -> None:
        translation_services.add_new_translation(
            feconf.TranslatableEntityType.EXPLORATION,
            self.EXP_ID,
            5,
            'hi',
            'content_5',
            translation_domain.TranslatedContent(
                'Translations in Hindi!',
                translation_domain.TranslatableContentFormat.HTML,
                False,
            ),
        )
        self.exp.version = 6
        change_list = [
            exp_domain.ExplorationChange(
                {
                    'cmd': exp_domain.CMD_EDIT_EXPLORATION_PROPERTY,
                    'property_name': 'title',
                    'new_value': 'A new title',
                }
            )
        ]

        with self.assertRaisesRegex(
            Exception,
            'Invalid translation change cmd: edit_exploration_property',
        ):
            translation_services.compute_translation_related_change(
                self.exp, change_list
            )

    def test_get_displayable_translation_languages_returns_correct_items(
        self,
    ) -> None:
        expected_language_list = ['ak', 'bn', 'hi']
        for lang_code in expected_language_list:
            translation_services.add_new_translation(
                feconf.TranslatableEntityType.EXPLORATION,
                self.EXP_ID,
                5,
                lang_code,
                'content_0',
                translation_domain.TranslatedContent(
                    'Translations in %s!' % lang_code,
                    translation_domain.TranslatableContentFormat.HTML,
                    False,
                ),
            )
        exp = exp_domain.Exploration.create_default_exploration(
            self.EXP_ID, 'exp title'
        )
        exp.version = 5

        are_translations_displayable_swap = self.swap_to_always_return(
            exp, 'are_translations_displayable', True
        )
        with are_translations_displayable_swap:
            observed_language_list = (
                translation_services.get_displayable_translation_languages(
                    feconf.TranslatableEntityType.EXPLORATION, exp
                )
            )
        self.assertItemsEqual(observed_language_list, expected_language_list)

        are_translations_displayable_swap = self.swap_to_always_return(
            exp, 'are_translations_displayable', False
        )
        with are_translations_displayable_swap:
            observed_language_list = (
                translation_services.get_displayable_translation_languages(
                    feconf.TranslatableEntityType.EXPLORATION, exp
                )
            )
        self.assertItemsEqual(observed_language_list, [])

    def test_get_languages_with_complete_translation_returns_correct_lang(
        self,
    ) -> None:
        expected_language_list = ['ak', 'bn']
        for lang_code in expected_language_list:
            translation_services.add_new_translation(
                feconf.TranslatableEntityType.EXPLORATION,
                self.EXP_ID,
                5,
                lang_code,
                'content_0',
                translation_domain.TranslatedContent(
                    'Translations in %s!' % lang_code,
                    translation_domain.TranslatableContentFormat.HTML,
                    False,
                ),
            )
            translation_services.add_new_translation(
                feconf.TranslatableEntityType.EXPLORATION,
                self.EXP_ID,
                5,
                lang_code,
                'default_outcome_1',
                translation_domain.TranslatedContent(
                    'Translations in %s!' % lang_code,
                    translation_domain.TranslatableContentFormat.HTML,
                    False,
                ),
            )
            translation_services.add_new_translation(
                feconf.TranslatableEntityType.EXPLORATION,
                self.EXP_ID,
                5,
                lang_code,
                feconf.EXPLORATION_TITLE_CONTENT_ID,
                translation_domain.TranslatedContent(
                    'Translations in %s!' % lang_code,
                    translation_domain.TranslatableContentFormat.UNICODE_STRING,
                    False,
                ),
            )
        translation_services.add_new_translation(
            feconf.TranslatableEntityType.EXPLORATION,
            self.EXP_ID,
            5,
            'sq',
            'content_0',
            translation_domain.TranslatedContent(
                'Translations in sq!',
                translation_domain.TranslatableContentFormat.HTML,
                False,
            ),
        )

        exp = exp_domain.Exploration.create_default_exploration(
            self.EXP_ID, 'exp title'
        )
        init_state = exp.states[exp.init_state_name]
        init_state.content.html = 'Content for translation'
        assert init_state.interaction.default_outcome is not None
        init_state.interaction.default_outcome.feedback.html = 'Content'
        exp.version = 5

        observed_language_list = (
            translation_services.get_languages_with_complete_translation(exp)
        )
        self.assertItemsEqual(observed_language_list, expected_language_list)

    def test_get_translatable_text_returns_correct_dict(self) -> None:
        exp = exp_domain.Exploration.create_default_exploration(
            self.EXP_ID, 'exp title'
        )
        init_state = exp.states[exp.init_state_name]
        init_state.content.html = 'Content for translation'
        assert init_state.interaction.default_outcome is not None
        init_state.interaction.default_outcome.feedback.html = 'Content'
        exp.version = 5

        translation_services.add_new_translation(
            feconf.TranslatableEntityType.EXPLORATION,
            self.EXP_ID,
            5,
            'sq',
            'content_0',
            translation_domain.TranslatedContent(
                'Translations in sq!',
                translation_domain.TranslatableContentFormat.HTML,
                False,
            ),
        )

        observed_translatable_text = translation_services.get_translatable_text(
            exp, 'sq'
        )
        self.assertEqual(
            list(observed_translatable_text.keys()), ['Introduction']
        )
        self.assertEqual(
            list(observed_translatable_text['Introduction'].keys()),
            ['default_outcome_1'],
        )

    def test_carry_forward_topic_translations(self) -> None:
        old_topic = topic_domain.Topic.create_default_topic(
            'topic_id_1',
            'Old Topic Name',
            'topic-frag',
            'Topic Description',
            'frag',
        )
        old_topic.version = 1

        translation_services.add_new_translation(
            feconf.TranslatableEntityType.TOPIC,
            'topic_id_1',
            1,
            'es',
            feconf.TOPIC_NAME_CONTENT_ID,
            translation_domain.TranslatedContent(
                'Nombre antiguo del tema',
                translation_domain.TranslatableContentFormat.UNICODE_STRING,
                False,
            ),
        )
        translation_services.add_new_translation(
            feconf.TranslatableEntityType.TOPIC,
            'topic_id_1',
            1,
            'es',
            feconf.TOPIC_DESCRIPTION_CONTENT_ID,
            translation_domain.TranslatedContent(
                'Descripción del tema',
                translation_domain.TranslatableContentFormat.UNICODE_STRING,
                False,
            ),
        )

        updated_topic = topic_domain.Topic.create_default_topic(
            'topic_id_1',
            'New Topic Name',
            'topic-frag',
            'Topic Description',
            'frag',
        )
        updated_topic.version = 2

        translation_services.carry_forward_topic_translations(
            old_topic, updated_topic
        )

        entity_translations = translation_fetchers.get_entity_translation(
            feconf.TranslatableEntityType.TOPIC,
            'topic_id_1',
            2,
            'es',
        )
        name_translation = entity_translations.translations[
            feconf.TOPIC_NAME_CONTENT_ID
        ]
        self.assertEqual(
            name_translation.content_value, 'Nombre antiguo del tema'
        )
        self.assertTrue(name_translation.needs_update)

        description_translation = entity_translations.translations[
            feconf.TOPIC_DESCRIPTION_CONTENT_ID
        ]
        self.assertEqual(
            description_translation.content_value, 'Descripción del tema'
        )
        self.assertFalse(description_translation.needs_update)


class MachineTranslationPolicyServicesTests(test_utils.GenericTestBase):
    """Tests for the machine translation policy configuration functions."""

    def setUp(self) -> None:
        super().setUp()
        self.POLICY_ID = translation_models.MACHINE_TRANSLATION_POLICY_ID
        self.mock_providers_json = json.dumps(
            {'hi': ['azure', 'gcp'], 'es': ['azure', 'gcp']}
        )
        self.swap_get_file_contents = self.swap(
            utils, 'get_file_contents', lambda x: self.mock_providers_json
        )

    def test_is_automatic_translation_enabled_returns_false_by_default(
        self,
    ) -> None:
        self.assertFalse(
            translation_services.is_automatic_translation_enabled()
        )

    def test_is_automatic_translation_enabled_returns_model_status(
        self,
    ) -> None:
        translation_models.MachineTranslationPolicyModel(
            id=self.POLICY_ID,
            automatic_translation_is_enabled=True,
            language_to_provider_mapping={},
        ).put()

        self.assertTrue(translation_services.is_automatic_translation_enabled())

    def test_get_machine_translation_provider_mapping_returns_empty_by_default(
        self,
    ) -> None:
        self.assertEqual(
            translation_services.get_machine_translation_provider_mapping(), {}
        )

    def test_get_machine_translation_provider_mapping_returns_model_mapping(
        self,
    ) -> None:
        expected_mapping = {'hi': 'azure', 'es': 'gcp'}
        translation_models.MachineTranslationPolicyModel(
            id=self.POLICY_ID,
            automatic_translation_is_enabled=False,
            language_to_provider_mapping=expected_mapping,
        ).put()

        self.assertEqual(
            translation_services.get_machine_translation_provider_mapping(),
            expected_mapping,
        )

    def test_update_automatic_translation_status_creates_new_model(
        self,
    ) -> None:
        translation_services.update_automatic_translation_status(True)

        model = translation_models.MachineTranslationPolicyModel.get(
            self.POLICY_ID
        )
        self.assertTrue(model.automatic_translation_is_enabled)
        self.assertEqual(model.language_to_provider_mapping, {})

    def test_update_automatic_translation_status_updates_existing_model(
        self,
    ) -> None:
        existing_mapping = {'hi': 'azure'}
        translation_models.MachineTranslationPolicyModel(
            id=self.POLICY_ID,
            automatic_translation_is_enabled=False,
            language_to_provider_mapping=existing_mapping,
        ).put()

        translation_services.update_automatic_translation_status(True)

        model = translation_models.MachineTranslationPolicyModel.get(
            self.POLICY_ID
        )
        self.assertTrue(model.automatic_translation_is_enabled)
        self.assertEqual(model.language_to_provider_mapping, existing_mapping)

    def test_save_machine_translation_provider_mapping_creates_new_model(
        self,
    ) -> None:
        new_translation_provider_mapping = {'es': 'gcp'}
        with self.swap_get_file_contents:
            translation_services.save_machine_translation_provider_mapping(
                new_translation_provider_mapping
            )

        model = translation_models.MachineTranslationPolicyModel.get(
            self.POLICY_ID
        )
        self.assertFalse(model.automatic_translation_is_enabled)
        self.assertEqual(
            model.language_to_provider_mapping, new_translation_provider_mapping
        )

    def test_save_machine_translation_provider_mapping_updates_existing(
        self,
    ) -> None:
        translation_models.MachineTranslationPolicyModel(
            id=self.POLICY_ID,
            automatic_translation_is_enabled=True,
            language_to_provider_mapping={'hi': 'azure'},
        ).put()

        new_translation_provider_mapping = {'hi': 'azure', 'es': 'gcp'}
        with self.swap_get_file_contents:
            translation_services.save_machine_translation_provider_mapping(
                new_translation_provider_mapping
            )

        model = translation_models.MachineTranslationPolicyModel.get(
            self.POLICY_ID
        )
        self.assertTrue(model.automatic_translation_is_enabled)
        self.assertEqual(
            model.language_to_provider_mapping, new_translation_provider_mapping
        )

    def test_save_machine_translation_provider_mapping_raises_error(
        self,
    ) -> None:
        invalid_mapping = {'invalid_lang': 'invalid_provider'}
        with self.swap_get_file_contents:
            with self.assertRaisesRegex(utils.ValidationError, 'Invalid'):
                translation_services.save_machine_translation_provider_mapping(
                    invalid_mapping
                )

    def test_update_machine_translation_policy_creates_new_model_with_both_params(
        self,
    ) -> None:
        new_mapping = {'es': 'gcp'}
        with self.swap_get_file_contents:
            translation_services.update_machine_translation_policy(
                language_to_provider_mapping=new_mapping,
                automatic_translation_is_enabled=True,
            )
        model = translation_models.MachineTranslationPolicyModel.get(
            self.POLICY_ID
        )
        self.assertTrue(model.automatic_translation_is_enabled)
        self.assertEqual(model.language_to_provider_mapping, new_mapping)

    def test_update_machine_translation_policy_creates_new_model_with_defaults(
        self,
    ) -> None:
        translation_services.update_machine_translation_policy()
        model = translation_models.MachineTranslationPolicyModel.get(
            self.POLICY_ID
        )
        self.assertFalse(model.automatic_translation_is_enabled)
        self.assertEqual(model.language_to_provider_mapping, {})

    def test_update_machine_translation_policy_updates_existing_mapping_only(
        self,
    ) -> None:
        translation_models.MachineTranslationPolicyModel(
            id=self.POLICY_ID,
            automatic_translation_is_enabled=True,
            language_to_provider_mapping={'hi': 'azure'},
        ).put()
        new_mapping = {'hi': 'azure', 'es': 'gcp'}
        with self.swap_get_file_contents:
            translation_services.update_machine_translation_policy(
                language_to_provider_mapping=new_mapping
            )
        model = translation_models.MachineTranslationPolicyModel.get(
            self.POLICY_ID
        )
        self.assertTrue(model.automatic_translation_is_enabled)
        self.assertEqual(model.language_to_provider_mapping, new_mapping)

    def test_update_machine_translation_policy_updates_enabled_status_only(
        self,
    ) -> None:
        translation_models.MachineTranslationPolicyModel(
            id=self.POLICY_ID,
            automatic_translation_is_enabled=False,
            language_to_provider_mapping={'hi': 'azure'},
        ).put()
        translation_services.update_machine_translation_policy(
            automatic_translation_is_enabled=True
        )
        model = translation_models.MachineTranslationPolicyModel.get(
            self.POLICY_ID
        )
        self.assertTrue(model.automatic_translation_is_enabled)
        self.assertEqual(model.language_to_provider_mapping, {'hi': 'azure'})

    def test_update_machine_translation_policy_with_invalid_mapping_raises(
        self,
    ) -> None:
        invalid_mapping = {'invalid_lang': 'invalid_provider'}
        with self.swap_get_file_contents:
            with self.assertRaisesRegex(utils.ValidationError, 'Invalid'):
                translation_services.update_machine_translation_policy(
                    language_to_provider_mapping=invalid_mapping
                )

    def test_get_up_to_date_translation_returns_translation_successfully(
        self,
    ) -> None:
        translation_dict = {
            'content_id_1': translation_domain.TranslatedContent(
                'Valid translation',
                translation_domain.TranslatableContentFormat.HTML,
                False,
            )
        }
        entity_translation = translation_domain.EntityTranslation(
            'exp_id',
            feconf.TranslatableEntityType.EXPLORATION,
            1,
            'hi',
            translation_dict,
        )
        self.assertEqual(
            translation_services.get_up_to_date_translation(
                entity_translation, 'content_id_1'
            ),
            'Valid translation',
        )

    def test_get_up_to_date_translation_missing_id_returns_none(self) -> None:
        translation_dict = {
            'content_id_1': translation_domain.TranslatedContent(
                'Valid translation',
                translation_domain.TranslatableContentFormat.HTML,
                False,
            )
        }
        entity_translation = translation_domain.EntityTranslation(
            'exp_id',
            feconf.TranslatableEntityType.EXPLORATION,
            1,
            'hi',
            translation_dict,
        )
        self.assertIsNone(
            translation_services.get_up_to_date_translation(
                entity_translation, 'content_id_2'
            )
        )

    def test_get_up_to_date_translation_stale_returns_none(self) -> None:
        translation_dict = {
            'content_id_1': translation_domain.TranslatedContent(
                'Stale translation',
                translation_domain.TranslatableContentFormat.HTML,
                True,
            )
        }
        entity_translation = translation_domain.EntityTranslation(
            'exp_id',
            feconf.TranslatableEntityType.EXPLORATION,
            1,
            'hi',
            translation_dict,
        )
        self.assertIsNone(
            translation_services.get_up_to_date_translation(
                entity_translation, 'content_id_1'
            )
        )

    def test_get_up_to_date_translation_non_string_returns_none(self) -> None:
        translation_dict = {
            'content_id_1': translation_domain.TranslatedContent(
                ['List translation'],
                translation_domain.TranslatableContentFormat.SET_OF_UNICODE_STRING,
                False,
            )
        }
        entity_translation = translation_domain.EntityTranslation(
            'exp_id',
            feconf.TranslatableEntityType.EXPLORATION,
            1,
            'hi',
            translation_dict,
        )
        self.assertIsNone(
            translation_services.get_up_to_date_translation(
                entity_translation, 'content_id_1'
            )
        )


class FeaturedTranslationLanguagesServicesTests(test_utils.GenericTestBase):
    """Tests for the featured translation languages services."""

    def test_get_returns_saved_datastore_value(self) -> None:
        # Create the model via the model's own create() method, to test the
        # read path independently of save_featured_translation_languages().
        translation_models.FeaturedTranslationLanguagesModel.create(
            [{'language_code': 'hi', 'explanation': 'High demand'}]
        )

        self.assertEqual(
            translation_services.get_featured_translation_languages(),
            [{'language_code': 'hi', 'explanation': 'High demand'}],
        )

    def test_get_returns_seed_default_when_no_model_exists(self) -> None:
        # No setup/cleanup needed: GenericTestBase isolates the datastore per
        # test, so no model exists here. Mirrors
        # test_get_machine_translation_provider_mapping_returns_empty_by_default.
        expected_default = [
            {
                'language_code': language['language_code'],
                'explanation': language['explanation'],
            }
            for language in constants.FEATURED_TRANSLATION_LANGUAGES
        ]
        self.assertEqual(
            translation_services.get_featured_translation_languages(),
            expected_default,
        )

    def test_save_creates_model_and_get_returns_saved_value(self) -> None:
        new_config: List[translation_domain.FeaturedTranslationLanguageDict] = [
            {
                'language_code': 'hi',
                'explanation': 'High demand',
            }
        ]
        translation_services.save_featured_translation_languages(new_config)
        self.assertEqual(
            translation_services.get_featured_translation_languages(),
            new_config,
        )

    def test_save_overwrites_existing_configuration(self) -> None:
        translation_services.save_featured_translation_languages(
            [{'language_code': 'hi', 'explanation': 'a'}]
        )
        translation_services.save_featured_translation_languages(
            [{'language_code': 'es', 'explanation': 'b'}]
        )
        self.assertEqual(
            translation_services.get_featured_translation_languages(),
            [{'language_code': 'es', 'explanation': 'b'}],
        )

    def test_save_with_invalid_language_raises_and_does_not_persist(
        self,
    ) -> None:
        state_before = translation_services.get_featured_translation_languages()
        with self.assertRaisesRegex(
            utils.ValidationError, 'Invalid language code: xx'
        ):
            translation_services.save_featured_translation_languages(
                [{'language_code': 'xx', 'explanation': 'a'}]
            )
        # Assert nothing at all was written (validate() runs before put()).
        state_after = translation_services.get_featured_translation_languages()
        self.assertEqual(state_after, state_before)
