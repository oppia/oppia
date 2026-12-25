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

"""Tests for beam job domain error classes."""

from __future__ import annotations

from core import utils
from core.domain import beam_job_domain_errors
from core.tests import test_utils


class BeamJobDomainErrorsTests(test_utils.GenericTestBase):
    """Tests beam job domain error inheritance."""

    def test_beam_job_run_result_errors_are_validation_errors(self) -> None:
        self.assertTrue(
            issubclass(
                beam_job_domain_errors.BeamJobRunResultDomainError,
                utils.ValidationError,
            )
        )
        self.assertTrue(
            issubclass(
                beam_job_domain_errors.InvalidJobIdError,
                beam_job_domain_errors.BeamJobRunResultDomainError,
            )
        )
        self.assertTrue(
            issubclass(
                beam_job_domain_errors.InvalidOutputTypeError,
                beam_job_domain_errors.BeamJobRunResultDomainError,
            )
        )
