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
 * @fileoverview Acceptance test verifying the auto-translate generation flow.
 */

import {test} from '@playwright/test';
import testConstants from '../../utilities/common/test-constants';
import {UserFactory} from '../../utilities/common/user-factory';
import {
  Contributor,
  ContributorFactory,
} from '../../utilities/user/contributor';
import {CurriculumAdmin} from '../../utilities/user/curriculum-admin';
import {ExplorationEditor} from '../../utilities/user/exploration-editor';
import {LoggedInUser} from '../../utilities/user/logged-in-user';
import {TopicManager} from '../../utilities/user/topic-manager';
import {ReleaseCoordinator} from '../../utilities/user/release-coordinator';
import {
  TranslationSubmitter,
  TranslationSubmitterFactory,
} from '../../utilities/user/translation-submitter';

const ROLES = testConstants.Roles;

test.describe('Auto-Translate Feature', function () {
  // 4d: variables
  let translationSubmitter: TranslationSubmitter & Contributor & LoggedInUser;
  let curriculumAdm: CurriculumAdmin & ExplorationEditor & TopicManager;
  let releaseCoordinator: ReleaseCoordinator;
  test.beforeAll(async function ({browser}) {
    test.setTimeout(900000);

    // 4e: create users
    translationSubmitter = await UserFactory.createNewUser(
      'autotranslator',
      'autotranslator@example.com',
      browser,
      [],
      undefined,
      [ContributorFactory, TranslationSubmitterFactory]
    );
    const translationAdmin = await UserFactory.createNewSuperAdmin(browser);
    await translationAdmin.navigateToContributorDashboardAdminPageAsTranslationAdmin();
    for (const languageCode of ['hi', 'ak']) {
      await translationAdmin.addTranslationSubmitRights(
        'autotranslator',
        languageCode
      );
    }
    curriculumAdm = await UserFactory.createNewUser(
      'curriculumAdm',
      'curriculumAdm@example.com',
      browser,
      [ROLES.CURRICULUM_ADMIN]
    );
    releaseCoordinator = await UserFactory.createNewUser(
      'releaseCoordinator',
      'releaseCoordinator@example.com',
      browser,
      [ROLES.RELEASE_COORDINATOR]
    );
    // 4f: feature flag
    await releaseCoordinator.enableFeatureFlag(
      'enable_automatic_translation_suggestions'
    );

    //4g: create exploration (lesson)
    const explorationId =
      await curriculumAdm.createAndPublishExplorationWithCards(
        'Math Links',
        'Mathematics',
        1
      );

    //4h: topic and story
    await curriculumAdm.navigateToTopicAndSkillsDashboardPage();
    await curriculumAdm.createAndPublishTopic(
      'Algebra',
      'Algebra Foundations',
      'Math',
      true
    );
    await curriculumAdm.createAndPublishStoryWithChapter(
      'Math Adventures',
      'math-adventures',
      'Chapter 1',
      explorationId,
      'Algebra'
    );
  });

  // 4i: test
  test('should show the auto-translate warning after generating a translation', async function () {
    await translationSubmitter.navigateToContributorDashboardUsingProfileDropdown();
    await translationSubmitter.switchToTabInContributionDashboard(
      'Translate Text'
    );
    await translationSubmitter.selectLanguageFilter('हिन्दी (Hindi)');

    // Availability (GET) and generation (POST) use the same URL.
    await translationSubmitter.page.route(
      url => url.pathname === '/generate-translation',
      async route => {
        const method = route.request().method();
        if (method === 'GET') {
          await route.fulfill({json: {language_codes: ['hi']}});
        } else if (method === 'POST') {
          await route.fulfill({
            json: {
              translated_text: '<p>यहाँ अनुवादित पाठ है।</p>',
              translation_provider: 'Google',
            },
          });
        } else {
          await route.continue();
        }
      }
    );

    await translationSubmitter.clickOnTranslateButtonInTranslateTextTab(
      'Chapter 1',
      'Algebra - Math Adventures'
    );
    await translationSubmitter.clickOnAutoTranslateButton();
    await translationSubmitter.expectAutoTranslateWarningToBeVisible();
  });

  test.afterAll(async function () {
    await UserFactory.closeAllBrowsers();
  });
});
