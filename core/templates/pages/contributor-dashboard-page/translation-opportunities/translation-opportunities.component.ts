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
 * @fileoverview Component for the translation opportunities.
 */

import {
  Component,
  Injector,
  Input,
  OnChanges,
  OnInit,
  SimpleChanges,
} from '@angular/core';
import {NgbModal} from '@ng-bootstrap/ng-bootstrap';
import {UrlInterpolationService} from 'domain/utilities/url-interpolation.service';
import {AppConstants} from 'app.constants';
import {ContributorDashboardConstants} from 'pages/contributor-dashboard-page/contributor-dashboard-page.constants';
import {TranslationLanguageService} from 'pages/exploration-editor-page/translation-tab/services/translation-language.service';
import {TranslationTopicService} from 'pages/exploration-editor-page/translation-tab/services/translation-topic.service';
import {PageContextService} from 'services/page-context.service';
import {SiteAnalyticsService} from 'services/site-analytics.service';
import {UserService} from 'services/user.service';
import {
  TranslationModalComponent,
  TranslationOpportunity,
} from '../modal-templates/translation-modal.component';
import {
  ContributionOpportunitiesService,
  ExplorationOpportunitiesDict,
} from '../services/contribution-opportunities.service';
import {TranslateTextService} from '../services/translate-text.service';

@Component({
  selector: 'oppia-translation-opportunities',
  templateUrl: './translation-opportunities.component.html',
  styleUrls: ['./translation-opportunities.component.css'],
})
export class TranslationOpportunitiesComponent implements OnInit, OnChanges {
  // These properties are initialized using Angular lifecycle hooks
  // and we need to do non-null assertion. For more information, see
  // https://github.com/oppia/oppia/wiki/Guide-on-defining-types#ts-7-1
  @Input() activeEntityType: string =
    ContributorDashboardConstants.ENTITY_TYPE_SENTINEL_ALL;
  OPPIA_AVATAR_IMAGE_URL!: string;

  allOpportunities: {[id: string]: TranslationOpportunity} = {};
  userIsLoggedIn = false;
  opportunityType = 'translation';
  languageSelected = false;
  userIsReviewer = false;
  constructor(
    private readonly pageContextService: PageContextService,
    private readonly contributionOpportunitiesService: ContributionOpportunitiesService,
    private readonly modalService: NgbModal,
    private readonly siteAnalyticsService: SiteAnalyticsService,
    private readonly translationLanguageService: TranslationLanguageService,
    private readonly translationTopicService: TranslationTopicService,
    private readonly translateTextService: TranslateTextService,
    private readonly urlInterpolationService: UrlInterpolationService,
    private readonly userService: UserService,
    private readonly injector: Injector
  ) {}

  getOpportunitySummary(expId: string): TranslationOpportunity {
    return this.allOpportunities[expId];
  }

  getPresentableOpportunitiesData({
    opportunities,
    more,
  }: ExplorationOpportunitiesDict): {
    opportunitiesDicts: TranslationOpportunity[];
    more: boolean;
  } {
    const opportunitiesDicts: TranslationOpportunity[] = [];
    const untranslatableOpportunitiesDicts: TranslationOpportunity[] = [];
    for (const opportunity of opportunities) {
      const subheading = opportunity.getOpportunitySubheading();
      const heading = opportunity.getOpportunityHeading();
      const languageCode =
        this.translationLanguageService.getActiveLanguageCode();
      const reviewerOnlyContentCount =
        opportunity.getReviewerOnlyContentCount();
      let totalCount = opportunity.getContentCount();
      let translationsCount = opportunity.getTranslationsCount(languageCode);
      const inReviewCount =
        opportunity.getTranslationsInReviewCount(languageCode);
      let translationMissingReasons =
        opportunity.translationMissingReasons &&
        opportunity.translationMissingReasons[languageCode]
          ? opportunity.translationMissingReasons[languageCode]
          : [];

      if (
        translationMissingReasons.length === 0 &&
        translationsCount + inReviewCount < totalCount
      ) {
        translationMissingReasons = ['new'];
      }

      let progressPercentage = 0;
      if (totalCount > 0) {
        progressPercentage = Math.min(
          (translationsCount / totalCount) * 100,
          100
        );
      }

      const opportunityDict: TranslationOpportunity = {
        id: opportunity.getExplorationId(),
        heading: heading,
        subheading: subheading,
        progressPercentage: progressPercentage.toFixed(2),
        actionButtonTitle: 'Translate',
        inReviewCount: inReviewCount,
        totalCount: totalCount,
        translationsCount: translationsCount,
        reviewerOnlyContentCount: reviewerOnlyContentCount,
        userIsReviewer: this.userIsReviewer,
        // An opportunity's entity type comes from the opportunity itself, not
        // from the dashboard filter, since the filter can be set to "all".
        // Legacy opportunities carry no entity type and are always
        // explorations.
        entityType:
          opportunity.entityType || AppConstants.ENTITY_TYPE.EXPLORATION,
        translationMissingReasons: translationMissingReasons,
      };
      this.allOpportunities[opportunityDict.id] = opportunityDict;
      if (
        opportunityDict.translationsCount + opportunityDict.inReviewCount >=
        opportunityDict.totalCount
      ) {
        untranslatableOpportunitiesDicts.push(opportunityDict);
      } else {
        opportunitiesDicts.push(opportunityDict);
      }
    }
    opportunitiesDicts.push(...untranslatableOpportunitiesDicts);
    return {opportunitiesDicts, more};
  }

  onClickButton(expId: string): void {
    if (!this.userIsLoggedIn) {
      this.contributionOpportunitiesService.showRequiresLoginModal();
      return;
    }
    this.siteAnalyticsService.registerContributorDashboardSuggestEvent(
      'Translation'
    );
    const opportunity = this.getOpportunitySummary(expId);
    const modalRef = this.modalService.open(TranslationModalComponent, {
      size: 'lg',
      backdrop: 'static',
      injector: this.injector,
      // TODO(#12768): Remove the backdropClass & windowClass once the
      // rte-component-modal is migrated to Angular. Currently, the custom
      // class is used for correctly stacking AngularJS modal on top of
      // Angular modal.
      backdropClass: 'forced-modal-stack',
      windowClass: 'forced-modal-stack',
    });
    modalRef.componentInstance.opportunity = opportunity;

    modalRef.result.then(
      () => {
        this.contributionOpportunitiesService.reloadOpportunitiesEventEmitter.emit();
      },
      () => {
        this.contributionOpportunitiesService.reloadOpportunitiesEventEmitter.emit();
      }
    );
  }

  ngOnInit(): void {
    this.userService.getUserInfoAsync().then(userInfo => {
      this.userIsLoggedIn = userInfo.isLoggedIn();
    });

    const updateReviewerStatus = async () => {
      this.languageSelected = false;
      const activeLanguageCode =
        this.translationLanguageService.getActiveLanguageCode();
      if (activeLanguageCode) {
        const userContributionRights =
          await this.userService.getUserContributionRightsDataAsync();
        if (userContributionRights) {
          this.userIsReviewer =
            userContributionRights.can_review_translation_for_language_codes.includes(
              activeLanguageCode
            );
        }
        this.languageSelected = true;
      }
    };

    this.translationLanguageService.onActiveLanguageChanged.subscribe(
      async () => {
        await updateReviewerStatus();
      }
    );
    if (this.translationLanguageService.getActiveLanguageCode()) {
      updateReviewerStatus();
    } else {
      this.OPPIA_AVATAR_IMAGE_URL =
        this.urlInterpolationService.getStaticCopyrightedImageUrl(
          '/avatar/oppia_avatar_100px.svg'
        );
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes.activeEntityType && !changes.activeEntityType.isFirstChange()) {
      this.contributionOpportunitiesService.reloadOpportunitiesEventEmitter.emit();
    }
  }

  async loadMoreOpportunitiesAsync(): Promise<{
    opportunitiesDicts: TranslationOpportunity[];
    more: boolean;
  }> {
    return this.contributionOpportunitiesService
      .getMoreTranslationOpportunitiesAsync(
        this.translationLanguageService.getActiveLanguageCode(),
        this.translationTopicService.getActiveTopicId(),
        this.activeEntityType
      )
      .then(this.getPresentableOpportunitiesData.bind(this));
  }

  async loadOpportunitiesCountAsync(): Promise<number> {
    return this.contributionOpportunitiesService.getTranslationOpportunitiesCountAsync(
      this.translationLanguageService.getActiveLanguageCode(),
      this.translationTopicService.getActiveTopicId(),
      this.activeEntityType
    );
  }

  async loadOpportunitiesAsync(): Promise<{
    opportunitiesDicts: TranslationOpportunity[];
    more: boolean;
  }> {
    return this.contributionOpportunitiesService
      .getTranslationOpportunitiesAsync(
        this.translationLanguageService.getActiveLanguageCode(),
        this.translationTopicService.getActiveTopicId(),
        this.activeEntityType
      )
      .then(this.getPresentableOpportunitiesData.bind(this));
  }
}
