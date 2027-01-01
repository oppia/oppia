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
 * @fileoverview Acceptance Test for publishing an exploration with an interaction.
 */

import {test} from '@playwright/test';
import {FILEPATHS} from '../../utilities/common/test-constants';
import {UserFactory} from '../../utilities/common/user-factory';
import {ExplorationEditor} from '../../utilities/user/exploration-editor';
import {LoggedInUser} from '../../utilities/user/logged-in-user';

const INTRODUCTION_CARD_CONTENT: string = 'Test Question';

enum INTERACTION_TYPES {
  END_EXPLORATION = 'End Exploration',
}
enum CARD_NAME {
  LAST_CARD = 'Last Card',
}

test.describe.configure({mode: 'serial'});

test.describe('Exploration Creator', function () {
  let explorationEditor: ExplorationEditor;
  let explorationVisitor: LoggedInUser;

  test.beforeAll(async function ({browser}) {
    explorationEditor = await UserFactory.createNewUser(
      'explorationEditor',
      'exploration_editor@example.com',
      browser
    );

    explorationVisitor = await UserFactory.createNewUser(
      'explorationVisitor',
      'exploration_visitor@example.com',
      browser
    );
  });

  test('should publish an exploration with an interaction', async function () {
    // Navigate to the creator dashboard and create a new exploration.
    await explorationEditor.navigateToCreatorDashboardPage();
    await explorationEditor.navigateToExplorationEditorFromCreatorDashboard();
    await explorationEditor.dismissWelcomeModal();
    await explorationEditor.updateCardContent(INTRODUCTION_CARD_CONTENT);
    await explorationEditor.addImageInteraction(
      'Correct!',
      CARD_NAME.LAST_CARD
    );
    await explorationEditor.editDefaultResponseFeedbackInExplorationEditorPage(
      'Wrong.'
    );
    await explorationEditor.addHintToState('Initial coordinate');
    await explorationEditor.saveExplorationDraft();

    // Add a new card with an end interaction.
    await explorationEditor.navigateToCard(CARD_NAME.LAST_CARD);
    await explorationEditor.updateCardContent('Congratulations!');
    await explorationEditor.addInteraction(INTERACTION_TYPES.END_EXPLORATION);

    await explorationEditor.saveExplorationDraft();

    const explorationId =
      await explorationEditor.publishExplorationWithMetadata(
        'Publish with an interaction',
        'This is the goal of exploration.',
        'Algebra'
      );

    await explorationVisitor.expectExplorationToBeAccessibleByUrl(
      explorationId
    );
  });

  test('should crop and save an animated GIF in the card content', async function () {
    // Opening the creator dashboard loads a new page, so the GIF libraries are
    // not loaded before the GIF is cropped.
    await explorationEditor.navigateToCreatorDashboardPage();
    await explorationEditor.navigateToExplorationEditorFromCreatorDashboard();
    await explorationEditor.addCroppedGifToCardContent(
      FILEPATHS.ANIMATED_GIF,
      'An animated test pattern'
    );
    await explorationEditor.saveExplorationDraft();
  });

  test.afterAll(async function () {
    await UserFactory.closeAllBrowsers();
  });
});
