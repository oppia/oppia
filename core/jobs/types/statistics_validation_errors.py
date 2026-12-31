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

"""Error classes for statistics model audits."""

from __future__ import annotations

from core.jobs.types import base_validation_errors
from core.platform import models

from typing import List

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import stats_models

(stats_models,) = models.Registry.import_models([models.Names.STATISTICS])


class InvalidExplorationStatsIdError(
    base_validation_errors.BaseValidationError
):
    """Error class for exploration stats models whose ID does not match their
    exp_id and exp_version.
    """

    def __init__(self, model: stats_models.ExplorationStatsModel) -> None:
        message = 'id does not match the expected id %s' % (
            stats_models.ExplorationStatsModel.get_entity_id(
                model.exp_id, model.exp_version
            )
        )
        super().__init__(message, model)


class ExpVersionTooHighError(base_validation_errors.BaseValidationError):
    """Error class for exploration stats models that refer to an exploration
    version newer than the exploration's current version.
    """

    def __init__(
        self,
        model: stats_models.ExplorationStatsModel,
        exploration_version: int,
    ) -> None:
        message = (
            'exp_version=%d is greater than the current version %d of '
            'exploration %s'
            % (model.exp_version, exploration_version, model.exp_id)
        )
        super().__init__(message, model)


class StateNamesNotInExplorationInfo(
    base_validation_errors.BaseValidationError
):
    """Informational result for exploration stats models of the current
    exploration version whose state_stats_mapping has state names that the
    exploration does not have. This is reported for information and is not
    treated as data corruption.
    """

    def __init__(
        self,
        model: stats_models.ExplorationStatsModel,
        state_names: List[str],
    ) -> None:
        message = (
            'state_stats_mapping has states that are not in the current '
            'version of exploration %s: %s'
            % (model.exp_id, ', '.join(sorted(state_names)))
        )
        super().__init__(message, model)
