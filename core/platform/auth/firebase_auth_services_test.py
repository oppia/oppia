# coding: utf-8
#
# Copyright 2020 The Oppia Authors. All Rights Reserved.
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

"""Tests for the Firebase Authentication platform services."""

from __future__ import annotations

import contextlib
import datetime
import itertools
import json
import logging
from unittest import mock

from core import feconf, utils
from core.constants import constants
from core.domain import auth_domain, user_services
from core.platform import models
from core.platform.auth import firebase_auth_services
from core.tests import test_utils

import firebase_admin
import webapp2
from firebase_admin import auth as firebase_auth
from firebase_admin import exceptions as firebase_exceptions
from typing import cast

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import auth_models

app_identity_services = models.Registry.import_app_identity_services()
auth_models, user_models = models.Registry.import_models(
    [models.Names.AUTH, models.Names.USER]
)

UidsPartitionTupleType = tuple[list[tuple[int, str]], list[tuple[int, str]]]

UidsZipPartitionTupleType = tuple[
    list[tuple[int, tuple[str, str]]], list[tuple[int, tuple[str, str]]]
]

RecordsPartitionTupleType = tuple[
    list[tuple[int, tuple[firebase_auth.ImportUserRecord, str]]],
    list[tuple[int, tuple[firebase_auth.ImportUserRecord, str]]],
]


class FirebaseAdminSdkStub:
    """Helper class for swapping the Firebase Admin SDK with a stateful stub.

    NOT INTENDED TO BE USED DIRECTLY. Just install it and then interact with the
    Firebase Admin SDK as if it were real.

    FRAGILE! This class returns users as firebase_auth.UserRecord objects
    for API parity, but the Firebase Admin SDK doesn't expose a constructor for
    it as part of the public API. To compensate, we depend on implementation
    details (isolated to the _set_user_fragile method) that may stop working in
    newer versions of the SDK. We're OK with taking that risk, because this is a
    test-only class.

    Example:
        class Test(test_utils.TestBase):

            def setUp(self):
                super(Test, self).setUp()
                self.firebase_sdk_stub = FirebaseAdminSdkStub(self)
                self.firebase_sdk_stub.install()

                self.firebase_sdk_stub.create_user('foo')

            def tearDown(self):
                self.firebase_sdk_stub.uninstall()
                super(Test, self).tearDown()

            def test_sdk(self):
                user_record = firebase_auth.get_user('uid')
                self.assertEqual(user_record.uid, 'uid')
    """

    _IMPLEMENTED_SDK_FUNCTION_NAMES = [
        'create_session_cookie',
        'create_user',
        'delete_user',
        'delete_users',
        'get_user',
        'get_users',
        'get_user_by_email',
        'import_users',
        'list_users',
        'revoke_refresh_tokens',
        'set_custom_user_claims',
        'update_user',
        'verify_id_token',
        'verify_session_cookie',
    ]

    _UNIMPLEMENTED_SDK_FUNCTION_NAMES = [
        'create_custom_token',
        'generate_email_verification_link',
        'generate_password_reset_link',
        'generate_sign_in_with_email_link',
        'get_user_by_phone_number',
    ]

    def __init__(self) -> None:
        self._users_by_uid: dict[str, firebase_auth.UserRecord] = {}
        self._uid_by_session_cookie: dict[str, str] = {}
        self._swap_stack: contextlib.ExitStack | None = None
        self._test: test_utils.TestBase | None = None

    def install(self, test: test_utils.TestBase) -> None:
        """Installs the stub on the given test instance. Idempotent.

        Args:
            test: test_utils.TestBase. The test to install the stub on.
        """
        self.uninstall()

        self._test = test

        with contextlib.ExitStack() as swap_stack:
            for name in self._IMPLEMENTED_SDK_FUNCTION_NAMES:
                swap_stack.enter_context(
                    test.swap(firebase_auth, name, getattr(self, name))
                )

            for name in self._UNIMPLEMENTED_SDK_FUNCTION_NAMES:
                swap_stack.enter_context(
                    test.swap_to_always_raise(
                        firebase_auth, name, NotImplementedError
                    )
                )

            # Allows us to exit the current context manager without closing the
            # entered contexts. They will be exited later by the uninstall()
            # method.
            self._swap_stack = swap_stack.pop_all()

    def uninstall(self) -> None:
        """Uninstalls the stub. Idempotent."""
        if self._swap_stack:
            self._swap_stack.close()
            self._swap_stack = None

    def create_session_cookie(
        self, id_token: str, unused_max_age: datetime.timedelta
    ) -> str:
        """Creates a new session cookie which expires after given duration.

        Args:
            id_token: str. The ID Token to generate the cookie from.
            unused_max_age: datetime.timedelta. The duration the cookie remains
                valid. Unused by our stub implementation.

        Returns:
            str. A session cookie that can validate the user.
        """
        if not id_token:
            raise firebase_auth.InvalidIdTokenError('missing id_token')
        # NOTE: Session cookies are fundamentally different, in terms of
        # encoding and security, from ID Tokens. Regardless, for the purposes of
        # this stub, we use the same values for both.
        session_cookie = id_token
        # NOTE: `uid` (Firebase account ID) is the 'sub' claim of the ID token.
        claims = self._decode_user_claims(id_token)

        # Letting mypy know that 'claims' is not None and
        # claims['sub'] is of type str.
        assert claims and isinstance(claims['sub'], str)
        self._uid_by_session_cookie[session_cookie] = claims['sub']
        return session_cookie

    def create_user(  # pylint: disable=unused-argument
        self,
        uid: str | None = None,
        email: str | None = None,
        disabled: bool = False,
        password: str | None = None,
    ) -> firebase_auth.UserRecord:
        """Adds user to storage if new, otherwise raises an error.

        Args:
            uid: str|None. The unique Firebase account ID for the user. If None,
                then a randomly generated string will be used instead.
            email: str|None. The email address for the user, or None.
            disabled: bool. Whether the user account is to be disabled.
            password: str|None. The password for the user. Accepted but not
                stored by the stub for API parity with the real Firebase SDK.

        Returns:
            firebase_auth.UserRecord. The final state of the account.

        Raises:
            ValueError. The uid argument was not provided.
            UidAlreadyExistsError. The uid has already been assigned to a user.
        """
        if uid in self._users_by_uid:
            raise firebase_auth.UidAlreadyExistsError(
                f'{uid=!r} already exists', None, None
            )
        if uid is None:
            # NOTE: Firebase UIDs usually, but not always, have a length of 28.
            # https://groups.google.com/g/firebase-talk/c/5ENGCX8y04M/m/fbU8OktXBQAJ.
            uid = utils.generate_random_string(28)
        if not uid:
            raise ValueError('uid must not be empty string')
        return self._set_user_fragile(uid, email, disabled, None)

    def delete_user(self, uid: str) -> None:
        """Removes user from storage if found, otherwise raises an error.

        Args:
            uid: str. The Firebase account ID of the user.

        Raises:
            UserNotFoundError. The Firebase account has not been created yet.
        """
        if uid not in self._users_by_uid:
            raise firebase_auth.UserNotFoundError(f'{uid} not found')
        del self._users_by_uid[uid]

    def delete_users(self, uids: list[str]) -> firebase_auth.DeleteUsersResult:
        """Deletes the users identified by the specified user ids.

        Deleting a non-existing user does not generate an error (the method is
        idempotent). Non-existing users are considered to be successfully
        deleted and are therefore not reported as errors.

        A maximum of 1000 identifiers may be supplied. If more than 1000
        identifiers are supplied, this method raises a `ValueError`.

        Args:
            uids: A list of strings indicating the uids of the users to be
                deleted. Must have <= 1000 entries.

        Returns:
            firebase_auth.DeleteUsersResult. Holds info for errors encountered.

        Raises:
            ValueError. If any of the identifiers are invalid or if more than
                1000 identifiers are specified.
        """
        if len(uids) > 1000:
            raise ValueError('`uids` parameter must have <= 1000 entries.')
        if not all(uids):
            raise ValueError('All accounts must provide valid auth IDs.')
        uids_to_delete = set(uids)
        for uid in uids_to_delete.intersection(self._users_by_uid):
            del self._users_by_uid[uid]
        return self._create_delete_users_result_fragile([], len(uids))

    def get_user(self, uid: str) -> firebase_auth.UserRecord:
        """Returns user with given ID if found, otherwise raises an error.

        Args:
            uid: str. The Firebase account ID of the user.

        Returns:
            firebase_auth.UserRecord. The UserRecord object of the user.

        Raises:
            UserNotFoundError. The Firebase account has not been created yet.
        """
        users = self.get_users([firebase_auth.UidIdentifier(uid)]).users
        if len(users) == 0:
            raise firebase_auth.UserNotFoundError(f'{uid} not found')
        return users[0]

    def get_users(
        self, identifiers: list[firebase_auth.UidIdentifier]
    ) -> firebase_auth.GetUsersResult:
        """Returns user with given ID if found, otherwise raises an error.

        Args:
            identifiers: list(firebase_auth.UserIdentifier). The Firebase
                account IDs of the user.

        Returns:
            firebase_auth.GetUsersResult. The UserRecord object of the user.

        Raises:
            UserNotFoundError. The Firebase account has not been created yet.
        """
        found_users = [
            self._users_by_uid[identifier.uid]
            for identifier in identifiers
            if identifier.uid in self._users_by_uid
        ]
        not_found_identifiers = [
            identifier
            for identifier in identifiers
            if identifier.uid not in self._users_by_uid
        ]
        return firebase_auth.GetUsersResult(found_users, not_found_identifiers)

    def get_user_by_email(self, email: str) -> firebase_auth.UserRecord:
        """Returns user with given email if found, otherwise raises an error.

        Args:
            email: str. The email address of the user.

        Returns:
            UserRecord. The UserRecord object of the user.

        Raises:
            UserNotFoundError. The Firebase account has not been created yet.
        """
        matches = (u for u in self._users_by_uid.values() if u.email == email)
        user = next(matches, None)
        if user is None:
            raise firebase_auth.UserNotFoundError(f'{email} not found')
        return user

    def import_users(
        self, records: list[firebase_auth.ImportUserRecord]
    ) -> firebase_auth.UserImportResult:
        """Adds the given user records to the stub's storage.

        Args:
            records: list(firebase_auth.ImportUserRecord). The users to
                add.

        Returns:
            firebase_auth.UserImportResult. Object with details about the
            operation.
        """
        for record in records:
            self._set_user_fragile(
                record.uid,
                record.email,
                record.disabled,
                record.custom_claims and json.dumps(record.custom_claims),
            )
        return self._create_user_import_result_fragile(len(records), [])

    def list_users(
        self, page_token: str | None = None, max_results: int = 1000
    ) -> firebase_auth.ListUsersPage:
        """Retrieves a page of user accounts from a Firebase project.

        The `page_token` argument governs the starting point of the page. The
        `max_results` argument governs the maximum number of user accounts that
        may be included in the returned page. This function never returns None.
        If there are no user accounts in the Firebase project, this returns an
        empty page.

        Args:
            page_token: str|None. A non-empty page token string, which indicates
                the starting point of the page (optional). Defaults to `None`,
                which will retrieve the first page of users.
            max_results: int. A positive integer indicating the maximum
                number of users to include in the returned page (optional).
                Defaults to 1000, which is also the maximum number allowed.

        Returns:
            ListUsersPage. A ListUsersPage instance.

        Raises:
            ValueError. If max_results or page_token are invalid.
            FirebaseError. If an error occurs while retrieving the user
                accounts.
        """
        if max_results > 1000:
            raise ValueError(f'{max_results=!r} must be <= 1000')

        # NOTE: This is only sorted to make unit testing easier.
        all_users = sorted(self._users_by_uid.values(), key=lambda u: u.uid)
        page_list = [
            [user for user in user_group if user is not None]
            for user_group in utils.grouper(all_users, max_results)
        ]

        if not page_list:
            return self._create_list_users_page_fragile([], 0)

        try:
            page_index = int(page_token) if page_token is not None else 0
        except (ValueError, TypeError) as e:
            raise ValueError(f'{page_token=!r} is invalid') from e

        if 0 <= page_index < len(page_list):
            return self._create_list_users_page_fragile(page_list, page_index)
        else:
            raise ValueError(f'{page_token=!r} is invalid')

    def revoke_refresh_tokens(self, uid: str) -> None:
        """Revokes all refresh tokens for an existing user.

        Args:
            uid: str. The uid (Firebase account ID) of the user.

        Raises:
            UserNotFoundError. The Firebase account has not been created yet.
        """
        if uid not in self._users_by_uid:
            raise firebase_auth.UserNotFoundError(f'{uid} not found')
        self._uid_by_session_cookie = {
            k: v for k, v in self._uid_by_session_cookie.items() if v != uid
        }

    def set_custom_user_claims(
        self, uid: str, custom_claims: dict[str, str] | str | None
    ) -> None:
        """Updates the custom claims of the given user.

        Args:
            uid: str. The Firebase account ID of the user.
            custom_claims: dict[str, str] | str | None. A JSON dict with string
                keys and values, or a string-encoded JSON dict with string keys
                and values, or None.

        Raises:
            UserNotFoundError. The Firebase account has not been created yet.
        """
        self.update_user(uid, custom_claims=custom_claims)

    def update_user(
        self,
        uid: str,
        email: str | None | mock._Sentinel = mock.sentinel,
        disabled: bool | mock._Sentinel = mock.sentinel,
        custom_claims: (
            dict[str, str] | str | None | mock._Sentinel
        ) = mock.sentinel,
    ) -> firebase_auth.UserRecord:
        """Updates the user in storage if found, otherwise raises an error.

        If any of these properties are omitted, then they will not be changed.

        Args:
            uid: str. The Firebase account ID of the user.
            email: str|None. The email address for the user, or None to erase
                the email if it exists.
            disabled: bool. Whether the user account is to be disabled.
            custom_claims: dict[str, str] | str | None. A JSON dict with
                string keys and values, or a string-encoded JSON dict with
                string keys and values, or None.

        Returns:
            firebase_auth.UserRecord. The final state of the account.

        Raises:
            UserNotFoundError. The Firebase account has not been created yet.
        """
        if uid not in self._users_by_uid:
            raise firebase_auth.UserNotFoundError(f'{uid} not found')
        user = self._users_by_uid[uid]
        return self._set_user_fragile(
            uid,
            disabled=(
                user.disabled
                if isinstance(
                    disabled,
                    mock._Sentinel,  # pylint: disable=protected-access
                )
                else disabled
            ),
            email=(
                user.email
                if isinstance(
                    email,
                    mock._Sentinel,  # pylint: disable=protected-access
                )
                else email
            ),
            custom_claims=(
                user.custom_claims
                if isinstance(
                    custom_claims,
                    mock._Sentinel,  # pylint: disable=protected-access
                )
                else custom_claims
            ),
        )

    def verify_id_token(self, token: str) -> dict[str, str | bool | None]:
        """Returns claims for the corresponding user if the ID token is valid.

        Args:
            token: str. The ID token.

        Returns:
            dict(str: *). Claims for the user corresponding to the ID token.
        """
        claims = self._decode_user_claims(token)
        assert claims is not None
        uid = claims['sub']
        if uid not in self._users_by_uid:
            raise firebase_auth.UserNotFoundError(f'{uid} not found')
        return claims

    def verify_session_cookie(
        self, session_cookie: str, check_revoked: bool = False
    ) -> dict[str, str | bool | None]:
        """Returns claims for the corresponding user if the cookie is valid.

        Args:
            session_cookie: str. The session cookie.
            check_revoked: bool. When true, checks whether the cookie has been
                revoked.

        Returns:
            dict(str: *). Claims for the user corresponding to the session
            cookie.
        """
        if check_revoked and session_cookie not in self._uid_by_session_cookie:
            raise firebase_auth.RevokedSessionCookieError(
                'The provided Firebase session cookie is invalid'
            )
        claims = self._decode_user_claims(session_cookie)
        assert claims is not None
        uid = claims['sub']
        if uid not in self._users_by_uid:
            raise firebase_auth.UserNotFoundError(f'{uid} not found')
        return claims

    def assert_is_user(self, uid: str) -> None:
        """Asserts that an account with the given id exists.

        NOTE: This method can only be called after the stub has been installed
        to a test case!

        Args:
            uid: str. The ID of the user to confirm.
        """
        assert self._test is not None
        self._test.assertIn(
            uid,
            self._users_by_uid,
            msg=f'Firebase account not found: {uid=!r}',
        )

    def assert_is_not_user(self, uid: str) -> None:
        """Asserts that an account with the given id does not exist.

        NOTE: This method can only be called after the stub has been installed
        to a test case!

        Args:
            uid: str. The ID of the user to confirm.
        """
        assert self._test is not None
        self._test.assertNotIn(
            uid,
            self._users_by_uid,
            msg=f'Unexpected Firebase account exists: {uid=!r}',
        )

    def assert_is_super_admin(self, uid: str) -> None:
        """Asserts that the given ID has super admin privileges.

        NOTE: This method can only be called after the stub has been installed
        to a test case!

        Args:
            uid: str. The ID of the user to confirm.
        """
        self.assert_is_user(uid)
        custom_claims = self.get_user(uid).custom_claims or {}
        assert self._test is not None
        self._test.assertEqual(
            custom_claims.get('role', None), feconf.FIREBASE_ROLE_SUPER_ADMIN
        )

    def assert_is_not_super_admin(self, uid: str) -> None:
        """Asserts that the given ID does not have super admin privileges.

        NOTE: This method can only be called after the stub has been installed
        to a test case!

        Args:
            uid: str. The ID of the user to confirm.
        """
        self.assert_is_user(uid)
        custom_claims = self.get_user(uid).custom_claims or {}
        assert self._test is not None
        self._test.assertNotEqual(
            custom_claims.get('role', None), feconf.FIREBASE_ROLE_SUPER_ADMIN
        )

    def assert_is_disabled(self, uid: str) -> None:
        """Asserts that the given ID is a disabled account.

        NOTE: This method can only be called after the stub has been installed
        to a test case!

        Args:
            uid: str. The ID of the user to confirm.
        """
        self.assert_is_user(uid)
        assert self._test is not None
        self._test.assertTrue(self.get_user(uid).disabled)

    def assert_is_not_disabled(self, uid: str) -> None:
        """Asserts that the given ID is not a disabled account.

        NOTE: This method can only be called after the stub has been installed
        to a test case!

        Args:
            uid: str. The ID of the user to confirm.
        """
        self.assert_is_user(uid)
        assert self._test is not None
        self._test.assertFalse(self.get_user(uid).disabled)

    def assert_is_user_multi(self, uids: list[str]) -> None:
        """Asserts that every account with the given ids exist.

        NOTE: This method can only be called after the stub has been installed
        to a test case!

        Args:
            uids: list(str). The IDs of the users to confirm.
        """
        not_found = [uid for uid in uids if uid not in self._users_by_uid]
        assert self._test is not None
        self._test.assertEqual(
            not_found,
            [],
            msg=f'Firebase accounts not found: uids={not_found!r}',
        )

    def assert_is_not_user_multi(self, uids: list[str]) -> None:
        """Asserts that every account with the given ids do not exist.

        NOTE: This method can only be called after the stub has been installed
        to a test case!

        Args:
            uids: list(str). The IDs of the users to confirm.
        """
        found = [uid for uid in uids if uid in self._users_by_uid]
        assert self._test is not None
        self._test.assertEqual(
            found,
            [],
            msg=f'Unexpected Firebase accounts exists: uids={found!r}',
        )

    def mock_delete_users_error(
        self,
        batch_error_pattern: tuple[Exception | None, ...] = (None,),
        individual_error_pattern: tuple[str | None, ...] = (None,),
    ) -> contextlib.AbstractContextManager[None]:
        """Returns a context in which `delete_users` fails according to the
        given patterns.

        Example:
            with mock_delete_users_error(batch_error_pattern=(None, Exception)):
                delete_users(...) # OK.
                delete_users(...) # Raises Exception.
                delete_users(...) # OK.
                delete_users(...) # Raises Exception.
                delete_users(...) # OK.

        Args:
            batch_error_pattern: tuple(Exception|None). Enumerates which
                successive calls will raise an exception. For values of None, no
                exception is raised. The pattern is cycled, and by default an
                error will never be raised.
            individual_error_pattern: tuple(str|None). Enumerates which
                individual users will cause an error. Each value is either the
                error reason (a string), or None. The pattern is cycled, and by
                default an error will never be raised.

        Returns:
            Context manager. The context manager with the mocked implementation.
        """
        updated_batch_error_pattern = itertools.cycle(batch_error_pattern)
        updated_individual_error_pattern = itertools.cycle(
            individual_error_pattern
        )

        def mock_delete_users(
            uids: list[str],
        ) -> firebase_auth.DeleteUsersResult:
            """Mock function that fails according to the input patterns."""
            error_to_raise = next(updated_batch_error_pattern)
            if error_to_raise is not None:
                raise error_to_raise

            # Here we use cast because method 'utils.partition' returns a
            # broader type tuple[Iterable[...], Iterable[...]], thus to
            # narrow down the type to 'UidsZipPartitionTupleType' we used
            # cast here.
            uids_to_delete, uids_to_fail = cast(
                UidsZipPartitionTupleType,
                utils.partition(
                    zip(uids, updated_individual_error_pattern),
                    predicate=lambda uid_and_error: uid_and_error[1] is None,
                    enumerated=True,
                ),
            )

            updated_uids_to_delete = [uid for _, (uid, _) in uids_to_delete]
            errors = [(i, error) for i, (_, error) in uids_to_fail]

            self.delete_users(updated_uids_to_delete)

            return self._create_delete_users_result_fragile(errors, len(uids))

        assert self._test is not None
        return self._test.swap(firebase_auth, 'delete_users', mock_delete_users)

    def mock_import_users_error(
        self,
        batch_error_pattern: tuple[Exception | None, ...] = (None,),
        individual_error_pattern: tuple[str | None, ...] = (None,),
    ) -> contextlib.AbstractContextManager[None]:
        """Returns a context in which `import_users` fails according to the
        given patterns.

        Example:
            with mock_import_users_error(batch_error_pattern=(None, Exception)):
                import_users(...) # OK
                import_users(...) # Raises Exception.
                import_users(...) # OK
                import_users(...) # Raises Exception.
                import_users(...) # OK

        Args:
            batch_error_pattern: tuple(Exception|None). Enumerates which
                successive calls will raise an exception. For values of None, no
                exception is raised. The pattern is cycled, and by default an
                error will never be raised.
            individual_error_pattern: tuple(str|None). Enumerates which
                individual users will cause an error. Each value is either the
                error reason (a string), or None. The pattern is cycled, and by
                default an error will never be raised.

        Returns:
            Context manager. The context manager with the mocked implementation.
        """
        updated_batch_error_pattern = itertools.cycle(batch_error_pattern)
        updated_individual_error_pattern = itertools.cycle(
            individual_error_pattern
        )

        def mock_import_users(
            records: list[firebase_auth.ImportUserRecord],
        ) -> firebase_auth.UserImportResult:
            """Mock function that fails according to the input patterns."""
            error_to_raise = next(updated_batch_error_pattern)
            if error_to_raise is not None:
                raise error_to_raise

            # Here we use cast because method 'utils.partition' returns a
            # broader type tuple[Iterable[...], Iterable[...]], thus to
            # narrow down the type to 'RecordsPartitionTupleType' we used
            # cast here.
            records_to_import, records_to_fail = cast(
                RecordsPartitionTupleType,
                utils.partition(
                    zip(records, updated_individual_error_pattern),
                    predicate=(
                        lambda record_and_error: record_and_error[1] is None
                    ),
                    enumerated=True,
                ),
            )

            updated_records_to_import = [
                record for _, (record, _) in records_to_import
            ]
            errors = [(i, error) for i, (_, error) in records_to_fail]

            self.import_users(updated_records_to_import)

            return self._create_user_import_result_fragile(len(records), errors)

        assert self._test is not None
        return self._test.swap(firebase_auth, 'import_users', mock_import_users)

    def mock_encoded_user_claims(self, uid: str) -> str:
        """Returns encoded claims for the given user.

        Args:
            uid: str. The ID of the target user.

        Returns:
            str. An encoded representation of the user's claims.
        """
        user = self.get_user(uid)
        claims = {'sub': user.uid}
        if user.email:
            claims['email'] = user.email
        if user.custom_claims:
            claims.update(user.custom_claims)
        return json.dumps(claims)

    def _decode_user_claims(
        self, encoded_claims: str
    ) -> dict[str, str | bool | None] | None:
        """Returns the given decoded claims.

        Args:
            encoded_claims: str. The encoded claims.

        Returns:
            dict(str: *)|None. The decoded claims or None.
        """
        try:
            # Here we use cast because the type stubs for library 'json'
            # returns 'Any' from json.loads.
            # https://github.com/python/typeshed/blob/30ad9e945f42cca1190cdba58c65bdcfc313480f/stdlib/json/__init__.pyi#L36
            return cast(
                dict[str, str | bool | None],
                json.loads(encoded_claims),
            )
        except ValueError:
            return None

    def _set_user_fragile(
        self,
        uid: str,
        email: str | None,
        disabled: bool,
        custom_claims: dict[str, str] | str | None,
    ) -> firebase_auth.UserRecord:
        """Sets the given properties for the corresponding user.

        FRAGILE! The dict keys used by the UserRecord constructor are an
        implementation detail that may break in future versions of the SDK.

        Args:
            uid: str. The Firebase account ID of the user.
            email: str|None. The email address for the user.
            disabled: bool. Whether the user account is to be disabled.
            custom_claims: dict[str, str] | str | None. A JSON dict with string
                keys and values, or a string-encoded JSON dict with string keys
                and values, or None.

        Returns:
            firebase_auth.UserRecord. The final state of the user.
        """
        if isinstance(custom_claims, dict):
            custom_claims = json.dumps(custom_claims)
        self._users_by_uid[uid] = firebase_auth.UserRecord(
            {
                'localId': uid,
                'email': email,
                'disabled': disabled,
                'customAttributes': custom_claims,
            }
        )
        return self._users_by_uid[uid]

    def _create_list_users_page_fragile(
        self, page_list: list[list[firebase_auth.UserRecord]], page_index: int
    ) -> mock.Mock:
        """Creates a new ListUsersPage mock.

        FRAGILE! The mock is not from the real SDK, so it's vulnerable to
        becoming out-of-sync with the interface of the real ListUsersPage.

        Args:
            page_list: list(list(UserRecord)). The pages of users.
            page_index: int. The starting index of the page.

        Returns:
            Mock. A mock implementation of ListUsersPage.
        """
        page = mock.Mock()
        if page_index < len(page_list):
            page.users = [
                # Here we use MyPy ignore because we are depending on fragile
                # private methods intentionally to reduce the maintenance burden
                # in this stub.
                firebase_auth.ExportedUserRecord(user._data)  # type: ignore[attr-defined]  # pylint: disable=protected-access
                for user in page_list[page_index]
            ]
            page.has_next_page = (page_index + 1) < len(page_list)
            page.next_page_token = (
                '' if not page.has_next_page else str(page_index + 1)
            )
            page.get_next_page = lambda: (
                None
                if not page.has_next_page
                else self._create_list_users_page_fragile(
                    page_list, page_index + 1
                )
            )
            page.iterate_all = (
                lambda: (
                    # Here we use MyPy ignore because we are depending on fragile
                    # private methods intentionally to reduce the maintenance burden
                    # in this stub.
                    firebase_auth.ExportedUserRecord(user._data)  # type: ignore[attr-defined]  # pylint: disable=protected-access
                    for user in itertools.chain.from_iterable(
                        page_list[page_index:]
                    )
                )
            )
        else:
            page.users = []
            page.has_next_page = False
            page.next_page_token = ''
            page.get_next_page = lambda: None
            page.iterate_all = lambda: iter([])
        return page

    def _create_delete_users_result_fragile(
        self, errors: list[tuple[int, str]], total: int
    ) -> firebase_auth.DeleteUsersResult:
        """Creates a result with the given values.

        FRAGILE! The dict keys used by the DeleteUsersResult constructor are an
        implementation detail that may break in future versions of the SDK.

        Args:
            errors: list(tuple(int, str)). A list of (index, error) pairs.
            total: int. The total number of records initially requested.

        Returns:
            firebase_auth.DeleteUsersResult. The response.
        """
        mock_response = mock.Mock()
        mock_response.errors = [
            firebase_auth.ErrorInfo({'index': i, 'reason': error})
            for i, error in errors
        ]
        return firebase_auth.DeleteUsersResult(mock_response, total)

    def _create_user_import_result_fragile(
        self, total: int, errors: list[tuple[int, str]]
    ) -> firebase_auth.UserImportResult:
        """Creates a new UserImportResult instance with the given values.

        FRAGILE! The dict keys used by the UserImportResult constructor are an
        implementation detail that may break in future versions of the SDK.

        Args:
            total: int. The total number of records initially requested.
            errors: list(tuple(int, str)). A list of (index, error) pairs.

        Returns:
            firebase_auth.UserImportResult. The response.
        """
        return firebase_auth.UserImportResult(
            {
                'error': [{'index': i, 'reason': error} for i, error in errors],
            },
            total,
        )


class EstablishFirebaseConnectionTests(test_utils.TestBase):
    APP = object()

    def test_initializes_when_connection_does_not_exist(self) -> None:
        get_app_swap = self.swap_with_call_counter(
            firebase_admin, 'get_app', raises=ValueError('initialize_app')
        )
        init_app_swap = self.swap_with_call_counter(
            firebase_admin, 'initialize_app', returns=self.APP
        )
        get_application_id_swap = self.swap_with_call_counter(
            app_identity_services, 'get_application_id', returns='LOL'
        )

        with (
            get_app_swap as get_app_counter,
            init_app_swap as init_app_counter,
            get_application_id_swap as get_application_id_counter,
        ):
            firebase_auth_services.establish_firebase_connection()

        self.assertEqual(get_app_counter.times_called, 1)
        self.assertEqual(init_app_counter.times_called, 1)
        self.assertEqual(get_application_id_counter.times_called, 1)

    def test_initializes_with_explicit_oppia_project_id_does_not_infer_from_env(
        self,
    ) -> None:
        get_app_swap = self.swap_with_call_counter(
            firebase_admin, 'get_app', raises=ValueError('initialize_app')
        )
        init_app_swap = self.swap_with_call_counter(
            firebase_admin, 'initialize_app', returns=self.APP
        )
        get_application_id_swap = self.swap_with_call_counter(
            app_identity_services, 'get_application_id', returns='LOL'
        )

        with (
            get_app_swap as get_app_counter,
            init_app_swap as init_app_counter,
            get_application_id_swap as get_application_id_counter,
        ):
            firebase_auth_services.establish_firebase_connection('CUSTOM-ID')

        self.assertEqual(get_app_counter.times_called, 1)
        self.assertEqual(init_app_counter.times_called, 1)
        self.assertEqual(get_application_id_counter.times_called, 0)

    def test_returns_existing_connection(self) -> None:
        get_app_swap = self.swap_with_call_counter(
            firebase_admin, 'get_app', returns=self.APP
        )
        init_app_swap = self.swap_with_call_counter(
            firebase_admin,
            'initialize_app',
            raises=Exception('unexpected call'),
        )

        with get_app_swap as get_app_counter, init_app_swap as init_app_counter:
            firebase_auth_services.establish_firebase_connection()

        self.assertEqual(get_app_counter.times_called, 1)
        self.assertEqual(init_app_counter.times_called, 0)

    def test_raises_authentic_get_app_error(self) -> None:
        get_app_swap = self.swap_with_call_counter(
            firebase_admin, 'get_app', raises=ValueError('uh-oh!')
        )
        init_app_swap = self.swap_with_call_counter(
            firebase_admin,
            'initialize_app',
            raises=Exception('unexpected call'),
        )

        with get_app_swap as get_app_counter, init_app_swap as init_app_counter:
            with self.assertRaisesRegex(ValueError, 'uh-oh!'):
                firebase_auth_services.establish_firebase_connection()

        self.assertEqual(get_app_counter.times_called, 1)
        self.assertEqual(init_app_counter.times_called, 0)

    def test_raises_authentic_initialize_app_error(self) -> None:
        get_app_swap = self.swap_with_call_counter(
            firebase_admin, 'get_app', raises=ValueError('initialize_app')
        )
        init_app_swap = self.swap_with_call_counter(
            firebase_admin, 'initialize_app', raises=ValueError('uh-oh!')
        )

        with get_app_swap as get_app_counter, init_app_swap as init_app_counter:
            with self.assertRaisesRegex(ValueError, 'uh-oh!'):
                firebase_auth_services.establish_firebase_connection()

        self.assertEqual(get_app_counter.times_called, 1)
        self.assertEqual(init_app_counter.times_called, 1)


class FirebaseAuthServicesTestBase(test_utils.AppEngineTestBase):
    """Test base for Firebase-specific tests with helpful default behavior."""

    AUTH_ID = 'aid'
    EMAIL = 'foo@bar.com'

    def setUp(self) -> None:
        super().setUp()
        self.firebase_sdk_stub = FirebaseAdminSdkStub()
        self.firebase_sdk_stub.install(self)

    def tearDown(self) -> None:
        self.firebase_sdk_stub.uninstall()
        super().tearDown()

    def capture_logging(
        self, min_level: int = logging.INFO
    ) -> contextlib._GeneratorContextManager[list[str]]:
        """Context manager that captures logs into a list.

        Overridden to set the minimum logging level as INFO.

        Args:
            min_level: int. The minimum logging level captured by the context
                manager. By default, all logging levels are captured. Values
                should be one of the following values from the logging module:
                NOTSET, DEBUG, INFO, WARNING, ERROR, CRITICAL.

        Returns:
            Context manager. The context manager for capturing logging messages.
        """
        return super().capture_logging(min_level=min_level)

    def create_request(
        self,
        id_token: str | None = None,
        session_cookie: str | None = None,
    ) -> webapp2.Request:
        """Returns a new request with the given auth values.

        Args:
            id_token: str|None. The ID token to be placed into the Authorization
                header.
            session_cookie: str|None. The value to be placed into the request's
                cookies.

        Returns:
            webapp2.Request. A new request with the given auth values set.
        """
        req = webapp2.Request.blank('/')
        if id_token:
            req.headers['Authorization'] = f'Bearer {id_token}'
        if session_cookie:
            req.cookies[constants.FIREBASE_AUTH_SESSION_COOKIE_NAME] = (
                session_cookie
            )
        return req

    def create_response(
        self, session_cookie: str | None = None
    ) -> webapp2.Response:
        """Returns a new response with the given session cookie.

        Args:
            session_cookie: str|None. The value to be placed into the response's
                cookies.

        Returns:
            webapp2.Response. A new response with the given cookie.
        """
        res = webapp2.Response()
        if session_cookie:
            res.set_cookie(
                constants.FIREBASE_AUTH_SESSION_COOKIE_NAME,
                value=session_cookie,
            )
        return res


class SuperAdminPrivilegesTests(FirebaseAuthServicesTestBase):
    def test_updates_user_successfully(self) -> None:
        auth_models.UserAuthDetailsModel(id='uid', firebase_auth_id='aid').put()
        self.firebase_sdk_stub.create_user('aid')

        self.firebase_sdk_stub.assert_is_not_super_admin('aid')

        firebase_auth_services.grant_super_admin_privileges('uid')

        self.firebase_sdk_stub.assert_is_super_admin('aid')

        firebase_auth_services.revoke_super_admin_privileges('uid')

        self.firebase_sdk_stub.assert_is_not_super_admin('aid')

    def test_raises_error_when_user_does_not_exist(self) -> None:
        auth_models.UserAuthDetailsModel(id='uid', firebase_auth_id=None).put()

        with self.assertRaisesRegex(
            ValueError, 'user_id=uid has no Firebase account'
        ):
            firebase_auth_services.grant_super_admin_privileges('uid')

        with self.assertRaisesRegex(
            ValueError, 'user_id=uid has no Firebase account'
        ):
            firebase_auth_services.revoke_super_admin_privileges('uid')

    def test_grant_super_admin_privileges_revokes_session_cookies(self) -> None:
        self.firebase_sdk_stub.create_user('aid')
        id_token = self.firebase_sdk_stub.mock_encoded_user_claims('aid')
        firebase_auth_services.associate_auth_id_with_user_id(
            auth_domain.AuthIdUserIdPair('aid', 'uid')
        )
        cookie = firebase_auth.create_session_cookie(
            id_token, feconf.FIREBASE_SESSION_COOKIE_MAX_AGE
        )

        # Should not raise.
        firebase_auth.verify_session_cookie(cookie, check_revoked=True)

        firebase_auth_services.grant_super_admin_privileges('uid')

        with self.assertRaisesRegex(
            firebase_auth.RevokedSessionCookieError, 'invalid'
        ):
            firebase_auth.verify_session_cookie(cookie, check_revoked=True)

    def test_revoke_super_admin_privileges_revokes_session_cookies(
        self,
    ) -> None:
        self.firebase_sdk_stub.create_user('aid')
        id_token = self.firebase_sdk_stub.mock_encoded_user_claims('aid')
        firebase_auth_services.associate_auth_id_with_user_id(
            auth_domain.AuthIdUserIdPair('aid', 'uid')
        )
        cookie = firebase_auth.create_session_cookie(
            id_token, feconf.FIREBASE_SESSION_COOKIE_MAX_AGE
        )

        # Should not raise.
        firebase_auth.verify_session_cookie(cookie, check_revoked=True)

        firebase_auth_services.revoke_super_admin_privileges('uid')

        with self.assertRaisesRegex(
            firebase_auth.RevokedSessionCookieError, 'invalid'
        ):
            firebase_auth.verify_session_cookie(cookie, check_revoked=True)


class EstablishAuthSessionTests(FirebaseAuthServicesTestBase):
    def setUp(self) -> None:
        super().setUp()
        self.firebase_sdk_stub.create_user(self.AUTH_ID, email=self.EMAIL)
        self.id_token = self.firebase_sdk_stub.mock_encoded_user_claims(
            self.AUTH_ID
        )

    def test_adds_cookie_to_response_from_id_token_in_request(self) -> None:
        req = self.create_request(id_token=self.id_token)
        res = self.create_response()

        firebase_auth_services.establish_auth_session(req, res)

        self.assert_matches_regexps(
            res.headers.get_all('Set-Cookie'), ['session=.*;']
        )

    def test_does_nothing_when_request_has_cookie(self) -> None:
        cookie = firebase_auth.create_session_cookie(
            self.id_token, feconf.FIREBASE_SESSION_COOKIE_MAX_AGE
        )
        req = self.create_request(session_cookie=cookie)
        res = self.create_response()

        firebase_auth_services.establish_auth_session(req, res)

        self.assertEqual(res.headers.get_all('Set-Cookie'), [])

    def test_reports_error_when_request_missing_both_cookie_and_id_token(
        self,
    ) -> None:
        req = self.create_request()
        res = self.create_response()

        with self.assertRaisesRegex(
            firebase_auth.InvalidIdTokenError, 'missing id_token'
        ):
            firebase_auth_services.establish_auth_session(req, res)

        self.assertEqual(res.headers.get_all('Set-Cookie'), [])


class DestroyAuthSessionTests(FirebaseAuthServicesTestBase):
    def test_deletes_cookie_from_response(self) -> None:
        res = self.create_response(session_cookie='abc')
        self.assert_matches_regexps(
            res.headers.get_all('Set-Cookie'), ['session=abc;']
        )

        firebase_auth_services.destroy_auth_session(res)
        self.assert_matches_regexps(
            res.headers.get_all('Set-Cookie'),
            ['session=abc;', 'session=; Max-Age=0;'],
        )


class GetAuthClaimsFromRequestTests(FirebaseAuthServicesTestBase):
    def test_returns_none_when_cookie_is_missing(self) -> None:
        self.firebase_sdk_stub.create_user(self.AUTH_ID)
        id_token = self.firebase_sdk_stub.mock_encoded_user_claims(self.AUTH_ID)

        self.assertIsNone(
            firebase_auth_services.get_auth_claims_from_request(
                self.create_request()
            )
        )
        self.assertIsNone(
            firebase_auth_services.get_auth_claims_from_request(
                self.create_request(id_token=id_token)
            )
        )

    def test_returns_claims_when_cookie_is_present(self) -> None:
        self.firebase_sdk_stub.create_user(self.AUTH_ID, email=self.EMAIL)
        cookie = firebase_auth.create_session_cookie(
            self.firebase_sdk_stub.mock_encoded_user_claims(self.AUTH_ID),
            feconf.FIREBASE_SESSION_COOKIE_MAX_AGE,
        )

        self.assertEqual(
            firebase_auth_services.get_auth_claims_from_request(
                self.create_request(session_cookie=cookie)
            ),
            auth_domain.AuthClaims(self.AUTH_ID, self.EMAIL, False),
        )

    def test_admin_email_address_is_super_admin(self) -> None:
        admin_email_address = 'testadmin@example.com'
        self.firebase_sdk_stub.create_user(
            self.AUTH_ID, email=admin_email_address
        )
        cookie = firebase_auth.create_session_cookie(
            self.firebase_sdk_stub.mock_encoded_user_claims(self.AUTH_ID),
            feconf.FIREBASE_SESSION_COOKIE_MAX_AGE,
        )

        self.assertEqual(
            firebase_auth_services.get_auth_claims_from_request(
                self.create_request(session_cookie=cookie)
            ),
            auth_domain.AuthClaims(self.AUTH_ID, admin_email_address, True),
        )

    def test_raises_stale_auth_session_error_when_cookie_is_expired(
        self,
    ) -> None:
        self.firebase_sdk_stub.create_user(self.AUTH_ID, email=self.EMAIL)
        cookie = firebase_auth.create_session_cookie(
            self.firebase_sdk_stub.mock_encoded_user_claims(self.AUTH_ID),
            feconf.FIREBASE_SESSION_COOKIE_MAX_AGE,
        )

        always_raise_expired_session_cookie_error = self.swap_to_always_raise(
            firebase_auth,
            'verify_session_cookie',
            error=firebase_auth.ExpiredSessionCookieError('uh-oh', None),
        )

        with (
            always_raise_expired_session_cookie_error,
            self.assertRaisesRegex(
                auth_domain.StaleAuthSessionError, 'expired'
            ),
        ):
            firebase_auth_services.get_auth_claims_from_request(
                self.create_request(session_cookie=cookie)
            )

    def test_raises_stale_auth_session_error_when_cookie_is_revoked(
        self,
    ) -> None:
        self.firebase_sdk_stub.create_user(self.AUTH_ID, email=self.EMAIL)
        cookie = firebase_auth.create_session_cookie(
            self.firebase_sdk_stub.mock_encoded_user_claims(self.AUTH_ID),
            feconf.FIREBASE_SESSION_COOKIE_MAX_AGE,
        )

        always_raise_revoked_session_cookie_error = self.swap_to_always_raise(
            firebase_auth,
            'verify_session_cookie',
            error=firebase_auth.RevokedSessionCookieError('uh-oh'),
        )

        with always_raise_revoked_session_cookie_error:
            with self.assertRaisesRegex(
                auth_domain.StaleAuthSessionError, 'revoked'
            ):
                firebase_auth_services.get_auth_claims_from_request(
                    self.create_request(session_cookie=cookie)
                )

    def test_raises_user_disabled_error_when_user_is_disabled(self) -> None:
        self.firebase_sdk_stub.create_user(
            self.AUTH_ID, email=self.EMAIL, disabled=True
        )
        cookie = firebase_auth.create_session_cookie(
            self.firebase_sdk_stub.mock_encoded_user_claims(self.AUTH_ID),
            feconf.FIREBASE_SESSION_COOKIE_MAX_AGE,
        )

        always_raise_expired_session_cookie_error = self.swap_to_always_raise(
            firebase_auth,
            'verify_session_cookie',
            error=firebase_auth.UserDisabledError('uh-oh'),
        )

        with (
            always_raise_expired_session_cookie_error,
            self.assertRaisesRegex(
                auth_domain.UserDisabledError, 'user is being deleted'
            ),
        ):
            firebase_auth_services.get_auth_claims_from_request(
                self.create_request(session_cookie=cookie)
            )

    def test_raises_auth_session_error_when_cookie_is_invalid(self) -> None:
        self.firebase_sdk_stub.create_user(self.AUTH_ID, email=self.EMAIL)
        cookie = firebase_auth.create_session_cookie(
            self.firebase_sdk_stub.mock_encoded_user_claims(self.AUTH_ID),
            feconf.FIREBASE_SESSION_COOKIE_MAX_AGE,
        )

        always_raise_unknown_error = self.swap_to_always_raise(
            firebase_auth,
            'verify_session_cookie',
            error=firebase_exceptions.UnknownError('uh-oh'),
        )

        with always_raise_unknown_error:
            with self.assertRaisesRegex(
                auth_domain.InvalidAuthSessionError, 'uh-oh'
            ):
                firebase_auth_services.get_auth_claims_from_request(
                    self.create_request(session_cookie=cookie)
                )


class GenericAssociationTests(FirebaseAuthServicesTestBase):
    def test_get_association_that_is_present(self) -> None:
        firebase_auth_services.associate_auth_id_with_user_id(
            auth_domain.AuthIdUserIdPair('aid', 'uid')
        )

        self.assertEqual(
            firebase_auth_services.get_user_id_from_auth_id('aid'), 'uid'
        )
        self.assertEqual(
            firebase_auth_services.get_auth_id_from_user_id('uid'), 'aid'
        )

    def test_get_association_that_is_missing(self) -> None:
        self.assertIsNone(
            firebase_auth_services.get_user_id_from_auth_id('does_not_exist')
        )
        self.assertIsNone(
            firebase_auth_services.get_auth_id_from_user_id('does_not_exist')
        )

    def test_get_multi_associations_with_all_present(self) -> None:
        firebase_auth_services.associate_auth_id_with_user_id(
            auth_domain.AuthIdUserIdPair('aid1', 'uid1')
        )
        firebase_auth_services.associate_auth_id_with_user_id(
            auth_domain.AuthIdUserIdPair('aid2', 'uid2')
        )
        firebase_auth_services.associate_auth_id_with_user_id(
            auth_domain.AuthIdUserIdPair('aid3', 'uid3')
        )

        self.assertEqual(
            firebase_auth_services.get_multi_user_ids_from_auth_ids(
                ['aid1', 'aid2', 'aid3']
            ),
            ['uid1', 'uid2', 'uid3'],
        )
        self.assertEqual(
            firebase_auth_services.get_multi_auth_ids_from_user_ids(
                ['uid1', 'uid2', 'uid3']
            ),
            ['aid1', 'aid2', 'aid3'],
        )

    def test_get_multi_associations_with_one_missing(self) -> None:
        firebase_auth_services.associate_auth_id_with_user_id(
            auth_domain.AuthIdUserIdPair('aid1', 'uid1')
        )
        # The aid2 <-> uid2 association is missing.
        firebase_auth_services.associate_auth_id_with_user_id(
            auth_domain.AuthIdUserIdPair('aid3', 'uid3')
        )

        self.assertEqual(
            firebase_auth_services.get_multi_user_ids_from_auth_ids(
                ['aid1', 'aid2', 'aid3']
            ),
            ['uid1', None, 'uid3'],
        )
        self.assertEqual(
            firebase_auth_services.get_multi_auth_ids_from_user_ids(
                ['uid1', 'uid2', 'uid3']
            ),
            ['aid1', None, 'aid3'],
        )

    def test_associate_without_collision(self) -> None:
        firebase_auth_services.associate_auth_id_with_user_id(
            auth_domain.AuthIdUserIdPair('aid', 'uid')
        )

        self.assertEqual(
            firebase_auth_services.get_user_id_from_auth_id('aid'), 'uid'
        )
        self.assertEqual(
            firebase_auth_services.get_auth_id_from_user_id('uid'), 'aid'
        )

    def test_associate_with_user_id_collision_raises(self) -> None:
        firebase_auth_services.associate_auth_id_with_user_id(
            auth_domain.AuthIdUserIdPair('aid', 'uid')
        )

        with self.assertRaisesRegex(Exception, 'already associated'):
            firebase_auth_services.associate_auth_id_with_user_id(
                auth_domain.AuthIdUserIdPair('aid', 'uid')
            )

    def test_associate_with_auth_id_collision_raises(self) -> None:
        firebase_auth_services.associate_auth_id_with_user_id(
            auth_domain.AuthIdUserIdPair('aid', 'uid')
        )
        # Erase the user_id collision, but leave the auth_id collision.
        auth_models.UserIdByFirebaseAuthIdModel.delete_by_id('aid')

        with self.assertRaisesRegex(Exception, 'already associated'):
            firebase_auth_services.associate_auth_id_with_user_id(
                auth_domain.AuthIdUserIdPair('aid', 'uid')
            )

    def test_associate_multi_without_collisions(self) -> None:
        firebase_auth_services.associate_multi_auth_ids_with_user_ids(
            [
                auth_domain.AuthIdUserIdPair('aid1', 'uid1'),
                auth_domain.AuthIdUserIdPair('aid2', 'uid2'),
                auth_domain.AuthIdUserIdPair('aid3', 'uid3'),
            ]
        )

        self.assertEqual(
            [
                firebase_auth_services.get_user_id_from_auth_id('aid1'),
                firebase_auth_services.get_user_id_from_auth_id('aid2'),
                firebase_auth_services.get_user_id_from_auth_id('aid3'),
            ],
            ['uid1', 'uid2', 'uid3'],
        )

    def test_associate_multi_with_user_id_collision_raises(self) -> None:
        firebase_auth_services.associate_auth_id_with_user_id(
            auth_domain.AuthIdUserIdPair('aid1', 'uid1')
        )

        with self.assertRaisesRegex(Exception, 'already associated'):
            firebase_auth_services.associate_multi_auth_ids_with_user_ids(
                [
                    auth_domain.AuthIdUserIdPair('aid1', 'uid1'),
                    auth_domain.AuthIdUserIdPair('aid2', 'uid2'),
                    auth_domain.AuthIdUserIdPair('aid3', 'uid3'),
                ]
            )

    def test_associate_multi_with_auth_id_collision_raises(self) -> None:
        firebase_auth_services.associate_auth_id_with_user_id(
            auth_domain.AuthIdUserIdPair('aid1', 'uid1')
        )
        # Erase the user_id collision, but leave the auth_id collision.
        auth_models.UserIdByFirebaseAuthIdModel.delete_by_id('aid1')

        with self.assertRaisesRegex(Exception, 'already associated'):
            firebase_auth_services.associate_multi_auth_ids_with_user_ids(
                [
                    auth_domain.AuthIdUserIdPair('aid1', 'uid1'),
                    auth_domain.AuthIdUserIdPair('aid2', 'uid2'),
                    auth_domain.AuthIdUserIdPair('aid3', 'uid3'),
                ]
            )

    def test_associate_with_existing_user_auth_details_preserves_fields(
        self,
    ) -> None:
        auth_models.UserAuthDetailsModel(
            id='uid', parent_user_id='parent-uid'
        ).put()

        firebase_auth_services.associate_auth_id_with_user_id(
            auth_domain.AuthIdUserIdPair('aid', 'uid')
        )

        (user_auth_model,) = auth_models.UserAuthDetailsModel.get_multi(['uid'])
        assert user_auth_model
        self.assertEqual(user_auth_model.firebase_auth_id, 'aid')
        self.assertEqual(user_auth_model.parent_user_id, 'parent-uid')

    def test_associate_multi_with_existing_user_auth_details_preserves_fields(
        self,
    ) -> None:
        auth_models.UserAuthDetailsModel(
            id='uid1', parent_user_id='parent-uid1'
        ).put()
        auth_models.UserAuthDetailsModel(
            id='uid2', parent_user_id='parent-uid2'
        ).put()

        firebase_auth_services.associate_multi_auth_ids_with_user_ids(
            [
                auth_domain.AuthIdUserIdPair('aid1', 'uid1'),
                auth_domain.AuthIdUserIdPair('aid2', 'uid2'),
            ]
        )

        user_auth_models = auth_models.UserAuthDetailsModel.get_multi(
            ['uid1', 'uid2']
        )
        for user_auth_model, auth_id, parent_user_id in zip(
            user_auth_models, ['aid1', 'aid2'], ['parent-uid1', 'parent-uid2']
        ):
            assert user_auth_model
            self.assertEqual(user_auth_model.firebase_auth_id, auth_id)
            self.assertEqual(user_auth_model.parent_user_id, parent_user_id)

    def test_associate_multi_with_deleted_user_auth_details_raises(
        self,
    ) -> None:
        user_auth_model = auth_models.UserAuthDetailsModel(
            id='uid1', firebase_auth_id='aid1'
        )
        user_auth_model.deleted = True
        user_auth_model.put()

        with self.assertRaisesRegex(Exception, 'already associated'):
            firebase_auth_services.associate_multi_auth_ids_with_user_ids(
                [auth_domain.AuthIdUserIdPair('aid2', 'uid1')]
            )

    def test_associate_multi_with_deleted_auth_id_mapping_raises(
        self,
    ) -> None:
        assoc_by_auth_id_model = auth_models.UserIdByFirebaseAuthIdModel(
            id='aid1', user_id='uid1'
        )
        assoc_by_auth_id_model.deleted = True
        assoc_by_auth_id_model.put()

        with self.assertRaisesRegex(Exception, 'already associated'):
            firebase_auth_services.associate_multi_auth_ids_with_user_ids(
                [auth_domain.AuthIdUserIdPair('aid1', 'uid2')]
            )

    def test_associate_with_deleted_user_auth_details_without_auth_id_raises(
        self,
    ) -> None:
        user_auth_model = auth_models.UserAuthDetailsModel(id='uid')
        user_auth_model.deleted = True
        user_auth_model.put()

        with self.assertRaisesRegex(Exception, 'deleted UserAuthDetailsModel'):
            firebase_auth_services.associate_auth_id_with_user_id(
                auth_domain.AuthIdUserIdPair('aid', 'uid')
            )

        stored_model = auth_models.UserAuthDetailsModel.get_multi(
            ['uid'], include_deleted=True
        )[0]
        assert stored_model is not None
        self.assertTrue(stored_model.deleted)
        self.assertIsNone(stored_model.firebase_auth_id)

        # No partial mappings should be saved.
        self.assertIsNone(
            firebase_auth_services.get_user_id_from_auth_id('aid')
        )
        self.assertIsNone(
            firebase_auth_services.get_auth_id_from_user_id('uid')
        )

    def test_associate_multi_with_deleted_user_auth_details_mixed_batch_raises(
        self,
    ) -> None:
        user_auth_model = auth_models.UserAuthDetailsModel(id='uid1')
        user_auth_model.deleted = True
        user_auth_model.put()

        with self.assertRaisesRegex(Exception, 'deleted UserAuthDetailsModel'):
            firebase_auth_services.associate_multi_auth_ids_with_user_ids(
                [
                    auth_domain.AuthIdUserIdPair('aid1', 'uid1'),
                    auth_domain.AuthIdUserIdPair('aid2', 'uid2'),
                ]
            )

        stored_model = auth_models.UserAuthDetailsModel.get_multi(
            ['uid1'], include_deleted=True
        )[0]
        assert stored_model is not None
        self.assertTrue(stored_model.deleted)
        self.assertIsNone(stored_model.firebase_auth_id)

        # No partial mappings should be saved for either pair.
        self.assertIsNone(
            firebase_auth_services.get_user_id_from_auth_id('aid1')
        )
        self.assertIsNone(
            firebase_auth_services.get_user_id_from_auth_id('aid2')
        )
        self.assertIsNone(
            firebase_auth_services.get_auth_id_from_user_id('uid1')
        )
        self.assertIsNone(
            firebase_auth_services.get_auth_id_from_user_id('uid2')
        )

    def test_present_association_is_not_considered_to_be_deleted(self) -> None:
        self.firebase_sdk_stub.create_user('aid')
        firebase_auth_services.associate_auth_id_with_user_id(
            auth_domain.AuthIdUserIdPair('aid', 'uid')
        )

        self.assertFalse(
            firebase_auth_services.verify_external_auth_associations_are_deleted(
                'uid'
            )
        )

    def test_missing_association_is_considered_to_be_deleted(self) -> None:
        self.assertTrue(
            firebase_auth_services.verify_external_auth_associations_are_deleted(
                'does_not_exist'
            )
        )

    def test_delete_association_when_it_is_present(self) -> None:
        self.firebase_sdk_stub.create_user('aid')
        firebase_auth_services.associate_auth_id_with_user_id(
            auth_domain.AuthIdUserIdPair('aid', 'uid')
        )
        self.assertFalse(
            firebase_auth_services.verify_external_auth_associations_are_deleted(
                'uid'
            )
        )

        firebase_auth_services.delete_external_auth_associations('uid')

        self.assertTrue(
            firebase_auth_services.verify_external_auth_associations_are_deleted(
                'uid'
            )
        )

    def test_delete_association_when_it_is_missing_does_not_raise(self) -> None:
        # Should not raise.
        firebase_auth_services.delete_external_auth_associations(
            'does_not_exist'
        )

    def test_disable_association_marks_user_for_deletion(self) -> None:
        self.firebase_sdk_stub.create_user('aid')
        firebase_auth_services.associate_auth_id_with_user_id(
            auth_domain.AuthIdUserIdPair('aid', 'uid')
        )

        self.assertEqual(
            firebase_auth_services.get_user_id_from_auth_id('aid'), 'uid'
        )
        self.firebase_sdk_stub.assert_is_not_disabled('aid')

        firebase_auth_services.mark_user_for_deletion('uid')

        self.assertIsNone(
            firebase_auth_services.get_user_id_from_auth_id('aid')
        )
        self.assertEqual(
            firebase_auth_services.get_user_id_from_auth_id(
                'aid', include_deleted=True
            ),
            'uid',
        )
        self.firebase_sdk_stub.assert_is_disabled('aid')

    def test_disable_association_warns_when_firebase_fails_to_update_user(
        self,
    ) -> None:
        self.firebase_sdk_stub.create_user('aid')
        firebase_auth_services.associate_auth_id_with_user_id(
            auth_domain.AuthIdUserIdPair('aid', 'uid')
        )
        update_user_swap = self.swap_to_always_raise(
            firebase_auth,
            'update_user',
            error=firebase_exceptions.UnknownError('could not update'),
        )
        log_capturing_context = self.capture_logging()

        self.assertEqual(
            firebase_auth_services.get_user_id_from_auth_id('aid'), 'uid'
        )
        self.firebase_sdk_stub.assert_is_not_disabled('aid')

        with update_user_swap, log_capturing_context as logs:
            firebase_auth_services.mark_user_for_deletion('uid')

        self.assert_matches_regexps(logs, ['could not update'])
        self.assertIsNone(
            firebase_auth_services.get_user_id_from_auth_id('aid')
        )
        self.assertEqual(
            firebase_auth_services.get_user_id_from_auth_id(
                'aid', include_deleted=True
            ),
            'uid',
        )
        self.firebase_sdk_stub.assert_is_not_disabled('aid')

    def test_disable_association_gives_up_when_auth_assocs_do_not_exist(
        self,
    ) -> None:
        with self.capture_logging() as logs:
            firebase_auth_services.mark_user_for_deletion('uid')

        self.assert_matches_regexps(
            logs, [r'\[WIPEOUT\] User with user_id=uid has no Firebase account']
        )


class FirebaseSpecificAssociationTests(FirebaseAuthServicesTestBase):
    USER_ID = 'uid'
    AUTH_ID = 'sub'
    EMAIL = 'user@example.com'

    def setUp(self) -> None:
        super().setUp()
        self.firebase_sdk_stub.create_user(uid=self.AUTH_ID, email=self.EMAIL)
        firebase_auth_services.associate_auth_id_with_user_id(
            auth_domain.AuthIdUserIdPair(self.AUTH_ID, self.USER_ID)
        )

    def test_delete_user_when_firebase_raises_an_error(self) -> None:
        delete_swap = self.swap_to_always_raise(
            firebase_auth,
            'delete_user',
            error=firebase_exceptions.InternalError('could not connect'),
        )

        with delete_swap, self.capture_logging() as logs:
            firebase_auth_services.delete_external_auth_associations(
                self.USER_ID
            )

        self.assertFalse(
            firebase_auth_services.verify_external_auth_associations_are_deleted(
                self.USER_ID
            )
        )
        self.assert_matches_regexps(logs, ['could not connect'])

    def test_delete_user_when_firebase_succeeds(self) -> None:
        with self.capture_logging() as logs:
            firebase_auth_services.delete_external_auth_associations(
                self.USER_ID
            )

        self.assertTrue(
            firebase_auth_services.verify_external_auth_associations_are_deleted(
                self.USER_ID
            )
        )
        self.assertEqual(logs, [])


class DeleteAuthAssociationsTests(FirebaseAuthServicesTestBase):
    EMAIL = 'some@email.com'
    USERNAME = 'username'
    AUTH_ID = 'authid'

    UNKNOWN_ERROR = firebase_exceptions.UnknownError('error')

    def setUp(self) -> None:
        super().setUp()
        self.firebase_sdk_stub.create_user(self.AUTH_ID)
        user_settings = user_services.create_new_user(self.AUTH_ID, self.EMAIL)
        self.user_id = user_settings.user_id
        firebase_auth_services.mark_user_for_deletion(self.user_id)

    def swap_get_users_to_return_non_empty_users_result(
        self,
    ) -> contextlib.AbstractContextManager[None]:
        """Swaps the get_user function so that it always fails."""
        return self.swap_to_always_return(
            firebase_auth,
            'get_users',
            firebase_auth.GetUsersResult(
                [firebase_auth.UserRecord({'localId': 'id'})], []
            ),
        )

    def swap_get_users_to_raise_error(
        self,
    ) -> contextlib.AbstractContextManager[None]:
        """Swaps the get_user function so that it always fails."""
        return self.swap_to_always_raise(
            firebase_auth,
            'get_users',
            firebase_exceptions.FirebaseError(message='error', code='E111'),
        )

    def swap_delete_user_to_always_fail(
        self,
    ) -> contextlib.AbstractContextManager[None]:
        """Swaps the delete_user function so that it always fails."""
        return self.swap_to_always_raise(
            firebase_auth, 'delete_user', error=self.UNKNOWN_ERROR
        )

    def test_delete_external_auth_associations_happy_path(self) -> None:
        firebase_auth_services.delete_external_auth_associations(self.user_id)

        self.firebase_sdk_stub.assert_is_not_user(self.AUTH_ID)
        self.assertTrue(
            firebase_auth_services.verify_external_auth_associations_are_deleted(
                self.user_id
            )
        )

    def test_delete_external_auth_associations_when_user_not_found(
        self,
    ) -> None:
        firebase_auth.delete_user(self.AUTH_ID)

        with self.capture_logging() as logs:
            firebase_auth_services.delete_external_auth_associations(
                self.user_id
            )

        self.assert_matches_regexps(
            logs,
            [
                r'\[WIPEOUT\] Firebase account already deleted',
            ],
        )

    def test_delete_external_auth_associations_when_delete_user_fails(
        self,
    ) -> None:
        with self.swap_delete_user_to_always_fail():
            firebase_auth_services.delete_external_auth_associations(
                self.user_id
            )

        self.firebase_sdk_stub.assert_is_user(self.AUTH_ID)

        self.assertFalse(
            firebase_auth_services.verify_external_auth_associations_are_deleted(
                self.user_id
            )
        )

    def test_delete_external_auth_associations_when_get_users_fails(
        self,
    ) -> None:
        firebase_auth_services.delete_external_auth_associations(self.user_id)

        self.firebase_sdk_stub.assert_is_not_user(self.AUTH_ID)

        with self.swap_get_users_to_return_non_empty_users_result():
            self.assertFalse(
                firebase_auth_services.verify_external_auth_associations_are_deleted(
                    self.user_id
                )
            )

        self.assertTrue(
            firebase_auth_services.verify_external_auth_associations_are_deleted(
                self.user_id
            )
        )

    def test_delete_external_auth_associations_when_get_users_raise_error(
        self,
    ) -> None:
        firebase_auth_services.delete_external_auth_associations(self.user_id)

        self.firebase_sdk_stub.assert_is_not_user(self.AUTH_ID)

        with self.swap_get_users_to_raise_error():
            with self.capture_logging() as logs:
                self.assertFalse(
                    firebase_auth_services.verify_external_auth_associations_are_deleted(
                        self.user_id
                    )
                )
                self.assertEqual(len(logs), 1)
                self.assertEqual(
                    logs[0].split('\n')[0],
                    '[WIPEOUT] Firebase Admin SDK failed! Stack trace:',
                )

        self.assertTrue(
            firebase_auth_services.verify_external_auth_associations_are_deleted(
                self.user_id
            )
        )
