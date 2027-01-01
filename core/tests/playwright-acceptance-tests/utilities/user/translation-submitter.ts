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
 * @fileoverview Utility class for translation submitters.
 */

import {expect, Locator, Page} from '@playwright/test';
import {showMessage} from '../common/show-message';
import {
  Contributor,
  opportunityItemHeadingSelector,
  opportunityItemSelector,
  opportunitySubHeadingSelector,
  opportunityTranslateButtonSelector,
} from './contributor';

const rteSelector = '.e2e-test-rte';
const saveButtonSelector = '.e2e-test-save-button';
const closeModalButtonSelector = '.e2e-test-close-modal-button';
const instructionSelector = '.oppia-translatable-text-section strong';
const autoTranslateButtonSelector = '.e2e-test-auto-translate-button';
const autoTranslateWarningSelector = '.oppia-auto-translate-warning-box';

const translateTextModalHeaderContainerSelector =
  '.e2e-test-translate-text-header-container';

const textInputSelector = '.e2e-test-text-input';

const textToTranslateContainerSelector = '.oppia-text-to-translate-container';

const skipTranslationButtonSelector = '.e2e-test-skip-translation-button';

const toastMessageSelector = '.e2e-test-toast-message';
const translationSubmittedToastMessage = 'Submitted translation for review.';

// Container rendered whenever the opportunities list component is mounted.
const opportunitiesListContainerSelector = '.oppia-opportunities-list';

// Placeholder rendered while the translation opportunities list loads.
const opportunityLoadingPlaceholderSelector =
  '.e2e-test-opportunity-loading-placeholder';

// Number of times a translate button click is attempted before giving up, and
// how long each attempt waits for the translation modal to open. The product of
// the two is kept at the default 30 second selector timeout.
const translateButtonClickAttempts = 3;
const translateModalTimeoutMsecs = 10000;
// Timeout for waiting on the translation opportunity list to appear.
const opportunityListTimeoutMsecs = 30000;
// Shorter timeout used when asserting that the opportunity list is absent.
const opportunityListAbsentTimeoutMsecs = 5000;

/**
 * Escapes a string for use inside a double-quoted CSS attribute selector.
 * @param value - The string to escape.
 */
const escapeCssAttributeSelector = (value: string): string =>
  value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');

export class TranslationSubmitter extends Contributor {
  /**
   * Checks for a submission confirmation or waits for earlier ones to clear.
   * @param visible - Whether a success toast should be visible.
   */
  async expectTranslationSubmittedToast(
    visible: boolean = true
  ): Promise<void> {
    const submittedToasts = this.page.locator(toastMessageSelector).filter({
      hasText: translationSubmittedToastMessage,
      visible: true,
    });
    if (visible) {
      await expect(submittedToasts.last()).toBeVisible();
    } else {
      await expect(submittedToasts).toHaveCount(0);
    }
  }

  /**
   * Clicks on the translate button in the translation tab.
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
    // The opportunity list re-renders whenever the language filter changes, so
    // the opportunity is re-queried and clicked again if the modal does not
    // open within the timeout.
    for (let attempt = 1; attempt <= translateButtonClickAttempts; attempt++) {
      // The top navigation's menus open on mouseover and close only on
      // mouseleave. Parking the pointer at the page origin fires the
      // mouseleave that closes it.
      await this.page.mouse.move(0, 0);

      const opportunityItem =
        await this.expectTranslationOpportunityToBePresentInTranslateTextTab(
          chapterName,
          storyName
        );

      if (!opportunityItem) {
        throw new Error(
          `Opportunity item for chapter ${chapterName} and story ${storyName} not found.`
        );
      }

      const translateButton = opportunityItem.locator(
        opportunityTranslateButtonSelector
      );
      // On mobile layouts where the whole row is a button there is no inner
      // button element, so the row itself is clicked instead. Scroll the
      // button into view and make sure it is rendered before clicking. The
      // button stays hidden while the opportunity data loads, and dispatching
      // the click on the element itself prevents the sticky header from
      // intercepting it.
      const clickable =
        (await translateButton.count()) > 0 ? translateButton : opportunityItem;
      await clickable.scrollIntoViewIfNeeded();
      await clickable.waitFor({
        state: 'visible',
        timeout: translateModalTimeoutMsecs,
      });
      await expect(clickable).toBeEnabled({
        timeout: translateModalTimeoutMsecs,
      });
      await clickable.dispatchEvent('click');

      // Verify that the translation editor is opened.
      try {
        await this.page
          .locator(translateTextModalHeaderContainerSelector)
          .waitFor({state: 'visible', timeout: translateModalTimeoutMsecs});
        showMessage(
          `Element ${translateTextModalHeaderContainerSelector} is visible.`
        );
        return;
      } catch (error) {
        if (attempt === translateButtonClickAttempts) {
          throw error;
        }
        showMessage(
          `Translation modal did not open for chapter ${chapterName} and ` +
            `story ${storyName} on attempt ${attempt}. Retrying...`
        );
      }
    }
  }

  /**
   * Types text into the plain text input shown in the translation modal.
   * @param text - The text to enter.
   */
  async typeTextInTranslationInput(text: string): Promise<void> {
    await this.expectElementToBeVisible(textInputSelector);
    await this.waitForElementToStabilize(textInputSelector);
    await this.clearAllTextFrom(textInputSelector);
    await this.typeInInputField(textInputSelector, text);
  }

  /**
   * Checks if the translation opportunity is visible and matches the expected values.
   * @param heading - The expected heading of the translation opportunity.
   * @param subheading - The expected subheading of the translation opportunity.
   * @param visible - Whether the translation opportunity should be visible or not.
   */
  async expectTranslationOpportunityToBePresentInTranslateTextTab(
    heading: string,
    subheading: string,
    visible: boolean = true
  ): Promise<Locator | null> {
    // Wait for the requested opportunity itself rather than any row in the
    // list, so a stale row from the previous filter cannot satisfy the wait
    // while the filtered results are still loading. The title attributes
    // always hold the full heading and subheading even when the visible text
    // is truncated, so they are matched instead of the text content.
    const translationOpportunity = this.page
      .locator(opportunityItemSelector)
      .filter({
        has: this.page.locator(
          `${opportunityItemHeadingSelector}` +
            `[title="${escapeCssAttributeSelector(heading)}"]`
        ),
      })
      .filter({
        has: this.page.locator(
          `${opportunitySubHeadingSelector}` +
            `[title*="${escapeCssAttributeSelector(subheading)}"]`
        ),
      })
      .first();

    if (!visible) {
      // Wait for the opportunities list to mount and for any in-progress
      // load to finish so an unmounted or still-loading list is not
      // mistaken for an absent opportunity.
      await this.page
        .locator(opportunitiesListContainerSelector)
        .first()
        .waitFor({
          state: 'visible',
          timeout: opportunityListTimeoutMsecs,
        });
      await this.page
        .locator(opportunityLoadingPlaceholderSelector)
        .first()
        .waitFor({
          state: 'hidden',
          timeout: opportunityListTimeoutMsecs,
        });
    }

    // Presence checks wait the full timeout for the opportunity to render,
    // while absence checks only need a short bounded wait.
    const listWaitTimeoutMsecs = visible
      ? opportunityListTimeoutMsecs
      : opportunityListAbsentTimeoutMsecs;
    const translationOpportunitiesPreset = await translationOpportunity
      .waitFor({state: 'visible', timeout: listWaitTimeoutMsecs})
      .then(() => true)
      .catch(() => false);

    // Handle the case where the translation opportunity is not present.
    if (!translationOpportunitiesPreset) {
      if (visible) {
        throw new Error(
          `Translation opportunity for ${heading} in ${subheading} not found.`
        );
      } else {
        showMessage(
          `Success: Translation opportunity for ${heading} in ${subheading} not found.`
        );
        return null;
      }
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
        if (!visible) {
          throw new Error(
            `Failure: Translation opportunity for ${heading} in ${subheadingTitle || subheadingText} was found.`
          );
        }
        return translationOpportunity;
      }
    }

    if (visible) {
      throw new Error(
        `Translation opportunity for ${heading} in ${subheading} not found.`
      );
    }
    showMessage(
      `Success: Translation opportunity for ${heading} in ${subheading} not found.`
    );
    return null;
  }

  /**
   * Skips the current translation and loads the next translation.
   */
  async clickOnSkipTranslationButton(): Promise<void> {
    const textToTranslate = this.page
      .locator(textToTranslateContainerSelector)
      .first();

    await textToTranslate.waitFor({state: 'visible'});

    const previousContent = await textToTranslate.textContent();

    const skipButton = this.page.locator(skipTranslationButtonSelector);

    await skipButton.waitFor({state: 'visible'});
    await skipButton.click();

    await expect(textToTranslate).not.toHaveText(previousContent ?? '');
  }

  /**
   * Finds a content type without depending on the order of translation items.
   *
   * @param contentType - The content type in the translation prompt.
   * @param maxSkips - The maximum number of items to skip.
   */
  async skipToTranslationItemOfContentType(
    contentType: string,
    maxSkips: number = 15
  ): Promise<void> {
    const source = this.page.locator(textToTranslateContainerSelector).first();
    const instruction = this.page.locator(instructionSelector);
    const instructionsSeen: string[] = [];
    for (let skips = 0; skips <= maxSkips; skips++) {
      await expect(source).toBeVisible();
      await expect(instruction).toBeVisible();
      const text = (await instruction.innerText()).trim();
      if (text.startsWith(`Please translate the given ${contentType} `)) {
        return;
      }
      instructionsSeen.push(text);
      if (
        skips === maxSkips ||
        !(await this.page.locator(skipTranslationButtonSelector).isVisible())
      ) {
        break;
      }
      await this.clickOnSkipTranslationButton();
    }
    throw new Error(
      `Could not find ${contentType}. Items seen: ${instructionsSeen.join(' | ')}.`
    );
  }

  /**
   * Submits the current item and waits for the next item or the modal to close.
   *
   * @param text - The translated text to submit.
   * @param html - Whether to use the rich text editor.
   * @returns Whether another item is available.
   */
  async submitCurrentTranslation(
    text: string,
    html: boolean = false
  ): Promise<boolean> {
    const source = this.page.locator(textToTranslateContainerSelector).first();
    const previousSource = await source.textContent();
    const moreItemsRemain = await this.page
      .locator(skipTranslationButtonSelector)
      .isVisible();
    if (html) {
      await this.page.locator(rteSelector).first().fill(text);
      await this.page.keyboard.press('Enter');
    } else {
      await this.page.locator(textInputSelector).fill(text);
    }
    // A failed final submission also closes the modal. Only a fresh toast
    // confirms that this save succeeded.
    await this.page.mouse.move(0, 0);
    await this.expectTranslationSubmittedToast(false);
    await this.page.locator(saveButtonSelector).click();
    // A hovered toast stays visible and prevents the next modal interaction.
    await this.page.mouse.move(0, 0);
    await this.expectTranslationSubmittedToast();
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
    await this.page.locator(closeModalButtonSelector).click();
    await expect(
      this.page.locator(translateTextModalHeaderContainerSelector)
    ).toBeHidden();
  }

  /** Clicks the Auto-translate button in the translation modal. */
  async clickOnAutoTranslateButton(): Promise<void> {
    await this.clickOnElementWithSelector(autoTranslateButtonSelector);
  }

  /** Verifies that the auto-translate warning box is shown. */
  async expectAutoTranslateWarningToBeVisible(): Promise<void> {
    await expect(this.page.locator(autoTranslateWarningSelector)).toBeVisible();
  }
}

export const TranslationSubmitterFactory = (
  page: Page
): TranslationSubmitter => {
  return new TranslationSubmitter(page);
};
