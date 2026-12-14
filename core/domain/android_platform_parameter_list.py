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

"""Definitions of Android-only platform parameters."""

from __future__ import annotations

import enum

from typing import List


class ParamName(enum.Enum):
    """Enum for Android platform parameter names."""

    DUMMY_ANDROID_PARAMETER = 'dummy_android_parameter'
    ANDROID_MIN_VERSION_CODE_FOR_RECOMMENDING_APP_UPDATE = (
        'android_min_version_code_for_recommending_app_update'
    )
    ANDROID_MIN_SUPPORTED_VERSION_CODE = 'android_min_supported_version_code'
    ANDROID_MIN_SUPPORTED_API_LEVEL = 'android_min_supported_api_level'


ALL_ANDROID_PLATFORM_PARAMS_LIST: List[ParamName] = [
    ParamName.DUMMY_ANDROID_PARAMETER,
    ParamName.ANDROID_MIN_VERSION_CODE_FOR_RECOMMENDING_APP_UPDATE,
    ParamName.ANDROID_MIN_SUPPORTED_VERSION_CODE,
    ParamName.ANDROID_MIN_SUPPORTED_API_LEVEL,
]
