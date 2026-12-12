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

"""Domain error classes for user domain objects."""

from __future__ import annotations

from core import utils


class LearnerGoalsDomainError(utils.ValidationError):
    """Base class for LearnerGoals domain errors."""

    pass


class InvalidLearnerGoalsUserIdError(LearnerGoalsDomainError):
    """Error class for an invalid user id."""

    # Here we use object because user_id may receive values of any type during
    # validation (e.g., None, int, or other unexpected types). The validation
    # error message should display whatever value was provided.
    def __init__(self, user_id: object) -> None:
        message = 'Expected user_id to be a valid user ID, received %s' % (
            user_id
        )
        super().__init__(message)


class InvalidLearnerGoalsTopicIdsListError(LearnerGoalsDomainError):
    """Error class for a list of topic ids in learner goals that is not a
    list.
    """

    # Here we use object because topic_ids may receive values of any type
    # during validation (e.g., None, int, or other unexpected types). The
    # validation error message should display whatever value was provided.
    def __init__(self, list_name: str, topic_ids: object) -> None:
        message = 'Expected %s to be a list, received %s' % (
            list_name,
            topic_ids,
        )
        super().__init__(message)


class InvalidLearnerGoalsTopicIdError(LearnerGoalsDomainError):
    """Error class for an invalid topic id in a list of learner goals."""

    # Here we use object because topic_id may receive values of any type during
    # validation (e.g., None, int, or other unexpected types). The validation
    # error message should display whatever value was provided.
    def __init__(self, list_name: str, topic_id: object) -> None:
        message = (
            'Expected every topic ID in %s to be a non-empty string, '
            'received %s' % (list_name, topic_id)
        )
        super().__init__(message)


class DuplicateLearnerGoalsTopicIdError(LearnerGoalsDomainError):
    """Error class for a topic id that appears more than once in a list of
    learner goals.
    """

    def __init__(self, list_name: str, topic_id: str) -> None:
        message = (
            'Expected %s to contain no duplicates, but topic ID %s appears '
            'more than once' % (list_name, topic_id)
        )
        super().__init__(message)


class TooManyTopicsToLearnError(LearnerGoalsDomainError):
    """Error class for learner goals with more topics to learn than allowed."""

    def __init__(self, max_count: int, actual_count: int) -> None:
        message = (
            'Expected topic_ids_to_learn to contain at most %d topics, '
            'received %d' % (max_count, actual_count)
        )
        super().__init__(message)
