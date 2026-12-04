# Copyright 2024 The Oppia Authors. All Rights Reserved.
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

"""Unit tests for scripts/purge_css_after_build.py."""

from __future__ import annotations

import builtins
import glob
import json
import os
import shutil
import subprocess
import tempfile

from core.tests import test_utils
from scripts import purge_css_after_build


class PurgeCssAfterBuildTests(test_utils.GenericTestBase):
    """Tests for purge_css_after_build.py."""

    def test_main_returns_when_build_dir_does_not_exist(self) -> None:
        exists_swap = self.swap_with_checks(
            os.path,
            'exists',
            lambda path: False,
            expected_args=[('build',)],
        )
        glob_swap = self.swap(
            glob,
            'glob',
            lambda pattern: self.fail(
                'glob should not be called when build dir is missing.'
            ),
        )
        with exists_swap, glob_swap:
            purge_css_after_build.main()

    def test_main_returns_when_no_css_files_found(self) -> None:
        exists_swap = self.swap(os.path, 'exists', lambda path: True)
        glob_swap = self.swap(glob, 'glob', lambda pattern: [])
        temp_dir_swap = self.swap(
            tempfile,
            'TemporaryDirectory',
            lambda: self.fail(
                'TemporaryDirectory should not be used when there are no '
                'CSS files.'
            ),
        )
        with exists_swap, glob_swap, temp_dir_swap:
            purge_css_after_build.main()

    def test_main_runs_purgecss_and_copies_output(self) -> None:
        build_dir = 'build'
        css_files = [
            os.path.join(build_dir, 'vendor-styles.abc.css'),
            os.path.join(build_dir, 'styles.def.css'),
        ]
        glob_results = {
            os.path.join(build_dir, 'vendor-styles.*.css'): [css_files[0]],
            os.path.join(build_dir, 'styles.*.css'): [css_files[1]],
        }

        def mock_glob(pattern: str) -> list[str]:
            return glob_results[pattern]

        captured_config: dict[str, object] = {}
        copied: list[tuple[str, str]] = []

        class MockTempDir:
            def __enter__(self) -> str:
                return '/tmp/purge'

            def __exit__(
                self,
                exc_type: object,
                exc_val: object,
                exc_tb: object,
            ) -> None:
                return None

        def mock_run(
            cmd: list[str],
            check: bool,
            stdout: int,
            stderr: int,
        ) -> subprocess.CompletedProcess[bytes]:
            self.assertFalse(check)
            self.assertEqual(stdout, subprocess.PIPE)
            self.assertEqual(stderr, subprocess.PIPE)
            self.assertEqual(
                cmd,
                [
                    'npx',
                    '--yes',
                    purge_css_after_build.PURGE_CSS_PACKAGE,
                    '--config',
                    os.path.relpath(
                        '/tmp/purge/purgecss.config.json', os.getcwd()
                    ),
                ],
            )
            with open(real_config_path, encoding='utf-8') as f:
                captured_config.update(json.load(f))
            return subprocess.CompletedProcess(cmd, 0, b'', b'')

        def mock_exists(path: str) -> bool:
            if path == build_dir:
                return True
            return path in {
                os.path.join('/tmp/purge/out', 'vendor-styles.abc.css'),
                os.path.join('/tmp/purge/out', 'styles.def.css'),
            }

        def mock_copyfile(src: str, dst: str) -> None:
            copied.append((src, dst))

        makedirs_calls: list[str] = []

        def mock_makedirs(path: str) -> None:
            makedirs_calls.append(path)

        exists_swap = self.swap(os.path, 'exists', mock_exists)
        glob_swap = self.swap(glob, 'glob', mock_glob)
        tempdir_swap = self.swap(
            tempfile, 'TemporaryDirectory', lambda: MockTempDir()
        )
        makedirs_swap = self.swap(os, 'makedirs', mock_makedirs)
        run_swap = self.swap(subprocess, 'run', mock_run)
        copy_swap = self.swap(shutil, 'copyfile', mock_copyfile)
        abspath_swap = self.swap(os.path, 'abspath', lambda p: '/abs/' + p)

        # Use a real temp file for config writing/reading.
        real_tmp = (
            tempfile.NamedTemporaryFile(  # pylint: disable=consider-using-with
                mode='w', delete=False, suffix='.json'
            )
        )
        real_tmp.close()
        real_config_path = real_tmp.name
        real_open = builtins.open

        def mock_open_real(
            path: str, mode: str = 'r', encoding: str | None = None
        ):
            if path == '/tmp/purge/purgecss.config.json':
                return real_open(real_config_path, mode, encoding=encoding)
            return real_open(path, mode, encoding=encoding)

        open_swap = self.swap(builtins, 'open', mock_open_real)

        try:
            with exists_swap, glob_swap, tempdir_swap, makedirs_swap:
                with run_swap, copy_swap, open_swap, abspath_swap:
                    purge_css_after_build.main()
        finally:
            if os.path.exists(real_config_path):
                os.remove(real_config_path)

        self.assertEqual(makedirs_calls, ['/tmp/purge/out'])
        self.assertEqual(
            captured_config['safelist'], purge_css_after_build.SAFELIST
        )
        self.assertEqual(
            captured_config['css'],
            ['/abs/' + css_files[0], '/abs/' + css_files[1]],
        )
        self.assertEqual(
            captured_config['content'],
            [
                '/abs/' + os.path.join(build_dir, '**', '*.html'),
                '/abs/' + os.path.join(build_dir, '**', '*.js'),
            ],
        )
        self.assertEqual(captured_config['output'], '/tmp/purge/out')
        self.assertEqual(
            copied,
            [
                (
                    os.path.join('/tmp/purge/out', 'vendor-styles.abc.css'),
                    css_files[0],
                ),
                (
                    os.path.join('/tmp/purge/out', 'styles.def.css'),
                    css_files[1],
                ),
            ],
        )

    def test_main_prints_error_when_purgecss_fails(self) -> None:
        build_dir = 'build'
        css_file = os.path.join(build_dir, 'styles.abc.css')

        class MockTempDir:
            def __enter__(self) -> str:
                return '/tmp/purge'

            def __exit__(
                self,
                exc_type: object,
                exc_val: object,
                exc_tb: object,
            ) -> None:
                return None

        def mock_run(
            cmd: list[str],
            check: bool,
            stdout: int,
            stderr: int,
        ) -> subprocess.CompletedProcess[bytes]:
            return subprocess.CompletedProcess(cmd, 1, b'', b'boom')

        printed: list[str] = []
        real_open = builtins.open
        real_tmp = (
            tempfile.NamedTemporaryFile(  # pylint: disable=consider-using-with
                mode='w', delete=False, suffix='.json'
            )
        )
        real_tmp.close()
        real_config_path = real_tmp.name

        def mock_open_real(
            path: str, mode: str = 'r', encoding: str | None = None
        ):
            if path == '/tmp/purge/purgecss.config.json':
                return real_open(real_config_path, mode, encoding=encoding)
            return real_open(path, mode, encoding=encoding)

        exists_swap = self.swap(
            os.path, 'exists', lambda path: path == build_dir
        )
        glob_swap = self.swap(
            glob,
            'glob',
            lambda pattern: [css_file] if 'styles.*.css' in pattern else [],
        )
        tempdir_swap = self.swap(
            tempfile, 'TemporaryDirectory', lambda: MockTempDir()
        )
        makedirs_swap = self.swap(os, 'makedirs', lambda path: None)
        run_swap = self.swap(subprocess, 'run', mock_run)
        copy_swap = self.swap(
            shutil,
            'copyfile',
            lambda src, dst: self.fail(
                'copyfile should not be called on failure.'
            ),
        )
        open_swap = self.swap(builtins, 'open', mock_open_real)
        abspath_swap = self.swap(os.path, 'abspath', lambda p: p)
        print_swap = self.swap_with_checks(
            builtins,
            'print',
            lambda msg: printed.append(msg),
            expected_args=[('PurgeCSS failed: boom',)],
        )

        try:
            with exists_swap, glob_swap, tempdir_swap, makedirs_swap:
                with run_swap, copy_swap, open_swap, abspath_swap, print_swap:
                    purge_css_after_build.main()
        finally:
            if os.path.exists(real_config_path):
                os.remove(real_config_path)

        self.assertEqual(printed, ['PurgeCSS failed: boom'])

    def test_main_prints_error_when_subprocess_raises(self) -> None:
        build_dir = 'build'
        css_file = os.path.join(build_dir, 'styles.abc.css')

        class MockTempDir:
            def __enter__(self) -> str:
                return '/tmp/purge'

            def __exit__(
                self,
                exc_type: object,
                exc_val: object,
                exc_tb: object,
            ) -> None:
                return None

        def mock_run(
            cmd: list[str],
            check: bool,
            stdout: int,
            stderr: int,
        ) -> subprocess.CompletedProcess[bytes]:
            raise OSError('no npx')

        printed: list[str] = []
        real_open = builtins.open
        real_tmp = (
            tempfile.NamedTemporaryFile(  # pylint: disable=consider-using-with
                mode='w', delete=False, suffix='.json'
            )
        )
        real_tmp.close()
        real_config_path = real_tmp.name

        def mock_open_real(
            path: str, mode: str = 'r', encoding: str | None = None
        ):
            if path == '/tmp/purge/purgecss.config.json':
                return real_open(real_config_path, mode, encoding=encoding)
            return real_open(path, mode, encoding=encoding)

        exists_swap = self.swap(
            os.path, 'exists', lambda path: path == build_dir
        )
        glob_swap = self.swap(
            glob,
            'glob',
            lambda pattern: [css_file] if 'styles.*.css' in pattern else [],
        )
        tempdir_swap = self.swap(
            tempfile, 'TemporaryDirectory', lambda: MockTempDir()
        )
        makedirs_swap = self.swap(os, 'makedirs', lambda path: None)
        run_swap = self.swap(subprocess, 'run', mock_run)
        copy_swap = self.swap(
            shutil,
            'copyfile',
            lambda src, dst: self.fail(
                'copyfile should not be called on exception.'
            ),
        )
        open_swap = self.swap(builtins, 'open', mock_open_real)
        abspath_swap = self.swap(os.path, 'abspath', lambda p: p)
        print_swap = self.swap_with_checks(
            builtins,
            'print',
            lambda msg: printed.append(msg),
            expected_args=[('Error running purgecss: no npx',)],
        )

        try:
            with exists_swap, glob_swap, tempdir_swap, makedirs_swap:
                with run_swap, copy_swap, open_swap, abspath_swap, print_swap:
                    purge_css_after_build.main()
        finally:
            if os.path.exists(real_config_path):
                os.remove(real_config_path)

        self.assertEqual(printed, ['Error running purgecss: no npx'])

    def test_main_skips_copy_when_purged_file_missing(self) -> None:
        build_dir = 'build'
        css_file = os.path.join(build_dir, 'styles.abc.css')

        class MockTempDir:
            def __enter__(self) -> str:
                return '/tmp/purge'

            def __exit__(
                self,
                exc_type: object,
                exc_val: object,
                exc_tb: object,
            ) -> None:
                return None

        def mock_run(
            cmd: list[str],
            check: bool,
            stdout: int,
            stderr: int,
        ) -> subprocess.CompletedProcess[bytes]:
            return subprocess.CompletedProcess(cmd, 0, b'ok', b'')

        real_open = builtins.open
        real_tmp = (
            tempfile.NamedTemporaryFile(  # pylint: disable=consider-using-with
                mode='w', delete=False, suffix='.json'
            )
        )
        real_tmp.close()
        real_config_path = real_tmp.name

        def mock_open_real(
            path: str, mode: str = 'r', encoding: str | None = None
        ):
            if path == '/tmp/purge/purgecss.config.json':
                return real_open(real_config_path, mode, encoding=encoding)
            return real_open(path, mode, encoding=encoding)

        def mock_exists(path: str) -> bool:
            if path == build_dir:
                return True
            if path == os.path.join('/tmp/purge/out', 'styles.abc.css'):
                return False
            return False

        copied: list[tuple[str, str]] = []
        exists_swap = self.swap(os.path, 'exists', mock_exists)
        glob_swap = self.swap(
            glob,
            'glob',
            lambda pattern: [css_file] if 'styles.*.css' in pattern else [],
        )
        tempdir_swap = self.swap(
            tempfile, 'TemporaryDirectory', lambda: MockTempDir()
        )
        makedirs_swap = self.swap(os, 'makedirs', lambda path: None)
        run_swap = self.swap(subprocess, 'run', mock_run)
        copy_swap = self.swap(
            shutil, 'copyfile', lambda src, dst: copied.append((src, dst))
        )
        open_swap = self.swap(builtins, 'open', mock_open_real)
        abspath_swap = self.swap(os.path, 'abspath', lambda p: p)

        try:
            with exists_swap, glob_swap, tempdir_swap, makedirs_swap:
                with run_swap, copy_swap, open_swap, abspath_swap:
                    purge_css_after_build.main()
        finally:
            if os.path.exists(real_config_path):
                os.remove(real_config_path)

        self.assertEqual(copied, [])
