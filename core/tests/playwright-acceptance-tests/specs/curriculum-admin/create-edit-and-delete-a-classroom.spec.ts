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
 * @fileoverview Acceptance test from CUJv3 Doc
 * https://docs.google.com/document/d/1D7kkFTzg3rxUe3QJ_iPlnxUzBFNElmRkmAWss00nFno/
 *
 * CA. Create, edit, and delete a classroom.
 */

import {expect, test} from '@playwright/test';
import {UserFactory} from '../../utilities/common/user-factory';
import testConstants from '../../utilities/common/test-constants';
import {CurriculumAdmin} from '../../utilities/user/curriculum-admin';
import {LoggedOutUser} from '../../utilities/user/logged-out-user';
import {TopicManager} from '../../utilities/user/topic-manager';

const ROLES = testConstants.Roles;
const classroomNameSelector = '.e2e-test-classroom-name';

test.describe.configure({mode: 'serial'});

test.describe('Curriculum Admin', function () {
  let curriculumAdmin: CurriculumAdmin & TopicManager;
  let loggedOutUser: LoggedOutUser;

  test.beforeAll(async function ({browser}) {
    // Creating the topics, skills, and questions can exceed the default timeout.
    test.setTimeout(750000);
    curriculumAdmin = await UserFactory.createNewUser(
      'curriculumAdm',
      'curriculum_admin@example.com',
      browser,
      [ROLES.CURRICULUM_ADMIN]
    );

    loggedOutUser = await UserFactory.createLoggedOutUser(browser);

    await curriculumAdmin.createTopic('Test Topic 1', 'test-topic-one', true);
    await curriculumAdmin.createSubtopicForTopic(
      'Test Subtopic 1',
      'test-subtopic-one',
      'Test Topic 1'
    );

    await curriculumAdmin.createSkillForTopic(
      'Test Skill 1',
      'Test Topic 1',
      false
    );
    await curriculumAdmin.createQuestionsForSkill('Test Skill 1', 3);
    await curriculumAdmin.assignSkillToSubtopicInTopicEditor(
      'Test Skill 1',
      'Test Subtopic 1',
      'Test Topic 1'
    );
    await curriculumAdmin.addSkillToDiagnosticTest(
      'Test Skill 1',
      'Test Topic 1'
    );

    await curriculumAdmin.publishDraftTopic('Test Topic 1');

    await curriculumAdmin.createAndPublishTopic(
      'Intro to Programming',
      'Scratch',
      'Logic Building Blocks'
    );
    await curriculumAdmin.createAndPublishTopic(
      'Intro to C Programming Language',
      'C Language',
      'Basics of C Language'
    );
  });

  test('should be able to create a new classroom', async function () {
    await curriculumAdmin.createNewClassroom('Math', 'math');
    await curriculumAdmin.expectClassroomTileToBePresent('Math');
  });

  test('should be able to edit classroom information', async function () {
    await curriculumAdmin.updateClassroom(
      'Math',
      'Teaser text',
      'Topic list intro',
      'Course details',
      'math',
      testConstants.data.curriculumAdminThumbnailImage,
      testConstants.data.classroomBannerImage
    );
    await curriculumAdmin.expectClassroomDetailsToBe(
      'Math',
      'math',
      'Teaser text',
      'Topic list intro',
      'Course details'
    );

    // Add topics.
    await curriculumAdmin.addTopicToClassroom('Math', 'Intro to Programming');
    await curriculumAdmin.addTopicToClassroom(
      'Math',
      'Intro to C Programming Language',
      ['Intro to Programming']
    );
    await curriculumAdmin.expectTopicToContainPrerequisiteTopic(
      'Intro to C Programming Language',
      'Intro to Programming'
    );
    await curriculumAdmin.expectTopicToContainPrerequisiteTopic(
      'Intro to Programming',
      null
    );
  });

  test('should be able to publish classroom', async function () {
    await curriculumAdmin.publishClassroom('Math');
    await loggedOutUser.navigateToClassroomPage('math');
    await loggedOutUser.expectToBeInClassroomPage('math');
    await expect(loggedOutUser.page.locator(classroomNameSelector)).toHaveText(
      'Math'
    );
  });

  test('should be able to enable diagnostic test for a classroom', async function () {
    await curriculumAdmin.enableDiagnosticTestForClassroom('Math');
    await loggedOutUser.navigateToClassroomPage('math');
    await loggedOutUser.expectDiagnosticTestBoxToBePresent(
      'Already know some Math?',
      'Take quiz'
    );
  });

  test('should be able to change order of classrooms', async function () {
    await curriculumAdmin.createAndPublishClassroom(
      'Science',
      'science',
      'Test Topic 1'
    );
    await curriculumAdmin.moveClassroomBefore('Science', 'Math');
    await curriculumAdmin.expectClassroomsInOrder(['Science', 'Math']);
  });

  test('should be able to delete a classroom', async function () {
    await curriculumAdmin.deleteClassroom('Math');
    await curriculumAdmin.expectClassroomsInOrder(['Science']);
  });

  test.afterAll(async function () {
    await UserFactory.closeAllBrowsers();
  });
});
