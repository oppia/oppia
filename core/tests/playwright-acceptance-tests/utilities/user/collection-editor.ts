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
 * @fileoverview Utility functions for the Collection Editor page.
 */

import {Page, expect} from '@playwright/test';
import {BaseUser} from '../common/playwright-utils';
import testConstants from '../common/test-constants';
import {showMessage} from '../common/show-message';

const createExplorationButtonSelector =
  'button.e2e-test-create-new-exploration-button';
const creationModalSelector = '.e2e-test-creation-modal';
const createCollectionButtonSelector = '.e2e-test-create-collection';
const addExplorationInputSelector = '.e2e-test-add-exploration-input';
const addExplorationButtonSelector = '.e2e-test-add-exploration-button';
const collectionEditorNodeSelector = '.collection-editor-node';
const saveDraftButtonSelector = '.e2e-test-save-draft-button';
const commitMessageInputSelector = '.e2e-test-commit-message-input';
const saveModalSelector = '.e2e-test-save-modal';
const closeSaveModalButtonSelector = '.e2e-test-close-save-modal-button';
const publishCollectionButtonSelector = '.e2e-test-editor-publish-button';
const collectionTitleInputSelector = '.e2e-test-collection-editor-title-input';
const collectionObjectiveInputSelector =
  '.e2e-test-collection-editor-objective-input';
const collectionCategoryDropdownSelector =
  '.e2e-test-collection-editor-category-dropdown';
const collectionSaveChangesButtonSelector =
  '.e2e-test-collection-save-changes-button';

export class CollectionEditor extends BaseUser {
  /**
   * Creates and publishes a collection containing the given explorations.
   * @param {string} title - The collection title.
   * @param {string} objective - The collection objective.
   * @param {string} category - The collection category.
   * @param {string[]} explorationIds - The exploration IDs to add.
   * @returns {Promise<string>} The newly created collection ID.
   */
  async createAndPublishCollection(
    title: string,
    objective: string,
    category: string,
    explorationIds: string[]
  ): Promise<string> {
    await this.goto(testConstants.URLs.CreatorDashboard);
    await this.page.locator(createExplorationButtonSelector).click();
    await expect(this.page.locator(creationModalSelector)).toBeVisible();
    await this.page.locator(createCollectionButtonSelector).click();
    await this.page.waitForURL(/\/collection_editor\/create\//);

    const collectionIdMatch = this.page
      .url()
      .match(/\/collection_editor\/create\/([a-zA-Z0-9]+)/);
    if (!collectionIdMatch) {
      throw new Error(
        `Could not extract collection ID from URL: ${this.page.url()}`
      );
    }
    const collectionId = collectionIdMatch[1];
    const addExplorationInput = this.page.locator(addExplorationInputSelector);
    const addExplorationButton = this.page.locator(
      addExplorationButtonSelector
    );
    const collectionEditorNodes = this.page.locator(
      collectionEditorNodeSelector
    );

    for (const explorationId of explorationIds) {
      const nodeCountBefore = await collectionEditorNodes.count();
      await addExplorationInput.fill(explorationId);
      await expect(addExplorationButton).toBeEnabled();
      await addExplorationButton.click();
      await expect(collectionEditorNodes).toHaveCount(nodeCountBefore + 1);
    }

    await this.page.locator(saveDraftButtonSelector).click();
    const commitMessageInput = this.page.locator(commitMessageInputSelector);
    await expect(commitMessageInput).toBeVisible();
    await commitMessageInput.fill('Initial collection setup.');
    await this.page.locator(closeSaveModalButtonSelector).click();
    await expect(this.page.locator(saveModalSelector)).toBeHidden();

    await this.page.locator(publishCollectionButtonSelector).click();
    const collectionTitleInput = this.page.locator(
      collectionTitleInputSelector
    );
    await expect(collectionTitleInput).toBeVisible();
    await collectionTitleInput.fill(title);
    await this.page.locator(collectionObjectiveInputSelector).fill(objective);
    await this.page.locator(collectionCategoryDropdownSelector).click();
    await this.selectMatOption(category, true);

    const saveChangesButton = this.page.locator(
      collectionSaveChangesButtonSelector
    );
    await expect(saveChangesButton).toBeEnabled();
    await saveChangesButton.click();
    await expect(saveChangesButton).toBeHidden();
    await expect(
      this.page.locator(publishCollectionButtonSelector)
    ).toBeHidden();
    await expect(this.page.locator(saveDraftButtonSelector)).toBeDisabled();

    showMessage(
      `Collection "${title}" created and published with ID: ${collectionId}`
    );
    return collectionId;
  }
}

export const CollectionEditorFactory = (page: Page): CollectionEditor =>
  new CollectionEditor(page);
