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

"""Tests for the read-only topic similarities audit job."""

from __future__ import annotations

import json

from core.jobs import job_test_utils
from core.jobs.batch_jobs import topic_similarities_audit_jobs
from core.jobs.types import job_run_result
from core.platform import models

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import recommendations_models

(recommendations_models,) = models.Registry.import_models(
    [models.Names.RECOMMENDATIONS]
)


class AuditTopicSimilaritiesNaNJobTests(job_test_utils.JobTestBase):
    """Tests audit findings, counts, and preservation of source records."""

    JOB_CLASS = topic_similarities_audit_jobs.AuditTopicSimilaritiesNaNJob

    def test_empty_storage(self) -> None:
        self.assert_job_output_is(
            [
                job_run_result.JobRunResult.as_stdout(
                    'TopicSimilaritiesModel records found=0 '
                    '(active=0, soft-deleted=0), checked=0, malformed=0, '
                    'with NaN=0, NaN cells=0'
                )
            ]
        )

    def test_clean_matrix_with_boundary_scores(self) -> None:
        model = self.create_model(
            recommendations_models.TopicSimilaritiesModel,
            id=recommendations_models.TOPIC_SIMILARITIES_ID,
            content=json.dumps(
                {
                    'Art': {'Art': 1.0, 'Biology': 0.0},
                    'Biology': {'Art': 0.0, 'Biology': 1.0},
                }
            ),
        )
        self.put_multi([model])
        self.assert_job_output_is(
            [
                job_run_result.JobRunResult.as_stdout(
                    'TopicSimilaritiesModel records found=1 '
                    '(active=1, soft-deleted=0), checked=1, malformed=0, '
                    'with NaN=0, NaN cells=0'
                )
            ]
        )

    def test_single_numeric_nan(self) -> None:
        model = self.create_model(
            recommendations_models.TopicSimilaritiesModel,
            id=recommendations_models.TOPIC_SIMILARITIES_ID,
            content=json.dumps(
                {
                    'Art': {'Art': float('nan'), 'Biology': 'NaN'},
                    'Biology': {'Art': float('inf'), 'Biology': 1.0},
                }
            ),
        )
        self.put_multi([model])
        self.assert_job_output_is(
            [
                job_run_result.JobRunResult.as_stdout(
                    'TopicSimilaritiesModel records found=1 '
                    '(active=1, soft-deleted=0), checked=1, malformed=0, '
                    'with NaN=1, NaN cells=1'
                ),
                job_run_result.JobRunResult.as_stderr(
                    'TopicSimilaritiesModel \'topics\' (active) has NaN at '
                    'row \'Art\', column \'Art\''
                ),
            ]
        )

    def test_multiple_nan_cells_leave_records_unchanged(self) -> None:
        active = self.create_model(
            recommendations_models.TopicSimilaritiesModel,
            id=recommendations_models.TOPIC_SIMILARITIES_ID,
            content=json.dumps(
                {
                    'Art': {'Art': 1.0, 'Biology': float('nan')},
                    'Biology': {'Art': float('nan'), 'Biology': 1.0},
                }
            ),
        )
        soft_deleted = self.create_model(
            recommendations_models.TopicSimilaritiesModel,
            id='old_topics',
            content=json.dumps({'Art': {'Art': float('nan')}}),
            deleted=True,
        )
        self.put_multi([active, soft_deleted])
        self.assert_job_output_is(
            [
                job_run_result.JobRunResult.as_stdout(
                    'TopicSimilaritiesModel records found=2 '
                    '(active=1, soft-deleted=1), checked=2, malformed=0, '
                    'with NaN=2, NaN cells=3'
                ),
                job_run_result.JobRunResult.as_stderr(
                    'TopicSimilaritiesModel \'topics\' (active) has NaN at '
                    'row \'Art\', column \'Biology\''
                ),
                job_run_result.JobRunResult.as_stderr(
                    'TopicSimilaritiesModel \'topics\' (active) has NaN at '
                    'row \'Biology\', column \'Art\''
                ),
                job_run_result.JobRunResult.as_stderr(
                    'TopicSimilaritiesModel \'old_topics\' (soft-deleted) has '
                    'NaN at row \'Art\', column \'Art\''
                ),
            ]
        )
        for original in (active, soft_deleted):
            # The Beam assertion runs the pipeline before these uncached reads.
            stored = original.key.get(use_cache=False, use_global_cache=False)
            assert isinstance(
                stored, recommendations_models.TopicSimilaritiesModel
            )
            self.assertEqual(stored.content, original.content)
            self.assertEqual(stored.created_on, original.created_on)
            self.assertEqual(stored.last_updated, original.last_updated)
            self.assertEqual(stored.deleted, original.deleted)

    def test_malformed_records_are_reported_as_unchecked(self) -> None:
        malformed_payloads = {
            'invalid_json': '{',
            'invalid_matrix': '[]',
            'invalid_row': '{"Art": null}',
        }
        fixtures = [
            self.create_model(
                recommendations_models.TopicSimilaritiesModel,
                id=model_id,
                content=content,
            )
            for model_id, content in malformed_payloads.items()
        ]
        self.put_multi(fixtures)
        self.assert_job_output_is(
            [
                job_run_result.JobRunResult.as_stdout(
                    'TopicSimilaritiesModel records found=3 '
                    '(active=3, soft-deleted=0), checked=0, malformed=3, '
                    'with NaN=0, NaN cells=0'
                ),
                job_run_result.JobRunResult.as_stderr(
                    'TopicSimilaritiesModel \'invalid_json\' (active) could '
                    'not be checked (Invalid matrix JSON)'
                ),
                job_run_result.JobRunResult.as_stderr(
                    'TopicSimilaritiesModel \'invalid_matrix\' (active) could '
                    'not be checked (Expected an object of row objects)'
                ),
                job_run_result.JobRunResult.as_stderr(
                    'TopicSimilaritiesModel \'invalid_row\' (active) could '
                    'not be checked (Expected an object of row objects)'
                ),
            ]
        )
