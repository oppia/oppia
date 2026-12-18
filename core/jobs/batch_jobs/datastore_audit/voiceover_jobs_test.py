# coding: utf-8
#
# Copyright 2024 The Oppia Authors. All Rights Reserved.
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

"""Tests for voiceover model validation jobs."""

from __future__ import annotations

from core import feconf
from core.jobs import job_test_utils
from core.jobs.batch_jobs.datastore_audit import voiceover_jobs
from core.platform import models

from typing import Optional, Type

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import voiceover_models

(voiceover_models,) = models.Registry.import_models([models.Names.VOICEOVER])


class EntityVoiceoversModelValidationJobTests(job_test_utils.JobTestBase):
    """Tests the voiceover fields and model checks."""

    JOB_CLASS: Type[voiceover_jobs.EntityVoiceoversModelValidationJob] = (
        voiceover_jobs.EntityVoiceoversModelValidationJob
    )

    def create_voiceover_model(
        self,
        language_accent_code: str = 'en-US',
        model_id: Optional[str] = None,
    ) -> voiceover_models.EntityVoiceoversModel:
        """Creates a model for an older exploration version."""
        model_class = voiceover_models.EntityVoiceoversModel
        return self.create_model(
            model_class,
            id=model_id
            or model_class.generate_id(
                feconf.ENTITY_TYPE_EXPLORATION,
                'exp_id',
                1,
                language_accent_code,
            ),
            entity_type=feconf.ENTITY_TYPE_EXPLORATION,
            entity_id='exp_id',
            entity_version=1,
            language_accent_code=language_accent_code,
            voiceovers_mapping={'content_0': {'manual': None, 'auto': None}},
        )

    def test_valid_model_produces_no_errors(self) -> None:
        self.put_multi([self.create_voiceover_model()])

        self.assert_job_output_is([])

    def test_reports_mismatched_model_id(self) -> None:
        model = self.create_voiceover_model(model_id='incorrect-id')
        self.put_multi([model])

        self.assert_job_output_is(
            [
                {
                    'InvalidEntityVoiceoversModelIdError': [
                        'InvalidEntityVoiceoversModelIdError in '
                        'EntityVoiceoversModel(id="incorrect-id"): '
                        'Expected model ID "exploration-exp_id-1-en-US".'
                    ]
                }
            ]
        )

    def test_reports_invalid_language_accent(self) -> None:
        self.put_multi([self.create_voiceover_model('en')])

        self.assert_job_output_is(
            [
                {
                    'ModelDomainObjectValidateError': [
                        'ModelDomainObjectValidateError in '
                        'EntityVoiceoversModel(id="exploration-exp_id-1-en"): '
                        'Entity fails domain validation with the error: '
                        'InvalidLanguageAccentCodeError: language_accent_code '
                        'must be formatted as {{language}}-{{accent}}, received en'
                    ]
                }
            ]
        )

    def test_reports_malformed_mapping(self) -> None:
        model = self.create_voiceover_model()
        del model.voiceovers_mapping['content_0']['auto']
        self.put_multi([model])

        self.assert_job_output_is(
            [
                {
                    'ModelDomainObjectValidateError': [
                        'ModelDomainObjectValidateError in '
                        'EntityVoiceoversModel(id="exploration-exp_id-1-en-US"): '
                        'Entity fails domain validation with the error: '
                        "Malformed stored voiceover data: 'auto'"
                    ]
                }
            ]
        )

    def test_reports_unknown_stored_voiceover_type(self) -> None:
        model = self.create_voiceover_model()
        model.voiceovers_mapping['content_0']['unexpected'] = None
        self.put_multi([model])

        self.assert_job_output_is(
            [
                {
                    'ModelDomainObjectValidateError': [
                        'ModelDomainObjectValidateError in '
                        'EntityVoiceoversModel(id="exploration-exp_id-1-en-US"): '
                        'Entity fails domain validation with the error: '
                        'InvalidVoiceoverTypeError: voiceover type must be '
                        'VoiceoverType, received unexpected'
                    ]
                }
            ]
        )
