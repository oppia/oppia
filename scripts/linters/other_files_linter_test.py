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

"""Unit tests for app_dev_linter.py."""

from __future__ import annotations

import builtins
import io
import multiprocessing
import os

from core.tests import test_utils
from scripts import concurrent_task_utils

from typing import Dict, Final, List, Tuple

from . import other_files_linter, run_lint_checks

NAME_SPACE: Final = multiprocessing.Manager().Namespace()
NAME_SPACE.files = run_lint_checks.FileCache()
FILE_CACHE: Final = NAME_SPACE.files

LINTER_TESTS_DIR: Final = os.path.join(
    os.getcwd(), 'scripts', 'linters', 'test_files'
)
CORE_TEMPLATES_DIR: Final = os.path.join(os.getcwd(), 'core', 'templates')


class CustomLintChecksManagerTests(test_utils.LinterTestBase):
    """Tests for CustomLintChecksManager."""

    def setUp(self) -> None:
        super().setUp()
        self.verbose_mode_enabled = False
        self.package_file = io.StringIO(
            '{"dependencies":{"nerdamer":"^0.6","skulpt-dist":"0.2",'
            '"guppy-dev":"git+https://github.com/oppia/guppy#f509e",'
            '"midi": "git+https://github.com/oppia/miDI.js#c26eb"}}'
        )

        self.files_in_typings_dir = [
            'guppy-defs-f509e.d.ts',
            'skulpt-defs-0.2.d.ts',
            'midi-defs-c26eb.d.ts',
            'nerdamer-defs-0.6.d.ts',
        ]

        def mock_open(
            path: str,
            _: List[str],
            encoding: str = 'utf-8',  # pylint: disable=unused-argument
        ) -> io.StringIO:
            if path == other_files_linter.PACKAGE_JSON_FILE_PATH:
                return self.package_file
            raise ValueError('Unexpected file path: %s' % path)

        def mock_listdir(unused_path: str) -> List[str]:
            return self.files_in_typings_dir

        self.open_swap = self.swap(builtins, 'open', mock_open)
        self.listdir_swap = self.swap(os, 'listdir', mock_listdir)

    def test_check_valid_pattern_in_app_dev_yaml(self) -> None:
        def mock_readlines(
            unused_self: str, unused_filepath: str
        ) -> Tuple[str, ...]:
            return (
                '# Just a comment',
                '# Third party files:',
                '- third_party/static/bootstrap-5.3.3/',
            )

        readlines_swap = self.swap(
            run_lint_checks.FileCache, 'readlines', mock_readlines
        )
        with readlines_swap:
            error_messages = other_files_linter.CustomLintChecksManager(
                FILE_CACHE
            ).check_skip_files_in_app_dev_yaml()
            expected_error_messages = ['SUCCESS  App dev file check passed']
            self.assertEqual(
                error_messages.get_report(), expected_error_messages
            )
            self.assertEqual('App dev file', error_messages.name)
            self.assertFalse(error_messages.failed)

    def test_check_skip_files_in_app_dev_yaml_without_section(self) -> None:
        """Passes when no '# Third party files:' section exists."""

        def mock_readlines(
            unused_self: str, unused_filepath: str
        ) -> Tuple[str, ...]:
            return (
                '# Some unrelated config',
                '',
                'random_setting: true',
            )

        readlines_swap = self.swap(
            run_lint_checks.FileCache, 'readlines', mock_readlines
        )

        with readlines_swap:
            error_messages = other_files_linter.CustomLintChecksManager(
                FILE_CACHE
            ).check_skip_files_in_app_dev_yaml()

            expected = ['SUCCESS  App dev file check passed']
            self.assertEqual(error_messages.get_report(), expected)
            self.assertFalse(error_messages.failed)

    def test_check_skip_files_in_app_dev_yaml_ignores_non_entries(self) -> None:
        """Tests that blank lines, comments and non '- ' lines are ignored."""

        def mock_readlines(
            unused_self: str, unused_filepath: str
        ) -> Tuple[str, ...]:
            return (
                '# Third party files:',
                '',
                # Blank line should be ignored.
                '# Some explanation',
                # Comment should be ignored.
                'random_text',
                # Not a '- ' entry, should be ignored.
                '- third_party/static/bootstrap-5.3.3/',
                # Valid entry.
            )

        readlines_swap = self.swap(
            run_lint_checks.FileCache, 'readlines', mock_readlines
        )

        with readlines_swap:
            error_messages = other_files_linter.CustomLintChecksManager(
                FILE_CACHE
            ).check_skip_files_in_app_dev_yaml()

            expected_error_messages = ['SUCCESS  App dev file check passed']
            self.assertEqual(
                error_messages.get_report(), expected_error_messages
            )
            self.assertEqual('App dev file', error_messages.name)
            self.assertFalse(error_messages.failed)

    def test_check_skip_files_in_app_dev_yaml_with_no_entries(self) -> None:
        """Tests that file passes when no skip entries are present."""

        def mock_readlines(
            unused_self: str, unused_filepath: str
        ) -> Tuple[str, ...]:
            return (
                '# Third party files:',
                '# Only comments present',
                '',
                'some_random_text',
            )

        readlines_swap = self.swap(
            run_lint_checks.FileCache, 'readlines', mock_readlines
        )

        with readlines_swap:
            error_messages = other_files_linter.CustomLintChecksManager(
                FILE_CACHE
            ).check_skip_files_in_app_dev_yaml()

            expected_error_messages = ['SUCCESS  App dev file check passed']
            self.assertEqual(
                error_messages.get_report(), expected_error_messages
            )
            self.assertEqual('App dev file', error_messages.name)
            self.assertFalse(error_messages.failed)

    def test_check_invalid_pattern_in_app_dev_yaml(self) -> None:
        def mock_readlines(
            unused_self: str, unused_filepath: str
        ) -> Tuple[str, ...]:
            return (
                '# Third party files:',
                '- third_party/static/bootstrap-5.3/',
            )

        readlines_swap = self.swap(
            run_lint_checks.FileCache, 'readlines', mock_readlines
        )
        with readlines_swap:
            error_messages = other_files_linter.CustomLintChecksManager(
                FILE_CACHE
            ).check_skip_files_in_app_dev_yaml()
        self.assertEqual(len(error_messages.get_report()), 2)
        self.assertTrue(
            'Pattern on line 2 doesn\'t match any file or directory'
            in error_messages.get_report()[0]
        )
        self.assertEqual('App dev file', error_messages.name)
        self.assertTrue(error_messages.failed)

    def test_check_multiple_invalid_patterns_in_app_dev_yaml(self) -> None:
        def mock_readlines(
            unused_self: str, unused_filepath: str
        ) -> Tuple[str, ...]:
            return (
                '# Third party files:',
                '- third_party/static/bootstrap-5.3/',
                '- third_party/static/jquery-3/',
            )

        readlines_swap = self.swap(
            run_lint_checks.FileCache, 'readlines', mock_readlines
        )

        with readlines_swap:
            error_messages = other_files_linter.CustomLintChecksManager(
                FILE_CACHE
            ).check_skip_files_in_app_dev_yaml()

        self.assertEqual(len(error_messages.get_report()), 3)
        self.assertTrue(
            'Pattern on line 2 doesn\'t match any file or directory'
            in error_messages.get_report()[0]
        )
        self.assertTrue(
            'Pattern on line 3 doesn\'t match any file or directory'
            in error_messages.get_report()[1]
        )
        self.assertTrue(error_messages.failed)

    def test_check_third_party_libs_type_defs(self) -> None:
        expected_error_messages = [
            'SUCCESS  Third party type defs check passed'
        ]
        with self.open_swap, self.listdir_swap:
            error_messages = other_files_linter.CustomLintChecksManager(
                FILE_CACHE
            ).check_third_party_libs_type_defs()
            self.assertEqual(
                error_messages.get_report(), expected_error_messages
            )
        self.assertEqual('Third party type defs', error_messages.name)
        self.assertFalse(error_messages.failed)

    def test_check_third_party_libs_type_defs_verbose(self) -> None:
        self.verbose_mode_enabled = True
        expected_error_messages = [
            'SUCCESS  Third party type defs check passed'
        ]
        with self.open_swap, self.listdir_swap:
            error_messages = other_files_linter.CustomLintChecksManager(
                FILE_CACHE
            ).check_third_party_libs_type_defs()
            self.assertEqual(
                error_messages.get_report(), expected_error_messages
            )
            self.assertEqual('Third party type defs', error_messages.name)
            self.assertFalse(error_messages.failed)

    def test_check_third_party_libs_type_defs_multiple(self) -> None:
        self.files_in_typings_dir.append('guppy-defs-0.2.d.ts')
        expected_error_messages = 'FAILED  Third party type defs check failed'
        with self.open_swap, self.listdir_swap, self.print_swap:
            error_messages = other_files_linter.CustomLintChecksManager(
                FILE_CACHE
            ).check_third_party_libs_type_defs()
            self.assertEqual(
                error_messages.get_report()[1], expected_error_messages
            )
            self.assert_same_list_elements(
                [
                    'There are multiple type definitions for Guppy in the '
                    'typings dir.'
                ],
                error_messages.get_report(),
            )
            self.assertEqual('Third party type defs', error_messages.name)
            self.assertTrue(error_messages.failed)

    def test_check_third_party_libs_type_defs_no_type_defs(self) -> None:
        self.files_in_typings_dir = [
            'skulpt-defs-0.2.d.ts',
            'math-expressions-defs-0.3.d.ts',
            'midi-defs-c26eb.d.ts',
            'nerdamer-defs-0.6.d.ts',
        ]
        expected_error_messages = 'FAILED  Third party type defs check failed'
        with self.open_swap, self.listdir_swap:
            error_messages = other_files_linter.CustomLintChecksManager(
                FILE_CACHE
            ).check_third_party_libs_type_defs()
            self.assertEqual(
                error_messages.get_report()[1], expected_error_messages
            )
            self.assert_same_list_elements(
                [
                    'There are no type definitions for Guppy in the '
                    'typings dir.'
                ],
                error_messages.get_report(),
            )
            self.assertEqual('Third party type defs', error_messages.name)
            self.assertTrue(error_messages.failed)

    def test_check_third_party_libs_type_defs_wrong_version(self) -> None:
        self.files_in_typings_dir = [
            'guppy-defs-0.2.d.ts',
            'skulpt-defs-0.2.d.ts',
            'math-expressions-defs-0.3.d.ts',
            'midi-defs-c26eb.d.ts',
            'nerdamer-defs-0.6.d.ts',
        ]
        expected_error_messages = 'FAILED  Third party type defs check failed'
        with self.open_swap, self.listdir_swap, self.print_swap:
            error_messages = other_files_linter.CustomLintChecksManager(
                FILE_CACHE
            ).check_third_party_libs_type_defs()
            self.assertEqual(
                error_messages.get_report()[1], expected_error_messages
            )
            self.assert_same_list_elements(
                [
                    'Type definitions for Guppy are not up to date. The '
                    'current version of Guppy is f509e and the type definitions '
                    'are for version 0.2. Please refer typings/README.md '
                    'for more details.'
                ],
                error_messages.get_report(),
            )
            self.assertEqual('Third party type defs', error_messages.name)
            self.assertTrue(error_messages.failed)

    def test_check_github_workflows_have_name_checks(self) -> None:
        def mock_listdir(unused_path: str) -> List[str]:
            return ['pass.yml', 'fail.yml', 'README']

        def mock_read(path: str) -> str:
            if path.endswith('pass.yml'):
                return '\n'.join(
                    [
                        'name: Passing workflow file',
                        'on:',
                        '  push:',
                        '    branches:',
                        '      - develop',
                        '',
                        'jobs:',
                        '  run:',
                        '    steps:',
                        '      - name: Print',
                        '        run: echo "oppia"',
                    ]
                )
            elif path.endswith('fail.yml'):
                return '\n'.join(
                    [
                        'name: Failing workflow file',
                        'on:',
                        '  push:',
                        '    branches:',
                        '      - develop',
                        '',
                        'jobs:',
                        '  run:',
                        '    steps:',
                        '      - run: echo "oppia"',
                    ]
                )
            raise AssertionError(
                'mock_read called with unexpected path %s' % path
            )

        listdir_swap = self.swap_with_checks(
            os,
            'listdir',
            mock_listdir,
            expected_args=[(other_files_linter.WORKFLOWS_DIR,)],
        )
        read_swap = self.swap(FILE_CACHE, 'read', mock_read)

        expected = [
            '%s --> Job run has an unnamed step'
            % os.path.join(other_files_linter.WORKFLOWS_DIR, 'fail.yml'),
            'FAILED  Github workflow steps have a name check failed',
        ]

        with listdir_swap, read_swap:
            task_results = other_files_linter.CustomLintChecksManager(
                FILE_CACHE
            ).check_github_workflows_have_name()
            self.assertEqual(task_results.get_report(), expected)

    def test_check_duplicate_method_names_in_user_utilities_no_duplicates(
        self,
    ) -> None:
        def mock_listdir(unused_path: str) -> List[str]:
            return ['exploration-editor.ts', 'logged-in-user.ts']

        def mock_read(path: str) -> str:
            if path.endswith('exploration-editor.ts'):
                return '\n'.join(
                    [
                        'export class ExplorationEditor extends BaseUser {',
                        '  async addHint(): Promise<void> {}',
                        '}',
                    ]
                )
            elif path.endswith('logged-in-user.ts'):
                return '\n'.join(
                    [
                        'export class LoggedInUser extends BaseUser {',
                        '  async expectToBeOnPage(): Promise<void> {}',
                        '}',
                    ]
                )
            raise AssertionError(
                'mock_read called with unexpected path %s' % path
            )

        listdir_swap = self.swap_with_checks(
            os,
            'listdir',
            mock_listdir,
            expected_args=[(other_files_linter.PLAYWRIGHT_USER_UTILITIES_DIR,)],
        )
        read_swap = self.swap(FILE_CACHE, 'read', mock_read)

        expected = [
            'SUCCESS  Duplicate method names in user utilities check passed'
        ]

        with listdir_swap, read_swap:
            task_results = other_files_linter.CustomLintChecksManager(
                FILE_CACHE
            ).check_duplicate_method_names_in_user_utilities()
            self.assertEqual(task_results.get_report(), expected)
        self.assertFalse(task_results.failed)

    def test_check_duplicate_method_names_in_user_utilities_with_duplicates(
        self,
    ) -> None:
        def mock_listdir(unused_path: str) -> List[str]:
            return ['exploration-editor.ts', 'logged-out-user.ts']

        def mock_read(path: str) -> str:
            if path.endswith('exploration-editor.ts'):
                return '\n'.join(
                    [
                        'export class ExplorationEditor extends BaseUser {',
                        '  async continueToNextCard(): Promise<void> {}',
                        '}',
                    ]
                )
            elif path.endswith('logged-out-user.ts'):
                return '\n'.join(
                    [
                        'export class LoggedOutUser extends BaseUser {',
                        '  async continueToNextCard(): Promise<void> {}',
                        '}',
                    ]
                )
            raise AssertionError(
                'mock_read called with unexpected path %s' % path
            )

        listdir_swap = self.swap_with_checks(
            os,
            'listdir',
            mock_listdir,
            expected_args=[(other_files_linter.PLAYWRIGHT_USER_UTILITIES_DIR,)],
        )
        read_swap = self.swap(FILE_CACHE, 'read', mock_read)

        expected = [
            'Method "continueToNextCard" is defined in multiple user '
            'utility files: exploration-editor.ts, logged-out-user.ts. '
            'Rename to disambiguate, following the convention '
            '{action}In{PageContext}Page.',
            'FAILED  Duplicate method names in user utilities check failed',
        ]

        with listdir_swap, read_swap:
            task_results = other_files_linter.CustomLintChecksManager(
                FILE_CACHE
            ).check_duplicate_method_names_in_user_utilities()
            self.assertEqual(task_results.get_report(), expected)
        self.assertTrue(task_results.failed)

    def test_check_duplicate_method_names_in_user_utilities_ignores_non_ts(
        self,
    ) -> None:
        """Non-.ts files in the directory (e.g. the duplicate-functions
        report itself) must not be scanned for method names.
        """

        def mock_listdir(unused_path: str) -> List[str]:
            return ['exploration-editor.ts', 'duplicate-functions.md']

        def mock_read(path: str) -> str:
            if path.endswith('exploration-editor.ts'):
                return '\n'.join(
                    [
                        'export class ExplorationEditor extends BaseUser {',
                        '  async addHint(): Promise<void> {}',
                        '}',
                    ]
                )
            raise AssertionError(
                'mock_read called with unexpected path %s' % path
            )

        listdir_swap = self.swap_with_checks(
            os,
            'listdir',
            mock_listdir,
            expected_args=[(other_files_linter.PLAYWRIGHT_USER_UTILITIES_DIR,)],
        )
        read_swap = self.swap(FILE_CACHE, 'read', mock_read)

        expected = [
            'SUCCESS  Duplicate method names in user utilities check passed'
        ]

        with listdir_swap, read_swap:
            task_results = other_files_linter.CustomLintChecksManager(
                FILE_CACHE
            ).check_duplicate_method_names_in_user_utilities()
            self.assertEqual(task_results.get_report(), expected)
        self.assertFalse(task_results.failed)

    def test_check_duplicate_method_names_flags_private_methods_too(
        self,
    ) -> None:
        """Edge case: two different classes with a same-named private
        method should still be flagged, since the check is name-based
        across files rather than access-modifier-aware.
        """

        def mock_listdir(unused_path: str) -> List[str]:
            return ['curriculum-admin.ts', 'topic-manager.ts']

        def mock_read(path: str) -> str:
            if path.endswith('curriculum-admin.ts'):
                return '\n'.join(
                    [
                        'export class CurriculumAdmin extends BaseUser {',
                        '  private async waitForSave(): Promise<void> {}',
                        '}',
                    ]
                )
            elif path.endswith('topic-manager.ts'):
                return '\n'.join(
                    [
                        'export class TopicManager extends BaseUser {',
                        '  private async waitForSave(): Promise<void> {}',
                        '}',
                    ]
                )
            raise AssertionError(
                'mock_read called with unexpected path %s' % path
            )

        listdir_swap = self.swap_with_checks(
            os,
            'listdir',
            mock_listdir,
            expected_args=[(other_files_linter.PLAYWRIGHT_USER_UTILITIES_DIR,)],
        )
        read_swap = self.swap(FILE_CACHE, 'read', mock_read)

        with listdir_swap, read_swap:
            task_results = other_files_linter.CustomLintChecksManager(
                FILE_CACHE
            ).check_duplicate_method_names_in_user_utilities()
        self.assertTrue(task_results.failed)
        self.assertTrue(
            any(
                'waitForSave' in message
                for message in task_results.get_report()
            )
        )

    def test_check_lighthouse_page_coverage_all_covered(self) -> None:
        """All routes have a Lighthouse page whose URL audits them."""

        def mock_read(path: str) -> str:
            if path == other_files_linter.APP_ROUTING_MODULE_FILEPATH:
                return '\n'.join(
                    [
                        'const routes: Route[] = [',
                        '  {',
                        '    path: AppConstants.PAGES_REGISTERED_WITH_FRONTEND'
                        '.SPLASH.ROUTE,',
                        '    loadChildren: () =>',
                        '      import(\'pages/splash-page/splash-page.module\')',
                        '  },',
                        '  {',
                        '    path: AppConstants.PAGES_REGISTERED_WITH_FRONTEND'
                        '.ANDROID.ROUTE,',
                        '    loadChildren: () =>',
                        '      import(\'pages/android-page/android-page.module\')',
                        '  },',
                        '];',
                    ]
                )
            if path == other_files_linter.LIGHTHOUSE_PAGES_JSON_FILEPATH:
                return (
                    '{'
                    '  "splash": {'
                    # A URL with no path segment still resolves to root.
                    '    "url": "http://localhost:8181",'
                    '    "page_module": '
                    '"core/templates/pages/splash-page/splash-page.module.ts"'
                    '  },'
                    '  "android": {'
                    '    "url": "http://localhost:8181/android",'
                    '    "page_module": '
                    '"core/templates/pages/android-page/android-page.module.ts"'
                    '  }'
                    '}'
                )
            if path == other_files_linter.ASSETS_CONSTANTS_FILEPATH:
                return (
                    '{'
                    '  "PAGES_REGISTERED_WITH_FRONTEND": {'
                    '    "SPLASH": {"ROUTE": ""},'
                    '    "ANDROID": {"ROUTE": "android"}'
                    '  }'
                    '}'
                )
            raise AssertionError('Unexpected file path: %s' % path)

        read_swap = self.swap(FILE_CACHE, 'read', mock_read)
        with read_swap:
            result = other_files_linter.CustomLintChecksManager(
                FILE_CACHE
            ).check_lighthouse_page_coverage()
        self.assertEqual('Lighthouse page coverage', result.name)
        self.assertFalse(result.failed)

    def test_check_lighthouse_page_coverage_new_route_fails(self) -> None:
        """A route without a matching Lighthouse page URL fails the check."""

        def mock_read(path: str) -> str:
            if path == other_files_linter.APP_ROUTING_MODULE_FILEPATH:
                return '\n'.join(
                    [
                        'const routes: Route[] = [',
                        '  {',
                        '    path: AppConstants.PAGES_REGISTERED_WITH_FRONTEND'
                        '.SPLASH.ROUTE,',
                        '    loadChildren: () =>',
                        '      import(\'pages/splash-page/splash-page.module\')',
                        '  },',
                        '  {',
                        '    path: AppConstants.PAGES_REGISTERED_WITH_FRONTEND'
                        '.NEW_PAGE.ROUTE,',
                        '    loadChildren: () =>',
                        '      import(\'pages/new-page/new-page.module\')',
                        '  },',
                        '];',
                    ]
                )
            if path == other_files_linter.LIGHTHOUSE_PAGES_JSON_FILEPATH:
                return (
                    '{'
                    '  "splash": {'
                    '    "url": "http://localhost:8181/",'
                    '    "page_module": '
                    '"core/templates/pages/splash-page/splash-page.module.ts"'
                    '  }'
                    '}'
                )
            if path == other_files_linter.ASSETS_CONSTANTS_FILEPATH:
                return (
                    '{'
                    '  "PAGES_REGISTERED_WITH_FRONTEND": {'
                    '    "SPLASH": {"ROUTE": ""},'
                    '    "NEW_PAGE": {"ROUTE": "new-page"}'
                    '  }'
                    '}'
                )
            raise AssertionError('Unexpected file path: %s' % path)

        read_swap = self.swap(FILE_CACHE, 'read', mock_read)
        with read_swap:
            result = other_files_linter.CustomLintChecksManager(
                FILE_CACHE
            ).check_lighthouse_page_coverage()
        self.assertTrue(result.failed)
        self.assertTrue(
            any('NEW_PAGE' in msg for msg in result.trimmed_messages)
        )
        self.assertFalse(
            any('SPLASH' in msg for msg in result.trimmed_messages)
        )

    def test_check_lighthouse_page_coverage_with_lh_entry(self) -> None:
        """A route with a matching Lighthouse page URL passes, and non-route
        objects in the routing module are ignored.
        """

        def mock_read(path: str) -> str:
            if path == other_files_linter.APP_ROUTING_MODULE_FILEPATH:
                return '\n'.join(
                    [
                        'const notARoute = {foo: \'bar\'};',
                        'const routes: Route[] = [',
                        '  {',
                        '    path: AppConstants.PAGES_REGISTERED_WITH_FRONTEND'
                        '.ABOUT.ROUTE,',
                        '    loadChildren: () =>',
                        '      import(\'pages/about-page/about-page.module\')',
                        '  },',
                        '];',
                    ]
                )
            if path == other_files_linter.LIGHTHOUSE_PAGES_JSON_FILEPATH:
                return (
                    '{'
                    '  "about": {'
                    '    "url": "http://localhost:8181/about",'
                    '    "page_module": '
                    '"core/templates/pages/about-page/about-page.module.ts"'
                    '  }'
                    '}'
                )
            if path == other_files_linter.ASSETS_CONSTANTS_FILEPATH:
                return (
                    '{'
                    '  "PAGES_REGISTERED_WITH_FRONTEND": {'
                    '    "ABOUT": {"ROUTE": "about"}'
                    '  }'
                    '}'
                )
            raise AssertionError('Unexpected file path: %s' % path)

        read_swap = self.swap(FILE_CACHE, 'read', mock_read)
        with read_swap:
            result = other_files_linter.CustomLintChecksManager(
                FILE_CACHE
            ).check_lighthouse_page_coverage()
        self.assertFalse(result.failed)

    def test_check_lighthouse_page_coverage_multiline_key(self) -> None:
        """Routes with multi-line PAGES_REGISTERED_WITH_FRONTEND keys
        are handled correctly.
        """

        def mock_read(path: str) -> str:
            if path == other_files_linter.APP_ROUTING_MODULE_FILEPATH:
                return '\n'.join(
                    [
                        'const routes: Route[] = [',
                        '  {',
                        '    path: AppConstants.PAGES_REGISTERED_WITH_FRONTEND',
                        '      .ADMIN.ROUTE,',
                        '    loadChildren: () =>',
                        '      import(\'pages/admin-page/admin-page.module\')',
                        '  },',
                        '];',
                    ]
                )
            if path == other_files_linter.LIGHTHOUSE_PAGES_JSON_FILEPATH:
                return (
                    '{'
                    '  "admin": {'
                    '    "url": "http://localhost:8181/admin",'
                    '    "page_module": '
                    '"core/templates/pages/admin-page/admin-page.module.ts"'
                    '  }'
                    '}'
                )
            if path == other_files_linter.ASSETS_CONSTANTS_FILEPATH:
                return (
                    '{'
                    '  "PAGES_REGISTERED_WITH_FRONTEND": {'
                    '    "ADMIN": {"ROUTE": "admin"}'
                    '  }'
                    '}'
                )
            raise AssertionError('Unexpected file path: %s' % path)

        read_swap = self.swap(FILE_CACHE, 'read', mock_read)
        with read_swap:
            result = other_files_linter.CustomLintChecksManager(
                FILE_CACHE
            ).check_lighthouse_page_coverage()
        self.assertEqual('Lighthouse page coverage', result.name)
        self.assertFalse(result.failed)

    def test_check_lighthouse_page_coverage_nested_route_object(self) -> None:
        """A route with a nested object literal keeps its key and lazy
        import together so coverage is still recognized.
        """

        def mock_read(path: str) -> str:
            if path == other_files_linter.APP_ROUTING_MODULE_FILEPATH:
                return '\n'.join(
                    [
                        'const routes: Route[] = [',
                        '  {',
                        '    path: AppConstants.PAGES_REGISTERED_WITH_FRONTEND'
                        '.ABOUT.ROUTE,',
                        '    data: {title: \'About\', meta: {desc: \'x\'}},',
                        '    loadChildren: () =>',
                        '      import(\'pages/about-page/about-page.module\')',
                        '  },',
                        '];',
                    ]
                )
            if path == other_files_linter.LIGHTHOUSE_PAGES_JSON_FILEPATH:
                return (
                    '{'
                    '  "about": {'
                    '    "url": "http://localhost:8181/about",'
                    '    "page_module": '
                    '"core/templates/pages/about-page/about-page.module.ts"'
                    '  }'
                    '}'
                )
            if path == other_files_linter.ASSETS_CONSTANTS_FILEPATH:
                return (
                    '{'
                    '  "PAGES_REGISTERED_WITH_FRONTEND": {'
                    '    "ABOUT": {"ROUTE": "about"}'
                    '  }'
                    '}'
                )
            raise AssertionError('Unexpected file path: %s' % path)

        read_swap = self.swap(FILE_CACHE, 'read', mock_read)
        with read_swap:
            result = other_files_linter.CustomLintChecksManager(
                FILE_CACHE
            ).check_lighthouse_page_coverage()
        self.assertEqual('Lighthouse page coverage', result.name)
        self.assertFalse(result.failed)

    def test_check_lighthouse_page_coverage_skips_routes_without_standalone_page(
        self,
    ) -> None:
        """Routes listed in ROUTES_WITH_NO_STANDALONE_PAGE are skipped."""

        def mock_read(path: str) -> str:
            if path == other_files_linter.APP_ROUTING_MODULE_FILEPATH:
                return '\n'.join(
                    [
                        'const routes: Route[] = [',
                        '  {',
                        '    path: AppConstants.PAGES_REGISTERED_WITH_FRONTEND'
                        '.LOGIN.ROUTE,',
                        '    loadChildren: () =>',
                        '      import(\'pages/login-page/login-page.module\')',
                        '  },',
                        '];',
                    ]
                )
            if path == other_files_linter.LIGHTHOUSE_PAGES_JSON_FILEPATH:
                return '{}'
            if path == other_files_linter.ASSETS_CONSTANTS_FILEPATH:
                return (
                    '{'
                    '  "ROUTES_WITH_NO_STANDALONE_PAGE": ["LOGIN", "LOGOUT"],'
                    '  "PAGES_REGISTERED_WITH_FRONTEND": {'
                    '    "LOGIN": {"ROUTE": "login"}'
                    '  }'
                    '}'
                )
            raise AssertionError('Unexpected file path: %s' % path)

        read_swap = self.swap(FILE_CACHE, 'read', mock_read)
        with read_swap:
            result = other_files_linter.CustomLintChecksManager(
                FILE_CACHE
            ).check_lighthouse_page_coverage()
        self.assertEqual('Lighthouse page coverage', result.name)
        self.assertFalse(result.failed)

    def test_check_lighthouse_page_coverage_shared_module_fails(self) -> None:
        """A route that only shares a module with an audited route is still
        reported as uncovered, because coverage is matched on the URL.
        """

        def mock_read(path: str) -> str:
            if path == other_files_linter.APP_ROUTING_MODULE_FILEPATH:
                return '\n'.join(
                    [
                        'const routes: Route[] = [',
                        '  {',
                        '    path: AppConstants.PAGES_REGISTERED_WITH_FRONTEND'
                        '.EXPLORATION_PLAYER.ROUTE,',
                        '    loadChildren: () =>',
                        '      import(\'pages/exploration-player-page/'
                        'current-lesson-player/exploration-player-page.module\')',
                        '  },',
                        '  {',
                        '    path: AppConstants.PAGES_REGISTERED_WITH_FRONTEND'
                        '.EXPLORATION_PLAYER_EMBED.ROUTE,',
                        '    loadChildren: () =>',
                        '      import(\'pages/exploration-player-page/'
                        'current-lesson-player/exploration-player-page.module\')',
                        '  },',
                        '];',
                    ]
                )
            if path == other_files_linter.LIGHTHOUSE_PAGES_JSON_FILEPATH:
                return (
                    '{'
                    '  "exploration-player": {'
                    '    "url": '
                    '"http://localhost:8181/explore/{{exploration_id}}",'
                    '    "page_module": '
                    '"core/templates/pages/exploration-player-page/'
                    'current-lesson-player/exploration-player-page.module.ts"'
                    '  },'
                    '  "lesson-player-embed": {'
                    '    "url": '
                    '"http://localhost:8181/embed/lesson/{{exploration_id}}",'
                    '    "page_module": '
                    '"core/templates/pages/exploration-player-page/'
                    'current-lesson-player/exploration-player-page.module.ts"'
                    '  }'
                    '}'
                )
            if path == other_files_linter.ASSETS_CONSTANTS_FILEPATH:
                return (
                    '{'
                    '  "PAGES_REGISTERED_WITH_FRONTEND": {'
                    '    "EXPLORATION_PLAYER": '
                    '{"ROUTE": "explore/:exploration_id"},'
                    '    "EXPLORATION_PLAYER_EMBED": '
                    '{"ROUTE": "embed/exploration/:exploration_id"}'
                    '  }'
                    '}'
                )
            raise AssertionError('Unexpected file path: %s' % path)

        read_swap = self.swap(FILE_CACHE, 'read', mock_read)
        with read_swap:
            result = other_files_linter.CustomLintChecksManager(
                FILE_CACHE
            ).check_lighthouse_page_coverage()
        self.assertTrue(result.failed)
        self.assertTrue(
            any(
                'EXPLORATION_PLAYER_EMBED' in msg
                for msg in result.trimmed_messages
            )
        )
        self.assertFalse(
            any(
                '\n  EXPLORATION_PLAYER\n' in msg
                for msg in result.trimmed_messages
            )
        )

    def test_check_lighthouse_page_coverage_route_param_matches_value(
        self,
    ) -> None:
        """A router parameter matches the concrete sample value in the URL."""

        def mock_read(path: str) -> str:
            if path == other_files_linter.APP_ROUTING_MODULE_FILEPATH:
                return '\n'.join(
                    [
                        'const routes: Route[] = [',
                        '  {',
                        '    path: AppConstants.PAGES_REGISTERED_WITH_FRONTEND'
                        '.COLLECTION_PLAYER.ROUTE,',
                        '    loadChildren: () =>',
                        '      import(\'pages/collection-player-page/'
                        'collection-player-page.module\')',
                        '  },',
                        '];',
                    ]
                )
            if path == other_files_linter.LIGHTHOUSE_PAGES_JSON_FILEPATH:
                return (
                    '{'
                    '  "collection-player": {'
                    '    "url": "http://localhost:8181/collection/0",'
                    '    "page_module": '
                    '"core/templates/pages/collection-player-page/'
                    'collection-player-page.module.ts"'
                    '  }'
                    '}'
                )
            if path == other_files_linter.ASSETS_CONSTANTS_FILEPATH:
                return (
                    '{'
                    '  "PAGES_REGISTERED_WITH_FRONTEND": {'
                    '    "COLLECTION_PLAYER": '
                    '{"ROUTE": "collection/:collection_id"}'
                    '  }'
                    '}'
                )
            raise AssertionError('Unexpected file path: %s' % path)

        read_swap = self.swap(FILE_CACHE, 'read', mock_read)
        with read_swap:
            result = other_files_linter.CustomLintChecksManager(
                FILE_CACHE
            ).check_lighthouse_page_coverage()
        self.assertFalse(result.failed)

    def test_check_lighthouse_page_coverage_child_route_prefix(self) -> None:
        """A route is covered when a page URL extends it with child-route
        segments, such as the topic-viewer's /story path.
        """

        def mock_read(path: str) -> str:
            if path == other_files_linter.APP_ROUTING_MODULE_FILEPATH:
                return '\n'.join(
                    [
                        'const routes: Route[] = [',
                        '  {',
                        '    path: AppConstants.PAGES_REGISTERED_WITH_FRONTEND'
                        '.TOPIC_VIEWER.ROUTE,',
                        '    loadChildren: () =>',
                        '      import(\'pages/topic-viewer-page/'
                        'topic-viewer-page.module\')',
                        '  },',
                        '];',
                    ]
                )
            if path == other_files_linter.LIGHTHOUSE_PAGES_JSON_FILEPATH:
                return (
                    '{'
                    '  "topic-viewer": {'
                    '    "url": '
                    '"http://localhost:8181/learn/staging/dummy-topic-one/story",'
                    '    "page_module": '
                    '"core/templates/pages/topic-viewer-page/'
                    'topic-viewer-page.module.ts"'
                    '  }'
                    '}'
                )
            if path == other_files_linter.ASSETS_CONSTANTS_FILEPATH:
                return (
                    '{'
                    '  "PAGES_REGISTERED_WITH_FRONTEND": {'
                    '    "TOPIC_VIEWER": {"ROUTE": '
                    '"learn/:classroom_url_fragment/:topic_url_fragment"}'
                    '  }'
                    '}'
                )
            raise AssertionError('Unexpected file path: %s' % path)

        read_swap = self.swap(FILE_CACHE, 'read', mock_read)
        with read_swap:
            result = other_files_linter.CustomLintChecksManager(
                FILE_CACHE
            ).check_lighthouse_page_coverage()
        self.assertFalse(result.failed)

    def test_check_lighthouse_page_coverage_page_placeholder(self) -> None:
        """A Lighthouse placeholder in the page URL matches a literal route
        segment.
        """

        def mock_read(path: str) -> str:
            if path == other_files_linter.APP_ROUTING_MODULE_FILEPATH:
                return '\n'.join(
                    [
                        'const routes: Route[] = [',
                        '  {',
                        '    path: AppConstants.PAGES_REGISTERED_WITH_FRONTEND'
                        '.ABOUT.ROUTE,',
                        '    loadChildren: () =>',
                        '      import(\'pages/about-page/about-page.module\')',
                        '  },',
                        '];',
                    ]
                )
            if path == other_files_linter.LIGHTHOUSE_PAGES_JSON_FILEPATH:
                return (
                    '{'
                    '  "about": {'
                    '    "url": "http://localhost:8181/about/{{some_id}}",'
                    '    "page_module": '
                    '"core/templates/pages/about-page/about-page.module.ts"'
                    '  }'
                    '}'
                )
            if path == other_files_linter.ASSETS_CONSTANTS_FILEPATH:
                return (
                    '{'
                    '  "PAGES_REGISTERED_WITH_FRONTEND": {'
                    '    "ABOUT": {"ROUTE": "about/extra"}'
                    '  }'
                    '}'
                )
            raise AssertionError('Unexpected file path: %s' % path)

        read_swap = self.swap(FILE_CACHE, 'read', mock_read)
        with read_swap:
            result = other_files_linter.CustomLintChecksManager(
                FILE_CACHE
            ).check_lighthouse_page_coverage()
        self.assertFalse(result.failed)

    def test_check_lighthouse_page_coverage_missing_route_path_fails(
        self,
    ) -> None:
        """A route whose path cannot be resolved is reported as uncovered."""

        def mock_read(path: str) -> str:
            if path == other_files_linter.APP_ROUTING_MODULE_FILEPATH:
                return '\n'.join(
                    [
                        'const routes: Route[] = [',
                        '  {',
                        '    path: AppConstants.PAGES_REGISTERED_WITH_FRONTEND'
                        '.ABOUT.ROUTE,',
                        '    loadChildren: () =>',
                        '      import(\'pages/about-page/about-page.module\')',
                        '  },',
                        '];',
                    ]
                )
            if path == other_files_linter.LIGHTHOUSE_PAGES_JSON_FILEPATH:
                return (
                    '{'
                    '  "about": {'
                    '    "url": "http://localhost:8181/about",'
                    '    "page_module": '
                    '"core/templates/pages/about-page/about-page.module.ts"'
                    '  }'
                    '}'
                )
            if path == other_files_linter.ASSETS_CONSTANTS_FILEPATH:
                return '{}'
            raise AssertionError('Unexpected file path: %s' % path)

        read_swap = self.swap(FILE_CACHE, 'read', mock_read)
        with read_swap:
            result = other_files_linter.CustomLintChecksManager(
                FILE_CACHE
            ).check_lighthouse_page_coverage()
        self.assertTrue(result.failed)
        self.assertTrue(any('ABOUT' in msg for msg in result.trimmed_messages))

    def test_check_lighthouse_page_coverage_shorter_page_url_fails(
        self,
    ) -> None:
        """A route with more segments than the page URL is uncovered."""

        def mock_read(path: str) -> str:
            if path == other_files_linter.APP_ROUTING_MODULE_FILEPATH:
                return '\n'.join(
                    [
                        'const routes: Route[] = [',
                        '  {',
                        '    path: AppConstants.PAGES_REGISTERED_WITH_FRONTEND'
                        '.ABOUT.ROUTE,',
                        '    loadChildren: () =>',
                        '      import(\'pages/about-page/about-page.module\')',
                        '  },',
                        '];',
                    ]
                )
            if path == other_files_linter.LIGHTHOUSE_PAGES_JSON_FILEPATH:
                return (
                    '{'
                    '  "about": {'
                    '    "url": "http://localhost:8181/about",'
                    '    "page_module": '
                    '"core/templates/pages/about-page/about-page.module.ts"'
                    '  }'
                    '}'
                )
            if path == other_files_linter.ASSETS_CONSTANTS_FILEPATH:
                return (
                    '{'
                    '  "PAGES_REGISTERED_WITH_FRONTEND": {'
                    '    "ABOUT": {"ROUTE": "about/extra"}'
                    '  }'
                    '}'
                )
            raise AssertionError('Unexpected file path: %s' % path)

        read_swap = self.swap(FILE_CACHE, 'read', mock_read)
        with read_swap:
            result = other_files_linter.CustomLintChecksManager(
                FILE_CACHE
            ).check_lighthouse_page_coverage()
        self.assertTrue(result.failed)

    def test_check_lighthouse_page_coverage_literal_route_does_not_cover_param(
        self,
    ) -> None:
        """A page auditing a literal route is not credited with a sibling
        parameterised route whose only match there is that literal.
        """

        def mock_read(path: str) -> str:
            if path == other_files_linter.APP_ROUTING_MODULE_FILEPATH:
                return '\n'.join(
                    [
                        'const routes: Route[] = [',
                        '  {',
                        '    path: AppConstants.PAGES_REGISTERED_WITH_FRONTEND'
                        '.PRACTICE_SESSION.ROUTE,',
                        '    loadChildren: () =>',
                        '      import(\'pages/practice-session-page/\'',
                        'practice-session-page.module\')',
                        '  },',
                        '  {',
                        '    path: AppConstants.PAGES_REGISTERED_WITH_FRONTEND'
                        '.NODE_PRACTICE_SESSION.ROUTE,',
                        '    loadChildren: () =>',
                        '      import(\'pages/practice-session-page/\'',
                        'practice-session-page.module\')',
                        '  },',
                        '];',
                    ]
                )
            if path == other_files_linter.LIGHTHOUSE_PAGES_JSON_FILEPATH:
                return (
                    '{'
                    '  "practice-session": {'
                    '    "url": "http://localhost:8181/learn/staging/'
                    'dummy-topic-one/practice/session",'
                    '    "page_module": '
                    '"core/templates/pages/practice-session-page/'
                    'practice-session-page.module.ts"'
                    '  }'
                    '}'
                )
            if path == other_files_linter.ASSETS_CONSTANTS_FILEPATH:
                return (
                    '{'
                    '  "PAGES_REGISTERED_WITH_FRONTEND": {'
                    '    "PRACTICE_SESSION": {"ROUTE": '
                    '"learn/:classroom_url_fragment/:topic_url_fragment/'
                    'practice/session"},'
                    '    "NODE_PRACTICE_SESSION": {"ROUTE": '
                    '"learn/:classroom_url_fragment/:topic_url_fragment/'
                    'practice/:node_id"}'
                    '  }'
                    '}'
                )
            raise AssertionError('Unexpected file path: %s' % path)

        read_swap = self.swap(FILE_CACHE, 'read', mock_read)
        with read_swap:
            result = other_files_linter.CustomLintChecksManager(
                FILE_CACHE
            ).check_lighthouse_page_coverage()
        self.assertTrue(result.failed)
        self.assertTrue(
            any(
                'NODE_PRACTICE_SESSION' in msg
                for msg in result.trimmed_messages
            )
        )
        self.assertFalse(
            any(
                '\n  PRACTICE_SESSION\n' in msg
                for msg in result.trimmed_messages
            )
        )

    def test_check_lighthouse_page_coverage_param_route_own_page(self) -> None:
        """A parameterised route is covered when a page URL reaches it with a
        concrete sample value rather than a sibling literal.
        """

        def mock_read(path: str) -> str:
            if path == other_files_linter.APP_ROUTING_MODULE_FILEPATH:
                return '\n'.join(
                    [
                        'const routes: Route[] = [',
                        '  {',
                        '    path: AppConstants.PAGES_REGISTERED_WITH_FRONTEND'
                        '.PRACTICE_SESSION.ROUTE,',
                        '    loadChildren: () =>',
                        '      import(\'pages/practice-session-page/\'',
                        'practice-session-page.module\')',
                        '  },',
                        '  {',
                        '    path: AppConstants.PAGES_REGISTERED_WITH_FRONTEND'
                        '.NODE_PRACTICE_SESSION.ROUTE,',
                        '    loadChildren: () =>',
                        '      import(\'pages/practice-session-page/\'',
                        'practice-session-page.module\')',
                        '  },',
                        '];',
                    ]
                )
            if path == other_files_linter.LIGHTHOUSE_PAGES_JSON_FILEPATH:
                return (
                    '{'
                    '  "practice-session": {'
                    '    "url": "http://localhost:8181/learn/staging/'
                    'dummy-topic-one/practice/session",'
                    '    "page_module": '
                    '"core/templates/pages/practice-session-page/'
                    'practice-session-page.module.ts"'
                    '  },'
                    '  "node-practice-session": {'
                    '    "url": "http://localhost:8181/learn/staging/'
                    'dummy-topic-one/practice/1",'
                    '    "page_module": '
                    '"core/templates/pages/practice-session-page/'
                    'practice-session-page.module.ts"'
                    '  }'
                    '}'
                )
            if path == other_files_linter.ASSETS_CONSTANTS_FILEPATH:
                return (
                    '{'
                    '  "PAGES_REGISTERED_WITH_FRONTEND": {'
                    '    "PRACTICE_SESSION": {"ROUTE": '
                    '"learn/:classroom_url_fragment/:topic_url_fragment/'
                    'practice/session"},'
                    '    "NODE_PRACTICE_SESSION": {"ROUTE": '
                    '"learn/:classroom_url_fragment/:topic_url_fragment/'
                    'practice/:node_id"}'
                    '  }'
                    '}'
                )
            raise AssertionError('Unexpected file path: %s' % path)

        read_swap = self.swap(FILE_CACHE, 'read', mock_read)
        with read_swap:
            result = other_files_linter.CustomLintChecksManager(
                FILE_CACHE
            ).check_lighthouse_page_coverage()
        self.assertFalse(result.failed)

    def test_check_lighthouse_page_coverage_longer_route_is_more_specific(
        self,
    ) -> None:
        """A page URL extending a parent route is credited to the longer child
        route, not to the parent it also leads with.
        """

        def mock_read(path: str) -> str:
            if path == other_files_linter.APP_ROUTING_MODULE_FILEPATH:
                return '\n'.join(
                    [
                        'const routes: Route[] = [',
                        '  {',
                        '    path: AppConstants.PAGES_REGISTERED_WITH_FRONTEND'
                        '.TOPIC_VIEWER.ROUTE,',
                        '    loadChildren: () =>',
                        '      import(\'pages/topic-viewer-page/\'',
                        'topic-viewer-page.module\')',
                        '  },',
                        '  {',
                        '    path: AppConstants.PAGES_REGISTERED_WITH_FRONTEND'
                        '.MASTERY_CHALLENGE.ROUTE,',
                        '    loadChildren: () =>',
                        '      import(\'pages/topic-viewer-page/\'',
                        'topic-viewer-page.module\')',
                        '  },',
                        '];',
                    ]
                )
            if path == other_files_linter.LIGHTHOUSE_PAGES_JSON_FILEPATH:
                return (
                    '{'
                    '  "mastery-challenge": {'
                    '    "url": "http://localhost:8181/learn/staging/'
                    'dummy-topic-one/mastery-challenge",'
                    '    "page_module": '
                    '"core/templates/pages/topic-viewer-page/'
                    'topic-viewer-page.module.ts"'
                    '  }'
                    '}'
                )
            if path == other_files_linter.ASSETS_CONSTANTS_FILEPATH:
                return (
                    '{'
                    '  "PAGES_REGISTERED_WITH_FRONTEND": {'
                    '    "TOPIC_VIEWER": {"ROUTE": '
                    '"learn/:classroom_url_fragment/:topic_url_fragment"},'
                    '    "MASTERY_CHALLENGE": {"ROUTE": '
                    '"learn/:classroom_url_fragment/:topic_url_fragment/'
                    'mastery-challenge"}'
                    '  }'
                    '}'
                )
            raise AssertionError('Unexpected file path: %s' % path)

        read_swap = self.swap(FILE_CACHE, 'read', mock_read)
        with read_swap:
            result = other_files_linter.CustomLintChecksManager(
                FILE_CACHE
            ).check_lighthouse_page_coverage()
        self.assertTrue(result.failed)
        self.assertTrue(
            any('\n  TOPIC_VIEWER\n' in msg for msg in result.trimmed_messages)
        )
        self.assertFalse(
            any(
                '\n  MASTERY_CHALLENGE\n' in msg
                for msg in result.trimmed_messages
            )
        )

    def _run_route_feature_flag_check(
        self, files: Dict[str, str]
    ) -> concurrent_task_utils.TaskResult:
        """Runs the route feature flag check against mocked file contents.

        Args:
            files: dict(str, str). Maps file paths to their mocked contents.

        Returns:
            TaskResult. The result of the lint check.
        """

        def mock_read(path: str) -> str:
            if path in files:
                return files[path]
            raise AssertionError('Unexpected file path: %s' % path)

        read_swap = self.swap(FILE_CACHE, 'read', mock_read)
        with read_swap:
            return other_files_linter.CustomLintChecksManager(
                FILE_CACHE
            ).check_route_feature_flags_match_guards()

    def _get_practice_route_routing_content(self) -> str:
        """Returns routing content with a flag-declaring practice route.

        Returns:
            str. The mocked app.routing.module.ts content.
        """
        return '\n'.join(
            [
                'import {PracticeSessionAccessGuard} from '
                '\'pages/practice-session-page/'
                'practice-session-page-auth.guard\';',
                'const routes: Route[] = [',
                '  {',
                '    path: AppConstants.PAGES_REGISTERED_WITH_FRONTEND'
                '.NODE_PRACTICE_SESSION.ROUTE,',
                '    data: {requiredFeatureFlags: '
                '[FeatureNames.StoryEditorArcs]},',
                '    loadChildren: () =>',
                '      import(\'pages/practice-session-page/'
                'practice-session-page.module\').then(',
                '        m => m.PracticeSessionPageModule',
                '      ),',
                '    canActivate: [PracticeSessionAccessGuard],',
                '  },',
                '];',
            ]
        )

    def _get_certificate_route_routing_content(self) -> str:
        """Returns routing content with a flag-declaring certificate route.

        Returns:
            str. The mocked app.routing.module.ts content.
        """
        return '\n'.join(
            [
                'const routes: Route[] = [',
                '  {',
                '    path: AppConstants.PAGES_REGISTERED_WITH_FRONTEND'
                '.CERTIFICATE_OFFERING_AVAILABLE.ROUTE,',
                '    pathMatch: \'full\',',
                '    data: {requiredFeatureFlags: '
                '[FeatureNames.EnableCertificateAssessment]},',
                '    loadChildren: () =>',
                '      import(',
                '        \'pages/certificate-offering-available-page/'
                'certificate-offering-available-page.module\'',
                '      ).then(m => m.CertificateOfferingAvailablePageModule),',
                '  },',
                '];',
            ]
        )

    def test_check_route_feature_flags_match_guards_top_level_match(
        self,
    ) -> None:
        """A top-level guard that checks the declared flag passes."""
        guard_path = os.path.join(
            CORE_TEMPLATES_DIR,
            'pages',
            'practice-session-page',
            'practice-session-page-auth.guard.ts',
        )
        module_path = os.path.join(
            CORE_TEMPLATES_DIR,
            'pages',
            'practice-session-page',
            'practice-session-page.module.ts',
        )
        files = {
            other_files_linter.APP_ROUTING_MODULE_FILEPATH: (
                self._get_practice_route_routing_content()
            ),
            guard_path: (
                'platformFeatureService.status.StoryEditorArcs.isEnabled'
            ),
            module_path: 'const routes = [];',
        }

        result = self._run_route_feature_flag_check(files)

        self.assertFalse(result.failed)

    def test_check_route_feature_flags_match_guards_ts_import_edge_cases(
        self,
    ) -> None:
        """A guard imported with an explicit .ts path and a trailing comma in
        the import list is still resolved to its source file.
        """
        guard_path = os.path.join(
            CORE_TEMPLATES_DIR,
            'pages',
            'practice-session-page',
            'practice-session-page-auth.guard.ts',
        )
        module_path = os.path.join(
            CORE_TEMPLATES_DIR,
            'pages',
            'practice-session-page',
            'practice-session-page.module.ts',
        )
        routing_content = self._get_practice_route_routing_content().replace(
            'import {PracticeSessionAccessGuard} from '
            '\'pages/practice-session-page/'
            'practice-session-page-auth.guard\';',
            'import {PracticeSessionAccessGuard,} from '
            '\'pages/practice-session-page/'
            'practice-session-page-auth.guard.ts\';',
        )
        self.assertIn('PracticeSessionAccessGuard,}', routing_content)
        files = {
            other_files_linter.APP_ROUTING_MODULE_FILEPATH: routing_content,
            guard_path: (
                'platformFeatureService.status.StoryEditorArcs.isEnabled'
            ),
            module_path: 'const routes = [];',
        }

        result = self._run_route_feature_flag_check(files)

        self.assertFalse(result.failed)

    def test_check_route_feature_flags_match_guards_top_level_mismatch(
        self,
    ) -> None:
        """A top-level guard that checks a different flag fails."""
        guard_path = os.path.join(
            CORE_TEMPLATES_DIR,
            'pages',
            'practice-session-page',
            'practice-session-page-auth.guard.ts',
        )
        module_path = os.path.join(
            CORE_TEMPLATES_DIR,
            'pages',
            'practice-session-page',
            'practice-session-page.module.ts',
        )
        files = {
            other_files_linter.APP_ROUTING_MODULE_FILEPATH: (
                self._get_practice_route_routing_content()
            ),
            guard_path: (
                'platformFeatureService.status.NewLessonPlayer.isEnabled'
            ),
            module_path: 'const routes = [];',
        }

        result = self._run_route_feature_flag_check(files)

        self.assertTrue(result.failed)
        self.assertTrue(
            any(
                'NODE_PRACTICE_SESSION' in message
                and 'StoryEditorArcs' in message
                and 'NewLessonPlayer' in message
                for message in result.trimmed_messages
            )
        )

    def test_check_route_feature_flags_match_guards_module_routing_match(
        self,
    ) -> None:
        """A guard in a lazy module's routing module is checked."""
        module_path = os.path.join(
            CORE_TEMPLATES_DIR,
            'pages',
            'certificate-offering-available-page',
            'certificate-offering-available-page.module.ts',
        )
        routing_module_path = os.path.join(
            CORE_TEMPLATES_DIR,
            'pages',
            'certificate-offering-available-page',
            'certificate-offering-available-page-routing.module.ts',
        )
        guard_path = os.path.join(
            CORE_TEMPLATES_DIR,
            'pages',
            'certificate-offering-available-page',
            'certificate-offering-available-page-auth.guard.ts',
        )
        files = {
            other_files_linter.APP_ROUTING_MODULE_FILEPATH: (
                self._get_certificate_route_routing_content()
            ),
            module_path: '\n'.join(
                [
                    'import {CertificateOfferingAvailablePageRoutingModule} '
                    'from \'./certificate-offering-available-page-routing'
                    '.module\';',
                ]
            ),
            routing_module_path: '\n'.join(
                [
                    'import {CertificateOfferingAvailablePageAuthGuard} '
                    'from \'./certificate-offering-available-page-auth'
                    '.guard\';',
                    'const routes = [',
                    '  {',
                    '    path: \'\',',
                    '    canActivate: '
                    '[CertificateOfferingAvailablePageAuthGuard],',
                    '  },',
                    '];',
                ]
            ),
            guard_path: (
                'platformFeatureService.status.'
                'EnableCertificateAssessment\n'
                '        .isEnabled'
            ),
        }

        result = self._run_route_feature_flag_check(files)

        self.assertFalse(result.failed)

    def test_check_route_feature_flags_match_guards_module_routing_mismatch(
        self,
    ) -> None:
        """A lazy module guard that checks a different flag fails."""
        module_path = os.path.join(
            CORE_TEMPLATES_DIR,
            'pages',
            'certificate-offering-available-page',
            'certificate-offering-available-page.module.ts',
        )
        routing_module_path = os.path.join(
            CORE_TEMPLATES_DIR,
            'pages',
            'certificate-offering-available-page',
            'certificate-offering-available-page-routing.module.ts',
        )
        guard_path = os.path.join(
            CORE_TEMPLATES_DIR,
            'pages',
            'certificate-offering-available-page',
            'certificate-offering-available-page-auth.guard.ts',
        )
        files = {
            other_files_linter.APP_ROUTING_MODULE_FILEPATH: (
                self._get_certificate_route_routing_content()
            ),
            module_path: '\n'.join(
                [
                    'import {CertificateOfferingAvailablePageRoutingModule} '
                    'from \'./certificate-offering-available-page-routing'
                    '.module\';',
                ]
            ),
            routing_module_path: '\n'.join(
                [
                    'import {CertificateOfferingAvailablePageAuthGuard} '
                    'from \'./certificate-offering-available-page-auth'
                    '.guard\';',
                    'const routes = [',
                    '  {',
                    '    path: \'\',',
                    '    canActivate: '
                    '[CertificateOfferingAvailablePageAuthGuard],',
                    '  },',
                    '];',
                ]
            ),
            guard_path: (
                'platformFeatureService.status.NewLessonPlayer.isEnabled'
            ),
        }

        result = self._run_route_feature_flag_check(files)

        self.assertTrue(result.failed)
        self.assertTrue(
            any(
                'CERTIFICATE_OFFERING_AVAILABLE' in message
                and 'EnableCertificateAssessment' in message
                and 'NewLessonPlayer' in message
                for message in result.trimmed_messages
            )
        )

    def test_check_route_feature_flags_match_guards_inline_module_route(
        self,
    ) -> None:
        """A guard in an inline lazy-module route is checked."""
        module_path = os.path.join(
            CORE_TEMPLATES_DIR,
            'pages',
            'certificate-assessment-player-page',
            'certificate-assessment-player-page.module.ts',
        )
        guard_path = os.path.join(
            CORE_TEMPLATES_DIR,
            'pages',
            'certificate-assessment-player-page',
            'certificate-assessment-player-page-auth.guard.ts',
        )
        files = {
            other_files_linter.APP_ROUTING_MODULE_FILEPATH: '\n'.join(
                [
                    'const routes: Route[] = [',
                    '  {',
                    '    path: AppConstants.PAGES_REGISTERED_WITH_FRONTEND'
                    '.CERTIFICATE_ASSESSMENT_PLAYER.ROUTE,',
                    '    data: {requiredFeatureFlags: '
                    '[FeatureNames.EnableCertificateAssessment]},',
                    '    loadChildren: () =>',
                    '      import(\'pages/certificate-assessment-player-page/'
                    'certificate-assessment-player-page.module\').then(',
                    '        m => m.CertificateAssessmentPlayerPageModule',
                    '      ),',
                    '  },',
                    '];',
                ]
            ),
            module_path: '\n'.join(
                [
                    'import {CertificateAssessmentPlayerPageAuthGuard} from '
                    '\'./certificate-assessment-player-page-auth.guard\';',
                    'RouterModule.forChild([',
                    '  {',
                    '    path: \'\',',
                    '    canActivate: '
                    '[CertificateAssessmentPlayerPageAuthGuard],',
                    '  },',
                    ']);',
                ]
            ),
            guard_path: (
                'platformFeatureService.status.'
                'EnableCertificateAssessment\n'
                '        .isEnabled'
            ),
        }

        result = self._run_route_feature_flag_check(files)

        self.assertFalse(result.failed)

    def test_check_route_feature_flags_match_guards_ignores_undeclared(
        self,
    ) -> None:
        """A route without requiredFeatureFlags is ignored."""
        files = {
            other_files_linter.APP_ROUTING_MODULE_FILEPATH: '\n'.join(
                [
                    'import {PracticeSessionAccessGuard} from '
                    '\'pages/practice-session-page/'
                    'practice-session-page-auth.guard\';',
                    'const routes: Route[] = [',
                    '  {',
                    '    path: AppConstants.PAGES_REGISTERED_WITH_FRONTEND'
                    '.PRACTICE_SESSION.ROUTE,',
                    '    canActivate: [PracticeSessionAccessGuard],',
                    '    loadChildren: () =>',
                    '      import(\'pages/practice-session-page/'
                    'practice-session-page.module\').then(',
                    '        m => m.PracticeSessionPageModule',
                    '      ),',
                    '  },',
                    '];',
                ]
            ),
        }

        result = self._run_route_feature_flag_check(files)

        self.assertFalse(result.failed)

    def test_check_route_feature_flags_match_guards_unresolved_guard(
        self,
    ) -> None:
        """A guard that cannot be resolved fails the check."""
        files = {
            other_files_linter.APP_ROUTING_MODULE_FILEPATH: '\n'.join(
                [
                    'const routes: Route[] = [',
                    '  {',
                    '    path: AppConstants.PAGES_REGISTERED_WITH_FRONTEND'
                    '.NODE_PRACTICE_SESSION.ROUTE,',
                    '    data: {requiredFeatureFlags: '
                    '[FeatureNames.StoryEditorArcs]},',
                    '    canActivate: [UnknownGuard],',
                    '  },',
                    '];',
                ]
            ),
        }

        result = self._run_route_feature_flag_check(files)

        self.assertTrue(result.failed)
        self.assertTrue(
            any(
                'UnknownGuard' in message and 'could not be resolved' in message
                for message in result.trimmed_messages
            )
        )

    def test_check_route_feature_flags_match_guards_guard_has_no_flags(
        self,
    ) -> None:
        """A guard that checks no flags does not fail the check."""
        guard_path = os.path.join(
            CORE_TEMPLATES_DIR,
            'pages',
            'practice-session-page',
            'practice-session-page-auth.guard.ts',
        )
        module_path = os.path.join(
            CORE_TEMPLATES_DIR,
            'pages',
            'practice-session-page',
            'practice-session-page.module.ts',
        )
        files = {
            other_files_linter.APP_ROUTING_MODULE_FILEPATH: (
                self._get_practice_route_routing_content()
            ),
            guard_path: 'return true;',
            module_path: 'const routes = [];',
        }

        result = self._run_route_feature_flag_check(files)

        self.assertFalse(result.failed)

    def test_check_route_feature_flags_match_guards_unreadable_guard(
        self,
    ) -> None:
        """A guard whose source cannot be read fails the check."""
        guard_path = os.path.join(
            CORE_TEMPLATES_DIR,
            'pages',
            'practice-session-page',
            'practice-session-page-auth.guard.ts',
        )
        routing_content = '\n'.join(
            [
                'import {PracticeSessionAccessGuard} from '
                '\'pages/practice-session-page/'
                'practice-session-page-auth.guard\';',
                'const routes: Route[] = [',
                '  {',
                '    path: AppConstants.PAGES_REGISTERED_WITH_FRONTEND'
                '.NODE_PRACTICE_SESSION.ROUTE,',
                '    data: {requiredFeatureFlags: '
                '[FeatureNames.StoryEditorArcs]},',
                '    canActivate: [PracticeSessionAccessGuard],',
                '  },',
                '];',
            ]
        )

        def mock_read(path: str) -> str:
            if path == other_files_linter.APP_ROUTING_MODULE_FILEPATH:
                return routing_content
            if path == guard_path:
                raise OSError('guard source missing')
            raise AssertionError('Unexpected file path: %s' % path)

        read_swap = self.swap(FILE_CACHE, 'read', mock_read)
        with read_swap:
            result = other_files_linter.CustomLintChecksManager(
                FILE_CACHE
            ).check_route_feature_flags_match_guards()

        self.assertTrue(result.failed)
        self.assertTrue(
            any(
                'PracticeSessionAccessGuard' in message
                and 'could not be read' in message
                for message in result.trimmed_messages
            )
        )

    def test_perform_all_lint_checks(self) -> None:
        lint_task_report = other_files_linter.CustomLintChecksManager(
            FILE_CACHE
        ).perform_all_lint_checks()
        self.assertTrue(isinstance(lint_task_report, list))

    def test_get_linters_with_success(self) -> None:
        custom_linter, third_party_linter = other_files_linter.get_linters(
            FILE_CACHE
        )
        self.assertTrue(
            isinstance(
                custom_linter, other_files_linter.CustomLintChecksManager
            )
        )
        self.assertEqual(third_party_linter, None)
