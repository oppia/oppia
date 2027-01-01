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
import {
  getTranslationOpportunityCard,
  opportunityTranslateButtonSelector,
} from './contributor';

const autoTranslateButtonSelector = '.e2e-test-auto-translate-button';
const autoTranslateWarningSelector = '.oppia-auto-translate-warning-box';

const translateTextModalHeaderContainerSelector =
  '.e2e-test-translate-text-header-container';
const closeTranslationModalButtonSelector = '.e2e-test-close-modal-button';

const textToTranslateContainerSelector = '.oppia-text-to-translate-container';
const translationInstructionSelector =
  '.oppia-translatable-text-section strong';
const translationErrorSectionSelector = '.oppia-translation-error-section';
const textInputSelector = '.e2e-test-text-input';

const skipTranslationButtonSelector = '.e2e-test-skip-translation-button';

const toastMessageSelector = '.e2e-test-toast-message';
const translationSubmittedToastMessage = 'Submitted translation for review.';
const saveTranslationButtonSelector = '.e2e-test-save-button';
const copyButtonSelector = '.e2e-test-copy-button';
const imageSelector = '.e2e-test-image';
const customizeRTECloseButtonSelector =
  '.e2e-test-close-rich-text-component-editor';
const skillNameInputSelector = '.e2e-test-skill-name-input';
const skillOptionSelector = '.e2e-test-rte-skill-selector-item';
const selectedSkillSelector = '.e2e-test-rte-skill-selected label';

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
   * Saves the current translation and waits for the next item or modal close.
   * Saves the current translation and waits for the next item or modal close.
   * @param buttonLabelOrToast - Expected button label or confirmation message.
   * @param expectedToastMessage - Optional confirmation message to verify.
   */
  async saveTranslationAndMoveToNextItem(
    buttonLabelOrToast?:
      | 'Save and translate another'
      | 'Save and close'
      | string,
    expectedToastMessage?: string
  ): Promise<void> {
    const sourceText = this.page.locator(textToTranslateContainerSelector);
    const instruction = this.page.locator(translationInstructionSelector);

    await expect(sourceText).toBeVisible();
    await expect(instruction).toBeVisible();

    const previousSourceText = (await sourceText.innerText())?.trim();
    const previousInstruction = (await instruction.innerText()).trim();

    const saveAction = this.page.locator(
      `${saveTranslationButtonSelector} span:not([hidden])`
    );

    await expect(saveAction).toBeVisible();

    const actualButtonLabel = (await saveAction.innerText()).trim();
    if (
      buttonLabelOrToast === 'Save and translate another' ||
      buttonLabelOrToast === 'Save and close'
    ) {
      await expect(saveAction).toHaveText(buttonLabelOrToast);
    }

    const toastMessage =
      buttonLabelOrToast &&
      (buttonLabelOrToast === 'Save and translate another' ||
        buttonLabelOrToast === 'Save and close')
        ? expectedToastMessage
        : buttonLabelOrToast;

    await saveAction.click();

    if (toastMessage) {
      await expect(
        this.page
          .locator(toastMessageSelector)
          .filter({hasText: toastMessage})
          .last()
      ).toBeVisible();
    }

    if (actualButtonLabel === 'Save and translate another') {
      await this.page.waitForFunction(
        ({
          instructionSelector,
          sourceSelector,
          previousInstructionText,
          previousSourceTextValue,
        }) => {
          const currentInstruction = document
            .querySelector(instructionSelector)
            ?.textContent?.trim();

          const currentSourceText = document
            .querySelector(sourceSelector)
            ?.textContent?.trim();

          return (
            currentInstruction !== undefined &&
            currentSourceText !== undefined &&
            (currentInstruction !== previousInstructionText ||
              currentSourceText !== previousSourceTextValue)
          );
        },
        {
          instructionSelector: translationInstructionSelector,
          sourceSelector: textToTranslateContainerSelector,
          previousInstructionText: previousInstruction,
          previousSourceTextValue: previousSourceText,
        }
      );
      return;
    }

    await expect(
      this.page.locator(translateTextModalHeaderContainerSelector)
    ).toBeHidden();
  }
  async saveTranslationAndCloseModal(
    expectedToastMessage: string
  ): Promise<void> {
    await this.saveTranslationAndMoveToNextItem(expectedToastMessage);
    const modalHeader = this.page.locator(
      translateTextModalHeaderContainerSelector
    );
    if (await modalHeader.isVisible()) {
      await this.page.locator(closeTranslationModalButtonSelector).click();
      await expect(modalHeader).toBeHidden();
    }
  }

  async skipToTranslationItemOfContentType(
    contentType: string,
    maxSkips: number
  ): Promise<void> {
    const instruction = this.page.locator(translationInstructionSelector);
    const sourceText = this.page.locator(textToTranslateContainerSelector);
    const instructionsSeen: string[] = [];

    for (let skips = 0; skips <= maxSkips; skips++) {
      await expect(sourceText).toBeVisible();
      await expect(instruction).toBeVisible();
      const instructionText = (await instruction.innerText()).trim();
      if (
        instructionText.startsWith(`Please translate the given ${contentType} `)
      ) {
        return;
      }
      instructionsSeen.push(instructionText);
      if (skips === maxSkips) {
        break;
      }
      const skipButton = this.page.locator(skipTranslationButtonSelector);
      if (!(await skipButton.isVisible())) {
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

  async expectTranslationInstructionToBe(
    contentType: string,
    languageDescription: string
  ): Promise<void> {
    await expect(this.page.locator(translationInstructionSelector)).toHaveText(
      `Please translate the given ${contentType} in ${languageDescription}:`
    );
  }

  async expectTextToTranslateToBe(text: string): Promise<void> {
    await expect(
      this.page.locator(textToTranslateContainerSelector)
    ).toHaveText(text);
  }

  async typeTextInTranslationInput(text: string): Promise<void> {
    const input = this.page.locator(textInputSelector);
    await expect(input).toBeVisible();
    await input.fill(text);
    await expect(input).toHaveValue(text);
  }

  async expectSaveTranslationButtonToBeEnabled(
    enabled: boolean = true
  ): Promise<void> {
    const saveButton = this.page.locator(saveTranslationButtonSelector);
    await expect(saveButton).toBeVisible();
    if (enabled) {
      await expect(saveButton).toBeEnabled();
    } else {
      await expect(saveButton).toBeDisabled();
    }
  }

  async expectNoTranslationErrors(): Promise<void> {
    await expect(this.page.locator(translationErrorSectionSelector)).toHaveText(
      ''
    );
  }

  async expectTranslationErrorToBe(message: string): Promise<void> {
    await expect(
      this.page.locator(translationErrorSectionSelector)
    ).toContainText(message);
  }

  /**
   * Skips the current translation and waits until the next item is loaded.
   *
   * The instruction or source text can change independently, so checking
   * both avoids waiting forever when two items have identical source text.
   */
  async clickOnSkipTranslationButton(): Promise<void> {
    const instruction = this.page.locator(translationInstructionSelector);
    const sourceText = this.page.locator(textToTranslateContainerSelector);

    await expect(instruction).toBeVisible();
    await expect(sourceText).toBeVisible();

    const previousInstruction = (await instruction.innerText())?.trim();
    const previousSourceText = (await sourceText.innerText())?.trim();

    const skipButton = this.page.locator(skipTranslationButtonSelector);
    await expect(skipButton).toBeVisible();
    await skipButton.click();

    await this.page.waitForFunction(
      ({
        instructionSelector,
        sourceSelector,
        previousInstructionText,
        previousSourceTextValue,
      }) => {
        const currentInstruction = document
          .querySelector(instructionSelector)
          ?.textContent?.trim();

        const currentSourceText = document
          .querySelector(sourceSelector)
          ?.textContent?.trim();

        return (
          currentInstruction !== undefined &&
          currentSourceText !== undefined &&
          (currentInstruction !== previousInstructionText ||
            currentSourceText !== previousSourceTextValue)
        );
      },
      {
        instructionSelector: translationInstructionSelector,
        sourceSelector: textToTranslateContainerSelector,
        previousInstructionText: previousInstruction,
        previousSourceTextValue: previousSourceText,
      }
    );
  }

  async fillValueInTranslateTextCustomizeComponent(
    inputType: 'input' | 'textarea',
    value: string,
    index: number = 0
  ): Promise<void> {
    const field = this.page.locator(`${inputType}:visible`).nth(index);
    await expect(field).toBeVisible();
    await field.fill(value);
    await expect(field).toHaveValue(value);
  }

  async clickOnSaveButtonInCustomizeRTEModal(): Promise<void> {
    const closeButton = this.page.locator(customizeRTECloseButtonSelector);
    await expect(closeButton).toBeVisible();
    await closeButton.click();
    await expect(closeButton).toBeHidden();
  }

  async expectCopyToolWorksProperly(
    description: string,
    caption: string
  ): Promise<void> {
    const copyButton = this.page.locator(copyButtonSelector);
    await expect(copyButton).toHaveText('Off');
    await copyButton.click();
    await expect(copyButton).toHaveText('On');

    const image = this.page.locator(imageSelector).first();
    await expect(image).toBeVisible();
    await image.click();
    await this.fillValueInTranslateTextCustomizeComponent('input', caption);
    await this.fillValueInTranslateTextCustomizeComponent(
      'textarea',
      description
    );
    await this.clickOnSaveButtonInCustomizeRTEModal();
    await expect(this.page.locator(imageSelector)).toHaveCount(2);
  }

  async selectSkillInConceptCard(skill: string): Promise<void> {
    await this.page.locator(skillNameInputSelector).fill(skill);
    const skillOption = this.page
      .locator(skillOptionSelector)
      .filter({hasText: skill})
      .first();
    await expect(skillOption).toBeVisible();
    await skillOption.click();
    await expect(this.page.locator(selectedSkillSelector)).toContainText(skill);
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
