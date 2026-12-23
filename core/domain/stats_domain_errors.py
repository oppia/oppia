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

"""Error classes for statistics domain objects."""

from __future__ import annotations

from core import utils


class InvalidExpIdError(utils.ValidationError):
    """Raised when exploration stats have an exp_id that is not a string."""

    pass


class InvalidExpVersionError(utils.ValidationError):
    """Raised when exploration stats have an exp_version that is not an int."""

    pass


class InvalidStatsValueError(utils.ValidationError):
    """Raised when a stats counter is not an int."""

    pass


class NegativeStatsValueError(utils.ValidationError):
    """Raised when a stats counter is negative."""

    pass


class InvalidStateStatsMappingError(utils.ValidationError):
    """Raised when exploration stats have a state_stats_mapping that is not
    a dict.
    """

    pass
