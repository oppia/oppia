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

"""Tests for the confirmed cleanup of obsolete locale keys."""

from __future__ import annotations

import contextlib
import io
import json
import pathlib
import tempfile
import unittest
from unittest import mock

from scripts import cleanup_i18n_keys


class CleanupI18nKeysTests(unittest.TestCase):
    """Test the cleanup with isolated copies of locale files."""

    def setUp(self) -> None:
        super().setUp()
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.locale_dir = pathlib.Path(directory.name)
        self.locales = {
            'en.json': {'shared': 'Shared', 'english_only': 'English'},
            'qqq.json': {'shared': 'Shared context', 'documented': 'Context'},
            'fr.json': {
                'shared': 'Partagé', 'obsolete': 'Ancien',
                'english_only': 'Anglais', 'documented': 'Contexte',
            },
            'es.json': {'shared': 'Común', 'stale': 'Anterior'},
            'de.json': {'shared': 'Gemeinsam'},
        }
        for name, locale in self.locales.items():
            (self.locale_dir / name).write_text(
                json.dumps(locale, ensure_ascii=False) + '\n',
                encoding='utf-8',
            )
        self.original = self.snapshot()

    def snapshot(self) -> dict[str, bytes]:
        """Read the exact contents of the fixture files."""
        return {
            path.name: path.read_bytes()
            for path in self.locale_dir.glob('*.json')
        }

    def test_decline_leaves_files_unchanged_and_prints_plan(self) -> None:
        output = io.StringIO()
        with contextlib.redirect_stdout(output), mock.patch(
            'builtins.input', return_value='n'
        ) as confirm:
            cleanup_i18n_keys.cleanup(self.locale_dir)

        confirm.assert_called_once()
        self.assertIn('es.json: Remove stale', output.getvalue())
        self.assertIn('fr.json: Remove obsolete', output.getvalue())
        self.assertIn(
            'fr.json: Keeping english_only (present in en.json).',
            output.getvalue(),
        )
        self.assertIn(
            'fr.json: Keeping documented (present in qqq.json).',
            output.getvalue(),
        )
        self.assertEqual(self.snapshot(), self.original)

    def test_confirmation_removes_only_keys_missing_from_both_files(self) -> None:
        def confirm(_prompt: str) -> str:
            self.assertEqual(self.snapshot(), self.original)
            return ' Y '

        with contextlib.redirect_stdout(io.StringIO()), mock.patch(
            'builtins.input', side_effect=confirm
        ):
            cleanup_i18n_keys.cleanup(self.locale_dir)

        updated = self.snapshot()
        for name in ('en.json', 'qqq.json', 'de.json'):
            self.assertEqual(updated[name], self.original[name])
        self.assertEqual(json.loads(updated['es.json']), {'shared': 'Común'})
        self.assertEqual(json.loads(updated['fr.json']), {
            'shared': 'Partagé', 'english_only': 'Anglais',
            'documented': 'Contexte',
        })
        self.assertIn('Partagé'.encode('utf-8'), updated['fr.json'])
        output = io.StringIO()
        with contextlib.redirect_stdout(output), mock.patch(
            'builtins.input'
        ) as unexpected_confirmation:
            cleanup_i18n_keys.cleanup(self.locale_dir)
        unexpected_confirmation.assert_not_called()
        self.assertIn('No locale keys to remove.', output.getvalue())
        self.assertEqual(self.snapshot(), updated)

    def test_invalid_locale_leaves_all_files_unchanged(self) -> None:
        (self.locale_dir / 'zz.json').write_text('{', encoding='utf-8')
        before = self.snapshot()
        output = io.StringIO()
        with contextlib.redirect_stdout(output), mock.patch(
            'builtins.input'
        ) as confirm, self.assertRaises(json.JSONDecodeError):
            cleanup_i18n_keys.cleanup(self.locale_dir)
        confirm.assert_not_called()
        self.assertEqual(output.getvalue(), '')
        self.assertEqual(self.snapshot(), before)

    def test_main_uses_the_repository_locale_directory(self) -> None:
        with mock.patch.object(cleanup_i18n_keys, 'cleanup') as cleanup:
            cleanup_i18n_keys.main()
        cleanup.assert_called_once_with(pathlib.Path('assets', 'i18n'))
