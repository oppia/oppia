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
 * @fileoverview Utility file for tasks shared by all contributor admin users.
 */

import {expect, Locator, Page} from '@playwright/test';
import {BaseUser} from '../common/playwright-utils';

const activeTabInContributorAdminPageSelector = '.dashboard-tabs-active';
const addContributorButtonSelector = '.e2e-test-add-contributor-button';
const commonModalTitleSelector = '.e2e-test-modal-header';
const commonModalContainerSelector = '.e2e-test-modal-container';
const addRightsButtonSelector = '.e2e-test-add-rights-button';
const invalidUsernameAlertSelector = `${commonModalContainerSelector} .alert.alert-danger`;
const lastDatePickerInputSelector = '.e2e-test-last-date-picker-input';
const mobileLastDatePickerInputSelector =
  '.e2e-test-mobile-last-date-picker-input';
const statsListItemSelector = '.e2e-test-stats-list-item';
const statsRowUsernameCellSelector = '.user-value';
const expandedRowSelector = '.e2e-test-expanded-row';
const expandedRowAttributeKeySelector = '.attribute-key';
const statsTableSelector = '.e2e-test-stats-table';
const tabSelectionDropdownMobileSelector = '.e2e-test-tab-selection-dropdown';
const questionRoleEditorModalSelector =
  '.e2e-test-question-role-editor-container';
const questionRoleEditorTitleSelector = `${questionRoleEditorModalSelector} .title-container`;

const escapeRegExp = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export class ContributorAdmin extends BaseUser {
  /**
   * Returns the stats table row matching the exact username.
   * @param {string} username - The exact username in the stats table row.
   */
  private getStatsRowByUsername(username: string): Locator {
    const exactUsernamePattern = new RegExp(
      `^\\s*${escapeRegExp(username)}\\s*$`
    );
    return this.page.locator(statsListItemSelector).filter({
      has: this.page
        .locator(`${statsRowUsernameCellSelector} b`)
        .filter({hasText: exactUsernamePattern}),
    });
  }

  /**
   * Switches to the tab in the contributor dashboard admin page.
   * @param {string} tabName - The name of the tab to switch to.
   */
  async switchToTabInContributorAdminPage(
    tabName:
      | 'Translation Submitters'
      | 'Translation Reviewers'
      | 'Question Submitters'
      | 'Question Reviewers'
      | 'Translation Coordinators'
      | 'Question Coordinators'
  ): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      const modifiedName = tabName.replace(/s$/, '');
      await this.expectElementToBeVisible(tabSelectionDropdownMobileSelector);
      await this.clickOnElementWithSelector(tabSelectionDropdownMobileSelector);
      await this.selectMatOption(modifiedName);
    } else {
      const tabNameInLowerCase = tabName.toLocaleLowerCase().replace(' ', '-');
      const tabSelector = `.e2e-test-${tabNameInLowerCase}-tab`;
      await this.expectElementToBeVisible(tabSelector);
      await this.clickOnElementWithSelector(tabSelector);

      const activeTabSelector = `${activeTabInContributorAdminPageSelector} ${tabSelector}`;
      await this.expectTextContentToBe(
        activeTabSelector,
        tabName.replace(' ', '')
      );
    }
  }

  /**
   * Clicks on the add contributor button.
   */
  async clickOnAddReviewerOrSubmitterButton(): Promise<void> {
    await this.expectElementToBeVisible(addContributorButtonSelector);
    await this.clickOnElementWithSelector(addContributorButtonSelector);

    await this.expectElementToBeVisible(commonModalTitleSelector);
    await this.expectTextContentToContain(
      commonModalTitleSelector,
      'Enter the username to add'
    );
  }

  /**
   * Verifies that entering an invalid username shows an error banner,
   * clears the input, and keeps the modal open.
   * @param {string} username - The invalid username to test.
   */
  async expectInvalidUsernameErrorOnAddRights(username: string): Promise<void> {
    await this.expectElementToBeVisible(commonModalContainerSelector);
    const usernameInputSelector = `${commonModalContainerSelector} input`;
    await this.clearAllTextFrom(usernameInputSelector);
    await this.typeInInputField(usernameInputSelector, username);
    await this.clickOnElementWithSelector(addRightsButtonSelector);

    await this.expectElementToBeVisible(invalidUsernameAlertSelector);
    await this.expectTextContentToContain(
      invalidUsernameAlertSelector,
      'Username not found. Please enter a valid username.'
    );
    await this.expectElementValueToBe(usernameInputSelector, '');
    await this.expectElementToBeVisible(commonModalContainerSelector);
  }

  /**
   * Adds a username in the username input modal and clicks on the add rights button.
   * @param {string} username - The username to add.
   */
  async addUsernameInUsernameInputModal(username: string): Promise<void> {
    await this.expectElementToBeVisible(commonModalContainerSelector);
    const usernameInputSelector = `${commonModalContainerSelector} input`;
    await this.clearAllTextFrom(usernameInputSelector);
    await this.typeInInputField(usernameInputSelector, username);

    await this.clickOnElementWithSelector(addRightsButtonSelector);
    await this.expectElementToBeVisible(addRightsButtonSelector, false);
  }

  /**
   * Sets the "last activity" date filter to yesterday.
   */
  async setLastActivityDateFilterToYesterday(): Promise<void> {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const day = String(yesterday.getDate()).padStart(2, '0');
    const month = yesterday.toLocaleString('en-US', {month: 'short'});
    const year = String(yesterday.getFullYear());
    const yesterdayDate = `${day}-${month}-${year}`;
    const dateInputSelector = this.isViewportAtMobileWidth()
      ? mobileLastDatePickerInputSelector
      : lastDatePickerInputSelector;

    await this.page.locator(dateInputSelector).fill(yesterdayDate);
    await this.page.keyboard.press('Enter');
    await this.expectElementValueToBe(dateInputSelector, yesterdayDate);
  }

  /**
   * Checks if the number of contributor stats rows in the table is as expected.
   * @param {number} number - The expected number of stats rows.
   */
  async expectNumberOfStatsRowsToBe(number: number): Promise<void> {
    await expect(this.page.locator(statsListItemSelector)).toHaveCount(number);
  }

  /**
   * Checks that the contributor stats table has rendered.
   */
  async expectStatsTableToBeVisible(): Promise<void> {
    await this.expectElementToBeVisible(statsTableSelector);
  }

  /**
   * Opens the role editor modal by clicking the Edit button on a user's row.
   * @param {string} username - The exact username in the stats table row.
   */
  async openRoleEditorFromTableRow(username: string): Promise<void> {
    const row = this.getStatsRowByUsername(username);
    await expect(row).toHaveCount(1);
    const editButton = row.locator('button');
    await expect(editButton).toBeVisible();
    await editButton.click();
    await this.expectElementToBeVisible(questionRoleEditorModalSelector);
    await this.expectTextContentToContain(
      questionRoleEditorTitleSelector,
      `Edit roles for user ${username}`
    );
  }

  /**
   * Expands a contributor's stats row and verifies the expected detail fields.
   * @param {string} username - The exact username in the stats table row.
   * @param {string[]} expectedDetailKeys - The attribute keys expected in the expanded row.
   */
  async expandContributorStatsRow(
    username: string,
    expectedDetailKeys: string[]
  ): Promise<void> {
    const row = this.getStatsRowByUsername(username);
    await expect(row).toHaveCount(1);
    await row.locator(statsRowUsernameCellSelector).click();
    await expect(row).toHaveClass(/example-expanded-row/);

    const expandedDetail = row
      .locator('xpath=following-sibling::tr[1]')
      .locator(expandedRowSelector);
    await expect(expandedDetail).toBeVisible();

    const attributeKeys = expandedDetail.locator(
      expandedRowAttributeKeySelector
    );
    for (const key of expectedDetailKeys) {
      const exactKeyPattern = new RegExp(`^\\s*${escapeRegExp(key)}\\s*$`);
      await expect(
        attributeKeys.filter({hasText: exactKeyPattern})
      ).toHaveCount(1);
    }
  }
}

export const ContributorAdminFactory = (page: Page): ContributorAdmin => {
  return new ContributorAdmin(page);
};
