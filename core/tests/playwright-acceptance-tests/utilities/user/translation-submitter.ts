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

import {expect, Page} from '@playwright/test';
import {BaseUser} from '../common/playwright-utils';
import {showMessage} from '../common/show-message';
import {
  getTranslationOpportunityCard,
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

const textToTranslateContainerSelector = '.oppia-text-to-translate-container';

const skipTranslationButtonSelector = '.e2e-test-skip-translation-button';

const toastMessageSelector = '.e2e-test-toast-message';
const translationSubmittedToastMessage = 'Submitted translation for review.';

const translateButtonClickAttempts = 3;
const translateModalTimeoutMsecs = 10000;
const skipLinkProbeTimeoutMsecs = 2000;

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
   * Types text into the plain text input shown in the translation modal.
   */
  async typeTextInTranslationInput(text: string): Promise<void> {
    await this.expectElementToBeVisible(textInputSelector);
    await this.waitForElementToStabilize(textInputSelector);
    await this.clearAllTextFrom(textInputSelector);
    await this.typeInInputField(textInputSelector, text);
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
