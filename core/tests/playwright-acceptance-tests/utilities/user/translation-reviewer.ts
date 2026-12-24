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
 * @fileoverview Utility class for translation reviewers.
 */

import {expect, Page} from '@playwright/test';
import {BaseUser} from '../common/playwright-utils';
import {showMessage} from '../common/show-message';
import {
  Contributor,
  getTranslationOpportunityCard,
  opportunityItemSelector,
  opportunityTranslateButtonSelector,
} from './contributor';

const translateTextModalHeaderContainerSelector =
  '.e2e-test-translate-text-header-container';
const backToLessonButtonSelector = '.e2e-test-back-to-lesson-button';
const modalHeaderSelector = '.e2e-test-modal-header';
const reviewCommentInputSelector = '.e2e-test-suggestion-review-message';
const acceptTranslationButtonSelector = '.e2e-test-translation-accept-button';
const rejectTranslationButtonSelector = '.e2e-test-translation-reject-button';
const reviewContentContainerSelector = '.e2e-test-review-content-container';
const pinIconSelector = '.e2e-test-pin-icon';
const translatedContentSelector = '.e2e-test-translated-content';
const reviewModalSelector = '.e2e-test-translation-review-modal';
const updateTranslationButtonSelector = '.e2e-test-update-translation-button';

// How long to wait when checking whether the review modal is still open after
// a suggestion has been resolved. The modal closes without a request of its
// own, so this only has to cover a render.
const reviewModalProbeTimeoutMsecs = 2000;

export class TranslationReviewer extends BaseUser {
  /** Verifies that the pin icon is visible in the review dashboard. */
  async expectPinIconToBeVisible(): Promise<void> {
    await expect(this.page.locator(pinIconSelector)).toBeVisible();
  }

  /**
   * Clicks on the translate button of the given chapter in the translation
   * review interface.
   *
   * @param chapterName - The name of the chapter.
   * @param storyName - The name of the story.
   */
  async clickOnTranslateButtonInTranslateTextTabInTranslationReview(
    chapterName: string,
    storyName: string
  ): Promise<void> {
    const initBackToLessonButtonVisible = await this.isElementVisible(
      backToLessonButtonSelector
    );

    const opportunityItem = await getTranslationOpportunityCard(
      this.page,
      chapterName,
      storyName
    );
    // Click on translate button in the opportunity item.
    const translateButton = opportunityItem.locator(
      opportunityTranslateButtonSelector
    );
    await translateButton.waitFor({state: 'visible'});
    await translateButton.click();

    // Verify that the translation editor is opened.
    await this.page.waitForFunction(
      ({
        backToLessonSelector,
        modalHeader,
        translateTextHeader,
        wasBackToLessonVisible,
      }: {
        backToLessonSelector: string;
        modalHeader: string;
        translateTextHeader: string;
        wasBackToLessonVisible: boolean;
      }) => {
        const isVisible = (selector: string): boolean => {
          const element = document.querySelector(selector);
          if (!element) {
            return false;
          }
          const style = window.getComputedStyle(element);
          return (
            style.display !== 'none' &&
            style.visibility !== 'hidden' &&
            element.getBoundingClientRect().width > 0 &&
            element.getBoundingClientRect().height > 0
          );
        };
        return (
          isVisible(backToLessonSelector) !== wasBackToLessonVisible ||
          isVisible(modalHeader) ||
          isVisible(translateTextHeader)
        );
      },
      {
        backToLessonSelector: backToLessonButtonSelector,
        modalHeader: modalHeaderSelector,
        translateTextHeader: translateTextModalHeaderContainerSelector,
        wasBackToLessonVisible: initBackToLessonButtonVisible,
      }
    );
  }

  /**
   * Starts reviewing the translation for the given content.
   *
   * @param content - The content to review.
   * @param subheading - The subheading of the review opportunity.
   */
  async startTranslationReview(
    content: string,
    subheading: string
  ): Promise<void> {
    const opportunityItem = await getTranslationOpportunityCard(
      this.page,
      content,
      subheading
    );

    if (this.isViewportAtMobileWidth()) {
      await opportunityItem.click();
    } else {
      // Click on translate button in the opportunity item.
      const translateButton = opportunityItem.locator(
        opportunityTranslateButtonSelector
      );
      await translateButton.waitFor({state: 'visible'});
      await translateButton.click();
    }

    await this.expectTextContentToContain(
      modalHeaderSelector,
      'Review Translation Contributions'
    );
  }

  /**
   * Submits a translation review.
   *
   * @param reviewType - The type of the review to submit.
   * @param reviewMessage - The message to add to the review (optional).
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
      await this.expectElementToBeVisible(reviewCommentInputSelector);
      await this.typeInInputField(reviewCommentInputSelector, reviewMessage);
    }

    await this.expectElementToBeVisible(reviewContentContainerSelector);
    const initialReviewContent = await this.page
      .locator(reviewContentContainerSelector)
      .textContent();

    await this.clickOnElementWithSelector(buttonSelector);

    // Verify that the next translation is loaded after submitting the review.
    await this.page.waitForFunction(
      ({
        selector,
        initialContent,
      }: {
        selector: string;
        initialContent: string;
      }) => {
        const element = document.querySelector(selector);
        return element?.textContent !== initialContent;
      },
      {
        selector: reviewContentContainerSelector,
        initialContent: initialReviewContent ?? '',
      }
    );
  }

  /** Verifies the translation shown in the current review card. */
  async expectCardContentToBeInTranslationReview(
    expectedContent: string
  ): Promise<void> {
    await expect(this.page.locator(translatedContentSelector)).toContainText(
      expectedContent
    );
  }

  /** Verifies whether the review modal is present. */
  async expectReviewModalToBePresent(present: boolean = true): Promise<void> {
    if (present) {
      await expect(this.page.locator(reviewModalSelector)).toBeVisible();
    } else {
      await expect(this.page.locator(reviewModalSelector)).toBeHidden();
    }
  }

  /** Verifies the reject action is disabled until a message is entered. */
  async expectRejectReviewButtonToBeDisabled(): Promise<void> {
    await expect(
      this.page.locator(rejectTranslationButtonSelector)
    ).toBeDisabled();
  }

  /**
   * Clicks on the update translation button and waits for the editor to close.
   */
  async clickOnUpdateTranslationButton(): Promise<void> {
    await this.clickOnElementWithSelector(updateTranslationButtonSelector);
    await expect(
      this.page.locator(updateTranslationButtonSelector)
    ).toBeHidden();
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

    await new Contributor(this.page).expectModalTitleToBe(
      'Review Translation Contributions'
    );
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
      reviewModalSelector,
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
