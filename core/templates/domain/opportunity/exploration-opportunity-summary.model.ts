// Copyright 2019 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Frontend model for exploration opportunity summary.
 */

import {AppConstants} from 'app.constants';

export interface TranslationCountsDict {
  [languageCode: string]: number;
}

export interface TranslationMissingReasonsDict {
  [languageCode: string]: string[];
}

export interface ExplorationOpportunitySummaryBackendDict {
  id: string;
  topic_id: string;
  topic_name: string;
  story_title: string;
  chapter_title: string;
  content_count: number;
  translation_counts: TranslationCountsDict;
  translation_missing_reasons: TranslationMissingReasonsDict;
  translation_in_review_counts: TranslationCountsDict;
  language_code: string;
  is_pinned: boolean;
  reviewer_only_content_count: number;
}

export interface TranslationOpportunityCardInfoBackendDict {
  topic_ids: string[];
  entity_id: string;
  content_count: number;
  incomplete_translation_language_codes: string[];
  translation_counts: TranslationCountsDict;
  translation_missing_reasons: TranslationMissingReasonsDict;
  entity_type: string;
  topic_name: string;
  entity_description: string;
  is_pinned: boolean;
  currently_available_to_learners: boolean;
  translation_in_review_counts: TranslationCountsDict;
  story_title?: string | null;
  language_code?: string | null;
  reviewer_only_content_count?: number | null;
}

export class ExplorationOpportunitySummary {
  id: string;
  topicId: string;
  topicName: string;
  storyTitle: string;
  chapterTitle: string;
  contentCount: number;
  translationCounts: TranslationCountsDict;
  translationMissingReasons: TranslationMissingReasonsDict;
  translationInReviewCount: TranslationCountsDict;
  languageCode: string;
  isPinned: boolean;
  reviewerOnlyContentCount: number;
  entityType?: string;

  constructor(
    expId: string,
    topicId: string,
    topicName: string,
    storyTitle: string,
    chapterTitle: string,
    contentCount: number,
    translationCounts: TranslationCountsDict,
    translationMissingReasons: TranslationMissingReasonsDict,
    translationInReviewCount: TranslationCountsDict,
    languageCode: string,
    isPinned: boolean,
    reviewerOnlyContentCount: number,
    entityType?: string
  ) {
    this.id = expId;
    this.topicId = topicId;
    this.topicName = topicName;
    this.storyTitle = storyTitle;
    this.chapterTitle = chapterTitle;
    this.contentCount = contentCount;
    this.translationCounts = translationCounts;
    this.translationMissingReasons = translationMissingReasons;
    this.translationInReviewCount = translationInReviewCount;
    this.languageCode = languageCode;
    this.isPinned = isPinned;
    this.reviewerOnlyContentCount = reviewerOnlyContentCount;
    this.entityType = entityType;
  }

  static createFromBackendDict(
    backendDict: ExplorationOpportunitySummaryBackendDict
  ): ExplorationOpportunitySummary {
    return new ExplorationOpportunitySummary(
      backendDict.id,
      backendDict.topic_id,
      backendDict.topic_name,
      backendDict.story_title,
      backendDict.chapter_title,
      backendDict.content_count,
      backendDict.translation_counts,
      backendDict.translation_missing_reasons,
      backendDict.translation_in_review_counts,
      backendDict.language_code,
      backendDict.is_pinned,
      backendDict.reviewer_only_content_count
    );
  }

  static createFromBackendDictV2(
    backendDict: TranslationOpportunityCardInfoBackendDict
  ): ExplorationOpportunitySummary {
    return new ExplorationOpportunitySummary(
      backendDict.entity_id,
      // An opportunity can be linked to several topics. The first one is used
      // as its topic, since the backend also derives topic_name from the
      // first of these topics that it can find.
      backendDict.topic_ids.length > 0 ? backendDict.topic_ids[0] : '',
      backendDict.topic_name,
      backendDict.story_title || '',
      backendDict.entity_description,
      backendDict.content_count,
      backendDict.translation_counts,
      backendDict.translation_missing_reasons,
      backendDict.translation_in_review_counts,
      backendDict.language_code || AppConstants.DEFAULT_LANGUAGE_CODE,
      backendDict.is_pinned,
      backendDict.reviewer_only_content_count || 0,
      backendDict.entity_type
    );
  }

  getExplorationId(): string {
    return this.id;
  }

  getOpportunityHeading(): string {
    return this.chapterTitle;
  }

  getOpportunitySubheading(): string {
    if (this.entityType) {
      const formattedEntityType =
        this.entityType.charAt(0).toUpperCase() + this.entityType.slice(1);
      return formattedEntityType + ' - ' + this.topicName;
    }
    return this.storyTitle
      ? this.topicName + ' - ' + this.storyTitle
      : this.topicName;
  }

  getContentCount(): number {
    return this.contentCount;
  }

  getReviewerOnlyContentCount(): number {
    return this.reviewerOnlyContentCount;
  }

  getTranslationProgressPercentage(languageCode: string): number {
    let progressPercentage = 0;
    if (
      this.translationCounts.hasOwnProperty(languageCode) &&
      this.contentCount > 0
    ) {
      progressPercentage =
        (this.translationCounts[languageCode] / this.contentCount) * 100;
    }
    return progressPercentage;
  }

  getTranslationsInReviewCount(languageCode: string): number {
    let inReviewCount = 0;
    if (this.translationInReviewCount.hasOwnProperty(languageCode)) {
      inReviewCount = this.translationInReviewCount[languageCode];
    }
    return inReviewCount;
  }

  getTranslationsCount(languageCode: string): number {
    let translationsCount = 0;
    if (
      this.translationCounts.hasOwnProperty(languageCode) &&
      this.contentCount > 0
    ) {
      translationsCount = this.translationCounts[languageCode];
    }
    return translationsCount;
  }
}
