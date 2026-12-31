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

import {expect, Locator, Page} from '@playwright/test';
import testConstants from '../common/test-constants';
import {showMessage} from '../common/show-message';
import {TopicManager} from './topic-manager';
import {ExplorationEditor, INTERACTION_TYPES} from './exploration-editor';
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

const addNewSkillButton = '.e2e-test-create-skill-button-circle';
const createNewSkillMobileButton =
  '.e2e-test-mobile-create-skill-button-secondary';

const classroomTileSelector = '.e2e-test-classroom-tile';
const classroomTileNameSelector = '.e2e-test-classroom-tile-name';
const classroomDetailsSelector = '.e2e-test-classroom-details';
const classroomNameViewSelector = '.e2e-test-classroom-name-view';
const classroomUrlViewSelector = '.e2e-test-classroom-url-view';
const classroomTeaserViewSelector = '.e2e-test-classroom-teaser-view';
const classroomTopicListIntroViewSelector =
  '.e2e-test-classroom-topic-list-intro-view';
const classroomCourseDetailsViewSelector =
  '.e2e-test-classroom-course-details-view';
const classroomFeedbackRecipientViewSelector =
  '.e2e-test-classroom-feedback-recipient-view';
const classroomTopicBoxSelector = '.e2e-test-classroom-topic-box';
const classroomTopicNameSelector = '.e2e-test-classroom-topic-name';
const topicPrerequisitesContainerSelector =
  '.e2e-test-topic-prerquisites-container';
const prerequisiteChipSelector = 'mat-chip';
const classroomOrderModalSelector = '.update-classroom-order-modal';
const movableClassroomTileSelector = '.e2e-test-movable-classroom-tile';
const deleteClassroomButtonSelector = '.e2e-test-delete-classroom-button';
const confirmDeleteClassroomButtonSelector =
  '.e2e-test-confirm-delete-classroom';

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
// Skill creation and review material selectors.
const createNewSkillButton = '.e2e-test-create-skill-button';
const createSkillMobileSecondaryButton =
  '.e2e-test-mobile-create-skill-button-secondary';
const createSkillCircleButton = '.e2e-test-create-skill-button-circle';
const editConceptCard = '.e2e-test-edit-concept-card';
const richTextAreaField = 'div.e2e-test-rte';
// CKEditor adds the widget name to the class of the widget's wrapper.
const workedExampleWidget = '.cke_widget_oppiaworkedexample';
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
   * Finds the administration tile for the named classroom.
   * @param {string} classroomName - The classroom name.
   * @returns {Locator} The locator for the classroom tile.
   */
  private classroomTile(classroomName: string): Locator {
    return this.page.locator(classroomTileSelector).filter({
      has: this.page.getByText(classroomName, {exact: true}),
    });
  }

  /**
   * Verifies that a classroom appears in the administration list.
   * @param {string} classroomName - The classroom name.
   */
  async expectClassroomTileToBePresent(classroomName: string): Promise<void> {
    await this.navigateToClassroomAdminPage();
    await expect(this.classroomTile(classroomName)).toBeVisible();
  }

  /**
   * Opens the saved classroom details and verifies their displayed values.
   * @param {string} classroomName - The expected classroom name.
   * @param {string} urlFragment - The expected classroom URL fragment.
   * @param {string} teaser - The expected classroom teaser text.
   * @param {string} topicListIntro -
   *   The expected introduction to the topic list.
   * @param {string} courseDetails - The expected classroom course details.
   */
  async expectClassroomDetailsToBe(
    classroomName: string,
    urlFragment: string,
    teaser: string,
    topicListIntro: string,
    courseDetails: string
  ): Promise<void> {
    await this.navigateToClassroomAdminPage();
    const tile = this.classroomTile(classroomName);
    await tile.click();
    const details = tile.locator('..').locator(classroomDetailsSelector);
    await expect(details.locator(classroomNameViewSelector)).toHaveText(
      classroomName
    );
    await expect(details.locator(classroomUrlViewSelector)).toHaveText(
      urlFragment
    );
    await expect(details.locator(classroomTeaserViewSelector)).toHaveText(
      teaser
    );
    await expect(
      details.locator(classroomTopicListIntroViewSelector)
    ).toHaveText(topicListIntro);
    await expect(
      details.locator(classroomCourseDetailsViewSelector)
    ).toHaveText(courseDetails);
    await expect(
      details.locator(classroomFeedbackRecipientViewSelector)
    ).toHaveText('user@email.com');
  }

  /**
   * Verifies the prerequisites displayed for the specified classroom topic.
   * @param {string} topicName - The name of the topic to check.
   * @param {string | null} prerequisiteTopic -
   *   The expected prerequisite, or null for none.
   */
  async expectTopicToContainPrerequisiteTopic(
    topicName: string,
    prerequisiteTopic: string | null
  ): Promise<void> {
    const topic = this.page.locator(classroomTopicBoxSelector).filter({
      has: this.page
        .locator(classroomTopicNameSelector)
        .getByText(topicName, {exact: true}),
    });
    const prerequisites = topic.locator(topicPrerequisitesContainerSelector);
    if (prerequisiteTopic === null) {
      await expect(prerequisites).toHaveText('No Prerequisites');
    } else {
      await expect(prerequisites.locator(prerequisiteChipSelector)).toHaveText([
        prerequisiteTopic,
      ]);
    }
  }

  /**
   * Changes the order of two classrooms and saves the updated list.
   * @param {string} classroomName - The classroom to move.
   * @param {string} nextClassroomName -
   *   The classroom that should immediately follow it.
   */
  async moveClassroomBefore(
    classroomName: string,
    nextClassroomName: string
  ): Promise<void> {
    await this.navigateToClassroomAdminPage();
    await this.page.getByRole('button', {name: 'Change Order'}).click();
    const orderModal = this.page.locator(classroomOrderModalSelector);
    const tiles = orderModal.locator(movableClassroomTileSelector);
    const classroom = orderModal.getByText(classroomName, {exact: true});
    const nextClassroom = orderModal.getByText(nextClassroomName, {
      exact: true,
    });
    await expect(classroom).toBeVisible();
    await expect(nextClassroom).toBeVisible();
    const source = await classroom.boundingBox();
    const target = await nextClassroom.boundingBox();
    if (!source || !target) {
      throw new Error('Could not locate both classroom tiles to change order.');
    }

    await this.page.mouse.move(
      source.x + source.width / 2,
      source.y + source.height / 2
    );
    await this.page.mouse.down();
    try {
      await this.page.mouse.move(
        target.x + target.width / 2,
        target.y + target.height / 2,
        {steps: 10}
      );
    } finally {
      await this.page.mouse.up();
    }

    const classroomOrder = [classroomName, nextClassroomName];
    await expect(tiles).toHaveText(classroomOrder);
    await orderModal.getByRole('button', {name: 'Save', exact: true}).click();
    await expect(orderModal).toBeHidden();
    // The page updates the classroom list after the save succeeds.
    await expect(this.page.locator(classroomTileNameSelector)).toHaveText(
      classroomOrder
    );
  }

  /**
   * Verifies the saved order of classrooms in the administration list.
   * @param {string[]} classroomNames - The classroom names in expected order.
   */
  async expectClassroomsInOrder(classroomNames: string[]): Promise<void> {
    await this.navigateToClassroomAdminPage();
    await expect(this.page.locator(classroomTileNameSelector)).toHaveText(
      classroomNames
    );
  }

  /**
   * Deletes the named classroom through the confirmation dialog.
   * @param {string} classroomName - The classroom to delete.
   */
  async deleteClassroom(classroomName: string): Promise<void> {
    await this.navigateToClassroomAdminPage();
    const classroom = this.classroomTile(classroomName);
    await classroom.locator(deleteClassroomButtonSelector).click();
    await this.page.locator(confirmDeleteClassroomButtonSelector).click();
    await expect(classroom).toHaveCount(0);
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
   * Create a skill.
   * @param {string} skillName - The name of the skill.
   * @param {string} reviewMaterial - The review material of the skill.
   */
  async createSkillFromSkillsDashboard(
    skillName: string,
    reviewMaterial: string
  ): Promise<void> {
    const skillButtonSelector = this.isViewportAtMobileWidth()
      ? createNewSkillMobileButton
      : addNewSkillButton;
    await this.navigateToTopicAndSkillsDashboardPage();

    await this.navigateToSkillsTab();
    await this.expectElementToBeVisible(skillButtonSelector);
    await this.clickOnElementWithSelector(skillButtonSelector);
    await this.fillSkillInfoAndSubmit(skillName, reviewMaterial);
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

    if (url) {
      await this.page.locator(editClassroomUrlFragmentInputField).fill(url);
    }
    await this.page
      .locator(editClassroomFeedbackRecipientInputField)
      .fill(feedbackRecipientEmail);
    await this.page.locator(editClassroomTeaserTextInputField).fill(teaserText);
    await this.page
      .locator(editClassroomTopicListIntroInputField)
      .fill(topicListIntro);
    await this.page
      .locator(editClassroomCourseDetailsInputField)
      .fill(courseDetails);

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
   * Adds optional review material and/or an optional misconception to an existing
   * skill and publishes the update.
   * @param {string} skillName - The description of the skill.
   * @param {string} skillExplanation - Optional review material for the skill.
   * @param {object} misconception - Optional misconception details for the skill.
   * @param {string} commitMessage - The commit message for publishing the skill.
   */
  async configureSkill(
    skillName: string,
    skillExplanation?: string,
    misconception?: {
      name: string;
      notes: string;
      feedback: string;
    },
    commitMessage: string = 'Add translatable skill content.'
  ): Promise<void> {
    if (skillExplanation === undefined && misconception === undefined) {
      return;
    }
    await this.openSkillEditor(skillName);
    if (skillExplanation !== undefined) {
      await this.updateReviewMaterial(skillExplanation);
    }
    if (misconception !== undefined) {
      await this.addMisconception(
        misconception.name,
        misconception.notes,
        misconception.feedback
      );
    }
    await this.publishUpdatedSkill(commitMessage);
  }

  /**
   * Creates and publishes a topic with a subtopic and an optional skill
   * configuration.
   * @param {string} topicName - The name of the topic.
   * @param {string} subtopicName - The title of the subtopic.
   * @param {string} skillName - The description of the skill.
   * @param {string} skillExplanation - Optional review material for the skill.
   * @param {object} misconception - Optional misconception details for the skill.
   * @param {boolean} isFirstTopic - Whether this is the first topic in the datastore.
   */
  async createAndPublishTopicWithSkill(
    topicName: string,
    subtopicName: string,
    skillName: string,
    skillExplanation?: string,
    misconception?: {
      name: string;
      notes: string;
      feedback: string;
    },
    isFirstTopic: boolean = false
  ): Promise<void> {
    await this.navigateToTopicAndSkillsDashboardPage();
    await this.createAndPublishTopic(
      topicName,
      subtopicName,
      skillName,
      isFirstTopic
    );
    if (skillExplanation !== undefined || misconception !== undefined) {
      await this.configureSkill(skillName, skillExplanation, misconception);
    }
  }

  /**
   * Creates, saves and publishes a minimal exploration for curriculum stories.
   * @param {string} title - The exploration title.
   * @param {string} objective - The exploration objective.
   * @param {string} category - The exploration category.
   * @param {string} tag - Optional exploration tag.
   * @param {string} cardContent - Initial card content text.
   * @param {boolean} linkConceptCard - Whether to link a concept card in the content.
   * @returns {Promise<string>} The published exploration ID.
   */
  async createAndPublishCuratedExploration(
    title: string,
    objective: string,
    category: string = 'Mathematics',
    tag?: string,
    cardContent: string = 'A birthday cake is cut into equal pieces.',
    linkConceptCard: boolean = false,
    skillName?: string
  ): Promise<string> {
    const editor = new ExplorationEditor(this.page);
    await editor.navigateToCreatorDashboardPage();
    await editor.navigateToExplorationEditorFromCreatorDashboard();
    await editor.dismissWelcomeModal(false);
    if (linkConceptCard) {
      await editor.updateCardContentWithConceptCard(cardContent, skillName);
    } else {
      await editor.updateCardContent(cardContent);
    }
    await editor.addInteraction(INTERACTION_TYPES.END_EXPLORATION);
    await editor.saveExplorationDraft();
    const explorationId = await editor.publishExplorationWithMetadata(
      title,
      objective,
      category,
      tag
    );
    if (!explorationId) {
      throw new Error(`Failed to publish exploration "${title}".`);
    }
    return explorationId;
  }

  /**
   * Creates a topic with a skill, an exploration with metadata, and a story connecting them.
   * This handles the standard preamble for multi-entity translation acceptance tests.
   * @param {object} options - Setup options for the curated lesson and skill.
   * @returns {Promise<string>} The published exploration ID.
   */
  async setUpCuratedLessonWithSkill(options: {
    topicName: string;
    subtopicName: string;
    skillName: string;
    skillExplanation?: string;
    misconception?: {
      name: string;
      notes: string;
      feedback: string;
    };
    explorationTitle: string;
    explorationObjective: string;
    explorationCategory?: string;
    explorationTag?: string;
    explorationCardContent?: string;
    linkConceptCard?: boolean;
    storyTitle: string;
    storyUrlFragment: string;
    chapterTitle: string;
    isFirstTopic?: boolean;
  }): Promise<string> {
    await this.createAndPublishTopicWithSkill(
      options.topicName,
      options.subtopicName,
      options.skillName,
      options.skillExplanation,
      options.misconception,
      options.isFirstTopic ?? false
    );

    const explorationId = await this.createAndPublishCuratedExploration(
      options.explorationTitle,
      options.explorationObjective,
      options.explorationCategory ?? 'Mathematics',
      options.explorationTag,
      options.explorationCardContent ??
        'A birthday cake is cut into equal pieces.',
      options.linkConceptCard ?? false,
      options.skillName
    );

    await this.createAndPublishStoryWithChapter(
      options.storyTitle,
      options.storyUrlFragment,
      options.chapterTitle,
      explorationId,
      options.topicName
    );

    return explorationId;
  }

  /**
   * Creates a skill, with a worked example in its review material, from the
   * topics and skills dashboard and opens it in the skill editor.
   * @param {string} description - The description of the skill.
   * @param {string} reviewMaterial - The review material text content.
   */
  async createSkillFromTopicsAndSkillsDashboard(
    description: string,
    reviewMaterial: string
  ): Promise<void> {
    await this.expectElementToBeVisible(createNewSkillButton);
    await this.clickOnElementWithSelector(createNewSkillButton);
    await this.fillSkillInfoAndSubmit(description, reviewMaterial, true);
    await this.openSkillEditor(description);
  }

  /**
   * Navigates to the skills tab of the Topics and Skills Dashboard and
   * creates a new skill with the given description and review material.
   * @param {string} skillName - The description of the skill.
   * @param {string} reviewMaterial - The review material text content.
   */
  async createSkillFromSkillsDashboard(
    skillName: string,
    reviewMaterial: string
  ): Promise<void> {
    const skillButtonSelector = this.isViewportAtMobileWidth()
      ? createSkillMobileSecondaryButton
      : createSkillCircleButton;
    await this.navigateToTopicAndSkillsDashboardPage();
    await this.navigateToSkillsTab();
    await this.expectElementToBeVisible(skillButtonSelector);
    await this.clickOnElementWithSelector(skillButtonSelector);
    await this.fillSkillInfoAndSubmit(skillName, reviewMaterial);
  }

  /**
   * Clicks on the edit button of the review material section of a skill,
   * which opens the rich text editor.
   */
  async clickOnReviewMaterialEditButton(): Promise<void> {
    await this.expectElementToBeVisible(editConceptCard);
    await this.clickOnElementWithSelector(editConceptCard);
    await this.expectElementToBeVisible(richTextAreaField);
  }

  /**
   * Copies the worked example from the review material rich text editor.
   */
  async copyWorkedExampleFromReviewMaterialRte(): Promise<void> {
    await this.grantClipboardPermissions();
    await this.expectElementToBeVisible(workedExampleWidget);
    await this.copyUntilClipboardContains(
      () => this.selectAndCopyElement(workedExampleWidget),
      'workedexample'
    );
  }

  /**
   * Copies all the content from the review material rich text editor and waits
   * until the clipboard holds it.
   * @param {string} expectedText - Text that the copied content contains.
   */
  async copyContentFromReviewMaterialRte(expectedText: string): Promise<void> {
    await this.grantClipboardPermissions();
    try {
      await this.copyUntilClipboardContains(
        () => this.copyAllTextFrom(richTextAreaField),
        expectedText
      );
    } catch (error) {
      const editorHtml = await this.page
        .locator(richTextAreaField)
        .first()
        .evaluate(element => element.outerHTML)
        .catch(() => 'unavailable');
      throw new Error(
        `${(error as Error).message} Editor HTML: ${editorHtml.slice(0, 600)}`
      );
    }
  }

  /**
   * Clears all the content from the open rich text editor.
   */
  async clearRte(): Promise<void> {
    await this.expectElementToBeVisible(richTextAreaField);
    await this.clickOnElementWithSelector(richTextAreaField);
    await this.clearAllTextFrom(richTextAreaField);
  }

  /**
   * Types text in the review material rich text editor.
   * @param {string} text - The text to type.
   */
  async typeTextInReviewMaterialEditor(text: string): Promise<void> {
    await this.expectElementToBeVisible(richTextAreaField);
    await this.clickOnElementWithSelector(richTextAreaField);
    await this.typeInInputField(richTextAreaField, text);
    await this.expectTextContentToContain(richTextAreaField, text);
  }

  /**
   * Clears all the content from a rich text editor and checks if the
   * limit of WorkedExamples error disappears.
   */
  async clearRteAndCheckIfErrorDisappears(): Promise<void> {
    await this.clearRte();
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
    if (this.isViewportAtMobileWidth()) {
      return;
    }

    const errors: string[] = [];
    for (const [question, answer] of workedExamples) {
      const isQuestionPresent = await this.isTextPresentOnPage(question);
      if (!isQuestionPresent) {
        errors.push(
          `Expected WorkedExample Question ${question} to be present on the page, but it was not found.`
        );
      }
      const isAnswerPresent = await this.isTextPresentOnPage(answer);
      if (!isAnswerPresent) {
        errors.push(
          `Expected WorkedExample Answer ${answer} to be present on the page, but it was not found.`
        );
      }
    }

    if (errors.length > 0) {
      throw new Error(
        `Failed to verify WorkedExamples of skill:\n${errors.join('\n')}`
      );
    }
  }
}

export const CurriculumAdminFactory = (page: Page): CurriculumAdmin => {
  return new CurriculumAdmin(page);
};
