# coding: utf-8
#
# Copyright 2021 The Oppia Authors. All Rights Reserved.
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

"""Tests for MyPy type check runner script."""

from __future__ import annotations

import io
import subprocess
import sys

from core.tests import test_utils
from scripts import run_mypy_checks

from typing import Dict, Final, Iterator, List, Optional, Tuple

PYTHON_CMD: Final = 'python3'
MYPY_SCRIPT_MODULE: Final = 'scripts.run_mypy_checks'

# Fixtures for filter_unreachable_errors_for_allowlisted_files tests.
# 'dir1/foo.py' is the file these tests treat as allowlisted; keep it
# in sync with the ALLOWLISTED_FILES swap set up in setUp().
_MYPY_OUTPUT_WITH_ALLOWLISTED_UNREACHABLE_ERROR: Final = (
    'dir1/foo.py:12: error: Statement is unreachable  [unreachable]\n'
    'Found 1 errors in 1 files (checked 5 source files)\n'
)
_MYPY_OUTPUT_WITH_NON_ALLOWLISTED_UNREACHABLE_ERROR: Final = (
    'dir2/bar.py:7: error: Statement is unreachable  [unreachable]\n'
    'Found 1 errors in 1 files (checked 5 source files)\n'
)
_MYPY_OUTPUT_WITH_PYI_ERROR: Final = (
    'dir2/bar.pyi:9: error: Name "NotARealType" is not defined  '
    '[name-defined]\n'
    'Found 1 errors in 1 files (checked 5 source files)\n'
)
_MYPY_OUTPUT_WITH_ALLOWLISTED_UNREACHABLE_AND_PYI_ERROR: Final = (
    'dir1/foo.py:12: error: Statement is unreachable  [unreachable]\n'
    'dir2/bar.pyi:9: error: Name "NotARealType" is not defined  '
    '[name-defined]\n'
    'Found 2 errors in 2 files (checked 5 source files)\n'
)
_CLEAN_MYPY_OUTPUT: Final = 'Success: no issues found in 5 source files\n'


class Ret:
    """Return object that gives user-prefix error."""

    def __init__(self, cmd_tokens: List[str]) -> None:
        if '--user' in cmd_tokens:
            self.returncode = 0
        else:
            self.returncode = 1

    def communicate(self) -> Tuple[bytes, bytes]:
        """Return user-prefix error as stderr."""
        return b'', b'can\'t combine user with prefix'


class MypyScriptChecks(test_utils.GenericTestBase):
    """Tests for MyPy type check runner script."""

    def setUp(self) -> None:
        super().setUp()
        process_success = subprocess.Popen(
            ['echo', 'test'], stdout=subprocess.PIPE, stderr=subprocess.PIPE
        )

        def mock_popen_success(
            unused_cmd: str,
            stdout: Optional[str] = None,  # pylint: disable=unused-argument
            stdin: Optional[str] = None,  # pylint: disable=unused-argument
            stderr: Optional[str] = None,  # pylint: disable=unused-argument
            env: Optional[str] = None,  # pylint: disable=unused-argument
        ) -> subprocess.Popen[bytes]:  # pylint: disable=unsubscriptable-object
            return process_success

        process_failure = subprocess.Popen(
            ['test'], stdout=subprocess.PIPE, stderr=subprocess.PIPE
        )

        def mock_popen_failure(
            unused_cmd: str,
            stdout: Optional[str] = None,  # pylint: disable=unused-argument
            stdin: Optional[str] = None,  # pylint: disable=unused-argument
            stderr: Optional[str] = None,  # pylint: disable=unused-argument
            env: Optional[str] = None,  # pylint: disable=unused-argument
        ) -> subprocess.Popen[bytes]:  # pylint: disable=unsubscriptable-object
            return process_failure

        self.popen_swap_success = self.swap(
            subprocess, 'Popen', mock_popen_success
        )
        self.popen_swap_failure = self.swap(
            subprocess, 'Popen', mock_popen_failure
        )

        self.directories_swap = self.swap(
            run_mypy_checks, 'EXCLUDED_DIRECTORIES', ['dir1/', 'dir2/']
        )

        # The mocked Popen output ('test\n') has nothing to do with real
        # mypy output, so none of the real allowlist entries would ever
        # show up as "hit" in it. Without this swap, any full-run test
        # using the success/failure mocks below would incorrectly trip
        # the stale-allowlist-entry check, since it'd look like every
        # real allowlisted file stopped producing unreachable errors.
        self.empty_allowlist_swap = self.swap(
            run_mypy_checks, 'NOT_FULLY_COVERED_FILES_FOR_UNREACHABLE_CODE', []
        )

        # Shared by the filter_unreachable_errors_for_allowlisted_files
        # tests below - treats 'dir1/foo.py' as the sole allowlisted
        # file, matching the _MYPY_OUTPUT_* fixtures above.
        self.allowlist_swap = self.swap(
            run_mypy_checks,
            'NOT_FULLY_COVERED_FILES_FOR_UNREACHABLE_CODE',
            ['dir1/foo.py'],
        )

    def test_get_mypy_cmd_without_files(self) -> None:
        expected_cmd = [
            'mypy',
            '--exclude',
            'dir1/|dir2/',
            '--config-file',
            './mypy.ini',
            '--warn-unreachable',
            '.',
        ]
        with self.directories_swap:
            cmd = run_mypy_checks.get_mypy_cmd(None)
            self.assertEqual(cmd, expected_cmd)

    def test_get_mypy_cmd_with_files(self) -> None:
        expected_cmd = [
            'mypy',
            '--config-file',
            './mypy.ini',
            '--warn-unreachable',
            '--cache-dir',
            './.mypy_cache_files',
            # Targeted runs suppress errors from imported modules so that
            # only the files passed on the command line are reported.
            '--follow-imports=silent',
            'file1.py',
            'file2.py',
        ]
        with self.directories_swap:
            cmd = run_mypy_checks.get_mypy_cmd(['file1.py', 'file2.py'])
            self.assertEqual(cmd, expected_cmd)

    def test_running_script_without_mypy_errors(self) -> None:
        with self.popen_swap_success:
            process = subprocess.Popen(
                [PYTHON_CMD, '-m', MYPY_SCRIPT_MODULE], stdout=subprocess.PIPE
            )
            output = process.communicate()
            self.assertEqual(output[0], b'test\n')

    def test_running_script_with_mypy_errors(self) -> None:
        with self.popen_swap_failure:
            process = subprocess.Popen(
                [PYTHON_CMD, '-m', MYPY_SCRIPT_MODULE], stdout=subprocess.PIPE
            )
            output = process.communicate()
            self.assertEqual(output[0], b'')

    def test_main_with_files_without_mypy_errors(self) -> None:
        # No empty_allowlist_swap needed here: passing --files means
        # check_stale_entries is False, so the allowlist is never
        # consulted for this run regardless of its contents.
        with self.popen_swap_success:
            process = run_mypy_checks.main(args=['--files', 'file1.py'])
            self.assertEqual(process, 0)

    def test_main_without_mypy_errors(self) -> None:
        with self.popen_swap_success, self.empty_allowlist_swap:
            process = run_mypy_checks.main(args=[])
            self.assertEqual(process, 0)

    def test_main_with_files_with_mypy_errors(self) -> None:
        with self.assertRaisesRegex(SystemExit, '1'):
            run_mypy_checks.main(args=['--files', 'file1.py'])

    def test_main_failure_due_to_mypy_errors(self) -> None:
        with self.popen_swap_failure, self.empty_allowlist_swap:
            with self.assertRaisesRegex(SystemExit, '1'):
                run_mypy_checks.main(args=[])

    def test_filter_unreachable_errors_suppresses_allowlisted_file(
        self,
    ) -> None:
        with self.allowlist_swap:
            filtered, remaining_error_count, suppressed_something = (
                run_mypy_checks.filter_and_format_mypy_output(
                    _MYPY_OUTPUT_WITH_ALLOWLISTED_UNREACHABLE_ERROR.splitlines(),
                    check_stale_entries=True,
                )
            )
        self.assertNotIn('dir1/foo.py', filtered)
        self.assertEqual(remaining_error_count, 0)
        self.assertTrue(suppressed_something)

    def test_filter_unreachable_errors_keeps_non_allowlisted_file(self) -> None:
        with self.allowlist_swap:
            filtered, remaining_error_count, suppressed_something = (
                run_mypy_checks.filter_and_format_mypy_output(
                    _MYPY_OUTPUT_WITH_NON_ALLOWLISTED_UNREACHABLE_ERROR.splitlines(),
                    check_stale_entries=True,
                )
            )
        self.assertIn('dir2/bar.py', filtered)
        # 'dir1/foo.py' never showed up, so it's flagged stale on top of
        # dir2/bar.py's genuine, non-allowlisted error.
        self.assertEqual(remaining_error_count, 2)
        self.assertFalse(suppressed_something)

    def test_filter_unreachable_errors_flags_stale_allowlist_entry(
        self,
    ) -> None:
        with self.allowlist_swap:
            filtered, remaining_error_count, suppressed_something = (
                run_mypy_checks.filter_and_format_mypy_output(
                    _CLEAN_MYPY_OUTPUT.splitlines(), check_stale_entries=True
                )
            )
        self.assertIn('dir1/foo.py', filtered)
        self.assertIn('must be removed from', filtered)
        self.assertEqual(remaining_error_count, 1)
        self.assertFalse(suppressed_something)

    def test_filter_unreachable_errors_skips_stale_check_for_files_run(
        self,
    ) -> None:
        with self.allowlist_swap:
            filtered, remaining_error_count, suppressed_something = (
                run_mypy_checks.filter_and_format_mypy_output(
                    _CLEAN_MYPY_OUTPUT.splitlines(), check_stale_entries=False
                )
            )
        self.assertNotIn('must be removed from', filtered)
        self.assertEqual(remaining_error_count, 0)
        self.assertFalse(suppressed_something)

    def test_filter_unreachable_errors_keeps_pyi_file_error(self) -> None:
        with self.allowlist_swap:
            filtered, remaining_error_count, suppressed_something = (
                run_mypy_checks.filter_and_format_mypy_output(
                    _MYPY_OUTPUT_WITH_PYI_ERROR.splitlines(),
                    check_stale_entries=True,
                )
            )
        self.assertIn('dir2/bar.pyi', filtered)
        # 'dir1/foo.py' never showed up in this run either, so it's
        # flagged stale on top of dir2/bar.pyi's genuine error - same
        # pattern as test_filter_unreachable_errors_keeps_non_allowlisted_file.
        self.assertEqual(remaining_error_count, 2)
        self.assertFalse(suppressed_something)

    def test_filter_unreachable_errors_pyi_error_not_masked_by_suppressed_allowlisted_error(
        self,
    ) -> None:
        with self.allowlist_swap:
            filtered, remaining_error_count, suppressed_something = (
                run_mypy_checks.filter_and_format_mypy_output(
                    _MYPY_OUTPUT_WITH_ALLOWLISTED_UNREACHABLE_AND_PYI_ERROR.splitlines(),
                    check_stale_entries=True,
                )
            )
        self.assertNotIn('dir1/foo.py', filtered)
        self.assertIn('dir2/bar.pyi', filtered)
        self.assertTrue(suppressed_something)
        self.assertEqual(remaining_error_count, 1)
        self.assertNotIn('Success: no issues found', filtered)

    def test_filter_and_format_delivers_kept_lines_before_exhaustion(
        self,
    ) -> None:
        received_lines: List[str] = []
        # Snapshots the callback's contents each time the generator
        # below resumes, so delivery timing can be asserted after the
        # run instead of relying on exceptions raised mid-iteration.
        snapshots: List[List[str]] = []

        def mypy_output_stream() -> Iterator[str]:
            # A suppressed allowlisted unreachable error must never
            # reach the callback.
            yield 'dir1/foo.py:12: error: Statement is unreachable  [unreachable]'
            snapshots.append(list(received_lines))
            # This retained error must already have reached the
            # callback before the caller asks for the next line.
            # Buffered delivery (emitting everything only once the
            # iterator is exhausted) would leave this snapshot empty.
            yield 'dir2/bar.py:7: error: Incompatible types  [assignment]'
            snapshots.append(list(received_lines))
            # MyPy's own summary is dropped; the regenerated summary
            # is only emitted after the iterator is exhausted, so the
            # callback must still hold just the retained error here.
            yield 'Found 2 errors in 2 files (checked 5 source files)'
            snapshots.append(list(received_lines))

        with self.allowlist_swap:
            filtered, remaining_error_count, suppressed_something = (
                run_mypy_checks.filter_and_format_mypy_output(
                    mypy_output_stream(),
                    check_stale_entries=False,
                    on_kept_line=received_lines.append,
                )
            )
        # The suppressed line wasn't delivered before the next yield.
        self.assertEqual(snapshots[0], [])
        # The retained line was delivered before the next yield.
        self.assertEqual(len(snapshots[1]), 1)
        self.assertIn('dir2/bar.py', snapshots[1][0])
        # MyPy's dropped summary wasn't delivered either.
        self.assertEqual(snapshots[2], snapshots[1])
        # The regenerated summary arrives last, after exhaustion.
        self.assertEqual(
            received_lines[-1],
            'Found 1 error(s) after filtering allowlisted unreachable code.',
        )
        self.assertEqual(filtered, '\n'.join(received_lines))
        self.assertEqual(remaining_error_count, 1)
        self.assertTrue(suppressed_something)

    def test_main_passes_streaming_popen_options_and_prints_start_message(
        self,
    ) -> None:
        process = subprocess.Popen(
            ['echo', 'Success: no issues found in 5 source files'],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
        )
        captured_stdout: List[Optional[int]] = []
        captured_stderr: List[Optional[int]] = []
        captured_env: Dict[str, str] = {}

        def mock_popen(
            unused_cmd: List[str],
            stdout: Optional[int] = None,
            stderr: Optional[int] = None,
            env: Optional[Dict[str, str]] = None,
        ) -> subprocess.Popen[bytes]:  # pylint: disable=unsubscriptable-object
            del unused_cmd
            captured_stdout.append(stdout)
            captured_stderr.append(stderr)
            if env is not None:
                captured_env.update(env)
            return process

        mock_stdout = io.StringIO()
        with self.swap(subprocess, 'Popen', mock_popen), self.swap(
            run_mypy_checks, 'PROGRESS_INTERVAL_SECONDS', 10
        ), self.swap(sys, 'stdout', mock_stdout):
            result = run_mypy_checks.main(args=['--files', 'file1.py'])

        self.assertEqual(result, 0)
        self.assertEqual(captured_stdout, [subprocess.PIPE])
        self.assertEqual(captured_stderr, [subprocess.STDOUT])
        self.assertEqual(captured_env['PYTHONUNBUFFERED'], '1')
        self.assertIn(
            'Starting Mypy type checks on the following file(s): file1.py',
            mock_stdout.getvalue(),
        )

    def test_main_prints_progress_on_clean_run(self) -> None:
        process = subprocess.Popen(
            [
                'sh',
                '-c',
                'sleep 0.1; echo Success: no issues found in 5 source files',
            ],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
        )

        def mock_popen(
            unused_cmd: List[str],
            stdout: Optional[int] = None,
            stderr: Optional[int] = None,
            env: Optional[Dict[str, str]] = None,
        ) -> subprocess.Popen[bytes]:  # pylint: disable=unsubscriptable-object
            del unused_cmd, stdout, stderr, env
            return process

        mock_stdout = io.StringIO()
        with self.swap(subprocess, 'Popen', mock_popen), self.swap(
            run_mypy_checks, 'PROGRESS_INTERVAL_SECONDS', 0.01
        ), self.empty_allowlist_swap, self.swap(sys, 'stdout', mock_stdout):
            result = run_mypy_checks.main(args=[])

        output = mock_stdout.getvalue()
        self.assertEqual(result, 0)
        self.assertIn('Starting Mypy type checks.', output)
        self.assertIn('MyPy type checks still running (', output)
        self.assertIn('no errors found yet)...', output)
        self.assertIn('Success: no issues found in 5 source files', output)

    def test_main_prints_progress_with_errors_found_so_far(self) -> None:
        process = subprocess.Popen(
            [
                'sh',
                '-c',
                'sleep 0.05; '
                'echo "dir2/bar.py:7: error: Bad  [assignment]"; '
                'sleep 0.1; echo "Found 1 errors in 1 files"',
            ],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
        )

        def mock_popen(
            unused_cmd: List[str],
            stdout: Optional[int] = None,
            stderr: Optional[int] = None,
            env: Optional[Dict[str, str]] = None,
        ) -> subprocess.Popen[bytes]:  # pylint: disable=unsubscriptable-object
            del unused_cmd, stdout, stderr, env
            return process

        mock_stdout = io.StringIO()
        with self.assertRaisesRegex(SystemExit, '1'), self.swap(
            subprocess, 'Popen', mock_popen
        ), self.swap(
            run_mypy_checks, 'PROGRESS_INTERVAL_SECONDS', 0.01
        ), self.empty_allowlist_swap, self.swap(
            sys, 'stdout', mock_stdout
        ):
            run_mypy_checks.main(args=[])

        output = mock_stdout.getvalue()
        self.assertIn('dir2/bar.py:7: error: Bad  [assignment]', output)
        self.assertIn('MyPy type checks still running (', output)
        self.assertIn('1 error(s) found so far)...', output)
