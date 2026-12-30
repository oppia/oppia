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

"""Tests for statistics model validation jobs."""

from __future__ import annotations

import datetime

from core import feconf
from core.domain import stats_domain
from core.jobs import job_test_utils
from core.jobs.batch_jobs.datastore_audit import statistics_jobs
from core.jobs.types import (
    base_validation_errors,
    model_property,
    statistics_validation_errors,
)
from core.platform import models
from core.tests import test_utils

from typing import Dict, List, Optional, Type

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import exp_models, stats_models

(exp_models, stats_models) = models.Registry.import_models(
    [models.Names.EXPLORATION, models.Names.STATISTICS]
)

EXP_ID = 'exp_id'
INIT_STATE_NAME = feconf.DEFAULT_INIT_STATE_NAME
END_STATE_NAME = test_utils.GenericTestBase.DEFAULT_END_STATE_NAME


class ExplorationStatsModelValidationJobTests(job_test_utils.JobTestBase):
    """Tests ExplorationStatsModelValidationJob."""

    JOB_CLASS: Type[statistics_jobs.ExplorationStatsModelValidationJob] = (
        statistics_jobs.ExplorationStatsModelValidationJob
    )

    def create_exploration_model(
        self, version: int = 3
    ) -> exp_models.ExplorationModel:
        """Creates an exploration model for a job test.

        Args:
            version: int. The current version of the exploration.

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
            init_state_name=INIT_STATE_NAME,
            states={INIT_STATE_NAME: {}, END_STATE_NAME: {}},
            states_schema_version=1,
            next_content_id_index=0,
            version=version,
        )

    def create_stats_model(
        self,
        exp_version: int = 3,
        state_names: Optional[List[str]] = None,
        model_id: Optional[str] = None,
        num_starts_v2: int = 0,
        state_stats: Optional[Dict[str, int]] = None,
    ) -> stats_models.ExplorationStatsModel:
        """Creates an exploration stats model for a job test.

        Args:
            exp_version: int. The exploration version the stats are for.
            state_names: list(str)|None. The states in state_stats_mapping.
            model_id: str|None. The model ID. Defaults to the expected ID.
            num_starts_v2: int. The num_starts_v2 counter.
            state_stats: dict|None. The stats dict used for every state.

        Returns:
            ExplorationStatsModel. The new model.
        """
        if state_names is None:
            state_names = [INIT_STATE_NAME, END_STATE_NAME]
        if state_stats is None:
            state_stats = stats_domain.StateStats.create_default().to_dict()
        return self.create_model(
            stats_models.ExplorationStatsModel,
            id=model_id
            or stats_models.ExplorationStatsModel.get_entity_id(
                EXP_ID, exp_version
            ),
            exp_id=EXP_ID,
            exp_version=exp_version,
            num_starts_v1=0,
            num_starts_v2=num_starts_v2,
            num_actual_starts_v1=0,
            num_actual_starts_v2=0,
            num_completions_v1=0,
            num_completions_v2=0,
            state_stats_mapping={
                state_name: state_stats for state_name in state_names
            },
        )

    def test_valid_stats_for_current_version_produce_no_errors(self) -> None:
        self.put_multi(
            [self.create_exploration_model(), self.create_stats_model()]
        )

        self.assert_job_output_is([])

    def test_stats_for_older_version_produce_no_errors(self) -> None:
        self.put_multi(
            [
                self.create_exploration_model(version=3),
                self.create_stats_model(exp_version=2),
            ]
        )

        self.assert_job_output_is([])

    def test_unknown_states_on_older_version_are_not_reported(self) -> None:
        self.put_multi(
            [
                self.create_exploration_model(version=3),
                self.create_stats_model(
                    exp_version=2, state_names=[INIT_STATE_NAME, 'Old state']
                ),
            ]
        )

        self.assert_job_output_is([])

    def test_unknown_states_on_current_version_are_reported_as_info(
        self,
    ) -> None:
        model = self.create_stats_model(
            state_names=[INIT_STATE_NAME, 'Removed', 'Also removed']
        )
        self.put_multi([self.create_exploration_model(), model])
        expected_info = (
            statistics_validation_errors.StateNamesNotInExplorationInfo(
                model, ['Removed', 'Also removed']
            )
        )

        self.assert_job_output_is(
            [{'StateNamesNotInExplorationInfo': [expected_info.stderr]}]
        )

    def test_missing_exploration_produces_relationship_error(self) -> None:
        model = self.create_stats_model()
        self.put_multi([model])
        expected_error = base_validation_errors.ModelRelationshipError(
            id_property=model_property.ModelProperty(
                stats_models.ExplorationStatsModel,
                stats_models.ExplorationStatsModel.exp_id,
            ),
            model=model,
            target_kind='ExplorationModel',
            target_id=EXP_ID,
        )

        self.assert_job_output_is(
            [{'ModelRelationshipError': [expected_error.stderr]}]
        )

    def test_exp_version_newer_than_exploration_produces_error(self) -> None:
        model = self.create_stats_model(exp_version=4)
        self.put_multi([self.create_exploration_model(version=3), model])
        expected_error = statistics_validation_errors.ExpVersionTooHighError(
            model, 3
        )

        self.assert_job_output_is(
            [{'ExpVersionTooHighError': [expected_error.stderr]}]
        )

    def test_mismatched_model_id_produces_error(self) -> None:
        model = self.create_stats_model(model_id='other_exp.3')
        self.put_multi([self.create_exploration_model(), model])
        expected_error = (
            statistics_validation_errors.InvalidExplorationStatsIdError(model)
        )

        self.assert_job_output_is(
            [{'InvalidExplorationStatsIdError': [expected_error.stderr]}]
        )

    def test_negative_exploration_counter_produces_domain_error(
        self,
    ) -> None:
        model = self.create_stats_model(num_starts_v2=-1)
        self.put_multi([self.create_exploration_model(), model])
        expected_error = base_validation_errors.ModelDomainObjectValidateError(
            model, 'num_starts_v2 cannot have negative values'
        )

        self.assert_job_output_is(
            [{'ModelDomainObjectValidateError': [expected_error.stderr]}]
        )

    def test_negative_state_counter_produces_domain_error(self) -> None:
        state_stats = stats_domain.StateStats.create_default().to_dict()
        state_stats['total_hit_count_v2'] = -1
        model = self.create_stats_model(
            state_names=[INIT_STATE_NAME], state_stats=state_stats
        )
        self.put_multi([self.create_exploration_model(), model])
        expected_error = base_validation_errors.ModelDomainObjectValidateError(
            model, 'total_hit_count_v2 cannot have negative values'
        )

        self.assert_job_output_is(
            [{'ModelDomainObjectValidateError': [expected_error.stderr]}]
        )

    def test_state_stats_missing_a_counter_produces_domain_error(
        self,
    ) -> None:
        state_stats = stats_domain.StateStats.create_default().to_dict()
        del state_stats['total_hit_count_v2']
        model = self.create_stats_model(
            state_names=[INIT_STATE_NAME], state_stats=state_stats
        )
        self.put_multi([self.create_exploration_model(), model])
        expected_error = base_validation_errors.ModelDomainObjectValidateError(
            model, repr('total_hit_count_v2')
        )

        self.assert_job_output_is(
            [{'ModelDomainObjectValidateError': [expected_error.stderr]}]
        )

    def test_inconsistent_timestamps_produces_error(self) -> None:
        now = datetime.datetime.now()
        model = self.create_stats_model()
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
