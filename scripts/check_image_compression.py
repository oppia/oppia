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

"""Check how much lossless compression saves on images in a pull request."""

from __future__ import annotations

import os
import pathlib
import subprocess
import sys
import tempfile

from typing import Iterable


def get_compressed_size(image: pathlib.Path) -> int:
    """Returns the size in bytes of a losslessly optimized copy.

    Args:
        image: Path. The PNG or JPEG to check.

    Returns:
        int. The compressed size in bytes.
    """
    with tempfile.TemporaryDirectory() as directory:
        output = pathlib.Path(directory) / ('compressed' + image.suffix)
        if image.suffix.lower() == '.png':
            command = [
                'optipng',
                '-quiet',
                '-out',
                str(output),
                str(image.absolute()),
            ]
        else:
            command = [
                'jpegtran',
                '-copy',
                'all',
                '-optimize',
                '-outfile',
                str(output),
                str(image.absolute()),
            ]
        subprocess.run(command, check=True, timeout=120)
        return output.stat().st_size


def check_images(files: Iterable[str]) -> bool:
    """Checks changed images without editing the working tree.

    Args:
        files: iterable(str). The paths changed in the pull request.

    Returns:
        bool. Whether each image is within 1% of its optimized size.
    """
    passed = True
    for filename in files:
        image = pathlib.Path(filename)
        if image.suffix.lower() not in ('.png', '.jpg', '.jpeg'):
            continue
        if image.is_symlink() or not image.is_file():
            continue
        original = image.stat().st_size
        compressed = get_compressed_size(image)
        print(
            f'{filename!r}: {original} bytes before, '
            f'{compressed} bytes after compression.'
        )
        if original * 100 >= compressed * 101:
            passed = False
            if image.suffix.lower() == '.png':
                print('Run optipng on this file and commit the optimized PNG.')
            else:
                print(
                    'Run jpegtran -copy all -optimize -outfile OUTPUT INPUT '
                    'and replace this JPEG with the output.'
                )
    return passed


def main(base_sha: str) -> None:
    """Checks PNGs and JPEGs added or changed since the base commit.

    Args:
        base_sha: str. The base commit used to merge the pull request.
    """
    changed_files = subprocess.check_output(
        [
            'git',
            'diff',
            '--name-only',
            '-z',
            '--diff-filter=ACMRT',
            base_sha,
            'HEAD',
            '--',
        ]
    )
    if not check_images(os.fsdecode(changed_files).rstrip('\0').split('\0')):
        sys.exit(1)


if __name__ == '__main__':  # pragma: no cover
    main(sys.argv[1])
