# Copyright 2016 The Oppia Authors. All Rights Reserved.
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

"""Domain objects for feedback models."""

from __future__ import annotations

import datetime

from core import feconf, feedback_constants, utils
from core.domain import feedback_domain_errors

from typing import Dict, List, Optional, TypedDict


class FeedbackThreadDict(TypedDict):
    """Dict for FeedbackThread object."""

    last_updated_msecs: float
    original_author_id: Optional[str]
    state_name: Optional[str]
    status: str
    subject: str
    summary: Optional[str]
    thread_id: str
    message_count: int
    last_nonempty_message_text: Optional[str]
    last_nonempty_message_author_id: Optional[str]


class FeedbackMessageDict(TypedDict):
    """Dict for FeedbackMessage object."""

    author_id: str
    created_on_msecs: float
    entity_type: str
    entity_id: str
    message_id: int
    text: str
    updated_status: str
    updated_subject: str


class FeedbackThread:
    """Domain object for a feedback thread.

    Attributes:
        thread_id: str. The feedback thread ID.
        entity_type: str. The type of entity the feedback thread is linked to.
        entity_id: str. The id of the entity.
        state_name: str|None. The name of the state associated with
            the feedback thread or None, if no state is associated.
        original_author_id: str|None. The ID of the original author, or None
            when the feedback was submitted anonymously.
        status: str. The current status of the thread. Status should
            be one of core.storage.feedback.gae_models.STATUS_CHOICES.
        subject: str. The subject of the feedback thread.
        summary: str|None. A summary of the feedback thread, or None if no
            summary is stored.
        has_suggestion: bool. Whether the feedback thread includes a
            suggestion.
        message_count: int. The number of messages posted onto the thread.
        created_on: datetime.datetime. The time when the feedback thread was
            created.
        last_updated: datetime.datetime. The time when the feedback thread
            was last updated.
        last_nonempty_message_text: str|None. Cached text of the last message in
            the thread with non-empty content, or None if there is no such
            message.
        last_nonempty_message_author_id: str|None. Cached ID for the user of the
            last message in the thread with non-empty content, or None if the
            message was made anonymously or if there is no such message.
    """

    def __init__(
        self,
        thread_id: str,
        entity_type: str,
        entity_id: str,
        state_name: Optional[str],
        original_author_id: Optional[str],
        status: str,
        subject: str,
        summary: Optional[str],
        has_suggestion: bool,
        message_count: int,
        created_on: datetime.datetime,
        last_updated: datetime.datetime,
        last_nonempty_message_text: Optional[str] = None,
        last_nonempty_message_author_id: Optional[str] = None,
    ) -> None:
        """Initializes a FeedbackThread object."""

        self.id = thread_id
        self.entity_type = entity_type
        self.entity_id = entity_id
        self.state_name = state_name
        self.original_author_id = original_author_id
        self.status = status
        self.subject = subject
        self.summary = summary
        self.has_suggestion = has_suggestion
        self.message_count = message_count

        self.created_on = created_on
        self.last_updated = last_updated
        self.last_nonempty_message_text = last_nonempty_message_text
        self.last_nonempty_message_author_id = last_nonempty_message_author_id

    def validate(self) -> None:
        """Validates the feedback thread domain object.

        Raises:
            InvalidFeedbackThreadIdError. The thread ID does not match its
                entity fields.
            InvalidFeedbackThreadEntityError. The entity type or ID is invalid.
            InvalidFeedbackThreadAuthorError. An author ID is invalid.
            InvalidFeedbackThreadStatusError. The status is unsupported.
            InvalidFeedbackThreadPropertyError. A property has an invalid type
                or value.
        """
        supported_entity_types = {
            feconf.ENTITY_TYPE_BLOG_POST,
            feconf.ENTITY_TYPE_EXPLORATION,
            feconf.ENTITY_TYPE_QUESTION,
            feconf.ENTITY_TYPE_SKILL,
            feconf.ENTITY_TYPE_TOPIC,
        }
        if self.entity_type not in supported_entity_types:
            raise feedback_domain_errors.InvalidFeedbackThreadEntityError(
                'Entity type %s is not supported.' % self.entity_type
            )
        if not isinstance(self.entity_id, str) or not self.entity_id:
            raise feedback_domain_errors.InvalidFeedbackThreadEntityError(
                'Entity ID must be a non-empty string.'
            )

        thread_id_parts = self.id.split('.', 2)
        if (
            len(thread_id_parts) != 3
            or thread_id_parts[0] != self.entity_type
            or thread_id_parts[1] != self.entity_id
            or not thread_id_parts[2]
        ):
            raise feedback_domain_errors.InvalidFeedbackThreadIdError(
                'Thread ID %s is inconsistent with its entity fields.' % self.id
            )

        for property_name, author_id in (
            ('original_author_id', self.original_author_id),
            (
                'last_nonempty_message_author_id',
                self.last_nonempty_message_author_id,
            ),
        ):
            if author_id is not None and not utils.is_user_id_valid(
                author_id,
                allow_system_user_id=(
                    property_name == 'last_nonempty_message_author_id'
                ),
                allow_pseudonymous_id=True,
            ):
                raise feedback_domain_errors.InvalidFeedbackThreadAuthorError(
                    '%s must be a valid user or pseudonymous ID.'
                    % property_name
                )

        if self.status not in feedback_constants.STATUS_CHOICES:
            raise feedback_domain_errors.InvalidFeedbackThreadStatusError(
                'Status %s is not supported.' % self.status
            )
        if not isinstance(self.subject, str):
            raise feedback_domain_errors.InvalidFeedbackThreadPropertyError(
                'Subject must be a string.'
            )
        if self.summary is not None and not isinstance(self.summary, str):
            raise feedback_domain_errors.InvalidFeedbackThreadPropertyError(
                'Summary must be a string or None.'
            )
        if not isinstance(self.has_suggestion, bool):
            raise feedback_domain_errors.InvalidFeedbackThreadPropertyError(
                'has_suggestion must be a bool.'
            )
        if (
            isinstance(self.message_count, bool)
            or not isinstance(self.message_count, int)
            or self.message_count < 0
        ):
            raise feedback_domain_errors.InvalidFeedbackThreadPropertyError(
                'message_count must be a non-negative integer.'
            )
        if self.last_nonempty_message_text is not None and not isinstance(
            self.last_nonempty_message_text, str
        ):
            raise feedback_domain_errors.InvalidFeedbackThreadPropertyError(
                'last_nonempty_message_text must be a string or None.'
            )
        if (
            self.last_nonempty_message_text is None
            and self.last_nonempty_message_author_id is not None
        ):
            raise feedback_domain_errors.InvalidFeedbackThreadPropertyError(
                'A cached message author cannot exist without cached text.'
            )

    def to_dict(self) -> FeedbackThreadDict:
        """Returns a dict representation of this FeedbackThread object.

        Returns:
            dict. A dict representation of the FeedbackThread object.
        """
        return {
            'last_updated_msecs': (
                utils.get_time_in_millisecs(self.last_updated)
            ),
            'original_author_id': self.original_author_id,
            'state_name': self.state_name,
            'status': self.status,
            'subject': self.subject,
            'summary': self.summary,
            'thread_id': self.id,
            'message_count': self.message_count,
            'last_nonempty_message_text': self.last_nonempty_message_text,
            'last_nonempty_message_author_id': (
                self.last_nonempty_message_author_id
            ),
        }

    def _get_full_message_id(self, message_id: int) -> str:
        """Returns the full id of the message.

        Args:
            message_id: int. The id of the message for which we have to fetch
                the complete message id.

        Returns:
            str. The full id corresponding to the given message id.
        """
        return '.'.join([self.id, str(message_id)])

    def get_last_two_message_ids(self) -> List[Optional[str]]:
        """Returns the full message ids of the last two messages of the thread.
        If the thread has only one message, the id of the second last message is
        None.

        Returns:
            list(str|None). The ids of the last two messages of the thread. If
            the message does not exist, None is returned.
        """
        return [
            self._get_full_message_id(i) if i >= 0 else None
            for i in range(self.message_count - 1, self.message_count - 3, -1)
        ]


class FeedbackMessage:
    """Domain object for a feedback message.

    Attributes:
        full_message_id: str. The ID of the feedback message.
        thread_id: str. The ID of the feedback thread containing this
            message.
        message_id: int. The ID of the feedback thread message.
        author_id: str. The ID of the message's author.
        updated_status: str. The new status of the feedback thread.
        updated_subject: str. The new feedback thread subject.
        text: str. The text for the full feedback thread message.
        created_on: datetime.datetime. The time when the feedback message was
            created.
        last_updated: datetime.datetime. The time when the feedback message
            was last updated.
        received_via_email: bool. Whether the feedback was received via email.
    """

    def __init__(
        self,
        full_message_id: str,
        thread_id: str,
        message_id: int,
        author_id: str,
        updated_status: str,
        updated_subject: str,
        text: str,
        created_on: datetime.datetime,
        last_updated: datetime.datetime,
        received_via_email: bool,
    ) -> None:
        self.id = full_message_id
        self.thread_id = thread_id
        self.message_id = message_id
        self.author_id = author_id
        self.updated_status = updated_status
        self.updated_subject = updated_subject
        self.text = text
        self.created_on = created_on
        self.last_updated = last_updated
        self.received_via_email = received_via_email

    @property
    def entity_id(self) -> str:
        """Returns the entity ID corresponding to this FeedbackMessage instance.

        Returns:
            str. The entity_id.
        """
        return self.id.split('.')[1]

    @property
    def entity_type(self) -> str:
        """Returns the entity type corresponding to this FeedbackMessage
        instance.

        Returns:
            str. The entity_type.
        """
        return self.id.split('.')[0]

    def to_dict(self) -> FeedbackMessageDict:
        """Returns a dict representation of this FeedbackMessage object.

        Returns:
            dict. Dict representation of the FeedbackMessage object.
        """
        return {
            'author_id': self.author_id,
            'created_on_msecs': utils.get_time_in_millisecs(self.created_on),
            'entity_type': self.entity_type,
            'entity_id': self.entity_id,
            'message_id': self.message_id,
            'text': self.text,
            'updated_status': self.updated_status,
            'updated_subject': self.updated_subject,
        }


class FullyQualifiedMessageIdentifier:
    """Domain object representing the full identifier of a message in a
    feedback thread.

    Attributes:
        thread_id: str. The ID of the thread.
        message_id: int. The ID of a message beloning to the thread.
    """

    def __init__(self, thread_id: str, message_id: int) -> None:
        self.thread_id = thread_id
        self.message_id = message_id


class FeedbackAnalytics:
    """Domain object representing feedback analytics for a specific entity.

    Attributes:
        entity_type: str. The type of entity the feedback thread is linked to.
        entity_id: str. The id of the entity.
        num_open_threads: int. The number of open threads associated with the
            entity.
        num_total_threads: int. The total number of threads associated with the
            entity (regardless of status).
    """

    def __init__(
        self,
        entity_type: str,
        entity_id: str,
        num_open_threads: int,
        num_total_threads: int,
    ) -> None:
        """Initializes a FeedbackAnalytics object."""

        self.id = entity_id
        self.entity_type = entity_type
        self.num_open_threads = num_open_threads
        self.num_total_threads = num_total_threads

    def to_dict(self) -> Dict[str, int]:
        """Returns the numbers of threads in the FeedbackAnalytics object.

        Attributes:
            dict. Dict representation of the numbers of threads in the
                FeedbackAnalytics object.
        """
        return {
            'num_open_threads': self.num_open_threads,
            'num_total_threads': self.num_total_threads,
        }


class FeedbackMessageReferenceDict(TypedDict):
    """Dict for FeedbackMessageReference object."""

    entity_type: str
    entity_id: str
    thread_id: str
    message_id: int


class FeedbackMessageReference:
    """Domain object for feedback message references.

    Attributes:
        entity_type: str. The type of entity the feedback thread is linked to.
        entity_id: str. The id of the entity.
        thread_id: str. The ID of the feedback thread.
        message_id: int. The ID of the feedback thread message.
    """

    def __init__(
        self, entity_type: str, entity_id: str, thread_id: str, message_id: int
    ) -> None:
        """Initializes FeedbackMessageReference object."""
        self.entity_type = entity_type
        self.entity_id = entity_id
        self.thread_id = thread_id
        self.message_id = message_id

    def to_dict(self) -> FeedbackMessageReferenceDict:
        """Returns dict representation of the FeedbackMessageReference object.

        Returns:
            dict. Dict representation of the FeedbackMessageReference object.
        """
        return {
            'entity_type': self.entity_type,
            'entity_id': self.entity_id,
            'thread_id': self.thread_id,
            'message_id': self.message_id,
        }
