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

import {Locator, Page} from '@playwright/test';
import {BaseUser} from '../common/playwright-utils';

const opportunityItemSelector = '.e2e-test-opportunity-list-item';
const opportunityItemHeadingSelector =
  '.e2e-test-opportunity-list-item-heading';
const opportunitySubHeadingSelector =
  '.e2e-test-opportunity-list-item-subheading';
const opportunityTranslateButtonSelector =
  '.e2e-test-opportunity-list-item-button';
const translateTextModalHeaderContainerSelector =
  '.e2e-test-translate-text-header-container';
const modalHeaderSelector = '.e2e-test-modal-header';
const reviewCommentInputSelector = '.e2e-test-suggestion-review-message';
const acceptTranslationButtonSelector = '.e2e-test-translation-accept-button';
const rejectTranslationButtonSelector = '.e2e-test-translation-reject-button';
const reviewContentContainerSelector = '.e2e-test-review-content-container';
const reviewModalContainerSelector = '.e2e-test-translation-review-modal';
const backToLessonButtonSelector = '.e2e-test-back-to-lesson-button';

// How long to wait when checking whether the review modal is still open after
// a suggestion has been resolved. The modal closes without a request of its
// own, so this only has to cover a render.
const reviewModalProbeTimeoutMsecs = 2000;

// How long to wait for an opportunity's action button to finish loading. The
// button stays hidden while the opportunity data is fetched.
const opportunityButtonTimeoutMsecs = 10000;

// The opportunity list re-renders while its data loads, so the card search is
// retried a few times before giving up.
const opportunityCardSearchAttempts = 3;

// Default timeout for the in-page waitForFunction polls used while reviewing
// suggestions, so a stuck modal fails instead of hanging indefinitely.
const reviewWaitTimeoutMsecs = 30000;

export class TranslationReviewer extends BaseUser {
  /**
   * Clicks on the translate button in the translation modal.
   * @param chapterName - The name of the chapter.
   * @param storyName - The name of the story.
   */
  async clickOnTranslateButtonInTranslateTextTabInTranslationReview(
    chapterName: string,
    storyName: string
  ): Promise<void> {
    const opportunityItem = await this.getTranslationOpportunityCard(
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
      `${backToLessonButtonSelector}, ${translateTextModalHeaderContainerSelector}, ${modalHeaderSelector}, ${reviewModalContainerSelector}`
    );
  }

  /**
   * Returns the opportunity card for the given chapter and story.
   * @param {string} heading - The name of the chapter.
   * @param {string} subheading - The name of the story.
   * @returns {Promise<Locator>} A promise that resolves to the opportunity card locator.
   */
  async getTranslationOpportunityCard(
    heading: string,
    subheading: string
  ): Promise<Locator> {
    for (let attempt = 1; attempt <= opportunityCardSearchAttempts; attempt++) {
      const opportunityItem = await this.findTranslationOpportunityCard(
        heading,
        subheading
      );
      if (opportunityItem) {
        return opportunityItem;
      }
    }

    throw new Error(
      `Opportunity item for chapter ${heading} and story ${subheading} not found.`
    );
  }

  /**
   * Returns the opportunity card for the given chapter and story, or null if
   * it is not currently rendered.
   * @param {string} heading - The name of the chapter.
   * @param {string} subheading - The name of the story.
   * @returns {Promise<Locator | null>} A promise that resolves to the
   * opportunity card locator, or null if it was not found.
   */
  private async findTranslationOpportunityCard(
    heading: string,
    subheading: string
  ): Promise<Locator | null> {
    if (!(await this.isElementVisible(opportunityItemSelector))) {
      return null;
    }
    const opportunityItems = this.page.locator(opportunityItemSelector);
    const itemCount = await opportunityItems.count();

    for (let i = 0; i < itemCount; i++) {
      const opportunityItem = opportunityItems.nth(i);
      const headingElement = opportunityItem.locator(
        opportunityItemHeadingSelector
      );
      const subheadingElement = opportunityItem.locator(
        opportunitySubHeadingSelector
      );

      const headingTitle =
        (await headingElement.getAttribute('title'))?.trim() ?? null;
      const headingText = (await headingElement.textContent())?.trim() ?? null;
      const subheadingTitle =
        (await subheadingElement.getAttribute('title'))?.trim() ?? null;
      const subheadingText =
        (await subheadingElement.textContent())?.trim() ?? null;

      const matchesHeading =
        headingTitle === heading || headingText === heading;
      const matchesSubheading = Boolean(
        (subheadingTitle && subheadingTitle.includes(subheading)) ||
          (subheadingText && subheadingText.includes(subheading))
      );

      if (matchesHeading && matchesSubheading) {
        return opportunityItem;
      }
    }

    return null;
  }

  /**
   * Starts a translation review.
   * @param {string} chapterName - The name of the chapter.
   * @param {string} subheading - The subheading of the chapter.
   */
  async startTranslationReview(
    chapterName: string,
    subheading: string
  ): Promise<void> {
    const opportunityItem = await this.getTranslationOpportunityCard(
      chapterName,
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
   * @param reviewType - The type of the review to submit.
   * @param reviewMessage - The message to add to the review, if any.
   */
  async submitTranslationReview(
    reviewType: 'accept' | 'reject',
    reviewMessage?: string
  ): Promise<void> {
    await this.reviewActiveSuggestion(reviewType, reviewMessage);
  }

  /**
   * Checks if the review modal is present or not.
   * @param {boolean} present - Whether the modal should be present.
   */
  async expectReviewModalToBePresent(present: boolean = true): Promise<void> {
    await this.expectElementToBeVisible(reviewModalContainerSelector, present);
  }

  /**
   * Reviews the suggestion the modal is showing, then waits for the modal to
   * either move on to the next suggestion or close.
   * @param reviewType - The type of the review to submit.
   * @param reviewMessage - The message to add to the review, if any.
   * @returns Whether the modal is still open on a following suggestion.
   */
  private async reviewActiveSuggestion(
    reviewType: 'accept' | 'reject',
    reviewMessage?: string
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
    const contentBeforeReview = await this.page
      .locator(reviewContentContainerSelector)
      .textContent();

    await this.pressReviewButton(buttonSelector);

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
    return true;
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
