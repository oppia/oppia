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

"""Tests for collection domain error inheritance."""

from __future__ import annotations

from core import utils
from core.domain import collection_domain_errors
from core.tests import test_utils


class CollectionDomainErrorsTests(test_utils.GenericTestBase):
    """Tests that collection domain errors derive from ValidationError."""

    def test_collection_summary_errors_are_validation_errors(self) -> None:
        self.assertTrue(
            issubclass(
                collection_domain_errors.CollectionSummaryDomainError,
                utils.ValidationError,
            )
        )
        for error_cls in (
            collection_domain_errors.InvalidCollectionTitleError,
            collection_domain_errors.InvalidCollectionCategoryError,
            collection_domain_errors.InvalidCollectionObjectiveError,
            collection_domain_errors.InvalidCollectionLanguageCodeError,
            collection_domain_errors.InvalidCollectionTagError,
            collection_domain_errors.DuplicateCollectionTagError,
            collection_domain_errors.InvalidCollectionStatusError,
            collection_domain_errors.InvalidCollectionCommunityOwnedError,
            collection_domain_errors.InvalidCollectionUserIdsError,
            collection_domain_errors.InvalidCollectionVersionError,
            collection_domain_errors.InvalidCollectionNodeCountError,
            collection_domain_errors.InvalidCollectionTimestampError,
            collection_domain_errors.InconsistentCollectionSummaryTimestampsError,
        ):
            self.assertTrue(
                issubclass(
                    error_cls,
                    collection_domain_errors.CollectionSummaryDomainError,
                )
            )
