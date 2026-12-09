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

import datetime

from core import feconf
from core.constants import constants
from core.storage.opportunity import gae_models as opportunity_models
from core.storage.suggestion import gae_models as suggestion_models
from core.storage.topic import gae_models as topic_models

from typing import Dict, List, Optional, Sequence, Tuple, TypedDict


class ChapterStatDict(TypedDict):
    """Dictionary representing individual chapter translation stats."""

    chapter_title: str
    content_count: int
    submitted_count: int
    reviewed_count: int
    submission_percentage: float
    review_percentage: float
    status: str
    last_activity_date: str


class TranslationTopicLanguageStatDict(TypedDict):
    """Dictionary representing translation statistics for a topic in a specific
    language.
    """

    language_code: str
    language_name: str
    translated_cards_count: int
    submitted_cards_count: int
    total_cards_count: int
    completed_chapters_count: int
    in_progress_chapters_count: int
    unstarted_chapters_count: int
    total_chapters_count: int
    progress_percentage: float
    submission_progress_percentage: float
    is_topic_completed: bool
    chapters: List[ChapterStatDict]


class SkillStatDict(TypedDict):
    """Dictionary representing question stats for an individual skill."""

    skill_id: str
    skill_description: str
    submitted_questions_count: int
    reviewed_questions_count: int
    target_questions_count: int
    submission_percentage: float
    review_percentage: float
    status: str
    last_activity_date: str


class QuestionTopicStatDict(TypedDict):
    """Dictionary representing question statistics for a topic."""

    total_skills_count: int
    total_questions_submitted: int
    total_questions_reviewed: int
    target_questions_count: int
    skills_with_sufficient_questions_count: int
    completed_skills_count: int
    in_progress_skills_count: int
    unstarted_skills_count: int
    progress_percentage: float
    submission_progress_percentage: float
    is_topic_completed: bool
    skills: List[SkillStatDict]


class TopicStatsDict(TypedDict):
    """Dictionary representing overall contributor statistics for a topic."""

    topic_id: str
    topic_name: str
    total_chapters_count: int
    total_cards_count: int
    question_stats: QuestionTopicStatDict
    translation_stats_by_language: Dict[str, TranslationTopicLanguageStatDict]
    last_progress_date: str
    is_stalled: bool


class SummaryStatsDict(TypedDict):
    """Dictionary representing top-level contributor dashboard statistics."""

    total_topics_count: int
    total_chapters_count: int
    total_questions_count: int
    fully_translated_topics_count: int


class ContributorDashboardStatsDict(TypedDict):
    """Dictionary representing full contributor dashboard statistics payload."""

    topic_stats: List[TopicStatsDict]
    summary_stats: SummaryStatsDict
    supported_languages: List[Dict[str, str]]


DEFAULT_STATS_LANGUAGE_CODE = 'hi'
MIN_QUESTIONS_PER_SKILL = 10
STALLED_DAYS_THRESHOLD = 30


def _to_naive_utc(dt: datetime.datetime) -> datetime.datetime:
    """Converts a datetime to timezone-naive UTC."""
    return (
        dt.astimezone(datetime.timezone.utc).replace(tzinfo=None)
        if dt.tzinfo is not None
        else dt
    )


def _get_in_review_counts(
    target_lang_code: str,
) -> Tuple[Dict[str, int], Dict[str, int]]:
    """Fetches in-review translation and question suggestion counts.

    Args:
        target_lang_code: str. Language code to filter translation suggestions.

    Returns:
        tuple(dict, dict). Mapping of exp_id -> in-review translation count for
        target_lang_code, and skill_id -> in-review question count.
    """
    in_review_trans_by_exp: Dict[str, int] = {}
    in_review_questions_by_skill: Dict[str, int] = {}

    in_review_trans_sugs: Sequence[suggestion_models.GeneralSuggestionModel] = (
        suggestion_models.GeneralSuggestionModel.query(
            suggestion_models.GeneralSuggestionModel.status
            == suggestion_models.STATUS_IN_REVIEW,
            suggestion_models.GeneralSuggestionModel.language_code
            == target_lang_code,
            suggestion_models.GeneralSuggestionModel.suggestion_type
            == feconf.SUGGESTION_TYPE_TRANSLATE_CONTENT,
        ).fetch()
    )
    for sug in in_review_trans_sugs:
        if sug.target_id:
            in_review_trans_by_exp[sug.target_id] = (
                in_review_trans_by_exp.get(sug.target_id, 0) + 1
            )

    in_review_q_sugs: Sequence[suggestion_models.GeneralSuggestionModel] = (
        suggestion_models.GeneralSuggestionModel.query(
            suggestion_models.GeneralSuggestionModel.status
            == suggestion_models.STATUS_IN_REVIEW,
            suggestion_models.GeneralSuggestionModel.suggestion_type
            == feconf.SUGGESTION_TYPE_ADD_QUESTION,
        ).fetch()
    )
    for sug in in_review_q_sugs:
        if sug.target_id:
            in_review_questions_by_skill[sug.target_id] = (
                in_review_questions_by_skill.get(sug.target_id, 0) + 1
            )

    return in_review_trans_by_exp, in_review_questions_by_skill


def _build_translation_stats_for_topic(
    opps: List[opportunity_models.ExplorationOpportunitySummaryModel],
    lang_code: str,
    lang_name: str,
    topic_cards_count: int,
    topic_last_updated: datetime.datetime,
    in_review_trans_by_exp: Dict[str, int],
) -> TranslationTopicLanguageStatDict:
    """Computes translation statistics for a topic in a given language.

    Args:
        opps: list(ExplorationOpportunitySummaryModel). Topic opportunities.
        lang_code: str. Target language code.
        lang_name: str. Human-readable language name.
        topic_cards_count: int. Total translatable cards in the topic.
        topic_last_updated: datetime. Fallback timestamp for chapter activity.
        in_review_trans_by_exp: dict(str, int). In-review count per exp_id.

    Returns:
        TranslationTopicLanguageStatDict. Translation metrics for the topic.
    """
    completed_chapters = 0
    in_progress_chapters = 0
    unstarted_chapters = 0
    translated_cards = 0
    submitted_cards = 0
    chapter_stats: List[ChapterStatDict] = []

    for opp in opps:
        content_count = opp.content_count
        trans_counts = opp.translation_counts or {}
        accepted_count = trans_counts.get(lang_code, 0)
        in_review_count = in_review_trans_by_exp.get(opp.id, 0)
        sub_count = min(content_count, accepted_count + in_review_count)

        translated_cards += accepted_count
        submitted_cards += sub_count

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

        ch_updated = (
            opp.last_updated
            if hasattr(opp, 'last_updated') and opp.last_updated
            else topic_last_updated
        )
        chapter_stats.append(
            {
                'chapter_title': opp.chapter_title,
                'content_count': content_count,
                'submitted_count': sub_count,
                'reviewed_count': accepted_count,
                'submission_percentage': sub_pct,
                'review_percentage': rev_pct,
                'status': status,
                'last_activity_date': ch_updated.strftime('%Y-%m-%d'),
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

    return {
        'language_code': lang_code,
        'language_name': lang_name,
        'translated_cards_count': translated_cards,
        'submitted_cards_count': submitted_cards,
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
    topic: topic_models.TopicModel,
    skills_by_id: Dict[str, opportunity_models.SkillOpportunityModel],
    in_review_questions_by_skill: Dict[str, int],
    topic_last_updated: datetime.datetime,
) -> Tuple[QuestionTopicStatDict, int]:
    """Computes practice question statistics for a topic.

    Args:
        topic: TopicModel. The topic model.
        skills_by_id: dict(str, SkillOpportunityModel). Skill opportunities.
        in_review_questions_by_skill: dict(str, int). In-review counts.
        topic_last_updated: datetime. Fallback timestamp for skill activity.

    Returns:
        tuple(QuestionTopicStatDict, int). Question stats and total reviewed
        questions count for the topic.
    """
    topic_skill_ids = getattr(topic, 'uncategorized_skill_ids', [])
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
    skill_stats_list: List[SkillStatDict] = []

    for skill in topic_skills:
        rev_questions = skill.question_count
        in_review_q = in_review_questions_by_skill.get(skill.id, 0)
        sub_questions = rev_questions + in_review_q

        total_questions_reviewed += rev_questions
        total_questions_submitted += sub_questions

        # Cap each skill's contribution at MIN_QUESTIONS_PER_SKILL so that
        # excess questions in one skill do not falsely inflate the topic's
        # overall completion percentage.
        capped_questions_reviewed += min(
            rev_questions, MIN_QUESTIONS_PER_SKILL
        )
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

        s_updated = (
            skill.last_updated
            if hasattr(skill, 'last_updated') and skill.last_updated
            else topic_last_updated
        )
        skill_stats_list.append(
            {
                'skill_id': skill.id,
                'skill_description': skill.skill_description,
                'submitted_questions_count': sub_questions,
                'reviewed_questions_count': rev_questions,
                'target_questions_count': MIN_QUESTIONS_PER_SKILL,
                'submission_percentage': sub_pct,
                'review_percentage': rev_pct,
                'status': status,
                'last_activity_date': s_updated.strftime('%Y-%m-%d'),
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

    question_stats: QuestionTopicStatDict = {
        'total_skills_count': topic_skills_count,
        'total_questions_submitted': total_questions_submitted,
        'total_questions_reviewed': total_questions_reviewed,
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
    return question_stats, total_questions_reviewed


def get_contributor_dashboard_stats(
    language_code: Optional[str] = None,
) -> ContributorDashboardStatsDict:
    """Aggregates and calculates translation and practice question metrics for
    the public contributor dashboard stats page.

    Args:
        language_code: str or None. If provided, filters translation stats to
            this language code; otherwise uses DEFAULT_STATS_LANGUAGE_CODE.

    Returns:
        ContributorDashboardStatsDict. All topic, language, and question stats.
    """
    now = datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None)

    published_rights: Sequence[topic_models.TopicRightsModel] = (
        topic_models.TopicRightsModel.query(
            topic_models.TopicRightsModel.topic_is_published  # pylint: disable=singleton-comparison
            == True
        ).fetch()
    )
    published_topic_ids = {rights.id for rights in published_rights}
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

    all_exp_opps = list(
        opportunity_models.ExplorationOpportunitySummaryModel.get_all()
    )
    exp_opps_by_topic: Dict[
        str, List[opportunity_models.ExplorationOpportunitySummaryModel]
    ] = {}
    for opp in all_exp_opps:
        if opp.topic_id in published_topic_ids:
            exp_opps_by_topic.setdefault(opp.topic_id, []).append(opp)

    in_review_trans_by_exp, in_review_questions_by_skill = (
        _get_in_review_counts(target_lang_code)
    )

    all_skill_opps = list(opportunity_models.SkillOpportunityModel.get_all())
    skills_by_id = {s.id: s for s in all_skill_opps}

    topic_stats_list: List[TopicStatsDict] = []
    total_chapters_overall = 0
    total_questions_overall = 0

    for topic_id, topic in published_topics_by_id.items():
        opps = exp_opps_by_topic.get(topic_id, [])
        total_chapters_count = len(opps)
        total_chapters_overall += total_chapters_count
        topic_cards_count = sum(opp.content_count for opp in opps)

        topic_last_updated = _to_naive_utc(
            topic.last_updated
            if hasattr(topic, 'last_updated') and topic.last_updated
            else now
        )
        for opp in opps:
            if hasattr(opp, 'last_updated') and opp.last_updated:
                topic_last_updated = max(
                    topic_last_updated, _to_naive_utc(opp.last_updated)
                )

        is_stalled = (now - topic_last_updated).days > STALLED_DAYS_THRESHOLD
        translation_stats_by_lang = {
            target_lang_code: _build_translation_stats_for_topic(
                opps,
                target_lang_code,
                lang_name_by_code[target_lang_code],
                topic_cards_count,
                topic_last_updated,
                in_review_trans_by_exp,
            )
        }
        question_stats, topic_questions_reviewed = (
            _build_question_stats_for_topic(
                topic,
                skills_by_id,
                in_review_questions_by_skill,
                topic_last_updated,
            )
        )
        total_questions_overall += topic_questions_reviewed

        topic_stats_list.append(
            {
                'topic_id': topic_id,
                'topic_name': topic.name,
                'total_chapters_count': total_chapters_count,
                'total_cards_count': topic_cards_count,
                'question_stats': question_stats,
                'translation_stats_by_language': translation_stats_by_lang,
                'last_progress_date': topic_last_updated.strftime('%Y-%m-%d'),
                'is_stalled': is_stalled,
            }
        )

    # Sort topics near-complete first by default (highest non-100% completion first).
    topic_stats_list.sort(
        key=lambda t: (
            t['question_stats']['progress_percentage'] < 100.0,
            t['question_stats']['progress_percentage'],
        ),
        reverse=True,
    )

    fully_translated_count = sum(
        1
        for t in topic_stats_list
        if any(
            ts['is_topic_completed']
            for ts in t['translation_stats_by_language'].values()
        )
    )

    return {
        'topic_stats': topic_stats_list,
        'summary_stats': {
            'total_topics_count': len(topic_stats_list),
            'total_chapters_count': total_chapters_overall,
            'total_questions_count': total_questions_overall,
            'fully_translated_topics_count': fully_translated_count,
        },
        'supported_languages': supported_languages_list,
    }
