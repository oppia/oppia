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
"""Tests for improvements model validation jobs."""

from __future__ import annotations

import datetime

from core.constants import constants
from core.jobs import job_test_utils
from core.jobs.batch_jobs.datastore_audit import improvements_jobs
from core.jobs.types import (
    base_validation_errors,
    improvements_validation_errors,
    model_property,
)
from core.platform import models

from typing import Optional, Type

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import exp_models, improvements_models, user_models

(exp_models, improvements_models, user_models) = models.Registry.import_models(
    [
        models.Names.EXPLORATION,
        models.Names.IMPROVEMENTS,
        models.Names.USER,
    ]
)

EXP_ID = 'exp_id'
RESOLVER_ID = 'uid_%s' % ('a' * 32)
PSEUDONYMOUS_ID = 'pid_%s' % ('b' * 32)


class ExplorationStatsTaskEntryModelValidationJobTests(
    job_test_utils.JobTestBase
):
    """Tests ExplorationStatsTaskEntryModelValidationJob."""

    JOB_CLASS: Type[
        improvements_jobs.ExplorationStatsTaskEntryModelValidationJob
    ] = improvements_jobs.ExplorationStatsTaskEntryModelValidationJob

    def create_exploration_model(
        self, version: int = 3
    ) -> exp_models.ExplorationModel:
        """Creates an exploration model for a job test.

        Args:
            version: int. The version of the exploration.

        Returns:
            ExplorationModel. The new model.
        """
        return self.create_model(
            exp_models.ExplorationModel,
            id=EXP_ID,
            title='Test Exploration',
            category='Test',
            objective='Test objective',
            language_code='en',
            init_state_name='Introduction',
            states={'Introduction': {}},
            states_schema_version=1,
            next_content_id_index=0,
            version=version,
        )

    def create_task_entry_model(
        self,
        entity_version: int = 1,
        status: str = constants.TASK_STATUS_OPEN,
        resolver_id: Optional[str] = None,
        target_id: str = 'Introduction',
    ) -> improvements_models.ExplorationStatsTaskEntryModel:
        """Creates a task entry model for a job test.

        Args:
            entity_version: int. The exploration version the task refers to.
            status: str. The status of the task.
            resolver_id: str|None. The user who resolved the task.
            target_id: str. The state name the task refers to.

        Returns:
            ExplorationStatsTaskEntryModel. The new model.
        """
        task_type = constants.TASK_TYPE_HIGH_BOUNCE_RATE
        model_class = improvements_models.ExplorationStatsTaskEntryModel
        return self.create_model(
            model_class,
            id=model_class.generate_task_id(
                constants.TASK_ENTITY_TYPE_EXPLORATION,
                EXP_ID,
                entity_version,
                task_type,
                constants.TASK_TARGET_TYPE_STATE,
                target_id,
            ),
            composite_entity_id=model_class.generate_composite_entity_id(
                constants.TASK_ENTITY_TYPE_EXPLORATION,
                EXP_ID,
                entity_version,
            ),
            entity_type=constants.TASK_ENTITY_TYPE_EXPLORATION,
            entity_id=EXP_ID,
            entity_version=entity_version,
            task_type=task_type,
            target_type=constants.TASK_TARGET_TYPE_STATE,
            target_id=target_id,
            issue_description='Issue description.',
            status=status,
            resolver_id=resolver_id,
            resolved_on=(
                self.NOW if status == constants.TASK_STATUS_RESOLVED else None
            ),
        )

    def create_user_settings_model(self) -> user_models.UserSettingsModel:
        """Creates a user settings model for the resolver.

        Returns:
            UserSettingsModel. The new model.
        """
        return self.create_model(
            user_models.UserSettingsModel,
            id=RESOLVER_ID,
            email='resolver@example.com',
        )

    def test_valid_open_task_produces_no_errors(self) -> None:
        self.put_multi(
            [self.create_exploration_model(), self.create_task_entry_model()]
        )

        self.assert_job_output_is([])

    def test_valid_resolved_task_produces_no_errors(self) -> None:
        self.put_multi(
            [
                self.create_exploration_model(),
                self.create_user_settings_model(),
                self.create_task_entry_model(
                    status=constants.TASK_STATUS_RESOLVED,
                    resolver_id=RESOLVER_ID,
                ),
            ]
        )

        self.assert_job_output_is([])

    def test_task_with_current_exploration_version_produces_no_errors(
        self,
    ) -> None:
        self.put_multi(
            [
                self.create_exploration_model(version=3),
                self.create_task_entry_model(entity_version=3),
            ]
        )

        self.assert_job_output_is([])

    def test_missing_exploration_produces_relationship_error(self) -> None:
        model = self.create_task_entry_model()
        self.put_multi([model])
        expected_error = base_validation_errors.ModelRelationshipError(
            id_property=model_property.ModelProperty(
                improvements_models.ExplorationStatsTaskEntryModel,
                improvements_models.ExplorationStatsTaskEntryModel.entity_id,
            ),
            model=model,
            target_kind='ExplorationModel',
            target_id=EXP_ID,
        )

        self.assert_job_output_is(
            [{'ModelRelationshipError': [expected_error.stderr]}]
        )

    def test_entity_version_newer_than_exploration_produces_error(
        self,
    ) -> None:
        model = self.create_task_entry_model(entity_version=4)
        self.put_multi([self.create_exploration_model(version=3), model])
        expected_error = (
            improvements_validation_errors.EntityVersionTooHighError(model, 3)
        )

        self.assert_job_output_is(
            [{'EntityVersionTooHighError': [expected_error.stderr]}]
        )

    def test_missing_resolver_produces_relationship_error(self) -> None:
        model = self.create_task_entry_model(
            status=constants.TASK_STATUS_RESOLVED, resolver_id=RESOLVER_ID
        )
        self.put_multi([self.create_exploration_model(), model])
        expected_error = base_validation_errors.ModelRelationshipError(
            id_property=model_property.ModelProperty(
                improvements_models.ExplorationStatsTaskEntryModel,
                improvements_models.ExplorationStatsTaskEntryModel.resolver_id,
            ),
            model=model,
            target_kind='UserSettingsModel',
            target_id=RESOLVER_ID,
        )

        self.assert_job_output_is(
            [{'ModelRelationshipError': [expected_error.stderr]}]
        )

    def test_pseudonymous_resolver_produces_no_errors(self) -> None:
        self.put_multi(
            [
                self.create_exploration_model(),
                self.create_task_entry_model(
                    status=constants.TASK_STATUS_RESOLVED,
                    resolver_id=PSEUDONYMOUS_ID,
                ),
            ]
        )

        self.assert_job_output_is([])

    def test_invalid_domain_object_produces_error(self) -> None:
        model = self.create_task_entry_model(target_id='')
        self.put_multi([self.create_exploration_model(), model])
        expected_error = base_validation_errors.ModelDomainObjectValidateError(
            model, 'Expected target_id to be non-empty.'
        )

        self.assert_job_output_is(
            [{'ModelDomainObjectValidateError': [expected_error.stderr]}]
        )

    def test_inconsistent_timestamps_produces_error(self) -> None:
        now = datetime.datetime.now()
        model = self.create_task_entry_model()
        model.created_on = now + datetime.timedelta(days=1)
        model.last_updated = now
        self.put_multi([self.create_exploration_model(), model])

        self.assert_job_output_is(
            [
                {
                    'InconsistentTimestampsError': [
                        base_validation_errors.InconsistentTimestampsError(
                            model
                        ).stderr
                    ]
                }
            ]
        )
