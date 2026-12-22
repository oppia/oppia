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
const checkedCheckboxSelector = '.e2e-test-checkbox-checked';
const uncheckedCheckboxSelector = '.e2e-test-checkbox-unchecked';
const saveButtonSelector = '.e2e-test-save-button';

const totalQuestionReviewersSelector = '.e2e-test-total-question-reviewers';

export class QuestionCoordinator extends BaseUser {
  /**
   * Verifies that the checkbox for the given question role is pre-checked.
   * @param {'Submitter' | 'Reviewer'} right - The question role to check.
   */
  async expectQuestionRoleCheckboxToBeChecked(
    right: 'Submitter' | 'Reviewer'
  ): Promise<void> {
    const roleCheckboxSelector = `.e2e-test-question-${right.toLowerCase()}-checkbox`;
    await this.expectElementToBeVisible(
      `${questionRoleEditorModalSelector} ${roleCheckboxSelector}${checkedCheckboxSelector}`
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
        ? `${roleCheckboxSelector}${uncheckedCheckboxSelector}`
        : `${roleCheckboxSelector}${checkedCheckboxSelector}`;
    const requiredCheckboxStateSelector =
      action === 'add'
        ? `${roleCheckboxSelector}${checkedCheckboxSelector}`
        : `${roleCheckboxSelector}${uncheckedCheckboxSelector}`;

    const questionRoleEditorModal = await this.expectElementToBeVisible(
      questionRoleEditorModalSelector
    );
    const checkboxElement = await questionRoleEditorModal.waitForSelector(
      initialCheckboxStateSelector,
      {state: 'visible'}
    );
    await this.clickOnElement(checkboxElement);

    await this.expectElementToBeVisible(requiredCheckboxStateSelector);
  }

  /**
   * Saves and closes the question role editor modal.
   */
  async saveAndCloseQuestionRoleEditorModal(): Promise<void> {
    const questionRoleEditorModal = await this.expectElementToBeVisible(
      questionRoleEditorModalSelector
    );
    const saveButton = await questionRoleEditorModal.waitForSelector(
      saveButtonSelector,
      {state: 'visible'}
    );
    await this.clickOnElement(saveButton);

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

export const QuestionCoordinatorFactory = (page: Page): QuestionCoordinator =>
  new QuestionCoordinator(page);
