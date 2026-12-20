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
  FEEDBACK_STATUS_LABELS,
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
  status: ReportStatus;
  category?: string;
}

interface ReportDetail extends ReportEntry {
  source: 'Lesson' | 'App';
  pageUrl: string;
  hasScreenshot: boolean;
  hasSessionInfo: boolean;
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
  async openTechnicalFeedbackDashboard(): Promise<void> {
    const link = this.page.locator(
      '.e2e-test-technical-feedback-dashboard-link'
    );
    await this.expectVisibleText(link, 'Technical Feedback Dashboard');
    await link.click();
    await this.expectTechnicalFeedbackDashboard();
  }

  /**
   * Checks the default LEAP queue and the controls available above the table.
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
    const filters = this.page.locator(filterBar);
    await expect(filters).toBeVisible();
    await expect(filters.locator(teamSelect)).toBeVisible();
    await expect(filters.locator(teamSelect)).toHaveValue(
      TechnicalTeamType.TECH_EXTERNAL
    );
    await expect(filters.locator(statusSelect)).toBeVisible();
    await expect(filters.locator(statusSelect)).toHaveValue(
      FeedbackStatus.OPEN
    );
    for (const field of ['search', 'from-date', 'to-date']) {
      const input = filters.locator(`.e2e-test-feedback-filter-${field}-input`);
      await expect(input).toBeVisible();
      await expect(input).toHaveValue('');
    }
    await expect(filters.locator(applyButton)).toBeVisible();
    await expect(
      filters.locator('.e2e-test-feedback-filter-clear')
    ).toBeVisible();
    const table = this.page.locator(feedbackTable);
    await expect(table).toBeVisible();
    await expect(table.locator('thead th')).toHaveText([
      'Status',
      'Description',
      'Source',
      'Category',
    ]);
  }

  /**
   * Applies the CORE team and status filters, waiting for the requested queue.
   */
  async filterInternalReports(entry: ReportEntry): Promise<void> {
    const {status} = entry;
    const team = TechnicalTeamType.TECH_INTERNAL;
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
    await this.expectFeedbackTableEntry(entry);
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
   * Verifies all four columns on the unique report with this description.
   */
  async expectFeedbackTableEntry(entry: ReportEntry): Promise<void> {
    const row = await this.findFeedbackRow(entry.description);
    for (const selector of [
      'feedback-table-status',
      'feedback-table-description',
      'my-suggestions-source',
      'my-suggestions-category',
    ]) {
      await expect(row.locator(`.e2e-test-${selector}`)).toBeVisible();
    }
    await expect(row.locator(descriptionText)).toHaveText(entry.description);
    await expect(row.locator('.e2e-test-feedback-table-status')).toHaveText(
      FEEDBACK_STATUS_LABELS[entry.status]
    );
    await expect(row.locator('.e2e-test-my-suggestions-category')).toHaveText(
      entry.category ?? '—'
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
   * Waits for the selected report before checking optional sections or images.
   */
  async openFeedbackReport(report: ReportDetail): Promise<void> {
    const row = await this.findFeedbackRow(report.description);
    await row.click();
    await this.expectReportDetail(report);
  }

  private async expectReportDetail(report: ReportDetail): Promise<void> {
    await expect(this.detail('card')).toBeVisible();
    await this.expectVisibleText(this.detail('title'), 'Feedback Detail');
    await expect(this.detail('back-btn')).toBeVisible();
    await this.expectVisibleTextContaining(
      this.detail('user-feedback-section'),
      "User's Feedback Message"
    );
    await this.expectVisibleText(
      this.detail('user-message'),
      report.description
    );
    await this.expectVisibleTextContaining(
      this.page.locator('.e2e-test-feedback-details-section'),
      'Details'
    );
    await this.expectVisibleText(this.detail('submitted-label'), 'Submitted');
    await this.expectReportStatus(report.status);
    await this.expectDetailField('source', 'Source', report.source);
    await this.expectDetailField('platform', 'Platform', 'Web');
    await this.expectVisibleText(this.detail('page-url-label'), 'Page URL');
    await this.expectVisibleTextContaining(
      this.detail('page-url-value'),
      report.pageUrl
    );
    if (report.category) {
      await this.expectVisibleText(
        this.detail('category-chip'),
        report.category
      );
      await this.expectDetailField('category', 'Category', report.category);
    } else {
      await expect(this.detail('category-label')).toBeHidden();
      await expect(this.detail('category-chip')).toBeHidden();
    }
    // Technical reports do not have a reply thread, even an empty one.
    await expect(this.detail('replies-section')).toBeHidden();
    await expect(
      this.page.locator('.e2e-test-feedback-response-empty')
    ).toBeHidden();
    await this.expectReportScreenshot(report.hasScreenshot);
    await this.expectSessionInformation(report.hasSessionInfo);
  }

  private async expectReportScreenshot(present: boolean): Promise<void> {
    const image = this.detail('screenshot-preview');
    const link = this.detail('screenshot-btn');
    if (!present) {
      await expect(image).toBeHidden();
      await expect(link).toBeHidden();
      return;
    }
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
    await expect(link).toBeEnabled();
    await expect(link).toHaveText('Open screenshot in new tab');
  }

  private async expectSessionInformation(present: boolean): Promise<void> {
    await this.expectVisibleTextContaining(
      this.detail('session-info-section'),
      'Session Information'
    );
    if (!present) {
      await this.expectVisibleText(
        this.detail('no-sessionLogs'),
        'No session information was attached to this report.'
      );
      return;
    }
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
   * Verifies the reported card and both links, including the player redirect.
   */
  async expectReportedLessonContext(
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
    const lesson = `${encodeURIComponent(explorationId)}?v=${version}`;
    await this.expectReportLink(
      this.detail('reported-lesson-version-link'),
      'Open reported lesson version',
      `/explore/${lesson}`,
      `/lesson/${lesson}`
    );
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
      await expect(popup).toHaveURL(expectedUrl, {timeout: 30000});
    } finally {
      await popup.close();
    }
  }

  private async expectReportStatus(status: ReportStatus): Promise<void> {
    const label = FEEDBACK_STATUS_LABELS[status];
    await this.expectVisibleText(this.detail('status-chip'), label);
    await this.expectDetailField('status', 'Status', label);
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
      await expect(button).toBeEnabled({enabled: option !== status});
    }
  }

  /**
   * Verifies the exact update toast and all status controls after the change.
   */
  async changeReportStatus(report: ReportDetail): Promise<void> {
    const status = report.status;
    await this.detail(`action-${status}-status-btn`).click();
    await this.expectToastMessage(`Feedback status updated to ${status}.`);
    await this.expectReportDetail(report);
  }

  /**
   * Returns to the dashboard and waits for the default list to render.
   */
  async returnToFeedbackDashboard(): Promise<void> {
    await this.detail('back-btn').click();
    await this.expectTechnicalFeedbackDashboard();
  }
}

export const TechTeamLeadFactory = (page: Page): TechTeamLead => {
  return new TechTeamLead(page);
};
