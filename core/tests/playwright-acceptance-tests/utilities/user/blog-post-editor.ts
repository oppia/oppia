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
 * @fileoverview Blog post editor users utility file.
 */

import {expect, Page} from '@playwright/test';
import {BaseUser} from '../common/playwright-utils';
import testConstants from '../common/test-constants';
import {showMessage} from '../common/show-message';
import {RTEEditor} from '../common/rte-editor';

// URLs.
const blogDashboardUrl = testConstants.URLs.BlogDashboard;

const blogPostThumbnailImage = testConstants.data.blogPostThumbnailImage;

// Selectors for the blog dashboard.
const blogAuthorBioField = 'textarea.e2e-test-blog-author-bio-field';
const usernameInputSelector = '.e2e-test-blog-author-name-field';
const authorBioSaveButton = 'button.e2e-test-save-author-details-button';
const updateUsernameIconSelector = '.e2e-test-update-blog-editor-username';
const updateBioIconSelector = '.e2e-test-update-blog-editor-bio';
const usernameInBlogDashboardSelector = '.e2e-test-username-visible';
const bioInBlogDashboardSelector = '.e2e-test-bio-visible';
const authorDetailsModalHeaderSelector =
  '.e2e-test-blog-author-details-modal .e2e-test-modal-header';
const newBlogPostButtonSelector = '.e2e-test-create-blog-post-button';
const firstPostButtonSelector = '.e2e-test-first-post-button';
const newPostButtonSelector = '.e2e-test-new-post-button';
const gridViewButtonSelector = '.e2e-test-tiles-view-button';
const listViewButtonSelector = '.e2e-test-list-view-button';
const editBlogPostBtnSelector = '.e2e-test-edit-blog-post-button';
const deleteBlogPostBtnSelector =
  '.cdk-overlay-pane .e2e-test-delete-blog-post-button';
const blogPostEditBoxSelector = '.e2e-test-blog-post-edit-box';
const listOfBlogsInBlogDashboard = '.blog-dashboard-tile-content';
const blogPostTitlePage = '.e2e-test-blog-post-title';
const blogPostTitleSelector = '.e2e-test-blog-post-tile-title';
const publishedBlogsTabSelector = '.e2e-test-published-blogs-tab';

// Selectors for the blog post editor.
const blogTitleInput = 'input.e2e-test-blog-post-title-field';
const blogBodyInput = 'div.e2e-test-rte';
const editBlogSelector = '.e2e-test-content-button';
const thumbnailPhotoBox = 'div.e2e-test-photo-clickable';
const addThumbnailImageButton = 'button.e2e-test-photo-upload-submit';
const tagSelector = '.e2e-test-blog-post-tags';
const blogBodySaveButtonSelector = '.e2e-test-save-blog-post-content';
const publishBlogPostButton = 'button.e2e-test-publish-blog-post-button';
const saveDraftButtonSelector = '.e2e-test-save-as-draft-button';
const confirmButtonSelector = 'button.e2e-test-confirm-button';
const blogPostEditorContainerSelector = '.e2e-test-blog-post-editor-container';
const editBlogBodySelector = '.e2e-test-ck-editor';
const blogTitleHelpSelector = '.e2e-test-blog-title-help';
const previewBlogPostButtonSelector = '.e2e-test-blog-card-preview-button';
const closePreviewModalButtonSelector = '.e2e-test-close-preview-button';
const blogPostFullPreviewSelector = '.e2e-test-blog-post-full-preview';
const blogCardPreviewSelector = '.e2e-test-blog-card-preview';
const photoUploadErrorSelector = '.e2e-test-upload-error';

// Selectors for pasting content in the blog post body rich text editor.
const mobileBlogBodyInputWithText = 'div.e2e-test-rte p';
const pasteErrorBox = '.e2e-test-oppia-rte-paste-error-box';
const dismissPasteErrorButton = '.e2e-test-oppia-dismiss-paste-error-button';
const pasteValidComponentsButton = '.e2e-test-oppia-paste-valid-content-button';
const cancelPasteButton = '.e2e-test-oppia-cancel-rte-paste-button';

export class BlogPostEditor extends BaseUser {
  /**
   * Function for navigating to the blog dashboard page.
   */
  async navigateToBlogDashboardPage(): Promise<void> {
    await this.goto(blogDashboardUrl);
  }

  /**
   * Opens the published posts tab on the blog dashboard.
   */
  async navigateToPublishedBlogPosts(): Promise<void> {
    await this.navigateToBlogDashboardPage();
    await this.page.getByRole('tab', {name: /PUBLISHED/}).click();
    await this.expectElementToBeVisible(publishedBlogsTabSelector);
  }

  /**
   * Checks the number of published posts shown on the dashboard.
   * @param {number} count - The expected number of published posts.
   */
  async expectPublishedBlogPostCountToBe(count: number): Promise<void> {
    await expect(
      this.page.locator(
        `${publishedBlogsTabSelector} oppia-blog-dashboard-tile`
      )
    ).toHaveCount(count);
  }

  /**
   * Checks that exactly one published post has the given title.
   * @param {string} title - The published blog post title.
   */
  async expectPublishedBlogPostWithTitleToBePresent(
    title: string
  ): Promise<void> {
    await expect(
      this.page.locator(`${publishedBlogsTabSelector} ${blogPostTitlePage}`)
    ).toHaveText(title);
  }

  /**
   * Function for adding blog post author bio in blog dashboard.
   */
  async addUserBioInBlogDashboard(): Promise<void> {
    const inputBar = await this.isElementVisible(blogAuthorBioField);
    // It is used here to avoid filling the user bio each time. We fill it
    // only once when the user is accessing the blog dashboard for the first
    // time.
    if (inputBar) {
      await this.typeInInputField(usernameInputSelector, 'blogPostWriter');
      await this.typeInInputField(blogAuthorBioField, 'Dummy-User-Bio');
      await this.expectElementToBeClickable(authorBioSaveButton);
      await this.clickOnElementWithSelector(authorBioSaveButton);
      await this.expectElementToBeVisible(authorBioSaveButton, false);
    }
  }

  /**
   * Function for opening the blog editor page for a new blog post.
   */
  async openBlogEditorPage(): Promise<void> {
    await this.addUserBioInBlogDashboard();
    await this.clickOnElementWithSelector(newBlogPostButtonSelector);
    await this.expectPublishButtonToBeDisabled();
  }

  /**
   * Function for checking that the publish button is disabled when the blog
   * post data is not completely filled.
   */
  async expectPublishButtonToBeDisabled(): Promise<void> {
    await this.expectElementToBeVisible(publishBlogPostButton);
    await expect(this.page.locator(publishBlogPostButton)).toBeDisabled();
    showMessage(
      'Published button is disabled when blog post data is not completely' +
        ' filled.'
    );
  }

  /**
   * Function for uploading a thumbnail image for the blog post.
   * @param {string} imagePath - The path of the image to upload.
   */
  async uploadBlogPostThumbnailImage(
    imagePath: string = blogPostThumbnailImage
  ): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      await this.uploadFile(imagePath);
      await this.clickOnElementWithSelector(addThumbnailImageButton);

      await this.expectElementToBeVisible(addThumbnailImageButton, false);
    } else {
      await this.expectElementToBeVisible(thumbnailPhotoBox);
      await this.clickOnElementWithSelector(thumbnailPhotoBox);
      await this.uploadFile(imagePath);
      await this.waitForElementToStabilize(addThumbnailImageButton);
      await this.clickOnElementWithSelector(addThumbnailImageButton);
      await this.page.waitForSelector('body.modal-open', {state: 'detached'});
    }
  }

  /**
   * Function for updating the title of the blog post.
   * @param {string} newBlogPostTitle - The new title of the blog post.
   */
  async updateBlogPostTitle(newBlogPostTitle: string): Promise<void> {
    await this.expectElementToBeVisible(blogTitleInput);
    await this.clearAllTextFrom(blogTitleInput);
    await this.typeInInputField(blogTitleInput, newBlogPostTitle);
    await this.page.keyboard.press('Tab');

    await expect(this.page.locator(blogTitleInput)).toHaveValue(
      newBlogPostTitle
    );
  }

  /**
   * Function for updating the body text of the blog post.
   * @param {string} newBodyText - The new body text of the blog post.
   */
  async updateBodyTextTo(newBodyText: string): Promise<void> {
    if (!(await this.isElementVisible(blogBodyInput))) {
      await this.expectElementToBeVisible(editBlogSelector);
      await this.clickOnElementWithSelector(editBlogSelector);
    }
    await this.expectElementToBeVisible(blogBodyInput);
    await this.clearAllTextFrom(blogBodyInput);
    await this.typeInInputField(blogBodyInput, newBodyText);

    await this.expectTextContentToBe(blogBodyInput, newBodyText);
  }

  /**
   * Function for selecting or deselecting a tag of the blog post.
   * @param {string} tag - The name of the tag.
   * @param {boolean} shouldBePresent - Whether the tag should be selected
   *     after clicking on it.
   */
  async selectTag(tag: string, shouldBePresent: boolean = true): Promise<void> {
    // If the viewport is mobile and the blog body is not in edit mode,
    // click on the edit button to open the edit mode, so tags can be added.
    if (
      this.isViewportAtMobileWidth() &&
      !(await this.isElementVisible(blogBodyInput))
    ) {
      await this.expectElementToBeVisible(editBlogSelector);
      await this.clickOnElementWithSelector(editBlogSelector);
    }
    await this.expectElementToBeVisible(tagSelector);

    const tagElement = this.page
      .locator(tagSelector)
      .filter({hasText: new RegExp(`^\\s*${tag}\\s*$`)})
      .first();
    await tagElement.click();

    await expect(tagElement.locator('button')).toHaveAttribute(
      'aria-pressed',
      shouldBePresent ? 'true' : 'false'
    );
  }

  /**
   * Function for saving the changes made to the blog post body.
   * @param {boolean} skipVerification - Whether to skip verifying that the
   *     save button is hidden after saving.
   */
  async saveBlogBodyChanges(skipVerification: boolean = false): Promise<void> {
    await this.expectElementToBeVisible(blogBodySaveButtonSelector);
    await this.clickOnElementWithSelector(blogBodySaveButtonSelector);
    if (!skipVerification) {
      await this.expectElementToBeVisible(blogBodySaveButtonSelector, false);
    }
  }

  /**
   * Function for publishing the blog post.
   */
  async publishTheBlogPost(): Promise<void> {
    await this.clickOnElementWithText('PUBLISH');
    await this.expectElementToBeVisible(confirmButtonSelector);
    await this.waitForElementToStabilize(confirmButtonSelector);
    await this.clickOnElementWithSelector(confirmButtonSelector);
    await this.expectElementToBeVisible(confirmButtonSelector, false);
    showMessage('Successfully published a blog post!');
  }

  /**
   * Function for saving the blog post as a draft.
   */
  async saveTheDraftBlogPost(): Promise<void> {
    await this.expectElementToBeVisible(saveDraftButtonSelector);
    await this.clickOnElementWithSelector(saveDraftButtonSelector);

    await expect(this.page.locator(saveDraftButtonSelector)).toBeDisabled();
  }

  /**
   * Fills the bio in the register modal shown when first visiting the blog
   * dashboard.
   * @param {string} bio - The bio to enter in the register modal.
   */
  async updateUserBioInRegisterModal(bio: string): Promise<void> {
    await this.expectElementToBeVisible(blogAuthorBioField);
    await this.clearAllTextFrom(blogAuthorBioField);
    await this.typeInInputField(blogAuthorBioField, bio);
    await this.expectElementValueToBe(blogAuthorBioField, bio);
  }

  /**
   * Fills the username in the register modal shown when first visiting the
   * blog dashboard.
   * @param {string} username - The username to enter in the register modal.
   */
  async updateUsernameInRegisterModal(username: string): Promise<void> {
    await this.expectElementToBeVisible(usernameInputSelector);
    await this.clearAllTextFrom(usernameInputSelector);
    await this.typeInInputField(usernameInputSelector, username);
    await this.expectElementValueToBe(usernameInputSelector, username);
  }

  /**
   * Clicks the Save button in the blog profile modal.
   */
  async clickOnSaveProfileButton(): Promise<void> {
    await this.expectElementToBeVisible(authorBioSaveButton);
    await this.clickOnElementWithSelector(authorBioSaveButton);
    await this.expectElementToBeVisible(authorBioSaveButton, false);
  }

  /**
   * Checks the disabled/enabled state of the Save button in the profile
   * register modal.
   * @param {'disabled' | 'enabled' | 'hidden'} status - The expected state of
   *     the register button.
   */
  async expectRegisterButtonToBe(
    status: 'disabled' | 'enabled' | 'hidden'
  ): Promise<void> {
    if (status === 'hidden') {
      await this.expectElementToBeVisible(authorBioSaveButton, false);
    } else if (status === 'disabled') {
      await this.expectElementToBeClickable(authorBioSaveButton, false);
    } else {
      await this.expectElementToBeClickable(authorBioSaveButton);
    }
  }

  /**
   * Checks that the author details modal is open, using its heading.
   */
  async expectAuthorDetailsModalToBeOpen(): Promise<void> {
    await this.expectTextContentToBe(
      authorDetailsModalHeaderSelector,
      'Add your Author Name and Biography:'
    );
  }

  /**
   * Clicks the edit icon next to the author name in the blog dashboard and
   * waits for the author details modal to open.
   */
  async clickOnUpdateUsernameIcon(): Promise<void> {
    await this.expectElementToBeVisible(updateUsernameIconSelector);
    await this.clickOnElementWithSelector(updateUsernameIconSelector);
    await this.expectAuthorDetailsModalToBeOpen();
  }

  /**
   * Clicks the edit icon next to the author bio in the blog dashboard and
   * waits for the author details modal to open.
   */
  async clickOnUpdateBioIcon(): Promise<void> {
    await this.expectElementToBeVisible(updateBioIconSelector);
    await this.clickOnElementWithSelector(updateBioIconSelector);
    await this.expectAuthorDetailsModalToBeOpen();
  }

  /**
   * Checks the author name shown in the blog dashboard.
   * @param {string} username - The expected author name.
   */
  async expectUsernameInBlogDashboardToBe(username: string): Promise<void> {
    await this.expectTextContentToBe(usernameInBlogDashboardSelector, username);
  }

  /**
   * Checks the author bio shown in the blog dashboard.
   * @param {string} bio - The expected author bio.
   */
  async expectBioInBlogDashboardToBe(bio: string): Promise<void> {
    await this.expectTextContentToBe(bioInBlogDashboardSelector, bio);
  }

  /**
   * Checks whether the "+ Blog Post" (new post) button is visible.
   * @param {boolean} visible - Whether the button should be visible.
   */
  async expectNewBlogPostButtonToBeVisible(
    visible: boolean = true
  ): Promise<void> {
    await this.expectElementToBeVisible(newPostButtonSelector, visible);
  }

  /**
   * Checks whether the "Create new blog post" (first post) button is visible.
   * @param {boolean} visible - Whether the button should be visible.
   */
  async expectFirstBlogPostButtonToBeVisible(
    visible: boolean = true
  ): Promise<void> {
    await this.expectElementToBeVisible(firstPostButtonSelector, visible);
  }

  /**
   * Checks that the blog editor container is on screen.
   */
  async expectToBeOnBlogEditorPage(): Promise<void> {
    await this.expectElementToBeVisible(blogPostEditorContainerSelector);
  }

  /**
   * Clicks on the thumbnail photo box to open the upload dialog (desktop
   * only).
   */
  async clickOnThumbnailImage(): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      showMessage('Skipped: click on thumbnail image (mobile).');
      return;
    }
    await this.expectElementToBeVisible(thumbnailPhotoBox);
    await this.clickOnElementWithSelector(thumbnailPhotoBox);
  }

  /**
   * Checks the error message that appears when an invalid image is uploaded.
   * @param {string} expectedMessage - The expected error message.
   */
  async expectPhotoUploadErrorMessageToBe(
    expectedMessage: string
  ): Promise<void> {
    await this.expectElementToBeVisible(photoUploadErrorSelector);
    await this.expectElementContentToContain(
      photoUploadErrorSelector,
      expectedMessage
    );
  }

  /**
   * Checks that the title validation help text contains the given string.
   * @param {string} helpText - The expected help text.
   */
  async expectBlogTitleHelpToContain(helpText: string): Promise<void> {
    await this.expectElementToBeVisible(blogTitleHelpSelector);
    const blogTitleHelpContents = await this.page.$$eval(
      blogTitleHelpSelector,
      elements => elements.map(element => element.textContent)
    );
    expect(blogTitleHelpContents).toContain(helpText);
  }

  /**
   * Checks if the tag limit text is present on the page.
   * @param {number} tagLimit - The tag limit to check.
   */
  async expectTagLimitTextToBe(tagLimit: number): Promise<void> {
    const tagLimitTextSelector = '.e2e-test-tag-limit-text';
    await this.expectTextContentToBe(
      tagLimitTextSelector,
      `Limit of ${tagLimit}`
    );
  }

  /**
   * Checks if the remaining tags limit text is present on the page.
   * @param {number} tagLimit - The remaining tag limit to check.
   */
  async expectRemainingTagsLimitTextToBe(tagLimit: number): Promise<void> {
    const remainingTagsLimitTextSelector =
      '.e2e-test-remaining-tags-limit-text';
    await this.expectTextContentToBe(
      remainingTagsLimitTextSelector,
      `${tagLimit} more tags can still be added.`
    );
  }

  /**
   * Uses all available RTE features to fill the blog body and then saves.
   */
  async updateBlogBodyUsingAllRTEFeatures(): Promise<void> {
    await this.expectElementToBeVisible(editBlogBodySelector);
    const rteEditor = new RTEEditor(this);

    // Heading paragraph.
    await this.clickOnElementWithSelector(editBlogBodySelector);
    await rteEditor.changeFormatTo('heading');
    await this.page.keyboard.type('Test Heading\n');

    // Normal paragraph.
    await rteEditor.changeFormatTo('normal');
    await this.page.keyboard.type('Test Normal Paragraph\n');

    // Bold text.
    await rteEditor.clickOnRTEOptionWithTitle('Bold');
    await this.page.keyboard.type('Test Bold Text\n');
    await rteEditor.clickOnRTEOptionWithTitle('Bold');

    // Italic text.
    await rteEditor.clickOnRTEOptionWithTitle('Italic');
    await this.page.keyboard.type('Test Italic Text\n');
    await rteEditor.clickOnRTEOptionWithTitle('Italic');

    // Numbered list, Increase Indent, and Decrease Indent.
    await rteEditor.clickOnRTEOptionWithTitle('Numbered List');
    await this.page.keyboard.type('Numbered List Item 1\n');
    await rteEditor.clickOnRTEOptionWithTitle('Increase Indent');
    await this.page.keyboard.type('Numbered List Item 1.1\n');
    await rteEditor.clickOnRTEOptionWithTitle('Decrease Indent');
    await this.page.keyboard.type('Numbered List Item 2\n');
    await rteEditor.clickOnRTEOptionWithTitle('Numbered List');

    // Bulleted list.
    await rteEditor.clickOnRTEOptionWithTitle('Bulleted List');
    await this.page.keyboard.type('Bulleted List Item 1\n');
    await this.page.keyboard.type('Bulleted List Item 2\n');
    await rteEditor.clickOnRTEOptionWithTitle('Bulleted List');

    // Pre formatted text.
    await rteEditor.clickOnRTEOptionWithTitle('Pre');
    await this.page.keyboard.type('Pre formatted text\n');

    // Block quote.
    await rteEditor.clickOnRTEOptionWithTitle('Block Quote');
    await this.page.keyboard.type('Block Quote text\n');
    await rteEditor.clickOnRTEOptionWithTitle('Block Quote');

    // Save changes.
    await this.saveBlogBodyChanges();
  }

  /**
   * Opens the blog post preview modal.
   */
  async previewBlogPost(): Promise<void> {
    await this.expectElementToBeVisible(previewBlogPostButtonSelector);
    await this.clickOnElementWithSelector(previewBlogPostButtonSelector);
    await this.expectElementToBeVisible(blogPostFullPreviewSelector);
  }

  /**
   * Switches to the blog card preview tab in the preview modal.
   */
  async switchToBlogCardPreviewTab(): Promise<void> {
    await this.clickOnElementWithText('Blog Card Preview');
    await this.expectElementToBeVisible(blogCardPreviewSelector);
  }

  /**
   * Closes the blog post preview modal.
   */
  async closePreviewModal(): Promise<void> {
    await this.expectElementToBeVisible(closePreviewModalButtonSelector);
    await this.clickOnElementWithSelector(closePreviewModalButtonSelector);
    await this.expectElementToBeVisible(closePreviewModalButtonSelector, false);
  }

  /**
   * Checks that the currently selected tab header in the blog dashboard
   * matches the given text (e.g. 'DRAFTS (1)').
   * @param {string} expectedHeader - The expected tab header text.
   */
  async expectCurrentMatTabHeaderToBe(expectedHeader: string): Promise<void> {
    const activeTabSelector = '.mat-tab-label-active .mat-tab-label-content';
    await this.expectElementToBeVisible(activeTabSelector);
    await this.expectTextContentToBe(activeTabSelector, expectedHeader);
  }

  /**
   * Checks that both the tiles-view and list-view toggle buttons are visible
   * (desktop only).
   */
  async expectTilesViewAndListViewButtonsArePresent(): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      showMessage(
        'Skipped: tiles/list view buttons are not present on mobile.'
      );
      return;
    }
    await this.expectElementToBeVisible(gridViewButtonSelector);
    await this.expectElementToBeVisible(listViewButtonSelector);
  }

  /**
   * Clicks the tiles-view or list-view toggle button and verifies the
   * corresponding container becomes visible.
   * @param {'tiles' | 'list'} view - The view mode to switch to.
   */
  async changeBlogPostViewTo(view: 'tiles' | 'list'): Promise<void> {
    const selector = `.e2e-test-${view}-view-button`;
    const viewContainerSelector = `.e2e-test-${view}-view-dashboard`;
    await this.expectElementToBeVisible(selector);
    await this.clickOnElementWithSelector(selector);
    await this.expectElementToBeVisible(viewContainerSelector);
  }

  /**
   * Clicks the edit (three-dots) menu for a draft post with the given title
   * and then clicks the Edit button.
   * @param {string} draftBlogPostTitle - The title of the draft blog post to
   *     edit.
   */
  async editDraftBlogPostWithTitle(draftBlogPostTitle: string): Promise<void> {
    await this.expectElementToBeVisible(listOfBlogsInBlogDashboard);
    const allDraftBlogPosts = await this.page.$$(listOfBlogsInBlogDashboard);
    for (let i = 0; i < allDraftBlogPosts.length; i++) {
      const checkDraftBlogPostTitle = await allDraftBlogPosts[i].$eval(
        blogPostTitlePage,
        element => (element as HTMLElement).innerText
      );
      if (draftBlogPostTitle === checkDraftBlogPostTitle) {
        await allDraftBlogPosts[i].$eval(blogPostEditBoxSelector, element =>
          (element as HTMLElement).click()
        );
        await this.clickOnElementWithSelector(editBlogPostBtnSelector);
        return;
      }
    }
    throw new Error(
      `Draft blog post with title ${draftBlogPostTitle} not found.`
    );
  }

  /**
   * Deletes the draft blog post with the given title via its three-dots menu.
   * @param {string} draftBlogPostTitle - The title of the draft blog post to
   *     delete.
   */
  async deleteDraftBlogPostWithTitle(
    draftBlogPostTitle: string
  ): Promise<void> {
    await this.expectElementToBeVisible(listOfBlogsInBlogDashboard);
    const allDraftBlogPosts = await this.page.$$(listOfBlogsInBlogDashboard);
    for (let i = 0; i < allDraftBlogPosts.length; i++) {
      const checkDraftBlogPostTitle = await allDraftBlogPosts[i].$eval(
        blogPostTitlePage,
        element => (element as HTMLElement).innerText
      );
      if (draftBlogPostTitle === checkDraftBlogPostTitle) {
        await this.clickOnElementWithSelector(
          blogPostEditBoxSelector,
          {},
          allDraftBlogPosts[i]
        );
        await this.expectElementToBeClickable(deleteBlogPostBtnSelector);
        await this.clickOnElementWithSelector(deleteBlogPostBtnSelector);
        await this.expectElementToBeVisible('div.modal-dialog');
        await this.clickOnElementWithSelector(confirmButtonSelector);
        await this.expectElementToBeVisible(confirmButtonSelector, false);
        showMessage('Draft blog post deleted successfully.');
        return;
      }
    }
    throw new Error(
      'Draft blog post with given title does not exist in the blog dashboard!'
    );
  }

  /**
   * Checks that the blog post with the given title appears on the blog page.
   * @param {string} blogPostTitle - The title of the blog post to check for.
   */
  async expectBlogPostToBePresent(blogPostTitle: string): Promise<void> {
    await this.expectElementToBeVisible(blogPostTitleSelector);
    const titles = await this.page.$$eval(blogPostTitleSelector, elements =>
      elements.map(el => el.textContent?.trim() ?? '')
    );
    if (!titles.includes(blogPostTitle)) {
      throw new Error(
        `Blog post with title "${blogPostTitle}" was not found on the blog page.`
      );
    }
    showMessage(`Blog post "${blogPostTitle}" is present on the blog page.`);
  }

  /**
   * Checks that the blog dashboard lists the given number of blog posts.
   * @param {number} number - The expected number of blog posts.
   */
  async expectNumberOfBlogPostsToBe(number: number): Promise<void> {
    await expect(this.page.locator(listOfBlogsInBlogDashboard)).toHaveCount(
      number
    );
    showMessage(`Number of blog posts is equal to ${number}`);
  }

  /**
   * Creates a draft blog post with the given title and opens the rich text
   * editor of its body.
   * @param {string} draftBlogPostTitle - The title of the draft blog post.
   */
  async createDraftBlogPostWithTitleAndOpenBodyRte(
    draftBlogPostTitle: string
  ): Promise<void> {
    await this.openBlogEditorPage();
    await this.updateBlogPostTitle(draftBlogPostTitle);
    await this.updateBodyTextTo('test blog post body content');
  }

  /**
   * Pastes the contents of the clipboard into the blog post body rich text
   * editor.
   */
  async pasteContentInBlogPostContentRte(): Promise<void> {
    await this.grantClipboardPermissions();
    await this.pasteTextTo(
      this.isViewportAtMobileWidth()
        ? mobileBlogBodyInputWithText
        : blogBodyInput
    );
  }

  /**
   * Dismisses the paste error that appears when only invalid components were
   * pasted into the rich text editor.
   */
  async clickOnDismissPasteErrorButton(): Promise<void> {
    await this.expectElementToBeVisible(pasteErrorBox);
    await this.clickOnElementWithSelector(dismissPasteErrorButton);
    await this.expectElementToBeVisible(pasteErrorBox, false);
  }

  /**
   * Clicks on the button that pastes only the valid components. The button
   * appears when invalid components were pasted along with valid ones.
   * @param {string} textPasted - The valid text expected in the editor after
   * the paste.
   */
  async clickOnPasteValidComponentsButton(textPasted: string): Promise<void> {
    await this.expectElementToBeVisible(pasteErrorBox);
    await this.clickOnElementWithSelector(pasteValidComponentsButton);
    await this.expectElementToBeVisible(pasteErrorBox, false);
    await this.expectTextContentToContain(blogBodyInput, textPasted);
  }

  /**
   * Clicks on the button that cancels the paste. The button appears when
   * invalid components were pasted along with valid ones.
   */
  async clickOnCancelPasteButton(): Promise<void> {
    await this.expectElementToBeVisible(pasteErrorBox);
    await this.clickOnElementWithSelector(cancelPasteButton);
    await this.expectElementToBeVisible(pasteErrorBox, false);
  }

  /**
   * Types some text in the rich text editor, which cancels the pending paste.
   */
  async typeInRteToDismissError(): Promise<void> {
    await this.expectElementToBeVisible(pasteErrorBox);
    await this.typeInInputField(blogBodyInput, 'qwerty');
    await this.expectElementToBeVisible(pasteErrorBox, false);
  }
}

export const BlogPostEditorFactory = (page: Page): BlogPostEditor => {
  return new BlogPostEditor(page);
};
