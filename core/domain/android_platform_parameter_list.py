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

    AUTOMATIC_UPDATE_TOPIC_SETTING = 'automatically_update_topic'
    SPLASH_SCREEN_WELCOME_MSG = 'splash_screen_welcome_msg'
    SYNC_UP_WORKER_TIME_PERIOD_IN_HOURS = 'sync_up_worker_time_period'
    CACHE_LATEX_RENDERING = 'cache_latex_rendering'
    PERFORMANCE_METRICS_COLLECTION_UPLOAD_TIME_INTERVAL_IN_MINUTES = (
        'performance_metrics_collection_upload_time_interval_in_minutes'
    )
    PERFORMANCE_METRICS_COLLECTION_HIGH_FREQUENCY_TIME_INTERVAL_IN_MINUTES = (
        'performance_metrics_collection_high_frequency_time_interval_in_minutes'
    )
    PERFORMANCE_METRICS_COLLECTION_LOW_FREQUENCY_TIME_INTERVAL_IN_MINUTES = (
        'performance_metrics_collection_low_frequency_time_interval_in_minutes'
    )
    OPTIONAL_APP_UPDATE_VERSION_CODE = 'optional_app_update_version_code'
    FORCED_APP_UPDATE_VERSION_CODE = 'forced_app_update_version_code'
    LOWEST_SUPPORTED_API_LEVEL = 'lowest_supported_api_level'
    NPS_SURVEY_GRACE_PERIOD_IN_DAYS = 'nps_survey_grace_period_in_days'
    NPS_SURVEY_MINIMUM_AGGREGATE_LEARNING_TIME_IN_A_TOPIC_IN_MINUTES = (
        'nps_survey_minimum_aggregate_learning_time_in_a_topic_in_minutes'
    )


ALL_ANDROID_PLATFORM_PARAMS_LIST: List[ParamName] = [
    ParamName.AUTOMATIC_UPDATE_TOPIC_SETTING,
    ParamName.SPLASH_SCREEN_WELCOME_MSG,
    ParamName.SYNC_UP_WORKER_TIME_PERIOD_IN_HOURS,
    ParamName.CACHE_LATEX_RENDERING,
    ParamName.PERFORMANCE_METRICS_COLLECTION_UPLOAD_TIME_INTERVAL_IN_MINUTES,
    ParamName.PERFORMANCE_METRICS_COLLECTION_HIGH_FREQUENCY_TIME_INTERVAL_IN_MINUTES,
    ParamName.PERFORMANCE_METRICS_COLLECTION_LOW_FREQUENCY_TIME_INTERVAL_IN_MINUTES,
    ParamName.OPTIONAL_APP_UPDATE_VERSION_CODE,
    ParamName.FORCED_APP_UPDATE_VERSION_CODE,
    ParamName.LOWEST_SUPPORTED_API_LEVEL,
    ParamName.NPS_SURVEY_GRACE_PERIOD_IN_DAYS,
    ParamName.NPS_SURVEY_MINIMUM_AGGREGATE_LEARNING_TIME_IN_A_TOPIC_IN_MINUTES,
]
