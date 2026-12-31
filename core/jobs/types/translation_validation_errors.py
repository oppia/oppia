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

"""Error classes for translation model audits."""

from __future__ import annotations

from core import utils
from core.jobs.types import base_validation_errors
from core.platform import models

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import translation_models

(translation_models,) = models.Registry.import_models(
    [models.Names.TRANSLATION]
)


class InvalidHashedSourceTextError(base_validation_errors.BaseValidationError):
    """Error class for translation models with an incorrect source text hash."""

    def __init__(
        self,
        model: translation_models.MachineTranslationModel,
        expected_hash: str,
    ) -> None:
        """Initializes a new InvalidHashedSourceTextError.

        Args:
            model: MachineTranslationModel. The model with the incorrect hash.
            expected_hash: str. The hash computed from the source text.
        """
        message = 'hashed_source_text=%s should be %s' % (
            utils.quoted(model.hashed_source_text),
            utils.quoted(expected_hash),
        )
        super().__init__(message, model)


class InvalidMachineTranslationIdError(
    base_validation_errors.BaseValidationError
):
    """Error class for translation models with an incorrect ID."""

    def __init__(
        self,
        model: translation_models.MachineTranslationModel,
        expected_id: str,
    ) -> None:
        """Initializes a new InvalidMachineTranslationIdError.

        Args:
            model: MachineTranslationModel. The model with the incorrect ID.
            expected_id: str. The ID computed from the model's properties.
        """
        message = 'id should be %s' % utils.quoted(expected_id)
        super().__init__(message, model)
