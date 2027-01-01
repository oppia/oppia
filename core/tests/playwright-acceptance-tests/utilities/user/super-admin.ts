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
 * @fileoverview Super Admin users utility file.
 */

import {expect, Locator, Page} from '@playwright/test';
import {LoggedInUser} from './logged-in-user';
import testConstants from '../common/test-constants';
import {showMessage} from '../common/show-message';

const adminPageRolesTab = testConstants.URLs.AdminPageRolesTab;
const adminPageActivitiesTab = testConstants.URLs.AdminPageActivitiesTab;
const generateBlogPostButton = '.e2e-test-generate-blog-post';
const actionStatusMessageSelector = '.e2e-test-status-message';
const adminPageMiscTab = testConstants.URLs.AdminPageMiscTab;
const adminPagePlatformParametersTab =
  testConstants.URLs.AdminPagePlatformParametersTab;

const topicManagerRole = testConstants.Roles.TOPIC_MANAGER;

// Skills and Topics.
const addTopicButton = '.e2e-test-add-topic-button';

const assignedTopicSelector = '.e2e-test-assigned-topic';

const addLanguageButtonSelector = '.e2e-test-language-selector-add-button';
const selectedLanguageSelector = '.e2e-test-selected-language';
const languageSelectorBodySelector = '.e2e-test-language-selector-modal-body';
const languageSelectorCloseButtonSelector =
  '.e2e-test-language-selector-close-button';

const roleEditorInputField = 'input.e2e-test-username-for-role-editor';
const roleEditorButtonSelector = 'button.e2e-test-role-edit-button';
const addRoleButton = 'button.oppia-add-role-button';
const rolesSelectDropdown = 'div.mat-select-trigger';
const selectTopicForAssignmentSelector = '.e2e-test-select-topic';

const justifyContentDiv = 'div.justify-content-between';
const userRoleDescriptionSelector = '.oppia-user-role-description';

const saveAutogenerationToggleButtonSelector =
  '.e2e-test-save-autogeneration-toggle-button';
const enableAutogenerationToggleSelector =
  '.e2e-test-cloud-service-autogeneration-toggle';
const regenerateTopicSummariesButton =
  '.e2e-test-regenerate-topic-summaries-button';
const getPendingDeletionRequestsCountButton =
  '.e2e-test-get-deletion-request-button';

// Platform Parameters.
const platformParameterTabContainerSelector =
  'oppia-admin-platform-parameters-tab';
const platformParameterSelector = '.e2e-test-platform-param';
const platformParameterNameSelector = '.e2e-test-parameter-name';
const platformParameterDefaultValueSelector = '.e2e-test-param-default-value';
const platformParameterDefaultValueContainerSelector =
  '.e2e-test-platform-param-default-value-container';
const platformParameterValueInputSelector = '.e2e-test-text-input';
const editPlatformParameterButtonSelector = '.oppia-edit-param-button button';
const savePlatformParameterButtonSelector = '.save-button-container button';
const addRuleButtonSelector = '.e2e-test-parameter-add-rule-button';
const addConditionButtonSelector = '.e2e-test-add-condition-button';
const conditionValueDropdownSelector = '.e2e-test-server-mode-selector';
const ruleItemSelector = '.oppia-rule-item';
const ruleItemHeaderSelector = '.oppia-rule-item-header';

export class SuperAdmin extends LoggedInUser {
  /**
   * The function to assign a role to a user.
   * @param {string} username - The username of the user to assign the role to.
   * @param {string} role - The role to assign to the user.
   * @param {string | string[]} args - The arguments to pass to the role
   *     assignment function. For Topic Manager, it should be the topic
   *     name. For Translation Coordinator, it should be the array of
   *     language code.
   */
  async assignRoleToUser(
    username: string,
    role: string,
    args?: string | string[]
  ): Promise<void> {
    await this.goto(adminPageRolesTab);
    await this.typeInInputField(roleEditorInputField, username);
    await this.clickOnElementWithSelector(roleEditorButtonSelector);
    await this.clickOnElementWithSelector(addRoleButton);
    await this.clickOnElementWithSelector(rolesSelectDropdown);
    const allRoleElements = await this.page.$$('.mat-option-text');
    for (let i = 0; i < allRoleElements.length; i++) {
      const roleText = await this.page.evaluate(
        (element: SVGElement | HTMLElement) =>
          (element as HTMLElement).innerText,
        allRoleElements[i]
      );
      if (roleText.toLowerCase() === role) {
        await allRoleElements[i].evaluate(element =>
          (element as HTMLElement).click()
        );
        await this.waitForStaticAssetsToLoad();
        if (role === topicManagerRole) {
          if (typeof args !== 'string') {
            throw new Error('Expected additional argument to be string.');
          }
          const topicName = args as string;
          await this.selectTopicForTopicManagerRole(topicName as string);
        }
        if (role === testConstants.Roles.TRANSLATION_COORDINATOR) {
          for (const language of args as string[]) {
            await this.selectLanguageForTranslationCoordinatorRole(language);
          }

          await this.clickOnElementWithSelector(
            languageSelectorCloseButtonSelector
          );
          await this.expectElementToBeVisible(
            languageSelectorCloseButtonSelector,
            false
          );
        }
        return;
      }
    }
    throw new Error(`Role ${role} does not exists.`);
  }

  /**
   * The function expects the user to have the given role.
   * @param {string} username - The username of the user to check the role for.
   * @param {string} role - The role to check.
   */
  async expectUserToHaveRole(username: string, role: string): Promise<void> {
    const currentPageUrl = this.page.url();
    await this.goto(adminPageRolesTab);
    await this.typeInInputField(roleEditorInputField, username);
    await this.clickOnElementWithSelector(roleEditorButtonSelector);
    await this.expectElementToBeVisible(justifyContentDiv);
    const userRoleElements = await this.page.$$(userRoleDescriptionSelector);
    for (let i = 0; i < userRoleElements.length; i++) {
      const roleText = await this.page.evaluate(
        (element: SVGElement | HTMLElement) =>
          (element as HTMLElement).innerText,
        userRoleElements[i]
      );
      if (roleText.toLowerCase() === role) {
        showMessage(`User ${username} has the ${role} role!`);
        await this.goto(currentPageUrl);
        return;
      }
    }
    throw new Error(`User does not have the "${role}" role!`);
  }

  /**
   * Navigates to the Admin Page Misc Tab.
   */
  async navigateToAdminPageMiscTab(): Promise<void> {
    await this.goto(adminPageMiscTab);
  }

  /**
   * Enables text-to-speech synthesis for Oppia voiceovers using a cloud
   * service.
   */
  async enableTextToSpeechSynthesisUsingCloudService(): Promise<void> {
    await this.navigateToAdminPageMiscTab();
    await this.scrollToBottomOfPage();
    await this.expectElementToBeVisible(enableAutogenerationToggleSelector);
    await this.expectElementToBeVisible(saveAutogenerationToggleButtonSelector);
    if (this.isViewportAtMobileWidth()) {
      // On mobile, the Azure controls card intercepts pointer events, so
      // click the toggle's checkbox input and the save button via the DOM.
      await this.page
        .locator(`${enableAutogenerationToggleSelector} input`)
        .evaluate(element => (element as HTMLElement).click());
      await this.page
        .locator(saveAutogenerationToggleButtonSelector)
        .evaluate(element => (element as HTMLElement).click());
    } else {
      await this.clickOnElementWithSelector(enableAutogenerationToggleSelector);
      await this.clickOnElementWithSelector(
        saveAutogenerationToggleButtonSelector
      );
    }
  }

  /**
   * Regenerates the topic summaries from the Admin Page Misc Tab.
   */
  async regenerateTopicSummaries(): Promise<void> {
    await this.expectElementToBeVisible(regenerateTopicSummariesButton);
    await this.clickOnElementWithSelector(regenerateTopicSummariesButton);

    await this.expectActionStatusMessageToBe(
      'Successfully regenerated all topic summaries.'
    );
  }

  /**
   * Gets the number of pending account deletion requests from the Admin
   * Page Misc Tab.
   */
  async getNumberOfPendingDeletionRequests(): Promise<void> {
    await this.expectElementToBeVisible(getPendingDeletionRequestsCountButton);
    await this.clickOnElementWithSelector(
      getPendingDeletionRequestsCountButton
    );

    await this.expectActionStatusMessageToBe(
      'The number of users that are being deleted is:'
    );
  }

  /**
   * Selects a topic for the Topic Manager role.
   * @param {string} topicName - The name of the topic to select.
   */
  private async selectTopicForTopicManagerRole(
    topicName: string
  ): Promise<void> {
    await this.expectElementToBeVisible(selectTopicForAssignmentSelector);
    const selectElement = await this.page.$(selectTopicForAssignmentSelector);
    if (!selectElement) {
      throw new Error('Select element not found');
    }

    await this.expectElementToBeAttachedInDOM('.e2e-test-select-topic option');
    const optionElements = await selectElement.$$('option');
    if (!optionElements.length) {
      throw new Error('No options found in the select element');
    }

    for (const optionElement of optionElements) {
      const optionText = await this.page.evaluate(
        el => el.textContent,
        optionElement
      );
      if (!optionText) {
        throw new Error('Option text not found');
      }

      if (optionText.trim() === topicName) {
        const optionValue = await this.page.evaluate(
          el => el.value,
          optionElement
        );
        if (!optionValue) {
          throw new Error('Option value not found');
        }

        await this.select(selectTopicForAssignmentSelector, optionValue);
        await this.expectElementToBeVisible(addTopicButton);
        const button = await this.page.$(addTopicButton);
        if (!button) {
          throw new Error('Button not found');
        }
        await this.clickOnElement(button);

        await this.page.waitForFunction(
          ({selector, topic}: {selector: string; topic: string}) => {
            const assignedTopicElements = document.querySelectorAll(selector);
            for (const element of Array.from(assignedTopicElements)) {
              if (element.textContent === topic) {
                return true;
              }
            }
            return false;
          },
          {selector: assignedTopicSelector, topic: topicName}
        );
        return;
      }
    }

    throw new Error(`Topic "${topicName}" not found in the options`);
  }

  /**
   * Selects a language for the translation coordinator role.
   * Waits for the language selector to be ready before selecting to avoid
   * a race condition where the page resets the select value to the first
   * option after selection. After clicking 'Add Language', waits for the
   * selected languages list to reflect the newly added language.
   * @param {string} language - The language to select for the translation coordinator role.
   */
  private async selectLanguageForTranslationCoordinatorRole(
    language: string
  ): Promise<void> {
    const visible = await this.isElementVisible(
      selectedLanguageSelector,
      true,
      5000
    );
    const initalNumberOfLanguages = !visible
      ? 0
      : (await this.page.$$(selectedLanguageSelector)).length;
    const selectElementSelector = `${languageSelectorBodySelector} select`;

    // Page updates select value to the first option by default.
    // If we don't wait for the page to update the value, we end up in race
    // condition where the page updates the value to the first option after
    // we select the language.
    await this.page.waitForFunction((selector: string) => {
      const element = document.querySelector(selector);
      return element && (element as HTMLSelectElement).value;
    }, selectElementSelector);
    await this.select(selectElementSelector, language);

    await this.clickOnElementWithSelector(addLanguageButtonSelector);

    await this.page.waitForFunction(
      ({
        selector,
        numberOfLanguages,
      }: {
        selector: string;
        numberOfLanguages: number;
      }) => {
        const elements = document.querySelectorAll(selector);
        return elements.length === numberOfLanguages;
      },
      {
        selector: selectedLanguageSelector,
        numberOfLanguages: initalNumberOfLanguages + 1,
      }
    );
  }

  /**
   * Navigates to the admin page activities tab.
   */
  async navigateToAdminPageActivitiesTab(): Promise<void> {
    await this.goto(adminPageActivitiesTab);
    await this.waitForPageToFullyLoad();
  }

  /**
   * Expects action status message to contain the given text.
   * @param {string} statusMessage - The expected status message.
   */
  async expectActionStatusMessageToBe(statusMessage: string): Promise<void> {
    await this.expectElementToBeVisible(actionStatusMessageSelector);
    await this.expectTextContentToContain(
      actionStatusMessageSelector,
      statusMessage
    );
  }

  /**
   * Expects the action status message to be exactly the given text, apart
   * from leading and trailing whitespace.
   * @param {string} expectedMessage - The expected status message.
   */
  async expectActionSuccessMessage(expectedMessage: string): Promise<void> {
    await expect(this.page.locator(actionStatusMessageSelector)).toHaveText(
      expectedMessage
    );
  }

  /**
   * Generates a single dummy blog post from the admin activities tab.
   */
  async generateDummyBlogPost(): Promise<void> {
    await this.expectElementToBeVisible(generateBlogPostButton);
    const responsePromise = this.page.waitForResponse(
      response =>
        response.url().includes('/adminhandler') &&
        response.request().method() === 'POST' &&
        response.status() === 200
    );
    await this.clickOnElementWithSelector(generateBlogPostButton);
    await responsePromise;
    await this.expectActionStatusMessageToBe(
      'Dummy Blog Post generated successfully.'
    );
  }

  /**
   * Generates N dummy blog posts from the admin activities tab.
   * @param {number} numBlogs - The number of blog posts to generate.
   */
  async generateDummyBlogPosts(numBlogs: number): Promise<void> {
    await this.navigateToAdminPageActivitiesTab();
    for (let i = 0; i < numBlogs; i++) {
      await this.generateDummyBlogPost();
    }
  }

  /**
   * Navigates to the admin page platform parameters tab.
   */
  async navigateToAdminPagePlatformParametersTab(): Promise<void> {
    await this.goto(adminPagePlatformParametersTab);
    await this.expectElementToBeVisible(platformParameterTabContainerSelector);
  }

  /**
   * Returns the locator for the card of the given platform parameter.
   * @param {string} parameterName - The name of the platform parameter.
   */
  private getPlatformParameterLocator(parameterName: string): Locator {
    return this.page.locator(platformParameterSelector).filter({
      has: this.page
        .locator(platformParameterNameSelector)
        .getByText(parameterName, {exact: true}),
    });
  }

  /**
   * Changes the default value of a platform parameter, without saving it.
   * @param {string} parameterName - The name of the platform parameter.
   * @param {string} value - The new default value.
   */
  async changeDefaultValueOfPlatformParameter(
    parameterName: string,
    value: string
  ): Promise<void> {
    const platformParameter = this.getPlatformParameterLocator(parameterName);
    await platformParameter
      .locator(editPlatformParameterButtonSelector)
      .click();

    const defaultValueInput = platformParameter
      .locator(platformParameterDefaultValueContainerSelector)
      .locator(platformParameterValueInputSelector);
    await defaultValueInput.fill(value);
    await expect(defaultValueInput).toHaveValue(value);
  }

  /**
   * Adds a rule with a single condition to a platform parameter, without
   * saving it.
   * @param {string} parameterName - The name of the platform parameter.
   * @param {string} condition - The condition value to select (e.g. 'Web').
   * @param {string} ruleValue - The parameter value when the rule matches.
   */
  async addRuleToPlatformParameter(
    parameterName: string,
    condition: string,
    ruleValue: string
  ): Promise<void> {
    const platformParameter = this.getPlatformParameterLocator(parameterName);
    await platformParameter
      .locator(editPlatformParameterButtonSelector)
      .click();
    await platformParameter.locator(addRuleButtonSelector).click();

    // New rules are always added below the existing ones.
    const newRule = platformParameter.locator(ruleItemSelector).last();
    await newRule.locator(addConditionButtonSelector).click();
    await newRule
      .locator(conditionValueDropdownSelector)
      .selectOption(condition);

    const ruleValueInput = newRule.locator(platformParameterValueInputSelector);
    await ruleValueInput.fill(ruleValue);
    await expect(ruleValueInput).toHaveValue(ruleValue);
  }

  /**
   * Saves the changes made to a platform parameter.
   * @param {string} parameterName - The name of the platform parameter.
   */
  async savePlatformParameterChanges(parameterName: string): Promise<void> {
    const saveButton = this.getPlatformParameterLocator(parameterName).locator(
      savePlatformParameterButtonSelector
    );
    // The status message isn't cleared between saves, so wait for the save
    // request to succeed before checking the message.
    const responsePromise = this.page.waitForResponse(
      response =>
        response.url().includes('/adminhandler') &&
        response.request().method() === 'POST' &&
        response.status() === 200
    );
    // The commit message prompt opened by this click is accepted by the page
    // dialog handler.
    await saveButton.click();
    await responsePromise;
    await this.expectActionStatusMessageToBe('Saved successfully.');
    await expect(saveButton).toBeDisabled();
  }

  /**
   * Checks if a platform parameter has the given default value.
   * @param {string} parameterName - The name of the platform parameter.
   * @param {string} expectedValue - The expected default value.
   */
  async expectPlatformParameterToHaveDefaultValue(
    parameterName: string,
    expectedValue: string
  ): Promise<void> {
    await expect(
      this.getPlatformParameterLocator(parameterName).locator(
        platformParameterDefaultValueSelector
      )
    ).toHaveText(expectedValue);
  }

  /**
   * Checks if a platform parameter has a rule with the given condition and
   * value.
   * @param {string} parameterName - The name of the platform parameter.
   * @param {string} expectedCondition - The expected condition.
   * @param {string} expectedValue - The expected value.
   */
  async expectPlatformParameterToHaveRule(
    parameterName: string,
    expectedCondition: string,
    expectedValue: string
  ): Promise<void> {
    const matchingRule = this.getPlatformParameterLocator(parameterName)
      .locator(ruleItemHeaderSelector)
      .filter({has: this.page.getByText(expectedCondition, {exact: true})})
      .filter({has: this.page.getByText(expectedValue, {exact: true})});
    await expect(matchingRule).toBeVisible();
  }
}

export const SuperAdminFactory = (page: Page): SuperAdmin => {
  return new SuperAdmin(page);
};
