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
 * @fileoverview Utility class for translation reviewer.
 */

import {expect, Locator, Page} from '@playwright/test';
import {BaseUser} from '../common/playwright-utils';

const opportunityItemSelector = '.e2e-test-opportunity-list-item';
const opportunityItemHeadingSelector =
  '.e2e-test-opportunity-list-item-heading';
const opportunitySubHeadingSelector =
  '.e2e-test-opportunity-list-item-subheading';
const opportunityTranslateButtonSelector =
  '.e2e-test-opportunity-list-item-button';
const backToLessonButtonSelector = '.e2e-test-back-to-lesson-button';
const reviewCommentInputSelector = '.e2e-test-suggestion-review-message';
const acceptTranslationButtonSelector = '.e2e-test-translation-accept-button';
const rejectTranslationButtonSelector = '.e2e-test-translation-reject-button';
const reviewContentContainerSelector = '.e2e-test-review-content-container';
const reviewModalContainerSelector = '.e2e-test-translation-review-modal';

export class TranslationReviewer extends BaseUser {
  /**
   * Returns the opportunity card matching the heading and subheading.
   */
  private async getTranslationOpportunityCard(
    heading: string,
    subheading: string
  ): Promise<Locator> {
    const escapeRegex = (text: string): string =>
      text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    const headingLocator = this.page
      .locator(opportunityItemHeadingSelector)
      .filter({
        hasText: new RegExp(`^\\s*${escapeRegex(heading)}\\s*$`),
      })
      .or(
        this.page.locator(
          `${opportunityItemHeadingSelector}[title=${JSON.stringify(heading)}]`
        )
      );

    const subheadingLocator = this.page
      .locator(opportunitySubHeadingSelector)
      .filter({hasText: new RegExp(escapeRegex(subheading))})
      .or(
        this.page.locator(
          `${opportunitySubHeadingSelector}[title*=${JSON.stringify(subheading)}]`
        )
      );

    const opportunity = this.page
      .locator(opportunityItemSelector)
      .filter({has: headingLocator})
      .filter({has: subheadingLocator});

    await expect(opportunity).toHaveCount(1, {
      timeout: 30000,
    });

    await expect(opportunity).toBeVisible();

    return opportunity;
  }

  /**
   * Opens the translation review opportunities for a lesson.
   */
  async clickOnTranslateButtonInTranslateTextTabInTranslationReview(
    chapterName: string,
    storyName: string
  ): Promise<void> {
    const opportunity = await this.getTranslationOpportunityCard(
      chapterName,
      storyName
    );

    const button = opportunity.locator(opportunityTranslateButtonSelector);

    await expect(button).toBeVisible();
    await expect(button).toBeEnabled();
    await button.dispatchEvent('click');

    await expect(this.page.locator(backToLessonButtonSelector)).toBeVisible();
  }

  /**
   * Opens a submitted translation for review.
   */
  async startTranslationReview(
    chapterName: string,
    subheading: string
  ): Promise<void> {
    const opportunity = await this.getTranslationOpportunityCard(
      chapterName,
      subheading
    );

    if (this.isViewportAtMobileWidth()) {
      await opportunity.dispatchEvent('click');
    } else {
      const button = opportunity.locator(opportunityTranslateButtonSelector);

      await expect(button).toBeVisible();
      await expect(button).toBeEnabled();
      await button.dispatchEvent('click');
    }

    const modal = this.page.locator(reviewModalContainerSelector);

    await expect(modal).toBeVisible();
    await expect(
      modal.getByText('Review Translation Contributions', {
        exact: true,
      })
    ).toBeVisible();
  }

  /**
   * Accepts or rejects the current translation suggestion.
   */
  async submitTranslationReview(
    reviewType: 'accept' | 'reject',
    reviewMessage?: string
  ): Promise<void> {
    const buttonSelector =
      reviewType === 'accept'
        ? acceptTranslationButtonSelector
        : rejectTranslationButtonSelector;

    if (reviewMessage) {
      await this.page.locator(reviewCommentInputSelector).fill(reviewMessage);
    }

    const content = this.page.locator(reviewContentContainerSelector);

    const modal = this.page.locator(reviewModalContainerSelector);

    await expect(content).toBeVisible();

    const previousContent = await content.textContent();

    const button = this.page.locator(buttonSelector);

    await expect(button).toBeVisible();
    await expect(button).toBeEnabled();
    await button.dispatchEvent('click');

    // Wait until the modal closes or the next suggestion loads.
    await expect
      .poll(
        async () => {
          if (!(await modal.isVisible())) {
            return true;
          }

          const currentContent = await content
            .and(this.page.locator(':visible'))
            .allTextContents();

          const enabledButton = button.and(
            this.page.getByRole('button', {disabled: false})
          );

          return (
            currentContent.length === 1 &&
            currentContent[0] !== previousContent &&
            (await enabledButton.count()) === 1
          );
        },
        {timeout: 30000}
      )
      .toBe(true);
  }
}

export const TranslationReviewerFactory = (page: Page): TranslationReviewer =>
  new TranslationReviewer(page);
