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
  private async expectVisibleText(
    locator: Locator,
    text: string
  ): Promise<void> {
    await expect(locator).toBeVisible();
    await expect(locator).toHaveText(text);
  }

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
    const link = this.page.locator(
      '.e2e-test-technical-feedback-dashboard-link'
    );
    await this.expectVisibleText(link, 'Technical Feedback Dashboard');
    await link.click();
  }

  /**
   * Checks the dashboard route and page heading.
   */
  async expectTechnicalFeedbackDashboard(): Promise<void> {
    await expect(this.page).toHaveURL(dashboardUrl);
    await expect(
      this.page.locator('.e2e-test-technical-feedback-dashboard-page-content')
    ).toBeVisible();
    await this.expectVisibleText(
      this.page.locator('.e2e-test-technical-feedback-dashboard-page-header'),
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
      '.e2e-test-feedback-filter-clear',
    ]) {
      await expect(filters.locator(selector)).toBeVisible();
    }
    for (const field of ['search', 'from-date', 'to-date']) {
      await expect(
        filters.locator(`.e2e-test-feedback-filter-${field}-input`)
      ).toBeVisible();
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
    for (const field of ['search', 'from-date', 'to-date']) {
      await expect(
        filters.locator(`.e2e-test-feedback-filter-${field}-input`)
      ).toHaveValue('');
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
      'feedback-table-status',
      'feedback-table-description',
      'my-suggestions-source',
      'my-suggestions-category',
    ]) {
      await expect(row.locator(`.e2e-test-${selector}`)).toBeVisible();
    }
    await expect(table.locator('thead th')).toHaveText([
      'Status',
      'Description',
      'Source',
      'Category',
    ]);
  }

  /**
   * Waits for the requested queue so the previous list cannot satisfy the filter check.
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
   */
  async expectFeedbackTableEntry(entry: ReportEntry): Promise<void> {
    const row = await this.findFeedbackRow(entry.description);
    await expect(row.locator(descriptionText)).toHaveText(entry.description);
    await expect(row.locator('.e2e-test-feedback-table-status')).toHaveText(
      entry.status
    );
    await expect(row.locator('.e2e-test-my-suggestions-category')).toHaveText(
      entry.categoryChip
    );
  }

  private detail(field: string): Locator {
    return this.page.locator(`.e2e-test-feedback-detail-${field}`);
  }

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
   */
  async clickOnFeedbackListEntryWithDescription(
    description: string
  ): Promise<void> {
    const row = await this.findFeedbackRow(description);
    await row.click();
  }

  /**
   * Checks the detail header and its status and category chips.
   */
  async verifyFeedbackDetailView(
    status: string,
    category?: string
  ): Promise<void> {
    await expect(this.detail('card')).toBeVisible();
    await this.expectVisibleText(this.detail('title'), 'Feedback Detail');
    await expect(this.detail('back-btn')).toBeVisible();
    await this.expectVisibleText(this.detail('status-chip'), status);
    if (category) {
      await this.expectVisibleText(this.detail('category-chip'), category);
    } else {
      await expect(this.detail('category-chip')).toBeHidden();
    }
  }

  /**
   * Checks the report metadata, including the originating page.
   */
  async verifyFeedbackDetailPageDetailsSection(
    status: string,
    source: 'App' | 'Lesson',
    platform: string,
    pageUrl: string,
    category?: string
  ): Promise<void> {
    await this.expectVisibleTextContaining(
      this.page.locator('.e2e-test-feedback-details-section'),
      'Details'
    );
    await this.expectVisibleText(this.detail('submitted-label'), 'Submitted');
    await this.expectDetailField('status', 'Status', status);
    await this.expectDetailField('source', 'Source', source);
    await this.expectDetailField('platform', 'Platform', platform);
    await this.expectVisibleText(this.detail('page-url-label'), 'Page URL');
    await this.expectVisibleTextContaining(
      this.detail('page-url-value'),
      pageUrl
    );
    if (category) {
      await this.expectDetailField('category', 'Category', category);
    } else {
      await expect(this.detail('category-label')).toBeHidden();
    }
  }

  /**
   * Checks the message submitted by the learner.
   */
  async verifyFeedbackDetailPageUserFeedbackSection(
    message: string
  ): Promise<void> {
    await this.expectVisibleTextContaining(
      this.detail('user-feedback-section'),
      "User's Feedback Message"
    );
    await this.expectVisibleText(this.detail('user-message'), message);
  }

  /**
   * Technical reports do not have a reply thread, even an empty one.
   */
  async expectNoReportReplies(): Promise<void> {
    await expect(this.detail('replies-section')).toBeHidden();
    await expect(
      this.page.locator('.e2e-test-feedback-response-empty')
    ).toBeHidden();
  }

  /**
   * Checks that neither screenshot control is displayed.
   */
  async verifyFeedbackDetailScreenshotIsNotPresent(): Promise<void> {
    await expect(this.detail('screenshot-preview')).toBeHidden();
    await expect(this.detail('screenshot-btn')).toBeHidden();
  }

  /**
   * Checks that the uploaded image has loaded and the preview link is visible.
   */
  async verifyFeedbackDetailScreenshotSection(): Promise<void> {
    const image = this.detail('screenshot-preview');
    const link = this.detail('screenshot-btn');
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
    await this.detail('screenshot-btn').click({trial: true, timeout: 10000});
  }

  /**
   * Checks the empty state when the learner opted out of sending logs.
   */
  async verifyFeedbackDetailPageHasNoSessionInformation(): Promise<void> {
    await this.expectVisibleTextContaining(
      this.detail('session-info-section'),
      'Session Information'
    );
    await this.expectVisibleText(
      this.detail('no-sessionLogs'),
      'No session information was attached to this report.'
    );
  }

  /**
   * Checks each section of the attached technical logs.
   */
  async verifyFeedbackDetailTechnicalLogsSection(): Promise<void> {
    await this.expectVisibleTextContaining(
      this.detail('session-info-section'),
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
   */
  async verifyFeedbackDetailPageLessonContextSection(
    explorationId: string,
    version: string,
    stateName: string,
    stateIndex: string,
    answer: string
  ): Promise<void> {
    await this.expectVisibleTextContaining(
      this.page.locator('.e2e-feedback-detail-lesson-context-section'),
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
   */
  async clickReportedLessonVersionLink(
    explorationId: string,
    version: string
  ): Promise<void> {
    const lesson = `${encodeURIComponent(explorationId)}?v=${version}`;
    await this.expectReportLink(
      this.detail('reported-lesson-version-link'),
      'Open reported lesson version',
      `/explore/${lesson}`,
      `/lesson/${lesson}`
    );
  }

  /**
   * Opens the state editor for the reported card in a new tab.
   */
  async clickReportedLessonStateEditorLink(
    explorationId: string,
    stateName: string
  ): Promise<void> {
    const editor = `/create/${encodeURIComponent(explorationId)}#/gui/${encodeURIComponent(stateName)}`;
    await this.expectReportLink(
      this.detail('reported-state-editor-link'),
      'Open current state in editor',
      editor
    );
  }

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
   */
  async verifyFeedbackStatusActions(status: ReportStatus): Promise<void> {
    await this.expectVisibleTextContaining(
      this.detail('actions-section'),
      'Actions'
    );
    await this.expectVisibleText(
      this.detail('action-status-label'),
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
   */
  async clickFeedbackDetailStatusButton(status: ReportStatus): Promise<void> {
    await this.detail(`action-${status}-status-btn`).click();
  }

  /**
   * Waits for the default queue before another filter can be applied.
   */
  async clickFeedbackDetailBackButton(): Promise<void> {
    await this.detail('back-btn').click();
    await expect(this.page.locator(feedbackRow).first()).toBeVisible();
  }
}

export const TechTeamLeadFactory = (page: Page): TechTeamLead => {
  return new TechTeamLead(page);
};
