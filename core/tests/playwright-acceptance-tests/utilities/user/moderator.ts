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
 * @fileoverview Moderator user utility file.
 */

import {expect, Page, ElementHandle} from '@playwright/test';
import {BaseUser} from '../common/playwright-utils';
import testConstants from '../common/test-constants';
import {showMessage} from '../common/show-message';

const moderatorPageUrl = testConstants.URLs.ModeratorPage;

const commitRowSelector = '.e2e-test-commit-row';
const commitTableHeaderRowSelector = '.e2e-test-commit-table-header-row';
const feedbackMessagesTab = '.e2e-test-feedback-messages-tab-link';
const feedbackMessageRowSelector = '.e2e-test-feedback-messages-row';
const featuredActivitiesTab = '.e2e-test-featured-activities-tab-link';
const explorationIDField = 'input[aria-label="text input"]';
const featuredActivityRowSelector =
  '.e2e-test-schema-based-list-editor-table-row';
const deleteFeaturedActivityButton = '.e2e-test-delete-list-entry';

const featuredActivitiesHeaderSelector = '.e2e-test-featured-activities-header';
const feedbackMessagesHeaderSelector = '.e2e-test-feedback-messages-header';
const explorationFeedbackTabContainerSelector =
  '.e2e-test-exploration-feedback-card';
const startNewThreadButtonSelector = '.e2e-test-start-new-thread-button';
const explorationEditorContainerSelector = 'oppia-exploration-editor-page-root';
const moderatorPageContainerSelector = '.e2e-test-moderator-page';
const toastMessageSelector = '.e2e-test-toast-message';
const errorModalSelector = '.oppia-error-modal-window';

interface CommitProperties {
  timestamp: string;
  exploration: string;
  category: string;
  username: string;
  commitMessage: string;
  isCommunityOwned: string;
}

interface FeedbackMessageProperties {
  timestamp: string;
  explorationId: string;
  username: string;
}

interface WaitForElementCountArgs {
  selector: string;
  expectedCount: number;
}

export class Moderator extends BaseUser {
  /**
   * Function to navigate to the moderator page.
   */
  async navigateToModeratorPageAsModerator(): Promise<void> {
    await this.goto(moderatorPageUrl);
  }

  /**
   * Function to navigate to the Featured Activities tab.
   */
  async navigateToFeaturedActivitiesTab(): Promise<void> {
    await this.expectElementToBeVisible(featuredActivitiesTab);
    await this.clickOnElementWithSelector(featuredActivitiesTab);
    await this.expectElementToBeVisible(featuredActivitiesHeaderSelector);
  }

  /**
   * Function to check the number of recent commits.
   * @param {number} expectedCount - The expected number of commits.
   */
  async expectNumberOfRecentCommits(expectedCount: number): Promise<void> {
    await this.page.waitForSelector(commitRowSelector);
    const commitRows = await this.page.$$(commitRowSelector);
    const actualCount = commitRows.length;

    if (actualCount !== expectedCount) {
      throw new Error(
        `Expected ${expectedCount} commits, but found ${actualCount}`
      );
    }
    showMessage('Recent commits count matches expected count.');
  }

  /**
   * Function to view a specific recent commit.
   * @param {number} commitIndex - The index of the commit to view.
   */
  private async getPropertiesOfCommit(
    commitIndex: number
  ): Promise<CommitProperties> {
    await this.page.waitForSelector(commitRowSelector);
    const commitRows = await this.page.$$(commitRowSelector);
    if (commitRows.length === 0) {
      throw new Error('No recent commits found');
    }

    commitIndex -= 1; // Adjusting to 0-based index.

    if (commitIndex < 0 || commitIndex >= commitRows.length) {
      throw new Error('Invalid commit number');
    }

    const row = commitRows[commitIndex];
    const timestamp = await row.$eval('td:nth-child(1)', el => el.textContent);
    const exploration = await row.$eval(
      'td:nth-child(2) a',
      el => el.textContent
    );
    const category = await row.$eval('td:nth-child(3)', el => el.textContent);
    const username = await row.$eval('td:nth-child(4)', el => el.textContent);
    const commitMessage = await row.$eval(
      'td:nth-child(5)',
      el => el.textContent
    );
    const isCommunityOwned = await row.$eval(
      'td:nth-child(6)',
      el => el.textContent
    );

    if (
      !timestamp ||
      !exploration ||
      !category ||
      !username ||
      !commitMessage ||
      !isCommunityOwned
    ) {
      throw new Error('Failed to fetch commit properties');
    }

    return {
      timestamp,
      exploration,
      category,
      username,
      commitMessage,
      isCommunityOwned,
    };
  }

  /**
   * Function to check if a specific commit has all the expected properties.
   * @param {number} commitIndex - The 1-based index of the commit to check.
   * @param {string[]} expectedProperties - The properties that the commit is expected to have.
   */
  async expectCommitToHaveProperties(
    commitIndex: number,
    expectedProperties: string[]
  ): Promise<void> {
    const commit = await this.getPropertiesOfCommit(commitIndex);

    for (const property of expectedProperties) {
      if (!(property in commit)) {
        throw new Error(`Commit does not have property: ${property}`);
      }
    }
    showMessage(`Commit ${commitIndex} has all expected properties.`);
  }

  /**
   * Checks if a specific commit has a specific property with a specific value.
   * @param {number} commitIndex - The 1-based index of the commit to check.
   * @param {string} property - The property to check.
   * @param {string} value - The value of the property to check.
   */
  async expectCommitPropertyToBe(
    commitIndex: number,
    property: keyof CommitProperties,
    value: string
  ): Promise<void> {
    const commit = await this.getPropertiesOfCommit(commitIndex);

    if (!(property in commit)) {
      throw new Error(`Commit does not have property: ${property}`);
    }

    expect(commit[property]).toBe(value);
    showMessage(
      `Commit ${commitIndex} has property ${property} with value ${value}.`
    );
  }

  /**
   * Function to check if the recent commits table has the expected columns.
   * @param {string[]} columnNames - The names of the columns to check.
   */
  async expectRecentCommitsTableToHaveColumns(
    columnNames: string[]
  ): Promise<void> {
    await this.expectElementToBeVisible(commitTableHeaderRowSelector);

    const commitTableColumnFields = await this.page.$$eval(
      `${commitTableHeaderRowSelector} th`,
      elements => elements.map(element => element.textContent)
    );

    for (const columnName of columnNames) {
      expect(commitTableColumnFields).toContain(columnName);
    }
  }

  /**
   * Function to click on the exploration link in the recent commits table.
   * @param {number} commitIndex - The 1-based index of the commit to click on.
   */
  async clickOnExplorationLinkInRecentCommitsTable(
    commitIndex: number
  ): Promise<void> {
    await this.page.waitForSelector(commitRowSelector);
    const commitRows = await this.page.$$(commitRowSelector);
    if (commitRows.length === 0) {
      throw new Error('No recent commits found');
    }

    commitIndex -= 1; // Adjusting to 0-based index.

    if (commitIndex < 0 || commitIndex >= commitRows.length) {
      throw new Error('Invalid commit number');
    }

    const row = commitRows[commitIndex];
    const explorationElement = await row.$('td:nth-child(2) a');

    if (!explorationElement) {
      throw new Error('Exploration link not found');
    }

    await this.clickOnElement(explorationElement as ElementHandle<Element>);
    await this.expectElementToBeVisible(explorationEditorContainerSelector);
  }

  /**
   * Check if the user is in the exploration editor.
   * @param {string} explorationId - The ID of the exploration to check.
   */
  async expectToBeInExplorationEditor(explorationId?: string): Promise<void> {
    await this.expectElementToBeVisible(explorationEditorContainerSelector);

    if (explorationId) {
      await this.expectPageURLToContain(explorationId);
    }
  }

  /**
   * Check if the user is in the moderator page.
   */
  async expectToBeInModeratorPage(): Promise<void> {
    await this.expectElementToBeVisible(moderatorPageContainerSelector);
  }

  /**
   * Checks that feedback messages appear in the expected descending order by
   * verifying each row's exploration link via CSS selectors.
   * @param {string[]} expectedExplorationIds - Expected exploration IDs from
   *   newest to oldest.
   */
  async expectFeedbackMessagesOrderToBe(
    expectedExplorationIds: string[]
  ): Promise<void> {
    await this.expectElementToBeVisible(feedbackMessageRowSelector);
    for (let i = 0; i < expectedExplorationIds.length; i++) {
      const expectedRowLink = this.page
        .locator(feedbackMessageRowSelector)
        .nth(i)
        .locator(`td:nth-child(2) a[href*="${expectedExplorationIds[i]}"]`);
      await expect(expectedRowLink).toBeVisible();
    }
  }

  /**
   * Function to check if the user is on the feedback tab of the exploration editor.
   */
  async expectToBeOnFeedbackTab(): Promise<void> {
    await this.expectElementToBeVisible(startNewThreadButtonSelector);
    showMessage('User is on the feedback tab of the exploration editor.');
  }

  /**
   * Function to check the number of feedback messages.
   * @param {number} expectedCount - The expected number of feedback messages.
   */
  async expectNumberOfFeedbackMessages(expectedCount: number): Promise<void> {
    await this.page.waitForSelector('table');
    const feedbackRows = await this.page.$$('table tr');
    const actualCount = feedbackRows.length - 1;

    if (actualCount !== expectedCount) {
      throw new Error(
        `Expected ${expectedCount} feedback messages, but found ${actualCount}`
      );
    }
    showMessage('Feedback messages count matches expected count.');
  }

  /**
   * Function to fetch a specific feedback message and return its properties.
   * @param {number} messageIndex - The index of the feedback message to fetch, starting from 1.
   */
  private async fetchFeedbackMessage(
    messageIndex: number
  ): Promise<FeedbackMessageProperties> {
    await this.page.waitForSelector(feedbackMessageRowSelector);
    const messageRows = await this.page.$$(feedbackMessageRowSelector);
    if (messageRows.length === 0) {
      throw new Error('No feedback messages found');
    }

    messageIndex -= 1; // Adjusting to 0-based index.

    if (messageIndex < 0 || messageIndex >= messageRows.length) {
      throw new Error('Invalid message number');
    }

    const row = messageRows[messageIndex];

    const timestamp = await row.$eval('td:nth-child(1)', el => el.textContent);
    const explorationId = await row.$eval(
      'td:nth-child(2) a',
      el => el.textContent
    );
    const username = await row.$eval('td:nth-child(3)', el => el.textContent);

    return {
      timestamp: timestamp as string,
      explorationId: explorationId as string,
      username: username as string,
    };
  }

  /**
   * Function to check if a specific feedback message has all the expected properties.
   * @param {number} messageIndex - The index of the feedback message to check.
   * @param {string[]} expectedProperties - The properties that the feedback message
   * is expected to have.
   */
  async expectFeedbackMessageToHaveProperties(
    messageIndex: number,
    expectedProperties: string[]
  ): Promise<void> {
    const message = await this.fetchFeedbackMessage(messageIndex);

    for (const property of expectedProperties) {
      if (!(property in message)) {
        throw new Error(`Feedback message does not have property: ${property}`);
      }
    }
    showMessage(
      `Feedback message ${messageIndex} has all expected properties.`
    );
  }

  /**
   * Function to open the exploration editor from an ID link.
   * @param {string | null} explorationID - The ID of the exploration.
   */
  async openFeedbackTabFromLinkInExplorationId(
    explorationID: string | null
  ): Promise<void> {
    await this.page.waitForFunction((explorationID: string) => {
      const anchorElements = document.querySelectorAll('a');
      for (const element of Array.from(anchorElements)) {
        if (element.textContent?.trim() === explorationID) {
          return true;
        }
      }
      return false;
    }, explorationID as string);
    await this.clickOnElementWithText(explorationID as string);

    await this.expectElementToBeVisible(
      explorationFeedbackTabContainerSelector
    );
  }

  /**
   * Function to navigate to recent feedback messages.
   */
  async navigateToRecentFeedbackMessagesTab(): Promise<void> {
    await this.expectElementToBeVisible(feedbackMessagesTab);
    await this.clickOnElementWithSelector(feedbackMessagesTab);

    await this.expectElementToBeVisible(feedbackMessagesHeaderSelector);
  }

  /**
   * Saves featured activities and waits for either a success toast or an error
   * modal to appear.
   */
  private async saveFeaturedActivitiesAndWaitForFeedback(): Promise<void> {
    // Wait for any previous toast to disappear so we only match the result of
    // this save action.
    await this.expectElementToBeVisible(toastMessageSelector, false);
    await this.clickOnElementWithText('Save Featured Activities');

    await this.page.waitForSelector(
      `${toastMessageSelector}, ${errorModalSelector}`,
      {state: 'visible', timeout: 30000}
    );

    if (await this.page.isVisible(toastMessageSelector)) {
      await this.expectElementToBeVisible(toastMessageSelector, false);
    }
  }

  /**
   * Features an activity by its exploration ID at the given 0-based index.
   * @param {string | null} explorationId - The ID of the exploration to
   *     feature.
   * @param {number} activityIndex - The 0-based index of the activity to
   *     feature.
   */
  async featureActivity(
    explorationId: string | null,
    activityIndex: number = 0
  ): Promise<void> {
    if (!explorationId) {
      throw new Error('Exploration ID must be provided.');
    }
    if (activityIndex < 0) {
      throw new Error(`Invalid activity index: ${activityIndex}.`);
    }

    const previousFieldCount = (await this.page.$$(explorationIDField)).length;
    await this.clickOnElementWithText('Add element');

    await this.page.waitForFunction(
      ({selector, expectedCount}: WaitForElementCountArgs) =>
        document.querySelectorAll(selector).length >= expectedCount,
      {selector: explorationIDField, expectedCount: previousFieldCount + 1}
    );

    let explorationIdFieldElements = await this.page.$$(explorationIDField);
    if (explorationIdFieldElements.length < activityIndex + 1) {
      throw new Error(
        `Invalid activity index: ${activityIndex}.\n` +
          `Found only ${explorationIdFieldElements.length} activities.`
      );
    }

    await this.page
      .locator(explorationIDField)
      .nth(activityIndex)
      .waitFor({state: 'visible'});
    explorationIdFieldElements = await this.page.$$(explorationIDField);

    await this.typeInInputField(
      explorationIdFieldElements[activityIndex],
      explorationId
    );
    await this.page.keyboard.press('Enter');
    await this.expectElementValueToBe(
      explorationIdFieldElements[activityIndex],
      explorationId
    );

    await this.saveFeaturedActivitiesAndWaitForFeedback();
  }

  /**
   * Unfeatures an activity at the given 1-based index.
   * @param {number} index - The 1-based index of the activity to unfeature.
   */
  async unfeatureActivityAtIndex(index: number): Promise<void> {
    // Subtracting 1 from index to convert from 1-based to 0-based.
    const zeroBasedIndex = index - 1;

    await this.expectElementToBeVisible(featuredActivityRowSelector);
    const rows = await this.page.$$(featuredActivityRowSelector);

    if (rows.length === 0) {
      throw new Error('No featured activities found');
    }

    if (zeroBasedIndex < 0 || zeroBasedIndex >= rows.length) {
      throw new Error(`Invalid index: ${index}`);
    }

    const previousRowCount = rows.length;
    const row = rows[zeroBasedIndex];
    const deleteButton = await row.waitForSelector(
      deleteFeaturedActivityButton,
      {state: 'visible'}
    );
    if (!deleteButton) {
      throw new Error('Delete featured activity button not found');
    }

    await this.clickOnElement(deleteButton);
    await this.page.waitForFunction(
      ({selector, expectedCount}: WaitForElementCountArgs) =>
        document.querySelectorAll(selector).length === expectedCount,
      {
        selector: featuredActivityRowSelector,
        expectedCount: previousRowCount - 1,
      }
    );
    await this.saveFeaturedActivitiesAndWaitForFeedback();
  }
}

export const ModeratorFactory = (page: Page): Moderator => {
  return new Moderator(page);
};
