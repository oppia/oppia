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

"""Low-level services for auto-rejecting obsolete suggestions."""

from __future__ import annotations

import logging

from core import feconf
from core.constants import constants
from core.domain import contribution_stats_services, feedback_services
from core.platform import models

from typing import TYPE_CHECKING, List, Sequence, Set

if TYPE_CHECKING:  # pragma: no cover
    from mypy_imports import (
        feedback_models,
        suggestion_models,
        transaction_services,
    )

(feedback_models, suggestion_models) = models.Registry.import_models(
    [models.Names.FEEDBACK, models.Names.SUGGESTION]
)
transaction_services = models.Registry.import_transaction_services()


@transaction_services.run_in_transaction_wrapper
def _update_suggestion_counts_in_community_contribution_stats_transactional(
    suggestion_model_list: Sequence[suggestion_models.GeneralSuggestionModel],
    amount: int,
) -> None:
    """Updates the community contribution stats counts associated with the given
    suggestion models by the given amount inside a transaction.

    Args:
        suggestion_model_list: list(GeneralSuggestionModel). Suggestion models
            whose counts should be adjusted.
        amount: int. The amount to adjust the counts by.
    """
    stats_model = suggestion_models.CommunityContributionStatsModel.get()
    for suggestion_model in suggestion_model_list:
        if (
            suggestion_model.suggestion_type
            == feconf.SUGGESTION_TYPE_TRANSLATE_CONTENT
        ):
            language_code = suggestion_model.language_code
            assert language_code is not None
            if (
                language_code
                not in stats_model.translation_suggestion_counts_by_lang_code
            ):
                stats_model.translation_suggestion_counts_by_lang_code[
                    language_code
                ] = amount
            else:
                stats_model.translation_suggestion_counts_by_lang_code[
                    language_code
                ] += amount
                if (
                    stats_model.translation_suggestion_counts_by_lang_code[
                        language_code
                    ]
                    == 0
                ):
                    del stats_model.translation_suggestion_counts_by_lang_code[
                        language_code
                    ]
        elif (
            suggestion_model.suggestion_type
            == feconf.SUGGESTION_TYPE_ADD_QUESTION
        ):
            stats_model.question_suggestion_count += amount

    stats = contribution_stats_services.CommunityContributionStats(
        stats_model.translation_reviewer_counts_by_lang_code,
        stats_model.translation_suggestion_counts_by_lang_code,
        stats_model.question_reviewer_count,
        stats_model.question_suggestion_count,
    )
    stats.validate()

    stats_model.update_timestamps()
    stats_model.put()

    logging.info(
        'Updated translation_suggestion_counts_by_lang_code: %s'
        % (stats_model.translation_suggestion_counts_by_lang_code)
    )


def reject_suggestion_models(
    suggestion_model_list: List[suggestion_models.GeneralSuggestionModel],
    reviewer_id: str,
    review_message: str,
) -> None:
    """Rejects the given GeneralSuggestionModel instances directly.

    Args:
        suggestion_model_list: list(GeneralSuggestionModel). The suggestion
            models to reject.
        reviewer_id: str. The ID of the reviewer rejecting the suggestions.
        review_message: str. The message provided by the reviewer while
            rejecting the suggestions.
    """
    if not suggestion_model_list:
        return

    suggestion_ids = [model.id for model in suggestion_model_list]
    for model in suggestion_model_list:
        model.status = suggestion_models.STATUS_REJECTED
        model.final_reviewer_id = reviewer_id

    suggestion_models.GeneralSuggestionModel.update_timestamps_multi(
        suggestion_model_list
    )
    suggestion_models.GeneralSuggestionModel.put_multi(suggestion_model_list)

    _update_suggestion_counts_in_community_contribution_stats_transactional(
        suggestion_model_list, -1
    )

    feedback_services.create_messages(
        suggestion_ids,
        reviewer_id,
        feedback_models.STATUS_CHOICES_IGNORED,
        None,
        review_message,
        should_send_email=False,
    )


def auto_reject_translation_suggestions_for_content_ids(
    exp_id: str, content_ids: Set[str]
) -> None:
    """Rejects all translation suggestions with target ID matching the supplied
    exploration ID and change_cmd content ID matching one of the supplied
    content IDs. These suggestions are being rejected because their
    corresponding exploration content was deleted. Reviewer ID is set to
    SUGGESTION_BOT_USER_ID.

    Args:
        exp_id: str. The exploration ID.
        content_ids: set(str). The set of exploration content IDs.
    """
    suggestion_models_in_review = suggestion_models.GeneralSuggestionModel.get_in_review_translation_suggestions_by_exp_id(
        exp_id
    )
    obsolete_suggestion_models = [
        model
        for model in suggestion_models_in_review
        if model.change_cmd.get('content_id') in content_ids
    ]
    reject_suggestion_models(
        obsolete_suggestion_models,
        feconf.SUGGESTION_BOT_USER_ID,
        constants.OBSOLETE_TRANSLATION_SUGGESTION_REVIEW_MSG,
    )
