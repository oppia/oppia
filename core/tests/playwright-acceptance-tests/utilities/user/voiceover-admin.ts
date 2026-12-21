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
 * @fileoverview Utility functions for voiceover admin page.
 */

import {Page} from '@playwright/test';
import {BaseUser} from '../common/playwright-utils';
import {ExplorationEditorUtils} from '../common/exploration-editor-utils';
import {showMessage} from '../common/show-message';
import testConstants from '../common/test-constants';

const voiceoverAdminURL = testConstants.URLs.VoiceoverAdmin;

const editVoiceoverArtistButton = 'span.e2e-test-edit-voice-artist-roles';
const voiceArtistUsernameInputBox = 'input#newVoiceArtistUsername';
const saveVoiceoverArtistEditButton =
  'button.e2e-test-add-voice-artist-role-button';
const allVoiceoverArtistsList = 'ul.e2e-test-voiceArtist-list';
const mobileVoiceoverArtistsHeader =
  '.e2e-test-voice-artist-collapsible-card-header';

const languageAccentOptionSelector =
  '.e2e-test-language-accent-selector-option';
const addNewLanguageAccentButtonSelector =
  '.e2e-test-add-new-language-accent-button';
const languageAccentDropdownSelector =
  '.e2e-test-language-accent-dropdown-selector';
const enableAutogenerationConfirmationButtonSelector =
  '.e2e-test-autogeneration-confirmation';
const enableAutogenerationSelectorTemplate = (languageAccentCode: string) =>
  `.e2e-test-${languageAccentCode}-supports-autogeneration-select`;
const enableAutogenerationOptionSelector =
  '.e2e-test-autogeneration-option-selector';

const voiceArtistSectionHeaderSelector = '.e2e-test-voice-artists-header';
const voiceArtistSectionBodySelector = '.e2e-test-voice-artists-content';

export class VoiceoverAdmin extends BaseUser {
  /**
   * Function to navigate to exploration settings tab.
   */
  async navigateToExplorationSettingsTab(): Promise<void> {
    await this.waitForStaticAssetsToLoad();
    const explorationEditorUtils = new ExplorationEditorUtils(this);
    await explorationEditorUtils.navigateToSettingsTab();
  }

  /**
   * Navigate to the voiceover admin page.
   */
  async navigateToVoiceoverAdminPage(): Promise<void> {
    await this.goto(voiceoverAdminURL);
  }

  /**
   * Asserts that a voiceover artist does not exist in the list.
   * @param artistUsername - The username of the voiceover artist to check for.
   */
  async expectVoiceoverArtistsListDoesNotContain(
    artistUsername: string
  ): Promise<void> {
    // Expand the section if it is not expanded in mobile view.
    if (
      this.isViewportAtMobileWidth() &&
      (await this.isElementVisible(mobileVoiceoverArtistsHeader))
    ) {
      await this.clickOnElementWithSelector(mobileVoiceoverArtistsHeader);
    }

    await this.page.waitForFunction(
      ({
        selector,
        artistUsername,
      }: {
        selector: string;
        artistUsername: string;
      }) => {
        let elements = document.querySelectorAll(selector);
        if (!elements || elements.length === 0) {
          return true;
        }

        for (const element of Array.from(elements)) {
          const elementText = element.textContent?.trim();
          if (elementText === artistUsername) {
            return false;
          }
        }
        return true;
      },
      {selector: '.e2e-test-voiceArtist-role-names', artistUsername}
    );
  }

  /**
   * Add voiceover artists to an exploration and verify that they are listed.
   * @param voiceArtists - The username list of the voiceover artists to add.
   */
  async addVoiceoverArtistsToExploration(
    voiceArtists: string[]
  ): Promise<void> {
    for (const voiceArtist of voiceArtists) {
      await this.submitVoiceoverArtistUsername(voiceArtist);
      // Verify that the artist is actually listed, so that a silently failed
      // addition is reported as a test failure rather than a pass.
      await this.expectElementToBeVisible(
        `div.e2e-test-voice-artist-${voiceArtist}`
      );
      showMessage(`${voiceArtist} has been added as a voice artist.`);
    }
  }

  /**
   * Submit a username in the voiceover artist form without verifying that the
   * artist was added. This is for submissions that are expected to fail, such
   * as an invalid username, where the caller asserts the resulting error.
   * @param voiceArtist - The username to submit.
   */
  async submitVoiceoverArtistUsername(voiceArtist: string): Promise<void> {
    if (!(await this.isElementVisible(voiceArtistSectionBodySelector))) {
      await this.clickOnElementWithSelector(voiceArtistSectionHeaderSelector);
      await this.expectElementToBeVisible(voiceArtistSectionBodySelector);
    }
    await this.expectElementToBeVisible(editVoiceoverArtistButton);
    await this.clickOnElementWithSelector(editVoiceoverArtistButton);
    await this.clickOnElementWithSelector(voiceArtistUsernameInputBox);
    await this.expectElementToBeVisible(voiceArtistUsernameInputBox);
    await this.clearAllTextFrom(voiceArtistUsernameInputBox);
    await this.typeInInputField(voiceArtistUsernameInputBox, voiceArtist);
    await this.clickOnElementWithSelector(saveVoiceoverArtistEditButton);
  }

  /**
   * Function to remove voiceover artist from an exploration.
   * @param voiceArtistUsername - The username of the voiceover artist to remove.
   */
  async removeVoiceoverArtist(voiceArtistUsername: string): Promise<void> {
    const removeVoiceoverArtistBtnSelector =
      '.e2e-test-remove-voice-artist-button';
    await this.expectElementToBeVisible(editVoiceoverArtistButton);
    await this.clickOnElementWithSelector(editVoiceoverArtistButton);

    const selector = `div.e2e-test-voice-artist-${voiceArtistUsername}`;
    await this.expectElementToBeVisible(selector);

    const removeBtn = await this.expectElementToBeVisible(
      `${selector} ${removeVoiceoverArtistBtnSelector}`,
      true
    );
    if (!removeBtn) {
      throw new Error('Remove button not found.');
    }
    await removeBtn.click();
    await this.clickButtonInModal('Are you sure?', 'confirm');
  }

  /**
   * Function to expect voiceover artists list to contain.
   * @param artistUsername - artist username.
   */
  async expectVoiceoverArtistsListContains(
    artistUsername: string
  ): Promise<void> {
    await this.expectElementToBeVisible('.e2e-test-voiceArtist-role-names');
    const allVoiceoverArtists = await this.getAllVoiceoverArtists();
    if (!allVoiceoverArtists.includes(artistUsername)) {
      throw new Error(
        `Expected ${artistUsername} to be a voiceover artist. Current voice artists for this exploration are: ${allVoiceoverArtists}`
      );
    }
    showMessage(
      `${artistUsername} added as voiceover artist! Current voice artists for this exploration are: ${allVoiceoverArtists}`
    );
  }

  /**
   * Checks if the voice artist list is empty.
   */
  async expectVoiceoverArtistsListToBeEmpty(): Promise<void> {
    await this.expectElementToBeVisible(
      '.e2e-test-no-voice-artists-message',
      true
    );
    showMessage('No voiceover artists are added to the exploration!');
  }

  /**
   * Function to get all voiceover artists.
   * @returns {Promise<string[]>} - list of voiceover artists.
   */
  async getAllVoiceoverArtists(): Promise<string[]> {
    await this.expectElementToBeAttachedInDOM(allVoiceoverArtistsList);
    const voiceoverArtists = await this.page.$$eval(
      '.e2e-test-voiceArtist-role-names',
      (elements: Element[]) =>
        elements.map((el: Element) => (el as HTMLElement).innerText.trim())
    );
    return voiceoverArtists;
  }

  /**
   * Function to verify voiceover artist is still omitted.
   * @param artistUsername - artist username.
   */
  async verifyVoiceoverArtistStillOmitted(
    artistUsername: string
  ): Promise<void> {
    const allVoiceoverArtists = await this.getAllVoiceoverArtists();
    if (allVoiceoverArtists.includes(artistUsername)) {
      throw new Error(
        `Error: User '${artistUsername}' is unexpectedly listed as a voiceover artist for this exploration.`
      );
    } else {
      showMessage(
        `Confirmed: Voiceover artist '${artistUsername}' is still not listed.`
      );
    }
  }

  /**
   * Function to register supported language and accent combinations for Oppia voiceovers.
   * @param {string} languageAccentDescription - The language-accent to add.
   */
  async addSupportedLanguageAccentPair(
    languageAccentDescription: string
  ): Promise<void> {
    await this.navigateToVoiceoverAdminPage();
    await this.waitForPageToFullyLoad();

    await this.expectElementToBeVisible(addNewLanguageAccentButtonSelector);
    await this.clickOnElementWithSelector(addNewLanguageAccentButtonSelector);

    await this.expectElementToBeVisible(languageAccentDropdownSelector);
    await this.clickOnElementWithSelector(languageAccentDropdownSelector);

    await this.clickOnElementWithSelectorAndText(
      languageAccentOptionSelector,
      languageAccentDescription
    );
    await this.expectElementToBeVisible(addNewLanguageAccentButtonSelector);
  }

  /**
   * Grant a user voiceover-submitter access to an exploration.
   * @param {string} explorationId - The exploration ID.
   * @param {string} voiceArtistUsername - The username to grant access to.
   */
  async addVoiceoverArtistToExplorationWithID(
    explorationId: string,
    voiceArtistUsername: string
  ): Promise<void> {
    await this.goto(`${testConstants.URLs.BaseURL}/create/${explorationId}#/`);
    await new ExplorationEditorUtils(this).dismissWelcomeModal(false);
    await this.navigateToExplorationSettingsTab();
    await this.addVoiceoverArtistsToExploration([voiceArtistUsername]);
  }

  /**
   * Function to enable autogeneration of voiceovers for a supported
   * language-accent pair.
   * @param {string} languageAccentCode - The language-accent code to enable
   *     autogeneration for.
   */
  async enableAutogenerationForLanguageAccentPair(
    languageAccentCode: string
  ): Promise<void> {
    const enableAutogenerationSelector =
      enableAutogenerationSelectorTemplate(languageAccentCode);
    await this.expectElementToBeVisible(enableAutogenerationSelector);
    await this.clickOnElementWithSelector(enableAutogenerationSelector);

    await this.clickOnElementWithSelectorAndText(
      enableAutogenerationOptionSelector,
      'Yes'
    );

    await this.expectElementToBeVisible(
      enableAutogenerationConfirmationButtonSelector
    );
    await this.clickOnElementWithSelector(
      enableAutogenerationConfirmationButtonSelector
    );
    await this.expectElementToBeVisible(
      enableAutogenerationConfirmationButtonSelector,
      false
    );

    showMessage(
      `Autogeneration enabled for language-accent pair: ${languageAccentCode}`
    );
  }
}

export let VoiceoverAdminFactory = (page: Page): VoiceoverAdmin => {
  return new VoiceoverAdmin(page);
};
