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
 * @fileoverview Utilities for assigning translation review rights.
 */

import {Page, expect} from '@playwright/test';
import {BaseUser} from '../common/playwright-utils';
import testConstants from '../common/test-constants';

export class TranslationAdmin extends BaseUser {
  /**
   * Grants a user permission to review translations in a language.
   * @param username - The reviewer username.
   * @param languageCode - The language code to grant.
   */
  async addTranslationLanguageReviewRights(
    username: string,
    languageCode: string
  ): Promise<void> {
    await this.goto(testConstants.URLs.ContributorDashboardAdmin);
    await this.typeInInputField(
      '#add-contribution-rights-user-input',
      username
    );
    await this.select(
      '#add-contribution-rights-category-select',
      'translation'
    );
    await this.select('#add-contribution-rights-language-select', languageCode);
    await this.clickOnElementWithSelector(
      '#add-contribution-rights-submit-button'
    );
    await expect(this.page.locator('.e2e-test-status-message')).toHaveText(
      'Success.'
    );
  }
}

export const TranslationAdminFactory = (page: Page): TranslationAdmin => {
  return new TranslationAdmin(page);
};
