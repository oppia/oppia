// Copyright 2026 The Oppia Authors. All Rights Reserved.
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//      http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

/**
 * @fileoverview Acceptance test from CUJv3 Doc
 * https://docs.google.com/document/d/1D7kkFTzg3rxUe3QJ_iPlnxUzBFNElmRkmAWss00nFno/
 *
 * TS.CD.01 Translate exploration in target language.
 */

import {test} from '@playwright/test';
import {HINDI_RTE_BUTTON_TITLES} from '../../utilities/common/rte-editor';
import testConstants from '../../utilities/common/test-constants';
import {UserFactory} from '../../utilities/common/user-factory';
import {
  Contributor,
  ContributorFactory,
} from '../../utilities/user/contributor';
import {CurriculumAdmin} from '../../utilities/user/curriculum-admin';
import {
  ExplorationEditor,
  INTERACTION_TYPES,
} from '../../utilities/user/exploration-editor';
import {LoggedInUser} from '../../utilities/user/logged-in-user';
import {
  TranslationSubmitter,
  TranslationSubmitterFactory,
} from '../../utilities/user/translation-submitter';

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
] as const;

// Language codes of the featured languages above, in the same order.
const FEATURED_LANGUAGE_CODES = [
  'pt',
  'ar',
  'pcm',
  'es',
  'sw',
  'hi',
  'ha',
  'ig',
  'yo',
] as const;

test.describe.configure({mode: 'serial'});

test.describe('Translation Submitter', function () {
  let translationSubmitter: LoggedInUser & Contributor & TranslationSubmitter;
  let curriculumAdm: CurriculumAdmin & ExplorationEditor;

  test.beforeAll(async function ({browser}) {
    // Creating the topic, eleven explorations, and two stories can take several
    // minutes on a cold development server.
    test.setTimeout(2_100_000);

    // Create users.
    translationSubmitter = await UserFactory.createNewUser(
      'translator',
      'translator@example.com',
      browser,
      [],
      undefined,
      [ContributorFactory, TranslationSubmitterFactory]
    );
    // The Translate Text tab is only enabled, and its language filter only lists
    // a language, if the user has translation submission rights for it.
    const translationAdmin = await UserFactory.createNewSuperAdmin(browser);
    await translationAdmin.navigateToContributorDashboardAdminPageAsTranslationAdmin();
    for (const languageCode of FEATURED_LANGUAGE_CODES) {
      await translationAdmin.addTranslationSubmitRights(
        'translator',
        languageCode
      );
    }
    curriculumAdm = await UserFactory.createNewUser(
      'curriculumAdm',
      'curriculumAdm@example.com',
      browser,
      [ROLES.CURRICULUM_ADMIN]
    );

    await curriculumAdm.createAndPublishTopic(
      'Fractions',
      'Fraction Foundations',
      'Math',
      true
    );

    // Create the exploration containing all rich-text components exercised by
    // the translation editor.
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

    const explorationIds =
      await curriculumAdm.createAndPublishExplorationsWithCards(10);

    await curriculumAdm.createTopic('States of Matter', 'states-of-matter');
    await curriculumAdm.addStoryToTopic(
      'The Mystery of the Melting Ice',
      'melting-ice',
      'States of Matter'
    );
    for (const id of explorationIds) {
      await curriculumAdm.addChapter(`Chapter ${id}`, id);
    }
    await curriculumAdm.saveStoryDraft();
    await curriculumAdm.publishStoryDraft();
  });

  test('should be able to navigate to contribution page', async function () {
    // Navigate to the contributor dashboard.
    await translationSubmitter.navigateToContributorDashboardUsingProfileDropdown();
    // Username is only visible in desktop view.
    if (!translationSubmitter.isViewportAtMobileWidth()) {
      await translationSubmitter.expectUsernameToBe('translator');
    }
    await translationSubmitter.expectScreenshotToMatch('contributorDashboard');

    // Switch to the translation tab.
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

    // Should be able to show correct featured languages.
    await translationSubmitter.clickOnLanguageFilterDropdown();
    await translationSubmitter.expectFeaturedLanguagesToContain([
      ...FEATURED_LANGUAGES,
    ]);
    // Verify featured language tooltip.
    await translationSubmitter.mouseOverFeaturedLanguageTooltip(
      0,
      'For learners in Brazil, Angola and Mozambique.'
    );

    // Change the translation language to hindi.
    await translationSubmitter.selectLanguageFilter('हिन्दी (Hindi)');
    await translationSubmitter.expectTranslationOpportunitiesToBePresent();
    await translationSubmitter.expectOpportunityToBePresent(
      'Cutting the Pies',
      'Fractions - The Picnic Problem'
    );

    // Check if pagination works properly.
    await translationSubmitter.expectPaginationButtonToBeVisible('next');
    await translationSubmitter.expectPaginationButtonToBeVisible(
      'previous',
      false
    );
    // Navigate to the next page.
    await translationSubmitter.clickOnPaginationButtonInTranslationSubmitterPage(
      'next'
    );
    await translationSubmitter.expectPaginationButtonToBeVisible('next', false);
    await translationSubmitter.expectPaginationButtonToBeVisible('previous');
    await translationSubmitter.expectOpportunityToBePresent(
      'Cutting the Pies',
      'Fractions - The Picnic Problem',
      false
    );

    // Change the subject.
    await translationSubmitter.clickOnPaginationButtonInTranslationSubmitterPage(
      'previous'
    );
    await translationSubmitter.selectSubjectInTranslateTextTab('Fractions');
    await translationSubmitter.expectPaginationButtonToBeVisible('next', false);
    await translationSubmitter.expectOpportunityToBePresent(
      'Cutting the Pies',
      'Fractions - The Picnic Problem'
    );
  });

  test('should be able to use RTE', async function () {
    await translationSubmitter.clickOnTranslateButtonInTranslateTextTab(
      'Cutting the Pies',
      'Fractions - The Picnic Problem'
    );

    // Bold Text.
    await translationSubmitter.clickOnRTEOptionContainingTitle(
      HINDI_RTE_BUTTON_TITLES.BOLD
    );
    await translationSubmitter.typeTextForRTE('बोल्ड टेक्स्ट');
    await translationSubmitter.clickOnRTEOptionContainingTitle(
      HINDI_RTE_BUTTON_TITLES.BOLD
    );

    // Italic Text.
    await translationSubmitter.clickOnRTEOptionContainingTitle(
      HINDI_RTE_BUTTON_TITLES.ITALIC
    );
    await translationSubmitter.typeTextForRTE('इटैलिक टेक्स्ट');
    await translationSubmitter.clickOnRTEOptionContainingTitle(
      HINDI_RTE_BUTTON_TITLES.ITALIC
    );

    // Numbered List, Increase Indent, and Decrease Indent.
    await translationSubmitter.clickOnRTEOptionContainingTitle(
      HINDI_RTE_BUTTON_TITLES.NUMBERED_LIST
    );
    await translationSubmitter.typeTextForRTE('अंकीय सूची टेक्स्ट');
    await translationSubmitter.clickOnRTEOptionContainingTitle(
      HINDI_RTE_BUTTON_TITLES.INCREASE_INDENT
    );
    await translationSubmitter.typeTextForRTE('इन्डॅन्ट बढ़ायें');
    await translationSubmitter.clickOnRTEOptionContainingTitle(
      HINDI_RTE_BUTTON_TITLES.DECREASE_INDENT
    );
    await translationSubmitter.typeTextForRTE('इन्डॅन्ट कम करें');
    await translationSubmitter.clickOnRTEOptionContainingTitle(
      HINDI_RTE_BUTTON_TITLES.NUMBERED_LIST
    );

    // Bulleted List.
    await translationSubmitter.clickOnRTEOptionContainingTitle(
      HINDI_RTE_BUTTON_TITLES.BULLETED_LIST
    );
    await translationSubmitter.typeTextForRTE('बुलॅट सूची टेक्स्ट');
    await translationSubmitter.clickOnRTEOptionContainingTitle(
      HINDI_RTE_BUTTON_TITLES.BULLETED_LIST
    );

    // Pre formatted Text.
    await translationSubmitter.clickOnRTEOptionContainingTitle(
      HINDI_RTE_BUTTON_TITLES.PRE
    );
    await translationSubmitter.typeTextForRTE('Pre स्वरूपित पाठ');

    // Block Quote.
    await translationSubmitter.clickOnRTEOptionContainingTitle(
      HINDI_RTE_BUTTON_TITLES.BLOCK_QUOTE
    );
    await translationSubmitter.typeTextForRTE('ब्लॉक-कोट टेक्स्ट');
    await translationSubmitter.clickOnRTEOptionContainingTitle(
      HINDI_RTE_BUTTON_TITLES.BLOCK_QUOTE
    );

    // Image.
    await translationSubmitter.addImageToTranslation(
      testConstants.data.profilePicture,
      'छवि विवरण',
      'तस्वीर का शीर्षक'
    );

    // Math Formula.
    await translationSubmitter.addMathFormulaToTranslation('\\frac{x}{y}');

    // Concept Card.
    await translationSubmitter.addConceptCardToTranslation(
      'संक्षिप्त होने वाला ब्लॉक खोल लिया है।',
      'Math'
    );
  });

  test('should be able to use copy tool', async function () {
    // Check if anchor text for copy tool works properly.
    await translationSubmitter.clickOnElementWithText(
      'Save and translate another'
    );
    await translationSubmitter.expectTranslationSubmittedToast();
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
    await translationSubmitter.clickOnElementWithText('Save and close');
    await translationSubmitter.expectTranslationSubmittedToast();
  });

  test('should be able to persist selected translation language', async function () {
    await translationSubmitter.reloadPage();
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
    // Check for awaiting review.
    await translationSubmitter.expectContributionStatusToBe(
      'बोल्ड टेक्स्ट इटैलिक टेक्स्...',
      'Fractions / The Picnic',
      'Awaiting review'
    );
  });

  test.afterAll(async function () {
    await UserFactory.closeAllBrowsers();
  });
});
