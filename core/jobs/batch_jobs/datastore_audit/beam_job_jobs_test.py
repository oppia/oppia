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

"""Tests for beam job model validation jobs."""

from __future__ import annotations

import datetime

from core.jobs import job_test_utils
from core.jobs.batch_jobs.datastore_audit import beam_job_jobs
from core.jobs.types import (
    base_validation_errors,
    beam_job_validation_errors,
    model_property,
)
from core.platform import models

from typing import Optional, Type

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import beam_job_models

(beam_job_models,) = models.Registry.import_models([models.Names.BEAM_JOB])


class BeamJobRunResultModelValidationJobTests(job_test_utils.JobTestBase):
    """Tests BeamJobRunResultModelValidationJob."""

    JOB_CLASS: Type[beam_job_jobs.BeamJobRunResultModelValidationJob] = (
        beam_job_jobs.BeamJobRunResultModelValidationJob
    )

    def create_beam_job_run_model(
        self, job_id: str, deleted: bool = False
    ) -> beam_job_models.BeamJobRunModel:
        """Creates a BeamJobRunModel for testing."""
        return self.create_model(
            beam_job_models.BeamJobRunModel,
            id=job_id,
            job_name='TestBeamJob',
            latest_job_state='DONE',
            deleted=deleted,
        )

    def create_beam_job_run_result_model(
        self,
        job_id: str,
        model_id: Optional[str] = None,
        stdout: Optional[str] = 'output',
        stderr: Optional[str] = '',
    ) -> beam_job_models.BeamJobRunResultModel:
        """Creates a BeamJobRunResultModel for testing."""
        return self.create_model(
            beam_job_models.BeamJobRunResultModel,
            id=model_id or beam_job_models.BeamJobRunResultModel.get_new_id(),
            job_id=job_id,
            stdout=stdout,
            stderr=stderr,
        )

    def test_valid_beam_job_run_result_produces_no_errors(self) -> None:
        parent = self.create_beam_job_run_model('job-run-1')
        result_with_text = self.create_beam_job_run_result_model(
            'job-run-1', stdout='ok', stderr=''
        )
        result_with_none = self.create_beam_job_run_result_model(
            'job-run-1', stdout=None, stderr=None
        )
        self.put_multi([parent, result_with_text, result_with_none])

        self.assert_job_output_is([])

    def test_invalid_id_format_produces_error(self) -> None:
        parent = self.create_beam_job_run_model('job-run-1')
        model = self.create_beam_job_run_result_model(
            'job-run-1', model_id='invalid-short-id'
        )
        self.put_multi([parent, model])

        self.assert_job_output_is(
            [
                {
                    'InvalidBeamJobRunResultIdError': [
                        beam_job_validation_errors.InvalidBeamJobRunResultIdError(
                            model
                        ).stderr
                    ]
                }
            ]
        )

    def test_missing_parent_job_run_produces_relationship_error(self) -> None:
        model = self.create_beam_job_run_result_model('missing-job-run')
        self.put_multi([model])
        expected_error = base_validation_errors.ModelRelationshipError(
            id_property=model_property.ModelProperty(
                beam_job_models.BeamJobRunResultModel,
                beam_job_models.BeamJobRunResultModel.job_id,
            ),
            model=model,
            target_kind='BeamJobRunModel',
            target_id='missing-job-run',
        )

        self.assert_job_output_is(
            [{'ModelRelationshipError': [expected_error.stderr]}]
        )

    def test_deleted_parent_job_run_produces_relationship_error(self) -> None:
        deleted_parent = self.create_beam_job_run_model(
            'deleted-job-run', deleted=True
        )
        model = self.create_beam_job_run_result_model('deleted-job-run')
        self.put_multi([deleted_parent, model])
        expected_error = base_validation_errors.ModelRelationshipError(
            id_property=model_property.ModelProperty(
                beam_job_models.BeamJobRunResultModel,
                beam_job_models.BeamJobRunResultModel.job_id,
            ),
            model=model,
            target_kind='BeamJobRunModel',
            target_id='deleted-job-run',
        )

        self.assert_job_output_is(
            [{'ModelRelationshipError': [expected_error.stderr]}]
        )

    def test_empty_job_id_produces_domain_validation_error(self) -> None:
        model = self.create_beam_job_run_result_model('')
        self.put_multi([model])
        expected_error = base_validation_errors.ModelDomainObjectValidateError(
            model, 'job_id must be a non-empty string.'
        )

        self.assert_job_output_is(
            [{'ModelDomainObjectValidateError': [expected_error.stderr]}]
        )

    def test_inconsistent_timestamps_produce_error(self) -> None:
        parent = self.create_beam_job_run_model('job-run-1')
        model = self.create_beam_job_run_result_model('job-run-1')
        model.created_on = model.last_updated + datetime.timedelta(hours=1)
        self.put_multi([parent, model])
        expected_error = base_validation_errors.InconsistentTimestampsError(
            model
        )

        self.assert_job_output_is(
            [{'InconsistentTimestampsError': [expected_error.stderr]}]
        )
