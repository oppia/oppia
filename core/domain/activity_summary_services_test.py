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

"""Unit tests for core.domain.activity_summary_services."""

from __future__ import annotations

from core.domain import (
    activity_summary_services,
    collection_services,
    exp_domain,
    exp_fetchers,
    exp_services,
    rights_manager,
    user_services,
)
from core.platform import models
from core.tests import test_utils

from typing import TYPE_CHECKING

if TYPE_CHECKING:  # pragma: no cover
    from mypy_imports import collection_models

(collection_models,) = models.Registry.import_models([models.Names.COLLECTION])


class ActivitySummaryServicesUnitTests(test_utils.GenericTestBase):
    """Tests for activity_summary_services."""

    def setUp(self) -> None:
        super().setUp()
        self.signup(self.OWNER_EMAIL, self.OWNER_USERNAME)
        self.owner_id = self.get_user_id_from_email(self.OWNER_EMAIL)
        self.signup(self.EDITOR_EMAIL, self.EDITOR_USERNAME)
        self.editor_id = self.get_user_id_from_email(self.EDITOR_EMAIL)

    def test_rating_helpers(self) -> None:
        self.assertEqual(activity_summary_services.get_number_of_ratings({}), 0)
        self.assertEqual(
            activity_summary_services.get_number_of_ratings({'1': 2, '5': 3}), 5
        )
        self.assertEqual(activity_summary_services.get_average_rating({}), 0)
        self.assertEqual(
            activity_summary_services.get_average_rating({'1': 0, '5': 0}), 0
        )
        self.assertAlmostEqual(
            activity_summary_services.get_average_rating({'1': 1, '5': 1}), 3.0
        )
        self.assertEqual(
            activity_summary_services.get_scaled_average_rating({}), 0
        )
        self.assertGreater(
            activity_summary_services.get_scaled_average_rating({'5': 5}), 1.0
        )

    def test_regenerate_exploration_and_contributors_summaries(self) -> None:
        self.save_new_valid_exploration('exp_1', self.owner_id)
        exp_services.update_exploration(
            self.editor_id,
            'exp_1',
            [
                exp_domain.ExplorationChange(
                    {
                        'cmd': 'edit_exploration_property',
                        'property_name': 'title',
                        'new_value': 'Updated title',
                    }
                )
            ],
            'Update title.',
        )
        exp_services.revert_exploration(self.owner_id, 'exp_1', 2, 1)
        exp_services.update_exploration(
            self.editor_id,
            'exp_1',
            [
                exp_domain.ExplorationChange(
                    {
                        'cmd': 'edit_exploration_property',
                        'property_name': 'title',
                        'new_value': 'Updated title 2',
                    }
                )
            ],
            'Update title 2.',
        )
        user_services.mark_user_for_deletion(self.editor_id)
        exp_rights = rights_manager.get_exploration_rights('exp_1', strict=True)
        activity_summary_services.regenerate_exploration_and_contributors_summaries(
            'exp_1', exp_rights
        )
        exp_summary = exp_fetchers.get_exploration_summary_by_id('exp_1')
        self.assertEqual(exp_summary.contributors_summary, {self.owner_id: 1})

    def test_update_exploration_summary_options_and_errors(self) -> None:
        self.save_new_valid_exploration('exp_2', self.owner_id)
        exploration = exp_fetchers.get_exploration_by_id('exp_2')
        exp_rights = rights_manager.get_exploration_rights('exp_2', strict=True)
        exp_summary = exp_fetchers.get_exploration_summary_by_id('exp_2')

        updated = activity_summary_services.update_exploration_summary(
            exploration,
            exp_rights,
            exp_summary,
            skip_exploration_model_last_updated=True,
        )
        self.assertEqual(
            updated.exploration_model_last_updated,
            exp_summary.exploration_model_last_updated,
        )

        exploration.created_on = None
        with self.assertRaisesRegex(
            Exception,
            'No data available for when the exploration was created_on.',
        ):
            activity_summary_services.update_exploration_summary(
                exploration, exp_rights, exp_summary
            )

    def test_save_exploration_summary_creates_new_model_if_missing(
        self,
    ) -> None:
        self.save_new_valid_exploration('exp_3', self.owner_id)
        exp_summary = exp_fetchers.get_exploration_summary_by_id('exp_3')
        exp_services.delete_exploration_summaries(['exp_3'])
        activity_summary_services.save_exploration_summary(exp_summary)
        self.assertIsNotNone(
            exp_fetchers.get_exploration_summary_by_id('exp_3', strict=False)
        )

    def test_regenerate_collection_and_contributors_summaries(self) -> None:
        self.save_new_valid_collection('col_1', self.owner_id)
        collection_services.update_collection(
            self.editor_id,
            'col_1',
            [
                {
                    'cmd': 'edit_collection_property',
                    'property_name': 'title',
                    'new_value': 'New title',
                }
            ],
            'Update title.',
        )
        user_services.mark_user_for_deletion(self.editor_id)
        activity_summary_services.regenerate_collection_and_contributors_summaries(
            'col_1'
        )
        summary = collection_services.get_collection_summary_by_id('col_1')
        assert summary is not None
        self.assertEqual(summary.contributors_summary, {self.owner_id: 1})

    def test_compute_summary_of_collection_errors_and_migration(self) -> None:
        self.save_new_valid_collection('col_2', self.owner_id)
        col_model = collection_models.CollectionModel.get('col_2', strict=True)
        col_model.schema_version = 2
        setattr(col_model, 'nodes', [])
        col_model.put()
        migrated = activity_summary_services.get_collection_from_model(
            col_model
        )
        self.assertEqual(migrated.id, 'col_2')

        col_model.schema_version = 999
        with self.assertRaisesRegex(Exception, 'Sorry, we can only process'):
            activity_summary_services.get_collection_from_model(col_model)

        col_summary_model = collection_models.CollectionSummaryModel.get_by_id(
            'col_2'
        )
        col_summary_model.delete()
        computed = activity_summary_services.compute_summary_of_collection(
            migrated
        )
        activity_summary_services.save_collection_summary(computed)
        self.assertIsNotNone(
            collection_models.CollectionSummaryModel.get_by_id('col_2')
        )

        migrated.last_updated = None
        with self.assertRaisesRegex(
            Exception,
            'No data available for when the collection was last_updated.',
        ):
            activity_summary_services.compute_summary_of_collection(migrated)

        migrated = collection_services.get_collection_by_id('col_2')
        migrated.created_on = None
        with self.assertRaisesRegex(
            Exception,
            'No data available for when the collection was created.',
        ):
            activity_summary_services.compute_summary_of_collection(migrated)

    def test_compute_collection_contributors_summary_without_version(
        self,
    ) -> None:
        self.save_new_valid_collection('col_3', self.owner_id)
        contributors = (
            activity_summary_services.compute_collection_contributors_summary(
                'col_3'
            )
        )
        self.assertEqual(contributors, {self.owner_id: 1})
