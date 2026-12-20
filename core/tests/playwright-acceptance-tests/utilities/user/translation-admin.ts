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
 * @fileoverview Translation admin role utility file.
 */

import {Page} from '@playwright/test';
import {BaseUser} from '../common/playwright-utils';
import testConstants from '../common/test-constants';
import {showMessage} from '../common/show-message';

const contributorDashboardAdminUrl =
  testConstants.URLs.ContributorDashboardAdmin;

const translationRightValue = 'translation';
const statusMessageSelector = '.e2e-test-status-message';

// "Add Contribution Rights" form elements.
const addContributorUsernameInput = 'input#add-contribution-rights-user-input';
const addContributionRightsCategorySelect =
  'select#add-contribution-rights-category-select';
const addContributionRightsLanguageDropdown =
  'select#add-contribution-rights-language-select';
const addContributionRightsSubmitButton =
  'button#add-contribution-rights-submit-button';

export class TranslationAdmin extends BaseUser {
  /**
   * Navigates to the contributor dashboard admin page as a translation admin.
   */
  async navigateToContributorDashboardAdminPageAsTranslationAdmin(): Promise<void> {
    await this.goto(contributorDashboardAdminUrl);
  }

  /**
   * Adds translation review rights for the given language to a user.
   * @param {string} username - The username of the user.
   * @param {string} languageCode - The language code of the language.
   */
  async addTranslationLanguageReviewRights(
    username: string,
    languageCode: string
  ): Promise<void> {
    await this.expectElementToBeVisible(addContributorUsernameInput);
    await this.typeInInputField(addContributorUsernameInput, username);
    await this.select(
      addContributionRightsCategorySelect,
      translationRightValue
    );
    await this.select(addContributionRightsLanguageDropdown, languageCode);
    await this.clickOnElementWithSelector(addContributionRightsSubmitButton);

    await this.waitForNetworkIdle();
    // Wait for the form to reset and report success before adding another language.
    await this.expectElementToBeClickable(
      addContributionRightsSubmitButton,
      false
    );
    await this.expectTextContentToBe(statusMessageSelector, 'Success.');
    showMessage(
      `Added translation review rights for ${languageCode} to ${username}.`
    );
  }
}

export const TranslationAdminFactory = (page: Page): TranslationAdmin => {
  return new TranslationAdmin(page);
};
