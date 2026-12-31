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
 * EC. History.
 */

import {test} from '@playwright/test';
import {UserFactory} from '../../utilities/common/user-factory';
import {
  ExplorationEditor,
  INTERACTION_TYPES,
} from '../../utilities/user/exploration-editor';

test.describe.configure({mode: 'serial'});

test.describe('Exploration Editor', function () {
  let explorationEditor: ExplorationEditor;

  test.beforeAll(async function ({browser}) {
    // Setup creates 17 history versions and takes longer than default timeout.
    test.setTimeout(600000);

    explorationEditor = await UserFactory.createNewUser(
      'explorationEditor',
      'exploration_editor@example.com',
      browser
    );

    await explorationEditor.navigateToCreatorDashboardPage();
    await explorationEditor.navigateToExplorationEditorFromCreatorDashboard();
    await explorationEditor.dismissWelcomeModal();

    await explorationEditor.updateCardContent('Introduction to Fractions');
    await explorationEditor.addInteraction(INTERACTION_TYPES.CONTINUE_BUTTON);
    await explorationEditor.viewOppiaResponses();
    await explorationEditor.directLearnersToNewCard('Second Card');
    await explorationEditor.saveExplorationDraft();

    await explorationEditor.navigateToCard('Second Card');
    await explorationEditor.updateCardContent('Thanks for playing!');
    await explorationEditor.addInteraction(INTERACTION_TYPES.END_EXPLORATION);
    await explorationEditor.saveExplorationDraft();

    for (let i = 0; i < 15; i++) {
      await explorationEditor.updateCardContent(`Thanks for playing! ${i}`);
      await explorationEditor.saveExplorationDraft();
    }
  });

  test('should be able to view the history tab', async function () {
    await explorationEditor.navigateToHistoryTab();

    await explorationEditor.searchUserInHistoryTab('guestUser1');
    await explorationEditor.expectNumberOfHistoryItemsToBe(0);

    await explorationEditor.searchUserInHistoryTab('');
    await explorationEditor.expectNumberOfHistoryItemsToBe(10);

    await explorationEditor.changePaginationInHistoryTabTo(15);
    await explorationEditor.expectNumberOfHistoryItemsToBe(15);

    await explorationEditor.changePaginationInHistoryTabTo(10);
    await explorationEditor.expectNumberOfHistoryItemsToBe(10);

    await explorationEditor.changePaginationInHistoryTabTo(15);
    await explorationEditor.expectNumberOfHistoryItemsToBe(15);
  });

  test('should be able to compare versions of an exploration', async function () {
    await explorationEditor.compareExplorationVersionsInHistoryTab('1', '5');
    await explorationEditor.expectGraphDifferencesToBeVisible();
    await explorationEditor.resetGraphDifferenceInHistoryTab();
  });

  test('should be able to revert to a previous version of an exploration', async function () {
    // Check if exploration version date is properly formatted.
    await explorationEditor.expectExplorationHistoryDateHasProperFormat();

    // Revert exploration to an older version.
    await explorationEditor.revertExplorationToVersion('10');
    await explorationEditor.navigateToEditorTab();
    await explorationEditor.navigateToCard('Second Card');
    await explorationEditor.expectCardContentToBe('Thanks for playing! 6');
  });

  test.afterAll(async function () {
    await UserFactory.closeAllBrowsers();
  });
});
