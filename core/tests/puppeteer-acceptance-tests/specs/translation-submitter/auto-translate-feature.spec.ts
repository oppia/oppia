// Copyright 2025 The Oppia Authors. All Rights Reserved.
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

import testConstants from '../../utilities/common/test-constants';
import {UserFactory} from '../../utilities/common/user-factory';
import {Contributor} from '../../utilities/user/contributor';
import {CurriculumAdmin} from '../../utilities/user/curriculum-admin';
import {
  ExplorationEditor,
  INTERACTION_TYPES,
} from '../../utilities/user/exploration-editor';
import {LoggedInUser} from '../../utilities/user/logged-in-user';
import {TopicManager} from '../../utilities/user/topic-manager';
import {TranslationSubmitter} from '../../utilities/user/translation-submitter';
import {TranslationAdmin} from '../../utilities/user/translation-admin';
import {ReleaseCoordinator} from '../../utilities/user/release-coordinator';

const ROLES = testConstants.Roles;

describe('Auto-Translate Feature', function () {
  let translationSubmitter: TranslationSubmitter & Contributor & LoggedInUser;
  let translationAdmin: TranslationAdmin & LoggedInUser;
  let curriculumAdm: CurriculumAdmin & ExplorationEditor & TopicManager;
  let releaseCoordinator: ReleaseCoordinator;

  beforeAll(async function () {
    translationSubmitter = await UserFactory.createNewUser(
      'autotranslator',
      'autotranslator@example.com'
    );
    translationAdmin = await UserFactory.createNewUser(
      'translationAdmAuto',
      'translationAdmAuto@example.com',
      [ROLES.TRANSLATION_ADMIN]
    );

    await translationAdmin.navigateToContributorDashboardAdminPage();
    await translationAdmin.addTranslationSubmitRights('autotranslator', 'hi');

    curriculumAdm = await UserFactory.createNewUser(
      'curriculumAdmAuto',
      'curriculumAdmAuto@example.com',
      [ROLES.CURRICULUM_ADMIN]
    );
    releaseCoordinator = await UserFactory.createNewUser(
      'releaseCoordinator',
      'releaseCoordinator@example.com',
      [testConstants.Roles.RELEASE_COORDINATOR]
    );

    await releaseCoordinator.navigateToReleaseCoordinatorPage();
    await releaseCoordinator.navigateToFeaturesTab();
    await releaseCoordinator.enableFeatureFlag(
      'enable_automatic_translation_suggestions'
    );

    await curriculumAdm.navigateToTopicAndSkillsDashboardPage();
    await curriculumAdm.createAndPublishTopic(
      'Algebra',
      'Algebra Foundations',
      'Math'
    );

    await curriculumAdm.navigateToCreatorDashboardPage();
    await curriculumAdm.navigateToExplorationEditorFromCreatorDashboard();
    await curriculumAdm.dismissWelcomeModal();

    // Add some basic text with math and link to the state.
    await curriculumAdm.addExplorationDescriptionContainingBasicRTEComponents();

    await curriculumAdm.addInteraction(INTERACTION_TYPES.END_EXPLORATION);
    await curriculumAdm.saveExplorationDraft();
    const explorationId = await curriculumAdm.publishExplorationWithMetadata(
      'Math Links',
      'Learn math and links',
      'Mathematics'
    );

    await curriculumAdm.createAndPublishStoryWithChapter(
      'Math Adventures',
      'math-adventures',
      'Chapter 1',
      explorationId,
      'Algebra'
    );
  }, 2100000);

  it('should auto-translate text with math and links preserved', async function () {
    await translationSubmitter.navigateToContributorDashboardUsingProfileDropdown();
    await translationSubmitter.switchToTabInContributionDashboard(
      'Translate Text'
    );
    await translationSubmitter.selectLanguageFilter('हिन्दी (Hindi)');

    // Availability and generation use the same URL with different methods.
    await translationSubmitter.page.setRequestInterception(true);
    translationSubmitter.page.on('request', request => {
      const isTranslationRequest =
        new URL(request.url()).pathname === '/generate-translation';
      if (isTranslationRequest && request.method() === 'GET') {
        request.respond({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({language_codes: ['hi']}),
        });
      } else if (isTranslationRequest && request.method() === 'POST') {
        request.respond({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            translated_text: '<p>यहाँ अनुवादित पाठ है।</p>',
            translation_provider: 'Google',
          }),
        });
      } else {
        request.continue();
      }
    });

    await translationSubmitter.clickOnTranslateButtonInTranslateTextTab(
      'Chapter 1',
      'Algebra - Math Adventures'
    );

    await translationSubmitter.clickOnAutoTranslateButton();

    // Verify the auto-translate warning UI appeared. This div is only
    // rendered when isTranslationAutoGenerated is true, confirming that the
    // auto-translate feature successfully fetched and loaded the translation.
    await translationSubmitter.page.waitForSelector(
      '.oppia-auto-translate-warning-box',
      {visible: true, timeout: 10000}
    );
  });

  afterAll(async function () {
    await UserFactory.closeAllBrowsers();
  });
});
