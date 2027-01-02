// Copyright 2023 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Component for the feedback Updates page.
 */

import {
  Component,
  OnInit,
  ChangeDetectorRef,
  ViewChild,
  ElementRef,
  HostListener,
  Input,
  OnChanges,
  SimpleChanges,
  ViewEncapsulation,
} from '@angular/core';
import {ContributorAdminStatsTable} from './contributor-dashboard-tables/contributor-admin-stats-table.component';
import {WindowRef} from 'services/contextual/window-ref.service';
import {animate, state, style, transition, trigger} from '@angular/animations';
import {
  ContributorDashboardAdminStatsBackendApiService,
  translationReviewersCount,
} from './services/contributor-dashboard-admin-stats-backend-api.service';
import {AppConstants} from 'app.constants';
import {ContributorAdminDashboardFilter} from './contributor-admin-dashboard-filter.model';
import {UserService} from 'services/user.service';
import {ContributorDashboardAdminBackendApiService} from './services/contributor-dashboard-admin-backend-api.service';
import {NgbModal} from '@ng-bootstrap/ng-bootstrap';
import {UsernameInputModal} from './username-input-modal/username-input-modal.component';
import {CdAdminQuestionRoleEditorModal} from './question-role-editor-modal/cd-admin-question-role-editor-modal.component';
import {CdAdminTranslationRoleEditorModal} from './translation-role-editor-modal/cd-admin-translation-role-editor-modal.component';
import isEqual from 'lodash/isEqual';
import {ISODatePickerAdapter} from 'services/iso-datepicker-adapter.service';
import {DateAdapter, MAT_DATE_FORMATS} from '@angular/material/core';
import {AlertsService} from 'services/alerts.service';

export interface LanguageChoice {
  id: string;
  language: string;
}
export interface TopicChoice {
  id: string;
  topic: string;
}
interface DateInputFormat {
  month: 'short';
  year: 'numeric';
  day: 'numeric';
}
const dateInputValue: DateInputFormat = {
  month: 'short',
  year: 'numeric',
  day: 'numeric',
};
export const PICK_FORMATS = {
  parse: {dateInput: dateInputValue},
  display: {
    dateInput: 'input',
    monthYearLabel: {year: 'numeric', month: 'short'},
    dateA11yLabel: {year: 'numeric', month: 'long', day: 'numeric'},
    monthYearA11yLabel: {year: 'numeric', month: 'long'},
  },
};
@Component({
  selector: 'contributor-admin-dashboard-page',
  styleUrls: ['./contributor-admin-dashboard-page.component.css'],
  templateUrl: './contributor-admin-dashboard-page.component.html',
  animations: [
    trigger('languageDropdownTrigger', [
      state('expanded', style({transform: 'rotate(180deg)'})),
      state('collapsed', style({transform: 'rotate(0)'})),
      transition('expanded => collapsed', animate('200ms ease-out')),
      transition('collapsed => expanded', animate('200ms ease-in')),
    ]),
  ],
  providers: [
    {provide: DateAdapter, useClass: ISODatePickerAdapter},
    {provide: MAT_DATE_FORMATS, useValue: PICK_FORMATS},
  ],
  encapsulation: ViewEncapsulation.None,
})
export class ContributorAdminDashboardPageComponent
  implements OnInit, OnChanges
{
  @Input() showTranslationConfigurationTab: boolean = false;

  @ViewChild(ContributorAdminStatsTable, {static: false})
  statsTable?: ContributorAdminStatsTable;

  @ViewChild('languageDropdown', {static: false})
  languageDropdownRef!: ElementRef;

  languageDropdownShown: boolean = false;
  activeTab!: string;
  TAB_NAME_TRANSLATION_SUBMITTER: string = 'Translation Submitter';
  TAB_NAME_TRANSLATION_REVIEWER: string = 'Translation Reviewer';
  TAB_NAME_QUESTION_SUBMITTER: string = 'Question Submitter';
  TAB_NAME_QUESTION_REVIEWER: string = 'Question Reviewer';
  TAB_NAME_TRANSLATION_COORDINATOR: string = 'Translation Coordinator';
  TAB_NAME_QUESTION_COORDINATOR: string = 'Question Coordinator';
  TAB_NAME_TRANSLATION_CONFIGURATION: string = 'Translation Configuration';
  ONE_DAY_IN_MILLIS: number = 24 * 60 * 60 * 1000;
  translationReviewersCountByLanguage!: translationReviewersCount;
  translationReviewersCount: number = 0;
  questionReviewersCount: number = 0;
  CONTRIBUTION_TYPES: string[] = [];
  selectedContributionType!: string;
  isQuestionCoordinator!: boolean;
  isTranslationCoordinator!: boolean;
  isTranslationAdmin: boolean = false;
  loadingMessage!: string;
  allTopicNames: string[] = [];
  today!: Date;
  lastDateToFilterUsersActivity!: Date;
  selectedTopicIds: string[] = [];
  selectedTopicNames: string[] = [];
  languageChoices: LanguageChoice[] = [];
  topics: TopicChoice[] = [];
  topicsAreFetched: string = 'false';
  filter: ContributorAdminDashboardFilter =
    ContributorAdminDashboardFilter.createDefault();

  selectedLanguage: LanguageChoice = {
    language: '',
    id: '',
  };

  constructor(
    private windowRef: WindowRef,
    private changeDetectorRef: ChangeDetectorRef,
    private contributorDashboardAdminStatsBackendApiService: ContributorDashboardAdminStatsBackendApiService,
    private userService: UserService,
    private contributorDashboardAdminBackendApiService: ContributorDashboardAdminBackendApiService,
    private modalService: NgbModal,
    private alertsService: AlertsService
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes.showTranslationConfigurationTab) {
      this.syncTranslationConfigurationTab();
    }
  }

  ngOnInit(): void {
    this.loadingMessage = 'Loading';
    this.activeTab = this.TAB_NAME_TRANSLATION_SUBMITTER;
    this.contributorDashboardAdminStatsBackendApiService
      .fetchCommunityStats()
      .then(
        response => {
          this.translationReviewersCountByLanguage =
            response.translation_reviewers_count;
          this.questionReviewersCount = response.question_reviewers_count;

          this.languageChoices = AppConstants.SUPPORTED_AUDIO_LANGUAGES.map(
            languageItem => {
              return {
                id: languageItem.id,
                language: this.putEnglishLanguageNameAtFront(
                  languageItem.description
                ),
              };
            }
          );

          this.userService.getUserInfoAsync().then(userInfo => {
            const username = userInfo.getUsername();

            if (username === null) {
              return;
            }
            this.today = new Date();
            this.lastDateToFilterUsersActivity = this.getDateNDaysAgo(90);
            this.isQuestionCoordinator = userInfo.isQuestionCoordinator();
            this.isTranslationCoordinator = userInfo.isTranslationCoordinator();
            this.isTranslationAdmin = userInfo.isTranslationAdmin();

            if (this.isTranslationCoordinator) {
              this.CONTRIBUTION_TYPES.push(
                this.TAB_NAME_TRANSLATION_SUBMITTER,
                this.TAB_NAME_TRANSLATION_REVIEWER
              );

              this.contributorDashboardAdminStatsBackendApiService
                .fetchAssignedLanguageIds(username)
                .then(response => {
                  this.languageChoices = this.languageChoices.filter(
                    languageItem => response.includes(languageItem.id)
                  );
                  this.selectedLanguage = this.languageChoices[0];
                  if (!this.selectedLanguage) {
                    throw new Error('No languages are assigned to user.');
                  }
                  this.translationReviewersCount =
                    this.translationReviewersCountByLanguage[
                      this.selectedLanguage.id
                    ];
                });
            }
            // Translation admins need this tab to reach the featured
            // languages editor, even if they are not translation coordinators.
            // This is kept outside the block above so that admin-only users do
            // not trigger the assigned-languages fetch.
            if (this.isTranslationCoordinator || this.isTranslationAdmin) {
              this.CONTRIBUTION_TYPES.push(
                this.TAB_NAME_TRANSLATION_COORDINATOR
              );
            }
            if (this.isQuestionCoordinator) {
              this.CONTRIBUTION_TYPES.push(
                this.TAB_NAME_QUESTION_SUBMITTER,
                this.TAB_NAME_QUESTION_REVIEWER,
                this.TAB_NAME_QUESTION_COORDINATOR
              );
            }

            this.syncTranslationConfigurationTab();

            this.createFilter();

            this.updateSelectedContributionType(this.CONTRIBUTION_TYPES[0]);

            this.loadingMessage = '';
            this.changeDetectorRef.detectChanges();

            this.contributorDashboardAdminStatsBackendApiService
              .fetchTopicChoices()
              .then(response => {
                this.topics = this.filterTopicChoices(response.flat());
                this.allTopicNames = this.topics.map(topic => topic.topic);
                this.applyTopicFilter();
                this.topicsAreFetched = 'true';
              });
          });
        },
        errorMessage => {
          this.alertsService.addWarning(
            errorMessage || 'Failed to fetch contributor stats.'
          );
        }
      );
  }

  isSubmitterTab(): boolean {
    return (
      this.activeTab === this.TAB_NAME_TRANSLATION_SUBMITTER ||
      this.activeTab === this.TAB_NAME_QUESTION_SUBMITTER
    );
  }

  isReviewerTab(): boolean {
    return (
      this.activeTab === this.TAB_NAME_TRANSLATION_REVIEWER ||
      this.activeTab === this.TAB_NAME_QUESTION_REVIEWER
    );
  }

  isCoordinatorTab(): boolean {
    return (
      this.activeTab === this.TAB_NAME_TRANSLATION_COORDINATOR ||
      this.activeTab === this.TAB_NAME_QUESTION_COORDINATOR
    );
  }

  shouldShowFeaturedLanguagesEditor(): boolean {
    return (
      this.isTranslationAdmin &&
      this.activeTab === this.TAB_NAME_TRANSLATION_COORDINATOR
    );
  }

  // Translation admins who are not coordinators can open the translation
  // coordinator tab (for the featured languages editor), but must not see or
  // fetch the coordinator stats.
  shouldShowStatsTable(): boolean {
    return (
      this.activeTab !== this.TAB_NAME_TRANSLATION_COORDINATOR ||
      this.isTranslationCoordinator
    );
  }

  filterTopicChoices(topic: TopicChoice[]): TopicChoice[] {
    let filteredTopic: TopicChoice[] = [];

    topic.forEach(topicItem => {
      let isTopicPresent: boolean = false;
      filteredTopic.forEach(filteredTopicItem => {
        if (filteredTopicItem.id === topicItem.id) {
          isTopicPresent = true;
        }
      });
      if (!isTopicPresent) {
        filteredTopic.push(topicItem);
      }
    });

    return filteredTopic;
  }

  private putEnglishLanguageNameAtFront(language: string): string {
    // Check if the language matches the expected format 'abc (something)'.
    const pattern = /(.*)\s*\(([a-zA-Z ]+)\)/;
    const match = language.match(pattern);
    if (!match) {
      return language;
    }
    const originalLanguageName = match[1].trim();
    const englishLanguageName = match[2].trim();
    return `${englishLanguageName} (${originalLanguageName})`;
  }

  toggleLanguageDropdown(): void {
    this.languageDropdownShown = !this.languageDropdownShown;
  }

  getDateNDaysAgo(numberOfDaysBeforeToday: number): Date {
    const today = new Date();
    return new Date(
      today.getTime() - this.ONE_DAY_IN_MILLIS * numberOfDaysBeforeToday
    );
  }

  getDaysSince(date: Date): number {
    const today = new Date();
    return Math.floor(
      (today.getTime() - new Date(date).getTime()) / this.ONE_DAY_IN_MILLIS
    );
  }

  isValidLastDate(selectedLastDate: Date): boolean {
    const today = new Date();
    return today.getTime() >= selectedLastDate.getTime();
  }

  createFilter(): void {
    const tempFilter = new ContributorAdminDashboardFilter(
      this.selectedTopicIds,
      this.selectedLanguage.id,
      null,
      this.getDaysSince(this.lastDateToFilterUsersActivity)
    );

    if (this.filter === undefined || !isEqual(tempFilter, this.filter)) {
      this.filter = tempFilter;
    }
  }

  changeLastDate(value: Date): void {
    if (!this.isValidLastDate(value)) {
      return;
    }
    this.lastDateToFilterUsersActivity = new Date(value);
    this.createFilter();
  }

  applyTopicFilter(): void {
    this.selectedTopicIds = this.selectedTopicNames.map(selectedTopic => {
      const matchingTopic = this.topics.find(
        topicChoice => topicChoice.topic === selectedTopic
      );
      if (!matchingTopic && this.selectedTopicNames.length) {
        throw new Error("Selected Topic Id doesn't match any valid topic.");
      }
      return matchingTopic ? matchingTopic.id : '';
    });
    this.createFilter();
  }

  selectLanguage(language: string): void {
    const currentOption: LanguageChoice = this.languageChoices.find(
      option => option.language === language
    ) || {
      language: 'English',
      id: 'en',
    };
    this.selectedLanguage = currentOption;
    this.translationReviewersCount =
      this.translationReviewersCountByLanguage[this.selectedLanguage.id];
    this.createFilter();
  }

  setActiveTab(tabName: string): void {
    this.createFilter();
    this.activeTab = tabName;
  }

  checkMobileView(): boolean {
    const nativeWindow = this.windowRef.nativeWindow;
    // On mobile devices, content wider than the screen can expand the layout
    // viewport and make innerWidth exceed the screen width. Without the cap,
    // this check oscillates and repeatedly re-creates the stats table.
    return (
      Math.min(nativeWindow.innerWidth, nativeWindow.screen.width) <
      AppConstants.CONTRIBUTOR_ADMIN_DASHBOARD_MOBILE_BREAKPOINT
    );
  }

  updateSelectedContributionType(selectedContributionType: string): void {
    this.selectedContributionType = selectedContributionType;
    this.setActiveTab(selectedContributionType);
  }

  private syncTranslationConfigurationTab(): void {
    const tabIndex = this.CONTRIBUTION_TYPES.indexOf(
      this.TAB_NAME_TRANSLATION_CONFIGURATION
    );
    if (this.showTranslationConfigurationTab && tabIndex === -1) {
      this.CONTRIBUTION_TYPES.push(this.TAB_NAME_TRANSLATION_CONFIGURATION);
      if (!this.selectedContributionType) {
        this.selectedContributionType = this.TAB_NAME_TRANSLATION_CONFIGURATION;
        this.activeTab = this.TAB_NAME_TRANSLATION_CONFIGURATION;
      }
      return;
    }

    if (!this.showTranslationConfigurationTab && tabIndex !== -1) {
      this.CONTRIBUTION_TYPES.splice(tabIndex, 1);
      if (
        this.selectedContributionType ===
        this.TAB_NAME_TRANSLATION_CONFIGURATION
      ) {
        this.selectedContributionType = this.CONTRIBUTION_TYPES[0] || '';
        this.activeTab = this.selectedContributionType;
      }
    }
  }

  refreshQuestionReviewersCount(): void {
    this.contributorDashboardAdminStatsBackendApiService
      .fetchCommunityStats()
      .then(response => {
        this.questionReviewersCount = response.question_reviewers_count;
      });
  }

  openUsernameInputModal(): void {
    const modalRef = this.modalService.open(UsernameInputModal);
    modalRef.componentInstance.activeTab = this.activeTab;
    modalRef.result.then(
      results => this.openRoleEditor(results),
      () => {
        // Note to developers:
        // This callback is triggered when the Cancel button is clicked.
        // No further action is needed.
      }
    );
  }

  openCdAdminQuestionRoleEditorModal(username: string): void {
    this.contributorDashboardAdminBackendApiService
      .contributionReviewerRightsAsync(username)
      .then(response => {
        const modelRef = this.modalService.open(CdAdminQuestionRoleEditorModal);
        modelRef.componentInstance.username = username;
        modelRef.componentInstance.rights = {
          isQuestionSubmitter: response.can_submit_questions,
          isQuestionReviewer: response.can_review_questions,
        };
        modelRef.result.then(
          async results => {
            await this.contributorDashboardAdminBackendApiService.updateQuestionRightsAsync(
              username,
              results.isQuestionSubmitter,
              results.isQuestionReviewer,
              response.can_submit_questions,
              response.can_review_questions
            );
            this.statsTable?.refreshPagination();
            this.refreshQuestionReviewersCount();
          },
          () => {
            // Note to developers:
            // This callback is triggered when the Cancel button is clicked.
            // No further action is needed.
          }
        );
      });
  }

  openCdAdminTranslationRoleEditorModal(username: string): void {
    this.contributorDashboardAdminBackendApiService
      .contributionReviewerRightsAsync(username)
      .then(response => {
        const modalRef = this.modalService.open(
          CdAdminTranslationRoleEditorModal
        );
        modalRef.componentInstance.username = username;
        modalRef.componentInstance.isTranslationSubmitter =
          this.activeTab === this.TAB_NAME_TRANSLATION_SUBMITTER;
        modalRef.componentInstance.assignedLanguageIds =
          this.activeTab === this.TAB_NAME_TRANSLATION_SUBMITTER
            ? response.can_submit_translation_for_language_codes
            : response.can_review_translation_for_language_codes;
        let languageIdToName: Record<string, string> = {};
        AppConstants.SUPPORTED_AUDIO_LANGUAGES.forEach(
          language => (languageIdToName[language.id] = language.description)
        );
        modalRef.componentInstance.languageIdToName = languageIdToName;
      });
  }

  openRoleEditor(username: string): void {
    if (
      this.activeTab === this.TAB_NAME_TRANSLATION_REVIEWER ||
      this.activeTab === this.TAB_NAME_TRANSLATION_SUBMITTER
    ) {
      this.openCdAdminTranslationRoleEditorModal(username);
    } else if (
      this.activeTab === this.TAB_NAME_QUESTION_SUBMITTER ||
      this.activeTab === this.TAB_NAME_QUESTION_REVIEWER
    ) {
      this.openCdAdminQuestionRoleEditorModal(username);
    }
  }

  /**
   * Close dropdown when outside elements are clicked
   * @param event mouse click event
   */
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const targetElement = event.target as HTMLElement;
    if (this.checkMobileView()) {
      return;
    }
    if (
      this.activeTab === this.TAB_NAME_TRANSLATION_SUBMITTER ||
      this.activeTab === this.TAB_NAME_TRANSLATION_REVIEWER
    ) {
      if (
        targetElement &&
        !this.languageDropdownRef.nativeElement.contains(targetElement)
      ) {
        this.languageDropdownShown = false;
      }
    }
  }
}
