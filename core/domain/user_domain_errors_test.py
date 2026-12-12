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

"""Tests for user domain error classes."""

from __future__ import annotations

from core import utils
from core.domain import user_domain_errors
from core.tests import test_utils


class LearnerGoalsDomainErrorsTests(test_utils.GenericTestBase):
    """Tests for LearnerGoals domain error classes."""

    def test_errors_are_validation_errors(self) -> None:
        self.assertTrue(
            issubclass(
                user_domain_errors.LearnerGoalsDomainError,
                utils.ValidationError,
            )
        )
        for error_class in (
            user_domain_errors.InvalidLearnerGoalsUserIdError,
            user_domain_errors.InvalidLearnerGoalsTopicIdsListError,
            user_domain_errors.InvalidLearnerGoalsTopicIdError,
            user_domain_errors.DuplicateLearnerGoalsTopicIdError,
            user_domain_errors.TooManyTopicsToLearnError,
        ):
            self.assertTrue(
                issubclass(
                    error_class, user_domain_errors.LearnerGoalsDomainError
                )
            )

    def test_invalid_user_id_error_message(self) -> None:
        self.assertEqual(
            str(user_domain_errors.InvalidLearnerGoalsUserIdError(None)),
            'Expected user_id to be a valid user ID, received None',
        )

    def test_invalid_topic_ids_list_error_message(self) -> None:
        self.assertEqual(
            str(
                user_domain_errors.InvalidLearnerGoalsTopicIdsListError(
                    'topic_ids_to_learn', None
                )
            ),
            'Expected topic_ids_to_learn to be a list, received None',
        )

    def test_invalid_topic_id_error_message(self) -> None:
        self.assertEqual(
            str(
                user_domain_errors.InvalidLearnerGoalsTopicIdError(
                    'topic_ids_to_learn', 123
                )
            ),
            'Expected every topic ID in topic_ids_to_learn to be a non-empty '
            'string, received 123',
        )

    def test_duplicate_topic_id_error_message(self) -> None:
        self.assertEqual(
            str(
                user_domain_errors.DuplicateLearnerGoalsTopicIdError(
                    'topic_ids_to_master', 'topic_id'
                )
            ),
            'Expected topic_ids_to_master to contain no duplicates, but topic '
            'ID topic_id appears more than once',
        )

    def test_too_many_topics_to_learn_error_message(self) -> None:
        self.assertEqual(
            str(user_domain_errors.TooManyTopicsToLearnError(5, 6)),
            'Expected topic_ids_to_learn to contain at most 5 topics, '
            'received 6',
        )
