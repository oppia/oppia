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

import {Page, Locator, expect} from '@playwright/test';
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

const topicEditorMainTabFormSelector = '.e2e-test-topic-editor-main-tab';
const oldTopicNameField = '.e2e-test-topic-name-field';
const unpublishTopicButton = 'button.e2e-test-unpublish-topic-button';
const mobileUnpublishTopicButton = '.e2e-test-mobile-unpublish-topic-button';
const mobileNavbarDropdownOptions =
  '.oppia-topic-nav-topic-nav-dropdown-options';
const mobileSaveTopicDropdown =
  'div.navbar-mobile-options .e2e-test-mobile-save-topic-dropdown';

// Topics table selectors on the topics and skills dashboard.
const desktopTopicsTableSelector = '.e2e-test-topics-table';
const mobileTopicsTableSelector = '.e2e-test-mobile-topic-table';
const desktopTopicListItemSelector = '.list-item';
const mobileTopicListItemSelector = '.topic-item';
const desktopTopicNameCellSelector = '.e2e-test-topic-name';
const mobileTopicNameLinkSelector = 'div.e2e-test-mobile-topic-name a';
const mobileTopicValueSelector = 'div.topic-item-value';
const topicsTab = 'a.e2e-test-topics-tab';
const desktopSkillSelector = '.e2e-test-skill-description';
const mobileSkillSelector = 'span.e2e-test-mobile-skill-name';
const desktopSkillListItemSelector = '.list-item';
const mobileSkillListItemSelector = '.skill-item';
const desktopTopicListItemOptions = '.e2e-test-topic-edit-box';
const mobileTopicListItemOptions = '.e2e-test-mobile-topic-edit-box';
const desktopDeleteTopicButton = '.e2e-test-delete-topic-button';
const mobileDeleteTopicButton = '.e2e-test-mobile-delete-topic-button';
const confirmTopicDeletionButton = '.e2e-test-confirm-topic-deletion-button';
const desktopSkillListItemOptions = '.e2e-test-skill-edit-box';
const mobileSkillListItemOptions = '.e2e-test-mobile-skills-option';
const desktopDeleteSkillButton = '.e2e-test-delete-skill-button';
const mobileDeleteSkillButton = '.e2e-test-mobile-delete-skill-button';
const confirmSkillDeletionButton = '.e2e-test-confirm-skill-deletion-button';
const modalDiv = 'div.modal-content';
const removeQuestion = '.link-off-icon';
const removeQuestionConfirmationButton =
  '.e2e-test-remove-question-confirmation-button';
const desktopSkillQuestionTab = '.e2e-test-questions-tab';
const noTopicsOrSkillsMessageText =
  'No topics or skills have been created yet.';

const skillDescriptionField = 'input.e2e-test-new-skill-description-field';
const skillReviewMaterialHeader = 'div.e2e-test-open-concept-card';
const richTextAreaField = 'div.e2e-test-rte';
const createNewSkillMobileButton =
  '.e2e-test-mobile-create-skill-button-secondary';
const createNewSkillButtonInSkillDashboardSelector =
  '.e2e-test-create-skill-button-circle';
const newSkillModalHeaderSelector = '.e2e-test-modal-header';
const confirmSkillCreationButton = '.e2e-test-confirm-skill-creation-button';

/**
 * Returns a regex that matches text equal to the given text, ignoring the
 * whitespace around it. It is used to find an item by its exact name, so that
 * "Topic 1" does not match "Topic 10".
 * @param {string} text - The text to match.
 * @returns {RegExp} The regex that matches the exact text.
 */
const getExactTextMatcher = (text: string): RegExp => {
  const escapedText = text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`^\\s*${escapedText}\\s*$`);
};

/**
 * Waits for the topics and skills dashboard to show either its tabs or the
 * message that no topics or skills exist, and tells which one is shown.
 * @param {Page} page - The page showing the dashboard.
 * @returns {Promise<boolean>} Whether the dashboard has no topics or skills.
 */
const isTopicsAndSkillsDashboardEmpty = async (
  page: Page
): Promise<boolean> => {
  const emptyDashboardMessage = page.getByText(noTopicsOrSkillsMessageText);
  await expect(
    emptyDashboardMessage.or(page.locator(topicsTab)).first()
  ).toBeVisible();
  return emptyDashboardMessage.isVisible();
};

export class CurriculumAdmin extends TopicManager {
  /**
   * Deletes a topic from the topics and skills dashboard.
   * @param {string} topicName - The name of the topic to delete.
   */
  async deleteTopic(topicName: string): Promise<void> {
    await this.navigateToTopicsAndSkillsDashboardPageAsTopicManager();

    const isMobileWidth = this.isViewportAtMobileWidth();
    const topicListItemSelector = isMobileWidth
      ? mobileTopicListItemSelector
      : desktopTopicListItemSelector;
    const topicNameSelector = isMobileWidth
      ? mobileTopicNameLinkSelector
      : desktopTopicNameCellSelector;
    const topicListItemOptions = isMobileWidth
      ? mobileTopicListItemOptions
      : desktopTopicListItemOptions;
    const deleteTopicButton = isMobileWidth
      ? mobileDeleteTopicButton
      : desktopDeleteTopicButton;

    const topicItem = this.page.locator(topicListItemSelector).filter({
      has: this.page.locator(topicNameSelector, {
        hasText: getExactTextMatcher(topicName),
      }),
    });
    await topicItem.locator(topicListItemOptions).click();
    await topicItem.locator(deleteTopicButton).click();
    await this.page.locator(confirmTopicDeletionButton).click();
    await this.expectElementToBeVisible(modalDiv, false);

    showMessage(`Topic "${topicName}" has been successfully deleted.`);
  }

  /**
   * Deletes a skill from the skills tab of the topics and skills dashboard.
   * @param {string} skillName - The name of the skill to delete.
   */
  async deleteSkill(skillName: string): Promise<void> {
    await this.navigateToTopicsAndSkillsDashboardPageAsTopicManager();
    await this.navigateToSkillsTab();

    const isMobileWidth = this.isViewportAtMobileWidth();
    const skillListItemSelector = isMobileWidth
      ? mobileSkillListItemSelector
      : desktopSkillListItemSelector;
    const skillNameSelector = isMobileWidth
      ? mobileSkillSelector
      : desktopSkillSelector;
    const skillListItemOptions = isMobileWidth
      ? mobileSkillListItemOptions
      : desktopSkillListItemOptions;
    const deleteSkillButton = isMobileWidth
      ? mobileDeleteSkillButton
      : desktopDeleteSkillButton;

    const skillItem = this.page.locator(skillListItemSelector).filter({
      has: this.page.locator(skillNameSelector, {
        hasText: getExactTextMatcher(skillName),
      }),
    });
    await skillItem.locator(skillListItemOptions).click();
    await skillItem.locator(deleteSkillButton).click();
    await this.page.locator(confirmSkillDeletionButton).click();
    await this.expectElementToBeVisible(modalDiv, false);

    showMessage(`Skill "${skillName}" has been successfully deleted.`);
  }

  /**
   * Removes all the questions of a skill, which is required before the skill
   * can be deleted.
   * @param {string} skillName - The name of the skill.
   */
  async removeAllQuestionsFromTheSkill(skillName: string): Promise<void> {
    await this.openSkillEditor(skillName);

    if (this.isViewportAtMobileWidth()) {
      // The mobile layout opens the questions tab through the URL.
      await this.goto(`${this.page.url()}questions`);
      await this.page.reload({waitUntil: 'networkidle'});
    } else {
      await this.clickOnElementWithSelector(desktopSkillQuestionTab);
    }

    // The first wait is longer, because the questions load after the tab
    // opens.
    let timeoutMsecs = 30000;
    while (true) {
      const isRemoveButtonVisible = await this.isElementVisible(
        removeQuestion,
        true,
        timeoutMsecs
      );
      if (!isRemoveButtonVisible) {
        break;
      }
      timeoutMsecs = 10000;

      await this.page.locator(removeQuestion).first().click();
      await this.expectElementToBeVisible(modalDiv);
      await this.clickOnElementWithSelector(removeQuestionConfirmationButton);
      await this.expectElementToBeVisible(modalDiv, false);

      // Reload so that the list shows only the remaining questions.
      await this.page.reload({waitUntil: 'networkidle'});
    }

    showMessage(
      `All questions have been removed from the skill "${skillName}".`
    );
  }

  /**
   * Verifies that a topic is not shown in the topics and skills dashboard.
   * @param {string} topicName - The name of the topic.
   */
  async expectTopicNotInTopicsAndSkillDashboard(
    topicName: string
  ): Promise<void> {
    await this.navigateToTopicsAndSkillsDashboardPageAsTopicManager();
    await this.waitForPageToFullyLoad();

    if (await isTopicsAndSkillsDashboardEmpty(this.page)) {
      showMessage(
        `The topic "${topicName}" is not present on the dashboard as expected.`
      );
      return;
    }

    await this.clickOnElementWithSelector(topicsTab);
    const isMobileWidth = this.isViewportAtMobileWidth();
    const topicListItemSelector = isMobileWidth
      ? mobileTopicListItemSelector
      : desktopTopicListItemSelector;
    const topicNameSelector = isMobileWidth
      ? mobileTopicNameLinkSelector
      : desktopTopicNameCellSelector;
    const topicItem = this.page.locator(topicListItemSelector).filter({
      has: this.page.locator(topicNameSelector, {
        hasText: getExactTextMatcher(topicName),
      }),
    });
    await expect(topicItem).toHaveCount(0);

    showMessage(
      `The topic "${topicName}" is not present on the dashboard as expected.`
    );
  }

  /**
   * Verifies that a skill is not shown in the topics and skills dashboard.
   * @param {string} skillName - The name of the skill.
   */
  async expectSkillNotInTopicsAndSkillsDashboard(
    skillName: string
  ): Promise<void> {
    await this.navigateToTopicsAndSkillsDashboardPageAsTopicManager();
    await this.waitForPageToFullyLoad();

    if (await isTopicsAndSkillsDashboardEmpty(this.page)) {
      showMessage(
        `The skill "${skillName}" is not present on the dashboard as expected.`
      );
      return;
    }

    // This waits until the skills, or the message that there are none, are
    // shown, so that the check below cannot pass before the list loads.
    await this.navigateToSkillsTab();
    const isMobileWidth = this.isViewportAtMobileWidth();
    const skillListItemSelector = isMobileWidth
      ? mobileSkillListItemSelector
      : desktopSkillListItemSelector;
    const skillNameSelector = isMobileWidth
      ? mobileSkillSelector
      : desktopSkillSelector;
    const skillItem = this.page.locator(skillListItemSelector).filter({
      has: this.page.locator(skillNameSelector, {
        hasText: getExactTextMatcher(skillName),
      }),
    });
    await expect(skillItem).toHaveCount(0);

    showMessage(
      `The skill "${skillName}" is not present on the dashboard as expected.`
    );
  }

  /**
   * Verifies that the topic editor page is open.
   * @param {string} topicName - Optional. If provided, verifies that the
   *     topic editor shows this topic name.
   */
  async expectToBeInTopicEditor(topicName?: string): Promise<void> {
    await this.expectElementToBeVisible(topicEditorMainTabFormSelector);

    if (topicName) {
      await this.expectElementValueToBe(oldTopicNameField, topicName);
    }
  }

  /**
   * Verifies that the unpublish topic button is available in the topic editor.
   */
  async expectUnpublishTopicButtonToBeVisible(): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      await this.expectElementToBeVisible(mobileOptionsSelector);
      await this.clickOnElementWithSelector(mobileOptionsSelector);
      await this.clickOnElementWithSelector(mobileSaveTopicDropdown);
      await this.expectElementToBeVisible(mobileNavbarDropdownOptions);
      await this.expectElementToBeVisible(mobileUnpublishTopicButton);
    } else {
      await this.expectElementToBeVisible(unpublishTopicButton);
    }
  }

  /**
   * Unpublishes a topic from the topic editor and verifies that the unpublish
   * option is no longer available after reloading the editor.
   * @param {string} topicName - The name of the topic to unpublish.
   */
  async unpublishTopic(topicName: string): Promise<void> {
    await this.openTopicEditor(topicName);

    if (this.isViewportAtMobileWidth()) {
      await this.clickOnElementWithSelector(mobileOptionsSelector);
      await this.clickOnElementWithSelector(mobileSaveTopicDropdown);
      await this.expectElementToBeVisible(mobileNavbarDropdownOptions);
      await this.clickOnElementWithSelector(mobileUnpublishTopicButton);

      // Reload so that the editor reflects the saved state of the topic.
      await this.page.reload({waitUntil: 'networkidle'});
      await this.expectElementToBeVisible(topicEditorMainTabFormSelector);
      await this.clickOnElementWithSelector(mobileOptionsSelector);
      await this.clickOnElementWithSelector(mobileSaveTopicDropdown);
      await this.expectElementToBeVisible(mobileNavbarDropdownOptions);
      await this.expectElementToBeVisible(mobileUnpublishTopicButton, false);
    } else {
      await this.clickOnElementWithSelector(unpublishTopicButton);

      // Reload so that the editor reflects the saved state of the topic.
      await this.page.reload({waitUntil: 'networkidle'});
      await this.expectElementToBeVisible(topicEditorMainTabFormSelector);
      await this.expectElementToBeVisible(unpublishTopicButton, false);
    }

    showMessage(`Topic "${topicName}" has been unpublished successfully.`);
  }

  /**
   * Verifies that a topic is shown as published in the topics and skills
   * dashboard, along with its story, subtopic and skill counts.
   * @param {string} topicName - The name of the topic.
   * @param {number} expectedPublishedStoryCount - The expected number of
   *     published stories.
   * @param {number} expectedSubtopicCount - The expected number of subtopics.
   * @param {number} expectedSkillsCount - The expected number of skills.
   */
  async expectTopicToBePublishedInTopicsAndSkillsDashboard(
    topicName: string,
    expectedPublishedStoryCount: number,
    expectedSubtopicCount: number,
    expectedSkillsCount: number
  ): Promise<void> {
    // Navigating reloads the dashboard if the user is already on it, so the
    // topic list reflects the latest saved state.
    await this.navigateToTopicsAndSkillsDashboardPageAsTopicManager();

    const exactTopicName = getExactTextMatcher(topicName);

    let detailCells: Locator;
    // Index of the cell with the published story count. The subtopic count,
    // skill count and topic status cells follow it, in this order.
    let firstDetailIndex: number;
    if (this.isViewportAtMobileWidth()) {
      await this.expectElementToBeVisible(mobileTopicsTableSelector);
      const topicItem = this.page.locator(mobileTopicListItemSelector).filter({
        has: this.page.locator(mobileTopicNameLinkSelector, {
          hasText: exactTopicName,
        }),
      });
      detailCells = topicItem.locator(mobileTopicValueSelector);
      firstDetailIndex = 0;
    } else {
      await this.expectElementToBeVisible(desktopTopicsTableSelector);
      const topicRow = this.page.locator(desktopTopicListItemSelector).filter({
        has: this.page.locator(desktopTopicNameCellSelector, {
          hasText: exactTopicName,
        }),
      });
      detailCells = topicRow.locator('td');
      firstDetailIndex = 2;
    }

    // The inner text is verified, because it excludes hidden elements, such as
    // the warning indicator next to the skill count. The text content would
    // include them.
    const innerText = {useInnerText: true};
    await expect(detailCells.nth(firstDetailIndex + 3)).toHaveText(
      'Published',
      innerText
    );
    await expect(detailCells.nth(firstDetailIndex)).toHaveText(
      expectedPublishedStoryCount.toString(),
      innerText
    );
    await expect(detailCells.nth(firstDetailIndex + 1)).toHaveText(
      expectedSubtopicCount.toString(),
      innerText
    );
    await expect(detailCells.nth(firstDetailIndex + 2)).toHaveText(
      expectedSkillsCount.toString(),
      innerText
    );
    showMessage('Topic has been published successfully!');
  }

  /**
   * Clicks on the create skill button in the skills tab of the topics and
   * skills dashboard and verifies that the new skill modal opens.
   */
  async clickOnCreateNewSkillButtonInSkillDashboard(): Promise<void> {
    const selector = this.isViewportAtMobileWidth()
      ? createNewSkillMobileButton
      : createNewSkillButtonInSkillDashboardSelector;
    await this.expectElementToBeVisible(selector);
    await this.clickOnElementWithSelector(selector);

    await this.expectElementToBeVisible(newSkillModalHeaderSelector);
    await this.expectTextContentToContain(
      newSkillModalHeaderSelector,
      'New Skill'
    );
  }

  /**
   * Saves the new skill from the new skill modal. The skill editor opens in a
   * new tab, which is returned.
   * @returns {Promise<Page>} The page of the skill editor.
   */
  async saveNewSkillAndGetSkillEditorPage(): Promise<Page> {
    return this.clickOnElementAndGetNewPage(confirmSkillCreationButton, true);
  }

  /**
   * Fills the description and review material in the new skill modal.
   * @param {string} description - The description of the skill.
   * @param {string} reviewMaterial - The review material of the skill.
   */
  async fillSkillDetailsInNewSkillModal(
    description: string,
    reviewMaterial: string
  ): Promise<void> {
    await this.expectElementToBeVisible(skillDescriptionField);
    await this.typeInInputField(skillDescriptionField, description);
    await this.expectElementToBeVisible(skillReviewMaterialHeader);
    await this.clickOnElementWithSelector(skillReviewMaterialHeader);
    await this.clickOnElementWithSelector(richTextAreaField);
    await this.typeInInputField(richTextAreaField, reviewMaterial);
  }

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
}

export const CurriculumAdminFactory = (page: Page): CurriculumAdmin => {
  return new CurriculumAdmin(page);
};
