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
import testConstants from '../common/test-constants';
import {
  CONTENT_TYPE_FILTER,
  Contributor,
  getTranslationOpportunityCard,
  opportunityTranslateButtonSelector,
} from './contributor';

const autoTranslateButtonSelector = '.e2e-test-auto-translate-button';
const autoTranslateWarningSelector = '.oppia-auto-translate-warning-box';

const translateTextModalHeaderContainerSelector =
  '.e2e-test-translate-text-header-container';

const textToTranslateContainerSelector = '.oppia-text-to-translate-container';

const skipTranslationButtonSelector = '.e2e-test-skip-translation-button';

const toastMessageSelector = '.e2e-test-toast-message';
const translationSubmittedToastMessage = 'Submitted translation for review.';

const translateButtonClickAttempts = 3;
const translateModalTimeoutMsecs = 10000;

const closeModalButtonSelector = '.e2e-test-close-modal-button';
const textInputSelector = '.e2e-test-text-input';

// The instruction line naming the content type being translated and the single
// save button whose label depends on whether more items remain.
const translationInstructionSelector =
  '.oppia-translatable-text-section strong';
const saveTranslationButtonSelector = '.e2e-test-save-button';

// How long to wait when checking whether the current item still offers a Skip
// link. The link's presence is decided by the item already on screen rather
// than by a pending request, so this only has to cover a render.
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
    const translationIndexAttribute = 'data-translation-index';
    const indexedSourceContainer = this.page.locator(
      `${textToTranslateContainerSelector}[${translationIndexAttribute}]`
    );
    const skipButton = this.page.locator(skipTranslationButtonSelector);

    // Use the queue index attribute introduced in #28897 when available,
    // since submitted items share the container class and lack an editor.
    if ((await indexedSourceContainer.count()) > 0) {
      await indexedSourceContainer.waitFor({state: 'visible'});
      const currentIndexAttr = await indexedSourceContainer.getAttribute(
        translationIndexAttribute
      );
      if (currentIndexAttr === null || !/^\d+$/.test(currentIndexAttr)) {
        throw new Error(
          `Expected a numeric translation index, got "${currentIndexAttr}".`
        );
      }
      const currentIndex = Number(currentIndexAttr);

      await skipButton.waitFor({state: 'visible'});
      await skipButton.click();

      await expect(indexedSourceContainer).toHaveAttribute(
        translationIndexAttribute,
        String(currentIndex + 1)
      );
      return;
    }

    // Fallback while #28897 is not yet merged in develop: wait for the source
    // container and detach/recreate of <schema-based-editor> via resetEditor().
    const textToTranslate = this.page
      .locator(textToTranslateContainerSelector)
      .first();
    await textToTranslate.waitFor({state: 'visible'});

    const editorLocator = this.page
      .locator('.e2e-test-state-translation-editor schema-based-editor')
      .first();
    const previousEditorHandle =
      (await editorLocator.count()) > 0
        ? await editorLocator.elementHandle()
        : null;

    await skipButton.waitFor({state: 'visible'});
    await skipButton.click();

    if (previousEditorHandle) {
      await this.page.waitForFunction(
        (el: Element) => !el.isConnected,
        previousEditorHandle
      );
      await previousEditorHandle.dispose();
    }
    await textToTranslate.waitFor({state: 'visible'});
  }

  /**
   * Closes the translate text modal.
   */
  async closeTranslateTextModal(): Promise<void> {
    await this.expectElementToBeVisible(closeModalButtonSelector);
    await this.clickOnElementWithSelector(closeModalButtonSelector);

    // Verify that the modal is closed.
    await this.expectElementToBeVisible(
      translateTextModalHeaderContainerSelector,
      false
    );
  }

  /**
   * Types text into the plain text input shown in the translation modal.
   * @param {string} text - The text to enter.
   */
  async typeTextInTranslationInput(text: string): Promise<void> {
    await this.expectElementToBeVisible(textInputSelector);
    await this.waitForElementToStabilize(textInputSelector);
    await this.clearAllTextFrom(textInputSelector);
    await this.typeInInputField(textInputSelector, text);
  }

  /**
   * Clicks on subject selection dropdown and selects the given subject.
   * @param {string} subject - The subject to select.
   */
  async selectSubjectInTranslateTextTab(subject: string): Promise<void> {
    const contributor = new Contributor(this.page);
    await contributor.filterContentByTopic(subject);
  }

  /**
   * Skips through the open translation modal until an item of the given content
   * type is shown.
   * @param {string} contentType - The content type to stop on.
   * @param {number} maxSkips - How many items to step past before giving up.
   */
  async skipToTranslationItemOfContentType(
    contentType: string,
    maxSkips: number
  ): Promise<void> {
    const instructionsSeen: (string | undefined)[] = [];
    for (let skips = 0; skips < maxSkips; skips++) {
      // The source block is removed while an item is loading and while a
      // translation is uploading, so waiting for it back settles the modal
      // before the instruction is read.
      await this.expectElementToBeVisible(textToTranslateContainerSelector);
      await this.expectElementToBeVisible(translationInstructionSelector);
      const instruction = await this.page.$eval(
        translationInstructionSelector,
        el => el.textContent?.trim()
      );
      if (
        instruction?.startsWith(`Please translate the given ${contentType} `)
      ) {
        showMessage(`Reached the ${contentType} item after ${skips} skips.`);
        return;
      }
      instructionsSeen.push(instruction);

      // The last item carries no Skip link, so running out of items is
      // reported as such rather than as a selector timeout.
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

    await this.expectElementToBeVisible(textToTranslateContainerSelector);
    await this.expectElementToBeVisible(translationInstructionSelector);
    const finalInstruction = await this.page.$eval(
      translationInstructionSelector,
      el => el.textContent?.trim()
    );
    if (
      finalInstruction?.startsWith(`Please translate the given ${contentType} `)
    ) {
      showMessage(`Reached the ${contentType} item after ${maxSkips} skips.`);
      return;
    }
    instructionsSeen.push(finalInstruction);
    throw new Error(
      `No ${contentType} item was reached within ${maxSkips} skips. ` +
        `Items seen: ${instructionsSeen.join(' | ')}.`
    );
  }

  /**
   * Saves the current translation and waits for the next item or modal close.
   * @param {string} expectedToastMessage - The toast the save is expected to raise.
   * @returns {Promise<boolean>} True if more items remain, false if modal closed.
   */
  async saveTranslationAndMoveToNextItem(
    expectedToastMessage?: string
  ): Promise<boolean> {
    await this.expectElementToBeVisible(textToTranslateContainerSelector);
    const moreItemsRemain = await this.isElementVisible(
      skipTranslationButtonSelector,
      true,
      skipLinkProbeTimeoutMsecs
    );

    const translationIndexAttribute = 'data-translation-index';
    const indexedSourceContainer = this.page.locator(
      `${textToTranslateContainerSelector}[${translationIndexAttribute}]`
    );
    let previousIndex: number | null = null;
    if ((await indexedSourceContainer.count()) > 0) {
      const currentIndexAttr = await indexedSourceContainer.getAttribute(
        translationIndexAttribute
      );
      if (currentIndexAttr === null || !/^\d+$/.test(currentIndexAttr)) {
        throw new Error(
          `Expected a numeric translation index, got "${currentIndexAttr}".`
        );
      }
      previousIndex = Number(currentIndexAttr);
    }

    const textToTranslate = this.page
      .locator(textToTranslateContainerSelector)
      .first();
    const previousSourceHandle =
      previousIndex === null ? await textToTranslate.elementHandle() : null;
    const previousSourceText =
      previousIndex === null
        ? (await textToTranslate.textContent())?.trim() ?? ''
        : '';
    const instructionLocator = this.page
      .locator('.oppia-translatable-text-section strong')
      .first();
    const previousInstructionText =
      previousIndex === null && (await instructionLocator.count()) > 0
        ? (await instructionLocator.textContent())?.trim() ?? ''
        : '';

    const editorLocator = this.page
      .locator('.e2e-test-state-translation-editor schema-based-editor')
      .first();
    const previousEditorHandle =
      previousIndex === null && (await editorLocator.count()) > 0
        ? await editorLocator.elementHandle()
        : null;

    await this.expectTextContentToBe(
      `${saveTranslationButtonSelector} span:not([hidden])`,
      moreItemsRemain ? 'Save and translate another' : 'Save and close'
    );
    // Wait for the translation submission POST to complete, then verify
    // Angular has actually advanced the modal to the next item (or closed it).
    const suggestionResponsePromise = this.page.waitForResponse(
      response =>
        response.url().includes('/suggestionhandler/') &&
        response.request().method() === 'POST'
    );
    await this.clickOnElementWithSelector(saveTranslationButtonSelector);
    // Move the pointer away so it cannot hover over the toast and pause its
    // auto-dismiss timer.
    await this.page.mouse.move(0, 0);
    const suggestionResponse = await suggestionResponsePromise;
    expect(suggestionResponse.ok()).toBe(true);

    if (expectedToastMessage) {
      await this.expectToastMessage(expectedToastMessage);
    }

    if (!moreItemsRemain) {
      if (previousSourceHandle) {
        await previousSourceHandle.dispose();
      }
      if (previousEditorHandle) {
        await previousEditorHandle.dispose();
      }
      await this.expectElementToBeVisible(
        translateTextModalHeaderContainerSelector,
        false
      );
      return false;
    }

    if (previousIndex !== null) {
      await expect(indexedSourceContainer).toHaveAttribute(
        translationIndexAttribute,
        String(previousIndex + 1)
      );
    } else {
      if (previousEditorHandle) {
        await this.page.waitForFunction(
          (el: Element) => !el.isConnected,
          previousEditorHandle
        );
        await previousEditorHandle.dispose();
      }
      if (previousSourceHandle) {
        await this.page.waitForFunction(
          ({
            el,
            containerSelector,
            prevSourceText,
            prevInstructionText,
          }: {
            el: Element;
            containerSelector: string;
            prevSourceText: string;
            prevInstructionText: string;
          }) => {
            if (!el.isConnected) {
              return true;
            }
            const currentContainer = document.querySelector(containerSelector);
            const currentSourceText =
              currentContainer?.textContent?.trim() ?? '';
            const currentInstructionText =
              document
                .querySelector('.oppia-translatable-text-section strong')
                ?.textContent?.trim() ?? '';
            return (
              currentSourceText !== prevSourceText ||
              currentInstructionText !== prevInstructionText
            );
          },
          {
            el: previousSourceHandle,
            containerSelector: textToTranslateContainerSelector,
            prevSourceText: previousSourceText,
            prevInstructionText: previousInstructionText,
          }
        );
        await previousSourceHandle.dispose();
      }
    }

    await this.expectElementToBeVisible(textToTranslateContainerSelector);
    await this.expectElementToBeVisible(
      `${saveTranslationButtonSelector} span:not([hidden])`
    );
    return true;
  }

  /**
   * Submits one translation and returns to the opportunity list.
   * @param {string} expectedToastMessage - The expected submission confirmation.
   */
  async saveTranslationAndCloseModal(
    expectedToastMessage: string
  ): Promise<void> {
    if (await this.saveTranslationAndMoveToNextItem(expectedToastMessage)) {
      await this.closeTranslateTextModal();
    }
  }

  /**
   * Navigates to the "Translate Text" tab of the Contributor Dashboard
   * and applies the target language, topic, and optional content type filters.
   * @param {string} language - Target translation language.
   * @param {string} topicName - Topic name to filter by.
   * @param {CONTENT_TYPE_FILTER} contentType - Optional content type filter option.
   */
  async navigateToTranslateTextTab(
    language: string,
    topicName: string,
    contentType?: CONTENT_TYPE_FILTER
  ): Promise<void> {
    if (!this.page.url().includes('/contributor-dashboard')) {
      await this.goto(testConstants.URLs.ContributorDashboard);
      await this.waitForPageToFullyLoad();
    }
    // Parking the pointer at the page origin closes any navbar dropdown
    // menu that may have opened when closing a modal near the top bar.
    await this.page.mouse.move(0, 0);
    const contributor = new Contributor(this.page);
    await contributor.switchToTabInContributionDashboard('Translate Text');
    await contributor.selectLanguageFilter(language);
    await this.selectSubjectInTranslateTextTab(topicName);
    if (contentType) {
      await contributor.selectContentTypeFilter(contentType);
    }
  }

  /**
   * Submits translations for a lesson's metadata items (title, objective, optional tag).
   * @param {string} language - Target translation language.
   * @param {string} topicName - Topic the lesson belongs to.
   * @param {string} chapterName - Chapter title.
   * @param {string} lessonSubheading - Opportunity subheading.
   * @param {object} metadata - The translated title, objective, and optional tag.
   */
  async submitLessonMetadataTranslations(
    language: string,
    topicName: string,
    chapterName: string,
    lessonSubheading: string,
    metadata: {
      title: string;
      objective: string;
      tag?: string;
    }
  ): Promise<void> {
    await this.navigateToTranslateTextTab(
      language,
      topicName,
      CONTENT_TYPE_FILTER.LESSONS
    );
    await this.clickOnTranslateButtonInTranslateTextTab(
      chapterName,
      lessonSubheading
    );

    await this.skipToTranslationItemOfContentType('title', 15);
    await this.typeTextInTranslationInput(metadata.title);
    await this.saveTranslationAndMoveToNextItem();

    await this.skipToTranslationItemOfContentType('objective', 15);
    await this.typeTextInTranslationInput(metadata.objective);

    if (metadata.tag) {
      await this.saveTranslationAndMoveToNextItem(
        'Submitted translation for review.'
      );
      await this.skipToTranslationItemOfContentType('tag', 15);
      await this.typeTextInTranslationInput(metadata.tag);
    }

    await this.saveTranslationAndCloseModal(
      'Submitted translation for review.'
    );
  }

  /**
   * Submits translations for a skill's translatable items.
   * @param {string} language - Target translation language.
   * @param {string} topicName - Topic the skill belongs to.
   * @param {string} skillName - Skill description.
   * @param {string} skillSubheading - Opportunity subheading.
   * @param {Array} items - Items to translate.
   */
  async submitSkillTranslations(
    language: string,
    topicName: string,
    skillName: string,
    skillSubheading: string,
    items: {
      type: string;
      text: string;
      html: boolean;
    }[]
  ): Promise<void> {
    await this.navigateToTranslateTextTab(
      language,
      topicName,
      CONTENT_TYPE_FILTER.SKILLS
    );

    for (const item of items) {
      await this.clickOnTranslateButtonInTranslateTextTab(
        skillName,
        skillSubheading
      );
      await this.skipToTranslationItemOfContentType(item.type, 15);
      if (item.html) {
        await new Contributor(this.page).typeTextForRTE(item.text);
      } else {
        await this.typeTextInTranslationInput(item.text);
      }
      await this.saveTranslationAndCloseModal(
        'Submitted translation for review.'
      );
    }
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
