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

"""Unit tests for topic domain error classes."""

from __future__ import annotations

from core import utils
from core.domain import topic_domain_errors
from core.tests import test_utils


class TopicSummaryDomainErrorTests(test_utils.GenericTestBase):
    """Unit tests for TopicSummary domain error classes."""

    def test_errors_are_validation_errors(self) -> None:
        self.assertIsInstance(
            topic_domain_errors.EmptyTopicSummaryNameError(),
            utils.ValidationError,
        )

    def test_error_messages(self) -> None:
        self.assertEqual(
            str(topic_domain_errors.InvalidTopicSummaryIdError('abc')),
            'Topic id abc is invalid',
        )
        self.assertEqual(
            str(topic_domain_errors.InvalidTopicSummaryVersionTypeError('1')),
            'Expected version to be an int, received 1',
        )
        self.assertEqual(
            str(topic_domain_errors.InvalidTopicSummaryVersionError(0)),
            'Expected version to be greater than or equal to 1, received 0',
        )
        self.assertEqual(
            str(topic_domain_errors.EmptyTopicSummaryNameError()),
            'Name field should not be empty',
        )
        self.assertEqual(
            str(
                topic_domain_errors.UnsupportedTopicSummaryBgColorError(
                    '#FFFFFF'
                )
            ),
            'Topic thumbnail background color #FFFFFF is not supported.',
        )
        self.assertEqual(
            str(topic_domain_errors.MissingTopicSummaryThumbnailError()),
            'Topic thumbnail image is not provided.',
        )
        self.assertEqual(
            str(topic_domain_errors.MissingTopicSummaryBgColorError()),
            'Topic thumbnail background color is not specified.',
        )
        self.assertEqual(
            str(topic_domain_errors.EmptyTopicSummaryCanonicalNameError()),
            'Canonical name field should not be empty',
        )
        self.assertEqual(
            str(
                topic_domain_errors.TopicSummaryCanonicalNameMismatchError(
                    'Name', 'other'
                )
            ),
            'Expected canonical_name to be \'name\', received \'other\'',
        )
        self.assertEqual(
            str(
                topic_domain_errors.InvalidTopicSummaryLanguageCodeError(
                    'invalid'
                )
            ),
            'Invalid language code: invalid',
        )
        self.assertEqual(
            str(
                topic_domain_errors.NegativeTopicSummaryCountError(
                    'subtopic_count', -1
                )
            ),
            'Expected subtopic_count to be non-negative, received \'-1\'',
        )
        self.assertEqual(
            str(
                topic_domain_errors.InvalidTopicSummaryTotalSkillCountError(
                    10, 5
                )
            ),
            'Expected total_skill_count to be greater than or equal to '
            'uncategorized_skill_count 10, received \'5\'',
        )
        self.assertEqual(
            str(
                topic_domain_errors.InvalidTopicSummaryMappingError(
                    {'story': 'exp'}
                )
            ),
            'Expected published_story_exploration_mapping to map story ids '
            'to lists of exploration ids, received {\'story\': \'exp\'}',
        )
