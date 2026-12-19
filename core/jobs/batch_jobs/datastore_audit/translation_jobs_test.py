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

"""Tests for translation model validation jobs."""

from __future__ import annotations

import datetime

from core import utils
from core.jobs import job_test_utils
from core.jobs.batch_jobs.datastore_audit import translation_jobs
from core.jobs.types import (
    base_validation_errors,
    translation_validation_errors,
)
from core.platform import models

from typing import Optional, Type

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import translation_models

(translation_models,) = models.Registry.import_models(
    [models.Names.TRANSLATION]
)


class MachineTranslationModelValidationJobTests(job_test_utils.JobTestBase):
    """Tests MachineTranslationModelValidationJob."""

    JOB_CLASS: Type[translation_jobs.MachineTranslationModelValidationJob] = (
        translation_jobs.MachineTranslationModelValidationJob
    )

    def create_machine_translation_model(
        self,
        source_language_code: str = 'en',
        target_language_code: str = 'es',
        source_text: str = 'hello world',
        translated_text: str = 'hola mundo',
        hashed_source_text: Optional[str] = None,
        model_id: Optional[str] = None,
    ) -> translation_models.MachineTranslationModel:
        """Creates a machine translation model for a job test.

        Args:
            source_language_code: str. The source language code.
            target_language_code: str. The target language code.
            source_text: str. The untranslated source text.
            translated_text: str. The translated text.
            hashed_source_text: str|None. The hash to store, or None to use the
                correct hash of the source text.
            model_id: str|None. The model ID, or None to build the ID from the
                language codes and the stored hash.

        Returns:
            MachineTranslationModel. The new model.
        """
        if hashed_source_text is None:
            hashed_source_text = utils.convert_to_hash(source_text, 50)
        if model_id is None:
            model_id = '%s.%s.%s' % (
                source_language_code,
                target_language_code,
                hashed_source_text,
            )
        return self.create_model(
            translation_models.MachineTranslationModel,
            id=model_id,
            source_language_code=source_language_code,
            target_language_code=target_language_code,
            source_text=source_text,
            hashed_source_text=hashed_source_text,
            translated_text=translated_text,
        )

    def assert_job_reports_domain_error(
        self,
        model: translation_models.MachineTranslationModel,
        error_message: str,
    ) -> None:
        """Asserts that the job reports only the given domain error.

        Args:
            model: MachineTranslationModel. The invalid model.
            error_message: str. The expected domain validation message.
        """
        self.put_multi([model])
        self.assert_job_output_is(
            [
                {
                    'ModelDomainObjectValidateError': [
                        base_validation_errors.ModelDomainObjectValidateError(
                            model, error_message
                        ).stderr
                    ]
                }
            ]
        )

    def test_empty_storage_produces_no_errors(self) -> None:
        self.assert_job_output_is([])

    def test_valid_model_produces_no_errors(self) -> None:
        self.put_multi([self.create_machine_translation_model()])

        self.assert_job_output_is([])

    def test_model_saved_by_create_produces_no_errors(self) -> None:
        translation_models.MachineTranslationModel.create(
            'en', 'fr', '<p>hello world</p> ', '<p>bonjour le monde</p>'
        )

        self.assert_job_output_is([])

    def test_empty_translated_text_produces_no_errors(self) -> None:
        self.put_multi(
            [self.create_machine_translation_model(translated_text='')]
        )

        self.assert_job_output_is([])

    def test_other_models_are_ignored(self) -> None:
        self.put_multi(
            [
                self.create_model(
                    translation_models.MachineTranslationPolicyModel,
                    id=translation_models.MACHINE_TRANSLATION_POLICY_ID,
                )
            ]
        )

        self.assert_job_output_is([])

    def test_incorrect_hash_produces_error(self) -> None:
        model = self.create_machine_translation_model(
            hashed_source_text='wrong_hash'
        )
        self.put_multi([model])
        expected_error = (
            translation_validation_errors.InvalidHashedSourceTextError(
                model, utils.convert_to_hash('hello world', 50)
            )
        )

        self.assert_job_output_is(
            [{'InvalidHashedSourceTextError': [expected_error.stderr]}]
        )

    def test_incorrect_id_produces_error(self) -> None:
        source_text_hash = utils.convert_to_hash('hello world', 50)
        model = self.create_machine_translation_model(
            model_id='en.fr.%s' % source_text_hash
        )
        self.put_multi([model])
        expected_error = (
            translation_validation_errors.InvalidMachineTranslationIdError(
                model, 'en.es.%s' % source_text_hash
            )
        )

        self.assert_job_output_is(
            [{'InvalidMachineTranslationIdError': [expected_error.stderr]}]
        )

    def test_invalid_source_language_code_produces_error(self) -> None:
        self.assert_job_reports_domain_error(
            self.create_machine_translation_model(source_language_code='ABC'),
            'Invalid source language code: ABC',
        )

    def test_invalid_target_language_code_produces_error(self) -> None:
        self.assert_job_reports_domain_error(
            self.create_machine_translation_model(target_language_code='ABC'),
            'Invalid target language code: ABC',
        )

    def test_same_source_and_target_language_produces_error(self) -> None:
        self.assert_job_reports_domain_error(
            self.create_machine_translation_model(target_language_code='en'),
            'Expected source_language_code to be different from '
            'target_language_code: "en" = "en"',
        )

    def test_empty_source_text_produces_error(self) -> None:
        self.assert_job_reports_domain_error(
            self.create_machine_translation_model(source_text=''),
            'Expected source_text to be non-empty',
        )

    def test_inconsistent_timestamps_produces_error(self) -> None:
        now = datetime.datetime.now()
        model = self.create_machine_translation_model()
        model.created_on = now + datetime.timedelta(days=1)
        model.last_updated = now
        self.put_multi([model])

        self.assert_job_output_is(
            [
                {
                    'InconsistentTimestampsError': [
                        base_validation_errors.InconsistentTimestampsError(
                            model
                        ).stderr
                    ]
                }
            ]
        )
