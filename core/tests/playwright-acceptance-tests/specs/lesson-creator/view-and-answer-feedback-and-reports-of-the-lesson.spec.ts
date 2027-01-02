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
 * @fileoverview Acceptance test from CUJv3 Doc
 * https://docs.google.com/spreadsheets/d/17Y5yOGuy0y5YFPPCUF5fZAZjEyY60bq6J0lik6yH3KE
 *
 * LC.6. view-and-answer-feedback-and-reports-of-the-lesson.
 */

import {expect, test} from '@playwright/test';
import {doesDestinationUrlMatch} from '../../utilities/common/playwright-utils';
import {UserFactory} from '../../utilities/common/user-factory';
import testConstants, {FILEPATHS} from '../../utilities/common/test-constants';
import {LoggedInUser} from '../../utilities/user/logged-in-user';
import {LoggedOutUser} from '../../utilities/user/logged-out-user';
import {ReleaseCoordinator} from '../../utilities/user/release-coordinator';
import {ExplorationEditor} from '../../utilities/user/exploration-editor';
import {showMessage} from '../../utilities/common/show-message';
import {
  FEEDBACK_STATUS_LABELS,
  FeedbackStatus,
} from '../../../../templates/domain/feedback/feedback.model';

const ROLES = testConstants.Roles;
const statusLabels = FEEDBACK_STATUS_LABELS;

/**
 * Captures a feedback-detail screenshot with volatile fields (submitted
 * timestamp, generated exploration ID, and report page URL) clamped to a
 * single line and masked so random IDs and run timestamps do not shift layout.
 */
const expectFeedbackDetailScreenshotToMatch = async function (
  user: LoggedInUser,
  imageName: string,
  scrollToSelector?: string
): Promise<void> {
  await user.page.evaluate(() => {
    const style = document.createElement('style');
    style.id = 'pw-stabilize-feedback-detail-fields';
    style.textContent = `
      .e2e-test-feedback-detail-exploration-value,
      .e2e-test-feedback-detail-page-url-value,
      .e2e-test-feedback-details-section .oppia-feedback-detail-field:first-child .oppia-feedback-detail-field-value {
        display: block !important;
        white-space: nowrap !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
        max-width: 100% !important;
      }
    `;
    document.head.appendChild(style);
  });

  try {
    if (scrollToSelector) {
      await user.page
        .locator(scrollToSelector)
        .evaluate(el => el.scrollIntoView({block: 'center'}));
    }
    const mask = [
      user.page.locator('.e2e-test-feedback-detail-exploration-value'),
      user.page.locator('.e2e-test-feedback-detail-page-url-value'),
      user.page
        .locator(
          '.e2e-test-feedback-details-section .oppia-feedback-detail-field'
        )
        .first()
        .locator('.oppia-feedback-detail-field-value'),
    ];
    await user.expectScreenshotToMatch(imageName, undefined, {mask});
  } finally {
    await user.page.evaluate(() => {
      document.getElementById('pw-stabilize-feedback-detail-fields')?.remove();
    });
  }
};

test.describe('Lesson Creator', function () {
  test.describe.configure({mode: 'serial'});

  let loggedInLearner: LoggedInUser & LoggedOutUser;
  let releaseCoordinator: ReleaseCoordinator;
  let lessonCreator: ExplorationEditor & LoggedInUser;
  let expId: string;

  test.beforeAll(async function ({browser}) {
    test.setTimeout(350000);
    lessonCreator = await UserFactory.createNewUser(
      'LessonCreator',
      'lessoncreator@example.com',
      browser
    );
    releaseCoordinator = await UserFactory.createNewUser(
      'releaseCoordinator',
      'releaseCoordinator@example.com',
      browser,
      [ROLES.RELEASE_COORDINATOR]
    );
    await releaseCoordinator.enableFeatureFlag(
      'exploration_editor_new_creator_feedback_tab'
    );
    await releaseCoordinator.enableFeatureFlag('web_feedback_modal_enabled');
    await releaseCoordinator.enableFeatureFlag('new_lesson_player');
    await UserFactory.closeBrowserForUser(releaseCoordinator);

    await lessonCreator.navigateToCreatorDashboardPage();
    await lessonCreator.navigateToExplorationEditorFromCreatorDashboard();
    await lessonCreator.dismissWelcomeModal();
    await lessonCreator.updateCardContent('Introduction to Fractions');
    await lessonCreator.addInteraction('Number Input');
    await lessonCreator.addResponsesToTheInteraction(
      'Number Input',
      '-1',
      'Perfect!',
      'Last Card',
      true
    );
    await lessonCreator.editDefaultResponseFeedbackInExplorationEditorPage(
      'Wrong, try again!'
    );
    await lessonCreator.addHintToState(
      'Remember that negative numbers are less than 0.'
    );
    await lessonCreator.addSolutionToState(
      '-99',
      'The number -99 is a negative number.',
      true
    );
    await lessonCreator.saveExplorationDraft();

    // Navigate to the new card and add completion content.
    await lessonCreator.navigateToCard('Last Card');
    await lessonCreator.updateCardContent(
      'Congratulations! You have completed the exploration.'
    );
    await lessonCreator.addInteraction('End Exploration');

    // Save the draft.
    await lessonCreator.saveExplorationDraft();

    expId = await lessonCreator.publishExplorationWithMetadata(
      'What are the Place Values',
      'Learn the basics of place values',
      'Algebra'
    );

    loggedInLearner = await UserFactory.createNewUser(
      'learner',
      'learner@example.com',
      browser
    );

    await loggedInLearner.playLesson(expId);
    await loggedInLearner.submitAnswer('1');
    await loggedInLearner.expectOppiaFeedbackToBe('Wrong, try again!');
    await loggedInLearner.toggleOptionsSidebar();

    await loggedInLearner.clickLessonFeedbackButton(true);
    await loggedInLearner.submitFeedbackInTextArea('Question 2 is confusing.');
    await loggedInLearner.clickButtonInModal(
      'Send Feedback to the Lessons Team',
      'confirm'
    );

    await loggedInLearner.clickLessonFeedbackButton(true);
    await loggedInLearner.submitFeedbackInTextArea(
      'This card does not accept my answer.'
    );
    await loggedInLearner.clickButtonInModal(
      'Send Feedback to the Lessons Team',
      'confirm'
    );

    await loggedInLearner.clickReportLessonButton(true);
    await loggedInLearner.selectReportIssueChip('typo');
    await loggedInLearner.submitFeedbackInTextArea(
      'There is a typo in the question text.'
    );
    await loggedInLearner.addFeedbackScreenshot(FILEPATHS.OPPIA_PAGE);
    await loggedInLearner.expectFeedbackScreenshotPreviewToBePresent(true);
    await loggedInLearner.expectIncludeTechnicalLogToBePresent(false);
    await loggedInLearner.clickButtonInModal('Report an Issue', 'confirm');
    showMessage(
      'Learner has submitted  2 feedback and  1 report for the lesson.'
    );
  });

  test('should see the new Exploration Feedback tab and its default list', async function () {
    await lessonCreator.navigateToCreatorDashboardPage();
    await lessonCreator.openExplorationInExplorationEditor(
      'What are the Place Values'
    );
    await lessonCreator.navigateToFeedbackTab();
    await lessonCreator.expectNewExplorationFeedbackTab();
    await lessonCreator.verifyNewExplorationEditorFeedbacktabFilterRowContents();
    await lessonCreator.verifyDefaultNewExplorationFeedbackTabFilter();
    await lessonCreator.verifyNewExplorationEditorFeedbackListColumns(
      'feedback'
    );

    await lessonCreator.expectFeedbackTableEntry({
      description: 'This card does not accept my answer.',
      status: statusLabels[FeedbackStatus.OPEN],
      lessonTitle: 'What are the Place Values',
    });
    await lessonCreator.expectFeedbackTableEntry({
      description: 'Question 2 is confusing.',
      status: statusLabels[FeedbackStatus.OPEN],
      lessonTitle: 'What are the Place Values',
    });

    await lessonCreator.expectScreenshotToMatch(
      'newExplorationEditorFeedbackTab'
    );
  });

  test('should view content of feedback and report entries', async function () {
    await lessonCreator.clickOnFeedbackListEntryWithDescription(
      'Question 2 is confusing.'
    );
    await lessonCreator.expectScreenshotToMatch(
      'explorationFeedbackDetailView'
    );

    await lessonCreator.verifyExplorationFeedbackDetailView('feedback', 'Open');
    await lessonCreator.verifyFeedbackDetailPageDetailsSection(
      statusLabels[FeedbackStatus.OPEN],
      'Lesson',
      'Web'
    );
    await lessonCreator.verifyFeedbackDetailPageLessonContextSection(
      expId,
      '4',
      'Introduction',
      '0',
      '1'
    );
    await lessonCreator.clickReportedLessonVersionLink(expId, '4');
    await lessonCreator.clickReportedLessonStateEditorLink(
      expId,
      'Introduction'
    );

    await lessonCreator.verifyFeedbackDetailPageUserFeedbackSection(
      'Question 2 is confusing.'
    );
    await lessonCreator.verifyFeedbackDetailPageRepliesSection(false);
    await lessonCreator.verifyFeedbackDetailPageActionsSection(true);

    await lessonCreator.clickFeedbackDetailBackButton();
    await lessonCreator.expectNewExplorationFeedbackTab();

    await lessonCreator.selectCreatorFeedbackType('report');
    await lessonCreator.clickApplyButton();
    await lessonCreator.expectScreenshotToMatch('reportFeedbackList');
    await lessonCreator.clickOnFeedbackListEntryWithDescription(
      'There is a typo in the question text.'
    );

    await lessonCreator.verifyExplorationFeedbackDetailView(
      'report',
      'Open',
      'Typo'
    );
    await lessonCreator.verifyFeedbackDetailPageDetailsSection(
      statusLabels[FeedbackStatus.OPEN],
      'Lesson',
      'Web',
      `http://localhost:8181/lesson/${expId}`,
      'Typo'
    );
    await lessonCreator.verifyFeedbackDetailScreenshotSection();
    await expectFeedbackDetailScreenshotToMatch(
      lessonCreator,
      'reportEntryDetailedView'
    );

    await lessonCreator.verifyFeedbackDetailPageLessonContextSection(
      expId,
      '4',
      'Introduction',
      '0',
      '1'
    );

    await lessonCreator.verifyFeedbackDetailPageUserFeedbackSection(
      'There is a typo in the question text.'
    );
    await lessonCreator.verifyFeedbackDetailPageRepliesSection(false, true);
    await lessonCreator.clickFeedbackDetailBackButton();
  });

  test('should be able to change the status of feedbacks', async function () {
    await lessonCreator.clickClearButton();
    await lessonCreator.clickApplyButton();

    showMessage('Back to Default Feedback List');

    await lessonCreator.clickOnFeedbackListEntryWithDescription(
      'Question 2 is confusing.'
    );

    await lessonCreator.verifyFeedbackDetailStatusActionsButtons();
    await lessonCreator.clickFeedbackDetailStatusButton(
      FeedbackStatus.COMPLIMENT
    );

    await lessonCreator.verifyFeedbackStatusActions(
      FeedbackStatus.COMPLIMENT,
      FeedbackStatus.OPEN
    );
    await lessonCreator.expectToastMessage(
      'Feedback status updated to compliment.'
    );

    await expectFeedbackDetailScreenshotToMatch(
      lessonCreator,
      'feedbackAfterStatusChange',
      '.e2e-test-feedback-detail-action-compliment-status-btn'
    );

    await lessonCreator.verifyExplorationFeedbackDetailView(
      'feedback',
      'Compliment'
    );
    await lessonCreator.verifyFeedbackDetailPageDetailsSection(
      statusLabels[FeedbackStatus.COMPLIMENT],
      'Lesson',
      'Web'
    );

    await lessonCreator.clickFeedbackDetailBackButton();
    await lessonCreator.selectFeedbackStatusFilter(FeedbackStatus.COMPLIMENT);
    await lessonCreator.clickApplyButton();

    await lessonCreator.expectScreenshotToMatch('complimentFilterTableList');

    await lessonCreator.expectFeedbackTableEntry({
      description: 'Question 2 is confusing.',
      status: statusLabels[FeedbackStatus.COMPLIMENT],
      lessonTitle: 'What are the Place Values',
    });

    await lessonCreator.clickOnFeedbackListEntryWithDescription(
      'Question 2 is confusing.'
    );
    await lessonCreator.clickFeedbackDetailStatusButton(FeedbackStatus.FIXED);
    await lessonCreator.verifyFeedbackStatusActions(
      FeedbackStatus.FIXED,
      FeedbackStatus.COMPLIMENT
    );
    await lessonCreator.expectToastMessage('Feedback status updated to fixed.');
  });

  test("should be able to reply to a learner's lesson feedback", async function () {
    // Already in Entry 1 feedback.
    await lessonCreator.verifyFeedbackDetailPageRepliesSection(false);
    await lessonCreator.verifyFeedbackDetailPageActionsSection(true);

    await lessonCreator.submitFeedbackReplyInTextArea(
      'Thanks for pointing this out, we have fixed the question.'
    );
    await lessonCreator.sendFeedbackDetailReply();

    await lessonCreator.expectToastMessage('Reply sent successfully.');

    await lessonCreator.expectScreenshotToMatch('FeedbackWithCreatorReply');

    await lessonCreator.verifyfeedbackDetailResponseReply(
      'Thanks for pointing this out, we have fixed the question.'
    );
    await lessonCreator.verifyFeedbackDetailPageActionsSection(true);
  });

  test.afterAll(async function () {
    await UserFactory.closeAllBrowsers();
  });
});

test.describe('doesDestinationUrlMatch', () => {
  test('matches exact URLs', () => {
    expect(
      doesDestinationUrlMatch(
        'http://localhost:8181/explore/exp123?v=4#section',
        'http://localhost:8181/explore/exp123?v=4#section'
      )
    ).toBe(true);
  });

  test('matches valid /explore/{expId} to /lesson/{expId} redirect with query and hash', () => {
    expect(
      doesDestinationUrlMatch(
        'http://localhost:8181/lesson/exp123?v=4&mode=play#top',
        'http://localhost:8181/explore/exp123?mode=play&v=4#top'
      )
    ).toBe(true);
  });

  test('rejects invalid URLs', () => {
    expect(
      doesDestinationUrlMatch(
        'not-a-valid-url',
        'http://localhost:8181/explore/1'
      )
    ).toBe(false);
    expect(
      doesDestinationUrlMatch(
        'http://localhost:8181/explore/1',
        'not-a-valid-url'
      )
    ).toBe(false);
  });

  test('rejects mismatched origins and hashes', () => {
    expect(
      doesDestinationUrlMatch(
        'https://example.com/explore/exp123',
        'http://localhost:8181/explore/exp123'
      )
    ).toBe(false);
    expect(
      doesDestinationUrlMatch(
        'http://localhost:8181/explore/exp123#other',
        'http://localhost:8181/explore/exp123#section'
      )
    ).toBe(false);
  });

  test('rejects empty or mismatched exploration IDs and non-matching paths', () => {
    expect(
      doesDestinationUrlMatch(
        'http://localhost:8181/lesson/exp123',
        'http://localhost:8181/explore/'
      )
    ).toBe(false);
    expect(
      doesDestinationUrlMatch(
        'http://localhost:8181/lesson/exp999',
        'http://localhost:8181/explore/exp123'
      )
    ).toBe(false);
    expect(
      doesDestinationUrlMatch(
        'http://localhost:8181/explore/exp999',
        'http://localhost:8181/explore/exp123'
      )
    ).toBe(false);
    expect(
      doesDestinationUrlMatch(
        'http://localhost:8181/collection/col2',
        'http://localhost:8181/collection/col1'
      )
    ).toBe(false);
  });

  test('rejects missing, extra, or different query parameter keys', () => {
    expect(
      doesDestinationUrlMatch(
        'http://localhost:8181/explore/exp123?v=4&extra=1',
        'http://localhost:8181/explore/exp123?v=4'
      )
    ).toBe(false);
    expect(
      doesDestinationUrlMatch(
        'http://localhost:8181/explore/exp123?v=4',
        'http://localhost:8181/explore/exp123?v=4&extra=1'
      )
    ).toBe(false);
    expect(
      doesDestinationUrlMatch(
        'http://localhost:8181/explore/exp123?other=4',
        'http://localhost:8181/explore/exp123?v=4'
      )
    ).toBe(false);
  });

  test('rejects mismatched query parameter values and duplicate value counts', () => {
    expect(
      doesDestinationUrlMatch(
        'http://localhost:8181/explore/exp123?v=40',
        'http://localhost:8181/explore/exp123?v=4'
      )
    ).toBe(false);
    expect(
      doesDestinationUrlMatch(
        'http://localhost:8181/explore/exp123?tag=a&tag=a',
        'http://localhost:8181/explore/exp123?tag=a'
      )
    ).toBe(false);
    expect(
      doesDestinationUrlMatch(
        'http://localhost:8181/explore/exp123?tag=a&tag=c',
        'http://localhost:8181/explore/exp123?tag=a&tag=b'
      )
    ).toBe(false);
  });
});
