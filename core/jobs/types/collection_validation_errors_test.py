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

"""Unit tests for collection model validator errors."""

from __future__ import annotations

from core.jobs.types import (
    base_validation_errors_test,
    collection_validation_errors,
)
from core.platform import models

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import collection_models

(collection_models,) = models.Registry.import_models([models.Names.COLLECTION])


class CollectionSummaryPropertyMismatchErrorTests(
    base_validation_errors_test.AuditErrorsTestBase
):
    def _create_summary_model(self) -> collection_models.CollectionSummaryModel:
        """Creates a CollectionSummaryModel for the error tests."""
        return collection_models.CollectionSummaryModel(
            id='collection_id',
            title='Title',
            category='category',
            objective='objective',
            language_code='en',
            tags=[],
            status='private',
            community_owned=False,
            owner_ids=['owner_id'],
            editor_ids=[],
            viewer_ids=[],
            contributor_ids=[],
            contributors_summary={},
            version=1,
            node_count=0,
            collection_model_created_on=self.YEAR_AGO,
            collection_model_last_updated=self.NOW,
        )

    def test_message(self) -> None:
        model = self._create_summary_model()
        error = (
            collection_validation_errors.CollectionSummaryPropertyMismatchError(
                model, 'title', 'Title', 'Other title', 'CollectionModel'
            )
        )

        self.assertEqual(
            error.stderr,
            'CollectionSummaryPropertyMismatchError in CollectionSummaryModel'
            '(id="collection_id"): title \'Title\' does not match '
            'CollectionModel value \'Other title\'',
        )

    def test_datetime_message(self) -> None:
        model = self._create_summary_model()
        error = (
            collection_validation_errors.CollectionSummaryPropertyMismatchError(
                model,
                'collection_model_created_on',
                self.YEAR_AGO,
                self.NOW,
                'CollectionModel',
            )
        )

        self.assertEqual(
            error.stderr,
            'CollectionSummaryPropertyMismatchError in CollectionSummaryModel'
            '(id="collection_id"): collection_model_created_on %s does not '
            'match CollectionModel value %s'
            % (self.YEAR_AGO.isoformat(), self.NOW.isoformat()),
        )
