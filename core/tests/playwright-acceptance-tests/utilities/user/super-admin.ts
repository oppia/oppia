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

import {expect, Page} from '@playwright/test';
import {LoggedInUser} from './logged-in-user';
import testConstants from '../common/test-constants';
import {showMessage} from '../common/show-message';

const adminPageRolesTab = testConstants.URLs.AdminPageRolesTab;
const adminPageActivitiesTab = testConstants.URLs.AdminPageActivitiesTab;
const generateBlogPostButton = '.e2e-test-generate-blog-post';
const actionStatusMessageSelector = '.e2e-test-status-message';
const adminPageMiscTab = testConstants.URLs.AdminPageMiscTab;

// Dummy data controls in the Admin Page Activities Tab (development mode).
const reloadExplorationRowSelector = '.e2e-test-reload-exploration-row';
const reloadExplorationTitleSelector = '.e2e-test-reload-exploration-title';
const reloadExplorationButtonSelector = '.e2e-test-reload-exploration-button';
const reloadCollectionRowSelector = '.e2e-test-reload-collection-row';
const reloadCollectionTitleSelector = '.e2e-test-reload-collection-title';
const reloadCollectionButtonSelector = '.e2e-test-reload-collection-button';
const numDummyExplorationsToGenerateInput =
  '#label-target-explorations-to-generate';
const numDummyExplorationsToPublishInput =
  '#label-target-explorations-to-publish';
const loadDummyNewStructuresDataButton =
  '.load-dummy-new-structures-data-button';
const numDummyClassroomsToGenerateInput =
  '#label-target-number-of-classrooms-to-generate';
const generateDummyMathClassroomsButton = '.load-dummy-math-classroom';
const prodModeActivitiesTabSelector = 'oppia-admin-prod-mode-activities-tab';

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
const userRolesTabContainerSelector = 'oppia-admin-roles-tab';

// Roles and actions visualizer.
const userRolesVisualizationContainerSelector =
  'oppia-roles-and-actions-visualizer';
const roleNameInVisualizerSelector = '.oppia-role-name-lable';
const selectedRoleHeadingSelector = '.e2e-test-active-role';
const visualizerTabButtonSelector = '.oppia-option-list .nav-link';
const roleActionsListItemSelector = '.oppia-actions-container .mt-3 li';
const assignedUsersContainerSelector = '.oppia-actions-container .container';
const assignedUsersLoadingSpinnerSelector = '.oppia-usernames-loading-spinner';

// Contributor dashboard admin page: translation configuration tab.
const autoTranslationToggleInputSelector =
  '.e2e-test-auto-translation-toggle input';
const autoTranslationToggleLabelSelector =
  '.e2e-test-auto-translation-toggle label';
const languageDropdownSelector = '.e2e-test-language-dropdown';
const providerDropdownSelector = '.e2e-test-provider-dropdown';
const addMappingButtonSelector = '.e2e-test-add-mapping-btn';
const mappingRowSelector = '.e2e-test-mapping-row';
const translationConfigurationUrl = '/translation-provider-mapping';

const saveAutogenerationToggleButtonSelector =
  '.e2e-test-save-autogeneration-toggle-button';
const enableAutogenerationToggleSelector =
  '.e2e-test-cloud-service-autogeneration-toggle';
const regenerateTopicSummariesButton =
  '.e2e-test-regenerate-topic-summaries-button';
const getPendingDeletionRequestsCountButton =
  '.e2e-test-get-deletion-request-button';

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
   * Navigates to the Admin Page Roles Tab.
   */
  async navigateToAdminPageRolesTab(): Promise<void> {
    await this.goto(adminPageRolesTab);
    await this.expectElementToBeVisible(userRolesTabContainerSelector);
  }

  /**
   * Checks that the roles and actions visualizer is visible.
   */
  async expectUserRolesVisualizerToBeVisible(): Promise<void> {
    await this.expectElementToBeVisible(
      userRolesVisualizationContainerSelector
    );
  }

  /**
   * Unassigns a role from a user.
   * @param {string} username - The username of the user.
   * @param {string} role - The role to unassign.
   */
  async unassignRoleFromUser(username: string, role: string): Promise<void> {
    const removeRoleButtonContainerSelector = `.e2e-test-${role.replace(
      / /g,
      '-'
    )}-remove-button-container`;
    await this.goto(adminPageRolesTab);
    await this.typeInInputField(roleEditorInputField, username);
    await this.clickOnElementWithSelector(roleEditorButtonSelector);
    await this.expectElementToBeVisible(justifyContentDiv);

    await this.expectElementToBeVisible(
      `${removeRoleButtonContainerSelector} button`
    );
    await this.clickOnElementWithSelector(
      `${removeRoleButtonContainerSelector} button`
    );

    // The remove button's container is replaced by a spinner as soon as the
    // request starts, so wait for the role's entry itself, which is only
    // removed from the list once the backend request has finished.
    const escapedRole = role.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    await expect(
      this.page.locator(userRoleDescriptionSelector, {
        hasText: new RegExp(`^\\s*${escapedRole}\\s*$`, 'i'),
      })
    ).toHaveCount(0);
    showMessage(`Role ${role} has been removed from user ${username}.`);
  }

  /**
   * Selects a role in the roles and actions visualizer.
   * @param {string} role - The role to select.
   */
  async selectRole(role: string): Promise<void> {
    await this.navigateToAdminPageRolesTab();
    role = role.replace(/\b\w/g, char => char.toUpperCase());
    await this.clickOnElementWithSelectorAndText(
      roleNameInVisualizerSelector,
      role
    );

    await this.expectTextContentToContain(selectedRoleHeadingSelector, role);
  }

  /**
   * Checks that the selected role has the given allocated actions.
   * @param {string[]} actions - The actions to check for.
   */
  async expectRoleToHaveAllocatedActions(actions: string[]): Promise<void> {
    const actionItems = this.page.locator(roleActionsListItemSelector);
    for (const action of actions) {
      await expect(actionItems.filter({hasText: action})).not.toHaveCount(0);
    }
    showMessage(`"${actions}" is/are allocated to the role.`);
  }

  /**
   * Checks if the given users are assigned to the selected role.
   * @param {string[]} users - The usernames to check.
   * @param {boolean} present - Whether the users should be assigned or not.
   */
  async expectRoleToHaveAssignedUsers(
    users: string[],
    present: boolean = true
  ): Promise<void> {
    await this.clickOnElementWithSelectorAndText(
      visualizerTabButtonSelector,
      'Assigned users'
    );
    await this.expectElementToBeVisible(assignedUsersContainerSelector);
    await this.expectElementToBeVisible(
      assignedUsersLoadingSpinnerSelector,
      false
    );

    const assignedUsers = this.page.locator(
      `${assignedUsersContainerSelector} li`
    );
    for (const user of users) {
      const userItem = assignedUsers.filter({
        hasText: new RegExp(`^\\s*${user}\\s*$`),
      });
      if (present) {
        await expect(userItem).toHaveCount(1);
      } else {
        await expect(userItem).toHaveCount(0);
      }
    }
    showMessage(
      `"${users}" is/are ${present ? '' : 'not '}assigned to the role.`
    );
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
   * Returns the selector of the remove button for a language's mapping.
   * @param {string} languageCode - The language code of the mapping.
   */
  private getRemoveMappingButtonSelector(languageCode: string): string {
    return `.e2e-test-remove-mapping-btn[aria-label="Remove ${languageCode}"]`;
  }

  /**
   * Clicks an element which saves the translation configuration, and waits
   * for the save request to succeed.
   * @param {string} selector - The selector of the element to click.
   */
  private async clickAndWaitForTranslationConfigurationSave(
    selector: string
  ): Promise<void> {
    const responsePromise = this.page.waitForResponse(
      response =>
        response.url().includes(translationConfigurationUrl) &&
        response.request().method() === 'PUT' &&
        response.status() === 200
    );
    await this.clickOnElementWithSelector(selector);
    await responsePromise;
  }

  /**
   * Enables automatic translation suggestions on the contributor dashboard
   * admin page. Does nothing if they are already enabled.
   */
  async enableAutoTranslation(): Promise<void> {
    // The Material slide toggle renders its checkbox input visually hidden,
    // so we read the checked state from the input but click the visible
    // label.
    await this.expectElementToBeAttachedInDOM(
      autoTranslationToggleInputSelector
    );
    const isChecked = await this.page
      .locator(autoTranslationToggleInputSelector)
      .isChecked();
    if (!isChecked) {
      await this.clickAndWaitForTranslationConfigurationSave(
        autoTranslationToggleLabelSelector
      );
    }
    // The language dropdown is disabled until the feature is enabled.
    await this.page.waitForSelector(
      `${languageDropdownSelector}:not([disabled])`
    );
  }

  /**
   * Adds a new translation provider mapping.
   * @param {string} languageCode - The language code for the mapping.
   * @param {string} providerId - The ID of the translation provider.
   */
  async addTranslationProviderMapping(
    languageCode: string,
    providerId: string
  ): Promise<void> {
    await this.select(languageDropdownSelector, languageCode);
    await this.select(providerDropdownSelector, providerId);
    await this.clickAndWaitForTranslationConfigurationSave(
      addMappingButtonSelector
    );
  }

  /**
   * Removes an existing translation provider mapping.
   * @param {string} languageCode - The language code of the mapping to remove.
   */
  async removeTranslationProviderMapping(languageCode: string): Promise<void> {
    await this.clickAndWaitForTranslationConfigurationSave(
      this.getRemoveMappingButtonSelector(languageCode)
    );
  }

  /**
   * Gets the total number of translation provider mappings.
   * @returns {Promise<number>} The number of provider mappings.
   */
  async getProviderMappingRowCount(): Promise<number> {
    return await this.page.locator(mappingRowSelector).count();
  }

  /**
   * Expects a translation provider mapping to be present.
   * @param {string} languageCode - The language code.
   * @param {string} providerDisplayText - The provider text displayed.
   */
  async expectTranslationProviderMappingToBePresent(
    languageCode: string,
    providerDisplayText: string
  ): Promise<void> {
    const removeButtonSelector =
      this.getRemoveMappingButtonSelector(languageCode);
    await this.expectElementToBeVisible(removeButtonSelector);

    const row = this.page.locator(mappingRowSelector).filter({
      has: this.page.locator(removeButtonSelector),
    });
    await expect(row).toContainText(providerDisplayText);
  }

  /**
   * Expects a translation provider mapping to be absent.
   * @param {string} languageCode - The language code.
   */
  async expectTranslationProviderMappingToBeAbsent(
    languageCode: string
  ): Promise<void> {
    await this.expectElementToBeVisible(
      this.getRemoveMappingButtonSelector(languageCode),
      false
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
   * Reloads a demo exploration from the admin activities tab.
   * @param {string} explorationName - The name of the exploration, as shown
   *     in the "Reload a single exploration" list.
   */
  async reloadExploration(explorationName: string): Promise<void> {
    await this.navigateToAdminPageActivitiesTab();
    const explorationRow = this.page
      .locator(reloadExplorationRowSelector)
      .filter({
        has: this.page.locator(reloadExplorationTitleSelector, {
          hasText: explorationName,
        }),
      });
    await explorationRow.locator(reloadExplorationButtonSelector).click();

    await this.expectActionStatusMessageToBe('Data reloaded successfully.');
    showMessage(`Reloaded exploration ${explorationName}.`);
  }

  /**
   * Reloads a demo collection from the admin activities tab.
   * @param {string} collectionName - The name of the collection, as shown in
   *     the "Reload a single collection" list.
   */
  async reloadCollection(collectionName: string): Promise<void> {
    await this.navigateToAdminPageActivitiesTab();
    const collectionRow = this.page
      .locator(reloadCollectionRowSelector)
      .filter({
        has: this.page.locator(reloadCollectionTitleSelector, {
          hasText: collectionName,
        }),
      });
    await collectionRow.locator(reloadCollectionButtonSelector).click();

    await this.expectActionStatusMessageToBe('Data reloaded successfully.');
    showMessage(`Reloaded collection ${collectionName}.`);
  }

  /**
   * Generates dummy explorations from the admin activities tab, and
   * publishes some of them.
   * @param {number} numToGenerate - The number of explorations to generate.
   * @param {number} numToPublish - How many of them to publish.
   */
  async generateAndPublishDummyExplorations(
    numToGenerate: number,
    numToPublish: number
  ): Promise<void> {
    await this.navigateToAdminPageActivitiesTab();
    await this.page
      .locator(numDummyExplorationsToGenerateInput)
      .fill(numToGenerate.toString());
    await this.page
      .locator(numDummyExplorationsToPublishInput)
      .fill(numToPublish.toString());
    await this.page
      .getByRole('button', {name: 'Generate Explorations', exact: true})
      .click();

    await this.expectActionStatusMessageToBe(
      'Dummy explorations generated successfully.'
    );
  }

  /**
   * Loads the dummy topic, story, skills and questions from the admin
   * activities tab.
   */
  async loadDummyNewStructuresData(): Promise<void> {
    await this.navigateToAdminPageActivitiesTab();
    await this.page.locator(loadDummyNewStructuresDataButton).click();

    await this.expectActionStatusMessageToBe(
      'Dummy new structures data generated successfully.'
    );
  }

  /**
   * Generates a dummy skill with questions from the admin activities tab.
   */
  async generateDummySkill(): Promise<void> {
    await this.navigateToAdminPageActivitiesTab();
    await this.page
      .getByRole('button', {name: 'Generate Data', exact: true})
      .click();

    await this.expectActionStatusMessageToBe(
      'Dummy new skill and questions generated successfully.'
    );
  }

  /**
   * Generates one dummy math classroom from the admin activities tab.
   */
  async generateDummyMathClassroom(): Promise<void> {
    await this.navigateToAdminPageActivitiesTab();
    await this.page.locator(numDummyClassroomsToGenerateInput).fill('1');
    await this.page.locator(generateDummyMathClassroomsButton).click();

    await this.expectActionStatusMessageToBe(
      'Dummy new classroom generated successfully.'
    );
  }

  /**
   * Checks that the admin activities tab has no dummy data controls, which is
   * the case in production mode.
   */
  async expectActivitiesTabToBeUnavailable(): Promise<void> {
    await this.expectTextContentToContain(
      prodModeActivitiesTabSelector,
      "The 'Activities' tab is not available in the production environment."
    );
    await expect(
      this.page.locator(loadDummyNewStructuresDataButton)
    ).toHaveCount(0);
  }
}

export const SuperAdminFactory = (page: Page): SuperAdmin => {
  return new SuperAdmin(page);
};
