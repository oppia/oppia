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
 * @fileoverview Acceptance Test for managing auto-translation configurations
 * via the Contributor Dashboard Admin page.
 */

import {test, expect} from '@playwright/test';
import {UserFactory} from '../../utilities/common/user-factory';
import {SuperAdmin} from '../../utilities/user/super-admin';
import {ReleaseCoordinator} from '../../utilities/user/release-coordinator';
import testConstants from '../../utilities/common/test-constants';

const autoTranslationFeatureFlagName =
  'enable_automatic_translation_suggestions';

test.describe('Contributor Dashboard Admin - Translation Configuration', function () {
  let superAdmin: SuperAdmin;
  let releaseCoordinator: ReleaseCoordinator;

  test.beforeAll(async function ({browser}) {
    // Enable the automatic translation suggestions feature flag, which
    // gates visibility of the auto-translation toggle and provider
    // mapping UI on the Contributor Dashboard Admin page.
    releaseCoordinator = await UserFactory.createNewUser(
      'releaseCoord',
      'releaseCoord@example.com',
      browser,
      [testConstants.Roles.RELEASE_COORDINATOR]
    );
    await releaseCoordinator.enableFeatureFlag(autoTranslationFeatureFlagName);

    superAdmin = await UserFactory.createNewSuperAdmin(browser);

    // The translation configuration tab is visible only to translation
    // admins, so grant this role to the super admin for this spec instead of
    // changing the shared factory behaviour for other suites.
    if (!superAdmin.username) {
      throw new Error('Super admin username is null.');
    }
    await superAdmin.assignRoleToUser(
      superAdmin.username,
      testConstants.Roles.TRANSLATION_ADMIN
    );
    await superAdmin.expectUserToHaveRole(
      superAdmin.username,
      testConstants.Roles.TRANSLATION_ADMIN
    );
  });

  test('should allow the admin to enable auto-translation and map providers', async function () {
    // 1. Navigate to the contributor dashboard admin page.
    await superAdmin.navigateToContributorDashboardAdminPageAsSuperAdmin();

    // 2. Enable automatic translation suggestions.
    await superAdmin.enableAutoTranslation();

    // 3. Add Hindi -> GCP mapping.
    await superAdmin.addTranslationProviderMapping('hi', 'gcp');

    // Verify the mapping was added.
    await superAdmin.expectTranslationProviderMappingToBePresent(
      'hi',
      'Google Cloud Translate'
    );
    expect(await superAdmin.getProviderMappingRowCount()).toBeGreaterThan(0);

    // 4. Remove the mapping.
    await superAdmin.removeTranslationProviderMapping('hi');
    await superAdmin.expectTranslationProviderMappingToBeAbsent('hi');
  });

  test.afterAll(async function () {
    await UserFactory.closeAllBrowsers();
  });
});
