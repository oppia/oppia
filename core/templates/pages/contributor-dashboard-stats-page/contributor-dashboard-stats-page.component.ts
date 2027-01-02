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
 * @fileoverview Component for the contributor dashboard stats page.
 */

import {Component, OnInit} from '@angular/core';
import {AppConstants} from 'app.constants';
import {LocalStorageService} from 'services/local-storage.service';
import {
  ClassroomOption,
  ContributorDashboardStatsBackendApiService,
  ContributorDashboardStatsData,
  QuestionTopicStat,
  SummaryStats,
  SupportedLanguage,
  TopicStat,
  TranslationTopicLanguageStat,
} from './contributor-dashboard-stats-backend-api.service';

type ActiveTab = 'translations' | 'questions';
type FilterStatus =
  | 'all'
  | 'near-complete'
  | 'needs-review'
  | 'needs-contributor'
  | 'completed';

@Component({
  selector: 'oppia-contributor-dashboard-stats-page',
  templateUrl: './contributor-dashboard-stats-page.component.html',
  styleUrls: ['./contributor-dashboard-stats-page.component.css'],
})
export class ContributorDashboardStatsPageComponent implements OnInit {
  isLoading: boolean = true;
  hasError: boolean = false;
  activeTab: ActiveTab = 'translations';
  activeFilter: FilterStatus = 'all';

  topicStats: TopicStat[] = [];
  summaryStats: SummaryStats | null = null;
  supportedLanguages: SupportedLanguage[] = [];
  classrooms: ClassroomOption[] = [];
  selectedClassroomId: string = '';
  completedQuestionTopicsCount: number = 0;

  private latestRequestId: number = 0;
  private questionStatsRequests = new Map<
    string,
    Promise<ContributorDashboardStatsData>
  >();

  selectedLanguageCode: string = '';
  searchQuery: string = '';

  expandedTopicIds: Set<string> = new Set<string>();
  showCompletedAccordion: boolean = false;

  constructor(
    private statsApiService: ContributorDashboardStatsBackendApiService,
    private localStorageService: LocalStorageService
  ) {}

  ngOnInit(): Promise<void> {
    const savedLanguage =
      this.localStorageService.getLastSelectedStatsLanguageCode();
    const isSupported = AppConstants.SUPPORTED_AUDIO_LANGUAGES.some(
      language => language.id === savedLanguage
    );
    return this.loadStatsData(
      isSupported ? savedLanguage ?? undefined : undefined
    );
  }

  async loadStatsData(languageCode?: string): Promise<void> {
    const requestId = ++this.latestRequestId;
    this.isLoading = true;
    this.hasError = false;
    this.summaryStats = null;
    try {
      const classroomId = this.selectedClassroomId;
      let questionRequest = this.questionStatsRequests.get(classroomId);
      if (!questionRequest) {
        questionRequest = this.statsApiService
          .fetchQuestionStatsDataAsync(classroomId)
          .catch(error => {
            this.questionStatsRequests.delete(classroomId);
            throw error;
          });
        this.questionStatsRequests.set(classroomId, questionRequest);
      }
      const [data, questionData] = await Promise.all([
        this.statsApiService.fetchStatsDataAsync(
          languageCode,
          'translations',
          classroomId
        ),
        questionRequest,
      ]);
      if (requestId !== this.latestRequestId) {
        return;
      }
      const questionsByTopic = new Map(
        questionData.topicStats.map(topic => [
          topic.topicId,
          topic.questionStats,
        ])
      );
      this.topicStats = data.topicStats.map(topic => ({
        ...topic,
        questionStats: questionsByTopic.get(topic.topicId) ?? null,
      }));
      this.summaryStats = {
        ...data.summaryStats,
        totalQuestionsCount: questionData.summaryStats.totalQuestionsCount,
      };
      this.supportedLanguages = data.supportedLanguages;
      this.classrooms = data.classrooms;
      this.completedQuestionTopicsCount = this.topicStats.filter(
        topic => topic.questionStats?.isTopicCompleted
      ).length;

      this.selectedLanguageCode = data.selectedLanguageCode;
      this.localStorageService.updateLastSelectedStatsLanguageCode(
        this.selectedLanguageCode
      );
    } catch (error) {
      if (requestId === this.latestRequestId) {
        this.hasError = true;
      }
    } finally {
      if (requestId === this.latestRequestId) {
        this.isLoading = false;
      }
    }
  }

  setActiveTab(tab: ActiveTab): void {
    if (this.activeTab !== tab) {
      this.activeTab = tab;
      this.activeFilter = 'all';
      this.searchQuery = '';
      this.collapseAllDropdownsAndDetails();
      if (this.selectedClassroomId) {
        this.selectedClassroomId = '';
        this.loadStatsData(this.selectedLanguageCode || undefined);
      }
    }
  }

  trackByLanguageCode(index: number, language: SupportedLanguage): string {
    return language.languageCode;
  }

  trackByClassroomId(index: number, classroom: ClassroomOption): string {
    return classroom.classroomId;
  }

  onLanguageChange(newLang: string): void {
    this.selectedLanguageCode = newLang;
    this.localStorageService.updateLastSelectedStatsLanguageCode(newLang);
    this.collapseAllDropdownsAndDetails();
    this.loadStatsData(newLang);
  }

  onClassroomChange(classroomId: string): void {
    this.selectedClassroomId = classroomId;
    this.collapseAllDropdownsAndDetails();
    this.loadStatsData(this.selectedLanguageCode || undefined);
  }

  setFilter(filter: FilterStatus): void {
    this.activeFilter = filter;
    this.collapseAllDropdownsAndDetails();
    this.showCompletedAccordion = filter === 'completed';
  }

  onSearchChange(): void {
    this.collapseAllDropdownsAndDetails();
    this.showCompletedAccordion =
      this.activeFilter === 'completed' ||
      (this.searchQuery.trim().length > 0 &&
        this.getActionableTopics().length === 0 &&
        this.getCompletedTopics().length > 0);
  }

  collapseAllDropdownsAndDetails(): void {
    this.expandedTopicIds.clear();
    this.showCompletedAccordion = false;
  }

  getTopicStatus(
    topic: TopicStat
  ): 'completed' | 'stalled' | 'needs-review' | 'in-progress' | 'not-started' {
    if (this.getTopicPendingReviewCount(topic) > 0) {
      return 'needs-review';
    }
    if (this.isTopicComplete(topic)) {
      return 'completed';
    }
    const subPct = this.getTopicSubmissionPct(topic);
    const revPct = this.getTopicReviewPct(topic);
    if (subPct === 0 && revPct === 0) {
      return 'not-started';
    }
    if (this.isTopicStalled(topic)) {
      return 'stalled';
    }
    return 'in-progress';
  }

  private getActiveTopicStats(
    topic: TopicStat
  ): QuestionTopicStat | TranslationTopicLanguageStat | null {
    return this.activeTab === 'questions'
      ? topic.questionStats
      : this.getTranslationStatsForTopic(topic);
  }

  isTopicStalled(topic: TopicStat): boolean {
    const stats = this.getActiveTopicStats(topic);
    return stats !== null && stats.isStalled;
  }

  getTopicLastProgressDate(topic: TopicStat): string {
    const stats = this.getActiveTopicStats(topic);
    return stats && stats.lastProgressDate ? stats.lastProgressDate : '—';
  }

  hasRemainingTranslations(topic: TopicStat): boolean {
    const stats = this.getTranslationStatsForTopic(topic);
    return stats !== null && stats.submittedCardsCount < stats.totalCardsCount;
  }

  getTranslationTopicUrl(topic: TopicStat): string {
    const params = new URLSearchParams({
      active_tab: 'translate-text',
      language_code: this.selectedLanguageCode,
      topic_id: topic.topicId,
    });
    return '/contributor-dashboard?' + params.toString();
  }

  getBreakdownStatus(
    status: string,
    pendingReviewCount: number
  ): 'needs-review' | 'completed' | 'in-progress' | 'not-started' {
    if (pendingReviewCount > 0) {
      return 'needs-review';
    }
    if (status === 'Completed') {
      return 'completed';
    }
    return status === 'In-Progress' ? 'in-progress' : 'not-started';
  }

  getBreakdownStatusKey(status: string, pendingReviewCount: number): string {
    const statusKeys = {
      completed: 'I18N_CONTRIBUTOR_DASHBOARD_STATS_BADGE_COMPLETED',
      'needs-review':
        'I18N_CONTRIBUTOR_DASHBOARD_STATS_BADGE_SKILL_NEEDS_REVIEW',
      'in-progress': 'I18N_CONTRIBUTOR_DASHBOARD_STATS_BADGE_IN_PROGRESS',
      'not-started': 'I18N_CONTRIBUTOR_DASHBOARD_STATS_BADGE_NOT_STARTED',
    };
    return statusKeys[this.getBreakdownStatus(status, pendingReviewCount)];
  }

  getRemainingCount(target: number, submitted: number): number {
    return Math.max(0, target - submitted);
  }

  toggleTopicDetails(topicId: string): void {
    if (this.expandedTopicIds.has(topicId)) {
      this.expandedTopicIds.delete(topicId);
    } else {
      this.expandedTopicIds.add(topicId);
    }
  }

  isTopicExpanded(topicId: string): boolean {
    return this.expandedTopicIds.has(topicId);
  }

  toggleCompletedAccordion(): void {
    this.showCompletedAccordion = !this.showCompletedAccordion;
  }

  getSelectedLanguageName(): string {
    const lang = this.supportedLanguages.find(
      l => l.languageCode === this.selectedLanguageCode
    );
    return lang ? lang.languageName : this.selectedLanguageCode;
  }

  getTranslationStatsForTopic(
    topic: TopicStat | null
  ): TranslationTopicLanguageStat | null {
    if (!topic) {
      return null;
    }
    return topic.translationStatsByLanguage[this.selectedLanguageCode] || null;
  }

  private shouldShowInActionableList(topic: TopicStat): boolean {
    return (
      !this.isTopicComplete(topic) ||
      (this.activeFilter === 'needs-review' &&
        this.getTopicPendingReviewCount(topic) > 0)
    );
  }

  getActionableTopics(): TopicStat[] {
    return this.getFilteredTopics().filter(topic =>
      this.shouldShowInActionableList(topic)
    );
  }

  getCompletedTopics(): TopicStat[] {
    return this.getFilteredTopics().filter(
      topic => !this.shouldShowInActionableList(topic)
    );
  }

  isTopicComplete(topic: TopicStat): boolean {
    const stats = this.getActiveTopicStats(topic);
    return stats !== null && stats.isTopicCompleted;
  }

  private getFilteredTopics(): TopicStat[] {
    let topics = this.topicStats.filter(topic => {
      if (this.activeTab === 'questions') {
        return true;
      }
      const stats = this.getTranslationStatsForTopic(topic);
      return stats !== null && stats.totalChaptersCount > 0;
    });

    // Filter by topic search query.
    if (this.searchQuery.trim().length > 0) {
      const query = this.searchQuery.toLowerCase().trim();
      topics = topics.filter(t => t.topicName.toLowerCase().includes(query));
    }

    // Filter by status chip.
    if (this.activeFilter === 'near-complete') {
      topics = topics.filter(topic => this.isNearCompletion(topic));
    } else if (this.activeFilter === 'needs-review') {
      topics = topics.filter(
        topic => this.getTopicPendingReviewCount(topic) > 0
      );
    } else if (this.activeFilter === 'needs-contributor') {
      topics = topics.filter(t => {
        const subPct = this.getTopicSubmissionPct(t);
        return subPct < 70;
      });
    } else if (this.activeFilter === 'completed') {
      topics = topics.filter(t => this.isTopicComplete(t));
    }

    // Smart sort: Prioritize near-complete first (70% - 99%), followed by lower in-progress, then 0%, then completed.
    topics.sort((a, b) => {
      const aComplete = this.isTopicComplete(a);
      const bComplete = this.isTopicComplete(b);
      if (aComplete !== bComplete) {
        return aComplete ? 1 : -1;
      }

      const aNear = this.isNearCompletion(a);
      const bNear = this.isNearCompletion(b);
      if (aNear !== bNear) {
        return aNear ? -1 : 1;
      }
      return (
        this.getTopicReviewPct(b) - this.getTopicReviewPct(a) ||
        this.getTopicSubmissionPct(b) - this.getTopicSubmissionPct(a) ||
        a.topicName.localeCompare(b.topicName)
      );
    });

    return topics;
  }

  private isNearCompletion(topic: TopicStat): boolean {
    return (
      !this.isTopicComplete(topic) &&
      (this.getTopicSubmissionPct(topic) >= 70 ||
        this.getTopicReviewPct(topic) >= 70)
    );
  }

  getTopicPendingReviewCount(topic: TopicStat): number {
    const stats = this.getActiveTopicStats(topic);
    return stats ? stats.pendingReviewCount : 0;
  }

  getTopicSubmissionPct(topic: TopicStat): number {
    const stats = this.getActiveTopicStats(topic);
    return stats ? stats.submissionProgressPercentage : 0;
  }

  getTopicReviewPct(topic: TopicStat): number {
    const stats = this.getActiveTopicStats(topic);
    return stats ? stats.progressPercentage : 0;
  }
}
