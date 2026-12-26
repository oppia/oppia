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
 * @fileoverview Acceptance test for rejecting a duplicate blog post title.
 */

import {test} from '@playwright/test';
import {UserFactory} from '../../utilities/common/user-factory';
import {BlogPostEditor} from '../../utilities/user/blog-post-editor';
import testConstants from '../../utilities/common/test-constants';

const ROLES = testConstants.Roles;
const DUPLICATE_TITLE_WARNING =
  'Blog Post with the given title exists already. Please use a different title.';

test.describe('Blog Editor', function () {
  let blogPostEditor: BlogPostEditor;

  test.beforeAll(async function ({browser}) {
    blogPostEditor = await UserFactory.createNewUser(
      'blogPostEditor',
      'blog_post_editor@example.com',
      browser,
      [ROLES.BLOG_POST_EDITOR]
    );
  });

  test('should prevent publishing a duplicate blog post', async function () {
    await blogPostEditor.navigateToBlogDashboardPage();
    await blogPostEditor.updateUsernameInRegisterModal('blogPostEditor');
    await blogPostEditor.updateUserBioInRegisterModal('Dummy-User-Bio');
    await blogPostEditor.clickOnSaveProfileButton();

    await blogPostEditor.expectFirstBlogPostButtonToBeVisible();
    await blogPostEditor.openBlogEditorPage();
    await blogPostEditor.uploadBlogPostThumbnailImage();
    await blogPostEditor.updateBlogPostTitle('Test-Blog');
    await blogPostEditor.updateBodyTextTo('test blog post body content');
    await blogPostEditor.selectTag('News');
    await blogPostEditor.selectTag('International');
    await blogPostEditor.saveBlogBodyChanges();
    await blogPostEditor.publishTheBlogPost();

    await blogPostEditor.navigateToPublishedBlogPosts();
    await blogPostEditor.expectPublishedBlogPostCountToBe(1);
    await blogPostEditor.expectPublishedBlogPostWithTitleToBePresent(
      'Test-Blog'
    );
    await blogPostEditor.expectScreenshotToMatch(
      'blogEditorPageWithPublishedBlogPostTitle'
    );

    await blogPostEditor.navigateToBlogDashboardPage();
    await blogPostEditor.clickOnElementWithText('NEW POST');
    await blogPostEditor.expectPublishButtonToBeDisabled();
    await blogPostEditor.uploadBlogPostThumbnailImage();
    await blogPostEditor.updateBlogPostTitle('Test-Blog');
    await blogPostEditor.expectErrorModalToBeVisible();
    await blogPostEditor.expectErrorModalMessageToBe(DUPLICATE_TITLE_WARNING);
    await blogPostEditor.scrollToBottomOfPage();
    await blogPostEditor.expectScreenshotToMatch(
      'blogEditorPageWithErrorMessageForDuplicateBlogPostTitle'
    );
    await blogPostEditor.closeErrorModal();
    await blogPostEditor.updateBodyTextTo(
      'test blog post body content - duplicate'
    );
    await blogPostEditor.selectTag('News');
    await blogPostEditor.selectTag('International');
    await blogPostEditor.saveBlogBodyChanges();
    await blogPostEditor.expectPublishButtonToBeDisabled();
  });

  test.afterAll(async function () {
    await UserFactory.closeAllBrowsers();
  });
});
