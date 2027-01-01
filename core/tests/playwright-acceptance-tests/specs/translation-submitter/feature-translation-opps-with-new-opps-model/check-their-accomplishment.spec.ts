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
 * @fileoverview Acceptance test from CUJv3 Doc
 * https://docs.google.com/document/d/1D7kkFTzg3rxUe3QJ_iPlnxUzBFNElmRkmAWss00nFno/
 *
 * TS.CD.02 Check their accomplishment.
 */

import {test} from '@playwright/test';
import testConstants from '../../../utilities/common/test-constants';
import {UserFactory} from '../../../utilities/common/user-factory';
import {Contributor} from '../../../utilities/user/contributor';
import {CurriculumAdmin} from '../../../utilities/user/curriculum-admin';
import {ExplorationEditor} from '../../../utilities/user/exploration-editor';
import {LoggedInUser} from '../../../utilities/user/logged-in-user';
import {ReleaseCoordinator} from '../../../utilities/user/release-coordinator';
import {TopicManager} from '../../../utilities/user/topic-manager';
import {TranslationReviewer} from '../../../utilities/user/translation-reviewer';
import {
  TranslationSubmitter,
  TranslationSubmitterFactory,
} from '../../../utilities/user/translation-submitter';

const ROLES = testConstants.Roles;

test.describe.configure({mode: 'serial'});

test.describe('Translation Submitter V2', function () {
  let translationSubmitter: TranslationSubmitter & Contributor & LoggedInUser;
  let curriculumAdmin: CurriculumAdmin & ExplorationEditor & TopicManager;
  let translationReviewer: TranslationReviewer & Contributor & LoggedInUser;
  let releaseCoordinator: ReleaseCoordinator;

  test.beforeAll(async function ({browser}) {
    test.setTimeout(900000);

    translationSubmitter = await UserFactory.createNewUser(
      'translator',
      'translator@example.com',
      browser,
      [],
      undefined,
      [TranslationSubmitterFactory],
      'domcontentloaded'
    );

    curriculumAdmin = await UserFactory.createNewUser(
      'curriculumAdm',
      'curriculumAdm@example.com',
      browser,
      [ROLES.CURRICULUM_ADMIN]
    );

    translationReviewer = await UserFactory.createNewUser(
      'translationReviewer',
      'translationReviewer@example.com',
      browser,
      [ROLES.TRANSLATION_REVIEWER],
      'hi'
    );

    releaseCoordinator = await UserFactory.createNewUser(
      'releaseCoordinator',
      'releaseCoordinator@example.com',
      browser,
      [ROLES.RELEASE_COORDINATOR]
    );

    await releaseCoordinator.enableFeatureFlag(
      'enable_translation_opps_with_new_opp_models'
    );

    const explorationId =
      await curriculumAdmin.createAndPublishExplorationWithCards('Fair Share');

    await curriculumAdmin.navigateToTopicAndSkillsDashboardPage();
    await curriculumAdmin.createAndPublishTopic(
      'Fractions',
      'Fraction Foundations',
      'Unit Fractions',
      true
    );
    await curriculumAdmin.createAndPublishStoryWithChapter(
      'The Picnic Problem',
      'the-picnic-problem',
      'Cutting the Pies',
      explorationId,
      'Fractions'
    );

    await translationSubmitter.navigateToContributorDashboardUsingProfileDropdown();
    await translationSubmitter.switchToTabInContributionDashboard(
      'Translate Text'
    );
    await translationSubmitter.selectLanguageFilter('हिन्दी (Hindi)');
    await translationSubmitter.clickOnTranslateButtonInTranslateTextTab(
      'Cutting the Pies',
      'Exploration - Fractions'
    );

    await translationSubmitter.clickOnSkipTranslationButton();
    await translationSubmitter.clickOnSkipTranslationButton();
    await translationSubmitter.typeTextForRTE('सामग्री 0');
    await translationSubmitter.saveTranslationAndMoveToNextItem(
      'Save and translate another',
      'Submitted translation for review.'
    );

    await translationSubmitter.clickOnSkipTranslationButton();
    await translationSubmitter.typeTextForRTE('सामग्री 1');
    await translationSubmitter.saveTranslationAndMoveToNextItem(
      'Save and close',
      'Submitted translation for review.'
    );
    await translationSubmitter.switchToTabInContributionDashboard(
      'My Contributions'
    );

    await translationReviewer.navigateToContributorDashboardUsingProfileDropdown();
    await translationReviewer.clickOnTranslateButtonInTranslateTextTabInTranslationReview(
      'Cutting the Pies',
      'Exploration - Fractions'
    );
    await translationReviewer.startTranslationReview(
      'सामग्री 0',
      'Fractions / Cutting the Pies'
    );
    await translationReviewer.submitTranslationReview('accept');
    await translationReviewer.submitTranslationReview('accept');
  });

  test('should be able to verify contribution stats', async function () {
    await translationSubmitter.navigateToTabInMyContributions(
      'Contribution Stats'
    );

    await translationSubmitter.selectContributionTypeInContributionDashboard(
      'Translation Contributions'
    );

    await translationSubmitter.expectContributionTableToContainRow([
      null,
      'Fractions',
      '2',
      '4',
    ]);

    await translationSubmitter.expectScreenshotToMatch(
      'translationSubmitterAccomplishment'
    );
  });

  test('should be able to check badges earned', async function () {
    await translationSubmitter.navigateToTabInMyContributions('Badges');
    await translationSubmitter.expectScreenshotToMatch(
      'translationSubmitterBadges'
    );
    await translationSubmitter.expectBadgesToContain(
      '1',
      'Submission',
      'हिन्दी'
    );
  });

  test.afterAll(async function () {
    await UserFactory.closeAllBrowsers();
  });
});
