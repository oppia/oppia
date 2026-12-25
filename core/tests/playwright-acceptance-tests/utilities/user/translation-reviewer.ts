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

import {expect, Locator, Page} from '@playwright/test';
import {BaseUser} from '../common/playwright-utils';
import {
  getTranslationOpportunityCard,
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

// How long to wait for an opportunity's action button to finish loading. The
// button stays hidden while the opportunity data is fetched.
const opportunityButtonTimeoutMsecs = 10000;

// Default timeout for the in-page waitForFunction polls used while reviewing
// suggestions, so a stuck modal fails instead of hanging indefinitely.
const reviewWaitTimeoutMsecs = 30000;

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
    const opportunityItem = await getTranslationOpportunityCard(
      this.page,
      chapterName,
      storyName
    );
    await this.clickOnOpportunityActionButton(opportunityItem);

    // Verify that the reviewable translations list or a modal is opened.
    // Clicking the button expands the opportunity into a list of pending
    // translations (marked by the back-to-lessons button) when the user is
    // reviewing, while other opportunities open the translate editor or the
    // review modal directly.
    await this.expectElementToBeVisible(
      `${backToLessonButtonSelector}, ${translateTextModalHeaderContainerSelector}, ${modalHeaderSelector}, ${reviewModalSelector}`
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
    await this.clickOnOpportunityActionButton(opportunityItem);

    await this.expectTextContentToContain(
      modalHeaderSelector,
      'Review Translation Contributions'
    );
  }

  /**
   * Reviews the suggestion the modal is showing, then waits for the modal to
   * either move on to the next suggestion or close.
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
    const contentBeforeReview = await this.page
      .locator(reviewContentContainerSelector)
      .textContent();

    await this.pressReviewButton(buttonSelector);

    const modalIsStillOpen = await this.isElementVisible(
      reviewModalSelector,
      true,
      reviewModalProbeTimeoutMsecs
    );
    if (!modalIsStillOpen) {
      return;
    }

    // The modal stays on the suggestion just reviewed until the next one has
    // loaded, and its review buttons stay disabled for that whole time, so
    // whatever follows waits for the content to change first.
    await this.page.waitForFunction(
      ({
        selector,
        previousContent,
      }: {
        selector: string;
        previousContent: string;
      }) => {
        const element = document.querySelector(selector);
        return element === null || element.textContent !== previousContent;
      },
      {
        selector: reviewContentContainerSelector,
        previousContent: contentBeforeReview ?? '',
      },
      {timeout: reviewWaitTimeoutMsecs}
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
   * Clicks the action button of an opportunity card. On mobile layouts where
   * the whole row is a button there is no inner button element, so the row
   * itself is clicked instead. The button stays hidden while the opportunity
   * data loads, so this waits for it to become visible before dispatching the
   * click on the element itself, which prevents the sticky header from
   * intercepting it.
   * @param opportunityItem - The opportunity card locator.
   */
  private async clickOnOpportunityActionButton(
    opportunityItem: Locator
  ): Promise<void> {
    const innerButton = opportunityItem.locator(
      opportunityTranslateButtonSelector
    );
    const clickable =
      (await innerButton.count()) > 0 ? innerButton : opportunityItem;
    await clickable.scrollIntoViewIfNeeded();
    await clickable.waitFor({
      state: 'visible',
      timeout: opportunityButtonTimeoutMsecs,
    });
    await clickable.dispatchEvent('click');
  }

  /**
   * Presses an accept or reject button in the review modal. The button is
   * disabled while the previous review is still resolving, so this waits for
   * it to come back, and dispatches the click on the element so that neither
   * a toast nor the navigation bar can intercept it.
   * @param buttonSelector - The review button to press.
   */
  private async pressReviewButton(buttonSelector: string): Promise<void> {
    await this.page.waitForFunction(
      (selector: string) => {
        const button = document.querySelector(
          selector
        ) as HTMLButtonElement | null;
        return button !== null && !button.disabled;
      },
      buttonSelector,
      {timeout: reviewWaitTimeoutMsecs}
    );

    const button = this.page.locator(buttonSelector);
    await button.dispatchEvent('click');
  }
}

export const TranslationReviewerFactory = (page: Page): TranslationReviewer => {
  return new TranslationReviewer(page);
};
