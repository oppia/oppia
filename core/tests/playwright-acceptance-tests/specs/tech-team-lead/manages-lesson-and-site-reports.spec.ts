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
import {FeedbackStatus} from '../../../../templates/domain/feedback/feedback.model';
import testConstants from '../../utilities/common/test-constants';
import {UserFactory} from '../../utilities/common/user-factory';
import {INTERACTION_TYPES} from '../../utilities/user/exploration-editor';
import {LoggedInUser} from '../../utilities/user/logged-in-user';
import {TechTeamLead} from '../../utilities/user/tech-team-lead';

const ROLES = testConstants.Roles;
const creatorReport = {
  description: 'Failing to load dashboard.',
  status: FeedbackStatus.OPEN,
  source: 'App',
  pageUrl: testConstants.URLs.CreatorDashboard,
  hasScreenshot: true,
  hasSessionInfo: false,
} as const;
const learnerReport = {
  ...creatorReport,
  description: 'My goal progress are not matching.',
  pageUrl: testConstants.URLs.LearnerDashboard,
  hasScreenshot: false,
} as const;
const layoutReport = {
  description: 'image layout is messed up, please fix it!',
  status: FeedbackStatus.OPEN,
  category: 'Broken Layout / Image',
} as const;
const otherReport = {
  description: 'Answer is not submitting in this card.',
  status: FeedbackStatus.OPEN,
  category: 'Other / Not Sure',
} as const;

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
    const learner = await UserFactory.createNewUser(
      'learner',
      'learner@example.com',
      browser
    );
    await learner.navigateToCreatorDashboardPage();
    await learner.reportWebsiteIssue({
      text: creatorReport.description,
      includeTechnicalLogs: false,
      screenshotPath: testConstants.data.oppiaPage,
    });
    await learner.navigateToLearnerDashboardAsLoggedInUser();
    await learner.reportWebsiteIssue({
      text: learnerReport.description,
      includeTechnicalLogs: false,
    });
    await learner.playLesson(expId);
    await learner.submitAnswer('1');
    // Rendering the feedback refocuses the numeric input. Wait before opening
    // the report modal so the lesson cannot capture the report text.
    await learner.expectOppiaFeedbackToBe('Wrong, try again!');
    await learner.toggleOptionsSidebar();
    await learner.reportLessonIssue('broken layout', {
      text: layoutReport.description,
      includeTechnicalLogs: true,
      screenshotPath: testConstants.data.oppiaPage,
    });
    await learner.reportLessonIssue('other', {
      text: otherReport.description,
      includeTechnicalLogs: true,
      screenshotPath: testConstants.data.oppiaPage,
    });
    await UserFactory.closeBrowserForUser(learner);
  });

  test('should be able to access the Technical Feedback Dashboard page', async function () {
    await techTeamLead.navigateToLearnerDashboardAsLoggedInUser();
    await techTeamLead.clickOnProfileDropdown();
    await techTeamLead.expectProfileDropdownToContainElementWithContent(
      'Technical Feedback Dashboard'
    );
    await techTeamLead.openTechnicalFeedbackDashboard();
    await techTeamLead.expectFeedbackTableEntry(otherReport);
    await techTeamLead.expectFeedbackTableEntry(layoutReport);
    await techTeamLead.expectFeedbackTableEntry(learnerReport);
    await techTeamLead.expectScreenshotToMatch('techTeamLeadLandingPage');
  });

  test('should open a report with screenshot and session logs', async function () {
    await techTeamLead.openFeedbackReport({
      ...layoutReport,
      source: 'Lesson',
      pageUrl: `${testConstants.URLs.BaseURL}/lesson/${expId}`,
      hasScreenshot: true,
      hasSessionInfo: true,
    });
    await techTeamLead.expectScreenshotToMatch('Entry2FeedbackDetailView');
    await techTeamLead.expectReportedLessonContext(
      expId,
      '4',
      'Introduction',
      '0',
      '1'
    );
    await techTeamLead.returnToFeedbackDashboard();
  });

  test('should open a report without a screenshot or session logs', async function () {
    await techTeamLead.expectFeedbackTableEntry(learnerReport);
    await techTeamLead.openFeedbackReport(learnerReport);
    await techTeamLead.expectScreenshotToMatch('Entry3FeedbackDetailView');
  });

  test('should be able to change the status of a feedback report', async function () {
    await techTeamLead.returnToFeedbackDashboard();
    await techTeamLead.filterInternalReports(creatorReport);
    await techTeamLead.expectScreenshotToMatch('Entry1FeedbackDetailView');
    await techTeamLead.openFeedbackReport(creatorReport);
    const fixedReport = {
      ...creatorReport,
      status: FeedbackStatus.FIXED,
    } as const;
    await techTeamLead.changeReportStatus(fixedReport);
    await techTeamLead.expectScreenshotToMatch(
      'Entry1FeedbackDetailViewWithFixedStatus'
    );
    await techTeamLead.returnToFeedbackDashboard();
    await techTeamLead.filterInternalReports(fixedReport);
    await techTeamLead.expectScreenshotToMatch('coreFixedFilterTableList');
    await techTeamLead.openFeedbackReport(fixedReport);
    await techTeamLead.changeReportStatus(creatorReport);
    await techTeamLead.expectScreenshotToMatch(
      'Entry1FeedbackDetailViewWithOpenStatus'
    );
    await techTeamLead.changeReportStatus({
      ...creatorReport,
      status: FeedbackStatus.NOT_ACTIONABLE,
    });
    await techTeamLead.expectScreenshotToMatch(
      'Entry1FeedbackDetailViewWithNotActionableStatus'
    );
  });

  test.afterAll(async function () {
    await UserFactory.closeAllBrowsers();
  });
});
