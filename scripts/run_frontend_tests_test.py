# Copyright 2022 The Oppia Authors. All Rights Reserved.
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

"""Unit tests for scripts/run_frontend_tests.py."""

from __future__ import annotations

import builtins
import os
import subprocess
import sys

from core.tests import test_utils

from typing import Any, Dict, List, Optional, Tuple

from . import (
    build,
    check_frontend_test_coverage,
    common,
    git_changes_utils,
    install_third_party_libs,
    run_frontend_tests,
)


class RunFrontendTestsTests(test_utils.GenericTestBase):
    """Unit tests for scripts/run_frontend_tests.py."""

    def setUp(self) -> None:
        super().setUp()

        # Here we use type Any because the print mock can receive either strings
        # or bytes (such as when decoding subprocess output), which causes mypy
        # to flag 'isinstance(msg, bytes)' as unreachable if typed as strictly str.
        self.print_arr: list[Any] = []

        def mock_print(  # pylint: disable=unused-argument
            msg: str, end: str = '\n'
        ) -> None:
            self.print_arr.append(msg)

        self.print_swap = self.swap(builtins, 'print', mock_print)

        class MockFile:
            def __init__(self, flakes: int = 0) -> None:
                self.counter = 0
                self.run_counter = 0
                self.flakes = flakes

            def readline(self) -> bytes:  # pylint: disable=missing-docstring
                self.counter += 1
                if self.counter == 1:
                    return (
                        b'Executed tests. Trying to get the Angular injector..'
                    )
                if self.counter == 2 and self.run_counter < self.flakes:
                    return b'Disconnected , because no message'
                self.counter = 0
                self.run_counter += 1
                return b''

            def read(self) -> bytes:  # pylint: disable=missing-docstring
                return b''

        class MockTask:
            def __init__(self) -> None:
                self.returncode = 0
                self.stdout = MockFile()
                self.stderr = MockFile()

            def poll(self) -> int:  # pylint: disable=missing-docstring
                return 1

            def wait(self) -> None:  # pylint: disable=missing-docstring
                return None

        class MockFlakyTask:
            def __init__(self) -> None:
                self.returncode = 0
                self.stdout = MockFile(flakes=1)
                self.stderr = MockFile()

            def poll(self) -> int:  # pylint: disable=missing-docstring
                return 1

            def wait(self) -> None:  # pylint: disable=missing-docstring
                return None

        class MockVeryFlakyTask:
            def __init__(self) -> None:
                self.returncode = 0
                self.stdout = MockFile(flakes=10)
                self.stderr = MockFile()

            def poll(self) -> int:  # pylint: disable=missing-docstring
                return 1

            def wait(self) -> None:  # pylint: disable=missing-docstring
                return None

        class MockFailedTask:
            def __init__(self) -> None:
                self.returncode = 1
                self.stdout = MockFile()
                self.stderr = MockFile()

            def poll(self) -> int:  # pylint: disable=missing-docstring
                return 1

            def wait(self) -> None:  # pylint: disable=missing-docstring
                return None

        self.cmd_token_list: list[list[str]] = []

        def mock_success_check_call(
            cmd_tokens: list[str], **unused_kwargs: str
        ) -> MockTask:  # pylint: disable=unused-argument
            self.cmd_token_list.append(cmd_tokens)
            return MockTask()

        def mock_flaky_check_call(
            cmd_tokens: list[str], **unused_kwargs: str
        ) -> MockFlakyTask:  # pylint: disable=unused-argument
            self.cmd_token_list.append(cmd_tokens)
            return MockFlakyTask()

        def mock_very_flaky_check_call(
            cmd_tokens: list[str], **unused_kwargs: str
        ) -> MockVeryFlakyTask:  # pylint: disable=unused-argument
            self.cmd_token_list.append(cmd_tokens)
            return MockVeryFlakyTask()

        def mock_failed_check_call(
            cmd_tokens: list[str], **unused_kwargs: str
        ) -> MockFailedTask:  # pylint: disable=unused-argument
            self.cmd_token_list.append(cmd_tokens)
            return MockFailedTask()

        self.sys_exit_message: list[str] = []

        def mock_sys_exit(error_message: str) -> None:
            self.sys_exit_message.append(error_message)

        self.build_args: list[list[str]] = []

        def mock_build(args: list[str]) -> None:
            self.build_args.append(args)

        self.frontend_coverage_checks_called = False
        self.frontend_coverage_checks_args: list[list[str]] = []

        def mock_check_frontend_coverage(args: list[str]) -> None:
            self.frontend_coverage_checks_called = True
            self.frontend_coverage_checks_args.append(args)

        self.swap_success_Popen = self.swap(
            subprocess, 'Popen', mock_success_check_call
        )
        self.swap_flaky_Popen = self.swap(
            subprocess, 'Popen', mock_flaky_check_call
        )
        self.swap_very_flaky_Popen = self.swap(
            subprocess, 'Popen', mock_very_flaky_check_call
        )
        self.swap_failed_Popen = self.swap(
            subprocess, 'Popen', mock_failed_check_call
        )
        self.swap_sys_exit = self.swap(sys, 'exit', mock_sys_exit)
        self.swap_build = self.swap(build, 'main', mock_build)
        self.swap_common = self.swap(
            common, 'print_each_string_after_two_new_lines', lambda _: None
        )
        self.swap_install_third_party_libs = self.swap(
            install_third_party_libs, 'main', lambda: None
        )
        self.swap_check_frontend_coverage = self.swap(
            check_frontend_test_coverage, 'main', mock_check_frontend_coverage
        )

    def test_frontend_tests_with_specs_to_run(self) -> None:
        original_os_path_exists = os.path.exists

        def mock_os_path_exists(path: str) -> bool:
            if path == 'home-page.component.spec.ts':
                return True
            if path == 'about-page.component.spec.ts':
                return True
            if path == 'test-module.spec.js':
                return True
            return original_os_path_exists(path)

        os_path_exists_swap = self.swap(os.path, 'exists', mock_os_path_exists)

        with self.swap_success_Popen, self.print_swap, self.swap_build:
            with self.swap_install_third_party_libs, self.swap_common:
                with self.swap_check_frontend_coverage, os_path_exists_swap:
                    run_frontend_tests.main(
                        args=[
                            '--check_coverage',
                            '--specs_to_run='
                            'home-page.component.spec.ts,'
                            'about-page.component.ts,'
                            'test-module.js',
                        ]
                    )
        cmd = [
            common.NODE_BIN_PATH,
            '--max-old-space-size=5120',
            os.path.join(
                common.NODE_MODULES_PATH, '@angular', 'cli', 'bin', 'ng'
            ),
            'test',
            '--karma-config=core/tests/karma.conf.ts',
            '--watch=false',
            '--code-coverage',
            '--include=../../about-page.component.spec.ts',
            '--include=../../home-page.component.spec.ts',
            '--include=../../test-module.spec.js',
        ]
        self.assertIn(cmd, self.cmd_token_list)
        self.assertTrue(self.frontend_coverage_checks_called)
        self.assertEqual(
            self.frontend_coverage_checks_args,
            [
                [
                    '--files_to_check='
                    'about-page.component.spec.ts,'
                    'home-page.component.spec.ts,'
                    'test-module.spec.js'
                ]
            ],
        )

    def test_frontend_tests_with_specs_to_run_core_templates_path(self) -> None:
        original_os_path_exists = os.path.exists

        def mock_os_path_exists(path: str) -> bool:
            if (
                path
                == 'core/templates/pages/about-page/about-page.component.spec.ts'
            ):
                return True
            return original_os_path_exists(path)

        os_path_exists_swap = self.swap(os.path, 'exists', mock_os_path_exists)

        with self.swap_success_Popen, self.print_swap, self.swap_build:
            with self.swap_install_third_party_libs, self.swap_common:
                with self.swap_check_frontend_coverage, os_path_exists_swap:
                    run_frontend_tests.main(
                        args=[
                            '--specs_to_run='
                            'core/templates/pages/about-page/'
                            'about-page.component.spec.ts',
                        ]
                    )
        cmd = [
            common.NODE_BIN_PATH,
            '--max-old-space-size=5120',
            os.path.join(
                common.NODE_MODULES_PATH, '@angular', 'cli', 'bin', 'ng'
            ),
            'test',
            '--karma-config=core/tests/karma.conf.ts',
            '--watch=false',
            '--include=core/templates/pages/about-page/'
            'about-page.component.spec.ts',
        ]
        self.assertIn(cmd, self.cmd_token_list)

    def test_frontend_tests_with_specs_to_run_invalid_spec(self) -> None:
        with self.swap_success_Popen, self.print_swap, self.swap_build:
            with self.swap_install_third_party_libs, self.swap_common:
                with self.swap_check_frontend_coverage:
                    with self.assertRaisesRegex(
                        ValueError,
                        'No spec file found for the file: invalid.ts',
                    ):
                        run_frontend_tests.main(
                            args=['--specs_to_run', 'invalid.ts']
                        )

    def test_frontend_tests_with_specs_to_run_no_specs_found_allow_no_spec(
        self,
    ) -> None:
        with self.swap_success_Popen, self.print_swap, self.swap_build:
            with self.swap_install_third_party_libs, self.swap_common:
                with self.swap_check_frontend_coverage:
                    with self.assertRaisesRegex(SystemExit, '0'):
                        run_frontend_tests.main(
                            args=[
                                '--specs_to_run',
                                'invalid.ts',
                                '--allow_no_spec',
                            ]
                        )

    def test_frontend_tests_with_run_on_changed_files_in_branch(self) -> None:
        git_refs = [
            git_changes_utils.GitRef(
                'local_ref', 'local_sha1', 'remote_ref', 'remote_sha1'
            )
        ]

        def mock_get_remote_name() -> str:
            return 'remote'

        def mock_get_refs() -> List[git_changes_utils.GitRef]:
            return git_refs

        def mock_get_changed_files(
            unused_refs: List[git_changes_utils.GitRef], unused_remote_name: str
        ) -> Dict[str, Tuple[List[git_changes_utils.FileDiff], List[bytes]]]:
            return {
                'branch1': (
                    [
                        git_changes_utils.FileDiff('M', b'file1.js'),
                        git_changes_utils.FileDiff('M', b'file2.ts'),
                        git_changes_utils.FileDiff('M', b'file3.py'),
                    ],
                    [b'file1.js', b'file2.ts', b'file3.py'],
                ),
                'branch2': ([], [b'file1.js', b'file2.ts']),
                'branch3': ([], []),
            }

        def mock_get_staged_acmrt_files() -> List[bytes]:
            return [b'file1.js', b'file2.ts', b'file3.ts']

        def mock_get_file_spec(file_path: str) -> Optional[str]:
            if file_path == 'file1.js':
                return 'file1.spec.js'
            if file_path == 'file2.ts':
                return 'file2.spec.ts'
            if file_path == 'file3.ts':
                return 'file3.spec.ts'
            return None

        def mock_get_parent_branch_name_for_diff() -> str:
            return 'develop'

        get_remote_name_swap = self.swap(
            git_changes_utils,
            'get_local_git_repository_remote_name',
            mock_get_remote_name,
        )
        get_refs_swap = self.swap(git_changes_utils, 'get_refs', mock_get_refs)
        get_changed_files_swap = self.swap_with_checks(
            git_changes_utils,
            'get_changed_files',
            mock_get_changed_files,
            expected_args=[(git_refs, 'remote')],
        )
        get_staged_acmrt_files_swap = self.swap(
            git_changes_utils,
            'get_staged_acmrt_files',
            mock_get_staged_acmrt_files,
        )
        get_file_spec_swap = self.swap(
            run_frontend_tests, 'get_file_spec', mock_get_file_spec
        )
        get_parent_branch_name_for_diff_swap = self.swap(
            git_changes_utils,
            'get_parent_branch_name_for_diff',
            mock_get_parent_branch_name_for_diff,
        )

        with self.swap_success_Popen, self.print_swap, self.swap_build:
            with self.swap_install_third_party_libs, self.swap_common:
                with self.swap_check_frontend_coverage, get_remote_name_swap:
                    with get_refs_swap, get_changed_files_swap:
                        with get_file_spec_swap, get_staged_acmrt_files_swap:
                            with get_parent_branch_name_for_diff_swap:
                                run_frontend_tests.main(
                                    args=['--run_on_changed_files_in_branch']
                                )

        cmd = [
            common.NODE_BIN_PATH,
            '--max-old-space-size=5120',
            os.path.join(
                common.NODE_MODULES_PATH, '@angular', 'cli', 'bin', 'ng'
            ),
            'test',
            '--karma-config=core/tests/karma.conf.ts',
            '--watch=false',
            '--include=../../file1.spec.js',
            '--include=../../file2.spec.ts',
            '--include=../../file3.spec.ts',
        ]
        self.assertIn(cmd, self.cmd_token_list)

    def test_frontend_tests_with_run_on_changed_files_in_branch_no_remote(
        self,
    ) -> None:
        def mock_get_remote_name() -> str:
            return ''

        get_remote_name_swap = self.swap(
            git_changes_utils,
            'get_local_git_repository_remote_name',
            mock_get_remote_name,
        )

        with self.swap_success_Popen, self.print_swap, self.swap_build:
            with self.swap_install_third_party_libs, self.swap_common:
                with self.swap_check_frontend_coverage, get_remote_name_swap:
                    with self.assertRaisesRegex(
                        SystemExit, 'Error: No remote repository found.'
                    ):
                        run_frontend_tests.main(
                            args=['--run_on_changed_files_in_branch']
                        )

    def test_frontend_tests_passed(self) -> None:
        with self.swap_success_Popen, self.print_swap, self.swap_build:
            with self.swap_install_third_party_libs, self.swap_common:
                with self.swap_check_frontend_coverage:
                    run_frontend_tests.main(args=['--check_coverage'])

        cmd = [
            common.NODE_BIN_PATH,
            '--max-old-space-size=5120',
            os.path.join(
                common.NODE_MODULES_PATH, '@angular', 'cli', 'bin', 'ng'
            ),
            'test',
            '--karma-config=core/tests/karma.conf.ts',
            '--watch=false',
            '--code-coverage',
        ]
        self.assertIn(cmd, self.cmd_token_list)
        self.assertIn(
            'If you run into the error "Trying to get the Angular injector",'
            ' please see https://github.com/oppia/oppia/wiki/'
            'Frontend-tests#how-to-handle-common-errors'
            ' for details on how to fix it.',
            self.print_arr,
        )
        self.assertTrue(self.frontend_coverage_checks_called)
        self.assertEqual(self.frontend_coverage_checks_args, [[]])
        self.assertEqual(len(self.sys_exit_message), 0)

    def test_frontend_tests_rerun(self) -> None:
        with self.swap_flaky_Popen, self.print_swap, self.swap_build:
            with self.swap_install_third_party_libs, self.swap_common:
                with self.swap_check_frontend_coverage:
                    run_frontend_tests.main(args=['--check_coverage'])

        cmd = [
            common.NODE_BIN_PATH,
            '--max-old-space-size=5120',
            os.path.join(
                common.NODE_MODULES_PATH, '@angular', 'cli', 'bin', 'ng'
            ),
            'test',
            '--karma-config=core/tests/karma.conf.ts',
            '--watch=false',
            '--code-coverage',
        ]
        self.assertIn(cmd, self.cmd_token_list)
        self.assertIn(
            'If you run into the error "Trying to get the Angular injector",'
            ' please see https://github.com/oppia/oppia/wiki/'
            'Frontend-tests#how-to-handle-common-errors'
            ' for details on how to fix it.',
            self.print_arr,
        )
        self.assertIn('Attempt 1 of 2', self.print_arr)
        self.assertIn(
            'Detected chrome disconnected flake (#16607), so rerunning '
            'if attempts allow.',
            self.print_arr,
        )
        self.assertIn('Attempt 2 of 2', self.print_arr)
        self.assertTrue(self.frontend_coverage_checks_called)
        self.assertEqual(self.frontend_coverage_checks_args, [[]])
        self.assertEqual(len(self.sys_exit_message), 0)

    def test_frontend_tests_rerun_twice(self) -> None:
        with self.swap_flaky_Popen, self.print_swap, self.swap_build:
            with self.swap_install_third_party_libs, self.swap_common:
                with self.swap_check_frontend_coverage:
                    run_frontend_tests.main(args=['--check_coverage'])

        cmd = [
            common.NODE_BIN_PATH,
            '--max-old-space-size=5120',
            os.path.join(
                common.NODE_MODULES_PATH, '@angular', 'cli', 'bin', 'ng'
            ),
            'test',
            '--karma-config=core/tests/karma.conf.ts',
            '--watch=false',
            '--code-coverage',
        ]
        self.assertIn(cmd, self.cmd_token_list)
        self.assertIn(
            'If you run into the error "Trying to get the Angular injector",'
            ' please see https://github.com/oppia/oppia/wiki/'
            'Frontend-tests#how-to-handle-common-errors'
            ' for details on how to fix it.',
            self.print_arr,
        )
        self.assertIn('Attempt 1 of 2', self.print_arr)
        self.assertEqual(
            self.print_arr.count(
                'Detected chrome disconnected flake (#16607), so rerunning '
                'if attempts allow.',
            ),
            2,
        )
        self.assertIn('Attempt 2 of 2', self.print_arr)
        self.assertTrue(self.frontend_coverage_checks_called)
        self.assertEqual(self.frontend_coverage_checks_args, [[]])
        self.assertEqual(len(self.sys_exit_message), 0)

    def test_frontend_tests_failed(self) -> None:
        with self.swap_failed_Popen, self.print_swap, self.swap_build:
            with self.swap_install_third_party_libs, self.swap_common:
                with self.swap_check_frontend_coverage, self.swap_sys_exit:
                    run_frontend_tests.main(args=['--verbose'])

        cmd = [
            common.NODE_BIN_PATH,
            '--max-old-space-size=5120',
            os.path.join(
                common.NODE_MODULES_PATH, '@angular', 'cli', 'bin', 'ng'
            ),
            'test',
            '--karma-config=core/tests/karma.conf.ts',
            '--watch=false',
        ]
        self.assertIn(cmd, self.cmd_token_list)
        self.assertFalse(self.frontend_coverage_checks_called)
        self.assertIn(1, self.sys_exit_message)

    def test_frontend_tests_are_run_correctly_on_production(self) -> None:
        with self.swap_success_Popen, self.print_swap, self.swap_build:
            with self.swap_install_third_party_libs, self.swap_common:
                with self.swap_check_frontend_coverage:
                    run_frontend_tests.main(args=['--run_minified_tests'])

        cmd = [
            common.NODE_BIN_PATH,
            '--max-old-space-size=5120',
            os.path.join(
                common.NODE_MODULES_PATH, '@angular', 'cli', 'bin', 'ng'
            ),
            'test',
            '--karma-config=core/tests/karma.conf.ts',
            '--watch=false',
            '--configuration=production',
        ]
        self.assertIn(cmd, self.cmd_token_list)
        self.assertIn('Running test in production environment', self.print_arr)
        self.assertIn(['--prod_env', '--skip_ng_build'], self.build_args)

    def test_frontend_tests_with_skip_build_skips_build(self) -> None:
        """Tests that --skip_build bypasses the build in development mode.

        The constants should be configured for development mode with emulator
        mode enabled, and frontend test execution should complete successfully.
        """
        modify_constants_args: List[Tuple[bool, bool]] = []

        def mock_modify_constants(
            prod_env: bool = False,
            emulator_mode: bool = True,
            unused_maintenance_mode: bool = False,
            unused_version_info_must_be_set: bool = True,
        ) -> None:
            modify_constants_args.append((prod_env, emulator_mode))

        swap_modify_constants = self.swap(
            common, 'modify_constants', mock_modify_constants
        )
        with self.swap_success_Popen, self.print_swap, self.swap_build:
            with self.swap_install_third_party_libs, self.swap_common:
                with self.swap_check_frontend_coverage, swap_modify_constants:
                    run_frontend_tests.main(args=['--skip_build'])

        self.assertEqual(self.build_args, [])
        self.assertEqual(modify_constants_args, [(False, True)])
        self.assertEqual(len(self.sys_exit_message), 0)

    def test_frontend_tests_skip_build_with_run_minified_tests(self) -> None:
        """Tests that --skip_build bypasses the build in production mode.

        Running with --run_minified_tests should configure constants for
        production mode with emulator mode enabled, run the production test
        command, and avoid invoking the separate build step.
        """
        modify_constants_args: List[Tuple[bool, bool]] = []

        def mock_modify_constants(
            prod_env: bool = False,
            emulator_mode: bool = True,
            unused_maintenance_mode: bool = False,
            unused_version_info_must_be_set: bool = True,
        ) -> None:
            modify_constants_args.append((prod_env, emulator_mode))

        swap_modify_constants = self.swap(
            common, 'modify_constants', mock_modify_constants
        )
        with self.swap_success_Popen, self.print_swap, self.swap_build:
            with self.swap_install_third_party_libs, self.swap_common:
                with self.swap_check_frontend_coverage, swap_modify_constants:
                    run_frontend_tests.main(
                        args=['--run_minified_tests', '--skip_build']
                    )

        cmd = [
            common.NODE_BIN_PATH,
            '--max-old-space-size=5120',
            os.path.join(
                common.NODE_MODULES_PATH, '@angular', 'cli', 'bin', 'ng'
            ),
            'test',
            '--karma-config=core/tests/karma.conf.ts',
            '--watch=false',
            '--configuration=production',
        ]
        self.assertEqual(self.build_args, [])
        self.assertEqual(modify_constants_args, [(True, True)])
        self.assertIn(cmd, self.cmd_token_list)
        self.assertIn('Running test in production environment', self.print_arr)

    def test_coverage_checks_are_not_run_when_frontend_tests_fail(self) -> None:
        with self.swap_failed_Popen, self.print_swap, self.swap_build:
            with self.swap_install_third_party_libs, self.swap_common:
                with self.swap_check_frontend_coverage, self.swap_sys_exit:
                    run_frontend_tests.main(args=['--check_coverage'])

        cmd = [
            common.NODE_BIN_PATH,
            '--max-old-space-size=5120',
            os.path.join(
                common.NODE_MODULES_PATH, '@angular', 'cli', 'bin', 'ng'
            ),
            'test',
            '--karma-config=core/tests/karma.conf.ts',
            '--watch=false',
            '--code-coverage',
        ]
        self.assertIn(cmd, self.cmd_token_list)
        self.assertFalse(self.frontend_coverage_checks_called)
        self.assertIn(
            'The frontend tests failed. Please fix it before running'
            ' the test coverage check.',
            self.sys_exit_message,
        )

    def test_combined_frontend_spec_file_download_failed(self) -> None:
        with self.swap_failed_Popen, self.print_swap, self.swap_build:
            with self.swap_install_third_party_libs, self.swap_common:
                with self.swap_check_frontend_coverage, self.swap_sys_exit:
                    run_frontend_tests.main(
                        args=['--download_combined_frontend_spec_file']
                    )

        combined_spec_download_cmd = [
            'wget',
            'http://localhost:9876/base/core/templates/combined-tests.spec.js',
            '-P',
            os.path.join('../karma_coverage_reports'),
        ]
        self.assertIn(combined_spec_download_cmd, self.cmd_token_list)
        self.assertIn(
            'Failed to download the combined-tests.spec.js file.',
            self.print_arr,
        )

    def test_combined_frontend_spec_file_is_downloaded_correctly(self) -> None:
        with self.swap_success_Popen, self.print_swap, self.swap_build:
            with self.swap_install_third_party_libs, self.swap_common:
                with self.swap_check_frontend_coverage, self.swap_sys_exit:
                    run_frontend_tests.main(
                        args=['--download_combined_frontend_spec_file']
                    )

        combined_spec_download_cmd = [
            'wget',
            'http://localhost:9876/base/core/templates/combined-tests.spec.js',
            '-P',
            os.path.join('../karma_coverage_reports'),
        ]
        self.assertIn(combined_spec_download_cmd, self.cmd_token_list)
        self.assertIn(
            'Downloaded the combined-tests.spec.js file and stored'
            'in ../karma_coverage_reports',
            self.print_arr,
        )

    def test_get_file_spec_with_non_ts_js_file(self) -> None:
        def mock_exists(path: str) -> bool:  # pylint: disable=unused-argument
            return True

        with self.swap(os.path, 'exists', mock_exists):
            file_path = 'some_file.txt'
            result = run_frontend_tests.get_file_spec(file_path)
            self.assertIsNone(result)

            file_path = 'another_file.md'
            result = run_frontend_tests.get_file_spec(file_path)
            self.assertIsNone(result)

    def test_get_file_spec_with_puppeteer_acceptance_spec(self) -> None:
        def mock_exists(path: str) -> bool:  # pylint: disable=unused-argument
            return True

        with self.swap(os.path, 'exists', mock_exists):
            file_path = (
                'core/tests/puppeteer-acceptance-tests/specs/'
                'logged-in-learner/'
                'manage-community-lesson-progress-in-home-learner-dashboard'
                '.spec.ts'
            )
            result = run_frontend_tests.get_file_spec(file_path)
            self.assertIsNone(result)

    def test_get_file_spec_with_custom_eslint_rule_spec(self) -> None:
        def mock_exists(path: str) -> bool:  # pylint: disable=unused-argument
            return True

        with self.swap(os.path, 'exists', mock_exists):
            file_path = (
                'scripts/linters/custom_eslint_checks/rules/'
                'no-direct-dom-manipulation.spec.js'
            )
            result = run_frontend_tests.get_file_spec(file_path)
            self.assertIsNone(result)

    def test_main_run_on_changed_files_in_branch_with_no_spec_files(
        self,
    ) -> None:
        git_refs = [
            git_changes_utils.GitRef(
                'local_ref', 'local_sha1', 'remote_ref', 'remote_sha1'
            )
        ]

        def mock_get_remote_name() -> str:
            return 'remote'

        def mock_get_refs() -> list[git_changes_utils.GitRef]:
            return git_refs

        def mock_get_changed_files(
            _refs: list[str], _remote_name: str
        ) -> dict[str, tuple[list[bytes], list[bytes]]]:
            return {'branch1': ([], [b'file1.js', b'file2.ts'])}

        def mock_get_staged_acmrt_files() -> list[bytes]:
            return [b'file1.js', b'file2.ts']

        def mock_get_file_spec(_file_path: str) -> None:
            return None

        with (
            self.swap(
                git_changes_utils,
                'get_local_git_repository_remote_name',
                mock_get_remote_name,
            ),
            self.swap(git_changes_utils, 'get_refs', mock_get_refs),
            self.swap(
                git_changes_utils, 'get_changed_files', mock_get_changed_files
            ),
            self.swap(
                git_changes_utils,
                'get_staged_acmrt_files',
                mock_get_staged_acmrt_files,
            ),
            self.swap(run_frontend_tests, 'get_file_spec', mock_get_file_spec),
            self.swap_success_Popen,
            self.print_swap,
            self.swap(build, 'main', lambda args: None),
            self.swap(install_third_party_libs, 'main', lambda: None),
            self.swap_check_frontend_coverage,
            self.assertRaisesRegex(SystemExit, '0'),
        ):
            run_frontend_tests.main(
                args=['--run_on_changed_files_in_branch', '--allow_no_spec']
            )

        printed: list[str] = []
        for msg in self.print_arr:
            if isinstance(msg, bytes):
                printed.append(msg.decode('utf-8').strip())
            else:
                printed.append(str(msg).strip())

        self.assertIn('No valid specs found to run.', printed)

    def test_stdout_line_with_web_server_logs_skipped(self) -> None:
        class MockFile:
            def __init__(self) -> None:
                self.lines = [
                    b'[web-server]: some log\n',
                    b'Executed tests. Trying to get the Angular injector..\n',
                    b'',
                ]
                self.index = 0

            def readline(self) -> bytes:  # pylint: disable=missing-docstring
                if self.index < len(self.lines):
                    line = self.lines[self.index]
                    self.index += 1
                    return line
                return b''

        class MockTask:
            def __init__(self) -> None:
                self.stdout = MockFile()
                self.returncode = 0

            def poll(self) -> int:  # pylint: disable=missing-docstring
                return 0

            def wait(self) -> None:  # pylint: disable=missing-docstring
                return None

        def mock_popen(  # pylint: disable=unused-argument
            cmd: list[str],
            stdout: int,
        ) -> MockTask:
            return MockTask()

        self.cmd_token_list = []

        with self.swap(subprocess, 'Popen', mock_popen), self.print_swap:
            run_frontend_tests.main(args=[])

        printed_lines: list[str] = []
        printed_lines += [
            line for line in self.print_arr if isinstance(line, str)
        ]

        assert any(
            'Executed tests. Trying to get the Angular injector..' in line
            for line in printed_lines
        )

        assert not any('[web-server]:' in line for line in printed_lines)

    def test_angular_injector_message_not_printed(self) -> None:
        class MockFile:
            def __init__(self) -> None:
                self.lines = [b'Test line 1\n', b'Test line 2\n']
                self.index = 0

            def readline(self) -> bytes:  # pylint: disable=missing-docstring
                if self.index < len(self.lines):
                    line = self.lines[self.index]
                    self.index += 1
                    return line
                return b''

        class MockTask:
            def __init__(self) -> None:
                self.stdout = MockFile()
                self.returncode = 0

            def poll(self) -> int:  # pylint: disable=missing-docstring
                return 0

            def wait(self) -> None:  # pylint: disable=missing-docstring
                return None

        def mock_popen(  # pylint: disable=unused-argument
            cmd: list[str],
            stdout: int,
        ) -> MockTask:
            return MockTask()

        with self.swap(subprocess, 'Popen', mock_popen), self.print_swap:
            run_frontend_tests.main(args=[])

        angular_msg = (
            'If you run into the error "Trying to get the Angular '
            'injector", please see https://github.com/oppia/oppia/wiki/'
            'Frontend-tests#how-to-handle-common-errors'
            ' for details on how to fix it.'
        )
        self.assertNotIn(angular_msg, self.print_arr)
