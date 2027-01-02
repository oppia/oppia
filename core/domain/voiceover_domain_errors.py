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

"""Error classes for voiceover domain objects."""

from __future__ import annotations

from core import utils


class InvalidCachedVoiceoverIdError(utils.ValidationError):
    """Raised when a cached voiceover ID does not match its fields."""

    pass


class InvalidCachedVoiceoverHashError(utils.ValidationError):
    """Raised when a cached voiceover hash does not match its plaintext."""

    pass


class InvalidCachedVoiceoverProviderError(utils.ValidationError):
    """Raised when a cached voiceover provider is not supported."""

    pass


class InvalidCachedVoiceoverFieldError(utils.ValidationError):
    """Raised when a cached voiceover field is empty or malformed."""

    pass


class InvalidAudioOffsetListError(utils.ValidationError):
    """Raised when a cached voiceover audio offset list is malformed."""

    pass
