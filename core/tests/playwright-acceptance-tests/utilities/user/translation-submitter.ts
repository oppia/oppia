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

import {Page, expect} from '@playwright/test';
import {Contributor} from './contributor';
import testConstants from '../common/test-constants';

const sourceSelector = '.oppia-text-to-translate-container';
const instructionSelector = '.oppia-translatable-text-section strong';
const skipSelector = '.e2e-test-skip-translation-button';
const modalSelector = '.e2e-test-translate-text-header-container';

export class TranslationSubmitter extends Contributor {
  /**
   * Opens the translation tab and selects its language, topic and entity type.
   */
  async navigateToTranslateTextTab(
    language: string,
    topicName: string,
    contentType: 'Lessons' | 'Skills'
  ): Promise<void> {
    // Keep the pointer clear of navigation menus when the page changes.
    await this.page.mouse.move(0, 0);
    if (!this.page.url().includes('/contributor-dashboard')) {
      await this.goto(testConstants.URLs.ContributorDashboard);
    }
    await this.switchToTabInContributionDashboard('Translate Text');
    await this.selectLanguageFilter(language);
    await this.filterContentByTopic(topicName);
    await this.selectContentTypeFilter(contentType);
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
    await expect(this.page.locator(modalSelector)).toBeVisible();
  }

  /**
   * Finds a content type without depending on the order of translation items.
   */
  async skipToTranslationItemOfContentType(contentType: string): Promise<void> {
    const source = this.page.locator(sourceSelector);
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
        !(await this.page.locator(skipSelector).isVisible())
      ) {
        break;
      }
      const previousSource = await source.textContent();
      await this.page.locator(skipSelector).click();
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
    const source = this.page.locator(sourceSelector);
    const previousSource = await source.textContent();
    const moreItemsRemain = await this.page.locator(skipSelector).isVisible();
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
      await expect(this.page.locator(modalSelector)).toBeHidden();
    }
    return moreItemsRemain;
  }

  /**
   * Closes the translation editor after submitting an item.
   */
  async closeTranslateTextModal(): Promise<void> {
    await this.page.locator('.e2e-test-close-modal-button').click();
    await expect(this.page.locator(modalSelector)).toBeHidden();
  }
}

export const TranslationSubmitterFactory = (
  page: Page
): TranslationSubmitter => {
  return new TranslationSubmitter(page);
};
