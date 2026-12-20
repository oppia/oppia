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

"""Error classes for collection model audits."""

from __future__ import annotations

import datetime

from core.jobs.types import base_validation_errors
from core.platform import models

from typing import List, Union

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import collection_models

(collection_models,) = models.Registry.import_models([models.Names.COLLECTION])

CollectionSummaryPropertyValueType = Union[
    str, int, bool, List[str], datetime.datetime, None
]


def _format_property_value(value: CollectionSummaryPropertyValueType) -> str:
    """Formats a property value deterministically for error messages."""
    if isinstance(value, datetime.datetime):
        return value.isoformat()
    return repr(value)


class CollectionSummaryPropertyMismatchError(
    base_validation_errors.BaseValidationError
):
    """Error class for CollectionSummaryModels whose properties do not match
    the corresponding parent model.
    """

    def __init__(
        self,
        model: collection_models.CollectionSummaryModel,
        property_name: str,
        summary_value: CollectionSummaryPropertyValueType,
        parent_value: CollectionSummaryPropertyValueType,
        parent_kind: str,
    ) -> None:
        message = '%s %s does not match %s value %s' % (
            property_name,
            _format_property_value(summary_value),
            parent_kind,
            _format_property_value(parent_value),
        )
        super().__init__(message, model)
