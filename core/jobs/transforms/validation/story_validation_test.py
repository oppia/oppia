# coding: utf-8
#
# Copyright 2021 The Oppia Authors. All Rights Reserved.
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

"""Unit tests for jobs.transforms.story_validation."""

from __future__ import annotations

from core import feconf
from core.constants import constants
from core.domain import (
    story_domain,
    story_services,
    topic_fetchers,
    topic_services,
)
from core.jobs import job_test_utils
from core.jobs.transforms.validation import story_validation
from core.jobs.types import base_validation_errors
from core.platform import models
from core.tests import test_utils

import apache_beam as beam

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import base_models, story_models

(base_models, story_models) = models.Registry.import_models(
    [models.Names.BASE_MODEL, models.Names.STORY]
)


class ValidateStorySnapshotMetadataModelTests(job_test_utils.PipelinedTestBase):

    def test_validate_change_domain_implemented(self) -> None:
        valid_commit_cmd_model = story_models.StorySnapshotMetadataModel(
            id='123',
            created_on=self.YEAR_AGO,
            last_updated=self.NOW,
            committer_id='committer_id',
            commit_type='delete',
            commit_cmds=[{'cmd': base_models.VersionedModel.CMD_DELETE_COMMIT}],
        )

        output = (
            self.pipeline
            | beam.Create([valid_commit_cmd_model])
            | beam.ParDo(story_validation.ValidateStorySnapshotMetadataModel())
        )

        self.assert_pcoll_equal(output, [])

    def test_story_change_object_with_missing_cmd(self) -> None:
        invalid_commit_cmd_model = story_models.StorySnapshotMetadataModel(
            id='123',
            created_on=self.YEAR_AGO,
            last_updated=self.NOW,
            committer_id='committer_id',
            commit_type='create',
            commit_cmds=[{'invalid': 'data'}],
        )

        output = (
            self.pipeline
            | beam.Create([invalid_commit_cmd_model])
            | beam.ParDo(story_validation.ValidateStorySnapshotMetadataModel())
        )

        self.assert_pcoll_equal(
            output,
            [
                base_validation_errors.CommitCmdsValidateError(
                    invalid_commit_cmd_model,
                    {'invalid': 'data'},
                    'Missing cmd key in change dict',
                )
            ],
        )

    def test_story_change_object_with_invalid_cmd(self) -> None:
        invalid_commit_cmd_model = story_models.StorySnapshotMetadataModel(
            id='123',
            created_on=self.YEAR_AGO,
            last_updated=self.NOW,
            committer_id='committer_id',
            commit_type='create',
            commit_cmds=[{'invalid': 'data'}],
        )

        output = (
            self.pipeline
            | beam.Create([invalid_commit_cmd_model])
            | beam.ParDo(story_validation.ValidateStorySnapshotMetadataModel())
        )

        self.assert_pcoll_equal(
            output,
            [
                base_validation_errors.CommitCmdsValidateError(
                    invalid_commit_cmd_model,
                    {'invalid': 'data'},
                    'Missing cmd key in change dict',
                )
            ],
        )

    def test_story_change_object_with_missing_attribute_in_cmd(self) -> None:
        commit_dict = {
            'cmd': 'update_story_property',
            'property_name': 'title',
        }
        invalid_commit_cmd_model = story_models.StorySnapshotMetadataModel(
            id='123',
            created_on=self.YEAR_AGO,
            last_updated=self.NOW,
            committer_id='committer_id',
            commit_type='create',
            commit_cmds=[commit_dict],
        )

        output = (
            self.pipeline
            | beam.Create([invalid_commit_cmd_model])
            | beam.ParDo(story_validation.ValidateStorySnapshotMetadataModel())
        )

        self.assert_pcoll_equal(
            output,
            [
                base_validation_errors.CommitCmdsValidateError(
                    invalid_commit_cmd_model,
                    commit_dict,
                    'The following required attributes are missing: '
                    'new_value, old_value',
                )
            ],
        )

    def test_story_change_object_with_extra_attribute_in_cmd(self) -> None:
        invalid_commit_cmd_model = story_models.StorySnapshotMetadataModel(
            id='123',
            created_on=self.YEAR_AGO,
            last_updated=self.NOW,
            committer_id='committer_id',
            commit_type='create',
            commit_cmds=[
                {
                    'cmd': 'add_story_node',
                    'node_id': 'node_id',
                    'invalid': 'invalid',
                }
            ],
        )

        output = (
            self.pipeline
            | beam.Create([invalid_commit_cmd_model])
            | beam.ParDo(story_validation.ValidateStorySnapshotMetadataModel())
        )

        self.assert_pcoll_equal(
            output,
            [
                base_validation_errors.CommitCmdsValidateError(
                    invalid_commit_cmd_model,
                    {
                        'cmd': 'add_story_node',
                        'node_id': 'node_id',
                        'invalid': 'invalid',
                    },
                    'The following required attributes are missing: title, '
                    'The following extra attributes are present: invalid',
                )
            ],
        )

    def test_story_change_object_with_invalid_story_property(self) -> None:
        commit_dict = {
            'cmd': 'update_story_property',
            'property_name': 'invalid',
            'old_value': 'old_value',
            'new_value': 'new_value',
        }
        invalid_commit_cmd_model = story_models.StorySnapshotMetadataModel(
            id='123',
            created_on=self.YEAR_AGO,
            last_updated=self.NOW,
            committer_id='committer_id',
            commit_type='edit',
            commit_cmds=[commit_dict],
        )

        output = (
            self.pipeline
            | beam.Create([invalid_commit_cmd_model])
            | beam.ParDo(story_validation.ValidateStorySnapshotMetadataModel())
        )

        self.assert_pcoll_equal(
            output,
            [
                base_validation_errors.CommitCmdsValidateError(
                    invalid_commit_cmd_model,
                    commit_dict,
                    'Value for property_name in cmd update_story_property: '
                    'invalid is not allowed',
                )
            ],
        )

    def test_story_change_object_with_invalid_story_node_property(self) -> None:
        invalid_commit_cmd_model = story_models.StorySnapshotMetadataModel(
            id='123',
            created_on=self.YEAR_AGO,
            last_updated=self.NOW,
            committer_id='committer_id',
            commit_type='edit',
            commit_cmds=[
                {
                    'cmd': 'update_story_node_property',
                    'node_id': 'node_id',
                    'property_name': 'invalid',
                    'old_value': 'old_value',
                    'new_value': 'new_value',
                }
            ],
        )

        output = (
            self.pipeline
            | beam.Create([invalid_commit_cmd_model])
            | beam.ParDo(story_validation.ValidateStorySnapshotMetadataModel())
        )

        self.assert_pcoll_equal(
            output,
            [
                base_validation_errors.CommitCmdsValidateError(
                    invalid_commit_cmd_model,
                    {
                        'cmd': 'update_story_node_property',
                        'node_id': 'node_id',
                        'property_name': 'invalid',
                        'old_value': 'old_value',
                        'new_value': 'new_value',
                    },
                    'Value for property_name in cmd '
                    'update_story_node_property: invalid is not allowed',
                )
            ],
        )

    def test_story_change_object_with_invalid_story_contents_property(
        self,
    ) -> None:
        commit_dict = {
            'cmd': 'update_story_contents_property',
            'property_name': 'invalid',
            'old_value': 'old_value',
            'new_value': 'new_value',
        }
        invalid_commit_cmd_model = story_models.StorySnapshotMetadataModel(
            id='123',
            created_on=self.YEAR_AGO,
            last_updated=self.NOW,
            committer_id='committer_id',
            commit_type='edit',
            commit_cmds=[commit_dict],
        )

        output = (
            self.pipeline
            | beam.Create([invalid_commit_cmd_model])
            | beam.ParDo(story_validation.ValidateStorySnapshotMetadataModel())
        )

        self.assert_pcoll_equal(
            output,
            [
                base_validation_errors.CommitCmdsValidateError(
                    invalid_commit_cmd_model,
                    commit_dict,
                    'Value for property_name in cmd '
                    'update_story_contents_property: invalid is not allowed',
                )
            ],
        )


class ValidateStoryCommitLogEntryModelIdTests(job_test_utils.PipelinedTestBase):
    """Tests for ValidateStoryCommitLogEntryModelId."""

    def _create_commit_log_entry_model(
        self, model_id: str
    ) -> story_models.StoryCommitLogEntryModel:
        """Creates a StoryCommitLogEntryModel with the given ID.

        Args:
            model_id: str. The ID of the model.

        Returns:
            StoryCommitLogEntryModel. The model to validate.
        """
        return story_models.StoryCommitLogEntryModel(
            id=model_id,
            created_on=self.NOW,
            last_updated=self.NOW,
            story_id='abcdefghijkl',
            user_id='user-id',
            commit_type='create',
            post_commit_status='private',
            commit_cmds=[],
        )

    def test_reports_error_for_invalid_id(self) -> None:
        invalid_ids = [
            'story-invalid-1',
            'story-abcdefghijkl-0',
            'story-abcdefghijkl-01',
            'topic-abcdefghijkl-1',
            'story-abcdefghijklm-1',
        ]
        models_with_invalid_ids = [
            self._create_commit_log_entry_model(invalid_id)
            for invalid_id in invalid_ids
        ]

        output = (
            self.pipeline
            | beam.Create(models_with_invalid_ids)
            | beam.ParDo(story_validation.ValidateStoryCommitLogEntryModelId())
        )

        self.assert_pcoll_equal(
            output,
            [
                base_validation_errors.ModelIdRegexError(
                    model,
                    story_validation.STORY_COMMIT_LOG_ENTRY_MODEL_ID_PATTERN,
                )
                for model in models_with_invalid_ids
            ],
        )

    def test_reports_nothing_for_valid_id(self) -> None:
        valid_ids = ['story-abcdefghijkl-1', 'story-A1_b2-C3d4e5-10']
        models_with_valid_ids = [
            self._create_commit_log_entry_model(valid_id)
            for valid_id in valid_ids
        ]

        output = (
            self.pipeline
            | beam.Create(models_with_valid_ids)
            | beam.ParDo(story_validation.ValidateStoryCommitLogEntryModelId())
        )

        self.assert_pcoll_equal(output, [])


class ValidateStoryCommitLogEntryModelTests(job_test_utils.PipelinedTestBase):

    def test_validate_story_model(self) -> None:
        valid_commit_cmd_model = story_models.StoryCommitLogEntryModel(
            id='story_id123',
            created_on=self.YEAR_AGO,
            last_updated=self.NOW,
            story_id='story-id',
            user_id='user-id',
            commit_type='test-type',
            post_commit_status='private',
            commit_cmds=[{'cmd': base_models.VersionedModel.CMD_DELETE_COMMIT}],
        )

        output = (
            self.pipeline
            | beam.Create([valid_commit_cmd_model])
            | beam.ParDo(story_validation.ValidateStoryCommitLogEntryModel())
        )

        self.assert_pcoll_equal(output, [])

    def test_raises_commit_cmd_none_error(self) -> None:
        invalid_commit_cmd_model = story_models.StoryCommitLogEntryModel(
            id='model_id123',
            created_on=self.YEAR_AGO,
            last_updated=self.NOW,
            story_id='story-id',
            user_id='user-id',
            commit_type='test-type',
            post_commit_status='private',
            commit_cmds=[{'cmd': base_models.VersionedModel.CMD_DELETE_COMMIT}],
        )

        output = (
            self.pipeline
            | beam.Create([invalid_commit_cmd_model])
            | beam.ParDo(story_validation.ValidateStoryCommitLogEntryModel())
        )

        self.assert_pcoll_equal(
            output,
            [
                base_validation_errors.CommitCmdsNoneError(
                    invalid_commit_cmd_model
                )
            ],
        )


class ValidateStoryCommitLogEntryModelDomainObjectsInstancesTests(
    job_test_utils.PipelinedTestBase, test_utils.GenericTestBase
):
    """Tests for ValidateStoryCommitLogEntryModelDomainObjectsInstances."""

    def _create_commit_log_entry_model(
        self, model_id: str, story_id: str, version: int
    ) -> story_models.StoryCommitLogEntryModel:
        """Creates a StoryCommitLogEntryModel.

        Args:
            model_id: str. The ID of the model.
            story_id: str. The story ID stored in the model.
            version: int. The version stored in the model.

        Returns:
            StoryCommitLogEntryModel. The model to validate.
        """
        return story_models.StoryCommitLogEntryModel(
            id=model_id,
            created_on=self.YEAR_AGO,
            last_updated=self.NOW,
            story_id=story_id,
            user_id='uid_%s' % ('a' * feconf.USER_ID_RANDOM_PART_LENGTH),
            commit_type=feconf.COMMIT_TYPE_CREATE,
            commit_message='Created new story.',
            commit_cmds=[
                {'cmd': story_domain.CMD_CREATE_NEW, 'title': 'Title'}
            ],
            version=version,
            post_commit_status=constants.ACTIVITY_STATUS_PUBLIC,
            post_commit_community_owned=False,
            post_commit_is_private=False,
        )

    def test_valid_commit_log_entry_passes_validation(self) -> None:
        commit_log_entry_model = self._create_commit_log_entry_model(
            'story-abcdefghijkl-1', 'abcdefghijkl', 1
        )

        output = (
            self.pipeline
            | beam.Create([commit_log_entry_model])
            | beam.ParDo(
                story_validation.ValidateStoryCommitLogEntryModelDomainObjectsInstances()  # pylint: disable=line-too-long
            )
        )

        self.assert_pcoll_equal(output, [])

    def test_invalid_commit_log_entry_reports_error(self) -> None:
        commit_log_entry_model = self._create_commit_log_entry_model(
            'story-invalid-1', 'invalid', 1
        )

        output = (
            self.pipeline
            | beam.Create([commit_log_entry_model])
            | beam.ParDo(
                story_validation.ValidateStoryCommitLogEntryModelDomainObjectsInstances()  # pylint: disable=line-too-long
            )
        )

        self.assert_pcoll_equal(
            output,
            [
                base_validation_errors.ModelDomainObjectValidateError(
                    commit_log_entry_model, 'Invalid story id.'
                )
            ],
        )

    def test_revert_commit_is_reported_as_error(self) -> None:
        commit_log_entry_model = self._create_commit_log_entry_model(
            'story-abcdefghijkl-1', 'abcdefghijkl', 1
        )
        commit_log_entry_model.commit_type = feconf.COMMIT_TYPE_REVERT
        expected_error_message = (
            'Expected commit_type to be one of %s, received revert'
            % story_domain.StoryCommitLogEntry.SUPPORTED_COMMIT_TYPES
        )

        output = (
            self.pipeline
            | beam.Create([commit_log_entry_model])
            | beam.ParDo(
                story_validation.ValidateStoryCommitLogEntryModelDomainObjectsInstances()  # pylint: disable=line-too-long
            )
        )

        self.assert_pcoll_equal(
            output,
            [
                base_validation_errors.ModelDomainObjectValidateError(
                    commit_log_entry_model, expected_error_message
                )
            ],
        )

    def test_entries_created_by_story_commits_pass_validation(self) -> None:
        self.signup('a@example.com', 'A')
        user_id = self.get_user_id_from_email('a@example.com')
        topic_id = topic_fetchers.get_new_topic_id()
        self.save_new_topic(
            topic_id,
            user_id,
            name='Topic',
            description='A new topic',
            canonical_story_ids=[],
            additional_story_ids=[],
            uncategorized_skill_ids=[],
            subtopics=[],
            next_subtopic_id=0,
        )
        story_id = story_services.get_new_story_id()
        self.save_new_story(
            story_id, user_id, topic_id, url_fragment='story-one'
        )
        topic_services.add_canonical_story(user_id, topic_id, story_id)
        changelist = [
            story_domain.StoryChange(
                {
                    'cmd': story_domain.CMD_ADD_STORY_NODE,
                    'node_id': '%s1' % story_domain.NODE_ID_PREFIX,
                    'title': 'Title 1',
                }
            ),
            story_domain.StoryChange(
                {
                    'cmd': story_domain.CMD_UPDATE_STORY_NODE_PROPERTY,
                    'property_name': (
                        story_domain.STORY_NODE_PROPERTY_EXPLORATION_ID
                    ),
                    'node_id': '%s1' % story_domain.NODE_ID_PREFIX,
                    'old_value': None,
                    'new_value': 'exp_1',
                }
            ),
        ]
        story_services.update_story(
            user_id, story_id, changelist, 'Added a node.'
        )
        story_services.delete_story(user_id, story_id)

        commit_log_models = []
        for version in (1, 2, 3):
            commit_log_entry_model = (
                story_models.StoryCommitLogEntryModel.get_commit(
                    story_id, version
                )
            )
            assert commit_log_entry_model is not None
            commit_log_models.append(commit_log_entry_model)

        output = (
            self.pipeline
            | beam.Create(commit_log_models)
            | beam.ParDo(
                story_validation.ValidateStoryCommitLogEntryModelDomainObjectsInstances()  # pylint: disable=line-too-long
            )
        )

        self.assert_pcoll_equal(output, [])
