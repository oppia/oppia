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

"""Tests for voiceover domain error classes."""

from __future__ import annotations

from core import utils
from core.domain import voiceover_domain_errors
from core.tests import test_utils


class VoiceoverDomainErrorsTests(test_utils.GenericTestBase):
    """Tests voiceover domain error inheritance."""

    def test_voiceover_errors_are_validation_errors(self) -> None:
        for error_class in (
            voiceover_domain_errors.InvalidCachedVoiceoverIdError,
            voiceover_domain_errors.InvalidCachedVoiceoverHashError,
            voiceover_domain_errors.InvalidCachedVoiceoverProviderError,
            voiceover_domain_errors.InvalidCachedVoiceoverFieldError,
            voiceover_domain_errors.InvalidAudioOffsetListError,
        ):
            self.assertTrue(issubclass(error_class, utils.ValidationError))
