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
 * SA.PP Edit platform parameter.
 */

import {test} from '@playwright/test';
import {UserFactory} from '../../utilities/common/user-factory';
import {SuperAdmin} from '../../utilities/user/super-admin';

const DUMMY_PLATFORM_PARAMETER = 'dummy_parameter';

test.describe.configure({mode: 'serial'});

test.describe('Super Admin', function () {
  let superAdmin: SuperAdmin;

  test.beforeAll(async function ({browser}) {
    superAdmin = await UserFactory.createNewSuperAdmin(browser);
  });

  test('should be able to edit the default value of a platform parameter', async function () {
    await superAdmin.navigateToAdminPagePlatformParametersTab();
    await superAdmin.expectPlatformParameterToHaveDefaultValue(
      DUMMY_PLATFORM_PARAMETER,
      ''
    );
    await superAdmin.changeDefaultValueOfPlatformParameter(
      DUMMY_PLATFORM_PARAMETER,
      'test'
    );
    await superAdmin.savePlatformParameterChanges(DUMMY_PLATFORM_PARAMETER);

    // Reload the page to verify that the change was saved in the backend.
    await superAdmin.reloadPage();
    await superAdmin.expectPlatformParameterToHaveDefaultValue(
      DUMMY_PLATFORM_PARAMETER,
      'test'
    );
  });

  test('should be able to edit rule for a platform parameter', async function () {
    await superAdmin.addRuleToPlatformParameter(
      DUMMY_PLATFORM_PARAMETER,
      'Web',
      'abcd'
    );
    await superAdmin.savePlatformParameterChanges(DUMMY_PLATFORM_PARAMETER);

    // Reload the page to verify that the change was saved in the backend.
    await superAdmin.reloadPage();
    await superAdmin.expectPlatformParameterToHaveRule(
      DUMMY_PLATFORM_PARAMETER,
      'Platform Type in [Web]',
      'abcd'
    );
  });

  test.afterAll(async function () {
    await UserFactory.closeAllBrowsers();
  });
});
