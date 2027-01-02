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
 * @fileoverview Topic manager utility file.
 */
import {Page, ElementHandle, expect, Locator} from '@playwright/test';
import {BaseUser} from '../common/playwright-utils';
import testConstants from '../common/test-constants';
import {showMessage} from '../common/show-message';
import {NavigationUtils} from '../common/navigation-utils';

const classroomAdminUrl = testConstants.URLs.ClassroomAdmin;
const curriculumAdminThumbnailImage =
  testConstants.data.curriculumAdminThumbnailImage;

const createQuestionButton = 'div.e2e-test-create-question';
const textStateEditSelector = 'div.e2e-test-state-edit-content';
const richTextAreaField = 'div.e2e-test-rte';
const saveContentButton = 'button.e2e-test-save-state-content';
const addInteractionButton = 'button.e2e-test-open-add-interaction-modal';
const interactionNumberInputButton =
  'div.e2e-test-interaction-tile-NumericInput';
const saveInteractionButton = 'button.e2e-test-save-interaction';
const interactionNameDiv = 'div.oppia-interaction-tile-name';
const responseRuleDropdown =
  'oppia-rule-type-selector.e2e-test-answer-description';
const equalsRuleButtonText = 'is equal to ...';
const answersInGroupAreCorrectToggle =
  'input.e2e-test-editor-correctness-toggle';
const floatTextField = '.e2e-test-rule-details .e2e-test-float-form-input';
const openAnswerGroupFeedBackEditor = 'i.e2e-test-open-feedback-editor';
const saveResponseButton = 'button.e2e-test-add-new-response';
const defaultFeedbackTab = 'a.e2e-test-default-response-tab';
const openOutcomeFeedBackEditor = 'div.e2e-test-open-outcome-feedback-editor';
const saveOutcomeFeedbackButton = 'button.e2e-test-save-outcome-feedback';
const addHintButton = 'button.e2e-test-oppia-add-hint-button';
const saveHintButton = 'button.e2e-test-save-hint';
const addSolutionButton = 'button.e2e-test-oppia-add-solution-button';
const answerTypeDropdown = 'select.e2e-test-answer-is-exclusive-select';
const submitAnswerButton = 'button.e2e-test-submit-answer-button';
const submitSolutionButton = 'button.e2e-test-submit-solution-button';
const solutionFloatTextField =
  'oppia-add-or-update-solution-modal .e2e-test-float-form-input';
const saveQuestionButton = 'button.e2e-test-save-question-button';
const mobileSkillSelector = 'span.e2e-test-mobile-skill-name';
const desktopSkillSelector = '.e2e-test-skill-description';
const skillsTab = 'a.e2e-test-skills-tab';
const skillEditorCollapsibleCard = '.e2e-test-skill-editor-collapsible-card';

const modalDiv = 'div.modal-content';
const mobileSaveTopicButton =
  'div.navbar-mobile-options .e2e-test-mobile-save-topic-button';
const mobileOptionsSelector = '.e2e-test-mobile-options-base';
const mobileTopicSelector = 'div.e2e-test-mobile-topic-name a';
const topicsTab = 'a.e2e-test-topics-tab';
const closeSaveModalButton = '.e2e-test-close-save-modal-button';
const desktopTopicSelector = 'a.e2e-test-topic-name';
const storyTitleSelector = '.e2e-test-story-title';
const storyEditorContainerSelector = '.e2e-test-story-editor';
const mobileCollapsibleCardHeaderSelector =
  '.oppia-mobile-collapsible-card-header';
const mobileSaveTopicDropdown =
  'div.navbar-mobile-options .e2e-test-mobile-save-topic-dropdown';
const mobilePublishTopicButton =
  'div.navbar-mobile-options .e2e-test-mobile-publish-topic-button';
const publishTopicButton = 'button.e2e-test-publish-topic-button';
const saveChangesMessageInput = 'textarea.e2e-test-commit-message-input';
const saveTopicButton = 'button.e2e-test-save-topic-button';
const saveStoryButton = 'button.e2e-test-save-story-button';
const mobileSaveStoryChangesButton =
  'div.navbar-mobile-options .e2e-test-mobile-save-changes';
const subtopicExpandHeaderSelector = '.e2e-test-show-subtopics-list';
const practiceTabToggle = '.e2e-test-toggle-practice-tab';

const addDiagnosticTestSkillButton =
  'button.e2e-test-add-diagnostic-test-skill';
const diagnosticTestSkillSelector =
  'select.e2e-test-diagnostic-test-skill-selector';
const addQuestionButton = 'button.e2e-test-create-question-button';
const desktopSkillQuestionTab = '.e2e-test-questions-tab';
const mobileSkillQuestionTab = '.e2e-test-mobile-questions-tab';
const mobileStoryDropdown = '.e2e-test-story-dropdown';
const addStoryButton = 'button.e2e-test-create-story-button';
const storyTitleField = 'input.e2e-test-new-story-title-field';
const storyUrlFragmentField =
  '.e2e-test-create-new-story-url-fragment-field .e2e-test-url-fragment-field';
const storyDescriptionField = 'textarea.e2e-test-new-story-description-field';
const storyPhotoBoxButton =
  'oppia-create-new-story-modal .e2e-test-photo-button';
const uploadPhotoButton = 'button.e2e-test-photo-upload-submit';
const photoUploadModal = 'edit-thumbnail-modal, oppia-image-uploader-modal';
const createStoryButton = 'button.e2e-test-confirm-story-creation-button';
const storyMetaTagInput = '.e2e-test-story-meta-tag-content-field';
const classroomTopicBoxSelector = '.e2e-test-classroom-topic-box';
const classroomTopicNameSelector = '.e2e-test-classroom-topic-name';
const matFormFieldSelector = 'mat-form-field';
const openTopicDropdownButton = '.e2e-test-add-topic-to-classroom-button';
const topicDropDownFormField = '.e2e-test-classroom-category-dropdown';
const topicSelector = '.e2e-test-classroom-topic-selector-choice';
const addTopicFormFieldInput =
  '.mat-select-search-input:not(.mat-select-search-hidden)';
const classroomTileNameSpan = '.e2e-test-classroom-tile-name';
const editExplorationIdButton = '.e2e-test-edit-exploration-id-button';
const explorationIdInput = '.e2e-test-exploration-id-input';
const explorationIdSaveButton = '.e2e-test-exploration-id-save-button';
const explorationIdLink = '.e2e-test-exploration-id-link';
const titleSelector = '.oppia-thumbnail-preview-title';
const descriptionSelector = '.oppia-thumbnail-preview-description';
const questionContainerSelector = '.e2e-test-skill-questions-container';
const skillPreviewContainerSelector = '.e2e-test-skill-preview-container';
const questionPreviewTab = '.e2e-test-question-preview-tab';
const questionTextInput = '.e2e-test-question-text-input';
const questionContentSelector = '.e2e-test-conversation-content';
const numericInputInteractionField = '.e2e-test-conversation-input';
const questionDifficultyHeaderSelector = '.e2e-test-question-difficulty-header';
const linkAnotherSkillToQuestionButton = '.e2e-test-link-another-skill-button';
const skillNameInputSelector = '.e2e-test-skill-name-input';
const skillSelectionModalSelector = '.e2e-test-skill-container';
const skillSelectionItemSelector = '.e2e-test-skill-selection-item';
const radioInnerCircleContainerSelector = '.mat-radio-container';
const confirmSkillSelectionButtonSelector =
  '.e2e-test-confirm-skill-selection-button';
const skillLinkageDescriptionSelector = '.e2e-test-skill-linkage-description';
const successToastSelector = '.toast-success';
const editQuestionButtons = '.e2e-test-edit-question-button';
const questionTextSelector = '.e2e-test-question-text';
const linkOffIcon = '.link-off-icon';
const removeQuestionConfirmationButtonSelector =
  '.e2e-test-remove-question-confirmation-button';
const saveClassroomButton = '.e2e-test-save-classroom-config-button';
const classroomTileSelector = '.e2e-test-classroom-tile';
const editClassroomConfigButton = '.e2e-test-edit-classroom-config-button';
const closeClassroomConfigButton = '.e2e-cancel-classroom-changes';
const subtopicNameSelector = '.e2e-test-subtopic-name';
const subtopicReassignHeader = 'div.subtopic-reassign-header';
const assignSubtopicButton = '.e2e-test-assign-subtopic';
const editSkillItemSelector = 'i.e2e-test-skill-item-edit-btn';
const confirmSkillAssignationButton =
  'button.e2e-test-skill-assign-subtopic-confirm';
const changeSubtopicAssignmentModal =
  '.oppia-change-subtopic-assignment-modal div.modal-content';
const mobileSaveStoryChangesDropdown =
  'div.navbar-mobile-options .e2e-test-mobile-changes-dropdown';
const mobilePublishStoryButton =
  'div.navbar-mobile-options .e2e-test-mobile-publish-button';
const addChapterButton = 'button.e2e-test-add-chapter-button';
const newChapterTitleField = 'input.e2e-test-new-chapter-title-field';
const newChapterExplorationIdField = 'input.e2e-test-chapter-exploration-input';
const newChapterPhotoBoxButton =
  '.e2e-test-chapter-input-thumbnail .e2e-test-photo-button';
const mobileChapterCollapsibleCard = '.e2e-test-mobile-add-chapter';
const createChapterButton = 'button.e2e-test-confirm-chapter-creation-button';
const publishStoryButton = 'button.e2e-test-publish-story-button';
const unpublishStoryButton = 'button.e2e-test-unpublish-story-button';
const skillDescriptionField = 'input.e2e-test-new-skill-description-field';
const skillReviewMaterialHeader = 'div.e2e-test-open-concept-card';
const addSkillButton = 'button.e2e-test-add-skill-button';
const confirmSkillCreationButton =
  'button.e2e-test-confirm-skill-creation-button';
const topicNameField = 'input.e2e-test-new-topic-name-field';
const topicUrlFragmentField =
  '.e2e-test-new-topic-url-fragment-field .e2e-test-url-fragment-field';
const topicWebFragmentField = 'input.e2e-test-new-page-title-fragm-field';
const topicDescriptionField = 'textarea.e2e-test-new-topic-description-field';
const createTopicButton = 'button.e2e-test-confirm-topic-creation-button';
const topicMetaTagInput = '.e2e-test-topic-meta-tag-content-field';
const subtopicPhotoBoxButton =
  '.e2e-test-subtopic-thumbnail .e2e-test-photo-button';
const addSubtopicButton = 'button.e2e-test-add-subtopic-button';
const subtopicTitleField = 'input.e2e-test-subtopic-title-field';
const subtopicUrlFragmentField =
  '.e2e-test-create-new-subtopic .e2e-test-url-fragment-field';
const subtopicDescriptionEditorToggle = 'div.e2e-test-show-schema-editor';
const createSubtopicButton = '.e2e-test-confirm-subtopic-creation-button';
const photoBoxButton = 'div.e2e-test-photo-button';
const createNewTopicButton = '.e2e-test-create-topic-button';
const createNewTopicMobileButton = '.e2e-test-create-topic-mobile-button';
const topicEditorTopicNameField = 'input.e2e-test-topic-name-field';
const desktopTopicEditBox = '.e2e-test-topic-edit-box';
const mobileTopicEditBox = '.e2e-test-mobile-topic-edit-box';
const desktopDeleteTopicButton = '.e2e-test-delete-topic-button';
const mobileDeleteTopicButton = '.e2e-test-mobile-delete-topic-button';
const desktopCreateNewSkillButtonCircle =
  '.e2e-test-create-skill-button-circle';
const mobileCreateNewSkillButton =
  '.e2e-test-mobile-create-skill-button-secondary';
const desktopSkillEditBox = '.e2e-test-skill-edit-box p.skill-edit-box-icon';
const mobileSkillEditBox =
  '.e2e-test-mobile-skills-option p.skill-edit-box-icon';
const desktopSkillItemSelector = '.e2e-test-skill-item';
const mobileSkillItemSelector = '.e2e-test-mobile-skill-item';
const desktopSkillsTableSelector = '.e2e-test-skills-table';
const mobileSkillsTableSelector = '.e2e-test-mobile-skills-table';
const unassignSkillButtonDesktop = '.e2e-test-unassign-skill-button';
const unassignSkillButtonMobile = '.e2e-test-mobile-unassign-skill-button';
const confirmUnassignSkillButton = '.e2e-test-confirm-unassign-skill-button';
const unassignTopicLabel = '.e2e-test-unassign-topic-label';
const unassignTopicCheckbox = '.e2e-test-unassign-topic';
const topicNameSpan = '.topic-name';
const assignSkillButtonDesktop = '.e2e-test-assign-skill-to-topic-button';
const assignSkillButtonMobile = '.e2e-test-mobile-assign-skill-to-topic-button';
const topicNameInSelectModalSelector =
  '.e2e-test-topic-name-in-topic-select-modal';
const confirmMoveButton = '.e2e-test-confirm-move-button';
const mergeSkillsButtonMobile = '.e2e-test-mobile-merge-skills-button';
const mergeSkillsButtonDesktop = '.e2e-test-merge-skills-button';
const skillsAssignmentSelector = '.e2e-test-skill-assignments';
const desktopDeleteSkillButton = '.e2e-test-delete-skill-button';
const mobileDeleteSkillButton = '.e2e-test-mobile-delete-skill-button';
const insertWorkedExampleButton = '.cke_button__oppiaworkedexample';
const editWorkedExampleModalQuestionRte =
  '.e2e-test-arg-editor-inner-0 .e2e-test-rte';
const editWorkedExampleModalAnswerRte =
  '.e2e-test-arg-editor-inner-1 .e2e-test-rte';
const rteComponentSaveButton = '.e2e-test-close-rich-text-component-editor';
const subtopicStudyGuideHeadingField =
  '.e2e-test-new-subtopic-study-guide-section-heading-field';
const subtopicStudyGuideContentField =
  '.e2e-test-create-subtopic-page-content-rich-text-editor';
const showStudyGuideSectionsList = '.e2e-test-show-study-guide-sections-list';
const addStudyGuideSectionButton = '.e2e-test-add-study-guide-section';
const addStudyGuideSectionModalHeading =
  '.e2e-test-add-study-guide-section-modal-heading-field';
const addStudyGuideSectionModalContent =
  '.e2e-test-add-study-guide-section-modal-content-field';
const addStudyGuideSectionModalSaveButton =
  '.e2e-test-add-study-guide-section-modal-save-button';
const studyGuideSectionTileSelector = (sectionIndex: number): string =>
  `.e2e-test-study-guide-section-${sectionIndex}`;
const addStudyGuideSectionModalCancelButton =
  '.e2e-test-add-study-guide-section-modal-cancel-button';
const addStudyGuideSectionContentLengthError =
  '.e2e-test-add-study-guide-section-content-length-error';
const deleteStudyGuideSectionButton = '.e2e-test-delete-example-button';
const confirmDeleteStudyGuideSectionButton =
  '.e2e-test-confirm-delete-study-guide-section-button';
const expandedStudyGuideSectionHeading =
  '.e2e-test-study-guide-section-heading-field';
const expandedStudyGuideSectionContent =
  '.e2e-test-study-guide-section-content-field';
const editStudyGuideSectionHeadingIcon = '.e2e-test-section-heading-edit-icon';
const editStudyGuideSectionContentIcon = '.e2e-test-section-content-edit-icon';
const studyGuideSectionHeadingEditor =
  '.e2e-test-study-guide-section-heading-plaintext-editor';
const studyGuideSectionContentEditor =
  '.e2e-test-study-guide-section-content-rich-text-editor';
const firstSubtopicTile = '.e2e-test-subtopic';
const topicPreviewTab = '.e2e-test-topic-preview-tab';
const mobileNavbarDropdown =
  'div.navbar-mobile-options .e2e-test-mobile-navbar-dropdown';
const topicMobilePreviewTab = '.e2e-test-mobile-preview-tab';
const subtopicPreviewContainer = '.oppia-subtopic-viewer-container';
const subtopicPreviewTitle = `${subtopicPreviewContainer} .content-title`;
const subtopicPreviewSection = (sectionIndex: number): string =>
  `${subtopicPreviewContainer} .card:nth-child(${sectionIndex + 1})`;
const expandWorkedExampleButton = '.e2e-test-expand-workedexample';
const addMisconceptionHeaderSelector =
  '.e2e-test-oppia-misconception-card-header';
const addButtonSelector = '.e2e-test-add-misconception-modal-button';
const nameFieldSelector = '.e2e-test-misconception-name-field';
const optionalMisconceptionToggle = '.e2e-test-misconception-optional-check';
const saveMisconceptionButton = '.e2e-test-confirm-add-misconception-button';
const addMisconceptionModalSelector = '.e2e-test-add-misconception-modal';

const storyRowSelector = 'tr.e2e-test-story-list-item';
const expandStoryHeaderSelector =
  '.e2e-test-mobile-stories-collapsible-card-header';
const deleteStoryButtonSelector = '.e2e-test-delete-story-button';
const storyTitleInStoryEditorSelector = '.e2e-test-story-title-field';
const storyDescriptionInStoryEditorSelector =
  '.e2e-test-story-description-field';
const storyUrlFragmentInStoryEditorSelector = '.e2e-test-url-fragment-field';
const showDiscardOptionButtonSelector = '.e2e-test-show-discard-option';
const discardStoryChangesButtonSelector = '.e2e-test-discard-story-changes';
const mobileStoryEditOptionSelector =
  'div.navbar-mobile-options .story-nav-dropdown-option';
const chapterTitleSelector = '.e2e-test-chapter-title';
const chapterDragItemSelector = '.cdk-drag';
const chapterDragAnimationSelector = '.cdk-drag-preview, .cdk-drag-animating';
const chapterEditorContainerSelector = '.e2e-test-chapter-editor';
const chapterTitleField = '.e2e-test-chapter-title-field';
const chapterDescriptionField = '.e2e-test-add-chapter-description';
const chapterOutlineEditorContainer =
  '.e2e-test-chapter-outline-editor-container';
const nodeOutlineSaveButton = '.e2e-test-node-outline-save-button';
const chapterPhotoBoxButton = '.e2e-test-photo-button';
const resetChapterThumbnailButton = '.e2e-test-thumbnail-reset-button';
const showChapterPreviewButton = '.show-chapter-preview-button';
const chapterPreviewContainerSelector = '.e2e-test-thumbnail-container';
const thumbnailTitleSelector = '.e2e-test-thumbnail-title';
const thumbnailDescriptionSelector = '.e2e-test-thumbnail-description';
const newChapterErrorMessageSelector =
  '.acceptance-restricted-interaction-error';
const warningIndicatorSelector = '.e2e-test-warning-indicator';
const warningsBoxSelector = '.story-editor-warning-box';
const mobileWarningsToggleSelector =
  'div.navbar-mobile-options div.story-nav-dropdown-text';
const mobileWarningsBoxSelector = 'div.navbar-mobile-options .warning-box';

const chapterSkillSelectors = {
  prerequisite: {
    header: 'Prerequisite Skills',
    addButton: '.e2e-test-add-prerequisite-skill',
    mobileAddButton: '.e2e-test-mobile-add-prerequisite-skill',
    card: '.e2e-test-prerequisite-skill-description-card',
    mobileCard: '.e2e-test-mobile-prerequisite-skill-description-card',
    removeButton: '.e2e-test-remove-prerequisite-skill',
  },
  acquired: {
    header: 'Acquired Skills',
    addButton: '.e2e-test-add-acquired-skill',
    mobileAddButton:
      '.e2e-test-section-body-acquired-skills .e2e-test-add-acquired-skill',
    card: '.e2e-test-acquired-skill-description-card',
    mobileCard: '.e2e-test-mobile-acquired-skill-description-card',
    removeButton: '.e2e-test-remove-acquired-skill',
  },
} as const;

const navigationContainerSelector = '.e2e-test-mobile-navigation-bar-container';
const saveOptionsDropdownSelector =
  '.save-options-dropdown .story-nav-story-nav-dropdown-options';

// Adventure (Arc) selectors.
const arcEditButtonSelector = '.arc-edit-button';
const arcRemoveButtonSelector = '.arc-remove-button';
const editArcTitleFieldSelector = '.e2e-test-edit-arc-title-field';
const editArcDescriptionFieldSelector = '.e2e-test-edit-arc-description-field';
const saveEditArcButtonSelector = '.e2e-test-save-edit-arc-button';

interface ChapterOutlineChange {
  outline: string;
}

interface ChapterExplorationIdChange {
  explorationId: string;
}

export class TopicManager extends BaseUser {
  /**
   * Adds a prerequisite or acquired skill to a chapter in chapter editor.
   * @param {'prerequisite' | 'acquired'} skillType - The type of the skill.
   * @param {string} skillName - The name of the skill to add.
   */
  async addSkillToChapter(
    skillType: 'prerequisite' | 'acquired',
    skillName: string
  ): Promise<void> {
    const {header, addButton, mobileAddButton} =
      chapterSkillSelectors[skillType];
    await this.expandHeaderInMobile(header);
    await this.clickOnElementWithSelector(
      this.isViewportAtMobileWidth() ? mobileAddButton : addButton
    );
    await this.fillSkillNameInSkillSelectionModal(skillName);
    await this.selectSkillAndClickOnDoneInSkillSelectionModal(skillName);
  }

  /**
   * Create a basic algebra question in the skill editor page.
   * @param {string} skillName The name of the skill to which the question will be added.
   */
  async addBasicAlgebraQuestionToSkill(skillName: string): Promise<void> {
    await this.openSkillEditor(skillName);
    await this.clickOnElementWithSelector(createQuestionButton);
    await this.clickOnElementWithSelector(textStateEditSelector);
    await this.expectElementToBeVisible(richTextAreaField);
    await this.typeInInputField(richTextAreaField, 'Add 1+2');
    await this.expectElementToBeVisible(`${saveContentButton}:not([disabled])`);
    await this.clickOnElementWithSelector(saveContentButton);

    await this.clickOnElementWithSelector(addInteractionButton);
    await this.expectElementToBeVisible(interactionNumberInputButton);

    await this.clickOnElementWithSelectorAndText(
      interactionNameDiv,
      'Number Input'
    );

    await this.clickOnElementWithSelector(saveInteractionButton);
    await this.expectElementToBeVisible(
      'oppia-add-answer-group-modal-component'
    );
    await this.clickOnElementWithSelector(responseRuleDropdown);
    await this.clickOnElementWithText(equalsRuleButtonText);
    await this.typeInInputField(floatTextField, '3');
    await this.clickOnElementWithSelector(answersInGroupAreCorrectToggle);
    await this.clickOnElementWithSelector(openAnswerGroupFeedBackEditor);
    await this.typeInInputField(richTextAreaField, 'Good job!');
    await this.clickOnElementWithSelector(saveResponseButton);
    await this.expectElementToBeVisible(modalDiv, false);

    await this.clickOnElementWithSelector(defaultFeedbackTab);
    await this.clickOnElementWithSelector(openOutcomeFeedBackEditor);
    await this.clickOnElementWithSelector(richTextAreaField);
    await this.typeInInputField(richTextAreaField, 'The answer is 3');
    await this.clickOnElementWithSelector(saveOutcomeFeedbackButton);

    await this.clickOnElementWithSelector(addHintButton);
    await this.expectElementToBeVisible(modalDiv);
    await this.typeInInputField(richTextAreaField, '3');
    await this.clickOnElementWithSelector(saveHintButton);
    await this.expectElementToBeVisible(modalDiv, false);

    await this.clickOnElementWithSelector(addSolutionButton);
    await this.expectElementToBeVisible(modalDiv);
    await this.expectElementToBeVisible(answerTypeDropdown);
    await this.select(answerTypeDropdown, 'The only');
    await this.expectElementToBeVisible(solutionFloatTextField);
    await this.typeInInputField(solutionFloatTextField, '3');
    await this.expectElementToBeVisible(
      `${submitAnswerButton}:not([disabled])`
    );
    await this.clickOnElementWithSelector(submitAnswerButton);
    await this.typeInInputField(richTextAreaField, '1+2 is 3');
    await this.expectElementToBeVisible(
      `${submitSolutionButton}:not([disabled])`
    );
    await this.clickOnElementWithSelector(submitSolutionButton);
    await this.expectElementToBeVisible(modalDiv, false);

    await this.clickOnElementWithSelector(saveQuestionButton);

    await this.waitForNetworkIdle();
    await this.expectElementToBeVisible(modalDiv, false);
  }

  /**
   * Create a chapter for a certain story.
   * @param {string} chapterName The name of the chapter to be created.
   * @param {string} explorationId The ID of the exploration to be added to the chapter.
   * @param {boolean} createChapter Whether to click "Create Chapter" after filling the form.
   */
  async addChapter(
    chapterName: string,
    explorationId: string,
    createChapter: boolean = true
  ): Promise<void> {
    await this.expandChapterListInMobile();
    await this.expectElementToBeVisible(addChapterButton);
    await this.clickOnElementWithSelector(addChapterButton);
    await this.typeInInputField(newChapterTitleField, chapterName);
    await this.typeInInputField(newChapterExplorationIdField, explorationId);

    await this.clickOnElementWithSelector(newChapterPhotoBoxButton);
    await this.uploadFile(curriculumAdminThumbnailImage);
    await this.expectElementToBeVisible(`${uploadPhotoButton}:not([disabled])`);
    await this.clickOnElementWithSelector(uploadPhotoButton);

    await this.expectElementToBeVisible(photoUploadModal, false);
    if (!createChapter) {
      return;
    }
    await this.clickOnElementWithSelector(createChapterButton);
    await this.expectElementToBeVisible(modalDiv, false);
    showMessage(`Chapter ${chapterName} is created.`);
  }

  /**
   * Adds a prerequisite topic to a topic in a classroom.
   * @param {string} topicName The name of the topic.
   * @param {string} prerequisiteTopicName The name of the prerequisite topic.
   */
  async addPrerequisiteTopicForATopicInClassroom(
    topicName: string,
    prerequisiteTopicName: string
  ): Promise<void> {
    const topicBox = await this.expectClassroomToContainTopic(topicName);

    const prerequisiteInputElement = await this.getElementInParent(
      matFormFieldSelector,
      topicBox
    );
    if (!prerequisiteInputElement) {
      throw new Error('Prerequisite input element not found');
    }
    await this.clickOnElement(prerequisiteInputElement);

    await this.selectMatOption(prerequisiteTopicName);
    await this.expectMatChipToBeVisible(prerequisiteTopicName);
  }

  /**
   * Add a skill for diagnostic test and then publish the topic.
   * Adding a skill to diagnostic test is necessary for publishing the topic.
   * @param {string} skillName The name of the skill to be added to the diagnostic test.
   * @param {string} topicName The name of the topic to which the skill will be added.
   */
  async addSkillToDiagnosticTest(
    skillName: string,
    topicName?: string
  ): Promise<void> {
    if (topicName) {
      await this.openTopicEditor(topicName);
    }
    await this.clickOnElementWithSelector(addDiagnosticTestSkillButton);
    await this.expectElementToBeVisible(diagnosticTestSkillSelector);
    await this.clickOnElementWithSelector(diagnosticTestSkillSelector);

    /**
     * We select the skill in the dropdown with this method because the event doesn't propagate
     * otherwise and no further changes are made to the DOM, even though the option is selected.
     */
    await this.page.evaluate(
      ({
        optionValue,
        selectElemSelector,
      }: {
        optionValue: string;
        selectElemSelector: string;
      }) => {
        const selectElem = document.querySelector(
          selectElemSelector
        ) as HTMLSelectElement | null;
        if (!selectElem) {
          console.error('Select element not found');
          return;
        }

        const option = Array.from(selectElem.options).find(
          opt => opt.textContent?.trim() === optionValue
        ) as HTMLOptionElement | undefined;
        if (!option) {
          console.error('Option not found');
          return;
        }

        option.selected = true;
        const event = new Event('change', {bubbles: true});
        selectElem.dispatchEvent(event);
      },
      {optionValue: skillName, selectElemSelector: diagnosticTestSkillSelector}
    );
    if (!topicName) {
      throw new Error('topicName is undefined');
    }
    await this.saveTopicDraft(topicName);
  }

  /**
   * Creates a new story with the given title, URL fragment, and topic name.
   * Note: This function only creates a story and does not add any chapters to it.
   * @param {string} storyTitle - The title of the story.
   * @param {string} storyUrlFragment - The URL fragment of the story.
   * @param {string} topicName - The name of the topic.
   * @param {string} metaTag - The meta tag of the story.
   * @param {string} photoURL - The URL of the photo of the story.
   */
  async addStoryToTopic(
    storyTitle: string,
    storyUrlFragment: string,
    topicName: string,
    metaTag: string = 'meta',
    photoURL: string = curriculumAdminThumbnailImage
  ): Promise<string> {
    await this.openTopicEditor(topicName);
    if (this.isViewportAtMobileWidth()) {
      await this.clickOnElementWithSelector(mobileStoryDropdown);
    }
    await this.clickOnElementWithSelector(addStoryButton);
    await this.typeInInputField(storyTitleField, storyTitle);
    await this.expectElementToBeVisible(storyUrlFragmentField);
    await this.typeInInputField(storyUrlFragmentField, storyUrlFragment);
    await this.typeInInputField(
      storyDescriptionField,
      `Story creation description for ${storyTitle}.`
    );

    await this.clickOnElementWithSelector(storyPhotoBoxButton);
    await this.uploadFile(photoURL);
    await this.expectElementToBeVisible(`${uploadPhotoButton}:not([disabled])`);
    await this.clickOnElementWithSelector(uploadPhotoButton);

    await this.expectElementToBeVisible(photoUploadModal, false);
    await this.clickAndWaitForNavigation(createStoryButton, true);

    await this.expectElementToBeVisible(storyMetaTagInput);
    await this.page.focus(storyMetaTagInput);
    await this.typeInInputField(storyMetaTagInput, metaTag);
    await this.page.keyboard.press('Tab');
    await this.saveStoryDraft();

    const url = new URL(this.page.url());
    const pathSegments = url.pathname.split('/');
    const storyId = pathSegments[pathSegments.length - 1];
    showMessage(`Story ${storyTitle} is created.`);
    await this.waitForNetworkIdle();

    return storyId;
  }

  /**
   * Function for adding a topic to a classroom.
   * @param {string} classroomName - The name of the classroom.
   * @param {string} topicName - The name of the topic.
   * @param {string[]} prerequisiteTopics - The prerequisite topics of the topic.
   */
  async addTopicToClassroom(
    classroomName: string,
    topicName: string,
    prerequisiteTopics: string[] = []
  ): Promise<void> {
    await this.navigateToClassroomAdminPage();
    await this.editClassroom(classroomName);

    await this.clickOnElementWithSelector(openTopicDropdownButton);
    await this.clickOnElementWithSelector(topicDropDownFormField);
    await this.expectElementToBeVisible(addTopicFormFieldInput);
    await this.typeInInputField(addTopicFormFieldInput, topicName);

    await this.expectElementToBeVisible(topicSelector);
    await this.clickOnElementWithSelectorAndText(topicSelector, topicName);

    await this.expectElementToBeVisible(openTopicDropdownButton);

    await this.waitForNetworkIdle(); // Wait for the topic to appear in the classroom before adding prerequisites.

    // Increased timeout to 60s because addTopicId makes an async API call that can take time.
    await this.page.waitForFunction(
      ({
        topicBoxSelector,
        topicNameSelector,
        expectedTopicName,
      }: {
        topicBoxSelector: string;
        topicNameSelector: string;
        expectedTopicName: string;
      }) => {
        const topicBoxElements = document.querySelectorAll(topicBoxSelector);
        for (const element of topicBoxElements) {
          const topicNameElement = element.querySelector(topicNameSelector);
          if (topicNameElement?.textContent?.trim() === expectedTopicName) {
            return true;
          }
        }
        return false;
      },
      {
        topicBoxSelector: classroomTopicBoxSelector,
        topicNameSelector: classroomTopicNameSelector,
        expectedTopicName: topicName,
      },
      {timeout: 60000}
    );

    for (const prerequisiteTopic of prerequisiteTopics) {
      await this.addPrerequisiteTopicForATopicInClassroom(
        topicName,
        prerequisiteTopic
      );
    }

    await this.clickOnElementWithSelector(saveClassroomButton);
    await this.expectElementToBeVisible(saveClassroomButton, false);

    showMessage(`Added ${topicName} topic to the ${classroomName} classroom.`);
  }

  /**
   * Assign a skill to a subtopic in the topic editor page.
   * @param {string} skillName The name of the skill to be assigned.
   * @param {string} subtopicName The name of the subtopic to which the skill will be assigned.
   * @param {string} topicName The name of the topic containing the subtopic.
   */
  async assignSkillToSubtopicInTopicEditor(
    skillName: string,
    subtopicName: string,
    topicName: string
  ): Promise<void> {
    await this.openTopicEditor(topicName);
    if (this.isViewportAtMobileWidth()) {
      await this.clickOnElementWithSelector(subtopicReassignHeader);
    }

    await this.expectElementToBeVisible('div.e2e-test-skill-item');
    await this.page.evaluate(
      ({
        skillName,
        topicName,
        editSkillItemSelector,
      }: {
        skillName: string;
        topicName: string;
        editSkillItemSelector: string;
      }) => {
        const skillItemDivs = Array.from(
          document.querySelectorAll('div.e2e-test-skill-item')
        );
        const element = skillItemDivs.find(
          el => el.textContent?.trim() === skillName
        ) as HTMLElement;
        if (element) {
          const assignSkillButton = element.querySelector(
            editSkillItemSelector
          ) as HTMLElement;
          assignSkillButton.click();
        } else {
          throw new Error(
            `Cannot find skill called "${skillName}" in ${topicName}.`
          );
        }
      },
      {skillName, topicName, editSkillItemSelector}
    );

    await this.expectElementToBeVisible(assignSubtopicButton);
    await this.clickOnElementWithText('Assign to Subtopic');

    await this.clickOnElementWithSelectorAndText(
      subtopicNameSelector,
      subtopicName
    );

    await this.expectElementToBeVisible(
      `${confirmSkillAssignationButton}:not([disabled])`
    );
    await this.clickOnElementWithSelector(confirmSkillAssignationButton);
    await this.expectElementToBeVisible(changeSubtopicAssignmentModal, false);
    await this.saveTopicDraft(topicName);
  }

  /**
   * Create a story, execute chapter creation for
   * the story, and then publish the story.
   * @param {string} storyTitle - The title of the story.
   * @param {string} storyUrlFragment - The URL fragment for the story.
   * @param {string} chapterTitle - The title of the chapter to be added to the story.
   * @param {string} explorationId - The ID of the exploration to be added to the chapter.
   * @param {string} topicName - The name of the topic to which the story will be added (optional).
   */
  async createAndPublishStoryWithChapter(
    storyTitle: string,
    storyUrlFragment: string,
    chapterTitle: string,
    explorationId: string,
    topicName?: string
  ): Promise<void> {
    if (topicName) {
      await this.openTopicEditor(topicName);
    }
    if (this.isViewportAtMobileWidth()) {
      await this.clickOnElementWithSelector(mobileStoryDropdown);
    }
    await this.clickOnElementWithSelector(addStoryButton);
    await this.typeInInputField(storyTitleField, storyTitle);
    await this.expectElementToBeVisible(storyUrlFragmentField);
    await this.typeInInputField(storyUrlFragmentField, storyUrlFragment);
    await this.typeInInputField(
      storyDescriptionField,
      `Story creation description for ${storyTitle}.`
    );

    await this.clickOnElementWithSelector(storyPhotoBoxButton);
    await this.uploadFile(curriculumAdminThumbnailImage);
    await this.expectElementToBeVisible(`${uploadPhotoButton}:not([disabled])`);
    await this.clickOnElementWithSelector(uploadPhotoButton);

    await this.expectElementToBeVisible(photoUploadModal, false);
    await this.clickAndWaitForNavigation(createStoryButton, true);

    await this.expectElementToBeVisible(storyMetaTagInput);
    await this.page.focus(storyMetaTagInput);
    await this.typeInInputField(storyMetaTagInput, 'meta');
    await this.page.keyboard.press('Tab');

    await this.addChapter(chapterTitle, explorationId);

    await this.saveStoryDraft();
    if (this.isViewportAtMobileWidth()) {
      await this.clickOnElementWithSelector(mobileSaveStoryChangesDropdown);
      await this.expectElementToBeVisible(mobilePublishStoryButton);
      await this.clickOnElementWithSelector(mobilePublishStoryButton);
    } else {
      await this.expectElementToBeVisible(
        `${publishStoryButton}:not([disabled])`
      );
      await this.clickOnElementWithSelector(publishStoryButton);
      await this.expectElementToBeVisible(unpublishStoryButton);
    }
  }

  /**
   * Creates and publishes a topic with a subtopic and skill.
   * @param {string} topicName - The name of the topic.
   * @param {string} subtopicName - The name of the subtopic.
   * @param {string} skillName - The name of the skill.
   */
  async createAndPublishTopic(
    topicName: string,
    subtopicName: string,
    skillName: string,
    isFirstTopic: boolean = false
  ): Promise<void> {
    await this.createTopic(
      topicName,
      topicName.toLowerCase().replace(/ /g, '-'),
      isFirstTopic
    );
    await this.createSubtopicForTopic(
      subtopicName,
      subtopicName.toLowerCase().replace(/ /g, '-'),
      topicName
    );

    await this.createSkillForTopic(skillName, topicName, false);
    await this.createQuestionsForSkill(skillName, 3);
    await this.assignSkillToSubtopicInTopicEditor(
      skillName,
      subtopicName,
      topicName
    );
    await this.addSkillToDiagnosticTest(skillName, topicName);

    await this.publishDraftTopic(topicName);
  }

  /**
   * Add any number of questions to a particular skill.
   * @param {string} skillName The name of the skill to which the questions will be added.
   * @param {number} questionCount The number of questions to be added.
   */
  async createQuestionsForSkill(
    skillName: string,
    questionCount: number
  ): Promise<void> {
    for (let i = 0; i < questionCount; i++) {
      await this.addBasicAlgebraQuestionToSkill(skillName);
    }
  }

  /**
   * Create a skill for a particular topic.
   * @param {string} description - The description of the skill to be created.
   * @param {string} topicName - The name of the topic for which the skill is
   * to be created.
   * @param {boolean} addWorkedExample - True if the skill should have a
   * WorkedExample, false otherwise.
   */
  async createSkillForTopic(
    description: string,
    topicName: string,
    addWorkedExample: boolean = false
  ): Promise<void> {
    await this.openTopicEditor(topicName);
    if (this.isViewportAtMobileWidth()) {
      await this.clickOnElementWithSelector(subtopicReassignHeader);
    }
    await this.expectElementToBeVisible(addSkillButton);
    await this.clickOnElementWithSelector(addSkillButton);
    await this.fillSkillInfoAndSubmit(
      description,
      `Review material text content for ${description}.`,
      addWorkedExample
    );
  }

  /**
   * Inserts a worked example into the rich text editor that is currently open.
   * @param {string} question - The question of the worked example.
   * @param {string} answer - The solution of the worked example.
   */
  async insertWorkedExampleInOpenRte(
    question: string = 'Type the number one',
    answer: string = '1'
  ): Promise<void> {
    await this.clickOnElementWithSelector(insertWorkedExampleButton);
    await this.expectElementToBeVisible(editWorkedExampleModalQuestionRte);
    await this.clearAllTextFrom(editWorkedExampleModalQuestionRte);
    await this.typeInInputField(editWorkedExampleModalQuestionRte, question);
    await this.expectElementToBeVisible(editWorkedExampleModalAnswerRte);
    await this.clearAllTextFrom(editWorkedExampleModalAnswerRte);
    await this.waitForElementToStabilize(editWorkedExampleModalAnswerRte);
    await this.typeInInputField(editWorkedExampleModalAnswerRte, answer);
    await this.clickOnElementWithSelector(rteComponentSaveButton);
    await this.expectElementToBeVisible(rteComponentSaveButton, false);
  }

  /**
   * Creates a subtopic whose study guide has one initial section. This
   * requires the "show_restructured_study_guides" feature flag to be enabled,
   * since the heading and content fields only exist in that version of the
   * create subtopic modal. The topic draft is not saved.
   * @param {string} title - The title of the subtopic.
   * @param {string} urlFragment - The url fragment of the subtopic.
   * @param {string} heading - The heading of the first study guide section.
   * @param {string} content - The content of the first study guide section.
   * @param {string} topicName - The name of the topic the subtopic belongs to.
   * @param {boolean} addWorkedExample - Whether to add a worked example to the
   * first section.
   */
  async createSubtopicWithStudyGuideForTopic(
    title: string,
    urlFragment: string,
    heading: string,
    content: string,
    topicName: string,
    addWorkedExample: boolean = false
  ): Promise<void> {
    await this.openTopicEditor(topicName);
    if (this.isViewportAtMobileWidth()) {
      await this.clickOnElementWithSelector(subtopicReassignHeader);
    }
    await this.clickOnElementWithSelector(addSubtopicButton);
    await this.typeInInputField(subtopicTitleField, title);
    await this.expectElementToBeVisible(subtopicUrlFragmentField);
    await this.typeInInputField(subtopicUrlFragmentField, urlFragment);

    await this.expectElementToBeVisible(subtopicStudyGuideHeadingField);
    await this.typeInInputField(subtopicStudyGuideHeadingField, heading);
    await this.clickOnElementWithSelector(subtopicStudyGuideContentField);
    await this.expectElementToBeVisible(richTextAreaField);
    await this.typeInInputField(richTextAreaField, content);
    if (addWorkedExample) {
      await this.insertWorkedExampleInOpenRte();
    }

    await this.clickOnElementWithSelector(subtopicPhotoBoxButton);
    await this.expectElementToBeVisible(photoUploadModal);
    await this.uploadFile(curriculumAdminThumbnailImage);
    await this.expectElementToBeVisible(`${uploadPhotoButton}:not([disabled])`);
    await this.clickOnElementWithSelector(uploadPhotoButton);
    await this.expectElementToBeVisible(photoUploadModal, false);

    await this.clickOnElementWithSelector(createSubtopicButton);
    await this.expectElementToBeVisible(modalDiv, false);
    if (this.isViewportAtMobileWidth()) {
      await this.clickOnElementWithSelector(showStudyGuideSectionsList);
    }
    await this.expectElementToBeVisible(studyGuideSectionTileSelector(0));
    showMessage(`Subtopic ${title} with a study guide is created.`);
  }

  /**
   * Adds a section to the study guide of the subtopic that is currently open
   * in the subtopic editor.
   * @param {string} sectionHeading - The heading of the new section.
   * @param {string} sectionContent - The content of the new section.
   * @param {number} currentNumberOfSections - How many sections the study
   * guide has before this one is added.
   */
  async addSubtopicStudyGuideSection(
    sectionHeading: string,
    sectionContent: string,
    currentNumberOfSections: number
  ): Promise<void> {
    await this.clickOnElementWithSelector(addStudyGuideSectionButton);
    await this.expectElementToBeVisible(addStudyGuideSectionModalHeading);
    await this.typeInInputField(
      addStudyGuideSectionModalHeading,
      sectionHeading
    );
    await this.clickOnElementWithSelector(addStudyGuideSectionModalContent);
    await this.expectElementToBeVisible(richTextAreaField);
    await this.typeInInputField(richTextAreaField, sectionContent);
    await this.clickOnElementWithSelector(addStudyGuideSectionModalSaveButton);
    await this.expectElementToBeVisible(
      addStudyGuideSectionModalSaveButton,
      false
    );

    // Section tiles are 0-indexed, so the new section's index equals the
    // number of sections that existed before it.
    const newSectionTile = studyGuideSectionTileSelector(
      currentNumberOfSections
    );
    if (!(await this.isElementVisible(newSectionTile))) {
      throw new Error(
        `Study guide section "${sectionHeading}" was not added. Expected ` +
          `${newSectionTile} to be visible after saving the new section.`
      );
    }
    showMessage(`Study guide section ${sectionHeading} is added.`);
  }

  /**
   * Adds a section with a worked example to the study guide of the subtopic
   * that is currently open in the subtopic editor.
   * @param {string} sectionHeading - The heading of the new section.
   * @param {string} sectionContent - The content of the new section.
   * @param {number} currentNumberOfSections - How many sections the study
   * guide has before this one is added.
   * @param {string} workedExampleQuestion - The question of the worked example.
   * @param {string} workedExampleAnswer - The answer of the worked example.
   */
  async addSubtopicStudyGuideSectionWithWorkedExample(
    sectionHeading: string,
    sectionContent: string,
    currentNumberOfSections: number,
    workedExampleQuestion: string,
    workedExampleAnswer: string
  ): Promise<void> {
    await this.clickOnElementWithSelector(addStudyGuideSectionButton);
    await this.expectElementToBeVisible(addStudyGuideSectionModalHeading);
    await this.typeInInputField(
      addStudyGuideSectionModalHeading,
      sectionHeading
    );
    await this.clickOnElementWithSelector(addStudyGuideSectionModalContent);
    await this.expectElementToBeVisible(richTextAreaField);
    await this.typeInInputField(richTextAreaField, sectionContent);
    await this.insertWorkedExampleInOpenRte(
      workedExampleQuestion,
      workedExampleAnswer
    );
    await this.clickOnElementWithSelector(addStudyGuideSectionModalSaveButton);
    await this.expectElementToBeVisible(
      addStudyGuideSectionModalSaveButton,
      false
    );

    // Section tiles are 0-indexed, so the new section's index equals the
    // number of sections that existed before it.
    await this.expectElementToBeVisible(
      studyGuideSectionTileSelector(currentNumberOfSections)
    );
    showMessage(
      `Study guide section ${sectionHeading} with a worked example is added.`
    );
  }

  /**
   * Opens the "add study guide section" modal, pastes content longer than the
   * allowed length and checks that the length error shows. The modal is left
   * open; close it with clearContentFieldAndCloseAddSectionModal.
   */
  async checkAddSectionModalShowsLengthError(): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      await this.clickOnElementWithSelector(subtopicExpandHeaderSelector);
      await this.clickOnElementWithSelector(firstSubtopicTile);
      await this.clickOnElementWithSelector(showStudyGuideSectionsList);
    }
    await this.clickOnElementWithSelector(addStudyGuideSectionButton);
    await this.expectElementToBeVisible(addStudyGuideSectionModalHeading);
    await this.typeInInputField(
      addStudyGuideSectionModalHeading,
      'Section Heading'
    );
    await this.clickOnElementWithSelector(addStudyGuideSectionModalContent);
    await this.expectElementToBeVisible(richTextAreaField);

    // Typing more than 6000 characters is slow, so paste them instead.
    await this.page
      .context()
      .grantPermissions(['clipboard-read', 'clipboard-write'], {
        origin: 'http://localhost:8181',
      });
    const sentence =
      'This sentence is 84 characters long. Multiply it by 72 to get more than 6000 chars. ';
    await this.page.evaluate(async text => {
      await navigator.clipboard.writeText(text);
    }, sentence.repeat(72));
    await this.page.locator(richTextAreaField).focus();
    // ControlOrMeta pastes with Control on Linux and Windows and with Cmd on
    // macOS, so the test also passes when run locally on a Mac.
    await this.page.keyboard.press('ControlOrMeta+V');

    await this.expectElementToBeVisible(addStudyGuideSectionContentLengthError);
    // The modal scrolls on its own, so bring the error into view for
    // screenshots.
    await this.page
      .locator(addStudyGuideSectionContentLengthError)
      .scrollIntoViewIfNeeded();
    showMessage('The add section modal shows the content length error.');
  }

  /**
   * Clears the content field of the open "add study guide section" modal,
   * checks that the length error goes away and cancels the modal.
   */
  async clearContentFieldAndCloseAddSectionModal(): Promise<void> {
    await this.clearAllTextFrom(richTextAreaField);
    await this.expectElementToBeVisible(
      addStudyGuideSectionContentLengthError,
      false
    );
    await this.clickOnElementWithSelector(
      addStudyGuideSectionModalCancelButton
    );
    await this.expectElementToBeVisible(
      addStudyGuideSectionModalCancelButton,
      false
    );
  }

  /**
   * Expands a study guide section tile in the subtopic editor.
   * @param {number} index - The 0-based index of the section.
   */
  async expandStudyGuideSectionTile(index: number): Promise<void> {
    await this.clickOnElementWithSelector(studyGuideSectionTileSelector(index));
    await this.expectElementToBeVisible(
      `${studyGuideSectionTileSelector(index)}-expanded`
    );
    await this.expectElementToBeVisible(expandedStudyGuideSectionHeading);
    await this.expectElementToBeVisible(expandedStudyGuideSectionContent);
  }

  /**
   * Opens the heading editor of the expanded study guide section.
   */
  async openSectionHeadingEditor(): Promise<void> {
    await this.clickOnElementWithSelector(editStudyGuideSectionHeadingIcon);
    await this.expectElementToBeVisible(studyGuideSectionHeadingEditor);
  }

  /**
   * Opens the content editor of the expanded study guide section.
   */
  async openSectionContentEditor(): Promise<void> {
    await this.clickOnElementWithSelector(editStudyGuideSectionContentIcon);
    if (this.isViewportAtMobileWidth()) {
      await this.scrollToBottomOfPage();
    }
    await this.expectElementToBeVisible(studyGuideSectionContentEditor);
  }

  /**
   * Deletes a study guide section in the subtopic editor.
   * @param {number} index - The 0-based index of the section.
   */
  async deleteStudyGuideSection(index: number): Promise<void> {
    await this.clickOnElementWithSelector(
      `${studyGuideSectionTileSelector(index)} ${deleteStudyGuideSectionButton}`
    );
    await this.clickOnElementWithSelector(confirmDeleteStudyGuideSectionButton);
    await this.expectElementToBeVisible(
      confirmDeleteStudyGuideSectionButton,
      false
    );
    showMessage(`Study guide section ${index} is deleted.`);
  }

  /**
   * Opens the preview of the subtopic that is open in the subtopic editor.
   */
  async previewStudyGuide(): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      await this.clickOnElementWithSelector(subtopicExpandHeaderSelector);
      await this.clickOnElementWithSelector(firstSubtopicTile);
      await this.clickOnElementWithSelector(mobileOptionsSelector);
      await this.clickOnElementWithSelector(mobileNavbarDropdown);
      await this.clickOnElementWithSelector(topicMobilePreviewTab);
    } else {
      await this.clickOnElementWithSelector(topicPreviewTab);
    }
    await this.expectElementToBeVisible(subtopicPreviewContainer);
    showMessage('Opened the study guide preview.');
  }

  /**
   * Checks that the study guide preview in the topic editor shows the given
   * title and sections. Section content is rendered asynchronously, so each
   * check waits for its text instead of reading the page once.
   * @param {string} studyGuideTitle - The expected title of the study guide.
   * @param {string[][]} studyGuideSections - The expected sections, each given
   * as [heading, content].
   * @param {boolean} expectWorkedExample - Whether the preview should show a
   * worked example.
   */
  async expectSubtopicPreviewToHaveTitleAndSections(
    studyGuideTitle: string,
    studyGuideSections: string[][],
    expectWorkedExample: boolean
  ): Promise<void> {
    await this.expectTextContentToBe(subtopicPreviewTitle, studyGuideTitle);

    for (const [index, section] of studyGuideSections.entries()) {
      if (section.length !== 2) {
        throw new Error(
          `Study guide section ${index + 1} should be [heading, content], ` +
            `but got ${JSON.stringify(section)}.`
        );
      }
      const [heading, content] = section;
      await this.expectTextContentToBe(
        `${subtopicPreviewSection(index)} .card-title`,
        heading
      );
      await this.expectTextContentToContain(
        `${subtopicPreviewSection(index)} .card-content`,
        content
      );
    }

    if (expectWorkedExample) {
      await this.expectElementToBeVisible(
        `${subtopicPreviewContainer} ${expandWorkedExampleButton}`
      );
    }
    showMessage(
      `Study guide preview ${studyGuideTitle} has the expected sections.`
    );
  }

  /**
   * Create a subtopic as a curriculum admin.
   * @param {string} title - The title of the Subtopic.
   * @param {string} urlFragment - The url fragment of the Subtopic.
   * @param {string} topicName - The name of the Topic which storing the new Subtopic.
   */
  async createSubtopicForTopic(
    title: string,
    urlFragment: string,
    topicName: string
  ): Promise<void> {
    await this.openTopicEditor(topicName);
    if (this.isViewportAtMobileWidth()) {
      await this.clickOnElementWithSelector(subtopicReassignHeader);
    }
    await this.clickOnElementWithSelector(addSubtopicButton);
    await this.typeInInputField(subtopicTitleField, title);
    await this.expectElementToBeVisible(subtopicUrlFragmentField);
    await this.typeInInputField(subtopicUrlFragmentField, urlFragment);

    await this.clickOnElementWithSelector(subtopicDescriptionEditorToggle);
    await this.expectElementToBeVisible(richTextAreaField);
    await this.typeInInputField(
      richTextAreaField,
      `Subtopic creation description text for ${title}`
    );

    await this.clickOnElementWithSelector(subtopicPhotoBoxButton);
    await this.expectElementToBeVisible(photoUploadModal);
    await this.uploadFile(curriculumAdminThumbnailImage);
    await this.expectElementToBeVisible(`${uploadPhotoButton}:not([disabled])`);
    await this.clickOnElementWithSelector(uploadPhotoButton);

    await this.expectElementToBeVisible(photoUploadModal, false);
    await this.clickOnElementWithSelector(createSubtopicButton);
    await this.saveTopicDraft(topicName);
    showMessage(`Subtopic ${title} is created.`);
  }

  /**
   * Create a topic in the topics-and-skills dashboard.
   * @param {string} name - The name of the topic.
   * @param {string} urlFragment - The URL fragment for the topic.
   * @returns {Promise<string>} - A promise that resolves to the ID of the created topic.
   */
  async createTopic(
    name: string,
    urlFragment: string,
    isFirstTopic: boolean = false
  ): Promise<string> {
    await this.navigateToTopicAndSkillsDashboardPage();
    let TopicSelectorElement = null;
    if (!isFirstTopic) {
      TopicSelectorElement = await this.expectElementToBeAttachedInDOM(
        desktopTopicSelector,
        this.page,
        10000
      );
    }

    if (!TopicSelectorElement || !this.isViewportAtMobileWidth()) {
      await this.clickOnElementWithSelector(createNewTopicButton);
    } else {
      await this.clickOnElementWithSelector(createNewTopicMobileButton);
    }

    await this.typeInInputField(topicNameField, name);
    await this.expectElementToBeVisible(topicUrlFragmentField);
    await this.typeInInputField(topicUrlFragmentField, urlFragment);
    await this.typeInInputField(topicWebFragmentField, name);
    await this.typeInInputField(
      topicDescriptionField,
      `Topic creation description test for ${name}.`
    );

    await this.clickOnElementWithSelector(photoBoxButton);
    await this.expectElementToBeVisible(photoUploadModal);
    await this.uploadFile(curriculumAdminThumbnailImage);
    await this.expectElementToBeVisible(`${uploadPhotoButton}:not([disabled])`);
    await this.clickOnElementWithSelector(uploadPhotoButton);
    await this.expectElementToBeVisible(photoUploadModal, false);
    await this.clickOnElementWithSelector(createTopicButton);

    await this.expectElementToBeAttachedInDOM('.e2e-test-topics-table');
    await this.openTopicEditor(name);
    await this.expectElementToBeVisible(topicMetaTagInput);
    await this.page.focus(topicMetaTagInput);
    await this.typeInInputField(topicMetaTagInput, 'meta');
    await this.page.keyboard.press('Tab');
    await this.saveTopicDraft(name);
    const topicUrl = this.page.url();
    let topicId = topicUrl
      .replace(/^.*\/topic_editor\//, '')
      .replace(/#\/.*/, '');

    return topicId;
  }

  /**
   * Deletes a story from the stories list.
   * @param {string} storyName - The name of the story to delete.
   */
  async deleteStory(storyName: string): Promise<void> {
    await this.expectStoriesListToContain(storyName);
    await this.page
      .locator(storyRowSelector)
      .filter({hasText: storyName})
      .locator(deleteStoryButtonSelector)
      .click();
    await this.clickOnElementWithText('Delete Story');
  }

  /**
   * Discards the changes made in the story editor.
   */
  async discardStoryChanges(): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      if (
        !(await this.page.locator(mobileSaveStoryChangesDropdown).isVisible())
      ) {
        await this.clickOnElementWithSelector(mobileOptionsSelector);
      }
      const discardOption = this.page
        .locator(mobileStoryEditOptionSelector)
        .filter({hasText: 'Discard Changes'});
      if (!(await discardOption.isVisible())) {
        await this.clickOnElementWithSelector(mobileSaveStoryChangesDropdown);
      }
      await discardOption.click();
    } else {
      const discardToggle = this.page.locator(showDiscardOptionButtonSelector);
      await expect(discardToggle).toBeEnabled();
      await discardToggle.press('Enter');
      await this.clickOnElementWithSelector(discardStoryChangesButtonSelector);
    }

    await this.expectSaveStoryButtonToBeDisabled();
    showMessage('Story changes discarded successfully.');
  }

  /**
   * Edits the details of a chapter.
   * @param {string} chapterName - The name of the chapter.
   * @param {string} description - The description of the chapter.
   * @param change - The new outline or linked exploration ID.
   * @param {string} thumbnailImage - The thumbnail image of the chapter.
   */
  async editChapterDetails(
    chapterName: string,
    description: string,
    change: ChapterOutlineChange | ChapterExplorationIdChange,
    thumbnailImage: string
  ): Promise<void> {
    await this.clearAllTextFrom(chapterTitleField);
    await this.typeInInputField(chapterTitleField, chapterName);
    await this.typeInInputField(chapterDescriptionField, description);

    if ('outline' in change) {
      const outlineEditorSelector = `${chapterOutlineEditorContainer} ${richTextAreaField}`;
      await this.clickOnElementWithSelector(outlineEditorSelector);
      await this.typeInInputField(outlineEditorSelector, change.outline);
      await this.clickOnElementWithSelector(nodeOutlineSaveButton);
    } else {
      await this.clickOnElementWithSelector(editExplorationIdButton);
      const expIdInputLocator = this.page.locator(explorationIdInput);
      await expIdInputLocator.fill(change.explorationId);
      await expIdInputLocator.press('Tab');
      await this.page.waitForSelector(
        `${explorationIdSaveButton}:not([disabled])`
      );
      await this.clickOnElementWithSelector(explorationIdSaveButton);
      await this.expectElementToBeVisible(explorationIdLink);
    }

    await this.clickOnElementWithSelector(chapterPhotoBoxButton);
    await this.clickOnElementWithSelector(resetChapterThumbnailButton);
    await this.uploadFile(thumbnailImage);
    await this.expectElementToBeVisible(`${uploadPhotoButton}:not([disabled])`);
    await this.clickOnElementWithSelector(uploadPhotoButton);
    await this.expectElementToBeVisible(uploadPhotoButton, false);
  }

  /**
   * Function for opening the classroom tile in edit mode.
   * @param {string} classroomName - The name of the classroom to be edited.
   */
  async editClassroom(classroomName: string): Promise<void> {
    await this.navigateToClassroomAdminPage();
    await this.expectElementToBeVisible(classroomTileSelector);
    const classroomTiles = await this.page.$$(classroomTileSelector);

    if (classroomTiles.length === 0) {
      throw new Error('No classrooms are present.');
    }

    let foundClassroom = false;

    for (let i = 0; i < classroomTiles.length; i++) {
      const currentClassroomName = await classroomTiles[i].$eval(
        classroomTileNameSpan,
        element => (element as HTMLSpanElement).innerText.trim()
      );

      if (currentClassroomName === classroomName) {
        await this.clickOnElement(classroomTiles[i]);
        await this.expectElementToBeVisible(editClassroomConfigButton);
        await this.clickOnElementWithSelector(editClassroomConfigButton);
        await this.expectElementToBeVisible(closeClassroomConfigButton);

        foundClassroom = true;
        break;
      }
    }

    if (!foundClassroom) {
      throw new Error(`${classroomName} classroom does not exist.`);
    }
  }

  /**
   * Edits the details of a story.
   * @param {string} title - The new title of the story.
   * @param {string} description - The new description of the story.
   * @param {string} metaTag - The new meta tag of the story.
   * @param {string} urlFragment - The new URL fragment of the story.
   */
  async editStoryDetails(
    title: string,
    description: string,
    metaTag: string,
    urlFragment: string
  ): Promise<void> {
    const fieldValues: [string, string][] = [
      [storyTitleInStoryEditorSelector, title],
      [storyDescriptionInStoryEditorSelector, description],
      [storyMetaTagInput, metaTag],
      [storyUrlFragmentInStoryEditorSelector, urlFragment],
    ];
    for (const [selector, value] of fieldValues) {
      await this.clearAllTextFrom(selector);
      await this.typeInInputField(selector, value);
      await this.expectElementValueToBe(selector, value);
    }
  }

  /**
   * Ensures the chapter list is visible in story editor.
   */
  async expandChapterListInMobile(): Promise<void> {
    if (!this.isViewportAtMobileWidth()) {
      return;
    }
    await this.expectElementToBeVisible(mobileChapterCollapsibleCard);
    if (!(await this.page.locator(addChapterButton).isVisible())) {
      await this.clickOnElementWithSelector(mobileChapterCollapsibleCard);
    }
    await this.expectElementToBeVisible(addChapterButton);
  }

  /**
   * Expands the given header in the mobile viewport.
   * @param {string} header - The header to expand.
   */
  async expandHeaderInMobile(
    header: 'Prerequisite Skills' | 'Acquired Skills'
  ): Promise<void> {
    if (!this.isViewportAtMobileWidth()) {
      return;
    }

    const simplifiedHeader = header.replace(' ', '-').toLowerCase();
    const bodySelector = `.e2e-test-section-body-${simplifiedHeader}`;
    if (await this.page.locator(bodySelector).isVisible()) {
      return;
    }

    await this.clickOnElementWithSelector(
      `.e2e-test-section-header-${simplifiedHeader}`
    );
    await this.expectElementToBeVisible(bodySelector);
  }

  /**
   * Checks if the prerequisite or acquired skill is visible.
   * @param {'prerequisite' | 'acquired'} skillType - The type of the skill.
   * @param {string} skillName - The name of the skill.
   * @param {boolean} visible - Whether the skill should be visible.
   */
  async expectChapterSkillToBeVisible(
    skillType: 'prerequisite' | 'acquired',
    skillName: string,
    visible: boolean = true
  ): Promise<void> {
    const {header, card, mobileCard} = chapterSkillSelectors[skillType];
    await this.expandHeaderInMobile(header);
    const skillCard = this.page
      .locator(this.isViewportAtMobileWidth() ? mobileCard : card)
      .filter({hasText: skillName});
    if (visible) {
      await expect(skillCard).toBeVisible();
    } else {
      await expect(skillCard).toBeHidden();
    }
    showMessage(
      `The ${skillType} skill ${skillName} is ${visible ? 'shown' : 'not shown'} as expected.`
    );
  }

  /**
   * Verifies the order of chapters in the story editor.
   * @param {string[]} expectedOrder - The expected order of chapter titles.
   */
  async expectChaptersOrderToBe(expectedOrder: string[]): Promise<void> {
    await this.expandChapterListInMobile();
    await expect(this.page.locator(chapterTitleSelector)).toHaveText(
      expectedOrder
    );
  }

  /**
   * Checks if the classroom contains a topic with the given name.
   * @param {string} topicName The name of the topic to check for.
   * @returns {Promise<ElementHandle<Element>>} A promise that resolves to the ElementHandle
   * of the topic box if found, or throws an error if not found.
   */
  async expectClassroomToContainTopic(
    topicName: string
  ): Promise<ElementHandle<Element>> {
    await this.expectElementToBeVisible(classroomTopicBoxSelector);

    const topicBoxElements = await this.page.$$(classroomTopicBoxSelector);
    let topicBoxElement: ElementHandle<Element> | null = null;

    for (const element of topicBoxElements) {
      const topicBoxElementText = await element.$eval(
        classroomTopicNameSelector,
        element => element.textContent?.trim()
      );
      if (topicBoxElementText === topicName) {
        topicBoxElement = element;
        break;
      }
    }

    if (!topicBoxElement) {
      throw new Error(`Topic ${topicName} not found in classroom.`);
    }

    return topicBoxElement;
  }

  /**
   * Expects an exploration already present warning.
   */
  async expectExplorationIdAlreadyExistWarning(): Promise<void> {
    const explorationAlreadyPresentMsgSelector = '.e2e-test-invalid-exp-id';
    await this.expectTextContentToBe(
      explorationAlreadyPresentMsgSelector,
      'The given exploration already exists in the story.'
    );
  }

  /**
   * Verifies that the Add Chapter modal displays the expected error prefix.
   */
  async expectNewChapterErrorSpan(errorSpan: string): Promise<void> {
    const error = this.page.locator(newChapterErrorMessageSelector);
    await expect(error).toBeVisible();
    await expect(error).toHaveText(
      new RegExp(`^\\s*${this.escapeRegExp(errorSpan)}`)
    );
  }

  /**
   * Checks if the preview card is visible.
   * @param {string} title - The title of the card.
   * @param {string} description - The description of the card.
   */
  async expectPreviewCardToBeVisible(
    title?: string,
    description?: string
  ): Promise<void> {
    await this.expectElementToBeVisible(chapterPreviewContainerSelector);

    if (title) {
      await this.expectTextContentToBe(thumbnailTitleSelector, title);
    }

    if (description) {
      await this.expectTextContentToBe(
        thumbnailDescriptionSelector,
        description
      );
    }
  }

  async expectSaveStoryButtonToBeDisabled(): Promise<void> {
    if (!this.isViewportAtMobileWidth()) {
      await expect(this.page.locator(saveStoryButton)).toBeDisabled();
      return;
    }
    if (!(await this.page.locator(mobileSaveStoryChangesButton).isVisible())) {
      await this.clickOnElementWithSelector(mobileOptionsSelector);
    }
    await expect(
      this.page.locator(mobileSaveStoryChangesButton)
    ).toBeDisabled();
  }

  /**
   * Checks if the stories list is empty.
   */
  async expectStoriesListToBeEmpty(): Promise<void> {
    await this.expectElementToBeVisible(storyRowSelector, false);
  }

  /**
   * Checks if the stories list contains the given story.
   * @param {string} storyName - The story to check.
   */
  async expectStoriesListToContain(storyName: string): Promise<void> {
    if (
      this.isViewportAtMobileWidth() &&
      !(await this.page.locator(addStoryButton).isVisible())
    ) {
      await this.clickOnElementWithSelector(expandStoryHeaderSelector);
    }
    await expect(
      this.page.locator(storyRowSelector).filter({hasText: storyName})
    ).toBeVisible();
    showMessage(`Story ${storyName} is present in the stories list.`);
  }

  /**
   * Expects a warning message to appear in the chapter editor.
   * @param {RegExp} expectedWarning - The expected warning regex.
   */
  async expectWarningInIndicator(expectedWarning: RegExp): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      if (
        !(await this.page.locator(mobileWarningsToggleSelector).isVisible())
      ) {
        await this.clickOnElementWithSelector(mobileOptionsSelector);
      }
      await this.clickOnElementWithSelector(mobileWarningsToggleSelector);
      await expect(this.page.locator(mobileWarningsBoxSelector)).toContainText(
        expectedWarning
      );
      return;
    }

    await this.page.hover(warningIndicatorSelector);
    await expect(this.page.locator(warningsBoxSelector)).toContainText(
      expectedWarning
    );
  }

  /**
   * Fills the skill info and submits the form.
   * @param {string} skillName The name of the skill.
   * @param {string} reviewMaterial The review material text content.
   * @param {boolean} addWorkedExample Whether to add a worked example.
   */
  async fillSkillInfoAndSubmit(
    skillName: string,
    reviewMaterial: string,
    addWorkedExample: boolean = false
  ): Promise<void> {
    await this.typeInInputField(skillDescriptionField, skillName);
    await this.expectElementToBeVisible(skillReviewMaterialHeader);
    await this.clickOnElementWithSelector(skillReviewMaterialHeader);
    await this.clickOnElementWithSelector(richTextAreaField);
    await this.typeInInputField(richTextAreaField, reviewMaterial);
    if (addWorkedExample) {
      await this.insertWorkedExampleInOpenRte();
    }
    await this.expectElementToBeVisible(
      `${confirmSkillCreationButton}:not([disabled])`
    );
    await this.clickOnElementWithSelector(confirmSkillCreationButton);
    await this.waitForNetworkIdle();
    await this.expectElementToBeVisible(confirmSkillCreationButton, false);
    await this.page.bringToFront();
  }

  /**
   * Function for navigating to the classroom admin page.
   */
  async navigateToClassroomAdminPage(): Promise<void> {
    await this.page.bringToFront();
    await this.waitForNetworkIdle();
    await this.goto(classroomAdminUrl);
  }

  /**
   * Navigate to the question editor tab present in the skills tab.
   */
  async navigateToSkillQuestionEditorTab(): Promise<void> {
    const isMobileWidth = this.isViewportAtMobileWidth();
    const skillQuestionTab = isMobileWidth
      ? mobileSkillQuestionTab
      : desktopSkillQuestionTab;

    if (isMobileWidth) {
      await this.page.waitForFunction(() =>
        window.location.href.includes('skill_editor')
      );
      const currentUrl = new URL(this.page.url());
      const hashParts = currentUrl.hash.split('/');

      if (hashParts.length > 1) {
        hashParts[1] = 'questions';
      } else {
        hashParts.push('questions');
      }
      currentUrl.hash = hashParts.join('/');
      await this.goto(currentUrl.toString());
      // Changing only the URL hash triggers a same-document navigation in
      // the browser (no reload, no re-run of the app's bootstrap code),
      // so the app never re-evaluates the hash to switch tabs. A full
      // reload is required to force the app to re-initialize and pick up
      // the 'questions' tab from the updated hash.
      await this.reloadPage();
    } else {
      await this.expectElementToBeVisible(skillQuestionTab);
      await this.clickAndWaitForNavigation(skillQuestionTab, true);
    }
    await this.expectElementToBeVisible(addQuestionButton);
  }

  /**
   * Navigate to the topic and skills dashboard page.
   */
  async navigateToTopicAndSkillsDashboardPage(): Promise<void> {
    const navigationUtils = new NavigationUtils(this);
    await navigationUtils.navigateToTopicsAndSkillsDashboardPage();
  }

  /**
   * Opens the chapter editor for a given chapter and story.
   * @param {string} chapterName - The name of the chapter.
   * @param {string} storyId - The ID of the story.
   */
  async openChapterEditor(
    chapterName: string,
    storyId?: string
  ): Promise<void> {
    if (storyId) {
      await this.openStoryEditorWithId(storyId);
      await this.expectElementToBeVisible(storyEditorContainerSelector);
    }
    await this.expandChapterListInMobile();
    const chapter = this.page.locator(chapterTitleSelector, {
      hasText: new RegExp(`^\\s*${this.escapeRegExp(chapterName)}\\s*$`),
    });
    await chapter.click({timeout: 60000});
    await this.page.waitForSelector(chapterEditorContainerSelector, {
      state: 'visible',
      timeout: 60000,
    });
    showMessage(`Chapter ${chapterName} opened in chapter editor.`);

    if (this.isViewportAtMobileWidth()) {
      const cardHeaders = this.page.locator(
        mobileCollapsibleCardHeaderSelector
      );
      for (const index of [4, 3, 2, 1]) {
        await cardHeaders.nth(index).click();
      }
    }
  }

  /**
   * Open the skill editor page for a skill.
   * @param {string} skillName - The name of the skill to be opened in the editor.
   */
  async openSkillEditor(skillName: string): Promise<void> {
    const skillSelector = this.isViewportAtMobileWidth()
      ? mobileSkillSelector
      : desktopSkillSelector;
    await this.page.bringToFront();
    await this.navigateToTopicAndSkillsDashboardPage();
    await this.clickOnElementWithSelector(skillsTab);
    await this.expectElementToBeVisible(skillSelector);
    await this.clickOnElementWithSelectorAndText(skillSelector, skillName);
    await this.expectElementToBeVisible(skillEditorCollapsibleCard);

    expect(this.page.url()).toContain('/skill_editor/');
  }

  /**
   * Adds a misconception in the skill editor.
   * @param {string} misconceptionName - The name of the misconception.
   * @param {string} notes - Notes for question creators.
   * @param {string} feedback - Feedback for the misconception.
   * @param {boolean} optional - Whether the misconception is optional.
   */
  async addMisconception(
    misconceptionName: string,
    notes: string,
    feedback: string,
    optional: boolean = false
  ): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      const isAddButtonVisible = await this.page
        .locator(addButtonSelector)
        .isVisible();
      if (!isAddButtonVisible) {
        await this.clickOnElementWithSelector(addMisconceptionHeaderSelector);
      }
    }
    await this.clickOnElementWithSelector(addButtonSelector);
    await this.expectElementToBeVisible(addMisconceptionModalSelector);
    await this.typeInInputField(nameFieldSelector, misconceptionName);

    await this.typeInInputField(
      '.e2e-test-notes-textarea div.e2e-test-rte',
      notes
    );
    await this.typeInInputField(
      '.e2e-test-feedback-textarea div.e2e-test-rte',
      feedback
    );

    if (optional) {
      await this.clickOnElementWithSelector(optionalMisconceptionToggle);
    }

    await this.clickOnElementWithSelector(saveMisconceptionButton);
    await this.expectElementToBeVisible(addMisconceptionModalSelector, false);
    showMessage(`Misconception "${misconceptionName}" added successfully.`);
  }

  /**
   * Open the topic editor page for a topic.
   * @param {string} topicName - The name of the topic to be opened in the editor.
   */
  async openTopicEditor(topicName: string): Promise<void> {
    const topicNameSelector = this.isViewportAtMobileWidth()
      ? mobileTopicSelector
      : desktopTopicSelector;
    await this.navigateToTopicAndSkillsDashboardPage();
    await this.clickOnElementWithSelector(topicsTab);
    await this.expectElementToBeVisible(topicNameSelector);

    await Promise.all([
      this.clickOnElementWithSelectorAndText(topicNameSelector, topicName),
      this.page.waitForNavigation(),
    ]);

    expect(this.page.url()).toContain('/topic_editor/');
  }

  /**
   * Previews the chapter card.
   */
  async previewChapterCard(): Promise<void> {
    await this.clickOnElementWithSelector(showChapterPreviewButton);

    await this.expectElementToBeVisible(chapterPreviewContainerSelector);
  }

  /**
   * Opens a story editor from its topic editor story list.
   *
   * @param storyName - The story to edit.
   * @param topicName - The topic containing the story.
   */
  async openStoryEditor(storyName: string, topicName?: string): Promise<void> {
    if (topicName) {
      await this.openTopicEditor(topicName);
    }

    // Topic editor data is loaded asynchronously after the route navigation,
    // particularly on mobile where the story section is rendered lazily.
    await this.waitForPageToFullyLoad();

    if (this.isViewportAtMobileWidth()) {
      const storyTitles = this.page.locator(storyTitleSelector);
      if (
        !(await storyTitles
          .first()
          .isVisible()
          .catch(() => false))
      ) {
        const cards = this.page.locator(mobileCollapsibleCardHeaderSelector);
        // Story summaries can arrive a few seconds after the topic editor
        // route has loaded, so wait for all collapsible sections to render.
        await expect(cards).toHaveCount(4, {timeout: 60000});
        await cards.nth(3).click();
      }
    }

    const story = this.page
      .locator(storyTitleSelector)
      .filter({hasText: storyName})
      .first();
    await expect(story).toBeVisible({timeout: 60000});
    await Promise.all([this.page.waitForURL(/story_editor/), story.click()]);
    await this.expectElementToBeVisible(storyEditorContainerSelector);
  }

  /**
   * Publishes a topic draft.
   * @param {string} topicName - Optional. If not provided, the topic editor will be opened.
   */
  async publishDraftTopic(topicName: string): Promise<void> {
    await this.openTopicEditor(topicName);
    if (this.isViewportAtMobileWidth()) {
      await this.clickOnElementWithSelector(mobileOptionsSelector);
      await this.clickOnElementWithSelector(mobileSaveTopicDropdown);
      await this.expectElementToBeVisible(mobilePublishTopicButton);
      await this.clickOnElementWithSelector(mobilePublishTopicButton);
      await this.expectElementToBeVisible(mobilePublishTopicButton, false);
    } else {
      await this.clickOnElementWithSelector(publishTopicButton);

      await this.expectElementToBeVisible(publishTopicButton, false);
    }
  }

  /**
   * Publish a story.
   */
  async publishStoryDraft(): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      await this.expectElementToBeVisible(mobileSaveStoryChangesDropdown);
      await this.clickOnElementWithSelector(mobileSaveStoryChangesDropdown);
      await this.expectElementToBeVisible(mobilePublishStoryButton);
      await this.clickOnElementWithSelector(mobilePublishStoryButton);

      await this.page.waitForFunction((selector: string) => {
        const element = document.querySelector(selector);
        return element?.textContent?.trim() === 'Unpublish Story';
      }, mobilePublishStoryButton);
    } else {
      await this.expectElementToBeVisible(
        `${publishStoryButton}:not([disabled])`
      );
      await this.clickOnElementWithSelector(publishStoryButton);
      await this.expectElementToBeVisible(unpublishStoryButton);
    }
  }

  /**
   * Removes a prerequisite or acquired skill from the chapter.
   * @param {'prerequisite' | 'acquired'} skillType - The type of the skill.
   * @param {string} skillName - The name of the skill to remove.
   */
  async removeSkillFromChapter(
    skillType: 'prerequisite' | 'acquired',
    skillName: string
  ): Promise<void> {
    const {header, card, mobileCard, removeButton} =
      chapterSkillSelectors[skillType];
    await this.expandHeaderInMobile(header);
    const skillCard = this.page
      .locator(this.isViewportAtMobileWidth() ? mobileCard : card)
      .filter({hasText: skillName});
    await skillCard.locator(removeButton).click();
    await expect(skillCard).toBeHidden();
    showMessage(`Removed ${skillType} skill: ${skillName}`);
  }

  /**
   * Reorders chapters by dragging one chapter before another.
   * @param chapterName - Name of the chapter to drag.
   * @param targetChapterName - Name of the chapter to drop before.
   */
  async reorderChapters(
    chapterName: string,
    targetChapterName: string
  ): Promise<void> {
    await this.expandChapterListInMobile();
    const chapterItems = this.page.locator(chapterDragItemSelector);
    const sourceItem = chapterItems.filter({
      has: this.page.locator(chapterTitleSelector, {hasText: chapterName}),
    });
    const targetItem = chapterItems.filter({
      has: this.page.locator(chapterTitleSelector, {
        hasText: targetChapterName,
      }),
    });
    await sourceItem.scrollIntoViewIfNeeded();
    const sourceBox = await sourceItem.boundingBox();
    const targetBox = await targetItem.boundingBox();
    if (!sourceBox || !targetBox) {
      throw new Error(
        `Could not find chapter "${chapterName}" or "${targetChapterName}".`
      );
    }

    const sourceX = sourceBox.x + sourceBox.width / 2;
    const sourceY = sourceBox.y + sourceBox.height / 2;
    const targetX = targetBox.x + targetBox.width / 2;
    const targetY = targetBox.y + targetBox.height / 4;

    await this.page.mouse.move(sourceX, sourceY);
    await this.page.mouse.down();
    await this.page.mouse.move(sourceX, sourceY - 30, {steps: 8});
    await this.page.mouse.move(targetX, targetY, {steps: 30});
    await this.page.mouse.up();

    await expect(this.page.locator(chapterDragAnimationSelector)).toHaveCount(
      0
    );
    showMessage(`Dragged "${chapterName}" above "${targetChapterName}".`);
  }

  /**
   * Save a story.
   */
  async saveStoryDraft(): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      const isMobileSaveButtonVisible = await this.isElementVisible(
        mobileSaveStoryChangesButton
      );
      if (!isMobileSaveButtonVisible) {
        await this.clickOnElementWithSelector(mobileOptionsSelector);
      }
      await this.expectElementToBeVisible(mobileSaveStoryChangesButton);
      await this.clickOnElementWithSelector(mobileSaveStoryChangesButton);
    } else {
      await this.expectElementToBeVisible(saveStoryButton);
      await this.clickOnElementWithSelector(saveStoryButton);
    }
    await this.typeInInputField(
      saveChangesMessageInput,
      'Test saving story as curriculum admin.'
    );
    await this.expectElementToBeVisible(
      `${closeSaveModalButton}:not([disabled])`
    );
    const saveResponsePromise = this.page.waitForResponse(
      response =>
        response.request().method() === 'PUT' &&
        /\/story_editor_handler\/data\/[^/?]+/.test(response.url())
    );
    await this.clickOnElementWithSelector(closeSaveModalButton);
    const saveResponse = await saveResponsePromise;
    expect(saveResponse.ok()).toBe(true);
    await this.expectElementToBeVisible(modalDiv, false);
  }

  /**
   * Save a topic as a curriculum admin.
   * @param {string} topicName - The name of the Topic whose draft is to be saved.
   */
  async saveTopicDraft(topicName?: string): Promise<void> {
    await this.expectElementToBeVisible(modalDiv, false);
    if (this.isViewportAtMobileWidth()) {
      await this.clickOnElementWithSelector(mobileOptionsSelector);
      await this.clickOnElementWithSelector(mobileSaveTopicButton);
      await this.expectElementToBeVisible('oppia-topic-editor-save-modal');
      await this.typeInInputField(
        saveChangesMessageInput,
        'Test saving topic as curriculum admin.'
      );
      await this.expectElementToBeVisible(
        `${closeSaveModalButton}:not([disabled])`
      );
      await this.clickOnElementWithSelector(closeSaveModalButton);
      await this.expectElementToBeVisible(
        'oppia-topic-editor-save-modal',
        false
      );
      if (topicName) {
        await this.openTopicEditor(topicName);
      }
    } else {
      await this.clickOnElementWithSelector(saveTopicButton);

      await this.expectElementToBeVisible(modalDiv);
      await this.typeInInputField(
        saveChangesMessageInput,
        'Test saving topic as curriculum admin.'
      );
      await this.expectElementToBeVisible(
        `${closeSaveModalButton}:not([disabled])`
      );
      await this.clickOnElementWithSelector(closeSaveModalButton);
      await this.expectElementToBeVisible(modalDiv, false);
    }
  }

  /**
   * Toggles the "Show practice tab to learners" in Topic Editor.
   */
  async togglePracticeTabCheckbox(): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      await this.expectElementToBeVisible(subtopicExpandHeaderSelector);
      await this.clickOnElementWithSelector(subtopicExpandHeaderSelector);
    }
    try {
      await this.clickOnElementWithSelector(practiceTabToggle);

      await this.page.waitForFunction(
        (selector: string) => {
          const element = document.querySelector(selector);
          return (element as HTMLInputElement).checked === true;
        },
        practiceTabToggle,
        {timeout: 60000}
      );
    } catch (error) {
      console.error(error instanceof Error ? error.stack : error);
      throw error;
    }
  }

  /**
   * Opens the story editor for the given story, optionally navigating via topicName.
   * @param {string} storyName - The name of the story.
   * @param {string} topicName - Optional topic name to open first.
   */
  async openStoryEditorInTopicEditorPage(
    storyName: string,
    topicName?: string
  ): Promise<void> {
    if (topicName) {
      await this.openTopicEditor(topicName);
    }

    if (this.isViewportAtMobileWidth()) {
      const storyListVisible = await this.isElementVisible(
        storyTitleSelector,
        true,
        2000
      );
      if (!storyListVisible) {
        await this.expectElementToBeVisible(
          mobileCollapsibleCardHeaderSelector
        );
        const elements = await this.page.$$(
          mobileCollapsibleCardHeaderSelector
        );
        if (elements.length < 4) {
          throw new Error('Not enough collapsible cards found');
        }
        // 4th collapsible card is for stories.
        await elements[3].click();
      }
    }

    await this.page.waitForSelector(storyTitleSelector);
    const storyTitles = this.page.locator(storyTitleSelector);
    const count = await storyTitles.count();

    for (let i = 0; i < count; i++) {
      const titleLocator = storyTitles.nth(i);
      const title = (await titleLocator.textContent())?.trim();

      if (title === storyName) {
        await titleLocator.click();
        await this.expectElementToBeVisible(storyEditorContainerSelector);
        return;
      }
    }

    throw new Error(`Story "${storyName}" not found.`);
  }

  /**
   * Navigates to the skill's question preview tab.
   */
  async navigateToQuestionPreviewTab(): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      const currentUrl = new URL(this.page.url());
      const hashParts = currentUrl.hash.split('/');

      if (hashParts.length > 1) {
        hashParts[1] = 'preview';
      } else {
        hashParts.push('preview');
      }
      currentUrl.hash = hashParts.join('/');
      await this.goto(currentUrl.toString());
      await this.reloadPage();
    } else {
      await this.expectElementToBeVisible(questionPreviewTab);
      await this.page.waitForSelector(questionPreviewTab);
      await this.clickAndWaitForNavigation(questionPreviewTab, true);
    }

    await this.expectElementToBeVisible(skillPreviewContainerSelector);
  }

  /**
   * Previews a question in the skill preview tab.
   * @param {string} questionText - The text of the question to preview.
   */
  async previewQuestion(questionText: string): Promise<void> {
    await this.expectElementToBeVisible(questionTextInput);
    await this.clearAllTextFrom(questionTextInput);
    await this.typeInInputField(questionTextInput, questionText);
    await this.page.keyboard.press('Enter');

    await this.expectElementValueToBe(questionTextInput, questionText);
  }

  /**
   * Checks that the previewed question text contains the expected text.
   * @param {string} expectedText - The expected question text.
   */
  async expectPreviewQuestionText(expectedText: string): Promise<void> {
    await this.expectTextContentToContain(
      questionContentSelector,
      expectedText
    );
  }

  /**
   * Verifies that the chapter's displayed Exploration ID matches the expected ID.
   */
  async expectChapterExplorationIdToBe(explorationId: string): Promise<void> {
    await this.expectElementToBeVisible(explorationIdLink);
    const actualExplorationId = (
      await this.page.locator(explorationIdLink).textContent()
    )?.trim();
    if (actualExplorationId !== explorationId) {
      throw new Error(
        `Expected chapter exploration ID to be "${explorationId}", but found "${actualExplorationId}".`
      );
    }
  }

  /**
   * Expects the chapter preview to have the given title and description.
   * @param {string} chapterName - The expected chapter title.
   * @param {string} explanation - The expected chapter description.
   */
  async expectChapterPreviewToHave(
    chapterName: string,
    explanation: string
  ): Promise<void> {
    await this.page.waitForSelector(titleSelector);
    await this.page.waitForSelector(descriptionSelector);

    const title = await this.page.$eval(
      titleSelector,
      el => el.textContent?.trim() ?? ''
    );
    const description = await this.page.$eval(
      descriptionSelector,
      el => el.textContent?.trim() ?? ''
    );

    if (title !== chapterName) {
      throw new Error(`Expected title to be ${chapterName} but found ${title}`);
    }

    if (description !== explanation) {
      throw new Error(
        `Expected description to be ${explanation} but found ${description}`
      );
    }
  }

  /**
   * Checks that the previewed question renders the expected interaction type.
   * @param {string} expectedType - The expected interaction type.
   */
  async expectPreviewInteractionType(expectedType: string): Promise<void> {
    let selector: string;
    switch (expectedType) {
      case 'Numeric Input':
        selector = numericInputInteractionField;
        break;
      default:
        throw new Error(`Unsupported interaction type: ${expectedType}`);
    }

    await this.page.waitForSelector(selector);
    const element = await this.page.$(selector);
    if (!element) {
      throw new Error(
        `Expected to find element for interaction type "${expectedType}", but it was not found`
      );
    }
  }

  /**
   * Fills out the Add Chapter modal without saving it.
   * @param {string} chapterName - The chapter title.
   * @param {string} explorationId - The exploration ID.
   * @param {string} storyName - The story name.
   * @param {string} topicName - The topic name.
   */
  async addChapterWithoutSaving(
    chapterName: string,
    explorationId: string,
    storyName: string,
    topicName: string
  ): Promise<void> {
    await this.openStoryEditorInTopicEditorPage(storyName, topicName);

    if (this.isViewportAtMobileWidth()) {
      await this.waitForStaticAssetsToLoad();
      const addChapterButtonElement = await this.page.$(addChapterButton);
      if (!addChapterButtonElement) {
        await this.clickOnElementWithSelector(mobileChapterCollapsibleCard);
      }
    }
    await this.clickOnElementWithSelector(addChapterButton);
    await this.typeInInputField(newChapterTitleField, chapterName);
    await this.typeInInputField(newChapterExplorationIdField, explorationId);

    await this.clickOnElementWithSelector(newChapterPhotoBoxButton);
    await this.uploadFile(curriculumAdminThumbnailImage);
    await this.page.waitForSelector(`${uploadPhotoButton}:not([disabled])`);
    await this.clickOnElementWithSelector(uploadPhotoButton);

    await this.page.waitForSelector(photoUploadModal, {state: 'hidden'});
  }

  /**
   * Clicks on the save new chapter button in the Add Chapter modal.
   */
  async clickOnSaveNewChapterButton(): Promise<void> {
    await this.expectElementToBeVisible(createChapterButton);
    await this.clickOnElementWithSelector(createChapterButton);

    await Promise.race([
      this.page.waitForSelector(createChapterButton, {state: 'hidden'}),
      this.page.waitForSelector(newChapterErrorMessageSelector, {
        state: 'visible',
      }),
    ]);
  }

  /**
   * Checks if the question is visible in the questions tab.
   * @param {string} question - The question text to check.
   */
  async expectQuestionToBeVisible(
    question: string
  ): Promise<ElementHandle<Element>> {
    await this.page.waitForFunction(
      ({selector, expectedText}: {selector: string; expectedText: string}) => {
        const elements = document.querySelectorAll(selector);
        return Array.from(elements).some(
          el => el.textContent?.trim() === expectedText
        );
      },
      {selector: questionTextSelector, expectedText: question},
      {timeout: 30000}
    );

    const questionElements = await this.page.$$(questionTextSelector);
    let requiredQuestionElement: ElementHandle<Element> | null = null;
    for (const questionElement of questionElements) {
      const questionText = await questionElement.evaluate(el =>
        el.textContent?.trim()
      );
      if (questionText === question) {
        requiredQuestionElement = questionElement;
        break;
      }
    }

    if (!requiredQuestionElement) {
      throw new Error(`Question ${question} not found.`);
    }

    showMessage(`Question ${question} is visible.`);
    return requiredQuestionElement;
  }

  /**
   * Checks that the question is NOT visible in the questions tab.
   * @param {string} question - The question text to check for absence.
   */
  async expectQuestionToNotBeVisible(question: string): Promise<void> {
    await this.page.waitForFunction(
      ({selector, text}: {selector: string; text: string}) => {
        const elements = document.querySelectorAll(selector);
        return Array.from(elements).every(
          el => el.textContent?.trim() !== text
        );
      },
      {selector: questionTextSelector, text: question},
      {timeout: 30000}
    );
  }

  /**
   * Opens the question editor for the given question.
   * @param {string} question - The question text to open.
   */
  async openQuestionEditor(question: string): Promise<void> {
    const questionElement = await this.expectQuestionToBeVisible(question);

    await this.waitForElementToStabilize(questionElement);
    await questionElement.click();
    await this.expectElementToBeVisible(addQuestionButton, false);
    await this.expectElementToBeVisible(questionDifficultyHeaderSelector);
  }

  /**
   * Checks if a skill is visible in the skill selection modal.
   * @param {string} skillName - The skill name to check.
   * @param {boolean} visible - Whether the skill should be visible.
   */
  async expectSkillInSkillSelectionModalToBeVisible(
    skillName: string,
    visible: boolean = true
  ): Promise<ElementHandle | null> {
    await this.waitForPageToFullyLoad();
    await this.expectElementToBeVisible(skillSelectionModalSelector);
    const skillVisible = await this.isElementVisible(
      skillSelectionItemSelector
    );
    if (!skillVisible) {
      if (visible) {
        throw new Error(
          `Skill ${skillName} is not visible in the skill selection modal.`
        );
      }
      showMessage(
        `Skill ${skillName} is not visible in the skill selection modal.`
      );
      return null;
    }

    const skillElements = await this.page.$$(skillSelectionItemSelector);
    for (const skillElement of skillElements) {
      const foundSkillName = await skillElement.evaluate((el: Element) =>
        el.textContent?.trim()
      );
      if (foundSkillName === skillName) {
        if (visible) {
          showMessage(
            `Skill ${skillName} is visible in the skill selection modal.`
          );
          return skillElement;
        }
        throw new Error(
          `Skill ${skillName} is visible in the skill selection modal, expected not to be.`
        );
      }
    }

    if (visible) {
      throw new Error(
        `Skill ${skillName} not found in the skill selection modal.`
      );
    }
    showMessage(
      `Skill ${skillName} is not visible in the skill selection modal.`
    );
    return null;
  }

  /**
   * Fills the skill name in the skill selection modal.
   * @param {string} skillName - The skill name to enter.
   */
  async fillSkillNameInSkillSelectionModal(skillName: string): Promise<void> {
    await this.expectElementToBeVisible(skillNameInputSelector);
    await this.typeInInputField(skillNameInputSelector, skillName);
    await this.expectElementValueToBe(skillNameInputSelector, skillName);
  }

  /**
   * Selects the skill with the given name and clicks on "Done" in the Skill Selection Modal.
   * @param {string} skillName - The name of the skill to select.
   */
  async selectSkillAndClickOnDoneInSkillSelectionModal(
    skillName: string
  ): Promise<void> {
    const skillElement =
      await this.expectSkillInSkillSelectionModalToBeVisible(skillName);

    if (!skillElement) {
      throw new Error(`Skill ${skillName} not found in Skill Selection Modal`);
    }
    const radioInnerCircleSelectorElement = await skillElement.waitForSelector(
      radioInnerCircleContainerSelector
    );

    if (!radioInnerCircleSelectorElement) {
      throw new Error('Radio inner circle selector not found');
    }

    await radioInnerCircleSelectorElement.click();

    await this.clickOnElementWithSelector(confirmSkillSelectionButtonSelector);
    await this.expectElementToBeVisible(
      confirmSkillSelectionButtonSelector,
      false
    );
  }

  /**
   * Links another skill to the currently open question.
   * @param {string} skillName - Name of the skill to be linked.
   */
  async linkAnotherSkillToQuestion(skillName: string): Promise<void> {
    await this.expectElementToBeVisible(questionDifficultyHeaderSelector);

    await this.expectElementToBeVisible(linkAnotherSkillToQuestionButton);
    await this.clickOnElementWithSelector(linkAnotherSkillToQuestionButton);
    await this.fillSkillNameInSkillSelectionModal(skillName);
    await this.selectSkillAndClickOnDoneInSkillSelectionModal(skillName);
    await this.expectElementToBeVisible(successToastSelector);
    await this.page.waitForFunction(
      ({selector, expectedText}: {selector: string; expectedText: string}) => {
        const elements = document.querySelectorAll(selector);
        return Array.from(elements).some(
          el => el.textContent?.trim() === expectedText
        );
      },
      {selector: skillLinkageDescriptionSelector, expectedText: skillName}
    );
  }

  /**
   * Verifies that the save question button is disabled.
   */
  async expectSaveQuestionButtonDisabled(): Promise<void> {
    await this.page.waitForFunction((selector: string) => {
      const btn = document.querySelector(selector) as HTMLButtonElement | null;
      return btn !== null && btn.disabled;
    }, saveQuestionButton);
  }

  /**
   * Saves the question and expects the commit modal to appear.
   * @param {string} commitMessage - The commit message for the question edit.
   */
  async saveQuestionAndExpectCommitModal(commitMessage: string): Promise<void> {
    await this.clickOnElementWithSelector(saveQuestionButton);

    await this.expectElementToBeVisible(saveChangesMessageInput);
    await this.typeInInputField(saveChangesMessageInput, commitMessage);
    await this.clickOnElementWithSelector(closeSaveModalButton);

    await this.expectElementToBeVisible(saveQuestionButton, false);
    await this.expectElementToBeVisible(successToastSelector);

    await this.expectElementToBeVisible(questionContainerSelector);
  }

  /**
   * Deletes the given question from the question list.
   * @param {string} questionText - The text of the question to delete.
   */
  async deleteQuestion(questionText: string): Promise<void> {
    await this.page.waitForSelector(editQuestionButtons);
    const buttons = await this.page.$$(editQuestionButtons);

    for (const button of buttons) {
      await button.waitForSelector(questionTextSelector);
      const text = await button.$eval(
        questionTextSelector,
        el => el.textContent
      );
      if (text !== questionText) {
        continue;
      }

      await button.waitForSelector(linkOffIcon);
      const deleteButton = await button.$(linkOffIcon);
      if (!deleteButton) {
        throw new Error(
          `Link off icon not found for question "${questionText}"`
        );
      }

      await this.waitForElementToBeClickable(deleteButton);
      await deleteButton.click();

      await this.page.waitForSelector(modalDiv, {state: 'visible'});
      await this.clickOnElementWithSelector(
        removeQuestionConfirmationButtonSelector
      );
      await this.page.waitForSelector(modalDiv, {state: 'hidden'});
      return;
    }

    throw new Error(`Question "${questionText}" not found`);
  }

  /**
   * Navigates to the skills tab in the topics and skills dashboard.
   */
  async navigateToSkillsTab(): Promise<void> {
    await this.expectElementToBeVisible(skillsTab);
    await this.clickOnElementWithSelector(skillsTab);
  }

  /**
   * Checks that a topic is listed in the Topics and Skills Dashboard.
   * @param {string} topicName - The name of the topic.
   */
  async expectTopicInTopicsAndSkillsDashboard(
    topicName: string
  ): Promise<void> {
    await this.navigateToTopicAndSkillsDashboardPage();
    await this.clickOnElementWithSelector(topicsTab);
    const topicSelector = this.isViewportAtMobileWidth()
      ? mobileTopicSelector
      : desktopTopicSelector;
    await expect(
      this.page.locator(topicSelector).filter({hasText: topicName}).first()
    ).toBeVisible();
    showMessage(`Topic "${topicName}" is in the Topics and Skills Dashboard.`);
  }

  /**
   * Checks that a skill is listed in the Topics and Skills Dashboard.
   * @param {string} skillName - The description of the skill.
   */
  async expectSkillInTopicsAndSkillsDashboard(
    skillName: string
  ): Promise<void> {
    await this.navigateToTopicAndSkillsDashboardPage();
    await this.navigateToSkillsTab();
    const skillSelector = this.isViewportAtMobileWidth()
      ? mobileSkillSelector
      : desktopSkillSelector;
    await expect(
      this.page.locator(skillSelector).filter({hasText: skillName}).first()
    ).toBeVisible();
    showMessage(`Skill "${skillName}" is in the Topics and Skills Dashboard.`);
  }

  /**
   * Checks if the topic name field is disabled as a topic manager cannot edit
   * the topic name of unassigned topics.
   */
  async expectTopicNameFieldDisabled(): Promise<void> {
    const topicNameInput = this.page.locator(topicEditorTopicNameField);
    await expect(topicNameInput).toBeDisabled();
    showMessage('Verified: Topic name field is disabled as expected.');
  }

  /**
   * Opens the story editor page with the given story ID.
   * @param {string} storyId - The ID of the story to open.
   */
  async openStoryEditorWithId(storyId: string): Promise<void> {
    await this.goto(`${testConstants.URLs.BaseURL}/story_editor/${storyId}`);
  }

  /**
   * Checks that the "Create Topic" button is not present as a topic manager
   * cannot create topics.
   */
  async expectCreateTopicButtonNotPresent(): Promise<void> {
    const isMobileViewport = this.isViewportAtMobileWidth();
    const createTopicButtonSelector = isMobileViewport
      ? createNewTopicMobileButton
      : createNewTopicButton;
    await expect(this.page.locator(createTopicButtonSelector)).toHaveCount(0);
    showMessage('Create topic button is not present as expected.');
  }

  /**
   * Verifies the absence of the delete button for a given topic as a topic
   * manager cannot delete a topic.
   * @param {string} topicName - The name of the topic to check.
   */
  async verifyAbsenceOfDeleteTopicButtonInTopic(
    topicName: string
  ): Promise<void> {
    const isMobile = this.isViewportAtMobileWidth();
    const itemLocator = isMobile
      ? this.page.locator('.topic-item').filter({
          has: this.page.locator(mobileTopicSelector, {hasText: topicName}),
        })
      : this.page.locator('tr').filter({
          has: this.page.locator(desktopTopicSelector, {hasText: topicName}),
        });
    await expect(itemLocator.first()).toBeVisible();

    const optionsButton = itemLocator
      .first()
      .locator(isMobile ? mobileTopicEditBox : desktopTopicEditBox);
    await optionsButton.click();

    await expect(
      itemLocator.first().locator('.topic-edit-options')
    ).toBeVisible();

    const deleteButtonLocator = itemLocator
      .first()
      .locator(isMobile ? mobileDeleteTopicButton : desktopDeleteTopicButton);
    await expect(deleteButtonLocator).toHaveCount(0);
    showMessage(`Delete button is not available in the topic "${topicName}".`);
  }

  /**
   * Checks that the "Create Skill" button is not present as a topic manager
   * cannot create skills.
   */
  async expectCreateSkillButtonNotPresent(): Promise<void> {
    const isMobileViewport = this.isViewportAtMobileWidth();
    const createSkillButtonSelector = isMobileViewport
      ? mobileCreateNewSkillButton
      : desktopCreateNewSkillButtonCircle;
    await expect(this.page.locator(createSkillButtonSelector)).toHaveCount(0);
    showMessage('Create skill button is not present as expected.');
  }

  /**
   * Verifies the absence of the delete button for a given skill as a topic
   * manager cannot delete a skill.
   * @param {string} skillName - The name of the skill to check.
   */
  async verifyAbsenceOfDeleteSkillButtonInSkill(
    skillName: string
  ): Promise<void> {
    const isMobile = this.isViewportAtMobileWidth();
    const itemLocator = isMobile
      ? this.page.locator('.e2e-test-mobile-skill-item').filter({
          has: this.page.locator(mobileSkillSelector, {hasText: skillName}),
        })
      : this.page.locator('.e2e-test-skill-item').filter({
          has: this.page.locator(desktopSkillSelector, {hasText: skillName}),
        });
    await expect(itemLocator.first()).toBeVisible();

    const optionsButton = itemLocator
      .first()
      .locator(isMobile ? mobileSkillEditBox : desktopSkillEditBox);
    await optionsButton.click();

    await expect(
      itemLocator.first().locator('.skill-edit-options')
    ).toBeVisible();

    const deleteButtonLocator = itemLocator
      .first()
      .locator(isMobile ? mobileDeleteSkillButton : desktopDeleteSkillButton);
    await expect(deleteButtonLocator).toHaveCount(0);
    showMessage(`Delete button is not available in the skill "${skillName}".`);
  }

  /**
   * Escapes special regular expression characters in a string.
   * @param {string} value - The string to escape.
   * @returns {string} The escaped string safe for use in a RegExp.
   */
  private escapeRegExp(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  /**
   * Returns a locator for the skill card matching the exact skill description.
   * @param {string} skillName - The skill description to match.
   */
  private getSkillItemLocator(skillName: string): Locator {
    const isMobile = this.isViewportAtMobileWidth();
    const escapedName = this.escapeRegExp(skillName);
    const exactTextPattern = new RegExp(`^\\s*${escapedName}\\s*$`);
    return this.page
      .locator(isMobile ? mobileSkillItemSelector : desktopSkillItemSelector)
      .filter({
        has: this.page.locator(
          isMobile ? mobileSkillSelector : desktopSkillSelector,
          {hasText: exactTextPattern}
        ),
      })
      .first();
  }

  /**
   * Navigates to the skills tab, locates the given skill item, and opens its
   * options menu.
   * @param {string} skillName - The name of the skill.
   */
  private async openSkillOptionsMenu(skillName: string): Promise<Locator> {
    const isMobile = this.isViewportAtMobileWidth();
    await this.navigateToTopicAndSkillsDashboardPage();
    await this.navigateToSkillsTab();

    const skillItem = this.getSkillItemLocator(skillName);
    await expect(skillItem).toBeVisible();

    const optionsButton = skillItem.locator(
      isMobile ? mobileSkillEditBox : desktopSkillEditBox
    );
    await expect(optionsButton).toBeVisible();
    await optionsButton.click();

    return skillItem;
  }

  /**
   * Assigns a skill to a topic from the skills dashboard.
   * @param {string} skillName - The name of the skill to assign.
   * @param {string} topicName - The name of the topic to assign the skill to.
   */
  async assignSkillToTopic(
    skillName: string,
    topicName: string
  ): Promise<void> {
    const isMobile = this.isViewportAtMobileWidth();
    const skillItem = await this.openSkillOptionsMenu(skillName);

    const assignButton = isMobile
      ? skillItem.locator(assignSkillButtonMobile).first()
      : skillItem
          .locator(`.skill-edit-options ${assignSkillButtonDesktop}`)
          .first();
    await expect(assignButton).toBeVisible();
    await assignButton.click();

    const escapedTopic = this.escapeRegExp(topicName);
    const topicOption = this.page
      .locator(topicNameInSelectModalSelector)
      .filter({hasText: new RegExp(`^\\s*${escapedTopic}\\s*$`)})
      .first();
    await expect(topicOption).toBeVisible();
    await topicOption.click();

    const confirmButton = this.page.locator(confirmMoveButton);
    await expect(confirmButton).toBeVisible();
    await confirmButton.click();
    await expect(confirmButton).toBeHidden();
  }

  /**
   * Unassigns a skill from a topic in the skills dashboard.
   * @param {string} skillName - The name of the skill to unassign.
   * @param {string} topicName - The name of the topic to unassign from.
   */
  async unassignSkillFromTopic(
    skillName: string,
    topicName: string
  ): Promise<void> {
    const isMobile = this.isViewportAtMobileWidth();
    const skillItem = await this.openSkillOptionsMenu(skillName);

    const unassignButton = skillItem
      .locator(
        isMobile ? unassignSkillButtonMobile : unassignSkillButtonDesktop
      )
      .first();
    await expect(unassignButton).toBeVisible();
    await unassignButton.click();

    const escapedTopic = this.escapeRegExp(topicName);
    const topicLabel = this.page
      .locator(unassignTopicLabel)
      .filter({
        has: this.page.locator(topicNameSpan, {
          hasText: new RegExp(`^\\s*${escapedTopic}\\s*$`),
        }),
      })
      .first();
    await expect(topicLabel).toBeVisible();

    const checkbox = topicLabel.locator(unassignTopicCheckbox);
    await expect(checkbox).toBeVisible();
    await checkbox.click();

    const confirmButton = this.page.locator(confirmUnassignSkillButton);
    await expect(confirmButton).toBeVisible();
    await confirmButton.click();
    await expect(confirmButton).toBeHidden();
  }

  /**
   * Verifies that a skill displays the expected assigned topic text.
   * @param {string} skillName - The name of the skill.
   * @param {string} topicName - The expected assigned topic text (or 'Unassigned').
   */
  async expectSkillAssignedToTopic(
    skillName: string,
    topicName: string
  ): Promise<void> {
    const skillItem = this.getSkillItemLocator(skillName);
    await expect(skillItem).toBeVisible();
    const escapedTopic = this.escapeRegExp(topicName);
    await expect(skillItem.locator(skillsAssignmentSelector)).toHaveText(
      new RegExp(`^\\s*${escapedTopic}\\s*$`)
    );
  }

  /**
   * Opens the Merge Skills modal for the given skill.
   * @param {string} skillName - The name of the skill to merge.
   */
  async clickOnMergeSkill(skillName: string): Promise<void> {
    const isMobile = this.isViewportAtMobileWidth();
    const skillItem = await this.openSkillOptionsMenu(skillName);

    const mergeButton = skillItem
      .locator(isMobile ? mergeSkillsButtonMobile : mergeSkillsButtonDesktop)
      .first();
    await expect(mergeButton).toBeVisible();
    await mergeButton.click();

    await expect(this.page.locator(skillNameInputSelector)).toBeVisible();
  }

  /**
   * Verifies whether the given skills are visible in the filtered skills list.
   * @param {string[]} expectedSkills - The skills to check.
   * @param {boolean} visible - Whether the skills should be visible.
   */
  async expectFilteredSkills(
    expectedSkills: string[],
    visible: boolean = true
  ): Promise<void> {
    const isMobile = this.isViewportAtMobileWidth();
    const skillsTableSelector = isMobile
      ? mobileSkillsTableSelector
      : desktopSkillsTableSelector;
    await expect(this.page.locator(skillsTableSelector)).toBeVisible();

    const skillNameSelector = isMobile
      ? mobileSkillSelector
      : desktopSkillSelector;

    for (const skill of expectedSkills) {
      const escapedSkill = this.escapeRegExp(skill);
      const skillLocator = this.page
        .locator(skillNameSelector)
        .filter({hasText: new RegExp(`^\\s*${escapedSkill}\\s*$`)});
      if (visible) {
        await expect(skillLocator.first()).toBeVisible();
      } else {
        await expect(skillLocator).toHaveCount(0);
      }
    }

    showMessage('Filtered skills match the expected skills.');
  }

  /**
   * Scrolls the story editor into position before capturing a screenshot.
   * Ensures the chapter list is expanded on mobile and scrolls the chapters
   * container or a specific chapter or adventure title into view. When
   * targetText is omitted on desktop, scrolls to the top of the page.
   * @param {string} targetText - Optional chapter or adventure title to
   *     scroll into view.
   */
  async scrollToStoryEditorChaptersForScreenshot(
    targetText?: string
  ): Promise<void> {
    if (!this.isViewportAtMobileWidth() && !targetText) {
      await this.scrollToTopOfPage();
      return;
    }

    await this.expectChapterListIsVisible();
    if (targetText) {
      const escapedTarget = targetText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const targetLocator = this.page
        .locator('.arc-boundary-title, .e2e-test-chapter-title')
        .filter({hasText: new RegExp(`^\\s*${escapedTarget}\\s*$`)})
        .first();
      await targetLocator.waitFor({state: 'visible'});
      await targetLocator.evaluate(el => {
        el.scrollIntoView({behavior: 'auto', block: 'center'});
      });
    } else {
      const chapterListLocator = this.page
        .locator('.chapter-list-container')
        .first();
      await chapterListLocator.waitFor({state: 'visible'});
      await chapterListLocator.evaluate(el => {
        el.scrollIntoView({behavior: 'auto', block: 'start'});
      });
    }
    await this.waitForPageToFullyLoad();
  }

  /**
   * Ensures the chapter list is visible in story editor.
   */
  async expectChapterListIsVisible(): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      const chapterListVisible = await this.isElementVisible(
        chapterTitleSelector,
        true,
        1000
      );
      if (chapterListVisible) {
        return;
      }
      const addChapterButtonElement = await this.page.$(addChapterButton);
      if (!addChapterButtonElement) {
        await this.clickOnElementWithSelector(mobileChapterCollapsibleCard);
      }
    }
    await this.expectElementToBeVisible(
      chapterTitleSelector,
      true,
      this.page,
      60000
    );
  }

  /**
   * Splits into a new adventure (arc) after the specified chapter.
   * Finds the split button that appears between the target chapter and the
   * next chapter, and clicks it to create a new adventure boundary.
   * @param {string} afterChapterName - The name of the chapter after which
   *     to split.
   */
  async splitIntoAdventure(afterChapterName: string): Promise<void> {
    await this.expectChapterListIsVisible();
    const chapterTitleElements = await this.page.$$(chapterTitleSelector);

    let foundTarget = false;
    for (const titleElement of chapterTitleElements) {
      const title = await this.getTextContent(titleElement);

      if (foundTarget) {
        const splitButtonHandle = await titleElement.evaluateHandle(
          (el): Element | null => {
            const parent =
              el.closest('[cdkDrag]') ||
              el.closest('.story-editor-node')?.parentElement;
            if (!parent) {
              return null;
            }
            return parent.querySelector('.split-into-arc-button');
          }
        );

        const splitButtonElement = splitButtonHandle.asElement();
        if (splitButtonElement) {
          await this.clickOnElement(splitButtonElement);
          await this.waitForPageToFullyLoad();
          showMessage(
            `Split adventure created after chapter "${afterChapterName}".`
          );
          return;
        }

        throw new Error(
          `Split button not found between "${afterChapterName}" and "${title}". ` +
            'They may already be in different adventures.'
        );
      }

      if (title === afterChapterName) {
        foundTarget = true;
      }
    }

    if (!foundTarget) {
      throw new Error(`Chapter "${afterChapterName}" not found.`);
    }
    throw new Error(`No chapter found after "${afterChapterName}" to split.`);
  }

  /**
   * Opens the edit modal for the first non-default adventure and fills in its
   * title and description without saving.
   * @param {string} title - The new title for the adventure.
   * @param {string} description - The new description for the adventure.
   */
  async fillEditAdventureModal(
    title: string,
    description?: string
  ): Promise<void> {
    const editButtons = await this.page.$$(arcEditButtonSelector);
    if (editButtons.length < 2) {
      throw new Error(
        'No non-default adventure found to edit. ' +
          `Only ${editButtons.length} adventure(s) present.`
      );
    }
    await this.clickOnElement(editButtons[1]);
    await this.expectElementToBeVisible(editArcTitleFieldSelector);

    // Wait until the modal form is fully initialized (title populated) before
    // clearing, otherwise the clear may run before ngModel sets the value.
    await this.page.waitForFunction(
      (modalSelector: string) => {
        const el = document.querySelector(
          modalSelector
        ) as HTMLInputElement | null;
        return el !== null && el.value.length > 0;
      },
      editArcTitleFieldSelector,
      {timeout: 15000}
    );

    await this.clearAllTextFrom(editArcTitleFieldSelector);
    await this.typeInInputField(editArcTitleFieldSelector, title);
    await this.expectElementValueToBe(editArcTitleFieldSelector, title);

    if (description !== undefined) {
      await this.clearAllTextFrom(editArcDescriptionFieldSelector);
      await this.typeInInputField(editArcDescriptionFieldSelector, description);
      await this.expectElementValueToBe(
        editArcDescriptionFieldSelector,
        description
      );
    }
  }

  /**
   * Saves the adventure metadata and closes the edit modal.
   */
  async saveEditAdventureModal(): Promise<void> {
    await this.clickOnElementWithSelector(saveEditArcButtonSelector);
    await this.expectElementToBeVisible(editArcTitleFieldSelector, false);
  }

  /**
   * Closes the mobile navbar options panel if it is open. This is needed
   * before story editor screenshots so that the capture is deterministic even
   * when a previous test in the same suite failed before re-navigating to the
   * story editor (which is what would normally have collapsed the panel).
   */
  async closeStoryEditorMobileNavbarOptions(): Promise<void> {
    if (!this.isViewportAtMobileWidth()) {
      return;
    }
    if (await this.isElementVisible(saveOptionsDropdownSelector, true, 1000)) {
      await this.clickOnElementWithSelector(mobileSaveStoryChangesDropdown);
      await this.expectElementToBeVisible(saveOptionsDropdownSelector, false);
    }
    if (await this.isElementVisible(navigationContainerSelector, true, 1000)) {
      await this.clickOnElementWithSelector(mobileOptionsSelector);
      await this.expectElementToBeVisible(navigationContainerSelector, false);
    }
  }

  /**
   * Removes the last adventure boundary by clicking the Remove Arc Boundary
   * button on the last non-default adventure header. The chapters from the
   * removed adventure are merged into the previous adventure.
   */
  async removeAdventureBoundary(): Promise<void> {
    const removeButtons = await this.page.$$(arcRemoveButtonSelector);
    if (removeButtons.length < 1) {
      throw new Error('No removable adventure boundary found.');
    }
    await this.clickOnElement(removeButtons[removeButtons.length - 1]);
    await this.waitForPageToFullyLoad();
    showMessage('Adventure boundary removed.');
  }

  /**
   * Expects an adventure header with the given title to be visible or not.
   * @param {string} title - The expected adventure title.
   * @param {boolean} visible - Whether the adventure header should be visible.
   */
  async expectAdventureHeaderToBeVisible(
    title: string,
    visible: boolean = true
  ): Promise<void> {
    await this.expectChapterListIsVisible();
    const escapedTitle = title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const headerLocator = this.page
      .locator('.arc-boundary-title')
      .filter({hasText: new RegExp(`^\\s*${escapedTitle}\\s*$`)});
    if (visible) {
      await expect(headerLocator).toBeVisible({timeout: 10000});
    } else {
      await expect(headerLocator).toBeHidden({timeout: 10000});
    }
    showMessage(
      `Adventure header "${title}" is ${visible ? 'visible' : 'not visible'} ` +
        'as expected.'
    );
  }

  /**
   * Expects the number of adventure (arc) boundaries to match the given count.
   * @param {number} count - The expected number of adventures.
   */
  async expectAdventureCount(count: number): Promise<void> {
    await this.expectChapterListIsVisible();
    await expect(this.page.locator('.arc-boundary-header')).toHaveCount(count, {
      timeout: 10000,
    });
    showMessage(`Expected ${count} adventures found.`);
  }

  /**
   * Expects an adventure header to have the given title, description, and
   * chapter count.
   * @param {string} title - The expected adventure title.
   * @param {string} description - The expected adventure description.
   * @param {number} chapterCount - The expected number of chapters in the
   *     adventure.
   */
  async expectAdventureToHave(
    title: string,
    description?: string,
    chapterCount?: number
  ): Promise<void> {
    await this.expectChapterListIsVisible();
    const escapedTitle = title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const headerLocator = this.page.locator('.arc-boundary-header').filter({
      has: this.page.locator('.arc-boundary-title', {
        hasText: new RegExp(`^\\s*${escapedTitle}\\s*$`),
      }),
    });
    await expect(headerLocator).toBeVisible({timeout: 10000});

    if (description !== undefined) {
      await expect(
        headerLocator.locator('.arc-boundary-description')
      ).toHaveText(description, {timeout: 10000});
    }

    if (chapterCount !== undefined) {
      await expect(
        headerLocator.locator('.arc-boundary-chapter-count')
      ).toHaveText(`${chapterCount} chapters`, {timeout: 10000});
    }

    showMessage(`Adventure "${title}" has the expected metadata.`);
  }

  /**
   * Expects the given chapters to be in the default "All Chapters" adventure.
   * This is verified by checking that no other adventure boundaries exist.
   * @param {string[]} chapterNames - The chapter names expected in the story.
   */
  async expectAllChaptersInSingleAdventure(
    chapterNames: string[]
  ): Promise<void> {
    await this.expectAdventureCount(1);
    await this.expectAdventureHeaderToBeVisible('All Chapters');
    await this.expectChaptersOrderToBe(chapterNames);
    showMessage(
      `All chapters [${chapterNames.join(', ')}] are in a single adventure.`
    );
  }
}
export let TopicManagerFactory = (page: Page): TopicManager => {
  return new TopicManager(page);
};
