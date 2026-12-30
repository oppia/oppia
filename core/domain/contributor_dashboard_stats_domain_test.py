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

"""Unit tests for contributor_dashboard_stats_domain."""

from __future__ import annotations

from core.domain import contributor_dashboard_stats_domain
from core.tests import test_utils


class ContributorDashboardStatsDomainTests(test_utils.GenericTestBase):
    """Tests for contributor dashboard stats domain TypedDict definitions."""

    def test_stats_typed_dicts_can_be_constructed(self) -> None:
        stats: contributor_dashboard_stats_domain.ContributorDashboardStatsDict = {
            'selected_language_code': 'hi',
            'classrooms': [],
            'topic_stats': [],
            'summary_stats': {
                'total_topics_count': 0,
                'total_chapters_count': 0,
                'total_questions_count': 0,
                'fully_translated_topics_count': 0,
            },
            'supported_languages': [],
        }
        self.assertEqual(stats['summary_stats']['total_topics_count'], 0)
