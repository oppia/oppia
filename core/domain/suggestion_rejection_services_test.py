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

"""Unit tests for core.domain.suggestion_rejection_services."""

from __future__ import annotations

from core import feconf
from core.domain import (
    exp_fetchers,
    suggestion_rejection_services,
    suggestion_services,
)
from core.platform import models
from core.tests import test_utils

from typing import TYPE_CHECKING

if TYPE_CHECKING:  # pragma: no cover
    from mypy_imports import suggestion_models

(suggestion_models,) = models.Registry.import_models([models.Names.SUGGESTION])


class SuggestionRejectionServicesUnitTests(test_utils.GenericTestBase):
    """Tests for suggestion_rejection_services."""

    def setUp(self) -> None:
        super().setUp()
        self.signup(self.OWNER_EMAIL, self.OWNER_USERNAME)
        self.owner_id = self.get_user_id_from_email(self.OWNER_EMAIL)
        self.save_new_valid_exploration(
            'exp_1',
            self.owner_id,
            end_state_name='End',
            content_html='<p>Hello</p>',
        )

    def test_auto_reject_translation_suggestions_for_content_ids(self) -> None:
        exploration = exp_fetchers.get_exploration_by_id('exp_1')
        intro_content = exploration.states['Introduction'].content
        end_content = exploration.states['End'].content
        assert intro_content.content_id is not None
        assert end_content.content_id is not None

        change_cmd_1 = {
            'cmd': 'add_written_translation',
            'state_name': 'Introduction',
            'content_id': intro_content.content_id,
            'language_code': 'hi',
            'content_html': intro_content.html,
            'translation_html': '<p>Namaste</p>',
            'data_format': 'html',
        }
        change_cmd_2 = {
            'cmd': 'add_written_translation',
            'state_name': 'End',
            'content_id': end_content.content_id,
            'language_code': 'hi',
            'content_html': end_content.html,
            'translation_html': '<p>Duniya</p>',
            'data_format': 'html',
        }
        suggestion_1 = suggestion_services.create_suggestion(
            feconf.SUGGESTION_TYPE_TRANSLATE_CONTENT,
            feconf.ENTITY_TYPE_EXPLORATION,
            'exp_1',
            1,
            self.owner_id,
            change_cmd_1,
            'test description 1',
        )
        suggestion_2 = suggestion_services.create_suggestion(
            feconf.SUGGESTION_TYPE_TRANSLATE_CONTENT,
            feconf.ENTITY_TYPE_EXPLORATION,
            'exp_1',
            1,
            self.owner_id,
            change_cmd_2,
            'test description 2',
        )

        # Calling with an unmatched content ID should be a no-op.
        suggestion_rejection_services.auto_reject_translation_suggestions_for_content_ids(
            'exp_1', {'nonexistent_content'}
        )
        self.assertEqual(
            suggestion_services.get_suggestion_by_id(
                suggestion_1.suggestion_id
            ).status,
            suggestion_models.STATUS_IN_REVIEW,
        )

        # Reject only intro content first (count decrements from 2 to 1).
        suggestion_rejection_services.auto_reject_translation_suggestions_for_content_ids(
            'exp_1', {intro_content.content_id}
        )
        self.assertEqual(
            suggestion_services.get_suggestion_by_id(
                suggestion_1.suggestion_id
            ).status,
            suggestion_models.STATUS_REJECTED,
        )
        self.assertEqual(
            suggestion_services.get_suggestion_by_id(
                suggestion_2.suggestion_id
            ).status,
            suggestion_models.STATUS_IN_REVIEW,
        )

        # Reject end content (count decrements from 1 to 0 and language key
        # is removed).
        suggestion_rejection_services.auto_reject_translation_suggestions_for_content_ids(
            'exp_1', {end_content.content_id}
        )
        self.assertEqual(
            suggestion_services.get_suggestion_by_id(
                suggestion_2.suggestion_id
            ).status,
            suggestion_models.STATUS_REJECTED,
        )

    def test_update_stats_for_new_language_and_question_suggestion(
        self,
    ) -> None:
        stats_model = suggestion_models.CommunityContributionStatsModel.get()
        stats_model.question_suggestion_count = 1
        stats_model.update_timestamps()
        stats_model.put()

        translation_model = suggestion_models.GeneralSuggestionModel(
            id='sug_trans',
            suggestion_type=feconf.SUGGESTION_TYPE_TRANSLATE_CONTENT,
            target_type=feconf.ENTITY_TYPE_EXPLORATION,
            target_id='exp_1',
            target_version_at_submission=1,
            status=suggestion_models.STATUS_IN_REVIEW,
            author_id=self.owner_id,
            change_cmd={},
            score_category='translation.English',
            language_code='fr',
        )
        question_model = suggestion_models.GeneralSuggestionModel(
            id='sug_q',
            suggestion_type=feconf.SUGGESTION_TYPE_ADD_QUESTION,
            target_type=feconf.ENTITY_TYPE_SKILL,
            target_id='skill_1',
            target_version_at_submission=1,
            status=suggestion_models.STATUS_IN_REVIEW,
            author_id=self.owner_id,
            change_cmd={},
            score_category='question.skill_1',
        )

        suggestion_rejection_services._update_suggestion_counts_in_community_contribution_stats_transactional(  # pylint: disable=protected-access
            [translation_model], 1
        )
        suggestion_rejection_services._update_suggestion_counts_in_community_contribution_stats_transactional(  # pylint: disable=protected-access
            [question_model], -1
        )
        updated_stats = suggestion_models.CommunityContributionStatsModel.get()
        self.assertEqual(
            updated_stats.translation_suggestion_counts_by_lang_code.get('fr'),
            1,
        )
        self.assertEqual(updated_stats.question_suggestion_count, 0)
