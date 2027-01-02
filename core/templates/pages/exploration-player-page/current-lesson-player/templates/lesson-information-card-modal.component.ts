// Copyright 2022 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Component for lesson information card modal.
 */

import {Clipboard} from '@angular/cdk/clipboard';
import {Component} from '@angular/core';
import {NgbActiveModal, NgbModal} from '@ng-bootstrap/ng-bootstrap';
import {ConfirmOrCancelModal} from 'components/common-layout-directives/common-elements/confirm-or-cancel-modal.component';
import {StateCard} from 'domain/state_card/state-card.model';
import {
  LearnerExplorationSummaryBackendDict,
  TranslatableExplorationMetadataField,
} from 'domain/summary/learner-exploration-summary.model';
import {UrlService} from 'services/contextual/url.service';
import {UserService} from 'services/user.service';
import {WindowRef} from 'services/contextual/window-ref.service';
import {LocalStorageService} from 'services/local-storage.service';
import {PlayerPositionService} from 'pages/exploration-player-page/services/player-position.service';
import {
  I18nLanguageCodeService,
  TranslationKeyType,
} from 'services/i18n-language-code.service';
import {UrlInterpolationService} from 'domain/utilities/url-interpolation.service';
import {RatingComputationService} from 'components/ratings/rating-computation/rating-computation.service';
import {DateTimeFormatService} from 'services/date-time-format.service';
import {PlayerTranscriptService} from '../../services/player-transcript.service';
import {ProgressUrlService} from '../../services/progress-url.service';
import {ExplorationEngineService} from '../../services/exploration-engine.service';
import {CheckpointCelebrationUtilityService} from 'pages/exploration-player-page/services/checkpoint-celebration-utility.service';
import {SiteAnalyticsService} from 'services/site-analytics.service';
import {SignInEventService} from 'services/sign-in-event.service';
import {FocusManagerService} from 'services/stateful/focus-manager.service';
import {PlatformFeatureService} from 'services/platform-feature.service';
import {FeedbackModalType} from 'domain/feedback/feedback.model';
import {FeedbackModalComponent} from 'base-components/feedback-modal.component';
import {MatBottomSheet} from '@angular/material/bottom-sheet';
import {WindowDimensionsService} from 'services/contextual/window-dimensions.service';

interface ExplorationTagSummary {
  tagsToShow: string[];
  tagsInTooltip: string[];
}

const CHECKPOINT_STATUS_INCOMPLETE = 'incomplete';
const CHECKPOINT_STATUS_COMPLETED = 'completed';
const CHECKPOINT_STATUS_IN_PROGRESS = 'in-progress';
const EXPLORATION_STATUS_PRIVATE = 'private';
// Focus labels used with the oppiaFocusOn directive in the template.
const SAVE_PROGRESS_BUTTON_FOCUS_LABEL = 'saveProgressButton';
const SAVE_PROGRESS_MENU_FOCUS_LABEL = 'saveProgressMenuOpened';
const FOCUSABLE_ELEMENTS_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), ' +
  '[tabindex]:not([tabindex="-1"])';

@Component({
  selector: 'oppia-lesson-information-card-modal',
  templateUrl: './lesson-information-card-modal.component.html',
  styleUrls: ['./lesson-information-card-modal.component.css'],
})
export class LessonInformationCardModalComponent extends ConfirmOrCancelModal {
  // These properties below are initialized using Angular lifecycle hooks
  // where we need to do non-null assertion. For more information see
  // https://github.com/oppia/oppia/wiki/Guide-on-defining-types#ts-7-1
  expTitleTranslationKey!: string;
  expDescTranslationKey!: string;
  displayedCard!: StateCard;
  explorationId!: string;
  expTitle!: string;
  expDesc!: string;
  expCategory!: string;
  contributorNames!: string[];
  checkpointCount!: number;
  expInfo!: LearnerExplorationSummaryBackendDict;
  completedCheckpointsCount!: number;
  checkpointStatusArray!: string[];
  infoCardBackgroundCss!: {'background-color': string};
  infoCardBackgroundImageUrl!: string;
  averageRating!: number | null;
  numViews!: number;
  lastUpdatedString!: string;
  explorationIsPrivate!: boolean;
  explorationTags!: ExplorationTagSummary;
  // Unique progress tracking ID is null until the first state of the
  // exploration is loaded.
  loggedOutProgressUniqueUrlId!: string | null;
  loggedOutProgressUniqueUrl!: string;
  // The below property is defined only when the learner is on a
  // checkpointed state, and is undefined otherwise.
  translatedCongratulatoryCheckpointMessage!: string | undefined;
  userIsLoggedIn: boolean = false;
  lessonAuthorsSubmenuIsShown: boolean = false;
  saveProgressMenuIsShown: boolean = false;

  constructor(
    private ngbModal: NgbModal,
    private bottomSheet: MatBottomSheet,
    private windowDimensionsService: WindowDimensionsService,
    private ngbActiveModal: NgbActiveModal,
    private i18nLanguageCodeService: I18nLanguageCodeService,
    private urlInterpolationService: UrlInterpolationService,
    private ratingComputationService: RatingComputationService,
    private dateTimeFormatService: DateTimeFormatService,
    private clipboard: Clipboard,
    private urlService: UrlService,
    private userService: UserService,
    private windowRef: WindowRef,
    private explorationEngineService: ExplorationEngineService,
    private playerTranscriptService: PlayerTranscriptService,
    private localStorageService: LocalStorageService,
    private progressUrlService: ProgressUrlService,
    private checkpointCelebrationUtilityService: CheckpointCelebrationUtilityService,
    private playerPositionService: PlayerPositionService,
    private platformFeatureService: PlatformFeatureService,
    private siteAnalyticsService: SiteAnalyticsService,
    private signInEventService: SignInEventService,
    private focusManagerService: FocusManagerService
  ) {
    super(ngbActiveModal);
  }

  ngOnInit(): void {
    this.averageRating = this.ratingComputationService.computeAverageRating(
      this.expInfo.ratings
    );
    this.numViews = this.expInfo.num_views;
    this.lastUpdatedString = this.getLastUpdatedString(
      this.expInfo.last_updated_msec
    );
    this.explorationIsPrivate =
      this.expInfo.status === EXPLORATION_STATUS_PRIVATE;
    this.explorationTags = this.getExplorationTagsSummary(this.expInfo.tags);
    this.explorationId = this.expInfo.id;
    this.expTitle = this.expInfo.title;
    this.expCategory = this.expInfo.category;
    this.expDesc = this.expInfo.objective;
    this.infoCardBackgroundCss = {
      'background-color': this.expInfo.thumbnail_bg_color,
    };
    this.infoCardBackgroundImageUrl = this.expInfo.thumbnail_icon_url;

    this.expTitleTranslationKey =
      this.i18nLanguageCodeService.getExplorationTranslationKey(
        this.explorationId,
        TranslationKeyType.TITLE
      );
    this.expDescTranslationKey =
      this.i18nLanguageCodeService.getExplorationTranslationKey(
        this.explorationId,
        TranslationKeyType.DESCRIPTION
      );

    // This array is used to keep track of the status of each checkpoint,
    // i.e. whether it is completed, in-progress, or yet-to-be-completed by the
    // learner. This information is then used to display the progress bar
    // in the lesson info card.
    this.checkpointStatusArray = new Array(this.checkpointCount);
    for (let i = 0; i < this.completedCheckpointsCount; i++) {
      this.checkpointStatusArray[i] = CHECKPOINT_STATUS_COMPLETED;
    }
    // If not all checkpoints are completed, then the checkpoint immediately
    // following the last completed checkpoint is labeled 'in-progress'.
    if (this.checkpointCount > this.completedCheckpointsCount) {
      this.checkpointStatusArray[this.completedCheckpointsCount] =
        CHECKPOINT_STATUS_IN_PROGRESS;
    }
    for (
      let i = this.completedCheckpointsCount + 1;
      i < this.checkpointCount;
      i++
    ) {
      this.checkpointStatusArray[i] = CHECKPOINT_STATUS_INCOMPLETE;
    }
    this.loggedOutProgressUniqueUrlId =
      this.progressUrlService.getUniqueProgressUrlId();
    if (this.loggedOutProgressUniqueUrlId) {
      this.loggedOutProgressUniqueUrl =
        this.urlService.getOrigin() +
        '/progress/' +
        this.loggedOutProgressUniqueUrlId;
    }
    if (this.checkpointCelebrationUtilityService.getIsOnCheckpointedState()) {
      this.translatedCongratulatoryCheckpointMessage =
        this.checkpointCelebrationUtilityService.getCheckpointMessage(
          this.completedCheckpointsCount,
          this.checkpointCount
        );
    }
  }

  getCompletedProgressBarWidth(): number {
    if (this.completedCheckpointsCount === 0) {
      return 0;
    }
    const spaceBetweenEachNode = 100 / (this.checkpointCount - 1);
    return (
      (this.completedCheckpointsCount - 1) * spaceBetweenEachNode +
      spaceBetweenEachNode / 2
    );
  }

  getProgressPercentage(): string {
    if (this.completedCheckpointsCount === this.checkpointCount) {
      return '100';
    }
    if (this.completedCheckpointsCount === 0) {
      return '0';
    }
    const progressPercentage = Math.floor(
      (this.completedCheckpointsCount / this.checkpointCount) * 100
    );
    return progressPercentage.toString();
  }

  getExplorationTagsSummary(arrayOfTags: string[]): ExplorationTagSummary {
    let tagsToShow = [];
    let tagsInTooltip = [];
    let MAX_CHARS_TO_SHOW = 45;

    for (let i = 0; i < arrayOfTags.length; i++) {
      const newLength = (tagsToShow.toString() + arrayOfTags[i]).length;

      if (newLength < MAX_CHARS_TO_SHOW) {
        tagsToShow.push(arrayOfTags[i]);
      } else {
        tagsInTooltip.push(arrayOfTags[i]);
      }
    }

    return {
      tagsToShow: tagsToShow,
      tagsInTooltip: tagsInTooltip,
    };
  }

  getLastUpdatedString(millisSinceEpoch: number): string {
    return this.dateTimeFormatService.getLocaleAbbreviatedDatetimeString(
      millisSinceEpoch
    );
  }

  getStaticImageUrl(imageUrl: string): string {
    return this.urlInterpolationService.getStaticImageUrl(imageUrl);
  }

  private isMetadataFieldTranslatedByBackend(
    field: TranslatableExplorationMetadataField
  ): boolean {
    return (this.expInfo.translated_metadata_fields || []).includes(field);
  }

  isHackyExpTitleTranslationDisplayed(): boolean {
    return this.i18nLanguageCodeService.isHackyTranslationDisplayed(
      this.expTitleTranslationKey,
      this.isMetadataFieldTranslatedByBackend(
        TranslatableExplorationMetadataField.TITLE
      )
    );
  }

  isHackyExpDescTranslationDisplayed(): boolean {
    return this.i18nLanguageCodeService.isHackyTranslationDisplayed(
      this.expDescTranslationKey,
      this.isMetadataFieldTranslatedByBackend(
        TranslatableExplorationMetadataField.OBJECTIVE
      )
    );
  }

  isLanguageRTL(): boolean {
    return this.i18nLanguageCodeService.isCurrentLanguageRTL();
  }

  async saveLoggedOutProgress(): Promise<void> {
    if (!this.loggedOutProgressUniqueUrlId) {
      this.progressUrlService.setUniqueProgressUrlId().then(() => {
        this.loggedOutProgressUniqueUrlId =
          this.progressUrlService.getUniqueProgressUrlId();
        this.loggedOutProgressUniqueUrl =
          this.urlService.getOrigin() +
          '/progress/' +
          this.loggedOutProgressUniqueUrlId;
      });
    }
    this.saveProgressMenuIsShown = true;
    // The menu is rendered by *ngIf, so it only exists after the next change
    // detection cycle. FocusManagerService waits for that before focusing.
    this.focusManagerService.setFocus(SAVE_PROGRESS_MENU_FOCUS_LABEL);
  }

  onLoginButtonClicked(): void {
    this.userService.getLoginUrlAsync().then(loginUrl => {
      let urlId = this.loggedOutProgressUniqueUrlId;
      if (urlId === null) {
        throw new Error(
          'User should not be able to login if ' +
            'loggedOutProgressUniqueUrlId is not null.'
        );
      }
      this.signInEventService.onUserSignIn.emit();
      // TODO(#24754): Site Analytics should subscribe to AuthService's "onUserSignIn" event
      // rather than manually being triggered by buttons.
      this.siteAnalyticsService.registerStartLoginEvent(
        'lessonInformationCardModal'
      );
      this.localStorageService.updateUniqueProgressIdOfLoggedOutLearner(urlId);
      this.windowRef.nativeWindow.location.href = loginUrl;
    });
  }

  /**
   * Retrieves the indexes of cards that are marked as checkpoints.
   *
   * @returns {number[]} An array of indexes of cards. Each index corresponds to a card that is a checkpoint.
   */
  getCheckpointCardIndexes(): number[] {
    const checkpointCardIndexes: number[] = [];
    const numberOfCards = this.playerTranscriptService.getNumCards();

    for (let i = 0; i < numberOfCards; i++) {
      const stateName = this.playerTranscriptService.getCard(i).getStateName();
      const correspondingState =
        this.explorationEngineService.getStateFromStateName(stateName);
      if (correspondingState.cardIsCheckpoint) {
        checkpointCardIndexes.push(i);
      }
    }
    return checkpointCardIndexes;
  }

  /**
   * If the checkpoint is completed, this function returns the user to the checkpoint.
   *
   * @param {number} checkpointNumber - The number of the checkpoint to return to.
   * @returns {void} This function does not return a value. It changes the displayed card if the checkpoint is completed.
   */
  returnToCheckpointIfCompleted(checkpointNumber: number): void {
    const checkpointCardIndexes = this.getCheckpointCardIndexes();
    const cardIndex = checkpointCardIndexes[checkpointNumber];

    if (cardIndex === undefined) {
      console.error('No card index associated with this checkpoint.');
    }
    if (
      this.checkpointStatusArray[checkpointNumber] !==
      CHECKPOINT_STATUS_COMPLETED
    ) {
      return;
    } else {
      this.playerPositionService.setDisplayedCardIndex(cardIndex);
      this.playerPositionService.onActiveCardChanged.emit();
      this.ngbActiveModal.close();
    }
  }

  isWebFeedbackModalFeatureFlagEnabled(): boolean {
    return this.platformFeatureService.status.WebFeedbackModalEnabled.isEnabled;
  }

  showReportAnIssueModal(): void {
    if (this.isMobileScreenSize()) {
      this.bottomSheet.open(FeedbackModalComponent, {
        data: {feedbackModalType: FeedbackModalType.LESSON_ISSUE},
      });
      return;
    }
    const modalRef = this.ngbModal.open(FeedbackModalComponent, {
      backdrop: 'static',
    });

    modalRef.componentInstance.feedbackModalType =
      FeedbackModalType.LESSON_ISSUE;
  }

  showSendLessonFeedbackModal(): void {
    if (this.isMobileScreenSize()) {
      this.bottomSheet.open(FeedbackModalComponent, {
        data: {feedbackModalType: FeedbackModalType.LESSON_FEEDBACK},
      });
      return;
    }

    const modalRef = this.ngbModal.open(FeedbackModalComponent, {
      backdrop: 'static',
    });

    modalRef.componentInstance.feedbackModalType =
      FeedbackModalType.LESSON_FEEDBACK;
  }

  isMobileScreenSize(): boolean {
    return this.windowDimensionsService.isWindowNarrow();
  }

  closeSaveProgressMenu(): void {
    this.saveProgressMenuIsShown = false;
    this.focusManagerService.setFocus(SAVE_PROGRESS_BUTTON_FOCUS_LABEL);
  }

  /**
   * Keeps keyboard focus inside the save progress menu while it is open, so
   * that Tab and Shift+Tab do not move focus to the lesson information card
   * that is hidden behind the menu's backdrop.
   *
   * @param {KeyboardEvent} event - The keydown event fired inside the menu.
   */
  keepFocusInsideSaveProgressMenu(event: KeyboardEvent): void {
    if (event.key !== 'Tab') {
      return;
    }
    const menu = event.currentTarget as HTMLElement;
    const focusableElements = Array.from(
      menu.querySelectorAll<HTMLElement>(FOCUSABLE_ELEMENTS_SELECTOR)
    );
    const firstFocusableElement = focusableElements[0];
    const lastFocusableElement =
      focusableElements[focusableElements.length - 1];
    const activeElement = document.activeElement;
    let elementToFocus: HTMLElement | null = null;
    if (event.shiftKey && activeElement === firstFocusableElement) {
      elementToFocus = lastFocusableElement;
    } else if (!event.shiftKey && activeElement === lastFocusableElement) {
      elementToFocus = firstFocusableElement;
    }
    if (elementToFocus === null) {
      return;
    }
    elementToFocus.focus();
    event.preventDefault();
    // The surrounding ngbModal has its own focus trap, which would otherwise
    // move focus to the first or last element of the whole modal.
    event.stopPropagation();
  }
}
