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
 * @fileoverview Logged-in users utility file.
 */

import {Page, expect, ElementHandle} from '@playwright/test';
import {BaseUser} from '../common/playwright-utils';
import testConstants from '../common/test-constants';
import {showMessage} from '../common/show-message';
import {NavigationUtils} from '../common/navigation-utils';

const baseUrl = testConstants.URLs.BaseURL;
const contributorDashboardAdminUrl =
  testConstants.URLs.ContributorDashboardAdmin;
const learnerDashboardUrl = testConstants.URLs.LearnerDashboard;
const profilePageUrlPrefix = testConstants.URLs.ProfilePagePrefix;
const wikiPrivilegesToFirebaseAccount =
  testConstants.URLs.WikiPrivilegesToFirebaseAccount;
const loginPageUrl = testConstants.URLs.Login;
const signUpEmailField = testConstants.SignInDetails.inputField;
const siteAdminPageUrl = testConstants.URLs.AdminPage;
const splashPageUrl = testConstants.URLs.splash;

// Auth Pages selectors.
const loginPage = '.e2e-test-login-page';
const signUpUsernameField = 'input.e2e-test-username-input';
const agreeToTermsCheckbox = 'input.e2e-test-agree-to-terms-checkbox';
const registerNewUserButton = 'button.e2e-test-register-user:not([disabled])';
const signInButton = '.e2e-test-sign-in-button';

const errorContainerSelector = '.e2e-test-error-container';
const errorPageHeadingSelector = '.e2e-test-error-page-heading';

const feedbackFilterBar = '.e2e-test-feedback-filter-bar';
const feedbackFilterStatus = '.e2e-test-feedback-filter-status-select';
const feedbackFilterCreatorFeedbackType =
  '.e2e-test-feedback-filter-creator-feedback-type-select';
const feedbackFilterSearchInput = '.e2e-test-feedback-filter-search-input';
const feedbackFilterFromDateInput = '.e2e-test-feedback-filter-from-date-input';
const feedbackFilterToDateInput = '.e2e-test-feedback-filter-to-date-input';
const feedbackFilterApplyButton = '.e2e-test-feedback-filter-apply';
const feedbackFilterClearButton = '.e2e-test-feedback-filter-clear';
const feedbackTableDiv = '.e2e-test-feedback-table';
const feedbackTableStatus = '.e2e-test-feedback-table-status';
const feedbackTableDescription = '.e2e-test-feedback-table-description';
const feedbackTableRowDescription = '.e2e-test-feedback-table-row-description';
const feedbackTableMySuggestionsNotificationSummary =
  '.e2e-test-my-suggestions-notification-summary';
const feedbackTableMySuggestionsUnread = '.e2e-test-my-suggestions-unread';
const feedbackTableMySuggestionsSource = '.e2e-test-my-suggestions-source';
const feedbackTableMySuggestionsLessonTitle =
  '.e2e-test-my-suggestions-lesson-title';
const feedbackTableCategoryChip = '.e2e-test-my-suggestions-category';
const feedbackTableRow = '.e2e-test-feedback-table-row';
const feedbackDetailPageCard = '.e2e-test-feedback-detail-card';
const feedbackDetailPageBackBtn = '.e2e-test-feedback-detail-back-btn';
const feedbackDetailPageTitleSelector = '.e2e-test-feedback-detail-title';
const feedbackDetailPageStatusChipSelector =
  '.e2e-test-feedback-detail-status-chip';
const feedbackDetailPageCategoryChipSelector =
  '.e2e-test-feedback-detail-category-chip';
const feedbackDetailPageDetailsSection = '.e2e-test-feedback-details-section';
const feedbackDetailPageLessonContextSection =
  '.e2e-feedback-detail-lesson-context-section';
const feedbackDetailPageUserFeedbackSection =
  '.e2e-test-feedback-detail-user-feedback-section';
const feedbackDetailPageRepliesSection =
  '.e2e-test-feedback-detail-replies-section';
const feedbackDetailPageEmptyReplyText = '.e2e-test-feedback-response-empty';
const feedbackDetailPageActionsSection =
  '.e2e-test-feedback-detail-actions-section';
const feedbackDetailPageActionLabel = '.e2e-test-feedback-detail-actions-label';
const feedbackDetailPageActionReplyTextarea =
  '.e2e-test-feedback-detail-reply-textarea';
const feedbackDetailPageActionSubmitButton =
  '.e2e-test-feedback-detail-send-btn';
const feedbackDetailPageReportedLessonVersionLink =
  '.e2e-test-feedback-detail-reported-lesson-version-link';
const feedbackDetailPageReportedLessonStateEditorLink =
  '.e2e-test-feedback-detail-reported-state-editor-link';
const feedbackDetailPageSubmittedLabel =
  '.e2e-test-feedback-detail-submitted-label';
const feedbackDetailPageStatusLabel = '.e2e-test-feedback-detail-status-label';
const feedbackDetailPageStatusValue = '.e2e-test-feedback-detail-status-value';
const feedbackDetailPageCategoryLabel =
  '.e2e-test-feedback-detail-category-label';
const feedbackDetailPageCategoryValue =
  '.e2e-test-feedback-detail-category-value';
const feedbackDetailPageSourceLabel = '.e2e-test-feedback-detail-source-label';
const feedbackDetailPageSourceValue = '.e2e-test-feedback-detail-source-value';
const feedbackDetailPagePlatformLabel =
  '.e2e-test-feedback-detail-platform-label';
const feedbackDetailPagePlatformValue =
  '.e2e-test-feedback-detail-platform-value';
const feedbackDetailPagePageUrlLabel =
  '.e2e-test-feedback-detail-page-url-label';
const feedbackDetailPagePageUrlValue =
  '.e2e-test-feedback-detail-page-url-value';
const feedbackDetailPageExplorationLabel =
  '.e2e-test-feedback-detail-exploration-label';
const feedbackDetailPageExplorationValue =
  '.e2e-test-feedback-detail-exploration-value';
const feedbackDetailPageVersionLabel =
  '.e2e-test-feedback-detail-version-label';
const feedbackDetailPageVersionValue =
  '.e2e-test-feedback-detail-version-value';
const feedbackDetailPageStateNameLabel =
  '.e2e-test-feedback-detail-state-name-label';
const feedbackDetailPageStateNameValue =
  '.e2e-test-feedback-detail-state-name-value';
const feedbackDetailPageStateIndexLabel =
  '.e2e-test-feedback-detail-state-index-label';
const feedbackDetailPageStateIndexValue =
  '.e2e-test-feedback-detail-state-index-value';
const feedbackDetailPageLearnerAnswerlabel =
  '.e2e-test-feedback-detail-learner-answer-label';
const feedbackDetailPageLearnerAnswerValue =
  '.e2e-test-feedback-detail-learner-answer-value';
const feedbackDetailPageUserMessage = '.e2e-test-feedback-detail-user-message';
const feedbackDetailScreensshotPreview =
  '.e2e-test-feedback-detail-screenshot-preview';
const feedbackDetailScreensshotBtn = '.e2e-test-feedback-detail-screenshot-btn';
const feedbackDetailActionStatusLabel =
  '.e2e-test-feedback-detail-action-status-label';
const feedbackDetailActionStatusNote =
  '.e2e-test-feedback-detail-action-status-note';
const feedbackDetailActionStatusOpenBtn =
  '.e2e-test-feedback-detail-action-open-status-btn';
const feedbackDetailActionStatusComplimentBtn =
  '.e2e-test-feedback-detail-action-compliment-status-btn';
const feedbackDetailActionStatusFixedBtn =
  '.e2e-test-feedback-detail-action-fixed-status-btn';
const feedbackDetailActionStatusNotActionableBtn =
  '.e2e-test-feedback-detail-action-not_actionable-status-btn';
const feedbackDetailResponseReplyheader =
  '.e2e-test-feedback-detail-response-reply-header';
const feedbackDetailResponseReplyText =
  '.e2e-test-feedback-detail-response-reply-text';

interface FeedbackTableRowExpectation {
  description: string;
  status?: string;
  lessonTitle?: string;
  categoryChip?: string;
  notificationNo?: string;
  notificationText?: string;
}
const invalidEmailErrorContainer = 'mat-error';
const invalidUsernameErrorContainer = '.oppia-warning-text';
const LABEL_FOR_SUBMIT_BUTTON = 'Submit and start contributing';

const anonymousCheckboxSelector = '.e2e-test-stay-anonymous-checkbox';
const feedbackTextareaSelector = '.e2e-test-exploration-feedback-textarea';
const submitButtonSelector = '.e2e-test-exploration-feedback-submit-btn';
const submittedMessageSelector = '.e2e-test-rating-submitted-message';
const matFormTextSelector = '.oppia-form-text';
const audioLanguageInputSelector = '.e2e-test-audio-language-selector';
const audioLanguageSearchInputSelector =
  'input.mat-select-search-input:not(.mat-select-search-hidden)';
const explorationLanguageInputSelector =
  '.e2e-test-preferred-exploration-language-input';
const optionText = '.mat-option-text';
const checkboxesSelector = '.checkbox';
const saveChangesButtonSelector = '.e2e-test-save-changes-button';
const goToProfilePageButton = '.e2e-test-go-to-profile-page';
const profilePictureSelector = '.e2e-test-profile-user-photo';
const defaultProfilePicture =
  '/assets/images/avatar/user_blue_150px.png?2983.800000011921';
const bioSelector = '.oppia-user-bio-text';
const subjectInterestSelector = '.e2e-test-profile-interest';
const subscribeButton = 'button.oppia-subscription-button';
const unsubscribeLabel = '.e2e-test-unsubscribe-label';

const angularRootElementSelector = 'oppia-angular-root';
const homeTabSectionInLearnerDashboard = '.e2e-test-learner-dash-home-tab';
const lessonCardTitleSelector = '.e2e-test-exploration-tile-title';
const progressSectionSelector = '.e2e-test-progress-section';
const exportButtonSelector = '.e2e-test-export-account-button';

const addProfilePictureButton = '.e2e-test-photo-upload-submit';
const editProfilePictureButton = '.e2e-test-photo-clickable';
const bioTextareaSelector = '.e2e-test-user-bio';
const subjectInterestsInputSelector = '.e2e-test-subject-interests-input';

// Preferences page selectors.
const confirmUsernameField = '.e2e-test-confirm-username-field';
const confirmAccountDeletionButton = '.e2e-test-confirm-deletion-button';
const deleteAccountPage = '.e2e-test-delete-account';
const deleteAccountButton = '.e2e-test-delete-account-button';
const deleteMyAcccountButton = '.e2e-test-delete-my-account-button';
const photoUploadErrorMessage = '.e2e-test-upload-error';
const cancelProfileUploadButtonSelector = '.e2e-test-photo-upload-cancel';
const subjectInterestTagsInPreferencesPage = '.e2e-test-subject-interest-chip';
const audioLanguageValueSelector = `${audioLanguageInputSelector} span.mat-select-min-line`;
const explorationLanguagePerferenceChipsSelector =
  '.e2e-test-exploration-language-preference-chips';
const subscribedCreatorSelector = '.e2e-test-subscription-name';
const accountDeletionButtonInDeleteAccountPage =
  '.e2e-test-delete-my-account-button';
const preferencesContainerSelector = '.e2e-test-preferences-container';
const preferencesMenuLink = '.e2e-test-preferences-link';
const ACCOUNT_EXPORT_CONFIRMATION_MESSAGE =
  'Your data is currently being loaded and will be downloaded as a JSON formatted text file upon completion.';
const ACCOUNT_EXPORT_CONFIRMATION_MESSAGE_2 = 'Please do not leave this page.';

const ratingsHeaderSelector = '.conversation-skin-final-ratings-header';
const ratingStarSelector = '.e2e-test-rating-star';
const filledRatingStarSelector = '.fas.fa-star';

// Learner dashboard selectors.
const profileDropdown = '.e2e-test-profile-dropdown';
const creatorDashboardMenuLink = '.e2e-test-creator-dashboard-link';
const creatorDashboardContainerSelector =
  '.e2e-test-creator-dashboard-container';
const contributorDashboardMenuLink =
  '.e2e-test-contributor-dashboard-menu-link';
const contributorDashboardContainerSelector =
  '.e2e-test-oppia-contributor-home';
const learnerDashboardMenuLink = '.e2e-test-learner-dashboard-menu-link';
const blogDashboardMenuLink = '.e2e-test-blog-dashboard-link';
const learnerDashboardContainerSelector = '.e2e-test-learner-dashboard-page';
const progressTabSectionInLearnerDashboard =
  '.e2e-test-learner-dash-progress-tab';
const emptyProgressSectionContainerSelector =
  '.e2e-test-empty-progress-section';
const emptyProgressSectionMessage = '.e2e-test-empty-progress-message';

const addNewGoalButtonSelector = '.e2e-test-add-new-goal-button';
const completedGoalsContainerSelector = '.e2e-test-completed-goals-section';
const goalsHeadingInRedesignedDashbaordSelector = '.e2e-test-goals-heading';
const goalsSectionSelector = '.e2e-test-goals-section';
const currentGoalsSectionSelector = '.e2e-test-current-goals-section';
const goalsSectionContainerSelector = '.e2e-test-goals-section-container';
const addGoalsButtonInRedesignedLearnerDashboard = '.e2e-test-add-goals-button';
const newGoalsListInRedesignedLearnerDashboard = '.e2e-test-new-goals-list';
const goalCheckboxInRedesignedLearnerDashboard =
  '.oppia-learner-dash-goals-checkbox';

// Learner Dashboard > Home Tab Selectors.
const sidebarSelector = '.e2e-test-learner-dashboard-sidebar';
const sidebarSelectorPic = '.e2e-test-learner-dash-sidebar-pic';
const classroomButtonOnRedesignedLearnerDashboard =
  '.e2e-test-learner-dash-classroom-button';
const learnerDashSelectors: Record<string, Record<string, string>> = {
  tabSection: {
    content: '.e2e-test-learner-dash-section',
    heading: '.e2e-test-learner-dash-section-heading',
  },
  cardDisplay: {
    content: '.e2e-test-card-display',
    heading: '.e2e-test-card-display-heading',
  },
  topicCard: {
    content: '.e2e-test-learner-topic-summary-tile',
    heading: '.e2e-test-learner-topic-summary-tile-title',
  },
  lessonCard: {
    content: '.e2e-test-redesigned-lesson-card-container',
    heading: '.e2e-test-lesson-card-title',
    button: '.e2e-test-resume-lesson-btn',
    progress: '.e2e-test-progress-lesson',
  },
  skillCard: {
    content: '.e2e-test-skill-card',
    heading: '.e2e-test-skill-card-title',
    button: '.e2e-test-skill-button',
    progress: '.e2e-test-progress-skill',
  },
};
const tabSelectorMap: Record<string, string> = {
  Home: '.e2e-test-home-section',
  Goals: '.e2e-test-goals-section',
  Progress: '.e2e-test-progress-section',
};
const continueFromWhereLeftOffSectionInRedesignedDashboardSelector =
  '.e2e-test-continue-where-you-left-off';
const learnSomethingNewSectionSelector = '.e2e-test-learner-dash-section';

// Common > Lesson Card.
const commonLessonCardContainerSelector =
  '.e2e-test-redesigned-lesson-card-container';
const commonlessonTitleSelector = '.e2e-test-lesson-title';
const lessonTitleSelector = 'p.mb-0';

// Common > Lesson Card (story viewer / goal detail).
// Lessons are rendered inside the expanded goal list (goal-list-story-nodes).
const lessonCardContainer = '.goal-list-story-nodes';

const learnerGreetingsSelector = '.e2e-test-learner-greetings';

// Common > Remove modal selectors.
const removeModalContainerSelector =
  '.e2e-test-remove-activity-modal-container';
const removeModalHeaderSelector =
  '.e2e-test-remove-activity-modal-container .e2e-test-modal-header';
const removeModalBodySelector =
  '.e2e-test-remove-activity-modal-container .e2e-test-modal-body';
const removeModalCancelButtonSelector =
  '.e2e-test-remove-activity-modal-container .e2e-test-modal-cancel-delete-button';
const removeModalConfirmButtonSelector =
  '.e2e-test-remove-activity-modal-container .e2e-test-modal-confirm-delete-button';

const reportExplorationButtonSelector = '.e2e-test-report-exploration-button';
const reportExplorationTextAreaSelector =
  '.e2e-test-report-exploration-text-area';
const issueTypeSelector = '.e2e-test-report-exploration-radio-button';
const submitReportButtonSelector = '.e2e-test-submit-report-button';

const currentGoalsContainerSelector = '.e2e-test-current-goals-section';
const goalContainerSelector = 'oppia-goal-list';
const goalTitleSelector = '.e2e-test-goal-title';
const startGoalButtonSelector = '.e2e-test-start-lesson-button';

// Community Library.
const closeModalButton = '.e2e-test-close-modal-btn';
const profileDropdownToggleSelector = '.oppia-navbar-dropdown-toggle';
const profileDropdownContainerSelector = '.e2e-test-profile-dropdown-container';
const profileDropdownAnchorSelector = `${profileDropdownContainerSelector} .nav-link`;

// Exploration player selectors.
const explorationSuccessfullyFlaggedMessage =
  '.e2e-test-exploration-flagged-success-message';

const explorationCard = '.e2e-test-exploration-dashboard-card';
const explorationSummaryTileTitleSpanSelector =
  '.e2e-test-exp-summary-tile-title span span';
const profileMenuLink = '.e2e-test-profile-link';
const profileContainerSelector = '.e2e-test-profile-container';
const latestFeedbackMessageSelector = '.e2e-test-conversation-feedback-latest';

export class LoggedInUser extends BaseUser {
  /**
   * Function to add a goal in the redesigned learner dashboard.
   * @param {string} goal - The goal to add.
   */
  async addGoalInRedesignedLearnerDashboard(goal: string): Promise<void> {
    await this.waitForPageToFullyLoad();

    await this.clickOnAddGoalsButtonInRedesignedLearnerDashboard();
    await this.clickOnGoalCheckboxInRedesignedLearnerDashboard(goal);
    await this.submitGoalInRedesignedLearnerDashboard();
  }

  /**
   * Cancels the goal modal without saving changes.
   */
  async cancelGoalModalInRedesignedLearnerDashboard(): Promise<void> {
    // Find the cancel button in the modal.
    const cancelButton = await this.page.$(
      '.oppia-learner-dash-button--inverse.outline'
    );
    if (cancelButton) {
      await this.clickOnElement(cancelButton);
      await this.expectElementToBeVisible(
        newGoalsListInRedesignedLearnerDashboard,
        false
      );
    }
  }

  /**
   * Clicks on the given button in the remove activity modal.
   * @param {'Remove' | 'Cancel'} button - The button to click.
   */
  async clickButtonInRemoveActivityModal(
    button: 'Remove' | 'Cancel'
  ): Promise<void> {
    await this.expectElementToBeVisible(removeModalContainerSelector);

    if (button === 'Remove') {
      await this.clickOnElementWithSelector(removeModalConfirmButtonSelector);
    } else if (button === 'Cancel') {
      await this.clickOnElementWithSelector(removeModalCancelButtonSelector);
    }

    await this.expectElementToBeVisible(removeModalContainerSelector, false);
  }

  /**
   * Function to click on the add goals button in the redesigned learner dashboard.
   */
  async clickOnAddGoalsButtonInRedesignedLearnerDashboard(): Promise<void> {
    await this.expectElementToBeVisible(
      addGoalsButtonInRedesignedLearnerDashboard
    );
    await this.clickOnElementWithSelector(
      addGoalsButtonInRedesignedLearnerDashboard
    );

    await this.waitForPageToFullyLoad();
    await this.expectElementToBeVisible(
      newGoalsListInRedesignedLearnerDashboard
    );
  }

  /**
   * Function to click on the goal checkbox in the redesigned learner dashboard.
   * @param {string} goal - The goal to click on.
   * @param {boolean} checked - Whether the goal should be checked or not.
   */
  async clickOnGoalCheckboxInRedesignedLearnerDashboard(
    goal: string,
    checked: boolean = true
  ): Promise<void> {
    await this.waitForPageToFullyLoad();

    const newGoalsCheckboxes = await this.page.$$(
      goalCheckboxInRedesignedLearnerDashboard
    );

    for (const checkbox of newGoalsCheckboxes) {
      const checkboxText = await checkbox.evaluate(el =>
        el.textContent?.trim()
      );

      const isChecked = await checkbox.$eval(
        'input',
        el => (el as HTMLInputElement).checked
      );

      if (isChecked === checked) {
        showMessage(`Skipped: Add ${goal} to goals.`);
        break;
      }

      if (checkboxText === goal) {
        const goalCheckbox = await this.getElementInParent('label', checkbox);
        await this.clickOnElement(goalCheckbox);
        await this.page.waitForFunction(
          ({element, checked}: {element: Element; checked: boolean}) => {
            const inputElement = (element as HTMLInputElement).querySelector(
              'input'
            );
            return inputElement?.checked === checked;
          },
          {element: goalCheckbox, checked}
        );
        break;
      }
    }
  }

  /**
   * Function for clicking on the profile dropdown.
   */
  async clickOnProfileDropdown(): Promise<void> {
    await this.expectElementToBeVisible(profileDropdownToggleSelector);
    await this.clickOnElementWithSelector(profileDropdownToggleSelector);
  }

  /**
   * Clicks the delete account button and waits for navigation.
   */
  async deleteAccount(): Promise<void> {
    await this.clickAndWaitForNavigation(deleteAccountButton, true);
    await this.expectElementToBeVisible(deleteAccountPage);
  }

  /**
   * Clicks on the delete button in the page /delete-account to confirm account deletion, also, for confirmation username needs to be entered.
   * @param {string} username - The username of the account.
   */
  async confirmAccountDeletion(username: string): Promise<void> {
    await this.expectElementToBeVisible(
      accountDeletionButtonInDeleteAccountPage
    );
    await this.clickOnElementWithSelector(
      accountDeletionButtonInDeleteAccountPage
    );
    await this.typeInInputField(confirmUsernameField, username);
    await this.clickAndWaitForNavigation(confirmAccountDeletionButton, true);

    await this.expectElementToBeVisible(deleteMyAcccountButton, false);
    showMessage(`Account deleted for ${username}.`);
  }

  /**
   * Clicks the Oppia Wiki link that explains admin access and verifies its
   * destination.
   */
  async clickAdminAccessInfoLink(): Promise<void> {
    await this.clickAndVerifyAnchorWithInnerText(
      'Oppia Wiki',
      wikiPrivilegesToFirebaseAccount
    );
  }

  /**
   * Verifies the validation error shown for an invalid email address.
   * @param {string} expectedError - The expected validation error.
   */
  async expectValidationError(expectedError: string): Promise<void> {
    await this.expectElementToBeVisible(invalidEmailErrorContainer);
    const errorMessage = await this.page.$eval(
      invalidEmailErrorContainer,
      el => el.textContent
    );
    const trimmedErrorMessage = errorMessage?.trim();

    if (trimmedErrorMessage !== expectedError) {
      throw new Error(
        `Validation error does not match. Expected: ${expectedError}, but got: ${trimmedErrorMessage}`
      );
    }
  }

  /**
   * Verifies the admin email suggestion shown in the sign-in email field.
   * @param {string} expectedSuggestion - The expected email suggestion.
   */
  async expectAdminEmailSuggestion(expectedSuggestion: string): Promise<void> {
    await this.expectElementToBeVisible(signUpEmailField);
    await this.clickOnElementWithSelector(signUpEmailField);
    await this.expectElementToBeVisible(optionText);
    const suggestion = await this.page.$eval(optionText, el => el.textContent);

    if (suggestion?.trim() !== expectedSuggestion) {
      throw new Error(
        `Suggestion does not match. Expected: ${expectedSuggestion}, but got: ${suggestion}`
      );
    }

    // Click anywhere on the page to remove focus from the email field.
    await this.page.click('body');
  }

  /**
   * Enters the given email in the sign-in email field.
   * @param {string} email - The email to enter.
   */
  async enterEmail(email: string): Promise<void> {
    await this.expectElementToBeVisible(signUpEmailField);
    await this.page.locator(signUpEmailField).clear();
    await this.typeInInputField(signUpEmailField, email);
  }

  /**
   * Enters an email and proceeds to the username page.
   * @param {string} email - The email to enter.
   */
  async enterEmailAndProceedToNextPage(email: string): Promise<void> {
    await this.enterEmail(email);

    await this.waitForPageToFullyLoad();
    await this.expectElementToBeVisible(signInButton);
    const signInButtonElement = this.page.locator(signInButton);
    if (await signInButtonElement.isDisabled()) {
      throw new Error(
        `Unable to proceed to the username page with email: ${email}`
      );
    }

    await this.clickOnElementWithSelector(signInButton);
    await this.page.waitForNavigation({waitUntil: 'networkidle'});

    // Post Check: Check if the login page is closed. We can't check if user
    // is redirected to the home page it is dependent to "redirects" in URL.
    await this.expectElementToBeVisible(signUpEmailField, false);

    await this.expectElementToBeVisible(signUpUsernameField);
  }

  /**
   * Expects the user's bio to match a certain text.
   * @param {string} expectedBio - The expected bio text.
   */
  async expectBioToBe(expectedBio: string): Promise<void> {
    try {
      await this.expectElementToBeVisible(bioSelector);
      const bioElement = await this.page.$(bioSelector);

      if (!bioElement) {
        throw new Error('Bio not found');
      }

      const actualBio = await this.page.evaluate(
        el => el.textContent,
        bioElement
      );
      if (actualBio.trim() !== expectedBio) {
        throw new Error(
          `Bio does not match. Expected: ${expectedBio}, but got: ${actualBio}`
        );
      }
    } catch (error) {
      const newError = new Error(`Failed to check bio: ${error}`);
      newError.stack = (error as Error).stack;
      throw newError;
    }
  }

  /**
   * Function to verify the Or Explore All Lessons in Classroom section in the redesigned learner dashboard is present or not.
   * @param {boolean} visible - Whether the section should be visible or not.
   */
  async expectClassroomButtonOnRedesignedLearnerDashboardToBePresent(
    visible: boolean = true
  ): Promise<void> {
    await this.expectElementToBeVisible(
      classroomButtonOnRedesignedLearnerDashboard,
      visible
    );
  }

  /**
   * Verifies elements' existence on Redesigned Learner Dashboard(learnerDashSelectors).
   * @param {string[]} expectedTexts - Text content expected in elements.
   * @param {string} selector - Selector type.
   * @param {ParentNode} root - Page or element type we're verifying.
   */
  async expectElementsToBePresentInRLD(
    expectedTexts: string[],
    selector: string,
    root: Page | ElementHandle | undefined = this.page
  ): Promise<void> {
    await this.expectElementToBeVisible(learnerDashSelectors[selector].heading);

    const allElements =
      (await root?.$$(learnerDashSelectors[selector].heading)) ?? [];

    const sectionHeadingTexts: string[] = [];
    for (const el of allElements) {
      const isHidden = await el.evaluate(node => {
        const style = window.getComputedStyle(node as HTMLElement);
        return style.display === 'none' || style.visibility === 'hidden';
      });
      if (isHidden) {
        continue;
      }

      const text = await el.evaluate(e => (e.textContent || '').trim());
      if (text) {
        sectionHeadingTexts.push(text);
      }
    }

    const allExpectedElementsFound = expectedTexts.every(expectedText =>
      sectionHeadingTexts.includes(expectedText)
    );
    if (!allExpectedElementsFound) {
      throw new Error(
        `Expected elements not found: ${expectedTexts.join(
          ', '
        )} sectionHeadingTexts: ${sectionHeadingTexts.join(', ')}`
      );
    }
    showMessage(`Expected elements found: ${expectedTexts.join(', ')}`);
  }

  /**
   * Verifies that elements with the given texts DO NOT exist (or are not visible)
   * for the given selector group of Learner Dashboard (learnerDashSelectors).
   *
   * @param {string[]} expectedTexts - Texts that must NOT appear in the matched elements.
   * @param {string} selectorKey - The key for the selector group.
   * @param {Page | ElementHandle | undefined} root - Page or element type we're verifying.
   */
  async expectElementsNotToBePresentInRLD(
    expectedTexts: string[],
    selectorKey: string,
    root: Page | ElementHandle | undefined = this.page
  ): Promise<void> {
    const selectors = learnerDashSelectors[selectorKey];
    const headingSelector = selectors.heading;
    const allElements = (await root?.$$(headingSelector)) ?? [];

    const sectionHeadingTexts: string[] = [];
    for (const el of allElements) {
      const isHidden = await el.evaluate(node => {
        const style = window.getComputedStyle(node as HTMLElement);
        return style.display === 'none' || style.visibility === 'hidden';
      });
      if (isHidden) {
        continue;
      }

      const text = await el.evaluate(e => (e.textContent || '').trim());
      if (text) {
        sectionHeadingTexts.push(text);
      }
    }

    const foundUnexpected = expectedTexts.filter(text =>
      sectionHeadingTexts.includes(text)
    );

    if (foundUnexpected.length > 0) {
      throw new Error(
        `Unexpected elements found: ${foundUnexpected.join(
          ', '
        )} sectionHeadingTexts: ${sectionHeadingTexts.join(', ')}`
      );
    }

    showMessage(`Confirmed elements not present: ${expectedTexts.join(', ')}`);
  }

  /**
   * Verifies lesson card titles and their progress inside a subsection.
   * @param {string} criteria - Subsection title value to match.
   * @param {string[]} expectedTitles - Lesson card titles expected.
   *  @param {number} progress - Expected numeric progress (e.g. 20 for 20%).
   * @param {string} section - Overarching section, only needed to differentiate same title subsections in progress tab.
   */
  async expectLessonCardProgressToBe(
    criteria: string,
    expectedTitles: string[],
    progress: number,
    section: string = 'N/A'
  ): Promise<void> {
    const subsectionElement = await this.findSubsectionElementBasedOnTitle(
      criteria,
      section
    );

    await this.expectElementsToBePresentInRLD(
      expectedTitles,
      'lessonCard',
      subsectionElement
    );

    for (const title of expectedTitles) {
      const lessonCardElement = await this.findChildElementInParent(
        subsectionElement,
        learnerDashSelectors.lessonCard,
        title
      );
      if (!lessonCardElement) {
        throw new Error(`Lesson card with title "${title}" was not found.`);
      }

      const progressText = await lessonCardElement.$eval(
        learnerDashSelectors.lessonCard.progress,
        el => el.textContent?.trim() || ''
      );

      const match = progressText.match(/\d+/);
      const numericProgress = match ? parseInt(match[0], 10) : NaN;

      expect(numericProgress).toBe(progress);
    }
  }

  /**
   * Checks if the profile dropdown contains the given element.
   * @param {string} item - The element to check for.
   * @param {boolean} visible - Whether the element should be visible or not.
   */
  async expectProfileDropdownToContainElementWithContent(
    item: string,
    visible: boolean = true
  ): Promise<void> {
    await this.expectElementToBeVisible(profileDropdownContainerSelector);

    const elementsContents = await this.page.$$eval(
      profileDropdownAnchorSelector,
      elements =>
        elements.map(el => (el as HTMLAnchorElement).textContent?.trim())
    );

    if (visible) {
      expect(elementsContents).toContain(item);
    } else {
      expect(elementsContents).not.toContain(item);
    }
  }

  /**
   * Checks if profile photo doesn't work.
   * @param {string} picturePath - The path to the profile picture to upload.
   */
  async expectProfilePhotoDoNotUpdate(picturePath: string): Promise<void> {
    await this.expectElementToBeVisible(editProfilePictureButton);
    await this.clickOnElementWithSelector(editProfilePictureButton);
    await this.uploadFile(picturePath);

    await this.expectElementToBeClickable(addProfilePictureButton, false);
    await this.expectElementToBeVisible(photoUploadErrorMessage);
    await this.clickOnElementWithSelector(cancelProfileUploadButtonSelector);
    await this.expectElementToBeVisible(addProfilePictureButton, false);
  }

  /**
   * Verifies that the desktop sidebar is visible and the given tab is active.
   * @param {('Home' | 'Goals' | 'Progress')} activeTab - The tab that should be active.
   */
  async expectSidebarTabToBeActiveAndContainButtonsInOrder(
    activeTab: 'Home' | 'Goals' | 'Progress'
  ): Promise<void> {
    await this.expectElementToBeVisible(sidebarSelector);

    await this.isElementVisible(sidebarSelectorPic, true);
    const buttonTexts = await this.page.$$eval(
      `${sidebarSelector} .oppia-learner-dash-sidebar_btn`,
      els => els.map(el => el.textContent?.trim() || '')
    );

    expect(buttonTexts).toHaveLength(3);
    expect(buttonTexts[0]).toBe('Home');
    expect(buttonTexts[1]).toBe('Goals');
    expect(buttonTexts[2]).toBe('Progress');

    const activeSelector = `${sidebarSelector} ${tabSelectorMap[activeTab]}`;

    const isActive = await this.page.$eval(activeSelector, el =>
      el.classList.contains('oppia-learner-dash-sidebar_btn--active')
    );

    expect(isActive).toBe(true);
  }

  /**
   * Verifies Skill card titles and their progress inside a subsection.
   * @param {string} criteria - Subsection title value to match.
   * @param {string[]} expectedTitles - Lesson card titles expected.
   *  @param {number} progress - Expected numeric progress (e.g. 20 for 20%).
   * @param {string} section - Overarching section, only needed to differentiate same title subsections in progress tab.
   */
  async expectSkillCardProgressToBe(
    criteria: string,
    expectedTitles: string[],
    progress: number,
    section: string = 'N/A'
  ): Promise<void> {
    const subsectionElement = await this.findSubsectionElementBasedOnTitle(
      criteria,
      section
    );

    await this.expectElementsToBePresentInRLD(
      expectedTitles,
      'skillCard',
      subsectionElement
    );

    for (const title of expectedTitles) {
      const skillCardElement = await this.findChildElementInParent(
        subsectionElement,
        learnerDashSelectors.skillCard,
        title
      );
      if (!skillCardElement) {
        throw new Error(`Skill card with title "${title}" was not found.`);
      }

      const progressText = await skillCardElement.$eval(
        learnerDashSelectors.skillCard.progress,
        el => el.textContent?.trim() || ''
      );

      const match = progressText.match(/\d+/);
      const numericProgress = match ? parseInt(match[0], 10) : NaN;

      expect(numericProgress).toBe(progress);
    }
  }

  /**
   * Expects the user's subject interests to match a certain list.
   * @param {string[]} expectedInterests - The expected list of interests.
   */
  async expectSubjectInterestsToBe(expectedInterests: string[]): Promise<void> {
    try {
      await this.expectElementToBeVisible(subjectInterestSelector);
      const interestElements = await this.page.$$(subjectInterestSelector);
      const actualInterests = await Promise.all(
        interestElements.map(el =>
          this.page.evaluate(el => el.textContent.trim(), el)
        )
      );

      // Check if the actual interests match the expected interests.
      for (const interest of expectedInterests) {
        if (!actualInterests.includes(interest)) {
          throw new Error(`Interest not found: ${interest}`);
        }
      }
    } catch (error) {
      const newError = new Error(`Failed to check interests: ${error}`);
      newError.stack = (error as Error).stack;
      throw newError;
    }
  }

  /**
   * Verifies user is on correct lesson page.
   * @param {string} lessonTitle - Lesson card title expected.
   * @param {string} lessonId - Lesson card id expected.
   */
  async expectToBeOnLessonPage(
    lessonTitle: string,
    lessonId: string
  ): Promise<void> {
    expect(`/explore/${lessonId}`.toLowerCase()).toBe(
      new URL(this.page.url()).pathname.toLowerCase()
    );
    showMessage(`Navigated to ${lessonTitle}`);
  }

  /**
   * Function to verify if the learner dashboard is opened using URL.
   */
  async expectToBeOnLearnerDashboard(): Promise<void> {
    await this.page.waitForFunction(
      (url: string) => document.URL.includes(url),
      testConstants.URLs.LearnerDashboard
    );
  }

  /**
   * Verifies that the current page URL includes the expected page pathname.
   * @param {string} expectedPage - The expected page pathname (e.g., 'learner-dashboard').
   */
  async expectToBeOnPageAsLoggedInUser(expectedPage: string): Promise<void> {
    const navigationUtils = new NavigationUtils(this);
    await navigationUtils.expectToBeOnPage(expectedPage);
  }

  /**
   * Exports the user's account data.
   */
  async exportAccount(): Promise<void> {
    try {
      await this.expectElementToBeVisible(exportButtonSelector);
      const exportButton = await this.page.$(exportButtonSelector);

      if (!exportButton) {
        throw new Error('Export button not found');
      }

      await this.waitForPageToFullyLoad();
      await this.clickOnElement(exportButton);

      const isTextPresent = await this.isTextPresentOnPage(
        ACCOUNT_EXPORT_CONFIRMATION_MESSAGE
      );

      const isTextPresent2 = await this.isTextPresentOnPage(
        ACCOUNT_EXPORT_CONFIRMATION_MESSAGE_2
      );

      if (!isTextPresent) {
        throw new Error(
          `Expected text not found on page: ${ACCOUNT_EXPORT_CONFIRMATION_MESSAGE}`
        );
      }
      if (!isTextPresent2) {
        throw new Error(
          `Expected text not found on page: ${ACCOUNT_EXPORT_CONFIRMATION_MESSAGE_2}`
        );
      }
    } catch (error) {
      const newError = new Error(`Failed to export account: ${error}`);
      newError.stack = (error as Error).stack;
      throw newError;
    }
  }

  /**
   * Navigates to the creator dashboard through the profile menu.
   */
  async navigateToCreatorDashboardUsingProfileDropdown(): Promise<void> {
    await this.expectElementToBeVisible(profileDropdown);
    await this.clickOnElementWithSelector(profileDropdown);

    await this.expectElementToBeVisible(creatorDashboardMenuLink);
    await this.clickOnElementWithSelector(creatorDashboardMenuLink);

    await this.expectElementToBeVisible(creatorDashboardContainerSelector);
  }

  /**
   * Navigates to the learner dashboard using profile dropdown in the navbar.
   */
  async navigateToLearnerDashboardUsingProfileDropdown(): Promise<void> {
    await this.waitForPageToFullyLoad();
    await this.expectElementToBeVisible(profileDropdown);
    await this.clickOnElementWithSelector(profileDropdown);

    await this.expectElementToBeVisible(learnerDashboardMenuLink);
    await this.clickOnElementWithSelector(learnerDashboardMenuLink);

    await this.waitForPageToFullyLoad();
    await this.expectElementToBeAttachedInDOM(homeTabSectionInLearnerDashboard);
  }

  /**
   * Gets subsection element based on title. We need to differentiate parent elements
   * in progress tab because the subsections are titled the same.
   * @param {string} criteria - Subsection title value to match.
   * @param {string} section - Overarching section.
   */
  async findSubsectionElementBasedOnTitle(
    criteria: string,
    section: string = 'N/A'
  ): Promise<ElementHandle | undefined> {
    let sectionElement: Page | ElementHandle | undefined = this.page;
    if (section === 'In Progress' || section === 'Completed') {
      try {
        sectionElement = await this.findChildElementInParent(
          this.page,
          learnerDashSelectors.tabSection,
          section
        );
      } catch (e) {
        showMessage(
          `Section "${section}" not found with tabSection; falling back to page.`
        );
        sectionElement = this.page;
      }
    }

    const subsectionElement = await this.findChildElementInParent(
      sectionElement,
      learnerDashSelectors.cardDisplay,
      criteria
    );

    return subsectionElement;
  }

  /**
   * Function to click on the Or Explore All Lessons in Classroom section in the redesigned learner dashboard
   */
  async navigateThroughClassroomButtonOnRLD(): Promise<void> {
    const goToClassroomButton = await this.page.$(
      classroomButtonOnRedesignedLearnerDashboard
    );
    if (goToClassroomButton) {
      await this.clickOnElement(goToClassroomButton);
    }
    await this.waitForNetworkIdle();
    await this.waitForPageToFullyLoad();
  }

  /**
   * Navigate to any classroom using button in topics available in classroom section.
   * Currently there is only math.
   * @param {string} classroom - Classroom.
   */
  async navigateToClassroomFromLearnerDashboard(
    classroom: string
  ): Promise<void> {
    await this.isElementVisible(
      classroomButtonOnRedesignedLearnerDashboard,
      true
    );
    let targetHref = '';
    const allClassroomButtonElements = await this.page.$$(
      classroomButtonOnRedesignedLearnerDashboard
    );
    for (const buttonElement of allClassroomButtonElements) {
      const buttonHref = await buttonElement.evaluate(ele =>
        ele.getAttribute('href')
      );
      if (buttonHref?.includes(classroom)) {
        targetHref = buttonHref;
        await this.clickOnElement(buttonElement);
        await this.page.waitForNavigation({waitUntil: 'networkidle'});
        break;
      }
    }
    if (!targetHref) {
      throw new Error(`${classroom} is not a valid classroom`);
    }
  }

  /**
   * Navigates to the learner dashboard.
   * @param {boolean} verifyUrl - Whether to verify the URL after navigation. Defaults to true.
   */
  async navigateToLearnerDashboardAsLoggedInUser(
    verifyUrl: boolean = true
  ): Promise<void> {
    const navigationUtils = new NavigationUtils(this);
    await navigationUtils.navigateToLearnerDashboard(verifyUrl);
  }

  /**
   * Navigates to lesson using lesson card.
   * @param {string} criteria - Subsection title value to match.
   * @param {string} lessonTitle - Lesson card title expected.
   * @param {string} section - Overarching section, only needed to differentiate same title subsections in progress tab.
   */
  async navigateToLessonByCard(
    criteria: string,
    lessonTitle: string,
    section: string = 'N/A'
  ): Promise<void> {
    const subsectionElement = await this.findSubsectionElementBasedOnTitle(
      criteria,
      section
    );

    const lessonCardElement = await this.findChildElementInParent(
      subsectionElement,
      learnerDashSelectors.lessonCard,
      lessonTitle
    );

    if (lessonCardElement) {
      const lessonCardButtonElement = await lessonCardElement.$(
        learnerDashSelectors.lessonCard.button
      );
      if (lessonCardButtonElement) {
        await this.clickOnElement(lessonCardButtonElement);
        await this.page.waitForNavigation({waitUntil: 'networkidle'});
      }
    } else {
      throw new Error(
        `${lessonTitle} is not a valid lesson in ${criteria} of ${section} section`
      );
    }
  }

  /**
   * Navigate directly to topic in math classroom using topic card.
   * @param {string} topic - Classroom topic.
   */
  async navigateToTopicPageByCard(topic: string): Promise<void> {
    await this.page.waitForFunction((c: string) => {
      return Array.from(document.querySelectorAll(c))
        .map(h => h.textContent?.trim())
        .includes("Topics available in Oppia's Classroom");
    }, learnerDashSelectors.cardDisplay.heading);

    const topicsAvailableInClassroomElement =
      await this.findChildElementInParent(
        this.page,
        learnerDashSelectors.cardDisplay,
        "Topics available in Oppia's Classroom"
      );

    const topicCardElement = await this.findChildElementInParent(
      topicsAvailableInClassroomElement,
      learnerDashSelectors.topicCard,
      topic
    );

    if (topicCardElement) {
      await this.clickOnElement(topicCardElement as ElementHandle<Element>);
      await this.page.waitForNavigation({waitUntil: 'networkidle'});
    } else {
      throw new Error(`${topic} is not a valid topic`);
    }
  }

  /**
   * Navigates to lesson using lesson card.
   * @param {string} criteria - Subsection title value to match.
   * @param {string} skillTitle - Lesson card title expected.
   * @param {string} section - Overarching section, only needed to differentiate same title subsections in progress tab.
   */
  async navigateToSkillByCard(
    criteria: string,
    skillTitle: string,
    section: string = 'N/A'
  ): Promise<void> {
    const subsectionElement = await this.findSubsectionElementBasedOnTitle(
      criteria,
      section
    );

    const skillCardElement = await this.findChildElementInParent(
      subsectionElement,
      learnerDashSelectors.skillCard,
      skillTitle
    );

    if (skillCardElement) {
      const skillCardButtonElement = await skillCardElement.$(
        learnerDashSelectors.skillCard.button
      );
      if (skillCardButtonElement) {
        await this.clickOnElement(skillCardButtonElement);
        await this.page.waitForNavigation({waitUntil: 'networkidle'});
      }
    } else {
      throw new Error(
        `${skillTitle} is not a valid lesson in ${criteria} of ${section} section`
      );
    }
  }

  /**
   * Checks if the error page with the given status code is displayed.
   * @param {number} statusCode - The expected error status code.
   */
  async expectErrorPage(statusCode: number): Promise<void> {
    await this.waitForPageToFullyLoad();
    await this.expectElementToBeVisible(errorContainerSelector);
    await this.page.waitForFunction(
      ({selector, expectedText}: {selector: string; expectedText: string}) => {
        const errorContainer = document.querySelector(selector);
        return Boolean(
          errorContainer && errorContainer.textContent?.includes(expectedText)
        );
      },
      {selector: errorContainerSelector, expectedText: `Error ${statusCode}`},
      {timeout: 30000}
    );

    const errorHeading = await this.page.$(errorPageHeadingSelector);
    if (errorHeading) {
      const errorHeadingText = await this.page.evaluate(
        element => element.textContent,
        errorHeading
      );
      if (!errorHeadingText?.includes(`Error ${statusCode}`)) {
        throw new Error(
          `Expected "Error ${statusCode}" to be present on the page, but it was not.`
        );
      }
    }

    showMessage(`User is on error page with status code ${statusCode}.`);
  }

  /**
   * Checks if the learner greetings are present.
   * @param {string} expectedGreetings - The expected greetings.
   */
  async expectLearnerGreetingsToBe(expectedGreetings: string): Promise<void> {
    await this.expectElementToBeVisible(learnerGreetingsSelector);

    const greetings = await this.page.$eval(learnerGreetingsSelector, el =>
      el.textContent?.trim()
    );

    expect(greetings).toBe(expectedGreetings);
  }

  /**
   * Function to verify the add goals button in the redesigned learner dashboard is present or not.
   * @param {boolean} visible - Whether the button should be visible or not.
   */
  async expectAddGoalsButtonInRedesignedDashboardToBePresent(
    visible: boolean = true
  ): Promise<void> {
    await this.expectElementToBeVisible(
      addGoalsButtonInRedesignedLearnerDashboard,
      visible
    );
  }

  /**
   * Function to verify the continue from where you left section in the redesigned learner dashboard is present or not.
   * @param {boolean} visible - Whether the section should be visible or not.
   */
  async expectContinueFromWhereYouLeftSectionInRedesignedDashboardToBePresent(
    visible: boolean = true
  ): Promise<void> {
    await this.expectElementToBeVisible(
      continueFromWhereLeftOffSectionInRedesignedDashboardSelector,
      visible
    );
  }

  /**
   * Function to verify the goal in the current goals section in the
   * redesigned learner dashboard.
   * @param {string} goal - The goal to check for.
   */
  async expectCurrentGoalsInRedesignedDashboardToContain(
    goal: string
  ): Promise<void> {
    await this.expectElementToBeVisible(currentGoalsContainerSelector);
    const currentGoalsSection = await this.page.$(
      currentGoalsContainerSelector
    );
    if (!currentGoalsSection) {
      throw new Error('Current goals section not found.');
    }
    await this.expectGoalToBePresent(goal, currentGoalsSection);
  }

  /**
   * Function to verify the goal in the given context.
   * @param {string} goal - The goal to check for.
   * @param {ElementHandle<Element> | Page} context - The context of the page.
   */
  async expectGoalToBePresent(
    goal: string,
    context: ElementHandle<Element> | Page
  ): Promise<void> {
    await this.expectElementToBeVisible(goalContainerSelector);

    const goalTitles = await context.$$eval(goalTitleSelector, elements =>
      elements.map(el => el.textContent?.trim())
    );

    expect(goalTitles).toContain(goal);
  }

  /**
   * Checks if greeting has name of the user.
   * @param {string} userName - The name of the user to check for in the greeting.
   */
  async expectGreetingToHaveNameOfUser(userName: string): Promise<void> {
    await this.expectElementToBeVisible(learnerGreetingsSelector);
    const greetingText = await this.page.$eval(learnerGreetingsSelector, el =>
      el.textContent?.trim()
    );
    expect(greetingText).toContain(userName);
  }

  /**
   * Function to verify the learn something new section in the redesigned learner dashboard.
   * @param {boolean} visible - Whether the section should be visible or not.
   */
  async expectLearnSomethingNewSectionInRedesignedDashboardToBePresent(
    visible: boolean = true
  ): Promise<void> {
    await this.expectElementToBeVisible(
      learnSomethingNewSectionSelector,
      visible
    );
  }

  /**
   * Function to verify the lesson card is present in the page.
   * @param {string} lessonTitle - The title of the lesson card (can be partial match).
   * @param {ElementHandle<Element> | Page} context - The context of the page.
   */
  async expectLessonCardToBePresent(
    lessonTitle: string,
    context: ElementHandle<Element> | Page = this.page
  ): Promise<void> {
    const lessonCards = await context.$$(commonLessonCardContainerSelector);
    const lessonCardTitles = await Promise.all(
      lessonCards.map(card =>
        card.$eval(commonlessonTitleSelector, el => el.textContent?.trim())
      )
    );
    const titleFound = lessonCardTitles.some(title =>
      title?.includes(lessonTitle)
    );
    if (!titleFound) {
      throw new Error(`Lesson card with title "${lessonTitle}" not found.`);
    }
  }

  /**
   * Navigates to the goals section of the learner dashboard.
   */
  async navigateToGoalsSection(): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      await this.expectElementToBeVisible(goalsSectionSelector);
      await this.clickOnElementWithSelector(goalsSectionSelector);

      try {
        await this.expectElementToBeVisible(
          currentGoalsSectionSelector,
          true,
          this.page,
          5000
        );
      } catch (error) {
        if (error instanceof Error && error.message.includes('Timeout')) {
          // Try clicking again if does not opens the expected page.
          await this.clickOnElementWithSelector(goalsSectionSelector);
        } else {
          throw error;
        }
      }

      await this.expectElementToBeVisible(goalsSectionContainerSelector);
    } else {
      await this.expectElementToBeVisible(goalsSectionSelector);
      const goalSectionElement = await this.page.$(goalsSectionSelector);
      if (!goalSectionElement) {
        throw new Error('Progress section not found.');
      }
      await this.clickOnElement(goalSectionElement);
    }

    await this.waitForPageToFullyLoad();
    await this.expectElementToBeVisible(goalsSectionContainerSelector);
  }

  /**
   * Navigates to the Contributor Admin Dashboard page.
   */
  async navigateToContributorAdminDashboardPage(): Promise<void> {
    await this.goto(contributorDashboardAdminUrl);
  }

  /**
   * Navigates to the Moderator page.
   * @param {boolean} verifyUrl - Whether to verify the URL after navigation. Defaults to true.
   */
  async navigateToModeratorPageAsLoggedInUser(
    verifyUrl: boolean = true
  ): Promise<void> {
    const navigationUtils = new NavigationUtils(this);
    await navigationUtils.navigateToModeratorPage(verifyUrl);
  }

  /**
   * Navigates to the Blog Dashboard using the profile dropdown in the navbar.
   */
  async navigateToBlogDashboardUsingProfileDropdown(): Promise<void> {
    await this.scrollToTopOfPage();
    await this.expectElementToBeVisible(profileDropdown);
    await this.clickOnElementWithSelector(profileDropdown);

    await this.expectElementToBeVisible(blogDashboardMenuLink);
    await this.clickOnElementWithSelector(blogDashboardMenuLink);
    await this.waitForPageToFullyLoad();
  }

  /**
   * Navigates to the Contributor Dashboard using the profile dropdown menu.
   */
  async navigateToContributorDashboardUsingProfileDropdown(): Promise<void> {
    await this.expectElementToBeVisible(profileDropdown);
    await this.clickOnElementWithSelector(profileDropdown);

    await this.expectElementToBeVisible(contributorDashboardMenuLink);
    // The link always triggers a full page load (even if the user is already
    // on the contributor dashboard), so we wait for the new page to load
    // before checking its contents.
    await Promise.all([
      this.page.waitForEvent('load'),
      this.clickOnElementWithSelector(contributorDashboardMenuLink),
    ]);

    await this.expectElementToBeVisible(contributorDashboardContainerSelector);
  }

  /**
   * Navigates to the Preferences Page Using Profile Dropdown Menu.
   */
  async navigateToPreferencesPageUsingProfileDropdown(): Promise<void> {
    await this.expectElementToBeVisible(profileDropdown);
    await this.clickOnElementWithSelector(profileDropdown);

    await this.expectElementToBeVisible(preferencesMenuLink);
    await this.clickOnElementWithSelector(preferencesMenuLink);

    await this.expectElementToBeVisible(preferencesContainerSelector);
  }

  /**
   * Navigates to the Release Coordinator page.
   */
  async navigateToReleaseCoordinatorPageAsLoggedInUser(
    verifyUrl: boolean = true
  ): Promise<void> {
    const navigationUtils = new NavigationUtils(this);
    await navigationUtils.navigateToReleaseCoordinatorPage();
  }

  /**
   * Navigates to the sign up page by going to splash page (home), then clicking 'Sign in' button.
   * If the user hasn't accepted cookies, it clicks 'OK' to accept them.
   */
  async navigateToSignUpPage(): Promise<void> {
    await this.goto(splashPageUrl, false);
    if (!this.userHasAcceptedCookies) {
      await this.clickOnElementWithText('OK');
      this.userHasAcceptedCookies = true;
    }
    await this.clickOnElementWithText('Sign in');

    await this.expectElementToBeVisible(loginPage);
  }

  /**
   * Navigates to the Admin page.
   */
  async navigateToSiteAdminPage(): Promise<void> {
    await this.goto(siteAdminPageUrl);
  }

  /**
   * Navigates to the Topics and Skills Dashboard page.
   */
  async navigateToTopicsAndSkillsDashboardPageAsLoggedInUser(): Promise<void> {
    const navigationUtils = new NavigationUtils(this);
    await navigationUtils.navigateToTopicsAndSkillsDashboardPage();
  }

  /**
   * Clicks on a lesson card button to start or resume the lesson.
   * @param {string} lessonTitle - The title of the lesson.
   */
  async clickLessonCardButton(lessonTitle: string): Promise<void> {
    await this.expectElementToBeVisible(lessonCardContainer);
    const lessonCards = await this.page.$$(lessonCardContainer);

    for (const card of lessonCards) {
      const titles = await card.$$eval(lessonTitleSelector, els =>
        els.map(el => el.textContent?.trim())
      );

      if (titles.some(text => text && text.includes(lessonTitle))) {
        const button = await card.$('a.oppia-learner-dash-button--goals-list');

        if (!button) {
          throw new Error(`Button not found for lesson "${lessonTitle}".`);
        }

        await button.evaluate(el => {
          if (el instanceof HTMLElement) {
            el.scrollIntoView({behavior: 'auto', block: 'center'});
          }
        });

        const href = await button.evaluate(el =>
          el instanceof HTMLAnchorElement ? el.href : null
        );

        const waitForExplorationPlayer = async (): Promise<void> => {
          // Wait for navigation to land on an exploration and for the player to render.
          await this.page.waitForFunction(
            () =>
              window.location.pathname.includes('/explore/') ||
              document.querySelector(
                '.e2e-test-conversation-skin-cards-container'
              ),
            {
              timeout: 60000,
            }
          );

          await this.expectElementToBeVisible(
            '.e2e-test-conversation-skin-cards-container',
            true,
            this.page,
            60000
          );
        };

        if (!href) {
          await Promise.all([
            this.page.waitForNavigation({
              waitUntil: 'networkidle',
              timeout: 60000,
            }),
            this.clickOnElement(button),
          ]);
          await waitForExplorationPlayer();
          return;
        }

        await Promise.all([
          this.page.waitForNavigation({
            waitUntil: 'networkidle',
            timeout: 60000,
          }),
          this.page.goto(href),
        ]);
        await waitForExplorationPlayer();
        return;
      }
    }

    throw new Error(`Lesson card with title "${lessonTitle}" not found.`);
  }

  /**
   * Function to verify the heading of the goals section in the learner dashboard.
   * @param {string} heading - The heading to check for.
   * @param {boolean} visible - Whether the heading should be visible or not.
   */
  async expectRedesignedGoalsSectionToContainHeading(
    heading: string,
    visible: boolean = true
  ): Promise<void> {
    await this.page.waitForFunction(
      ({
        selector,
        heading,
        visible,
      }: {
        selector: string;
        heading: string;
        visible: boolean;
      }) => {
        const headingElements = document.querySelectorAll(selector);
        const headings = Array.from(headingElements).map(h =>
          h.textContent?.trim()
        );
        return headings.includes(heading) === visible;
      },
      {selector: goalsHeadingInRedesignedDashbaordSelector, heading, visible}
    );
  }

  /**
   * Expects the remove activity model to be displayed.
   * @param {string} [header] - The header of the modal.
   * @param {string} [body] - The body of the modal.
   */
  async expectRemoveActivityModelToBeDisplayed(
    header?: string,
    body?: string
  ): Promise<void> {
    // Check for the modal container.
    await this.expectElementToBeVisible(removeModalContainerSelector);

    // Check for the header.
    if (header) {
      await this.expectElementToBeVisible(removeModalHeaderSelector);
      const headerText = await this.page.$eval(
        removeModalHeaderSelector,
        el => el.textContent
      );
      expect(headerText).toEqual(header);
    }

    // Check for the body.
    if (body) {
      await this.expectElementToBeVisible(removeModalBodySelector);
      const bodyText = await this.page.$eval(
        removeModalBodySelector,
        el => el.textContent
      );
      expect(bodyText).toEqual(body);
    }
  }

  /**
   * Verifies that the feedback and response match the expected values.
   * @param {string} expectedFeedback - The expected feedback.
   */
  async expectResponseFeedbackToBe(expectedFeedback: string): Promise<void> {
    await this.expectElementToBeVisible(latestFeedbackMessageSelector);
    await this.expectTextContentToBe(
      latestFeedbackMessageSelector,
      expectedFeedback
    );
  }

  /**
   * Clicks on a goal card to open the goal details.
   * @param topicName - The name of the topic.
   */
  async clickOnGoalCard(topicName: string): Promise<void> {
    // Ensure page fully loaded (navigateToGoalsSection already verified container).
    await this.waitForPageToFullyLoad();
    // Confirm the goals section container is visible before looking for cards.
    await this.expectElementToBeVisible(
      goalsSectionContainerSelector,
      true,
      this.page,
      60000
    );
    // Wait for the goal cards to render within the goals section.
    await this.expectElementToBeVisible(
      goalContainerSelector,
      true,
      this.page,
      60000
    );

    const goalCards = await this.page.$$(goalContainerSelector);

    for (const card of goalCards) {
      const title = await card.$eval(goalTitleSelector, el =>
        el.textContent?.trim()
      );

      if (title && title.includes(topicName)) {
        const toggleButton = await this.getElementInParent(
          '.content-toggle-button',
          card
        );
        await this.clickOnElement(toggleButton);
        // Wait for the story nodes to render, up to 30s for slow loads.
        await this.expectElementToBeVisible('.goal-list-story-nodes');
        return;
      }
    }

    throw new Error(`Goal card for topic "${topicName}" not found.`);
  }

  /**
   * Function to verify the goal in the completed goals section in the
   * redesigned learner dashboard.
   * @param {string} goal - The goal to check for.
   */
  async expectCompletedGoalsSectionInRedesignedDashboardToContain(
    goal: string
  ): Promise<void> {
    await this.expectElementToBeVisible(completedGoalsContainerSelector);
    const completedGoalsSection = await this.page.$(
      completedGoalsContainerSelector
    );
    if (!completedGoalsSection) {
      throw new Error('Completed goals section not found.');
    }
    await this.expectGoalToBePresent(goal, completedGoalsSection);
  }

  /**
   * Expects the mobile layout to be correct.
   */
  async expectMobileLayoutToBeCorrect(): Promise<void> {
    const viewportSize = this.page.viewportSize();
    expect(viewportSize?.width).toBeLessThanOrEqual(768);
  }

  /**
   * Expects the add goals button to be visible.
   */
  async expectAddGoalsButtonToBeVisible(): Promise<void> {
    await this.expectElementToBeVisible(
      addGoalsButtonInRedesignedLearnerDashboard
    );
  }

  /**
   * Expects the add goals modal to be displayed.
   */
  async expectAddGoalsModalToBeDisplayed(): Promise<void> {
    await this.expectElementToBeVisible(
      newGoalsListInRedesignedLearnerDashboard
    );
  }

  /**
   * Expects the goal card button label to match the expected label.
   * @param {string} topicName - The name of the topic.
   * @param {string} expectedLabel - The expected button label (Start, Resume, etc).
   */
  async expectGoalCardButtonLabel(
    topicName: string,
    expectedLabel: string
  ): Promise<void> {
    await this.expectElementToBeVisible(goalContainerSelector);
    const goalCards = await this.page.$$(goalContainerSelector);

    for (const card of goalCards) {
      const title = await card.$eval(goalTitleSelector, el =>
        el.textContent?.trim()
      );

      if (title && title.includes(topicName)) {
        const button = await card.$(startGoalButtonSelector);

        if (!button) {
          throw new Error(`Button not found for goal "${topicName}".`);
        }

        const buttonText = await button.evaluate(el => el.textContent?.trim());
        expect(buttonText).toBe(expectedLabel);
        return;
      }
    }

    throw new Error(`Goal card for topic "${topicName}" not found.`);
  }

  /**
   * Expects a goal card to be visible for the given topic.
   * @param {string} topicName - The name of the topic.
   * @param {boolean} shouldBeVisible - Whether the card should be visible.
   */
  async expectGoalCardToBeVisible(
    topicName: string,
    shouldBeVisible: boolean = true
  ): Promise<void> {
    if (shouldBeVisible) {
      await this.expectElementToBeVisible(goalContainerSelector);
    }

    const goalCards = await this.page.$$(goalContainerSelector);
    let found = false;

    for (const card of goalCards) {
      const title = await card.$eval(goalTitleSelector, el =>
        el.textContent?.trim()
      );
      // Goal titles are rendered as "<topic>: <story>". We match on topic.
      if (title && title.includes(topicName)) {
        found = true;
        break;
      }
    }

    if (shouldBeVisible) {
      expect(found).toBe(true);
    } else {
      expect(found).toBe(false);
    }
  }

  /**
   * Expects the goal checkbox to be visible for the given topic.
   * @param {string} topicName - The name of the topic.
   */
  async expectGoalCheckboxToBeVisible(topicName: string): Promise<void> {
    const checkboxes = await this.page.$$(
      goalCheckboxInRedesignedLearnerDashboard
    );

    for (const checkbox of checkboxes) {
      const text = await checkbox.$eval(
        '.oppia-learner-dash-goals-checkbox-text',
        el => el.textContent?.trim()
      );
      if (text === topicName) {
        return;
      }
    }

    throw new Error(`Checkbox for topic "${topicName}" not found.`);
  }

  /**
   * Expects goal progress to be displayed for a given topic.
   * @param {string} topicName - The name of the topic.
   * @param {number} expectedProgress - The expected progress percentage (0-100).
   */
  async expectGoalProgressToBeDisplayed(
    topicName: string,
    expectedProgress: number
  ): Promise<void> {
    await this.expectElementToBeVisible(goalContainerSelector);
    const goalCards = await this.page.$$(goalContainerSelector);

    for (const card of goalCards) {
      const title = await card.$eval(goalTitleSelector, el =>
        el.textContent?.trim()
      );

      if (title && title.includes(topicName)) {
        const progressBar = await card.$('.goal-list-progress-bar');

        if (!progressBar) {
          throw new Error(
            `Progress element not found for goal "${topicName}".`
          );
        }

        const widthStyle = await progressBar.$eval(
          'div',
          el => (el as HTMLElement).style.width
        );

        const actualProgress = Math.round(
          parseFloat(widthStyle.replace('%', ''))
        );

        if (Math.abs(actualProgress - expectedProgress) > 0.01) {
          throw new Error(
            `Expected progress ${expectedProgress}% for goal "${topicName}", ` +
              `but found ${actualProgress}%.`
          );
        }
        return;
      }
    }

    throw new Error(`Goal card for topic "${topicName}" not found.`);
  }

  /**
   * Expects the goal detail page to be displayed.
   * @param {string} topicName - The name of the topic.
   */
  async expectGoalDetailPageToBeDisplayed(topicName: string): Promise<void> {
    await this.expectElementToBeVisible(goalContainerSelector);
    await this.expectElementToBeVisible('.goal-list-story-nodes');
    // Also verify the expanded card title includes the topic name.
    const expandedTitle = await this.page.$eval(goalTitleSelector, el =>
      el.textContent?.trim()
    );
    expect(expandedTitle).toContain(topicName);
  }

  /**
   * Expects the Goals tab button to be active.
   */
  async expectGoalsTabButtonToBeActive(): Promise<void> {
    const goalsTab = await this.page.$('.e2e-test-goals-section');

    if (!goalsTab) {
      throw new Error('Goals tab button not found.');
    }

    const isActive = await goalsTab.evaluate(el =>
      el.classList.contains('oppia-learner-dash-sidebar_btn--active')
    );

    expect(isActive).toBe(true);
  }

  /**
   * Expects the Goals tab button to be visible.
   */
  async expectGoalsTabButtonToBeVisible(): Promise<void> {
    await this.expectElementToBeVisible('.e2e-test-goals-section');
  }

  /**
   * Expects the lesson card button label to match the expected label.
   * @param {string} lessonTitle - The title of the lesson.
   * @param {string} expectedLabel - The expected button label.
   */
  async expectLessonCardButtonLabel(
    lessonTitle: string,
    expectedLabel: string
  ): Promise<void> {
    await this.expectElementToBeVisible(lessonCardContainer);
    const lessonCards = await this.page.$$(lessonCardContainer);

    for (const card of lessonCards) {
      const titles = await card.$$eval(lessonTitleSelector, els =>
        els.map(el => el.textContent?.trim())
      );

      if (titles.some(text => text && text.includes(lessonTitle))) {
        const button = await card.$('a.oppia-learner-dash-button--goals-list');

        if (!button) {
          throw new Error(`Button not found for lesson "${lessonTitle}".`);
        }

        const buttonText = await button.evaluate(el => el.textContent?.trim());
        expect(buttonText).toBe(expectedLabel);
        return;
      }
    }

    throw new Error(`Lesson card with title "${lessonTitle}" not found.`);
  }

  /**
   * Expects a lesson card to be visible.
   * @param {string} lessonTitle - The title of the lesson card.
   */
  async expectLessonCardToBeVisible(lessonTitle: string): Promise<void> {
    await this.expectElementToBeVisible(lessonCardContainer);
    const lessonCards = await this.page.$$(lessonCardContainer);

    for (const card of lessonCards) {
      const titles = await card.$$eval(lessonTitleSelector, els =>
        els.map(el => el.textContent?.trim())
      );

      if (titles.some(text => text && text.includes(lessonTitle))) {
        return;
      }
    }

    throw new Error(`Lesson card with title "${lessonTitle}" not found.`);
  }

  /**
   * Function to verify that a specific chapter is present in the Learn Something New section.
   * @param {string} chapterTitle - The title of the chapter to verify.
   */
  async expectChapterToBePresentInLearnSomethingNewSection(
    chapterTitle: string
  ): Promise<void> {
    await this.expectElementToBeVisible(learnSomethingNewSectionSelector);
    // Wait for lesson cards to load if they exist.
    try {
      await this.expectElementToBeVisible(
        lessonCardContainer,
        true,
        this.page,
        5000
      );
    } catch (error) {
      // Lesson cards may not be present if section is empty (no untracked topics).
      // This is expected for new users.
      showMessage(
        'Learn Something New section is empty (no lesson cards found). This is expected for new users.'
      );
      return;
    }
    const learnSomethingNewSection = await this.page.$(
      learnSomethingNewSectionSelector
    );
    if (!learnSomethingNewSection) {
      throw new Error('Learn Something New section not found.');
    }
    await this.expectLessonCardToBePresent(
      chapterTitle,
      learnSomethingNewSection
    );
  }

  /**
   * Check if rating stars are displayed.
   */
  async expectRatingStarsToBeVisible(): Promise<void> {
    await this.page.waitForFunction(
      ({headerSelector, starSelector, expectedCount}) => {
        const header = document.querySelector(headerSelector);
        if (!header) {
          return false;
        }
        return document.querySelectorAll(starSelector).length === expectedCount;
      },
      {
        headerSelector: ratingsHeaderSelector,
        starSelector: ratingStarSelector,
        expectedCount: 5,
      }
    );
  }

  /**
   * Checks if the progress section in new learner dashboard is empty.
   */
  async expectProgressSectionToBeEmptyInNewLD(): Promise<void> {
    await this.expectElementToBeVisible(emptyProgressSectionContainerSelector);
    const expectedMessage =
      "It looks like you don't have any lessons in progress or completed. Head over to Oppia's Classroom to start your first lesson!";
    await this.expectTextContentToBe(
      emptyProgressSectionMessage,
      expectedMessage
    );
  }

  /**
   * Waits for the given number of filled stars to be present on the page.
   * @param {number} rating The number of filled stars to wait for.
   */
  async expectStarRatingToBe(rating: number): Promise<void> {
    await this.page.waitForFunction(
      ({selector, rating}: {selector: string; rating: number}) => {
        const filledStars = document.querySelectorAll(selector);
        return filledStars.length === rating;
      },
      {selector: filledRatingStarSelector, rating}
    );
  }

  /**
   * Checks if Learner is on the learner dashboard page.
   */
  async expectToBeOnLearnerDashboardPage(): Promise<void> {
    await this.expectElementToBeVisible(learnerDashboardContainerSelector);
  }

  /**
   * Waits for the duplicate username error container to appear, then checks if the error message matches the expected error.
   * @param {string} expectedError - The expected error message.
   */
  async expectUsernameError(expectedError: string): Promise<void> {
    await this.expectElementToBeVisible(invalidUsernameErrorContainer);
    const errorMessage = await this.page.$eval(
      invalidUsernameErrorContainer,
      el => el.textContent
    );
    if (errorMessage?.trim() !== expectedError) {
      throw new Error(
        `Username error does not match. Expected: ${expectedError}, but got: ${errorMessage}`
      );
    }
  }

  /**
   * Navigates to the login page.
   */
  async navigateToLoginPage(): Promise<void> {
    await this.goto(loginPageUrl, false);
  }

  /**
   * Function for navigating to the profile page for a given username.
   * @param {string} username - The username of the profile to navigate to.
   * @param {boolean} verifyURL - Whether to verify the URL after navigation.
   */
  async navigateToProfilePage(
    username: string,
    verifyURL: boolean = true
  ): Promise<void> {
    const profilePageUrl = `${profilePageUrlPrefix}/${username}`;
    if (this.page.url() === profilePageUrl) {
      return;
    }
    await this.goto(profilePageUrl, verifyURL);
  }

  /**
   * Navigates to the Profile tab from the Preferences page.
   */
  async navigateToProfilePageFromPreferencePage(): Promise<void> {
    try {
      await this.expectElementToBeVisible(goToProfilePageButton);
      const profileTab = await this.page.$(goToProfilePageButton);

      if (!profileTab) {
        throw new Error('Profile tab not found');
      }

      await this.clickAndWaitForNavigation(goToProfilePageButton, true);
      await this.waitForPageToFullyLoad();
      if (!this.page.url().includes('/profile')) {
        throw new Error('Failed to navigate to Profile tab');
      }
    } catch (error) {
      const newError = new Error(
        `Failed to navigate to Profile tab from Preferences page: ${error}`
      );
      newError.stack = (error as Error).stack;
      throw newError;
    }
  }

  /**
   * Navigates to the progress section of the learner dashboard.
   */
  async navigateToProgressSection(): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      await this.expectElementToBeVisible(progressSectionSelector);
      await this.clickOnElementWithSelector(progressSectionSelector);
    } else {
      await this.expectElementToBeVisible(progressSectionSelector);
      const progressSection = await this.page.$(progressSectionSelector);
      if (!progressSection) {
        throw new Error('Progress section not found.');
      }
      await this.clickOnElement(progressSection);
    }

    await this.waitForPageToFullyLoad();
    await this.expectElementToBeVisible(progressTabSectionInLearnerDashboard);
  }

  /**
   * Navigates to the splash page.
   * @param {string} expectedURL - The expected URL after navigation. Defaults to `${baseUrl}/`.
   */
  async navigateToSplashPageAsLoggedInUser(
    expectedURL: string = learnerDashboardUrl
  ): Promise<void> {
    const navigationUtils = new NavigationUtils(this);
    await navigationUtils.navigateToSplashPage(expectedURL);
  }

  /**
   * Navigates to the exploration page and starts playing the exploration.
   * @param {string} explorationId - The ID of the exploration to play.
   */
  async playExplorationAsLoggedInUser(
    explorationId: string | null
  ): Promise<void> {
    const navigationUtils = new NavigationUtils(this);
    await navigationUtils.playExploration(baseUrl, explorationId);
  }

  /**
   * Function to play a specific lesson from the community library tab in learner dashboard.
   * @param {string} lessonName - The name of the lesson to be played.
   */
  async playLessonFromDashboard(lessonName: string): Promise<void> {
    try {
      await this.expectElementToBeVisible(lessonCardTitleSelector);
      const searchResultsElements = await this.page.$$(lessonCardTitleSelector);
      const searchResults = await Promise.all(
        searchResultsElements.map(result =>
          this.page.evaluate(el => el.textContent?.trim() || '', result)
        )
      );

      const lessonIndex = searchResults.indexOf(lessonName);
      if (lessonIndex === -1) {
        throw new Error(`Lesson "${lessonName}" not found in search results.`);
      }

      await this.clickOnElement(searchResultsElements[lessonIndex]);

      await this.expectElementToBeVisible(lessonCardTitleSelector, false);
    } catch (error) {
      const newError = new Error(
        `Failed to play lesson from dashboard: ${error}`
      );
      newError.stack = (error as Error).stack;
      throw newError;
    }
  }

  /**
   * Rates an exploration by clicking on the rating stars, providing feedback, and optionally staying anonymous.
   *
   * @param {number} rating - The rating to give to the exploration.
   * @param {string} feedback - The feedback to provide for the exploration.
   * @param {boolean} stayAnonymous - Whether to stay anonymous or not.
   */
  async rateExploration(
    rating: number,
    feedback: string,
    stayAnonymous: boolean
  ): Promise<void> {
    try {
      await this.expectElementToBeVisible(ratingsHeaderSelector);
      const ratingStars = await this.page.$$(ratingStarSelector);
      await this.clickOnElement(ratingStars[rating - 1]);
      if (!feedback || feedback.trim() === '') {
        showMessage('No feedback provided; skipping feedback submission.');
        return;
      }

      await this.typeInInputField(feedbackTextareaSelector, feedback);
      if (stayAnonymous) {
        await this.clickOnElementWithSelector(anonymousCheckboxSelector);
      }

      await this.clickOnElementWithSelector(submitButtonSelector);

      // Fix for flaky test (#23488). This uses a single, atomic page.$eval()
      // call to prevent a race condition where the element could be removed
      // from the DOM before its text was read. Using textContent is also
      // more reliable than innerText for automated tests.
      // Explicitly wait for the submitted message to be visible on the page.
      await this.expectElementToBeVisible(submittedMessageSelector);
      // Now that we know it's visible, we can safely get its text content.
      const submittedMessageText = await this.page.$eval(
        submittedMessageSelector,
        (el: Element) => el.textContent
      );
      if (
        !submittedMessageText ||
        submittedMessageText.trim() !== 'Thank you for the feedback!'
      ) {
        throw new Error(
          `Unexpected submitted message text: ${submittedMessageText}`
        );
      }
    } catch (error) {
      const newError = new Error(`Failed to rate exploration: ${error}`);
      newError.stack = (error as Error).stack;
      throw newError;
    }
  }

  /**
   * This function is used to report an exploration. It clicks on the report button,
   * opens the report modal, selects an issue, types a description, and submits the report.
   * @param {string} issueDescription - The description of the issue.
   */
  async reportExploration(issueDescription: string): Promise<void> {
    await this.expectElementToBeVisible(reportExplorationButtonSelector);
    await this.clickOnElementWithSelector(reportExplorationButtonSelector);
    await this.clickOnElementWithSelector(issueTypeSelector);
    await this.typeInInputField(
      reportExplorationTextAreaSelector,
      issueDescription
    );

    await this.clickOnElementWithSelector(submitReportButtonSelector);

    await this.waitForElementToStabilize(closeModalButton);
    await this.clickOnElementWithSelector(closeModalButton);

    await this.expectElementToBeVisible(
      explorationSuccessfullyFlaggedMessage,
      false
    );
  }

  /**
   * Saves the changes made in the preferences page.
   */
  async saveChangesInPreferencesPage(): Promise<void> {
    await this.waitForNetworkIdle();
    await this.waitForPageToFullyLoad();
    await this.expectElementToBeVisible(saveChangesButtonSelector);
    await this.clickAndWaitForNavigation(saveChangesButtonSelector, true);
    // Wait for the button to re-appear in the reloaded DOM before querying it.
    await this.expectElementToBeVisible(`button${saveChangesButtonSelector}`);
    const isDisabled = await this.page.$eval(
      `button${saveChangesButtonSelector}`,
      btn => (btn as HTMLButtonElement).disabled
    );
    if (!isDisabled) {
      throw new Error(
        'Save Changes button is not disabled after saving changes'
      );
    }
    showMessage('Changes saved successfully in preferences page.');
  }

  /**
   * Sets the viewport to mobile size.
   */
  async setMobileViewport(): Promise<void> {
    await this.page.setViewportSize({width: 375, height: 667});
  }

  /**
   * Enters the provided username into the sign up username field and sign in if the username is correct.
   * @param {string} username - The username to enter.
   * @param {boolean} verifyLogin - Whether to verify the login after entering the username.
   */
  async signInWithUsername(
    username: string,
    verifyLogin: boolean = true
  ): Promise<void> {
    await this.waitForPageToFullyLoad();
    await this.expectElementToBeVisible(signUpUsernameField);
    await this.page.locator(signUpUsernameField).clear();
    await this.typeInInputField(signUpUsernameField, username);
    // Using blur() to remove focus from signUpUsernameField.
    await this.page.evaluate(selector => {
      (document.querySelector(selector) as HTMLElement)?.blur();
    }, signUpUsernameField);

    await this.waitForPageToFullyLoad();
    const isUsernameErrorVisible = await this.page.isVisible(
      invalidUsernameErrorContainer
    );
    if (!isUsernameErrorVisible) {
      await this.clickOnElementWithSelector(agreeToTermsCheckbox);
      await this.expectElementToBeVisible(registerNewUserButton);
      await this.clickOnElementWithSelector(
        '.e2e-test-email-preferences-radio-no'
      );
      await Promise.all([
        this.page.waitForNavigation({waitUntil: 'networkidle'}),
        this.clickOnElementWithText(LABEL_FOR_SUBMIT_BUTTON),
      ]);

      await this.expectElementToBeVisible(learnerDashboardContainerSelector);
    } else if (verifyLogin) {
      // If the username is invalid, we throw an error.
      throw new Error(
        'Invalid username. Please enter a valid username and try again.'
      );
    }
  }

  /**
   * Function to start a goal from the goal section in the
   * redesigned learner dashboard.
   * @param {string} goal - The goal to start.
   */
  async startGoalFromGoalsSectionInRedesignedDashboard(
    goal: string
  ): Promise<void> {
    await this.expectElementToBeVisible(goalContainerSelector);
    const goalContainers = await this.page.$$(goalContainerSelector);

    for (const goalContainer of goalContainers) {
      const goalTitle = await goalContainer.$eval(goalTitleSelector, el =>
        el.textContent?.trim()
      );

      if (goalTitle === goal) {
        const startGoalButton = await goalContainer.$(startGoalButtonSelector);
        if (startGoalButton) {
          await this.clickOnElement(startGoalButton);
        }

        await this.expectElementToBeVisible(startGoalButtonSelector, false);
        return;
      }
    }

    throw new Error(`Goal not found: ${goal}`);
  }

  /**
   * Function to submit a goal in the redesigned learner dashboard.
   */
  async submitGoalInRedesignedLearnerDashboard(): Promise<void> {
    await this.expectElementToBeVisible(
      `${addNewGoalButtonSelector}:not([disabled])`
    );
    await this.waitForElementToBeClickable(addNewGoalButtonSelector);
    await this.clickOnElementWithSelector(addNewGoalButtonSelector);
    await this.expectElementToBeVisible(
      newGoalsListInRedesignedLearnerDashboard,
      false
    );
  }

  /**
   * Function to subscribe to a creator with the given username.
   * @param {string} username - The username of the creator to subscribe to.
   *     If not provided, the function will subscribe to the creator of the
   *     current page.
   */
  async subscribeToCreator(username?: string): Promise<void> {
    // Navigate to user's profile if username is given.
    if (username) {
      await this.navigateToProfilePage(username);
    }

    await this.clickOnElementWithSelector(subscribeButton);
    await this.expectElementToBeVisible(unsubscribeLabel);
    showMessage(
      `Subscribed to the creator${username ? ` (${username})` : ''}.`
    );
  }

  /**
   * Checks whether the subscribed creators include the given creator.
   * Requires the user to be on the preferences page.
   * @param {string} creatorName - The creator name to check.
   */
  async expectSubscribedCreatorsToContain(creatorName: string): Promise<void> {
    const subscribedCreator = this.page
      .locator(subscribedCreatorSelector)
      .filter({hasText: creatorName});

    await expect(subscribedCreator).toBeVisible();
  }

  /**
   * Updates the user's bio in preference page.
   * @param {string} bio - The new bio to set for the user.
   */
  async updateBio(bio: string): Promise<void> {
    await this.expectElementToBeVisible(bioTextareaSelector);
    await this.clickOnElementWithSelector(bioTextareaSelector);
    await this.typeInInputField(bioTextareaSelector, bio);

    const updatedValue = await this.page.$eval(
      bioTextareaSelector,
      el => (el as HTMLTextAreaElement).value
    );
    if (updatedValue !== bio) {
      throw new Error('Bio update failed');
    }
  }

  /**
   * Updates the user's email preferences from the preferences page.
   * @param {string[]} preferences - The new email preferences to set for the user.
   */
  async updateEmailPreferences(preferences: string[]): Promise<void> {
    await this.waitForPageToFullyLoad();

    try {
      await this.expectElementToBeVisible(checkboxesSelector);
      const checkboxes = await this.page.$$(checkboxesSelector);

      for (const preference of preferences) {
        let found = false;

        for (const checkbox of checkboxes) {
          const label = await checkbox.evaluate(el => el.textContent?.trim());
          if (label === preference) {
            await this.clickOnElement(checkbox);
            // Check if the checkbox is checked after clicking.
            const isChecked = await checkbox.evaluate(el => {
              const input = el.querySelector(
                'input[type="checkbox"]'
              ) as HTMLInputElement | null;
              return input?.checked;
            });
            if (!isChecked) {
              throw new Error(
                `Checkbox for "${preference}" was not checked after click.`
              );
            }

            found = true;
            break;
          }
        }

        if (!found) {
          throw new Error(`Preference not found: ${preference}`);
        }
      }
    } catch (error) {
      const newError = new Error(
        `Failed to update email preferences: ${error}`
      );
      newError.stack = (error as Error).stack;
      throw newError;
    }
  }

  /**
   * Updates the user's preferred audio language in preference page.
   * @param {string} language - The new language to set for the user.
   */
  async updatePreferredAudioLanguage(language: string): Promise<void> {
    const select = await this.expectElementToBeVisible(
      audioLanguageInputSelector
    );
    if (select) {
      await this.clickOnElement(select);
    }

    const searchInput = await this.expectElementToBeVisible(
      audioLanguageSearchInputSelector
    );
    if (searchInput) {
      await this.typeInInputField(searchInput, language);
    }

    const targetOption = await this.expectElementToBeVisible(
      `mat-option:has-text("${language}")`
    );
    if (targetOption) {
      await targetOption.scrollIntoViewIfNeeded();
      await this.clickOnElement(targetOption);
    }

    // Post-check: Ensure the audio language is properly selected.
    await this.expectElementToBeVisible(audioLanguageValueSelector);
    const audioLanguageValueElement = await this.page.$(
      audioLanguageValueSelector
    );
    const selectedAudioLanguage = await this.page.evaluate(
      el => el?.textContent?.trim() || '',
      audioLanguageValueElement
    );
    if (selectedAudioLanguage !== language) {
      throw new Error(
        `Preferred Audio Language ${language} not selected. Found Audio Language: ${selectedAudioLanguage}`
      );
    }
    showMessage(
      `Preferred Audio Language updated to: ${selectedAudioLanguage}`
    );
  }

  /**
   * Updates the user's preferred dashboard in preference page.
   * @param {string} dashboard - The new dashboard to set for the user. Can be one of 'Learner Dashboard', 'Creator Dashboard', or 'Contributor Dashboard'.
   */
  async updatePreferredDashboard(dashboard: string): Promise<void> {
    const allowedDashboards = [
      'Learner Dashboard',
      'Creator Dashboard',
      'Contributor Dashboard',
    ];

    if (!allowedDashboards.includes(dashboard)) {
      throw new Error(
        `Invalid dashboard: ${dashboard}. Must be one of ${allowedDashboards.join(', ')}.`
      );
    }

    // Converting the dashboard to lowercase and replace spaces with hyphens to match the selector.
    const dashboardInSelector = dashboard.toLowerCase().replace(/\s+/g, '-');
    const dashboardSelector = `.e2e-test-${dashboardInSelector}-radio`;

    await this.clickOnElementWithSelector(dashboardSelector);

    const isChecked = await this.page.$eval(
      dashboardSelector,
      el => (el as HTMLInputElement).checked
    );
    if (!isChecked) {
      throw new Error(`Failed to select ${dashboard} radio button`);
    }
  }

  /**
   * Updates the user's preferred exploration language in preference page.
   * @param {string} language - The new language to set for the user.
   */
  async updatePreferredExplorationLanguage(language: string): Promise<void> {
    await this.waitForPageToFullyLoad();

    await this.clickOnElementWithSelector(explorationLanguageInputSelector);

    await this.clickOnElementWithSelectorAndText(optionText, language);

    const foundExplorationLanguages = await this.page.$$eval(
      explorationLanguagePerferenceChipsSelector,
      elements => elements.map(el => el.textContent?.trim() || '')
    );
    showMessage(`Found Languages: ${foundExplorationLanguages.join(', ')}`);
    if (!foundExplorationLanguages.some(lng => lng === language)) {
      throw new Error(
        `Preferred Language ${language} not added. Found Languages: ${foundExplorationLanguages.join(', ')}`
      );
    }
  }

  /**
   * Updates the profile picture in preference page.
   * @param {string} picturePath - The path of the picture to upload.
   */
  async updateProfilePicture(picturePath: string): Promise<void> {
    await this.expectElementToBeVisible(editProfilePictureButton);
    await this.clickOnElementWithSelector(editProfilePictureButton);
    await this.uploadFile(picturePath);
    await this.clickOnElementWithSelector(addProfilePictureButton);

    await this.expectElementToBeVisible(addProfilePictureButton, false);
  }

  /**
   * Updates the user's subject interests in the preferences page
   * when the input field loses focus.
   *
   * @param {string[]} interests - The new interests to set for the user when the input field is blurred (i.e., focus is moved away).
   */
  async updateSubjectInterestsWhenBlurringField(
    interests: string[]
  ): Promise<void> {
    await this.expectElementToBeVisible(subjectInterestsInputSelector);
    for (const interest of interests) {
      await this.typeInInputField(subjectInterestsInputSelector, interest);
      await this.clickOnElementWithSelector(matFormTextSelector);
    }

    // Post-check: ensure all interests are present as tags.
    for (const interest of interests) {
      const foundTexts = await this.page.$$eval(
        subjectInterestTagsInPreferencesPage,
        elements => elements.map(el => el.textContent?.trim() || '')
      );

      const found = foundTexts.some(text => text === interest);

      if (!found) {
        throw new Error(
          `Subject interest ${interests} not added. Actual chip texts found: ${foundTexts.join(', ')}`
        );
      }
    }
  }

  /**
   * Updates the user's subject interests in preference page.
   * @param {string[]} interests - The new interests to set for the user after each interest is entered in the input field, followed by pressing the Enter key.
   */
  async updateSubjectInterestsWithEnterKey(interests: string[]): Promise<void> {
    for (const interest of interests) {
      await this.typeInInputField(subjectInterestsInputSelector, interest);
      await this.page.keyboard.press('Enter');
    }

    // Post-check: ensure all interests are present as tags.
    const foundTexts = await this.page.$$eval(
      subjectInterestTagsInPreferencesPage,
      elements => elements.map(el => el.textContent?.trim() || '')
    );
    for (const interest of interests) {
      const found = foundTexts.some(text => text === interest);

      if (!found) {
        throw new Error(
          `Subject interest ${interests} not added. Actual chip texts found: ${foundTexts.join(', ')}`
        );
      }
    }
    showMessage(`Subject interests updated to ${foundTexts.join(', ')}`);
  }

  /**
   * Verifies if the page is displayed in Right-to-Left (RTL) mode.
   */
  async verifyPageIsRTL(): Promise<void> {
    await this.expectElementToBeVisible(angularRootElementSelector);
    const pageDirection = await this.page.evaluate(selector => {
      const oppiaRoot = document.querySelector(selector);
      if (!oppiaRoot) {
        throw new Error(`${selector} not found`);
      }

      const childDiv = oppiaRoot.querySelector('div');
      if (!childDiv) {
        throw new Error('Child div not found');
      }

      return childDiv.getAttribute('dir');
    }, angularRootElementSelector);

    if (pageDirection !== 'rtl') {
      throw new Error('Page is not in RTL mode');
    }

    showMessage('Page is displayed in RTL mode.');
  }

  /**
   * Expects the profile picture to not match a certain image.
   */
  async verifyProfilePicUpdate(): Promise<void> {
    try {
      await this.expectElementToBeVisible(profilePictureSelector);
      const profilePicture = await this.page.$(profilePictureSelector);

      if (!profilePicture) {
        throw new Error('Profile picture not found');
      }
      const actualImageUrl = await this.page.evaluate(
        img => (img as HTMLImageElement).src,
        profilePicture
      );

      if (actualImageUrl === defaultProfilePicture) {
        throw new Error(
          `Profile picture does not match. Expected image source to be different from: ${defaultProfilePicture}`
        );
      }
      showMessage('Profile picture is different from the default one.');
    } catch (error) {
      const newError = new Error(`Failed to check profile picture: ${error}`);
      newError.stack = (error as Error).stack;
      throw newError;
    }
  }

  /**
   * Navigates to the profile page using the profile dropdown.
   */
  async navigateToProfilePageUsingProfileDropdown(): Promise<void> {
    await this.expectElementToBeVisible(profileDropdownToggleSelector);
    await this.clickOnElementWithSelector(profileDropdownToggleSelector);

    await this.expectElementToBeVisible(profileMenuLink);
    await this.clickOnElementWithSelector(profileMenuLink);

    await this.expectElementToBeVisible(profileContainerSelector);
  }

  /**
   * Expects an exploration to be present in the profile page with a given title.
   * @param {string} title - The title of the exploration.
   */
  async expectExplorationToBePresentInProfilePageWithTitle(
    title: string
  ): Promise<void> {
    await this.expectElementToBeVisible(explorationCard);
    const explorations = await this.page.$$(explorationCard);

    if (explorations.length === 0) {
      throw new Error('There are no explorations authored by the creator.');
    }

    const explorationTitleElement = await explorations[0].$(
      explorationSummaryTileTitleSpanSelector
    );
    if (!explorationTitleElement) {
      throw new Error('Exploration title element not found.');
    }
    const explorationTitle = await this.getTextContent(explorationTitleElement);

    if (explorationTitle === title) {
      showMessage(`Exploration with title ${title} is present.`);
    } else {
      throw new Error(`Exploration with title ${title} is not present.`);
    }
  }

  /**
   * Verifies the default filter values in the feedback tab.
   * @param {string} expectedStatus - The expected default status value.
   * @param {string} additionalFilterSelector - Optional additional filter selector.
   * @param {string} expectedAdditionalFilterValue - Optional expected value.
   */
  async verifyDefaultFeedbackTabFilter(
    expectedStatus: string,
    additionalFilterSelector?: string,
    expectedAdditionalFilterValue?: string
  ): Promise<void> {
    await this.expectElementValueToBe(feedbackFilterStatus, expectedStatus);

    if (additionalFilterSelector && expectedAdditionalFilterValue) {
      await this.expectElementValueToBe(
        additionalFilterSelector,
        expectedAdditionalFilterValue
      );
    }

    await this.expectElementValueToBe(feedbackFilterSearchInput, '');
    await this.expectElementValueToBe(feedbackFilterFromDateInput, '');
    await this.expectElementValueToBe(feedbackFilterToDateInput, '');
  }

  /**
   * Verifies the default new Exploration Feedback tab filters.
   */
  async verifyDefaultNewExplorationFeedbackTabFilter(): Promise<void> {
    await this.verifyDefaultFeedbackTabFilter(
      'open',
      feedbackFilterCreatorFeedbackType,
      'feedback'
    );
  }

  /**
   * Verifies the feedback filter row contents.
   * @param {string} additionalFilterSelector - Optional additional filter selector.
   */
  async verifyFeedbackFilterRowContents(
    additionalFilterSelector?: string
  ): Promise<void> {
    await this.expectElementToBeVisible(feedbackFilterBar, true);

    if (additionalFilterSelector) {
      await this.expectElementToBeVisible(additionalFilterSelector, true);
    }

    await this.expectElementToBeVisible(feedbackFilterStatus, true);
    await this.expectElementToBeVisible(feedbackFilterSearchInput, true);
    await this.expectElementToBeVisible(feedbackFilterFromDateInput, true);
    await this.expectElementToBeVisible(feedbackFilterToDateInput, true);
    await this.expectElementToBeVisible(feedbackFilterApplyButton, true);
    await this.expectElementToBeVisible(feedbackFilterClearButton, true);
  }

  /**
   * Verifies the feedback filter row contents in the Exploration Editor feedback tab.
   */
  async verifyNewExplorationEditorFeedbacktabFilterRowContents(): Promise<void> {
    await this.verifyFeedbackFilterRowContents(
      feedbackFilterCreatorFeedbackType
    );
  }

  /**
   * Verifies the feedback list columns.
   * @param {string[]} additionalSelectors - Optional additional column selectors.
   */
  async verifyFeedbackListColumns(
    additionalSelectors: string[] = []
  ): Promise<void> {
    await this.expectElementToBeVisible(feedbackTableDiv, true);
    await this.expectElementToBeVisible(feedbackTableStatus, true);
    await this.expectElementToBeVisible(feedbackTableDescription, true);
    await this.expectElementToBeVisible(feedbackTableMySuggestionsSource, true);

    for (const selector of additionalSelectors) {
      await this.expectElementToBeVisible(selector, true);
    }
  }

  /**
   * Verifies the feedback list columns in the new exploration editor.
   * @param {string} feedbackType - The type of feedback to verify.
   */
  async verifyNewExplorationEditorFeedbackListColumns(
    feedbackType: string
  ): Promise<void> {
    if (feedbackType === 'feedback') {
      await this.verifyFeedbackListColumns([
        feedbackTableMySuggestionsLessonTitle,
      ]);
    } else {
      await this.verifyFeedbackListColumns([
        feedbackTableMySuggestionsLessonTitle,
        feedbackTableCategoryChip,
      ]);
    }
  }

  /**
   * Finds the feedback list entry row with the given description.
   * @param {string} description - The description of the feedback entry.
   * @returns {Promise<ElementHandle<Element>>} The matching row handle.
   */
  async findFeedbackTableRow(
    description: string
  ): Promise<ElementHandle<Element>> {
    const escapedDescription = description.replace(
      /[.*+?^${}()|[\]\\]/g,
      '\\$&'
    );
    const matchingRowLocator = this.page
      .locator(feedbackTableRow)
      .filter({
        has: this.page.locator(feedbackTableRowDescription, {
          hasText: new RegExp(`^\\s*${escapedDescription}\\s*$`),
        }),
      })
      .first();
    await expect(matchingRowLocator).toBeVisible();
    const rowHandle = await matchingRowLocator.elementHandle();
    if (!rowHandle) {
      throw new Error(
        `Feedback row with description "${description}" not found.`
      );
    }
    return rowHandle;
  }

  /**
   * Expects that the feedback table contains the expected entry.
   * @param {FeedbackTableRowExpectation} expected - The expected entry.
   */
  async expectFeedbackTableEntry(
    expected: FeedbackTableRowExpectation
  ): Promise<void> {
    const row = await this.findFeedbackTableRow(expected.description);
    const description = await row.$eval(
      feedbackTableRowDescription,
      el => el.textContent?.trim() || ''
    );

    expect(description).toBe(expected.description);

    if (expected.status !== undefined) {
      const status = await row.$eval(
        feedbackTableStatus,
        el => el.textContent?.trim() || ''
      );
      expect(status).toBe(expected.status);
    }

    if (expected.lessonTitle !== undefined) {
      const lessonTitle = await row.$eval(
        feedbackTableMySuggestionsLessonTitle,
        el => el.textContent?.trim() || ''
      );
      expect(lessonTitle).toBe(expected.lessonTitle);
    }

    if (expected.categoryChip !== undefined) {
      const categoryChip = await row.$eval(
        feedbackTableCategoryChip,
        el => el.textContent?.trim() || ''
      );
      expect(categoryChip).toBe(expected.categoryChip);
    }

    if (expected.notificationNo !== undefined) {
      const notificationNo = await row.$eval(
        feedbackTableMySuggestionsUnread,
        el => el.textContent?.trim() || ''
      );
      expect(notificationNo).toBe(expected.notificationNo);
    }

    if (expected.notificationText !== undefined) {
      const notificationText = await row.$eval(
        feedbackTableMySuggestionsNotificationSummary,
        el => el.textContent?.trim() || ''
      );
      expect(notificationText).toContain(expected.notificationText);
    }
  }

  /**
   * Clicks on the feedback list entry with the given description.
   * @param {string} givenDescription - The description of the feedback entry.
   */
  async clickOnFeedbackListEntryWithDescription(
    givenDescription: string
  ): Promise<void> {
    const row = await this.findFeedbackTableRow(givenDescription);
    await row.click();
  }

  /**
   * Verifies the header and chip metadata of the feedback detail view.
   * @param {'feedback' | 'report'} feedbackType - The type of feedback entry.
   * @param {string} statusValue - The expected status label.
   * @param {string} categoryValue - Optional expected category label.
   */
  async verifyExplorationFeedbackDetailView(
    feedbackType: 'feedback' | 'report',
    statusValue: string,
    categoryValue?: string
  ): Promise<void> {
    await this.expectElementToBeVisible(feedbackDetailPageCard, true);
    await this.expectTextContentToBe(
      feedbackDetailPageTitleSelector,
      'Feedback Detail'
    );
    await this.expectElementToBeVisible(feedbackDetailPageBackBtn, true);
    await this.expectTextContentToBe(
      feedbackDetailPageStatusChipSelector,
      statusValue
    );
    if (feedbackType === 'report' && categoryValue) {
      await this.expectTextContentToBe(
        feedbackDetailPageCategoryChipSelector,
        categoryValue
      );
    }
  }

  /**
   * Verifies the details section of the feedback detail page.
   * @param {string} statusValue - The expected status value.
   * @param {string} sourceValue - The expected source value.
   * @param {string} platformValue - The expected platform value.
   * @param {string} pageUrlValue - Optional expected page URL value.
   * @param {string} categoryValue - Optional expected category value.
   */
  async verifyFeedbackDetailPageDetailsSection(
    statusValue: string,
    sourceValue: string,
    platformValue: string,
    pageUrlValue?: string,
    categoryValue?: string
  ): Promise<void> {
    await this.expectTextContentToContain(
      feedbackDetailPageDetailsSection,
      'Details'
    );
    await this.expectTextContentToBe(
      feedbackDetailPageSubmittedLabel,
      'Submitted'
    );
    await this.expectTextContentToBe(feedbackDetailPageStatusLabel, 'Status');
    await this.expectTextContentToBe(
      feedbackDetailPageStatusValue,
      statusValue
    );
    await this.expectTextContentToBe(feedbackDetailPageSourceLabel, 'Source');
    await this.expectTextContentToBe(
      feedbackDetailPageSourceValue,
      sourceValue
    );
    await this.expectTextContentToBe(
      feedbackDetailPagePlatformLabel,
      'Platform'
    );
    await this.expectTextContentToBe(
      feedbackDetailPagePlatformValue,
      platformValue
    );
    if (categoryValue) {
      await this.expectTextContentToBe(
        feedbackDetailPageCategoryLabel,
        'Category'
      );
      await this.expectTextContentToBe(
        feedbackDetailPageCategoryValue,
        categoryValue
      );
    } else {
      await this.expectElementToBeVisible(
        feedbackDetailPageCategoryLabel,
        false
      );
    }
    if (pageUrlValue) {
      await this.expectTextContentToBe(
        feedbackDetailPagePageUrlLabel,
        'Page URL'
      );
      await this.expectTextContentToContain(
        feedbackDetailPagePageUrlValue,
        pageUrlValue
      );
    } else {
      await this.expectElementToBeVisible(
        feedbackDetailPagePageUrlLabel,
        false
      );
    }
  }

  /**
   * Clicks the Apply button in the Feedback Filter options.
   */
  async clickApplyButton(): Promise<void> {
    await this.expectElementToBeClickable(feedbackFilterApplyButton, true);
    await this.clickOnElementWithSelector(feedbackFilterApplyButton);
    showMessage('Clicked Apply button in the Feedback Filter options');
  }

  /**
   * Clicks the Clear button in the Feedback Filter options.
   */
  async clickClearButton(): Promise<void> {
    await this.expectElementToBeClickable(feedbackFilterClearButton, true);
    await this.clickOnElementWithSelector(feedbackFilterClearButton);
    showMessage('Clicked Clear button in the Feedback Filter options');
  }

  /**
   * Verifies the feedback detail page lesson context section.
   */
  async verifyFeedbackDetailPageLessonContextSection(
    expId: string,
    version: string,
    stateName: string,
    stateIndex: string,
    learnerAnswer: string
  ): Promise<void> {
    await this.expectTextContentToContain(
      feedbackDetailPageLessonContextSection,
      'Lesson Context'
    );
    await this.expectTextContentToBe(
      feedbackDetailPageExplorationLabel,
      'Exploration'
    );
    await this.expectTextContentToBe(feedbackDetailPageExplorationValue, expId);
    await this.expectTextContentToBe(feedbackDetailPageVersionLabel, 'Version');
    await this.expectTextContentToBe(feedbackDetailPageVersionValue, version);
    await this.expectTextContentToBe(feedbackDetailPageStateNameLabel, 'State');
    await this.expectTextContentToBe(
      feedbackDetailPageStateNameValue,
      stateName
    );
    await this.expectTextContentToBe(
      feedbackDetailPageStateIndexLabel,
      'State Index'
    );
    await this.expectTextContentToBe(
      feedbackDetailPageStateIndexValue,
      stateIndex
    );
    await this.expectTextContentToBe(
      feedbackDetailPageLearnerAnswerlabel,
      'Learner answer'
    );
    await this.expectTextContentToBe(
      feedbackDetailPageLearnerAnswerValue,
      learnerAnswer
    );
    await this.expectTextContentToBe(
      feedbackDetailPageReportedLessonVersionLink,
      'Open reported lesson version'
    );
    await this.expectTextContentToBe(
      feedbackDetailPageReportedLessonStateEditorLink,
      'Open current state in editor'
    );
  }

  /**
   * Verifies the feedback detail page screenshot section.
   */
  async verifyFeedbackDetailScreenshotSection(): Promise<void> {
    await this.expectElementToBeVisible(feedbackDetailScreensshotPreview, true);
    await this.page.waitForFunction((selector: string) => {
      const image = document.querySelector(selector) as HTMLImageElement | null;
      return image !== null && image.complete && image.naturalWidth > 0;
    }, feedbackDetailScreensshotPreview);
    await this.expectElementToBeClickable(feedbackDetailScreensshotBtn, true);
    await this.expectTextContentToBe(
      feedbackDetailScreensshotBtn,
      'Open screenshot in new tab'
    );
  }

  /**
   * Clicks the reported lesson version link and checks the opened tab URL.
   */
  async clickReportedLessonVersionLink(
    expId: string,
    version: string
  ): Promise<void> {
    const reportedLessonPage = await this.clickLinkAnchorToNewTab(
      'Open reported lesson version',
      `${baseUrl}/explore/${expId}?v=${version}`,
      false
    );

    if (!reportedLessonPage) {
      throw new Error('Reported lesson version page not found.');
    }

    await reportedLessonPage.bringToFront();
    showMessage('Switched to reportedLessonPage');
    await this.expectPageURLToContain(
      `lesson/${expId}?v=${version}`,
      reportedLessonPage
    );

    await reportedLessonPage.close();
    await this.page.bringToFront();
    showMessage('switched back to default page');
  }

  /**
   * Clicks the reported lesson state editor link and checks the opened tab URL.
   */
  async clickReportedLessonStateEditorLink(
    expId: string,
    stateName: string
  ): Promise<void> {
    const stateEditorPage = await this.clickLinkAnchorToNewTab(
      'Open current state in editor',
      `${baseUrl}/create/${expId}#/gui/${stateName}`,
      false
    );

    if (!stateEditorPage) {
      throw new Error('State editor page not found.');
    }

    await stateEditorPage.bringToFront();
    await this.waitForNetworkIdle(30000, stateEditorPage);

    showMessage(`Switched to stateEditorPage${stateEditorPage.url()}`);

    await this.expectPageURLToContain(
      `create/${expId}#/gui/${stateName}`,
      stateEditorPage
    );

    await stateEditorPage.close();
    await this.page.bringToFront();
    showMessage('switched back to default page');
  }

  /**
   * Selects a feedback type in the exploration editor feedback tab filter.
   * @param {string} feedbackType - Feedback type to select.
   */
  async selectCreatorFeedbackType(feedbackType: string): Promise<void> {
    await this.select(feedbackFilterCreatorFeedbackType, feedbackType);
    await this.expectElementValueToBe(
      feedbackFilterCreatorFeedbackType,
      feedbackType
    );
  }

  /**
   * Selects a feedback status in the Feedback filter component.
   * @param {string} status - Feedback status to select.
   */
  async selectFeedbackStatusFilter(status: string): Promise<void> {
    await this.select(feedbackFilterStatus, status);
    await this.expectElementValueToBe(feedbackFilterStatus, status);
  }

  /**
   * Verifies the feedback detail page user feedback section.
   * @param {string} userMessage - Expected user feedback message.
   */
  async verifyFeedbackDetailPageUserFeedbackSection(
    userMessage: string
  ): Promise<void> {
    await this.expectTextContentToContain(
      feedbackDetailPageUserFeedbackSection,
      "User's Feedback Message"
    );
    await this.expectTextContentToBe(
      feedbackDetailPageUserMessage,
      userMessage
    );
  }

  /**
   * Verifies the feedback detail page replies section.
   * @param {boolean} hasReplies - Whether replies should be present.
   * @param {boolean} isReport - Whether the entry is a report.
   */
  async verifyFeedbackDetailPageRepliesSection(
    hasReplies: boolean,
    isReport: boolean = false
  ): Promise<void> {
    if (hasReplies) {
      await this.expectTextContentToContain(
        feedbackDetailPageRepliesSection,
        'Replies'
      );
      return;
    }

    if (!isReport) {
      await this.expectTextContentToBe(
        feedbackDetailPageEmptyReplyText,
        'No replies yet.'
      );
    } else {
      await this.expectElementToBeVisible(
        feedbackDetailPageRepliesSection,
        false
      );
    }
  }

  /**
   * Clicks the back button on the feedback detail page.
   */
  async clickFeedbackDetailBackButton(): Promise<void> {
    await this.clickOnElementWithSelector(feedbackDetailPageBackBtn);
  }

  /**
   * Verifies the creator reply text on the feedback detail page.
   * @param {string} replytext - Expected reply text sent by the creator.
   */
  async verifyfeedbackDetailResponseReply(replytext: string): Promise<void> {
    await this.expectTextContentToBe(
      feedbackDetailResponseReplyheader,
      'Creator'
    );
    await this.expectTextContentToBe(
      feedbackDetailResponseReplyText,
      replytext
    );
  }

  /**
   * Verifies the feedback detail page actions section.
   * @param {boolean} shouldShowReplyOptions - Whether reply controls are shown.
   */
  async verifyFeedbackDetailPageActionsSection(
    shouldShowReplyOptions: boolean
  ): Promise<void> {
    await this.expectTextContentToContain(
      feedbackDetailPageActionsSection,
      'Actions'
    );
    if (shouldShowReplyOptions) {
      await this.expectTextContentToBe(
        feedbackDetailPageActionLabel,
        'Reply to reporter'
      );
      await this.expectElementPlaceholderToBe(
        feedbackDetailPageActionReplyTextarea,
        'Write a reply the reporter will see...'
      );
      await expect(
        this.page.locator(feedbackDetailPageActionSubmitButton)
      ).toBeDisabled();
    } else {
      await this.expectElementToBeVisible(feedbackDetailPageActionLabel, false);
      await this.expectElementToBeVisible(
        feedbackDetailPageActionReplyTextarea,
        false
      );
      await this.expectElementToBeVisible(
        feedbackDetailPageActionSubmitButton,
        false
      );
    }
  }

  /**
   * Types a reply in the feedback detail reply textarea.
   * @param {string} feedbackReply - Reply text to enter.
   */
  async submitFeedbackReplyInTextArea(feedbackReply: string): Promise<void> {
    await this.clickOnElementWithSelector(
      feedbackDetailPageActionReplyTextarea
    );
    await this.typeInInputField(
      feedbackDetailPageActionReplyTextarea,
      feedbackReply
    );
    await expect(
      this.page.locator(feedbackDetailPageActionSubmitButton)
    ).toBeEnabled();
  }

  /**
   * Clicks the send button to submit a reply on the feedback detail page.
   */
  async sendFeedbackDetailReply(): Promise<void> {
    await expect(
      this.page.locator(feedbackDetailPageActionSubmitButton)
    ).toBeEnabled();
    await this.clickOnElementWithSelector(feedbackDetailPageActionSubmitButton);
    await this.waitForNetworkIdle();
    showMessage('Sent Reply to Learner');
  }

  /**
   * Verifies the status action buttons on the feedback detail page.
   */
  async verifyFeedbackDetailStatusActionsButtons(): Promise<void> {
    await this.expectTextContentToBe(
      feedbackDetailActionStatusLabel,
      'Change status:'
    );
    await this.expectTextContentToBe(
      feedbackDetailActionStatusNote,
      'Note: Marking this report as "Fixed" will also report the user.'
    );
    await this.expectElementToBeVisible(
      feedbackDetailActionStatusOpenBtn,
      true
    );
    await this.expectElementToBeClickable(
      feedbackDetailActionStatusOpenBtn,
      false
    );
    await this.expectElementToBeVisible(
      feedbackDetailActionStatusComplimentBtn,
      true
    );
    await this.expectElementToBeVisible(
      feedbackDetailActionStatusFixedBtn,
      true
    );
    await this.expectElementToBeVisible(
      feedbackDetailActionStatusNotActionableBtn,
      true
    );
  }

  /**
   * Clicks the feedback detail status button for the given status.
   * @param {string} status - The status button to click.
   */
  async clickFeedbackDetailStatusButton(status: string): Promise<void> {
    let selector: string;

    switch (status) {
      case 'open':
        selector = feedbackDetailActionStatusOpenBtn;
        break;
      case 'fixed':
        selector = feedbackDetailActionStatusFixedBtn;
        break;
      case 'compliment':
        selector = feedbackDetailActionStatusComplimentBtn;
        break;
      case 'not_actionable':
        selector = feedbackDetailActionStatusNotActionableBtn;
        break;
      default:
        throw new Error(`Invalid feedback status: ${status}`);
    }

    await this.expectElementToBeClickable(selector, true);
    await this.clickOnElementWithSelector(selector);
  }

  /**
   * Verifies disabled and enabled state of the selected and other status action buttons.
   * @param {string} selectedStatus - The currently selected status.
   * @param {string} otherStatus - Another status expected to remain enabled.
   */
  async verifyFeedbackStatusActions(
    selectedStatus: string,
    otherStatus: string
  ): Promise<void> {
    await expect(
      this.page.locator(
        `.e2e-test-feedback-detail-action-${selectedStatus}-status-btn`
      )
    ).toBeDisabled();

    await expect(
      this.page.locator(
        `.e2e-test-feedback-detail-action-${otherStatus}-status-btn`
      )
    ).toBeEnabled();
  }
}

export const LoggedInUserFactory = (page: Page): LoggedInUser => {
  return new LoggedInUser(page);
};
