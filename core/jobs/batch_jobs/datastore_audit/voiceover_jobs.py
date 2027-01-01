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

"""Read-only validation jobs for voiceover models."""

from __future__ import annotations

from core import feconf, utils
from core.domain import voiceover_domain_errors, voiceover_services
from core.jobs.batch_jobs.datastore_audit import base_validation_jobs
from core.jobs.types import base_validation_errors, job_run_result
from core.platform import models

import apache_beam as beam
from typing import Callable, Dict, Iterator, List, Union

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import base_models, datastore_services, voiceover_models

(voiceover_models,) = models.Registry.import_models([models.Names.VOICEOVER])


# TODO(#28412): Remove this adapter and the run override once the base
# validation job emits JobRunResult directly.
def to_job_run_result(
    result: Union[Dict[str, List[str]], job_run_result.JobRunResult],
) -> job_run_result.JobRunResult:
    """Makes a validation error group suitable for storage by PutResults.

    Args:
        result: dict(str, list(str))|JobRunResult. A single error type and its
            sampled messages, or a result already formatted by the base job.

    Returns:
        JobRunResult. The formatted audit result.
    """
    if isinstance(result, job_run_result.JobRunResult):
        return result
    ((error_type, messages),) = result.items()
    return job_run_result.JobRunResult.as_stderr(
        '%s: %s' % (error_type, '\n'.join(messages))
    )


class InvalidEntityVoiceoversModelIdError(
    base_validation_errors.BaseValidationError
):
    """Raised when the stored voiceover ID does not match its fields."""

    pass


class EntityVoiceoversModelValidationJob(
    base_validation_jobs.BaseValidationJob
):
    """Validates stored voiceovers for an entity version and language accent."""

    def run(self) -> beam.PCollection[job_run_result.JobRunResult]:
        """Returns the audit results in the format expected by the runner."""
        return super().run() | 'Format voiceover errors' >> beam.Map(
            to_job_run_result
        )

    def get_model_query(self) -> datastore_services.Query:
        """Queries active voiceover records.

        Returns:
            Query. The query for non-deleted entity voiceovers.
        """
        return voiceover_models.EntityVoiceoversModel.get_all()

    def get_validation_fns(
        self,
    ) -> List[
        Callable[[base_models.BaseModel], Iterator[job_run_result.JobRunResult]]
    ]:
        """Returns the stored model ID check."""
        return [self.validate_model_id]

    def validate_model_id(
        self, model: base_models.BaseModel
    ) -> Iterator[InvalidEntityVoiceoversModelIdError]:
        """Checks that the ID agrees with the fields used to generate it.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            InvalidEntityVoiceoversModelIdError. The error for a mismatched ID.
        """
        if not isinstance(model, voiceover_models.EntityVoiceoversModel):
            return

        expected_id = model.generate_id(
            model.entity_type,
            model.entity_id,
            model.entity_version,
            model.language_accent_code,
        )
        if model.id != expected_id:
            yield InvalidEntityVoiceoversModelIdError(
                'Expected model ID %s.' % utils.quoted(expected_id),
                model,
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
        """Checks that stored voiceover data can be converted and validated.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            ModelDomainObjectValidateError. The error for malformed stored
            data or an invalid domain object.
        """
        if not isinstance(model, voiceover_models.EntityVoiceoversModel):
            return

        try:
            # Conversion drops unknown types, so check the stored keys first.
            allowed_types = {
                voiceover_type.value for voiceover_type in feconf.VoiceoverType
            }
            for voiceovers in model.voiceovers_mapping.values():
                for voiceover_type in voiceovers.keys():
                    if voiceover_type not in allowed_types:
                        raise voiceover_domain_errors.InvalidVoiceoverTypeError(
                            'voiceover type must be VoiceoverType, received %s'
                            % voiceover_type
                        )
            domain_object = voiceover_services.get_entity_voiceovers_from_model(
                model
            )
            domain_object.validate()
        except utils.ValidationError as error:
            yield base_validation_errors.ModelDomainObjectValidateError(
                model, error
            )
        except (AttributeError, KeyError, TypeError, ValueError) as error:
            yield base_validation_errors.ModelDomainObjectValidateError(
                model, 'Malformed stored voiceover data: %s' % error
            )
