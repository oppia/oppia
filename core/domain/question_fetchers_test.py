# coding: utf-8
#
# Copyright 2018 The Oppia Authors. All Rights Reserved.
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

"""Tests for methods defined in question fetchers.."""

from __future__ import annotations

from core import feconf
from core.domain import (
    question_domain,
    question_fetchers,
    question_services,
    skill_services,
    translation_domain,
    user_services,
)
from core.platform import models
from core.tests import test_utils

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import question_models

(question_models,) = models.Registry.import_models([models.Names.QUESTION])


class QuestionFetchersUnitTests(test_utils.GenericTestBase):
    """Tests for question fetchers."""

    def setUp(self) -> None:
        super().setUp()
        self.signup(self.EDITOR_EMAIL, self.EDITOR_USERNAME)
        self.signup(self.CURRICULUM_ADMIN_EMAIL, self.CURRICULUM_ADMIN_USERNAME)

        self.admin_id = self.get_user_id_from_email(self.CURRICULUM_ADMIN_EMAIL)
        self.editor_id = self.get_user_id_from_email(self.EDITOR_EMAIL)

        self.set_curriculum_admins([self.CURRICULUM_ADMIN_USERNAME])

        self.admin = user_services.get_user_actions_info(self.admin_id)
        self.editor = user_services.get_user_actions_info(self.editor_id)

        self.save_new_skill(
            'skill_1', self.admin_id, description='Skill Description 1'
        )
        self.save_new_skill(
            'skill_2', self.admin_id, description='Skill Description 2'
        )

        self.question_id = question_services.get_new_question_id()
        self.content_id_generator = translation_domain.ContentIdGenerator()
        self.question = self.save_new_question(
            self.question_id,
            self.editor_id,
            self._create_valid_question_data('ABC', self.content_id_generator),
            ['skill_1'],
            self.content_id_generator.next_content_id_index,
        )

    def test_get_questions_and_skill_descriptions_by_skill_ids(self) -> None:
        question_services.create_new_question_skill_link(
            self.editor_id, self.question_id, 'skill_1', 0.3
        )

        questions, _ = (
            question_fetchers.get_questions_and_skill_descriptions_by_skill_ids(
                2, ['skill_1'], 0
            )
        )

        # Ruling out the possibility of None for mypy type checking.
        assert questions[0] is not None
        self.assertEqual(len(questions), 1)
        self.assertEqual(questions[0].to_dict(), self.question.to_dict())

    def test_get_no_questions_with_no_skill_ids(self) -> None:
        questions, _ = (
            question_fetchers.get_questions_and_skill_descriptions_by_skill_ids(
                1, [], 0
            )
        )
        self.assertEqual(len(questions), 0)

    def test_get_questions_with_multi_skill_ids(self) -> None:
        question_id_1 = question_services.get_new_question_id()
        content_id_generator = translation_domain.ContentIdGenerator()
        question_1 = self.save_new_question(
            question_id_1,
            self.editor_id,
            self._create_valid_question_data('ABC', content_id_generator),
            ['skill_1', 'skill_2'],
            content_id_generator.next_content_id_index,
        )
        question_services.create_new_question_skill_link(
            self.editor_id, question_id_1, 'skill_1', 0.3
        )
        question_services.create_new_question_skill_link(
            self.editor_id, question_id_1, 'skill_2', 0.5
        )

        questions, _ = (
            question_fetchers.get_questions_and_skill_descriptions_by_skill_ids(
                2, ['skill_1', 'skill_2'], 0
            )
        )

        # Ruling out the possibility of None for mypy type checking.
        assert questions[0] is not None
        self.assertEqual(len(questions), 1)
        self.assertEqual(questions[0].to_dict(), question_1.to_dict())

    def test_get_questions_by_ids(self) -> None:
        question_id_2 = question_services.get_new_question_id()
        content_id_generator = translation_domain.ContentIdGenerator()
        self.save_new_question(
            question_id_2,
            self.editor_id,
            self._create_valid_question_data('DEF', content_id_generator),
            ['skill_1'],
            content_id_generator.next_content_id_index,
        )
        questions = question_fetchers.get_questions_by_ids(
            [self.question_id, 'invalid_question_id', question_id_2]
        )
        self.assertEqual(len(questions), 3)
        # Ruling out the possibility of None for mypy type checking.
        assert questions[0] is not None
        self.assertEqual(questions[0].id, self.question_id)
        self.assertIsNone(questions[1])
        # Ruling out the possibility of None for mypy type checking.
        assert questions[2] is not None
        self.assertEqual(questions[2].id, question_id_2)

    def test_cannot_get_question_from_model_with_invalid_schema_version(
        self,
    ) -> None:
        # Delete all question models.
        all_question_models = question_models.QuestionModel.get_all()
        question_models.QuestionModel.delete_multi(
            [question_model.id for question_model in all_question_models],
            feconf.SYSTEM_COMMITTER_ID,
            '',
            force_deletion=True,
        )

        all_question_models = question_models.QuestionModel.get_all()
        self.assertEqual(all_question_models.count(), 0)

        question_id = question_services.get_new_question_id()
        content_id_generator = translation_domain.ContentIdGenerator()
        question_model = question_models.QuestionModel(
            id=question_id,
            question_state_data=(
                self._create_valid_question_data(
                    'ABC', content_id_generator
                ).to_dict()
            ),
            language_code='en',
            version=0,
            next_content_id_index=content_id_generator.next_content_id_index,
            question_state_data_schema_version=0,
        )

        question_model.commit(
            self.editor_id,
            'question model created',
            [{'cmd': question_domain.CMD_CREATE_NEW}],
        )

        fetched_question_models = question_models.QuestionModel.get(question_id)

        with self.assertRaisesRegex(
            Exception,
            'Sorry, we can only process v25-v%d state schemas at present.'
            % feconf.CURRENT_STATE_SCHEMA_VERSION,
        ):
            question_fetchers.get_question_from_model(fetched_question_models)

    def test_get_question_from_model_with_current_valid_schema_version(
        self,
    ) -> None:
        # Delete all question models.
        all_question_models = question_models.QuestionModel.get_all()
        question_models.QuestionModel.delete_multi(
            [question_model.id for question_model in all_question_models],
            feconf.SYSTEM_COMMITTER_ID,
            '',
            force_deletion=True,
        )

        all_question_models = question_models.QuestionModel.get_all()
        self.assertEqual(all_question_models.count(), 0)

        question_id = question_services.get_new_question_id()
        content_id_generator = translation_domain.ContentIdGenerator()
        question_model = question_models.QuestionModel(
            id=question_id,
            question_state_data=(
                self._create_valid_question_data(
                    'ABC', content_id_generator
                ).to_dict()
            ),
            language_code='en',
            version=0,
            next_content_id_index=content_id_generator.next_content_id_index,
            question_state_data_schema_version=(
                feconf.CURRENT_STATE_SCHEMA_VERSION
            ),
        )

        question_model.commit(
            self.editor_id,
            'question model created',
            [{'cmd': question_domain.CMD_CREATE_NEW}],
        )

        fetched_question_models = question_models.QuestionModel.get(question_id)
        updated_question_model = question_fetchers.get_question_from_model(
            fetched_question_models
        )
        self.assertEqual(
            updated_question_model.question_state_data_schema_version,
            feconf.CURRENT_STATE_SCHEMA_VERSION,
        )

    def test_get_questions_by_ids_with_latest_schema_version(self) -> None:
        question_id = question_services.get_new_question_id()
        self.save_new_question_with_state_data_schema_v27(
            question_id, self.editor_id, []
        )

        question = question_fetchers.get_questions_by_ids([question_id])[0]

        assert question is not None
        self.assertEqual(
            question.question_state_data_schema_version,
            feconf.CURRENT_STATE_SCHEMA_VERSION,
        )

    def test_get_all_questions_returns_correct_questions(self) -> None:
        # Create a skill and two questions linked to that skill.
        skill_id = skill_services.get_new_skill_id()

        question_id1 = question_services.get_new_question_id()
        question_id2 = question_services.get_new_question_id()
        content_id_generator = translation_domain.ContentIdGenerator()

        self.save_new_question(
            question_id1,
            self.editor_id,
            self._create_valid_question_data(
                'Question 1', content_id_generator
            ),
            [skill_id],
            content_id_generator.next_content_id_index,
        )
        self.save_new_question(
            question_id2,
            self.editor_id,
            self._create_valid_question_data(
                'Question 2', content_id_generator
            ),
            [skill_id],
            content_id_generator.next_content_id_index,
        )
        # Link each question to the skill.
        question_services.create_new_question_skill_link(
            self.editor_id, question_id1, skill_id, 0.3
        )
        question_services.create_new_question_skill_link(
            self.editor_id, question_id2, skill_id, 0.3
        )

        # Fetch all questions.
        questions = question_fetchers.get_all_questions(
            offset=0, question_count=10
        )
        returned_question_ids = [q.id for q in questions if q is not None]
        self.assertIn(question_id1, returned_question_ids)
        self.assertIn(question_id2, returned_question_ids)

    def test_get_all_questions_pagination(self) -> None:
        # Create a skill and three questions linked to that skill.
        skill_id = skill_services.get_new_skill_id()
        question_ids = []
        content_id_generator = translation_domain.ContentIdGenerator()

        for i in range(2):
            qid = question_services.get_new_question_id()
            question_ids.append(qid)
            self.save_new_question(
                qid,
                self.editor_id,
                self._create_valid_question_data(
                    f'Question {i + 1}', content_id_generator
                ),
                [skill_id],
                content_id_generator.next_content_id_index,
            )
            question_services.create_new_question_skill_link(
                self.editor_id, qid, skill_id, 0.3
            )

        # Use an offset of 1 and fetch only 1 question.
        questions = question_fetchers.get_all_questions(
            offset=1, question_count=1
        )
        self.assertEqual(len(questions), 1)
        # The returned question should be the first one created.
        self.assertEqual(questions[0].id, question_ids[0])

    def test_get_all_questions_empty_when_offset_too_high(self) -> None:
        # Create a skill and a single question.
        skill_id = skill_services.get_new_skill_id()
        question_id = question_services.get_new_question_id()
        content_id_generator = translation_domain.ContentIdGenerator()
        self.save_new_question(
            question_id,
            self.editor_id,
            self._create_valid_question_data(
                'Single Question', content_id_generator
            ),
            [skill_id],
            content_id_generator.next_content_id_index,
        )
        question_services.create_new_question_skill_link(
            self.editor_id, question_id, skill_id, 0.3
        )

        # Use an offset greater than the number of questions available.
        questions = question_fetchers.get_all_questions(
            offset=100, question_count=10
        )
        self.assertEqual(questions, [])

    def test_get_all_questions_respects_question_count_limit(self) -> None:
        # Create a skill and three questions linked to that skill.
        skill_id = skill_services.get_new_skill_id()
        question_ids = []
        content_id_generator = translation_domain.ContentIdGenerator()

        for i in range(2):
            qid = question_services.get_new_question_id()
            question_ids.append(qid)
            self.save_new_question(
                qid,
                self.editor_id,
                self._create_valid_question_data(
                    f'Question {i + 1}', content_id_generator
                ),
                [skill_id],
                content_id_generator.next_content_id_index,
            )
            question_services.create_new_question_skill_link(
                self.editor_id, qid, skill_id, 0.3
            )

        # Fetch only 2 questions even though more exist.
        questions = question_fetchers.get_all_questions(
            offset=0, question_count=2
        )
        self.assertEqual(len(questions), 2)

    def test_get_all_questions_with_zero_count_returns_empty(self) -> None:
        skill_id = skill_services.get_new_skill_id()
        question_id = question_services.get_new_question_id()
        content_id_generator = translation_domain.ContentIdGenerator()

        self.save_new_question(
            question_id,
            self.editor_id,
            self._create_valid_question_data('Question', content_id_generator),
            [skill_id],
            content_id_generator.next_content_id_index,
        )
        question_services.create_new_question_skill_link(
            self.editor_id, question_id, skill_id, 0.3
        )

        questions = question_fetchers.get_all_questions(
            offset=0, question_count=0
        )
        self.assertEqual(questions, [])

    def test_get_question_snapshot_metadata_from_model_after_creation(
        self,
    ) -> None:
        model = question_models.QuestionSnapshotMetadataModel.get(
            '%s-1' % self.question_id
        )

        snapshot_metadata = (
            question_fetchers.get_question_snapshot_metadata_from_model(model)
        )

        self.assertEqual(
            snapshot_metadata.to_dict(),
            {
                'question_id': self.question_id,
                'version': 1,
                'committer_id': self.editor_id,
                'commit_type': feconf.COMMIT_TYPE_CREATE,
                'commit_message': 'New question created',
                'commit_cmds': [{'cmd': question_domain.CMD_CREATE_NEW}],
                'commit_cmds_user_ids': [],
                'content_user_ids': [],
                'created_on': model.created_on,
                'last_updated': model.last_updated,
                'deleted': False,
            },
        )
        snapshot_metadata.validate()

    def test_get_question_snapshot_metadata_from_model_after_edit(self) -> None:
        change_dict = {
            'cmd': question_domain.CMD_UPDATE_QUESTION_PROPERTY,
            'property_name': question_domain.QUESTION_PROPERTY_LANGUAGE_CODE,
            'new_value': 'bn',
            'old_value': 'en',
        }
        question_services.update_question(
            self.editor_id,
            self.question_id,
            [question_domain.QuestionChange(change_dict)],
            'Updated language code',
        )

        snapshot_metadata = (
            question_fetchers.get_question_snapshot_metadata_from_model(
                question_models.QuestionSnapshotMetadataModel.get(
                    '%s-2' % self.question_id
                )
            )
        )

        self.assertEqual(snapshot_metadata.question_id, self.question_id)
        self.assertEqual(snapshot_metadata.version, 2)
        self.assertEqual(snapshot_metadata.commit_type, feconf.COMMIT_TYPE_EDIT)
        self.assertEqual(
            snapshot_metadata.commit_message, 'Updated language code'
        )
        self.assertEqual(snapshot_metadata.commit_cmds, [change_dict])
        snapshot_metadata.validate()

    def test_get_question_snapshot_metadata_from_model_after_revert(
        self,
    ) -> None:
        question_services.update_question(
            self.editor_id,
            self.question_id,
            [
                question_domain.QuestionChange(
                    {
                        'cmd': question_domain.CMD_UPDATE_QUESTION_PROPERTY,
                        'property_name': (
                            question_domain.QUESTION_PROPERTY_LANGUAGE_CODE
                        ),
                        'new_value': 'bn',
                        'old_value': 'en',
                    }
                )
            ],
            'Updated language code',
        )
        question_models.QuestionModel.revert(
            question_models.QuestionModel.get(self.question_id),
            self.editor_id,
            'Reverted to version 1',
            1,
        )

        snapshot_metadata = (
            question_fetchers.get_question_snapshot_metadata_from_model(
                question_models.QuestionSnapshotMetadataModel.get(
                    '%s-3' % self.question_id
                )
            )
        )

        self.assertEqual(snapshot_metadata.version, 3)
        self.assertEqual(
            snapshot_metadata.commit_type, feconf.COMMIT_TYPE_REVERT
        )
        self.assertEqual(
            snapshot_metadata.commit_cmds,
            [{'cmd': feconf.CMD_REVERT_COMMIT, 'version_number': 1}],
        )
        snapshot_metadata.validate()

    def test_get_question_snapshot_metadata_from_model_after_deletion(
        self,
    ) -> None:
        question_services.delete_question(self.editor_id, self.question_id)

        snapshot_metadata = (
            question_fetchers.get_question_snapshot_metadata_from_model(
                question_models.QuestionSnapshotMetadataModel.get(
                    '%s-2' % self.question_id
                )
            )
        )

        self.assertEqual(snapshot_metadata.version, 2)
        self.assertEqual(
            snapshot_metadata.commit_type, feconf.COMMIT_TYPE_DELETE
        )
        self.assertEqual(
            snapshot_metadata.commit_message,
            feconf.COMMIT_MESSAGE_QUESTION_DELETED,
        )
        self.assertEqual(
            snapshot_metadata.commit_cmds, [{'cmd': feconf.CMD_DELETE_COMMIT}]
        )
        snapshot_metadata.validate()
