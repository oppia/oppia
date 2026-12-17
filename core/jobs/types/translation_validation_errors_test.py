# coding: utf-8
#
# Copyright 2026 The Oppia Authors. All Rights Reserved.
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

"""Tests for translation validation error classes."""

from __future__ import annotations

from core.jobs.types import translation_validation_errors
from core.platform import models
from core.tests import test_utils

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import translation_models

(translation_models,) = models.Registry.import_models(
    [models.Names.TRANSLATION]
)


class TranslationValidationErrorsTests(test_utils.GenericTestBase):
    """Tests the messages of translation validation errors."""

    def setUp(self) -> None:
        super().setUp()
        self.model = translation_models.MachineTranslationModel(
            id='en.es.wrong_hash',
            source_language_code='en',
            target_language_code='es',
            source_text='hello world',
            hashed_source_text='wrong_hash',
            translated_text='hola mundo',
        )

    def test_invalid_hashed_source_text_error_message(self) -> None:
        error = translation_validation_errors.InvalidHashedSourceTextError(
            self.model, 'correct_hash'
        )

        self.assertEqual(
            error.stderr,
            'InvalidHashedSourceTextError in MachineTranslationModel'
            '(id="en.es.wrong_hash"): hashed_source_text="wrong_hash" should '
            'be "correct_hash"',
        )

    def test_invalid_machine_translation_id_error_message(self) -> None:
        error = translation_validation_errors.InvalidMachineTranslationIdError(
            self.model, 'en.es.correct_hash'
        )

        self.assertEqual(
            error.stderr,
            'InvalidMachineTranslationIdError in MachineTranslationModel'
            '(id="en.es.wrong_hash"): id should be "en.es.correct_hash"',
        )
