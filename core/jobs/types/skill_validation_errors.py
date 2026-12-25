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

"""Error classes for skill model audits."""

from __future__ import annotations

import datetime

from core.jobs.types import base_validation_errors
from core.platform import models

from typing import Union

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import skill_models

(skill_models,) = models.Registry.import_models([models.Names.SKILL])

SkillSummaryPropertyValueType = Union[str, int, datetime.datetime, None]


def _format_property_value(value: SkillSummaryPropertyValueType) -> str:
    """Formats a property value deterministically for error messages."""
    if isinstance(value, datetime.datetime):
        return value.isoformat()
    return repr(value)


class SkillSummaryPropertyMismatchError(
    base_validation_errors.BaseValidationError
):
    """Error class for SkillSummaryModels whose properties do not match the
    corresponding SkillModel.
    """

    def __init__(
        self,
        model: skill_models.SkillSummaryModel,
        property_name: str,
        summary_value: SkillSummaryPropertyValueType,
        skill_value: SkillSummaryPropertyValueType,
    ) -> None:
        message = '%s %s does not match SkillModel value %s' % (
            property_name,
            _format_property_value(summary_value),
            _format_property_value(skill_value),
        )
        super().__init__(message, model)
