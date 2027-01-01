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
 * @fileoverview Release coordinator users utility file.
 */

import {expect, Locator, Page} from '@playwright/test';
import {BaseUser} from '../common/playwright-utils';
import testConstants from '../common/test-constants';
import {showMessage} from '../common/show-message';

// URLs.
const releaseCoordinatorUrl = testConstants.URLs.ReleaseCoordinator;

const featuresTab = '.e2e-test-features-tab';
const mobileFeaturesTab = '.e2e-test-features-tab-mobile';

// Selectors for mobile navigation.
const mobileNavBar = '.e2e-test-navbar-dropdown-toggle';

// Selectors for feature flags.
const saveButtonSelector = '.e2e-test-save-button';
const featureFlagNameSelector = '.e2e-test-feature-name';
const featureFlagDiv = '.e2e-test-feature-flag';
const enableFeatureSelector = '.e2e-test-value-selector';
const rolloutPercentageInputSelector = '.e2e-test-editor-int';
const agDummyFeatureIndicator = '.e2e-test-angular-dummy-handler-indicator';

// Selectors for user groups.
const addUserGroupContainerSelector = '.e2e-test-add-user-group-container';
const userGroupItemSelector = '.e2e-test-user-group-item';
const userGroupNameSelector = '.e2e-test-user-group-name';
const userGroupCreateErrorSelector = '.e2e-test-user-group-save-error';
const removeUserGroupButtonSelector = '.e2e-test-remove-user-group-button';

// Selectors for the Misc tab.
// The desktop Misc tab button has no e2e class of its own, so it is found by
// its text among the desktop navbar buttons.
const desktopNavbarTab = '.oppia-clickable-navbar-element button';
const mobileMiscTab = '.e2e-test-misc-tab-mobile';
const miscTabContainer = '.e2e-test-release-coordiator-misc-tab-container';
const miscTabActionButton = `${miscTabContainer} button`;
const actionStatusMessage = '.e2e-test-status-message';
const getMemoryCacheProfileButton = '.e2e-test-get-memory-cache-profile';
const memoryCacheProfileTable = '.view-results-table';
const memoryCacheProfileTableCell = `${memoryCacheProfileTable} tbody td`;
const memoryCacheHandlerPath = '/memorycachehandler';

export class ReleaseCoordinator extends BaseUser {
  /**
   * Navigates to the release coordinator page.
   */
  async navigateToReleaseCoordinatorPage(): Promise<void> {
    await this.goto(releaseCoordinatorUrl);
  }

  /**
   * Navigates to the features tab.
   */
  async navigateToFeaturesTab(): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      await this.expectElementToBeVisible(mobileNavBar);
      await this.clickOnElementWithSelector(mobileNavBar);
      await this.expectElementToBeVisible(mobileFeaturesTab);
      await this.clickOnElementWithSelector(mobileFeaturesTab);
    } else {
      await this.expectElementToBeVisible(featuresTab);
      await this.clickOnElementWithSelector(featuresTab);
    }

    await this.expectElementToBeVisible(featureFlagDiv);
    showMessage('Successfully navigated to features tab.');
  }

  /**
   * This function enables a specific feature flag.
   * @param {string} featureName - The name of the feature flag to enable.
   * @param {boolean} enable - Whether to enable or disable the feature flag.
   */
  async enableFeatureFlag(
    featureName: string,
    enable: boolean = true
  ): Promise<void> {
    try {
      await this.goto(releaseCoordinatorUrl);
      if (this.isViewportAtMobileWidth()) {
        await this.expectElementToBeVisible(mobileNavBar);
        await this.clickOnElementWithSelector(mobileNavBar);
        await this.expectElementToBeVisible(mobileFeaturesTab);
        await this.clickOnElementWithSelector(mobileFeaturesTab);
      } else {
        await this.expectElementToBeVisible(featuresTab);
        await this.clickOnElementWithSelector(featuresTab);
      }
      await this.expectElementToBeVisible(featureFlagDiv);
      const featureFlags = await this.page.$$(featureFlagDiv);

      for (let i = 0; i < featureFlags.length; i++) {
        const featureFlagNameElement = await this.getElementInParent(
          featureFlagNameSelector,
          featureFlags[i]
        );
        const featureFlagName = await this.page.evaluate(
          element => element?.textContent?.trim() || '',
          featureFlagNameElement
        );

        if (featureFlagName === featureName) {
          const selectElement = await this.getElementInParent(
            enableFeatureSelector,
            featureFlags[i]
          );
          await selectElement.selectOption(enable ? '0: true' : '1: false');

          const saveButton = await this.getElementInParent(
            saveButtonSelector,
            featureFlags[i]
          );
          await this.clickOnElement(saveButton);

          // Wait for the save button in this feature's row to become disabled.
          // Other feature rows can already have disabled Save buttons.
          await this.expectElementToBeVisible(
            `${featureFlagDiv}:has([data-feature-flag-id="${featureName}"]) ${saveButtonSelector}[disabled]`
          );

          showMessage(
            `Feature flag: "${featureName}" has been enabled successfully.`
          );
          return;
        }
      }

      throw new Error(`Feature flag: "${featureName}" not found.`);
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      console.error(
        `Failed to enable feature flag: "${featureName}". Error: ${err.message}`
      );
      throw err;
    }
  }

  /**
   * Expects the feature flag to be present in the features tab and returns its
   * container locator.
   * @param {string} featureFlag - The name of the feature flag to expect.
   */
  async expectFeatureFlagToBePresent(featureFlag: string): Promise<Locator> {
    await this.expectElementToBeVisible(featureFlagNameSelector);
    const escapedName = featureFlag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const featureFlagRow = this.page
      .locator(featureFlagDiv)
      .filter({
        has: this.page.locator(featureFlagNameSelector, {
          hasText: new RegExp(`^\\s*${escapedName}\\s*$`),
        }),
      })
      .first();
    await featureFlagRow.waitFor({state: 'visible'});
    return featureFlagRow;
  }

  /**
   * Checks if the force enabled status of a feature flag is as expected.
   * @param {string} featureFlag - The name of the feature flag to expect.
   * @param {boolean} forceEnabled - The expected force enabled status of the feature flag.
   */
  async expectFeatureFlagForcedEnabledStatusToBe(
    featureFlag: string,
    forceEnabled: boolean
  ): Promise<void> {
    const featureFlagRow = await this.expectFeatureFlagToBePresent(featureFlag);
    const forceEnabledSelect = featureFlagRow.locator(enableFeatureSelector);
    await expect(forceEnabledSelect).toHaveValue(
      forceEnabled ? '0: true' : '1: false'
    );
  }

  /**
   * Edits the rollout percentage for a specific feature flag.
   * @param {string} featureName - The name of the feature flag to edit.
   * @param {number} percentage - The rollout percentage to set for the feature flag.
   */
  async editFeatureRolloutPercentage(
    featureName: string,
    percentage: number
  ): Promise<void> {
    await this.navigateToReleaseCoordinatorPage();
    await this.navigateToFeaturesTab();

    const featureFlagRow = await this.expectFeatureFlagToBePresent(featureName);
    const inputLocator = featureFlagRow.locator(rolloutPercentageInputSelector);
    await inputLocator.waitFor({state: 'visible'});
    await inputLocator.fill(percentage.toString());

    const saveButton = featureFlagRow.locator(saveButtonSelector);
    await saveButton.waitFor({state: 'visible'});
    await saveButton.click();

    await expect(saveButton).toBeDisabled();
    showMessage(
      `Feature flag: "${featureName}" rollout percentage has been set to ${percentage}%.`
    );
  }

  /**
   * Checks if the rollout percentage input is enabled or disabled, and
   * optionally verifies its value.
   * @param {string} featureFlag - The name of the feature flag to expect.
   * @param {'enabled' | 'disabled'} state - The expected state of the rollout percentage input.
   * @param {number} value - The expected value of the rollout percentage input.
   */
  async expectRolloutPercentageInputToBe(
    featureFlag: string,
    state: 'enabled' | 'disabled',
    value?: number
  ): Promise<void> {
    const featureFlagRow = await this.expectFeatureFlagToBePresent(featureFlag);
    const rolloutInput = featureFlagRow.locator(rolloutPercentageInputSelector);
    await rolloutInput.waitFor({state: 'attached'});
    if (state === 'disabled') {
      await expect(rolloutInput).toBeDisabled();
    } else {
      await expect(rolloutInput).toBeEnabled();
    }

    if (typeof value === 'number') {
      await expect(rolloutInput).toHaveValue(value.toString());
    }
  }

  /**
   * Verifies the status of the Dummy Handler in the Features Tab.
   * @param {boolean} enabled - Expected status of the Dummy Handler.
   */
  async verifyDummyHandlerStatusInFeaturesTab(enabled: boolean): Promise<void> {
    await this.navigateToReleaseCoordinatorPage();
    await this.navigateToFeaturesTab();

    const indicator = this.page.locator(agDummyFeatureIndicator);
    if (enabled) {
      await expect(indicator).toBeVisible({timeout: 5000});
    } else {
      await expect(indicator).toBeHidden({timeout: 5000});
    }

    showMessage(
      `Dummy handler is ${enabled ? 'enabled' : 'disabled'}, as expected`
    );
  }

  /**
   * Returns the locator matching a user group by its exact trimmed name.
   * @param {string} groupName - The exact name of the user group.
   */
  private getUserGroupLocator(groupName: string): Locator {
    const escapedName = groupName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const matchingName = this.page.locator(userGroupNameSelector, {
      hasText: new RegExp(`^\\s*${escapedName}\\s*$`),
    });
    return this.page
      .locator(userGroupItemSelector)
      .filter({has: matchingName})
      .first();
  }

  /**
   * Checks if the user group is present in the user groups list.
   * @param {string} groupName - The name of the user group to check.
   * @param {boolean} present - Whether the user group is expected to be present.
   */
  async expectUserGroupToBePresent(
    groupName: string,
    present: boolean = true
  ): Promise<void> {
    const groupLocator = this.getUserGroupLocator(groupName);
    if (present) {
      await expect(groupLocator).toBeVisible();
    } else {
      await expect(groupLocator).toHaveCount(0);
    }
  }

  /**
   * Adds a new user group with the given name.
   * @param {string} groupName - The name of the user group to add.
   */
  async addUserGroup(groupName: string): Promise<void> {
    const userGroupInputSelector = `${addUserGroupContainerSelector} input`;
    const addNewUserGroupButtonSelector = `${addUserGroupContainerSelector} button`;

    await this.expectElementToBeVisible(addUserGroupContainerSelector);
    const userGroupInput = this.page.locator(userGroupInputSelector);
    await userGroupInput.waitFor({state: 'visible'});
    await userGroupInput.fill(groupName);
    await this.clickOnElementWithSelector(addNewUserGroupButtonSelector);

    await this.expectUserGroupToBePresent(groupName);
  }

  /**
   * Deletes the user group with the given name.
   * @param {string} groupName - The name of the user group to delete.
   */
  async removeUserGroup(groupName: string): Promise<void> {
    await this.expectElementToBeVisible(userGroupItemSelector);
    const groupLocator = this.getUserGroupLocator(groupName);
    await groupLocator.waitFor({state: 'visible'});
    await groupLocator.click();
    await groupLocator.locator(removeUserGroupButtonSelector).click();

    const confirmDeleteButton = this.page.locator('button.btn-danger', {
      hasText: 'Delete User Group',
    });
    await confirmDeleteButton.waitFor({state: 'visible'});
    await confirmDeleteButton.click();

    await this.expectUserGroupToBePresent(groupName, false);
  }

  /**
   * Checks if the user group creation error is present.
   * @param {string} errorMessage - The expected error message.
   */
  async expectUserGroupCreationErrorToBe(errorMessage: string): Promise<void> {
    await this.expectTextContentToContain(
      userGroupCreateErrorSelector,
      errorMessage
    );
  }

  /**
   * Opens the Misc tab of the release coordinator page.
   */
  async navigateToMiscTab(): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      await this.expectElementToBeVisible(mobileNavBar);
      await this.clickOnElementWithSelector(mobileNavBar);
      await this.expectElementToBeVisible(mobileMiscTab);
      await this.clickOnElementWithSelector(mobileMiscTab);
    } else {
      await this.clickOnElementWithSelectorAndText(desktopNavbarTab, 'Misc');
    }

    await this.expectElementToBeVisible(miscTabContainer);
  }

  /**
   * Clicks "Get Memory Cache Profile" and waits for the profile to be fetched
   * and shown in the results table.
   */
  async getMemoryCacheProfile(): Promise<void> {
    await this.expectElementToBeVisible(getMemoryCacheProfileButton);
    const [profileResponse] = await Promise.all([
      this.page.waitForResponse(
        response =>
          new URL(response.url()).pathname === memoryCacheHandlerPath &&
          response.request().method() === 'GET'
      ),
      this.clickOnElementWithSelector(getMemoryCacheProfileButton),
    ]);
    expect(profileResponse.ok()).toBe(true);

    await this.expectElementToBeVisible(memoryCacheProfileTable);
  }

  /**
   * Clicks "Flush Cache" and waits for the backend to flush the cache and the
   * page to show the success message.
   */
  async flushMemoryCache(): Promise<void> {
    const [flushResponse] = await Promise.all([
      this.page.waitForResponse(
        response =>
          new URL(response.url()).pathname === memoryCacheHandlerPath &&
          response.request().method() === 'DELETE'
      ),
      this.clickOnElementWithSelectorAndText(
        miscTabActionButton,
        'Flush Cache'
      ),
    ]);
    expect(flushResponse.ok()).toBe(true);

    await this.expectTextContentToBe(
      actionStatusMessage,
      'Success! Memory Cache Flushed.'
    );
    // Flushing the cache hides the profile fetched before it.
    await this.expectElementToBeVisible(memoryCacheProfileTable, false);
  }

  /**
   * Checks that the "Number of Keys Allocated" value in the memory cache
   * profile table is strictly within the given bounds.
   * @param {{min?: number, max?: number}} range - The exclusive lower and/or
   *     upper bound for the number of keys.
   */
  async expectTotalKeysStoredToBeInRange(range: {
    min?: number;
    max?: number;
  }): Promise<void> {
    const totalKeysStoredCell = this.page
      .locator(memoryCacheProfileTableCell)
      .nth(2);
    await totalKeysStoredCell.waitFor({state: 'visible'});
    const totalKeysStoredText = (
      (await totalKeysStoredCell.textContent()) ?? ''
    ).trim();
    const totalKeysStored = parseInt(totalKeysStoredText, 10);

    if (isNaN(totalKeysStored)) {
      throw new Error(
        `Expected the number of keys stored to be a number, but it was "${totalKeysStoredText}".`
      );
    }
    if (range.min !== undefined && totalKeysStored <= range.min) {
      throw new Error(
        `Expected more than ${range.min} keys stored, but found ${totalKeysStored}.`
      );
    }
    if (range.max !== undefined && totalKeysStored >= range.max) {
      throw new Error(
        `Expected fewer than ${range.max} keys stored, but found ${totalKeysStored}.`
      );
    }
    showMessage(`Memory cache has ${totalKeysStored} keys stored.`);
  }
}

export const ReleaseCoordinatorFactory = (page: Page): ReleaseCoordinator => {
  return new ReleaseCoordinator(page);
};
