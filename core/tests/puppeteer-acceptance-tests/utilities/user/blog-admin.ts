// Copyright 2024 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Blog Admin users utility file.
 */

import {BaseUser} from '../common/puppeteer-utils';
import testConstants, {BlogRoles} from '../common/test-constants';
import {showMessage} from '../common/show-message';

const roleUpdateUsernameInput = 'input#label-target-update-form-name';
const blogEditorUsernameInput = 'input#label-target-form-reviewer-username';
const maximumTagLimitInput = 'input#float-input';
const blogAdminUrl = testConstants.URLs.BlogAdmin;

const updateRoleButtonSelector = 'button.oppia-blog-admin-update-role-button';
const removeRoleButtonSelector =
  'button.oppia-blog-admin-remove-blog-editor-button';

const LABEL_FOR_SAVE_BUTTON = 'Save';

export class BlogAdmin extends BaseUser {
  /**
   * Navigates to the blog admin page.
   */
  async navigateToBlogAdminPage(): Promise<void> {
    await this.goto(blogAdminUrl);
  }

  /**
   * This function assigns a user with a role from the blog admin page.
   */
  async assignUserToRoleFromBlogAdminPage(
    username: string,
    role: BlogRoles
  ): Promise<void> {
    await this.page.select('select#label-target-update-form-role-select', role);
    await this.typeInInputField(roleUpdateUsernameInput, username);
    await this.clickOnElementWithSelector(updateRoleButtonSelector);

    await this.expectElementToBeClickable(updateRoleButtonSelector, false);
  }

  /**
   * Checks whether a role option is present in the role selection dropdown
   * on the blog admin page.
   */
  async expectRoleOptionPresenceInBlogAdminDropdown(
    role: BlogRoles,
    expectedToBePresent: boolean
  ): Promise<void> {
    const roleSelectSelector = 'select#label-target-update-form-role-select';
    await this.page.waitForSelector(roleSelectSelector, {visible: true});
    const optionValues = await this.page.$$eval(
      `${roleSelectSelector} option`,
      options => options.map(option => (option as HTMLOptionElement).value)
    );
    if (expectedToBePresent) {
      expect(optionValues).toContain(role);
    } else {
      expect(optionValues).not.toContain(role);
    }
  }

  /**
   * This function removes blog editor role from the users.
   */
  async removeBlogEditorRoleFromUsername(username: string): Promise<void> {
    await this.goto(blogAdminUrl);
    await this.typeInInputField(blogEditorUsernameInput, username);
    await this.clickOnElementWithSelector(removeRoleButtonSelector);

    await this.expectElementToBeClickable(removeRoleButtonSelector, false);
  }

  /**
   * This function changes the blog tags limit.
   */
  async setMaximumTagLimitTo(limit: number): Promise<void> {
    // These steps are for deleting the existing value in the input field.
    await this.expectElementToBeVisible(maximumTagLimitInput);
    await this.clearAllTextFrom(maximumTagLimitInput);

    await this.typeInInputField(maximumTagLimitInput, limit.toString());
    await this.clickOnElementWithText(LABEL_FOR_SAVE_BUTTON);

    await this.expectAnyToastMessage('Saving...');
    await this.expectAnyToastMessage('Data saved successfully.');
    showMessage(`Successfully updated the tag limit to ${limit}!`);
  }

  /**
   * This function checks if the tag limit is not equal to.
   */
  async expectMaximumTagLimitNotToBe(limit: number): Promise<void> {
    await this.expectElementToBeVisible(maximumTagLimitInput);
    const tagLimit = await this.page.$eval(
      maximumTagLimitInput,
      element => (element as HTMLInputElement).value
    );
    if (parseInt(tagLimit) === limit) {
      throw new Error(`Maximum tag limit is already ${limit}!`);
    }
    showMessage(`Maximum tag limit is not ${limit}!`);
  }

  /**
   * This function checks if the tag limit is equal to.
   */
  async expectMaximumTagLimitToBe(limit: number): Promise<void> {
    await this.expectElementToBeVisible(maximumTagLimitInput);
    const tagLimit = await this.page.$eval(
      maximumTagLimitInput,
      element => (element as HTMLInputElement).value
    );
    if (parseInt(tagLimit) !== limit) {
      throw new Error(`Maximum tag limit is not ${limit}!`);
    }
    showMessage(`Maximum tag is currently ${limit}!`);
  }
}

export let BlogAdminFactory = (): BlogAdmin => new BlogAdmin();
