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

import {ElementHandle, Page} from '@playwright/test';
import {Contributor} from './contributor';
import {showMessage} from '../common/show-message';

const opportunityItemSelector = '.e2e-test-opportunity-list-item';
const opportunityItemHeadingSelector =
  '.e2e-test-opportunity-list-item-heading';
const opportunitySubHeadingSelector =
  '.e2e-test-opportunity-list-item-subheading';
const opportunityTranslateButtonSelector =
  '.e2e-test-opportunity-list-item-button';
const translateTextModalHeaderContainerSelector =
  '.e2e-test-translate-text-header-container';
const backToLessonButtonSelector = '.e2e-test-back-to-lesson-button';
const modalHeaderSelector = '.e2e-test-modal-header';
const reviewCommentInputSelector = '.e2e-test-suggestion-review-message';
const acceptTranslationButtonSelector = '.e2e-test-translation-accept-button';
const rejectTranslationButtonSelector = '.e2e-test-translation-reject-button';
const reviewContentContainerSelector = '.e2e-test-review-content-container';
const reviewModalContainerSelector = '.e2e-test-translation-review-modal';

// How long to wait when checking whether the review modal is still open after
// a suggestion has been resolved. The modal closes without a request of its
// own, so this only has to cover a render.
const reviewModalProbeTimeoutMsecs = 2000;

// The suggestion list reloads itself shortly after it first renders, which
// detaches the rows a search was holding. The search is therefore retried, and
// three attempts spaced by the delay below comfortably outlast that reload
// while still failing quickly when the row genuinely is not there.
const opportunityCardSearchAttempts = 3;
const opportunityCardSearchRetryDelayMsecs = 1000;

export class TranslationReviewer extends Contributor {
  /**
   * Clicks on the translate button in the translation modal.
   * @param {string} chapterName - The name of the chapter.
   * @param {string} storyName - The name of the story.
   */
  async clickOnTranslateButtonInTranslateTextTabInTranslationReview(
    chapterName: string,
    storyName: string
  ): Promise<void> {
    const initBackToLessonButtonVisible = await this.isElementVisible(
      backToLessonButtonSelector,
      true,
      2000
    );

    const opportunityItem = await this.getTranslationOpportunityCard(
      chapterName,
      storyName
    );
    // Click on translate button in the opportunity item.
    const translateButton = await opportunityItem.waitForSelector(
      opportunityTranslateButtonSelector
    );
    if (!translateButton) {
      throw new Error(
        `Translate button for chapter ${chapterName} and story ${storyName} not found.`
      );
    }
    await translateButton.evaluate(el => (el as HTMLElement).click());

    // Verify that the translation editor is opened.
    const backToLessonButtonVisible = await this.isElementVisible(
      backToLessonButtonSelector,
      true,
      2000
    );
    const commonModalHeaderVisible = await this.isElementVisible(
      modalHeaderSelector,
      true,
      2000
    );
    const translateTextModalHeaderVisible = await this.isElementVisible(
      translateTextModalHeaderContainerSelector,
      true,
      2000
    );
    if (
      backToLessonButtonVisible === initBackToLessonButtonVisible &&
      !commonModalHeaderVisible &&
      !translateTextModalHeaderVisible
    ) {
      throw new Error('Translate/Review button not clicked properly.');
    }
  }

  /**
   * Returns the opportunity card for the given chapter and story.
   * @param {string} heading - The name of the chapter.
   * @param {string} subheading - The subheading of the opportunity.
   * @returns {Promise<ElementHandle<Element>>} A promise that resolves to the opportunity card element.
   */
  async getTranslationOpportunityCard(
    heading: string,
    subheading: string
  ): Promise<ElementHandle<Element>> {
    let opportunityItem: ElementHandle<Element> | null = null;

    for (let attempt = 1; attempt <= opportunityCardSearchAttempts; attempt++) {
      try {
        await this.expectElementToBeVisible(opportunityItemSelector);
        const opportunityItems = await this.page.$$(opportunityItemSelector);

        for (const opportunityItemElement of opportunityItems) {
          const {headingTitle, headingText, subheadingTitle, subheadingText} =
            await opportunityItemElement.evaluate(
              (el: Element, [headingSel, subheadingSel]: [string, string]) => {
                const headingEl = el.querySelector(headingSel);
                const subheadingEl = el.querySelector(subheadingSel);
                return {
                  headingTitle: headingEl?.getAttribute('title')?.trim(),
                  headingText: headingEl?.textContent?.trim(),
                  subheadingTitle: subheadingEl?.getAttribute('title')?.trim(),
                  subheadingText: subheadingEl?.textContent?.trim(),
                };
              },
              [
                opportunityItemHeadingSelector,
                opportunitySubHeadingSelector,
              ] as [string, string]
            );

          const matchesHeading =
            headingTitle === heading || headingText === heading;
          const matchesSubheading = Boolean(
            (subheadingTitle && subheadingTitle.includes(subheading)) ||
              (subheadingText && subheadingText.includes(subheading))
          );

          if (matchesHeading && matchesSubheading) {
            opportunityItem = opportunityItemElement;
            break;
          }
        }
        if (opportunityItem) {
          break;
        }
      } catch (error) {
        // A row that the reload detached mid-search is retried rather than
        // reported, since the list is about to render the same row again.
        if (error instanceof Error && error.message.includes('detached')) {
          continue;
        }
        throw error;
      }

      await this.page.waitForTimeout(opportunityCardSearchRetryDelayMsecs);
    }

    if (!opportunityItem) {
      throw new Error(
        `Opportunity item for chapter ${heading} and story ${subheading} not found.`
      );
    }
    return opportunityItem;
  }

  /**
   * Opens the first suggestion in the list for review. The modal decides its
   * button labels, and whether it closes or walks to the next suggestion, from
   * the position of the row that was opened, so opening the first row keeps
   * that behaviour the same no matter how the list happens to be sorted.
   */
  async openFirstSuggestionForReview(): Promise<void> {
    await this.expectElementToBeVisible(opportunityItemSelector);
    const [firstSuggestion] = await this.page.$$(opportunityItemSelector);
    if (!firstSuggestion) {
      throw new Error('There are no suggestions to review.');
    }

    if (this.isViewportAtMobileWidth()) {
      // At mobile width the whole row is the button, and the click is
      // dispatched on it so the sticky navigation bar cannot intercept it.
      await firstSuggestion.evaluate(el => (el as HTMLElement).click());
    } else {
      const reviewButton = await firstSuggestion.waitForSelector(
        opportunityTranslateButtonSelector
      );
      if (!reviewButton) {
        throw new Error('The review button on the first suggestion is absent.');
      }
      await reviewButton.evaluate(el => (el as HTMLElement).click());
    }

    await this.expectModalTitleToBe('Review Translation Contributions');
  }

  /**
   * Opens the first suggestion in the list and accepts every suggestion the
   * modal then walks through. Opening the first row means the modal holds all
   * of the suggestions, so one pass resolves the whole list without reading it
   * again.
   * @param {string} expectedToastMessage - The toast each accept raises.
   * @param {number} maxSuggestions - Safety bound so a modal that stops closing fails
   *     instead of looping forever.
   */
  async acceptAllSuggestionsInReviewModal(
    expectedToastMessage: string,
    maxSuggestions: number
  ): Promise<void> {
    await this.openFirstSuggestionForReview();

    for (let accepted = 1; accepted <= maxSuggestions; accepted++) {
      const modalIsStillOpen = await this.reviewActiveSuggestion(
        'accept',
        undefined,
        expectedToastMessage
      );
      if (!modalIsStillOpen) {
        showMessage(`Accepted ${accepted} suggestions.`);
        return;
      }
    }

    throw new Error(
      `The review modal was still open after accepting ${maxSuggestions} ` +
        'suggestions.'
    );
  }

  /**
   * Submits a review on the active suggestion and waits for either the modal to
   * close or the next suggestion to finish loading.
   * @param {'accept' | 'reject'} reviewType - Whether to accept or reject.
   * @param {string} reviewMessage - Optional review comment.
   * @param {string} expectedToastMessage - Expected toast message.
   * @returns {Promise<boolean>} True if the modal remained open with a new
   *     suggestion, false if it closed.
   */
  private async reviewActiveSuggestion(
    reviewType: 'accept' | 'reject',
    reviewMessage?: string,
    expectedToastMessage?: string
  ): Promise<boolean> {
    const buttonSelector =
      reviewType === 'accept'
        ? acceptTranslationButtonSelector
        : rejectTranslationButtonSelector;
    if (reviewMessage) {
      await this.expectElementToBeVisible(reviewCommentInputSelector);
      await this.typeInInputField(reviewCommentInputSelector, reviewMessage);
    }

    await this.expectElementToBeVisible(reviewContentContainerSelector);
    const contentBeforeReview = await this.page.$eval(
      reviewContentContainerSelector,
      el => el.textContent
    );

    await this.pressReviewButton(buttonSelector);
    await this.page.mouse.move(0, 0);
    if (expectedToastMessage) {
      await this.expectToastMessage(expectedToastMessage);
    }

    const modalIsStillOpen = await this.isElementVisible(
      reviewModalContainerSelector,
      true,
      reviewModalProbeTimeoutMsecs
    );
    if (!modalIsStillOpen) {
      return false;
    }

    // The modal stays on the suggestion just reviewed until the next one has
    // loaded, and its review buttons stay disabled for that whole time, so
    // whatever follows waits for the content to change first.
    await this.page.waitForFunction(
      ([selector, previousContent]: [string, string]) => {
        const element = document.querySelector(selector);
        return element === null || element.textContent !== previousContent;
      },
      [reviewContentContainerSelector, contentBeforeReview ?? ''] as [
        string,
        string,
      ]
    );
    return true;
  }

  /**
   * Presses an accept or reject button in the review modal. The button is
   * disabled while the previous review is still resolving, so this waits for
   * it to come back, and dispatches the click on the element so that neither
   * a toast nor the navigation bar can intercept it.
   * @param {string} buttonSelector - The review button to press.
   */
  private async pressReviewButton(buttonSelector: string): Promise<void> {
    await this.page.waitForFunction((selector: string) => {
      const button = document.querySelector(
        selector
      ) as HTMLButtonElement | null;
      return button !== null && !button.disabled;
    }, buttonSelector);

    const button = await this.page.waitForSelector(buttonSelector);
    if (!button) {
      throw new Error(`The review button ${buttonSelector} was not found.`);
    }
    await button.evaluate(el => (el as HTMLElement).click());
  }
}

export const TranslationReviewerFactory = (page: Page): TranslationReviewer => {
  return new TranslationReviewer(page);
};
