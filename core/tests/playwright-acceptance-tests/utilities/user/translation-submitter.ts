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
import testConstants from '../common/test-constants';
import {
  CONTENT_TYPE_FILTER,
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

const closeModalButtonSelector = '.e2e-test-close-modal-button';

// The instruction line naming the content type being translated and the single
// save button whose label depends on whether more items remain.
const translationInstructionSelector =
  '.oppia-translatable-text-section strong';
const saveTranslationButtonSelector = '.e2e-test-save-button';

// How long to wait when checking whether the current item still offers a Skip
// link. The link's presence is decided by the item already on screen rather
// than by a pending request, so this only has to cover a render.
const skipLinkProbeTimeoutMsecs = 2000;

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
