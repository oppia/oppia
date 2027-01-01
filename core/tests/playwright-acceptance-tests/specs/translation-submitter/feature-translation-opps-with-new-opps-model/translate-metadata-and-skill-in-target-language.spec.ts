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
 * @fileoverview Migrated acceptance test for translating exploration metadata
 * and skill content through the contributor dashboard.
 */

import {test} from '@playwright/test';
import testConstants from '../../../utilities/common/test-constants';
import {UserFactory} from '../../../utilities/common/user-factory';
import {
  CONTENT_TYPE_FILTER,
  Contributor,
} from '../../../utilities/user/contributor';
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
const TRANSLATION_LANGUAGE = 'हिन्दी (Hindi)';
const TOPIC_NAME = 'Fractions';
const SUBTOPIC_NAME = 'Fraction Foundations';
const INITIAL_SKILL_NAME = 'Math';
const SKILL_NAME = 'unit fractions';
const CHAPTER_NAME = 'Cutting the Pies';
const EXPLORATION_TITLE = 'Fair Shares';
const EXPLORATION_OBJECTIVE = 'Learn dividing a birthday cake into equal parts';
const EXPLORATION_CATEGORY = 'Mathematics';
const EXPLORATION_TAG = 'fractions';
const LESSON_SUBHEADING = `Exploration - ${TOPIC_NAME}`;
const SKILL_SUBHEADING = `Skill - ${TOPIC_NAME}`;
const SKILL_EXPLANATION = `Review material text content for ${SKILL_NAME}.`;
const MISCONCEPTION_FEEDBACK = 'A unit fraction has numerator one.';

const HINDI_TITLE = 'पाई काटना';
const HINDI_OBJECTIVE =
  'जन्मदिन के केक को बराबर हिस्सों में बाँटना सीखें और भिन्नों को समझें';
const CONTRIBUTION_HEADING_TRUNCATION_LENGTH = 30;
const HINDI_OBJECTIVE_CONTRIBUTION_HEADING =
  HINDI_OBJECTIVE.substring(
    0,
    CONTRIBUTION_HEADING_TRUNCATION_LENGTH - 3
  ).trim() + '...';
const HINDI_SKILL_DESCRIPTION = 'इकाई भिन्न';
const HINDI_SKILL_EXPLANATION = 'इकाई भिन्न के लिए समीक्षा सामग्री।';
const HINDI_SKILL_EXPLANATION_CONTRIBUTION_HEADING =
  HINDI_SKILL_EXPLANATION.substring(
    0,
    CONTRIBUTION_HEADING_TRUNCATION_LENGTH - 3
  ).trim() + '...';
const HINDI_TAG = 'भिन्नों';
const HINDI_MISCONCEPTION_FEEDBACK = 'इकाई भिन्न का अंश एक होता है।';
const OVERLONG_HINDI_TITLE = 'पाई काटना और बराबर हिस्सों में बाँटना सीखिए';
const TITLE_LENGTH_ERROR =
  'Translation exceeds the allowed character limit. The translation for ' +
  'the above content must be 36 characters or fewer.';
const MAX_ITEMS_TO_SKIP = 15;

test.describe.configure({mode: 'serial'});

test.describe('Translation Submitter V2 metadata and skill', function () {
  let translationSubmitter: TranslationSubmitter & Contributor & LoggedInUser;
  let curriculumAdmin: CurriculumAdmin & ExplorationEditor & TopicManager;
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
    const translationAdmin = await UserFactory.createNewSuperAdmin(browser);
    await translationAdmin.navigateToContributorDashboardAdminPageAsTranslationAdmin();
    await translationAdmin.addTranslationSubmitRights('translator', 'hi');

    curriculumAdmin = await UserFactory.createNewUser(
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
    await curriculumAdmin.navigateToTopicAndSkillsDashboardPage();
    await curriculumAdmin.createAndPublishTopic(
      TOPIC_NAME,
      SUBTOPIC_NAME,
      INITIAL_SKILL_NAME,
      true
    );

    await curriculumAdmin.createSkillForTopic(SKILL_NAME, TOPIC_NAME);
    await curriculumAdmin.openSkillEditor(SKILL_NAME);
    await curriculumAdmin.addMisconception(
      'Unit fraction numerator',
      'Learners may confuse the numerator and denominator.',
      MISCONCEPTION_FEEDBACK
    );
    await curriculumAdmin.publishUpdatedSkill(
      'Add unit fraction review material'
    );

    await curriculumAdmin.navigateToCreatorDashboardPage();
    await curriculumAdmin.navigateToExplorationEditorFromCreatorDashboard();
    await curriculumAdmin.dismissWelcomeModal();
    await curriculumAdmin.addExplorationDescriptionContainingBasicRTEComponents();
    await curriculumAdmin.addInteraction(INTERACTION_TYPES.CONTINUE_BUTTON);
    await curriculumAdmin.viewOppiaResponses();
    await curriculumAdmin.directLearnersToNewCard('Last Card');
    await curriculumAdmin.saveExplorationDraft();
    await curriculumAdmin.navigateToCard('Last Card');
    await curriculumAdmin.addInteraction(INTERACTION_TYPES.END_EXPLORATION);
    await curriculumAdmin.saveExplorationDraft();
    const explorationId = await curriculumAdmin.publishExplorationWithMetadata(
      EXPLORATION_TITLE,
      EXPLORATION_OBJECTIVE,
      EXPLORATION_CATEGORY,
      EXPLORATION_TAG
    );

    await curriculumAdmin.createAndPublishStoryWithChapter(
      'The Picnic Problem',
      'the-picnic-problem',
      CHAPTER_NAME,
      explorationId,
      TOPIC_NAME
    );
    await curriculumAdmin.page.reload();
  });

  test('should filter opportunities by entity type', async function () {
    await translationSubmitter.navigateToContributorDashboardUsingProfileDropdown();
    await translationSubmitter.switchToTabInContributionDashboard(
      'Translate Text'
    );
    await translationSubmitter.selectLanguageFilter(TRANSLATION_LANGUAGE);
    await translationSubmitter.selectSubjectInTranslateTextTab(TOPIC_NAME);
    await translationSubmitter.selectContentTypeFilter(
      CONTENT_TYPE_FILTER.SKILLS
    );
    await translationSubmitter.expectOpportunityToBePresent(
      SKILL_NAME,
      SKILL_SUBHEADING
    );
    await translationSubmitter.expectOpportunityToBePresent(
      CHAPTER_NAME,
      LESSON_SUBHEADING,
      false
    );
  });

  test('should translate exploration metadata', async function () {
    await translationSubmitter.switchToTabInContributionDashboard(
      'Translate Text'
    );
    await translationSubmitter.selectContentTypeFilter(
      CONTENT_TYPE_FILTER.LESSONS
    );
    await translationSubmitter.clickOnTranslateButtonInTranslateTextTab(
      CHAPTER_NAME,
      LESSON_SUBHEADING
    );

    await translationSubmitter.skipToTranslationItemOfContentType(
      'title',
      MAX_ITEMS_TO_SKIP
    );
    await translationSubmitter.expectTranslationInstructionToBe(
      'title',
      TRANSLATION_LANGUAGE
    );
    await translationSubmitter.expectTextToTranslateToBe(EXPLORATION_TITLE);
    await translationSubmitter.typeTextInTranslationInput(OVERLONG_HINDI_TITLE);
    await translationSubmitter.expectTranslationErrorToBe(TITLE_LENGTH_ERROR);
    await translationSubmitter.expectSaveTranslationButtonToBeEnabled(false);
    await translationSubmitter.typeTextInTranslationInput(HINDI_TITLE);
    await translationSubmitter.expectNoTranslationErrors();
    await translationSubmitter.expectSaveTranslationButtonToBeEnabled();
    await translationSubmitter.saveTranslationAndMoveToNextItem(
      'Submitted translation for review.'
    );

    await translationSubmitter.skipToTranslationItemOfContentType(
      'objective',
      MAX_ITEMS_TO_SKIP
    );
    await translationSubmitter.expectTranslationInstructionToBe(
      'objective',
      TRANSLATION_LANGUAGE
    );
    await translationSubmitter.expectTextToTranslateToBe(EXPLORATION_OBJECTIVE);
    await translationSubmitter.typeTextInTranslationInput(HINDI_OBJECTIVE);
    await translationSubmitter.expectNoTranslationErrors();
    await translationSubmitter.expectSaveTranslationButtonToBeEnabled();
    await translationSubmitter.saveTranslationAndMoveToNextItem(
      'Submitted translation for review.'
    );

    await translationSubmitter.skipToTranslationItemOfContentType(
      'tag',
      MAX_ITEMS_TO_SKIP
    );
    await translationSubmitter.expectTranslationInstructionToBe(
      'tag',
      TRANSLATION_LANGUAGE
    );
    await translationSubmitter.expectTextToTranslateToBe(EXPLORATION_TAG);
    await translationSubmitter.typeTextInTranslationInput(HINDI_TAG);
    await translationSubmitter.saveTranslationAndCloseModal(
      'Submitted translation for review.'
    );
  });

  test('should translate a skill', async function () {
    await translationSubmitter.selectContentTypeFilter(
      CONTENT_TYPE_FILTER.SKILLS
    );
    await translationSubmitter.clickOnTranslateButtonInTranslateTextTab(
      SKILL_NAME,
      SKILL_SUBHEADING
    );

    await translationSubmitter.skipToTranslationItemOfContentType(
      'skill description',
      MAX_ITEMS_TO_SKIP
    );
    await translationSubmitter.expectTranslationInstructionToBe(
      'skill description',
      TRANSLATION_LANGUAGE
    );
    await translationSubmitter.expectTextToTranslateToBe(SKILL_NAME);
    await translationSubmitter.typeTextInTranslationInput(
      HINDI_SKILL_DESCRIPTION
    );
    await translationSubmitter.saveTranslationAndMoveToNextItem(
      'Submitted translation for review.'
    );

    await translationSubmitter.skipToTranslationItemOfContentType(
      'skill explanation',
      MAX_ITEMS_TO_SKIP
    );
    await translationSubmitter.expectTranslationInstructionToBe(
      'skill explanation',
      TRANSLATION_LANGUAGE
    );
    await translationSubmitter.expectTextToTranslateToBe(SKILL_EXPLANATION);
    await translationSubmitter.typeTextForRTE(HINDI_SKILL_EXPLANATION);
    await translationSubmitter.saveTranslationAndMoveToNextItem(
      'Submitted translation for review.'
    );

    await translationSubmitter.skipToTranslationItemOfContentType(
      'misconception feedback',
      MAX_ITEMS_TO_SKIP
    );
    await translationSubmitter.expectTranslationInstructionToBe(
      'misconception feedback',
      TRANSLATION_LANGUAGE
    );
    await translationSubmitter.expectTextToTranslateToBe(
      MISCONCEPTION_FEEDBACK
    );
    await translationSubmitter.typeTextForRTE(HINDI_MISCONCEPTION_FEEDBACK);
    await translationSubmitter.saveTranslationAndMoveToNextItem(
      'Submitted translation for review.'
    );
  });

  test('should view submitted metadata and skill translations', async function () {
    await translationSubmitter.switchToTabInContributionDashboard(
      'Translate Text'
    );
    await translationSubmitter.selectContentTypeFilter(CONTENT_TYPE_FILTER.ALL);
    await translationSubmitter.switchToTabInContributionDashboard(
      'My Contributions'
    );

    for (const translation of [
      HINDI_TITLE,
      HINDI_OBJECTIVE_CONTRIBUTION_HEADING,
      HINDI_TAG,
    ]) {
      await translationSubmitter.expectContributionStatusToBe(
        translation,
        `${TOPIC_NAME} / ${CHAPTER_NAME}`,
        'Awaiting review'
      );
    }
    for (const translation of [
      HINDI_SKILL_DESCRIPTION,
      HINDI_SKILL_EXPLANATION_CONTRIBUTION_HEADING,
      HINDI_MISCONCEPTION_FEEDBACK,
    ]) {
      await translationSubmitter.expectContributionStatusToBe(
        translation,
        SKILL_NAME,
        'Awaiting review'
      );
    }
  });

  test.afterAll(async function () {
    await UserFactory.closeAllBrowsers();
  });
});
