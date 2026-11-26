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

import {Page} from '@playwright/test';
import {BaseUser} from '../common/playwright-utils';
import {NavigationUtils} from '../common/navigation-utils';

const featuredActivitiesTab = '.e2e-test-featured-activities-tab-link';
const explorationIDField = 'input[aria-label="text input"]';
const featuredActivityRowSelector =
  '.e2e-test-schema-based-list-editor-table-row';
const deleteFeaturedActivityButton = '.e2e-test-delete-list-entry';

const featuredActivitiesHeaderSelector = '.e2e-test-featured-activities-header';
const toastMessageSelector = '.e2e-test-toast-message';
const errorModalSelector = '.oppia-error-modal-window';

export class Moderator extends BaseUser {
  /**
   * Navigates to the moderator page.
   */
  async navigateToModeratorPage(): Promise<void> {
    const navigationUtils = new NavigationUtils(this);
    await navigationUtils.navigateToModeratorPage();
  }

  /**
   * Navigates to the Featured Activities tab on the moderator page.
   */
  async navigateToFeaturedActivitiesTab(): Promise<void> {
    await this.expectElementToBeVisible(featuredActivitiesTab);
    await this.clickOnElementWithSelector(featuredActivitiesTab);
    await this.expectElementToBeVisible(featuredActivitiesHeaderSelector);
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
      ({
        selector,
        expectedCount,
      }: {
        selector: string;
        expectedCount: number;
      }) => document.querySelectorAll(selector).length >= expectedCount,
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
      ({
        selector,
        expectedCount,
      }: {
        selector: string;
        expectedCount: number;
      }) => document.querySelectorAll(selector).length === expectedCount,
      {
        selector: featuredActivityRowSelector,
        expectedCount: previousRowCount - 1,
      }
    );
    await this.saveFeaturedActivitiesAndWaitForFeedback();
  }
}

export const ModeratorFactory = (page: Page): Moderator => new Moderator(page);
