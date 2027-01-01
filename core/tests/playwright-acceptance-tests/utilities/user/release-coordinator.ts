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

import {expect, Page} from '@playwright/test';
import {BaseUser} from '../common/playwright-utils';
import testConstants from '../common/test-constants';
import {showMessage} from '../common/show-message';

// URLs.
const releaseCoordinatorUrl = testConstants.URLs.ReleaseCoordinator;

const featuresTab = '.e2e-test-features-tab';
const mobileFeaturesTab = '.e2e-test-features-tab-mobile';

// Selectors for the Beam Jobs tab.
const beamJobsTabContainer = 'oppia-beam-jobs-tab';
const beamJobsLoadingBar = `${beamJobsTabContainer} mat-progress-bar`;
const beamJobNameInput = `${beamJobsTabContainer} .job-name-form input`;
const startNewBeamJobButton = '.job-start-button';
const confirmStartNewBeamJobButton = '.e2e-test-start-new-job-button';
const beamJobRunsTableRow = '.e2e-test-beam-jobs-table tbody tr';
const beamJobRunNameCell = '.job-name-cell';
const beamJobRunSucceededIcon = '.e2e-test-job-status-success';
const beamJobRunFailedIcon = '.e2e-test-job-status-failure';
const beamJobRunOutputDialog = '.e2e-test-view-beam-job-output-dialog';
const beamJobRunOutput = '.beam-job-run-output';
const copyBeamJobRunOutputButton = '.e2e-test-copy-output-button';
const closeBeamJobRunOutputButton = '.e2e-test-close-beam-job-output';
const beamJobRunHandlerPath = '/beam_job_run';
const beamJobRunResultHandlerPath = '/beam_job_run_result';

// Selectors for mobile navigation.
const mobileNavBar = '.e2e-test-navbar-dropdown-toggle';

// Selectors for feature flags.
const saveButtonSelector = '.e2e-test-save-button';
const featureFlagNameSelector = '.e2e-test-feature-name';
const featureFlagDiv = '.e2e-test-feature-flag';
const enableFeatureSelector = '.e2e-test-value-selector';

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
   * Checks that the Beam Jobs tab is shown and that it has finished loading
   * the list of jobs and job runs from the backend.
   */
  async expectBeamJobsTabToBeLoaded(): Promise<void> {
    await this.expectElementToBeVisible(beamJobsTabContainer);
    // The job name input stays disabled until the jobs and job runs have
    // loaded.
    await expect(this.page.locator(beamJobNameInput)).toBeEnabled();
    await this.expectElementToBeVisible(beamJobsLoadingBar, false);
  }

  /**
   * Selects a job in the Beam Jobs tab, starts it and waits until the backend
   * has finished running it. Locally and in CI, Oppia runs in emulator mode,
   * where jobs run synchronously, so the request that starts the job only
   * returns once the job has finished.
   * @param {string} jobName - The name of the job to run.
   */
  async runBeamJob(jobName: string): Promise<void> {
    await this.clearAllTextFrom(beamJobNameInput);
    await this.typeInInputField(beamJobNameInput, jobName);
    await this.selectMatOption(jobName, true);

    await expect(this.page.locator(startNewBeamJobButton)).toBeEnabled();
    await this.clickOnElementWithSelector(startNewBeamJobButton);
    await this.expectElementToBeVisible(confirmStartNewBeamJobButton);

    const [jobRunResponse] = await Promise.all([
      this.page.waitForResponse(
        response =>
          new URL(response.url()).pathname === beamJobRunHandlerPath &&
          response.request().method() === 'PUT',
        // A dummy job takes a few seconds, but leave room for slow CI machines.
        {timeout: 120000}
      ),
      this.clickOnElementWithSelector(confirmStartNewBeamJobButton),
    ]);
    expect(
      jobRunResponse.ok(),
      `Starting the job "${jobName}" failed with status ${jobRunResponse.status()}.`
    ).toBe(true);

    // The dialog closes once the job run is returned, and the run is then
    // added to the top of the table.
    await this.expectElementToBeVisible(confirmStartNewBeamJobButton, false);
    showMessage(`Job "${jobName}" has finished running.`);
  }

  /**
   * Checks the status of the latest run of a job in the job runs table. The
   * table only lists runs of the job typed in the job name input, newest
   * first, so this has to be called after runBeamJob().
   * @param {string} jobName - The name of the job.
   * @param {'succeeded' | 'failed'} status - The expected status of the run.
   */
  async expectLatestBeamJobRunStatusToBe(
    jobName: string,
    status: 'succeeded' | 'failed'
  ): Promise<void> {
    const latestRun = this.page.locator(beamJobRunsTableRow).first();
    await expect(latestRun.locator(beamJobRunNameCell)).toHaveText(jobName);
    await expect(
      latestRun.locator(
        status === 'succeeded' ? beamJobRunSucceededIcon : beamJobRunFailedIcon
      )
    ).toBeVisible();
  }

  /**
   * Opens the output of the latest run in the job runs table and waits for
   * the output to be loaded.
   */
  async viewLatestBeamJobRunOutput(): Promise<void> {
    const viewOutputButton = this.page
      .locator(beamJobRunsTableRow)
      .first()
      .getByRole('button', {name: 'View Output'});
    await expect(viewOutputButton).toBeEnabled();

    const [outputResponse] = await Promise.all([
      this.page.waitForResponse(
        response =>
          new URL(response.url()).pathname === beamJobRunResultHandlerPath
      ),
      viewOutputButton.click(),
    ]);
    expect(outputResponse.ok()).toBe(true);
    await this.expectElementToBeVisible(beamJobRunOutputDialog);
  }

  /**
   * Checks that the open job output dialog shows the given output.
   * @param {string} expectedOutput - The text the output should contain.
   */
  async expectBeamJobRunOutputToContain(expectedOutput: string): Promise<void> {
    await this.expectTextContentToContain(beamJobRunOutput, expectedOutput);
  }

  /**
   * Copies the output in the open job output dialog with its copy button and
   * checks that the clipboard then holds the output.
   */
  async copyBeamJobRunOutput(): Promise<void> {
    await this.grantClipboardPermissions();
    const output = (
      await this.page.locator(beamJobRunOutput).textContent()
    )?.trim();
    if (!output) {
      throw new Error('The job output dialog shows no output to copy.');
    }

    await this.clickOnElementWithSelector(copyBeamJobRunOutputButton);
    if (!(await this.clipboardContains(output))) {
      throw new Error(
        `Expected the clipboard to contain "${output}", but it has ` +
          `${await this.getClipboardSummary()}.`
      );
    }
    showMessage('The job output was copied to the clipboard.');
  }

  /**
   * Closes the job output dialog.
   */
  async closeBeamJobRunOutput(): Promise<void> {
    await this.clickOnElementWithSelector(closeBeamJobRunOutputButton);
    await this.expectElementToBeVisible(beamJobRunOutputDialog, false);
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
