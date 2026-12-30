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
 * @fileoverview Practice Question Coordinator role utility file.
 */

import {Page} from '@playwright/test';
import {BaseUser} from '../common/playwright-utils';

const questionRoleEditorModalSelector =
  '.e2e-test-question-role-editor-container';
const questionRoleEditorTitleSelector = `${questionRoleEditorModalSelector} .title-container`;
const checkedCheckboxSelector = '.e2e-test-checkbox-checked';
const uncheckedCheckboxSelector = '.e2e-test-checkbox-unchecked';
const saveButtonSelector = `${questionRoleEditorModalSelector} .e2e-test-save-button`;
const cancelButtonSelector = `${questionRoleEditorModalSelector} .cancel-button`;

const totalQuestionReviewersSelector = '.e2e-test-total-question-reviewers';

export class QuestionCoordinator extends BaseUser {
  /**
   * Waits for the question role editor modal to open for the given user.
   * @param {string} username - The expected username in the modal title.
   */
  async expectQuestionRoleEditorModalToBeOpenForUser(
    username: string
  ): Promise<void> {
    await this.expectElementToBeVisible(questionRoleEditorModalSelector);
    await this.expectTextContentToContain(
      questionRoleEditorTitleSelector,
      `Edit roles for user ${username}`
    );
  }

  /**
   * Verifies whether the checkbox for the given question role is checked.
   * @param {'Submitter' | 'Reviewer'} right - The question role to check.
   * @param {boolean} isChecked - Whether the checkbox should be checked.
   */
  async expectQuestionRoleCheckboxToBeChecked(
    right: 'Submitter' | 'Reviewer',
    isChecked: boolean = true
  ): Promise<void> {
    const roleCheckboxSelector = `.e2e-test-question-${right.toLowerCase()}-checkbox`;
    const stateSelector = isChecked
      ? checkedCheckboxSelector
      : uncheckedCheckboxSelector;
    await this.expectElementToBeVisible(
      `${questionRoleEditorModalSelector} ${roleCheckboxSelector}${stateSelector}`
    );
  }

  /**
   * Adds or removes question rights in the question role editor modal.
   * @param {'Submitter' | 'Reviewer'} right - The right to add or remove.
   * @param {'add' | 'remove'} action - The action to perform.
   */
  async addOrRemoveQuestionRightsInQuestionRoleEditorModal(
    right: 'Submitter' | 'Reviewer',
    action: 'add' | 'remove' = 'add'
  ): Promise<void> {
    const roleCheckboxSelector = `.e2e-test-question-${right.toLowerCase()}-checkbox`;

    const initialCheckboxStateSelector =
      action === 'add'
        ? `${questionRoleEditorModalSelector} ${roleCheckboxSelector}${uncheckedCheckboxSelector}`
        : `${questionRoleEditorModalSelector} ${roleCheckboxSelector}${checkedCheckboxSelector}`;
    const requiredCheckboxStateSelector =
      action === 'add'
        ? `${questionRoleEditorModalSelector} ${roleCheckboxSelector}${checkedCheckboxSelector}`
        : `${questionRoleEditorModalSelector} ${roleCheckboxSelector}${uncheckedCheckboxSelector}`;

    await this.expectElementToBeVisible(initialCheckboxStateSelector);
    await this.clickOnElementWithSelector(initialCheckboxStateSelector);

    await this.expectElementToBeVisible(requiredCheckboxStateSelector);
  }

  /**
   * Saves and closes the question role editor modal and waits for the rights
   * update request to finish.
   * @param {boolean} waitForRightsUpdate - Whether to wait for the backend update request.
   */
  async saveAndCloseQuestionRoleEditorModal(
    waitForRightsUpdate: boolean = true
  ): Promise<void> {
    if (waitForRightsUpdate) {
      await Promise.all([
        this.page.waitForResponse(
          response =>
            response.url().includes('/contributionrightshandler/') &&
            ['POST', 'DELETE'].includes(response.request().method()) &&
            response.ok()
        ),
        this.clickOnElementWithSelector(saveButtonSelector),
      ]);
    } else {
      await this.clickOnElementWithSelector(saveButtonSelector);
    }

    await this.expectElementToBeVisible(questionRoleEditorModalSelector, false);
  }

  /**
   * Closes the question role editor modal without saving.
   */
  async closeQuestionRoleEditorModalWithoutSaving(): Promise<void> {
    await this.clickOnElementWithSelector(cancelButtonSelector);
    await this.expectElementToBeVisible(questionRoleEditorModalSelector, false);
  }

  /**
   * Checks if the total number of question reviewers is as expected.
   * @param {number} number - The expected number of question reviewers.
   */
  async expectTotalQuestionReviewersToBe(number: number): Promise<void> {
    await this.expectTextContentToBe(
      totalQuestionReviewersSelector,
      number.toString()
    );
  }
}

export const QuestionCoordinatorFactory = (page: Page): QuestionCoordinator => {
  return new QuestionCoordinator(page);
};
