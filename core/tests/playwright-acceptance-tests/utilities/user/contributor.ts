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
 * @fileoverview Contributor users utility file. It contains the functions
 * common to all the users of the contributor dashboard.
 */

import {ElementHandle, expect, Locator, Page} from '@playwright/test';
import {showMessage} from '../common/show-message';
import {ExplorationEditor} from './exploration-editor';

// Contributor dashboard selectors.
const contributionTabSelector = '.e2e-test-contribution-tab';
const activeTabNameSelector = '.e2e-test-active-tab-name';

// Contribution opportunities selectors shared by contributor roles.
export const opportunityItemSelector = '.e2e-test-opportunity-list-item';
export const opportunityItemHeadingSelector =
  '.e2e-test-opportunity-list-item-heading';
export const opportunitySubHeadingSelector =
  '.e2e-test-opportunity-list-item-subheading';
export const opportunityTranslateButtonSelector =
  '.e2e-test-opportunity-list-item-button';

// Contributor dashboard > My Contributions selectors.
const contributionTabClass = 'e2e-test-contribution-tab';
const activeElementClass = 'e2e-test-active';
const activeNavbarButtonClass = 'oppia-contributions-active-navbar';

const viewDropdownSelector = '.e2e-test-mobile-contribution-dropdown';
const viewDropdownOptionClass = 'e2e-test-mobile-contribution-dropdown-option';

// Contribution dashboard filters.
const topicSelector = '.e2e-test-topic-selector';
const selectedTopicSelector = '.e2e-test-topic-selector-selected';
const topicOptionSelector = '.e2e-test-topic-selector-option';

const mobileElementSelector = '.e2e-test-mobile-element';
const desktopElementSelector = '.e2e-test-desktop-element';

// Language filter selectors.
const languageSelector = '.e2e-test-language-selector';
const selectedLanguageSelector = '.e2e-test-language-selector-selected';
const featuredLanguageOptionSelector = '.e2e-test-featured-language';
const languageOptionSelector = '.e2e-test-language-selector-option';

// Badge selectors.
const desktopBadgeContainerSelector = '.e2e-test-desktop-badge-container';
const mobileBadgeContainerSelector = '.e2e-test-mobile-badge-container';
const badgeSelector = '.e2e-test-badge';
const badgeValueSelector = '.e2e-test-badge-value';
const badgeCaptionSelector = '.e2e-test-badge-caption';
const badgeLanguageSelector = '.e2e-test-badge-language';

// Contribution statistics and review selectors.
const desktopStatsRowSelector = 'tr';
const desktopStatsCellSelector = 'td';
const mobileStatsRowSelector = '.e2e-test-mobile-stats-row';
const mobileStatsCellSelector = '.e2e-test-mobile-stats-cell';
const rteEditorBodySelector = '.e2e-test-rte';
const paginationButtonPreviousSelector = '.e2e-test-pagination-button-previous';
const paginationButtonNextSelector = '.e2e-test-pagination-button-next';
const reviewContentContainerSelector = '.e2e-test-review-content-container';
const opportunityStatusLabelSelector = '.e2e-test-opportunity-list-item-label';
const reviewCommentTextareaSelector = '.e2e-test-suggestion-review-message';
const rteDisplaySelector = '.e2e-test-state-content-display';
const selectedEntityTypeSelector = '.e2e-test-entity-type-selector-selected';
const entityTypeOptionSelector = '.e2e-test-entity-type-selector-option';
const dropdownStateProbeTimeoutMsecs = 2000;

/**
 * The options offered by the "Content Type" filter on the "Translate Text" and
 * "Review Translations" tabs.
 */
export enum CONTENT_TYPE_FILTER {
  ALL = 'All',
  LESSONS = 'Lessons',
  SKILLS = 'Skills',
}

export class Contributor extends ExplorationEditor {
  /**
   * Verifies the enabled state of a review pagination button.
   */
  async expectPaginationButtonToBeDisabled(
    button: 'previous' | 'next',
    disabled: boolean = true
  ): Promise<void> {
    const selector =
      button === 'previous'
        ? paginationButtonPreviousSelector
        : paginationButtonNextSelector;
    const paginationButton = this.page.locator(selector);
    await expect(paginationButton).toBeVisible();
    if (disabled) {
      await expect(paginationButton).toBeDisabled();
    } else {
      await expect(paginationButton).toBeEnabled();
    }
  }

  /**
   * Moves between review cards and waits for the card content to change.
   */
  async clickOnPaginationButton(button: 'previous' | 'next'): Promise<void> {
    const content = this.page.locator(reviewContentContainerSelector);
    const previousContent = await content.textContent();
    const selector =
      button === 'previous'
        ? paginationButtonPreviousSelector
        : paginationButtonNextSelector;
    await this.page.locator(selector).click();
    await expect(content).not.toHaveText(previousContent ?? '');
  }

  /**
   * Types text into the currently focused rich-text editor.
   *
   * The translation editor is a contenteditable CKEditor surface, so using
   * keyboard input keeps Angular's change detection and editor events intact.
   */
  async typeTextForRTE(text: string): Promise<void> {
    const editor = this.page.locator(rteEditorBodySelector).first();
    await expect(editor).toBeVisible();
    await editor.click();
    await this.page.keyboard.type(`${text}\n`);
    await expect(editor).toContainText(text);
  }

  /**
   * Clicks the language filter dropdown.
   */
  async clickOnLanguageFilterDropdown(): Promise<void> {
    await this.clickOnElementWithSelector(languageSelector);
    await this.waitForPageToFullyLoad();
    await this.expectElementToBeVisible(languageOptionSelector);
  }

  /**
   * Filters content by topic.
   * @param {string} topicName - The name of the topic to filter by.
   */
  async filterContentByTopic(topicName: string): Promise<void> {
    await this.clickOnElementWithSelector(topicSelector);

    await this.expectElementToBeVisible(topicOptionSelector);
    const optionElements = await this.page.$$(topicOptionSelector);
    let optionElement: ElementHandle<Element> | null = null;

    for (const option of optionElements) {
      const optionText = await option.evaluate(el =>
        el.querySelector('.e2e-test-topic-name')?.textContent?.trim()
      );
      if (optionText === topicName) {
        optionElement = option;
        break;
      }
    }

    if (!optionElement) {
      throw new Error(`Option ${topicName} not found.`);
    }

    await optionElement.click();

    await this.expectTextContentToBe(selectedTopicSelector, topicName);
  }

  /**
   * Selects the given language from the language filter.
   *
   * @param {string} language - The language to select.
   */
  async selectLanguageFilter(language: string): Promise<void> {
    await this.clickOnLanguageFilterDropdown();

    const languageOptions = this.page.locator(
      `${featuredLanguageOptionSelector}, ${languageOptionSelector}`
    );

    const matchingOption = languageOptions.filter({hasText: language}).first();

    await matchingOption.waitFor({state: 'visible'});
    await matchingOption.click();

    await this.expectTextContentToContain(selectedLanguageSelector, language);
  }

  /**
   * Waits for the opportunity list DOM to stop changing for 200 ms.
   */
  private async waitForOpportunityListToStabilize(): Promise<void> {
    let previousElementIds: string[] = [];
    let opportunityItemListChanged = true;
    const stabilizationTimeout = Date.now() + 30000;

    // TODO(#23395): Currently, the opportunity list is refreshed after the
    // page is loaded. This causes the test to fail. We are using a workaround
    // for now, by waiting for the opportunity list to be loaded.
    // Once the issue is fixed, remove the following do-while loop.
    do {
      if (Date.now() >= stabilizationTimeout) {
        throw new Error('Timed out waiting for opportunity list to stabilize.');
      }
      await this.page.waitForTimeout(200);

      let currentElementIds: string[];
      try {
        currentElementIds = await this.page.evaluate((selector: string) => {
          const elements = document.querySelectorAll(selector);
          return Array.from(elements).map((el, index) => {
            return el.textContent?.trim() || `element-${index}`;
          });
        }, opportunityItemSelector);
      } catch (error) {
        // The page may still be navigating (e.g. after using the navbar to
        // open the contributor dashboard), which destroys the execution
        // context. In that case, we check the list again in the next
        // iteration.
        showMessage(`Opportunity list is not ready yet: ${error}`);
        previousElementIds = [];
        continue;
      }

      opportunityItemListChanged =
        previousElementIds.length !== currentElementIds.length ||
        !previousElementIds.every(
          (id, index) => id === currentElementIds[index]
        );

      previousElementIds = currentElementIds;
    } while (opportunityItemListChanged);
  }

  /**
   * Finds the visible opportunity item matching heading and subheading.
   * @param {string} heading - The expected heading of the opportunity.
   * @param {string} subheading - The expected subheading of the opportunity.
   * @returns {Promise<ElementHandle<Element> | null>} The matching element, or null.
   */
  private async findOpportunityItem(
    heading: string,
    subheading: string
  ): Promise<ElementHandle<Element> | null> {
    const opportunityItems = await this.page.$$(opportunityItemSelector);
    for (const opportunityItemElement of opportunityItems) {
      try {
        const isVisible = await opportunityItemElement.evaluate(
          (el: Element) => {
            const htmlEl = el as HTMLElement;
            return (
              !htmlEl.closest('[hidden]') &&
              getComputedStyle(htmlEl).display !== 'none' &&
              getComputedStyle(htmlEl).visibility !== 'hidden'
            );
          }
        );
        if (!isVisible) {
          continue;
        }

        const {headingTitle, headingText, subheadingTitle, subheadingText} =
          await opportunityItemElement.evaluate(
            (
              el: Element,
              selectors: {headingSel: string; subheadingSel: string}
            ) => {
              const headingEl = el.querySelector(selectors.headingSel);
              const subheadingEl = el.querySelector(selectors.subheadingSel);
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
        const matchesSubheading =
          subheadingTitle?.includes(subheading) ||
          subheadingText?.includes(subheading);

        if (matchesHeading && matchesSubheading) {
          return opportunityItemElement;
        }
      } catch {
        // The element may have detached during a list re-render; skip it and
        // continue scanning the remaining elements.
        continue;
      }
    }
    return null;
  }

  /**
   * Checks if the opportunity is visible and matches the expected values.
   * @param {string} heading - The expected heading of the opportunity.
   * @param {string} subheading - The expected subheading of the opportunity.
   * @param {boolean} visible - Whether the opportunity should be visible or not.
   * @returns {Promise<ElementHandle<Element> | null>} The opportunity element, if found.
   */
  async expectOpportunityToBePresent(
    heading: string,
    subheading: string,
    visible: boolean = true
  ): Promise<ElementHandle<Element> | null> {
    await this.waitForNetworkIdle();
    await this.isElementVisible(opportunityItemSelector);

    const scanningTimeout = Date.now() + 30000;
    if (!visible) {
      while (Date.now() < scanningTimeout) {
        await this.waitForOpportunityListToStabilize();
        const opportunityItemElement = await this.findOpportunityItem(
          heading,
          subheading
        );
        if (opportunityItemElement === null) {
          showMessage(
            `Success: Opportunity for ${heading} in ${subheading} not found.`
          );
          return null;
        }
        await this.page.waitForTimeout(200);
      }

      const opportunityItemElement = await this.findOpportunityItem(
        heading,
        subheading
      );
      const opportunityItemSubHeading = await opportunityItemElement?.evaluate(
        (el: Element, sel: string) =>
          el.querySelector(sel)?.textContent?.trim(),
        opportunitySubHeadingSelector
      );
      throw new Error(
        `Failure: Opportunity for ${heading} in ${opportunityItemSubHeading || subheading} was found.`
      );
    }

    // The opportunity list can be refreshed after it has been rendered (see
    // #23395), so a single scan may run against a stale list that does not
    // contain the target opportunity yet. Keep scanning until it appears.
    while (Date.now() < scanningTimeout) {
      await this.waitForOpportunityListToStabilize();
      const opportunityItemElement = await this.findOpportunityItem(
        heading,
        subheading
      );
      if (opportunityItemElement !== null) {
        return opportunityItemElement;
      }
      await this.page.waitForTimeout(200);
    }

    throw new Error(`Opportunity for ${heading} in ${subheading} not found.`);
  }

  /**
   * Verifies, with automatic retries, whether an opportunity card is shown.
   *
   * Unlike expectOpportunityToBePresent, this keeps retrying until the list
   * re-renders after a filter change, so it is safe right after filtering.
   *
   * @param {string} heading - The heading of the opportunity.
   * @param {string} subheading - The subheading of the opportunity.
   * @param {boolean} visible - Whether the opportunity should be shown.
   */
  async expectOpportunityCardToBeVisible(
    heading: string,
    subheading: string,
    visible: boolean = true
  ): Promise<void> {
    const opportunityCards = this.page
      .locator(opportunityItemSelector)
      .filter({
        has: this.page
          .locator(opportunityItemHeadingSelector)
          .filter({hasText: heading}),
      })
      .filter({
        has: this.page
          .locator(opportunitySubHeadingSelector)
          .filter({hasText: subheading}),
      });

    if (visible) {
      await expect(opportunityCards.first()).toBeVisible();
    } else {
      await expect(opportunityCards).toHaveCount(0);
    }
  }

  /**
   * Navigates to the tab in the My Contributions tab.
   * @param {string} tabName - The name of the tab to navigate to.
   */
  async navigateToTabInMyContributions(
    tabName: 'Contribution Stats' | 'Badges' | 'Review Questions'
  ): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      await this.waitForPageToFullyLoad();
      await this.expectElementToBeVisible(viewDropdownSelector);
      await this.page.waitForFunction((selector: string) => {
        const element = document.querySelector(selector);
        return element && element.textContent !== '';
      }, viewDropdownSelector);
      await this.clickOnElementWithSelector(viewDropdownSelector);

      const optionElement = await this.expectElementToBeVisible(
        `xpath=//*[contains(@class, "${viewDropdownOptionClass}") and contains(text(), "${tabName}")]`
      );
      if (!optionElement) {
        throw new Error(`Option ${tabName} not found.`);
      }
      await this.clickOnElement(optionElement);

      await this.expectTextContentToBe(viewDropdownSelector, tabName);
    } else {
      const tabXPath = `//button[contains(@class, "${contributionTabClass}") and contains(text(), "${tabName}")]`;

      const tabElement = await this.expectElementToBeVisible(
        `xpath=${tabXPath}`
      );
      if (!tabElement) {
        throw new Error(`Tab ${tabName} not found in the contributions tab.`);
      }
      await this.clickOnElement(tabElement);

      // Verify that the tab is active. The review tabs don't have the
      // e2e-test-active class, so we also accept the active navbar class.
      await this.expectElementToBeVisible(
        `xpath=${tabXPath}[contains(@class, "${activeElementClass}") or contains(@class, "${activeNavbarButtonClass}")]`
      );
    }
    showMessage(`Navigated to ${tabName} tab in My Contributions.`);
  }

  /**
   * Checks if the badge is present or not.
   * @param {string} expectedBadgeValue - The expected value of the badge.
   * @param {string} expectedBadgeCaption - The expected caption of the badge.
   * @param {string | null} expectedBadgeLanguage - The expected language of the badge.
   */
  async expectBadgesToContain(
    expectedBadgeValue: string,
    expectedBadgeCaption: string,
    expectedBadgeLanguage: string | null = null
  ): Promise<void> {
    const viewBasedBadgeSelector = this.isViewportAtMobileWidth()
      ? `${mobileBadgeContainerSelector} ${badgeSelector}`
      : `${desktopBadgeContainerSelector} ${badgeSelector}`;
    // Wait until the badges are visible, so we only check what the user can see.
    await this.expectElementToBeVisible(viewBasedBadgeSelector);

    // The badges list may be re-rendered (e.g. after changing the badge
    // type), so we wait until the expected badge is found.
    try {
      await this.page.waitForFunction(
        ({
          selector,
          value,
          caption,
          language,
          selectors,
        }: {
          selector: string;
          value: string;
          caption: string;
          language: string | null;
          selectors: {value: string; caption: string; language: string};
        }) =>
          Array.from(document.querySelectorAll(selector)).some(badge => {
            const getText = (sel: string): string | undefined =>
              badge.querySelector(sel)?.textContent?.trim();
            return (
              getText(selectors.value) === value &&
              getText(selectors.caption) === caption &&
              (!language || getText(selectors.language) === language)
            );
          }),
        {
          selector: viewBasedBadgeSelector,
          value: expectedBadgeValue,
          caption: expectedBadgeCaption,
          language: expectedBadgeLanguage,
          selectors: {
            value: badgeValueSelector,
            caption: badgeCaptionSelector,
            language: badgeLanguageSelector,
          },
        },
        {timeout: 10000}
      );
    } catch (error) {
      throw new Error(
        `Badge "${expectedBadgeValue} ${expectedBadgeCaption}" not found.\n` +
          `Original error: ${error}`
      );
    }
    showMessage(
      `Badge "${expectedBadgeValue} ${expectedBadgeCaption}" is present.`
    );
  }

  /**
   * Selects the badge type in the contribution dashboard (mobile view only).
   * @param {string} badgeType - The badge type to select.
   */
  async selectBadgeTypeInMobileView(
    badgeType: 'Translation' | 'Question'
  ): Promise<void> {
    if (!this.isViewportAtMobileWidth()) {
      showMessage(
        "Skipping selecting badge type in mobile view as it's not required in desktop view"
      );
      return;
    }

    await this.clickOnElementWithSelector(topicSelector);
    await this.expectElementToBeVisible(topicOptionSelector);

    const badgeOption = await this.expectElementToBeVisible(
      `xpath=//*[normalize-space(.)='${badgeType}']`
    );
    if (!badgeOption) {
      throw new Error(`Badge type ${badgeType} not found.`);
    }
    await this.clickOnElement(badgeOption);

    // Verify option is selected.
    await this.expectTextContentToBe(selectedTopicSelector, badgeType);
  }

  /**
   * Selects the contribution type in the contribution dashboard.
   * @param {string} contributionType - The contribution type to select.
   */
  async selectContributionTypeInContributionDashboard(
    contributionType:
      | 'Translation Contributions'
      | 'Translation Reviews'
      | 'Question Contributions'
      | 'Question Reviews'
  ): Promise<void> {
    const selectedOptionSelector = this.isViewportAtMobileWidth()
      ? `${selectedTopicSelector}${mobileElementSelector}`
      : `${selectedTopicSelector}${desktopElementSelector}`;

    if (this.isViewportAtMobileWidth()) {
      await this.waitForPageToFullyLoad();
    }

    await this.clickOnElementWithSelector(selectedOptionSelector);

    await this.expectElementToBeVisible(topicOptionSelector);
    const contributionTypeOptions = await this.page.$$(topicOptionSelector);
    let optionElement: ElementHandle<Element> | null = null;
    const foundOptions: string[] = [];
    for (const option of contributionTypeOptions) {
      const optionText = await option.evaluate(el => el.textContent?.trim());
      if (optionText === contributionType) {
        optionElement = option;
        break;
      }
      foundOptions.push(optionText ?? '');
    }

    if (!optionElement) {
      throw new Error(
        `Option "${contributionType}" not found.\n` +
          `Found Options: "${foundOptions.join('", "')}"`
      );
    }

    await this.clickOnElement(optionElement);

    // Verify option is selected.
    await this.expectTextContentToBe(selectedOptionSelector, contributionType);
  }

  /**
   * Switches to the tab in the contribution dashboard.
   * @param {string} tabName - The name of the tab to switch to.
   */
  async switchToTabInContributionDashboard(
    tabName: 'Translate Text' | 'My Contributions' | 'Submit Question'
  ): Promise<void> {
    await this.page.waitForFunction(
      ({selector, name}: {selector: string; name: string}) => {
        const tabs = Array.from(document.querySelectorAll(selector));
        return tabs.some(tab => tab.textContent?.trim() === name);
      },
      {selector: contributionTabSelector, name: tabName}
    );

    // Get required tab element.
    const tabElements = await this.page.$$(contributionTabSelector);
    let tabElement: ElementHandle<Element> | null = null;
    for (const tabEle of tabElements) {
      const tabText = await tabEle.evaluate(el => el.textContent?.trim());
      if (tabText === tabName) {
        tabElement = tabEle;
        break;
      }
    }

    if (!tabElement) {
      throw new Error(`Tab ${tabName} not found.`);
    }

    await this.clickOnElement(tabElement);

    // Verify tab is active.
    if (tabName !== 'My Contributions') {
      await this.expectTextContentToBe(activeTabNameSelector, tabName);
    } else {
      await this.expectElementToBeVisible(activeTabNameSelector, false);
    }
  }

  /**
   * Expects the contribution table to contain a row with the given values.
   * @param {(string | null)[]} rowValues - The values of the row to be
   *     checked. A null value means that the cell is not compared.
   */
  async expectContributionTableToContainRow(
    rowValues: (string | null)[]
  ): Promise<void> {
    const rowSelector = this.isViewportAtMobileWidth()
      ? mobileStatsRowSelector
      : desktopStatsRowSelector;
    const cellSelector = this.isViewportAtMobileWidth()
      ? mobileStatsCellSelector
      : desktopStatsCellSelector;
    await this.expectElementToBeVisible(rowSelector);

    const tableRows = await this.page.$$(rowSelector);
    if (tableRows.length === 0) {
      throw new Error('No rows found in the contribution table.');
    }

    for (const row of tableRows) {
      const rowCells = await row.$$(cellSelector);
      if (rowValues.length !== rowCells.length) {
        continue;
      }

      let match = true;
      for (let i = 0; i < rowValues.length; i++) {
        if (rowValues[i] === null) {
          // If row cell from input is null, we skip comparing it.
          continue;
        }
        const cellValue = await rowCells[i].evaluate((el: Element) =>
          el.textContent?.trim()
        );
        if (cellValue !== rowValues[i]) {
          match = false;
          break;
        }
      }

      if (match) {
        showMessage(
          `Contribution table contains row: ${JSON.stringify(rowValues)}.`
        );
        return;
      }
    }

    throw new Error(
      `Row not found in the contribution table with values: ${JSON.stringify(rowValues)}.`
    );
  }

  /**
   * Checks if the contribution status is as expected.
   * @param {string} heading - The heading of the opportunity.
   * @param {string} subheading - The subheading of the opportunity.
   * @param {string} expectedStatus - The expected status.
   */
  async expectContributionStatusToBe(
    heading: string,
    subheading: string,
    expectedStatus: string
  ): Promise<void> {
    const opportunityItem = await this.expectOpportunityToBePresent(
      heading,
      subheading
    );

    if (!opportunityItem) {
      throw new Error(`Opportunity item ${heading} (${subheading}) not found.`);
    }
    await this.expectTextContentToBe(
      opportunityStatusLabelSelector,
      expectedStatus,
      opportunityItem
    );
  }

  /**
   * Fills the review comment textarea with the given comment.
   * @param {string} comment - The comment to fill the textarea with.
   */
  async fillReviewComment(comment: string): Promise<void> {
    await this.expectElementToBeVisible(reviewCommentTextareaSelector);
    await this.typeInInputField(reviewCommentTextareaSelector, comment);

    await this.expectElementValueToBe(reviewCommentTextareaSelector, comment);
  }

  /**
   * Checks that the question in the review modal is the same as the one passed in.
   * @param {string} question - The question to check.
   */
  async expectQuestionInReviewModalToBe(question: string): Promise<void> {
    await this.expectTextContentToBe(rteDisplaySelector, question);
  }

  /**
   * Filters the opportunity list by content type.
   *
   * @param {CONTENT_TYPE_FILTER} contentType - The content type to filter by.
   */
  async selectContentTypeFilter(
    contentType: CONTENT_TYPE_FILTER
  ): Promise<void> {
    await this.openContentTypeFilterDropdown();

    const options = this.page.locator(entityTypeOptionSelector);
    await expect(options.first()).toBeVisible();
    const targetOption = options.filter({hasText: contentType}).first();
    if ((await targetOption.count()) === 0) {
      throw new Error(`Content type option ${contentType} not found.`);
    }

    // Dispatched on the element itself so mobile center-scrolling does not
    // park the option under the sticky navigation bar.
    await targetOption.evaluate(el => (el as HTMLElement).click());

    await this.expectTextContentToBe(selectedEntityTypeSelector, contentType);
  }

  /**
   * Opens the "Content Type" dropdown, unless it is already open.
   */
  private async openContentTypeFilterDropdown(): Promise<void> {
    await this.expectElementToBeVisible(selectedEntityTypeSelector);
    const dropdownIsOpen = await this.isElementVisible(
      entityTypeOptionSelector,
      true,
      dropdownStateProbeTimeoutMsecs
    );
    if (dropdownIsOpen) {
      return;
    }
    await this.clickContentTypeFilterToggle();
  }

  /**
   * Clicks the control that opens and closes the "Content Type" dropdown.
   */
  private async clickContentTypeFilterToggle(): Promise<void> {
    const toggle = this.page.locator(selectedEntityTypeSelector).first();
    await toggle.waitFor({state: 'visible'});
    await toggle.evaluate(el => (el as HTMLElement).click());
  }
}

/**
 * Returns the opportunity card for the given heading and subheading.
 *
 * @param {Page} page - The page.
 * @param {string} heading - The heading displayed on the opportunity card.
 * @param {string} subheading - The subheading displayed on the opportunity card.
 */
export const getTranslationOpportunityCard = async function (
  page: Page,
  heading: string,
  subheading: string
): Promise<Locator> {
  await page
    .locator(opportunityItemSelector)
    .first()
    .waitFor({state: 'visible'});

  const opportunityItem = page
    .locator(opportunityItemSelector)
    .filter({
      has: page
        .locator(opportunityItemHeadingSelector)
        .filter({hasText: heading}),
    })
    .filter({
      has: page
        .locator(opportunitySubHeadingSelector)
        .filter({hasText: subheading}),
    })
    .first();

  await opportunityItem.waitFor({state: 'visible'});
  return opportunityItem;
};

export const ContributorFactory = (page: Page): Contributor => {
  return new Contributor(page);
};
