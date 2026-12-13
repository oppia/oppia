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
 * @fileoverview Acceptance test for opening and closing the navbar dropdowns.
 */

import {test} from '@playwright/test';
import {UserFactory} from '../../utilities/common/user-factory';
import {LoggedInUser} from '../../utilities/user/logged-in-user';

test.describe('Logged-in User', function () {
  let loggedInUser: LoggedInUser;

  test.beforeAll(async function ({browser}) {
    loggedInUser = await UserFactory.createNewUser(
      'navbarUser',
      'navbar_user@example.com',
      browser
    );
  });

  test('should be able to open and close the navbar dropdowns', async function () {
    await loggedInUser.expectNavbarDropdownsToOpenAndClose();
  });

  test.afterAll(async function () {
    await UserFactory.closeAllBrowsers();
  });
});
