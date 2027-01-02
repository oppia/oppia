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

"""Tests for the role-query audit domain errors."""

from __future__ import annotations

from core import feconf
from core.domain import role_domain, role_domain_errors
from core.tests import test_utils


class RoleQueryAuditDomainErrorsTests(test_utils.GenericTestBase):
    """Tests the error categories reported for malformed audit values."""

    def test_invalid_fields_raise_typed_errors(self) -> None:
        valid_user_id = 'uid_%s' % ('a' * 32)
        for field, invalid_value, error, message in (
            (
                'user_id',
                'bad_id',
                role_domain_errors.InvalidRoleQueryAuditUserIdError,
                'wrong format',
            ),
            (
                'intent',
                'unknown',
                role_domain_errors.InvalidRoleQueryAuditIntentError,
                'Invalid role-query intent',
            ),
            (
                'role',
                1,
                role_domain_errors.InvalidRoleQueryAuditRoleError,
                'role must be',
            ),
            (
                'username',
                1,
                role_domain_errors.InvalidRoleQueryAuditUsernameError,
                'username must be',
            ),
        ):
            with self.subTest(field=field):
                audit = role_domain.RoleQueryAudit(
                    valid_user_id, feconf.ROLE_ACTION_ADD
                )
                setattr(audit, field, invalid_value)
                with self.assertRaisesRegex(error, message):
                    audit.validate_for_storage_audit()

    def test_write_validation_rejects_legacy_update_with_typed_error(
        self,
    ) -> None:
        audit = role_domain.RoleQueryAudit(
            'uid_%s' % ('a' * 32), feconf.DEPRECATED_ROLE_ACTION_UPDATE
        )
        with self.assertRaisesRegex(
            role_domain_errors.InvalidRoleQueryAuditIntentError,
            'Invalid role-query intent: update',
        ):
            audit.validate()
