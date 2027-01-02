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

"""Unit tests for jobs.transforms.validation.voiceover_validation."""

from __future__ import annotations

import hashlib

from core.jobs import job_test_utils
from core.jobs.transforms.validation import voiceover_validation
from core.jobs.types import base_validation_errors
from core.platform import models

import apache_beam as beam

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import voiceover_models

(voiceover_models,) = models.Registry.import_models([models.Names.VOICEOVER])


class ValidateCachedAutomaticVoiceoversModelTests(
    job_test_utils.PipelinedTestBase
):
    """Tests for cached automatic voiceover validation."""

    def _create_model(
        self, hash_code: str
    ) -> voiceover_models.CachedAutomaticVoiceoversModel:
        """Creates a cached automatic voiceover model."""
        return voiceover_models.CachedAutomaticVoiceoversModel(
            id='en-US:%s:azure' % hash_code,
            language_accent_code='en-US',
            provider='azure',
            hash_code=hash_code,
            plaintext='Hello world',
            voiceover_filename='hello.mp3',
            audio_offset_list=[
                {'token': 'Hello', 'audio_offset_msecs': 0.0},
                {'token': 'world', 'audio_offset_msecs': 500.0},
            ],
            created_on=self.YEAR_AGO,
            last_updated=self.NOW,
        )

    def test_valid_model_has_no_errors(self) -> None:
        hash_code = hashlib.sha256('Hello world'.encode()).hexdigest()
        validator = voiceover_validation.ValidateCachedAutomaticVoiceoversModelDomainObjectInstances()
        output = (
            self.pipeline
            | beam.Create([self._create_model(hash_code)])
            | beam.ParDo(validator)
        )
        self.assert_pcoll_equal(output, [])

    def test_invalid_hash_reports_error(self) -> None:
        model = self._create_model('invalidhash')
        validator = voiceover_validation.ValidateCachedAutomaticVoiceoversModelDomainObjectInstances()
        output = self.pipeline | beam.Create([model]) | beam.ParDo(validator)
        self.assert_pcoll_equal(
            output,
            [
                base_validation_errors.ModelDomainObjectValidateError(
                    model,
                    'Expected hash_code %s for plaintext, received %r.'
                    % (
                        hashlib.sha256('Hello world'.encode()).hexdigest(),
                        'invalidhash',
                    ),
                )
            ],
        )


class ValidateCachedAutomaticVoiceoversModelIdTests(
    job_test_utils.PipelinedTestBase
):
    """Tests for cached automatic voiceover ID validation."""

    def test_valid_id_has_no_errors(self) -> None:
        hash_code = hashlib.sha256('Hello world'.encode()).hexdigest()
        model = voiceover_models.CachedAutomaticVoiceoversModel(
            id='en-US:%s:azure' % hash_code,
            language_accent_code='en-US',
            provider='azure',
            hash_code=hash_code,
            plaintext='Hello world',
            voiceover_filename='hello.mp3',
            audio_offset_list=[],
            created_on=self.YEAR_AGO,
            last_updated=self.NOW,
        )
        validator = (
            voiceover_validation.ValidateCachedAutomaticVoiceoversModelId()
        )
        output = self.pipeline | beam.Create([model]) | beam.ParDo(validator)
        self.assert_pcoll_equal(output, [])

    def test_invalid_id_reports_error(self) -> None:
        model = voiceover_models.CachedAutomaticVoiceoversModel(
            id='bad',
            language_accent_code='en-US',
            provider='azure',
            hash_code='invalidhash',
            plaintext='Hello world',
            voiceover_filename='hello.mp3',
            audio_offset_list=[],
            created_on=self.YEAR_AGO,
            last_updated=self.NOW,
        )
        validator = (
            voiceover_validation.ValidateCachedAutomaticVoiceoversModelId()
        )
        output = self.pipeline | beam.Create([model]) | beam.ParDo(validator)
        self.assert_pcoll_equal(
            output,
            [
                base_validation_errors.ModelIdRegexError(
                    model, r'^[^:]+:[0-9a-f]{64}:[^:]+$'
                )
            ],
        )
