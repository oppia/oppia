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

"""Error classes for suggestion model audits."""

from __future__ import annotations

from core.jobs.types import base_validation_errors
from core.platform import models

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import suggestion_models

(suggestion_models,) = models.Registry.import_models([models.Names.SUGGESTION])


class MissingFinalReviewerIdError(base_validation_errors.BaseValidationError):
    """Error class for accepted or rejected suggestions missing a reviewer."""

    def __init__(self, model: suggestion_models.GeneralSuggestionModel) -> None:
        message = 'Final reviewer ID is missing for %s suggestion' % (
            model.status
        )
        super().__init__(message, model)


class SuggestionFeedbackThreadMismatchError(
    base_validation_errors.BaseValidationError
):
    """Error class for suggestions whose feedback thread is inconsistent."""

    def __init__(
        self, model: suggestion_models.GeneralSuggestionModel, message: str
    ) -> None:
        super().__init__(message, model)
