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

"""Unit tests for core.domain.beam_job_domain."""

from __future__ import annotations

from core import utils
from core.domain import beam_job_domain, beam_job_domain_errors
from core.jobs.batch_jobs import model_validation_jobs
from core.tests import test_utils


class BeamJobTests(test_utils.TestBase):
    NOW = utils.get_current_utc_datetime()

    def test_usage(self) -> None:
        job = beam_job_domain.BeamJob(
            model_validation_jobs.AuditAllStorageModelsJob
        )
        self.assertEqual(job.name, 'AuditAllStorageModelsJob')

    def test_to_dict(self) -> None:
        job = beam_job_domain.BeamJob(
            model_validation_jobs.AuditAllStorageModelsJob
        )
        self.assertEqual(job.to_dict(), {'name': 'AuditAllStorageModelsJob'})


class BeamJobRunTests(test_utils.TestBase):
    NOW = utils.get_current_utc_datetime()

    def test_usage(self) -> None:
        run = beam_job_domain.BeamJobRun(
            '123', 'FooJob', 'RUNNING', self.NOW, self.NOW, True
        )

        self.assertEqual(run.job_id, '123')
        self.assertEqual(run.job_name, 'FooJob')
        self.assertEqual(run.job_state, 'RUNNING')
        self.assertEqual(run.job_started_on, self.NOW)
        self.assertEqual(run.job_updated_on, self.NOW)
        self.assertTrue(run.job_is_synchronous)
        self.assertIsNone(run.dataflow_job_id)

    def test_usage_asynchronous(self) -> None:
        run = beam_job_domain.BeamJobRun(
            '123', 'FooJob', 'RUNNING', self.NOW, self.NOW, False, 'xyz'
        )

        self.assertEqual(run.job_id, '123')
        self.assertEqual(run.job_name, 'FooJob')
        self.assertEqual(run.job_state, 'RUNNING')
        self.assertEqual(run.job_started_on, self.NOW)
        self.assertEqual(run.job_updated_on, self.NOW)
        self.assertFalse(run.job_is_synchronous)
        self.assertEqual(run.dataflow_job_id, 'xyz')

    def test_to_dict(self) -> None:
        run = beam_job_domain.BeamJobRun(
            '123', 'FooJob', 'RUNNING', self.NOW, self.NOW, True
        )

        self.assertEqual(
            run.to_dict(),
            {
                'job_id': '123',
                'job_name': 'FooJob',
                'job_state': 'RUNNING',
                'job_started_on_msecs': utils.get_time_in_millisecs(self.NOW),
                'job_updated_on_msecs': utils.get_time_in_millisecs(self.NOW),
                'job_is_synchronous': True,
                'dataflow_job_id': None,
            },
        )

    def test_validate_passes(self) -> None:
        run_sync = beam_job_domain.BeamJobRun(
            '123', 'FooJob', 'RUNNING', self.NOW, self.NOW, True
        )
        run_sync.validate()

        run_async = beam_job_domain.BeamJobRun(
            '123', 'FooJob', 'RUNNING', self.NOW, self.NOW, False, 'xyz'
        )
        run_async.validate()

    def test_validate_fails_for_synchronous_job_with_dataflow_id(self) -> None:
        with self.assertRaisesRegex(
            utils.ValidationError,
            'Synchronous jobs cannot have a dataflow job ID.',
        ):
            beam_job_domain.BeamJobRun(
                '123', 'FooJob', 'RUNNING', self.NOW, self.NOW, True, 'xyz'
            )

    def test_validate_fails_for_asynchronous_job_without_dataflow_id(
        self,
    ) -> None:
        with self.assertRaisesRegex(
            utils.ValidationError,
            'Asynchronous jobs must have a dataflow job ID.',
        ):
            beam_job_domain.BeamJobRun(
                '123', 'FooJob', 'RUNNING', self.NOW, self.NOW, False
            )


class AggregateBeamJobRunResultTests(test_utils.TestBase):
    def test_usage(self) -> None:
        result = beam_job_domain.AggregateBeamJobRunResult('abc', '123')

        self.assertEqual(result.stdout, 'abc')
        self.assertEqual(result.stderr, '123')

    def test_to_dict(self) -> None:
        result = beam_job_domain.AggregateBeamJobRunResult('abc', '123')

        self.assertEqual(
            result.to_dict(),
            {
                'stdout': 'abc',
                'stderr': '123',
            },
        )


class BeamJobRunResultTests(test_utils.TestBase):
    def test_valid_beam_job_run_result(self) -> None:
        result = beam_job_domain.BeamJobRunResult('job-1', 'abc', '123')
        self.assertEqual(result.job_id, 'job-1')
        self.assertEqual(result.stdout, 'abc')
        self.assertEqual(result.stderr, '123')

    def test_optional_stdout_and_stderr_allow_none_and_empty_string(
        self,
    ) -> None:
        result_none = beam_job_domain.BeamJobRunResult('job-1', None, None)
        self.assertIsNone(result_none.stdout)
        self.assertIsNone(result_none.stderr)

        result_empty = beam_job_domain.BeamJobRunResult('job-1', '', '')
        self.assertEqual(result_empty.stdout, '')
        self.assertEqual(result_empty.stderr, '')

    def test_invalid_job_id_raises_error(self) -> None:
        with self.assertRaisesRegex(
            beam_job_domain_errors.InvalidJobIdError,
            'job_id must be a non-empty string.',
        ):
            beam_job_domain.BeamJobRunResult('', 'abc', '123')

    def test_invalid_stdout_or_stderr_type_raises_error(self) -> None:
        result = beam_job_domain.BeamJobRunResult('job-1', None, None)
        setattr(result, 'stdout', 123)
        with self.assertRaisesRegex(
            beam_job_domain_errors.InvalidOutputTypeError,
            'stdout must be a string or None.',
        ):
            result.validate()

        result = beam_job_domain.BeamJobRunResult('job-1', None, None)
        setattr(result, 'stderr', 456)
        with self.assertRaisesRegex(
            beam_job_domain_errors.InvalidOutputTypeError,
            'stderr must be a string or None.',
        ):
            result.validate()
