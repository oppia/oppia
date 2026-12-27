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
 * @fileoverview Playwright utilities for tech team leads.
 */

import {expect, Locator, Page} from '@playwright/test';
import {
  FeedbackStatus,
  TechnicalTeamType,
} from '../../../../templates/domain/feedback/feedback.model';
import {BaseUser} from '../common/playwright-utils';
import testConstants from '../common/test-constants';

const dashboardUrl = testConstants.URLs.TechnicalFeedbackDashboard;
const filterBar = '.e2e-test-feedback-filter-bar';
const teamSelect = '.e2e-test-feedback-filter-technical-team-select';
const statusSelect = '.e2e-test-feedback-filter-status-select';
const applyButton = '.e2e-test-feedback-filter-apply';
const feedbackTable = '.e2e-test-feedback-table';
const feedbackRow = '.e2e-test-feedback-table-row';
const descriptionText = '.e2e-test-feedback-table-row-description';
const dashboardLink = '.e2e-test-technical-feedback-dashboard-link';
const dashboardPageContent =
  '.e2e-test-technical-feedback-dashboard-page-content';
const dashboardPageHeader =
  '.e2e-test-technical-feedback-dashboard-page-header';
const clearFilterButton = '.e2e-test-feedback-filter-clear';
const feedbackFilterInputSelectors = [
  '.e2e-test-feedback-filter-search-input',
  '.e2e-test-feedback-filter-from-date-input',
  '.e2e-test-feedback-filter-to-date-input',
];
const feedbackStatusText = '.e2e-test-feedback-table-status';
const feedbackDescriptionCell = '.e2e-test-feedback-table-description';
const feedbackSourceText = '.e2e-test-my-suggestions-source';
const feedbackCategoryText = '.e2e-test-my-suggestions-category';
const feedbackTableHeader = 'thead th';
const feedbackDetailsSection = '.e2e-test-feedback-details-section';
const feedbackResponseEmpty = '.e2e-test-feedback-response-empty';
const feedbackLessonContextSection =
  '.e2e-feedback-detail-lesson-context-section';

const detailSelectorPrefix = '.e2e-test-feedback-detail-';
const feedbackDetailCard = `${detailSelectorPrefix}card`;
const feedbackDetailTitle = `${detailSelectorPrefix}title`;
const feedbackDetailBackButton = `${detailSelectorPrefix}back-btn`;
const feedbackDetailStatusChip = `${detailSelectorPrefix}status-chip`;
const feedbackDetailCategoryChip = `${detailSelectorPrefix}category-chip`;
const feedbackDetailSubmittedLabel = `${detailSelectorPrefix}submitted-label`;
const feedbackDetailPageUrlLabel = `${detailSelectorPrefix}page-url-label`;
const feedbackDetailPageUrlValue = `${detailSelectorPrefix}page-url-value`;
const feedbackDetailCategoryLabel = `${detailSelectorPrefix}category-label`;
const feedbackDetailUserFeedbackSection = `${detailSelectorPrefix}user-feedback-section`;
const feedbackDetailUserMessage = `${detailSelectorPrefix}user-message`;
const feedbackDetailRepliesSection = `${detailSelectorPrefix}replies-section`;
const feedbackDetailScreenshotPreview = `${detailSelectorPrefix}screenshot-preview`;
const feedbackDetailScreenshotButton = `${detailSelectorPrefix}screenshot-btn`;
const feedbackDetailSessionInfoSection = `${detailSelectorPrefix}session-info-section`;
const feedbackDetailNoSessionLogs = `${detailSelectorPrefix}no-sessionLogs`;
const reportedLessonVersionLink = `${detailSelectorPrefix}reported-lesson-version-link`;
const reportedStateEditorLink = `${detailSelectorPrefix}reported-state-editor-link`;
const feedbackDetailActionsSection = `${detailSelectorPrefix}actions-section`;
const feedbackDetailActionStatusLabel = `${detailSelectorPrefix}action-status-label`;

type ReportStatus =
  | FeedbackStatus.OPEN
  | FeedbackStatus.FIXED
  | FeedbackStatus.NOT_ACTIONABLE;

interface ReportEntry {
  description: string;
  status: string;
  categoryChip: string;
}

export class TechTeamLead extends BaseUser {
  /**
   * Checks that the locator is visible and has the expected text.
   * @param {Locator} locator - The locator to check.
   * @param {string} text - The expected text.
   */
  private async expectVisibleText(
    locator: Locator,
    text: string
  ): Promise<void> {
    await expect(locator).toBeVisible();
    await expect(locator).toHaveText(text);
  }

  /**
   * Checks that the locator is visible and contains the expected text.
   * @param {Locator} locator - The locator to check.
   * @param {string} text - The expected text fragment.
   */
  private async expectVisibleTextContaining(
    locator: Locator,
    text: string
  ): Promise<void> {
    await expect(locator).toBeVisible();
    await expect(locator).toContainText(text);
  }

  /**
   * Opens the dashboard from the signed-in user's open profile dropdown.
   */
  async navigateToTechnicalFeedbackDashboardThroughProfileDropdown(): Promise<void> {
    const link = this.page.locator(dashboardLink);
    await this.expectVisibleText(link, 'Technical Feedback Dashboard');
    await link.click();
  }

  /**
   * Checks the dashboard route and page heading.
   */
  async expectTechnicalFeedbackDashboard(): Promise<void> {
    await expect(this.page).toHaveURL(dashboardUrl);
    await expect(this.page.locator(dashboardPageContent)).toBeVisible();
    await this.expectVisibleText(
      this.page.locator(dashboardPageHeader),
      'Technical Feedback Dashboard'
    );
  }

  /**
   * Checks the controls available above the table.
   */
  async verifyTechnicalFeedbackDashboardFeedbackFilterRowContents(): Promise<void> {
    const filters = this.page.locator(filterBar);
    await expect(filters).toBeVisible();
    for (const selector of [
      teamSelect,
      statusSelect,
      applyButton,
      clearFilterButton,
    ]) {
      await expect(filters.locator(selector)).toBeVisible();
    }
    for (const selector of feedbackFilterInputSelectors) {
      await expect(filters.locator(selector)).toBeVisible();
    }
  }

  /**
   * The LEAP queue maps to the external team in the feedback API.
   */
  async verifyDefaultTechnicalFeedbackDashboardFilter(): Promise<void> {
    const filters = this.page.locator(filterBar);
    await expect(filters.locator(teamSelect)).toHaveValue(
      TechnicalTeamType.TECH_EXTERNAL
    );
    await expect(filters.locator(statusSelect)).toHaveValue(
      FeedbackStatus.OPEN
    );
    for (const selector of feedbackFilterInputSelectors) {
      await expect(filters.locator(selector)).toHaveValue('');
    }
  }

  /**
   * Checks that the dashboard has rendered the report list.
   */
  async verifyTechnicalFeedbackDashboardFeedbackListColumns(): Promise<void> {
    const table = this.page.locator(feedbackTable);
    await expect(table).toBeVisible();
    const row = table.locator(feedbackRow).first();
    await expect(row).toBeVisible();
    for (const selector of [
      feedbackStatusText,
      feedbackDescriptionCell,
      feedbackSourceText,
      feedbackCategoryText,
    ]) {
      await expect(row.locator(selector)).toBeVisible();
    }
    await expect(table.locator(feedbackTableHeader)).toHaveText([
      'Status',
      'Description',
      'Source',
      'Category',
    ]);
  }

  /**
   * Waits for the requested queue so the previous list cannot satisfy the filter check.
   * @param {ReportStatus} status - The feedback status to select.
   * @param {TechnicalTeamType} team - The technical team to select.
   */
  async applyTechnicalFeedbackFilters(
    status: ReportStatus,
    team: TechnicalTeamType
  ): Promise<void> {
    const statusFilter = this.page.locator(statusSelect);
    const teamFilter = this.page.locator(teamSelect);
    await statusFilter.selectOption(status);
    await teamFilter.selectOption(team);
    await expect(statusFilter).toHaveValue(status);
    await expect(teamFilter).toHaveValue(team);
    const apply = this.page.locator(applyButton);
    await expect(apply).toBeEnabled();
    const [response] = await Promise.all([
      this.page.waitForResponse(res => {
        const url = new URL(res.url());
        return (
          url.pathname === `/platform-feedback/technical/${team}` &&
          url.searchParams.get('status') === status
        );
      }),
      apply.click(),
    ]);
    expect(response.ok()).toBe(true);
  }

  /**
   * Finds the unique feedback row matching the description.
   * @param {string} description - The feedback description.
   * @returns {Promise<Locator>} The matching feedback row.
   */
  private async findFeedbackRow(description: string): Promise<Locator> {
    const text = this.page
      .locator(descriptionText)
      .and(this.page.getByText(description, {exact: true}));
    const row = this.page.locator(feedbackRow).filter({has: text});
    await expect(row).toHaveCount(1);
    await expect(row).toBeVisible();
    return row;
  }

  /**
   * Checks the status and category on the unique report with this description.
   * @param {ReportEntry} entry - The expected description, status and category.
   */
  async expectFeedbackTableEntry(entry: ReportEntry): Promise<void> {
    const row = await this.findFeedbackRow(entry.description);
    await expect(row.locator(descriptionText)).toHaveText(entry.description);
    await expect(row.locator(feedbackStatusText)).toHaveText(entry.status);
    await expect(row.locator(feedbackCategoryText)).toHaveText(
      entry.categoryChip
    );
  }

  /**
   * Gets a locator for a feedback detail element.
   * @param {string} field - The suffix of the feedback detail selector.
   * @returns {Locator} The feedback detail locator.
   */
  private detail(field: string): Locator {
    return this.page.locator(`${detailSelectorPrefix}${field}`);
  }

  /**
   * Checks the displayed label and value for a feedback detail field.
   * @param {string} field - The feedback detail field to check.
   * @param {string} label - The expected label.
   * @param {string} value - The expected value.
   */
  private async expectDetailField(
    field: string,
    label: string,
    value: string
  ): Promise<void> {
    await this.expectVisibleText(this.detail(`${field}-label`), label);
    await this.expectVisibleText(this.detail(`${field}-value`), value);
  }

  /**
   * Opens the unique report matching the description.
   * @param {string} description - The feedback description.
   */
  async clickOnFeedbackListEntryWithDescription(
    description: string
  ): Promise<void> {
    const row = await this.findFeedbackRow(description);
    await row.click();
  }

  /**
   * Checks the detail header and its status and category chips.
   * @param {string} status - The expected status chip.
   * @param {string} [category] - The expected category chip, if present.
   */
  async verifyFeedbackDetailView(
    status: string,
    category?: string
  ): Promise<void> {
    await expect(this.page.locator(feedbackDetailCard)).toBeVisible();
    await this.expectVisibleText(
      this.page.locator(feedbackDetailTitle),
      'Feedback Detail'
    );
    await expect(this.page.locator(feedbackDetailBackButton)).toBeVisible();
    await this.expectVisibleText(
      this.page.locator(feedbackDetailStatusChip),
      status
    );
    if (category) {
      await this.expectVisibleText(
        this.page.locator(feedbackDetailCategoryChip),
        category
      );
    } else {
      await expect(this.page.locator(feedbackDetailCategoryChip)).toBeHidden();
    }
  }

  /**
   * Checks the report metadata, including the originating page.
   * @param {string} status - The expected feedback status.
   * @param {string} source - The expected report source.
   * @param {string} platform - The expected report platform.
   * @param {string} pageUrl - The expected originating page URL.
   * @param {string} [category] - The expected category, if present.
   */
  async verifyFeedbackDetailPageDetailsSection(
    status: string,
    source: 'App' | 'Lesson',
    platform: string,
    pageUrl: string,
    category?: string
  ): Promise<void> {
    await this.expectVisibleTextContaining(
      this.page.locator(feedbackDetailsSection),
      'Details'
    );
    await this.expectVisibleText(
      this.page.locator(feedbackDetailSubmittedLabel),
      'Submitted'
    );
    await this.expectDetailField('status', 'Status', status);
    await this.expectDetailField('source', 'Source', source);
    await this.expectDetailField('platform', 'Platform', platform);
    await this.expectVisibleText(
      this.page.locator(feedbackDetailPageUrlLabel),
      'Page URL'
    );
    await this.expectVisibleTextContaining(
      this.page.locator(feedbackDetailPageUrlValue),
      pageUrl
    );
    if (category) {
      await this.expectDetailField('category', 'Category', category);
    } else {
      await expect(this.page.locator(feedbackDetailCategoryLabel)).toBeHidden();
    }
  }

  /**
   * Checks the message submitted by the learner.
   * @param {string} message - The expected feedback message.
   */
  async verifyFeedbackDetailPageUserFeedbackSection(
    message: string
  ): Promise<void> {
    await this.expectVisibleTextContaining(
      this.page.locator(feedbackDetailUserFeedbackSection),
      "User's Feedback Message"
    );
    await this.expectVisibleText(
      this.page.locator(feedbackDetailUserMessage),
      message
    );
  }

  /**
   * Technical reports do not have a reply thread, even an empty one.
   */
  async expectNoReportReplies(): Promise<void> {
    await expect(this.page.locator(feedbackDetailRepliesSection)).toBeHidden();
    await expect(this.page.locator(feedbackResponseEmpty)).toBeHidden();
  }

  /**
   * Checks that neither screenshot control is displayed.
   */
  async verifyFeedbackDetailScreenshotIsNotPresent(): Promise<void> {
    await expect(
      this.page.locator(feedbackDetailScreenshotPreview)
    ).toBeHidden();
    await expect(
      this.page.locator(feedbackDetailScreenshotButton)
    ).toBeHidden();
  }

  /**
   * Checks that the uploaded image has loaded and the preview link is visible.
   */
  async verifyFeedbackDetailScreenshotSection(): Promise<void> {
    const image = this.page.locator(feedbackDetailScreenshotPreview);
    const link = this.page.locator(feedbackDetailScreenshotButton);
    await expect(image).toBeVisible({timeout: 30000});
    await expect
      .poll(
        () =>
          image.evaluate(
            (img: HTMLImageElement) =>
              img.complete && img.naturalWidth > 0 && img.naturalHeight > 0
          ),
        {timeout: 30000}
      )
      .toBe(true);
    await expect(link).toBeVisible();
    await expect(link).toHaveText('Open screenshot in new tab');
  }

  /**
   * Checks that the screenshot link can receive clicks without opening a tab.
   */
  async expectScreenshotLinkToBeClickable(): Promise<void> {
    await this.page
      .locator(feedbackDetailScreenshotButton)
      .click({trial: true, timeout: 10000});
  }

  /**
   * Checks the empty state when the learner opted out of sending logs.
   */
  async verifyFeedbackDetailPageHasNoSessionInformation(): Promise<void> {
    await this.expectVisibleTextContaining(
      this.page.locator(feedbackDetailSessionInfoSection),
      'Session Information'
    );
    await this.expectVisibleText(
      this.page.locator(feedbackDetailNoSessionLogs),
      'No session information was attached to this report.'
    );
  }

  /**
   * Checks each section of the attached technical logs.
   */
  async verifyFeedbackDetailTechnicalLogsSection(): Promise<void> {
    await this.expectVisibleTextContaining(
      this.page.locator(feedbackDetailSessionInfoSection),
      'Session Information'
    );
    for (const [field, label] of Object.entries({
      environment: 'Environment',
      console: 'Console logs',
      'failed-requests': 'Failed requests',
      'navigation-history': 'Navigation history',
    })) {
      await this.expectVisibleText(this.detail(`${field}-label`), label);
      await expect(this.detail(`${field}-value`)).toBeVisible();
    }
  }

  /**
   * Verifies the reported card and the answer that triggered feedback.
   * @param {string} explorationId - The expected exploration ID.
   * @param {string} version - The expected exploration version.
   * @param {string} stateName - The expected state name.
   * @param {string} stateIndex - The expected state index.
   * @param {string} answer - The expected learner answer.
   */
  async verifyFeedbackDetailPageLessonContextSection(
    explorationId: string,
    version: string,
    stateName: string,
    stateIndex: string,
    answer: string
  ): Promise<void> {
    await this.expectVisibleTextContaining(
      this.page.locator(feedbackLessonContextSection),
      'Lesson Context'
    );
    await this.expectDetailField('exploration', 'Exploration', explorationId);
    await this.expectDetailField('version', 'Version', version);
    await this.expectDetailField('state-name', 'State', stateName);
    await this.expectDetailField('state-index', 'State Index', stateIndex);
    await this.expectDetailField('learner-answer', 'Learner answer', answer);
  }

  /**
   * Checks that the version link redirects to the new lesson player.
   * @param {string} explorationId - The reported exploration ID.
   * @param {string} version - The reported exploration version.
   */
  async clickReportedLessonVersionLink(
    explorationId: string,
    version: string
  ): Promise<void> {
    const lesson = `${encodeURIComponent(explorationId)}?v=${version}`;
    await this.expectReportLink(
      this.page.locator(reportedLessonVersionLink),
      'Open reported lesson version',
      `/explore/${lesson}`,
      `/lesson/${lesson}`
    );
  }

  /**
   * Opens the state editor for the reported card in a new tab.
   * @param {string} explorationId - The reported exploration ID.
   * @param {string} stateName - The reported state name.
   */
  async clickReportedLessonStateEditorLink(
    explorationId: string,
    stateName: string
  ): Promise<void> {
    const editor = `/create/${encodeURIComponent(explorationId)}#/gui/${encodeURIComponent(stateName)}`;
    await this.expectReportLink(
      this.page.locator(reportedStateEditorLink),
      'Open current state in editor',
      editor
    );
  }

  /**
   * Checks a report link and verifies its destination in a new tab.
   * @param {Locator} link - The report link to check.
   * @param {string} label - The expected link text.
   * @param {string} href - The expected link URL.
   * @param {string} [destination] - The expected destination after redirects.
   */
  private async expectReportLink(
    link: Locator,
    label: string,
    href: string,
    destination: string = href
  ): Promise<void> {
    await this.expectVisibleText(link, label);
    await expect(link).toHaveAttribute('href', href);
    const [popup] = await Promise.all([
      this.page.waitForEvent('popup', {timeout: 30000}),
      link.click(),
    ]);
    try {
      const expectedUrl = testConstants.URLs.BaseURL + destination;
      await popup.waitForURL(expectedUrl, {timeout: 30000, waitUntil: 'load'});
    } finally {
      await popup.close();
    }
  }

  /**
   * Checks that only the active status is disabled.
   * @param {ReportStatus} status - The active feedback status.
   */
  async verifyFeedbackStatusActions(status: ReportStatus): Promise<void> {
    await this.expectVisibleTextContaining(
      this.page.locator(feedbackDetailActionsSection),
      'Actions'
    );
    await this.expectVisibleText(
      this.page.locator(feedbackDetailActionStatusLabel),
      'Change status:'
    );
    for (const option of [
      FeedbackStatus.OPEN,
      FeedbackStatus.FIXED,
      FeedbackStatus.NOT_ACTIONABLE,
      FeedbackStatus.TRANSFERRED_TO_GITHUB,
    ]) {
      const button = this.detail(`action-${option}-status-btn`);
      await expect(button).toBeVisible();
      if (option === status) {
        await expect(button).toBeDisabled();
      } else {
        await button.click({trial: true, timeout: 10000});
      }
    }
  }

  /**
   * Selects a new status on the current report.
   * @param {ReportStatus} status - The feedback status to select.
   */
  async clickFeedbackDetailStatusButton(status: ReportStatus): Promise<void> {
    await this.detail(`action-${status}-status-btn`).click();
  }

  /**
   * Waits for the default queue before another filter can be applied.
   */
  async clickFeedbackDetailBackButton(): Promise<void> {
    await this.page.locator(feedbackDetailBackButton).click();
    await expect(this.page.locator(feedbackRow).first()).toBeVisible();
  }
}

export const TechTeamLeadFactory = (page: Page): TechTeamLead => {
  return new TechTeamLead(page);
};
