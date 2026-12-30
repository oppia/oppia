// Copyright 2026 The Oppia Authors. All Rights Reserved.
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//      http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS-IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

/**
 * @fileoverview Backend API service for contributor dashboard stats page.
 */

import {HttpClient} from '@angular/common/http';
import {Injectable} from '@angular/core';

export interface ChapterStatBackendDict {
  chapter_title: string;
  content_count: number;
  submitted_count: number;
  pending_review_count: number;
  reviewed_count: number;
  submission_percentage: number;
  review_percentage: number;
  status: string;
  last_activity_date: string;
}

export interface ChapterStat {
  chapterTitle: string;
  contentCount: number;
  submittedCount: number;
  pendingReviewCount: number;
  reviewedCount: number;
  submissionPercentage: number;
  reviewPercentage: number;
  status: string;
  lastActivityDate: string;
}

export interface TranslationTopicLanguageStatBackendDict {
  language_code: string;
  last_progress_date: string;
  is_stalled: boolean;
  language_name: string;
  translated_cards_count: number;
  submitted_cards_count: number;
  pending_review_count: number;
  total_cards_count: number;
  completed_chapters_count: number;
  in_progress_chapters_count: number;
  unstarted_chapters_count: number;
  total_chapters_count: number;
  progress_percentage: number;
  submission_progress_percentage: number;
  is_topic_completed: boolean;
  chapters: ChapterStatBackendDict[];
}

export interface TranslationTopicLanguageStat {
  languageCode: string;
  lastProgressDate: string;
  isStalled: boolean;
  languageName: string;
  translatedCardsCount: number;
  submittedCardsCount: number;
  pendingReviewCount: number;
  totalCardsCount: number;
  completedChaptersCount: number;
  inProgressChaptersCount: number;
  unstartedChaptersCount: number;
  totalChaptersCount: number;
  progressPercentage: number;
  submissionProgressPercentage: number;
  isTopicCompleted: boolean;
  chapters: ChapterStat[];
}

export interface SkillStatBackendDict {
  skill_id: string;
  skill_description: string;
  submitted_questions_count: number;
  reviewed_questions_count: number;
  pending_review_count: number;
  target_questions_count: number;
  submission_percentage: number;
  review_percentage: number;
  status: string;
  last_activity_date: string;
}

export interface SkillStat {
  skillId: string;
  skillDescription: string;
  submittedQuestionsCount: number;
  reviewedQuestionsCount: number;
  pendingReviewCount: number;
  targetQuestionsCount: number;
  submissionPercentage: number;
  reviewPercentage: number;
  status: string;
  lastActivityDate: string;
}

export interface QuestionTopicStatBackendDict {
  total_skills_count: number;
  last_progress_date: string;
  is_stalled: boolean;
  total_questions_submitted: number;
  capped_questions_submitted: number;
  capped_questions_reviewed: number;
  total_questions_reviewed: number;
  pending_review_count: number;
  target_questions_count: number;
  skills_with_sufficient_questions_count: number;
  completed_skills_count: number;
  in_progress_skills_count: number;
  unstarted_skills_count: number;
  progress_percentage: number;
  submission_progress_percentage: number;
  is_topic_completed: boolean;
  skills: SkillStatBackendDict[];
}

export interface QuestionTopicStat {
  totalSkillsCount: number;
  lastProgressDate: string;
  isStalled: boolean;
  totalQuestionsSubmitted: number;
  cappedQuestionsSubmitted: number;
  cappedQuestionsReviewed: number;
  totalQuestionsReviewed: number;
  pendingReviewCount: number;
  targetQuestionsCount: number;
  skillsWithSufficientQuestionsCount: number;
  completedSkillsCount: number;
  inProgressSkillsCount: number;
  unstartedSkillsCount: number;
  progressPercentage: number;
  submissionProgressPercentage: number;
  isTopicCompleted: boolean;
  skills: SkillStat[];
}

export interface TopicStatBackendDict {
  topic_id: string;
  topic_name: string;
  total_chapters_count: number;
  total_cards_count: number;
  question_stats: QuestionTopicStatBackendDict | null;
  translation_stats_by_language: Record<
    string,
    TranslationTopicLanguageStatBackendDict
  >;
}

export interface TopicStat {
  topicId: string;
  topicName: string;
  totalChaptersCount: number;
  totalCardsCount: number;
  questionStats: QuestionTopicStat | null;
  translationStatsByLanguage: Record<string, TranslationTopicLanguageStat>;
}

export interface SummaryStatsBackendDict {
  total_topics_count: number;
  total_chapters_count: number;
  total_questions_count: number;
  fully_translated_topics_count: number;
}

export interface SummaryStats {
  totalTopicsCount: number;
  totalChaptersCount: number;
  totalQuestionsCount: number;
  fullyTranslatedTopicsCount: number;
}

export interface SupportedLanguageBackendDict {
  language_code: string;
  language_name: string;
}

export interface SupportedLanguage {
  languageCode: string;
  languageName: string;
}

export interface ClassroomOptionBackendDict {
  classroom_id: string;
  classroom_name: string;
}

export interface ClassroomOption {
  classroomId: string;
  classroomName: string;
}

export interface ContributorDashboardStatsBackendDict {
  selected_language_code: string;
  classrooms: ClassroomOptionBackendDict[];
  topic_stats: TopicStatBackendDict[];
  summary_stats: SummaryStatsBackendDict;
  supported_languages: SupportedLanguageBackendDict[];
}

export interface ContributorDashboardStatsData {
  selectedLanguageCode: string;
  classrooms: ClassroomOption[];
  topicStats: TopicStat[];
  summaryStats: SummaryStats;
  supportedLanguages: SupportedLanguage[];
}

@Injectable({
  providedIn: 'root',
})
export class ContributorDashboardStatsBackendApiService {
  constructor(private http: HttpClient) {}

  private convertChapterStat(backendDict: ChapterStatBackendDict): ChapterStat {
    return {
      chapterTitle: backendDict.chapter_title,
      contentCount: backendDict.content_count,
      submittedCount: backendDict.submitted_count,
      pendingReviewCount: backendDict.pending_review_count,
      reviewedCount: backendDict.reviewed_count,
      submissionPercentage: backendDict.submission_percentage,
      reviewPercentage: backendDict.review_percentage,
      status: backendDict.status,
      lastActivityDate: backendDict.last_activity_date,
    };
  }

  private convertTranslationStat(
    backendDict: TranslationTopicLanguageStatBackendDict
  ): TranslationTopicLanguageStat {
    return {
      languageCode: backendDict.language_code,
      lastProgressDate: backendDict.last_progress_date,
      isStalled: backendDict.is_stalled,
      languageName: backendDict.language_name,
      translatedCardsCount: backendDict.translated_cards_count,
      submittedCardsCount: backendDict.submitted_cards_count,
      pendingReviewCount: backendDict.pending_review_count,
      totalCardsCount: backendDict.total_cards_count,
      completedChaptersCount: backendDict.completed_chapters_count,
      inProgressChaptersCount: backendDict.in_progress_chapters_count,
      unstartedChaptersCount: backendDict.unstarted_chapters_count,
      totalChaptersCount: backendDict.total_chapters_count,
      progressPercentage: backendDict.progress_percentage,
      submissionProgressPercentage: backendDict.submission_progress_percentage,
      isTopicCompleted: backendDict.is_topic_completed,
      chapters: backendDict.chapters.map(chapter =>
        this.convertChapterStat(chapter)
      ),
    };
  }

  private convertSkillStat(backendDict: SkillStatBackendDict): SkillStat {
    return {
      skillId: backendDict.skill_id,
      skillDescription: backendDict.skill_description,
      submittedQuestionsCount: backendDict.submitted_questions_count,
      reviewedQuestionsCount: backendDict.reviewed_questions_count,
      pendingReviewCount: backendDict.pending_review_count,
      targetQuestionsCount: backendDict.target_questions_count,
      submissionPercentage: backendDict.submission_percentage,
      reviewPercentage: backendDict.review_percentage,
      status: backendDict.status,
      lastActivityDate: backendDict.last_activity_date,
    };
  }

  private convertQuestionStat(
    backendDict: QuestionTopicStatBackendDict
  ): QuestionTopicStat {
    return {
      totalSkillsCount: backendDict.total_skills_count,
      lastProgressDate: backendDict.last_progress_date,
      isStalled: backendDict.is_stalled,
      totalQuestionsSubmitted: backendDict.total_questions_submitted,
      cappedQuestionsSubmitted: backendDict.capped_questions_submitted,
      cappedQuestionsReviewed: backendDict.capped_questions_reviewed,
      totalQuestionsReviewed: backendDict.total_questions_reviewed,
      pendingReviewCount: backendDict.pending_review_count,
      targetQuestionsCount: backendDict.target_questions_count,
      skillsWithSufficientQuestionsCount:
        backendDict.skills_with_sufficient_questions_count,
      completedSkillsCount: backendDict.completed_skills_count,
      inProgressSkillsCount: backendDict.in_progress_skills_count,
      unstartedSkillsCount: backendDict.unstarted_skills_count,
      progressPercentage: backendDict.progress_percentage,
      submissionProgressPercentage: backendDict.submission_progress_percentage,
      isTopicCompleted: backendDict.is_topic_completed,
      skills: backendDict.skills.map(skill => this.convertSkillStat(skill)),
    };
  }

  private convertTopicStat(backendDict: TopicStatBackendDict): TopicStat {
    const translationStatsByLanguage: Record<
      string,
      TranslationTopicLanguageStat
    > = {};
    for (const [langCode, stat] of Object.entries(
      backendDict.translation_stats_by_language
    )) {
      translationStatsByLanguage[langCode] = this.convertTranslationStat(stat);
    }
    return {
      topicId: backendDict.topic_id,
      topicName: backendDict.topic_name,
      totalChaptersCount: backendDict.total_chapters_count,
      totalCardsCount: backendDict.total_cards_count,
      questionStats: backendDict.question_stats
        ? this.convertQuestionStat(backendDict.question_stats)
        : null,
      translationStatsByLanguage,
    };
  }

  private convertFromBackendDict(
    backendDict: ContributorDashboardStatsBackendDict
  ): ContributorDashboardStatsData {
    return {
      selectedLanguageCode: backendDict.selected_language_code,
      classrooms: backendDict.classrooms.map(classroom => ({
        classroomId: classroom.classroom_id,
        classroomName: classroom.classroom_name,
      })),
      topicStats: backendDict.topic_stats.map(topic =>
        this.convertTopicStat(topic)
      ),
      summaryStats: {
        totalTopicsCount: backendDict.summary_stats.total_topics_count,
        totalChaptersCount: backendDict.summary_stats.total_chapters_count,
        totalQuestionsCount: backendDict.summary_stats.total_questions_count,
        fullyTranslatedTopicsCount:
          backendDict.summary_stats.fully_translated_topics_count,
      },
      supportedLanguages: backendDict.supported_languages.map(lang => ({
        languageCode: lang.language_code,
        languageName: lang.language_name,
      })),
    };
  }

  fetchQuestionStatsDataAsync(
    classroomId?: string
  ): Promise<ContributorDashboardStatsData> {
    return this.fetchStatsDataAsync(undefined, 'questions', classroomId);
  }

  async fetchStatsDataAsync(
    languageCode?: string,
    section?: 'translations' | 'questions',
    classroomId?: string
  ): Promise<ContributorDashboardStatsData> {
    const params: Record<string, string> = {};
    if (languageCode) {
      params.language_code = languageCode;
    }
    if (section) {
      params.section = section;
    }
    if (classroomId) {
      params.classroom_id = classroomId;
    }
    const options = {params};
    return this.http
      .get<ContributorDashboardStatsBackendDict>(
        '/contributordashboardstatshandler/data',
        options
      )
      .toPromise()
      .then(response => this.convertFromBackendDict(response));
  }
}
