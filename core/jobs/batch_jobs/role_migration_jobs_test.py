# coding: utf-8
#
# Copyright 2026 The Oppia Authors. All Rights Reserved.
#
# Licensed under the Apache License, Version 2.0 (the "License");
# you may not use this file except in compliance with the License.
# You may obtain a copy of the License at
#
#      http://www.apache.org/licenses/LICENSE-2.0
#
# Unless required by applicable law or agreed to in writing, software
# distributed under the License is distributed on an "AS-IS" BASIS,
# WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
# See the License for the specific language governing permissions and
# limitations under the License.

"""Unit tests for jobs.batch_jobs.role_migration_jobs."""

from __future__ import annotations

from core import feconf
from core.jobs import job_test_utils
from core.jobs.batch_jobs import role_migration_jobs
from core.jobs.types import job_run_result
from core.platform import models

from typing import Type

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import user_models

(user_models,) = models.Registry.import_models([models.Names.USER])


class MigrateWebReleaseCoordinatorRoleJobTests(job_test_utils.JobTestBase):
    """Tests for MigrateWebReleaseCoordinatorRoleJob."""

    JOB_CLASS: Type[role_migration_jobs.MigrateWebReleaseCoordinatorRoleJob] = (
        role_migration_jobs.MigrateWebReleaseCoordinatorRoleJob
    )

    def test_empty_storage(self) -> None:
        self.assert_job_output_is_empty()

    def test_migrates_release_coordinator_role_and_preserves_other_roles(
        self,
    ) -> None:
        release_coordinator_user = self.create_model(
            user_models.UserSettingsModel,
            id='release_coordinator_user',
            email='release_coordinator@example.com',
            roles=[feconf.ROLE_ID_RELEASE_COORDINATOR],
        )
        android_user = self.create_model(
            user_models.UserSettingsModel,
            id='android_user',
            email='android@example.com',
            roles=[feconf.ROLE_ID_ANDROID_RELEASE_COORDINATOR],
        )
        self.put_multi([release_coordinator_user, android_user])

        self.assert_job_output_is(
            [
                job_run_result.JobRunResult(
                    stdout=(
                        'Migrated release coordinator role: '
                        'user_id=release_coordinator_user'
                    )
                ),
                job_run_result.JobRunResult(
                    stdout='migrated_web_release_coordinator_role_count: 1'
                ),
            ]
        )

        migrated_user = user_models.UserSettingsModel.get_by_id(
            'release_coordinator_user'
        )
        self.assertIsNotNone(migrated_user)
        assert migrated_user is not None
        self.assertIn(
            feconf.ROLE_ID_WEB_RELEASE_COORDINATOR, migrated_user.roles
        )

        unchanged_user = user_models.UserSettingsModel.get_by_id('android_user')
        self.assertIsNotNone(unchanged_user)
        assert unchanged_user is not None
        self.assertIn(
            feconf.ROLE_ID_ANDROID_RELEASE_COORDINATOR, unchanged_user.roles
        )


class AuditWebReleaseCoordinatorRoleJobTests(job_test_utils.JobTestBase):
    """Tests for AuditWebReleaseCoordinatorRoleJob."""

    JOB_CLASS: Type[role_migration_jobs.AuditWebReleaseCoordinatorRoleJob] = (
        role_migration_jobs.AuditWebReleaseCoordinatorRoleJob
    )

    def test_empty_storage(self) -> None:
        self.assert_job_output_is_empty()

    def test_audits_release_coordinator_role_without_migrating(self) -> None:
        user = self.create_model(
            user_models.UserSettingsModel,
            id='release_coordinator_user',
            email='release_coordinator@example.com',
            roles=[feconf.ROLE_ID_RELEASE_COORDINATOR],
        )
        self.put_multi([user])

        self.assert_job_output_is(
            [
                job_run_result.JobRunResult(
                    stdout=(
                        'User has release coordinator role: '
                        'user_id=release_coordinator_user'
                    )
                ),
                job_run_result.JobRunResult(
                    stdout=('users_with_release_coordinator_role_count: 1')
                ),
            ]
        )

        unchanged_user = user_models.UserSettingsModel.get_by_id(
            'release_coordinator_user'
        )
        self.assertIsNotNone(unchanged_user)
        assert unchanged_user is not None
        self.assertIn(feconf.ROLE_ID_RELEASE_COORDINATOR, unchanged_user.roles)


class AuditPostMigrationWebReleaseCoordinatorRoleJobTests(
    job_test_utils.JobTestBase
):
    """Tests for AuditPostMigrationWebReleaseCoordinatorRoleJob."""

    JOB_CLASS: Type[
        role_migration_jobs.AuditPostMigrationWebReleaseCoordinatorRoleJob
    ] = role_migration_jobs.AuditPostMigrationWebReleaseCoordinatorRoleJob

    def test_empty_storage(self) -> None:
        self.assert_job_output_is_empty()

    def test_reports_users_with_remaining_legacy_role(self) -> None:
        unmigrated_user = self.create_model(
            user_models.UserSettingsModel,
            id='unmigrated_release_coordinator_user',
            email='unmigrated_release_coordinator@example.com',
            roles=[feconf.ROLE_ID_RELEASE_COORDINATOR],
        )
        self.put_multi([unmigrated_user])

        self.assert_job_output_is(
            [
                job_run_result.JobRunResult(
                    stdout=(
                        'User still has legacy release coordinator role: '
                        'user_id=unmigrated_release_coordinator_user'
                    )
                ),
                job_run_result.JobRunResult(
                    stdout='users_with_legacy_release_coordinator_role_count: 1'
                ),
            ]
        )

        fetched_unmigrated_user = user_models.UserSettingsModel.get_by_id(
            'unmigrated_release_coordinator_user'
        )
        self.assertIsNotNone(fetched_unmigrated_user)
        assert fetched_unmigrated_user is not None
        self.assertEqual(
            fetched_unmigrated_user.roles, [feconf.ROLE_ID_RELEASE_COORDINATOR]
        )

    def test_reports_successful_migration_without_modifying_user(self) -> None:
        migrated_user = self.create_model(
            user_models.UserSettingsModel,
            id='migrated_release_coordinator_user',
            email='release_coordinator@example.com',
            roles=[feconf.ROLE_ID_WEB_RELEASE_COORDINATOR],
        )
        self.put_multi([migrated_user])

        self.assert_job_output_is(
            [
                job_run_result.JobRunResult(
                    stdout='users_with_web_release_coordinator_role_count: 1'
                ),
            ]
        )

        fetched_migrated_user = user_models.UserSettingsModel.get_by_id(
            'migrated_release_coordinator_user'
        )
        self.assertIsNotNone(fetched_migrated_user)
        assert fetched_migrated_user is not None
        self.assertEqual(
            fetched_migrated_user.roles,
            [feconf.ROLE_ID_WEB_RELEASE_COORDINATOR],
        )
