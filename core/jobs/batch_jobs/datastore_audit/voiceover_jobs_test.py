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

"""Tests for voiceover model validation jobs."""

from __future__ import annotations

import datetime

from core import feconf
from core.domain import beam_job_services
from core.jobs import job_test_utils
from core.jobs.batch_jobs.datastore_audit import voiceover_jobs
from core.jobs.io import job_io
from core.jobs.types import base_validation_errors, job_run_result
from core.platform import models

from typing import Optional, Type

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import config_models, voiceover_models

(config_models, voiceover_models) = models.Registry.import_models(
    [models.Names.CONFIG, models.Names.VOICEOVER]
)


class EntityVoiceoversModelValidationJobTests(job_test_utils.JobTestBase):
    """Tests the voiceover fields and model checks."""

    JOB_CLASS: Type[voiceover_jobs.EntityVoiceoversModelValidationJob] = (
        voiceover_jobs.EntityVoiceoversModelValidationJob
    )

    def create_voiceover_model(
        self,
        language_accent_code: str = 'en-US',
        model_id: Optional[str] = None,
        entity_id: str = 'exp_id',
    ) -> voiceover_models.EntityVoiceoversModel:
        """Creates an entity voiceovers model for audit tests.

        Args:
            language_accent_code: str. The accent code to store.
            model_id: str|None. The ID to use, or None to generate one.
            entity_id: str. The exploration ID.

        Returns:
            EntityVoiceoversModel. The unsaved model.
        """
        model_class = voiceover_models.EntityVoiceoversModel
        return self.create_model(
            model_class,
            id=model_id
            or model_class.generate_id(
                feconf.ENTITY_TYPE_EXPLORATION,
                entity_id,
                1,
                language_accent_code,
            ),
            entity_type=feconf.ENTITY_TYPE_EXPLORATION,
            entity_id=entity_id,
            entity_version=1,
            language_accent_code=language_accent_code,
            voiceovers_mapping={'content_0': {'manual': None, 'auto': None}},
        )

    def assert_job_stderr(self, expected: str) -> None:
        """Checks that the audit emits a single error result with this text."""
        self.assert_job_output_is(
            [job_run_result.JobRunResult.as_stderr(expected)]
        )

    def test_valid_model_produces_no_errors(self) -> None:
        self.put_multi([self.create_voiceover_model()])

        self.assert_job_output_is([])

    def test_preserves_results_already_formatted_by_the_base_job(self) -> None:
        result = job_run_result.JobRunResult.as_stderr('Invalid voiceover')
        self.assertIs(voiceover_jobs.to_job_run_result(result), result)

    def test_stored_results_sample_each_domain_error_separately(self) -> None:
        # The language errors sort before the offset error. A single limit
        # for all domain errors would hide the offset error entirely.
        invalid_languages = [
            self.create_voiceover_model('en', entity_id='exp_%02d' % index)
            for index in range(11)
        ]
        invalid_offsets = self.create_voiceover_model(entity_id='exp_z')
        invalid_offsets.automated_voiceovers_audio_offsets_msecs = {
            'content_0': [None]
        }
        self.put_multi([*invalid_languages, invalid_offsets])

        self.assert_pcoll_empty(self.run_job() | job_io.PutResults('audit'))

        result = beam_job_services.get_beam_job_run_result('audit')
        self.assertEqual(result.stdout, '')
        for model in invalid_languages[:10]:
            self.assertIn(model.id, result.stderr)
        self.assertNotIn(invalid_languages[10].id, result.stderr)
        self.assertIn(invalid_offsets.id, result.stderr)
        self.assertIn('InvalidLanguageAccentCodeError', result.stderr)
        self.assertIn('InvalidVoiceoverAudioOffsetError', result.stderr)

    def test_valid_manual_voiceover_produces_no_errors(self) -> None:
        model = self.create_voiceover_model()
        model.voiceovers_mapping['content_0']['manual'] = {
            'filename': 'voiceover.mp3',
            'file_size_bytes': 128,
            'needs_update': False,
            'duration_secs': 1.0,
        }
        self.put_multi([model])

        self.assert_job_output_is([])

    def test_valid_automated_voiceover_with_offsets_produces_no_errors(
        self,
    ) -> None:
        model = self.create_voiceover_model()
        model.voiceovers_mapping['content_0']['auto'] = {
            'filename': 'auto.mp3',
            'file_size_bytes': 128,
            'needs_update': False,
            'duration_secs': 1.0,
        }
        model.automated_voiceovers_audio_offsets_msecs = {
            'content_0': [{'token': 'Hello', 'audio_offset_msecs': 0.0}]
        }
        self.put_multi([model])

        self.assert_job_output_is([])

    def test_reports_invalid_manual_voiceover(self) -> None:
        model = self.create_voiceover_model()
        model.voiceovers_mapping['content_0']['manual'] = {
            'filename': 'voiceover.mp3',
            'file_size_bytes': 0,
            'needs_update': False,
            'duration_secs': 1.0,
        }
        self.put_multi([model])

        error = base_validation_errors.ModelDomainObjectValidateError(
            model, 'Invalid file size: 0'
        )
        self.assert_job_stderr('ValidationError: %s' % error.stderr)

    def test_reports_non_list_audio_offsets(self) -> None:
        empty_dict_offsets = self.create_voiceover_model()
        empty_dict_offsets.automated_voiceovers_audio_offsets_msecs = {
            'content_0': {}
        }
        empty_string_offsets = self.create_voiceover_model('en-GB')
        empty_string_offsets.automated_voiceovers_audio_offsets_msecs = {
            'content_0': ''
        }
        valid_model = self.create_voiceover_model('en-IN')
        valid_model.automated_voiceovers_audio_offsets_msecs = {'content_0': []}
        self.put_multi([empty_dict_offsets, empty_string_offsets, valid_model])

        errors = [
            base_validation_errors.ModelDomainObjectValidateError(
                model, 'Audio offsets must be a list.'
            ).stderr
            for model in [empty_dict_offsets, empty_string_offsets]
        ]
        self.assert_job_stderr(
            'InvalidVoiceoverAudioOffsetError: %s' % '\n'.join(sorted(errors))
        )

    def test_excludes_soft_deleted_voiceovers(self) -> None:
        model = self.create_voiceover_model(model_id='incorrect-id')
        model.deleted = True
        self.put_multi([model])

        self.assert_job_output_is([])

    def test_reports_non_dictionary_audio_offset_entry(self) -> None:
        model = self.create_voiceover_model()
        model.automated_voiceovers_audio_offsets_msecs = {'content_0': [None]}
        self.put_multi([model])

        error = base_validation_errors.ModelDomainObjectValidateError(
            model, 'Each audio offset must be a dictionary.'
        )
        self.assert_job_stderr(
            'InvalidVoiceoverAudioOffsetError: %s' % error.stderr
        )

    def test_reports_inconsistent_timestamps(self) -> None:
        model = self.create_voiceover_model()
        model.created_on = self.YEAR_AGO + datetime.timedelta(days=1)
        self.put_multi([model])

        error = base_validation_errors.InconsistentTimestampsError(model)
        self.assert_job_stderr('InconsistentTimestampsError: %s' % error.stderr)

    def test_excludes_unrelated_models(self) -> None:
        unrelated_model = self.create_model(
            config_models.FeatureFlagConfigModel,
            id='unrelated-flag',
            force_enable_for_all_users=False,
            rollout_percentage=0,
            user_group_ids=[],
        )
        # The base timestamp check would flag this record if the query read it.
        unrelated_model.created_on = self.YEAR_AGO + datetime.timedelta(days=1)
        self.put_multi([self.create_voiceover_model(), unrelated_model])

        self.assert_job_output_is([])

    def test_validators_skip_unrelated_model(self) -> None:
        model = self.create_model(
            config_models.FeatureFlagConfigModel, id='flag'
        )
        job = self.JOB_CLASS(self.pipeline)

        self.assertEqual(list(job.validate_model_id(model)), [])
        self.assertEqual(list(job.validate_domain_object(model)), [])

    def test_reports_mismatched_model_id(self) -> None:
        model = self.create_voiceover_model(model_id='incorrect-id')
        self.put_multi([model])

        self.assert_job_stderr(
            'InvalidEntityVoiceoversModelIdError: '
            'InvalidEntityVoiceoversModelIdError in '
            'EntityVoiceoversModel(id="incorrect-id"): '
            'Expected model ID "exploration-exp_id-1-en-US".'
        )

    def test_reports_invalid_language_accent(self) -> None:
        self.put_multi([self.create_voiceover_model('en')])

        self.assert_job_stderr(
            'InvalidLanguageAccentCodeError: '
            'ModelDomainObjectValidateError in '
            'EntityVoiceoversModel(id="exploration-exp_id-1-en"): '
            'Entity fails domain validation with the error: '
            'language_accent_code must be formatted as '
            '{{language}}-{{accent}}, received en'
        )

    def test_reports_malformed_mapping(self) -> None:
        model = self.create_voiceover_model()
        del model.voiceovers_mapping['content_0']['auto']
        self.put_multi([model])

        self.assert_job_stderr(
            'ModelDomainObjectValidateError: '
            'ModelDomainObjectValidateError in '
            'EntityVoiceoversModel(id="exploration-exp_id-1-en-US"): '
            'Entity fails domain validation with the error: '
            'Malformed stored voiceover data: %r' % 'auto'
        )

    def test_reports_unknown_stored_voiceover_type(self) -> None:
        model = self.create_voiceover_model()
        model.voiceovers_mapping['content_0']['unexpected'] = None
        self.put_multi([model])

        self.assert_job_stderr(
            'InvalidVoiceoverTypeError: '
            'ModelDomainObjectValidateError in '
            'EntityVoiceoversModel(id="exploration-exp_id-1-en-US"): '
            'Entity fails domain validation with the error: '
            'voiceover type must be VoiceoverType, received unexpected'
        )
