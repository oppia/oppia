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

"""Domain types for contributor dashboard stats page."""

from __future__ import annotations

from typing import Dict, List, Optional, TypedDict


class ChapterStatDict(TypedDict):
    """Dictionary representing individual chapter translation stats."""

    chapter_title: str
    content_count: int
    submitted_count: int
    pending_review_count: int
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
    last_progress_date: str
    is_stalled: bool
    language_name: str
    translated_cards_count: int
    submitted_cards_count: int
    pending_review_count: int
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
    pending_review_count: int
    target_questions_count: int
    submission_percentage: float
    review_percentage: float
    status: str
    last_activity_date: str


class QuestionTopicStatDict(TypedDict):
    """Dictionary representing question statistics for a topic."""

    total_skills_count: int
    last_progress_date: str
    is_stalled: bool
    total_questions_submitted: int
    total_questions_reviewed: int
    pending_review_count: int
    capped_questions_submitted: int
    capped_questions_reviewed: int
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
    question_stats: Optional[QuestionTopicStatDict]
    translation_stats_by_language: Dict[str, TranslationTopicLanguageStatDict]


class SummaryStatsDict(TypedDict):
    """Dictionary representing top-level contributor dashboard statistics."""

    total_topics_count: int
    total_chapters_count: int
    total_questions_count: int
    fully_translated_topics_count: int


class ContributorDashboardStatsDict(TypedDict):
    """Dictionary representing full contributor dashboard statistics payload."""

    selected_language_code: str
    classrooms: List[Dict[str, str]]
    topic_stats: List[TopicStatsDict]
    summary_stats: SummaryStatsDict
    supported_languages: List[Dict[str, str]]
