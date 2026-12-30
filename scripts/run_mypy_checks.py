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

"""MyPy test runner script."""

from __future__ import annotations

import argparse
import os
import re
import subprocess
import sys
import threading
import time

from scripts import common

from typing import Callable, Final, Iterable, List, Optional, Set, Tuple

# List of directories whose files won't be type-annotated ever.
EXCLUDED_DIRECTORIES: Final = [
    'proto_files/',
    'scripts/linters/test_files/',
    'third_party/',
    'venv/',
    '.direnv/',
    # The files in 'build_sources' and 'data' directories can be
    # ignored while type checking, because these files are only
    # used as resources for the tests.
    'core/tests/build_sources/',
    'core/tests/data/',
]

# Files that are known to contain code mypy currently reports as
# unreachable (via --warn-unreachable), due to its inability to
# narrow certain type patterns (see issue #21747). Each file here
# should have (or link to) a tracking "good first issue" to fix the
# narrowing and get removed from this list. Do NOT add a file here
# to silence a *different* kind of mypy error - only unreachable-code
# errors from these files are suppressed; every other mypy error in
# these files, and every error (including new unreachable errors) in
# every other file, still fails the build.
NOT_FULLY_COVERED_FILES_FOR_UNREACHABLE_CODE: Final = [
    'extensions/objects/models/objects.py',
    'core/schema_utils.py',
    'core/domain/email_services.py',
    'core/domain/user_services.py',
    'core/jobs/transforms/validation/base_validation.py',
    'core/domain/user_services_test.py',
    'core/domain/takeout_service_test.py',
    'core/domain/event_services_test.py',
    'core/jobs/batch_jobs/feature_flag_config_model_migration_jobs.py',
]

CONFIG_FILE_PATH: Final = os.path.join('.', 'mypy.ini')
# Targeted --files runs use different import-following settings than full
# runs, so they need a separate MyPy cache directory; sharing one cache
# makes MyPy invalidate and rebuild it whenever switching between runs.
TARGETED_RUN_CACHE_DIR: Final = os.path.join('.', '.mypy_cache', 'files')
# How often to print an elapsed-time progress message while MyPy runs.
PROGRESS_INTERVAL_SECONDS: Final = 10

# Matches lines like:
# core/domain/exp_services.py:672: error: ... [unreachable]
# stubs/yaml/__init__.pyi:9: error: ...
# Also tolerates optional column and end-line:end-column suffixes
# (file.py:LINE:COL: error: ... or file.py:LINE:COL:ENDLINE:ENDCOL: error: ...)
# in case mypy.ini or the invocation ever turns on show_column_numbers/
# show_error_end - the current config doesn't, but the parser shouldn't
# silently go blind if that changes.
_UNREACHABLE_LINE_REGEX: Final = re.compile(
    r'^(?P<filepath>[^:]+\.pyi?):\d+(?::\d+(?::\d+:\d+)?)?: error: '
    r'.* \[unreachable\]\s*$'
)

_PARSER: Final = argparse.ArgumentParser(
    description='Python type checking using mypy script.'
)
_PARSER.add_argument(
    '--files', help='Files to type-check', action='store', nargs='+'
)


def get_mypy_cmd(files: Optional[List[str]]) -> List[str]:
    """Return the appropriate command to be run.

    Args:
        files: Optional[List[str]]. List of files provided to check for MyPy
            type checking, or None if no file is provided explicitly.

    Returns:
        list(str). List of command line arguments.
    """
    mypy_cmd = 'mypy'

    if files:
        cmd = [
            mypy_cmd,
            '--config-file',
            CONFIG_FILE_PATH,
            '--warn-unreachable',
            '--cache-dir',
            TARGETED_RUN_CACHE_DIR,
            # By default, mypy reports errors from all modules it follows
            # while building the import graph, including files not passed on
            # the command line, which makes targeted runs slow and noisy.
            # 'silent' still follows imports so the specified
            # files are type-checked accurately, but suppresses errors from
            # the imported modules, so only the files named on the command
            # line are reported.
            '--follow-imports=silent',
        ] + files
    else:
        excluded_files_regex = '|'.join(EXCLUDED_DIRECTORIES)
        cmd = [
            mypy_cmd,
            '--exclude',
            excluded_files_regex,
            '--config-file',
            CONFIG_FILE_PATH,
            '--warn-unreachable',
            '.',
        ]
    return cmd


def _is_allowlisted(filepath: str) -> bool:
    """Checks whether the given mypy-reported filepath (which may use
    either OS-specific separators) matches an entry in the unreachable-
    code allowlist.
    """
    normalized = filepath.replace(os.sep, '/')
    return normalized in NOT_FULLY_COVERED_FILES_FOR_UNREACHABLE_CODE


_ERROR_LINE_REGEX: Final = re.compile(
    r'^[^:]+\.pyi?:\d+(?::\d+(?::\d+:\d+)?)?: error: '
)
_SUMMARY_LINE_REGEX: Final = re.compile(r'^Found \d+ errors? in \d+ files?')


def filter_and_format_mypy_output(
    mypy_lines: Iterable[str],
    check_stale_entries: bool,
    on_kept_line: Optional[Callable[[str], None]] = None,
) -> Tuple[str, int, bool]:
    """Removes '[unreachable]' error lines that originate from files on
    the allowlist, leaving every other line (including unreachable
    errors from non-allowlisted files) untouched. Also rewrites mypy's
    trailing summary line to reflect the filtered error count, since
    mypy generates that line itself and it would otherwise still show
    the pre-filter count.

    A callback lets the caller stream lines to the user while mypy is
    still running, instead of waiting for the whole (potentially
    multi-minute) run to finish.

    Args:
        mypy_lines: Iterable[str]. The lines of mypy's stdout.
        check_stale_entries: bool. Whether to flag allowlist entries
            that produced no unreachable error this run. Only valid
            when mypy was run against the full repo - a targeted
            `--files` run doesn't scan most allowlisted files at all,
            so their absence from the output means nothing.
        on_kept_line: Optional[Callable[[str], None]]. If provided, it is
            called with every line that survives filtering (including
            the regenerated summary), in order.

    Returns:
        Tuple[str, int, bool]. The filtered output, the count of
        remaining (non-suppressed) per-line errors, and whether any
        allowlisted file's unreachable error was actually suppressed
        during this run.
    """
    kept_lines: List[str] = []
    remaining_error_count = 0
    allowlisted_files_hit: Set[str] = set()

    def emit(line: str) -> None:
        kept_lines.append(line)
        if on_kept_line is not None:
            on_kept_line(line)

    for line in mypy_lines:
        unreachable_match = _UNREACHABLE_LINE_REGEX.match(line)
        if unreachable_match and _is_allowlisted(
            unreachable_match.group('filepath')
        ):
            allowlisted_files_hit.add(
                unreachable_match.group('filepath').replace(os.sep, '/')
            )
            continue
        if _SUMMARY_LINE_REGEX.match(line):
            # Drop mypy's own summary line; we regenerate it below from
            # the errors that actually survived filtering.
            continue
        if _ERROR_LINE_REGEX.match(line):
            remaining_error_count += 1
        emit(line)

    # Flag allowlist entries that no longer produce any unreachable
    # error - these should be removed so the allowlist doesn't quietly
    # accumulate stale, already-fixed entries. Only meaningful on a
    # full-repo run; see the check_stale_entries docstring above.
    if check_stale_entries:
        stale_entries = (
            set(NOT_FULLY_COVERED_FILES_FOR_UNREACHABLE_CODE)
            - allowlisted_files_hit
        )
        if stale_entries:
            remaining_error_count += len(stale_entries)
            stale_entries_str = ', '.join(sorted(stale_entries))
            emit(
                'error: The following files no longer produce unreachable-'
                'code errors and must be removed from '
                'NOT_FULLY_COVERED_FILES_FOR_UNREACHABLE_CODE in '
                f'scripts/run_mypy_checks.py: {stale_entries_str}'
            )

    if remaining_error_count:
        emit(
            f'Found {remaining_error_count} error(s) '
            'after filtering allowlisted unreachable code.'
        )
    else:
        emit(
            'Success: no issues found after filtering '
            'allowlisted unreachable code.'
        )
    return (
        '\n'.join(kept_lines),
        remaining_error_count,
        bool(allowlisted_files_hit),
    )


class _ProgressReporter:
    """Prints elapsed time and the number of errors found so far while
    MyPy runs.

    MyPy produces no output on a clean run until it finishes, so without
    periodic progress the user sees nothing during a full-repo (or
    multi-file) run. On interactive terminals the progress message is
    updated in place on a single line, which is cleared before streamed
    errors are printed so errors stay cleanly grouped together. A lock
    serializes all writes so the timer and the error stream can never
    interleave mid-line.

    Progress is only shown on interactive terminals. Piped or captured
    output (e.g. CI logs) gets no periodic progress at all: the timer's
    lines would only clutter the log and push the streamed errors out of
    view, and CI already shows liveness via the job itself. Streamed
    lines (errors, summaries) are printed in every mode.
    """

    def __init__(self, is_tty: bool) -> None:
        self._lock = threading.Lock()
        self._error_count = 0
        self._start_time = time.monotonic()
        self._stop_event = threading.Event()
        self._progress_line_shown = False
        self._is_tty = is_tty
        self._thread: Optional[threading.Thread] = None

    def start(self) -> None:
        """Starts the background progress thread on TTYs.

        Does nothing when stdout is not a TTY.
        """
        if not self._is_tty:
            return
        self._thread = threading.Thread(
            target=self._report_progress, daemon=True
        )
        self._thread.start()

    def stop(self) -> None:
        """Stops the background thread and clears any progress line."""
        self._stop_event.set()
        if self._thread is not None:
            self._thread.join()
        self.clear_line()

    def print_line(self, line: str, is_error: bool = False) -> None:
        """Prints a line after clearing any in-place progress line.

        The error count is updated under the same lock used to print the
        progress message, so the reporter can never read a stale count and
        print "no errors found yet" after an error line has already been
        printed.

        Args:
            line: str. The line to print.
            is_error: bool. Whether the line is a mypy error line that
                should increment the reported error count.
        """
        with self._lock:
            self._clear_line_locked()
            if is_error:
                self._error_count += 1
            print(line, flush=True)

    def clear_line(self) -> None:
        """Clears the in-place progress line, if one is displayed."""
        with self._lock:
            self._clear_line_locked()

    def _clear_line_locked(self) -> None:
        """Clears the in-place progress line while holding the lock."""
        if self._progress_line_shown:
            print('\r\033[K', end='', flush=True)
            self._progress_line_shown = False

    def _report_progress(self) -> None:
        """Periodically prints progress while MyPy is running."""
        while not self._stop_event.wait(PROGRESS_INTERVAL_SECONDS):
            with self._lock:
                elapsed_seconds = int(time.monotonic() - self._start_time)
                if self._error_count:
                    error_status = f'{self._error_count} error(s) found so far'
                else:
                    error_status = 'no errors found yet'
                message = (
                    f'MyPy type checks still running '
                    f'({elapsed_seconds}s elapsed, {error_status})...'
                )
                # This thread only runs on terminals, which support
                # updating a line in place, so escape sequences never
                # end up in piped or captured output.
                print(f'\r{message}', end='', flush=True)
                self._progress_line_shown = True


def main(args: Optional[List[str]] = None) -> int:
    """Runs the MyPy type checks."""
    parsed_args = _PARSER.parse_args(args=args)

    for directory in common.DIRS_TO_ADD_TO_SYS_PATH:
        # The directories should only be inserted starting at index 1. See
        # https://stackoverflow.com/a/10095099 and
        # https://stackoverflow.com/q/10095037 for more details.
        sys.path.insert(1, directory)

    mypy_cmd = get_mypy_cmd(parsed_args.files)

    if parsed_args.files:
        files_str = ', '.join(parsed_args.files)
        print(
            f'Starting Mypy type checks on the following file(s): {files_str}',
            flush=True,
        )
    else:
        print('Starting Mypy type checks.', flush=True)

    # Setting PYTHONUNBUFFERED makes mypy flush each error as soon as it
    # is found, so the streamed output below shows live progress instead
    # of appearing all at once when the (potentially multi-minute) run
    # ends.
    mypy_env = dict(os.environ)
    mypy_env['PYTHONUNBUFFERED'] = '1'
    progress_reporter = _ProgressReporter(
        is_tty=bool(getattr(sys.stdout, 'isatty', lambda: False)())
    )
    progress_reporter.start()
    try:
        with subprocess.Popen(
            mypy_cmd,
            stdout=subprocess.PIPE,
            # Merge stderr into stdout so that a single pipe is drained while
            # mypy runs. Reading stdout to completion and only then reading
            # stderr could deadlock if mypy filled the stderr pipe first.
            stderr=subprocess.STDOUT,
            env=mypy_env,
        ) as process:
            stdout_pipe = process.stdout
            assert stdout_pipe is not None
            # MyPy cannot narrow an Optional value captured in a
            # closure, so bind a non-optional reference for the
            # generator below to use.
            mypy_stdout = stdout_pipe

            def decoded_stdout_lines() -> Iterable[str]:
                for raw_line in mypy_stdout:
                    yield raw_line.decode('utf-8').rstrip('\r\n')

            def on_kept_line(line: str) -> None:
                is_error = bool(_ERROR_LINE_REGEX.match(line))
                progress_reporter.print_line(line, is_error=is_error)

            # Stream mypy's output so that errors are reported as they
            # are found, rather than only after the whole run completes.
            _, remaining_error_count, suppressed_something = (
                filter_and_format_mypy_output(
                    decoded_stdout_lines(),
                    check_stale_entries=not parsed_args.files,
                    on_kept_line=on_kept_line,
                )
            )
            process.wait()
            mypy_originally_failed = process.returncode != 0
    finally:
        progress_reporter.stop()

    if mypy_originally_failed and not suppressed_something:
        # Mypy failed for a reason we didn't suppress anything for (a
        # bad invocation, a config error, a non-unreachable error type,
        # etc.) - trust mypy's own verdict rather than our error count,
        # since we have no evidence this run's failure has anything to
        # do with the allowlist.
        mypy_check_passed = False
    else:
        mypy_check_passed = remaining_error_count == 0

    if mypy_check_passed:
        print('Mypy type checks successful.')
        return 0
    else:
        print(
            'Mypy type checks unsuccessful. Please fix the errors. '
            'For more information, visit: '
            'https://github.com/oppia/oppia/wiki/Backend-Type-Annotations'
        )
        sys.exit(1)


if __name__ == '__main__':  # pragma: no cover
    main()
