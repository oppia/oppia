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

import {expect, Page} from '@playwright/test';
import {BaseUser} from '../common/playwright-utils';

const translationRightValue = 'translation';

const addContributorUsernameInput = 'input#add-contribution-rights-user-input';
const addContributionRightsCategorySelect =
  'select#add-contribution-rights-category-select';
const addContributionRightsLanguageDropdown =
  'select#add-contribution-rights-language-select';
const addContributionRightsSubmitButton =
  'button#add-contribution-rights-submit-button';

export class TranslationAdmin extends BaseUser {
  /**
   * Grants translation review rights to a user.
   * @param username - The username of the user.
   * @param languageCode - The language code of the language.
   */
  async addTranslationLanguageReviewRights(
    username: string,
    languageCode: string
  ): Promise<void> {
    await this.page
      .locator(addContributorUsernameInput)
      .fill(username, {timeout: 15000});

    await this.page
      .locator(addContributionRightsCategorySelect)
      .selectOption(translationRightValue);

    await this.page
      .locator(addContributionRightsLanguageDropdown)
      .selectOption(languageCode);

    await this.page.locator(addContributionRightsSubmitButton).click();

    await expect(this.page.locator('.e2e-test-status-message')).toContainText(
      'Success.',
      {timeout: 30000}
    );
  }
}

export const TranslationAdminFactory = (page: Page): TranslationAdmin =>
  new TranslationAdmin(page);
