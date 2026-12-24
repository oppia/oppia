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

"""Tests for audit model validation jobs."""

from __future__ import annotations

from core import feconf
from core.jobs import job_test_utils
from core.jobs.batch_jobs.datastore_audit import audit_jobs
from core.jobs.types import base_validation_errors
from core.platform import models

from typing import Optional, Type

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import audit_models, base_models

(audit_models, base_models) = models.Registry.import_models(
    [models.Names.AUDIT, models.Names.BASE_MODEL]
)


class RoleQueryAuditModelValidationJobTests(job_test_utils.JobTestBase):
    """Tests RoleQueryAuditModelValidationJob."""

    JOB_CLASS: Type[audit_jobs.RoleQueryAuditModelValidationJob] = (
        audit_jobs.RoleQueryAuditModelValidationJob
    )

    USER_ID = 'uid_%s' % ('a' * 32)

    def put_audit_model(
        self,
        intent: str,
        model_id: Optional[str] = None,
        user_id: str = USER_ID,
        role: Optional[str] = None,
        username: Optional[str] = None,
    ) -> audit_models.RoleQueryAuditModel:
        """Stores an audit fixture, including intents no longer writable.

        Args:
            intent: str. The stored intent.
            model_id: str|None. An override for the generated model ID.
            user_id: str. The stored user ID.
            role: str|None. The optional role value.
            username: str|None. The optional username value.

        Returns:
            RoleQueryAuditModel. The stored model.
        """
        # Simulate an existing datastore row without changing which intents
        # the current model accepts when the pipeline reads it back.
        with self.swap(
            audit_models.RoleQueryAuditModel.intent, '_choices', None
        ):
            model = self.create_model(
                audit_models.RoleQueryAuditModel,
                id=model_id or '%s.1600000000.%s.0' % (user_id, intent),
                user_id=user_id,
                intent=intent,
                role=role,
                username=username,
            )
            self.put_multi([model])
        return model

    def test_all_current_intents_and_optional_values_are_valid(self) -> None:
        for intent in (
            feconf.ROLE_ACTION_ADD,
            feconf.ROLE_ACTION_REMOVE,
            feconf.ROLE_ACTION_VIEW_BY_ROLE,
            feconf.ROLE_ACTION_VIEW_BY_USERNAME,
        ):
            self.put_audit_model(
                intent, role='historical-role', username='A past query'
            )

        self.assert_job_output_is_empty()

    def test_legacy_update_intent_is_valid(self) -> None:
        self.put_audit_model(feconf.DEPRECATED_ROLE_ACTION_UPDATE)

        self.assert_job_output_is_empty()

    def test_unsupported_intent_reports_domain_error(self) -> None:
        model = self.put_audit_model('unknown')

        expected_error = base_validation_errors.ModelDomainObjectValidateError(
            model, 'Invalid role-query intent: unknown'
        )
        self.assert_job_output_is(
            [{'ModelDomainObjectValidateError': [expected_error.stderr]}]
        )

    def test_legacy_update_does_not_allow_an_invalid_user_id(self) -> None:
        model = self.put_audit_model(
            feconf.DEPRECATED_ROLE_ACTION_UPDATE, user_id='bad_id'
        )

        expected_error = base_validation_errors.ModelDomainObjectValidateError(
            model, 'user_id=%r has the wrong format' % 'bad_id'
        )
        self.assert_job_output_is(
            [{'ModelDomainObjectValidateError': [expected_error.stderr]}]
        )

    def test_legacy_update_does_not_allow_an_invalid_key(self) -> None:
        model = self.put_audit_model(
            feconf.DEPRECATED_ROLE_ACTION_UPDATE,
            model_id='%s.non_numeric.update.0' % self.USER_ID,
        )
        expected_error = base_validation_errors.ModelIdRegexError(
            model, audit_jobs.ROLE_QUERY_AUDIT_ID_REGEX
        )

        self.assert_job_output_is(
            [{'ModelIdRegexError': [expected_error.stderr]}]
        )

    def test_key_must_match_user_id_and_intent(self) -> None:
        intent = feconf.ROLE_ACTION_ADD
        wrong_user_id = 'uid_%s' % ('b' * 32)
        wrong_user = self.put_audit_model(
            intent, model_id='%s.1600000000.%s.0' % (wrong_user_id, intent)
        )
        wrong_intent = self.put_audit_model(
            intent,
            model_id='%s.1600000000.%s.0'
            % (self.USER_ID, feconf.ROLE_ACTION_REMOVE),
        )

        self.assert_job_output_is(
            [
                {
                    'RoleQueryAuditModelIdMismatchError': sorted(
                        [
                            audit_jobs.RoleQueryAuditModelIdMismatchError(
                                wrong_user
                            ).stderr,
                            audit_jobs.RoleQueryAuditModelIdMismatchError(
                                wrong_intent
                            ).stderr,
                        ]
                    )
                }
            ]
        )

    def test_inconsistent_timestamps_are_reported(self) -> None:
        model = self.create_model(
            audit_models.RoleQueryAuditModel,
            id='%s.1600000000.add.0' % self.USER_ID,
            user_id=self.USER_ID,
            intent=feconf.ROLE_ACTION_ADD,
            created_on=self.NOW,
            last_updated=self.YEAR_AGO,
        )
        self.put_multi([model])

        expected_error = base_validation_errors.InconsistentTimestampsError(
            model
        )
        self.assert_job_output_is(
            [{'InconsistentTimestampsError': [expected_error.stderr]}]
        )

    def test_timestamp_validation_excludes_other_model_kinds(self) -> None:
        model = self.create_model(
            base_models.BaseModel,
            id='unrelated',
            created_on=self.NOW,
            last_updated=self.YEAR_AGO,
        )
        self.put_multi([model])

        self.assert_job_output_is_empty()
