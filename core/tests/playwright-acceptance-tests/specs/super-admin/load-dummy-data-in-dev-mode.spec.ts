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
import {ExplorationEditor} from '../../utilities/user/exploration-editor';
import {
  TopicManager,
  TopicManagerFactory,
} from '../../utilities/user/topic-manager';

const ROLES = testConstants.Roles;

test.describe.configure({mode: 'serial'});

test.describe('Super Admin', function () {
  let superAdmin: SuperAdmin & ExplorationEditor;
  let topicManager: TopicManager;
  let loggedOutUser: LoggedOutUser;

  test.beforeAll(async function ({browser}) {
    // The super admin is built on top of a regular user, so it can also use
    // the exploration editor utilities to look at its creator dashboard.
    const admin: SuperAdmin = await UserFactory.createNewSuperAdmin(browser);
    superAdmin = admin as SuperAdmin & ExplorationEditor;
    await UserFactory.assignRolesToUser(
      superAdmin,
      [ROLES.CURRICULUM_ADMIN],
      browser
    );
    // The curriculum admin role gives the super admin access to the Topics and
    // Skills Dashboard, so the topic manager utilities run on the same page.
    topicManager = TopicManagerFactory(superAdmin.page);
    loggedOutUser = await UserFactory.createLoggedOutUser(browser);
  });

  test('should be able to load dummy data when run in development mode', async function () {
    test.skip(
      await superAdmin.isInProdMode(),
      'Dummy data can only be loaded in development mode.'
    );

    await superAdmin.reloadExploration('solar_system');
    await loggedOutUser.navigateToCommunityLibraryPage();
    await loggedOutUser.expectExplorationToBePresentInLibrary(
      'The Solar System'
    );

    // The collection's category is not one of the community library groups,
    // so it is checked on its own page instead.
    await superAdmin.reloadCollection('welcome_to_collections.yaml');
    await loggedOutUser.navigateToCollectionPage('0');
    await loggedOutUser.expectCollectionTitleToBe(
      'Introduction to Collections in Oppia'
    );
    await loggedOutUser.expectExplorationToBePresentInCollection(
      'First Example Exploration in Collection'
    );

    // Dummy explorations get a random category, which may not be shown in the
    // community library, so they are counted on the creator dashboard of the
    // super admin, who owns them.
    await superAdmin.generateAndPublishDummyExplorations(2, 2);
    await superAdmin.navigateToCreatorDashboardPage();
    await superAdmin.expectNumberOfExplorationsToBe(2);
    await superAdmin.expectNumberOfPublishedExplorationsToBe(2);

    await superAdmin.generateDummySkill();
    await topicManager.expectSkillInTopicsAndSkillsDashboard('Dummy Skill');

    await superAdmin.loadDummyNewStructuresData();
    await topicManager.expectTopicInTopicsAndSkillsDashboard('Dummy Topic 1');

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
