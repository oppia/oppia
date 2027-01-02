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

const autoTranslateButtonSelector = '.e2e-test-auto-translate-button';
const autoTranslateWarningSelector = '.oppia-auto-translate-warning-box';

const translateTextModalHeaderContainerSelector =
  '.e2e-test-translate-text-header-container';
const closeModalButtonSelector = '.e2e-test-close-modal-button';
const textInputSelector = '.e2e-test-text-input';
const topicSelector = '.e2e-test-topic-selector';
const selectedTopicSelector = '.e2e-test-topic-selector-selected';
const topicOptionSelector = '.e2e-test-topic-selector-option';
const translationInstructionSelector =
  '.oppia-translatable-text-section strong';
const translationErrorSectionSelector = '.oppia-translation-error-section';
const saveTranslationButtonSelector = '.e2e-test-save-button';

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
const skipLinkProbeTimeoutMsecs = 2000;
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
  /** Verifies the V2 submission confirmation toast. */
  async expectTranslationSubmittedToast(): Promise<void> {
    const submittedToast = this.page
      .locator(toastMessageSelector)
      .filter({hasText: translationSubmittedToastMessage})
      .last();
    await expect(submittedToast).toBeVisible();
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
    const textToTranslate = this.page.locator(textToTranslateContainerSelector);

    await textToTranslate.waitFor({state: 'visible'});

    const previousContent = await textToTranslate.textContent();

    const skipButton = this.page.locator(skipTranslationButtonSelector);

    await skipButton.waitFor({state: 'visible'});
    await skipButton.click();

    await expect(textToTranslate).not.toHaveText(previousContent ?? '');
  }

  /**
   * Closes the translate text modal.
   */
  async closeTranslateTextModal(): Promise<void> {
    await this.expectElementToBeVisible(closeModalButtonSelector);
    await this.clickOnElementWithSelector(closeModalButtonSelector);
    await this.expectElementToBeVisible(
      translateTextModalHeaderContainerSelector,
      false
    );
  }

  /**
   * Clicks on subject selection dropdown and selects the given subject.
   */
  async selectSubjectInTranslateTextTab(subject: string): Promise<void> {
    await this.expectElementToBeVisible(topicSelector);
    await this.clickOnElementWithSelector(topicSelector);

    const subjectOption = this.page
      .locator(topicOptionSelector)
      .filter({
        has: this.page.locator('.e2e-test-topic-name', {hasText: subject}),
      })
      .first();
    await expect(subjectOption).toBeVisible();
    await subjectOption.click();

    await this.expectTextContentToContain(selectedTopicSelector, subject);
  }

  /**
   * Checks the instruction line shown above the translation input.
   */
  async expectTranslationInstructionToBe(
    contentType: string,
    languageDescription: string
  ): Promise<void> {
    await this.expectTextContentToBe(
      translationInstructionSelector,
      `Please translate the given ${contentType} in ${languageDescription}:`
    );
  }

  /**
   * Steps through the translation modal until the instruction line names the
   * given content type.
   */
  async skipToTranslationItemOfContentType(
    contentType: string,
    maxSkips: number
  ): Promise<void> {
    const instructionsSeen: (string | undefined)[] = [];
    for (let skips = 0; skips <= maxSkips; skips++) {
      await this.expectElementToBeVisible(textToTranslateContainerSelector);
      await this.expectElementToBeVisible(translationInstructionSelector);
      const instruction = (
        await this.page
          .locator(translationInstructionSelector)
          .first()
          .textContent()
      )?.trim();
      if (
        instruction?.startsWith(`Please translate the given ${contentType} `)
      ) {
        showMessage(`Reached the ${contentType} item after ${skips} skips.`);
        return;
      }
      instructionsSeen.push(instruction);
      if (skips === maxSkips) {
        break;
      }

      const skipLinkIsShown = await this.isElementVisible(
        skipTranslationButtonSelector,
        true,
        skipLinkProbeTimeoutMsecs
      );
      if (!skipLinkIsShown) {
        throw new Error(
          `Ran out of items before reaching a ${contentType} item. ` +
            `Items seen: ${instructionsSeen.join(' | ')}.`
        );
      }
      await this.clickOnSkipTranslationButton();
    }
    throw new Error(
      `No ${contentType} item was reached within ${maxSkips} skips. ` +
        `Items seen: ${instructionsSeen.join(' | ')}.`
    );
  }

  /**
   * Saves the current translation and waits for the next item or modal close.
   */
  async saveTranslationAndMoveToNextItem(
    expectedToastMessage?: string
  ): Promise<boolean> {
    await this.expectElementToBeVisible(textToTranslateContainerSelector);
    const contentBeforeSave = await this.page
      .locator(textToTranslateContainerSelector)
      .first()
      .textContent();
    const moreItemsRemain = await this.isElementVisible(
      skipTranslationButtonSelector,
      true,
      skipLinkProbeTimeoutMsecs
    );

    await this.expectTextContentToBe(
      `${saveTranslationButtonSelector} span:not([hidden])`,
      moreItemsRemain ? 'Save and translate another' : 'Save and close'
    );
    await this.clickOnElementWithSelector(saveTranslationButtonSelector);

    if (expectedToastMessage) {
      await this.expectToastMessage(expectedToastMessage);
    }

    if (!moreItemsRemain) {
      await this.expectElementToBeVisible(
        translateTextModalHeaderContainerSelector,
        false
      );
      return false;
    }

    await expect(
      this.page.locator(textToTranslateContainerSelector).first()
    ).not.toHaveText(contentBeforeSave ?? '');
    return true;
  }

  /**
   * Submits one translation and returns to the opportunity list.
   */
  async saveTranslationAndCloseModal(
    expectedToastMessage: string
  ): Promise<void> {
    if (await this.saveTranslationAndMoveToNextItem(expectedToastMessage)) {
      await this.closeTranslateTextModal();
    }
  }

  /**
   * Checks the source text shown for the item currently being translated.
   */
  async expectTextToTranslateToBe(text: string): Promise<void> {
    await this.expectTextContentToBe(textToTranslateContainerSelector, text);
  }

  /**
   * Checks that the translation modal is reporting the given validation error.
   */
  async expectTranslationErrorToBe(message: string): Promise<void> {
    await this.expectTextContentToContain(
      translationErrorSectionSelector,
      message
    );
  }

  /**
   * Checks that the translation modal is reporting no validation error.
   */
  async expectNoTranslationErrors(): Promise<void> {
    const errorSection = this.page
      .locator(translationErrorSectionSelector)
      .first();
    await expect(errorSection).toHaveText('');
    showMessage('Success: The translation modal reports no errors.');
  }

  /**
   * Checks whether the save button in the translation modal can be clicked.
   */
  async expectSaveTranslationButtonToBeEnabled(
    enabled: boolean = true
  ): Promise<void> {
    await this.expectElementToBeVisible(saveTranslationButtonSelector);
    await this.expectElementToBeClickable(
      saveTranslationButtonSelector,
      enabled
    );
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
