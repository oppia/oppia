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
 * @fileoverview Helpers for submitting translations from the contributor dashboard.
 */

import {expect, Page} from '@playwright/test';
import {BaseUser} from '../common/playwright-utils';
import {
  getTranslationOpportunityCard,
  opportunityTranslateButtonSelector,
} from './contributor';

const instructionSelector = '.oppia-translatable-text-section strong';

const translateTextModalHeaderContainerSelector =
  '.e2e-test-translate-text-header-container';

const textToTranslateContainerSelector = '.oppia-text-to-translate-container';

const skipTranslationButtonSelector = '.e2e-test-skip-translation-button';

const toastMessageSelector = '.e2e-test-toast-message';
const translationSubmittedToastMessage = 'Submitted translation for review.';

const translateButtonClickAttempts = 3;
const translateModalTimeoutMsecs = 10000;

export class TranslationSubmitter extends BaseUser {
  /** Verifies the V2 submission confirmation toast. */
  async expectTranslationSubmittedToast(): Promise<void> {
    const submittedToast = this.page
      .locator(toastMessageSelector)
      .filter({hasText: translationSubmittedToastMessage})
      .last();
    await expect(submittedToast).toBeVisible();
  }

  /**
   * Clicks the translate button for the specified chapter and story.
   *
   * The opportunity list can re-render after filtering, so the opportunity
   * and translate button are located again on each attempt.
   *
   * @param chapterName - The name of the chapter.
   * @param storyName - The name of the story.
   */
  async clickOnTranslateButtonInTranslateTextTab(
    chapterName: string,
    storyName: string
  ): Promise<void> {
    for (let attempt = 1; attempt <= translateButtonClickAttempts; attempt++) {
      const opportunityItem = await getTranslationOpportunityCard(
        this.page,
        chapterName,
        storyName
      );

      const translateButton = opportunityItem
        .locator(opportunityTranslateButtonSelector)
        .first();

      await translateButton.waitFor({state: 'visible'});
      await translateButton.scrollIntoViewIfNeeded();
      await translateButton.click();

      try {
        await this.page
          .locator(translateTextModalHeaderContainerSelector)
          .waitFor({
            state: 'visible',
            timeout: translateModalTimeoutMsecs,
          });

        return;
      } catch (error) {
        if (attempt === translateButtonClickAttempts) {
          throw error;
        }
      }
    }
  }

  /**
   * Skips the current translation and loads the next translation.
   */
  async clickOnSkipTranslationButton(): Promise<void> {
    const textToTranslate = this.page.locator(textToTranslateContainerSelector);

    await textToTranslate.waitFor({state: 'visible'});

    const previousContent = await textToTranslate.textContent();

    const skipButton = this.page.locator(skipTranslationButtonSelector);

    await skipButton.waitFor({state: 'visible'});
    await skipButton.click();

    await expect(textToTranslate).not.toHaveText(previousContent ?? '');
  }

  /**
   * Opens the translation editor for an opportunity.
   */
  async openTranslationOpportunity(
    heading: string,
    subheading: string
  ): Promise<void> {
    await this.waitForNetworkIdle();
    await this.page.mouse.move(0, 0);
    const opportunity = this.page
      .locator('.e2e-test-opportunity-list-item')
      .filter({
        has: this.page.locator('.e2e-test-opportunity-list-item-heading', {
          hasText: heading,
        }),
      })
      .filter({
        has: this.page.locator('.e2e-test-opportunity-list-item-subheading', {
          hasText: subheading,
        }),
      });
    await opportunity.locator('.e2e-test-opportunity-list-item-button').click();
    await expect(
      this.page.locator(translateTextModalHeaderContainerSelector)
    ).toBeVisible();
  }

  /**
   * Finds a content type without depending on the order of translation items.
   */
  async skipToTranslationItemOfContentType(contentType: string): Promise<void> {
    const source = this.page.locator(textToTranslateContainerSelector);
    const instruction = this.page.locator(instructionSelector);
    const instructionsSeen: string[] = [];
    for (let skips = 0; skips <= 15; skips++) {
      await expect(source).toBeVisible();
      await expect(instruction).toBeVisible();
      const text = (await instruction.innerText()).trim();
      if (text.startsWith(`Please translate the given ${contentType} `)) {
        return;
      }
      instructionsSeen.push(text);
      if (
        skips === 15 ||
        !(await this.page.locator(skipTranslationButtonSelector).isVisible())
      ) {
        break;
      }
      const previousSource = await source.textContent();
      await this.page.locator(skipTranslationButtonSelector).click();
      await expect(source).toBeVisible();
      await expect(source).not.toHaveText(previousSource ?? '');
    }
    throw new Error(
      `Could not find ${contentType}. Items seen: ${instructionsSeen.join(' | ')}.`
    );
  }

  /**
   * Submits the current item and waits for the next item or the modal to close.
   * Returns whether another item is available.
   */
  async submitCurrentTranslation(
    text: string,
    html: boolean = false
  ): Promise<boolean> {
    const source = this.page.locator(textToTranslateContainerSelector);
    const previousSource = await source.textContent();
    const moreItemsRemain = await this.page
      .locator(skipTranslationButtonSelector)
      .isVisible();
    if (html) {
      await this.page.locator('.e2e-test-rte').fill(text);
      await this.page.keyboard.press('Enter');
    } else {
      await this.page.locator('.e2e-test-text-input').fill(text);
    }
    await this.page.locator('.e2e-test-save-button').click();
    // A hovered toast stays visible and prevents the next modal interaction.
    await this.page.mouse.move(0, 0);
    await this.expectToastMessage('Submitted translation for review.');
    if (moreItemsRemain) {
      await expect(source).toBeVisible();
      await expect(source).not.toHaveText(previousSource ?? '');
    } else {
      await expect(
        this.page.locator(translateTextModalHeaderContainerSelector)
      ).toBeHidden();
    }
    return moreItemsRemain;
  }

  /**
   * Closes the translation editor after submitting an item.
   */
  async closeTranslateTextModal(): Promise<void> {
    await this.page.locator('.e2e-test-close-modal-button').click();
    await expect(
      this.page.locator(translateTextModalHeaderContainerSelector)
    ).toBeHidden();
  }
}

export const TranslationSubmitterFactory = (
  page: Page
): TranslationSubmitter => {
  return new TranslationSubmitter(page);
};
