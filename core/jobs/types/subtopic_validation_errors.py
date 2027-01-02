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

"""Error classes for subtopic model audits."""

from __future__ import annotations

from core import feconf, utils
from core.jobs.types import base_validation_errors
from core.platform import models

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import subtopic_models

(subtopic_models,) = models.Registry.import_models([models.Names.SUBTOPIC])


class InvalidStudyGuideIdError(base_validation_errors.BaseValidationError):
    """Error class for study guide models with malformed IDs."""

    def __init__(self, model: subtopic_models.StudyGuideModel) -> None:
        topic_id_display = (
            utils.quoted(model.topic_id)
            if isinstance(model.topic_id, str)
            else repr(model.topic_id)
        )
        message = (
            'id does not match the expected format <topic_id>-<subtopic_id> '
            'for topic_id=%s' % topic_id_display
        )
        super().__init__(message, model)


class InvalidStudyGuideVersionError(base_validation_errors.BaseValidationError):
    """Error class for study guide models with invalid stored versions."""

    def __init__(self, model: subtopic_models.StudyGuideModel) -> None:
        message = (
            'Expected version to be an integer greater than or equal to 1, '
            'received %r' % (model.version,)
        )
        super().__init__(message, model)


class InvalidStudyGuideSectionsSchemaVersionError(
    base_validation_errors.BaseValidationError
):
    """Error class for study guides with invalid stored schema versions."""

    def __init__(self, model: subtopic_models.StudyGuideModel) -> None:
        message = (
            'Expected stored sections_schema_version to be an integer between '
            '1 and %d inclusive, received %r'
            % (
                feconf.CURRENT_STUDY_GUIDE_SECTIONS_SCHEMA_VERSION,
                model.sections_schema_version,
            )
        )
        super().__init__(message, model)


class DeletedParentTopicError(base_validation_errors.BaseValidationError):
    """Error class for active study guides referencing a deleted topic."""

    def __init__(
        self, model: subtopic_models.StudyGuideModel, topic_id: str
    ) -> None:
        message = (
            'topic_id=%s corresponds to a deleted TopicModel'
            % utils.quoted(topic_id)
        )
        super().__init__(message, model)


class MissingSubtopicInTopicError(base_validation_errors.BaseValidationError):
    """Error class for active study guides missing from parent topic."""

    def __init__(
        self,
        model: subtopic_models.StudyGuideModel,
        topic_id: str,
        subtopic_id: int,
    ) -> None:
        message = (
            'subtopic_id=%d does not exist in TopicModel(id=%s).subtopics'
            % (subtopic_id, utils.quoted(topic_id))
        )
        super().__init__(message, model)
