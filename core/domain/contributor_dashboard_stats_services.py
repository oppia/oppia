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

"""Service for contributor dashboard stats page calculations and aggregations."""

from __future__ import annotations

import collections
import datetime

from core import feconf
from core.constants import constants
from core.domain import (
    classroom_config_services,
    contributor_dashboard_stats_domain,
    topic_fetchers,
)
from core.storage.exploration import gae_models as exp_models
from core.storage.opportunity import gae_models as opportunity_models
from core.storage.question import gae_models as question_models
from core.storage.suggestion import gae_models as suggestion_models
from core.storage.topic import gae_models as topic_models

from typing import DefaultDict, Dict, List, Optional, Sequence, Set, Tuple

DEFAULT_STATS_LANGUAGE_CODE = 'hi'
MIN_QUESTIONS_PER_SKILL = 10
STALLED_DAYS_THRESHOLD = 30


def get_contributor_dashboard_stats(
    language_code: Optional[str] = None,
    section: str = 'all',
    classroom_id: Optional[str] = None,
) -> contributor_dashboard_stats_domain.ContributorDashboardStatsDict:
    """Aggregates and calculates translation and practice question metrics for
    the public contributor dashboard stats page.

    Args:
        language_code: str or None. If provided, filters translation stats to
            this language code; otherwise uses DEFAULT_STATS_LANGUAGE_CODE.
        section: str. The requested statistics section.
        classroom_id: str or None. Restricts results to a published classroom.

    Returns:
        ContributorDashboardStatsDict. All topic, language, and question stats.
    """
    now = datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None)

    published_rights: Sequence[topic_models.TopicRightsModel] = (
        topic_models.TopicRightsModel.query(
            topic_models.TopicRightsModel.topic_is_published  # pylint: disable=singleton-comparison
            == True,
            topic_models.TopicRightsModel.deleted  # pylint: disable=singleton-comparison
            == False,
        ).fetch()
    )
    published_topic_ids = {rights.id for rights in published_rights}
    classrooms = {
        classroom.classroom_id: classroom
        for classroom in classroom_config_services.get_all_classrooms()
        if classroom.is_published
    }
    if classroom_id:
        classroom = classrooms.get(classroom_id)
        classroom_topics = (
            set(classroom.get_topic_ids()) if classroom else set()
        )
        published_topic_ids.intersection_update(classroom_topics)

    published_topics = topic_models.TopicModel.get_multi(
        list(published_topic_ids)
    )
    published_topics_by_id = {
        t.id: t for t in published_topics if t is not None
    }

    lang_name_by_code: Dict[str, str] = {}
    supported_languages_list: List[Dict[str, str]] = []
    for lang in constants.SUPPORTED_AUDIO_LANGUAGES:
        code = lang['id']
        name = lang['description']
        lang_name_by_code[code] = name
        supported_languages_list.append(
            {'language_code': code, 'language_name': name}
        )

    target_lang_code = (
        language_code
        if (language_code and language_code in lang_name_by_code)
        else DEFAULT_STATS_LANGUAGE_CODE
    )

    topic_summaries = topic_models.TopicSummaryModel.get_multi(
        list(published_topics_by_id)
    )
    published_exp_ids_by_topic = {
        summary.id: {
            exp_id
            for exp_ids in summary.published_story_exploration_mapping.values()
            for exp_id in exp_ids
        }
        for summary in topic_summaries
        if summary is not None
    }
    for topic_id in published_topics_by_id:
        published_exp_ids_by_topic.setdefault(topic_id, set())
    published_exp_ids = sorted(
        {
            exp_id
            for exp_ids in published_exp_ids_by_topic.values()
            for exp_id in exp_ids
        }
    )
    translation_stats_by_topic: Dict[
        str, contributor_dashboard_stats_domain.TranslationTopicLanguageStatDict
    ] = {}
    chapter_counts_by_topic: Dict[str, int] = {}
    card_counts_by_topic: Dict[str, int] = {}
    if section != 'questions':
        (
            translation_stats_by_topic,
            chapter_counts_by_topic,
            card_counts_by_topic,
        ) = _get_translation_stats_by_topic(
            published_exp_ids_by_topic,
            published_exp_ids,
            target_lang_code,
            lang_name_by_code[target_lang_code],
            now,
        )
    else:
        chapter_counts_by_topic = {
            topic_id: len(exp_ids)
            for topic_id, exp_ids in published_exp_ids_by_topic.items()
        }

    question_stats_by_topic: Dict[
        str, contributor_dashboard_stats_domain.QuestionTopicStatDict
    ] = {}
    total_questions_overall = 0
    if section != 'translations':
        question_stats_by_topic, total_questions_overall = (
            _get_question_stats_by_topic(published_topics_by_id, now)
        )

    topic_stats_list: List[
        contributor_dashboard_stats_domain.TopicStatsDict
    ] = [
        {
            'topic_id': topic_id,
            'topic_name': topic.name,
            'total_chapters_count': chapter_counts_by_topic.get(topic_id, 0),
            'total_cards_count': card_counts_by_topic.get(topic_id, 0),
            'question_stats': question_stats_by_topic.get(topic_id),
            'translation_stats_by_language': {
                target_lang_code: translation_stats_by_topic[topic_id]
            }
            if topic_id in translation_stats_by_topic
            else {},
        }
        for topic_id, topic in published_topics_by_id.items()
    ]

    topic_stats_list.sort(key=lambda topic: topic['topic_name'])

    fully_translated_count = sum(
        1
        for t in topic_stats_list
        if any(
            ts['is_topic_completed']
            for ts in t['translation_stats_by_language'].values()
        )
    )

    return {
        'selected_language_code': target_lang_code,
        'classrooms': [
            {
                'classroom_id': classroom.classroom_id,
                'classroom_name': classroom.name,
            }
            for classroom in sorted(
                classrooms.values(), key=lambda item: item.name
            )
        ],
        'topic_stats': topic_stats_list,
        'summary_stats': {
            'total_topics_count': len(topic_stats_list),
            'total_chapters_count': sum(chapter_counts_by_topic.values()),
            'total_questions_count': total_questions_overall,
            'fully_translated_topics_count': fully_translated_count,
        },
        'supported_languages': supported_languages_list,
    }


def _get_translation_stats_by_topic(
    published_exp_ids_by_topic: Dict[str, Set[str]],
    published_exp_ids: List[str],
    language_code: str,
    language_name: str,
    now: datetime.datetime,
) -> Tuple[
    Dict[
        str, contributor_dashboard_stats_domain.TranslationTopicLanguageStatDict
    ],
    Dict[str, int],
    Dict[str, int],
]:
    """Returns scoped translation stats and published chapter and card totals."""
    exp_opps_by_topic: DefaultDict[
        str, List[opportunity_models.ExplorationOpportunitySummaryModel]
    ] = collections.defaultdict(list)
    exp_opps = opportunity_models.ExplorationOpportunitySummaryModel.get_multi(
        published_exp_ids
    )
    for opp in exp_opps:
        if opp is not None and opp.id in published_exp_ids_by_topic.get(
            opp.topic_id, set()
        ):
            exp_opps_by_topic[opp.topic_id].append(opp)

    source_languages = {
        summary.id: summary.language_code
        for summary in exp_models.ExpSummaryModel.get_multi(published_exp_ids)
        if summary is not None
    }
    pending_counts = _get_in_review_counts(
        feconf.SUGGESTION_TYPE_TRANSLATE_CONTENT, language_code
    )
    activity = _get_suggestion_activity(
        published_exp_ids,
        feconf.SUGGESTION_TYPE_TRANSLATE_CONTENT,
        language_code,
    )
    stats_by_topic = {}
    chapter_counts = {}
    card_counts = {}
    for topic_id in published_exp_ids_by_topic:
        opps = exp_opps_by_topic[topic_id]
        chapter_counts[topic_id] = len(opps)
        card_counts[topic_id] = sum(opp.content_count for opp in opps)
        translatable_opps = [
            opp
            for opp in opps
            if opp.id in source_languages
            and source_languages[opp.id] != language_code
        ]
        stats_by_topic[topic_id] = _build_translation_stats_for_topic(
            translatable_opps,
            language_code,
            language_name,
            sum(opp.content_count for opp in translatable_opps),
            activity,
            now,
            pending_counts,
        )
    return stats_by_topic, chapter_counts, card_counts


def _get_question_stats_by_topic(
    published_topics_by_id: Dict[str, topic_models.TopicModel],
    now: datetime.datetime,
) -> Tuple[
    Dict[str, contributor_dashboard_stats_domain.QuestionTopicStatDict], int
]:
    """Returns scoped per-topic question coverage and a distinct question count."""
    skill_ids_by_topic = {
        topic_id: topic_fetchers.get_topic_from_model(topic).get_all_skill_ids()
        for topic_id, topic in published_topics_by_id.items()
    }
    skill_ids = sorted(
        {
            skill_id
            for topic_skill_ids in skill_ids_by_topic.values()
            for skill_id in topic_skill_ids
        }
    )
    skill_opps = opportunity_models.SkillOpportunityModel.get_multi(skill_ids)
    skills_by_id = {
        skill.id: skill for skill in skill_opps if skill is not None
    }
    pending_counts = _get_in_review_counts(feconf.SUGGESTION_TYPE_ADD_QUESTION)
    activity = _get_suggestion_activity(
        skill_ids, feconf.SUGGESTION_TYPE_ADD_QUESTION
    )
    for skill in skills_by_id.values():
        if skill.question_count > 0:
            updated = _to_naive_utc(skill.last_updated)
            if skill.id not in activity or updated > activity[skill.id]:
                activity[skill.id] = updated
    stats_by_topic = {
        topic_id: _build_question_stats_for_topic(
            topic_skill_ids, skills_by_id, pending_counts, activity, now
        )
        for topic_id, topic_skill_ids in skill_ids_by_topic.items()
    }
    return stats_by_topic, _count_unique_questions(skill_ids)


def _count_unique_questions(skill_ids: List[str]) -> int:
    """Counts distinct undeleted questions linked to the given skills."""
    question_ids: Set[str] = set()
    # Datastore IN queries support up to 30 disjunctions.
    for offset in range(0, len(skill_ids), 30):
        keys = question_models.QuestionModel.query(
            question_models.QuestionModel.linked_skill_ids.IN(
                skill_ids[offset : offset + 30]
            ),
            question_models.QuestionModel.deleted == False,  # pylint: disable=singleton-comparison
        ).fetch(keys_only=True)
        question_ids.update(key.id() for key in keys)
    return len(question_ids)


def _to_naive_utc(dt: datetime.datetime) -> datetime.datetime:
    """Converts a datetime to timezone-naive UTC."""
    return (
        dt.astimezone(datetime.timezone.utc).replace(tzinfo=None)
        if dt.tzinfo is not None
        else dt
    )


def _get_suggestion_activity(
    target_ids: List[str],
    suggestion_type: str,
    language_code: Optional[str] = None,
) -> Dict[str, datetime.datetime]:
    """Returns the latest submission or review timestamp for each target."""
    if not target_ids:
        return {}
    model = suggestion_models.GeneralSuggestionModel
    query = model.query(
        model.suggestion_type == suggestion_type,
        model.deleted == False,  # pylint: disable=singleton-comparison
        projection=[model.target_id, model.last_updated],
        distinct_on=[model.target_id],
    ).order(model.target_id, -model.last_updated)
    if language_code is not None:
        query = query.filter(model.language_code == language_code)
    relevant_ids = set(target_ids)
    suggestions: Sequence[suggestion_models.GeneralSuggestionModel] = (
        query.fetch()
    )
    return {
        suggestion.target_id: _to_naive_utc(suggestion.last_updated)
        for suggestion in suggestions
        if suggestion.target_id in relevant_ids
    }


def _get_activity_date(
    activity_dates: List[datetime.datetime], now: datetime.datetime
) -> Tuple[str, bool]:
    """Returns the latest activity date and whether that activity is stale."""
    if not activity_dates:
        return '', False
    latest = max(activity_dates)
    return latest.strftime('%Y-%m-%d'), (
        now - latest
    ).days > STALLED_DAYS_THRESHOLD


def _get_in_review_counts(
    suggestion_type: str, language_code: Optional[str] = None
) -> Dict[str, int]:
    """Counts pending suggestions by target using an indexed projection."""
    model = suggestion_models.GeneralSuggestionModel
    query = model.query(
        model.status == suggestion_models.STATUS_IN_REVIEW,
        model.suggestion_type == suggestion_type,
        model.deleted == False,  # pylint: disable=singleton-comparison
    )
    if language_code is not None:
        query = query.filter(model.language_code == language_code)
    counts: Dict[str, int] = {}
    suggestions: Sequence[suggestion_models.GeneralSuggestionModel] = (
        query.fetch(projection=[model.target_id])
    )
    for suggestion in suggestions:
        counts[suggestion.target_id] = counts.get(suggestion.target_id, 0) + 1
    return counts


def _build_translation_stats_for_topic(
    opps: List[opportunity_models.ExplorationOpportunitySummaryModel],
    lang_code: str,
    lang_name: str,
    topic_cards_count: int,
    activity: Dict[str, datetime.datetime],
    now: datetime.datetime,
    in_review_trans_by_exp: Dict[str, int],
) -> contributor_dashboard_stats_domain.TranslationTopicLanguageStatDict:
    """Computes translation statistics for a topic in a given language.

    Args:
        opps: list(ExplorationOpportunitySummaryModel). Topic opportunities.
        lang_code: str. Target language code.
        lang_name: str. Human-readable language name.
        topic_cards_count: int. Total translatable cards in the topic.
        activity: dict(str, datetime). Most recent contribution activity by exploration.
        now: datetime. Current UTC time.
        in_review_trans_by_exp: dict(str, int). In-review count per exp_id.

    Returns:
        TranslationTopicLanguageStatDict. Translation metrics for the topic.
    """
    completed_chapters = 0
    in_progress_chapters = 0
    unstarted_chapters = 0
    translated_cards = 0
    submitted_cards = 0
    pending_review_count = 0
    chapter_stats: List[contributor_dashboard_stats_domain.ChapterStatDict] = []

    for opp in opps:
        content_count = opp.content_count
        trans_counts = opp.translation_counts or {}
        accepted_count = trans_counts.get(lang_code, 0)
        in_review_count = in_review_trans_by_exp.get(opp.id, 0)
        sub_count = min(content_count, accepted_count + in_review_count)

        translated_cards += accepted_count
        submitted_cards += sub_count
        pending_review_count += in_review_count

        sub_pct = (
            round((sub_count / content_count * 100.0), 1)
            if content_count > 0
            else 0.0
        )
        rev_pct = (
            round((accepted_count / content_count * 100.0), 1)
            if content_count > 0
            else 0.0
        )

        if accepted_count >= content_count > 0:
            status = 'Completed'
            completed_chapters += 1
        elif sub_count > 0 or accepted_count > 0:
            status = 'In-Progress'
            in_progress_chapters += 1
        else:
            status = 'Not Started'
            unstarted_chapters += 1

        chapter_stats.append(
            {
                'chapter_title': opp.chapter_title,
                'content_count': content_count,
                'submitted_count': sub_count,
                'pending_review_count': in_review_count,
                'reviewed_count': accepted_count,
                'submission_percentage': sub_pct,
                'review_percentage': rev_pct,
                'status': status,
                'last_activity_date': _get_activity_date(
                    [activity[opp.id]] if opp.id in activity else [], now
                )[0],
            }
        )

    total_chapters_count = len(opps)
    topic_rev_pct = (
        round((translated_cards / topic_cards_count * 100.0), 1)
        if topic_cards_count > 0
        else 0.0
    )
    topic_sub_pct = (
        round((submitted_cards / topic_cards_count * 100.0), 1)
        if topic_cards_count > 0
        else 0.0
    )
    is_topic_completed = (
        completed_chapters == total_chapters_count and total_chapters_count > 0
    )

    last_progress_date, is_stalled = _get_activity_date(
        [activity[opp.id] for opp in opps if opp.id in activity], now
    )
    return {
        'language_code': lang_code,
        'last_progress_date': last_progress_date,
        'is_stalled': is_stalled,
        'language_name': lang_name,
        'translated_cards_count': translated_cards,
        'submitted_cards_count': submitted_cards,
        'pending_review_count': pending_review_count,
        'total_cards_count': topic_cards_count,
        'completed_chapters_count': completed_chapters,
        'in_progress_chapters_count': in_progress_chapters,
        'unstarted_chapters_count': unstarted_chapters,
        'total_chapters_count': total_chapters_count,
        'progress_percentage': topic_rev_pct,
        'submission_progress_percentage': topic_sub_pct,
        'is_topic_completed': is_topic_completed,
        'chapters': chapter_stats,
    }


def _build_question_stats_for_topic(
    topic_skill_ids: List[str],
    skills_by_id: Dict[str, opportunity_models.SkillOpportunityModel],
    in_review_questions_by_skill: Dict[str, int],
    activity: Dict[str, datetime.datetime],
    now: datetime.datetime,
) -> contributor_dashboard_stats_domain.QuestionTopicStatDict:
    """Computes practice question statistics for a topic.

    Args:
        topic_skill_ids: list(str). IDs of all skills in the topic.
        skills_by_id: dict(str, SkillOpportunityModel). Skill opportunities.
        in_review_questions_by_skill: dict(str, int). In-review counts.
        activity: dict(str, datetime). Most recent question activity by skill.
        now: datetime. Current UTC time.

    Returns:
        QuestionTopicStatDict. Question coverage metrics for the topic.
    """
    topic_skills = [
        skills_by_id[s_id] for s_id in topic_skill_ids if s_id in skills_by_id
    ]
    topic_skills_count = len(topic_skills)

    total_questions_submitted = 0
    total_questions_reviewed = 0
    capped_questions_submitted = 0
    capped_questions_reviewed = 0
    target_questions_count = topic_skills_count * MIN_QUESTIONS_PER_SKILL
    completed_skills = 0
    in_progress_skills = 0
    unstarted_skills = 0
    skill_stats_list: List[
        contributor_dashboard_stats_domain.SkillStatDict
    ] = []

    for skill in topic_skills:
        rev_questions = skill.question_count
        in_review_q = in_review_questions_by_skill.get(skill.id, 0)
        sub_questions = rev_questions + in_review_q

        total_questions_reviewed += rev_questions
        total_questions_submitted += sub_questions

        # Cap each skill's contribution at MIN_QUESTIONS_PER_SKILL so that
        # excess questions in one skill do not falsely inflate the topic's
        # overall completion percentage.
        capped_questions_reviewed += min(rev_questions, MIN_QUESTIONS_PER_SKILL)
        capped_questions_submitted += min(
            sub_questions, MIN_QUESTIONS_PER_SKILL
        )

        sub_pct = round(
            min(100.0, (sub_questions / MIN_QUESTIONS_PER_SKILL) * 100.0), 1
        )
        rev_pct = round(
            min(100.0, (rev_questions / MIN_QUESTIONS_PER_SKILL) * 100.0), 1
        )

        if rev_questions >= MIN_QUESTIONS_PER_SKILL:
            status = 'Completed'
            completed_skills += 1
        elif sub_questions > 0 or rev_questions > 0:
            status = 'In-Progress'
            in_progress_skills += 1
        else:
            status = 'Not Started'
            unstarted_skills += 1

        skill_stats_list.append(
            {
                'skill_id': skill.id,
                'skill_description': skill.skill_description,
                'submitted_questions_count': sub_questions,
                'reviewed_questions_count': rev_questions,
                'pending_review_count': in_review_q,
                'target_questions_count': MIN_QUESTIONS_PER_SKILL,
                'submission_percentage': sub_pct,
                'review_percentage': rev_pct,
                'status': status,
                'last_activity_date': _get_activity_date(
                    [activity[skill.id]] if skill.id in activity else [], now
                )[0],
            }
        )

    q_rev_pct = (
        round((capped_questions_reviewed / target_questions_count * 100.0), 1)
        if target_questions_count > 0
        else 0.0
    )
    q_sub_pct = (
        round((capped_questions_submitted / target_questions_count * 100.0), 1)
        if target_questions_count > 0
        else 0.0
    )
    is_q_completed = (
        completed_skills == topic_skills_count and topic_skills_count > 0
    )

    last_progress_date, is_stalled = _get_activity_date(
        [activity[skill.id] for skill in topic_skills if skill.id in activity],
        now,
    )
    question_stats: contributor_dashboard_stats_domain.QuestionTopicStatDict = {
        'total_skills_count': topic_skills_count,
        'last_progress_date': last_progress_date,
        'is_stalled': is_stalled,
        'total_questions_submitted': total_questions_submitted,
        'total_questions_reviewed': total_questions_reviewed,
        'capped_questions_submitted': capped_questions_submitted,
        'capped_questions_reviewed': capped_questions_reviewed,
        'pending_review_count': total_questions_submitted
        - total_questions_reviewed,
        'target_questions_count': target_questions_count,
        'skills_with_sufficient_questions_count': completed_skills,
        'completed_skills_count': completed_skills,
        'in_progress_skills_count': in_progress_skills,
        'unstarted_skills_count': unstarted_skills,
        'progress_percentage': q_rev_pct,
        'submission_progress_percentage': q_sub_pct,
        'is_topic_completed': is_q_completed,
        'skills': skill_stats_list,
    }
    return question_stats
