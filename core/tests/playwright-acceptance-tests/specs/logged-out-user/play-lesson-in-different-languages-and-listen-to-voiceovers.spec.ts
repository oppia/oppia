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
 * @fileoverview Acceptance Test for covering usage of voiceovers and available
 * translation in an exploration.
 */

import {test} from '@playwright/test';
import {UserFactory} from '../../utilities/common/user-factory';
import testConstants from '../../utilities/common/test-constants';
import {
  ExplorationEditor,
  INTERACTION_TYPES,
} from '../../utilities/user/exploration-editor';
import {LoggedOutUser} from '../../utilities/user/logged-out-user';
import {ReleaseCoordinator} from '../../utilities/user/release-coordinator';
import {CurriculumAdmin} from '../../utilities/user/curriculum-admin';
import {VoiceoverAdmin} from '../../utilities/user/voiceover-admin';

const INTRO_CONTENT_VOICEOVER_IN_HI = testConstants.data.LongVoiceoverInHindi;
const CONTINUE_INTERACTION_VOICEOVER_IN_HI =
  testConstants.data.ContinueInteractionVoiceoverInHindi;
const LAST_CARD_VOICEOVER_IN_HI = testConstants.data.LongVoiceoverInHindi;
const ROLES = testConstants.Roles;

const INTRODUCTION_CARD_CONTENT: string =
  'This exploration will test your understanding of negative numbers.';
enum CARD_NAME {
  INTRODUCTION = 'Introduction',
  FINAL_CARD = 'Final Card',
}

// TODO(#26974): Once ConsoleReporter is ported to Playwright, re-add the
// suppression for the expected "Invalid active state name: null" console error
// during exploration editor card transitions.
// ConsoleReporter.setConsoleErrorsToIgnore([
//   /Occurred at http:\/\/localhost:8181\/create\/[a-zA-Z0-9]+\/.*Invalid active state name: null/,
//   new RegExp('Invalid active state name: null'),
// ]);

test.describe.configure({mode: 'serial'});

test.describe('Exploration Editor', function () {
  let explorationEditor: ExplorationEditor;
  let curriculumAdmin: CurriculumAdmin;
  let releaseCoordinator: ReleaseCoordinator;
  let loggedOutUser: LoggedOutUser;
  let voiceoverAdmin: VoiceoverAdmin;
  let explorationId: string | null;

  test.beforeAll(async function ({browser}) {
    test.setTimeout(900000); // Setup takes longer than default timeout.

    curriculumAdmin = await UserFactory.createNewUser(
      'curriculumAdm',
      'curriculumAdmin@example.com',
      browser,
      [ROLES.CURRICULUM_ADMIN]
    );

    explorationEditor = await UserFactory.createNewUser(
      'explorationEditor',
      'exploration_editor@example.com',
      browser
    );

    releaseCoordinator = await UserFactory.createNewUser(
      'releaseCoordinator',
      'release_coordinator@example.com',
      browser,
      [ROLES.RELEASE_COORDINATOR]
    );

    voiceoverAdmin = await UserFactory.createNewUser(
      'voiceoverAdm',
      'voiceover_admin@example.com',
      browser,
      [ROLES.VOICEOVER_ADMIN]
    );

    await voiceoverAdmin.addSupportedLanguageAccentPair('Hindi (India)');

    // Enable the feature flag.
    await releaseCoordinator.enableFeatureFlag(
      'exploration_editor_can_modify_translations'
    );

    // Navigate to the creator dashboard and create a new exploration.
    await explorationEditor.navigateToCreatorDashboardPage();
    await explorationEditor.navigateToExplorationEditorFromCreatorDashboard();
    await explorationEditor.dismissWelcomeModal();
    await explorationEditor.updateCardContent(INTRODUCTION_CARD_CONTENT);
    await explorationEditor.addInteraction(INTERACTION_TYPES.CONTINUE_BUTTON);

    // Add the final card.
    await explorationEditor.viewOppiaResponses();
    await explorationEditor.directLearnersToNewCard(CARD_NAME.FINAL_CARD);
    await explorationEditor.saveExplorationDraft();

    await explorationEditor.navigateToCard(CARD_NAME.FINAL_CARD);
    await explorationEditor.updateCardContent(
      'We have practiced negative numbers.'
    );
    await explorationEditor.addInteraction(INTERACTION_TYPES.END_EXPLORATION);

    // Navigate back to the introduction card and save the draft.
    await explorationEditor.navigateToCard(CARD_NAME.INTRODUCTION);
    await explorationEditor.saveExplorationDraft();

    explorationId = await explorationEditor.publishExplorationWithMetadata(
      'Test Exploration',
      'This is a test exploration.',
      'Algebra'
    );
    if (!explorationId) {
      throw new Error('Error in publishing exploration successfully.');
    }

    await curriculumAdmin.createAndPublishTopic(
      'Algebra I',
      'Negative Numbers',
      'Negative Numbers',
      true
    );

    await curriculumAdmin.createAndPublishClassroom(
      'Math',
      'math',
      'Algebra I'
    );

    await curriculumAdmin.createAndPublishStoryWithChapter(
      'Algebra Story',
      'algebra-story',
      'Understanding Negative Numbers',
      explorationId,
      'Algebra I'
    );

    // Setting up translations for the exploration.
    await explorationEditor.page.bringToFront();
    await explorationEditor.reloadPage();
    await explorationEditor.navigateToCard(CARD_NAME.INTRODUCTION);
    await explorationEditor.navigateToTranslationsTab();
    await explorationEditor.dismissTranslationTabWelcomeModal();
    await explorationEditor.editTranslationOfContent(
      'हिन्दी (Hindi)',
      'Content',
      'यह अन्वेषण ऋणात्मक संख्याओं के बारे में आपकी समझ का परीक्षण करेगा।'
    );

    await explorationEditor.navigateToEditorTab();
    await explorationEditor.reloadPage();
    await explorationEditor.navigateToCard(CARD_NAME.INTRODUCTION);
    await explorationEditor.navigateToTranslationsTab();
    await explorationEditor.editTranslationOfContent(
      'हिन्दी (Hindi)',
      'Interaction',
      'जारी रखना'
    );

    await explorationEditor.navigateToEditorTab();
    await explorationEditor.reloadPage();
    await explorationEditor.navigateToCard(CARD_NAME.FINAL_CARD);
    await explorationEditor.navigateToTranslationsTab();
    await explorationEditor.editTranslationOfContent(
      'हिन्दी (Hindi)',
      'Content',
      'हमने ऋणात्मक संख्याओं का अभ्यास किया है।'
    );

    // Adding voiceovers to the exploration.
    await explorationEditor.navigateToEditorTab();
    await explorationEditor.reloadPage();
    await explorationEditor.navigateToCard(CARD_NAME.INTRODUCTION);
    await explorationEditor.navigateToTranslationsTab();
    await explorationEditor.addVoiceoverToContent(
      'हिन्दी (Hindi)',
      'Hindi (India)',
      'Content',
      INTRO_CONTENT_VOICEOVER_IN_HI
    );

    await explorationEditor.navigateToEditorTab();
    await explorationEditor.reloadPage();
    await explorationEditor.navigateToCard(CARD_NAME.INTRODUCTION);
    await explorationEditor.navigateToTranslationsTab();
    await explorationEditor.addVoiceoverToContent(
      'हिन्दी (Hindi)',
      'Hindi (India)',
      'Interaction',
      CONTINUE_INTERACTION_VOICEOVER_IN_HI
    );

    await explorationEditor.navigateToEditorTab();
    await explorationEditor.reloadPage();
    await explorationEditor.navigateToCard(CARD_NAME.FINAL_CARD);
    await explorationEditor.navigateToTranslationsTab();
    await explorationEditor.addVoiceoverToContent(
      'हिन्दी (Hindi)',
      'Hindi (India)',
      'Content',
      LAST_CARD_VOICEOVER_IN_HI
    );

    await explorationEditor.saveExplorationDraft();

    loggedOutUser = await UserFactory.createLoggedOutUser(browser);
  });

  test('should allow the learner to view and play a lesson entirely in a particular language and start listening to the voiceover from any state', async function () {
    test.setTimeout(testConstants.DEFAULT_SPEC_TIMEOUT_MSECS);

    await loggedOutUser.navigateToClassroomPage('math');
    await loggedOutUser.selectAndOpenTopic('Algebra I');
    await loggedOutUser.selectChapterWithinStoryToLearn(
      'Algebra Story',
      'Understanding Negative Numbers'
    );

    // Change the language of the lesson using the dropdown on the first card.
    await loggedOutUser.changeLessonLanguage('hi');

    // Verify that the lesson is in the selected language.
    await loggedOutUser.expectCardContentToMatch(
      'यह अन्वेषण ऋणात्मक संख्याओं के बारे में आपकी समझ का परीक्षण करेगा।'
    );

    await loggedOutUser.startVoiceover();
    await loggedOutUser.continueToNextCardAsLoggedOutUser();
    await loggedOutUser.verifyVoiceoverIsPlaying(true);

    // Pausing the voiceover and restarting it to confirm that voiceover can
    // be started on any state/card.
    await loggedOutUser.pauseVoiceover();
    await loggedOutUser.startVoiceover();
    await loggedOutUser.verifyVoiceoverIsPlaying(true);
    await loggedOutUser.pauseVoiceover();
  });

  test.afterAll(async function () {
    test.setTimeout(450000);
    await UserFactory.closeAllBrowsers();
  });
});
