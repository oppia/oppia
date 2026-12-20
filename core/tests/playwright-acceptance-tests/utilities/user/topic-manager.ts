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
import {Page, ElementHandle, expect} from '@playwright/test';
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
const addMisconceptionHeaderSelector =
  '.e2e-test-oppia-misconception-card-header';
const addButtonSelector = '.e2e-test-add-misconception-modal-button';
const nameFieldSelector = '.e2e-test-misconception-name-field';
const optionalMisconceptionToggle = '.e2e-test-misconception-optional-check';
const saveMisconceptionButton = '.e2e-test-confirm-add-misconception-button';
const addMisconceptionModalSelector = '.e2e-test-add-misconception-modal';

const storyEditorContainerSelector = '.e2e-test-story-editor';
const storyTitleSelector = '.e2e-test-story-title';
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
const mobileCollapsibleCardHeaderSelector =
  '.oppia-mobile-collapsible-card-header';
const mobileBackToStoryEditorButton = '.oppia-mobile-back-to-parent';
const chapterEditorBreadcrumbStoryNameSelector =
  '.e2e-test-back-to-story-editor-button';
const storyEditorBreadcrumbStoryNameSelector =
  '.topic-story-name .chapter-name';
const chapterEditorBreadcrumbChapterNameSelector =
  '.story-chapter-name .chapter-name';
const chapterTitleSelector = '.e2e-test-chapter-title';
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
const editOptionsSelector = '.e2e-test-edit-options';
const moveChapterUpButtonSelector = '.e2e-test-move-chapter-up-button';
const moveChapterDownButtonSelector = '.e2e-test-move-chapter-down-button';
const warningIndicatorSelector = '.e2e-test-warning-indicator';
const warningTextSelector = '.e2e-test-warnings-text';

const addPrerequisiteSkillButton = '.e2e-test-add-prerequisite-skill';
const addPrerequisiteSkillMobileButtonSelector =
  '.e2e-test-mobile-add-prerequisite-skill';
const prerequisiteSkillSelector =
  '.e2e-test-prerequisite-skill-description-card';
const prerequisiteSkillMobileSelector =
  '.e2e-test-mobile-prerequisite-skill-description-card';
const removePrerequisiteSkillButtonSelector =
  '.e2e-test-remove-prerequisite-skill';
const addAcquiredSkillButton = '.e2e-test-add-acquired-skill';
const mobileAcquiredSkillsSectionBodySelector =
  '.e2e-test-section-body-acquired-skills';
const aquiredSkillSkillSelector = '.e2e-test-acquired-skill-description-card';
const aquiredSkillSkillMobileSelector =
  '.e2e-test-mobile-acquired-skill-description-card';
const removeAcquiredSkillButtonSelector = '.e2e-test-remove-acquired-skill';

const skillSelectionModalSelector = '.e2e-test-skill-container';
const skillSelectionItemSelector = '.e2e-test-skill-selection-item';
const skillNameInputSelector = '.e2e-test-skill-name-input';
const radioInnerCircleContainerSelector = '.mat-radio-container';
const confirmSkillSelectionButtonSelector =
  '.e2e-test-confirm-skill-selection-button';

export class TopicManager extends BaseUser {
  /**
   * Assigns an acquired skill.
   * @param {string} skillName - The name of the skill.
   * @returns {Promise<void>}
   */
  async addAcquiredSkill(skillName: string): Promise<void> {
    await this.expectElementToBeVisible(chapterEditorContainerSelector);
    await this.scrollToBottomOfPage();
    await this.waitForPageToFullyLoad();
    if (this.isViewportAtMobileWidth()) {
      await this.expectMobileAcquiredSkillsSectionIsVisible();
      await this.expectElementToBeVisible(
        mobileAcquiredSkillsSectionBodySelector
      );
      const mobileBody = await this.page.$(
        mobileAcquiredSkillsSectionBodySelector
      );
      if (!mobileBody) {
        throw new Error('Acquired Skills mobile section not found.');
      }
      const addButton = await mobileBody.$(addAcquiredSkillButton);
      if (!addButton) {
        throw new Error(
          'Add Acquired skill button not found in mobile section.'
        );
      }
      const isDisabled = await addButton.evaluate(
        element => (element as HTMLButtonElement).disabled
      );
      if (isDisabled) {
        await this.page.waitForFunction(
          (element: Element) => !(element as HTMLButtonElement).disabled,
          addButton,
          {timeout: 10000}
        );
      }
      await addButton.evaluate(element => {
        element.scrollIntoView({block: 'center'});
        (element as HTMLElement).click();
      });
      await this.filterAndSelectSkillInSkillSelector(skillName);
      return;
    }

    await this.expectElementToBeVisible(addAcquiredSkillButton);
    const elements = await this.page.$$(addAcquiredSkillButton);
    const visibleElements: ElementHandle<Element>[] = [];
    for (const element of elements) {
      const box = await element.boundingBox();
      if (box) {
        visibleElements.push(element);
      }
    }
    if (!visibleElements.length) {
      throw new Error('Add Acquired skill button not found.');
    }

    let targetElement: ElementHandle<Element> | null = null;
    const isMobileViewport = this.isViewportAtMobileWidth();
    for (const element of visibleElements) {
      const inMobileSection = await element.evaluate(el =>
        Boolean(el.closest('.story-skill-mobile'))
      );
      if (isMobileViewport === inMobileSection) {
        targetElement = element;
        break;
      }
    }
    targetElement = targetElement ?? visibleElements[0];

    const isDisabled = await targetElement.evaluate(
      element => (element as HTMLButtonElement).disabled
    );
    if (isDisabled) {
      await this.page.waitForFunction(
        (element: Element) => !(element as HTMLButtonElement).disabled,
        targetElement,
        {timeout: 10000}
      );
    }

    try {
      await this.clickOnElement(targetElement, {timeout: 10000});
    } catch (error) {
      await targetElement.evaluate(element => {
        element.scrollIntoView({block: 'center'});
        (element as HTMLElement).click();
      });
    }
    await this.filterAndSelectSkillInSkillSelector(skillName);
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
    if (this.isViewportAtMobileWidth()) {
      await this.waitForStaticAssetsToLoad();
      const addChapterButtonElement = await this.page.$(addChapterButton);
      if (!addChapterButtonElement) {
        await this.clickOnElementWithSelector(mobileChapterCollapsibleCard);
      }
    }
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
   * Create a chapter for a certain story.
   */
  async addChapterWithoutSaving(
    chapterName: string,
    explorationId: string,
    storyName: string,
    topicName: string
  ): Promise<void> {
    await this.openStoryEditor(storyName, topicName);
    await this.addChapter(chapterName, explorationId, false);
  }

  /**
   * Adds a prerequisite skill to a chapter in chapter editor.
   * @param {string} skillName - The name of the skill to add.
   */
  async addPrerequisiteSkill(skillName: string): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      await this.expandHeaderInMobile('Prerequisite Skills');
    }

    const selector = this.isViewportAtMobileWidth()
      ? addPrerequisiteSkillMobileButtonSelector
      : addPrerequisiteSkillButton;
    await this.clickOnElementWithSelector(selector);
    await this.filterAndSelectSkillInSkillSelector(skillName);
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
   * Clicks an element using the normal click flow, with a JS click fallback
   * for controls that can be obscured in the story editor mobile UI.
   * @param {string} selector - The CSS selector for the element to click.
   */
  async clickOnElementWithJsFallback(selector: string): Promise<void> {
    const elements = await this.page.$$(selector);
    if (!elements.length) {
      throw new Error(`Element not found for selector ${selector}`);
    }

    let targetElement: ElementHandle<Element> | null = null;
    for (const element of elements) {
      const box = await element.boundingBox();
      if (!box) {
        continue;
      }
      const isDisabled = await element.evaluate(el =>
        Boolean((el as HTMLButtonElement).disabled)
      );
      if (isDisabled) {
        continue;
      }
      targetElement = element;
      break;
    }

    if (!targetElement) {
      for (const element of elements) {
        const box = await element.boundingBox();
        if (box) {
          targetElement = element;
          break;
        }
      }
    }

    targetElement = targetElement ?? elements[0];

    try {
      await this.clickOnElement(targetElement, {timeout: 10000});
    } catch {
      await targetElement.evaluate(el => {
        el.scrollIntoView({block: 'center'});
        (el as HTMLElement).click();
      });
    }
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
    const storyRow = await this.expectStoriesListToContain(storyName);
    if (!storyRow) {
      throw new Error(`Story ${storyName} not found in stories list.`);
    }

    const deleteButton = await storyRow.waitForSelector(
      deleteStoryButtonSelector
    );
    if (!deleteButton) {
      throw new Error('Delete button not found');
    }

    await this.clickOnElement(deleteButton);
    await this.clickOnElementWithText('Delete Story');
  }

  /**
   * Discards the changes made in the story editor.
   */
  async discardStoryChanges(): Promise<void> {
    await this.waitForPageToFullyLoad();
    const discardToggle = await this.page.$(showDiscardOptionButtonSelector);
    if (!discardToggle) {
      throw new Error('Discard option button not found.');
    }
    const discardToggleDisabled = await discardToggle.evaluate(
      element => (element as HTMLButtonElement).disabled
    );
    if (discardToggleDisabled) {
      showMessage('Discard option disabled; no changes to discard.');
      return;
    }
    await this.clickOnElementWithJsFallback(showDiscardOptionButtonSelector);
    await this.clickOnElementWithJsFallback(discardStoryChangesButtonSelector);
    await this.waitForPageToFullyLoad();

    // Post-check: The save story button should be disabled after discarding changes.
    await this.expectSaveStoryButtonToBeDisabled();

    showMessage('Story changes discarded successfully.');
  }

  /**
   * Edits the details of a chapter.
   * @param {string} chapterName - The name of the chapter.
   * @param {string} description - The description of the chapter.
   * @param {string} outline - The outline content for the chapter.
   * @param {string} thumbnailImage - The thumbnail image of the chapter.
   */
  async editChapterDetails(
    chapterName: string,
    description: string,
    outline: string,
    thumbnailImage: string
  ): Promise<void> {
    await this.clearAllTextFrom(chapterTitleField);
    await this.typeInInputField(chapterTitleField, chapterName);
    await this.typeInInputField(chapterDescriptionField, description);

    // Update outline.
    await this.expectElementToBeAttachedInDOM(chapterOutlineEditorContainer);
    const outlineEditor = await this.page.$(
      `${chapterOutlineEditorContainer} ${richTextAreaField}`
    );
    if (outlineEditor) {
      await outlineEditor.click();
      await outlineEditor.type(outline);
      await this.clickOnElementWithSelector(nodeOutlineSaveButton);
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
    // Title.
    await this.clearAllTextFrom(storyTitleInStoryEditorSelector);
    await this.typeInInputField(storyTitleInStoryEditorSelector, title);
    await this.expectElementValueToBe(storyTitleInStoryEditorSelector, title);

    // Description.
    await this.clearAllTextFrom(storyDescriptionInStoryEditorSelector);
    await this.typeInInputField(
      storyDescriptionInStoryEditorSelector,
      description
    );
    await this.expectElementValueToBe(
      storyDescriptionInStoryEditorSelector,
      description
    );

    // Meta Tag.
    await this.clearAllTextFrom(storyMetaTagInput);
    await this.typeInInputField(storyMetaTagInput, metaTag);
    await this.expectElementValueToBe(storyMetaTagInput, metaTag);

    // URL Fragment.
    await this.clearAllTextFrom(storyUrlFragmentInStoryEditorSelector);
    await this.typeInInputField(
      storyUrlFragmentInStoryEditorSelector,
      urlFragment
    );
    await this.expectElementValueToBe(
      storyUrlFragmentInStoryEditorSelector,
      urlFragment
    );
  }

  /**
   * Ensures the given chapter is the initial node by moving the current
   * first chapter down until the target chapter is first.
   * This is required because the initial node only updates when the node at
   * index 0 is moved.
   */
  async ensureChapterIsInitial(chapterName: string): Promise<void> {
    await this.expectChapterListIsVisible();
    let chapterTitles = await this.getCurrentChapterTitles();
    if (!chapterTitles.includes(chapterName)) {
      throw new Error(
        `Chapter "${chapterName}" not found. Current chapters: ${chapterTitles.join(', ')}`
      );
    }

    let safetyCounter = chapterTitles.length + 1;
    while (chapterTitles[0] !== chapterName && safetyCounter > 0) {
      const currentFirst = chapterTitles[0];
      const moved = await this.moveChapterWithActionButton(
        currentFirst,
        'down'
      );
      if (!moved) {
        throw new Error(
          `Unable to set "${chapterName}" as initial chapter. Move controls not available for "${currentFirst}".`
        );
      }
      await this.waitForPageToFullyLoad();
      chapterTitles = await this.getCurrentChapterTitles();
      safetyCounter--;
    }

    if (chapterTitles[0] !== chapterName) {
      throw new Error(
        `Failed to set "${chapterName}" as initial chapter. Current order: ${chapterTitles.join(', ')}`
      );
    }
    showMessage(`Initial chapter set to "${chapterName}".`);
  }

  /**
   * Expands the given header in the mobile viewport.
   * @param {string} header - The header to expand.
   */
  async expandHeaderInMobile(
    header: 'Prerequisite Skills' | 'Acquired Skills'
  ): Promise<void> {
    if (!this.isViewportAtMobileWidth()) {
      showMessage('Skipping test as the viewport is not mobile');
      return;
    }

    const simplifiedHeader = header.replace(' ', '-').toLowerCase();
    const headerSelector = `.e2e-test-section-header-${simplifiedHeader}`;
    const bodySelector = `.e2e-test-section-body-${simplifiedHeader}`;

    if (await this.isElementVisible(bodySelector, true, 10000)) {
      showMessage(`Skipping test as the ${header} section is already expanded`);
      return;
    }

    await this.expectElementToBeVisible(headerSelector);
    await this.clickOnElementWithSelector(headerSelector);

    await this.expectElementToBeVisible(bodySelector);
  }

  /**
   * Checks if the aquired skill is visible.
   * @param {string} skillName - The name of the aquired skill.
   * @param {boolean} visible - Whether the skill should be visible.
   * @returns {Promise<ElementHandle<Element>|null>} The aquired skill element.
   */
  async expectAquiredSkillToBeVisible(
    skillName: string,
    visible: boolean = true
  ): Promise<ElementHandle<Element> | null> {
    const selector = this.isViewportAtMobileWidth()
      ? aquiredSkillSkillMobileSelector
      : aquiredSkillSkillSelector;

    if (visible) {
      await this.expectElementToBeVisible(selector);
    }
    const aquiredSkillElements = await this.page.$$(selector);

    let aquiredSkillElement: ElementHandle<Element> | null = null;
    for (const aquiredSkill of aquiredSkillElements) {
      const aquiredSkillText = await this.getTextContent(aquiredSkill);
      if (aquiredSkillText === skillName) {
        aquiredSkillElement = aquiredSkill;
        break;
      }
    }

    if (visible && !aquiredSkillElement) {
      throw new Error(`Aquired skill ${skillName} not found.`);
    }

    if (!visible && aquiredSkillElement) {
      throw new Error(`Aquired skill ${skillName} found but should not be.`);
    }

    showMessage(
      `Aquired skill ${skillName} is ${visible ? 'visible' : 'not visible'} as expected.`
    );
    return aquiredSkillElement;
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
   * Verifies the order of chapters in the story editor.
   * @param {string[]} expectedOrder - The expected order of chapter titles.
   */
  async expectChaptersOrderToBe(expectedOrder: string[]): Promise<void> {
    await this.expectChapterListIsVisible();
    const chapterTitles = await this.getCurrentChapterTitles();

    if (chapterTitles.length !== expectedOrder.length) {
      throw new Error(
        `Expected ${expectedOrder.length} chapters, but found ${chapterTitles.length}. Current chapters: ${chapterTitles.join(', ')}`
      );
    }

    for (let i = 0; i < chapterTitles.length; i++) {
      if (chapterTitles[i] !== expectedOrder[i]) {
        throw new Error(
          `Expected chapter at index ${i} to be "${expectedOrder[i]}", but got "${chapterTitles[i]}"`
        );
      }
    }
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
   * Ensures the acquired skills section is expanded in mobile viewport.
   */
  async expectMobileAcquiredSkillsSectionIsVisible(): Promise<void> {
    if (!this.isViewportAtMobileWidth()) {
      return;
    }

    const isVisible = await this.isElementVisible(
      mobileAcquiredSkillsSectionBodySelector,
      true,
      1000
    );
    if (isVisible) {
      return;
    }

    await this.expandHeaderInMobile('Acquired Skills');
    await this.expectElementToBeVisible(
      mobileAcquiredSkillsSectionBodySelector
    );
  }

  /**
   * Expect create new chapter to have error
   */
  async expectNewChapterErrorSpan(errorSpan: string): Promise<void> {
    const errorSpanElement = await this.expectElementToBeAttachedInDOM(
      newChapterErrorMessageSelector
    );
    if (!errorSpanElement) {
      throw new Error('New chapter error message not found.');
    }

    const errorMessage = await this.getTextContent(errorSpanElement);

    if (!errorMessage.startsWith(errorSpan)) {
      showMessage(errorMessage);
      showMessage(errorSpan);
      throw new Error(
        `Expected error message to be ${errorSpan} but found ${errorMessage}`
      );
    }

    showMessage(`Found expected error message: ${errorMessage}`);
  }

  /**
   * Checks if the prerequisite skill is visible.
   * @param {string} skillName - The name of the prerequisite skill.
   * @param {boolean} visible - Whether the skill should be visible.
   * @returns {Promise<ElementHandle<Element>|null>} The prerequisite skill element.
   */
  async expectPrerequisiteSkillToBeVisible(
    skillName: string,
    visible: boolean = true
  ): Promise<ElementHandle<Element> | null> {
    const selector = this.isViewportAtMobileWidth()
      ? prerequisiteSkillMobileSelector
      : prerequisiteSkillSelector;

    if (visible) {
      await this.expectElementToBeVisible(selector);
    }
    const prerequisiteSkillElements = await this.page.$$(selector);

    let prerequisiteSkillElement: ElementHandle<Element> | null = null;
    for (const prerequisiteSkill of prerequisiteSkillElements) {
      const prerequisiteSkillText =
        await this.getTextContent(prerequisiteSkill);
      if (prerequisiteSkillText === skillName) {
        prerequisiteSkillElement = prerequisiteSkill;
        break;
      }
    }

    if (visible && !prerequisiteSkillElement) {
      throw new Error(`Prerequisite skill ${skillName} not found.`);
    }

    if (!visible && prerequisiteSkillElement) {
      throw new Error(
        `Prerequisite skill ${skillName} found but should not be.`
      );
    }

    showMessage(
      `Prerequisite skill ${skillName} is ${visible ? 'visible' : 'not visible'} as expected.`
    );
    return prerequisiteSkillElement;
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
    if (this.isViewportAtMobileWidth()) {
      const isMobileSaveButtonVisible = await this.isElementVisible(
        mobileSaveStoryChangesButton
      );
      if (!isMobileSaveButtonVisible) {
        await this.clickOnElementWithSelector(mobileOptionsSelector);
      }
    }
    await this.page.waitForFunction(
      (selector: string) => {
        const element = document.querySelector(selector);
        return (element as HTMLButtonElement)?.disabled === true;
      },
      this.isViewportAtMobileWidth()
        ? mobileSaveStoryChangesButton
        : saveStoryButton
    );
  }

  /**
   * Checks if the skill is visible in the skill selection modal.
   * @param skillName The name of the skill.
   * @param visible Whether the skill should be visible or not.
   */
  async expectSkillInSkillSelectionModalToBeVisible(
    skillName: string,
    visible: boolean = true
  ): Promise<ElementHandle<Element> | null> {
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
      } else {
        showMessage(
          `Skill ${skillName} is not visible in the skill selection modal.`
        );
        return null;
      }
    }

    const skillElements = await this.page.$$(skillSelectionItemSelector);
    for (const skillElement of skillElements) {
      const foundSkillName = await this.getTextContent(skillElement);
      if (skillName === foundSkillName) {
        if (visible) {
          return skillElement;
        } else {
          throw new Error(
            `Skill ${skillName} is visible in the skill selection modal.`
          );
        }
      }
    }

    if (visible) {
      throw new Error(
        `Skill ${skillName} is not visible in the skill selection modal.`
      );
    } else {
      showMessage(
        `Skill ${skillName} is not visible in the skill selection modal.`
      );
      return null;
    }
  }

  /**
   * Checks if the stories list is empty.
   */
  async expectStoriesListToBeEmpty(): Promise<void> {
    await this.expectElementToBeVisible(storyRowSelector, false);
  }

  /**
   * Checks if the stories list contains the given story.
   * @param {string} story - The story to check.
   * @returns {Promise<ElementHandle<Element> | null>} The story row element.
   */
  async expectStoriesListToContain(
    story: string,
    visible: boolean = true
  ): Promise<ElementHandle<Element> | null> {
    // Expand stories view in mobile.
    if (
      this.isViewportAtMobileWidth() &&
      !(await this.isElementVisible(addStoryButton))
    ) {
      await this.clickOnElementWithSelector(expandStoryHeaderSelector);
    }

    const storyListVisible = await this.isElementVisible(storyRowSelector);
    if (!storyListVisible) {
      // If we expected the stories list to be visible, but it was not, then
      // throw an error.
      if (visible) {
        throw new Error('Stories list is not visible');
      }
      // If we expected the stories list to be not visible, and it wasn't, then
      // return null.
      showMessage('Stories list is not visible as expected.');
      return null;
    }

    const storyRows = await this.page.$$(storyRowSelector);

    let foundStoryRow: ElementHandle<Element> | null = null;
    for (const storyRow of storyRows) {
      const storyRowText = await storyRow.$eval('td', el =>
        el.textContent?.trim()
      );
      if (storyRowText === story) {
        foundStoryRow = storyRow;
        break;
      }
    }

    if (!foundStoryRow) {
      if (visible) {
        throw new Error(`Story ${story} not found`);
      } else {
        showMessage(`Story ${story} is not found as expected.`);
        return null;
      }
    }

    if (visible) {
      showMessage(`Story ${story} is found as expected.`);
      return foundStoryRow;
    } else {
      throw new Error(`Story ${story} is found but it shouldn't be.`);
    }
  }

  /**
   * Expects a warning message to appear in the chapter editor.
   * @param {string|RegExp} expectedWarning - The expected warning message or regex.
   */
  async expectWarningInIndicator(
    expectedWarning: string | RegExp
  ): Promise<void> {
    const requireVisible = !this.isViewportAtMobileWidth();
    const warningIndicator = requireVisible
      ? await this.expectElementToBeVisible(warningIndicatorSelector)
      : await this.expectElementToBeAttachedInDOM(warningIndicatorSelector);
    if (!warningIndicator) {
      throw new Error('Warning indicator not found.');
    }
    const warningContainerHandle = await warningIndicator.evaluateHandle(el =>
      el.closest('.oppia-editor-warnings-indicator')
    );
    const warningContainer = warningContainerHandle.asElement();
    if (warningContainer) {
      await warningContainer.evaluate(element => {
        element.dispatchEvent(new MouseEvent('mouseover', {bubbles: true}));
      });
    } else {
      await this.page.hover(warningIndicatorSelector);
    }

    const waitForWarningText = async (): Promise<boolean> => {
      if (requireVisible) {
        return await this.isElementVisible(warningTextSelector, true, 2000);
      }
      try {
        await this.expectElementToBeAttachedInDOM(
          warningTextSelector,
          this.page,
          2000
        );
        return true;
      } catch {
        return false;
      }
    };

    let warningVisible = await waitForWarningText();
    if (!warningVisible) {
      await this.clickOnElementWithJsFallback(warningIndicatorSelector);
      warningVisible = await waitForWarningText();
    }
    if (!warningVisible) {
      const warnings = await this.page.$$eval(warningTextSelector, elements =>
        elements
          .map(element => element.textContent?.trim() || '')
          .filter(text => text.length > 0)
      );
      throw new Error(
        `Warning text did not appear. Found warnings: ${
          warnings.length ? warnings.join(' | ') : 'none'
        }`
      );
    }

    const actualWarning = await this.getTextContent(warningTextSelector);

    if (typeof expectedWarning === 'string') {
      if (actualWarning !== expectedWarning) {
        throw new Error(
          `Expected warning: "${expectedWarning}", but got: "${actualWarning}"`
        );
      }
    } else {
      if (!expectedWarning.test(actualWarning || '')) {
        throw new Error(
          `Expected warning to match: ${expectedWarning}, but got: "${actualWarning}"`
        );
      }
    }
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
   * Fills the skill name input field with the given skill name.
   * @param {string} skillName - The skill name to fill the input field with.
   */
  async fillSkillNameInSkillSelectionModal(skillName: string): Promise<void> {
    await this.expectElementToBeVisible(skillNameInputSelector);
    await this.typeInInputField(skillNameInputSelector, skillName);
    await this.expectElementValueToBe(skillNameInputSelector, skillName);
  }

  /**
   * Filters skills by name and selects the first matching skill.
   *
   * @param {string} skillName - The name of the skill to select.
   */
  async filterAndSelectSkillInSkillSelector(skillName: string): Promise<void> {
    // Searching by skill name.
    await this.fillSkillNameInSkillSelectionModal(skillName);
    await this.selectSkillAndClickOnDoneInSkillSelectionModal(skillName);
  }

  /**
   * Gets the chapter title shown in chapter editor.
   */
  async getCurrentChapterNameInChapterEditor(): Promise<string | null> {
    const element = await this.page.$(
      chapterEditorBreadcrumbChapterNameSelector
    );
    if (!element) {
      return null;
    }

    const text = await this.getTextContent(element);
    return text || null;
  }

  /**
   * Gets chapter titles in their current order.
   */
  async getCurrentChapterTitles(): Promise<string[]> {
    await this.expectElementToBeVisible(chapterTitleSelector);
    return await this.page.$$eval(chapterTitleSelector, elements =>
      elements
        .map(element => element.textContent?.trim() || '')
        .filter(title => title.length > 0)
    );
  }

  /**
   * Gets the story title shown in the current story/chapter editor flow.
   */
  async getCurrentStoryNameInStoryFlow(): Promise<string | null> {
    const selectors = [
      chapterEditorBreadcrumbStoryNameSelector,
      storyEditorBreadcrumbStoryNameSelector,
    ];

    for (const selector of selectors) {
      const element = await this.page.$(selector);
      if (!element) {
        continue;
      }

      const text = await this.getTextContent(element);
      const normalizedText = text.replace(/\/$/, '').trim();
      if (normalizedText) {
        return normalizedText;
      }
    }

    return null;
  }

  /**
   * Gets the active tab in the story editor flow from the current hash.
   */
  async getStoryEditorActiveTab(): Promise<
    'story_editor' | 'chapter_editor' | 'story_preview' | 'other'
  > {
    const currentUrl = this.page.url();
    if (!currentUrl.includes('/story_editor/')) {
      return 'other';
    }

    const hash = await this.page.evaluate(() => window.location.hash || '');
    const normalizedHash = hash.startsWith('#') ? hash.slice(1) : hash;

    if (normalizedHash.startsWith('/chapter_editor/')) {
      return 'chapter_editor';
    }
    if (normalizedHash.startsWith('/story_preview/')) {
      return 'story_preview';
    }
    return 'story_editor';
  }

  /**
   * Moves a chapter in story editor using chapter action buttons.
   * Returns false when move controls are not available and caller should
   * fall back to drag and drop.
   * @param {string} chapterName - The name of the chapter to move.
   * @param {'up' | 'down'} direction - The direction to move the chapter.
   */
  async moveChapterWithActionButton(
    chapterName: string,
    direction: 'up' | 'down'
  ): Promise<boolean> {
    await this.expectElementToBeVisible(chapterTitleSelector);
    const chapterTitleElements = await this.page.$$(chapterTitleSelector);

    for (const chapterTitleElement of chapterTitleElements) {
      const title = await this.getTextContent(chapterTitleElement);
      if (title !== chapterName) {
        continue;
      }

      const chapterContainerHandle = await chapterTitleElement.evaluateHandle(
        el =>
          el.closest('.story-node') ||
          el.closest('.story-editor-node') ||
          el.closest('[cdkDrag]')
      );
      const chapterContainer = chapterContainerHandle.asElement();
      if (!chapterContainer) {
        return false;
      }
      const editOptionsButton = await chapterContainer.$(editOptionsSelector);
      if (!editOptionsButton) {
        return false;
      }
      await this.clickOnElement(editOptionsButton);

      const moveButtonSelector =
        direction === 'up'
          ? moveChapterUpButtonSelector
          : moveChapterDownButtonSelector;
      const moveButton = await chapterContainer
        .waitForSelector(moveButtonSelector, {timeout: 2000})
        .catch(() => null);
      if (!moveButton) {
        await this.page.keyboard.press('Escape');
        return false;
      }

      await this.clickOnElement(moveButton);
      await this.waitForPageToFullyLoad();
      return true;
    }

    throw new Error(
      `Chapter "${chapterName}" was not found while attempting to reorder chapters.`
    );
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
   * Opens the chapter editor for a given chapter, story, and topic.
   * @param {string} chapterName - The name of the chapter.
   * @param {string} storyName - The name of the story.
   * @param {string} topicName - The name of the topic.
   */
  async openChapterEditor(
    chapterName: string,
    storyName?: string,
    topicName?: string
  ): Promise<void> {
    try {
      if (storyName) {
        if (!this.isViewportAtMobileWidth()) {
          await this.openStoryEditor(storyName, topicName);
        } else {
          // In mobile, stay within the current story editor flow whenever
          // possible to avoid reloading the topic editor between chapter edits.
          const currentStoryName = await this.getCurrentStoryNameInStoryFlow();
          const activeTab = await this.getStoryEditorActiveTab();

          if (
            currentStoryName === storyName &&
            activeTab === 'chapter_editor'
          ) {
            const currentChapterName =
              await this.getCurrentChapterNameInChapterEditor();
            if (currentChapterName === chapterName) {
              await this.expectElementToBeVisible(
                chapterEditorContainerSelector
              );
              return;
            }
            await this.returnToStoryEditorInMobile();
          } else if (
            currentStoryName !== storyName ||
            activeTab === 'other' ||
            activeTab === 'story_preview'
          ) {
            await this.openStoryEditor(storyName, topicName);
          } else {
            await this.expectElementToBeVisible(storyEditorContainerSelector);
          }
        }
      }

      await this.expectChapterListIsVisible();

      await this.expectElementToBeAttachedInDOM(
        chapterTitleSelector,
        this.page,
        60000
      );
      const chapterTitles = await this.page.$$(chapterTitleSelector);
      const availableChapterNames: string[] = [];

      for (const titleElement of chapterTitles) {
        const title = await this.getTextContent(titleElement);
        availableChapterNames.push(title);

        if (title === chapterName) {
          await this.page.waitForTimeout(500);
          await titleElement.evaluate(element =>
            element.scrollIntoView({block: 'center'})
          );
          await titleElement.evaluate(element =>
            (element as HTMLElement).click()
          );
          await this.waitForStaticAssetsToLoad();
          const editorVisible = await this.isElementVisible(
            chapterEditorContainerSelector,
            true,
            5000
          );
          if (!editorVisible) {
            const chapterContainerHandle = await titleElement.evaluateHandle(
              element =>
                element.closest('.story-node') ||
                element.closest('.story-editor-node')
            );
            const chapterContainer = chapterContainerHandle.asElement();
            if (chapterContainer) {
              await chapterContainer.evaluate(element =>
                (element as HTMLElement).click()
              );
              await this.waitForStaticAssetsToLoad();
            }
            await this.expectElementToBeVisible(
              chapterEditorContainerSelector,
              true,
              this.page,
              60000
            );
          }
          showMessage(`Chapter ${chapterName} opened in chapter editor.`);

          // Collapsing all the collapsible card of chapter editor in the mobile viewport.
          if (this.isViewportAtMobileWidth()) {
            await this.expectElementToBeAttachedInDOM(
              mobileCollapsibleCardHeaderSelector
            );
            const elements = await this.page.$$(
              mobileCollapsibleCardHeaderSelector
            );
            if (elements.length < 5) {
              throw new Error('Not enough elements collapsible headers found,');
            }
            await elements[4].click();
            await elements[3].click();
            await elements[2].click();
            await elements[1].click();
          }
          return;
        }
      }

      throw new Error(
        `Chapter with name ${chapterName} not found in story ${storyName} and topic ${topicName}. Available chapters: ${availableChapterNames.join(', ')}`
      );
    } catch (error) {
      const newError = new Error(
        `Failed to open chapter editor for chapter ${chapterName} in story ${storyName} and topic ${topicName}: ${error}`
      );
      newError.stack = error instanceof Error ? error.stack : undefined;
      throw newError;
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
   * Opens the story editor for a given story and topic.
   * @param {string} storyName - The name of the story.
   * @param {string} topicName - The name of the topic.
   */
  async openStoryEditor(storyName: string, topicName?: string): Promise<void> {
    // If topic name is given, navigate to topic.
    if (topicName) {
      await this.openTopicEditor(topicName);
    }

    try {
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

      await this.expectElementToBeAttachedInDOM(storyTitleSelector);
      const storyTitles = await this.page.$$(storyTitleSelector);

      for (const titleElement of storyTitles) {
        const title = await this.getTextContent(titleElement);

        if (title === storyName) {
          await Promise.all([
            this.page.waitForNavigation({waitUntil: 'networkidle'}),
            titleElement.click(),
          ]);

          await this.expectElementToBeVisible(storyEditorContainerSelector);
          return;
        }
      }

      throw new Error(
        `Story with name ${storyName} not found in topic ${topicName}.`
      );
    } catch (error) {
      const newError = new Error(
        `Failed to open story editor for story ${storyName} in topic ${topicName}: ${error}`
      );
      newError.stack = error instanceof Error ? error.stack : undefined;
      throw newError;
    }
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
   * Removes an acquired skill from the chapter.
   * @param {string} skillName - The name of the skill to remove.
   */
  async removeAcquiredSkill(skillName: string): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      await this.expectMobileAcquiredSkillsSectionIsVisible();
    }
    const cardSelector = this.isViewportAtMobileWidth()
      ? aquiredSkillSkillMobileSelector
      : aquiredSkillSkillSelector;
    await this.expectElementToBeAttachedInDOM(cardSelector);
    const skillCards = await this.page.$$(cardSelector);

    const waitForSkillRemoval = async (timeout: number): Promise<boolean> => {
      try {
        await this.page.waitForFunction(
          ({
            selector,
            targetSkill,
          }: {
            selector: string;
            targetSkill: string;
          }) => {
            const cards = Array.from(document.querySelectorAll(selector));
            return !cards.some(card => {
              const link = card.querySelector('a');
              return link?.textContent?.trim() === targetSkill;
            });
          },
          {selector: cardSelector, targetSkill: skillName},
          {timeout}
        );
        return true;
      } catch {
        return false;
      }
    };

    for (const skillCard of skillCards) {
      const skillText = await this.page.evaluate(
        el => el.querySelector('a')?.textContent?.trim(),
        skillCard
      );

      if (skillText === skillName) {
        const removeButton = await skillCard.$(
          removeAcquiredSkillButtonSelector
        );
        if (removeButton) {
          await removeButton.evaluate(element => {
            element.scrollIntoView({block: 'center'});
            (element as HTMLElement).click();
          });
          let removed = await waitForSkillRemoval(10000);
          if (!removed) {
            await this.waitForPageToFullyLoad();
            const retryCards = await this.page.$$(cardSelector);
            for (const retryCard of retryCards) {
              const retrySkillText = await this.page.evaluate(
                el => el.querySelector('a')?.textContent?.trim(),
                retryCard
              );
              if (retrySkillText === skillName) {
                const retryRemoveButton = await retryCard.$(
                  removeAcquiredSkillButtonSelector
                );
                if (retryRemoveButton) {
                  await retryRemoveButton.evaluate(element => {
                    element.scrollIntoView({block: 'center'});
                    (element as HTMLElement).click();
                  });
                  removed = await waitForSkillRemoval(8000);
                }
                break;
              }
            }
          }
          if (!removed) {
            const currentSkills = await this.page.$$eval(
              cardSelector,
              elements =>
                elements
                  .map(
                    element =>
                      element.querySelector('a')?.textContent?.trim() || ''
                  )
                  .filter(text => text.length > 0)
            );
            throw new Error(
              `Failed to remove acquired skill ${skillName}. Current acquired skills: ${currentSkills.join(
                ', '
              )}`
            );
          }
          await this.waitForPageToFullyLoad();
          showMessage(`Removed acquired skill: ${skillName}`);
          return;
        }
      }
    }
    throw new Error(`The acquired skill ${skillName} was not found.`);
  }

  /**
   * Removes a prerequisite skill from the chapter.
   * @param {string} skillName - The name of the skill to remove.
   */
  async removePrerequisiteSkillFromChapter(skillName: string): Promise<void> {
    const cardSelector = this.isViewportAtMobileWidth()
      ? prerequisiteSkillMobileSelector
      : prerequisiteSkillSelector;
    await this.expectElementToBeAttachedInDOM(cardSelector);
    const skillCards = await this.page.$$(cardSelector);

    for (const skillCard of skillCards) {
      const skillText = await this.page.evaluate(
        el => el.querySelector('a')?.textContent?.trim(),
        skillCard
      );

      if (skillText === skillName) {
        const removeButton = await skillCard.$(
          removePrerequisiteSkillButtonSelector
        );
        if (removeButton) {
          await removeButton.evaluate(element => {
            element.scrollIntoView({block: 'center'});
            (element as HTMLElement).click();
          });
          await this.page.waitForFunction(
            ({
              selector,
              targetSkill,
            }: {
              selector: string;
              targetSkill: string;
            }) => {
              const cards = Array.from(document.querySelectorAll(selector));
              return !cards.some(card => {
                const link = card.querySelector('a');
                return link?.textContent?.trim() === targetSkill;
              });
            },
            {selector: cardSelector, targetSkill: skillName},
            {timeout: 10000}
          );
          await this.waitForPageToFullyLoad();
          showMessage(`Removed prerequisite skill: ${skillName}`);
          return;
        }
      }
    }
    throw new Error(`The prerequisite skill ${skillName} was not found.`);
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
    await this.expectChapterListIsVisible();

    const chapterTitles = await this.getCurrentChapterTitles();
    const chapterIndex = chapterTitles.indexOf(chapterName);
    const targetChapterIndex = chapterTitles.indexOf(targetChapterName);
    if (chapterIndex === -1 || targetChapterIndex === -1) {
      throw new Error(
        `Could not find chapter(s) "${chapterName}" or "${targetChapterName}". Current chapters: ${chapterTitles.join(', ')}`
      );
    }

    const destinationIndex =
      chapterIndex < targetChapterIndex
        ? targetChapterIndex - 1
        : targetChapterIndex;
    if (chapterIndex !== destinationIndex) {
      const moveDirection: 'up' | 'down' =
        chapterIndex > destinationIndex ? 'up' : 'down';
      const movesNeeded = Math.abs(chapterIndex - destinationIndex);

      let movedWithActionButtons = true;
      for (let i = 0; i < movesNeeded; i++) {
        const moved = await this.moveChapterWithActionButton(
          chapterName,
          moveDirection
        );
        if (!moved) {
          movedWithActionButtons = false;
          break;
        }
      }

      if (!movedWithActionButtons) {
        await this.reorderChapterUsingDragAndDrop(
          chapterName,
          targetChapterName
        );
      }
    }

    await this.page.waitForFunction(
      ({
        selector,
        chapterToMove,
        targetChapter,
      }: {
        selector: string;
        chapterToMove: string;
        targetChapter: string;
      }): boolean => {
        const titles = Array.from(document.querySelectorAll(selector)).map(
          element => element.textContent?.trim() ?? ''
        );
        const movedChapterIndex = titles.indexOf(chapterToMove);
        const targetChapterIndex = titles.indexOf(targetChapter);
        return (
          movedChapterIndex !== -1 &&
          targetChapterIndex !== -1 &&
          movedChapterIndex < targetChapterIndex
        );
      },
      {
        selector: chapterTitleSelector,
        chapterToMove: chapterName,
        targetChapter: targetChapterName,
      },
      {timeout: 10000}
    );

    const reorderedChapterTitles = await this.getCurrentChapterTitles();
    showMessage(
      `Reordered chapters: "${chapterName}" before "${targetChapterName}". Current order: ${reorderedChapterTitles.join(', ')}`
    );
    await this.waitForPageToFullyLoad();
  }

  /**
   * Reorders chapters using drag and drop.
   * @param {string} chapterName - The name of the chapter to drag.
   * @param {string} targetChapterName - The name of the chapter to drop before.
   */
  async reorderChapterUsingDragAndDrop(
    chapterName: string,
    targetChapterName: string
  ): Promise<void> {
    const chapterTitleElements = await this.page.$$(chapterTitleSelector);

    let sourceChapterElement: ElementHandle<Element> | null = null;
    let targetChapterElement: ElementHandle<Element> | null = null;
    for (const chapterTitleElement of chapterTitleElements) {
      const title = await this.getTextContent(chapterTitleElement);
      if (title === chapterName) {
        const sourceChapterElementHandle =
          await chapterTitleElement.evaluateHandle(el =>
            el.closest('[cdkDrag]')
          );
        sourceChapterElement = sourceChapterElementHandle.asElement();
      }
      if (title === targetChapterName) {
        const targetChapterElementHandle =
          await chapterTitleElement.evaluateHandle(el =>
            el.closest('[cdkDrag]')
          );
        targetChapterElement = targetChapterElementHandle.asElement();
      }
    }

    if (!sourceChapterElement || !targetChapterElement) {
      throw new Error(
        `Could not find chapter(s) "${chapterName}" or "${targetChapterName}" for drag and drop.`
      );
    }

    await sourceChapterElement.evaluate(element =>
      element.scrollIntoView({block: 'center'})
    );
    await targetChapterElement.evaluate(element =>
      element.scrollIntoView({block: 'center'})
    );

    const sourceBoundingBox = await sourceChapterElement.boundingBox();
    const targetBoundingBox = await targetChapterElement.boundingBox();
    if (!sourceBoundingBox || !targetBoundingBox) {
      throw new Error(
        'Could not get bounding boxes for chapter drag and drop.'
      );
    }

    const sourceX = sourceBoundingBox.x + sourceBoundingBox.width / 2;
    const sourceY = sourceBoundingBox.y + sourceBoundingBox.height / 2;
    const targetX = targetBoundingBox.x + targetBoundingBox.width / 2;
    const targetY = targetBoundingBox.y + targetBoundingBox.height / 4;

    await this.page.mouse.move(sourceX, sourceY);
    await this.page.mouse.down();
    await this.page.mouse.move(sourceX, sourceY - 30, {steps: 8});
    await this.page.mouse.move(targetX, targetY, {steps: 30});
    await this.page.mouse.up();
    await this.page.waitForTimeout(1000);
  }

  /**
   * Returns to the story editor from the mobile chapter editor.
   */
  async returnToStoryEditorInMobile(): Promise<void> {
    await this.clickOnElementWithJsFallback(mobileBackToStoryEditorButton);
    await this.page.waitForFunction(() => {
      const hash = (window.location.hash || '').replace(/\/+$/, '');
      return hash === '' || hash === '#';
    });
    await this.expectElementToBeVisible(storyEditorContainerSelector);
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
    await this.clickOnElementWithSelector(closeSaveModalButton);
    await this.expectElementToBeVisible(modalDiv, false);
  }

  /**
   * Save a topic as a curriculum admin.
   * @param {string} topicName - The name of the Topic whose draft is to be saved.
   * @param {string} commitMessage - The commit message for the topic changes.
   */
  async saveTopicDraft(
    topicName?: string,
    commitMessage: string = 'Test saving topic as curriculum admin.'
  ): Promise<void> {
    await this.expectElementToBeVisible(modalDiv, false);
    if (this.isViewportAtMobileWidth()) {
      await this.clickOnElementWithSelector(mobileOptionsSelector);
      await this.clickOnElementWithSelector(mobileSaveTopicButton);
      await this.expectElementToBeVisible('oppia-topic-editor-save-modal');
      await this.typeInInputField(saveChangesMessageInput, commitMessage);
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
      await this.typeInInputField(saveChangesMessageInput, commitMessage);
      await this.expectElementToBeVisible(
        `${closeSaveModalButton}:not([disabled])`
      );
      await this.clickOnElementWithSelector(closeSaveModalButton);
      await this.expectElementToBeVisible(modalDiv, false);
    }
  }

  /**
   * Selects the skill with the given name and clicks on the "Done" button in
   * the Skill Selection Modal.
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
}
export let TopicManagerFactory = (page: Page): TopicManager => {
  return new TopicManager(page);
};
