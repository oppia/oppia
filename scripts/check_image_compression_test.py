# coding: utf-8
#
# Copyright 2018 The Oppia Authors. All Rights Reserved.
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

"""Unit tests for scripts/check_image_compression.py."""

from __future__ import annotations

import pathlib
import subprocess
import tempfile

from core.tests import test_utils
from scripts import check_image_compression

from typing import Iterable


class CheckImageCompressionTests(test_utils.GenericTestBase):
    """Tests for the image compression check."""

    def test_reports_all_images_at_or_above_threshold(self) -> None:
        checked: list[str] = []

        def get_size(path: pathlib.Path) -> int:
            checked.append(path.name)
            return 1000

        with tempfile.TemporaryDirectory() as directory:
            paths = [str(pathlib.Path(directory) / 'missing.jpg')]
            for name in ('a file.PNG', 'b.jpg', 'c.jpeg', 'readme.txt'):
                path = pathlib.Path(directory) / name
                path.write_bytes(b'x' * 1010)
                paths.append(str(path))
            with self.swap(
                check_image_compression, 'get_compressed_size', get_size
            ):
                self.assertFalse(check_image_compression.check_images(paths))
            self.assertEqual(checked, ['a file.PNG', 'b.jpg', 'c.jpeg'])

    def test_allows_small_savings_and_larger_output(self) -> None:
        def get_size(path: pathlib.Path) -> int:
            return 1000

        with tempfile.TemporaryDirectory() as directory:
            image = pathlib.Path(directory) / 'image.png'
            with self.swap(
                check_image_compression, 'get_compressed_size', get_size
            ):
                for size in (1009, 1000, 990):
                    image.write_bytes(b'x' * size)
                    self.assertTrue(
                        check_image_compression.check_images([str(image)])
                    )

    def test_compresses_copies_of_the_original_files(self) -> None:
        commands: list[str] = []

        def run_compressor(
            command: list[str], *, check: bool, timeout: int
        ) -> None:
            commands.append(command[0])
            self.assertTrue(check)
            self.assertGreater(timeout, 0)
            output = pathlib.Path(command[-2])
            output.write_bytes(b'compressed')

        with tempfile.TemporaryDirectory() as directory:
            with self.swap(subprocess, 'run', run_compressor):
                for name in ('image.png', 'photo.jpg'):
                    image = pathlib.Path(directory) / name
                    image.write_bytes(b'original image')
                    self.assertEqual(
                        check_image_compression.get_compressed_size(image), 10
                    )
                    self.assertEqual(image.read_bytes(), b'original image')
        self.assertEqual(commands, ['optipng', 'jpegtran'])

    def test_checks_paths_with_spaces_and_newlines(self) -> None:
        def get_changes(command: list[str]) -> bytes:
            self.assertIn('--diff-filter=ACMRT', command)
            self.assertIn('-z', command)
            self.assertEqual(command[-3:], ['base', 'HEAD', '--'])
            return b'a b.png\0c\nd.jpeg\0'

        def check_paths(files: Iterable[str]) -> bool:
            self.assertEqual(list(files), ['a b.png', 'c\nd.jpeg'])
            return False

        with (
            self.swap(subprocess, 'check_output', get_changes),
            self.swap(check_image_compression, 'check_images', check_paths),
        ):
            with self.assertRaises(SystemExit) as error:
                check_image_compression.main('base')
            self.assertEqual(error.exception.code, 1)
