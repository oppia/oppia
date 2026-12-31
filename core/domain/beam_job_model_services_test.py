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

"""Unit tests for core.domain.beam_job_model_services."""

from __future__ import annotations

from core.domain import beam_job_model_services
from core.platform import models
from core.tests import test_utils

from typing import TYPE_CHECKING

if TYPE_CHECKING:  # pragma: no cover
    from mypy_imports import beam_job_models

(beam_job_models,) = models.Registry.import_models([models.Names.BEAM_JOB])


class BeamJobModelServicesTests(test_utils.GenericTestBase):
    """Tests for beam_job_model_services."""

    def test_create_beam_job_run_model(self) -> None:
        model = beam_job_model_services.create_beam_job_run_model(
            'FooJob', dataflow_job_id='df_123'
        )
        self.assertEqual(model.job_name, 'FooJob')
        self.assertEqual(model.dataflow_job_id, 'df_123')
        self.assertEqual(
            model.latest_job_state, beam_job_models.BeamJobState.PENDING.value
        )

    def test_create_beam_job_run_result_model(self) -> None:
        model = beam_job_model_services.create_beam_job_run_result_model(
            'job_123', 'out', 'err'
        )
        self.assertEqual(model.job_id, 'job_123')
        self.assertEqual(model.stdout, 'out')
        self.assertEqual(model.stderr, 'err')
