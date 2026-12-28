# coding: utf-8
#
# Copyright 2026 The Oppia Authors. All Rights Reserved.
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

"""Remove locale keys after they have been removed from en.json and qqq.json.

Run from the repository root with python -m scripts.cleanup_i18n_keys.
"""

from __future__ import annotations

import json
import pathlib

LOCALE_DIRECTORY = pathlib.Path('assets', 'i18n')


def cleanup(locale_directory: pathlib.Path) -> None:
    """Preview and confirm removal of keys missing from both references.

    Args:
        locale_directory: pathlib.Path. The directory containing locale JSON files.
    """
    english_path = locale_directory / 'en.json'
    documentation_path = locale_directory / 'qqq.json'
    english_keys = set(json.loads(english_path.read_text(encoding='utf-8')))
    documented_keys = set(
        json.loads(documentation_path.read_text(encoding='utf-8')))
    reference_keys = english_keys | documented_keys

    single_references = (
        (english_keys - documented_keys, english_path.name),
        (documented_keys - english_keys, documentation_path.name),
    )
    messages: list[str] = []
    changes: dict[pathlib.Path, dict[str, str]] = {}
    for locale_path in sorted(locale_directory.glob('*.json')):
        if locale_path in (english_path, documentation_path):
            continue
        locale: dict[str, str] = json.loads(
            locale_path.read_text(encoding='utf-8'))
        for keys, source in single_references:
            messages.extend(
                f'{locale_path.name}: Keeping {key} (present in {source}).'
                for key in sorted(locale.keys() & keys)
            )

        remove_keys = locale.keys() - reference_keys
        if not remove_keys:
            continue
        removed_names = ', '.join(sorted(remove_keys))
        messages.append(f'{locale_path.name}: Remove {removed_names}')
        changes[locale_path] = {
            key: value for key, value in locale.items()
            if key not in remove_keys
        }

    for message in messages:
        print(message)
    if not changes:
        print('No locale keys to remove.')
        return
    if input('Apply these changes? [y/N] ').strip().lower() != 'y':
        print('No files changed.')
        return
    for locale_path, locale in changes.items():
        locale_path.write_text(
            json.dumps(locale, ensure_ascii=False, indent=2) + '\n',
            encoding='utf-8', newline='\n')


def main() -> None:
    """Run the cleanup against the repository's locale directory."""
    cleanup(LOCALE_DIRECTORY)


if __name__ == '__main__':  # pragma: no cover
    main()
