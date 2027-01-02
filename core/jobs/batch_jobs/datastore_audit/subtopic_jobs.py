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

"""Validation jobs for subtopic models."""

from __future__ import annotations

import re

from core import feconf, utils
from core.domain import study_guide_services
from core.jobs.batch_jobs.datastore_audit import base_validation_jobs
from core.jobs.types import (
    base_validation_errors,
    job_run_result,
    model_property,
    subtopic_validation_errors,
)
from core.platform import models

from typing import Callable, Iterator, List, Optional

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import base_models, subtopic_models, topic_models

(base_models, subtopic_models, topic_models) = models.Registry.import_models(
    [models.Names.BASE_MODEL, models.Names.SUBTOPIC, models.Names.TOPIC]
)

POSITIVE_INT_REGEX = re.compile(r'\A[1-9][0-9]*\Z')


def _parse_subtopic_id_from_study_guide_id(
    study_guide_id: str, topic_id: str
) -> Optional[int]:
    """Parses subtopic_id from a StudyGuideModel ID if it matches format.

    Args:
        study_guide_id: str. The ID of the StudyGuideModel.
        topic_id: str. The stored topic_id property of the StudyGuideModel.

    Returns:
        int|None. The positive integer subtopic_id if study_guide_id has the
        form '<topic_id>-<positive_int>', or None otherwise.
    """
    if (
        not isinstance(study_guide_id, str)
        or not isinstance(topic_id, str)
        or not topic_id.strip()
    ):
        return None
    prefix = '%s-' % topic_id
    if not study_guide_id.startswith(prefix):
        return None
    suffix = study_guide_id[len(prefix) :]
    if not POSITIVE_INT_REGEX.fullmatch(suffix):
        return None
    return int(suffix)


class StudyGuideModelValidationJob(base_validation_jobs.BaseValidationJob):
    """Validates StudyGuideModel instances."""

    def get_validation_fns(
        self,
    ) -> List[
        Callable[[base_models.BaseModel], Iterator[job_run_result.JobRunResult]]
    ]:
        return [
            self.validate_study_guide_id,
            self.validate_version,
            self.validate_topic_and_subtopic_exist,
        ]

    def validate_study_guide_id(
        self, model: base_models.BaseModel
    ) -> Iterator[subtopic_validation_errors.InvalidStudyGuideIdError]:
        """Validates that the study guide ID matches <topic_id>-<subtopic_id>.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            InvalidStudyGuideIdError. The error for a malformed model ID.
        """
        if not isinstance(model, subtopic_models.StudyGuideModel):
            return

        if (
            not isinstance(model.topic_id, str)
            or not model.topic_id.strip()
            or _parse_subtopic_id_from_study_guide_id(model.id, model.topic_id)
            is None
        ):
            yield subtopic_validation_errors.InvalidStudyGuideIdError(model)

    def validate_version(
        self, model: base_models.BaseModel
    ) -> Iterator[subtopic_validation_errors.InvalidStudyGuideVersionError]:
        """Validates that the stored study guide version is at least 1.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            InvalidStudyGuideVersionError. The error for an invalid version.
        """
        if not isinstance(model, subtopic_models.StudyGuideModel):
            return

        if (
            isinstance(model.version, bool)
            or not isinstance(model.version, int)
            or model.version < 1
        ):
            yield subtopic_validation_errors.InvalidStudyGuideVersionError(
                model
            )

    def validate_topic_and_subtopic_exist(
        self, model: base_models.BaseModel
    ) -> Iterator[job_run_result.JobRunResult]:
        """Validates that an active study guide has an active parent subtopic.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            JobRunResult. The error for a missing or deleted topic or missing
            subtopic ID on an active StudyGuideModel.
        """
        if (
            not isinstance(model, subtopic_models.StudyGuideModel)
            or model.deleted
            or not isinstance(model.topic_id, str)
            or not model.topic_id.strip()
        ):
            return

        topic_model = topic_models.TopicModel.get_multi(
            [model.topic_id], include_deleted=True
        )[0]
        if topic_model is None:
            yield base_validation_errors.ModelRelationshipError(
                id_property=model_property.ModelProperty(
                    subtopic_models.StudyGuideModel,
                    subtopic_models.StudyGuideModel.topic_id,
                ),
                model=model,
                target_kind='TopicModel',
                target_id=model.topic_id,
            )
            return

        if topic_model.deleted:
            yield subtopic_validation_errors.DeletedParentTopicError(
                model, model.topic_id
            )
            return

        subtopic_id = _parse_subtopic_id_from_study_guide_id(
            model.id, model.topic_id
        )
        if subtopic_id is None:
            return

        # Corrupt TopicModel.subtopics is owned by TopicModel validation.
        if not isinstance(topic_model.subtopics, list):
            return

        subtopic_ids = {
            subtopic.get('id')
            for subtopic in topic_model.subtopics
            if isinstance(subtopic, dict)
            and isinstance(subtopic.get('id'), int)
            and not isinstance(subtopic.get('id'), bool)
        }
        if subtopic_id not in subtopic_ids:
            yield subtopic_validation_errors.MissingSubtopicInTopicError(
                model, model.topic_id, subtopic_id
            )

    def validate_domain_object(
        self, model: base_models.BaseModel
    ) -> Iterator[job_run_result.JobRunResult]:
        """Validates stored schema version and the StudyGuide domain object.

        Args:
            model: BaseModel. The model to validate.

        Yields:
            JobRunResult. The schema version or domain validation error.
        """
        if not isinstance(model, subtopic_models.StudyGuideModel):
            return

        if (
            isinstance(model.sections_schema_version, bool)
            or not isinstance(model.sections_schema_version, int)
            or not (
                1
                <= model.sections_schema_version
                <= feconf.CURRENT_STUDY_GUIDE_SECTIONS_SCHEMA_VERSION
            )
        ):
            yield subtopic_validation_errors.InvalidStudyGuideSectionsSchemaVersionError(
                model
            )
            return

        if not isinstance(model.sections, list):
            yield base_validation_errors.ModelDomainObjectValidateError(
                model,
                'Expected sections to be a list, received %r'
                % (model.sections,),
            )
            return

        try:
            domain_object = study_guide_services.get_study_guide_from_model(
                model
            )
            domain_object.validate()
        except (
            utils.ValidationError,
            KeyError,
            TypeError,
            ValueError,
        ) as error:
            yield base_validation_errors.ModelDomainObjectValidateError(
                model, str(error)
            )

    def get_validate_domain_object_fn(
        self,
    ) -> Callable[
        [base_models.BaseModel], Iterator[job_run_result.JobRunResult]
    ]:
        return self.validate_domain_object
