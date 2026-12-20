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

"""Tests for entity voiceover validation errors."""

from __future__ import annotations

from core import utils
from core.domain import voiceover_domain_errors
from core.tests import test_utils


class EntityVoiceoversDomainErrorsTests(test_utils.GenericTestBase):
    """Tests that callers can catch all entity voiceover validation errors."""

    def test_errors_share_the_voiceover_validation_base(self) -> None:
        error_types = (
            voiceover_domain_errors.InvalidEntityTypeError,
            voiceover_domain_errors.InvalidEntityIdError,
            voiceover_domain_errors.InvalidEntityVersionError,
            voiceover_domain_errors.InvalidLanguageAccentCodeError,
            voiceover_domain_errors.InvalidVoiceoverContentIdError,
            voiceover_domain_errors.InvalidVoiceoverTypeError,
            voiceover_domain_errors.InvalidVoiceoverAudioOffsetError,
        )
        for error_type in error_types:
            with self.subTest(error_type=error_type.__name__):
                error = error_type('Invalid voiceover data.')
                self.assertIsInstance(
                    error, voiceover_domain_errors.EntityVoiceoversDomainError
                )
                self.assertIsInstance(error, utils.ValidationError)
