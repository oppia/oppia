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
 * @fileoverview Translation coordinator role utility file.
 */

import {Page} from '@playwright/test';
import {ContributorAdmin} from './contributor-admin';

const languageSelectorModalSelector = '.e2e-test-language-selector-modal-body';
const addLanguageButtonSelector = '.e2e-test-language-selector-add-button';
const selectedLanguageContainerSelector =
  '.e2e-test-selected-language-container';
const selectedLanguageSelector = '.e2e-test-selected-language';
const closeButtonSelector = '.e2e-test-close-button';

const languageSelectorInAdminPageSelector = '.e2e-test-language-selector';
const languageOptionInAdminPageSelector = '.e2e-test-language-selector-option';
const languageSelectorSelectedInAdminPageSelector =
  '.e2e-test-language-selector-selected';

export class TranslationCoordinator extends ContributorAdmin {
  /**
   * Adds a language to the language selector modal.
   * @param {string} languageCode - The language code to add.
   * @param {string} language - The language to add. Used to check if the
   *     language is added correctly.
   */
  async addLanguageInLanguageSelectorModal(
    languageCode: string,
    language: string
  ): Promise<void> {
    await this.expectElementToBeVisible(languageSelectorModalSelector);

    await this.select(`${languageSelectorModalSelector} select`, languageCode);

    await this.expectElementToBeVisible(addLanguageButtonSelector);
    await this.clickOnElementWithSelector(addLanguageButtonSelector);

    await this.expectLanguageModalToContainLanguage(language);
  }

  /**
   * Checks if the language selector modal contains the given language.
   * @param {string} language - The language to check for.
   * @param {boolean} visible - Whether the language is expected to be visible.
   */
  async expectLanguageModalToContainLanguage(
    language: string,
    visible: boolean = true
  ): Promise<void> {
    await this.expectElementToBeVisible(languageSelectorModalSelector);
    await this.page.waitForFunction(
      ({
        selector,
        language,
        visible,
      }: {
        selector: string;
        language: string;
        visible: boolean;
      }) => {
        const elements = document.querySelectorAll(selector);
        for (const element of Array.from(elements)) {
          const elementText = element.textContent?.trim();
          if (elementText === language) {
            return visible === true;
          }
        }
        return visible === false;
      },
      {selector: selectedLanguageSelector, language, visible}
    );
  }

  /**
   * Closes the language selector modal.
   */
  async closeLanguageSelectorModal(): Promise<void> {
    await this.expectElementToBeVisible(closeButtonSelector);
    await this.clickOnElementWithSelector(closeButtonSelector);
    await this.expectElementToBeVisible(languageSelectorModalSelector, false);
  }

  /**
   * Selects a language in the contributor admin page.
   *
   * Must be called while on the contributor admin dashboard page with the
   * language dropdown available. `language` must exactly match (after
   * trimming) the text of one of the dropdown options. Throws an error
   * listing the available options if no match is found.
   * @param {string} language - The language to select.
   */
  async selectLanguageInAdminPage(language: string): Promise<void> {
    await this.expectElementToBeVisible(languageSelectorInAdminPageSelector);
    await this.clickOnElementWithSelector(languageSelectorInAdminPageSelector);

    await this.expectElementToBeVisible(languageOptionInAdminPageSelector);
    const languageOptions = this.page.locator(
      languageOptionInAdminPageSelector
    );
    const optionCount = await languageOptions.count();
    const languageOptionTexts: (string | null)[] = [];
    let languageOptionFound = false;
    for (let i = 0; i < optionCount; i++) {
      const optionText = await languageOptions.nth(i).textContent();
      languageOptionTexts.push(optionText);
      if (optionText?.trim() === language) {
        await languageOptions.nth(i).click();
        languageOptionFound = true;
        break;
      }
    }

    if (!languageOptionFound) {
      throw new Error(
        `Language ${language} not found.\n` +
          `Found languages: ${languageOptionTexts.join(', ')}`
      );
    }

    const expectedLanguage = this.isViewportAtMobileWidth()
      ? language
      : `Language: ${language}`;
    await this.expectTextContentToBe(
      languageSelectorSelectedInAdminPageSelector,
      expectedLanguage
    );
  }

  /**
   * Removes a language from the language selector modal.
   * @param {string} language - The language to remove.
   */
  async removeLanguageFromLanguageSelectorModal(
    language: string
  ): Promise<void> {
    await this.expectElementToBeVisible(selectedLanguageContainerSelector);

    const languageContainers = this.page.locator(
      selectedLanguageContainerSelector
    );
    const containerCount = await languageContainers.count();
    for (let i = 0; i < containerCount; i++) {
      const container = languageContainers.nth(i);
      const containerText = await container.textContent();
      if (containerText?.includes(language)) {
        await container.locator('button').click();
        await this.expectLanguageModalToContainLanguage(language, false);
        return;
      }
    }

    throw new Error(`Language ${language} not found.`);
  }
}

export const TranslationCoordinatorFactory = (
  page: Page
): TranslationCoordinator => {
  return new TranslationCoordinator(page);
};
