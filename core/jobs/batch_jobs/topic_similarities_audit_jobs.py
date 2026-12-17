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

"""Read-only NaN audit for stored topic similarity matrices."""

from __future__ import annotations

import json
import math

from core.jobs import base_jobs
from core.jobs.io import ndb_io
from core.jobs.types import job_run_result
from core.platform import models

import apache_beam as beam
from typing import Iterator, NamedTuple, Optional, Tuple

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import recommendations_models

(recommendations_models,) = models.Registry.import_models(
    [models.Names.RECOMMENDATIONS]
)


class _MatrixAudit(NamedTuple):
    """Findings from a single stored matrix."""

    model_id: str
    deleted: bool
    nan_cells: Tuple[Tuple[str, str], ...] = ()
    malformed_reason: Optional[str] = None


class AuditTopicSimilaritiesNaNJob(base_jobs.JobBase):
    """Reports numeric NaN cells and matrices that could not be checked."""

    def run(self) -> beam.PCollection[job_run_result.JobRunResult]:
        audits = (
            self.pipeline
            | 'Read topic similarity models'
            >> ndb_io.GetModels(
                recommendations_models.TopicSimilaritiesModel.get_all(
                    include_deleted=True
                )
            )
            | 'Inspect stored matrices' >> beam.Map(self._inspect_matrix)
        )
        summary = (
            audits
            | 'Get matrix counts' >> beam.Map(self._get_counts)
            | 'Sum matrix counts'
            >> beam.CombineGlobally(
                beam.combiners.TupleCombineFn(sum, sum, sum, sum, sum)
            )
            | 'Report audit summary' >> beam.MapTuple(self._report_summary)
        )
        findings = audits | 'Report findings' >> beam.FlatMap(
            self._report_findings
        )
        return (summary, findings) | 'Combine audit results' >> beam.Flatten()

    @staticmethod
    def _inspect_matrix(
        model: recommendations_models.TopicSimilaritiesModel,
    ) -> _MatrixAudit:
        """Finds numeric NaN cells in a stored matrix."""
        # NDB decodes the outer JsonProperty. The service stores a JSON
        # string inside it, and Python's decoder preserves legacy numeric NaN.
        try:
            matrix = json.loads(model.content)
        except (TypeError, ValueError, RecursionError):
            return _MatrixAudit(
                model.id, model.deleted, malformed_reason='Invalid matrix JSON'
            )

        if not isinstance(matrix, dict) or not all(
            isinstance(row, dict) for row in matrix.values()
        ):
            return _MatrixAudit(
                model.id,
                model.deleted,
                malformed_reason='Expected an object of row objects',
            )

        nan_cells = tuple(
            (row_topic, column_topic)
            for row_topic, row in matrix.items()
            for column_topic, score in row.items()
            if isinstance(score, float) and math.isnan(score)
        )
        return _MatrixAudit(model.id, model.deleted, nan_cells)

    @staticmethod
    def _get_counts(audit: _MatrixAudit) -> Tuple[int, int, int, int, int]:
        """Returns per-record contributions to the summary counts."""
        return (
            1,
            int(audit.deleted),
            int(audit.malformed_reason is not None),
            int(bool(audit.nan_cells)),
            len(audit.nan_cells),
        )

    @staticmethod
    def _report_summary(
        found: int, deleted: int, malformed: int, affected: int, cells: int
    ) -> job_run_result.JobRunResult:
        """Reports the audit totals, including zero counts."""
        return job_run_result.JobRunResult.as_stdout(
            f'TopicSimilaritiesModel records found={found} '
            f'(active={found - deleted}, soft-deleted={deleted}), '
            f'checked={found - malformed}, malformed={malformed}, '
            f'with NaN={affected}, NaN cells={cells}'
        )

    @staticmethod
    def _report_findings(
        audit: _MatrixAudit,
    ) -> Iterator[job_run_result.JobRunResult]:
        """Reports unchecked records and the location of each NaN cell."""
        status = 'soft-deleted' if audit.deleted else 'active'
        record = f'TopicSimilaritiesModel {audit.model_id!r} ({status})'
        if audit.malformed_reason is not None:
            yield job_run_result.JobRunResult.as_stderr(
                f'{record} could not be checked ({audit.malformed_reason})'
            )

        for row_topic, column_topic in audit.nan_cells:
            yield job_run_result.JobRunResult.as_stderr(
                f'{record} has NaN at row {row_topic!r}, '
                f'column {column_topic!r}'
            )
