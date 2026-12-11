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

"""Tests for the oppia root page."""

from __future__ import annotations

import json
import os
import pathlib
import tempfile

from core import feature_flag_list, feconf
from core.constants import constants
from core.controllers import oppia_root
from core.tests import test_utils


class OppiaRootPageTests(test_utils.GenericTestBase):

    def test_oppia_root_page(self) -> None:
        """Tests access to the unified entry page."""
        for page in constants.PAGES_REGISTERED_WITH_FRONTEND.values():
            if not 'MANUALLY_REGISTERED_WITH_BACKEND' in page:
                response = self.get_html_response(
                    '/%s' % page['ROUTE'], expected_status_int=200
                )
                response.mustcontain('<oppia-root></oppia-root>')
                response.mustcontain('oppia-feature-flags')

    def test_error_page_with_supported_status_code_returns_oppia_root(
        self,
    ) -> None:
        """Tests that error pages for supported status codes render the oppia
        root page with a 200 status.
        """
        for status_code in ('400', '401', '404', '500'):
            response = self.get_html_response(
                '/error/%s' % status_code, expected_status_int=200
            )
            response.mustcontain('<oppia-root></oppia-root>')
            response.mustcontain('oppia-feature-flags')

    def test_error_page_with_unsupported_status_code_returns_404(
        self,
    ) -> None:
        """Tests that an unsupported error status code is not served as 200.

        Only the status codes the frontend error page understands are mapped to
        the oppia root page. Anything else falls through to the catch-all 404
        handler, so the response status still reflects the missing resource.
        """
        for status_code in ('403', '999', 'not-a-status-code'):
            response = self.get_html_response(
                '/error/%s' % status_code, expected_status_int=404
            )
            response.mustcontain('<oppia-root></oppia-root>')
            response.mustcontain('oppia-feature-flags')

    def test_lesson_player_embed_url_renders_root_page(self) -> None:
        """Tests that the lesson player embed URL renders the root page.

        This route contains a url fragment, so it is registered manually in
        the backend. If that registration is missing, the backend returns a
        404 instead of the root page.
        """
        response = self.get_html_response(
            '%s/0' % feconf.LESSON_URL_EMBED_PREFIX, expected_status_int=200
        )
        response.mustcontain('<oppia-root></oppia-root>')
        response.mustcontain('oppia-feature-flags')

    def test_collection_editor_url_renders_root_page(self) -> None:
        """Tests that the collection editor URL renders the root page.

        This route contains a url fragment, so it is registered manually in
        the backend. If that registration is missing, the backend returns a
        404 instead of the root page.
        """
        response = self.get_html_response(
            '%s/0' % feconf.COLLECTION_EDITOR_URL_PREFIX,
            expected_status_int=200,
        )
        response.mustcontain('<oppia-root></oppia-root>')
        response.mustcontain('oppia-feature-flags')

    def test_explore_and_embed_urls_render_with_no_iframe_restriction(
        self,
    ) -> None:
        """Tests that explore and embed URLs hit the iframe restriction bypass."""

        valid_route = ''
        for page in constants.PAGES_REGISTERED_WITH_FRONTEND.values():
            if 'MANUALLY_REGISTERED_WITH_BACKEND' not in page:
                valid_route = page['ROUTE']
                break

        response_explore = self.get_html_response(
            '/%s?explore=true' % valid_route, expected_status_int=200
        )
        response_explore.mustcontain('<oppia-root></oppia-root>')
        response_explore.mustcontain('oppia-feature-flags')

        response_embed = self.get_html_response(
            '/%s?embed=true' % valid_route, expected_status_int=200
        )
        response_embed.mustcontain('<oppia-root></oppia-root>')
        response_embed.mustcontain('oppia-feature-flags')

    def test_oppia_root_page_injects_feature_flag_evaluations(self) -> None:
        """Tests that feature flags are evaluated and injected into the HTML."""
        response = self.get_html_response('/', expected_status_int=200)
        response.mustcontain('oppia-feature-flags')

        feature_flags_html = response.body.decode('utf-8')
        start_marker = 'id="oppia-feature-flags">'
        end_marker = '</script>'
        start_index = feature_flags_html.index(start_marker) + len(start_marker)
        end_index = feature_flags_html.index(end_marker, start_index)
        feature_flags_json = feature_flags_html[start_index:end_index].strip()

        feature_flags = json.loads(feature_flags_json)
        self.assertIn(
            feature_flag_list.FeatureNames.DUMMY_FEATURE_FLAG_FOR_E2E_TESTS.value,
            feature_flags,
        )
        self.assertEqual(
            feature_flags[
                feature_flag_list.FeatureNames.DUMMY_FEATURE_FLAG_FOR_E2E_TESTS.value
            ],
            False,
        )

    def test_oppia_root_serves_prerendered_page_when_available(self) -> None:
        """Tests that the handler serves a generated page for a static route."""
        with tempfile.TemporaryDirectory() as temp_dir:
            prerendered_dir = os.path.join(temp_dir, 'prerendered', 'terms')
            os.makedirs(prerendered_dir)
            pathlib.Path(prerendered_dir, 'en.html').write_text(
                '<html data-oppia-cookies-acknowledged="'
                '___OPPIA_COOKIES_ACKNOWLEDGED___">'
                '<body><oppia-root>prerendered</oppia-root>'
                '<script type="application/json" id="oppia-feature-flags">'
                '___OPPIA_FEATURE_FLAGS___</script></body></html>',
                encoding='utf-8',
            )

            filepath_swap = self.swap(
                feconf, 'FRONTEND_TEMPLATES_DIR', temp_dir
            )
            with filepath_swap:
                cutoff = constants.COOKIE_POLICY_LAST_UPDATED_MSECS
                for timestamp, expected in (
                    ('', 'false'),
                    ('invalid', 'false'),
                    (str(cutoff), 'false'),
                    (str(cutoff + 1), 'true'),
                ):
                    with self.subTest(timestamp=timestamp):
                        response = self.testapp.get(
                            '/terms',
                            headers={
                                'Cookie': (
                                    'OPPIA_COOKIES_ACKNOWLEDGED=%s' % timestamp
                                ),
                            },
                            status=200,
                        )
                        body = response.body.decode('utf-8')
                        self.assertIn('prerendered', body)
                        self.assertNotIn('___OPPIA_FEATURE_FLAGS___', body)
                        self.assertIn(
                            'data-oppia-cookies-acknowledged="%s"' % expected,
                            body,
                        )

    def test_prerendered_static_page_is_served_when_it_exists(self) -> None:
        """Tests that a generated prerendered page is served as-is."""
        with tempfile.TemporaryDirectory() as temp_dir:
            filepath_swap = self.swap(
                feconf, 'FRONTEND_TEMPLATES_DIR', temp_dir
            )
            with filepath_swap:
                for key in constants.PRERENDERED_PAGE_KEYS:
                    route = constants.PAGES_REGISTERED_WITH_FRONTEND[key][
                        'ROUTE'
                    ]
                    with self.subTest(route=route):
                        relative_path = pathlib.Path(
                            'prerendered', route, 'fr.html'
                        )
                        document = pathlib.Path(temp_dir, relative_path)
                        document.parent.mkdir(parents=True)
                        document.write_text('French page', encoding='utf-8')
                        self.assertEqual(
                            oppia_root.get_prerendered_page_template(
                                '/%s/' % route, 'fr'
                            ),
                            str(relative_path),
                        )

    def test_prerendered_static_page_falls_back_to_english(self) -> None:
        """Tests that a missing language falls back to the English page."""
        with tempfile.TemporaryDirectory() as temp_dir:
            prerendered_dir = os.path.join(temp_dir, 'prerendered', 'terms')
            os.makedirs(prerendered_dir)
            pathlib.Path(prerendered_dir, 'en.html').write_text(
                'prerendered terms', encoding='utf-8'
            )

            filepath_swap = self.swap(
                feconf, 'FRONTEND_TEMPLATES_DIR', temp_dir
            )
            with filepath_swap:
                self.assertEqual(
                    oppia_root.get_prerendered_page_template('/terms', 'fr'),
                    os.path.join('prerendered', 'terms', 'en.html'),
                )
                self.assertEqual(
                    oppia_root.get_prerendered_page_template(
                        '/terms', 'not-a-language'
                    ),
                    os.path.join('prerendered', 'terms', 'en.html'),
                )

    def test_prerendered_static_page_is_none_for_other_routes(self) -> None:
        """Tests that only the registered static routes are prerendered."""
        with tempfile.TemporaryDirectory() as temp_dir:
            prerendered_dir = os.path.join(
                temp_dir, 'prerendered', 'explore', '0'
            )
            os.makedirs(prerendered_dir)
            pathlib.Path(prerendered_dir, 'en.html').write_text(
                'unregistered page', encoding='utf-8'
            )

            filepath_swap = self.swap(
                feconf, 'FRONTEND_TEMPLATES_DIR', temp_dir
            )
            with filepath_swap:
                self.assertIsNone(
                    oppia_root.get_prerendered_page_template('/', 'en')
                )
                self.assertIsNone(
                    oppia_root.get_prerendered_page_template('/explore/0', 'en')
                )

    def test_prerendered_static_page_is_none_when_not_generated(self) -> None:
        """Tests that a route without a prerendered file is not served."""
        with tempfile.TemporaryDirectory() as temp_dir:
            filepath_swap = self.swap(
                feconf, 'FRONTEND_TEMPLATES_DIR', temp_dir
            )
            with filepath_swap:
                self.assertIsNone(
                    oppia_root.get_prerendered_page_template(
                        '/maintenance', 'en'
                    )
                )
