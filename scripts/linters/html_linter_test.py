# coding: utf-8
#
# Copyright 2020 The Oppia Authors. All Rights Reserved.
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

"""Unit tests for scripts/linters/html_linter.py."""

from __future__ import annotations

import multiprocessing
import os

from core.tests import test_utils

from typing import Dict, Final, List

from . import html_linter, run_lint_checks

NAME_SPACE: Final = multiprocessing.Manager().Namespace()
NAME_SPACE.files = run_lint_checks.FileCache()
FILE_CACHE: Final = NAME_SPACE.files

LINTER_TESTS_DIR: Final = os.path.join(
    os.getcwd(), 'scripts', 'linters', 'test_files'
)
VALID_HTML_FILEPATH: Final = os.path.join(LINTER_TESTS_DIR, 'valid.html')
INVALID_STYLE_INDENTATION_HTML_FILEPATH: Final = os.path.join(
    LINTER_TESTS_DIR, 'invalid_style_indentation.html'
)
VALID_STYLE_INDENTATION_HTML_FILEPATH: Final = os.path.join(
    LINTER_TESTS_DIR, 'valid_style_indentation.html'
)
INVALID_INDENTATION_HTML_FILEPATH: Final = os.path.join(
    LINTER_TESTS_DIR, 'invalid_indentation.html'
)
INVALID_QUOTES_HTML_FILEPATH: Final = os.path.join(
    LINTER_TESTS_DIR, 'invalid_quotes.html'
)
VALID_QUOTES_HTML_FILEPATH: Final = os.path.join(
    LINTER_TESTS_DIR, 'valid_quotes.html'
)
INVALID_ALIGNMENT_HTML_FILEPATH: Final = os.path.join(
    LINTER_TESTS_DIR, 'invalid_alignment_of_tags.html'
)
VALID_ALIGNMENT_HTML_FILEPATH: Final = os.path.join(
    LINTER_TESTS_DIR, 'valid_alignment_of_tags.html'
)
INVALID_MISSING_HTML_TAG_HTML_FILEPATH: Final = os.path.join(
    LINTER_TESTS_DIR, 'invalid_missing_html_tag.html'
)
INVALID_TAG_MISMATCH_HTML_FILEPATH: Final = os.path.join(
    LINTER_TESTS_DIR, 'invalid_tag_mismatch.html'
)
INVALID_MISMATCH_INDENTATION_HTML_FILEPATH: Final = os.path.join(
    LINTER_TESTS_DIR, 'invalid_mismatch_indentation.html'
)
INVALID_MISMATCHED_TAGS_HTML_FILEPATH: Final = os.path.join(
    LINTER_TESTS_DIR, 'invalid_mismatched_tags.html'
)
INVALID_SPACE_AROUND_ATTRIBUTE_HTML_FILEPATH: Final = os.path.join(
    LINTER_TESTS_DIR, 'invalid_space_around_attribute.html'
)
INVALID_SPACE_AROUND_INNERHTML_ATTRIBUTE_HTML_FILEPATH: Final = os.path.join(
    LINTER_TESTS_DIR, 'invalid_space_around_innerhtml_attribute.html'
)
INVALID_SPACE_AROUND_DUPLICATE_ATTRIBUTE_HTML_FILEPATH: Final = os.path.join(
    LINTER_TESTS_DIR, 'invalid_space_around_duplicate_attribute.html'
)


class CustomHTMLParserTests(test_utils.LinterTestBase):
    """Tests for CustomHTMLParser class."""

    def test_custom_linter_with_invalid_style_indentation(self) -> None:
        lint_task_report = html_linter.HTMLLintChecksManager(
            [INVALID_STYLE_INDENTATION_HTML_FILEPATH], FILE_CACHE
        ).check_html_tags_and_attributes()
        self.assert_same_list_elements(
            [
                'invalid_style_indentation.html --> Expected indentation of 6,'
                ' found indentation of 4 for content of style tag on line 7'
            ],
            lint_task_report.trimmed_messages,
        )
        self.assertEqual('HTML tag and attribute', lint_task_report.name)
        self.assertTrue(lint_task_report.failed)

    def test_custom_linter_with_valid_style_indentation(self) -> None:
        lint_task_report = html_linter.HTMLLintChecksManager(
            [VALID_STYLE_INDENTATION_HTML_FILEPATH], FILE_CACHE
        ).check_html_tags_and_attributes()

        self.assertEqual(
            ['SUCCESS  HTML tag and attribute check passed'],
            lint_task_report.get_report(),
        )
        self.assertEqual('HTML tag and attribute', lint_task_report.name)
        self.assertFalse(lint_task_report.failed)

    def test_custom_linter_with_invalid_indentation(self) -> None:
        lint_task_report = html_linter.HTMLLintChecksManager(
            [INVALID_INDENTATION_HTML_FILEPATH], FILE_CACHE
        ).check_html_tags_and_attributes()
        self.assert_same_list_elements(
            [
                'Expected indentation of 10, found indentation of 12 for '
                'classroom-page tag on line 14'
            ],
            lint_task_report.trimmed_messages,
        )
        self.assertEqual('HTML tag and attribute', lint_task_report.name)
        self.assertTrue(lint_task_report.failed)

    def test_custom_linter_with_invalid_quotes(self) -> None:
        lint_task_report = html_linter.HTMLLintChecksManager(
            [INVALID_QUOTES_HTML_FILEPATH], FILE_CACHE
        ).check_html_tags_and_attributes()
        self.assert_same_list_elements(
            [
                'The value color:white; of attribute '
                'style for the tag content on line 12 should be enclosed '
                'within double quotes.'
            ],
            lint_task_report.trimmed_messages,
        )
        self.assertEqual('HTML tag and attribute', lint_task_report.name)
        self.assertTrue(lint_task_report.failed)

    def test_custom_linter_with_invalid_alignment(self) -> None:
        lint_task_report = html_linter.HTMLLintChecksManager(
            [INVALID_ALIGNMENT_HTML_FILEPATH], FILE_CACHE
        ).check_html_tags_and_attributes()
        self.assert_same_list_elements(
            [
                'Attribute for tag content on line 13 should align with the '
                'leftmost attribute on line 12'
            ],
            lint_task_report.trimmed_messages,
        )
        self.assertEqual('HTML tag and attribute', lint_task_report.name)
        self.assertTrue(lint_task_report.failed)

    def test_custom_linter_with_valid_alignment(self) -> None:
        lint_task_report = html_linter.HTMLLintChecksManager(
            [VALID_ALIGNMENT_HTML_FILEPATH], FILE_CACHE
        ).check_html_tags_and_attributes()
        self.assertEqual(
            ['SUCCESS  HTML tag and attribute check passed'],
            lint_task_report.get_report(),
        )
        self.assertEqual('HTML tag and attribute', lint_task_report.name)
        self.assertFalse(lint_task_report.failed)

    def test_custom_linter_with_invalid_tags(self) -> None:
        with self.assertRaisesRegex(
            html_linter.TagMismatchException, 'Error in line 2 of file'
        ):
            html_linter.HTMLLintChecksManager(
                [INVALID_MISMATCHED_TAGS_HTML_FILEPATH], FILE_CACHE
            ).perform_all_lint_checks()

    def test_custom_linter_with_tag_mismatch(self) -> None:
        with self.assertRaisesRegex(
            html_linter.TagMismatchException, 'Error in line 13 of file'
        ):
            html_linter.HTMLLintChecksManager(
                [INVALID_TAG_MISMATCH_HTML_FILEPATH], FILE_CACHE
            ).perform_all_lint_checks()

    def test_custom_linter_with_mismatched_indentation(self) -> None:
        lint_task_report = html_linter.HTMLLintChecksManager(
            [INVALID_MISMATCH_INDENTATION_HTML_FILEPATH], FILE_CACHE
        ).check_html_tags_and_attributes()
        self.assert_same_list_elements(
            [
                'Indentation for end tag content on line 18 does not match the'
                ' indentation of the start tag content on line 12'
            ],
            lint_task_report.trimmed_messages,
        )
        self.assertEqual('HTML tag and attribute', lint_task_report.name)
        self.assertTrue(lint_task_report.failed)

    def test_custom_without_html_end_tag(self) -> None:
        with self.assertRaisesRegex(
            html_linter.TagMismatchException, 'Error in file'
        ):
            html_linter.HTMLLintChecksManager(
                [INVALID_MISSING_HTML_TAG_HTML_FILEPATH], FILE_CACHE
            ).perform_all_lint_checks()

    def test_space_around_attribute_name_reports_correctly(self) -> None:
        lint_task_report = html_linter.HTMLLintChecksManager(
            [INVALID_SPACE_AROUND_ATTRIBUTE_HTML_FILEPATH], FILE_CACHE
        ).check_html_tags_and_attributes()
        self.assert_same_list_elements(
            [
                'Attribute class for tag div on line 4 ',
                'has unwanted white spaces around it',
            ],
            lint_task_report.trimmed_messages,
        )
        self.assertTrue(lint_task_report)

    def test_space_around_attr_having_camelcase_name_reports_correctly(
        self,
    ) -> None:
        lint_task_report = html_linter.HTMLLintChecksManager(
            [INVALID_SPACE_AROUND_INNERHTML_ATTRIBUTE_HTML_FILEPATH], FILE_CACHE
        ).check_html_tags_and_attributes()
        self.assert_same_list_elements(
            [
                'Attribute [innerhtml] for tag h1 on line 5 ',
                'has unwanted white spaces around it',
            ],
            lint_task_report.trimmed_messages,
        )
        self.assertTrue(lint_task_report)

    def test_space_around_duplicate_attr_reports_correctly(self) -> None:
        lint_task_report = html_linter.HTMLLintChecksManager(
            [INVALID_SPACE_AROUND_DUPLICATE_ATTRIBUTE_HTML_FILEPATH], FILE_CACHE
        ).check_html_tags_and_attributes()
        self.assert_same_list_elements(
            [
                'Attribute class for tag div on line 4 ',
                'has unwanted white spaces around it',
            ],
            lint_task_report.trimmed_messages,
        )
        self.assertTrue(lint_task_report)

    def test_valid_html_file_with_custom_linter(self) -> None:
        lint_task_report = html_linter.HTMLLintChecksManager(
            [VALID_HTML_FILEPATH], FILE_CACHE
        ).check_html_tags_and_attributes()
        self.assertEqual(
            ['SUCCESS  HTML tag and attribute check passed'],
            lint_task_report.get_report(),
        )
        self.assertEqual('HTML tag and attribute', lint_task_report.name)
        self.assertFalse(lint_task_report.failed)

    def test_custom_linter_with_no_files(self) -> None:
        lint_task_report = html_linter.HTMLLintChecksManager(
            [], FILE_CACHE
        ).perform_all_lint_checks()
        self.assertEqual(
            [
                'There are no HTML files to lint.',
                'SUCCESS  HTML lint check passed',
            ],
            lint_task_report[0].get_report(),
        )
        self.assertEqual('HTML lint', lint_task_report[0].name)
        self.assertFalse(lint_task_report[0].failed)

    def test_third_party_linter_with_no_files(self) -> None:
        lint_task_report = html_linter.ThirdPartyHTMLLintChecksManager(
            []
        ).perform_all_lint_checks()
        self.assertEqual(
            [
                'There are no HTML files to lint.',
                'SUCCESS  HTML lint check passed',
            ],
            lint_task_report[0].get_report(),
        )
        self.assertEqual('HTML lint', lint_task_report[0].name)
        self.assertFalse(lint_task_report[0].failed)

    def test_third_party_linter_with_lint_errors(self) -> None:
        lint_task_report = html_linter.ThirdPartyHTMLLintChecksManager(
            [INVALID_QUOTES_HTML_FILEPATH]
        ).lint_html_files()
        self.assert_same_list_elements(
            ['line 10, col 20, line contains trailing whitespace'],
            lint_task_report.trimmed_messages,
        )
        self.assertEqual('HTMLLint', lint_task_report.name)
        self.assertTrue(lint_task_report.failed)

    def test_third_party_linter_without_lint_errors(self) -> None:
        lint_task_report = html_linter.ThirdPartyHTMLLintChecksManager(
            [VALID_QUOTES_HTML_FILEPATH]
        ).lint_html_files()
        self.assertEqual([], lint_task_report.trimmed_messages)
        self.assertEqual('HTMLLint', lint_task_report.name)
        self.assertFalse(lint_task_report.failed)

    def test_third_party_perform_all_lint_checks(self) -> None:
        lint_task_report = html_linter.ThirdPartyHTMLLintChecksManager(
            [INVALID_QUOTES_HTML_FILEPATH]
        ).perform_all_lint_checks()
        self.assertTrue(isinstance(lint_task_report, list))

    def test_get_linters_with_success(self) -> None:
        custom_linter, third_party_linter = html_linter.get_linters(
            [VALID_HTML_FILEPATH], FILE_CACHE
        )
        self.assertTrue(
            isinstance(custom_linter, html_linter.HTMLLintChecksManager)
        )
        self.assertTrue(
            isinstance(
                third_party_linter, html_linter.ThirdPartyHTMLLintChecksManager
            )
        )

    def test_trimmed_output_false_branch(self) -> None:
        fake_linter_output = (
            '/path/to/file/invalid_quotes.html: line 10, col 20, line contains trailing whitespace\n'
            'some unrelated line\n'
            'not empty last line'
        )

        trimmed_output = html_linter.ThirdPartyHTMLLintChecksManager._get_trimmed_error_output(  # pylint: disable=protected-access
            fake_linter_output
        )

        expected_output = f'{fake_linter_output}\n'
        self.assertEqual(trimmed_output, expected_output)

    def test_check_space_between_attributes_and_values_false(self) -> None:
        file_lines = ('<div id="test-class" class ="test">',)

        parser = html_linter.CustomHTMLParser(
            filepath='dummy.html', file_lines=file_lines, failed=False
        )

        tag = 'div'
        attr = 'class'
        value = 'test'
        value_in_quotes = True
        attr_pos_mapping: Dict[str, List[int]] = {}

        parser._check_space_between_attributes_and_values(  # pylint: disable=protected-access
            tag, attr, value, file_lines[0], value_in_quotes, attr_pos_mapping
        )

        self.assertTrue(parser.failed)
        self.assertTrue(any('class' in msg for msg in parser.error_messages))

    def test_custom_parser_disallows_new_embedded_style_tags(self) -> None:
        file_content = (
            '<div>\n'
            '  <style>\n'
            '    .test {\n'
            '      color: red;\n'
            '    }\n'
            '  </style>\n'
            '</div>\n'
        )
        parser = html_linter.CustomHTMLParser(
            filepath='core/templates/test.component.html',
            file_lines=tuple(file_content.splitlines(keepends=True)),
        )

        parser.feed(file_content)

        self.assertTrue(parser.failed)
        self.assertEqual(
            [
                'core/templates/test.component.html --> Embedded style tags '
                'are not allowed in HTML templates. Move the CSS to the '
                'corresponding .component.css file.'
            ],
            parser.error_messages,
        )

    def test_handle_data_updates_indentation_level_for_jinja_blocks(
        self,
    ) -> None:
        parser = html_linter.CustomHTMLParser(
            filepath='dummy.html', file_lines=(), failed=False
        )

        self.assertEqual(parser.indentation_level, 0)

        parser.handle_data('  {% block some_block %}\n')
        self.assertEqual(parser.indentation_level, 1)

        parser.handle_data('  {% if some_condition %}\n')
        self.assertEqual(parser.indentation_level, 2)

        parser.handle_data('  {% endif %}\n')
        self.assertEqual(parser.indentation_level, 1)

        parser.handle_data('  {% endblock %}\n')
        self.assertEqual(parser.indentation_level, 0)

    def test_angular_control_flow_indents_nested_tags(self) -> None:
        """Checks indentation for nested Angular control-flow blocks."""
        template = (
            '@if (visible) {\n'
            '  @for (item of items; track item) {\n'
            '    <span>{{ item }}</span>\n'
            '  } @empty {\n'
            '    <span>Empty</span>\n'
            '  }\n'
            '}\n'
            '<div></div>\n'
        )
        for template_type in ('component', 'directive'):
            with self.subTest(template_type=template_type):
                parser = html_linter.CustomHTMLParser(
                    filepath='test.%s.html' % template_type,
                    file_lines=tuple(template.splitlines()),
                )
                parser.feed(template)
                self.assertEqual(parser.error_messages, [])
                self.assertEqual(parser.indentation_level, 0)

    def test_angular_control_flow_after_inline_text(self) -> None:
        """Checks that an inline block indents its contents."""
        template = (
            '<p>Listen in @if (showLanguage) {\n'
            '    <span>English</span>\n'
            '  }\n'
            '</p>\n'
            '<div></div>\n'
        )
        parser = html_linter.CustomHTMLParser(
            filepath='test.component.html',
            file_lines=tuple(template.splitlines()),
        )
        parser.feed(template)
        self.assertEqual(parser.error_messages, [])
        self.assertEqual(parser.indentation_level, 0)
