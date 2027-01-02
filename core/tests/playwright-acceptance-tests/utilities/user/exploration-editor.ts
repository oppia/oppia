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
 * @fileoverview Utility functions for the Exploration Editor page.
 */

import {Page, ElementHandle, Download, Locator, expect} from '@playwright/test';
import {BaseUser} from '../common/playwright-utils';
import testConstants from '../common/test-constants';
import {showMessage} from '../common/show-message';
import {
  ExplorationEditorUtils,
  SettingsTabSection,
} from '../common/exploration-editor-utils';
import {RTEEditor} from '../common/rte-editor';
import * as fs from 'fs';
import * as path from 'path';
import {StateEditorUtils} from '../common/state-editor-utils';
import {ImageAreaSelection} from '../common/interactions/image-area-selection';

const creatorDashboardPage = testConstants.URLs.CreatorDashboard;
const baseUrl = testConstants.URLs.BaseURL;

const createExplorationButtonSelector =
  'button.e2e-test-create-new-exploration-button';
const saveContentButton = 'button.e2e-test-save-state-content';
const addInteractionButton = 'button.e2e-test-open-add-interaction-modal';
const customizeInteractionBodySelector = '.e2e-test-customize-interaction-body';
const MAX_NODE_LABEL_LENGTH = 15;
const languageUpdateDropdown =
  'mat-select.e2e-test-exploration-language-select';
const languageDropdownValueSelector =
  'mat-select.e2e-test-exploration-language-select .mat-select-value';
const saveInteractionButton = 'button.e2e-test-save-interaction';
const saveChangesButton = 'button.e2e-test-save-changes';
const editRoleButton = '.e2e-test-edit-roles';
const editRolesButtonContainer = '.oppia-edit-roles-btn-container';
const addUsernameInputBox = '#newMemberUsername';
const addRoleDropdown = 'mat-select.e2e-test-role-select';
const rolesHeaderSelector = '.e2e-test-roles-header';
const rolesContentSelector = '.e2e-test-roles-content';
const ownersListSelector = '.e2e-test-owner-role-names';
const communityOwnedMessageSelector = '.e2e-test-is-community-owned';

const addInteractionModalSelector = 'customize-interaction-body-container';
const addHintButton = 'button.e2e-test-oppia-add-hint-button';
const saveHintButton = 'button.e2e-test-save-hint';
const solutionInputNumeric = 'oppia-add-or-update-solution-modal input';
const solutionInputTextArea =
  'oppia-add-or-update-solution-modal textarea.e2e-test-description-box';
const addSolutionButton = 'button.e2e-test-oppia-add-solution-button';
const submitAnswerButton = '.e2e-test-submit-answer-button';
const previousCardButton = '.e2e-test-back-button';
const previewRestartButton = '.e2e-test-preview-restart-button';
const explorationCompletionToastMessage = '.e2e-test-lesson-completion-message';
const submitSolutionButton = 'button.e2e-test-submit-solution-button';
const textInputInteractionButton = 'div.e2e-test-interaction-tile-TextInput';
const interactionDiv = '.e2e-test-interaction';

const saveDraftButton = 'button.e2e-test-save-draft-button';
const commitMessageSelector = 'textarea.e2e-test-commit-message-input';
const publishExplorationButtonSelector = 'button.e2e-test-publish-exploration';
const explorationTitleInput = 'input.e2e-test-exploration-title-input-modal';
const explorationGoalInput = 'input.e2e-test-exploration-objective-input-modal';
const explorationCategoryDropdown =
  'mat-form-field.e2e-test-exploration-category-metadata-modal';
const setAsCheckpointButton = '.e2e-test-checkpoint-selection-checkbox';

const saveExplorationChangesButton = 'button.e2e-test-confirm-pre-publication';
const explorationConfirmPublishButton = '.e2e-test-confirm-publish';
const explorationIdElement = 'span.oppia-unique-progress-id';
const closePublishedPopUpButton = 'button.e2e-test-share-publish-close';

const explorationStateGraphModalSelector =
  '.e2e-test-exploration-state-graph-modal';
const mobileStateGraphResizeButton = '.e2e-test-mobile-graph-resize-button';
const currentCardNameContainerSelector = '.e2e-test-state-name-container';
const nodeWarningSignSelector = '.e2e-test-node-warning-sign';

const stateEditSelector = '.e2e-test-state-edit-content';
const stateResponsesSelector = '.e2e-test-default-response-tab';
const oppiaFeebackEditorContainerSelector = '.e2e-test-response-body-default';

const openOutcomeDestButton = '.e2e-test-open-outcome-dest-editor';
const destinationCardSelector = 'select.e2e-test-destination-selector-dropdown';
const addStateInput = '.e2e-test-add-state-input';
const saveOutcomeDestButton = '.e2e-test-save-outcome-dest';
const stateContentInputField = 'div.e2e-test-rte';

const discardDraftDropdownSelector = 'button.e2e-test-save-discard-toggle';
const desktopDiscardDraftButton = '.e2e-test-discard-changes';
const mobileDiscardButtonSelector = '.e2e-test-mobile-exploration-discard-tab';
const confirmDiscardButton = 'button.e2e-test-confirm-discard-changes';
const stateNameInputSelector = 'input.e2e-test-state-name-input';
const stateNameSubmitButtonSelector = '.e2e-test-state-name-submit';
const currentOutcomeDestinationSelector = '.e2e-test-current-outcome-dest';
const stateNodeSelector = '.e2e-test-node-label';
const stateNodeGroupSelector = '.e2e-test-node';
const closeModalButtonSelector = '.e2e-test-modal-close-button';
const explorationGraphSelector = 'oppia-exploration-graph';
const explorationGraphNodeSelector = 'g.e2e-test-node';
const explorationGraphNodeDeleteButtonSelector =
  'g.e2e-test-delete-node rect.oppia-node-delete';
const confirmDeleteStateButtonSelector = '.e2e-test-confirm-delete-state';
const stateConversationContent = '.e2e-test-conversation-content';

const mobileChangesDropdownSelector = 'div.e2e-test-mobile-changes-dropdown';
const mobileSaveChangesButtonSelector =
  'button.e2e-test-save-changes-for-small-screens';
const mobilePublishButtonSelector = 'button.e2e-test-mobile-publish-button';
const mobileNavbarDropdown = 'div.e2e-test-mobile-options-dropdown';
const mobileNavbarOptions = '.navbar-mobile-options';
const mobileOptionsButtonSelector = 'i.e2e-test-mobile-options';

const tagsField = '.e2e-test-chip-list-tags';
const errorSavingExplorationModal = '.e2e-test-discard-lost-changes-button';

const multipleChoiceResponseDropdown =
  'mat-select.e2e-test-main-html-select-selector';
const multipleChoiceResponseOption = 'mat-option.e2e-test-html-select-selector';
const responseModalBodySelector = '.e2e-test-response-modal-body';
const floatFormInput = '.e2e-test-float-form-input';
const addResponseOptionButton = 'button.e2e-test-add-list-entry';
const textInputInteractionOption =
  'tr[id^="e2e-test-schema-based-list-editor-table-row"]';
const textInputField = '.e2e-test-text-input';
const intEditorField = '.e2e-test-editor-int';
const interactionPreviewSelector = '.e2e-test-interaction-preview';
const cardContentSelector =
  '.e2e-test-state-editor .e2e-test-state-content-display';
const editCardContentButtonSelector = '.e2e-test-edit-content-pencil-button';
const editOutcomeDestPencilButtonSelector =
  '.e2e-test-edit-outcome-dest-pencil-button';
const algebraicExpressionEditorSelector = '.e2e-test-guppy-div';
const numberWithUnitsEditorSelector = 'number-with-units-editor';
const customCharactersSelector = '.e2e-test-custom-letters';
const selfLoopWarningSelector = '.e2e-test-response-self-loop-warning';
const uploadImageButtonSelector = '.e2e-test-upload-image';
const useUploadedImageButtonSelector = '.e2e-test-use-image';
const imageToUpload = testConstants.data.curriculumAdminThumbnailImage;

const feedbackEditorSelector = '.e2e-test-open-feedback-editor';
const correctAnswerInTheGroupSelector = '.e2e-test-editor-correctness-toggle';
const addNewResponseButton = 'button.e2e-test-add-new-response';
const responseModalHeaderSelector = '.e2e-test-add-response-modal-header';
const addAnotherResponseButton = 'button.e2e-test-add-another-response';

const mobileNavbarPane = '.oppia-exploration-editor-tabs-dropdown';
const mobileTranslationTabButton = '.e2e-test-mobile-translation-tab';
const mainTabButton = '.e2e-test-main-tab';
const mobileMainTabButton = '.e2e-test-mobile-main-tab';
const improvementsTabButton = '.e2e-test-improvements-tab';
const mobileImprovementsTabItem =
  '.oppia-exploration-editor-tabs-dropdown-item:has-text("Improvements")';
const mainTabContainerSelector = '.e2e-test-exploration-main-tab';

const previewTabButton = '.e2e-test-preview-tab';
const mobilePreviewTabButton = '.e2e-test-mobile-preview-button';
const previewTabContainer = '.e2e-test-preview-tab-container';

const navigationDropdownInMobileVisibleSelector =
  '.oppia-exploration-editor-tabs-dropdown.show';
const dropdownToggleIcon = '.e2e-test-mobile-options-dropdown';
const editTranslationSelector = 'div.e2e-test-edit-translation';
const stateTranslationEditorSelector =
  'div.e2e-test-state-translation-editor schema-based-editor';
const saveTranslationButton = 'button.e2e-test-save-translation';
const activeTranslationTab = '.e2e-test-active-translation-tab';
const translationTabButton = '.e2e-test-translation-tab';
const translationTabContainer = '.e2e-test-translation-tab-container';
const translationModeButton = 'button.e2e-test-translation-mode';
const dismissTranslationWelcomeModalSelector =
  'button.e2e-test-translation-tab-dismiss-welcome-modal';

const addManualVoiceoverButton = '.e2e-test-voiceover-upload-audio';
const saveUploadedAudioButton = '.e2e-test-save-uploaded-audio-button';
const voiceoverLanguageSelector = '.e2e-test-voiceover-language-selector';
const voiceoverLanguageOptionSelector = '.e2e-test-language-selector-option';
const voiceoverLanguageAccentSelector =
  '.e2e-test-voiceover-language-accent-selector';
const voiceoverLanguageAccentOptionSelector =
  '.e2e-test-language-accent-selector-option';
const regenerateAutomaticVoiceoverButton = '.e2e-test-regenerate-voiceover';
const voiceoverConfirmationModalButton =
  '.e2e-test-voiceover-regeneration-confirm';

const skillItemInRTESelector = '.e2e-test-rte-skill-selector-item';
const skillNameInput = '.e2e-test-skill-name-input';

const addSkillReviewComponentButton = '.cke_button__oppiaskillreview';

const skillReviewComponent = 'oppia-noninteractive-skillreview';
const skillReviewConceptCardLink = `${skillReviewComponent} .e2e-test-concept-card-link`;
const skillReviewComponentModal =
  'oppia-noninteractive-skillreview-concept-card-modal';

const closeButtonForExtraModel = '.e2e-test-close-rich-text-component-editor';

const oppiaYouTubeVideoUrl = 'https://www.youtube.com/watch?v=0tRc75S9MFU';
const oppiaWebURL = 'https://www.oppia.org';

const customizeInteractionHeaderSelector =
  '.e2e-test-customize-interaction-header';
const loadingFullPageOverlaySelector = '.oppia-loading-full-page';

const historyTabButton = '.e2e-test-history-tab';
const mobileHistoryTabButton = '.e2e-test-mobile-history-button';
const historyTabContentContainerSelector = '.e2e-test-exploration-history-tab';
const historyListContent = '.e2e-test-history-list-item';
const historyTableIndex = '.e2e-test-history-table-index';
const historyListOptions = '.e2e-test-history-table-option';
const downloadExplorationButton =
  'a.dropdown-item.e2e-test-download-exploration';
const historyUserFilterSelector = 'oppia-history-tab input';
const historyPaginationDesktopSelector =
  '.e2e-test-desktop-history-pagination mat-select';
const historyPaginationMobileSelector =
  '.e2e-test-mobile-history-pagination mat-select';
const versionComparisonSelect = '.e2e-test-version-comparasion-select';
const graphDifferencesSelector = '.e2e-test-graph-diff-container';
const resetGraphButton = '.e2e-test-reset-graph';
const revertVersionButtonSelector = '.e2e-test-revert-version';
const confirmRevertButtonSelector = '.e2e-test-confirm-revert';
const dropdownMenuShown = '.dropdown-menu.show';
const historyDateSelector = '.e2e-test-history-tab-commit-date';

const totalPlaysCardSelector = '.total-plays';
const openFeedbackCardSelector = '.total-open-feedback';
const subscriberCountLabel = '.e2e-test-oppia-total-subscribers';
const explorationSummaryTileTitleSelector = '.e2e-test-exp-summary-tile-title';
const explorationDashboardCardSelector = '.e2e-test-exploration-dashboard-card';
const publishedExplorationRatingSelector = '.e2e-test-exp-summary-tile-rating';
const averageRatingsCardSelector = '.average-ratings';
const usersCountInRatingSelector = '.e2e-test-oppia-total-users';
const emptyCreatorDashboardMessageSelector = '.oppia-dashboard-empty-text p';
const gridRatingSelector = '.e2e-test-exp-summary-tile-rating';
const gridFeedbackSelector = '.e2e-test-exp-summary-tile-open-feedback';
const gridViewsSelector = '.e2e-test-exp-summary-tile-num-views';
const listViewButtonSelector = '.e2e-test-oppia-list-view-btn';
const explorationListSelector = '.oppia-dashboard-table';
const explorationListItemSelector = '.exploration-list-item';
const listTitleSelector = '.e2e-test-exp-summary-row-title';
const listRatingSelector = '.e2e-test-exp-summary-row-rating';
const listFeedbackSelector = '.e2e-test-exp-summary-row-open-feedback';
const listViewsSelector = '.e2e-test-exp-summary-row-num-views';
const lessonInfoCardSelector = '.e2e-test-lesson-info-card';
const multipleChoiceOptionSelector = '.e2e-test-multiple-choice-option';
const formErrorContainer = '.e2e-test-form-error-container';
const textAreaInputSelector = 'textarea.e2e-test-description-box';
const feedbackResponseRemoveSelector = '.e2e-test-close-help-card-button';

// Question editor selectors.
const multipleChoiceInteractionButton =
  'div.e2e-test-interaction-tile-MultipleChoiceInput';
const currentSolutionSummarySelector =
  '.e2e-test-oppia-solution-tab .e2e-test-response-summary';
const ruleEditorInResponseModalSelector = 'oppia-rule-editor';
const dragAndDropItemSelector = '.e2e-test-drag-and-drop-sort-item';
const solutionModalSelector = 'oppia-add-or-update-solution-modal';

// Common Selectors.
const commonModalTitleSelector = '.e2e-test-modal-header';
const toastMessage = '.e2e-test-toast-message';

const saveRecommendationModalSelector = '.e2e-test-save-prompt-modal';
const saveRecommendationModalSaveButtonSelector =
  'button.e2e-test-recommendation-prompt-save-button';
const removeInteractionButttonSelector = '.e2e-test-delete-interaction';
const creatorDashboardMenuLink = '.e2e-test-creator-dashboard-link';
const cardHeightLimitWarningSelector = '.e2e-test-card-height-limit-warning';
const outcomeFeedbackSelector = '.e2e-test-edit-outcome-feedback-button';
const selectedInteractionNameSelector = '.e2e-test-selected-interaction-name';
const goalWarningSelector = '.e2e-test-exploration-objective-warning';
const profileDropdown = '.e2e-test-profile-dropdown';
const nextCardButtonSelector = '.e2e-test-next-card-button';

export enum INTERACTION_TYPES {
  ALGEBRAIC_EXPRESSION = 'Algebraic Expression Input',
  CODE_EDITOR = 'Code Editor',
  CONTINUE_BUTTON = 'Continue Button',
  DRAG_AND_DROP_SORT = 'Drag And Drop Sort',
  END_EXPLORATION = 'End Exploration',
  FRACTION_INPUT = 'Fraction Input',
  GRAPH_THEORY = 'Graph Theory',
  ITEM_SELECTION = 'Item Selection',
  MATH_EQUATION = 'Math Equation Input',
  MULTIPLE_CHOICE = 'Multiple Choice',
  MUSIC_NOTES_INPUT = 'Music Notes Input',
  NUMBER_INPUT = 'Number Input',
  NUMBER_WITH_UNITS = 'Number With Units',
  NUMERIC_EXPRESSION = 'Numeric Expression Input',
  PENCIL_CODE_EDITOR = 'Pencil Code Editor',
  RATIO_EXPRESSION_INPUT = 'Ratio Expression Input',
  SET_INPUT = 'Set Input',
  TEXT_INPUT = 'Text Input',
  WORLD_MAP = 'World Map',
  NUMERIC_INPUT = 'Number Input',
}

export const INTERACTION_TABS = {
  MATHS: 'Math',
  PROGRAMMING: 'Programming',
  GEOGRAPHY: 'Geography',
  MUSIC: 'Music',
};

export const INTERACTION_TABS_SELECTORS: Record<string, string> = {
  [INTERACTION_TABS.MATHS]: '.e2e-test-interaction-tab-math',
  [INTERACTION_TABS.PROGRAMMING]: '.e2e-test-interaction-tab-programming',
  [INTERACTION_TABS.GEOGRAPHY]: '.e2e-test-interaction-tab-geography',
  [INTERACTION_TABS.MUSIC]: '.e2e-test-interaction-tab-music',
};

export const INTERACTION_TABS_OF_INTERACTION_TYPE: Record<string, string> = {
  [INTERACTION_TYPES.CODE_EDITOR]: INTERACTION_TABS.PROGRAMMING,
  [INTERACTION_TYPES.FRACTION_INPUT]: INTERACTION_TABS.MATHS,
} as const;

const addTitleBar = 'input#explorationTitle';
const ROLES_SAVE_TIMEOUT_MSECS = 90000;

const feedbackTabButton = '.e2e-test-feedback-tab';
const mobileFeedbackTabButton = '.e2e-test-mobile-feedback-button button';
const feedbackCardSelector = '.e2e-test-exploration-feedback-card';
const startNewThreadButton = '.e2e-test-start-new-thread-button';
const createFeedbackThreadModal = 'oppia-create-feedback-thread-modal';
const createNewFeedbackButton = '.e2e-test-create-new-feedback-btn';
const feedbackTabRowSelector = '.e2e-test-oppia-feedback-tab-row';
const feedbackStatusInRowSelector = '.e2e-test-exploration-feedback-status';
const feedbackAuthorInRowSelector = '.e2e-test-exploration-feedback-author';
const feedbackActiveCardSelector = '.e2e-test-exploration-feedback-card-active';
const feedbackMessageSelector = '.e2e-test-exploration-feedback';
const feedbackResponseTextarea = '.e2e-test-feedback-response-textarea';
const feedbackResponseSendButton = '.e2e-test-oppia-feedback-response-send-btn';
const feedbackStatusMenuSelector = '.e2e-test-oppia-feedback-status-menu';
const feedbackBackButton = '.e2e-test-oppia-feedback-back-button';

const statsTabButton = '.e2e-test-stats-tab';
const mobileStatsTabButton = '.e2e-test-mobile-stats-button button';
const statsCardSelector = '.e2e-test-exploration-stats-card';
const numPassersbySelector = '.e2e-test-num-passersby';

const addSkillButton = 'button.e2e-test-add-skill-button';
const skillSelectionItem = '.e2e-test-skills-list-item';
const confirmSkillButton = '.e2e-test-confirm-skill-selection-button';
const deleteSkillButton = 'i.skill-delete-button';
const mobileToggleSkillCard = '.e2e-test-toggle-skill-card';
const removeSkillModalHeaderSelector =
  '.e2e-test-delete-state-skill-modal-header';
const skillSelectModalSelector = '.skill-select-modal';
const responseGroupDiv = '.e2e-test-response-tab';
const toggleResponseTab = '.e2e-test-response-tab-toggle';
const activeTabClass = 'e2e-test-active-tab';
const misconceptionDiv = '.misconception-list-item';
const optionalMisconceptionDiv = '.optional-misconception-list-item';
const optionalMisconceptionOptionsButton =
  '.optional-misconception-options-button';
const misconceptionApplicableToggle =
  '.e2e-test-misconception-applicable-toggle';
const misconceptionTitle = '.e2e-test-misconception-title';
const misconceptionEditorTab = '.e2e-test-open-misconception-editor';
const leaveTranslationsAsIsButton = '.e2e-test-leave-translations-as-is';

// Settings tab selectors.
const settingsGoalInput = '.e2e-test-exploration-objective-input';
const settingsCategorySelect =
  'mat-select.e2e-test-exploration-category-dropdown';
const settingsFirstCardSelect = '.e2e-test-initial-state-select';
const settingsTagsInput = 'input.e2e-test-chip-list-tags';
const previewSummaryButton = 'button.e2e-test-open-preview-summary-modal';
const dismissPreviewSummaryButton =
  'button.e2e-test-close-preview-summary-modal';
const textToSpeechToggle = 'label.e2e-test-on-off-switch';
const textToSpeechCheckbox = '#text-speech-switch';
const editRolesButton = '.e2e-test-edit-roles';
const newMemberUsernameInput = '#newMemberUsername';
const newMemberRoleSelect = 'mat-select.e2e-test-role-select';
const collaboratorRoleOption = 'Collaborator (can make changes)';
const playtesterRoleOption = 'Playtester (can give feedback)';
const saveRoleButton = 'button.e2e-test-save-role';
const rolesWarningMessageSelector = '.e2e-test-title-warning';
const collaboratorRoleNames = '.e2e-test-editor-role-names';
const playtesterRoleNames = '.e2e-test-viewer-role-names';
const deleteExplorationButton = '.e2e-test-delete-exploration-button';
const confirmDeleteExplorationButton =
  '.e2e-test-really-delete-exploration-button';

// Help modal.
const helpButtonSelector = '.e2e-test-help-button';
const helpModalContainerSelector = '.e2e-test-help-modal-container';
const helpModalHeaderSelector = '.e2e-test-help-modal-header';
const helpPageLinkSelector = '.e2e-test-help-page-link';
const editorTourButtonSelector = '.e2e-test-tour-button';
const translationTourButtonSelector = '.e2e-test-translation-tour-button';

// Shepherd (editor and translation tours). Steps that were already shown stay
// in the DOM with the hidden attribute.
const shepherdStepSelector = '.shepherd-element:not([hidden])';
const shepherdTitleSelector = `${shepherdStepSelector} .shepherd-title`;
const shepherdContentSelector = `${shepherdStepSelector} .shepherd-text`;
const shepherdPrimaryButtonSelector = `${shepherdStepSelector} button.shepherd-button-primary`;
const shepherdPreviousButtonSelector = `${shepherdStepSelector} button.shepherd-button-secondary`;
// Shepherd adds the shepherd-target class to the element of the current step.
const lastTranslationStepTargetSelector =
  '#translationTabTutorialComplete.shepherd-target';

export class ExplorationEditor extends BaseUser {
  private lostChangesDownload?: Download;

  /**
   * Waits until pending draft changes finish autosaving.
   */
  async waitForAutosaveToComplete(): Promise<void> {
    await this.expectElementToBeVisible('.e2e-test-autosave-indicator', false);
  }

  /**
   * Assigns manager permissions to the specified exploration contributor.
   */
  async assignUserToManagerRole(username: string): Promise<void> {
    await this.expandSettingsTabSection('Roles');
    await this.clickOnElementWithSelector('.e2e-test-edit-roles');
    await this.typeInInputField('.e2e-test-role-username', username);
    await this.clickOnElementWithSelector('.e2e-test-role-select');
    await this.selectMatOption('Manager (can edit permissions)');
    await this.expectElementToBeVisible('button.e2e-test-save-role:enabled');
    await this.clickOnElementWithSelector('button.e2e-test-save-role');
    // Role names are refreshed from the backend after permissions are saved.
    // Backend permissions update also triggers contributor notifications that
    // can take additional time to finish.
    await this.expectElementToBeVisible(
      `.e2e-test-owner-role-names span:text-is("${username}")`,
      true,
      this.page,
      ROLES_SAVE_TIMEOUT_MSECS
    );
  }

  /**
   * Verifies the version mismatch modal and its exact heading.
   */
  async expectLostChangesModalToBeVisible(
    isVisible: boolean = true
  ): Promise<void> {
    await this.expectElementToBeVisible(
      '.e2e-test-lost-changes-modal',
      isVisible
    );
    if (isVisible) {
      await this.expectTextContentToBe(
        '.e2e-test-lost-changes-modal .e2e-test-modal-header',
        'Error Saving Exploration'
      );
    }
  }

  /**
   * Discards the lost draft and waits for the application to reload.
   */
  async discardLostChanges(): Promise<void> {
    await this.expectLostChangesModalToBeVisible();
    await Promise.all([
      this.page.waitForEvent('load'),
      this.clickOnElementWithSelector(errorSavingExplorationModal),
    ]);
    await this.expectLostChangesModalToBeVisible(false);
    await this.expectElementToBeVisible(mainTabContainerSelector);
  }

  /**
   * Captures the exported changes before the application discards the draft.
   */
  async exportAndDiscardLostChanges(): Promise<void> {
    await this.expectLostChangesModalToBeVisible();
    const [download] = await Promise.all([
      this.page.waitForEvent('download'),
      this.page.waitForEvent('load'),
      this.clickOnElementWithSelector(
        '.e2e-test-discard-and-export-lost-changes-button'
      ),
    ]);
    this.lostChangesDownload = download;
    await this.expectLostChangesModalToBeVisible(false);
    await this.expectElementToBeVisible(mainTabContainerSelector);
  }

  /**
   * Verifies the lost changes file has finished downloading and removes it.
   */
  async expectLostChangesFileToBeDownloaded(): Promise<void> {
    const download = this.lostChangesDownload;
    if (!download) {
      throw new Error('No lost changes download was captured.');
    }
    try {
      expect(download.suggestedFilename()).toBe('lostChanges.txt');
      expect(await download.failure()).toBeNull();
    } finally {
      await download.delete();
      this.lostChangesDownload = undefined;
    }
  }

  /**
   * Verifies that the card content edit pencil is visible.
   */
  async expectEditCardContentPencilButtonToBeVisible(
    isVisible: boolean = true
  ): Promise<void> {
    // Wait for the card to render before checking that its edit control is absent.
    await this.expectElementToBeVisible(cardContentSelector);
    await this.expectElementToBeVisible(
      editCardContentButtonSelector,
      isVisible
    );
  }

  /**
   * Navigates to either the feedback or stats tab in the exploration editor,
   * handling both mobile and desktop viewports.
   */
  private async navigateToFeedbackOrStatsTab(
    tab: 'feedback' | 'stats'
  ): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      if (!(await this.page.locator(mobileNavbarOptions).isVisible())) {
        await this.clickOnElementWithSelector(mobileOptionsButtonSelector);
      }
      await this.clickOnElementWithSelector(mobileNavbarDropdown);
      await this.page
        .locator(
          tab === 'stats' ? mobileStatsTabButton : mobileFeedbackTabButton
        )
        .click();
    } else {
      await this.clickOnElementWithSelector(
        tab === 'stats' ? statsTabButton : feedbackTabButton
      );
    }
    await expect(
      this.page.locator(
        tab === 'stats' ? statsCardSelector : feedbackCardSelector
      )
    ).toBeVisible();
  }

  /**
   * Navigates to the feedback tab of the exploration editor.
   */
  async navigateToFeedbackTab(): Promise<void> {
    await this.navigateToFeedbackOrStatsTab('feedback');
  }

  /**
   * Navigates to the stats tab of the exploration editor.
   */
  async navigateToStatsTab(): Promise<void> {
    await this.navigateToFeedbackOrStatsTab('stats');
  }

  /**
   * Returns a locator for the feedback thread row matching the given subject.
   */
  private feedbackRow(subject: string): Locator {
    return this.page.locator(feedbackTabRowSelector).filter({
      has: this.page.getByText(subject, {exact: true}),
    });
  }

  /**
   * Starts a feedback thread and returns its server timestamp in milliseconds.
   */
  async startAFeedbackThread(
    subject: string,
    feedback: string
  ): Promise<number> {
    await this.clickOnElementWithSelector(startNewThreadButton);
    const modal = this.page.locator(createFeedbackThreadModal);
    await expect(modal).toBeVisible();
    await modal.locator('input').fill(subject);
    await modal.locator('textarea').fill(feedback);
    const [threadListResponse] = await Promise.all([
      this.page.waitForResponse(
        response =>
          new URL(response.url()).pathname.startsWith('/threadlisthandler/') &&
          response.request().method() === 'GET' &&
          response.ok()
      ),
      modal.locator(createNewFeedbackButton).click(),
    ]);
    await expect(modal).toBeHidden();
    await expect(this.feedbackRow(subject)).toBeVisible();

    // Oppia prefixes JSON responses with an XSSI guard on the first line.
    const responseText = await threadListResponse.text();
    const {
      feedback_thread_dicts: threads,
    }: {
      feedback_thread_dicts: {subject: string; last_updated_msecs: number}[];
    } = JSON.parse(responseText.slice(responseText.indexOf('\n') + 1));
    const thread = threads.find(candidate => candidate.subject === subject);
    if (!thread) {
      throw new Error(
        `Feedback thread ${subject} was missing from the response.`
      );
    }
    return thread.last_updated_msecs;
  }

  /**
   * Verifies the status badge of a feedback thread in the threads list.
   */
  async expectFeedbackStatusInList(
    subject: string,
    status: string
  ): Promise<void> {
    await expect(
      this.feedbackRow(subject).locator(feedbackStatusInRowSelector)
    ).toHaveText(status);
  }

  /**
   * Opens the feedback thread matching the given subject.
   */
  async viewFeedbackThread(subject: string): Promise<void> {
    await this.feedbackRow(subject).click();
    await expect(this.page.locator(feedbackActiveCardSelector)).toContainText(
      subject
    );
  }

  /**
   * Verifies that a feedback message is visible in the active thread.
   */
  async expectFeedbackMessageToBePresent(message: string): Promise<void> {
    await expect(
      this.page.locator(feedbackMessageSelector).filter({hasText: message})
    ).toBeVisible();
  }

  /**
   * Replies to the currently open feedback thread with the given status.
   */
  async replyToFeedback(reply: string, status: string): Promise<void> {
    const textarea = this.page.locator(feedbackResponseTextarea);
    const send = this.page.locator(feedbackResponseSendButton);
    await this.select(feedbackStatusMenuSelector, status);
    await textarea.fill(reply);
    await send.click();
    await this.expectFeedbackMessageToBePresent(reply);
    await expect(send).toBeDisabled();
  }

  /**
   * Navigates back from a thread detail view to the feedback threads table.
   */
  async goBackToTheFeedbackTab(): Promise<void> {
    const back = this.page.locator(feedbackBackButton);
    await expect(back).toBeVisible();
    await back.click();
    await expect(back).toBeHidden();
  }

  /**
   * Verifies the original author in the thread list.
   */
  async expectFeedbackThreadAuthor(
    subject: string,
    originalAuthor: string
  ): Promise<void> {
    const row = this.feedbackRow(subject);
    await expect(row.locator(feedbackAuthorInRowSelector)).toHaveText(
      originalAuthor
    );
  }

  /**
   * Verifies that a newly created thread shows its server timestamp.
   */
  async expectNewFeedbackThreadTimestamp(
    subject: string,
    lastUpdatedMsecs: number
  ): Promise<void> {
    const lastUpdated = this.feedbackRow(subject).getByLabel(/^Last updated/);
    const expectedTimestamp = await this.page.evaluate(timestamp => {
      const date = new Date(timestamp);
      const now = new Date();
      if (date.getFullYear() !== now.getFullYear()) {
        return date.toLocaleDateString('en-US', {
          month: '2-digit',
          day: '2-digit',
          year: '2-digit',
        });
      }
      if (date.toDateString() !== now.toDateString()) {
        return date.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
        });
      }
      return date.toLocaleTimeString([], {
        hour: 'numeric',
        minute: 'numeric',
        hour12: true,
      });
    }, lastUpdatedMsecs);
    await expect(lastUpdated).toBeVisible();
    await expect(lastUpdated).toHaveText(expectedTimestamp);
  }

  /**
   * Verifies the number of passersby shown on the stats tab.
   */
  async expectNumberOfPassersToBe(expected: number): Promise<void> {
    await expect(this.page.locator(numPassersbySelector)).toHaveText(
      new RegExp(`^\\s*${expected}(?=\\s|$)`)
    );
  }

  /**
   * Navigate to creator dashboard page.
   */
  async navigateToCreatorDashboardPage(): Promise<void> {
    await this.goto(creatorDashboardPage);
    showMessage('Creator dashboard page is opened successfully.');
  }

  /**
   * Updates an exploration description containing all RTE elements.
   */
  async addExplorationDescriptionContainingAllRTEComponents(): Promise<void> {
    // Click on RTE.
    await this.expectElementToBeVisible(stateEditSelector);
    await this.clickOnElementWithSelector(stateEditSelector);

    const rteEditor = new RTEEditor(this);
    // Add Bold text.
    await rteEditor.clickOnRTEOptionWithTitle('Bold');
    await this.typeInInputField(stateContentInputField, 'Bold text');
    await this.page.keyboard.press('Enter');
    await rteEditor.clickOnRTEOptionWithTitle('Bold');

    // Add Italic text.
    await rteEditor.clickOnRTEOptionWithTitle('Italic');
    await this.typeInInputField(stateContentInputField, 'Italic text');
    await this.page.keyboard.press('Enter');
    await rteEditor.clickOnRTEOptionWithTitle('Italic');

    // Add Numbered List.
    await rteEditor.clickOnRTEOptionWithTitle('Numbered List');
    await this.typeInInputField(stateContentInputField, 'Numbered List Item 1');
    await this.page.keyboard.press('Enter');
    await this.typeInInputField(stateContentInputField, 'Numbered List Item 2');
    await this.page.keyboard.press('Enter');
    await this.page.keyboard.press('Enter');

    // Add Bulleted List.
    await rteEditor.clickOnRTEOptionWithTitle('Bulleted List');
    await this.typeInInputField(stateContentInputField, 'Bulleted List Item 1');
    await this.page.keyboard.press('Enter');
    await this.typeInInputField(stateContentInputField, 'Bulleted List Item 2');
    await this.page.keyboard.press('Enter');
    await this.page.keyboard.press('Enter');

    // Add Pre formatted Text.
    await rteEditor.clickOnRTEOptionWithTitle('Pre');
    await this.typeInInputField(stateContentInputField, 'Pre formatted text');
    await rteEditor.clickOnRTEOptionWithTitle('Pre');
    await this.page.keyboard.press('Enter');

    // Add Block Quote.
    await rteEditor.clickOnRTEOptionWithTitle('Block Quote');
    await this.typeInInputField(stateContentInputField, 'Block Quote text');
    await this.page.keyboard.press('Enter');
    await rteEditor.clickOnRTEOptionWithTitle('Block Quote');

    // Add Collapsible Block.
    await rteEditor.addCollapsibleBlockRTE();
    await this.waitForNetworkIdle();
    await this.page.keyboard.press('ArrowRight');

    // Add Image.
    await rteEditor.addImageRTE(
      testConstants.data.profilePicture,
      'Test Image',
      'Test Image Caption'
    );
    await this.waitForNetworkIdle();

    await this.page.keyboard.press('ArrowRight');

    // Video.
    await rteEditor.addVideoRTE(oppiaYouTubeVideoUrl);
    await this.waitForNetworkIdle();
    await this.page.keyboard.press('ArrowRight');

    // Add Link.
    await rteEditor.addTextWithLinkRTE('Go to Oppia.org website', oppiaWebURL);
    await this.waitForNetworkIdle();
    await this.page.keyboard.press('Enter');

    // Math Formula.
    await rteEditor.clickOnRTEOptionWithTitle('Insert mathematical formula');
    await this.waitForNetworkIdle();
    const textareaElement = await this.page.$(
      'textarea[placeholder*="Enter a math expression using LaTeX"]'
    );
    if (textareaElement) {
      await this.typeInInputField(textareaElement, 'x^2 + y^2 = z^2');
    }
    await this.clickOnElementWithSelector(closeButtonForExtraModel);
    await this.waitForNetworkIdle();
    await this.page.keyboard.press('Enter');

    // Concept Card.
    await rteEditor.clickOnRTEOptionWithTitle('Insert Concept Card Link');
    await this.waitForNetworkIdle();
    const skillSearchElement = await this.page.$(skillNameInput);
    if (skillSearchElement) {
      await this.typeInInputField(skillSearchElement, 'Math');
    }
    await this.clickOnElementWithSelector(skillItemInRTESelector);
    await this.page.keyboard.press('Enter');
    await this.clickOnElementWithSelector(closeButtonForExtraModel);
    await this.waitForNetworkIdle();
    await this.page.keyboard.press('Enter');

    // Tab Contents.
    await rteEditor.addTabContentsRTE();
    await this.page.keyboard.press('ArrowRight');

    await this.clickOnElementWithSelector(saveContentButton);
    await this.expectElementToBeVisible(saveContentButton, false);
  }

  /**
   * Function to add a hint for a state card.
   * @param {string} hint - The hint to be added for the current card.
   */
  async addHintToState(hint: string): Promise<void> {
    await this.expectElementToBeVisible(addHintButton);
    await this.clickOnElementWithSelector(addHintButton);
    await this.typeInInputField(stateContentInputField, hint);
    await this.clickOnElementWithSelector(saveHintButton);
    await this.expectElementToBeVisible(saveHintButton, false);
  }

  /**
   * Function to add an interaction to the exploration.
   * @param {string} interactionToAdd - The interaction type to add to the Exploration.
   * @param {boolean} skipInteractionCustomization - Whether to skip interaction customization.
   */
  async addInteraction(
    interactionToAdd: string,
    skipInteractionCustomization: boolean = true
  ): Promise<void> {
    await this.expectElementToBeVisible(addInteractionButton);

    // Wait for any loading overlays to detach before clicking.
    await this.expectElementToBeVisible(loadingFullPageOverlaySelector, false);
    await this.clickOnElementWithSelector(addInteractionButton);

    // Check if modal title is correct.
    await this.expectModalTitleToBe('Choose Interaction');

    await this.changeTabInInteractionSelectionModal(
      interactionToAdd as INTERACTION_TYPES
    );

    // Use a higher timeout for math interactions as they are heavy to render.
    let tileText = interactionToAdd;
    // Wait for active tab panel fade transition to complete.
    await this.expectElementToBeVisible('css=.tab-pane.active.show');

    const interactionElement = await this.expectElementToBeVisible(
      `xpath=//*[contains(@class, "modal-body")]//div[contains(@class, "oppia-interaction-tile-name") and normalize-space(text())="${tileText}"]`,
      true,
      this.page,
      90000
    );
    if (!interactionElement) {
      throw new Error(`Interaction "${interactionToAdd}" not found in modal.`);
    }
    await this.clickOnElement(interactionElement);
    if (skipInteractionCustomization) {
      await this.expectCustomizeInteractionTitleToBe(
        `Customize Interaction (${interactionToAdd})`
      );
      await this.expectElementToBeVisible(saveInteractionButton);
      await this.clickOnElementWithSelector(saveInteractionButton);
      await this.expectElementToBeVisible(addInteractionModalSelector, false);
    }
    showMessage(`${interactionToAdd} interaction has been added successfully.`);
  }

  /**
   * Adds the response details in the response modal.
   * @param {string} feedback The feedback to be added in the response modal.
   * @param {string} destination The destination to be added in the response modal.
   * @param {boolean} responseIsCorrect The response is correct or not.
   * @param {boolean} isLastResponse Whether the response is the last response or not.
   */
  async addResponseDetailsInResponseModal(
    feedback: string,
    destination?: string,
    responseIsCorrect?: boolean,
    isLastResponse: boolean = true
  ): Promise<void> {
    await this.clickOnElementWithSelector(feedbackEditorSelector);
    await this.typeInInputField(stateContentInputField, feedback);
    await this.expectTextContentToBe(stateContentInputField, feedback);
    if (destination) {
      // Check if the destination card already exists in the dropdown options.
      const hasExistingCard = await this.page.evaluate(
        ({selector, cardName}: {selector: string; cardName: string}) => {
          const selectElement = document.querySelector(
            selector
          ) as HTMLSelectElement | null;
          if (!selectElement) {
            return false;
          }
          return Array.from(selectElement.options).some(
            option => option.value === cardName
          );
        },
        {selector: destinationCardSelector, cardName: destination}
      );

      if (hasExistingCard) {
        await this.select(destinationCardSelector, destination);
      } else {
        // The '/' value is used to select the 'a new card called' option in the dropdown.
        await this.select(destinationCardSelector, '/');
        await this.typeInInputField(addStateInput, destination);
      }
    }
    if (responseIsCorrect) {
      await this.clickOnElementWithSelector(correctAnswerInTheGroupSelector);
    }
    if (isLastResponse) {
      await this.expectElementToBeVisible(addNewResponseButton);
      await this.clickOnElementWithSelector(addNewResponseButton);
      await this.expectElementToBeVisible(
        responseModalHeaderSelector,
        false
      ).catch(async () => {
        await this.clickOnElementWithSelector(addNewResponseButton);
      });
    } else {
      // Capture BEFORE clicking — at this point exactly one modal exists.
      const staleModal = await this.page
        .locator('ngb-modal-window')
        .elementHandle()
        .catch(() => null);
      await this.clickOnElementWithSelector(addAnotherResponseButton);
      if (staleModal) {
        await this.page.waitForFunction(el => !el.isConnected, staleModal);
      }
    }
  }

  /**
   * Function to add responses to the interactions.
   * Currently, it only handles 'Number Input', 'Multiple Choice', 'Number Input', and 'Text Input' interaction types.
   * @param {string} interactionType - The type of the interaction.
   * @param {string} answer - The response to be added.
   * @param {string} feedback - The feedback for the response.
   * @param {string} destination - The destination state for the response.
   * @param {boolean} responseIsCorrect - Whether the response is marked as correct.
   * @param {boolean} isLastResponse - Whether the response is last and more aren't going to be added.
   */
  async addResponsesToTheInteraction(
    interactionType: string,
    answer: string,
    feedback: string,
    destination?: string,
    responseIsCorrect?: boolean,
    isLastResponse: boolean = true
  ): Promise<void> {
    await this.updateAnswersInResponseModal(
      interactionType as INTERACTION_TYPES,
      answer
    );

    await this.addResponseDetailsInResponseModal(
      feedback,
      destination,
      responseIsCorrect,
      isLastResponse
    );
  }

  /**
   * Function to add a solution for a state interaction.
   * @param {string} answer - The solution of the current state card.
   * @param {string} answerExplanation - The explanation for this state card's solution.
   * @param {boolean} isSolutionNumericInput - Whether the solution is for a numeric input interaction.
   */
  async addSolutionToState(
    answer: string,
    answerExplanation: string,
    isSolutionNumericInput: boolean
  ): Promise<void> {
    await this.expectElementToBeVisible(addSolutionButton);
    await this.clickOnElementWithSelector(addSolutionButton);

    const solutionSelector = isSolutionNumericInput
      ? solutionInputNumeric
      : solutionInputTextArea;
    await this.expectElementToBeVisible(solutionSelector);
    await this.typeInInputField(solutionSelector, answer);
    await this.expectElementToBeVisible(
      `${submitAnswerButton}:not([disabled])`
    );
    await this.clickOnElementWithSelector(submitAnswerButton);
    await this.typeInInputField(stateContentInputField, answerExplanation);
    await this.expectElementToBeVisible(
      `${submitSolutionButton}:not([disabled])`
    );
    await this.clickOnElementWithSelector(submitSolutionButton);

    await this.expectElementToBeVisible(submitSolutionButton, false);
  }

  /**
   * Adds a solution explanation to the current state card and saves it.
   * @param {string} explanation - The solution explanation to add to the state card.
   */
  async addSolutionExplanationAndSave(explanation: string): Promise<void> {
    await this.typeInInputField(stateContentInputField, explanation);
    await this.expectElementToBeVisible(
      `${submitSolutionButton}:not([disabled])`
    );
    await this.clickOnElementWithSelector(submitSolutionButton);
    await this.expectElementToBeVisible(submitSolutionButton, false);
  }

  /**
   * Add a text input interaction to the card.
   */
  async addTextInputInteraction(): Promise<void> {
    await this.clickOnElementWithSelector(addInteractionButton);
    await this.clickOnElementWithSelector(textInputInteractionButton);
    await this.clickOnElementWithSelector(saveInteractionButton);
    await this.expectElementToBeVisible(addInteractionModalSelector, false);
    showMessage('Text input interaction has been added successfully.');
  }

  /**
   * Update the optional text input interaction content.
   * @param content - The text input interaction content.
   */
  async updateTextInputInteraction(content: string): Promise<void> {
    await this.expectElementToBeVisible(interactionDiv);
    await this.clickOnElementWithSelector(interactionDiv);
    await this.clickOnElementWithSelector(textInputField);
    await this.clearAllTextFrom(textInputField);
    await this.typeInInputField(textInputField, content);
    await this.clickOnElementWithSelector(saveInteractionButton);
    await this.expectElementToBeVisible(addInteractionModalSelector, false);
  }

  /**
   * Function to add a voiceover for specific content of the current card.
   * @param {string} language - Language for which the voiceover has to be added.
   * @param {string} languageAccent - Language accent for which the voiceover has to be added.
   * @param {string} contentType - Type of the content such as "Interaction" or "Hint"
   * @param {string} voiceoverFilePath - The path of the voiceover file which will be added for the content.
   */
  async addVoiceoverToContent(
    language: string,
    languageAccent: string,
    contentType: string,
    voiceoverFilePath: string
  ): Promise<void> {
    await this.waitForPageToFullyLoad();

    const activeContentType = await this.page.$eval(activeTranslationTab, el =>
      el.textContent?.trim()
    );
    if (!activeContentType?.includes(contentType)) {
      showMessage(
        `Switching content type from ${activeContentType} to ${contentType}`
      );
      await this.clickOnElementWithText(contentType);
    }

    await this.clickOnElementWithSelector(voiceoverLanguageSelector);
    await this.clickOnElementWithSelectorAndText(
      voiceoverLanguageOptionSelector,
      language
    );

    await this.clickOnElementWithSelector(voiceoverLanguageAccentSelector);
    await this.clickOnElementWithSelectorAndText(
      voiceoverLanguageAccentOptionSelector,
      languageAccent
    );

    await this.clickOnElementWithSelector(addManualVoiceoverButton);
    await this.uploadFile(voiceoverFilePath);
    await this.waitForElementToStabilize(saveUploadedAudioButton);
    await this.clickOnElementWithSelector(saveUploadedAudioButton);
    await this.waitForNetworkIdle();

    await this.expectElementToBeVisible(saveUploadedAudioButton, false);
  }

  /**
   * Function to regenerate an automatic voiceover for specific content of the
   * current card.
   * @param {string} language - Language for which the voiceover has to be regenerated.
   * @param {string} languageAccent - Language accent for which the voiceover has to be regenerated.
   * @param {string} contentType - Type of the content such as "Interaction" or "Hint".
   */
  async regenerateVoiceoverForContent(
    language: string,
    languageAccent: string,
    contentType: string
  ): Promise<void> {
    await this.waitForPageToFullyLoad();
    await this.expectElementToBeVisible(activeTranslationTab);

    const activeContentType = await this.page.$eval(activeTranslationTab, el =>
      el.textContent?.trim()
    );
    if (!activeContentType?.includes(contentType)) {
      showMessage(
        `Switching content type from ${activeContentType} to ${contentType}`
      );
      await this.clickOnElementWithText(contentType);
    }

    await this.clickOnElementWithSelector(voiceoverLanguageSelector);
    await this.clickOnElementWithSelectorAndText(
      voiceoverLanguageOptionSelector,
      language
    );

    await this.clickOnElementWithSelector(voiceoverLanguageAccentSelector);
    await this.clickOnElementWithSelectorAndText(
      voiceoverLanguageAccentOptionSelector,
      languageAccent
    );

    await this.clickOnElementWithSelector(regenerateAutomaticVoiceoverButton);

    await this.expectElementToBeVisible(
      voiceoverConfirmationModalButton,
      true,
      this.page,
      5000
    );
    await this.waitForElementToStabilize(voiceoverConfirmationModalButton);
    await this.clickOnElementWithSelector(voiceoverConfirmationModalButton);
    await this.expectElementToBeVisible(
      voiceoverConfirmationModalButton,
      false
    );

    showMessage('Voiceover has been successfully regenerated.');
    await this.waitForNetworkIdle();
  }

  /**
   * Changes tab in interaction selection modal.
   * @param {INTERACTION_TYPES} interactionType - Interaction type to change tab.
   */
  async changeTabInInteractionSelectionModal(
    interactionType: INTERACTION_TYPES
  ): Promise<void> {
    const interactionTabs: Record<string, INTERACTION_TYPES[]> = {
      [INTERACTION_TABS.MATHS]: [
        INTERACTION_TYPES.FRACTION_INPUT,
        INTERACTION_TYPES.NUMBER_INPUT,
        INTERACTION_TYPES.SET_INPUT,
        INTERACTION_TYPES.NUMERIC_EXPRESSION,
        INTERACTION_TYPES.ALGEBRAIC_EXPRESSION,
        INTERACTION_TYPES.MATH_EQUATION,
        INTERACTION_TYPES.NUMBER_WITH_UNITS,
        INTERACTION_TYPES.RATIO_EXPRESSION_INPUT,
      ],
    };

    for (const interaction in interactionTabs) {
      if (interactionTabs[interaction].includes(interactionType)) {
        await this.waitForElementToStabilize(
          INTERACTION_TABS_SELECTORS[interaction]
        );
        await this.clickOnElementWithSelector(
          INTERACTION_TABS_SELECTORS[interaction]
        );
        showMessage(`Switched to ${interaction} tab.`);
        break;
      }
    }
  }

  /**
   * Function to navigate to the next card in the preview tab.
   * @param {boolean} skipVerification - Whether to skip verification of the card content.
   */
  async continueToNextCardAsExplorationEditor(
    skipVerification: boolean = false
  ): Promise<void> {
    const explorationPlayerUtils = new ExplorationEditorUtils(this);
    await explorationPlayerUtils.continueToNextCard(skipVerification);
  }

  /**
   * Expects the lesson info card to contain the given text.
   * @param text The text to look for.
   */
  async expectLessonInfoCardToContain(text: string): Promise<void> {
    await this.expectTextContentToContain(lessonInfoCardSelector, text);
  }

  async selectMultipleChoiceOption(option: string): Promise<void> {
    await this.waitForPageToFullyLoad();
    await this.expectElementToBeVisible(multipleChoiceOptionSelector);

    const options = await this.page.$$(multipleChoiceOptionSelector);
    let found = false;
    for (const optionElement of options) {
      const optionText = await optionElement.evaluate(el =>
        el.textContent?.trim()
      );
      if (optionText === option) {
        await optionElement.click();
        found = true;
        break;
      }
    }
    if (!found) {
      throw new Error(`Option ${option} not found.`);
    }
    await this.waitForNetworkIdle();
    await this.clickOnSubmitAnswerButton();
  }

  async expectAnswerErrorMessageToBe(expectedError: string): Promise<void> {
    await this.expectTextContentToContain(formErrorContainer, expectedError);
  }

  /**
   * Function to submit an text input answer.
   * @param {string} answer - The answer to submit.
   */
  async submitTextInputAnsswer(answer: string): Promise<void> {
    await this.expectElementToBeVisible(textAreaInputSelector);

    await this.typeInInputField(textAreaInputSelector, answer);
    await this.expectElementValueToBe(textAreaInputSelector, answer);

    await this.clickOnSubmitAnswerButton();
  }

  /**
   * Selects the image answer by clicking on the point (xInPercent, yInPercent).
   * @param xInPercent x coordinate of the point in percent.
   * @param yInPercent y coordinate of the point in percent.
   */
  async selectImageAnswer(
    xInPercent: number,
    yInPercent: number
  ): Promise<void> {
    // Scroll page fully so image is fully covered in mobile view.
    await this.page.evaluate(() => {
      window.scrollTo(0, document.body.scrollHeight);
    });
    const imageInteraction = new ImageAreaSelection(this.page);
    await imageInteraction.selectPoint(xInPercent, yInPercent);
  }

  /**
   * Remove feedback response in preview tab.
   */
  async removeFeedbackResponseInPreviewTab(): Promise<void> {
    await this.expectElementToBeVisible(feedbackResponseRemoveSelector);
    // Wait for the response card animation to finish, else it causes flakiness.
    await this.waitForElementToStabilize(feedbackResponseRemoveSelector);
    await this.clickOnElementWithSelector(feedbackResponseRemoveSelector);
    await this.expectElementToBeVisible(feedbackResponseRemoveSelector, false);
  }

  /**
   * Selects multiple options from the item selection input.
   * This function will uncheck any currently checked options that are not in
   * the provided list, and check any options that should be selected.
   * @param options The options to select.
   */
  async selectItemSelectionOptions(options: string[]): Promise<void> {
    const optionElementSelector = '.e2e-test-item-selection-input-item';
    const checkboxSelector = '.e2e-test-item-selection-input-checkbox';

    await this.expectElementToBeVisible(optionElementSelector);

    const optionElements = this.page.locator(optionElementSelector);
    const optionCount = await optionElements.count();

    for (let i = 0; i < optionCount; i++) {
      const optionElement = optionElements.nth(i);
      const optionText = (await optionElement.textContent())?.trim();

      if (!optionText) {
        continue;
      }

      // Get the checkbox element inside the option.
      const checkboxElement = optionElement.locator(checkboxSelector);

      if (!(await checkboxElement.count())) {
        throw new Error(`Checkbox not found for option: ${optionText}`);
      }

      // Check whether the checkbox is currently checked.
      const checkboxIsCurrentlyChecked = await checkboxElement.evaluate(el =>
        el.classList.contains('mat-checkbox-checked')
      );

      const shouldBeChecked = options.includes(optionText);

      if (shouldBeChecked && !checkboxIsCurrentlyChecked) {
        await checkboxElement.click();

        await this.page.waitForFunction(
          ({selector, index}) => {
            const elements = document.querySelectorAll(selector);
            return elements[index]?.classList.contains('mat-checkbox-checked');
          },
          {
            selector: `${optionElementSelector} ${checkboxSelector}`,
            index: i,
          }
        );
      } else if (!shouldBeChecked && checkboxIsCurrentlyChecked) {
        await checkboxElement.click();

        await this.page.waitForFunction(
          ({selector, index}) => {
            const elements = document.querySelectorAll(selector);
            return !elements[index]?.classList.contains('mat-checkbox-checked');
          },
          {
            selector: `${optionElementSelector} ${checkboxSelector}`,
            index: i,
          }
        );
      }
    }
  }

  async submitDragAndDropSortAnswer(answerItems: string[]): Promise<void> {
    await this.page.locator(dragAndDropItemSelector).first().waitFor({
      state: 'visible',
    });

    for (let i = 0; i < answerItems.length - 1; i++) {
      const option = answerItems[i];

      // Re-query the list after each drag so locators resolve against
      // the latest DOM after Angular re-renders.
      const optionElements = this.page.locator(dragAndDropItemSelector);
      const optionCount = await optionElements.count();

      const destinationElement = optionElements.nth(i);

      let sourceIndex = -1;

      for (let j = 0; j < optionCount; j++) {
        const optionText = await optionElements.nth(j).textContent();

        if (optionText?.trim() === option) {
          sourceIndex = j;
          break;
        }
      }

      if (sourceIndex === -1) {
        throw new Error(`Option "${option}" not found.`);
      }

      if (sourceIndex === i) {
        continue;
      }

      const sourceElement = optionElements.nth(sourceIndex);

      // Make sure both items are inside the viewport, so the drag works at
      // the default window size.
      await sourceElement.scrollIntoViewIfNeeded();
      await destinationElement.scrollIntoViewIfNeeded();

      // Ensure that elements have stabilized before we start dragging.
      await this.waitForElementToStabilize(sourceElement);
      await this.waitForElementToStabilize(destinationElement);

      const sourceBox = await sourceElement.boundingBox();
      const destBox = await destinationElement.boundingBox();

      if (!sourceBox || !destBox) {
        throw new Error(
          'Could not get bounding box for drag-and-drop operation.'
        );
      }

      await this.dragAndDropItem(
        sourceBox.x + sourceBox.width / 2,
        sourceBox.y + sourceBox.height / 2,
        destBox.x + destBox.width / 2,
        destBox.y + destBox.height / 2
      );

      // Wait for the list to settle after the drag.
      await this.page.waitForTimeout(500);
    }

    await this.clickOnSubmitAnswerButton();
  }

  /**
   * Function for creating an exploration with two cards.
   * @param {string} explorationTitle - The title of the exploration.
   * @param {string} category - The category of the exploration.,
   * @param {number} numberOfCards - The number of cards to create.
   * @param {boolean} expectedWelcomeModal - Whether to expect the welcome modal.
   */
  async createAndPublishExplorationWithCards(
    explorationTitle: string,
    category: string = 'Mathematics',
    numberOfCards: number = 2,
    expectedWelcomeModal: boolean = false
  ): Promise<string> {
    await this.navigateToCreatorDashboardPage();
    await this.navigateToExplorationEditorFromCreatorDashboard();
    await this.dismissWelcomeModal(expectedWelcomeModal);

    for (let i = 0; i < numberOfCards - 1; i++) {
      await this.updateCardContent(`Content ${i}`);
      await this.addInteraction(INTERACTION_TYPES.CONTINUE_BUTTON);
      await this.viewOppiaResponses();
      await this.directLearnersToNewCard(`Card ${i + 1}`);
      await this.saveExplorationDraft();
      await this.navigateToCard(`Card ${i + 1}`);
    }

    await this.updateCardContent(`Content ${numberOfCards - 1}`);
    await this.addInteraction(INTERACTION_TYPES.END_EXPLORATION);
    await this.saveExplorationDraft();

    const explorationId = await this.publishExplorationWithMetadata(
      explorationTitle,
      `This is ${explorationTitle}\`s goals.`,
      category
    );

    if (explorationId) {
      showMessage('Exploration published successfully');
      return explorationId;
    } else {
      throw new Error('Exploration not published');
    }
  }

  /**
   * Function for creating an exploration with only EndExploration interaction with given title.
   * @param {string} title - The title of the exploration.
   * @param {string} category - The category of the exploration. Defaults to 'Algebra'.
   * @param {boolean} flag - Determines whether to dismiss the welcome modal.
   */
  async createAndPublishAMinimalExplorationWithTitle(
    title: string,
    category: string = 'Algebra',
    flag: boolean = false
  ): Promise<string> {
    await this.navigateToCreatorDashboardPage();
    await this.navigateToExplorationEditorFromCreatorDashboard();
    await this.dismissWelcomeModal(flag);
    await this.createMinimalExploration(
      'Exploration intro text',
      'End Exploration'
    );
    await this.saveExplorationDraft();
    return await this.publishExplorationWithMetadata(
      title,
      'This is Goal here.',
      category
    );
  }

  /**
   * Function to create an exploration with a content and interaction.
   * This is a composite function that can be used when a straightforward, simple exploration setup is required.
   *
   * @param {string} content - content of the exploration
   * @param {string} interaction - the interaction to be added to the exploration
   */
  async createMinimalExploration(
    content: string,
    interaction: string
  ): Promise<void> {
    await this.updateCardContent(content);
    await this.addInteraction(interaction);
    showMessage('A simple exploration is created.');
  }

  /**
   * This function creates an exploration with an interaction that is not
   * supported on the mobile app (e.g. SetInput). This is useful for testing
   * validation errors when adding mobile-unsupported explorations to stories.
   * Starts at new Exploration Editor Page.
   * Ends at same page, after adding the unsupported interaction and saving the
   * draft.
   */
  async createSimpleUnsupportedExploration(): Promise<string> {
    // Check if element to add interaction is visible (pre-check)
    await this.expectElementToBeVisible(stateEditSelector);

    await this.createMinimalExploration(
      'This is a test Math Exploration',
      INTERACTION_TYPES.SET_INPUT
    );

    const lastInteraction = 'Last Card';
    await this.waitForElementToBeClickable(destinationCardSelector);
    await this.select(destinationCardSelector, '/');
    await this.expectElementToBeVisible(addStateInput);
    await this.typeInInputField(addStateInput, lastInteraction);
    await this.clickOnElementWithSelector(addNewResponseButton);
    await this.expectElementToBeVisible(correctAnswerInTheGroupSelector);
    await this.clickOnElementWithSelector(correctAnswerInTheGroupSelector);

    await this.editDefaultResponseFeedbackInExplorationEditorPage(
      'Wrong Answer. Please try again'
    );
    await this.navigateToCard(lastInteraction);
    await this.createMinimalExploration(
      'This is last card',
      INTERACTION_TYPES.END_EXPLORATION
    );

    await this.saveExplorationDraft();
    const explorationId = await this.publishExplorationWithMetadata(
      'Simple Math Exploration',
      'This is goal here',
      'Mathematics'
    );

    // Check if publish button is disabled (post-check)
    const publishButton = await this.page.$(saveChangesButton);
    const isDisabled = await this.page.evaluate(
      el => (el as HTMLButtonElement | null)?.disabled,
      publishButton
    );

    if (isDisabled) {
      showMessage('Publish Button is disabled, as expected');
    } else {
      showMessage(
        'Publish Button is enabled and clickable, expected to be disabled'
      );
      throw new Error('Publish Button is enabled and clickable');
    }

    return explorationId;
  }

  /**
   * Customizes the number input interaction.
   * @param {boolean} allowOnlyPositiveInputs Whether to allow only positive inputs.
   */
  async customizeNumberInputInteraction(
    allowOnlyPositiveInputs: boolean = false
  ): Promise<void> {
    await this.expectElementToBeVisible(customizeInteractionBodySelector);
    await this.expectElementToBeVisible(
      `${customizeInteractionBodySelector} input[type="checkbox"]`
    );

    const checked = await this.page.$eval(
      `${customizeInteractionBodySelector} input[type="checkbox"]`,
      el => (el as HTMLInputElement).checked
    );
    if (checked !== allowOnlyPositiveInputs) {
      await this.clickOnElementWithSelector(
        `${customizeInteractionBodySelector} input[type="checkbox"]`
      );
    }

    // Verify that the checkbox is (un)checked.
    await this.page.waitForFunction(
      ({selector, checked}: {selector: string; checked: boolean}) => {
        const element = document.querySelector(selector);
        return (element as HTMLInputElement)?.checked === checked;
      },
      {
        selector: `${customizeInteractionBodySelector} input[type="checkbox"]`,
        checked: allowOnlyPositiveInputs,
      },
      {timeout: 60000}
    );

    // Save the interaction.
    await this.clickOnElementWithSelector(saveInteractionButton);
    await this.expectElementToBeVisible(addInteractionModalSelector, false);
  }

  /**
   * Function to select the card that learners will be directed to from the current card.
   * @param {string} cardName - The name of the card to which learners will be directed.
   */
  async directLearnersToNewCard(cardName: string): Promise<void> {
    await this.expectElementToBeVisible(openOutcomeDestButton);
    await this.clickOnElementWithSelector(openOutcomeDestButton);
    await this.waitForElementToBeClickable(destinationCardSelector);
    // The '/' value is used to select the 'a new card called' option in the dropdown.
    await this.select(destinationCardSelector, '/');
    await this.typeInInputField(addStateInput, cardName);
    await this.clickOnElementWithSelector(saveOutcomeDestButton);
    await this.expectElementToBeVisible(saveOutcomeDestButton, false);
  }

  /**
   * Function to dismiss translation tab welcome modal.
   */
  async dismissTranslationTabWelcomeModal(): Promise<void> {
    await this.expectElementToBeVisible(dismissTranslationWelcomeModalSelector);
    await this.clickOnElementWithSelector(
      dismissTranslationWelcomeModalSelector
    );
    await this.expectElementToBeVisible(
      dismissTranslationWelcomeModalSelector,
      false
    );
    showMessage('Translation tutorial pop-up closed successfully.');
  }

  /**
   * Function to dismiss exploration editor welcome modal.
   * @param {boolean} failIfMissing - Whether to fail if the welcome modal is not found.
   */
  async dismissWelcomeModal(failIfMissing: boolean = true): Promise<void> {
    const explorationEditor = new ExplorationEditorUtils(this);
    await explorationEditor.dismissWelcomeModal(failIfMissing);
  }

  /**
   * Opens the help modal from the exploration editor navigation bar.
   */
  async clickOnHelpButton(): Promise<void> {
    await this.expectElementToBeVisible(helpButtonSelector);
    await this.clickOnElementWithSelector(helpButtonSelector);
    await this.expectElementToBeVisible(helpModalContainerSelector);
  }

  /**
   * Verifies that the help modal title is as expected.
   * @param {string} expectedTitle - The expected title.
   */
  async expectHelpModalTitleToBe(expectedTitle: string): Promise<void> {
    await this.expectTextContentToBe(helpModalHeaderSelector, expectedTitle);
  }

  /**
   * Verifies that the help center button opens the user documentation in a new
   * tab and closes the help modal.
   */
  async expectHelpCenterButtonToWorkProperly(): Promise<void> {
    await this.clickLinkButtonToNewTab(
      helpPageLinkSelector,
      'Help center button',
      testConstants.URLs.UserDocumentation,
      'user documentation'
    );
    await this.expectElementToBeVisible(helpModalContainerSelector, false);
  }

  /**
   * Starts the exploration editor tour from the help modal.
   */
  async clickOnTakeATourButton(): Promise<void> {
    await this.clickOnElementWithSelector(editorTourButtonSelector);
    await this.expectElementToBeVisible(helpModalContainerSelector, false);
    await this.expectElementToBeVisible(shepherdContentSelector);
  }

  /**
   * Starts the translation tour from the help modal.
   */
  async clickOnTakeATranslationsTourButton(): Promise<void> {
    await this.clickOnElementWithSelector(translationTourButtonSelector);
    await this.expectElementToBeVisible(helpModalContainerSelector, false);
  }

  /**
   * Verifies the title of the current tour step.
   * @param {string} expectedTitle - The expected title.
   */
  async expectShepherdTitleToBe(expectedTitle: string): Promise<void> {
    await this.expectTextContentToBe(shepherdTitleSelector, expectedTitle);
  }

  /**
   * Verifies that the current tour step contains the given text.
   * @param {string} expectedContent - The expected content.
   */
  async expectShepherdContentToContain(expectedContent: string): Promise<void> {
    await this.expectTextContentToContain(
      shepherdContentSelector,
      expectedContent
    );
  }

  /**
   * Verifies whether the current tour step has a visible "Prev" button.
   * @param {boolean} visible - Whether the button should be visible.
   */
  async expectShepherdPreviousButtonToBeVisible(
    visible: boolean = true
  ): Promise<void> {
    await this.expectElementToBeVisible(
      shepherdPreviousButtonSelector,
      visible
    );
  }

  /**
   * Verifies whether the current tour step has a visible "Next" button.
   * @param {boolean} visible - Whether the button should be visible.
   */
  async expectShepherdNextButtonToBeVisible(
    visible: boolean = true
  ): Promise<void> {
    await expect(
      this.page.locator(shepherdPrimaryButtonSelector, {hasText: 'Next'})
    ).toBeVisible({visible});
  }

  /**
   * Verifies whether the current tour step has a visible "Done" button.
   * @param {boolean} visible - Whether the button should be visible.
   */
  async expectShepherdDoneButtonToBeVisible(
    visible: boolean = true
  ): Promise<void> {
    await expect(
      this.page.locator(shepherdPrimaryButtonSelector, {hasText: 'Done'})
    ).toBeVisible({visible});
  }

  /**
   * Clicks a tour button and waits for another tour step to be shown.
   * @param {string} buttonSelector - The selector of the button to click.
   */
  private async clickShepherdButtonAndWaitForNewStep(
    buttonSelector: string
  ): Promise<void> {
    const currentTitle = await this.getTextContent(shepherdTitleSelector);
    await this.clickOnElementWithSelector(buttonSelector);
    await expect(this.page.locator(shepherdTitleSelector)).not.toHaveText(
      currentTitle
    );

    // TODO(#28942): Remove this scroll once the last step of the translation
    // tour scrolls to its element. Until then the step stays hidden on short
    // screens, because its element is outside the viewport.
    const lastTranslationStepTarget = this.page.locator(
      lastTranslationStepTargetSelector
    );
    if ((await lastTranslationStepTarget.count()) > 0) {
      await lastTranslationStepTarget.evaluate(element =>
        element.scrollIntoView({block: 'center'})
      );
    }
    await this.expectElementToBeVisible(shepherdStepSelector);
  }

  /**
   * Moves to the next tour step.
   */
  async continueToNextShepherdStep(): Promise<void> {
    await this.expectShepherdNextButtonToBeVisible();
    await this.clickShepherdButtonAndWaitForNewStep(
      shepherdPrimaryButtonSelector
    );
  }

  /**
   * Moves to the previous tour step.
   */
  async continueToPreviousShepherdStep(): Promise<void> {
    await this.expectShepherdPreviousButtonToBeVisible();
    await this.clickShepherdButtonAndWaitForNewStep(
      shepherdPreviousButtonSelector
    );
  }

  /**
   * Finishes the tour from its last step and waits for the tour to close.
   */
  async finishShepherd(): Promise<void> {
    await this.expectShepherdDoneButtonToBeVisible();
    await this.clickOnElementWithSelector(shepherdPrimaryButtonSelector);
    await this.expectElementToBeVisible(shepherdStepSelector, false);
  }

  /**
   * Function to add feedback for default responses of a state interaction.
   * @param {string} defaultResponseFeedback - The feedback for the default responses.
   * @param {string} directToCard - The card to direct to (optional).
   * @param {string} directToCardWhenStuck - The card to direct to when the learner is stuck (optional).
   */
  async editDefaultResponseFeedbackInExplorationEditorPage(
    defaultResponseFeedback: string,
    directToCard?: string,
    directToCardWhenStuck?: string
  ): Promise<void> {
    const stateEditorUtils = new StateEditorUtils(this);
    await stateEditorUtils.editDefaultResponseFeedback(
      defaultResponseFeedback,
      directToCard,
      directToCardWhenStuck
    );
  }

  /**
   * Function to edit a translation for specific content of the current card.
   * @param {string} language - Language for which the translation has to be added.
   * @param {string} contentType - Type of the content such as "Interaction" or "Hint"
   * @param {string} translation - The translation which will be added for the content.
   * @param {number} feedbackIndex - The index of the feedback to edit, since multiple feedback responses exist.
   */
  async editTranslationOfContent(
    language: string,
    contentType: string,
    translation: string,
    feedbackIndex?: number
  ): Promise<void> {
    await this.expectElementToBeVisible(voiceoverLanguageSelector);
    await this.clickOnElementWithSelector(voiceoverLanguageSelector);

    await this.expectElementToBeVisible(voiceoverLanguageOptionSelector);
    await this.clickOnElementWithSelectorAndText(
      voiceoverLanguageOptionSelector,
      language
    );

    await this.expectElementToBeVisible(translationModeButton);
    await this.clickOnElementWithSelector(translationModeButton);
    const activeContentType = await this.page.$eval(activeTranslationTab, el =>
      el.textContent?.trim()
    );
    if (!activeContentType?.includes(contentType)) {
      showMessage(
        `Switching content type from ${activeContentType} to ${contentType}`
      );
      await this.clickOnElementWithText(contentType);
    }
    await this.clickOnElementWithSelector(editTranslationSelector);
    switch (contentType) {
      case 'Content':
      case 'Hint':
      case 'Solution':
        await this.clickOnElementWithSelector(stateContentInputField);
        await this.typeInInputField(stateContentInputField, translation);
        break;
      case 'Interaction':
        await this.clickOnElementWithSelector(stateTranslationEditorSelector);
        await this.typeInInputField(
          stateTranslationEditorSelector,
          translation
        );
        break;
      case 'Feedback':
        await this.clickOnElementWithSelector(
          `.e2e-test-feedback-${feedbackIndex}`
        );
        await this.clickOnElementWithSelector(editTranslationSelector);
        await this.clickOnElementWithSelector(stateContentInputField);
        await this.typeInInputField(stateContentInputField, translation);
        break;
      default:
        throw new Error(`Invalid content type: ${contentType}`);
    }
    await this.page.evaluate(() =>
      window.scrollTo(0, document.body.scrollHeight)
    );
    await this.clickOnElementWithSelector(saveTranslationButton, {force: true});

    await this.waitForNetworkIdle();
    await this.expectElementToBeVisible(saveTranslationButton, false);
  }

  /**
   * Expands the specified settings tab section.
   * Supports Basic Settings, Advanced Features, Roles, Voice Artists,
   * Permissions, Feedback, and Controls sections.
   * Note: Roles and Voice Artists sections are only available for exploration creators.
   * @param {SettingsTabSection} section - The name of the section to expand.
   */
  async expandSettingsTabSection(section: SettingsTabSection): Promise<void> {
    const explorationEditorUtils = new ExplorationEditorUtils(this);
    await explorationEditorUtils.expandSettingsTabSection(section);
  }

  /**
   * Function to open the "Controls" section in the settings tab, which
   * contains the delete exploration button.
   */
  async openExplorationControlDropdown(): Promise<void> {
    await this.expandSettingsTabSection('Controls');
    await this.expectElementToBeVisible(deleteExplorationButton);
  }

  /**
   * Function to update the goal of the exploration in the settings tab.
   * @param {string} goal - The new goal.
   */
  async updateGoalTo(goal: string): Promise<void> {
    await this.expectElementToBeVisible(settingsGoalInput);
    await this.clearAllTextFrom(settingsGoalInput);
    await this.typeInInputField(settingsGoalInput, goal);
    await this.page.keyboard.press('Tab');
    await this.expectGoalToBe(goal);
    showMessage(`Goal has been updated to ${goal}.`);
  }

  /**
   * Function to check the title of the exploration in the settings tab.
   * @param {string} expectedTitle - The expected title.
   */
  async expectTitleToBe(expectedTitle: string): Promise<void> {
    await this.expectElementValueToBe(addTitleBar, expectedTitle);
  }

  /**
   * Function to check the goal of the exploration in the settings tab.
   * @param {string} expectedGoal - The expected goal.
   */
  async expectGoalToBe(expectedGoal: string): Promise<void> {
    await this.expectElementValueToBe(settingsGoalInput, expectedGoal);
  }

  /**
   * Function to select the category of the exploration in the settings tab.
   * @param {string} category - The category to select.
   */
  async selectCategory(category: string): Promise<void> {
    await this.expectElementToBeVisible(settingsCategorySelect);
    await this.clickOnElementWithSelector(settingsCategorySelect);
    await this.selectMatOption(category, true);
    await this.expectSelectedCategoryToBe(category);
  }

  /**
   * Function to check the selected category in the settings tab.
   * @param {string} expectedCategory - The expected category.
   */
  async expectSelectedCategoryToBe(expectedCategory: string): Promise<void> {
    await this.expectTextContentToBe(
      `${settingsCategorySelect} .mat-select-value`,
      expectedCategory
    );
  }

  /**
   * Function to select the first card of the exploration in the settings tab.
   * @param {string} cardName - The name of the card.
   */
  async selectFirstCard(cardName: string): Promise<void> {
    await this.expectElementToBeVisible(settingsFirstCardSelect);
    await this.clickOnElementWithSelector(settingsFirstCardSelect);
    await this.selectMatOption(cardName, true);
    await this.expectSelectedFirstCardToBe(cardName);
    await this.waitForNetworkIdle();
  }

  /**
   * Function to check the selected first card in the settings tab.
   * @param {string} expectedCardName - The expected card name.
   */
  async expectSelectedFirstCardToBe(expectedCardName: string): Promise<void> {
    await this.expectTextContentToBe(settingsFirstCardSelect, expectedCardName);
  }

  /**
   * Function to add tags to the exploration in the settings tab.
   * @param {string[]} tagNames - The tags to add.
   */
  async addTags(tagNames: string[]): Promise<void> {
    await this.expectElementToBeVisible(settingsTagsInput);
    for (const tagName of tagNames) {
      await this.clickOnElementWithSelector(settingsTagsInput);
      await this.typeInInputField(settingsTagsInput, tagName.toLowerCase());
      await this.page.keyboard.press('Tab');
    }
    await this.expectTagsToMatch(tagNames);
  }

  /**
   * Function to check that the exploration has the given tags. Tags are
   * converted to lowercase by the tags input, so they're compared in
   * lowercase.
   * @param {string[]} expectedTags - The expected tags.
   */
  async expectTagsToMatch(expectedTags: string[]): Promise<void> {
    const sortedExpectedTags = expectedTags
      .map(tag => tag.toLowerCase())
      .sort();
    const tagChipsSelector = `mat-chip-list:has(${settingsTagsInput}) mat-chip`;
    const getTags = (chips: Element[]): string[] =>
      chips.map(chip =>
        (
          chip.querySelector('.mat-chip-remove')?.previousSibling
            ?.textContent ?? ''
        ).trim()
      );

    try {
      await this.page.waitForFunction(
        ({selector, expected}: {selector: string; expected: string[]}) => {
          const observedTags = Array.from(
            document.querySelectorAll(selector)
          ).map(chip =>
            (
              chip.querySelector('.mat-chip-remove')?.previousSibling
                ?.textContent ?? ''
            ).trim()
          );
          return (
            JSON.stringify(observedTags.sort()) === JSON.stringify(expected)
          );
        },
        {selector: tagChipsSelector, expected: sortedExpectedTags}
      );
    } catch (error) {
      const observedTags = await this.page.$$eval(tagChipsSelector, getTags);
      throw new Error(
        `Tags do not match. Expected: [${sortedExpectedTags.join(', ')}], ` +
          `observed: [${observedTags.sort().join(', ')}].`
      );
    }
    showMessage('Tags match the expected tags.');
  }

  /**
   * Function to open the preview of the exploration summary card.
   */
  async previewSummary(): Promise<void> {
    await this.expectElementToBeVisible(previewSummaryButton);
    await this.clickOnElementWithSelector(previewSummaryButton);
    await this.expectElementToBeVisible(dismissPreviewSummaryButton);
  }

  /**
   * Function to close the preview of the exploration summary card.
   */
  async closePreviewSummary(): Promise<void> {
    await this.clickOnElementWithSelector(dismissPreviewSummaryButton);
    await this.expectElementToBeVisible(dismissPreviewSummaryButton, false);
  }

  /**
   * Function to enable automatic text-to-speech in the advanced features
   * section of the settings tab.
   */
  async enableAutomaticTextToSpeech(): Promise<void> {
    await this.expandSettingsTabSection('Advanced Features');
    await this.expectElementToBeVisible(textToSpeechToggle);
    await this.clickOnElementWithSelector(textToSpeechToggle);
    await this.page.waitForFunction(
      (selector: string) =>
        (document.querySelector(selector) as HTMLInputElement | null)
          ?.checked === true,
      textToSpeechCheckbox
    );
    showMessage('Automatic Text-to-Speech is enabled.');
  }

  /**
   * Adds a user to the exploration with the given role from the roles
   * section of the settings tab.
   * @param {string} username - The username of the user.
   * @param {string} roleOption - The text of the role option to select.
   * @param {string} roleNamesSelector - The selector of the names listed
   *     under the role.
   */
  private async assignUserToRole(
    username: string,
    roleOption: string,
    roleNamesSelector: string
  ): Promise<void> {
    await this.expandSettingsTabSection('Roles');
    await this.expectElementToBeVisible(editRolesButton);
    await this.clickOnElementWithSelector(editRolesButton);
    await this.expectElementToBeVisible(newMemberUsernameInput);
    await this.clickOnElementWithSelector(newMemberUsernameInput);
    await this.typeInInputField(newMemberUsernameInput, username);
    await this.expectElementValueToBe(newMemberUsernameInput, username);
    await this.clickOnElementWithSelector(newMemberRoleSelect);
    await this.selectMatOption(roleOption, true);
    await this.waitForElementToStabilize(saveRoleButton);
    await this.clickOnElementWithSelector(saveRoleButton);
    await this.expectElementToBeVisible(saveRoleButton, false);

    // The form closes before the save request finishes, so also wait for the
    // user to show up under the role.
    await this.page.waitForFunction(
      ({selector, name}: {selector: string; name: string}) =>
        Array.from(document.querySelectorAll(selector)).some(
          element => element.textContent?.trim() === name
        ),
      {selector: roleNamesSelector, name: username}
    );
  }

  /**
   * Function to add a user as a collaborator of the exploration.
   * @param {string} username - The username of the user.
   */
  async assignUserToCollaboratorRole(username: string): Promise<void> {
    await this.assignUserToRole(
      username,
      collaboratorRoleOption,
      collaboratorRoleNames
    );
    showMessage(`${username} has been added as a collaborator.`);
  }

  /**
   * Function to add a user as a playtester of the exploration.
   * @param {string} username - The username of the user.
   */
  async assignUserToPlaytesterRole(username: string): Promise<void> {
    await this.assignUserToRole(
      username,
      playtesterRoleOption,
      playtesterRoleNames
    );
    showMessage(`${username} has been added as a playtester.`);
  }

  /**
   * Function to click the delete exploration button in the settings tab.
   */
  async clickOnDeleteExplorationButton(): Promise<void> {
    await this.openExplorationControlDropdown();
    await this.clickOnElementWithSelector(deleteExplorationButton);
    await this.expectElementToBeVisible(confirmDeleteExplorationButton);
  }

  /**
   * Function to confirm deleting the exploration in the delete modal.
   */
  async confirmDeleteExplorationButton(): Promise<void> {
    await this.expectElementToBeVisible(confirmDeleteExplorationButton);
    await this.clickOnElementWithSelector(confirmDeleteExplorationButton);
    await this.expectElementToBeVisible(confirmDeleteExplorationButton, false);
  }

  /**
   * Verifies that the customize interaction header is visible and contains the expected title.
   * @param {string} title The expected title of the customize interaction header.
   */
  async expectCustomizeInteractionTitleToBe(title: string): Promise<void> {
    await this.expectElementToBeVisible(customizeInteractionHeaderSelector);

    await this.expectTextContentToBe(customizeInteractionHeaderSelector, title);
  }

  /**
   * Verifies that the modal title is as expected.
   * @param {string} expectedTitle - The expected title.
   */
  async expectModalTitleToBe(expectedTitle: string): Promise<void> {
    await this.expectElementToBeVisible(commonModalTitleSelector);
    await this.expectTextContentToContain(
      commonModalTitleSelector,
      expectedTitle
    );
  }

  /**
   * Verifies that the selected language matches the expected language.
   * @param {string} expectedLanguage - The expected language to verify against the selected language.
   */
  async expectSelectedLanguageToBe(expectedLanguage: string): Promise<void> {
    await this.expectElementToBeVisible(languageDropdownValueSelector);

    const selectedLanguage = await this.getTextContent(
      languageDropdownValueSelector
    );

    if (selectedLanguage.includes(expectedLanguage)) {
      showMessage(
        `The language ${selectedLanguage} contains the expected language.`
      );
    } else {
      throw new Error(
        `Expected language: ${expectedLanguage}, but found: "${selectedLanguage}".`
      );
    }
  }

  /**
   * Function to Get the type of an input field in the DOM.
   * @param {string} selector - The CSS selector for the input field.
   */
  async getInputType(selector: string): Promise<string> {
    const inputField = await this.expectElementToBeVisible(selector);
    if (!inputField) {
      throw new Error(`Input field not found for selector: ${selector}`);
    }
    const inputType = (await (
      await inputField.getProperty('type')
    ).jsonValue()) as string;
    return inputType;
  }

  /**
   * Opens the exploration state graph modal in mobile view.
   */
  async openExplorationStateGraphInMobileView(): Promise<void> {
    const stateGraphModalIsOpen = await this.page.$(
      explorationStateGraphModalSelector
    );
    if (!stateGraphModalIsOpen) {
      const blockingModal = await this.page.$('div.modal-content');
      if (blockingModal) {
        await this.expectElementToBeVisible('div.modal-content', false);
      }
      await this.expectElementToBeVisible(mobileStateGraphResizeButton);
      await this.clickOnElementWithSelector(mobileStateGraphResizeButton);
      await this.expectElementToBeVisible(explorationStateGraphModalSelector);
    }
  }

  /**
   * Dismisses the lost changes modal or version mismatch modal if present.
   * @param {number} timeoutMs - Timeout in milliseconds to wait for modal.
   */
  async dismissLostChangesModalIfExists(timeoutMs: number = 0): Promise<void> {
    try {
      let lostModal = await this.page.$(
        'oppia-lost-changes-modal, .e2e-test-lost-changes-modal'
      );
      if (!lostModal && timeoutMs > 0) {
        lostModal = await this.page
          .waitForSelector(
            'oppia-lost-changes-modal, .e2e-test-lost-changes-modal',
            {timeout: timeoutMs, state: 'visible'}
          )
          .catch(() => null);
      }
      if (lostModal) {
        const closeBtn = await this.page.$(
          'oppia-lost-changes-modal button.btn-secondary, .e2e-test-discard-lost-changes-button'
        );
        if (closeBtn) {
          await this.clickOnElement(closeBtn);
          await this.page
            .waitForSelector('.modal-dialog', {
              state: 'hidden',
              timeout: 5000,
            })
            .catch(() => {});
          await this.waitForPageToFullyLoad();
        }
      }
    } catch {
      // If modal is not present or already closed, proceed.
    }
  }

  /**
   * Function to navigate to a specific card in the exploration.
   * @param {string} cardName - The name of the card to navigate to.
   * @param {boolean} retry - Whether to retry navigation if it fails (default: true).
   */
  async navigateToCard(cardName: string, retry: boolean = true): Promise<void> {
    const isTruncated = cardName.trimEnd().endsWith('...');
    const headingName = !isTruncated
      ? cardName
      : cardName.trimEnd().slice(0, -3);

    const currentCardHeading = await this.page
      .locator(`${currentCardNameContainerSelector} strong`)
      .textContent();
    if (
      isTruncated
        ? currentCardHeading?.trim().startsWith(headingName)
        : currentCardHeading?.trim() === headingName
    ) {
      if (this.isViewportAtMobileWidth()) {
        const graphModal = this.page.locator(
          explorationStateGraphModalSelector
        );
        if (await graphModal.isVisible().catch(() => false)) {
          await this.clickOnElementWithSelector(closeModalButtonSelector);
          await this.expectElementToBeVisible(
            explorationStateGraphModalSelector,
            false
          );
        }
      }
      return;
    }

    if (this.isViewportAtMobileWidth()) {
      // Check if the state graph modal is already open before clicking the
      // resize button.
      const graphModal = this.page.locator(explorationStateGraphModalSelector);
      const stateGraphModalIsOpen = await graphModal
        .isVisible()
        .catch(() => false);
      if (!stateGraphModalIsOpen) {
        // Wait for any blocking modal to close first before clicking the
        // resize button.
        const blockingModal = this.page.locator('div.modal-content');
        if (await blockingModal.isVisible().catch(() => false)) {
          await this.expectElementToBeVisible('div.modal-content', false);
        }
        await this.expectElementToBeVisible(mobileStateGraphResizeButton);
        await this.clickOnElementWithSelector(mobileStateGraphResizeButton);
      }
    }

    // Get all state node groups (not just labels) since we need to click the
    // background rect which has the click handler.
    const scopedStateNodeGroupSelector = this.isViewportAtMobileWidth()
      ? `${explorationStateGraphModalSelector} ${stateNodeGroupSelector}`
      : stateNodeGroupSelector;
    if (this.isViewportAtMobileWidth()) {
      await this.expectElementToBeVisible(explorationStateGraphModalSelector);
    }
    await this.expectElementToBeVisible(scopedStateNodeGroupSelector);
    const stateNodeGroups = this.page.locator(scopedStateNodeGroupSelector);
    const cardNames = (
      await stateNodeGroups.locator('.e2e-test-node-label').allTextContents()
    ).map(name => name.trim());
    const truncatedCardName = this.truncateCardName(cardName);
    let cardIndex = cardNames.indexOf(cardName);

    if (cardIndex === -1) {
      cardIndex = cardNames.indexOf(truncatedCardName);
    }

    if (cardIndex === -1) {
      cardIndex = cardNames.findIndex(
        name =>
          name === cardName ||
          name === truncatedCardName ||
          name.startsWith(truncatedCardName.replace(/\.+$/, '')) ||
          cardName.startsWith(name.replace(/\.+$/, ''))
      );
    }

    if (cardIndex === -1) {
      if (retry) {
        showMessage(`Unable to find card ${cardName} in graph. Retrying...`);
        await this.page.waitForTimeout(1000);
        return await this.navigateToCard(cardName, false);
      }
      throw new Error(
        `Card name ${cardName} not found in the graph. Found cards: ${cardNames.join(', ')}`
      );
    }

    // Click on the node background rect which has the click handler.
    await this.dismissLostChangesModalIfExists();
    const nodeBackground = stateNodeGroups
      .nth(cardIndex)
      .locator('.e2e-test-node-background');
    await nodeBackground.waitFor({state: 'visible'});
    await nodeBackground.scrollIntoViewIfNeeded();
    await nodeBackground.click();

    try {
      await this.page.waitForFunction(
        ({selector, value, truncated}) => {
          const element = document.querySelector(selector);
          const heading = element?.textContent?.trim();
          return truncated ? heading?.startsWith(value) : heading === value;
        },
        {
          selector: `${currentCardNameContainerSelector} strong`,
          value: headingName,
          truncated: isTruncated,
        }
      );
      if (this.isViewportAtMobileWidth()) {
        await this.expectElementToBeVisible(
          explorationStateGraphModalSelector,
          false
        );
      }
    } catch (error) {
      if (retry) {
        showMessage(`Unable to navigate to the card ${cardName}. Retrying...`);
        await this.navigateToCard(cardName, false);
      } else {
        const err = error instanceof Error ? error : new Error(String(error));
        err.message =
          `Unable to navigate to the card ${cardName}.\n` + err.message;
        throw err;
      }
    }

    if (this.isViewportAtMobileWidth()) {
      await this.page.waitForSelector(explorationStateGraphModalSelector, {
        state: 'hidden',
      });
    }
  }

  /**
   * Expects the node warning sign to be visible or hidden.
   * @param visible - Whether the node warning sign should be visible.
   */
  async expectNodeWariningSignToBeVisible(
    visible: boolean = true
  ): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      const wasModalAlreadyOpen = Boolean(
        await this.page.$(explorationStateGraphModalSelector)
      );
      if (!wasModalAlreadyOpen) {
        await this.openExplorationStateGraphInMobileView();
      }
      try {
        await this.expectElementToBeVisible(
          `${explorationStateGraphModalSelector} ${nodeWarningSignSelector}`,
          visible
        );
      } finally {
        if (!wasModalAlreadyOpen) {
          const closeBtn = await this.page.$(closeModalButtonSelector);
          if (closeBtn) {
            await this.clickOnElementWithSelector(closeModalButtonSelector);
          }
          await this.expectElementToBeVisible(
            explorationStateGraphModalSelector,
            false
          );
        }
      }
      return;
    }

    await this.expectElementToBeVisible(nodeWarningSignSelector, visible);
  }
  /**
   * Helper function to reliably expand the mobile navbar and open its dropdown menu.
   */
  async openMobileNavbarDropdown(): Promise<void> {
    const element = await this.page.$(mobileNavbarDropdown);
    if (!element) {
      await this.clickOnElementWithSelector(mobileOptionsButtonSelector);
    }
    const isPaneOpen = await this.isElementVisible(
      mobileNavbarPane,
      true,
      1500
    );
    if (!isPaneOpen) {
      await this.expectElementToBeVisible(mobileNavbarDropdown);
      await this.clickOnElementWithSelector(mobileNavbarDropdown, {
        force: true,
      });
      const opened = await this.isElementVisible(mobileNavbarPane, true, 3000);
      if (!opened) {
        await this.clickOnElementWithSelector(mobileNavbarDropdown, {
          force: true,
        });
      }
    }
    await this.expectElementToBeVisible(mobileNavbarPane);
  }

  /**
   * Function to navigate to the editor tab.
   */
  async navigateToEditorTab(): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      await this.openMobileNavbarDropdown();
      await this.page.locator(mobileMainTabButton).dispatchEvent('click');

      // Close dropdown if it doesn't automatically close.
      const isVisible = await this.isElementVisible(
        navigationDropdownInMobileVisibleSelector
      );
      if (isVisible) {
        // We are using page.click as this button might be overlapped by the
        // dropdown. Thus, it will fail with onClick.
        await this.page.click(dropdownToggleIcon, {force: true});
      }
    } else {
      await this.expectElementToBeVisible(mainTabButton);
      await this.clickOnElementWithSelector(mainTabButton);
    }

    await this.expectElementToBeVisible(mainTabContainerSelector);
    await this.waitForPageToFullyLoad();
  }

  /**
   * Function to navigate to the exploration preview tab.
   */
  async navigateToExplorationEditorPreviewTab(): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      await this.openMobileNavbarDropdown();
      await this.clickOnElementWithSelector(mobilePreviewTabButton);

      // Close dropdown if it doesn't automatically close.
      const isVisible = await this.isElementVisible(
        navigationDropdownInMobileVisibleSelector
      );
      if (isVisible) {
        await this.page.click(dropdownToggleIcon, {force: true});
      }
    } else {
      await this.expectElementToBeVisible(previewTabButton);
      await this.clickOnElementWithSelector(previewTabButton);
    }

    await this.expectElementToBeVisible(previewTabContainer);
  }

  /**
   * Verifies that the preview completion toast message is displayed and then disappears.
   * @param {string} message - The expected toast message.
   */
  async expectPreviewCompletionToastMessage(message: string): Promise<void> {
    await this.expectElementToBeVisible(explorationCompletionToastMessage);
    await this.expectTextContentToContain(
      explorationCompletionToastMessage,
      message
    );
    showMessage('Exploration has completed successfully');
    await this.expectElementToBeVisible(
      explorationCompletionToastMessage,
      false
    );
  }

  /**
   * Function to open the skill review component.
   */
  async clickOnSkillReviewComponent(): Promise<void> {
    await this.clickOnElementWithSelector(skillReviewConceptCardLink);
    await this.expectElementToBeVisible(skillReviewComponentModal);
  }

  /**
   * Function to verify that the concept card with worked example is displayed.
   * @param {string} question - Expected worked example question.
   * @param {string} answer - Expected worked example answer.
   */
  async checkConceptCardWithWorkedExampleIsInserted(
    question: string,
    answer: string
  ): Promise<void> {
    await this.expectTextContentToContain('body', question);
    await this.expectTextContentToContain('body', answer);
  }

  /**
   * Function to navigate to exploration editor from Creator Dashboard.
   */
  async navigateToExplorationEditorFromCreatorDashboard(): Promise<void> {
    await this.expectElementToBeVisible(createExplorationButtonSelector);
    await this.clickOnElementWithSelector(createExplorationButtonSelector);
    await this.page.waitForURL(url => url.href.includes(`${baseUrl}/create/`), {
      waitUntil: 'domcontentloaded',
      timeout: 60000,
    });
  }

  /**
   * Verifies Improvements tab visibility after the main editor has loaded.
   * The mobile Options dropdown must initially be closed and is left closed.
   * @param {boolean} present - Whether the Improvements tab should be visible.
   */
  async expectImprovementsTabToBePresent(present: boolean): Promise<void> {
    await this.expectElementToBeVisible(mainTabContainerSelector);
    await this.waitForPageToFullyLoad();

    if (this.isViewportAtMobileWidth()) {
      if (!(await this.isElementVisible(mobileNavbarDropdown))) {
        await this.clickOnElementWithSelector(mobileOptionsButtonSelector);
      }
      await this.expectElementToBeVisible(mobileNavbarDropdown);
      await this.clickOnElementWithSelector(mobileNavbarDropdown);
      await this.expectElementToBeVisible(
        navigationDropdownInMobileVisibleSelector
      );
      // A closed or empty menu would make the absence assertion pass without
      // checking whether Improvements is actually available.
      await this.expectElementToBeVisible(mobileMainTabButton);
      await this.expectElementToBeVisible(mobileImprovementsTabItem, present);
      await this.clickOnElementWithSelector(mobileNavbarDropdown);
      await this.expectElementToBeVisible(
        navigationDropdownInMobileVisibleSelector,
        false
      );
    } else {
      await this.expectElementToBeVisible(mainTabButton);
      await this.expectElementToBeVisible(improvementsTabButton, present);
    }
  }

  /**
   * Function to navigate to exploration editor.
   */
  async navigateToExplorationEditorPage(): Promise<void> {
    await this.clickAndWaitForNavigation(createExplorationButtonSelector, true);
  }

  /**
   * Open settings tab.(Note->It also opens all the dropdowns present
   * in the setting tab for mobile view port.)
   */
  async navigateToSettingsTab(): Promise<void> {
    const explorationEditorUtils = new ExplorationEditorUtils(this);
    await explorationEditorUtils.navigateToSettingsTab();
  }

  /**
   * Function to navigate to the translations tab.
   */
  async navigateToTranslationsTab(): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      await this.openMobileNavbarDropdown();
      await this.clickAndWaitForNavigation(mobileTranslationTabButton, true);

      // Close dropdown if it doesn't automatically close.
      const isVisible = await this.isElementVisible(
        navigationDropdownInMobileVisibleSelector
      );
      if (isVisible) {
        // We are using page.click as this button might be overlapped by the
        // dropdown. Thus, it will fail with onClick.
        await this.clickOnElementWithSelector(dropdownToggleIcon);
      }
    } else {
      await this.expectElementToBeVisible(translationTabButton);
      await this.clickAndWaitForNavigation(translationTabButton, true);
    }

    await this.expectElementToBeVisible(translationTabContainer);
  }

  /**
   * Function to add content to a card.
   * @param {string} content - The content to be added to the card.
   */
  async updateCardContent(content: string): Promise<void> {
    await this.expectElementToBeVisible(stateEditSelector);
    await this.clickOnElementWithSelector(stateEditSelector);
    // Keep the editor clear of the fixed navigation bar before checking
    // whether it is clickable.
    const contentEditor = await this.getElementInParent(stateContentInputField);
    await contentEditor.evaluate(element => {
      element.scrollIntoView({block: 'center'});
    });
    await this.clearAllTextFrom(stateContentInputField);
    await this.typeInInputField(stateContentInputField, `${content}`);
    await this.clickOnElementWithSelector(saveContentButton);
    await this.expectElementToBeVisible(stateContentInputField, false);
    if (content.includes('\n')) {
      await this.expectElementToBeVisible(cardContentSelector);
      await this.page.waitForFunction(
        ({selector, value}: {selector: string; value: string}) => {
          const el = document.querySelector(selector) as HTMLElement | null;
          if (!el) {
            return false;
          }
          const normalize = (s: string) => s.trim().replace(/\n+/g, '\n');
          return normalize(el.innerText).includes(normalize(value));
        },
        {selector: cardContentSelector, value: content}
      );
    } else {
      await this.expectTextContentToContain(cardContentSelector, content);
    }
    showMessage('Card content is updated successfully.');
  }

  /**
   * Function to update a card with content and insert a concept card.
   * @param {string} content - The content to be added to the card.
   */
  async updateCardContentWithConceptCard(content: string): Promise<void> {
    await this.waitForStaticAssetsToLoad();
    await this.expectElementToBeVisible(stateEditSelector);
    await this.clickOnElementWithSelector(stateEditSelector);

    await this.typeInInputField(stateContentInputField, `${content}`);

    // Add the concept card.
    await this.clickOnElementWithSelector(addSkillReviewComponentButton);
    await this.clickOnElementWithSelector(skillItemInRTESelector);
    await this.clickOnElementWithSelector(closeButtonForExtraModel);

    await this.clickOnElementWithSelector(saveContentButton);
    await this.expectElementToBeVisible(stateContentInputField, false);

    showMessage('Card content is updated successfully with concept card.');
  }

  /**
   * Function to save an exploration draft.
   * @param {string} commitMessage - The commit message text to be saved.
   */
  async saveExplorationDraft(
    commitMessage: string = 'Testing Testing'
  ): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      const element = await this.page.$(mobileNavbarOptions);
      // If the element is not present, it means the mobile navigation bar is not expanded.
      // The option to save changes appears only in the mobile view after clicking on the mobile options button,
      // which expands the mobile navigation bar.
      if (!element) {
        await this.expectElementToBeVisible(mobileOptionsButtonSelector);
        await this.clickOnElementWithSelector(mobileOptionsButtonSelector);
      }

      await this.expectElementToBeVisible(
        `${mobileSaveChangesButtonSelector}:not([disabled])`
      );
      await this.clickOnElementWithSelector(mobileSaveChangesButtonSelector, {
        force: true,
      });
    } else {
      await this.expectElementToBeVisible(saveChangesButton);
      await this.clickOnElementWithSelector(saveChangesButton);
    }
    // We skip the commit message if it's an empty string.
    if (commitMessage) {
      await this.clickOnElementWithSelector(commitMessageSelector);
      await this.typeInInputField(commitMessageSelector, commitMessage);
    }
    // The success toast can appear and vanish before a visibility check
    // starts, so check the save request's response instead.
    const saveResponsePromise = this.page.waitForResponse(
      response =>
        response.url().includes('/createhandler/data/') &&
        response.request().method() === 'PUT'
    );
    await this.clickOnElementWithSelector(saveDraftButton);
    const saveResponse = await saveResponsePromise;
    if (!saveResponse.ok()) {
      throw new Error(
        `Saving the exploration failed with status ${saveResponse.status()}.`
      );
    }
    await this.expectElementToBeVisible(saveDraftButton, false);
    await this.waitForNetworkIdle();
    showMessage('Exploration is saved successfully.');
    await this.waitForPageToFullyLoad();
  }

  /**
   * Select language in language selection dropdown.
   * @param {string} language - The language to select.
   */
  async selectLanguage(language: string): Promise<void> {
    await this.clickOnElementWithSelector(languageUpdateDropdown);
    await this.clickOnElementWithText(language);
    await this.waitForNetworkIdle();

    await this.expectSelectedLanguageToBe(language);
    showMessage(`Language has been set to ${language}.`);
  }

  /**
   * Sets a state as a checkpoint in the exploration.
   */
  async setTheStateAsCheckpoint(): Promise<void> {
    await this.expectElementToBeVisible(setAsCheckpointButton);

    let checkboxState = await this.page.$eval(
      `${setAsCheckpointButton} input.mat-checkbox-input`,
      el => (el as HTMLInputElement).checked
    );

    if (!checkboxState) {
      await this.clickOnElementWithSelector(setAsCheckpointButton);
    }

    // Check checkbox value again and throw error if it's still not checked.
    checkboxState = await this.page.$eval(
      `${setAsCheckpointButton} input.mat-checkbox-input`,
      el => (el as HTMLInputElement).checked
    );

    if (!checkboxState) {
      throw new Error('Failed to set the state as a checkpoint.');
    }
  }

  /**
   * Function to publish exploration.
   * This is a composite function that can be used when a straightforward, simple exploration published is required.
   * @param {string} title - The title of the exploration.
   * @param {string} goal - The goal of the exploration.
   * @param {string} category - The category of the exploration.,
   * @param {string} tags - The tags of the exploration.
   */
  async publishExplorationWithMetadata(
    title: string,
    goal: string,
    category: string,
    tags?: string
  ): Promise<string> {
    const publishExploration = async () => {
      if (this.isViewportAtMobileWidth()) {
        await this.waitForPageToFullyLoad();
        await this.expectElementToBeVisible(mobileNavbarDropdown);
        const element = await this.page.$(mobileNavbarOptions);
        // If the element is not present, it means the mobile navigation bar is not expanded.
        // The option to save changes appears only in the mobile view after clicking on the mobile options button,
        // which expands the mobile navigation bar.
        if (!element) {
          await this.clickOnElementWithSelector(mobileOptionsButtonSelector);
        }
        await this.clickOnElementWithSelector(mobileChangesDropdownSelector);
        await this.clickOnElementWithSelector(mobilePublishButtonSelector);
      } else {
        await this.expectElementToBeVisible(publishExplorationButtonSelector);
        await this.clickOnElementWithSelector(publishExplorationButtonSelector);
      }
    };

    const fillExplorationMetadataDetails = async () => {
      await this.clickOnElementWithSelector(explorationTitleInput);
      await this.typeInInputField(explorationTitleInput, title);
      await this.clickOnElementWithSelector(explorationGoalInput);
      await this.typeInInputField(explorationGoalInput, goal);
      await this.clickOnElementWithSelector(explorationCategoryDropdown);
      await this.clickOnElementWithText(category);
      if (tags) {
        await this.typeInInputField(tagsField, tags);
      }
    };

    const confirmPublish = async (): Promise<string> => {
      await this.clickOnElementWithSelector(saveExplorationChangesButton);
      await this.waitForPageToFullyLoad();
      await this.expectElementToBeVisible(explorationConfirmPublishButton);
      await this.clickOnElementWithSelector(explorationConfirmPublishButton);
      const success = await this.expectElementToBeVisible(explorationIdElement)
        .then(() => true)
        .catch(() => false);
      if (!success) {
        await this.reloadPage();
        await this.expectElementToBeVisible(explorationIdElement);
      }
      await this.expectElementToBeVisible(explorationIdElement);
      const explorationIdUrl = await this.page.$eval(
        explorationIdElement,
        element => (element as HTMLElement).innerText
      );
      const explorationId = explorationIdUrl.replace(/^.*\/explore\//, '');
      await this.waitForElementToStabilize(closePublishedPopUpButton);
      await this.clickOnElementWithSelector(closePublishedPopUpButton);
      await this.expectElementToBeVisible(closePublishedPopUpButton, false);

      if (!explorationId) {
        throw new Error('Failed to get exploration ID.');
      }
      return explorationId;
    };

    await publishExploration();
    await fillExplorationMetadataDetails();

    try {
      return await confirmPublish();
    } catch (error) {
      showMessage(
        'Failed to publish the exploration.\n' +
          (error instanceof Error ? error.stack : String(error))
      );

      const errorSavingExplorationElement = await this.page.$(
        errorSavingExplorationModal
      );
      if (errorSavingExplorationElement) {
        await this.clickOnElementWithSelector(errorSavingExplorationModal);
        await this.waitForNetworkIdle();
      }
      await publishExploration();
      return await confirmPublish();
    }
  }

  /**
   * Verifies that the outcome destination edit pencil is visible.
   */
  async expectEditOutcomeDestPencilButtonToBeVisible(): Promise<void> {
    await this.expectElementToBeVisible(editOutcomeDestPencilButtonSelector);
  }

  /**
   * Verifies that the add-response modal header has the expected text.
   */
  async expectAddResponseModalHeaderToBe(
    expectedHeader: string
  ): Promise<void> {
    await this.expectTextContentToBe(
      responseModalHeaderSelector,
      expectedHeader
    );
  }

  /**
   * Customizes fraction input options.
   */
  async customizeFractionInputInteraction(
    simplestForm: boolean,
    improperFraction: boolean,
    integerPart: boolean,
    placeholder?: string
  ): Promise<void> {
    const inputs = this.page.locator(
      `${customizeInteractionBodySelector} input`
    );
    await inputs.nth(0).waitFor({state: 'visible'});
    const checkBoxes = this.page.locator(
      `${customizeInteractionBodySelector} input[type="checkbox"]`
    );
    for (const [index, shouldBeChecked] of [
      simplestForm,
      improperFraction,
      integerPart,
    ].entries()) {
      if (shouldBeChecked) {
        await checkBoxes.nth(index).check();
      } else {
        await checkBoxes.nth(index).uncheck();
      }
    }
    if (placeholder) {
      await inputs.nth(3).fill(placeholder);
    }
    await this.clickOnElementWithSelector(saveInteractionButton);
    await this.expectElementToBeVisible(addInteractionModalSelector, false);
  }

  /**
   * Customizes the set input's add-item label.
   */
  async customizeSetInputInteraction(customLabel: string): Promise<void> {
    await this.page
      .locator(`${customizeInteractionBodySelector} input`)
      .first()
      .fill(customLabel);
    await this.clickOnElementWithSelector(saveInteractionButton);
    await this.expectElementToBeVisible(addInteractionModalSelector, false);
  }

  /**
   * Customizes the numeric expression interaction.
   */
  async customizeNumericExpressionInputInteraction(
    placeholderText: string,
    representDivisionUsingFraction: boolean
  ): Promise<void> {
    const inputs = this.page.locator(
      `${customizeInteractionBodySelector} input`
    );
    await inputs.nth(0).fill(placeholderText);
    if (representDivisionUsingFraction) {
      await inputs.nth(1).check();
    } else {
      await inputs.nth(1).uncheck();
    }
    await this.clickOnElementWithSelector(saveInteractionButton);
    await this.expectElementToBeVisible(addInteractionModalSelector, false);
  }

  /**
   * Customizes the algebraic-expression and math-equation quick-access keys.
   */
  async customizeAlgebraicExpressionInputInteraction(
    quickAccessCharacters: string,
    representDivisionUsingFraction: boolean
  ): Promise<void> {
    await this.page.keyboard.type(quickAccessCharacters);
    await expect(
      this.page
        .locator(
          `${customizeInteractionBodySelector} ${customCharactersSelector}`
        )
        .locator('div')
    ).toHaveText(quickAccessCharacters.split(''));
    const divisionCheckBox = this.page.locator(
      `${customizeInteractionBodySelector} input[type="checkbox"]`
    );
    if (representDivisionUsingFraction) {
      await divisionCheckBox.check();
    } else {
      await divisionCheckBox.uncheck();
    }
    await this.clickOnElementWithSelector(saveInteractionButton);
    await this.expectElementToBeVisible(addInteractionModalSelector, false);
  }

  /**
   * Adds an Image Region interaction with the established image fixture.
   */
  async addImageInteraction(
    feedback: string = 'Correct!',
    nextCard?: string
  ): Promise<void> {
    await this.addInteraction('Image Region', false);
    await this.clickOnElementWithSelector(uploadImageButtonSelector);
    await this.uploadFile(imageToUpload);
    await this.clickOnElementWithSelector(useUploadedImageButtonSelector);
    const imageAreaSelection = new ImageAreaSelection(this.page);
    await imageAreaSelection.selectArea(5, 50, 90, 45);
    await this.clickOnElementWithSelector(saveInteractionButton);
    await this.expectElementToBeVisible(addInteractionModalSelector, false);
    await this.expectModalTitleToBe('Add Response');
    await this.addResponseDetailsInResponseModal(feedback, nextCard, true);
  }

  /**
   * Gets the active rule editor in the response modal.
   */
  private async getResponseRuleEditor(): Promise<Locator> {
    const editor = this.page
      .locator(responseModalBodySelector)
      .locator(ruleEditorInResponseModalSelector);
    await editor.waitFor({state: 'visible'});
    return editor;
  }

  /**
   * Dismisses the math keyboard when it is open on a mobile viewport.
   */
  private async dismissMathKeyboardIfVisible(): Promise<void> {
    const hideKeyboardButton = this.page.locator('.e2e-test-osk-hide-button');
    if (
      this.isViewportAtMobileWidth() &&
      (await hideKeyboardButton.isVisible().catch(() => false))
    ) {
      await hideKeyboardButton.click();
      await hideKeyboardButton.waitFor({state: 'hidden'});
    }
  }

  /**
   * Adds values to the Set Input response rule.
   */
  async updateSetInputLearnerAnswerInResponseModal(
    rule: string,
    values: string[]
  ): Promise<void> {
    await this.updateRuleInResponseModalTo(rule);
    const responseBody = this.page.locator(responseModalBodySelector);
    const inputs = responseBody.locator(textInputField);
    for (const value of values) {
      const inputCount = await inputs.count();
      await responseBody.locator(addResponseOptionButton).click();
      await expect(inputs).toHaveCount(inputCount + 1);
      await inputs.nth(inputCount).fill(value);
    }
  }

  /**
   * Updates a numeric-expression response rule and expression.
   */
  async updateNumericExpressionLearnerAnswerInResponseModal(
    rule: string,
    expression: string
  ): Promise<void> {
    await this.updateRuleInResponseModalTo(rule);
    const editorSelector = `${responseModalBodySelector} ${ruleEditorInResponseModalSelector} ${algebraicExpressionEditorSelector}`;
    await this.page.locator(editorSelector).click();
    await this.typeInInputField(editorSelector, expression);
    await this.dismissMathKeyboardIfVisible();
  }

  /**
   * Updates an algebraic-expression response rule and expression.
   */
  async updateAlgebraicExpressionLearnerAnswerInResponseModal(
    rule: string,
    expression: string
  ): Promise<void> {
    await this.updateRuleInResponseModalTo(rule);
    const editorSelector = `${responseModalBodySelector} ${ruleEditorInResponseModalSelector} ${algebraicExpressionEditorSelector}`;
    await this.page.locator(editorSelector).click();
    await this.typeInInputField(editorSelector, expression);
    await this.dismissMathKeyboardIfVisible();
  }

  /**
   * Updates a math-equation response rule and equation.
   */
  async updateMathEquationLearnerAnswerInResponseModal(
    rule: string,
    equation: string
  ): Promise<void> {
    await this.updateRuleInResponseModalTo(rule);
    const editorSelector = `${responseModalBodySelector} ${ruleEditorInResponseModalSelector} ${algebraicExpressionEditorSelector}`;
    await this.page.locator(editorSelector).click();
    await this.typeInInputField(editorSelector, equation);
    await this.dismissMathKeyboardIfVisible();
  }

  /**
   * Updates the answer in a Number With Units response rule.
   */
  async updateNumberWithUnitsLearnerAnswerInResponseModal(
    rule: string,
    answer: string
  ): Promise<void> {
    await this.updateRuleInResponseModalTo(rule);
    await this.typeInInputField(
      `${responseModalBodySelector} ${ruleEditorInResponseModalSelector} ${numberWithUnitsEditorSelector}`,
      answer
    );
  }

  /**
   * Updates the answer in a Ratio Expression response rule.
   */
  async updateRatioExpressionInputLearnerAnswerInResponseModal(
    rule: string,
    answers: string[]
  ): Promise<void> {
    await this.updateRuleInResponseModalTo(rule);
    const inputs = (await this.getResponseRuleEditor()).locator('input');
    if ((await inputs.count()) !== answers.length) {
      throw new Error(
        `Expected ${answers.length} ratio inputs, found ${await inputs.count()}.`
      );
    }
    for (const [index, answer] of answers.entries()) {
      await inputs.nth(index).fill(answer);
    }
  }

  /**
   * Adds an expression solution and its explanation.
   */
  private async addMathExpressionSolution(
    expression: string,
    explanation: string
  ): Promise<void> {
    await this.clickOnElementWithSelector(addSolutionButton);
    const editorSelector = `oppia-add-or-update-solution-modal ${algebraicExpressionEditorSelector}`;
    await this.page.locator(editorSelector).click();
    await this.typeInInputField(editorSelector, expression);
    await this.dismissMathKeyboardIfVisible();
    await this.clickOnElementWithSelector(submitAnswerButton);
    await this.addSolutionExplanationAndSave(explanation);
  }

  /**
   * Adds the solution for a numeric-expression interaction.
   */
  async addNumericInteractionSolutionToState(
    solution: string,
    explanation: string
  ): Promise<void> {
    await this.addMathExpressionSolution(solution, explanation);
  }

  /**
   * Adds the solution for an algebraic-expression interaction.
   */
  async addAlgebraicExpressionSolutionToState(
    solution: string,
    explanation: string
  ): Promise<void> {
    await this.addMathExpressionSolution(solution, explanation);
  }

  /**
   * Adds the solution for a math-equation interaction.
   */
  async addMathEquationSolutionToState(
    solution: string,
    explanation: string
  ): Promise<void> {
    await this.addMathExpressionSolution(solution, explanation);
  }

  /**
   * Adds values to a Set Input solution.
   */
  async addSetInputSolutionToState(
    setValues: string[],
    explanation: string
  ): Promise<void> {
    await this.clickOnElementWithSelector(addSolutionButton);
    const solutionModal = this.page.locator(
      'oppia-add-or-update-solution-modal'
    );
    const inputs = solutionModal.locator(textInputField);
    await expect(inputs).toHaveCount(1);
    for (const [index, value] of setValues.entries()) {
      await inputs.nth(index).fill(value);
      if (index < setValues.length - 1) {
        await solutionModal.locator(addResponseOptionButton).click();
        await expect(inputs).toHaveCount(index + 2);
      }
    }
    await solutionModal.locator(submitAnswerButton).click();
    await this.addSolutionExplanationAndSave(explanation);
  }

  /**
   * This function updates the answers in the response modal.
   * @param {INTERACTION_TYPES} interactionType - The type of the interaction.
   * @param {string} answer - The answer to set in the response modal.
   */
  async updateAnswersInResponseModal(
    interactionType: INTERACTION_TYPES,
    answer: string
  ): Promise<void> {
    switch (interactionType) {
      case INTERACTION_TYPES.NUMBER_INPUT:
        await this.waitForElementToStabilize(
          `${responseModalBodySelector} ${floatFormInput}`
        );
        await this.typeInInputField(
          `${responseModalBodySelector} ${floatFormInput}`,
          answer
        );
        break;
      case INTERACTION_TYPES.MULTIPLE_CHOICE:
        await this.expectElementToBeVisible(multipleChoiceResponseDropdown);
        await this.clickOnElementWithSelector(multipleChoiceResponseDropdown);
        await this.clickOnElementWithSelectorAndText(
          multipleChoiceResponseOption,
          answer
        );
        break;
      case INTERACTION_TYPES.TEXT_INPUT:
        await this.expectElementToBeVisible(responseModalBodySelector);
        await this.clickOnElementWithSelector(addResponseOptionButton);
        await this.expectElementToBeVisible(textInputInteractionOption);
        await this.typeInInputField(textInputInteractionOption, answer);
        break;
      case INTERACTION_TYPES.FRACTION_INPUT:
        await this.expectElementToBeVisible(intEditorField);
        await this.clearAllTextFrom(intEditorField);
        await this.typeInInputField(intEditorField, answer);
        break;
      // Add cases for other interaction types here
      // case 'otherInteractionType':
      //   await this.type(otherFormInput, answer);
      //   break;
      default:
        throw new Error(`Unsupported interaction type: ${interactionType}`);
    }
  }

  /**
   * Function to display the Oppia responses section.
   */
  async viewOppiaResponses(): Promise<void> {
    await this.expectElementToBeVisible(stateResponsesSelector);
    await this.clickOnElementWithSelector(stateResponsesSelector);
    await this.expectElementToBeVisible(oppiaFeebackEditorContainerSelector);
  }

  /**
   * Function to navigate to the history tab.
   */
  async navigateToHistoryTab(): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      await this.openMobileNavbarDropdown();
      await this.expectElementToBeVisible(mobileHistoryTabButton);
      await this.clickOnElementWithSelector(mobileHistoryTabButton);
    } else {
      await this.clickOnElementWithSelector(historyTabButton);
    }
    await this.expectElementToBeVisible(historyTabContentContainerSelector);
  }

  /**
   * Function to download a specific version of an Exploration.
   * Uses Playwright's download event to reliably capture the file,
   * regardless of the download directory configuration.
   * @param {number} explorationVersion - The version of the exploration to download.
   * @param {boolean} isExplorationPublished - Whether the exploration is published.
   */
  async downloadExploration(
    explorationVersion: number,
    isExplorationPublished: boolean,
    explorationTitle?: string
  ): Promise<void> {
    await this.expectElementToBeVisible(historyListContent);
    const historyItems = await this.page.$$(historyListContent);

    for (const historyItem of historyItems) {
      const versionNumberElement = await this.getElementInParent(
        historyTableIndex,
        historyItem
      );
      const versionText = await this.getTextContent(versionNumberElement);
      if (parseInt(versionText ?? '', 10) !== explorationVersion) {
        continue;
      }

      const dropdownButton = await this.getElementInParent(
        historyListOptions,
        historyItem
      );
      await this.clickOnElement(dropdownButton);

      const downloadButton = await this.getElementInParent(
        downloadExplorationButton,
        historyItem
      );

      // Use Playwright's download event to reliably capture the file.
      const downloadPromise = this.page.waitForEvent('download');
      await this.clickOnElement(downloadButton);
      const download = await downloadPromise;

      const suggestedFilename = download.suggestedFilename();
      const expectedPrefix = isExplorationPublished
        ? `oppia-${explorationTitle?.replace(/\s+/g, '')}-v`
        : 'oppia-unpublished_exploration-v';
      if (!suggestedFilename.startsWith(expectedPrefix)) {
        throw new Error(
          `Expected filename to start with "${expectedPrefix}" ` +
            `but got "${suggestedFilename}".`
        );
      }
      const downloadDir = testConstants.TEST_DOWNLOAD_DIR;

      if (!fs.existsSync(downloadDir)) {
        fs.mkdirSync(downloadDir, {recursive: true});
      }

      const savePath = path.join(downloadDir, suggestedFilename);
      await download.saveAs(savePath);

      // Close the dropdown to prevent it from blocking other elements.
      await this.page.keyboard.press('Escape');

      showMessage(`${suggestedFilename} file is successfully downloaded`);
      return;
    }

    throw new Error(`Version ${explorationVersion} not found in history list.`);
  }

  /**
   * Function to create and save a new untitled exploration containing
   * only the EndExploration interaction.
   */
  async createAndSaveAMinimalExploration(): Promise<void> {
    await this.navigateToCreatorDashboardPage();
    await this.navigateToExplorationEditorFromCreatorDashboard();
    await this.createMinimalExploration(
      'Exploration intro text',
      'End Exploration'
    );
    await this.saveExplorationDraft();
  }

  /**
   * Function to check the expected total number of plays.
   * @param {number} number - The expected total play count.
   */
  async expectTotalPlaysToBe(number: number): Promise<void> {
    await this.expectElementToBeVisible(totalPlaysCardSelector);
    const totalPlaysElements = await this.page.$$(
      `${totalPlaysCardSelector} .stat-value-with-rating, ` +
        `${totalPlaysCardSelector} .stat-value-without-rating`
    );
    let numberOfTotalPlays = 0;
    for (const el of totalPlaysElements) {
      const rect = await el.boundingBox();
      if (!rect || rect.width === 0 || rect.height === 0) {
        continue;
      }
      const text = await el.evaluate(
        element => (element as HTMLElement).innerText.trim() || '0'
      );
      numberOfTotalPlays = parseInt(text, 10) || 0;
      break;
    }
    if (numberOfTotalPlays !== number) {
      throw new Error(
        `Expected total plays count to be ${number}, but found ${numberOfTotalPlays}.`
      );
    }
  }

  /**
   * Function to check the expected number of open feedback entries.
   * @param {number} number - The expected count of open feedback entries.
   */
  async expectOpenFeedbacksToBe(number: number): Promise<void> {
    await this.expectElementToBeVisible(openFeedbackCardSelector);
    const numberOfOpenFeedbacks = await this.page.$eval(
      openFeedbackCardSelector,
      card => {
        const statValue = Array.from(
          (card as HTMLElement).querySelectorAll(
            '.stat-value-with-rating, .stat-value-without-rating'
          )
        ).find(element => {
          const htmlElement = element as HTMLElement;
          const style = window.getComputedStyle(htmlElement);
          const rect = htmlElement.getBoundingClientRect();
          return (
            style.display !== 'none' &&
            style.visibility !== 'hidden' &&
            rect.width > 0 &&
            rect.height > 0
          );
        }) as HTMLElement | undefined;
        return parseInt(statValue?.innerText.trim() || '0', 10);
      }
    );
    if (numberOfOpenFeedbacks !== number) {
      throw new Error(
        `Expected open feedback count to be ${number}, but found ${numberOfOpenFeedbacks}.`
      );
    }
  }

  /**
   * Function to check the number of subscribers in the creator dashboard.
   * @param {number} subscriberCount - The expected number of subscribers.
   */
  async expectNumberOfSubscribersToBe(subscriberCount: number): Promise<void> {
    await this.expectElementToBeAttachedInDOM(subscriberCountLabel);
    const currentSubscriberCount = await this.page.$eval(
      subscriberCountLabel,
      element => element.textContent?.trim() || '0'
    );
    if (parseInt(currentSubscriberCount, 10) === subscriberCount) {
      showMessage(`Number of subscribers is equal to ${subscriberCount}.`);
    } else {
      throw new Error(
        `Expected ${subscriberCount} subscribers, but found ${currentSubscriberCount}.`
      );
    }
  }

  /**
   * Function to check the expected total number of explorations.
   * @param {number} number - The expected count of total explorations.
   */
  async expectNumberOfExplorationsToBe(number: number): Promise<void> {
    await this.expectElementToBeVisible(explorationSummaryTileTitleSelector);
    const titlesOnPage = await this.page.$$eval(
      explorationSummaryTileTitleSelector,
      elements => elements.map(el => el.textContent?.trim() || '')
    );
    if (titlesOnPage.length !== number) {
      throw new Error(
        `Expected ${number} explorations, but found ${titlesOnPage.length} instead.`
      );
    }
  }

  /**
   * Checks the number of published explorations on the creator dashboard. Only
   * published explorations show a rating there.
   * @param {number} number - The expected number of published explorations.
   */
  async expectNumberOfPublishedExplorationsToBe(number: number): Promise<void> {
    await expect(
      this.page.locator(publishedExplorationRatingSelector)
    ).toHaveCount(number);
  }

  /**
   * Function to check the presence and expected number of occurrences
   * of an exploration.
   * @param {string} explorationName - The name of the exploration.
   * @param {number} numberOfOccurrence - The expected occurrence count.
   */
  async expectExplorationNameToAppearNTimes(
    explorationName: string,
    numberOfOccurrence: number = 1
  ): Promise<void> {
    await this.expectElementToBeVisible(explorationSummaryTileTitleSelector);
    const titlesOnPage = await this.page.$$eval(
      explorationSummaryTileTitleSelector,
      elements => elements.map(el => el.textContent?.trim() || '')
    );
    const count = titlesOnPage.filter(
      title => title === explorationName
    ).length;
    if (numberOfOccurrence === 1 && count !== numberOfOccurrence) {
      throw new Error(`Exploration "${explorationName}" not found.`);
    } else if (count !== numberOfOccurrence) {
      throw new Error(
        `Exploration "${explorationName}" found ${count} times, ` +
          `but expected ${numberOfOccurrence} times.`
      );
    }
  }

  /**
   * Function to verify the average rating and the number of users who
   * submitted ratings.
   * @param {number | string} expectedRating - The expected average rating.
   * @param {number} expectedUsers - The expected count of users who submitted
   *   ratings.
   */
  async expectAverageRatingAndUsersToBe(
    expectedRating: number | string,
    expectedUsers: number
  ): Promise<void> {
    await this.expectElementToBeVisible(averageRatingsCardSelector);
    const ratingElements = await this.page.$$(
      `${averageRatingsCardSelector} .stat-value-with-rating, ` +
        `${averageRatingsCardSelector} .stat-value-without-rating`
    );
    let ratingText = '';
    for (const element of ratingElements) {
      const rect = await element.boundingBox();
      if (!rect || rect.width === 0 || rect.height === 0) {
        continue;
      }
      ratingText = await element.evaluate(
        el => (el as HTMLElement).innerText.trim() || ''
      );
      break;
    }
    // Handle "N/A" case.
    if (expectedRating === 'N/A') {
      if (ratingText !== 'N/A') {
        throw new Error(
          `Expected average rating to be "N/A", but found "${ratingText}".`
        );
      }
    } else {
      const ratingValue = parseFloat(ratingText);
      if (ratingValue !== expectedRating) {
        throw new Error(
          `Expected average rating to be ${expectedRating}, ` +
            `but found ${ratingValue}.`
        );
      }
    }
    const totalUsersText = await this.page.$eval(
      usersCountInRatingSelector,
      el => (el as HTMLElement).innerText.trim() || ''
    );
    // Extract number from text (e.g., "by 3 users" → 3).
    const totalUsersMatch = totalUsersText.match(/\d+/);
    const totalUsers = totalUsersMatch ? parseInt(totalUsersMatch[0], 10) : 0;
    if (totalUsers !== expectedUsers) {
      throw new Error(
        `Expected ${expectedUsers} users to have submitted ratings, ` +
          `but found ${totalUsers} instead.`
      );
    }
  }

  /**
   * Expects the "Customize Interaction" modal to have closed. Call this
   * after clicking "Save Interaction" to confirm the modal disappears.
   * Uses commonModalTitleSelector which is already defined in this file.
   */
  async expectCustomizeInteractionModalToBeClosed(): Promise<void> {
    await this.page.waitForSelector(commonModalTitleSelector, {
      state: 'hidden',
      timeout: 10000,
    });
  }

  /**
   * Navigates to creator dashboard using profile dropdown.
   */
  async navigateToCreatorDashboardUsingProfileDropdown(): Promise<void> {
    await this.page.evaluate(() => window.scrollTo(0, 0));
    await this.expectElementToBeVisible(profileDropdown);
    await this.clickOnElementWithSelector(profileDropdown);

    await this.expectElementToBeVisible(creatorDashboardMenuLink);
    await this.clickOnElementWithSelector(creatorDashboardMenuLink);
    await this.expectElementToBeVisible(
      '.e2e-test-creator-dashboard-container'
    );
  }

  /**
   * Function to restart the preview after it has been completed.
   */
  async restartPreview(): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      // If the mobile navigation bar is expanded, it can overlap with the restart button,
      // making it unclickable. So, we check for its presence and collapse it.
      const element = await this.page.$(mobileNavbarOptions);
      if (element) {
        await this.clickOnElementWithSelector(mobileOptionsButtonSelector);
      }
    }
    await this.page.waitForSelector(previewRestartButton, {
      state: 'visible',
    });
    await this.clickOnElementWithSelector(previewRestartButton);

    await this.waitForNetworkIdle();
    await this.page.waitForSelector(previousCardButton, {
      state: 'hidden',
    });
  }

  /**
   * Checks if the interaction name is as expected.
   * @param name The name of the interaction.
   */
  async expectSelectedInteractionNameToBe(name: string): Promise<void> {
    await this.expectTextContentToBe(
      selectedInteractionNameSelector,
      `Interaction ( ${name} )`
    );
  }

  /**
   * Checks the empty creator dashboard message.
   *
   * @param {string} message - The expected empty dashboard message.
   */
  async expectCreatorDashboardMessageToBe(message: string): Promise<void> {
    await this.expectTextContentToBe(
      emptyCreatorDashboardMessageSelector,
      message
    );
  }

  /**
   * Expects the interaction preview element to be absent from the DOM.
   * Use this immediately after removeInteraction() to confirm the preview
   * has been cleared.
   */
  async expectInteractionPreviewToBeAbsent(): Promise<void> {
    const preview = await this.page.$(interactionPreviewSelector);
    expect(preview).toBeNull();
  }

  /**
   * Checks the order of exploration cards in the grid view.
   *
   * @param {string[]} titles - The expected exploration titles in order.
   */
  async expectExplorationsInGridInOrder(titles: string[]): Promise<void> {
    await this.expectElementToBeVisible(explorationDashboardCardSelector);
    await this.expectNumberOfElementsToBe(
      explorationDashboardCardSelector,
      titles.length
    );
    const cards = await this.page.$$(explorationDashboardCardSelector);
    for (let i = 0; i < titles.length; i++) {
      await this.expectTextContentToBe(
        explorationSummaryTileTitleSelector,
        titles[i],
        cards[i]
      );
    }
  }

  /**
   * Checks the statistics of an exploration card in grid view.
   *
   * @param {number} index - The index of the card to check.
   * @param {string} rating - The expected rating.
   * @param {string} feedback - The expected feedback count.
   * @param {string} views - The expected number of views.
   */
  async expectGridCardDetailsToBe(
    index: number,
    rating: string,
    feedback: string,
    views: string
  ): Promise<void> {
    const card = this.page.locator(explorationDashboardCardSelector).nth(index);
    await expect(card).toBeVisible();
    await expect(card.locator(gridRatingSelector)).toHaveText(rating);
    await expect(card.locator(gridFeedbackSelector)).toHaveText(feedback);
    await expect(card.locator(gridViewsSelector)).toHaveText(views);
  }

  /**
   * Switches the creator dashboard to list view.
   */
  async switchToListView(): Promise<void> {
    await this.clickOnElementWithSelector(listViewButtonSelector);
    await this.expectElementToBeVisible(explorationListSelector);
  }

  /**
   * Checks the order of exploration rows in list view.
   *
   * @param {string[]} titles - The expected exploration titles in order.
   */
  async expectExplorationsInListInOrder(titles: string[]): Promise<void> {
    await this.expectElementToBeVisible(explorationListItemSelector);
    await this.expectNumberOfElementsToBe(
      explorationListItemSelector,
      titles.length
    );
    const rows = await this.page.$$(explorationListItemSelector);
    for (let i = 0; i < titles.length; i++) {
      await this.expectTextContentToBe(listTitleSelector, titles[i], rows[i]);
    }
  }

  /**
   * Checks the statistics of an exploration row in list view.
   *
   * @param {number} index - The index of the row to check.
   * @param {string} rating - The expected rating.
   * @param {string} feedback - The expected feedback count.
   * @param {string} views - The expected views count.
   */
  async expectListDetailsToBe(
    index: number,
    rating: string,
    feedback: string,
    views: string
  ): Promise<void> {
    const row = this.page.locator(explorationListItemSelector).nth(index);
    await expect(row).toBeVisible();
    await expect(row.locator(listRatingSelector)).toHaveText(rating);
    await expect(row.locator(listFeedbackSelector)).toHaveText(feedback);
    await expect(row.locator(listViewsSelector)).toHaveText(views);
  }

  /**
   * Verifies that the exploration graph contains the specified card.
   * @param {string} cardName - The name of the card to check.
   */
  async expectExplorationGraphToContainCard(cardName: string): Promise<void> {
    const isMobile = this.isViewportAtMobileWidth();
    if (isMobile) {
      await this.openExplorationStateGraphInMobileView();
    }

    const scopedStateNodeGroupSelector = isMobile
      ? `${explorationStateGraphModalSelector} ${stateNodeGroupSelector}`
      : stateNodeGroupSelector;
    const scopedStateNodeSelector = isMobile
      ? `${explorationStateGraphModalSelector} ${stateNodeSelector}`
      : stateNodeSelector;
    await this.page.waitForSelector(scopedStateNodeGroupSelector);

    const truncatedCardName = this.truncateCardName(cardName);
    await this.page.waitForFunction(
      ({
        selector,
        fullName,
        truncatedName,
      }: {
        selector: string;
        fullName: string;
        truncatedName: string;
      }) => {
        const elements = document.querySelectorAll(selector);
        const cardValues = Array.from(elements).map(element =>
          element.textContent?.trim()
        );
        return (
          cardValues.includes(fullName) || cardValues.includes(truncatedName)
        );
      },
      {
        selector: scopedStateNodeSelector,
        fullName: cardName,
        truncatedName: truncatedCardName,
      },
      {timeout: 60000}
    );

    if (isMobile) {
      await this.clickOnElementWithSelector(closeModalButtonSelector);
      await this.expectElementToBeVisible(
        explorationStateGraphModalSelector,
        false
      );
    }
  }

  /**
   * Function to verify if the preview is on a particular card by checking the content of the card.
   * @param {string} _cardName - The name of the card to check.
   * @param {string} expectedCardContent - The expected text content of the card.
   * @param {boolean} matchCase - If false, asserts the content does NOT match.
   * @param {boolean} exactMatch - If true, requires exact equality; otherwise checks substring inclusion.
   */
  async expectPreviewCardContentToBe(
    _cardName: string,
    expectedCardContent: string,
    matchCase: boolean = true,
    exactMatch: boolean = true
  ): Promise<void> {
    const locator = this.page.locator(stateConversationContent);
    // Attached, not visible: an empty card is hidden but still a valid state.
    await locator.waitFor({state: 'attached', timeout: 15000});

    const normalize = (s: string): string => s.trim().replace(/\n+/g, '\n');
    const normalizedExpected = normalize(expectedCardContent);
    let lastText = '';
    try {
      await expect
        .poll(
          async () => {
            lastText = normalize(await locator.innerText());
            return exactMatch
              ? lastText === normalizedExpected
              : lastText.includes(normalizedExpected);
          },
          {timeout: 10000}
        )
        .toBe(matchCase);
    } catch {
      throw new Error(
        `Expected card text ${matchCase ? '' : 'NOT '}to be "${expectedCardContent}", ` +
          `but the preview showed "${lastText}".`
      );
    }
  }

  /**
   * Checks if the goal warning is visible.
   * @param {boolean} visible - Whether the goal warning should be visible or not.
   */
  async expectGoalWarningToBeVisible(visible: boolean = true): Promise<void> {
    await this.expectElementToBeVisible(goalWarningSelector, visible);
  }

  /**
   * Verifies that the outcome feedback is visible.
   */
  async expectOutcomeFeedbackToBe(expectedFeedback: string): Promise<void> {
    await this.page.waitForSelector(outcomeFeedbackSelector, {
      state: 'visible',
    });
    const feedbackText = await this.page.$eval(
      outcomeFeedbackSelector,
      element => element.textContent?.trim() || ''
    );

    // Remove "Oppia tells the learner..." prefix.
    const feedbackTextWithoutPrefix = feedbackText
      .replace('Oppia tells the learner...', '')
      .trim();

    // Strip icon glyphs (for example material-icon private-use characters)
    // that can appear before feedback text in mobile layouts.
    const normalizedFeedbackText = feedbackTextWithoutPrefix
      .replace(/[\uE000-\uF8FF]/g, '')
      .trim();

    expect(normalizedFeedbackText).toBe(expectedFeedback);
  }

  /**
   * Asserts that the multiple-choice options rendered in the preview tab
   * match the expected set exactly (order-independent, ignoring empty strings).
   * Uses multipleChoiceOptionSelector which is already defined in this file.
   * @param {string[]} expectedOptions - The expected set of multiple-choice options.
   */
  async expectPreviewMultipleChoiceOptionsToEqual(
    expectedOptions: string[]
  ): Promise<void> {
    const choices = await this.page.$$eval(
      multipleChoiceOptionSelector,
      elements => elements.map(el => el.textContent?.trim() || '')
    );
    const nonEmptyChoices = choices.filter(choice => choice);
    expect(nonEmptyChoices.length).toBe(expectedOptions.length);
    expect(nonEmptyChoices).toEqual(expect.arrayContaining(expectedOptions));
  }

  /**
   * Customizes the text input interaction.
   */
  async customizeTextInputInteraction(
    placeholderText?: string,
    heightInRows?: string,
    catchMisspellings?: boolean
  ): Promise<void> {
    const inputs = this.page.locator(
      `${customizeInteractionBodySelector} input`
    );
    await inputs.first().waitFor({state: 'visible'});
    if (placeholderText) {
      await inputs.nth(0).fill(placeholderText);
    }
    if (heightInRows) {
      await inputs.nth(1).fill(heightInRows);
    }
    if (catchMisspellings !== undefined) {
      if (catchMisspellings) {
        await inputs.nth(2).check();
      } else {
        await inputs.nth(2).uncheck();
      }
    }
    await this.clickOnElementWithSelector(saveInteractionButton);
    await this.expectElementToBeVisible(addInteractionModalSelector, false);
  }

  /**
   * Expects the save recommendation modal to be visible
   */
  async expectSaveRecommendationModalToBeVisible(): Promise<void> {
    await this.expectElementToBeVisible(saveRecommendationModalSelector, true);

    await this.expectModalTitleToBe('Save Changes');

    await this.expectTextContentToContain(
      '.e2e-test-modal-body',
      'It is recommended to save if the exploration has more than 50 changes.'
    );
  }

  /**
   * Removes the current interaction.
   */
  async removeInteraction(): Promise<void> {
    // We need to wait for element to stabalize explicitly, as it gets detached
    // this is not handled by waitForElementToStabalize in clickOnElementWithSelector.
    await this.waitForElementToStabilize(removeInteractionButttonSelector);
    await this.clickOnElementWithSelector(removeInteractionButttonSelector);
    await this.clickOnElementWithSelector(
      '.e2e-test-confirm-delete-interaction'
    );
    await this.expectElementToBeVisible(
      '.e2e-test-confirm-delete-interaction',
      false
    );
  }

  /**
   * Opens the exploration editor for the exploration with the given name from the creator dashboard.
   * @param {string} explorationName - The name of the exploration.
   */
  async openExplorationInExplorationEditor(
    explorationName: string
  ): Promise<void> {
    await this.expectElementToBeVisible(explorationSummaryTileTitleSelector);
    const title = await this.getTextContent(
      explorationSummaryTileTitleSelector
    );

    if (title === explorationName) {
      await this.clickOnElementWithSelector(explorationDashboardCardSelector);
    } else {
      throw new Error(`Exploration not found: ${explorationName}`);
    }

    await this.waitForNetworkIdle();
    await this.waitForPageToFullyLoad();

    await this.expectElementToBeVisible(
      explorationSummaryTileTitleSelector,
      false
    );
  }

  /**
   * Expects the card height limit warning to be visible
   */
  async expectCardHeightLimitWarningToBeVisible(): Promise<void> {
    await this.expectTextContentToContain(
      cardHeightLimitWarningSelector,
      'This card is quite long'
    );
  }

  /**
   * Verifies that the interaction preview card is visible.
   */
  async expectInteractionPreviewCardToBeVisible(): Promise<void> {
    const visible = await this.isElementVisible(interactionPreviewSelector);

    expect(visible).toBe(true);
  }

  /**
   * Expects the state name to match a specific value exactly.
   * @param {string} expectedStateName - The expected state name.
   */
  async expectStateNameToBe(expectedStateName: string): Promise<void> {
    await this.expectTextContentToBe(
      `${currentCardNameContainerSelector} strong`,
      expectedStateName
    );
  }

  /**
   * Updates the name of a state in the exploration editor.
   * @param {string} newStateName - The new name for the state.
   */
  async updateStateName(newStateName: string): Promise<void> {
    await this.expectElementToBeVisible(currentCardNameContainerSelector, true);
    await this.clickOnElementWithSelector(currentCardNameContainerSelector);

    await this.page.evaluate(selector => {
      const input = document.querySelector(selector) as HTMLInputElement;
      if (input) {
        input.value = '';
        input.focus();
      }
    }, stateNameInputSelector);

    await this.page.keyboard.type(newStateName);
    await this.clickOnElementWithSelector(stateNameSubmitButtonSelector);
    await this.waitForPageToFullyLoad();
    await this.expectTextContentToBe(
      `${currentCardNameContainerSelector} strong`,
      newStateName
    );
  }

  /**
   * Waits for the solution modal body to be visible and asserts that it
   * contains every string in expectedTexts.
   * Uses commonModalBodySelector which is already defined in this file.
   * @param {string[]} expectedTexts - The strings expected to appear in the solution modal body.
   */
  async expectSolutionModalToContain(expectedTexts: string[]): Promise<void> {
    await this.page.waitForSelector('ngb-modal-window.modal.show .modal-body', {
      state: 'visible',
    });
    const modalText = await this.page.$eval(
      'ngb-modal-window.modal.show .modal-body',
      el => el.textContent || ''
    );
    for (const text of expectedTexts) {
      expect(modalText).toContain(text);
    }
  }

  async expectSaveDraftButtonToBeDisabled(
    disabled: boolean = true
  ): Promise<void> {
    if (
      this.isViewportAtMobileWidth() &&
      !(await this.page.isVisible(mobileNavbarOptions))
    ) {
      await this.clickOnElementWithSelector(mobileOptionsButtonSelector);
    }
    const saveChangesButtonSelector = this.isViewportAtMobileWidth()
      ? mobileSaveChangesButtonSelector
      : saveChangesButton;
    await this.expectElementToBeVisible(saveChangesButtonSelector);

    await this.page.waitForFunction(
      ({selector, disabled}: {selector: string; disabled: boolean}) => {
        const element = document.querySelector(selector);
        return (element as HTMLButtonElement)?.disabled === disabled;
      },
      {selector: saveChangesButtonSelector, disabled}
    );
  }

  /**
   * Clicks on the save draft button in the save recommendation modal
   * * @param commitMessage - The commit message text to be saved.
   */
  async saveExplorationDraftFromSaveRecommendationModal(
    commitMessage: string = 'Testing Testing'
  ): Promise<void> {
    await this.expectSaveRecommendationModalToBeVisible();
    await this.clickOnElementWithSelector(
      saveRecommendationModalSaveButtonSelector
    );

    if (commitMessage) {
      await this.clickOnElementWithSelector(commitMessageSelector);
      await this.typeInInputField(commitMessageSelector, commitMessage);
    }

    await this.clickOnElementWithSelector(saveDraftButton);
    await this.expectElementToBeVisible(saveDraftButton, false);

    await this.expectElementToBeVisible(toastMessage, true);
    await this.expectElementToBeVisible(toastMessage, false);
    showMessage('Exploration is saved successfully.');
    await this.waitForPageToFullyLoad();
    await this.expectElementToBeVisible(saveRecommendationModalSelector, false);
  }

  /**
   * Checks if the self loop warning is visible.
   * @param {boolean} visible - Whether the self loop warning should be visible or not.
   */
  async expectSelfLoopWarningToBeVisible(
    visible: boolean = true
  ): Promise<void> {
    await this.expectElementToBeVisible(selfLoopWarningSelector, visible);
  }

  /**
   * Asserts that the preview is showing the end-exploration card:
   * waits for the active player skin to finish loading and render its
   * terminal card, then verifies no submit-answer button is present and the
   * restart button is visible.
   */
  async expectEndExplorationPreviewToBeVisible(): Promise<void> {
    const newSkinRoot = this.page.locator(
      '.new-conversation-skin-animate-cards-container'
    );
    const legacySkinRoot = this.page.locator(
      '.oppia-conversation-skin-animate-cards-container'
    );
    const activeSkinRoot = newSkinRoot.or(legacySkinRoot).first();
    await activeSkinRoot.waitFor({state: 'visible'});

    const terminalCard = (await newSkinRoot.isVisible())
      ? this.page.locator('oppia-new-ratings-and-recommendations')
      : this.page.locator('oppia-ratings-and-recommendations');
    await terminalCard.waitFor({state: 'visible'});

    const submitButton = await this.page.$(submitAnswerButton);
    expect(submitButton).toBeNull();
    await this.page.waitForSelector(previewRestartButton, {
      state: 'visible',
    });
  }

  /**
   * Verifies that the remove interaction button is visible.
   */
  async expectRemoveInteractionButtonToBeVisible(): Promise<void> {
    const visible = await this.isElementVisible(
      removeInteractionButttonSelector
    );

    expect(visible).toBe(true);
  }

  /**
   * Function to submit an text input answer.
   * @param {string} answer - The answer to submit.
   */
  async submitTextInputAnswer(answer: string): Promise<void> {
    await this.expectElementToBeVisible(textAreaInputSelector);

    await this.typeInInputField(textAreaInputSelector, answer);
    await this.expectElementValueToBe(textAreaInputSelector, answer);

    await this.clickOnElementWithSelector('.e2e-test-submit-answer-button');
  }

  /**
   * Clicks on interaction in exploration editor.
   */
  async clickOnTestExploration(): Promise<void> {
    await this.expectElementToBeVisible(interactionPreviewSelector);
    await this.clickOnElementWithSelector('.oppia-interaction-preview');
    await this.page.waitForFunction(
      ({selector, h1, h2}: {selector: string; h1: string; h2: string}) => {
        const element = document.querySelector(selector);
        return (
          Boolean(element) &&
          (element?.textContent?.includes(h1) ||
            element?.textContent?.includes(h2))
        );
      },
      {
        selector: commonModalTitleSelector,
        h1: 'Customize Interaction',
        h2: 'Add Response',
      }
    );
  }

  /**
   * Expect to be in the creator dashboard page.
   */
  async expectToBeInCreatorDashboard(): Promise<void> {
    await this.page.waitForSelector('.e2e-test-creator-dashboard-container', {
      state: 'visible',
    });
    await this.expectPageURLToContain(creatorDashboardPage);
  }

  /**
   * Waits until the next-card button is visible in the preview tab.
   * Use this before asserting preview card content when the card has a
   * Continue Button interaction.
   */
  async expectNextCardButtonToBeVisible(): Promise<void> {
    await this.page.waitForSelector(nextCardButtonSelector, {state: 'visible'});
  }

  async expectHintsToContain(expectedHint: string): Promise<void> {
    const hintSelector =
      '.e2e-test-current-hint-box .e2e-test-response-summary';
    await this.page.waitForSelector(hintSelector, {state: 'visible'});
    const hints = await this.page.$$eval(hintSelector, elements =>
      elements.map(el => el.textContent?.trim())
    );
    expect(hints.some(h => h && h.includes(expectedHint))).toBe(true);
  }

  async expectElementPlaceholderToBe(
    selector: string,
    placeholder: string
  ): Promise<void> {
    await this.page.waitForSelector(selector, {state: 'visible'});
    const actualPlaceholder = await this.page.$eval(
      selector,
      el =>
        el.getAttribute('placeholder') ||
        el.getAttribute('aria-placeholder') ||
        (el as HTMLInputElement).placeholder ||
        ''
    );
    expect(actualPlaceholder.trim()).toBe(placeholder);
  }

  async waitForSolutionButtonToBeVisible(wrongAnswer: string): Promise<void> {
    const viewSolutionSelector = '.e2e-test-view-solution';
    const hintSelector = '.e2e-test-view-hint';
    const gotItButtonSelector = '.e2e-test-learner-got-it-button';

    for (let i = 0; i < 5; i++) {
      const isSolutionVisible = await this.page
        .locator(viewSolutionSelector)
        .isVisible();
      if (isSolutionVisible) {
        return;
      }

      await this.typeInInputField(
        'textarea.e2e-test-description-box',
        wrongAnswer
      );
      await this.clickOnElementWithSelector(
        '.e2e-test-submit-answer-button:not([disabled])'
      );
      await this.page.waitForTimeout(500);

      try {
        const isHintVisible = await this.page.locator(hintSelector).isVisible();
        if (isHintVisible) {
          await this.clickOnElementWithSelector(hintSelector);
          await this.page.waitForSelector(gotItButtonSelector, {
            state: 'visible',
          });
          await this.clickOnElementWithSelector(gotItButtonSelector);
          await this.page.waitForSelector(gotItButtonSelector, {
            state: 'hidden',
          });
        }
      } catch (e) {
        // Ignore if hint modal interactions fail.
      }
    }
    await this.page
      .locator(viewSolutionSelector)
      .waitFor({state: 'visible', timeout: 60000});
  }

  async updatePreferredSiteLanguage(language: string): Promise<void> {
    await this.clickOnElementWithSelector('.e2e-test-site-language-selector');
    await this.clickOnElementWithSelectorAndText('.mat-option', language);
  }

  /**
   * Saves changes on the preferences page when no full-page reload is triggered.
   */
  async savePreferencesChanges(): Promise<void> {
    await this.waitForNetworkIdle();
    await this.expectElementToBeVisible('.e2e-test-save-changes-button');
    await this.clickOnElementWithSelector('.e2e-test-save-changes-button');
    await this.expectElementToBeVisible(
      'button.e2e-test-save-changes-button[disabled]'
    );
  }

  /**
   * Updates the exploration title in the settings tab.
   * @param {string} title - The new title of the exploration.
   */
  async updateTitleTo(title: string): Promise<void> {
    await this.expectElementToBeVisible(addTitleBar);
    await this.clearAllTextFrom(addTitleBar);
    await this.typeInInputField(addTitleBar, title);
    await this.page.keyboard.press('Tab');

    const newTitle = await this.page.$eval(addTitleBar, el =>
      (el as HTMLInputElement).value?.trim()
    );

    // Compare first 36 characters of title.
    if (newTitle !== title.slice(0, 36)) {
      throw new Error(
        `Failed to update title. Expected: ${title}, but got: ${newTitle}`
      );
    }

    showMessage(`Title has been updated to ${newTitle}`);
  }

  /**
   * Customizes the drag and drop sort interaction.
   * @param {string[]} options - The options to be added.
   */
  async customizeDragAndDropSortInteraction(options: string[]): Promise<void> {
    for (let i = 0; i < options.length - 1; i++) {
      await this.expectElementToBeVisible(addResponseOptionButton);
      await this.clickOnElementWithSelector(addResponseOptionButton);
    }

    const responseInputs = await this.page.$$(stateContentInputField);
    for (let i = 0; i < options.length; i++) {
      await responseInputs[i].click({clickCount: 3});
      await responseInputs[i].type(`${options[i]}`);
    }

    await this.clickOnElementWithSelector(saveInteractionButton);
    await this.expectElementToBeVisible(addInteractionModalSelector, false);
    showMessage(
      'Drag and Drop Sort interaction has been customized successfully.'
    );
  }

  /**
   * Customizes the item selection interaction.
   * @param {string[]} options - The options to be added.
   * @param {number} minimumNumberOfSelections - The minimum number of selections.
   * @param {number} maximumNumberOfSelections - The maximum number of selections.
   */
  async customizeItemSelectionInteraction(
    options: string[],
    minimumNumberOfSelections?: number,
    maximumNumberOfSelections?: number
  ): Promise<void> {
    await this.expectElementToBeVisible(customizeInteractionBodySelector);

    const inputSelector = `${customizeInteractionBodySelector} input`;
    await this.expectElementToBeVisible(inputSelector);
    const inputElements = await this.page.$$(inputSelector);

    // Update minimum and maximum number of selections.
    const selectionLimits = [
      minimumNumberOfSelections,
      maximumNumberOfSelections,
    ];
    for (let i = 0; i < selectionLimits.length; i++) {
      const limit = selectionLimits[i];
      if (!limit) {
        continue;
      }
      const inputElement = inputElements[i];
      await inputElement.click();
      await this.page.keyboard.press('Backspace');
      await inputElement.type(String(limit));
      await this.expectElementValueToBe(inputElement, String(limit));
    }

    // Add options.
    for (let i = 0; i < options.length - 1; i++) {
      await this.expectElementToBeVisible(addResponseOptionButton);
      await this.clickOnElementWithSelector(addResponseOptionButton);
    }

    const responseInputs = await this.page.$$(stateContentInputField);
    for (let i = 0; i < options.length; i++) {
      await responseInputs[i].type(`${options[i]}`);
    }

    await this.clickOnElementWithSelector(saveInteractionButton);
    await this.expectElementToBeVisible(addInteractionModalSelector, false);
    showMessage('Item Selection interaction has been customized successfully.');
  }

  /**
   * Returns the rule editor in the response modal.
   */
  async getRuleEditorModal(): Promise<ElementHandle<Element>> {
    const responseBox = await this.expectElementToBeVisible(
      responseModalBodySelector
    );
    const ruleEditor = await responseBox?.$(ruleEditorInResponseModalSelector);
    if (!ruleEditor) {
      throw new Error('Rule editor not found in the response modal.');
    }
    return ruleEditor;
  }

  /**
   * Updates the rule in the response modal.
   * @param {string} rule - The rule to update the response modal to.
   */
  async updateRuleInResponseModalTo(rule: string): Promise<void> {
    const responseBox = await this.expectElementToBeVisible(
      responseModalBodySelector
    );
    const selectInput = await responseBox?.$('mat-select');
    if (!selectInput) {
      throw new Error('Rule dropdown not found in the response modal.');
    }
    await this.clickOnElement(selectInput);

    await this.expectElementToBeVisible('mat-option');
    const ruleOptions = await this.page.$$('mat-option');
    for (const ruleOption of ruleOptions) {
      const optionText = await ruleOption.evaluate(el => el.textContent);
      if (optionText?.includes(rule)) {
        await ruleOption.click();
        break;
      }
    }

    await this.page.waitForFunction(
      ({element, value}: {element: Element; value: string}) =>
        element.textContent?.trim().includes(value),
      {element: selectInput, value: rule}
    );
  }

  /**
   * Updates rule and options in response modal for Drag and Drop Sort interaction.
   * @param {string} rule - Rule to update.
   * @param {number[]} optionsSelections - Positions to select for each item.
   */
  async updateDragAndDropSortLearnersAnswerInResponseModal(
    rule: string,
    optionsSelections: string[] | number[]
  ): Promise<void> {
    await this.updateRuleInResponseModalTo(rule);

    const ruleBox = await this.expectElementToBeVisible(
      ruleEditorInResponseModalSelector
    );
    if (!ruleBox) {
      throw new Error('Response modal is not visible.');
    }

    if (typeof optionsSelections[0] !== 'number') {
      throw new Error('Rule currently not supported');
    }

    const selectBoxes = await ruleBox.$$('select');
    if (selectBoxes.length !== optionsSelections.length) {
      throw new Error(
        `Expected ${optionsSelections.length} select boxes, but found ${selectBoxes.length}.`
      );
    }

    for (let i = 0; i < selectBoxes.length; i++) {
      await selectBoxes[i].selectOption(optionsSelections[i].toString());
    }
  }

  /**
   * Updates the answer in the response modal for a multiple choice rule.
   * @param {string} rule - The rule to update.
   * @param {string} answer - The answer to update.
   */
  async updateMultipleChoiceLearnersAnswerInResponseModal(
    rule: 'is equal to',
    answer: string
  ): Promise<void> {
    await this.updateRuleInResponseModalTo(rule);

    const ruleEditor = await this.getRuleEditorModal();
    const multipleChoiceDropdown = await this.getElementInParent(
      multipleChoiceResponseDropdown,
      ruleEditor
    );

    await this.clickOnElement(multipleChoiceDropdown);
    await this.selectMatOption(answer);

    // Check if the value has been updated.
    await this.expectTextContentToBe(multipleChoiceResponseDropdown, answer);
  }

  /**
   * Updates the item selection learner's answer in the response modal.
   * @param {string} rule - The rule to update.
   * @param {string[]} optionsSelections - The options to select.
   */
  async updateItemSelectionLearnersAnswerInResponseModal(
    rule:
      | 'is equal to'
      | 'is proper subset of'
      | 'contains at least one of'
      | 'omits atleast on of',
    optionsSelections: string[]
  ): Promise<void> {
    const responseBox = await this.expectElementToBeVisible(
      responseModalBodySelector
    );
    if (!responseBox) {
      throw new Error('Response modal is not visible.');
    }

    await this.updateRuleInResponseModalTo(rule);

    // Select given options.
    const options = await responseBox.$$('mat-checkbox');
    for (const option of options) {
      const optionText =
        (await option.evaluate(el => el.textContent?.trim())) ?? '';
      if (!optionsSelections.includes(optionText)) {
        continue;
      }
      const inputElementContainer = await option.$(
        '.mat-checkbox-inner-container'
      );
      const inputElement = await option.$('input');
      if (!inputElementContainer || !inputElement) {
        throw new Error(`Option ${optionText} not found.`);
      }
      await inputElementContainer.click();
      await this.page.waitForFunction(
        (element: HTMLInputElement) => element.checked,
        inputElement
      );
    }
  }

  /**
   * Function to add a multiple choice interaction to the exploration.
   * Any number of options can be added to the multiple choice interaction
   * using the options array.
   * @param {string[]} options - Array of multiple choice options.
   */
  async addMultipleChoiceInteraction(options: string[]): Promise<void> {
    await this.expectElementToBeVisible(addInteractionButton);
    await this.clickOnElementWithSelector(addInteractionButton);

    await this.expectModalTitleToBe('Choose Interaction');
    await this.expectElementToBeVisible(multipleChoiceInteractionButton);
    await this.clickOnElementWithSelector(multipleChoiceInteractionButton);

    await this.expectCustomizeInteractionTitleToBe(
      'Customize Interaction (Multiple Choice)'
    );

    for (let i = 0; i < options.length - 1; i++) {
      await this.expectElementToBeVisible(addResponseOptionButton);
      await this.clickOnElementWithSelector(addResponseOptionButton);
    }

    const responseInputs = this.page.locator(
      `.e2e-test-interaction-editor ${stateContentInputField}`
    );
    await expect(responseInputs).toHaveCount(options.length);
    for (let i = 0; i < options.length; i++) {
      const input = responseInputs.nth(i);
      await input.click();
      await input.pressSequentially(options[i]);
      await this.page.keyboard.press('Tab');
    }

    await this.expectElementToBeVisible(
      `${saveInteractionButton}:not([disabled])`
    );
    await this.clickOnElementWithSelector(saveInteractionButton);
    await this.expectElementToBeVisible(addInteractionModalSelector, false);
    showMessage('Multiple Choice interaction has been added successfully.');
  }

  /**
   * Adds a skill to the current state card in the exploration editor.
   * @param {string} skillName - Name of the skill to be linked to state.
   */
  async addSkillToState(skillName: string): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      const isAddSkillVisible = await this.page
        .locator(addSkillButton)
        .isVisible();
      if (!isAddSkillVisible) {
        await this.clickOnElementWithSelector(mobileToggleSkillCard);
      }
    }
    await this.clickOnElementWithSelector(addSkillButton);
    await this.expectElementToBeVisible(skillSelectModalSelector);
    await this.typeInInputField(skillNameInput, skillName);
    await this.clickOnElementWithSelector(skillSelectionItem);
    await this.clickOnElementWithSelector(confirmSkillButton);
    await this.expectElementToBeVisible(skillSelectModalSelector, false);
    await expect(this.page.locator('.skill-link')).toContainText(skillName);
    showMessage(`Skill "${skillName}" added to state successfully.`);
  }

  /**
   * Removes the attached skill from the current state card.
   */
  async removeSkillFromState(): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      const isDeleteSkillVisible = await this.page
        .locator(deleteSkillButton)
        .isVisible();
      if (!isDeleteSkillVisible) {
        await this.clickOnElementWithSelector(mobileToggleSkillCard);
      }
    }
    await this.clickOnElementWithSelector(deleteSkillButton);
    await this.expectElementToBeVisible(removeSkillModalHeaderSelector);
    await this.clickOnElementWithText('Delete skill');
    await this.expectElementToBeVisible(removeSkillModalHeaderSelector, false);
    showMessage('Skill removed from state successfully.');
  }

  /**
   * Verifies if a misconception is present on the page.
   * @param {string} misconceptionName - The name of the misconception to verify.
   * @param {boolean} isPresent - Whether the misconception is expected to be present.
   */
  async verifyMisconceptionPresentForState(
    misconceptionName: string,
    isPresent: boolean
  ): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      const isResponseVisible = await this.page
        .locator(responseGroupDiv)
        .first()
        .isVisible();
      if (!isResponseVisible) {
        await this.clickOnElementWithSelector(toggleResponseTab);
      }
    }

    const misconceptionLocator = this.page.locator(misconceptionDiv);
    if (isPresent) {
      await expect(
        misconceptionLocator.filter({hasText: misconceptionName}).first()
      ).toBeVisible({timeout: 10000});
      showMessage(`Verified misconception "${misconceptionName}" is present.`);
    } else {
      await expect(
        misconceptionLocator.filter({hasText: misconceptionName})
      ).toHaveCount(0);
      showMessage(`Verified misconception "${misconceptionName}" is absent.`);
    }
  }

  /**
   * Toggles the applicability status of an optional misconception.
   * @param {string} misconceptionName - The name of the misconception to be toggled.
   */
  async toggleMisconceptionApplicableStatus(
    misconceptionName: string
  ): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      const isResponseVisible = await this.page
        .locator(responseGroupDiv)
        .first()
        .isVisible();
      if (!isResponseVisible) {
        await this.clickOnElementWithSelector(toggleResponseTab);
      }
    }

    const optionalItem = this.page
      .locator(optionalMisconceptionDiv)
      .filter({hasText: misconceptionName})
      .first();
    await expect(optionalItem).toBeVisible();

    const optionsBtn = optionalItem.locator(optionalMisconceptionOptionsButton);
    await optionsBtn.click();

    const toggleBtn = optionalItem.locator(misconceptionApplicableToggle);
    await expect(toggleBtn).toBeVisible();
    await toggleBtn.click();
    showMessage(`Toggled applicable status for "${misconceptionName}".`);
  }

  /**
   * Verifies whether a given optional misconception is applicable or not.
   * @param {string} misconceptionName - The name of the misconception to be verified.
   * @param {boolean} isApplicable - The expected applicability status of the misconception.
   */
  async verifyOptionalMisconceptionApplicableStatus(
    misconceptionName: string,
    isApplicable: boolean
  ): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      const isResponseVisible = await this.page
        .locator(responseGroupDiv)
        .first()
        .isVisible();
      if (!isResponseVisible) {
        await this.clickOnElementWithSelector(toggleResponseTab);
      }
    }

    const optionalItem = this.page
      .locator(optionalMisconceptionDiv)
      .filter({hasText: misconceptionName})
      .first();
    await expect(optionalItem).toBeVisible();

    if (!isApplicable) {
      await expect(optionalItem).toHaveClass(
        /optional-misconception-list-no-action/
      );
    } else {
      await expect(optionalItem).not.toHaveClass(
        /optional-misconception-list-no-action/
      );
    }
    showMessage(
      `Verified misconception "${misconceptionName}" is ${isApplicable ? '' : 'not '}applicable.`
    );
  }

  /**
   * Tags an answer group with a misconception in the exploration editor.
   * @param {number} responseIndex - Index of the response tab.
   * @param {string} misconceptionName - Name of the misconception to tag.
   * @param {boolean} isOptional - Whether the misconception is optional.
   */
  async tagAnswerGroupWithMisconception(
    responseIndex: number,
    misconceptionName: string,
    isOptional: boolean
  ): Promise<void> {
    const expectedTitle = !isOptional
      ? misconceptionName
      : `(Optional) ${misconceptionName}`;

    if (this.isViewportAtMobileWidth()) {
      const isResponseVisible = await this.page
        .locator(responseGroupDiv)
        .first()
        .isVisible();
      if (!isResponseVisible) {
        await this.clickOnElementWithSelector(toggleResponseTab);
      }
    }

    const responseTabs = this.page.locator(responseGroupDiv);
    await expect(responseTabs.first()).toBeVisible();
    const responseTab = responseTabs.nth(responseIndex);
    const classes = await responseTab.getAttribute('class');
    if (!classes?.includes(activeTabClass)) {
      await responseTab.click();
    }

    await this.clickOnElementWithText('Tag with misconception');

    const misconceptionTitles = this.page.locator(misconceptionTitle);
    await expect(misconceptionTitles.first()).toBeVisible();
    const count = await misconceptionTitles.count();
    let clicked = false;
    for (let i = 0; i < count; i++) {
      const title = (await misconceptionTitles.nth(i).textContent())?.trim();
      if (title === expectedTitle) {
        await misconceptionTitles.nth(i).click();
        clicked = true;
        break;
      }
    }
    if (!clicked) {
      throw new Error(
        `Misconception with title "${expectedTitle}" not found to tag.`
      );
    }

    await this.clickOnElementWithText('Done');

    const leaveAsIsBtn = this.page.locator(leaveTranslationsAsIsButton);
    try {
      await leaveAsIsBtn.waitFor({state: 'visible', timeout: 5000});
      await leaveAsIsBtn.click();
      await leaveAsIsBtn.waitFor({state: 'hidden'});
    } catch {
      // Modal didn't appear.
    }
    showMessage(
      `Tagged response group ${responseIndex} with misconception "${misconceptionName}".`
    );
  }

  /**
   * Replace a tagged misconception for a response group with a new one.
   * @param {number} responseIndex - Index of the response group.
   * @param {string} misconceptionName - Name of the new misconception.
   * @param {boolean} isOptional - Whether the new misconception is optional.
   */
  async changeTaggedAnswerGroupMisconception(
    responseIndex: number,
    misconceptionName: string,
    isOptional: boolean
  ): Promise<void> {
    const expectedTitle = !isOptional
      ? misconceptionName
      : `(Optional) ${misconceptionName}`;

    if (this.isViewportAtMobileWidth()) {
      const isResponseVisible = await this.page
        .locator(responseGroupDiv)
        .first()
        .isVisible();
      if (!isResponseVisible) {
        await this.clickOnElementWithSelector(toggleResponseTab);
      }
    }

    const responseTabs = this.page.locator(responseGroupDiv);
    await expect(responseTabs.first()).toBeVisible();
    await responseTabs.nth(responseIndex).click();

    await this.clickOnElementWithSelector(misconceptionEditorTab);

    const misconceptionTitles = this.page.locator(misconceptionTitle);
    await expect(misconceptionTitles.first()).toBeVisible();
    const count = await misconceptionTitles.count();
    let clicked = false;
    for (let i = 0; i < count; i++) {
      const title = (await misconceptionTitles.nth(i).textContent())?.trim();
      if (title === expectedTitle) {
        await misconceptionTitles.nth(i).click();
        clicked = true;
        break;
      }
    }
    if (!clicked) {
      throw new Error(
        `Misconception with title "${expectedTitle}" not found to change.`
      );
    }

    await this.clickOnElementWithText('Save Misconception');

    const leaveAsIsBtn = this.page.locator(leaveTranslationsAsIsButton);
    try {
      await leaveAsIsBtn.waitFor({state: 'visible', timeout: 5000});
      await leaveAsIsBtn.click();
      await leaveAsIsBtn.waitFor({state: 'hidden'});
    } catch {
      // Modal didn't appear.
    }
    showMessage(
      `Changed tagged misconception on response group ${responseIndex} to "${misconceptionName}".`
    );
  }

  /**
   * Drags an item from the start coordinates and drops it at the end
   * coordinates.
   * @param {number} startX - The starting x coordinate of the item.
   * @param {number} startY - The starting y coordinate of the item.
   * @param {number} endX - The ending x coordinate of the item.
   * @param {number} endY - The ending y coordinate of the item.
   */
  async dragAndDropItem(
    startX: number,
    startY: number,
    endX: number,
    endY: number
  ): Promise<void> {
    await this.page.mouse.move(startX, startY);
    await this.page.waitForTimeout(1000);
    await this.page.mouse.down();
    await this.page.waitForTimeout(1000);
    await this.page.mouse.move(endX, endY, {steps: 10});
    await this.page.waitForTimeout(1000);
    await this.page.mouse.up();
    await this.page.waitForTimeout(1000);
  }

  /**
   * Function to add a drag and drop sort solution.
   * @param {string[]} sortedOptions - The options in the sorted order.
   * @param {string} explanation - The explanation of the solution.
   */
  async addDragAndDropSortSolution(
    sortedOptions: string[],
    explanation: string
  ): Promise<void> {
    await this.clickOnElementWithSelector(addSolutionButton);

    await this.expectElementToBeVisible(dragAndDropItemSelector);
    const solutionModal = await this.expectElementToBeVisible(
      solutionModalSelector
    );
    if (!solutionModal) {
      throw new Error('Solution modal not found.');
    }

    for (let i = 0; i < sortedOptions.length - 1; i++) {
      const option = sortedOptions[i];

      const optionElements = await solutionModal.$$(dragAndDropItemSelector);
      const destinationElement = optionElements[i];

      let sourceElement: ElementHandle<Element> | null = null;
      for (let j = i; j < optionElements.length; j++) {
        const optionText = await optionElements[j].evaluate(el =>
          el.textContent?.trim()
        );
        if (optionText === option) {
          sourceElement = optionElements[j];
          break;
        }
      }

      if (!sourceElement) {
        throw new Error(`Option "${option}" not found.`);
      }

      if (sourceElement === destinationElement) {
        continue;
      }

      // Ensure that elements have stopped animating before we start dragging.
      await this.waitForElementToStabilize(sourceElement);
      await this.waitForElementToStabilize(destinationElement);

      const sourceBox = await sourceElement.boundingBox();
      const destBox = await destinationElement.boundingBox();

      if (!sourceBox || !destBox) {
        throw new Error(
          'Could not get bounding box for drag-and-drop operation.'
        );
      }

      await this.dragAndDropItem(
        sourceBox.x + sourceBox.width / 2,
        sourceBox.y + sourceBox.height / 2,
        destBox.x + destBox.width / 2,
        destBox.y + destBox.height / 2
      );
    }

    await this.clickOnElementWithSelector(submitAnswerButton);
    await this.addSolutionExplanationAndSave(explanation);
  }

  /**
   * Verifies that the expected solution is in the current solutions.
   * @param {string} expectedSolution - The expected solution.
   */
  async expectSolutionsToContain(expectedSolution: string): Promise<void> {
    await this.expectElementToBeVisible(currentSolutionSummarySelector);

    const solutions = await this.page.$$eval(
      currentSolutionSummarySelector,
      elements => elements.map(el => el.textContent?.trim())
    );

    if (!solutions.includes(expectedSolution)) {
      throw new Error(
        `Expected solutions to contain "${expectedSolution}", but found: ${JSON.stringify(solutions)}.`
      );
    }
    showMessage(`Solutions contain "${expectedSolution}".`);
  }

  /**
   * Fetches the exploration ID from the current URL of the exploration editor page.
   * The exploration ID is the string after '/create/' in the URL.
   */
  async getExplorationId(): Promise<string> {
    const url = this.page.url();
    const match = url.match(/\/create\/(.*?)(\/|#|$)/);
    if (!match) {
      throw new Error(
        'Exploration ID not found in the URL. ' +
          `Ensure you are on the exploration editor page. Found URL: ${url}`
      );
    }
    return match[1];
  }

  /**
   * Opens the roles form in the Settings tab.
   */
  async openRolesForm(): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      await this.expandSettingsTabSection('Roles');
    }
    await this.expectElementToBeVisible(rolesHeaderSelector);
    await this.expectElementToBeVisible(editRolesButtonContainer);
    await this.clickOnElementWithSelector(editRoleButton);

    const isFormOpen = await this.page
      .waitForSelector(addUsernameInputBox, {state: 'visible', timeout: 5000})
      .then(() => true)
      .catch(() => false);

    if (!isFormOpen) {
      await this.page.locator(editRoleButton).click({force: true});
      await this.expectElementToBeVisible(addUsernameInputBox);
    }
    showMessage('Roles form is opened successfully.');
  }

  /**
   * Assigns a role of manager to a user after the roles form is open.
   * @param {string} username - The username of the user to assign the manager role to.
   */
  async assignUserToManagerRoleAfterFormOpen(username: string): Promise<void> {
    await this.expectElementToBeVisible(addUsernameInputBox);
    await this.clickOnElementWithSelector(addUsernameInputBox);
    await this.typeInInputField(addUsernameInputBox, username);
    await this.clickOnElementWithSelector(addRoleDropdown);
    await this.selectMatOption('Manager (can edit permissions)');
    await this.waitForElementToStabilize(saveRoleButton);
    const rightsResponsePromise = this.page.waitForResponse(
      response =>
        response.url().includes('/createhandler/rights/') &&
        response.status() === 200,
      {timeout: 60000}
    );
    await this.clickOnElementWithSelector(saveRoleButton);
    await rightsResponsePromise;
    await this.expectElementToBeVisible(saveRoleButton, false);
    await this.waitForPageToFullyLoad();
    showMessage(
      `${username} has been added as manager role (after form open).`
    );
  }

  /**
   * Enters a username in the roles form and blurs the input field to trigger validation.
   * @param {string} username - The username to enter.
   */
  async enterUsernameAndBlurInRolesForm(username: string): Promise<void> {
    await this.expectElementToBeVisible(addUsernameInputBox);
    await this.clickOnElementWithSelector(addUsernameInputBox);
    await this.typeInInputField(addUsernameInputBox, username);
    await this.page.keyboard.press('Tab');
  }

  /**
   * Checks if the Save role button is enabled or disabled.
   * @param {boolean} disabled - Whether the button should be disabled.
   */
  async expectSaveRoleButtonToBeDisabled(
    disabled: boolean = true
  ): Promise<void> {
    await this.expectElementToBeVisible(saveRoleButton);
    await this.page.waitForFunction(
      ({selector, expectedDisabled}) => {
        const element = document.querySelector(selector);
        return (element as HTMLButtonElement)?.disabled === expectedDisabled;
      },
      {selector: saveRoleButton, expectedDisabled: disabled}
    );
  }

  /**
   * Verifies that the warning message in the roles form matches the expected text.
   * @param {string} expectedMessage - The expected error/warning text.
   */
  async expectRolesWarningMessageToBe(expectedMessage: string): Promise<void> {
    await this.expectElementToBeVisible(rolesWarningMessageSelector);
    await this.expectTextContentToBe(
      rolesWarningMessageSelector,
      expectedMessage
    );
  }

  /**
   * Closes the roles form by clicking the Cancel button.
   */
  async closeRolesForm(): Promise<void> {
    await this.clickOnElementWithText('Cancel');
    await this.expectElementToBeVisible(saveRoleButton, false);
  }

  /**
   * Verifies that the specified user is listed as a manager of the exploration.
   * @param {string} username - The expected manager username.
   * @param {number} timeout - The maximum time to wait for the element in milliseconds.
   */
  async expectUserToBeExplorationManager(
    username: string,
    timeout: number = 60000
  ): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      await this.expandSettingsTabSection('Roles');
    }
    await this.expectElementToBeVisible(rolesContentSelector);
    await this.expectElementToBeVisible(
      `${ownersListSelector}:has-text("${username}")`,
      true,
      this.page,
      timeout
    );
    showMessage(`User ${username} is listed as a manager of this exploration.`);
  }

  /**
   * Verifies that the exploration is community-owned in the Settings tab.
   * @param {string} expectedCommunityOwnedMessage - The expected text.
   */
  async expectExplorationToBeCommunityOwned(
    expectedCommunityOwnedMessage: string
  ): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      await this.expandSettingsTabSection('Permissions');
    }
    await this.expectElementToBeVisible(communityOwnedMessageSelector);
    const text = await this.page
      .locator(communityOwnedMessageSelector)
      .innerText();
    const cleanActual = text.replace(/\s+/g, ' ').trim();
    const cleanExpected = expectedCommunityOwnedMessage
      .replace(/\s+/g, ' ')
      .trim();
    if (!cleanActual.includes(cleanExpected)) {
      throw new Error(
        `Expected community-owned message to contain "${expectedCommunityOwnedMessage}", but got: "${text}"`
      );
    }
    showMessage('Exploration is verified to be community-owned.');
  }

  /**
   * Discards the current changes in the exploration editor.
   */
  async discardCurrentChanges(): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      await this.expectElementToBeVisible(mobileChangesDropdownSelector);
      await this.clickOnElementWithSelector(mobileChangesDropdownSelector);
      await this.expectElementToBeVisible(mobileDiscardButtonSelector);
      await this.clickOnElementWithSelector(mobileDiscardButtonSelector);
    } else {
      await this.expectElementToBeVisible(discardDraftDropdownSelector);
      await this.clickOnElementWithSelector(discardDraftDropdownSelector);
      await this.expectElementToBeVisible(desktopDiscardDraftButton);
      await this.clickOnElementWithSelector(desktopDiscardDraftButton);
    }
    await this.expectElementToBeVisible(confirmDiscardButton);
    await Promise.all([
      this.page.waitForNavigation({waitUntil: 'networkidle'}),
      this.clickOnElementWithSelector(confirmDiscardButton),
    ]);
    await this.waitForPageToFullyLoad();
    await this.expectElementToBeVisible(confirmDiscardButton, false);
  }

  /**
   * Truncates a card name the same way the frontend graph visualization does.
   * Matches the behavior of TruncatePipe with MAX_NODE_LABEL_LENGTH.
   * @param {string} cardName - The card name to potentially truncate.
   * @returns {string} The truncated card name if it exceeds MAX_NODE_LABEL_LENGTH, otherwise the original name.
   */
  private truncateCardName(cardName: string): string {
    if (!cardName || cardName.length <= MAX_NODE_LABEL_LENGTH) {
      return cardName;
    }
    const suffix = '...';
    return (
      cardName.substring(0, MAX_NODE_LABEL_LENGTH - suffix.length) + suffix
    );
  }

  /**
   * Verifies that the exploration graph does not contain the specified card.
   * @param {string} cardName - The name of the card to check.
   */
  async expectExplorationGraphToNotContainCard(
    cardName: string
  ): Promise<void> {
    const isMobile = this.isViewportAtMobileWidth();
    if (isMobile) {
      await this.openExplorationStateGraphInMobileView();
    }

    const labelSelector = isMobile
      ? `${explorationStateGraphModalSelector} ${stateNodeSelector}`
      : stateNodeSelector;

    await this.page.waitForFunction(
      ({selector, value}: {selector: string; value: string}) => {
        return !Array.from(document.querySelectorAll(selector)).some(
          el => el.textContent?.trim() === value
        );
      },
      {selector: labelSelector, value: cardName},
      {timeout: 60000}
    );

    if (isMobile) {
      await this.clickOnElementWithSelector(closeModalButtonSelector);
      await this.expectElementToBeVisible(
        explorationStateGraphModalSelector,
        false
      );
    }
  }

  /**
   * Navigates to the Preview tab in exploration editor.
   */
  async navigateToPreviewTab(): Promise<void> {
    await this.navigateToExplorationEditorPreviewTab();
  }

  /**
   * Clicks on an element inside a graph node for the given state.
   * @param {string} stateName - The state name in the graph node.
   * @param {string} selectorToClick - The selector within the node to click.
   * @returns {Promise<boolean>} Whether the click was dispatched.
   */
  async clickOnGraphNodeElement(
    stateName: string,
    selectorToClick: string
  ): Promise<boolean> {
    const isMobile = this.isViewportAtMobileWidth();
    const effectiveNodeSelector = isMobile
      ? `${explorationStateGraphModalSelector} ${explorationGraphNodeSelector}`
      : explorationGraphNodeSelector;

    await this.page.waitForFunction(
      ({nodeSelector}: {nodeSelector: string}) =>
        document.querySelectorAll(nodeSelector).length > 0,
      {nodeSelector: effectiveNodeSelector},
      {timeout: 60000}
    );
    return await this.page.evaluate(
      ({
        name,
        selector,
        nodeSelector,
      }: {
        name: string;
        selector: string;
        nodeSelector: string;
      }) => {
        const nodes = Array.from(document.querySelectorAll(nodeSelector));
        const targetNode = nodes.find(node => {
          const title = node.querySelector('title')?.textContent || '';
          const normalizedTitle = title.replace(/\s+/g, ' ').trim();
          const normalizedName = name.replace(/\s+/g, ' ').trim();
          return normalizedTitle.includes(normalizedName);
        });

        if (!targetNode) {
          return false;
        }

        const element = targetNode.querySelector(
          selector
        ) as HTMLElement | null;

        if (!element) {
          return false;
        }

        element.scrollIntoView({block: 'center', inline: 'center'});
        element.dispatchEvent(
          new MouseEvent('click', {
            bubbles: true,
            cancelable: true,
            view: window,
          })
        );
        return true;
      },
      {
        name: stateName,
        selector: selectorToClick,
        nodeSelector: effectiveNodeSelector,
      }
    );
  }

  /**
   * Deletes a state/card from the exploration.
   * @param {string} stateName - The name of the state to delete.
   */
  async deleteState(stateName: string): Promise<void> {
    await this.expectExplorationGraphToContainCard(stateName);
    const isMobile = this.isViewportAtMobileWidth();

    if (isMobile) {
      await this.openExplorationStateGraphInMobileView();
      await this.expectElementToBeVisible(explorationStateGraphModalSelector);
    } else {
      await this.navigateToCard(stateName);
      await this.expectElementToBeVisible(explorationGraphSelector);
    }

    const deleteClicked = await this.clickOnGraphNodeElement(
      stateName,
      explorationGraphNodeDeleteButtonSelector
    );

    if (!deleteClicked) {
      throw new Error(
        `Delete button not found in graph for card: ${stateName}`
      );
    }

    await this.expectElementToBeVisible(confirmDeleteStateButtonSelector);
    await this.clickOnElementWithSelector(confirmDeleteStateButtonSelector);

    const labelSelector = isMobile
      ? `${explorationStateGraphModalSelector} ${stateNodeSelector}`
      : stateNodeSelector;

    await this.page.waitForFunction(
      ({selector, name}: {selector: string; name: string}) => {
        return !Array.from(document.querySelectorAll(selector)).some(
          el => el.textContent?.trim() === name
        );
      },
      {selector: labelSelector, name: stateName},
      {timeout: 60000}
    );

    if (isMobile) {
      const closeBtn = await this.page.$(closeModalButtonSelector);
      if (closeBtn) {
        await this.clickOnElementWithSelector(closeModalButtonSelector);
      }
      await this.expectElementToBeVisible(
        explorationStateGraphModalSelector,
        false
      );
    }
  }

  /**
   * Verifies that the current card content matches the expected text.
   */
  async expectCardContentToBe(expectedContent: string): Promise<void> {
    await this.expectTextContentToBe(cardContentSelector, expectedContent);
  }

  /**
   * Verifies the currently selected destination for the active outcome.
   */
  async expectCurrentOutcomeDestinationToBe(
    expectedDestination: string
  ): Promise<void> {
    if (expectedDestination === '(try again)') {
      const isCurrentDestinationSummaryVisible = await this.isElementVisible(
        currentOutcomeDestinationSelector,
        true,
        3000
      );

      if (isCurrentDestinationSummaryVisible) {
        const currentDestination = await this.page.$eval(
          currentOutcomeDestinationSelector,
          el => el.textContent?.trim() || ''
        );
        if (currentDestination !== '') {
          expect(currentDestination).toBe('(try again)');
          return;
        }
      }

      // Self-loop destinations sometimes render without current-outcome text.
      // In that case, verify by opening the destination editor and checking
      // that the selected destination is the current card.
      await this.clickOnElementWithSelector(openOutcomeDestButton);
      await this.page.waitForSelector(destinationCardSelector, {
        state: 'visible',
      });

      try {
        const selectedDestinationText = await this.page.$eval(
          `${destinationCardSelector} option:checked`,
          option =>
            (option.textContent || '')
              .replace(/[\uE000-\uF8FF]/g, '')
              .replace(/\s+/g, ' ')
              .trim()
        );
        const currentCardName = await this.page.$eval(
          currentCardNameContainerSelector,
          el =>
            (el.textContent || '')
              .replace(/[\uE000-\uF8FF]/g, '')
              .replace(/\s+/g, ' ')
              .trim()
        );

        expect(selectedDestinationText).not.toBe('');
        const isSelfLoopDestination =
          selectedDestinationText === '(try again)' ||
          (currentCardName !== '' &&
            selectedDestinationText === currentCardName);
        expect(isSelfLoopDestination).toBe(true);
      } finally {
        const cancelDestinationButton = await this.page.$(
          '.e2e-test-cancel-outcome-dest'
        );
        if (cancelDestinationButton) {
          await this.clickOnElementWithSelector(
            '.e2e-test-cancel-outcome-dest'
          );
        }
      }
      return;
    }

    await this.expectTextContentToBe(
      currentOutcomeDestinationSelector,
      expectedDestination
    );
  }

  /**
   * Searches for a user in the history tab.
   * @param {string} username - The username to filter by.
   */
  async searchUserInHistoryTab(username: string): Promise<void> {
    await this.expectElementToBeVisible(historyUserFilterSelector);
    const filterInput = this.page.locator(historyUserFilterSelector);
    await filterInput.fill(username);
    await filterInput.press('Enter');
    // Angular applies the user filter on change events after programmatic fill.
    await filterInput.dispatchEvent('change');
  }

  /**
   * Verifies that the number of visible history items matches expectations.
   * @param {number} numberOfItems - The expected number of history items.
   */
  async expectNumberOfHistoryItemsToBe(numberOfItems: number): Promise<void> {
    await expect(this.page.locator(historyListContent)).toHaveCount(
      numberOfItems
    );
  }

  /**
   * Changes the pagination size in the history tab.
   * @param {number} numberOfPages - The page size option to select.
   */
  async changePaginationInHistoryTabTo(numberOfPages: number): Promise<void> {
    const selector = this.isViewportAtMobileWidth()
      ? historyPaginationMobileSelector
      : historyPaginationDesktopSelector;
    await this.expectElementToBeVisible(selector);
    await this.clickOnElementWithSelector(selector);
    await this.selectMatOption(numberOfPages.toString(), true);
    await expect(this.page.locator(selector)).toContainText(
      numberOfPages.toString()
    );
  }

  /**
   * Compares two exploration versions in the history tab.
   * @param {string} version1 - The first version number.
   * @param {string} version2 - The second version number.
   */
  async compareExplorationVersionsInHistoryTab(
    version1: string,
    version2: string
  ): Promise<void> {
    await this.expectElementToBeVisible(versionComparisonSelect);
    const versionSelects = this.page.locator(versionComparisonSelect);

    await versionSelects.nth(0).click();
    await this.selectMatOption(version1, true);

    await versionSelects.nth(1).click();
    await this.selectMatOption(version2, true);

    await expect(versionSelects.nth(0)).toContainText(version1);
    await expect(versionSelects.nth(1)).toContainText(version2);
  }

  /**
   * Expects the version comparison graph differences to be visible or hidden.
   * @param {boolean} visible - Whether the graph differences should be visible.
   */
  async expectGraphDifferencesToBeVisible(
    visible: boolean = true
  ): Promise<void> {
    await this.expectElementToBeVisible(graphDifferencesSelector, visible);
  }

  /**
   * Resets the graph differences in the history tab.
   */
  async resetGraphDifferenceInHistoryTab(): Promise<void> {
    await this.clickOnElementWithSelector(resetGraphButton);
    await this.expectGraphDifferencesToBeVisible(false);
  }

  /**
   * Verifies that the exploration history commit date matches the expected format.
   */
  async expectExplorationHistoryDateHasProperFormat(): Promise<void> {
    await this.expectElementToBeVisible(historyDateSelector);
    const dateString = (
      (await this.page.locator(historyDateSelector).first().textContent()) ?? ''
    ).trim();
    const pattern =
      /^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{1,2}, \d{1,2}:\d{2} (AM|PM)$/;
    if (!pattern.test(dateString)) {
      throw new Error(`The date "${dateString}" isn't formatted properly.`);
    }
  }

  /**
   * Reverts the exploration to an older version in the history tab.
   * @param {string} version - The version number to revert to.
   */
  async revertExplorationToVersion(version: string): Promise<void> {
    await this.expectElementToBeVisible(historyListContent);
    const latestVersionText =
      (await this.page.locator(historyTableIndex).first().textContent()) ?? '';
    const currentVersion = parseInt(
      latestVersionText.replace('.', '').trim(),
      10
    );

    const escapedVersion = version.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const matchingRow = this.page
      .locator(historyListContent)
      .filter({
        has: this.page.locator(historyTableIndex, {
          hasText: new RegExp(`^\\s*${escapedVersion}\\.?\\s*$`),
        }),
      })
      .first();
    if ((await matchingRow.count()) === 0) {
      throw new Error(`Version ${version} not found in history tab.`);
    }

    const optionsButton = matchingRow.locator(historyListOptions);
    await optionsButton.waitFor({state: 'visible'});
    await optionsButton.click();

    await this.clickOnElementWithSelector(
      `${dropdownMenuShown} ${revertVersionButtonSelector}`
    );
    await this.expectElementToBeVisible(confirmRevertButtonSelector);
    await this.clickAndWaitForNavigation(confirmRevertButtonSelector, true);

    const expectedNewVersion = (currentVersion + 1).toString();
    await expect(this.page.locator(historyTableIndex).first()).toContainText(
      expectedNewVersion
    );
    await this.expectElementToBeVisible(confirmRevertButtonSelector, false);
  }
}

export const ExplorationEditorFactory = (page: Page): ExplorationEditor => {
  return new ExplorationEditor(page);
};
