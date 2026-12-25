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

"""Domain error classes for topic domain objects."""

from __future__ import annotations

from core import utils


class TopicSummaryDomainError(utils.ValidationError):
    """Base class for TopicSummary domain errors."""

    pass


class InvalidTopicSummaryIdError(TopicSummaryDomainError):
    """Error class for a topic summary id that is not a 12-character
    string.
    """

    # Here we use object because topic_id may receive values of any type
    # during validation.
    def __init__(self, topic_id: object) -> None:
        super().__init__('Topic id %s is invalid' % topic_id)


class InvalidTopicSummaryVersionTypeError(TopicSummaryDomainError):
    """Error class for a topic summary version that is not an int."""

    # Here we use object because version may receive values of any type
    # during validation.
    def __init__(self, version: object) -> None:
        super().__init__('Expected version to be an int, received %s' % version)


class InvalidTopicSummaryVersionError(TopicSummaryDomainError):
    """Error class for a topic summary version less than 1."""

    def __init__(self, version: int) -> None:
        super().__init__(
            'Expected version to be greater than or equal to 1, received %s'
            % version
        )


class EmptyTopicSummaryNameError(TopicSummaryDomainError):
    """Error class for an empty topic summary name."""

    def __init__(self) -> None:
        super().__init__('Name field should not be empty')


class UnsupportedTopicSummaryBgColorError(TopicSummaryDomainError):
    """Error class for a thumbnail background color that is not allowed."""

    def __init__(self, thumbnail_bg_color: str) -> None:
        super().__init__(
            'Topic thumbnail background color %s is not supported.'
            % thumbnail_bg_color
        )


class MissingTopicSummaryThumbnailError(TopicSummaryDomainError):
    """Error class for a background color given without a thumbnail."""

    def __init__(self) -> None:
        super().__init__('Topic thumbnail image is not provided.')


class MissingTopicSummaryBgColorError(TopicSummaryDomainError):
    """Error class for a thumbnail given without a background color."""

    def __init__(self) -> None:
        super().__init__('Topic thumbnail background color is not specified.')


class EmptyTopicSummaryCanonicalNameError(TopicSummaryDomainError):
    """Error class for an empty topic summary canonical name."""

    def __init__(self) -> None:
        super().__init__('Canonical name field should not be empty')


class TopicSummaryCanonicalNameMismatchError(TopicSummaryDomainError):
    """Error class for a canonical name that is not the lowercase name."""

    def __init__(self, name: str, canonical_name: str) -> None:
        super().__init__(
            'Expected canonical_name to be \'%s\', received \'%s\''
            % (name.lower(), canonical_name)
        )


class InvalidTopicSummaryLanguageCodeError(TopicSummaryDomainError):
    """Error class for an invalid topic summary language code."""

    def __init__(self, language_code: str) -> None:
        super().__init__('Invalid language code: %s' % language_code)


class NegativeTopicSummaryCountError(TopicSummaryDomainError):
    """Error class for a topic summary count that is negative."""

    def __init__(self, field_name: str, count: int) -> None:
        super().__init__(
            'Expected %s to be non-negative, received \'%s\''
            % (field_name, count)
        )


class InvalidTopicSummaryTotalSkillCountError(TopicSummaryDomainError):
    """Error class for a total_skill_count below uncategorized_skill_count."""

    def __init__(
        self, uncategorized_skill_count: int, total_skill_count: int
    ) -> None:
        super().__init__(
            'Expected total_skill_count to be greater than or equal to '
            'uncategorized_skill_count %s, received \'%s\''
            % (uncategorized_skill_count, total_skill_count)
        )


class InvalidTopicSummaryMappingError(TopicSummaryDomainError):
    """Error class for a published_story_exploration_mapping that is not a
    dict of story ids to lists of exploration ids.
    """

    # Here we use object because the mapping may receive values of any type
    # during validation.
    def __init__(self, mapping: object) -> None:
        super().__init__(
            'Expected published_story_exploration_mapping to map story ids '
            'to lists of exploration ids, received %s' % mapping
        )
