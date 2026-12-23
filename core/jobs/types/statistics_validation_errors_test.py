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

"""Unit tests for statistics model validation errors."""

from __future__ import annotations

from core.jobs.types import (
    base_validation_errors_test,
    statistics_validation_errors,
)
from core.platform import models

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import stats_models

(stats_models,) = models.Registry.import_models([models.Names.STATISTICS])


class StatisticsValidationErrorsTestBase(
    base_validation_errors_test.AuditErrorsTestBase
):
    """Base class for statistics validation error tests."""

    def create_stats_model(
        self, model_id: str = 'exp_id.2'
    ) -> stats_models.ExplorationStatsModel:
        """Creates an exploration stats model for an error test.

        Args:
            model_id: str. The model ID.

        Returns:
            ExplorationStatsModel. The new model.
        """
        return stats_models.ExplorationStatsModel(
            id=model_id,
            exp_id='exp_id',
            exp_version=2,
            num_starts_v1=0,
            num_starts_v2=0,
            num_actual_starts_v1=0,
            num_actual_starts_v2=0,
            num_completions_v1=0,
            num_completions_v2=0,
            state_stats_mapping={},
            created_on=self.NOW,
            last_updated=self.NOW,
        )


class InvalidExplorationStatsIdErrorTests(StatisticsValidationErrorsTestBase):
    def test_message(self) -> None:
        model = self.create_stats_model(model_id='other_id.2')
        error = statistics_validation_errors.InvalidExplorationStatsIdError(
            model
        )

        self.assertEqual(
            error.stderr,
            'InvalidExplorationStatsIdError in '
            'ExplorationStatsModel(id="other_id.2"): id does not match the '
            'expected id exp_id.2',
        )


class ExpVersionTooHighErrorTests(StatisticsValidationErrorsTestBase):
    def test_message(self) -> None:
        model = self.create_stats_model()
        error = statistics_validation_errors.ExpVersionTooHighError(model, 1)

        self.assertEqual(
            error.stderr,
            'ExpVersionTooHighError in ExplorationStatsModel(id="exp_id.2"): '
            'exp_version=2 is greater than the current version 1 of '
            'exploration exp_id',
        )


class StateNamesNotInExplorationInfoTests(StatisticsValidationErrorsTestBase):
    def test_message(self) -> None:
        model = self.create_stats_model()
        error = statistics_validation_errors.StateNamesNotInExplorationInfo(
            model, ['Removed', 'Also removed']
        )

        self.assertEqual(
            error.stderr,
            'StateNamesNotInExplorationInfo in '
            'ExplorationStatsModel(id="exp_id.2"): state_stats_mapping has '
            'states that are not in the current version of exploration '
            'exp_id: Also removed, Removed',
        )
