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
 * RC.BJ Navigate to the release coordinator page, Beam Jobs tab.
 */

import {test} from '@playwright/test';
import {NavigationUtils} from '../../utilities/common/navigation-utils';
import testConstants from '../../utilities/common/test-constants';
import {UserFactory} from '../../utilities/common/user-factory';
import {ReleaseCoordinator} from '../../utilities/user/release-coordinator';

const ROLES = testConstants.Roles;
const DUMMY_PASS_BEAM_JOB = 'DummyPassJob';
const DUMMY_FAIL_BEAM_JOB = 'DummyFailJob';
const DUMMY_PASS_BEAM_JOB_OUTPUT = 'SUCCESS: Dummy job completed successfully';
const DUMMY_FAIL_BEAM_JOB_ERROR =
  'Exception: DummyFailJob intentionally failed.';

test.describe.configure({mode: 'serial'});

test.describe('Release Coordinator', function () {
  let releaseCoordinator: ReleaseCoordinator;

  test.beforeAll(async function ({browser}) {
    releaseCoordinator = await UserFactory.createNewUser(
      'releaseCoordinator',
      'releaseCoordinator@example.com',
      browser,
      [ROLES.RELEASE_COORDINATOR]
    );
  });

  test('should be able to visit release coordinator page', async function () {
    const navigationUtils = new NavigationUtils(releaseCoordinator);
    await navigationUtils.navigateToReleaseCoordinatorPage();
    // The page opens on the Beam Jobs tab.
    await releaseCoordinator.expectBeamJobsTabToBeLoaded();
    await releaseCoordinator.expectScreenshotToMatch('releaseCoordinatorPage');
  });

  test('should be able to run beam job (success)', async function () {
    await releaseCoordinator.runBeamJob(DUMMY_PASS_BEAM_JOB);
    await releaseCoordinator.expectLatestBeamJobRunStatusToBe(
      DUMMY_PASS_BEAM_JOB,
      'succeeded'
    );

    await releaseCoordinator.viewLatestBeamJobRunOutput();
    await releaseCoordinator.expectBeamJobRunOutputToContain(
      DUMMY_PASS_BEAM_JOB_OUTPUT
    );
    await releaseCoordinator.copyBeamJobRunOutput();
  });

  test('should be able to handle beam job (failure)', async function () {
    await releaseCoordinator.closeBeamJobRunOutput();
    await releaseCoordinator.runBeamJob(DUMMY_FAIL_BEAM_JOB);
    await releaseCoordinator.expectLatestBeamJobRunStatusToBe(
      DUMMY_FAIL_BEAM_JOB,
      'failed'
    );

    await releaseCoordinator.viewLatestBeamJobRunOutput();
    await releaseCoordinator.expectBeamJobRunOutputToContain(
      DUMMY_FAIL_BEAM_JOB_ERROR
    );
  });

  test.afterAll(async function () {
    await UserFactory.closeAllBrowsers();
  });
});
