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
 * @fileoverview Curriculum Admin users utility file.
 */

import {Page} from '@playwright/test';
import testConstants from '../common/test-constants';
import {showMessage} from '../common/show-message';
import {TopicManager} from './topic-manager';
import {NavigationUtils} from '../common/navigation-utils';

const curriculumAdminThumbnailImage =
  testConstants.data.curriculumAdminThumbnailImage;
const classroomBannerImage = testConstants.data.classroomBannerImage;

const uploadPhotoButton = 'button.e2e-test-photo-upload-submit';
const createNewClassroomModal = '.e2e-test-create-new-classroom-modal';
const createNewClassroomButton = '.e2e-test-add-new-classroom-config';
const newClassroomNameInputField = '.e2e-test-new-classroom-name';
const newClassroomUrlFragmentInputField =
  '.e2e-test-new-classroom-url-fragment';
const newClassroomFeedbackRecipientInputField =
  '.e2e-test-new-classroom-feedback-recipient';
const saveNewClassroomButton = '.e2e-test-create-new-classroom';
const editClassroomCourseDetailsInputField =
  '.e2e-test-update-classroom-course-details';
const editClassroomTeaserTextInputField =
  '.e2e-test-update-classroom-teaser-text';
const editClassroomUrlFragmentInputField = '.e2e-update-classroom-url-fragment';
const editClassroomFeedbackRecipientInputField =
  '.e2e-update-classroom-feedback-recipient';
const editClassroomTopicListIntroInputField =
  '.e2e-test-update-classroom-topic-list-intro';
const classroomThumbnailContainer =
  '.e2e-test-classroom-thumbnail-container .e2e-test-photo-button';
const classroomBannerContainer =
  '.e2e-test-classroom-banner-container .e2e-test-photo-button';
const imageUploaderModal = '.e2e-test-image-uploader-modal';

const publishClassroomButton =
  '.e2e-test-toggle-classroom-publication-status-btn';
const saveClassroomButton = '.e2e-test-save-classroom-config-button';
const enableDiagnosticTestButton =
  '.e2e-test-toggle-diagnostic-test-status-btn';

// Skill editor selectors.
const mobileOptionsSelector = '.e2e-test-mobile-options-base';
const selectRubricDifficultySelector = '.e2e-test-select-rubric-difficulty';
const rteSelector = '.e2e-test-rte';
const saveRubricExplanationButton = '.e2e-test-save-rubric-explanation-button';
const saveOrPublishSkillSelector = '.e2e-test-save-or-publish-skill';
const commitMessageInputSelector = '.e2e-test-commit-message-input';
const closeSaveModalButtonSelector = '.e2e-test-close-save-modal-button';
const navigationContainerSelector = '.e2e-test-mobile-navigation-bar-container';
const toggleRubricsDropdownSelector = '.e2e-test-toggle-rubrics-dropdown';
const mobileSaveOrPublishSkillSelector = '.e2e-test-mobile-save-skill-changes';
const mobileSkillNavToggle =
  'div.e2e-test-mobile-toggle-skill-nav-dropdown-icon';
const createNewSkillButton = '.e2e-test-create-skill-button';
const createSkillButton = '.e2e-test-confirm-skill-creation-button';
const skillDescriptionField = 'input.e2e-test-new-skill-description-field';
const skillReviewMaterialHeader = 'div.e2e-test-open-concept-card';
const richTextAreaField = 'div.e2e-test-rte';
const editConceptCard = '.e2e-test-edit-concept-card';
const insertWorkedExampleButton = '.cke_button__oppiaworkedexample';
const editWorkedExampleModalQuestionRte =
  '.e2e-test-arg-editor-inner-0 .e2e-test-rte';
const editWorkedExampleModalAnswerRte =
  '.e2e-test-arg-editor-inner-1 .e2e-test-rte';
const rteComponentSaveButton = '.e2e-test-close-rich-text-component-editor';
const moreThanTwoWorkedExamplesError = '.e2e-test-more-than-2-workedexamples';
const saveReviewMaterialButton = '.e2e-test-save-concept-card';
const toggleSkillEditOptionsButton =
  'div.e2e-test-mobile-toggle-skill-nav-dropdown-icon';
const mobileSaveSkillButton = '.e2e-test-mobile-save-skill-changes';
const publishSkillButton = '.e2e-test-publish-skill-changes-button';
const saveChangesMessageInput = 'textarea.e2e-test-commit-message-input';
const closeSaveModalButton = '.e2e-test-close-save-modal-button';
const navigationDropdown = '.e2e-test-mobile-skill-nav-dropdown-icon';
const mobilePreviewTab = '.e2e-test-mobile-preview-tab';
const skillPreviewTabButton = '.e2e-test-question-preview-tab';

export class CurriculumAdmin extends TopicManager {
  /**
   * Creates, updates, and publishes a new classroom with a topic.
   * @param {string} classroomName - The name of the classroom.
   * @param {string} urlFragment - The URL fragment for the classroom.
   * @param {string} feedbackRecipientEmail - The feedback recipient email of the classroom.
   * @param {string} topicToBeAssigned - The name of the topic to be assigned to the classroom.
   */
  async createAndPublishClassroom(
    classroomName: string,
    urlFragment: string,
    topicToBeAssigned: string,
    feedbackRecipientEmail: string = 'user@email.com'
  ): Promise<void> {
    await this.createNewClassroom(
      classroomName,
      urlFragment,
      feedbackRecipientEmail
    );
    await this.updateClassroom(
      classroomName,
      'Welcome to Math classroom!',
      'This course covers basic algebra and trigonometry.',
      'In this course, you will learn the following topics: algbera and trigonometry,'
    );
    await this.addTopicToClassroom(classroomName, topicToBeAssigned);
    await this.publishClassroom(classroomName);
  }

  /**
   * Creates and publishes a topic with two subtopics that have study guides.
   * The first subtopic has two sections (the first one with a worked
   * example) and a skill with 10 questions, and the practice tab is enabled
   * for it. The second subtopic ("Subtracting Numbers") has one section.
   * This requires the "show_restructured_study_guides" feature flag.
   * @param {string} topicName - The name of the topic.
   * @param {string} subtopicName - The name of the first subtopic.
   * @param {string} skillName - The name of the skill for the first subtopic.
   */
  async createAndPublishTopicWithSubtopicsAndStudyGuides(
    topicName: string,
    subtopicName: string,
    skillName: string
  ): Promise<void> {
    // Topic URL fragments are limited to 20 characters
    // (MAX_CHARS_IN_TOPIC_URL_FRAGMENT), so "Addition and Subtraction"
    // becomes "addition-and-subtrac".
    const topicUrlFragment = topicName
      .toLowerCase()
      .replace(/ /g, '-')
      .slice(0, 20);
    await this.createTopic(topicName, topicUrlFragment, true);
    await this.createSubtopicWithStudyGuideForTopic(
      subtopicName,
      subtopicName.toLowerCase().replace(/ /g, '-'),
      'Adding With Your Fingers',
      'One way to add is using your...',
      topicName,
      true
    );
    await this.addSubtopicStudyGuideSection(
      'Using an Addition Table',
      'To add two single-digit...',
      1
    );
    await this.saveTopicDraft(topicName);

    await this.createSkillForTopic(skillName, topicName);
    await this.createQuestionsForSkill(skillName, 10);
    await this.assignSkillToSubtopicInTopicEditor(
      skillName,
      subtopicName,
      topicName
    );
    await this.addSkillToDiagnosticTest(skillName, topicName);
    await this.togglePracticeTabCheckbox();
    await this.saveTopicDraft(topicName);

    await this.createSubtopicWithStudyGuideForTopic(
      'Subtracting Numbers',
      'subtract-nos',
      'Common Mistakes',
      'Some common mistakes students make are...',
      topicName,
      true
    );
    await this.saveTopicDraft(topicName);

    await this.createSkillForTopic('Skill 2', topicName, false);
    await this.assignSkillToSubtopicInTopicEditor(
      'Skill 2',
      'Subtracting Numbers',
      topicName
    );

    await this.publishDraftTopic(topicName);
    showMessage(`Topic ${topicName} with study guides is published.`);
  }

  /**
   * Function for creating a new classroom.
   * @param {string} classroomName - The name of the classroom.
   * @param {string} urlFragment - The URL fragment for the classroom.
   * @param {string} feedbackRecipientEmail - The feedback recipient email of the classroom.
   */
  async createNewClassroom(
    classroomName: string,
    urlFragment: string,
    feedbackRecipientEmail: string = 'user@email.com'
  ): Promise<void> {
    await this.navigateToClassroomAdminPage();
    await this.clickOnElementWithSelector(createNewClassroomButton);
    await this.expectElementToBeVisible(createNewClassroomModal);
    await this.typeInInputField(newClassroomNameInputField, classroomName);
    await this.typeInInputField(newClassroomUrlFragmentInputField, urlFragment);
    await this.typeInInputField(
      newClassroomFeedbackRecipientInputField,
      feedbackRecipientEmail
    );
    await this.clickOnElementWithSelector(saveNewClassroomButton);
    await this.expectElementToBeVisible(createNewClassroomModal, false);
    showMessage(`Created ${classroomName} classroom.`);
  }

  /**
   * Function to create a topic with a linked skill.
   * @param {string} topicName - The name of the topic.
   * @param {string} skillName - The name of the skill.
   * @param {boolean} isFirstTopic - Whether this is the first topic being created.
   */
  async createTopicWithSkill(
    topicName: string,
    skillName: string,
    isFirstTopic: boolean = false
  ): Promise<void> {
    await this.createTopic(
      topicName,
      topicName.toLowerCase().replace(/ /g, '-'),
      isFirstTopic
    );
    await this.createSkillForTopic(skillName, topicName, true);
  }

  /**
   * Enables diagnostic test for a classroom.
   * @param {string} classroomName - The name of the classroom.
   */
  async enableDiagnosticTestForClassroom(classroomName: string): Promise<void> {
    await this.navigateToClassroomAdminPage();
    await this.editClassroom(classroomName);
    await this.clickOnElementWithSelector(enableDiagnosticTestButton);
    await this.clickOnElementWithSelector(saveClassroomButton);
    await this.expectElementToBeVisible(saveClassroomButton, false);

    showMessage(`Enabled diagnostic test for ${classroomName} classroom.`);
  }

  /**
   * Function to navigate to exploration editor
   * @param {string | null} explorationId - ID of the exploration
   */
  async navigateToExplorationEditor(
    explorationId: string | null
  ): Promise<void> {
    const navigationUtils = new NavigationUtils(this);
    await navigationUtils.navigateToExplorationEditor(explorationId);
  }

  /**
   * Function for publishing a classroom.
   * @param {string} classroomName - The name of the classroom.
   */
  async publishClassroom(classroomName: string): Promise<void> {
    await this.navigateToClassroomAdminPage();
    await this.editClassroom(classroomName);
    await this.clickOnElementWithSelector(publishClassroomButton);
    await this.clickOnElementWithSelector(saveClassroomButton);
    await this.expectElementToBeVisible(saveClassroomButton, false);

    showMessage(`Published ${classroomName} classroom.`);
  }

  /**
   * Function for updating a classroom.
   * @param {string} classroomName - The name of the classroom.
   * @param {string} teaserText - The teaser text of the classroom.
   * @param {string} topicListIntro - The topic list intro of the classroom.
   * @param {string} courseDetails - The course details of the classroom.
   * @param {string} url - The URL of the classroom.
   * @param {string} feedbackRecipientEmail - The feedback recipient email of the classroom.
   * @param {string} thumbnailImage - The thumbnail image of the classroom.
   * @param {string} bannerImage - The banner image of the classroom.
   */
  async updateClassroom(
    classroomName: string,
    teaserText: string,
    topicListIntro: string,
    courseDetails: string,
    url?: string,
    thumbnailImage: string = curriculumAdminThumbnailImage,
    bannerImage: string = classroomBannerImage,
    feedbackRecipientEmail: string = 'user@email.com'
  ): Promise<void> {
    await this.navigateToClassroomAdminPage();
    await this.editClassroom(classroomName);

    await this.typeInInputField(editClassroomTeaserTextInputField, teaserText);
    await this.typeInInputField(
      editClassroomTopicListIntroInputField,
      topicListIntro
    );
    await this.typeInInputField(
      editClassroomCourseDetailsInputField,
      courseDetails
    );

    if (url) {
      await this.clearAllTextFrom(editClassroomUrlFragmentInputField);
      await this.typeInInputField(editClassroomUrlFragmentInputField, url);
    }

    await this.clearAllTextFrom(editClassroomFeedbackRecipientInputField);
    await this.page.type(
      editClassroomFeedbackRecipientInputField,
      feedbackRecipientEmail
    );

    await this.clearAllTextFrom(editClassroomTeaserTextInputField);
    await this.typeInInputField(editClassroomTeaserTextInputField, teaserText);

    await this.clearAllTextFrom(editClassroomTopicListIntroInputField);
    await this.typeInInputField(
      editClassroomTopicListIntroInputField,
      topicListIntro
    );

    await this.clearAllTextFrom(editClassroomCourseDetailsInputField);
    await this.typeInInputField(
      editClassroomCourseDetailsInputField,
      courseDetails
    );

    await this.clickOnElementWithSelector(classroomThumbnailContainer);
    await this.uploadFile(thumbnailImage);
    await this.expectElementToBeVisible(`${uploadPhotoButton}:not([disabled])`);
    await this.clickOnElementWithSelector(uploadPhotoButton);
    await this.expectElementToBeVisible(uploadPhotoButton, false);

    await this.clickOnElementWithSelector(classroomBannerContainer);
    await this.expectElementToBeVisible(imageUploaderModal);
    await this.uploadFile(bannerImage);
    await this.expectElementToBeVisible(`${uploadPhotoButton}:not([disabled])`);
    await this.clickOnElementWithSelector(uploadPhotoButton);
    await this.expectElementToBeVisible(imageUploaderModal, false);

    await this.clickOnElementWithSelector(saveClassroomButton);

    await this.expectElementToBeVisible(saveClassroomButton, false);

    showMessage(`Updated ${classroomName} classroom.`);
  }

  /**
   * Adds an explanation to the rubric of the given difficulty in the skill
   * editor.
   * @param {string} difficulty - The difficulty level of the rubric.
   * @param {string} explanation - The explanation to add.
   */
  async updateRubric(
    difficulty: 'Easy' | 'Medium' | 'Hard',
    explanation: string
  ): Promise<void> {
    const difficultyValues = {Easy: '0', Medium: '1', Hard: '2'};
    const difficultyValue = difficultyValues[difficulty];
    if (difficultyValue === undefined) {
      throw new Error(`Unknown difficulty: ${difficulty}`);
    }

    await this.waitForStaticAssetsToLoad();
    // Expand the rubrics section in mobile view, if it is collapsed.
    if (
      this.isViewportAtMobileWidth() &&
      !(await this.isElementVisible(selectRubricDifficultySelector, true, 5000))
    ) {
      await this.clickOnElementWithSelector(toggleRubricsDropdownSelector);
    }

    await this.select(selectRubricDifficultySelector, difficultyValue);
    await this.waitForStaticAssetsToLoad();
    await this.clickOnElementWithText('+ ADD EXPLANATION FOR DIFFICULTY');
    await this.typeInInputField(rteSelector, explanation);
    await this.clickOnElementWithSelector(saveRubricExplanationButton);

    await this.expectElementToBeVisible(saveRubricExplanationButton, false);
    showMessage(`Updated ${difficulty} rubric with "${explanation}".`);
  }

  /**
   * Saves the changes made in the skill editor.
   * @param {string} updateMessage - The commit message.
   */
  async publishUpdatedSkill(updateMessage: string): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      if (
        !(await this.isElementVisible(navigationContainerSelector, true, 5000))
      ) {
        await this.clickOnElementWithSelector(mobileOptionsSelector);
      }
      // The mobile view has 2 instances of the element, from which
      // the first one is inapplicable here (and may be hidden).
      await this.expectElementToBeAttachedInDOM(mobileSkillNavToggle);
      const skillNavToggles = await this.page.$$(mobileSkillNavToggle);
      await this.clickOnElement(skillNavToggles[1]);
      await this.clickOnElementWithSelector(mobileSaveOrPublishSkillSelector);
    } else {
      await this.waitForStaticAssetsToLoad();
      await this.clickOnElementWithSelector(saveOrPublishSkillSelector);
    }

    await this.expectElementToBeVisible(commitMessageInputSelector);
    await this.typeInInputField(commitMessageInputSelector, updateMessage);
    await this.clickOnElementWithSelector(closeSaveModalButtonSelector);
    await this.expectToastMessage('Changes Saved.');
    await this.expectElementToBeVisible(closeSaveModalButtonSelector, false);
    showMessage('Skill updated successfully.');
  }

  /**
   * Creates a skill from the topics and skills dashboard.
   * @param {string} description - The description of the skill.
   * @param {string} reviewMaterial - The content of the skill.
   */
  async createSkillFromTopicsAndSkillsDashboard(
    description: string,
    reviewMaterial: string
  ): Promise<void> {
    await this.expectElementToBeVisible(createNewSkillButton);
    await this.clickOnElementWithSelector(createNewSkillButton);
    await this.typeInInputField(skillDescriptionField, description);
    await this.clickOnElementWithSelector(skillReviewMaterialHeader);
    await this.clickOnElementWithSelector(richTextAreaField);
    await this.typeInInputField(richTextAreaField, reviewMaterial);
    await this.addWorkedExampleRteComponent('Type the number one', '1');
    const newPagePromise = this.page
      .context()
      .waitForEvent('page', {timeout: 15000})
      .catch(() => null);
    await this.clickOnElementWithSelector(createSkillButton);
    await this.expectElementToBeVisible(createSkillButton, false);
    const newPage = await newPagePromise;
    if (newPage && !newPage.isClosed()) {
      await newPage.close();
    }
    await this.page.bringToFront();
    await this.waitForNetworkIdle();
    await this.openSkillEditor(description);
  }

  /**
   * Clicks on the edit button of the review material section of
   * a skill that opens up the rich text editor.
   */
  async clickOnReviewMaterialEditButton(): Promise<void> {
    await this.expectElementToBeVisible(editConceptCard);
    await this.clickOnElementWithSelector(editConceptCard);
    await this.expectElementToBeVisible(rteSelector);
  }

  /**
   * Adds a WorkedExample rich text editor component to a
   * supporting rich text editor.
   * @param {string} question - The question of the WorkedExample.
   * @param {string} answer - The solution of the WorkedExample.
   */
  async addWorkedExampleRteComponent(
    question: string,
    answer: string
  ): Promise<void> {
    await this.expectElementToBeVisible(insertWorkedExampleButton);
    await this.clickOnElementWithSelector(insertWorkedExampleButton);
    await this.expectElementToBeVisible(editWorkedExampleModalQuestionRte);
    await this.clearAllTextFrom(editWorkedExampleModalQuestionRte);
    await this.typeInInputField(editWorkedExampleModalQuestionRte, question);
    await this.expectElementToBeVisible(editWorkedExampleModalAnswerRte);
    await this.clearAllTextFrom(editWorkedExampleModalAnswerRte);
    await this.waitForElementToStabilize(editWorkedExampleModalAnswerRte);
    await this.typeInInputField(editWorkedExampleModalAnswerRte, answer);
    await this.clickOnElementWithSelector(rteComponentSaveButton);
    await this.expectElementToBeVisible(editWorkedExampleModalAnswerRte, false);
  }

  /**
   * Clears all the content from a rich text editor and checks if the
   * limit of WorkedExamples error disappears.
   */
  async clearRteAndCheckIfErrorDisappears(): Promise<void> {
    await this.expectElementToBeVisible(richTextAreaField);
    await this.clickOnElementWithSelector(richTextAreaField);
    await this.clearAllTextFrom(richTextAreaField);
    await this.expectElementToBeVisible(moreThanTwoWorkedExamplesError, false);
  }

  /**
   * Saves the changes made to the review material.
   */
  async saveReviewMaterial(): Promise<void> {
    await this.expectElementToBeVisible(saveReviewMaterialButton);
    await this.clickOnElementWithSelector(saveReviewMaterialButton);
  }

  /**
   * Clicks on the rich text editor and presses enter
   * to go to the next line.
   */
  async clickOnRteAndPressEnter(): Promise<void> {
    await this.clickOnReviewMaterialEditButton();
    await this.clickOnElementWithSelector(richTextAreaField);
    await this.page.keyboard.press('Enter');
  }

  /**
   * Publishes the changes made to the skill.
   */
  async publishSkillChanges(): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      await this.expectElementToBeVisible(mobileOptionsSelector);
      await this.clickOnElementWithSelector(mobileOptionsSelector);
      // The mobile view has 2 instances of the element, from which
      // the first one is inapplicable here.
      const elems = await this.page.$$(toggleSkillEditOptionsButton);
      await elems[1].click();
      await this.clickOnElementWithSelector(mobileSaveSkillButton);
    } else {
      await this.expectElementToBeVisible(publishSkillButton);
      await this.clickOnElementWithSelector(publishSkillButton);
    }
    await this.typeInInputField(
      saveChangesMessageInput,
      'Test saving skill as curriculum admin.'
    );
    await this.expectElementToBeVisible(
      `${closeSaveModalButton}:not([disabled])`
    );
    await this.clickOnElementWithSelector(closeSaveModalButton);
    await this.expectElementToBeVisible('oppia-skill-editor-save-modal', false);
  }

  /**
   * Navigates to the skill preview tab.
   */
  async navigateToSkillPreviewTab(): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      if (
        !(await this.isElementVisible(navigationContainerSelector, true, 5000))
      ) {
        await this.clickOnElementWithSelector(mobileOptionsSelector);
      }
      const navDropdownElements = await this.page.$$(navigationDropdown);
      await this.waitForElementToBeClickable(navDropdownElements[1]);
      await navDropdownElements[1].click();

      await this.expectElementToBeVisible(mobilePreviewTab);
      await this.clickOnElementWithSelector(mobilePreviewTab);
    } else {
      await this.clickOnElementWithSelector(skillPreviewTabButton);
    }
    await this.waitForPageToFullyLoad();
    await this.scrollToBottomOfPage();
  }

  /**
   * Checks if the WorkedExamples have been correctly added to the
   * skill.
   * @param {string[][]} workedExamples - A list of WorkedExamples.
   *     Each entry is a list with 2 strings - Question and Answer.
   */
  async checkWorkedExamplesExistForSkill(
    workedExamples: string[][]
  ): Promise<void> {
    if (!this.isViewportAtMobileWidth()) {
      try {
        for (let i = 0; i < workedExamples.length; i++) {
          const isQuestionPresent = await this.isTextPresentOnPage(
            workedExamples[i][0]
          );
          if (!isQuestionPresent) {
            throw new Error(
              `Expected WorkedExample Question ${workedExamples[i][0]} to be present on the page, but it was not found.`
            );
          }
          const isAnswerPresent = await this.isTextPresentOnPage(
            workedExamples[i][1]
          );
          if (!isAnswerPresent) {
            throw new Error(
              `Expected WorkedExample Answer ${workedExamples[i][1]} to be present on the page, but it was not found.`
            );
          }
        }
      } catch (error) {
        const newError = new Error(
          `Failed to verify WorkedExamples of skill: ${error}`
        );
        if (error instanceof Error) {
          newError.stack = error.stack;
        }
        throw newError;
      }
    }
  }
}

export const CurriculumAdminFactory = (page: Page): CurriculumAdmin => {
  return new CurriculumAdmin(page);
};
