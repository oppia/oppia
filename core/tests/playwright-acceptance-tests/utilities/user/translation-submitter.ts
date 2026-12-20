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

import {Page, ElementHandle} from '@playwright/test';
import {showMessage} from '../common/show-message';
import {Contributor} from './contributor';

// Contribution Dashboard > Translate Text Tab Selectors.
const opportunityItemSelector = '.e2e-test-opportunity-list-item';
const opportunityItemHeadingSelector =
  '.e2e-test-opportunity-list-item-heading';
const opportunitySubHeadingSelector =
  '.e2e-test-opportunity-list-item-subheading';
const opportunityTranslateButtonSelector =
  '.e2e-test-opportunity-list-item-button';
const translateTextModalHeaderContainerSelector =
  '.e2e-test-translate-text-header-container';
const autoTranslateButtonSelector = '.e2e-test-auto-translate-button';

// Number of times a translate button click is attempted before giving up, and
// how long each attempt waits for the translation modal to open. The product of
// the two is kept at the default 30 second selector timeout.
const translateButtonClickAttempts = 3;
const translateModalTimeoutMsecs = 10000;

export class TranslationSubmitter extends Contributor {
  /**
   * TODO(#22539): Below function is duplicate of expectOpportunityToBePresent
   * in contributor.ts. Once fixed, combine these functions.
   * Checks if the translation opportunity is visible and matches the expected values.
   * @param {string} heading - The expected heading of the translation opportunity.
   * @param {string} subheading - The expected subheading of the translation opportunity.
   * @param {boolean} visible - Whether the translation opportunity should be visible or not.
   * @returns {Promise<ElementHandle<Element> | null>} The opportunity element, if found.
   */
  async expectTranslationOpportunityToBePresentInTranslateTextTab(
    heading: string,
    subheading: string,
    visible: boolean = true
  ): Promise<ElementHandle<Element> | null> {
    const translationOpportunitiesPresent = await this.isElementVisible(
      opportunityItemSelector
    );

    // Handle the case where the translation opportunity is not present.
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

    // Get the opportunity item element.
    const opportunityItems = await this.page.$$(opportunityItemSelector);
    for (const opportunityItemElement of opportunityItems) {
      const {headingTitle, headingText, subheadingTitle, subheadingText} =
        await opportunityItemElement.evaluate(
          (
            el: Element,
            {headingSel, subheadingSel}: {headingSel: string; subheadingSel: string}
          ) => {
            const headingEl = el.querySelector(headingSel);
            const subheadingEl = el.querySelector(subheadingSel);
            return {
              headingTitle: headingEl?.getAttribute('title')?.trim(),
              headingText: headingEl?.textContent?.trim(),
              subheadingTitle: subheadingEl?.getAttribute('title')?.trim(),
              subheadingText: subheadingEl?.textContent?.trim(),
            };
          },
          {
            headingSel: opportunityItemHeadingSelector,
            subheadingSel: opportunitySubHeadingSelector,
          }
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
      // mouseleave. The pointer is virtual and stays wherever the last native
      // click left it, so one of those menus can still be hanging open over
      // the opportunity list, which puts its own markup at the centre of the
      // translate button and fails the clickability check below. Parking the
      // pointer at the page origin fires the mouseleave that closes it.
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
        // the header so that the clickability check below can pass.
        await translateButton.evaluate(el => el.scrollIntoView({block: 'end'}));
        await this.waitForElementToStabilize(translateButton);
        await this.waitForElementToBeClickable(translateButton);
        // Clicking directly on the element prevents the sticky header from
        // intercepting a viewport-centered mouse click.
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
   * Clicks on the auto-translate button in the translation modal.
   */
  async clickOnAutoTranslateButton(): Promise<void> {
    await this.clickOnElementWithSelector(autoTranslateButtonSelector);
  }
}

export const TranslationSubmitterFactory = (
  page: Page
): TranslationSubmitter => {
  return new TranslationSubmitter(page);
};
