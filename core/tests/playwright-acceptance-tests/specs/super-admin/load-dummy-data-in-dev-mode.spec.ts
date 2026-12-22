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
 * @fileoverview Acceptance Test for loading dummy data in development mode
 */

import {test} from '@playwright/test';
import {UserFactory} from '../../utilities/common/user-factory';
import testConstants from '../../utilities/common/test-constants';
import {SuperAdmin} from '../../utilities/user/super-admin';
import {LoggedOutUser} from '../../utilities/user/logged-out-user';

const ROLES = testConstants.Roles;

test.describe.configure({mode: 'serial'});

test.describe('Super Admin', function () {
  let superAdmin: SuperAdmin;
  let loggedOutUser: LoggedOutUser;

  test.beforeAll(async function ({browser}) {
    superAdmin = await UserFactory.createNewSuperAdmin(browser);
    await UserFactory.assignRolesToUser(
      superAdmin,
      [ROLES.CURRICULUM_ADMIN],
      browser
    );
    loggedOutUser = await UserFactory.createLoggedOutUser(browser);
  });

  test('should be able to load dummy data when run in development mode', async function () {
    test.skip(
      await superAdmin.isInProdMode(),
      'Dummy data can only be loaded in development mode.'
    );

    await superAdmin.reloadExploration('solar_system');
    await loggedOutUser.navigateToCommunityLibraryPage();
    await loggedOutUser.expectActivityToBePresentInLibrary('The Solar System');

    await superAdmin.reloadCollection('welcome_to_collections.yaml');
    await loggedOutUser.navigateToCommunityLibraryPage();
    await loggedOutUser.expectActivityToBePresentInLibrary(
      'First Example Exploration in Collection'
    );
    const numberOfExplorations =
      await loggedOutUser.getNumberOfExplorationsInLibrary();

    await superAdmin.generateAndPublishDummyExplorations(2, 2);
    await loggedOutUser.navigateToCommunityLibraryPage();
    await loggedOutUser.expectNumberOfExplorationsInLibraryToBe(
      numberOfExplorations + 2
    );

    await superAdmin.generateDummySkill();
    await superAdmin.expectSkillInTopicsAndSkillsDashboard('Dummy Skill');

    await superAdmin.loadDummyNewStructuresData();
    await superAdmin.expectTopicInTopicsAndSkillsDashboard('Dummy Topic 1');

    await superAdmin.generateDummyMathClassroom();
    await loggedOutUser.navigateToClassroomPage('math');
    await loggedOutUser.expectToBeInClassroomPage('math', 'Math');

    await superAdmin.navigateToAdminPageActivitiesTab();
    await superAdmin.generateDummyBlogPost();
    await loggedOutUser.navigateToBlogPage();
    await loggedOutUser.expectBlogPostWithTitleToBePresent('Education');
  });

  test('should not be able to load dummy data when run in production mode', async function () {
    test.skip(
      !(await superAdmin.isInProdMode()),
      'The activities tab only has dummy data controls in development mode.'
    );

    await superAdmin.navigateToAdminPageActivitiesTab();
    await superAdmin.expectActivitiesTabToBeUnavailable();
  });

  test.afterAll(async function () {
    await UserFactory.closeAllBrowsers();
  });
});
