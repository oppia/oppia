# coding: utf-8
#
# Copyright 2024 The Oppia Authors. All Rights Reserved.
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

"""Read-only validation jobs for voiceover models."""

from __future__ import annotations

from core import feconf, utils
from core.domain import voiceover_domain_errors, voiceover_services
from core.jobs.batch_jobs.datastore_audit import base_validation_jobs
from core.jobs.types import base_validation_errors, job_run_result
from core.platform import models

from typing import Callable, Iterator, List, cast

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import base_models, datastore_services, voiceover_models

(voiceover_models,) = models.Registry.import_models([models.Names.VOICEOVER])


class InvalidEntityVoiceoversModelIdError(
    base_validation_errors.BaseValidationError
):
    """Raised when the stored voiceover ID does not match its fields."""


class EntityVoiceoversModelValidationJob(
    base_validation_jobs.BaseValidationJob
):
    """Validates stored voiceovers for an entity version and language accent."""

    def get_models_query(self) -> datastore_services.Query:
        """Returns a query limited to active voiceover records."""
        return voiceover_models.EntityVoiceoversModel.get_all()

    def get_validation_fns(
        self,
    ) -> List[
        Callable[[base_models.BaseModel], Iterator[job_run_result.JobRunResult]]
    ]:
        """Returns checks that require the stored model."""
        return [self.validate_model_id]

    def validate_model_id(
        self, model: base_models.BaseModel
    ) -> Iterator[InvalidEntityVoiceoversModelIdError]:
        """Checks that the ID agrees with the fields used to generate it."""
        voiceover_model = cast(voiceover_models.EntityVoiceoversModel, model)
        expected_id = voiceover_model.generate_id(
            voiceover_model.entity_type,
            voiceover_model.entity_id,
            voiceover_model.entity_version,
            voiceover_model.language_accent_code,
        )
        if voiceover_model.id != expected_id:
            yield InvalidEntityVoiceoversModelIdError(
                'Expected model ID %s.' % utils.quoted(expected_id),
                voiceover_model,
            )

    def get_validate_domain_object_fn(
        self,
    ) -> Callable[
        [base_models.BaseModel], Iterator[job_run_result.JobRunResult]
    ]:
        """Returns the validation function for the voiceover domain object."""
        return self.validate_domain_object

    def validate_domain_object(
        self, model: base_models.BaseModel
    ) -> Iterator[base_validation_errors.ModelDomainObjectValidateError]:
        """Reports invalid domain objects and malformed stored voiceover data."""
        voiceover_model = cast(voiceover_models.EntityVoiceoversModel, model)
        try:
            # Conversion only copies known types, so check the stored keys first.
            allowed_types = {
                voiceover_type.value for voiceover_type in feconf.VoiceoverType
            }
            for voiceovers in voiceover_model.voiceovers_mapping.values():
                for voiceover_type in voiceovers.keys():
                    if voiceover_type not in allowed_types:
                        raise voiceover_domain_errors.InvalidVoiceoverTypeError(
                            'voiceover type must be VoiceoverType, received %s'
                            % voiceover_type
                        )
            domain_object = voiceover_services.get_entity_voiceovers_from_model(
                voiceover_model
            )
            domain_object.validate()
        except utils.ValidationError as error:
            yield base_validation_errors.ModelDomainObjectValidateError(
                model, '%s: %s' % (type(error).__name__, error)
            )
        except (AttributeError, KeyError, TypeError, ValueError) as error:
            yield base_validation_errors.ModelDomainObjectValidateError(
                model, 'Malformed stored voiceover data: %s' % error
            )
