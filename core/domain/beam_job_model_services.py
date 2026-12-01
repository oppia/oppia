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

"""Factory functions for creating Apache Beam job storage models."""

from __future__ import annotations

from core.platform import models

from typing import TYPE_CHECKING, Optional

if TYPE_CHECKING:  # pragma: no cover
    from mypy_imports import beam_job_models

(beam_job_models,) = models.Registry.import_models([models.Names.BEAM_JOB])


def create_beam_job_run_model(
    job_name: str, dataflow_job_id: Optional[str] = None
) -> beam_job_models.BeamJobRunModel:
    """Creates a new BeamJobRunModel without putting it into storage.

    Args:
        job_name: str. The name of the job class that implements the job's
            logic.
        dataflow_job_id: str|None. The ID of the dataflow job this model
            corresponds to. If the job is run synchronously, then this value
            should be None.

    Returns:
        BeamJobRunModel. The model.
    """
    model_id = beam_job_models.BeamJobRunModel.get_new_id()
    model = beam_job_models.BeamJobRunModel(
        id=model_id,
        job_name=job_name,
        dataflow_job_id=dataflow_job_id,
        latest_job_state=beam_job_models.BeamJobState.PENDING.value,
    )
    model.update_timestamps()
    return model


def create_beam_job_run_result_model(
    job_id: str, stdout: str, stderr: str
) -> beam_job_models.BeamJobRunResultModel:
    """Creates a new BeamJobRunResultModel without putting it into storage.

    Args:
        job_id: str. The ID of the job run to fetch.
        stdout: str. The standard output from a job run.
        stderr: str. The error output from a job run.

    Returns:
        BeamJobRunResultModel. The model.
    """
    model_id = beam_job_models.BeamJobRunResultModel.get_new_id()
    model = beam_job_models.BeamJobRunResultModel(
        id=model_id, job_id=job_id, stdout=stdout, stderr=stderr
    )
    model.update_timestamps()
    return model
