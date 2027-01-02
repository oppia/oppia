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

"""Beam DoFns to provide validation of voiceover models."""

from __future__ import annotations

from core.domain import voiceover_domain
from core.jobs.decorators import validation_decorators
from core.jobs.transforms.validation import base_validation
from core.platform import models

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import voiceover_models

(voiceover_models,) = models.Registry.import_models([models.Names.VOICEOVER])


@validation_decorators.AuditsExisting(
    voiceover_models.CachedAutomaticVoiceoversModel
)
class ValidateCachedAutomaticVoiceoversModelId(
    base_validation.ValidateBaseModelId
):
    """Overrides the base ID regex for cached voiceover IDs."""

    def __init__(self) -> None:
        super().__init__()
        self._pattern = r'^[^:]+:[0-9a-f]{64}:[^:]+$'


@validation_decorators.AuditsExisting(
    voiceover_models.CachedAutomaticVoiceoversModel
)
class ValidateCachedAutomaticVoiceoversModelDomainObjectInstances(
    base_validation.ValidateModelDomainObjectInstances[
        voiceover_models.CachedAutomaticVoiceoversModel
    ]
):
    """Validates cached automatic voiceover domain objects."""

    def _get_model_domain_object_instance(
        self,
        cached_model: voiceover_models.CachedAutomaticVoiceoversModel,
    ) -> voiceover_domain.CachedAutomaticVoiceover:
        """Returns domain object created from the model.

        Args:
            cached_model: CachedAutomaticVoiceoversModel. Entity to validate.

        Returns:
            CachedAutomaticVoiceover. A domain object to validate.
        """
        return voiceover_domain.CachedAutomaticVoiceover(
            cached_model.id,
            cached_model.language_accent_code,
            cached_model.provider,
            cached_model.hash_code,
            cached_model.plaintext,
            cached_model.voiceover_filename,
            cached_model.audio_offset_list,
        )

    def _get_domain_object_validation_type(
        self,
        unused_cached_model: voiceover_models.CachedAutomaticVoiceoversModel,
    ) -> base_validation.ValidationModes:
        """Returns the type of domain object validation to be performed.

        Args:
            unused_cached_model: CachedAutomaticVoiceoversModel. Entity
                to validate.

        Returns:
            ValidationModes. The type of validation mode: neutral.
        """
        return base_validation.ValidationModes.NEUTRAL
