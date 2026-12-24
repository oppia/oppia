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
 * TS.CD.01 Translate exploration in target language.
 */

import {expect, test} from '@playwright/test';
import {
  RTE_BUTTON_TITLES,
  RTEEditor,
} from '../../../utilities/common/rte-editor';
import testConstants from '../../../utilities/common/test-constants';
import {UserFactory} from '../../../utilities/common/user-factory';
import {Contributor} from '../../../utilities/user/contributor';
import {CurriculumAdmin} from '../../../utilities/user/curriculum-admin';
import {
  ExplorationEditor,
  INTERACTION_TYPES,
} from '../../../utilities/user/exploration-editor';
import {LoggedInUser} from '../../../utilities/user/logged-in-user';
import {ReleaseCoordinator} from '../../../utilities/user/release-coordinator';
import {TopicManager} from '../../../utilities/user/topic-manager';
import {
  TranslationSubmitter,
  TranslationSubmitterFactory,
} from '../../../utilities/user/translation-submitter';

const ROLES = testConstants.Roles;

const FEATURED_LANGUAGES = [
  'português (Portuguese)',
  'العربية (Arabic)',
  'Naijá (Nigerian Pidgin)',
  'español (Spanish)',
  'kiswahili (Swahili)',
  'हिन्दी (Hindi)',
  'Harshen Hausa (Hausa)',
  'Ásụ̀sụ́ Ìgbò (Igbo)',
  'Èdè Yoùbá (Yoruba)',
];

test.describe.configure({mode: 'serial'});

test.describe('Translation Submitter V2', function () {
  let translationSubmitter: TranslationSubmitter & Contributor & LoggedInUser;
  let curriculumAdm: CurriculumAdmin & ExplorationEditor & TopicManager;
  let releaseCoordinator: ReleaseCoordinator;

  test.beforeAll(async function ({browser}) {
    test.setTimeout(2100000);

    translationSubmitter = await UserFactory.createNewUser(
      'translator',
      'translator@example.com',
      browser,
      [],
      undefined,
      [TranslationSubmitterFactory]
    );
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

    await releaseCoordinator.enableFeatureFlag(
      'enable_translation_opps_with_new_opp_models'
    );

    await curriculumAdm.navigateToTopicAndSkillsDashboardPage();
    await curriculumAdm.createAndPublishTopic(
      'Fractions',
      'Fraction Foundations',
      'Math',
      true
    );

    await curriculumAdm.navigateToCreatorDashboardPage();
    await curriculumAdm.navigateToExplorationEditorFromCreatorDashboard();
    await curriculumAdm.dismissWelcomeModal();
    await curriculumAdm.addExplorationDescriptionContainingBasicRTEComponents();

    await curriculumAdm.addInteraction(INTERACTION_TYPES.CONTINUE_BUTTON);
    await curriculumAdm.viewOppiaResponses();
    await curriculumAdm.directLearnersToNewCard('Last Card');
    await curriculumAdm.saveExplorationDraft();
    await curriculumAdm.navigateToCard('Last Card');
    await curriculumAdm.addInteraction(INTERACTION_TYPES.END_EXPLORATION);
    await curriculumAdm.addImageRTEToCardContent(
      testConstants.data.profilePicture,
      'Profile Photo',
      'Profile Photo'
    );
    await curriculumAdm.saveExplorationDraft();
    const explorationId = await curriculumAdm.publishExplorationWithMetadata(
      'Fair Shares',
      'Learn dividing a birthday cake into equal parts',
      'Mathematics'
    );

    await curriculumAdm.createAndPublishStoryWithChapter(
      'The Picnic Problem',
      'the-picnic-problem',
      'Cutting the Pies',
      explorationId,
      'Fractions'
    );

    // Ten other opportunities ensure a second page while allowing the target
    // opportunity to be checked on the first page. Keeping them under another
    // topic lets the Fractions filter isolate the target opportunity.
    const explorationIds: string[] = [];
    for (let index = 1; index <= 10; index++) {
      explorationIds.push(
        await curriculumAdm.createAndPublishAMinimalExplorationWithTitle(
          `Quick Exploration ${index}`,
          'Algebra',
          false
        )
      );
    }
    const firstExplorationId = explorationIds[0];
    if (!firstExplorationId) {
      throw new Error(
        'Expected to create an exploration for the first chapter.'
      );
    }

    await curriculumAdm.createTopic('States of Matter', 'states-of-matter');
    await curriculumAdm.createAndPublishStoryWithChapter(
      'The Mystery of the Melting Ice',
      'melting-ice',
      'The Foggy Window',
      firstExplorationId,
      'States of Matter'
    );
    for (const id of explorationIds.slice(1)) {
      await curriculumAdm.openStoryEditor(
        'The Mystery of the Melting Ice',
        'States of Matter'
      );
      await curriculumAdm.addChapter(`Chapter ${id}`, id);
      await curriculumAdm.saveStoryDraft();
    }
  });

  test('should be able to navigate to contribution page', async function () {
    await translationSubmitter.navigateToContributorDashboardUsingProfileDropdown();
    if (!translationSubmitter.isViewportAtMobileWidth()) {
      await expect(
        translationSubmitter.page.locator('.e2e-test-username')
      ).toHaveText('translator');
    }
    await translationSubmitter.expectScreenshotToMatch('contributorDashboard');

    await translationSubmitter.switchToTabInContributionDashboard(
      'Translate Text'
    );
    await translationSubmitter.expectActiveTabNameToBe('Translate Text');
    await translationSubmitter.expectActiveTabDescriptionToBe(
      'Translate the lesson text to help non-English speakers follow the lessons.'
    );
    await translationSubmitter.expectTranslationOpportunitiesToBePresent(false);
    await translationSubmitter.expectScreenshotToMatch(
      'translationTabInContributionDashboard'
    );

    await translationSubmitter.clickOnLanguageFilterDropdown();
    await translationSubmitter.expectFeaturedLanguagesToContain(
      FEATURED_LANGUAGES
    );
    await translationSubmitter.mouseOverFeaturedLanguageTooltip(
      0,
      'For learners in Brazil, Angola and Mozambique.'
    );

    await translationSubmitter.selectLanguageFilter('हिन्दी (Hindi)');
    await translationSubmitter.expectTranslationOpportunitiesToBePresent();
    await translationSubmitter.expectOpportunityToBePresent(
      'Cutting the Pies',
      'Exploration - Fractions'
    );

    await translationSubmitter.expectOpportunityPaginationButtonToBeVisible(
      'next'
    );
    await translationSubmitter.expectOpportunityPaginationButtonToBeVisible(
      'previous',
      false
    );
    await translationSubmitter.clickOnOpportunityPaginationButton('next');
    await translationSubmitter.expectOpportunityPaginationButtonToBeVisible(
      'next',
      false
    );
    await translationSubmitter.expectOpportunityPaginationButtonToBeVisible(
      'previous'
    );
    await translationSubmitter.expectOpportunityToBePresent(
      'Cutting the Pies',
      'Exploration - Fractions',
      false
    );

    await translationSubmitter.clickOnOpportunityPaginationButton('previous');
    await translationSubmitter.selectSubjectInTranslateTextTab('Fractions');
    await translationSubmitter.expectOpportunityPaginationButtonToBeVisible(
      'next',
      false
    );
    await translationSubmitter.expectOpportunityToBePresent(
      'Cutting the Pies',
      'Exploration - Fractions'
    );
  });

  test('should be able to use RTE', async function () {
    await translationSubmitter.clickOnTranslateButtonInTranslateTextTab(
      'Cutting the Pies',
      'Exploration - Fractions'
    );
    await translationSubmitter.clickOnSkipTranslationButton();
    await translationSubmitter.clickOnSkipTranslationButton();

    const rteEditor = new RTEEditor(translationSubmitter);
    await rteEditor.clickOnRTEOptionWithTitle('बोल्ड');
    await translationSubmitter.typeTextForRTE('बोल्ड टेक्स्ट');
    await rteEditor.clickOnRTEOptionWithTitle('बोल्ड');

    await rteEditor.clickOnRTEOptionWithTitle('इटैलिक');
    await translationSubmitter.typeTextForRTE('इटैलिक टेक्स्ट');
    await rteEditor.clickOnRTEOptionWithTitle('इटैलिक');

    await rteEditor.clickOnRTEOptionWithTitle(RTE_BUTTON_TITLES.NUM_LIST.HI);
    await translationSubmitter.typeTextForRTE('अंकीय सूची टेक्स्ट');
    await rteEditor.clickOnRTEOptionWithTitle(RTE_BUTTON_TITLES.INCR_INDENT.HI);
    await translationSubmitter.typeTextForRTE('इन्डॅन्ट बढ़ायें');
    await rteEditor.clickOnRTEOptionWithTitle(RTE_BUTTON_TITLES.DECR_INDENT.HI);
    await translationSubmitter.typeTextForRTE('इन्डॅन्ट कम करें');
    await rteEditor.clickOnRTEOptionWithTitle(RTE_BUTTON_TITLES.NUM_LIST.HI);

    await rteEditor.clickOnRTEOptionWithTitle(
      RTE_BUTTON_TITLES.BULLETED_LIST.HI
    );
    await translationSubmitter.typeTextForRTE('बुलॅट सूची टेक्स्ट');
    await rteEditor.clickOnRTEOptionWithTitle(
      RTE_BUTTON_TITLES.BULLETED_LIST.HI
    );

    await rteEditor.clickOnRTEOptionWithTitle(RTE_BUTTON_TITLES.PRE.HI);
    await translationSubmitter.typeTextForRTE('Pre स्वरूपित पाठ');
    await rteEditor.clickOnRTEOptionWithTitle(RTE_BUTTON_TITLES.BLOCK_QUOTE.HI);
    await translationSubmitter.typeTextForRTE('ब्लॉक-कोट टेक्स्ट');
    await rteEditor.clickOnRTEOptionWithTitle(RTE_BUTTON_TITLES.BLOCK_QUOTE.HI);

    await rteEditor.clickOnRTEOptionWithTitle(RTE_BUTTON_TITLES.IMAGE.HI);
    await translationSubmitter.clickOnElementWithText('UPLOAD');
    await translationSubmitter.uploadFile(testConstants.data.profilePicture);
    await translationSubmitter.clickOnElementWithText('Use This Image');
    await translationSubmitter.fillValueInTranslateTextCustomizeComponent(
      'textarea',
      'छवि विवरण'
    );
    await translationSubmitter.fillValueInTranslateTextCustomizeComponent(
      'input',
      'तस्वीर का शीर्षक'
    );
    await translationSubmitter.clickOnSaveButtonInCustomizeRTEModal();
    await translationSubmitter.page.keyboard.press('ArrowRight');

    await rteEditor.clickOnRTEOptionWithTitle(
      RTE_BUTTON_TITLES.MATH_FORMULA.HI
    );
    await translationSubmitter.fillValueInTranslateTextCustomizeComponent(
      'textarea',
      '\\frac{x}{y}'
    );
    await translationSubmitter.clickOnSaveButtonInCustomizeRTEModal();
    await translationSubmitter.page.keyboard.press('Enter');

    await rteEditor.clickOnRTEOptionWithTitle(
      RTE_BUTTON_TITLES.CONCEPT_CARD.HI
    );
    await translationSubmitter.fillValueInTranslateTextCustomizeComponent(
      'input',
      'संक्षिप्त होने वाला ब्लॉक खोल लिया है।'
    );
    await translationSubmitter.selectSkillInConceptCard('Math');
    await translationSubmitter.clickOnSaveButtonInCustomizeRTEModal();
    await translationSubmitter.page.keyboard.press('Enter');
  });

  test('should be able to use copy tool', async function () {
    await translationSubmitter.saveTranslationAndMoveToNextItem(
      'Save and translate another'
    );
    await translationSubmitter.clickOnSkipTranslationButton();
    await translationSubmitter.clickAndVerifyAnchorWithInnerText(
      'here',
      'https://oppia-user-guide.readthedocs.io/en/latest/contributor/translate.html'
    );
    await translationSubmitter.expectCopyToolWorksProperly(
      'छवि विवरण',
      'तस्वीर का शीर्षक'
    );
  });

  test('should be able to submit the translation', async function () {
    await translationSubmitter.saveTranslationAndMoveToNextItem(
      'Save and close',
      'Submitted translation for review.'
    );
  });

  test('should be able to persist selected translation language', async function () {
    await translationSubmitter.page.reload();
    await translationSubmitter.switchToTabInContributionDashboard(
      'Translate Text'
    );
    await translationSubmitter.expectSelectedFilterLanguageToBe(
      'हिन्दी (Hindi)'
    );
  });

  test('should be able to check status of the translations', async function () {
    await translationSubmitter.switchToTabInContributionDashboard(
      'My Contributions'
    );
    await translationSubmitter.expectContributionStatusToBe(
      'बोल्ड टेक्स्ट इटैलिक टेक्स्...',
      'Fractions / Cutting the Pies',
      'Awaiting review'
    );
  });

  test.afterAll(async function () {
    await UserFactory.closeAllBrowsers();
  });
});
