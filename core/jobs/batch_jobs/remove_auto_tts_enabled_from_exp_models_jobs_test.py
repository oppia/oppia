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

"""Tests for remove_auto_tts_enabled_from_exp_models_jobs."""

from __future__ import annotations

from core.jobs import job_test_utils
from core.jobs.batch_jobs import remove_auto_tts_enabled_from_exp_models_jobs
from core.jobs.types import job_run_result
from core.platform import models

from typing import Type

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import exp_models

(exp_models,) = models.Registry.import_models([models.Names.EXPLORATION])


class RemoveAutoTtsEnabledFieldJobTestsBase(job_test_utils.JobTestBase):
    """Base class for remove_auto_tts_enabled_from_exp_models_jobs tests."""

    def save_exp_model_with_auto_tts(
        self,
        exp_id: str,
        auto_tts_enabled: bool = True,
        deleted: bool = False,
    ) -> None:
        """Saves an ExplorationModel with auto_tts_enabled set."""
        exp_model = self.create_model(
            exp_models.ExplorationModel,
            id=exp_id,
            title=f'title {exp_id}',
            category='category',
            objective='objective',
            language_code='en',
            tags=[],
            blurb='blurb',
            author_notes='author notes',
            states_schema_version=48,
            init_state_name='Introduction',
            states={'Introduction': {'content': {'html': '<p>Hi</p>'}}},
            param_specs={},
            param_changes=[],
            auto_tts_enabled=auto_tts_enabled,
            correctness_feedback_enabled=False,
            edits_allowed=True,
            deleted=deleted,
        )
        self.put_multi([exp_model])

    def save_exp_model_without_auto_tts(self, exp_id: str) -> None:
        """Saves an ExplorationModel without auto_tts_enabled."""
        exp_props = (
            exp_models.ExplorationModel._properties  # pylint: disable=protected-access
        )
        legacy_exp_properties = dict(exp_props)
        if 'auto_tts_enabled' in legacy_exp_properties:
            del legacy_exp_properties['auto_tts_enabled']

        with self.swap(
            exp_models.ExplorationModel,
            '_properties',
            legacy_exp_properties,
        ):
            exp_model = self.create_model(
                exp_models.ExplorationModel,
                id=exp_id,
                title=f'title {exp_id}',
                category='category',
                objective='objective',
                language_code='en',
                tags=[],
                blurb='blurb',
                author_notes='author notes',
                states_schema_version=48,
                init_state_name='Introduction',
                states={},
                param_specs={},
                param_changes=[],
                correctness_feedback_enabled=False,
                edits_allowed=True,
            )
            self.put_multi([exp_model])

    def save_snapshot_model_with_auto_tts(
        self, snapshot_id: str, deleted: bool = False
    ) -> None:
        """Saves an ExplorationSnapshotContentModel with auto_tts_enabled."""
        snapshot_model = self.create_model(
            exp_models.ExplorationSnapshotContentModel,
            id=snapshot_id,
            content={'auto_tts_enabled': True, 'title': f'title {snapshot_id}'},
            deleted=deleted,
        )
        self.put_multi([snapshot_model])

    def save_snapshot_model_without_auto_tts(self, snapshot_id: str) -> None:
        """Saves an ExplorationSnapshotContentModel without the field."""
        snapshot_model = self.create_model(
            exp_models.ExplorationSnapshotContentModel,
            id=snapshot_id,
            content={'title': f'title {snapshot_id}'},
        )
        self.put_multi([snapshot_model])


class RemoveAutoTtsEnabledFieldJobTests(RemoveAutoTtsEnabledFieldJobTestsBase):
    """Tests for RemoveAutoTtsEnabledFieldJob."""

    JOB_CLASS: Type[
        remove_auto_tts_enabled_from_exp_models_jobs.RemoveAutoTtsEnabledFieldJob
    ] = (
        remove_auto_tts_enabled_from_exp_models_jobs.RemoveAutoTtsEnabledFieldJob
    )

    def test_empty_storage(self) -> None:
        self.assert_job_output_is_empty()

    def test_skips_models_without_auto_tts_enabled(self) -> None:
        self.save_exp_model_without_auto_tts('exp_4')
        self.save_snapshot_model_without_auto_tts('exp_4-1')

        self.assert_job_output_is_empty()

        exp_4_model = exp_models.ExplorationModel.get('exp_4')
        self.assertNotIn(
            'auto_tts_enabled',
            exp_4_model._values,  # pylint: disable=protected-access
        )

        snapshot_4_model = exp_models.ExplorationSnapshotContentModel.get(
            'exp_4-1'
        )
        self.assertNotIn('auto_tts_enabled', snapshot_4_model.content)

    def test_job_removes_auto_tts_enabled_field(self) -> None:
        self.save_exp_model_with_auto_tts('exp_1', auto_tts_enabled=True)
        self.save_exp_model_with_auto_tts('exp_2', auto_tts_enabled=False)
        self.save_exp_model_with_auto_tts(
            'exp_3', auto_tts_enabled=True, deleted=True
        )
        self.save_exp_model_without_auto_tts('exp_4')
        self.save_snapshot_model_with_auto_tts('exp_1-1')
        self.save_snapshot_model_with_auto_tts('exp_2-1')
        self.save_snapshot_model_with_auto_tts('exp_3-1', deleted=True)
        self.save_snapshot_model_without_auto_tts('exp_4-1')

        self.assert_job_output_is(
            [
                job_run_result.JobRunResult(
                    stdout='UPDATED EXPLORATION MODELS SUCCESS: 3'
                ),
                job_run_result.JobRunResult(
                    stdout='UPDATED SNAPSHOT MODELS SUCCESS: 3'
                ),
            ]
        )

        # Ensure class-level ExplorationModel._properties was not mutated.
        self.assertIn(
            'auto_tts_enabled',
            exp_models.ExplorationModel._properties,  # pylint: disable=protected-access
        )

        for exp_id in ('exp_1', 'exp_2', 'exp_3', 'exp_4'):
            exp_model = exp_models.ExplorationModel.get_by_id(exp_id)
            assert exp_model is not None
            self.assertNotIn(
                'auto_tts_enabled',
                exp_model._values,  # pylint: disable=protected-access
            )
            self.assertEqual(exp_model.title, f'title {exp_id}')

        exp_1_model = exp_models.ExplorationModel.get('exp_1')
        self.assertEqual(
            exp_1_model.states,
            {'Introduction': {'content': {'html': '<p>Hi</p>'}}},
        )
        exp_3_model = exp_models.ExplorationModel.get_by_id('exp_3')
        assert exp_3_model is not None
        self.assertTrue(exp_3_model.deleted)

        for snapshot_id in ('exp_1-1', 'exp_2-1', 'exp_3-1', 'exp_4-1'):
            snapshot_model = (
                exp_models.ExplorationSnapshotContentModel.get_by_id(
                    snapshot_id
                )
            )
            assert snapshot_model is not None
            self.assertNotIn('auto_tts_enabled', snapshot_model.content)
            self.assertEqual(
                snapshot_model.content['title'], f'title {snapshot_id}'
            )


class AuditRemoveAutoTtsEnabledFieldJobTests(
    RemoveAutoTtsEnabledFieldJobTestsBase
):
    """Tests for AuditRemoveAutoTtsEnabledFieldJob."""

    JOB_CLASS: Type[
        remove_auto_tts_enabled_from_exp_models_jobs.AuditRemoveAutoTtsEnabledFieldJob
    ] = (
        remove_auto_tts_enabled_from_exp_models_jobs.AuditRemoveAutoTtsEnabledFieldJob
    )

    def test_empty_storage(self) -> None:
        self.assert_job_output_is_empty()

    def test_skips_models_without_auto_tts_enabled(self) -> None:
        self.save_exp_model_without_auto_tts('exp_4')
        self.save_snapshot_model_without_auto_tts('exp_4-1')

        self.assert_job_output_is_empty()

        exp_4_model = exp_models.ExplorationModel.get('exp_4')
        self.assertNotIn(
            'auto_tts_enabled',
            exp_4_model._values,  # pylint: disable=protected-access
        )

        snapshot_4_model = exp_models.ExplorationSnapshotContentModel.get(
            'exp_4-1'
        )
        self.assertNotIn('auto_tts_enabled', snapshot_4_model.content)

    def test_audits_models_without_modifying_datastore(self) -> None:
        self.save_exp_model_with_auto_tts('exp_1', auto_tts_enabled=True)
        self.save_exp_model_with_auto_tts('exp_2', auto_tts_enabled=False)
        self.save_exp_model_with_auto_tts(
            'exp_3', auto_tts_enabled=True, deleted=True
        )
        self.save_exp_model_without_auto_tts('exp_4')
        self.save_snapshot_model_with_auto_tts('exp_1-1')
        self.save_snapshot_model_with_auto_tts('exp_2-1')
        self.save_snapshot_model_with_auto_tts('exp_3-1', deleted=True)
        self.save_snapshot_model_without_auto_tts('exp_4-1')

        self.assert_job_output_is(
            [
                job_run_result.JobRunResult(
                    stdout='WOULD UPDATE EXPLORATION MODELS SUCCESS: 3'
                ),
                job_run_result.JobRunResult(
                    stdout='WOULD UPDATE SNAPSHOT MODELS SUCCESS: 3'
                ),
            ]
        )

        for exp_id in ('exp_1', 'exp_2', 'exp_3'):
            exp_model = exp_models.ExplorationModel.get_by_id(exp_id)
            assert exp_model is not None
            self.assertIn(
                'auto_tts_enabled',
                exp_model._values,  # pylint: disable=protected-access
            )

        exp_4_model = exp_models.ExplorationModel.get('exp_4')
        self.assertNotIn(
            'auto_tts_enabled',
            exp_4_model._values,  # pylint: disable=protected-access
        )

        for snapshot_id in ('exp_1-1', 'exp_2-1', 'exp_3-1'):
            snapshot_model = (
                exp_models.ExplorationSnapshotContentModel.get_by_id(
                    snapshot_id
                )
            )
            assert snapshot_model is not None
            self.assertIn('auto_tts_enabled', snapshot_model.content)

        snapshot_4_model = exp_models.ExplorationSnapshotContentModel.get(
            'exp_4-1'
        )
        self.assertNotIn('auto_tts_enabled', snapshot_4_model.content)
