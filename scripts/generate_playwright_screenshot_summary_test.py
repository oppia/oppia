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

"""Tests for the Playwright screenshot diagnostics summary."""

from __future__ import annotations

import io
import json
import os
import pathlib
import tempfile
import unittest
from unittest import mock

from scripts import generate_playwright_screenshot_summary as summary


def make_manifest(
    project: str = 'prod-desktop',
    retry: int = 0,
) -> summary.DiagnosticsManifest:
    """Creates a diagnostics manifest for testing.

    Args:
        project: str. Playwright project name.
        retry: int. Test retry number.

    Returns:
        summary.DiagnosticsManifest. Test diagnostics manifest.
    """
    return {
        'tests': [
            {
                'test': 'Example test',
                'project': project,
                'retry': retry,
                'comparisons': [
                    {
                        'snapshotName': 'probe',
                        'images': {
                            'expected': '%s/probe-expected.png' % project,
                            'actual': '%s/probe-actual.png' % project,
                            'diff': '%s/probe-diff.png' % project,
                        },
                    }
                ],
            }
        ],
    }


class ScreenshotSummaryTests(unittest.TestCase):
    def test_groups_desktop_and_mobile(self) -> None:
        manifest = make_manifest()

        manifest['tests'].extend(make_manifest('prod-mobile')['tests'])

        result = summary.render_summary(
            manifest,
            'https://example.invalid/results',
            'Example suite',
            'Both',
        )

        self.assertIn('prod-desktop', result)
        self.assertIn('prod-mobile', result)
        self.assertIn('prod-desktop/probe-expected.png', result)
        self.assertIn('prod-mobile/probe-diff.png', result)
        self.assertIn(
            '[Download Playwright results](https://example.invalid/results)',
            result,
        )

    def test_empty_manifest(self) -> None:
        self.assertEqual(
            summary.render_summary({'tests': []}, '', '', ''),
            '',
        )

    def test_test_without_comparisons(self) -> None:
        manifest = make_manifest()
        manifest['tests'][0]['comparisons'] = []

        self.assertEqual(
            summary.render_summary(manifest, '', '', ''),
            '',
        )

    def test_missing_images_and_artifact(self) -> None:
        manifest = make_manifest()
        del manifest['tests'][0]['comparisons'][0]['images']['diff']

        result = summary.render_summary(manifest, '', '', '')

        self.assertIn('Diff: N/A', result)
        self.assertIn('artifact unavailable', result)
        self.assertNotIn('[Download Playwright results]', result)

    def test_retry_and_previous_image(self) -> None:
        manifest = make_manifest(retry=1)

        manifest['tests'][0]['comparisons'][0]['images']['previous'] = (
            'probe-previous.png'
        )

        result = summary.render_summary(manifest, '', '', '')

        self.assertIn('Retry: 1', result)
        self.assertIn('probe-previous.png', result)

    def test_missing_manifest_does_not_create_summary(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            root = pathlib.Path(directory)
            output = root / 'summary.md'

            with mock.patch.dict(
                os.environ,
                {
                    'PLAYWRIGHT_SCREENSHOT_DIAGNOSTICS_PATH': str(
                        root / 'missing.json'
                    ),
                    'GITHUB_STEP_SUMMARY': str(output),
                },
            ):
                summary.main()

            self.assertFalse(output.exists())

    def test_appends_to_existing_summary(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            root = pathlib.Path(directory)
            manifest = root / 'diagnostics.json'
            output = root / 'summary.md'

            manifest.write_text(
                json.dumps(make_manifest()),
                encoding='utf-8',
            )
            output.write_text('Existing summary\n', encoding='utf-8')

            with mock.patch.dict(
                os.environ,
                {
                    'PLAYWRIGHT_SCREENSHOT_DIAGNOSTICS_PATH': str(manifest),
                    'GITHUB_STEP_SUMMARY': str(output),
                },
            ):
                summary.main()

            result = output.read_text(encoding='utf-8')

            self.assertTrue(result.startswith('Existing summary\n'))
            self.assertIn('Playwright screenshot mismatches', result)

    def test_escapes_markdown_in_headings(self) -> None:
        manifest = make_manifest()
        manifest['tests'][0]['test'] = '[label](url)\n*name*'

        result = summary.render_summary(manifest, '', '', '')

        self.assertIn(r'\[label\](url) \*name\*', result)

    def test_missing_environment_variables(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            root = pathlib.Path(directory)
            manifest = root / 'diagnostics.json'
            output = root / 'summary.md'

            manifest.write_text(
                json.dumps(make_manifest()),
                encoding='utf-8',
            )

            for env in [
                {'GITHUB_STEP_SUMMARY': str(output)},
                {'PLAYWRIGHT_SCREENSHOT_DIAGNOSTICS_PATH': str(manifest)},
            ]:
                with self.subTest(env=env):
                    with mock.patch.dict(os.environ, env, clear=True):
                        summary.main()

                    self.assertFalse(output.exists())

    def test_empty_manifest_does_not_create_summary(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            root = pathlib.Path(directory)
            manifest = root / 'diagnostics.json'
            output = root / 'summary.md'

            manifest.write_text(
                json.dumps({'tests': []}),
                encoding='utf-8',
            )

            with mock.patch.dict(
                os.environ,
                {
                    'PLAYWRIGHT_SCREENSHOT_DIAGNOSTICS_PATH': str(manifest),
                    'GITHUB_STEP_SUMMARY': str(output),
                },
                clear=True,
            ):
                summary.main()

            self.assertFalse(output.exists())

    def test_invalid_manifest_is_reported_without_crashing(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            root = pathlib.Path(directory)
            manifest = root / 'diagnostics.json'
            output = root / 'summary.md'

            manifest.write_text('invalid JSON', encoding='utf-8')

            with mock.patch.dict(
                os.environ,
                {
                    'PLAYWRIGHT_SCREENSHOT_DIAGNOSTICS_PATH': str(manifest),
                    'GITHUB_STEP_SUMMARY': str(output),
                },
                clear=True,
            ):
                with mock.patch(
                    'sys.stderr', new_callable=io.StringIO
                ) as error:
                    summary.main()

            self.assertIn(
                'Unable to generate screenshot diagnostics summary',
                error.getvalue(),
            )
            self.assertFalse(output.exists())

    def test_summary_write_error_does_not_crash(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            root = pathlib.Path(directory)
            manifest = root / 'diagnostics.json'
            output = root / 'summary-directory'

            output.mkdir()

            manifest.write_text(
                json.dumps(make_manifest()),
                encoding='utf-8',
            )

            with mock.patch.dict(
                os.environ,
                {
                    'PLAYWRIGHT_SCREENSHOT_DIAGNOSTICS_PATH': str(manifest),
                    'GITHUB_STEP_SUMMARY': str(output),
                },
                clear=True,
            ):
                with mock.patch(
                    'sys.stderr', new_callable=io.StringIO
                ) as error:
                    summary.main()

            self.assertIn(
                'Unable to generate screenshot diagnostics summary',
                error.getvalue(),
            )
