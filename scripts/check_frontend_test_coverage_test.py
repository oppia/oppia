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

"""Unit tests for scripts/check_frontend_test_coverage.py."""

from __future__ import annotations

import builtins
import logging
import os
import subprocess
import sys

from core.tests import test_utils

from typing import Dict, List, Literal, Optional

from . import check_frontend_test_coverage


class CheckFrontendCoverageTests(test_utils.GenericTestBase):
    def setUp(self) -> None:
        super().setUp()
        self.lcov_items_list: Optional[str] = None
        self.check_function_calls = {
            'open_is_called': False,
            'exists_is_called': False,
        }
        self.expected_check_function_calls = {
            'open_is_called': True,
            'exists_is_called': True,
        }
        self.printed_messages: List[str] = []

        class MockFile:
            def __init__(self, lcov_items_list: Optional[str]):
                self.lcov_items_list = lcov_items_list

            def read(  # pylint: disable=missing-docstring
                self,
            ) -> Optional[str]:
                return self.lcov_items_list

        def mock_open(  # pylint: disable=unused-argument
            file_name: str, option: Dict[str, str], encoding: str = 'utf-8'
        ) -> MockFile:  # pylint: disable=unused-argument
            self.check_function_calls['open_is_called'] = True
            return MockFile(self.lcov_items_list)

        def mock_exists(unused_path: str) -> Literal[True]:
            self.check_function_calls['exists_is_called'] = True
            return True

        def mock_print(message: str) -> None:
            self.printed_messages.append(message)

        def mock_check_call(
            command: str,  # pylint: disable=unused-argument
        ) -> None:
            self.check_function_calls['check_call_is_called'] = True

        self.open_swap = self.swap(builtins, 'open', mock_open)
        self.exists_swap = self.swap(os.path, 'exists', mock_exists)
        self.print_swap = self.swap(builtins, 'print', mock_print)
        self.check_call_swap = self.swap(
            subprocess, 'check_call', mock_check_call
        )

    def test_get_stanzas_from_lcov_file(self) -> None:
        self.lcov_items_list = '\n'.join(
            [
                'SF:/opensource/oppia/file.ts',
                'DA:23,0,checksum',
                'DA:18,0',
                'DA:9,0',
                'DA:20,10',
                'DA:21,100',
                'LF:5',
                'LH:2',
                'end_of_record',
                'SF:/opensource/oppia/file2.ts',
                'DA:12,0',
                'DA:13,1',
                'LF:2',
                'LH:1',
                'end_of_record',
                'SF:/opensource/oppia/file3.ts',
                'DA:42,3',
                'LF:1',
                'LH:1',
                'end_of_record',
            ]
        )
        with self.open_swap:
            stanzas = check_frontend_test_coverage.get_stanzas_from_lcov_file()
            self.assertEqual(stanzas[0].file_name, 'file.ts')
            self.assertEqual(stanzas[0].file_path, '/opensource/oppia/file.ts')
            self.assertEqual(stanzas[0].total_lines, 5)
            self.assertEqual(stanzas[0].covered_lines, 2)
            self.assertEqual(stanzas[0].uncovered_line_numbers, [9, 18, 23])
            self.assertEqual(stanzas[1].file_name, 'file2.ts')
            self.assertEqual(stanzas[1].file_path, '/opensource/oppia/file2.ts')
            self.assertEqual(stanzas[1].total_lines, 2)
            self.assertEqual(stanzas[1].covered_lines, 1)
            self.assertEqual(stanzas[1].uncovered_line_numbers, [12])
            self.assertEqual(stanzas[2].file_name, 'file3.ts')
            self.assertEqual(stanzas[2].file_path, '/opensource/oppia/file3.ts')
            self.assertEqual(stanzas[2].total_lines, 1)
            self.assertEqual(stanzas[2].covered_lines, 1)
            self.assertEqual(stanzas[2].uncovered_line_numbers, [])

    def test_get_stanzas_from_lcov_file_file_name_exception(self) -> None:
        self.lcov_items_list = '\n'.join(
            [
                'SF:',
                'LF:10',
                'LH:5',
                'end_of_record',
            ]
        )
        with self.open_swap:
            with self.assertRaisesRegex(
                Exception,
                'The test path is empty or null. '
                'It\'s not possible to diff the test coverage correctly.',
            ):
                check_frontend_test_coverage.get_stanzas_from_lcov_file()

    def test_get_stanzas_from_lcov_file_total_lines_exception(self) -> None:
        self.lcov_items_list = '\n'.join(
            [
                'SF:/opensource/oppia/file.ts',
                'LF:',
                'LH:5',
                'end_of_record',
            ]
        )
        with self.open_swap:
            with self.assertRaisesRegex(
                Exception,
                'It wasn\'t possible to get the total lines of file.ts file.'
                'It\'s not possible to diff the test coverage correctly.',
            ):
                check_frontend_test_coverage.get_stanzas_from_lcov_file()

    def test_get_stanzas_from_lcov_file_covered_lines_exception(self) -> None:
        self.lcov_items_list = '\n'.join(
            [
                'SF:/opensource/oppia/file.ts',
                'LF:10',
                'LH:',
                'end_of_record',
            ]
        )
        with self.open_swap:
            with self.assertRaisesRegex(
                Exception,
                'It wasn\'t possible to get the covered lines of file.ts file.'
                'It\'s not possible to diff the test coverage correctly.',
            ):
                check_frontend_test_coverage.get_stanzas_from_lcov_file()

    def test_check_coverage_changes(self) -> None:
        self.lcov_items_list = '\n'.join(
            [
                'SF:/opensource/oppia/file.ts',
                'DA:18,0',
                'DA:20,1',
                'LF:2',
                'LH:1',
                'end_of_record',
                'SF:/opensource/oppia/file2.ts',
                'DA:18,0',
                'DA:20,1',
                'LF:2',
                'LH:1',
                'end_of_record',
            ]
        )
        not_fully_covered_files_swap = self.swap(
            check_frontend_test_coverage,
            'NOT_FULLY_COVERED_FILENAMES',
            ['/opensource/oppia/file.ts', '/opensource/oppia/file2.ts'],
        )

        check_function_calls = {'sys_exit_is_called': False}
        expected_check_function_calls = {'sys_exit_is_called': False}

        def mock_sys_exit(  # pylint: disable=unused-argument
            error_message: str,
        ) -> None:
            check_function_calls['sys_exit_is_called'] = True

        sys_exit_swap = self.swap(sys, 'exit', mock_sys_exit)
        with sys_exit_swap, self.exists_swap, self.open_swap, self.print_swap:  # pylint: disable=line-too-long
            with not_fully_covered_files_swap:
                check_frontend_test_coverage.check_coverage_changes()
            self.assertEqual(
                check_function_calls, expected_check_function_calls
            )

    def test_check_coverage_changes_error(self) -> None:
        def mock_exists(unused_path: str) -> Literal[False]:
            return False

        exists_swap = self.swap(os.path, 'exists', mock_exists)
        with exists_swap:
            with self.assertRaisesRegex(
                Exception,
                'Expected lcov file to be'
                r' available at [A-Za-z\._/]+, but the file does not exist.',
            ):
                check_frontend_test_coverage.check_coverage_changes()

    def test_check_coverage_changes_for_covered_files(self) -> None:
        self.lcov_items_list = '\n'.join(
            [
                'SF:/opensource/oppia/file.ts',
                'DA:23,0',
                'DA:18,0',
                'DA:19,10',
                'LF:3',
                'LH:1',
                'end_of_record',
                'SF:/opensource/oppia/file2.ts',
                'DA:7,1',
                'LF:1',
                'LH:1',
                'end_of_record',
                'SF:/opensource/oppia/file3.ts',
                'DA:5,0',
                'LF:1',
                'LH:0',
                'end_of_record',
                'SF:node_modules/oppia/anotherfile.ts',
                'DA:99,0',
                'LF:1',
                'LH:0',
                'end_of_record',
            ]
        )
        not_fully_covered_files_swap = self.swap(
            check_frontend_test_coverage, 'NOT_FULLY_COVERED_FILENAMES', []
        )

        with self.exists_swap, self.open_swap, self.print_swap:
            with not_fully_covered_files_swap, self.capture_logging() as logs:
                with self.assertRaisesRegex(SystemExit, '1'):
                    check_frontend_test_coverage.check_coverage_changes()
                self.assertEqual(
                    logs,
                    [
                        '\033[1m/opensource/oppia/file.ts\033[0m seems to be '
                        'not completely tested. Make sure it\'s fully covered. '
                        'Uncovered lines: 18, 23.\n'
                        '\033[1m/opensource/oppia/file3.ts\033[0m seems to be '
                        'not completely tested. Make sure it\'s fully covered. '
                        'Uncovered lines: 5.'
                    ],
                )

    def test_coverage_failure_summary_after_test_output(self) -> None:
        self.lcov_items_list = '\n'.join(
            [
                'SF:/opensource/oppia/file.ts',
                'DA:18,0',
                'LF:1',
                'LH:0',
                'end_of_record',
            ]
        )
        not_fully_covered_files_swap = self.swap(
            check_frontend_test_coverage, 'NOT_FULLY_COVERED_FILENAMES', []
        )

        def mock_flush() -> None:
            self.printed_messages.append('stdout flushed')

        def mock_logging_error(message: str) -> None:
            self.printed_messages.append(message)

        with self.exists_swap, self.open_swap, self.print_swap:
            with not_fully_covered_files_swap:
                with self.swap(sys.stdout, 'flush', mock_flush):
                    with self.swap(logging, 'error', mock_logging_error):
                        with self.assertRaisesRegex(SystemExit, '1'):
                            check_frontend_test_coverage.check_coverage_changes()
        self.assertEqual(
            self.printed_messages,
            [
                '------------------------------------',
                'Frontend Coverage Checks Not Passed.',
                '------------------------------------',
                'stdout flushed',
                '\033[1m/opensource/oppia/file.ts\033[0m seems to be '
                'not completely tested. Make sure it\'s fully covered. '
                'Uncovered lines: 18.\n',
            ],
        )

    def test_check_coverage_changes_remove_file(self) -> None:
        self.lcov_items_list = '\n'.join(
            [
                'SF:/opensource/oppia/file.ts',
                'LF:10',
                'LH:10',
                'end_of_record',
            ]
        )
        not_fully_covered_files_swap = self.swap(
            check_frontend_test_coverage,
            'NOT_FULLY_COVERED_FILENAMES',
            ['/opensource/oppia/file.ts'],
        )

        with self.exists_swap, self.open_swap, self.print_swap:
            with not_fully_covered_files_swap, self.capture_logging() as logs:
                with self.assertRaisesRegex(SystemExit, '1'):
                    check_frontend_test_coverage.check_coverage_changes()
                self.assertEqual(
                    logs,
                    [
                        '\033[1m/opensource/oppia/file.ts\033[0m seems to be '
                        'fully covered! Before removing it manually from the '
                        'denylist in the file '
                        'scripts/check_frontend_test_coverage.py, please '
                        'make sure you\'ve followed the unit tests rules '
                        'correctly on: '
                        'https://github.com/oppia/oppia/wiki/Frontend'
                        '-tests#good-practices'
                    ],
                )

    def test_check_coverage_changes_when_renaming_file(self) -> None:
        self.lcov_items_list = '\n'.join(
            [
                'SF:/opensource/oppia/newfilename.ts',
                'LF:10',
                'LH:9',
                'end_of_record',
            ]
        )
        not_fully_covered_files_swap = self.swap(
            check_frontend_test_coverage,
            'NOT_FULLY_COVERED_FILENAMES',
            ['/opensource/oppia/file.ts'],
        )

        with self.exists_swap, self.open_swap, self.print_swap:
            with not_fully_covered_files_swap, self.capture_logging() as logs:
                with self.assertRaisesRegex(SystemExit, '1'):
                    check_frontend_test_coverage.check_coverage_changes()
                self.assertEqual(
                    logs,
                    [
                        '\033[1m/opensource/oppia/newfilename.ts\033[0m seems '
                        'to be not completely tested. Make sure it\'s fully '
                        'covered. Uncovered line numbers unavailable in LCOV '
                        'report.\n\033[1m/opensource/oppia/file.ts\033[0m is '
                        'in the frontend test coverage denylist but it doesn\'t'
                        ' exist anymore. If you have renamed it, please make '
                        'sure to remove the old file path and add the new file '
                        'path in the denylist in the file scripts/'
                        'check_frontend_test_coverage.py.'
                    ],
                )

    def test_fully_covered_filenames_is_sorted(self) -> None:
        self.lcov_items_list = '\n'.join(
            [
                'SF:/opensource/oppia/file.ts',
                'LF:10',
                'LH:9',
                'end_of_record',
                'SF:/opensource/oppia/anotherfile.ts',
                'LF:10',
                'LH:9',
                'end_of_record',
                'SF:node_modules/oppia/thirdfile.ts',
                'LF:10',
                'LH:9',
                'end_of_record',
            ]
        )
        not_fully_covered_files_swap = self.swap(
            check_frontend_test_coverage,
            'NOT_FULLY_COVERED_FILENAMES',
            ['/opensource/oppia/anotherfile.tsfile.ts'],
        )

        check_function_calls = {'sys_exit_is_called': False}
        expected_check_function_calls = {'sys_exit_is_called': False}

        def mock_sys_exit(  # pylint: disable=unused-argument
            error_message: str,
        ) -> None:
            check_function_calls['sys_exit_is_called'] = True

        sys_exit_swap = self.swap(sys, 'exit', mock_sys_exit)
        with sys_exit_swap, self.exists_swap, self.open_swap:
            with self.print_swap, not_fully_covered_files_swap:
                (
                    check_frontend_test_coverage.check_not_fully_covered_filenames_list_is_sorted()
                )
                self.assertEqual(
                    check_function_calls, expected_check_function_calls
                )

    def test_fully_covered_filenames_is_not_sorted(self) -> None:
        self.lcov_items_list = '\n'.join(
            [
                'SF:/opensource/oppia/file.ts',
                'LF:10',
                'LH:9',
                'end_of_record',
                'SF:/opensource/oppia/anotherfile.ts',
                'LF:10',
                'LH:9',
                'end_of_record',
            ]
        )
        not_fully_covered_files_swap = self.swap(
            check_frontend_test_coverage,
            'NOT_FULLY_COVERED_FILENAMES',
            ['/opensource/oppia/file.ts', '/opensource/oppia/anotherfile.ts'],
        )

        with self.exists_swap, self.open_swap, self.print_swap:
            with not_fully_covered_files_swap, self.capture_logging() as logs:
                with self.assertRaisesRegex(SystemExit, '1'):
                    (
                        check_frontend_test_coverage.check_not_fully_covered_filenames_list_is_sorted()
                    )
                self.assertEqual(
                    logs,
                    [
                        'The \033[1mNOT_FULLY_COVERED_FILENAMES\033[0m list '
                        'must be kept in alphabetical order.'
                    ],
                )

    def test_check_if_file_should_be_checked_should_be_checked(self) -> None:
        self.assertTrue(
            check_frontend_test_coverage.check_if_file_should_be_checked(
                '/oppia/file.ts', ['/oppia/file.ts', '/oppia/file2.ts']
            )
        )

    def test_check_if_file_should_be_checked_should_not_be_checked(
        self,
    ) -> None:  # pylint: disable=line-too-long
        self.assertFalse(
            check_frontend_test_coverage.check_if_file_should_be_checked(
                '/oppia/file.ts', ['/oppia/file2.ts']
            )
        )

    def test_check_if_file_should_be_checked_with_no_files_to_check_should_be_checked(
        self,
    ) -> None:  # pylint: disable=line-too-long
        self.assertTrue(
            check_frontend_test_coverage.check_if_file_should_be_checked(
                '/oppia/file.ts', None
            )
        )

    def test_check_if_file_should_be_checked_with_empty_files_to_check_should_not_be_checked(
        self,
    ) -> None:  # pylint: disable=line-too-long
        self.assertFalse(
            check_frontend_test_coverage.check_if_file_should_be_checked(
                '/oppia/file.ts', []
            )
        )

    def test_check_if_file_should_be_checked_with_empty_file_path_should_not_be_checked(
        self,
    ) -> None:  # pylint: disable=line-too-long
        self.assertFalse(
            check_frontend_test_coverage.check_if_file_should_be_checked(
                '', ['/oppia/file.ts']
            )
        )

    def test_check_frontend_test_coverage_with_files_to_check(self) -> None:
        self.lcov_items_list = '\n'.join(
            [
                'SF:/opensource/oppia/file.ts',
                'LF:10',
                'LH:9',
                'end_of_record',
                'SF:/opensource/oppia/file2.ts',
                'LF:10',
                'LH:10',
                'end_of_record',
                'SF:/opensource/oppia/file3.ts',
                'DA:23,0',
                'LF:1',
                'LH:0',
                'end_of_record',
                'SF:/opensource/oppia/file4.ts',
                'DA:84,0',
                'LF:1',
                'LH:0',
                'end_of_record',
            ]
        )
        not_fully_covered_files_swap = self.swap(
            check_frontend_test_coverage,
            'NOT_FULLY_COVERED_FILENAMES',
            ['/opensource/oppia/file.ts', '/opensource/oppia/file2.ts'],
        )

        with self.check_call_swap, self.exists_swap, self.open_swap:
            with not_fully_covered_files_swap, self.capture_logging() as logs:
                with self.assertRaisesRegex(SystemExit, '1'):
                    check_frontend_test_coverage.main(
                        [
                            '--files_to_check=/opensource/oppia/file.ts,'
                            '/opensource/oppia/file3.ts'
                        ]
                    )
                self.assertEqual(
                    logs,
                    [
                        '\x1b[1m/opensource/oppia/file3.ts\x1b[0m seems to be '
                        'not completely tested. Make sure it\'s fully covered. '
                        'Uncovered lines: 23.'
                    ],
                )

    def test_function_calls(self) -> None:
        self.lcov_items_list = '\n'.join(
            [
                'SF:/opensource/oppia/file.ts',
                'LF:10',
                'LH:9',
                'end_of_record',
            ]
        )
        not_fully_covered_files_swap = self.swap(
            check_frontend_test_coverage,
            'NOT_FULLY_COVERED_FILENAMES',
            ['/opensource/oppia/file.ts'],
        )
        with self.check_call_swap, self.exists_swap, self.open_swap:
            with not_fully_covered_files_swap:
                check_frontend_test_coverage.main([])
            self.assertEqual(
                self.check_function_calls, self.expected_check_function_calls
            )
