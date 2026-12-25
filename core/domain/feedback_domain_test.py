# Copyright 2016 The Oppia Authors. All Rights Reserved.
#
# Licensed under the Apache License, Version 2.0 (the "License");
# you may not use this file except in compliance with the License.
# You may obtain a copy of the License at
#
#      http://www.apache.org/licenses/LICENSE-2.0
#
# Unless required by applicable law or agreed to in writing, softwar
# distributed under the License is distributed on an "AS-IS" BASIS,
# WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
# See the License for the specific language governing permissions and
# limitations under the License.

"""Tests for feedback domain objects."""

from __future__ import annotations

import datetime

from core import feconf, utils
from core.domain import feedback_domain, feedback_domain_errors
from core.tests import test_utils


class FeedbackThreadDomainUnitTests(test_utils.GenericTestBase):
    EXP_ID = 'exp0'
    THREAD_ID = 'exp0.thread0'

    def setUp(self) -> None:
        super().setUp()

        self.signup(self.VIEWER_EMAIL, self.VIEWER_USERNAME)
        self.viewer_id = self.get_user_id_from_email(self.VIEWER_EMAIL)

    def test_to_dict(self) -> None:
        fake_date = datetime.datetime(2016, 4, 10, 0, 0, 0, 0)
        expected_thread_dict: feedback_domain.FeedbackThreadDict = {
            'thread_id': self.THREAD_ID,
            'status': 'open',
            'state_name': 'a_state_name',
            'summary': 'test summary',
            'original_author_id': self.viewer_id,
            'message_count': 1,
            'subject': 'a subject',
            'last_updated_msecs': utils.get_time_in_millisecs(fake_date),
            'last_nonempty_message_text': 'last message',
            'last_nonempty_message_author_id': self.viewer_id,
        }
        observed_thread = feedback_domain.FeedbackThread(
            self.THREAD_ID,
            feconf.ENTITY_TYPE_EXPLORATION,
            self.EXP_ID,
            expected_thread_dict['state_name'],
            self.viewer_id,
            expected_thread_dict['status'],
            expected_thread_dict['subject'],
            expected_thread_dict['summary'],
            False,
            1,
            fake_date,
            fake_date,
            'last message',
            self.viewer_id,
        )
        self.assertDictEqual(expected_thread_dict, observed_thread.to_dict())

    def test_get_last_two_message_ids_from_thread_with_many_messages(
        self,
    ) -> None:
        fake_date = datetime.datetime(2016, 4, 10, 0, 0, 0, 0)
        thread = feedback_domain.FeedbackThread(
            self.THREAD_ID,
            feconf.ENTITY_TYPE_EXPLORATION,
            self.EXP_ID,
            'a_state_name',
            self.viewer_id,
            'open',
            'a subject',
            # This value of "5" decides the number of messages.
            'test summary',
            False,
            5,
            fake_date,
            fake_date,
            'last message',
            self.VIEWER_USERNAME,
        )

        self.assertEqual(
            thread.get_last_two_message_ids(),
            ['exp0.thread0.4', 'exp0.thread0.3'],
        )

    def test_get_last_two_message_ids_from_thread_with_only_one_message(
        self,
    ) -> None:
        fake_date = datetime.datetime(2016, 4, 10, 0, 0, 0, 0)
        thread = feedback_domain.FeedbackThread(
            self.THREAD_ID,
            feconf.ENTITY_TYPE_EXPLORATION,
            self.EXP_ID,
            'a_state_name',
            self.viewer_id,
            'open',
            'a subject',
            # This value of "1" decides the number of messages.
            'test summary',
            False,
            1,
            fake_date,
            fake_date,
            'last message',
            self.VIEWER_USERNAME,
        )

        self.assertEqual(
            thread.get_last_two_message_ids(), ['exp0.thread0.0', None]
        )

    def _create_valid_thread(self) -> feedback_domain.FeedbackThread:
        """Returns a valid feedback thread for validation tests."""
        fake_date = datetime.datetime(2016, 4, 10)
        return feedback_domain.FeedbackThread(
            'exploration.exp0.thread0',
            feconf.ENTITY_TYPE_EXPLORATION,
            self.EXP_ID,
            None,
            self.viewer_id,
            'open',
            'A subject',
            None,
            False,
            0,
            fake_date,
            fake_date,
        )

    def test_validate_accepts_valid_thread(self) -> None:
        self._create_valid_thread().validate()

    def test_validate_accepts_blog_post_thread(self) -> None:
        thread = self._create_valid_thread()
        thread.entity_type = feconf.ENTITY_TYPE_BLOG_POST
        thread.id = 'blog_post.%s.thread0' % thread.entity_id
        thread.validate()

    def test_validate_rejects_unsupported_entity_type(self) -> None:
        thread = self._create_valid_thread()
        thread.entity_type = 'invalid'
        with self.assertRaisesRegex(
            feedback_domain_errors.InvalidFeedbackThreadEntityError,
            'Entity type invalid is not supported',
        ):
            thread.validate()

    def test_validate_rejects_empty_entity_id(self) -> None:
        thread = self._create_valid_thread()
        thread.entity_id = ''
        with self.assertRaisesRegex(
            feedback_domain_errors.InvalidFeedbackThreadEntityError,
            'Entity ID must be a non-empty string',
        ):
            thread.validate()

    def test_validate_rejects_inconsistent_thread_id(self) -> None:
        invalid_thread_ids = [
            'invalid',
            'question.exp0.thread0',
            'exploration.other.thread0',
            'exploration.exp0.',
        ]
        for thread_id in invalid_thread_ids:
            thread = self._create_valid_thread()
            thread.id = thread_id
            with self.assertRaisesRegex(
                feedback_domain_errors.InvalidFeedbackThreadIdError,
                'is inconsistent with its entity fields',
            ):
                thread.validate()

    def test_validate_rejects_invalid_author_id(self) -> None:
        thread = self._create_valid_thread()
        thread.original_author_id = 'invalid id'
        with self.assertRaisesRegex(
            feedback_domain_errors.InvalidFeedbackThreadAuthorError,
            'must be a valid user or pseudonymous ID',
        ):
            thread.validate()

        thread = self._create_valid_thread()
        thread.last_nonempty_message_text = 'Text'
        thread.last_nonempty_message_author_id = 'invalid id'
        with self.assertRaisesRegex(
            feedback_domain_errors.InvalidFeedbackThreadAuthorError,
            'must be a valid user or pseudonymous ID',
        ):
            thread.validate()

    def test_validate_accepts_system_cached_author(self) -> None:
        for author_id in feconf.SYSTEM_USERS:
            thread = self._create_valid_thread()
            thread.last_nonempty_message_text = 'Text'
            thread.last_nonempty_message_author_id = author_id
            thread.validate()

    def test_validate_rejects_system_original_author(self) -> None:
        thread = self._create_valid_thread()
        thread.original_author_id = feconf.SUGGESTION_BOT_USER_ID
        with self.assertRaisesRegex(
            feedback_domain_errors.InvalidFeedbackThreadAuthorError,
            'must be a valid user or pseudonymous ID',
        ):
            thread.validate()

    def test_validate_rejects_invalid_status(self) -> None:
        thread = self._create_valid_thread()
        thread.status = 'invalid'
        with self.assertRaisesRegex(
            feedback_domain_errors.InvalidFeedbackThreadStatusError,
            'Status invalid is not supported',
        ):
            thread.validate()

    def test_validate_rejects_invalid_property_types(self) -> None:
        invalid_values = [
            ('subject', None, 'Subject'),
            ('summary', 1, 'Summary'),
            ('has_suggestion', 1, 'has_suggestion'),
            ('message_count', True, 'message_count'),
            ('message_count', -1, 'message_count'),
            ('last_nonempty_message_text', 1, 'last_nonempty_message_text'),
        ]
        for property_name, value, expected_message in invalid_values:
            thread = self._create_valid_thread()
            setattr(thread, property_name, value)
            with self.assertRaisesRegex(
                feedback_domain_errors.InvalidFeedbackThreadPropertyError,
                expected_message,
            ):
                thread.validate()

    def test_validate_rejects_cached_author_without_text(self) -> None:
        thread = self._create_valid_thread()
        thread.last_nonempty_message_author_id = self.viewer_id
        with self.assertRaisesRegex(
            feedback_domain_errors.InvalidFeedbackThreadPropertyError,
            'cached message author cannot exist without cached text',
        ):
            thread.validate()


class FeedbackMessageDomainUnitTests(test_utils.GenericTestBase):
    EXP_ID = 'exp0'
    MESSAGE_ID = 0
    THREAD_ID = 'exploration.exp0.thread0'
    FULL_MESSAGE_ID = '%s.%s' % (THREAD_ID, str(MESSAGE_ID))

    def setUp(self) -> None:
        super().setUp()
        self.signup(self.OWNER_EMAIL, self.OWNER_USERNAME)
        self.owner_id = self.get_user_id_from_email(self.OWNER_EMAIL)

    def test_to_dict(self) -> None:
        fake_date = datetime.datetime(2016, 4, 10, 0, 0, 0, 0)
        expected_message_dict: feedback_domain.FeedbackMessageDict = {
            'author_id': self.owner_id,
            'created_on_msecs': utils.get_time_in_millisecs(fake_date),
            'entity_type': feconf.ENTITY_TYPE_EXPLORATION,
            'entity_id': self.EXP_ID,
            'message_id': self.MESSAGE_ID,
            'text': 'a message text',
            'updated_status': 'open',
            'updated_subject': 'an updated subject',
        }
        observed_message = feedback_domain.FeedbackMessage(
            self.FULL_MESSAGE_ID,
            self.THREAD_ID,
            self.MESSAGE_ID,
            self.owner_id,
            expected_message_dict['updated_status'],
            expected_message_dict['updated_subject'],
            expected_message_dict['text'],
            fake_date,
            fake_date,
            False,
        )
        self.assertDictEqual(expected_message_dict, observed_message.to_dict())


class FeedbackAnalyticsDomainUnitTests(test_utils.GenericTestBase):
    EXP_ID = 'exp0'

    def test_to_dict(self) -> None:
        expected_thread_analytics = feedback_domain.FeedbackAnalytics(
            feconf.ENTITY_TYPE_EXPLORATION, self.EXP_ID, 1, 2
        )
        self.assertDictEqual(
            expected_thread_analytics.to_dict(),
            {'num_open_threads': 1, 'num_total_threads': 2},
        )


class FeedbackMessageReferenceDomainTests(test_utils.GenericTestBase):
    def setUp(self) -> None:
        super().setUp()
        self.exp_id = 'exp'
        self.message_id = 10
        self.thread_id = 'exp.thread'

    def test_to_dict(self) -> None:
        expected_feedback_message_reference: feedback_domain.FeedbackMessageReferenceDict = {
            'entity_type': feconf.ENTITY_TYPE_EXPLORATION,
            'entity_id': self.exp_id,
            'thread_id': self.thread_id,
            'message_id': self.message_id,
        }

        observed_feedback_message_reference = (
            feedback_domain.FeedbackMessageReference(
                feconf.ENTITY_TYPE_EXPLORATION,
                self.exp_id,
                self.thread_id,
                self.message_id,
            )
        )

        self.assertDictEqual(
            observed_feedback_message_reference.to_dict(),
            expected_feedback_message_reference,
        )
