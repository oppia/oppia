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
 * @fileoverview Utility class for translation submitter.
 */

import {ElementHandle, Page} from '@playwright/test';
import {showMessage} from '../common/show-message';
import testConstants from '../common/test-constants';
import {CONTENT_TYPE_FILTER, Contributor} from './contributor';

// Contribution Dashboard > Translate Text Tab Selectors.
const topicSelector = '.e2e-test-topic-selector';
const selectedTopicSelector = '.e2e-test-topic-selector-selected';
const topicOptionSelector = '.e2e-test-topic-selector-option';
const opportunityItemSelector = '.e2e-test-opportunity-list-item';
const opportunityItemHeadingSelector =
  '.e2e-test-opportunity-list-item-heading';
const opportunitySubHeadingSelector =
  '.e2e-test-opportunity-list-item-subheading';
const opportunityTranslateButtonSelector =
  '.e2e-test-opportunity-list-item-button';
const translateTextModalHeaderContainerSelector =
  '.e2e-test-translate-text-header-container';
const textToTranslateContainerSelector = '.oppia-text-to-translate-container';
const skipTranslationButtonSelector = '.e2e-test-skip-translation-button';
const closeModalButtonSelector = '.e2e-test-close-modal-button';
const textInputSelector = '.e2e-test-text-input';
const rteEditorBodySelector = '.e2e-test-rte';

// The instruction line naming the content type being translated and the single
// save button whose label depends on whether more items remain.
const translationInstructionSelector =
  '.oppia-translatable-text-section strong';
const saveTranslationButtonSelector = '.e2e-test-save-button';

// How long to wait when checking whether the current item still offers a Skip
// link. The link's presence is decided by the item already on screen rather
// than by a pending request, so this only has to cover a render.
const skipLinkProbeTimeoutMsecs = 2000;

// Number of times a translate button click is attempted before giving up, and
// how long each attempt waits for the translation modal to open. The product of
// the two is kept at the default 30 second selector timeout.
const translateButtonClickAttempts = 3;
const translateModalTimeoutMsecs = 10000;

export class TranslationSubmitter extends Contributor {
  /**
   * Clicks on the skip translation button in the translation modal.
   * This will skip the current translation and load the next one.
   */
  async clickOnSkipTranslationButton(): Promise<void> {
    await this.expectElementToBeVisible(textToTranslateContainerSelector);
    const preClickContent = await this.page.evaluate((sel: string) => {
      return document.querySelector(sel)?.textContent;
    }, textToTranslateContainerSelector);

    await this.expectElementToBeVisible(skipTranslationButtonSelector);
    await this.clickOnElementWithSelector(skipTranslationButtonSelector);

    // Verify that the text to translate container is updated.
    await this.page.waitForFunction(
      ([sel, htmlContent]: [string, string]) => {
        const content = document.querySelector(sel)?.textContent;
        return content !== htmlContent;
      },
      [textToTranslateContainerSelector, preClickContent ?? ''] as [
        string,
        string,
      ]
    );
  }

  /**
   * Clicks on the translate button in the translation modal.
   * @param {string} chapterName - The name of the chapter.
   * @param {string} storyName - The name of the story.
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
      // mouseleave. Parking the pointer at the page origin fires the mouseleave
      // that closes any lingering menu before clicking.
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

      // Click on translate button in the opportunity item.
      const translateButton = await opportunityItem.waitForSelector(
        opportunityTranslateButtonSelector
      );
      if (!translateButton) {
        throw new Error(
          `Translate button for chapter ${chapterName} and story ${storyName} not found.`
        );
      }
      if (this.isViewportAtMobileWidth()) {
        // Aligning the button with the bottom of the viewport keeps it clear of
        // the header, and dispatching the click directly avoids interception.
        await translateButton.evaluate(el => el.scrollIntoView({block: 'end'}));
        await this.waitForElementToStabilize(translateButton);
        await translateButton.evaluate(el => (el as HTMLElement).click());
      } else {
        await this.clickOnElement(translateButton);
      }

      // Verify that the translation editor is opened.
      try {
        await this.page.waitForSelector(
          translateTextModalHeaderContainerSelector,
          {state: 'visible', timeout: translateModalTimeoutMsecs}
        );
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
   * Closes the translation modal.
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
    await this.expectElementToBeVisible(topicSelector);
    await this.clickOnElementWithSelector(topicSelector);

    // Find the subject option in the dropdown.
    let subjectOption: ElementHandle<Element> | null = null;
    await this.expectElementToBeVisible(topicOptionSelector);
    for (const option of await this.page.$$(topicOptionSelector)) {
      const optionText = await option.evaluate(el =>
        el.querySelector('.e2e-test-topic-name')?.textContent?.trim()
      );
      if (optionText?.includes(subject)) {
        subjectOption = option;
        break;
      }
    }

    if (!subjectOption) {
      throw new Error(`Subject ${subject} not found.`);
    }

    // Click on the subject option.
    await subjectOption.click();

    // Verify subject is selected.
    await this.expectTextContentToContain(selectedTopicSelector, subject);
  }

  /**
   * Types the given text by simulating keyboard events. Only clicks on the
   * RTE editor if it is not already focused.
   * @param {string} text - The text to type in the RTE editor.
   */
  async typeTextForRTE(text: string): Promise<void> {
    await this.expectElementToBeVisible(rteEditorBodySelector);
    const initialHTMLContent = await this.page.$eval(
      rteEditorBodySelector,
      el => (el as HTMLElement).textContent
    );
    const isRTEFocused = await this.isElementVisible(
      `${rteEditorBodySelector}.cke_focus`,
      true,
      5000
    );
    if (!isRTEFocused) {
      await this.clickOnElementWithSelector(rteEditorBodySelector);
    }

    // Type the text in the RTE editor.
    await this.page.keyboard.type(`${text}\n`);

    // Post-checks.
    await this.page.waitForFunction(
      ([selector, initialContent]: [string, string]) => {
        const element = document.querySelector(selector);
        return element?.textContent !== initialContent;
      },
      [rteEditorBodySelector, initialHTMLContent ?? ''] as [string, string]
    );
  }

  /**
   * Checks if the translation opportunity is present or not.
   * @param {string} heading - The expected heading of the translation opportunity.
   * @param {string} subheading - The expected subheading of the translation opportunity.
   * @param {boolean} visible - Whether the translation opportunity should be visible or not.
   * @returns {Promise<ElementHandle | null>} The opportunity element, if found.
   */
  async expectTranslationOpportunityToBePresentInTranslateTextTab(
    heading: string,
    subheading: string,
    visible: boolean = true
  ): Promise<ElementHandle | null> {
    const translationOpportunitiesPresent = await this.isElementVisible(
      opportunityItemSelector
    );

    if (!translationOpportunitiesPresent) {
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
          [opportunityItemHeadingSelector, opportunitySubHeadingSelector] as [
            string,
            string,
          ]
        );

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
        return opportunityItemElement;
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
    for (let skips = 0; skips <= maxSkips; skips++) {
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
    const contentBeforeSave = await this.page.$eval(
      textToTranslateContainerSelector,
      el => el.textContent
    );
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
    // Move the pointer away so it cannot hover over the toast and pause its
    // auto-dismiss timer.
    await this.page.mouse.move(0, 0);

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

    // The source block is taken out of the DOM while the translation uploads,
    // so requiring it back with different text proves the next item has
    // arrived rather than the saved one still being on screen.
    await this.page.waitForFunction(
      ([selector, previousContent]: [string, string]) => {
        const element = document.querySelector(selector);
        return element !== null && element.textContent !== previousContent;
      },
      [textToTranslateContainerSelector, contentBeforeSave ?? ''] as [
        string,
        string,
      ]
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
    await this.switchToTabInContributionDashboard('Translate Text');
    await this.selectLanguageFilter(language);
    await this.selectSubjectInTranslateTextTab(topicName);
    if (contentType) {
      await this.selectContentTypeFilter(contentType);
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
        await this.typeTextForRTE(item.text);
      } else {
        await this.typeTextInTranslationInput(item.text);
      }
      await this.saveTranslationAndCloseModal(
        'Submitted translation for review.'
      );
    }
  }
}

export const TranslationSubmitterFactory = (
  page: Page
): TranslationSubmitter => {
  return new TranslationSubmitter(page);
};
