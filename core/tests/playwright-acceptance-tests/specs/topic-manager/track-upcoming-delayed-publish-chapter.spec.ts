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
 * @fileoverview Acceptance test for tracking upcoming and delayed chapter
 * publications in a serial-chapter curriculum.
 */

import {expect, Response, test} from '@playwright/test';
import {UserFactory} from '../../utilities/common/user-factory';
import testConstants from '../../utilities/common/test-constants';
import {CurriculumAdmin} from '../../utilities/user/curriculum-admin';
import {ExplorationEditor} from '../../utilities/user/exploration-editor';
import {TopicManager} from '../../utilities/user/topic-manager';
import {ReleaseCoordinator} from '../../utilities/user/release-coordinator';

const ROLES = testConstants.Roles;
const STORY_NAME = "Jamie's Adventures in the Arcade";
const TOPIC_NAME = 'Place Values';
const SKILL_NAME = 'Place Values skills';
const CHAPTER_TITLES = [
  'What are the Place Values',
  'Find the Value of a Number',
  'Comparing Numbers',
  'Rounding Numbers part 1',
];

const storyTitleSelector = '.e2e-test-story-title';
const storyEditorContainerSelector = '.e2e-test-story-editor';
const chapterTitleSelector = '.e2e-test-chapter-title';
const chapterEditorContainerSelector = '.e2e-test-chapter-editor';
const chapterDescriptionField = '.e2e-test-add-chapter-description';
const plannedPublicationDateInput = '.e2e-test-planned-publication-date-input';
const outlineEditorInput = '.e2e-test-rte';
const saveOutlineButton = '.e2e-test-node-outline-save-button';
const finalizeOutlineCheckbox = '.e2e-test-finalize-outline';
const markReadyToPublishButton = '.e2e-test-mark-as-ready-to-publish-button';
const mobileReadyToPublishButton = '.ready-to-publish-mobile-option';
const mobileSaveStoryChangesDropdown =
  'div.navbar-mobile-options .e2e-test-mobile-changes-dropdown';
const mobilePublishStoryOption =
  'div.navbar-mobile-options .story-nav-dropdown-option.' +
  'e2e-test-mobile-publish-button';
const mobilePublishStoryButton = `${mobilePublishStoryOption} > div`;
const mobileOptionsSelector = '.e2e-test-mobile-options-base';
const mobileCollapsibleCardHeaderSelector =
  '.oppia-mobile-collapsible-card-header';
const mobileStoriesCollapsibleCardHeaderSelector =
  '.e2e-test-mobile-stories-collapsible-card-header';
const mobileChapterCollapsibleCard = '.e2e-test-mobile-add-chapter';
const chapterOutlineHeaderSelector =
  '.e2e-test-add-chapter-outline .story-node-header';
const acquiredSkillsHeaderSelector = '.e2e-test-section-header-acquired-skills';
const publishUptoChaptersDropdownSelector =
  'select.e2e-test-publish-up-to-chapter-dropdown';
const publishChapterButton = '.e2e-test-publish-chapters-button';
const cancelUnpublishModalButton = '.e2e-test-cancel-unpublish-modal-button';
const confirmUnpublishModalButton = '.e2e-test-confirm-unpublish-modal-button';
const storyNodeSelector = 'tr.story-node';
const chapterStatusSelector = '.e2e-test-chapter-status';
const chapterPlannedPublicationDateSelector =
  'td.chapter-planned-publication-date';
const addAcquiredSkillButton = '.e2e-test-add-acquired-skill';
const skillNameInputSelector = '.e2e-test-skill-name-input';
const skillSelectionItemSelector = '.e2e-test-skill-selection-item';
const confirmSkillSelectionButtonSelector =
  '.e2e-test-confirm-skill-selection-button';
const dragHandleSelector = 'tr.cdk-drag';
const dragHandlerSelector = '.drag-handler';
const publishedChaptersDropErrorSelector =
  '.e2e-test-published-chapters-drop-error';

interface StoryPutRequestPayload {
  commit_message?: string;
  story_publication_action?: string;
}

test.describe.configure({mode: 'serial'});

test.describe('Topic Manager', function () {
  let curriculumAdmin: CurriculumAdmin & ExplorationEditor & TopicManager;
  let releaseCoordinator: ReleaseCoordinator;
  const chapterIds: string[] = [];

  const openStoryEditor = async function (): Promise<void> {
    await curriculumAdmin.openTopicEditor(TOPIC_NAME);
    const storyTitles = curriculumAdmin.page.locator(storyTitleSelector);

    if (
      curriculumAdmin.isViewportAtMobileWidth() &&
      !(await storyTitles.first().isVisible())
    ) {
      await curriculumAdmin.page
        .locator(mobileStoriesCollapsibleCardHeaderSelector)
        .click();
    }

    const storyTitle = storyTitles.filter({hasText: STORY_NAME});
    await expect(storyTitle).toHaveCount(1);
    await storyTitle.click();
    await expect(
      curriculumAdmin.page.locator(storyEditorContainerSelector)
    ).toBeVisible();
  };

  const openChapterEditor = async function (
    chapterName: string
  ): Promise<void> {
    await openStoryEditor();

    if (
      curriculumAdmin.isViewportAtMobileWidth() &&
      !(await curriculumAdmin.page
        .locator(chapterTitleSelector)
        .first()
        .isVisible())
    ) {
      await curriculumAdmin.clickOnElementWithSelector(
        mobileChapterCollapsibleCard
      );
    }

    const chapterTitle = curriculumAdmin.page
      .locator(chapterTitleSelector)
      .filter({hasText: chapterName});
    await expect(chapterTitle).toHaveCount(1);
    await chapterTitle.click();
    await expect(
      curriculumAdmin.page.locator(chapterEditorContainerSelector)
    ).toBeVisible();
  };

  const getPlannedPublicationDateIso = function (): string {
    const publicationDate = new Date();
    publicationDate.setDate(publicationDate.getDate() + 3);
    return publicationDate.toISOString().slice(0, 10);
  };

  const setPlannedPublicationDate = async function (
    plannedDateIso: string
  ): Promise<void> {
    const publicationDateInput = curriculumAdmin.page.locator(
      plannedPublicationDateInput
    );
    await publicationDateInput.fill(plannedDateIso);
    await publicationDateInput.blur();
  };

  const addAcquiredSkill = async function (skillName: string): Promise<void> {
    await curriculumAdmin.scrollToBottomOfPage();
    const addButtons = curriculumAdmin.page.locator(addAcquiredSkillButton);
    if (
      curriculumAdmin.isViewportAtMobileWidth() &&
      !(await addButtons.first().isVisible())
    ) {
      await curriculumAdmin.page.locator(acquiredSkillsHeaderSelector).click();
    }
    let addButtonIndex = -1;
    for (let index = 0; index < (await addButtons.count()); index++) {
      if (await addButtons.nth(index).isVisible()) {
        addButtonIndex = index;
        break;
      }
    }
    if (addButtonIndex === -1) {
      throw new Error('Add acquired skill button not found.');
    }
    await addButtons.nth(addButtonIndex).click();
    await curriculumAdmin.page.locator(skillNameInputSelector).fill(skillName);

    const skillOption = curriculumAdmin.page
      .locator(skillSelectionItemSelector)
      .filter({hasText: skillName});
    await expect(skillOption).toHaveCount(1);
    await skillOption.locator('.mat-radio-container').click();
    await curriculumAdmin.page
      .locator(confirmSkillSelectionButtonSelector)
      .click();
    await expect(
      curriculumAdmin.page.locator(confirmSkillSelectionButtonSelector)
    ).toBeHidden();
  };

  const markChapterReadyToPublish = async function (): Promise<void> {
    const saveChapterResponsePromise = curriculumAdmin.page.waitForResponse(
      isChapterStatusSaveResponse
    );
    if (curriculumAdmin.isViewportAtMobileWidth()) {
      await curriculumAdmin.page
        .locator(mobileSaveStoryChangesDropdown)
        .click();
      await curriculumAdmin.page.locator(mobileReadyToPublishButton).click();
      await saveChapterResponsePromise;
      return;
    }

    await curriculumAdmin.page.locator(markReadyToPublishButton).click();
    await saveChapterResponsePromise;
    await expect(
      curriculumAdmin.page.locator(markReadyToPublishButton)
    ).toBeHidden();
  };

  const selectChaptersToPublish = async function (
    dropdownValue: string
  ): Promise<void> {
    if (
      curriculumAdmin.isViewportAtMobileWidth() &&
      !(await curriculumAdmin.page
        .locator(publishUptoChaptersDropdownSelector)
        .isVisible())
    ) {
      const collapsibleCards = curriculumAdmin.page.locator(
        mobileCollapsibleCardHeaderSelector
      );
      if ((await collapsibleCards.count()) < 2) {
        throw new Error('Not enough collapsible cards found for chapter list.');
      }
      await collapsibleCards.nth(1).click();
    }
    const dropdown = curriculumAdmin.page.locator(
      publishUptoChaptersDropdownSelector
    );
    await dropdown.selectOption({value: dropdownValue});
    await expect(dropdown).toHaveValue(dropdownValue);
    if (dropdownValue !== '-1' && !curriculumAdmin.isViewportAtMobileWidth()) {
      await expect(
        curriculumAdmin.page.locator(publishChapterButton)
      ).toBeEnabled();
    }
  };

  const publishChapterDraft = async function (): Promise<void> {
    if (curriculumAdmin.isViewportAtMobileWidth()) {
      const publishOption = curriculumAdmin.page.locator(
        mobilePublishStoryOption
      );
      if (!(await publishOption.isVisible())) {
        await curriculumAdmin.page.locator(mobileOptionsSelector).click();
        await curriculumAdmin.page
          .locator(mobileSaveStoryChangesDropdown)
          .click();
      }
      await expect(publishOption).toBeVisible();
      await expect(publishOption).not.toHaveClass(/\bdisabled\b/);
      await curriculumAdmin.page.locator(mobilePublishStoryButton).click();
      return;
    }
    await curriculumAdmin.page.locator(publishChapterButton).click();
  };

  const parsePutRequestPayload = function (
    response: Response,
    urlSubstring: string
  ): StoryPutRequestPayload | null {
    if (
      !response.url().includes(urlSubstring) ||
      response.request().method() !== 'PUT' ||
      response.status() !== 200
    ) {
      return null;
    }
    const postData = response.request().postData();
    if (!postData) {
      return null;
    }
    // RequestInterceptor wraps PUT JSON bodies in multipart/form-data under
    // the "payload" field, so extract that field before parsing JSON.
    let payloadJson: string | null = null;
    const trimmedPostData = postData.trimStart();
    if (trimmedPostData.startsWith('{')) {
      payloadJson = trimmedPostData;
    } else {
      const boundary = postData.split(/\r?\n/, 1)[0];
      if (boundary.startsWith('--')) {
        for (const part of postData.split(boundary)) {
          if (
            /Content-Disposition:\s*form-data;\s*name="payload"/i.test(part)
          ) {
            const headerEndMatch = /\r?\n\r?\n/.exec(part);
            if (headerEndMatch) {
              payloadJson = part
                .slice(headerEndMatch.index + headerEndMatch[0].length)
                .replace(/\r?\n$/, '');
            }
            break;
          }
        }
      }
    }
    if (!payloadJson) {
      return null;
    }
    try {
      const parsedPayload = JSON.parse(payloadJson) as StoryPutRequestPayload;
      if (!parsedPayload || typeof parsedPayload !== 'object') {
        return null;
      }
      const validatedPayload: StoryPutRequestPayload = {};
      if (typeof parsedPayload.commit_message === 'string') {
        validatedPayload.commit_message = parsedPayload.commit_message;
      }
      if (typeof parsedPayload.story_publication_action === 'string') {
        validatedPayload.story_publication_action =
          parsedPayload.story_publication_action;
      }
      return validatedPayload;
    } catch {
      return null;
    }
  };

  const isChapterStatusSaveResponse = function (response: Response): boolean {
    const payload = parsePutRequestPayload(
      response,
      '/story_editor_handler/data/'
    );
    return payload?.commit_message === 'Changed Chapter Status';
  };

  const isPublishedChaptersSaveResponse = function (
    response: Response
  ): boolean {
    const payload = parsePutRequestPayload(
      response,
      '/story_editor_handler/data/'
    );
    return payload?.commit_message === 'Published chapters';
  };

  const isStoryPublishResponse = function (response: Response): boolean {
    const payload = parsePutRequestPayload(response, '/story_publish_handler/');
    return payload?.story_publication_action === 'publish';
  };

  const isUnpublishedChaptersSaveResponse = function (
    response: Response
  ): boolean {
    const payload = parsePutRequestPayload(
      response,
      '/story_editor_handler/data/'
    );
    return payload?.commit_message === 'Unpublished chapters';
  };

  const isStoryPermanentUnpublishResponse = function (
    response: Response
  ): boolean {
    const payload = parsePutRequestPayload(response, '/story_publish_handler/');
    return payload?.story_publication_action === 'permanent_unpublish';
  };

  const publishChaptersUpTo = async function (
    dropdownValue: string,
    expectStoryPublish: boolean
  ): Promise<void> {
    await selectChaptersToPublish(dropdownValue);
    const responsePromises: Promise<Response>[] = [
      curriculumAdmin.page.waitForResponse(isPublishedChaptersSaveResponse),
    ];
    if (expectStoryPublish) {
      responsePromises.push(
        curriculumAdmin.page.waitForResponse(isStoryPublishResponse)
      );
    }
    await publishChapterDraft();
    await Promise.all(responsePromises);
  };

  const expectChapterStatuses = async function (
    expectedChapterNames: string[],
    status: string
  ): Promise<void> {
    const rows = curriculumAdmin.page.locator(storyNodeSelector);
    if (
      curriculumAdmin.isViewportAtMobileWidth() &&
      !(await rows.first().isVisible())
    ) {
      const collapsibleCards = curriculumAdmin.page.locator(
        mobileCollapsibleCardHeaderSelector
      );
      if ((await collapsibleCards.count()) < 2) {
        throw new Error('Not enough collapsible cards found for chapter list.');
      }
      await collapsibleCards.nth(1).click();
    }

    for (const chapterName of expectedChapterNames) {
      const chapterRow = rows.filter({hasText: chapterName});
      await expect(chapterRow).toHaveCount(1);
      await expect(chapterRow.locator(chapterStatusSelector)).toHaveText(
        status
      );
    }
  };

  const expectChapterPlannedPublicationDates = async function (
    expectedChapterNames: string[],
    expectedDateIso: string | null
  ): Promise<void> {
    const rows = curriculumAdmin.page.locator(storyNodeSelector);
    if (
      curriculumAdmin.isViewportAtMobileWidth() &&
      !(await rows.first().isVisible())
    ) {
      const collapsibleCards = curriculumAdmin.page.locator(
        mobileCollapsibleCardHeaderSelector
      );
      if ((await collapsibleCards.count()) < 2) {
        throw new Error('Not enough collapsible cards found for chapter list.');
      }
      await collapsibleCards.nth(1).click();
    }

    const expectedDateText =
      expectedDateIso === null
        ? '-'
        : await curriculumAdmin.page.evaluate(
            (dateString: string) =>
              new Date(dateString).toLocaleDateString(undefined, {
                dateStyle: 'medium',
              }),
            expectedDateIso
          );

    for (const chapterName of expectedChapterNames) {
      const chapterRow = rows.filter({hasText: chapterName});
      await expect(chapterRow).toHaveCount(1);
      await expect(
        chapterRow.locator(chapterPlannedPublicationDateSelector)
      ).toHaveText(expectedDateText);
    }
  };

  const expectStoryScreenshotToMatch = async function (
    imageName: string
  ): Promise<void> {
    const screenshotStyles = await curriculumAdmin.page.addStyleTag({
      content: `
        tr.story-node td.chapter-last-modified,
        tr.story-node td.chapter-planned-publication-date,
        tr.arc-chapter-row td.arc-chapter-modified,
        tr.arc-chapter-row td.arc-chapter-date {
          color: transparent !important;
        }
        tr.story-node td.chapter-last-modified *,
        tr.story-node td.chapter-planned-publication-date *,
        tr.arc-chapter-row td.arc-chapter-modified *,
        tr.arc-chapter-row td.arc-chapter-date * {
          visibility: hidden !important;
        }
      `,
    });
    try {
      await curriculumAdmin.expectScreenshotToMatch(imageName);
    } finally {
      await screenshotStyles.evaluate(styleElement => styleElement.remove());
    }
  };

  const readyToPublishChapter = async function (
    chapterName: string,
    includeDetails: boolean,
    plannedDateIso: string
  ): Promise<void> {
    await openChapterEditor(chapterName);
    if (includeDetails) {
      await curriculumAdmin.page
        .locator(chapterDescriptionField)
        .fill('This is a chapter description.');
    }
    await setPlannedPublicationDate(plannedDateIso);
    if (includeDetails) {
      const outlineEditor = curriculumAdmin.page.locator(outlineEditorInput);
      if (
        curriculumAdmin.isViewportAtMobileWidth() &&
        !(await outlineEditor.isVisible())
      ) {
        await curriculumAdmin.page
          .locator(chapterOutlineHeaderSelector)
          .click();
      }
      await outlineEditor.click();
      await curriculumAdmin.typeInInputField(
        outlineEditorInput,
        'This is an outline.'
      );
      await curriculumAdmin.page.locator(saveOutlineButton).click();
      await curriculumAdmin.page.locator(finalizeOutlineCheckbox).click();
      await addAcquiredSkill(SKILL_NAME);
    }
    await curriculumAdmin.saveStoryDraft();
    await markChapterReadyToPublish();
  };

  const dragChapter = async function (
    sourceChapterName: string,
    targetChapterName: string
  ): Promise<void> {
    const rows = curriculumAdmin.page.locator(dragHandleSelector);
    const source = rows
      .filter({hasText: sourceChapterName})
      .locator(dragHandlerSelector);
    const target = rows
      .filter({hasText: targetChapterName})
      .locator(dragHandlerSelector);
    await expect(source).toHaveCount(1);
    await expect(target).toHaveCount(1);
    await source.scrollIntoViewIfNeeded();
    await target.scrollIntoViewIfNeeded();
    await expect(source).toBeVisible();
    await expect(target).toBeVisible();

    const sourceBox = await source.boundingBox();
    const targetBox = await target.boundingBox();
    if (!sourceBox || !targetBox) {
      throw new Error('Could not get drag coordinates.');
    }

    await curriculumAdmin.page.mouse.move(
      sourceBox.x + sourceBox.width / 2,
      sourceBox.y + sourceBox.height / 2
    );
    await curriculumAdmin.page.mouse.down();
    const sourceX = sourceBox.x + sourceBox.width / 2;
    const sourceY = sourceBox.y + sourceBox.height / 2;
    const targetX = targetBox.x + targetBox.width / 2;
    const targetY = targetBox.y + targetBox.height / 4;

    await curriculumAdmin.page.mouse.move(sourceX, sourceY - 30, {steps: 8});
    await curriculumAdmin.page.mouse.move(targetX, targetY, {steps: 30});
    await curriculumAdmin.page.mouse.up();
    await expect(rows.filter({hasText: sourceChapterName})).toHaveCount(1);
  };

  test.beforeAll(async function ({browser}) {
    test.setTimeout(15000000);
    curriculumAdmin = await UserFactory.createNewUser(
      'curriculumAdm',
      'curriculumAdmin@example.com',
      browser,
      [ROLES.CURRICULUM_ADMIN]
    );
    releaseCoordinator = await UserFactory.createNewUser(
      'releaseAdm',
      'releaseAdm@example.com',
      browser,
      [ROLES.RELEASE_COORDINATOR]
    );

    await releaseCoordinator.enableFeatureFlag(
      'serial_chapter_launch_curriculum_admin_view'
    );
    await releaseCoordinator.enableFeatureFlag(
      'serial_chapter_launch_learner_view'
    );
    await UserFactory.closeBrowserForUser(releaseCoordinator);

    await curriculumAdmin.createNewClassroom('Math', 'math');
    await curriculumAdmin.updateClassroom(
      'Math',
      'Welcome to Math classroom!',
      'This course covers basic operations.',
      'In this course, you will learn the following topics: Place Values.'
    );
    await curriculumAdmin.createAndPublishTopic(
      TOPIC_NAME,
      'Place Values subtopics',
      SKILL_NAME,
      true
    );
    await curriculumAdmin.createQuestionsForSkill(SKILL_NAME, 7);
    await curriculumAdmin.addTopicToClassroom('Math', TOPIC_NAME);
    await curriculumAdmin.publishClassroom('Math');

    for (const [index, chapterName] of CHAPTER_TITLES.entries()) {
      const explorationId =
        await curriculumAdmin.createAndPublishExplorationWithCards(
          chapterName,
          'Algebra',
          1,
          index === 0
        );
      chapterIds.push(explorationId);
    }

    await curriculumAdmin.addStoryToTopic(STORY_NAME, 'story', TOPIC_NAME);
    await openStoryEditor();
    for (const [index, explorationId] of chapterIds.entries()) {
      await curriculumAdmin.addChapter(CHAPTER_TITLES[index], explorationId);
    }
    await curriculumAdmin.saveStoryDraft();
  });

  test('should track upcoming or delayed publications and publish chapters', async function () {
    test.setTimeout(testConstants.DEFAULT_SPEC_TIMEOUT_MSECS);
    const plannedPublicationDateIso = getPlannedPublicationDateIso();
    await readyToPublishChapter(
      CHAPTER_TITLES[0],
      true,
      plannedPublicationDateIso
    );
    await curriculumAdmin.scrollToTopOfPage();
    await expectStoryScreenshotToMatch('chapterMarkedAsReadyToPublish');

    await openStoryEditor();
    await expectChapterPlannedPublicationDates(
      [CHAPTER_TITLES[0]],
      plannedPublicationDateIso
    );
    await publishChaptersUpTo('0', true);
    await openStoryEditor();
    await expectChapterPlannedPublicationDates(
      [CHAPTER_TITLES[0]],
      plannedPublicationDateIso
    );
    await selectChaptersToPublish('-1');
    await publishChapterDraft();
    await expect(
      curriculumAdmin.page.locator(cancelUnpublishModalButton)
    ).toBeVisible();
    await expectStoryScreenshotToMatch('unpublishConfirmationPopup');
    await curriculumAdmin.page.locator(cancelUnpublishModalButton).click();
    await expect(curriculumAdmin.page.locator('ngb-modal-window')).toBeHidden();
    await expectChapterStatuses([CHAPTER_TITLES[0]], 'Published');

    await selectChaptersToPublish('-1');
    await publishChapterDraft();
    await expect(
      curriculumAdmin.page.locator(confirmUnpublishModalButton)
    ).toBeVisible();
    const unpublishSaveResponsePromise = curriculumAdmin.page.waitForResponse(
      isUnpublishedChaptersSaveResponse
    );
    const unpublishStatusResponsePromise = curriculumAdmin.page.waitForResponse(
      isStoryPermanentUnpublishResponse
    );
    await curriculumAdmin.page.locator(confirmUnpublishModalButton).click();
    await Promise.all([
      unpublishSaveResponsePromise,
      unpublishStatusResponsePromise,
    ]);
    await expect(curriculumAdmin.page.locator('ngb-modal-window')).toBeHidden();
    await openStoryEditor();
    await expectChapterStatuses(CHAPTER_TITLES.slice(0, 2), 'Draft');
    await expectChapterPlannedPublicationDates(
      CHAPTER_TITLES.slice(0, 2),
      null
    );

    await readyToPublishChapter(
      CHAPTER_TITLES[0],
      false,
      plannedPublicationDateIso
    );
    if (!curriculumAdmin.isViewportAtMobileWidth()) {
      await openStoryEditor();
      await publishChaptersUpTo('0', true);
      await openStoryEditor();
      await dragChapter(CHAPTER_TITLES[1], CHAPTER_TITLES[0]);
      await expect(
        curriculumAdmin.page.locator(publishedChaptersDropErrorSelector)
      ).toHaveText('The positions of published chapters cannot be changed.');
    }

    await readyToPublishChapter(
      CHAPTER_TITLES[1],
      true,
      plannedPublicationDateIso
    );
    if (!curriculumAdmin.isViewportAtMobileWidth()) {
      await openStoryEditor();
      await dragChapter(CHAPTER_TITLES[1], CHAPTER_TITLES[2]);
      await expect(
        curriculumAdmin.page.locator(
          `${storyNodeSelector} ${chapterTitleSelector}`
        )
      ).toHaveText([
        CHAPTER_TITLES[0],
        CHAPTER_TITLES[2],
        CHAPTER_TITLES[1],
        CHAPTER_TITLES[3],
      ]);
      await curriculumAdmin.scrollToTopOfPage();
      await expectStoryScreenshotToMatch(
        'Chap3ComparingNumberDraggedWithChap2FindValue'
      );
      await curriculumAdmin.saveStoryDraft();
    }
    await readyToPublishChapter(
      CHAPTER_TITLES[2],
      true,
      plannedPublicationDateIso
    );
    await readyToPublishChapter(
      CHAPTER_TITLES[3],
      true,
      plannedPublicationDateIso
    );

    await openStoryEditor();
    await publishChaptersUpTo('3', curriculumAdmin.isViewportAtMobileWidth());
    // Reopen the story to confirm the published chapter statuses and planned
    // publication dates persist after a fresh backend reload.
    await openStoryEditor();
    await expectChapterStatuses(CHAPTER_TITLES, 'Published');
    await expectChapterPlannedPublicationDates(
      CHAPTER_TITLES,
      plannedPublicationDateIso
    );
    await curriculumAdmin.scrollToTopOfPage();
    await expectStoryScreenshotToMatch('allChaptersInPublishedState');
  });

  test.afterAll(async function () {
    await UserFactory.closeAllBrowsers();
  });
});
