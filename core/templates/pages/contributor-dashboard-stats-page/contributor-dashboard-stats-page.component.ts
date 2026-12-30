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
import {
  ContributorDashboardStatsBackendApiService,
  ContributorDashboardStatsData,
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

  private latestRequestId: number = 0;
  private questionStatsRequest: Promise<ContributorDashboardStatsData> | null =
    null;

  selectedLanguageCode: string = '';
  searchQuery: string = '';

  expandedTopicIds: Set<string> = new Set<string>();
  showCompletedAccordion: boolean = false;

  constructor(
    private statsApiService: ContributorDashboardStatsBackendApiService
  ) {}

  ngOnInit(): Promise<void> {
    return this.loadStatsData();
  }

  async loadStatsData(languageCode?: string): Promise<void> {
    const requestId = ++this.latestRequestId;
    this.isLoading = true;
    this.hasError = false;
    try {
      if (!this.questionStatsRequest) {
        this.questionStatsRequest = this.statsApiService
          .fetchQuestionStatsDataAsync()
          .catch(error => {
            this.questionStatsRequest = null;
            throw error;
          });
      }
      const [data, questionData] = await Promise.all([
        this.statsApiService.fetchStatsDataAsync(languageCode, 'translations'),
        this.questionStatsRequest,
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

      this.selectedLanguageCode = data.selectedLanguageCode;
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
      this.collapseAllDropdownsAndDetails();
    }
  }

  onLanguageChange(newLang: string): void {
    this.selectedLanguageCode = newLang;
    this.collapseAllDropdownsAndDetails();
    this.loadStatsData(newLang);
  }

  setFilter(filter: FilterStatus): void {
    this.activeFilter = filter;
    this.collapseAllDropdownsAndDetails();
  }

  onSearchChange(): void {
    this.collapseAllDropdownsAndDetails();
  }

  collapseAllDropdownsAndDetails(): void {
    this.expandedTopicIds.clear();
    this.showCompletedAccordion = false;
  }

  getTopicStatus(
    topic: TopicStat
  ): 'completed' | 'stalled' | 'needs-review' | 'in-progress' | 'not-started' {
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
    if (subPct > revPct) {
      return 'needs-review';
    }
    return 'in-progress';
  }

  isTopicStalled(topic: TopicStat): boolean {
    return this.activeTab === 'questions'
      ? topic.questionStats?.isStalled ?? false
      : this.getTranslationStatsForTopic(topic)?.isStalled ?? false;
  }

  getTopicLastProgressDate(topic: TopicStat): string {
    return (
      (this.activeTab === 'questions'
        ? topic.questionStats?.lastProgressDate
        : this.getTranslationStatsForTopic(topic)?.lastProgressDate) || '—'
    );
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
    if (!topic || !topic.translationStatsByLanguage) {
      return null;
    }
    return topic.translationStatsByLanguage[this.selectedLanguageCode] || null;
  }

  // Filters topics based on active tab, search query, and filter status.
  getActionableTopics(): TopicStat[] {
    return this.getFilteredTopics().filter(t => !this.isTopicComplete(t));
  }

  getCompletedTopics(): TopicStat[] {
    return this.getFilteredTopics().filter(t => this.isTopicComplete(t));
  }

  isTopicComplete(topic: TopicStat): boolean {
    if (this.activeTab === 'translations') {
      const stats = this.getTranslationStatsForTopic(topic);
      return stats ? stats.isTopicCompleted : false;
    } else {
      return topic.questionStats ? topic.questionStats.isTopicCompleted : false;
    }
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
      topics = topics.filter(t => {
        const subPct = this.getTopicSubmissionPct(t);
        const revPct = this.getTopicReviewPct(t);
        return (subPct >= 70 && subPct < 100) || (revPct >= 70 && revPct < 100);
      });
    } else if (this.activeFilter === 'needs-review') {
      topics = topics.filter(t => {
        const subPct = this.getTopicSubmissionPct(t);
        const revPct = this.getTopicReviewPct(t);
        return subPct > revPct;
      });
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

      const aSub = this.getTopicSubmissionPct(a);
      const bSub = this.getTopicSubmissionPct(b);

      const aNear = aSub >= 70 && aSub < 100;
      const bNear = bSub >= 70 && bSub < 100;

      if (aNear && !bNear) {
        return -1;
      }
      if (!aNear && bNear) {
        return 1;
      }

      return bSub - aSub;
    });

    return topics;
  }

  getTopicSubmissionPct(topic: TopicStat): number {
    if (this.activeTab === 'translations') {
      const stats = this.getTranslationStatsForTopic(topic);
      return stats ? stats.submissionProgressPercentage : 0;
    } else {
      return topic.questionStats
        ? topic.questionStats.submissionProgressPercentage
        : 0;
    }
  }

  getTopicReviewPct(topic: TopicStat): number {
    if (this.activeTab === 'translations') {
      const stats = this.getTranslationStatsForTopic(topic);
      return stats ? stats.progressPercentage : 0;
    } else {
      return topic.questionStats ? topic.questionStats.progressPercentage : 0;
    }
  }
}
