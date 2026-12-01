# Copyright 2023 The Oppia Authors. All Rights Reserved.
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

"""Service methods for operating on contributor admin dashboard user stats."""

from __future__ import annotations

import datetime

from core import utils
from core.domain import (
    platform_parameter_list,
    platform_parameter_services,
    topic_fetchers,
    user_domain,
    user_services,
)
from core.platform import models

from typing import (
    TYPE_CHECKING,
    Dict,
    List,
    Optional,
    Sequence,
    Set,
    Tuple,
    TypedDict,
)

if TYPE_CHECKING:  # pragma: no cover
    from mypy_imports import suggestion_models, user_models

(suggestion_models, user_models) = models.Registry.import_models(
    [models.Names.SUGGESTION, models.Names.USER]
)


def get_translation_submitter_total_stats_from_model(
    translation_submitter_model: suggestion_models.TranslationSubmitterTotalContributionStatsModel,
) -> TranslationSubmitterTotalContributionStats:
    """Returns a domain object for TranslationSubmitterTotalContributionStats
    model.

    Args:
        translation_submitter_model:
            TranslationSubmitterTotalContributionStatsModel. Model
            to get corresponding domain object.

    Returns:
        TranslationSubmitterTotalContributionStats. The domain object
        corresponding to given model.
    """
    return TranslationSubmitterTotalContributionStats(
        language_code=translation_submitter_model.language_code,
        contributor_id=translation_submitter_model.contributor_id,
        topic_ids_with_translation_submissions=(
            translation_submitter_model.topic_ids_with_translation_submissions
        ),
        recent_review_outcomes=(
            translation_submitter_model.recent_review_outcomes
        ),
        recent_performance=translation_submitter_model.recent_performance,
        overall_accuracy=translation_submitter_model.overall_accuracy,
        submitted_translations_count=(
            translation_submitter_model.submitted_translations_count
        ),
        submitted_translation_word_count=(
            translation_submitter_model.submitted_translation_word_count
        ),
        accepted_translations_count=(
            translation_submitter_model.accepted_translations_count
        ),
        accepted_translations_without_reviewer_edits_count=(
            translation_submitter_model.accepted_translations_without_reviewer_edits_count
        ),
        accepted_translation_word_count=(
            translation_submitter_model.accepted_translation_word_count
        ),
        rejected_translations_count=(
            translation_submitter_model.rejected_translations_count
        ),
        rejected_translation_word_count=(
            translation_submitter_model.rejected_translation_word_count
        ),
        first_contribution_date=(
            translation_submitter_model.first_contribution_date
        ),
        last_contribution_date=(
            translation_submitter_model.last_contribution_date
        ),
    )


def get_translation_reviewer_total_stats_from_model(
    translation_reviewer_model: suggestion_models.TranslationReviewerTotalContributionStatsModel,
) -> TranslationReviewerTotalContributionStats:
    """Returns a domain object for TranslationReviewerTotalContributionStats
    model.

    Args:
        translation_reviewer_model:
            TranslationReviewerTotalContributionStatsModel. Model
            to get corresponding domain object.

    Returns:
        TranslationreviewerTotalContributionStats. The domain object
        corresponding to given model.
    """
    return TranslationReviewerTotalContributionStats(
        language_code=translation_reviewer_model.language_code,
        contributor_id=translation_reviewer_model.contributor_id,
        topic_ids_with_translation_reviews=(
            translation_reviewer_model.topic_ids_with_translation_reviews
        ),
        reviewed_translations_count=(
            translation_reviewer_model.reviewed_translations_count
        ),
        accepted_translations_count=(
            translation_reviewer_model.accepted_translations_count
        ),
        accepted_translations_with_reviewer_edits_count=(
            translation_reviewer_model.accepted_translations_with_reviewer_edits_count
        ),
        accepted_translation_word_count=(
            translation_reviewer_model.accepted_translation_word_count
        ),
        rejected_translations_count=(
            translation_reviewer_model.rejected_translations_count
        ),
        first_contribution_date=(
            translation_reviewer_model.first_contribution_date
        ),
        last_contribution_date=(
            translation_reviewer_model.last_contribution_date
        ),
    )


def get_question_submitter_total_stats_from_model(
    question_submitter_model: suggestion_models.QuestionSubmitterTotalContributionStatsModel,
) -> QuestionSubmitterTotalContributionStats:
    """Returns a domain object for QuestionSubmitterTotalContributionStats
    model.

    Args:
        question_submitter_model:
            QuestionSubmitterTotalContributionStatsModel. Model
            to get corresponding domain object.

    Returns:
        QuestionSubmitterTotalContributionStats. The domain object
        corresponding to given model.
    """
    return QuestionSubmitterTotalContributionStats(
        contributor_id=question_submitter_model.contributor_id,
        topic_ids_with_question_submissions=(
            question_submitter_model.topic_ids_with_question_submissions
        ),
        recent_review_outcomes=(
            question_submitter_model.recent_review_outcomes
        ),
        recent_performance=question_submitter_model.recent_performance,
        overall_accuracy=question_submitter_model.overall_accuracy,
        submitted_questions_count=(
            question_submitter_model.submitted_questions_count
        ),
        accepted_questions_count=(
            question_submitter_model.accepted_questions_count
        ),
        accepted_questions_without_reviewer_edits_count=(
            question_submitter_model.accepted_questions_without_reviewer_edits_count
        ),
        rejected_questions_count=(
            question_submitter_model.rejected_questions_count
        ),
        first_contribution_date=(
            question_submitter_model.first_contribution_date
        ),
        last_contribution_date=(
            question_submitter_model.last_contribution_date
        ),
    )


def get_question_reviewer_total_stats_from_model(
    question_reviewer_model: suggestion_models.QuestionReviewerTotalContributionStatsModel,
) -> QuestionReviewerTotalContributionStats:
    """Returns a domain object for QuestionReviewerTotalContributionStats
    model.

    Args:
        question_reviewer_model:
            QuestionReviewerTotalContributionStatsModel. Model
            to get corresponding domain object.

    Returns:
        QuestionreviewerTotalContributionStats. The domain object
        corresponding to given model.
    """
    return QuestionReviewerTotalContributionStats(
        contributor_id=question_reviewer_model.contributor_id,
        topic_ids_with_question_reviews=(
            question_reviewer_model.topic_ids_with_question_reviews
        ),
        reviewed_questions_count=(
            question_reviewer_model.reviewed_questions_count
        ),
        accepted_questions_count=(
            question_reviewer_model.accepted_questions_count
        ),
        accepted_questions_with_reviewer_edits_count=(
            question_reviewer_model.accepted_questions_with_reviewer_edits_count
        ),
        rejected_questions_count=(
            question_reviewer_model.rejected_questions_count
        ),
        first_contribution_date=(
            question_reviewer_model.first_contribution_date
        ),
        last_contribution_date=(question_reviewer_model.last_contribution_date),
    )


def get_translation_submitter_total_stats(
    page_size: int,
    offset: int,
    language_code: str,
    sort_by: Optional[str],
    topic_ids: Optional[List[str]],
    max_days_since_last_activity: Optional[int],
) -> Tuple[
    List[TranslationSubmitterTotalContributionStats],
    int,
    bool,
]:
    """Returns the list of domain objects according to values specified.

    Args:
        page_size: int. Number of models to fetch.
        offset: int. Number of results to skip from the beginning of all
            results matching the query.
        language_code: str. The language code to get results for.
        sort_by: SortChoices|None. A string indicating how to sort the
            result.
        topic_ids: List[str]|None. List of topic ID(s) to fetch
            contributor stats for.
        max_days_since_last_activity: Optional[int]. The number of days
            before today from which to start considering users'
            contributions, to filter users.

    Returns:
        3-tuple(sorted_results, next_offset, more). where:
                sorted_results:
                    list(TranslationSubmitterTotalContributionStats).
                    The list of domain objects which match the supplied
                    language_code, topic_ids and max_days_since_last_activity
                    filters, returned in the order specified by sort_by.
                next_offset: int. Number of results to skip in next batch.
                more: bool. If True, there are (probably) more results after
                    this batch. If False, there are no further results
                    after this batch.
    """
    translation_submitter_models, next_offset, more = (
        suggestion_models.TranslationSubmitterTotalContributionStatsModel.fetch_page(
            page_size=page_size,
            offset=offset,
            language_code=language_code,
            sort_by=sort_by,
            topic_ids=topic_ids,
            max_days_since_last_activity=max_days_since_last_activity,
        )
    )

    translation_submitter_stats = [
        get_translation_submitter_total_stats_from_model(model)
        for model in translation_submitter_models
    ]

    return (translation_submitter_stats, next_offset, more)


def get_translation_reviewer_total_stats(
    page_size: int,
    offset: int,
    language_code: str,
    sort_by: Optional[str],
    max_days_since_last_activity: Optional[int],
) -> Tuple[
    List[TranslationReviewerTotalContributionStats],
    int,
    bool,
]:
    """Returns the list of domain objects according to values specified.

    Args:
        page_size: int. Number of models to fetch.
        offset: int. Number of results to skip from the beginning of all
            results matching the query.
        language_code: str. The language code to get results for.
        sort_by: SortChoices|None. A string indicating how to sort the
            result.
        max_days_since_last_activity: Optional[int]. The number of days
            before today from which to start considering users'
            contributions, to filter users.

    Returns:
        3-tuple(sorted_results, next_offset, more). where:
            sorted_results:
                list(TranslationReviewerTotalContributionStats).
                The list of domain objects which match the supplied
                language_code and max_days_since_last_activity filters,
                returned in the order specified by sort_by.
            next_offset: int. Number of results to skip in next batch.
            more: bool. If True, there are (probably) more results after
                this batch. If False, there are no further results
                after this batch.
    """
    translation_reviewer_models, next_offset, more = (
        suggestion_models.TranslationReviewerTotalContributionStatsModel.fetch_page(
            page_size=page_size,
            offset=offset,
            language_code=language_code,
            sort_by=sort_by,
            max_days_since_last_activity=max_days_since_last_activity,
        )
    )

    translation_reviewer_stats = [
        get_translation_reviewer_total_stats_from_model(model)
        for model in translation_reviewer_models
    ]

    return (translation_reviewer_stats, next_offset, more)


def get_question_submitter_total_stats(
    page_size: int,
    offset: int,
    sort_by: Optional[str],
    topic_ids: Optional[List[str]],
    max_days_since_last_activity: Optional[int],
) -> Tuple[List[QuestionSubmitterTotalContributionStats], int, bool]:
    """Returns the list of domain objects according to values specified.

    Args:
        page_size: int. Number of results to fetch.
        offset: int. Number of results to skip from the beginning of all
            results matching the query.
        sort_by: SortChoices|None. A string indicating how to sort the
            result.
        topic_ids: List[str]|None. List of topic ID(s) to fetch
            contributor stats for.
        max_days_since_last_activity: Optional[int]. The number of days
            before today from which to start considering users'
            contributions, to filter users.

    Returns:
        3-tuple(sorted_results, next_offset, more). where:
            sorted_results:
                list(QuestionSubmitterTotalContributionStats).
                The list of domain objects which match the supplied topic_ids
                and max_days_since_last_activity filters, returned in the
                order specified by sort_by.
            next_offset: int. Number of results to skip in next batch.
            more: bool. If True, there are (probably) more results after
                this batch. If False, there are no further results
                after this batch.
    """
    question_submitter_models, next_offset, more = (
        suggestion_models.QuestionSubmitterTotalContributionStatsModel.fetch_page(
            page_size=page_size,
            offset=offset,
            sort_by=sort_by,
            topic_ids=topic_ids,
            max_days_since_last_activity=max_days_since_last_activity,
        )
    )

    question_submitter_stats = [
        get_question_submitter_total_stats_from_model(model)
        for model in question_submitter_models
    ]

    return (question_submitter_stats, next_offset, more)


def get_question_reviewer_total_stats(
    page_size: int,
    offset: int,
    sort_by: Optional[str],
    max_days_since_last_activity: Optional[int],
) -> Tuple[List[QuestionReviewerTotalContributionStats], int, bool]:
    """Returns the list of domain objects according to values specified.

    Args:
        page_size: int. Number of results to fetch.
        offset: int. Number of results to skip from the beginning of all
            results matching the query.
        sort_by: SortChoices|None. A string indicating how to sort the
            result.
        max_days_since_last_activity: Optional[int]. The number of days
            before today from which to start considering users'
            contributions, to filter users.

    Returns:
        3-tuple(sorted_results, next_offset, more). where:
            sorted_results:
                list(QuestionReviewerTotalContributionStats).
                The list of domain objects which match the supplied
                max_days_since_last_activity filter, returned in the
                order specified by sort_by.
            next_offset: int. Number of results to skip in next batch.
            more: bool. If True, there are (probably) more results after
                this batch. If False, there are no further results
                after this batch.
    """
    reviewer_user_ids = (
        user_models.UserContributionRightsModel.get_question_reviewer_user_ids()
    )
    if not reviewer_user_ids:
        return ([], 0, False)

    question_reviewer_models, next_offset, more = (
        suggestion_models.QuestionReviewerTotalContributionStatsModel.fetch_page(
            page_size=page_size,
            offset=offset,
            sort_by=sort_by,
            max_days_since_last_activity=max_days_since_last_activity,
            reviewer_user_ids=reviewer_user_ids,
        )
    )

    question_reviewer_stats = [
        get_question_reviewer_total_stats_from_model(model)
        for model in question_reviewer_models
    ]

    return (question_reviewer_stats, next_offset, more)


def get_all_translation_coordinator_stats(
    sort: Optional[str],
) -> List[user_domain.TranslationCoordinatorStats]:
    """Gets all TranslationCoordinatorStats corresponding to the supplied
    user and converts them to their corresponding domain objects.

    Args:
        sort: str|None. The sort order for coordinator counts.

    Returns:
        list(TranslationCoordinatorStats). TranslationCoordinatorStats domain
        objects corresponding to the supplied user.
    """
    model_class = suggestion_models.TranslationCoordinatorsModel
    translation_coordinator_models: Sequence[
        suggestion_models.TranslationCoordinatorsModel
    ] = []
    if sort == (
        suggestion_models.SortChoices.SORT_KEY_INCREASING_COORDINATOR_COUNTS.value
    ):
        translation_coordinator_models = (
            model_class.query().order(model_class.coordinators_count).fetch()
        )
    else:
        translation_coordinator_models = (
            suggestion_models.TranslationCoordinatorsModel.query()
            .order(-model_class.coordinators_count)
            .fetch()
        )
    return [
        user_domain.TranslationCoordinatorStats(
            model.id, model.coordinator_ids, model.coordinators_count
        )
        for model in translation_coordinator_models
    ]


def get_translator_counts(language_code: str) -> int:
    """Gets the count of translators corresponding to the given language code.

    Args:
        language_code: str. The language code of which translators count in
            required.

    Returns:
        int. Number of translator counts.
    """
    model_class = (
        suggestion_models.TranslationSubmitterTotalContributionStatsModel
    )
    return len(
        suggestion_models.TranslationSubmitterTotalContributionStatsModel.query(
            model_class.language_code == language_code
        ).fetch()
    )


def create_question_reviewer_total_stats_if_absent(user_id: str) -> None:
    """Creates a zero-count QuestionReviewerTotalContributionStatsModel for
    the given user if one does not exist yet, so that newly added question
    reviewers are listed on the contributor admin dashboard before their
    first review.

    Args:
        user_id: str. The ID of the user who was granted question review
            rights.
    """
    if (
        suggestion_models.QuestionReviewerTotalContributionStatsModel.get_by_id(
            user_id
        )
        is not None
    ):
        return
    today = utils.get_current_utc_date()
    suggestion_models.QuestionReviewerTotalContributionStatsModel.create(
        contributor_id=user_id,
        topic_ids_with_question_reviews=[],
        reviewed_questions_count=0,
        accepted_questions_count=0,
        accepted_questions_with_reviewer_edits_count=0,
        rejected_questions_count=0,
        first_contribution_date=today,
        last_contribution_date=today,
    )


def delete_question_reviewer_total_stats_if_empty(user_id: str) -> None:
    """Deletes the QuestionReviewerTotalContributionStatsModel of the given
    user if they have not reviewed any questions, so that users whose review
    rights are removed before any review are no longer listed.

    Args:
        user_id: str. The ID of the user whose question review rights were
            removed.
    """
    stats_model = (
        suggestion_models.QuestionReviewerTotalContributionStatsModel.get_by_id(
            user_id
        )
    )
    if stats_model is not None and stats_model.reviewed_questions_count == 0:
        stats_model.delete()


class CommunityContributionStats:
    """Domain object for the CommunityContributionStatsModel.

    Attributes:
        translation_reviewer_counts_by_lang_code: dict. A dictionary where the
            keys represent the language codes that translation suggestions are
            offered in and the values correspond to the total number of
            reviewers who have permission to review translation suggestions in
            that language.
        translation_suggestion_counts_by_lang_code: dict. A dictionary where
            the keys represent the language codes that translation suggestions
            are offered in and the values correspond to the total number of
            translation suggestions that are currently in review in that
            language.
        question_reviewer_count: int. The total number of reviewers who have
            permission to review question suggestions.
        question_suggestion_count: int. The total number of question
            suggestions that are currently in review.
    """

    def __init__(
        self,
        translation_reviewer_counts_by_lang_code: Dict[str, int],
        translation_suggestion_counts_by_lang_code: Dict[str, int],
        question_reviewer_count: int,
        question_suggestion_count: int,
    ) -> None:
        self.translation_reviewer_counts_by_lang_code = (
            translation_reviewer_counts_by_lang_code
        )
        self.translation_suggestion_counts_by_lang_code = (
            translation_suggestion_counts_by_lang_code
        )
        self.question_reviewer_count = question_reviewer_count
        self.question_suggestion_count = question_suggestion_count

    def validate(self) -> None:
        """Validates the CommunityContributionStats object.

        Raises:
            ValidationError. One or more attributes of the
                CommunityContributionStats object is invalid.
        """
        for (
            language_code,
            reviewer_count,
        ) in self.translation_reviewer_counts_by_lang_code.items():
            # Translation languages are a part of audio languages.
            if not utils.is_supported_audio_language_code(language_code):
                raise utils.ValidationError(
                    'Invalid language code for the translation reviewer '
                    'counts: %s.' % language_code
                )
            if not isinstance(reviewer_count, int):
                raise utils.ValidationError(
                    'Expected the translation reviewer count to be '
                    'an integer for %s language code, received: %s.'
                    % (language_code, reviewer_count)
                )
            if reviewer_count < 0:
                raise utils.ValidationError(
                    'Expected the translation reviewer count to be '
                    'non-negative for %s language code, received: %s.'
                    % (language_code, reviewer_count)
                )

        for (
            language_code,
            suggestion_count,
        ) in self.translation_suggestion_counts_by_lang_code.items():
            # Translation languages are a part of audio languages.
            if not utils.is_supported_audio_language_code(language_code):
                raise utils.ValidationError(
                    'Invalid language code for the translation suggestion '
                    'counts: %s.' % language_code
                )
            if not isinstance(suggestion_count, int):
                raise utils.ValidationError(
                    'Expected the translation suggestion count to be '
                    'an integer for %s language code, received: %s.'
                    % (language_code, suggestion_count)
                )
            if suggestion_count < 0:
                raise utils.ValidationError(
                    'Expected the translation suggestion count to be '
                    'non-negative for %s language code, received: %s.'
                    % (language_code, suggestion_count)
                )

        if not isinstance(self.question_reviewer_count, int):
            raise utils.ValidationError(
                'Expected the question reviewer count to be an integer, '
                'received: %s.' % self.question_reviewer_count
            )
        if self.question_reviewer_count < 0:
            raise utils.ValidationError(
                'Expected the question reviewer count to be non-negative, '
                'received: %s.' % (self.question_reviewer_count)
            )

        if not isinstance(self.question_suggestion_count, int):
            raise utils.ValidationError(
                'Expected the question suggestion count to be an integer, '
                'received: %s.' % self.question_suggestion_count
            )
        if self.question_suggestion_count < 0:
            raise utils.ValidationError(
                'Expected the question suggestion count to be non-negative, '
                'received: %s.' % (self.question_suggestion_count)
            )

    def set_translation_reviewer_count_for_language_code(
        self, language_code: str, count: int
    ) -> None:
        """Sets the translation reviewer count to be count, for the given
        language code.

        Args:
            language_code: str. The translation suggestion language code that
                reviewers have the rights to review.
            count: int. The number of reviewers that have the rights to review
                translation suggestions in language_code.
        """
        self.translation_reviewer_counts_by_lang_code[language_code] = count

    def set_translation_suggestion_count_for_language_code(
        self, language_code: str, count: int
    ) -> None:
        """Sets the translation suggestion count to be count, for the language
        code given.

        Args:
            language_code: str. The translation suggestion language code.
            count: int. The number of translation suggestions in language_code
                that are currently in review.
        """
        self.translation_suggestion_counts_by_lang_code[language_code] = count

    def are_translation_reviewers_needed_for_lang_code(
        self, lang_code: str
    ) -> bool:
        """Returns whether or not more reviewers are needed to review
        translation suggestions in the given language code. Translation
        suggestions in a given language need more reviewers if the number of
        translation suggestions in that language divided by the number of
        translation reviewers in that language is greater than
        ParamName.MAX_NUMBER_OF_SUGGESTIONS_PER_REVIEWER.

        Args:
            lang_code: str. The language code of the translation
                suggestions.

        Returns:
            bool. Whether or not more reviewers are needed to review
            translation suggestions in the given language code.
        """
        if lang_code not in self.translation_suggestion_counts_by_lang_code:
            return False

        if lang_code not in self.translation_reviewer_counts_by_lang_code:
            return True

        number_of_reviewers = self.translation_reviewer_counts_by_lang_code[
            lang_code
        ]
        number_of_suggestions = self.translation_suggestion_counts_by_lang_code[
            lang_code
        ]
        max_number_of_suggestions_per_reviewer = platform_parameter_services.get_platform_parameter_value(
            platform_parameter_list.ParamName.MAX_NUMBER_OF_SUGGESTIONS_PER_REVIEWER.value
        )
        assert isinstance(max_number_of_suggestions_per_reviewer, int)
        return bool(
            number_of_suggestions
            > (max_number_of_suggestions_per_reviewer * number_of_reviewers)
        )

    def get_translation_language_codes_that_need_reviewers(self) -> Set[str]:
        """Returns the language codes where more reviewers are needed to review
        translations in those language codes. Translation suggestions in a
        given language need more reviewers if the number of translation
        suggestions in that language divided by the number of translation
        reviewers in that language is greater than
        ParamName.MAX_NUMBER_OF_SUGGESTIONS_PER_REVIEWER.

        Returns:
            set. A set of the language codes where more translation reviewers
            are needed.
        """
        language_codes_that_need_reviewers = set()
        for language_code in self.translation_suggestion_counts_by_lang_code:
            if self.are_translation_reviewers_needed_for_lang_code(
                language_code
            ):
                language_codes_that_need_reviewers.add(language_code)
        return language_codes_that_need_reviewers

    def are_question_reviewers_needed(self) -> bool:
        """Returns whether or not more reviewers are needed to review question
        suggestions. Question suggestions need more reviewers if the number of
        question suggestions divided by the number of question reviewers is
        greater than ParamName.MAX_NUMBER_OF_SUGGESTIONS_PER_REVIEWER.

        Returns:
            bool. Whether or not more reviewers are needed to review
            question suggestions.
        """
        if self.question_suggestion_count == 0:
            return False

        if self.question_reviewer_count == 0:
            return True

        max_number_of_suggestions_per_reviewer = platform_parameter_services.get_platform_parameter_value(
            platform_parameter_list.ParamName.MAX_NUMBER_OF_SUGGESTIONS_PER_REVIEWER.value
        )
        assert isinstance(max_number_of_suggestions_per_reviewer, int)

        return bool(
            self.question_suggestion_count
            > (
                max_number_of_suggestions_per_reviewer
                * self.question_reviewer_count
            )
        )


class TranslationSubmitterTotalContributionStatsFrontendDict(TypedDict):
    """Dictionary representing the TranslationSubmitterTotalContributionStats
    object for frontend.
    """

    language_code: str
    contributor_name: str
    topic_names: List[str]
    recent_performance: int
    overall_accuracy: float
    submitted_translations_count: int
    submitted_translation_word_count: int
    accepted_translations_count: int
    accepted_translations_without_reviewer_edits_count: int
    accepted_translation_word_count: int
    rejected_translations_count: int
    rejected_translation_word_count: int
    first_contribution_date: str
    last_contributed_in_days: int


class TranslationSubmitterTotalContributionStats:
    """Domain object for the TranslationSubmitterTotalContributionStatsModel."""

    def __init__(
        self,
        language_code: str,
        contributor_id: str,
        topic_ids_with_translation_submissions: List[str],
        recent_review_outcomes: List[str],
        recent_performance: int,
        overall_accuracy: float,
        submitted_translations_count: int,
        submitted_translation_word_count: int,
        accepted_translations_count: int,
        accepted_translations_without_reviewer_edits_count: int,
        accepted_translation_word_count: int,
        rejected_translations_count: int,
        rejected_translation_word_count: int,
        first_contribution_date: datetime.date,
        last_contribution_date: datetime.date,
    ) -> None:
        self.language_code = language_code
        self.contributor_id = contributor_id
        self.topic_ids_with_translation_submissions = (
            topic_ids_with_translation_submissions
        )
        self.recent_review_outcomes = recent_review_outcomes
        self.recent_performance = recent_performance
        self.overall_accuracy = overall_accuracy
        self.submitted_translations_count = submitted_translations_count
        self.submitted_translation_word_count = submitted_translation_word_count
        self.accepted_translations_count = accepted_translations_count
        self.accepted_translations_without_reviewer_edits_count = (
            accepted_translations_without_reviewer_edits_count
        )
        self.accepted_translation_word_count = accepted_translation_word_count
        self.rejected_translations_count = rejected_translations_count
        self.rejected_translation_word_count = rejected_translation_word_count
        self.first_contribution_date = first_contribution_date
        self.last_contribution_date = last_contribution_date

    def to_frontend_dict(
        self,
    ) -> TranslationSubmitterTotalContributionStatsFrontendDict:
        """Returns a dict representation of a
        TranslationSubmitterTotalContributionStats domain object for frontend.

        Returns:
            dict. The dict representation.
        """
        topic_summaries = topic_fetchers.get_multi_topic_summaries(
            self.topic_ids_with_translation_submissions
        )
        topic_name_by_topic_id = []
        for topic_summary in topic_summaries:
            if topic_summary is not None:
                topic_name_by_topic_id.append(topic_summary.name)
        contributor_name = user_services.get_username(self.contributor_id)

        return {
            'language_code': self.language_code,
            'contributor_name': contributor_name,
            'topic_names': topic_name_by_topic_id,
            'recent_performance': self.recent_performance,
            'overall_accuracy': self.overall_accuracy,
            'submitted_translations_count': self.submitted_translations_count,
            'submitted_translation_word_count': (
                self.submitted_translation_word_count
            ),
            'accepted_translations_count': self.accepted_translations_count,
            'accepted_translations_without_reviewer_edits_count': (
                self.accepted_translations_without_reviewer_edits_count
            ),
            'accepted_translation_word_count': (
                self.accepted_translation_word_count
            ),
            'rejected_translations_count': self.rejected_translations_count,
            'rejected_translation_word_count': (
                self.rejected_translation_word_count
            ),
            'first_contribution_date': (
                self.first_contribution_date.strftime('%b %d, %Y')
            ),
            'last_contributed_in_days': utils.get_number_of_days_since_date(
                self.last_contribution_date
            ),
        }


class TranslationReviewerTotalContributionStatsFrontendDict(TypedDict):
    """Dictionary representing the TranslationReviewerTotalContributionStats
    object for frontend.
    """

    language_code: str
    contributor_name: str
    topic_names: List[str]
    reviewed_translations_count: int
    accepted_translations_count: int
    accepted_translations_with_reviewer_edits_count: int
    accepted_translation_word_count: int
    rejected_translations_count: int
    first_contribution_date: str
    last_contributed_in_days: int


class TranslationReviewerTotalContributionStats:
    """Domain object for the TranslationReviewerTotalContributionStats."""

    def __init__(
        self,
        language_code: str,
        contributor_id: str,
        topic_ids_with_translation_reviews: List[str],
        reviewed_translations_count: int,
        accepted_translations_count: int,
        accepted_translations_with_reviewer_edits_count: int,
        accepted_translation_word_count: int,
        rejected_translations_count: int,
        first_contribution_date: datetime.date,
        last_contribution_date: datetime.date,
    ) -> None:
        self.language_code = language_code
        self.contributor_id = contributor_id
        self.topic_ids_with_translation_reviews = (
            topic_ids_with_translation_reviews
        )
        self.reviewed_translations_count = reviewed_translations_count
        self.accepted_translations_count = accepted_translations_count
        self.accepted_translations_with_reviewer_edits_count = (
            accepted_translations_with_reviewer_edits_count
        )
        self.accepted_translation_word_count = accepted_translation_word_count
        self.rejected_translations_count = rejected_translations_count
        self.first_contribution_date = first_contribution_date
        self.last_contribution_date = last_contribution_date

    def to_frontend_dict(
        self,
    ) -> TranslationReviewerTotalContributionStatsFrontendDict:
        """Returns a dict representation of a
        TranslationReviewerTotalContributionStats domain object for frontend.

        Returns:
            dict. The dict representation.
        """
        topic_summaries = topic_fetchers.get_multi_topic_summaries(
            self.topic_ids_with_translation_reviews
        )
        topic_name_by_topic_id = []
        for topic_summary in topic_summaries:
            if topic_summary is not None:
                topic_name_by_topic_id.append(topic_summary.name)
        contributor_name = user_services.get_username(self.contributor_id)

        return {
            'language_code': self.language_code,
            'contributor_name': contributor_name,
            'topic_names': topic_name_by_topic_id,
            'reviewed_translations_count': self.reviewed_translations_count,
            'accepted_translations_count': self.accepted_translations_count,
            'accepted_translations_with_reviewer_edits_count': (
                self.accepted_translations_with_reviewer_edits_count
            ),
            'accepted_translation_word_count': (
                self.accepted_translation_word_count
            ),
            'rejected_translations_count': self.rejected_translations_count,
            'first_contribution_date': (
                self.first_contribution_date.strftime('%b %d, %Y')
            ),
            'last_contributed_in_days': utils.get_number_of_days_since_date(
                self.last_contribution_date
            ),
        }


class QuestionSubmitterTotalContributionStatsFrontendDict(TypedDict):
    """Dictionary representing the QuestionSubmitterTotalContributionStats
    object for frontend.
    """

    contributor_name: str
    topic_names: List[str]
    recent_performance: int
    overall_accuracy: float
    submitted_questions_count: int
    accepted_questions_count: int
    accepted_questions_without_reviewer_edits_count: int
    rejected_questions_count: int
    first_contribution_date: str
    last_contributed_in_days: int


class QuestionSubmitterTotalContributionStats:
    """Domain object for the QuestionSubmitterTotalContributionStats."""

    def __init__(
        self,
        contributor_id: str,
        topic_ids_with_question_submissions: List[str],
        recent_review_outcomes: List[str],
        recent_performance: int,
        overall_accuracy: float,
        submitted_questions_count: int,
        accepted_questions_count: int,
        accepted_questions_without_reviewer_edits_count: int,
        rejected_questions_count: int,
        first_contribution_date: datetime.date,
        last_contribution_date: datetime.date,
    ) -> None:
        self.contributor_id = contributor_id
        self.topic_ids_with_question_submissions = (
            topic_ids_with_question_submissions
        )
        self.recent_review_outcomes = recent_review_outcomes
        self.recent_performance = recent_performance
        self.overall_accuracy = overall_accuracy
        self.submitted_questions_count = submitted_questions_count
        self.accepted_questions_count = accepted_questions_count
        self.accepted_questions_without_reviewer_edits_count = (
            accepted_questions_without_reviewer_edits_count
        )
        self.rejected_questions_count = rejected_questions_count
        self.first_contribution_date = first_contribution_date
        self.last_contribution_date = last_contribution_date

    def to_frontend_dict(
        self,
    ) -> QuestionSubmitterTotalContributionStatsFrontendDict:
        """Returns a dict representation of a
        QuestionSubmitterTotalContributionStats domain object for frontend.

        Returns:
            dict. The dict representation.
        """
        topic_summaries = topic_fetchers.get_multi_topic_summaries(
            self.topic_ids_with_question_submissions
        )
        topic_name_by_topic_id = []
        for topic_summary in topic_summaries:
            if topic_summary is not None:
                topic_name_by_topic_id.append(topic_summary.name)
        contributor_name = user_services.get_username(self.contributor_id)

        return {
            'contributor_name': contributor_name,
            'topic_names': topic_name_by_topic_id,
            'recent_performance': self.recent_performance,
            'overall_accuracy': self.overall_accuracy,
            'submitted_questions_count': self.submitted_questions_count,
            'accepted_questions_count': self.accepted_questions_count,
            'accepted_questions_without_reviewer_edits_count': (
                self.accepted_questions_without_reviewer_edits_count
            ),
            'rejected_questions_count': self.rejected_questions_count,
            'first_contribution_date': (
                self.first_contribution_date.strftime('%b %d, %Y')
            ),
            'last_contributed_in_days': utils.get_number_of_days_since_date(
                self.last_contribution_date
            ),
        }


class QuestionReviewerTotalContributionStatsFrontendDict(TypedDict):
    """Dictionary representing the QuestionReviewerTotalContributionStats
    object for frontend.
    """

    contributor_name: str
    topic_names: List[str]
    reviewed_questions_count: int
    accepted_questions_count: int
    accepted_questions_with_reviewer_edits_count: int
    rejected_questions_count: int
    first_contribution_date: str
    last_contributed_in_days: int


class QuestionReviewerTotalContributionStats:
    """Domain object for the QuestionReviewerTotalContributionStats."""

    def __init__(
        self,
        contributor_id: str,
        topic_ids_with_question_reviews: List[str],
        reviewed_questions_count: int,
        accepted_questions_count: int,
        accepted_questions_with_reviewer_edits_count: int,
        rejected_questions_count: int,
        first_contribution_date: datetime.date,
        last_contribution_date: datetime.date,
    ) -> None:
        self.contributor_id = contributor_id
        self.topic_ids_with_question_reviews = topic_ids_with_question_reviews
        self.reviewed_questions_count = reviewed_questions_count
        self.accepted_questions_count = accepted_questions_count
        self.accepted_questions_with_reviewer_edits_count = (
            accepted_questions_with_reviewer_edits_count
        )
        self.rejected_questions_count = rejected_questions_count
        self.first_contribution_date = first_contribution_date
        self.last_contribution_date = last_contribution_date

    def to_frontend_dict(
        self,
    ) -> QuestionReviewerTotalContributionStatsFrontendDict:
        """Returns a dict representation of a
        QuestionReviewerTotalContributionStats domain object for frontend.

        Returns:
            dict. The dict representation.
        """
        topic_summaries = topic_fetchers.get_multi_topic_summaries(
            self.topic_ids_with_question_reviews
        )
        topic_name_by_topic_id = []
        for topic_summary in topic_summaries:
            if topic_summary is not None:
                topic_name_by_topic_id.append(topic_summary.name)
        contributor_name = user_services.get_username(self.contributor_id)

        return {
            'contributor_name': contributor_name,
            'topic_names': topic_name_by_topic_id,
            'reviewed_questions_count': self.reviewed_questions_count,
            'accepted_questions_count': self.accepted_questions_count,
            'accepted_questions_with_reviewer_edits_count': (
                self.accepted_questions_with_reviewer_edits_count
            ),
            'rejected_questions_count': self.rejected_questions_count,
            'first_contribution_date': (
                self.first_contribution_date.strftime('%b %d, %Y')
            ),
            'last_contributed_in_days': utils.get_number_of_days_since_date(
                self.last_contribution_date
            ),
        }
