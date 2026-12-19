// Copyright 2025 The Oppia Authors. All Rights Reserved.
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS-IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

/**
 * @fileoverview Utility class for translation submitter.
 */

import {expect, Page} from '@playwright/test';
import {Contributor} from './contributor';

const opportunityItemSelector = '.e2e-test-opportunity-list-item';
const opportunityItemHeadingSelector =
  '.e2e-test-opportunity-list-item-heading';
const opportunitySubHeadingSelector =
  '.e2e-test-opportunity-list-item-subheading';
const opportunityTranslateButtonSelector =
  '.e2e-test-opportunity-list-item-button';
const translateTextModalHeaderContainerSelector =
  '.e2e-test-translate-text-header-container';
const textToTranslateContainerSelector = '.oppia-text-to-translate-container';
const skipTranslationButtonSelector = '.e2e-test-skip-translation-button';
const rteEditorBodySelector = '.e2e-test-rte';

export class TranslationSubmitter extends Contributor {
  /**
   * Opens a translation opportunity for the given chapter and story.
   */
  async clickOnTranslateButtonInTranslateTextTab(
    chapterName: string,
    storyName: string
  ): Promise<void> {
    const escapeRegex = (text: string): string =>
      text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    const heading = this.page
      .locator(opportunityItemHeadingSelector)
      .filter({
        hasText: new RegExp(`^\\s*${escapeRegex(chapterName)}\\s*$`),
      })
      .or(
        this.page.locator(
          `${opportunityItemHeadingSelector}[title=${JSON.stringify(chapterName)}]`
        )
      );

    const subheading = this.page
      .locator(opportunitySubHeadingSelector)
      .filter({hasText: new RegExp(escapeRegex(storyName))})
      .or(
        this.page.locator(
          `${opportunitySubHeadingSelector}[title*=${JSON.stringify(storyName)}]`
        )
      );

    const opportunity = this.page
      .locator(opportunityItemSelector)
      .filter({has: heading})
      .filter({has: subheading});

    const modal = this.page.locator(translateTextModalHeaderContainerSelector);

    for (let attempt = 1; attempt <= 3; attempt++) {
      if (await modal.isVisible()) {
        return;
      }

      await this.page.mouse.move(0, 0);

      await expect(opportunity).toHaveCount(1, {
        timeout: 30000,
      });

      const button = opportunity.locator(opportunityTranslateButtonSelector);

      await expect(button).toBeVisible();
      await button.evaluate(el => el.scrollIntoView({block: 'end'}));
      await button.click();

      try {
        await expect(modal).toBeVisible({timeout: 10000});
        return;
      } catch (error) {
        if (attempt === 3) {
          throw error;
        }
      }
    }
  }

  /**
   * Enters text into the rich text editor.
   */
  async typeTextForRTE(text: string): Promise<void> {
    const editor = this.page.locator(rteEditorBodySelector);

    await expect(editor).toBeVisible();

    const isFocused = await editor.evaluate(el =>
      el.contains(document.activeElement)
    );

    if (!isFocused) {
      await editor.click();
    }

    await this.page.keyboard.insertText(text);
    await this.page.keyboard.press('Enter');

    await expect(editor).toContainText(text);
  }

  /**
   * Skips the current translation and waits for the next item.
   */
  async clickOnSkipTranslationButton(): Promise<void> {
    const source = this.page.locator(textToTranslateContainerSelector);

    await expect(source).toBeVisible();

    const previousContent = await source.textContent();

    const skipButton = this.page.locator(skipTranslationButtonSelector);

    await expect(skipButton).toBeVisible();
    await skipButton.click();

    await this.page.waitForFunction(
      ({selector, previousContent}) => {
        const element = document.querySelector(selector);
        return element !== null && element.textContent !== previousContent;
      },
      {
        selector: textToTranslateContainerSelector,
        previousContent,
      }
    );

    await expect(source).toBeVisible();
  }
}

export const TranslationSubmitterFactory = (page: Page): TranslationSubmitter =>
  new TranslationSubmitter(page);
