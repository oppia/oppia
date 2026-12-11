// Copyright 2020 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Component for an exploration summary tile.
 */

import {
  Component,
  Input,
  OnDestroy,
  OnInit,
  ChangeDetectionStrategy,
} from '@angular/core';

import {AppConstants} from 'app.constants';
import {RatingComputationService} from 'components/ratings/rating-computation/rating-computation.service';
import {
  ExplorationRatings,
  TranslatableExplorationMetadataField,
} from 'domain/summary/learner-exploration-summary.model';
import {UrlInterpolationService} from 'domain/utilities/url-interpolation.service';
import {UrlService} from 'services/contextual/url.service';
import {WindowRef} from 'services/contextual/window-ref.service';
import {DateTimeFormatService} from 'services/date-time-format.service';
import {UserService} from 'services/user.service';
import {WindowDimensionsService} from 'services/contextual/window-dimensions.service';
import {Subscription} from 'rxjs';
import {HumanReadableContributorsSummary} from 'domain/summary/creator-exploration-summary.model';
import {
  I18nLanguageCodeService,
  TranslationKeyType,
} from 'services/i18n-language-code.service';

import {PlatformFeatureService} from 'services/platform-feature.service';

// This is what the backend sends for an exploration that nobody has rated yet.
// 'RatingComputationService.areRatingsShown()' treats it as "no rating", so
// using it as the default keeps the tile from having to handle 'undefined'.
const NO_RATINGS: ExplorationRatings = {
  1: 0,
  2: 0,
  3: 0,
  4: 0,
  5: 0,
};

@Component({
  selector: 'oppia-exploration-summary-tile',
  templateUrl: './exploration-summary-tile.component.html',
  styleUrls: ['./exploration-summary-tile.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class ExplorationSummaryTileComponent implements OnInit, OnDestroy {
  // These properties are initialized using Angular lifecycle hooks
  // and we need to do non-null assertion. For more information, see
  // https://github.com/oppia/oppia/wiki/Guide-on-defining-types#ts-7-1
  @Input() collectionId!: string;
  @Input() explorationId!: string;
  @Input() explorationTitle!: string;
  @Input() lastUpdatedMsec!: number;
  @Input() numViews!: number;
  @Input() objective!: string;
  @Input() category!: string;
  // An exploration that nobody has rated yet has all-zero rating counts,
  // which is what the backend sends in that case. Callers that have no
  // ratings at all (for example collections) pass null instead, so this
  // input accepts null and 'getAverageRating()' falls back to the all-zero
  // map.
  @Input() ratings: ExplorationRatings | null = {...NO_RATINGS};
  @Input() contributorsSummary!: HumanReadableContributorsSummary;
  @Input() thumbnailIconUrl!: string;
  @Input() thumbnailBgColor!: string;
  // If this is not null, the new exploration opens in a new window when
  // the summary tile is clicked.
  @Input() openInNewWindow!: string;
  @Input() parentExplorationIds!: string[];
  // If the screen width is below the threshold defined here, the mobile
  // version of the summary tile is displayed. This attribute is optional:
  // if it is not specified, it is treated as 0, which means that the
  // desktop version of the summary tile is always displayed.
  @Input() mobileCutoffPx!: number;
  @Input() isCommunityOwned: boolean = false;
  // If this is true, collection preview tile for mobile
  // will be displayed.
  @Input() isCollectionPreviewTile: boolean = false;
  @Input() isPlaylistTile: boolean = false;
  @Input() isContainerNarrow: boolean = false;
  @Input() isOwnedByCurrentUser: boolean = false;
  @Input() tags: string[] = [];
  // The metadata fields that the backend already returned translated into the
  // learner's site language. Fields that are absent are still in English, so
  // the hardcoded translation bundle is used for them instead.
  @Input() translatedMetadataFields: TranslatableExplorationMetadataField[] =
    [];

  activityType!: string;
  resizeSubscription!: Subscription;
  explorationIsCurrentlyHoveredOver: boolean = false;
  isWindowLarge: boolean = false;
  userIsLoggedIn: boolean = false;
  isRefresherExploration: boolean = false;
  contributors!: object;
  // A null value for 'lastUpdatedDateTime' and 'relativeLastUpdatedDateTime'
  // indicates that lastUpdatedMsecs received after component interactions
  // is empty or does not exist.
  lastUpdatedDateTime: string | null = null;
  relativeLastUpdatedDateTime: string | null = null;
  // 'avgRating' will be null if the exploration has no ratings.
  avgRating!: number | null;
  thumbnailIcon!: string;
  mobileCardToBeShown: boolean = false;
  expTitleTranslationKey!: string;
  expObjectiveTranslationKey!: string;

  constructor(
    private ratingComputationService: RatingComputationService,
    private urlInterpolationService: UrlInterpolationService,
    private urlService: UrlService,
    private platformFeatureService: PlatformFeatureService,
    private windowRef: WindowRef,
    private dateTimeFormatService: DateTimeFormatService,
    private userService: UserService,
    private windowDimensionsService: WindowDimensionsService,
    private i18nLanguageCodeService: I18nLanguageCodeService
  ) {}

  ngOnInit(): void {
    this.userService.getUserInfoAsync().then(userInfo => {
      this.userIsLoggedIn = userInfo.isLoggedIn();
    });
    this.activityType = AppConstants.ACTIVITY_TYPE_EXPLORATION;
    let contributorsSummary: HumanReadableContributorsSummary =
      this.contributorsSummary || {};
    this.contributors = Object.keys(contributorsSummary).sort(
      (contributorUsername1, contributorUsername2) => {
        let commitsOfContributor1 =
          contributorsSummary[contributorUsername1].num_commits;
        let commitsOfContributor2 =
          contributorsSummary[contributorUsername2].num_commits;
        return commitsOfContributor2 - commitsOfContributor1;
      }
    );

    this.isRefresherExploration = false;
    if (this.parentExplorationIds) {
      this.isRefresherExploration = this.parentExplorationIds.length > 0;
    }

    if (!this.mobileCutoffPx) {
      this.mobileCutoffPx = 0;
    }
    this.isWindowLarge =
      this.windowDimensionsService.getWidth() >= this.mobileCutoffPx;
    this.checkIfMobileCardToBeShown();

    this.resizeSubscription = this.windowDimensionsService
      .getResizeEvent()
      .subscribe(evt => {
        this.isWindowLarge =
          this.windowDimensionsService.getWidth() >= this.mobileCutoffPx;
        this.checkIfMobileCardToBeShown();
      });
    this.lastUpdatedDateTime = this.getLastUpdatedDatetime();
    this.relativeLastUpdatedDateTime = this.getRelativeLastUpdatedDateTime();
    this.avgRating = this.getAverageRating();
    this.thumbnailIcon = this.getCompleteThumbnailIconUrl();
    this.expTitleTranslationKey =
      this.i18nLanguageCodeService.getExplorationTranslationKey(
        this.explorationId,
        TranslationKeyType.TITLE
      );
    this.expObjectiveTranslationKey =
      this.i18nLanguageCodeService.getExplorationTranslationKey(
        this.explorationId,
        TranslationKeyType.DESCRIPTION
      );
  }

  ngOnDestroy(): void {
    if (this.resizeSubscription) {
      this.resizeSubscription.unsubscribe();
    }
  }

  checkIfMobileCardToBeShown(): void {
    let currentPageUrl = this.urlService.getPathname();
    this.mobileCardToBeShown =
      !this.isWindowLarge &&
      (currentPageUrl === '/community-library' ||
        currentPageUrl.includes('/explore') ||
        currentPageUrl.includes('/create'));
  }

  setHoverState(hoverState: boolean): void {
    this.explorationIsCurrentlyHoveredOver = hoverState;
  }

  loadParentExploration(): void {
    this.windowRef.nativeWindow.location.href = this.getExplorationLink();
  }

  // Function will return null when the exploration has no ratings.
  getAverageRating(): number | null {
    return this.ratingComputationService.computeAverageRating(
      this.ratings ?? NO_RATINGS
    );
  }

  // Function will return null when the property 'lastUpdatedMsecs' is null
  // or undefined.
  getLastUpdatedDatetime(): string | null {
    if (this.lastUpdatedMsec) {
      return this.dateTimeFormatService.getLocaleAbbreviatedDatetimeString(
        this.lastUpdatedMsec
      );
    }
    return null;
  }

  getRelativeLastUpdatedDateTime(): string | null {
    if (this.lastUpdatedMsec) {
      return this.dateTimeFormatService.getRelativeTimeFromNow(
        this.lastUpdatedMsec
      );
    }
    return null;
  }

  getExplorationLink(): string {
    if (!this.explorationId) {
      return '#';
    } else {
      let result = '/explore/' + this.explorationId;
      let urlParams = this.urlService.getUrlParams();
      let parentExplorationIds = this.parentExplorationIds;

      let collectionIdToAdd = this.collectionId;
      // Replace the collection ID with the one in the URL if it exists
      // in urlParams.
      if (parentExplorationIds && urlParams.hasOwnProperty('collection_id')) {
        collectionIdToAdd = urlParams.collection_id;
      }

      if (collectionIdToAdd) {
        result = this.urlService.addField(
          result,
          'collection_id',
          collectionIdToAdd
        );
      }
      if (parentExplorationIds) {
        for (let i = 0; i < parentExplorationIds.length - 1; i++) {
          result = this.urlService.addField(
            result,
            'parent',
            parentExplorationIds[i]
          );
        }
      }
      return result;
    }
  }

  getCompleteThumbnailIconUrl(): string {
    return this.urlInterpolationService.getStaticImageUrl(
      this.thumbnailIconUrl
    );
  }

  isHackyExpTitleTranslationDisplayed(): boolean {
    return this.i18nLanguageCodeService.isHackyTranslationDisplayed(
      this.expTitleTranslationKey,
      this.translatedMetadataFields.includes(
        TranslatableExplorationMetadataField.TITLE
      )
    );
  }

  isHackyExpObjectiveTranslationDisplayed(): boolean {
    return this.i18nLanguageCodeService.isHackyTranslationDisplayed(
      this.expObjectiveTranslationKey,
      this.translatedMetadataFields.includes(
        TranslatableExplorationMetadataField.OBJECTIVE
      )
    );
  }

  isInNewLessonPlayer(): boolean {
    const url = this.urlService.getPathname().split('/');
    return (
      url.includes('lesson') &&
      this.platformFeatureService.status.NewLessonPlayer.isEnabled
    );
  }
}
