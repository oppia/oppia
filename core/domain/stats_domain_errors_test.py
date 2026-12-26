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

"""Tests for statistics domain error classes."""

from __future__ import annotations

from core import utils
from core.domain import stats_domain_errors
from core.tests import test_utils


class StatsDomainErrorsTests(test_utils.GenericTestBase):
    """Tests statistics domain error inheritance."""

    def test_stats_errors_are_validation_errors(self) -> None:
        error_classes = [
            stats_domain_errors.InvalidExpIdError,
            stats_domain_errors.InvalidExpVersionError,
            stats_domain_errors.InvalidStatsValueError,
            stats_domain_errors.NegativeStatsValueError,
            stats_domain_errors.InvalidStateStatsMappingError,
        ]
        for error_class in error_classes:
            self.assertTrue(issubclass(error_class, utils.ValidationError))
