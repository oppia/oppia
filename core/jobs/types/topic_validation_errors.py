# coding: utf-8
#
# Copyright 2021 The Oppia Authors. All Rights Reserved.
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

"""Error classes for topic model audits."""

from __future__ import annotations

import datetime
import json

from core.jobs.types import base_validation_errors
from core.platform import models

from typing import Dict, List, Union

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import topic_models

(topic_models,) = models.Registry.import_models([models.Names.TOPIC])


class ModelCanonicalNameMismatchError(
    base_validation_errors.BaseValidationError
):
    """Error class for models that have mismatching names."""

    def __init__(self, model: topic_models.TopicModel) -> None:
        message = (
            'Entity name %s in lowercase does not match '
            'canonical name %s' % (model.name, model.canonical_name)
        )
        super().__init__(message, model)


TopicSummaryPropertyValueType = Union[str, int, datetime.datetime, None]


def _format_property_value(value: TopicSummaryPropertyValueType) -> str:
    """Formats a property value deterministically for error messages."""
    if isinstance(value, datetime.datetime):
        return value.isoformat()
    return repr(value)


def _format_mapping(mapping: Dict[str, List[str]]) -> str:
    """Formats a story exploration mapping deterministically for error
    messages.
    """
    return json.dumps(mapping, sort_keys=True)


class TopicSummaryPropertyMismatchError(
    base_validation_errors.BaseValidationError
):
    """Error class for TopicSummaryModels whose properties do not match the
    corresponding TopicModel.
    """

    def __init__(
        self,
        model: topic_models.TopicSummaryModel,
        property_name: str,
        summary_value: TopicSummaryPropertyValueType,
        topic_value: TopicSummaryPropertyValueType,
    ) -> None:
        message = '%s %s does not match TopicModel value %s' % (
            property_name,
            _format_property_value(summary_value),
            _format_property_value(topic_value),
        )
        super().__init__(message, model)


class TopicSummaryStoryDataMismatchError(
    base_validation_errors.BaseValidationError
):
    """Error class for TopicSummaryModels whose published node count and
    story exploration mapping match neither state of the
    SERIAL_CHAPTER_LAUNCH_CURRICULUM_ADMIN_VIEW flag.
    """

    def __init__(
        self,
        model: topic_models.TopicSummaryModel,
        flag_on_node_count: int,
        flag_on_mapping: Dict[str, List[str]],
        flag_off_node_count: int,
        flag_off_mapping: Dict[str, List[str]],
    ) -> None:
        message = (
            'total_published_node_count %s and '
            'published_story_exploration_mapping %s match neither the '
            'flag-on values (%s, %s) nor the flag-off values (%s, %s)'
            % (
                model.total_published_node_count,
                _format_mapping(model.published_story_exploration_mapping),
                flag_on_node_count,
                _format_mapping(flag_on_mapping),
                flag_off_node_count,
                _format_mapping(flag_off_mapping),
            )
        )
        super().__init__(message, model)
