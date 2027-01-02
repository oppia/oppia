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

"""The branded HTML layout for transactional emails."""

from __future__ import annotations

from core import utils
from core.constants import constants

from typing import Final, Tuple

FOOTER_LINKS: Final[Tuple[Tuple[str, str], ...]] = (
    ('ABOUT', 'About'),
    ('BLOG_HOMEPAGE', 'Blog'),
    ('CONTACT', 'Contact Us'),
    ('PRIVACY', 'Privacy Policy'),
)

SOCIAL_LINKS: Final[Tuple[Tuple[str, str], ...]] = (
    ('YouTube', 'https://www.youtube.com/channel/UC5c1G7BNDCfv1rczcBp9FPw'),
    ('Facebook', 'https://www.facebook.com/oppiaorg'),
    ('Instagram', 'https://www.instagram.com/oppia.global'),
    ('X', 'https://x.com/oppiaorg'),
    ('GitHub', 'https://github.com/oppia'),
    ('LinkedIn', 'https://www.linkedin.com/company/oppia-org'),
)

# Email clients support little CSS, so the layout uses tables and inline
# styles. The Oppia avatar is split into two images, so that its paws can sit
# on the top edge of the white card.
_LAYOUT_HTML: Final = """<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light">
  <title>%(subject)s</title>
</head>
<body style="margin:0; padding:0; background-color:#e8e7e3;">
  <table role="presentation" width="100%%" cellpadding="0" cellspacing="0"
         border="0" bgcolor="#e8e7e3" style="background-color:#e8e7e3;">
    <tr>
      <td align="center" style="padding:32px 12px 40px 12px;">
        <table role="presentation" width="100%%" cellpadding="0"
               cellspacing="0" border="0"
               style="max-width:600px; font-family:Roboto, Arial, sans-serif;">

          <!-- Header: the logo on the left and the top of the Oppia avatar
               on the right. -->
          <tr>
            <td bgcolor="#17aa9d" style="background-color:#17aa9d;">
              <table role="presentation" width="100%%" cellpadding="0"
                     cellspacing="0" border="0">
                <tr>
                  <td align="left" valign="middle"
                      style="padding:24px 12px 24px 24px;">
                    <a href="%(site_url)s">
                      <img src="%(site_url)s/assets/images/logo/288x128_logo_white.png"
                           width="162" height="72" alt="Oppia"
                           style="display:block; border:0; width:100%%;
                                  max-width:162px; height:auto;
                                  font-size:24px; color:#ffffff;">
                    </a>
                  </td>
                  <td align="right" valign="bottom" width="120"
                      style="padding:0 20px 0 0; line-height:0; font-size:0;">
                    <img src="%(images_url)s/oppia_avatar_top.png"
                         width="100" height="90" alt=""
                         style="display:block; border:0;">
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- The Oppia avatar's paws, on the top edge of the white card. -->
          <tr>
            <td align="right" bgcolor="#ffffff"
                style="background-color:#ffffff; padding:0 20px 0 0;
                       line-height:0; font-size:0;">
              <img src="%(images_url)s/oppia_avatar_paws.png"
                   width="100" height="14" alt=""
                   style="display:block; border:0;">
            </td>
          </tr>

          <!-- Body: the subject as the heading, then the email body. -->
          <tr>
            <td bgcolor="#ffffff"
                style="background-color:#ffffff; padding:14px 32px 32px 32px;
                       font-size:16px; line-height:26px; color:#212121;
                       word-break:break-word;">
              <h1 style="margin:0 0 16px 0; font-size:22px; line-height:30px;
                         color:#00645c;">%(subject)s</h1>
              %(body)s
            </td>
          </tr>

          <!-- Footer: social links, page links, the email footer and the
               copyright line. -->
          <tr>
            <td align="center" bgcolor="#17aa9d"
                style="background-color:#17aa9d; padding:24px 24px 28px 24px;
                       color:#ffffff;">
              <table role="presentation" align="center" cellpadding="0"
                     cellspacing="0" border="0">
                <tr>%(social_links)s</tr>
              </table>
              <p style="margin:18px 0 10px 0; font-size:14px;
                        line-height:22px;">
                %(footer_links)s
              </p>
              <p style="margin:0; font-size:13px; line-height:20px;">
                %(footer)s
                &copy; %(year)s The Oppia Foundation
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
"""


def wrap_in_branded_layout(
    subject: str,
    cleaned_html_body: str,
    cleaned_html_footer: str,
    oppia_site_url: str,
) -> str:
    """Wraps an email body in the Oppia branded layout.

    Args:
        subject: str. The email subject, as plain text. It is escaped
            before being added to the layout.
        cleaned_html_body: str. The email body, cleaned by
            html_cleaner.clean().
        cleaned_html_footer: str. The email footer, cleaned by
            html_cleaner.clean(). If empty, no email footer is shown.
        oppia_site_url: str. The site URL used for image and page links.

    Returns:
        str. The full HTML email.
    """
    images_url = '%s/assets/images/email' % oppia_site_url
    social_links = ''.join(
        """
        <td style="padding:0 5px;">
          <a href="%s">
            <img src="%s/%s_white.png" width="32" height="32" alt="%s"
                 style="display:block; border:0;">
          </a>
        </td>
        """
        % (url, images_url, label.lower(), label)
        for label, url in SOCIAL_LINKS
    )
    footer_links = ' &nbsp;&middot;&nbsp; '.join(
        '<a href="%s/%s" style="color:#ffffff;">%s</a>'
        % (
            oppia_site_url,
            constants.PAGES_REGISTERED_WITH_FRONTEND[page_key]['ROUTE'],
            label,
        )
        for page_key, label in FOOTER_LINKS
    )
    footer = ''
    if cleaned_html_footer:
        footer = '%s<br>' % cleaned_html_footer.replace(
            '<a ', '<a style="color:#ffffff;" '
        )
    return _LAYOUT_HTML % {
        'subject': utils.escape_html(subject),
        'site_url': oppia_site_url,
        'images_url': images_url,
        'body': cleaned_html_body,
        'social_links': social_links,
        'footer_links': footer_links,
        'footer': footer,
        'year': utils.get_current_utc_datetime().year,
    }
