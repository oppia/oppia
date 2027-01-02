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
 * TL.1 View and manage lesson and platform reports.
 */

import {test} from '@playwright/test';
import {UserFactory} from '../../utilities/common/user-factory';
import testConstants from '../../utilities/common/test-constants';
import {LoggedInUser} from '../../utilities/user/logged-in-user';
import {INTERACTION_TYPES} from '../../utilities/user/exploration-editor';
import {showMessage} from '../../utilities/common/show-message';
import {
  FEEDBACK_STATUS_LABELS,
  FeedbackStatus,
  TechnicalTeamType,
} from '../../../../templates/domain/feedback/feedback.model';
import {TechTeamLead} from '../../utilities/user/tech-team-lead';

const ROLES = testConstants.Roles;
const statusLabels = FEEDBACK_STATUS_LABELS;

test.describe.configure({mode: 'serial'});

test.describe('Tech Team Lead', function () {
  let techTeamLead: TechTeamLead & LoggedInUser;
  let expId: string;

  test.beforeAll(async function ({browser}) {
    test.setTimeout(350000);
    const lessonCreator = await UserFactory.createNewUser(
      'LessonCreator',
      'lessoncreator@example.com',
      browser
    );
    const releaseCoordinator = await UserFactory.createNewUser(
      'releaseCoordinator',
      'releaseCoordinator@example.com',
      browser,
      [ROLES.RELEASE_COORDINATOR]
    );
    await releaseCoordinator.enableFeatureFlag(
      'technical_feedback_dashboard_enabled'
    );
    await releaseCoordinator.enableFeatureFlag('web_feedback_modal_enabled');
    await releaseCoordinator.enableFeatureFlag('new_lesson_player');
    await UserFactory.closeBrowserForUser(releaseCoordinator);

    techTeamLead = await UserFactory.createNewUser(
      'techLead',
      'techTeamLead@example.com',
      browser,
      [ROLES.TECH_TEAM_LEAD]
    );
    await UserFactory.closeSuperAdminBrowser();
    await lessonCreator.navigateToCreatorDashboardPage();
    await lessonCreator.navigateToExplorationEditorFromCreatorDashboard();
    await lessonCreator.dismissWelcomeModal();
    await lessonCreator.updateCardContent('Introduction to Fractions');
    await lessonCreator.addInteraction(INTERACTION_TYPES.NUMBER_INPUT);
    await lessonCreator.addResponsesToTheInteraction(
      INTERACTION_TYPES.NUMBER_INPUT,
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

    await lessonCreator.navigateToCard('Last Card');
    await lessonCreator.expectStateNameToBe('Last Card');
    await lessonCreator.updateCardContent(
      'Congratulations! You have completed the exploration.'
    );
    await lessonCreator.addInteraction(INTERACTION_TYPES.END_EXPLORATION);

    await lessonCreator.saveExplorationDraft();

    expId = await lessonCreator.publishExplorationWithMetadata(
      'What are the Place Values',
      'Learn the basics of place values',
      'Algebra'
    );

    await UserFactory.closeBrowserForUser(lessonCreator);
    const loggedInLearner = await UserFactory.createNewUser(
      'learner',
      'learner@example.com',
      browser
    );

    await loggedInLearner.navigateToCreatorDashboardPage();
    await loggedInLearner.clickOnProfileDropdown();
    await loggedInLearner.expectProfileDropdownToContainElementWithContent(
      'Report a Website Issue'
    );
    await loggedInLearner.openReportASiteIssueModal();
    showMessage('Clicked on "Report a Website Issue" button.');
    await loggedInLearner.submitFeedbackInTextArea(
      'Failing to load dashboard.'
    );
    await loggedInLearner.addFeedbackScreenshot(testConstants.data.oppiaPage);
    await loggedInLearner.uncheckIncludeTechnicalLogs();
    await loggedInLearner.submitIssueReport('Report a Website Issue');
    showMessage('Submitted a site report.');

    await loggedInLearner.navigateToLearnerDashboardAsLoggedInUser();
    await loggedInLearner.clickOnProfileDropdown();
    await loggedInLearner.expectProfileDropdownToContainElementWithContent(
      'Report a Website Issue'
    );
    await loggedInLearner.openReportASiteIssueModal();
    showMessage('Clicked on "Report a Website Issue" button.');
    await loggedInLearner.submitFeedbackInTextArea(
      'My goal progress are not matching.'
    );
    await loggedInLearner.uncheckIncludeTechnicalLogs();
    await loggedInLearner.submitIssueReport('Report a Website Issue');
    showMessage('Submitted two site reports.');

    await loggedInLearner.playLesson(expId);
    await loggedInLearner.submitAnswer('1');
    // Rendering the feedback refocuses the numeric input. Wait before opening
    // the report modal so the lesson cannot capture the report text.
    await loggedInLearner.expectOppiaFeedbackToBe('Wrong, try again!');
    await loggedInLearner.toggleOptionsSidebar();

    await loggedInLearner.clickReportLessonButton();
    await loggedInLearner.selectReportIssueChip('broken layout');
    await loggedInLearner.submitFeedbackInTextArea(
      'image layout is messed up, please fix it!'
    );
    await loggedInLearner.addFeedbackScreenshot(testConstants.data.oppiaPage);
    await loggedInLearner.expectIncludeTechnicalLogToBeChecked();
    await loggedInLearner.submitIssueReport('Report an Issue');

    await loggedInLearner.clickReportLessonButton();
    await loggedInLearner.selectReportIssueChip('other');
    await loggedInLearner.submitFeedbackInTextArea(
      'Answer is not submitting in this card.'
    );
    await loggedInLearner.addFeedbackScreenshot(testConstants.data.oppiaPage);
    await loggedInLearner.expectIncludeTechnicalLogToBeChecked();
    await loggedInLearner.submitIssueReport('Report an Issue');
    showMessage('Submitted two lesson reports.');
    await UserFactory.closeBrowserForUser(loggedInLearner);
  });

  test('should be able to access the Technical Feedback Dashboard page', async function () {
    await techTeamLead.navigateToLearnerDashboardAsLoggedInUser();
    await techTeamLead.clickOnProfileDropdown();
    await techTeamLead.expectProfileDropdownToContainElementWithContent(
      'Technical Feedback Dashboard'
    );
    await techTeamLead.navigateToTechnicalFeedbackDashboardThroughProfileDropdown();

    await techTeamLead.expectTechnicalFeedbackDashboard();
    await techTeamLead.verifyTechnicalFeedbackDashboardFeedbackFilterRowContents();
    await techTeamLead.verifyDefaultTechnicalFeedbackDashboardFilter();
    await techTeamLead.verifyTechnicalFeedbackDashboardFeedbackListColumns();

    await techTeamLead.expectFeedbackTableEntry({
      description: 'Answer is not submitting in this card.',
      status: statusLabels[FeedbackStatus.OPEN],
      categoryChip: 'Other / Not Sure',
    });
    await techTeamLead.expectFeedbackTableEntry({
      description: 'image layout is messed up, please fix it!',
      status: statusLabels[FeedbackStatus.OPEN],
      categoryChip: 'Broken Layout / Image',
    });
    await techTeamLead.expectFeedbackTableEntry({
      description: 'My goal progress are not matching.',
      status: statusLabels[FeedbackStatus.OPEN],
      categoryChip: '—',
    });
    await techTeamLead.expectScreenshotToMatch('techTeamLeadLandingPage');
  });

  test('should open a report with screenshot and session logs', async function () {
    await techTeamLead.clickOnFeedbackListEntryWithDescription(
      'image layout is messed up, please fix it!'
    );

    await techTeamLead.verifyFeedbackDetailView(
      'Open',
      'Broken Layout / Image'
    );
    await techTeamLead.verifyFeedbackDetailPageDetailsSection(
      statusLabels[FeedbackStatus.OPEN],
      'Lesson',
      'Web',
      testConstants.URLs.BaseURL + '/lesson/' + expId,
      'Broken Layout / Image'
    );
    await techTeamLead.verifyFeedbackDetailScreenshotSection();
    await techTeamLead.verifyFeedbackDetailPageLessonContextSection(
      expId,
      '4',
      'Introduction',
      '0',
      '1'
    );
    await techTeamLead.expectNoReportReplies();
    await techTeamLead.verifyFeedbackDetailTechnicalLogsSection();
    await techTeamLead.expectScreenshotToMatch('Entry2FeedbackDetailView');
    // Checking clickability may scroll the link into view on mobile.
    await techTeamLead.expectScreenshotLinkToBeClickable();
    await techTeamLead.clickReportedLessonVersionLink(expId, '4');
    await techTeamLead.clickReportedLessonStateEditorLink(
      expId,
      'Introduction'
    );

    await techTeamLead.verifyFeedbackDetailPageUserFeedbackSection(
      'image layout is messed up, please fix it!'
    );
    await techTeamLead.verifyFeedbackStatusActions(FeedbackStatus.OPEN);

    await techTeamLead.clickFeedbackDetailBackButton();
    await techTeamLead.expectTechnicalFeedbackDashboard();
    await techTeamLead.verifyTechnicalFeedbackDashboardFeedbackListColumns();
  });

  test('should open a report without a screenshot or session logs', async function () {
    await techTeamLead.expectFeedbackTableEntry({
      description: 'My goal progress are not matching.',
      status: statusLabels[FeedbackStatus.OPEN],
      categoryChip: '—',
    });

    await techTeamLead.clickOnFeedbackListEntryWithDescription(
      'My goal progress are not matching.'
    );

    await techTeamLead.verifyFeedbackDetailView('Open');
    await techTeamLead.verifyFeedbackDetailPageDetailsSection(
      statusLabels[FeedbackStatus.OPEN],
      'App',
      'Web',
      testConstants.URLs.LearnerDashboard
    );
    await techTeamLead.verifyFeedbackDetailPageUserFeedbackSection(
      'My goal progress are not matching.'
    );
    await techTeamLead.verifyFeedbackDetailScreenshotIsNotPresent();
    await techTeamLead.verifyFeedbackDetailPageHasNoSessionInformation();
    await techTeamLead.expectScreenshotToMatch('Entry3FeedbackDetailView');
  });

  test('should be able to change the status of a feedback report', async function () {
    await techTeamLead.clickFeedbackDetailBackButton();
    await techTeamLead.applyTechnicalFeedbackFilters(
      FeedbackStatus.OPEN,
      TechnicalTeamType.TECH_INTERNAL
    );

    await techTeamLead.expectFeedbackTableEntry({
      description: 'Failing to load dashboard.',
      status: statusLabels[FeedbackStatus.OPEN],
      categoryChip: '—',
    });
    await techTeamLead.expectScreenshotToMatch('Entry1FeedbackDetailView');
    await techTeamLead.clickOnFeedbackListEntryWithDescription(
      'Failing to load dashboard.'
    );

    await techTeamLead.verifyFeedbackDetailView('Open');
    await techTeamLead.verifyFeedbackDetailPageDetailsSection(
      statusLabels[FeedbackStatus.OPEN],
      'App',
      'Web',
      testConstants.URLs.CreatorDashboard
    );

    await techTeamLead.verifyFeedbackDetailPageUserFeedbackSection(
      'Failing to load dashboard.'
    );
    await techTeamLead.verifyFeedbackDetailScreenshotSection();
    await techTeamLead.verifyFeedbackDetailPageHasNoSessionInformation();

    await techTeamLead.clickFeedbackDetailStatusButton(FeedbackStatus.FIXED);
    await techTeamLead.expectToastMessage('Feedback status updated to fixed.');
    await techTeamLead.verifyFeedbackStatusActions(FeedbackStatus.FIXED);

    await techTeamLead.expectScreenshotToMatch(
      'Entry1FeedbackDetailViewWithFixedStatus'
    );

    await techTeamLead.verifyFeedbackDetailView('Fixed');
    await techTeamLead.verifyFeedbackDetailPageDetailsSection(
      statusLabels[FeedbackStatus.FIXED],
      'App',
      'Web',
      testConstants.URLs.CreatorDashboard
    );

    await techTeamLead.clickFeedbackDetailBackButton();
    await techTeamLead.applyTechnicalFeedbackFilters(
      FeedbackStatus.FIXED,
      TechnicalTeamType.TECH_INTERNAL
    );

    await techTeamLead.expectFeedbackTableEntry({
      description: 'Failing to load dashboard.',
      status: statusLabels[FeedbackStatus.FIXED],
      categoryChip: '—',
    });
    await techTeamLead.expectScreenshotToMatch('coreFixedFilterTableList');

    await techTeamLead.clickOnFeedbackListEntryWithDescription(
      'Failing to load dashboard.'
    );
    await techTeamLead.verifyFeedbackDetailView('Fixed');
    await techTeamLead.verifyFeedbackDetailPageUserFeedbackSection(
      'Failing to load dashboard.'
    );
    await techTeamLead.verifyFeedbackDetailScreenshotSection();
    await techTeamLead.clickFeedbackDetailStatusButton(FeedbackStatus.OPEN);
    await techTeamLead.expectToastMessage('Feedback status updated to open.');
    await techTeamLead.verifyFeedbackDetailView('Open');
    await techTeamLead.verifyFeedbackDetailPageDetailsSection(
      statusLabels[FeedbackStatus.OPEN],
      'App',
      'Web',
      testConstants.URLs.CreatorDashboard
    );
    await techTeamLead.verifyFeedbackStatusActions(FeedbackStatus.OPEN);

    await techTeamLead.expectScreenshotToMatch(
      'Entry1FeedbackDetailViewWithOpenStatus'
    );
    await techTeamLead.clickFeedbackDetailStatusButton(
      FeedbackStatus.NOT_ACTIONABLE
    );
    await techTeamLead.expectToastMessage(
      'Feedback status updated to not_actionable.'
    );
    await techTeamLead.verifyFeedbackDetailView('Not Actionable');
    await techTeamLead.verifyFeedbackDetailPageDetailsSection(
      statusLabels[FeedbackStatus.NOT_ACTIONABLE],
      'App',
      'Web',
      testConstants.URLs.CreatorDashboard
    );
    await techTeamLead.verifyFeedbackStatusActions(
      FeedbackStatus.NOT_ACTIONABLE
    );

    await techTeamLead.expectScreenshotToMatch(
      'Entry1FeedbackDetailViewWithNotActionableStatus'
    );
  });

  test.afterAll(async function () {
    await UserFactory.closeAllBrowsers();
  });
});
