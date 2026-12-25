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

"""Tests for subtopic validation error classes."""

from __future__ import annotations

from unittest import mock

from core import feconf
from core.jobs.types import base_validation_errors, subtopic_validation_errors
from core.platform import models
from core.tests import test_utils

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import subtopic_models

(subtopic_models,) = models.Registry.import_models([models.Names.SUBTOPIC])


class SubtopicValidationErrorsTests(test_utils.GenericTestBase):
    """Tests subtopic validation error classes."""

    def setUp(self) -> None:
        super().setUp()
        self.model = subtopic_models.StudyGuideModel(
            id='topic_1-1',
            topic_id='topic_1',
            sections=[],
            sections_schema_version=(
                feconf.CURRENT_STUDY_GUIDE_SECTIONS_SCHEMA_VERSION
            ),
            next_content_id_index=0,
            language_code='en',
            version=1,
        )

    def test_error_classes_inherit_from_base_validation_error(self) -> None:
        for error_class in (
            subtopic_validation_errors.InvalidStudyGuideIdError,
            subtopic_validation_errors.InvalidStudyGuideVersionError,
            subtopic_validation_errors.InvalidStudyGuideSectionsSchemaVersionError,
            subtopic_validation_errors.DeletedParentTopicError,
            subtopic_validation_errors.MissingSubtopicInTopicError,
        ):
            self.assertTrue(
                issubclass(
                    error_class, base_validation_errors.BaseValidationError
                )
            )

    def test_error_messages(self) -> None:
        self.assertIn(
            'id does not match the expected format <topic_id>-<subtopic_id> '
            'for topic_id="topic_1"',
            subtopic_validation_errors.InvalidStudyGuideIdError(
                self.model
            ).stderr,
        )
        self.model.topic_id = None
        self.assertIn(
            'for topic_id=None',
            subtopic_validation_errors.InvalidStudyGuideIdError(
                self.model
            ).stderr,
        )
        self.model.topic_id = ''
        self.assertIn(
            'for topic_id=""',
            subtopic_validation_errors.InvalidStudyGuideIdError(
                self.model
            ).stderr,
        )
        self.model.topic_id = 'topic_1'

        for bad_value, expected in (
            (True, 'received True'),
            (0, 'received 0'),
            (None, 'received None'),
        ):
            with (
                mock.patch.object(
                    subtopic_models.StudyGuideModel,
                    'version',
                    new_callable=mock.PropertyMock,
                    return_value=bad_value,
                ),
                mock.patch.object(
                    subtopic_models.StudyGuideModel,
                    'sections_schema_version',
                    new_callable=mock.PropertyMock,
                    return_value=bad_value,
                ),
            ):
                self.assertIn(
                    'Expected version to be an integer greater than or equal '
                    'to 1, %s' % expected,
                    subtopic_validation_errors.InvalidStudyGuideVersionError(
                        self.model
                    ).stderr,
                )
                self.assertIn(
                    'Expected stored sections_schema_version to be an integer '
                    'between 1 and %d inclusive, %s'
                    % (
                        feconf.CURRENT_STUDY_GUIDE_SECTIONS_SCHEMA_VERSION,
                        expected,
                    ),
                    subtopic_validation_errors.InvalidStudyGuideSectionsSchemaVersionError(
                        self.model
                    ).stderr,
                )

        self.assertIn(
            'topic_id="topic_1" corresponds to a deleted TopicModel',
            subtopic_validation_errors.DeletedParentTopicError(
                self.model, 'topic_1'
            ).stderr,
        )
        self.assertIn(
            'subtopic_id=1 does not exist in TopicModel(id="topic_1").subtopics',
            subtopic_validation_errors.MissingSubtopicInTopicError(
                self.model, 'topic_1', 1
            ).stderr,
        )
