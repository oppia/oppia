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
import threading
import time
from types import TracebackType

from core.tests import test_utils
from scripts import run_mypy_checks

from typing import (
    Dict,
    Final,
    Iterator,
    List,
    Literal,
    Optional,
    Tuple,
    Union,
    cast,
)

PYTHON_CMD: Final = 'python3'
MYPY_SCRIPT_MODULE: Final = 'scripts.run_mypy_checks'

# Fixtures for filter_and_format_mypy_output tests.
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
_EVENT_WAIT_TIMEOUT_SECONDS: Final = 10


class FakeMypyProcess:
    """Fake MyPy subprocess whose output is gated on test events.

    Each step is either a line to yield (encoded as bytes like a real
    stdout pipe) or a threading.Event to wait on before continuing. This
    lets progress tests wait for the reporter to print instead of sleeping
    for a fixed amount of time, which would be flaky on slow CI runners.
    """

    def __init__(
        self,
        steps: List[Union[str, threading.Event]],
        returncode: int = 0,
    ) -> None:
        """Initializes the fake process.

        Args:
            steps: List[Union[str, threading.Event]]. Lines to emit (encoded
                as UTF-8 bytes) or events to wait on before continuing.
            returncode: int. The exit code the process should report.
        """
        self._steps = steps
        self.returncode = returncode
        self.stdout = self._iter_stdout()

    def _iter_stdout(self) -> Iterator[bytes]:
        """Yields output bytes, waiting on events as configured."""
        for step in self._steps:
            if isinstance(step, threading.Event):
                if not step.wait(timeout=_EVENT_WAIT_TIMEOUT_SECONDS):
                    raise AssertionError(
                        'Timed out waiting for expected progress output.'
                    )
            else:
                yield step.encode('utf-8')

    def __enter__(self) -> 'FakeMypyProcess':
        """Enters the context manager and returns this fake process.

        Returns:
            FakeMypyProcess. This process instance.
        """
        return self

    def __exit__(
        self,
        exc_type: Optional[type],
        exc_value: Optional[BaseException],
        traceback: Optional[TracebackType],
    ) -> Literal[False]:
        """Exits the context manager without suppressing exceptions.

        Args:
            exc_type: Optional[type]. Exception type, if any.
            exc_value: Optional[BaseException]. Exception instance, if any.
            traceback: Optional[TracebackType]. Exception traceback, if any.

        Returns:
            Literal[False]. Always False so exceptions propagate.
        """
        del exc_type, exc_value, traceback
        return False

    def wait(self) -> int:
        """Returns the configured process return code.

        Returns:
            int. The configured integer exit code.
        """
        return self.returncode


class ProgressNotifyingStream(io.StringIO):
    """Captures stdout and sets an event when a marker is written."""

    def __init__(
        self, marker: str, event: threading.Event, is_tty: bool = False
    ) -> None:
        """Initializes the stream.

        Args:
            marker: str. Text whose appearance sets the event.
            event: threading.Event. Event to set once the marker is written.
            is_tty: bool. Whether isatty() should report a terminal.
        """
        super().__init__()
        self._marker = marker
        self._event = event
        self._is_tty = is_tty

    def write(self, text: str) -> int:
        """Writes text and sets the event if the marker is present.

        Args:
            text: str. Text to write to the stream.

        Returns:
            int. Number of characters written.
        """
        written = super().write(text)
        if self._marker in text:
            self._event.set()
        return written

    def isatty(self) -> bool:
        """Returns whether this stream should behave like a terminal.

        Returns:
            bool. The configured TTY status.
        """
        return self._is_tty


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

        # Shared by the filter_and_format_mypy_output tests below - treats
        # 'dir1/foo.py' as the sole allowlisted file, matching the
        # _MYPY_OUTPUT_* fixtures above.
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
            './.mypy_cache/files',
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
        """Tests that kept lines reach the callback as soon as they are read
        rather than only after the input stream is exhausted.
        """
        received_lines: List[str] = []
        # Snapshots the callback's contents each time the generator
        # below resumes, so delivery timing can be asserted after the
        # run instead of relying on exceptions raised mid-iteration.
        snapshots: List[List[str]] = []

        def mypy_output_stream() -> Iterator[str]:
            # A suppressed allowlisted unreachable error must never
            # reach the callback.
            yield (
                'dir1/foo.py:12: error: Statement is unreachable  [unreachable]'
            )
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
        """Tests that main() streams mypy output with the expected Popen
        options, environment, and start message.
        """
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
        with (
            self.swap(subprocess, 'Popen', mock_popen),
            self.swap(run_mypy_checks, 'PROGRESS_INTERVAL_SECONDS', 10),
            self.swap(sys, 'stdout', mock_stdout),
        ):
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
        """Tests that main() prints elapsed-time progress during a
        clean run.
        """
        progress_printed = threading.Event()
        mock_stdout = ProgressNotifyingStream(
            'no errors found yet', progress_printed, is_tty=True
        )
        process = FakeMypyProcess(
            [
                progress_printed,
                'Success: no issues found in 5 source files\n',
            ]
        )

        def mock_popen(
            unused_cmd: List[str],
            stdout: Optional[int] = None,
            stderr: Optional[int] = None,
            env: Optional[Dict[str, str]] = None,
        ) -> subprocess.Popen[bytes]:  # pylint: disable=unsubscriptable-object
            del unused_cmd, stdout, stderr, env
            # Here we use cast because FakeMypyProcess mimics the parts of
            # subprocess.Popen used by the script but is not a real Popen.
            return cast('subprocess.Popen[bytes]', process)

        with (
            self.swap(subprocess, 'Popen', mock_popen),
            self.swap(run_mypy_checks, 'PROGRESS_INTERVAL_SECONDS', 0.01),
            self.empty_allowlist_swap,
            self.swap(sys, 'stdout', mock_stdout),
        ):
            result = run_mypy_checks.main(args=[])

        output = mock_stdout.getvalue()
        self.assertEqual(result, 0)
        self.assertIn('Starting Mypy type checks.', output)
        self.assertIn('MyPy type checks still running (', output)
        self.assertIn('no errors found yet)...', output)
        self.assertIn('Success: no issues found in 5 source files', output)

    def test_main_prints_progress_with_errors_found_so_far(self) -> None:
        """Tests that progress messages report errors streamed so far."""
        progress_printed = threading.Event()
        mock_stdout = ProgressNotifyingStream(
            '1 error(s) found so far', progress_printed, is_tty=True
        )
        process = FakeMypyProcess(
            [
                'dir2/bar.py:7: error: Bad  [assignment]\n',
                progress_printed,
                'Found 1 errors in 1 files\n',
            ],
            returncode=1,
        )

        def mock_popen(
            unused_cmd: List[str],
            stdout: Optional[int] = None,
            stderr: Optional[int] = None,
            env: Optional[Dict[str, str]] = None,
        ) -> subprocess.Popen[bytes]:  # pylint: disable=unsubscriptable-object
            del unused_cmd, stdout, stderr, env
            # Here we use cast because FakeMypyProcess mimics the parts of
            # subprocess.Popen used by the script but is not a real Popen.
            return cast('subprocess.Popen[bytes]', process)

        with (
            self.assertRaisesRegex(SystemExit, '1'),
            self.swap(subprocess, 'Popen', mock_popen),
            self.swap(run_mypy_checks, 'PROGRESS_INTERVAL_SECONDS', 0.01),
            self.empty_allowlist_swap,
            self.swap(sys, 'stdout', mock_stdout),
        ):
            run_mypy_checks.main(args=[])

        output = mock_stdout.getvalue()
        self.assertIn('dir2/bar.py:7: error: Bad  [assignment]', output)
        self.assertIn('MyPy type checks still running (', output)
        self.assertIn('1 error(s) found so far)...', output)

    def test_main_updates_progress_line_in_place_on_tty(self) -> None:
        """Tests that progress is rewritten in place and cleared before
        subsequent output when stdout is a TTY.
        """
        progress_printed = threading.Event()
        mock_stdout = ProgressNotifyingStream(
            'no errors found yet', progress_printed, is_tty=True
        )
        process = FakeMypyProcess(
            [
                progress_printed,
                'Success: no issues found in 5 source files\n',
            ]
        )

        def mock_popen(
            unused_cmd: List[str],
            stdout: Optional[int] = None,
            stderr: Optional[int] = None,
            env: Optional[Dict[str, str]] = None,
        ) -> subprocess.Popen[bytes]:  # pylint: disable=unsubscriptable-object
            del unused_cmd, stdout, stderr, env
            # Here we use cast because FakeMypyProcess mimics the parts of
            # subprocess.Popen used by the script but is not a real Popen.
            return cast('subprocess.Popen[bytes]', process)

        with (
            self.swap(subprocess, 'Popen', mock_popen),
            self.swap(run_mypy_checks, 'PROGRESS_INTERVAL_SECONDS', 0.01),
            self.empty_allowlist_swap,
            self.swap(sys, 'stdout', mock_stdout),
        ):
            result = run_mypy_checks.main(args=[])

        output = mock_stdout.getvalue()
        self.assertEqual(result, 0)
        # On a terminal the progress line is rewritten in place with a
        # leading carriage return instead of being printed on new lines.
        self.assertIn('\rMyPy type checks still running (', output)
        # The progress line is cleared before the final line is printed.
        self.assertIn('\r\033[K', output)
        self.assertLess(
            output.index('\r\033[K'),
            output.index('Success: no issues found in 5 source files'),
        )

    def test_progress_reporter_prints_nothing_periodically_without_tty(
        self,
    ) -> None:
        """Tests that no periodic progress is printed when stdout is not a
        TTY (e.g. CI logs), while streamed lines are still printed.
        """
        progress_printed = threading.Event()
        mock_stdout = ProgressNotifyingStream(
            'MyPy type checks still running', progress_printed
        )
        # Constructing the reporter directly lets us verify that no progress
        # thread is started for non-TTY output without needing a slow
        # subprocess.
        reporter = run_mypy_checks._ProgressReporter(  # pylint: disable=protected-access
            is_tty=False
        )

        with (
            self.swap(sys, 'stdout', mock_stdout),
            self.swap(run_mypy_checks, 'PROGRESS_INTERVAL_SECONDS', 0.01),
        ):
            reporter.start()
            # If start() wrongly launched the progress thread, several
            # interval-long ticks would fit in this window and set the event.
            time.sleep(0.1)
            reporter.stop()
            reporter.print_line('dir2/bar.py:7: error: Bad  [assignment]')

        output = mock_stdout.getvalue()
        self.assertFalse(progress_printed.is_set())
        self.assertNotIn('MyPy type checks still running', output)
        # Streaming is unaffected: error lines are still printed promptly.
        self.assertIn('dir2/bar.py:7: error: Bad  [assignment]', output)
