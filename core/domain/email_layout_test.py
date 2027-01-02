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

"""Tests for the branded HTML layout for transactional emails."""

from __future__ import annotations

import datetime

from core import utils
from core.domain import email_layout
from core.tests import test_utils

import bs4


class WrapInBrandedLayoutTests(test_utils.GenericTestBase):
    """Tests for wrap_in_branded_layout()."""

    SITE_URL = 'https://www.oppia.org'
    SUBJECT = 'creator1 has granted you editor rights'
    BODY = (
        'Hi user1,<br><br>'
        '<b>creator1</b> has granted you editor rights to their '
        'exploration. You can find it <a href="https://www.oppia.org">'
        'here</a>.<br><br>Best wishes,<br>The Oppia Team<br>'
    )
    FOOTER = (
        'You can change your email preferences via the '
        '<a href="https://www.oppia.org/preferences">Preferences</a> page.'
    )

    def test_wrap_with_subject_containing_html_escapes_subject(self) -> None:
        email_html = email_layout.wrap_in_branded_layout(
            'Fractions & <script>alert(1)</script>',
            self.BODY,
            self.FOOTER,
            self.SITE_URL,
        )

        self.assertNotIn('<script>', email_html)
        # The subject is used in the title and in the heading.
        self.assertEqual(
            email_html.count(
                'Fractions &amp; &lt;script&gt;alert(1)&lt;/script&gt;'
            ),
            2,
        )

    def test_wrap_includes_body_and_footer(self) -> None:
        email_html = email_layout.wrap_in_branded_layout(
            self.SUBJECT, self.BODY, self.FOOTER, self.SITE_URL
        )

        self.assertEqual(email_html.count(self.BODY), 1)
        self.assertEqual(email_html.count('Preferences</a> page.'), 1)

    def test_wrap_with_empty_footer_shows_only_copyright_line(self) -> None:
        email_html = email_layout.wrap_in_branded_layout(
            self.SUBJECT, self.BODY, '', self.SITE_URL
        )

        soup = bs4.BeautifulSoup(email_html, 'html.parser')
        last_paragraph = soup.find_all('p')[-1]
        self.assertRegex(
            last_paragraph.get_text().strip(),
            r'^© \d{4} The Oppia Foundation$',
        )
        self.assertIsNone(last_paragraph.find('br'))

    def test_wrap_sets_white_colour_on_footer_links(self) -> None:
        email_html = email_layout.wrap_in_branded_layout(
            self.SUBJECT, self.BODY, self.FOOTER, self.SITE_URL
        )

        self.assertIn(
            '<a style="color:#ffffff;" '
            'href="https://www.oppia.org/preferences">Preferences</a>',
            email_html,
        )

    def test_wrap_shows_all_sections_in_order(self) -> None:
        email_html = email_layout.wrap_in_branded_layout(
            self.SUBJECT, self.BODY, self.FOOTER, self.SITE_URL
        )

        soup = bs4.BeautifulSoup(email_html, 'html.parser')
        images_url = '%s/assets/images/email' % self.SITE_URL
        sections = [
            # Header.
            soup.find('img', alt='Oppia'),
            soup.find('img', src='%s/oppia_avatar_top.png' % images_url),
            soup.find('img', src='%s/oppia_avatar_paws.png' % images_url),
            # Heading and body.
            soup.find('h1', string=self.SUBJECT),
            soup.find('a', href='https://www.oppia.org', string='here'),
            # Footer.
            *[
                soup.find('img', alt=label)
                for label, _ in email_layout.SOCIAL_LINKS
            ],
            *[
                soup.find('a', string=label)
                for _, label in email_layout.FOOTER_LINKS
            ],
            soup.find(
                'a',
                href='https://www.oppia.org/preferences',
                string='Preferences',
            ),
        ]
        self.assertNotIn(None, sections)
        # Check that the elements appear in the HTML in the order listed above.
        positions = [
            (section.sourceline, section.sourcepos) for section in sections
        ]
        self.assertEqual(positions, sorted(positions))

    def test_wrap_links_images_and_pages_to_given_site_url(self) -> None:
        email_html = email_layout.wrap_in_branded_layout(
            self.SUBJECT, self.BODY, self.FOOTER, 'https://test.oppia.org'
        )

        soup = bs4.BeautifulSoup(email_html, 'html.parser')
        images = soup.find_all('img')
        # The logo, the two halves of the Oppia avatar and the six social
        # icons.
        self.assertEqual(len(images), 9)
        for image in images:
            self.assertTrue(
                image['src'].startswith('https://test.oppia.org/assets/images/')
            )
        self.assertEqual(
            soup.find('img', alt='Oppia').parent['href'],
            'https://test.oppia.org',
        )
        self.assertEqual(
            soup.find('a', string='About')['href'],
            'https://test.oppia.org/about',
        )

    def test_wrap_gives_every_image_an_alt_attribute(self) -> None:
        email_html = email_layout.wrap_in_branded_layout(
            self.SUBJECT, self.BODY, self.FOOTER, self.SITE_URL
        )

        soup = bs4.BeautifulSoup(email_html, 'html.parser')
        images = soup.find_all('img')
        self.assertEqual(len(images), 9)
        for image in images:
            self.assertTrue(image.has_attr('alt'))

    def test_wrap_shows_current_year_in_copyright(self) -> None:
        mock_datetime = datetime.datetime(2030, 1, 1)

        with self.swap(
            utils, 'get_current_utc_datetime', lambda: mock_datetime
        ):
            email_html = email_layout.wrap_in_branded_layout(
                self.SUBJECT, self.BODY, self.FOOTER, self.SITE_URL
            )

        self.assertIn('&copy; 2030 The Oppia Foundation', email_html)
