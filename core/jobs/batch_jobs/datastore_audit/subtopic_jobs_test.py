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

"""Tests for subtopic model validation jobs."""

from __future__ import annotations

import datetime
from unittest import mock

from core import feconf
from core.domain import study_guide_domain, study_guide_services
from core.jobs import job_test_utils
from core.jobs.batch_jobs.datastore_audit import subtopic_jobs
from core.jobs.types import (
    base_validation_errors,
    model_property,
    subtopic_validation_errors,
)
from core.platform import models

from typing import Dict, List, Optional, Type, Union

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import subtopic_models, topic_models

(subtopic_models, topic_models) = models.Registry.import_models(
    [models.Names.SUBTOPIC, models.Names.TOPIC]
)

VALID_SECTIONS: List[Dict[str, Dict[str, str]]] = [
    {
        'heading': {
            'content_id': 'section_heading_0',
            'unicode_str': 'Sample Heading',
        },
        'content': {
            'content_id': 'section_content_1',
            'html': '<p>Sample content</p>',
        },
    }
]


class StudyGuideModelValidationJobTests(job_test_utils.JobTestBase):
    """Tests StudyGuideModelValidationJob."""

    JOB_CLASS: Type[subtopic_jobs.StudyGuideModelValidationJob] = (
        subtopic_jobs.StudyGuideModelValidationJob
    )

    def _create_topic_model(
        self,
        topic_id: str = 'topic_1',
        subtopics: Optional[List[Dict[str, Union[int, str, bool]]]] = None,
        deleted: bool = False,
    ) -> topic_models.TopicModel:
        """Creates a TopicModel for study guide job tests.

        Args:
            topic_id: str. The topic model ID.
            subtopics: list(dict)|None. Subtopic dicts stored on the topic.
            deleted: bool. Whether the topic model is marked deleted.

        Returns:
            TopicModel. The newly created topic model.
        """
        return self.create_model(
            topic_models.TopicModel,
            id=topic_id,
            name='Topic name',
            canonical_name='topic name',
            description='Description',
            story_reference_schema_version=(
                feconf.CURRENT_STORY_REFERENCE_SCHEMA_VERSION
            ),
            subtopic_schema_version=feconf.CURRENT_SUBTOPIC_SCHEMA_VERSION,
            next_subtopic_id=2,
            language_code='en',
            url_fragment='topic-name',
            page_title_fragment_for_web='topic page',
            subtopics=(
                subtopics
                if subtopics is not None
                else [{'id': 1, 'title': 'Subtopic 1'}]
            ),
            deleted=deleted,
        )

    def _create_study_guide_model(
        self,
        model_id: str = 'topic_1-1',
        topic_id: str = 'topic_1',
        sections: Optional[List[Dict[str, Dict[str, str]]]] = None,
        sections_schema_version: int = (
            feconf.CURRENT_STUDY_GUIDE_SECTIONS_SCHEMA_VERSION
        ),
        next_content_id_index: int = 2,
        language_code: str = 'en',
        version: int = 1,
        deleted: bool = False,
    ) -> subtopic_models.StudyGuideModel:
        """Creates a StudyGuideModel for validation job tests.

        Args:
            model_id: str. The study guide model ID.
            topic_id: str. The parent topic ID.
            sections: list(dict)|None. Serialized study guide sections.
            sections_schema_version: int. The stored schema version.
            next_content_id_index: int. The next content ID index.
            language_code: str. The ISO 639-1 language code.
            version: int. The stored model version.
            deleted: bool. Whether the model is marked deleted.

        Returns:
            StudyGuideModel. The newly created study guide model.
        """
        return self.create_model(
            subtopic_models.StudyGuideModel,
            id=model_id,
            topic_id=topic_id,
            sections=VALID_SECTIONS if sections is None else sections,
            sections_schema_version=sections_schema_version,
            next_content_id_index=next_content_id_index,
            language_code=language_code,
            version=version,
            deleted=deleted,
        )

    def test_valid_study_guide_model_produces_no_errors(self) -> None:
        topic_model = self._create_topic_model()
        study_guide_model = self._create_study_guide_model()
        self.put_multi([topic_model, study_guide_model])

        self.assert_job_output_is([])

    def test_non_study_guide_models_produce_no_errors(self) -> None:
        topic_model = self._create_topic_model()
        self.put_multi([topic_model])

        self.assert_job_output_is([])

    def test_valid_study_guide_model_with_hyphenated_topic_id(self) -> None:
        topic_model = self._create_topic_model(topic_id='topic-with-hyphen')
        study_guide_model = self._create_study_guide_model(
            model_id='topic-with-hyphen-1', topic_id='topic-with-hyphen'
        )
        self.put_multi([topic_model, study_guide_model])

        self.assert_job_output_is([])

    def test_malformed_id_produces_error(self) -> None:
        topic_model = self._create_topic_model()
        bad_models = [
            self._create_study_guide_model(model_id='other_topic-1'),
            self._create_study_guide_model(model_id='topic_1-abc'),
            self._create_study_guide_model(model_id='topic_1-0'),
            self._create_study_guide_model(model_id='topic_1-01'),
        ]
        self.put_multi([topic_model, *bad_models])

        expected_messages = sorted(
            subtopic_validation_errors.InvalidStudyGuideIdError(model).stderr
            for model in bad_models
        )
        self.assert_job_output_is(
            [{'InvalidStudyGuideIdError': expected_messages}]
        )

    def test_empty_and_whitespace_topic_id_produces_errors(self) -> None:
        empty_guide = self._create_study_guide_model(model_id='-1', topic_id='')
        whitespace_guide = self._create_study_guide_model(
            model_id='   -1', topic_id='   '
        )
        self.put_multi([empty_guide, whitespace_guide])

        self.assert_job_output_is(
            [
                {
                    'InvalidStudyGuideIdError': sorted(
                        [
                            subtopic_validation_errors.InvalidStudyGuideIdError(
                                empty_guide
                            ).stderr,
                            subtopic_validation_errors.InvalidStudyGuideIdError(
                                whitespace_guide
                            ).stderr,
                        ]
                    )
                },
                {
                    'ModelDomainObjectValidateError': sorted(
                        [
                            base_validation_errors.ModelDomainObjectValidateError(
                                empty_guide,
                                'Expected topic_id to be a non-empty string, '
                                'received \'\'',
                            ).stderr,
                            base_validation_errors.ModelDomainObjectValidateError(
                                whitespace_guide,
                                'Expected topic_id to be a non-empty string, '
                                'received \'   \'',
                            ).stderr,
                        ]
                    )
                },
            ]
        )

    def test_corrupt_non_string_id_and_topic_id_handled_safely(self) -> None:
        job = self.JOB_CLASS(self.pipeline)
        model = self._create_study_guide_model()
        model.topic_id = None
        self.assertEqual(
            [e.stderr for e in job.validate_study_guide_id(model)],
            [subtopic_validation_errors.InvalidStudyGuideIdError(model).stderr],
        )
        self.assertEqual(list(job.validate_topic_and_subtopic_exist(model)), [])

        self.assertIsNone(
            subtopic_jobs._parse_subtopic_id_from_study_guide_id(  # pylint: disable=protected-access
                '-1', ''
            )
        )
        self.assertIsNone(
            subtopic_jobs._parse_subtopic_id_from_study_guide_id(  # pylint: disable=protected-access
                '   -1', '   '
            )
        )
        # Here we use MyPy ignore because we pass None to verify defensive
        # handling for corrupt non-string model IDs.
        invalid_id: str = None  # type: ignore[assignment]
        self.assertIsNone(
            subtopic_jobs._parse_subtopic_id_from_study_guide_id(  # pylint: disable=protected-access
                invalid_id, 'topic_1'
            )
        )

    def test_corrupt_version_and_schema_version_types_handled_safely(
        self,
    ) -> None:
        job = self.JOB_CLASS(self.pipeline)
        for bad_value in (True, '1', None):
            model = self._create_study_guide_model()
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
                self.assertEqual(
                    [e.stderr for e in job.validate_version(model)],
                    [
                        subtopic_validation_errors.InvalidStudyGuideVersionError(
                            model
                        ).stderr
                    ],
                )
                self.assertEqual(
                    [e.stderr for e in job.validate_domain_object(model)],
                    [
                        subtopic_validation_errors.InvalidStudyGuideSectionsSchemaVersionError(
                            model
                        ).stderr
                    ],
                )

    def test_stored_version_zero_produces_only_storage_version_error(
        self,
    ) -> None:
        topic_model = self._create_topic_model()
        study_guide_model = self._create_study_guide_model(version=0)
        self.put_multi([topic_model, study_guide_model])

        self.assert_job_output_is(
            [
                {
                    'InvalidStudyGuideVersionError': [
                        subtopic_validation_errors.InvalidStudyGuideVersionError(
                            study_guide_model
                        ).stderr
                    ]
                }
            ]
        )

    def test_negative_stored_version_produces_storage_and_domain_errors(
        self,
    ) -> None:
        topic_model = self._create_topic_model()
        study_guide_model = self._create_study_guide_model(version=-1)
        self.put_multi([topic_model, study_guide_model])

        self.assert_job_output_is(
            [
                {
                    'InvalidStudyGuideVersionError': [
                        subtopic_validation_errors.InvalidStudyGuideVersionError(
                            study_guide_model
                        ).stderr
                    ]
                },
                {
                    'ModelDomainObjectValidateError': [
                        base_validation_errors.ModelDomainObjectValidateError(
                            study_guide_model,
                            'Expected version number to be non-negative, '
                            'received -1',
                        ).stderr
                    ]
                },
            ]
        )

    def test_missing_parent_topic_produces_relationship_error(self) -> None:
        study_guide_model = self._create_study_guide_model()
        self.put_multi([study_guide_model])

        expected_error = base_validation_errors.ModelRelationshipError(
            id_property=model_property.ModelProperty(
                subtopic_models.StudyGuideModel,
                subtopic_models.StudyGuideModel.topic_id,
            ),
            model=study_guide_model,
            target_kind='TopicModel',
            target_id='topic_1',
        )
        self.assert_job_output_is(
            [{'ModelRelationshipError': [expected_error.stderr]}]
        )

    def test_deleted_parent_topic_produces_error_for_active_guide(self) -> None:
        topic_model = self._create_topic_model(deleted=True)
        study_guide_model = self._create_study_guide_model()
        self.put_multi([topic_model, study_guide_model])

        expected_error = subtopic_validation_errors.DeletedParentTopicError(
            study_guide_model, 'topic_1'
        )
        self.assert_job_output_is(
            [{'DeletedParentTopicError': [expected_error.stderr]}]
        )

    def test_missing_subtopic_id_produces_error_for_active_guide(self) -> None:
        topic_model = self._create_topic_model(
            subtopics=[{'id': 2, 'title': 'Subtopic 2'}, {'id': True}]
        )
        study_guide_model = self._create_study_guide_model()
        self.put_multi([topic_model, study_guide_model])

        expected_error = subtopic_validation_errors.MissingSubtopicInTopicError(
            study_guide_model, 'topic_1', 1
        )
        self.assert_job_output_is(
            [{'MissingSubtopicInTopicError': [expected_error.stderr]}]
        )

    def test_corrupt_topic_subtopics_does_not_crash_job(self) -> None:
        topic_model = self._create_topic_model()
        study_guide_model = self._create_study_guide_model()
        self.put_multi([topic_model, study_guide_model])

        job = self.JOB_CLASS(self.pipeline)
        corrupt_topic = self._create_topic_model()
        with (
            mock.patch.object(
                topic_models.TopicModel,
                'get_multi',
                return_value=[corrupt_topic],
            ),
            mock.patch.object(
                topic_models.TopicModel,
                'subtopics',
                new_callable=mock.PropertyMock,
                return_value=None,
            ),
        ):
            self.assertEqual(
                list(job.validate_topic_and_subtopic_exist(study_guide_model)),
                [],
            )

    def test_deleted_study_guide_ignores_missing_or_deleted_topic(self) -> None:
        deleted_topic = self._create_topic_model(
            topic_id='topic_deleted', deleted=True
        )
        guide_with_deleted_topic = self._create_study_guide_model(
            model_id='topic_deleted-1', topic_id='topic_deleted', deleted=True
        )
        guide_with_missing_topic = self._create_study_guide_model(
            model_id='topic_missing-1', topic_id='topic_missing', deleted=True
        )
        self.put_multi(
            [deleted_topic, guide_with_deleted_topic, guide_with_missing_topic]
        )

        self.assert_job_output_is([])

    def test_invalid_stored_schema_version_skips_model_conversion(self) -> None:
        topic_model = self._create_topic_model(
            subtopics=[
                {'id': 1, 'title': 'Subtopic 1'},
                {'id': 2, 'title': 'Subtopic 2'},
            ]
        )
        invalid_guides = [
            self._create_study_guide_model(
                model_id='topic_1-1', sections_schema_version=0
            ),
            self._create_study_guide_model(
                model_id='topic_1-2',
                sections_schema_version=(
                    feconf.CURRENT_STUDY_GUIDE_SECTIONS_SCHEMA_VERSION + 1
                ),
            ),
        ]
        self.put_multi([topic_model, *invalid_guides])

        expected_messages = sorted(
            subtopic_validation_errors.InvalidStudyGuideSectionsSchemaVersionError(
                model
            ).stderr
            for model in invalid_guides
        )
        with mock.patch.object(
            study_guide_services, 'get_study_guide_from_model'
        ) as mock_convert:
            self.assert_job_output_is(
                [
                    {
                        'InvalidStudyGuideSectionsSchemaVersionError': (
                            expected_messages
                        )
                    }
                ]
            )
            mock_convert.assert_not_called()

    def test_valid_older_schema_version_converts_then_validates_domain(
        self,
    ) -> None:
        topic_model = self._create_topic_model()
        study_guide_model = self._create_study_guide_model(
            sections_schema_version=1
        )
        self.put_multi([topic_model, study_guide_model])

        migrated_guide = study_guide_domain.StudyGuide.create_study_guide(
            1, 'topic_1', 'Heading', '<p>Content</p>'
        )
        migrated_guide.sections_schema_version = 2
        with (
            mock.patch.object(
                feconf, 'CURRENT_STUDY_GUIDE_SECTIONS_SCHEMA_VERSION', 2
            ),
            mock.patch.object(
                study_guide_services,
                'get_study_guide_from_model',
                return_value=migrated_guide,
            ) as mock_convert,
        ):
            self.assert_job_output_is([])
            mock_convert.assert_called_once()
            self.assertEqual(
                mock_convert.call_args.args[0].id, study_guide_model.id
            )

    def test_invalid_migrated_older_schema_version_produces_domain_error(
        self,
    ) -> None:
        topic_model = self._create_topic_model()
        study_guide_model = self._create_study_guide_model(
            sections_schema_version=1
        )
        self.put_multi([topic_model, study_guide_model])

        invalid_migrated_guide = (
            study_guide_domain.StudyGuide.create_study_guide(
                1, 'topic_1', 'Heading', '<p>Content</p>'
            )
        )
        invalid_migrated_guide.sections_schema_version = 2
        invalid_migrated_guide.language_code = 'xz'
        with (
            mock.patch.object(
                feconf, 'CURRENT_STUDY_GUIDE_SECTIONS_SCHEMA_VERSION', 2
            ),
            mock.patch.object(
                study_guide_services,
                'get_study_guide_from_model',
                return_value=invalid_migrated_guide,
            ),
        ):
            expected_error = (
                base_validation_errors.ModelDomainObjectValidateError(
                    study_guide_model, 'Invalid language code: xz'
                )
            )
            self.assert_job_output_is(
                [{'ModelDomainObjectValidateError': [expected_error.stderr]}]
            )

    def test_non_list_sections_produce_domain_validation_error(self) -> None:
        topic_model = self._create_topic_model(
            subtopics=[
                {'id': 1, 'title': 'Subtopic 1'},
                {'id': 2, 'title': 'Subtopic 2'},
            ]
        )
        dict_sections = self._create_study_guide_model(model_id='topic_1-1')
        dict_sections.sections = {}
        str_sections = self._create_study_guide_model(model_id='topic_1-2')
        str_sections.sections = ''
        self.put_multi([topic_model, dict_sections, str_sections])

        expected_messages = sorted(
            [
                base_validation_errors.ModelDomainObjectValidateError(
                    dict_sections, 'Expected sections to be a list, received {}'
                ).stderr,
                base_validation_errors.ModelDomainObjectValidateError(
                    str_sections,
                    'Expected sections to be a list, received \'\'',
                ).stderr,
            ]
        )
        self.assert_job_output_is(
            [{'ModelDomainObjectValidateError': expected_messages}]
        )

        job = self.JOB_CLASS(self.pipeline)
        none_sections = self._create_study_guide_model()
        none_sections.sections = None
        self.assertEqual(
            [e.stderr for e in job.validate_domain_object(none_sections)],
            [
                base_validation_errors.ModelDomainObjectValidateError(
                    none_sections,
                    'Expected sections to be a list, received None',
                ).stderr
            ],
        )

    def test_malformed_sections_produces_domain_validation_error(self) -> None:
        topic_model = self._create_topic_model()
        study_guide_model = self._create_study_guide_model(
            sections=[{'content': {'content_id': 'c1', 'html': '<p>x</p>'}}]
        )
        self.put_multi([topic_model, study_guide_model])

        expected_error = base_validation_errors.ModelDomainObjectValidateError(
            study_guide_model, '\'heading\''
        )
        self.assert_job_output_is(
            [{'ModelDomainObjectValidateError': [expected_error.stderr]}]
        )

    def test_duplicate_content_id_in_sections_produces_domain_error(
        self,
    ) -> None:
        topic_model = self._create_topic_model()
        study_guide_model = self._create_study_guide_model(
            sections=[
                {
                    'heading': {
                        'content_id': 'section_heading_0',
                        'unicode_str': 'Heading',
                    },
                    'content': {
                        'content_id': 'section_heading_0',
                        'html': '<p>Content</p>',
                    },
                }
            ]
        )
        self.put_multi([topic_model, study_guide_model])

        expected_error = base_validation_errors.ModelDomainObjectValidateError(
            study_guide_model,
            'Duplicate content_id \'section_heading_0\' found in study guide '
            'sections',
        )
        self.assert_job_output_is(
            [{'ModelDomainObjectValidateError': [expected_error.stderr]}]
        )

    def test_unicode_digit_content_id_suffix_does_not_crash_job(self) -> None:
        topic_model = self._create_topic_model()
        study_guide_model = self._create_study_guide_model(
            sections=[
                {
                    'heading': {
                        'content_id': 'section_heading_0',
                        'unicode_str': 'Heading',
                    },
                    'content': {
                        'content_id': 'section_content_²',
                        'html': '<p>Content</p>',
                    },
                }
            ]
        )
        self.put_multi([topic_model, study_guide_model])

        self.assert_job_output_is([])

    def test_next_content_id_index_collision_produces_domain_error(
        self,
    ) -> None:
        topic_model = self._create_topic_model()
        study_guide_model = self._create_study_guide_model(
            next_content_id_index=1
        )
        self.put_multi([topic_model, study_guide_model])

        expected_error = base_validation_errors.ModelDomainObjectValidateError(
            study_guide_model,
            'Expected next_content_id_index (1) to be greater than content id '
            'index in section_content_1',
        )
        self.assert_job_output_is(
            [{'ModelDomainObjectValidateError': [expected_error.stderr]}]
        )

    def test_invalid_language_code_produces_domain_error(self) -> None:
        topic_model = self._create_topic_model()
        study_guide_model = self._create_study_guide_model(language_code='xz')
        self.put_multi([topic_model, study_guide_model])

        expected_error = base_validation_errors.ModelDomainObjectValidateError(
            study_guide_model, 'Invalid language code: xz'
        )
        self.assert_job_output_is(
            [{'ModelDomainObjectValidateError': [expected_error.stderr]}]
        )

    def test_inconsistent_timestamps_produces_error(self) -> None:
        now = datetime.datetime.now()
        topic_model = self._create_topic_model()
        study_guide_model = self._create_study_guide_model()
        study_guide_model.created_on = now + datetime.timedelta(days=1)
        study_guide_model.last_updated = now
        self.put_multi([topic_model, study_guide_model])

        self.assert_job_output_is(
            [
                {
                    'InconsistentTimestampsError': [
                        base_validation_errors.InconsistentTimestampsError(
                            study_guide_model
                        ).stderr
                    ]
                }
            ]
        )
