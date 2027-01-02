# coding: utf-8
#
# Copyright 2014 The Oppia Authors. All Rights Reserved.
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

"""Tests for event handling."""

from __future__ import annotations

import importlib
import inspect
import logging
import re

from core import feconf, utils
from core.domain import (
    event_services,
    exp_domain,
    exp_fetchers,
    feedback_services,
    stats_domain,
    stats_services,
    taskqueue_services,
    user_services,
)
from core.platform import models
from core.tests import test_utils

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import (
        datastore_services,
        feedback_models,
        stats_models,
        user_models,
    )

(stats_models, feedback_models, user_models) = models.Registry.import_models(
    [models.Names.STATISTICS, models.Names.FEEDBACK, models.Names.USER]
)

datastore_services = models.Registry.import_datastore_services()


class MockNumbersModel(datastore_services.Model):
    number = datastore_services.IntegerProperty()


class BaseEventHandlerTests(test_utils.GenericTestBase):
    def test_handle_event_raises_not_implemented_error(self) -> None:
        with self.assertRaisesRegex(
            NotImplementedError,
            re.escape(
                'Subclasses of BaseEventHandler should implement the '
                '_handle_event() method, using explicit arguments '
                '(no *args or **kwargs).'
            ),
        ):
            event_services.BaseEventHandler.record()


class ExplorationActualStartEventHandlerTests(test_utils.GenericTestBase):
    def test_record_exploration_actual_start_events(self) -> None:
        all_models = (
            stats_models.ExplorationActualStartEventLogEntryModel.get_all()
        )
        self.assertEqual(all_models.count(), 0)

        event_services.ExplorationActualStartEventHandler.record(
            'exp_id', 1, 'state_name', 'session_id'
        )

        all_models = (
            stats_models.ExplorationActualStartEventLogEntryModel.get_all()
        )
        self.assertEqual(all_models.count(), 1)

        model = all_models.get()

        # Ruling out the possibility of None for mypy type checking.
        assert model is not None
        self.assertEqual(model.exp_id, 'exp_id')
        self.assertEqual(model.state_name, 'state_name')
        self.assertEqual(model.session_id, 'session_id')
        self.assertEqual(model.exp_version, 1)


class SolutionHitEventHandlerTests(test_utils.GenericTestBase):
    def test_record_solution_hit_events(self) -> None:
        all_models = stats_models.SolutionHitEventLogEntryModel.get_all()
        self.assertEqual(all_models.count(), 0)

        event_services.SolutionHitEventHandler.record(
            'exp_id', 1, 'state_name', 'session_id', 2.0
        )

        all_models = stats_models.SolutionHitEventLogEntryModel.get_all()
        self.assertEqual(all_models.count(), 1)

        model = all_models.get()

        # Ruling out the possibility of None for mypy type checking.
        assert model is not None
        self.assertEqual(model.exp_id, 'exp_id')
        self.assertEqual(model.state_name, 'state_name')
        self.assertEqual(model.session_id, 'session_id')
        self.assertEqual(model.exp_version, 1)
        self.assertEqual(model.time_spent_in_state_secs, 2.0)


class StartExplorationEventHandlerTests(test_utils.GenericTestBase):
    def test_recording_exploration_start_events(self) -> None:

        all_models = stats_models.StartExplorationEventLogEntryModel.get_all()
        self.assertEqual(all_models.count(), 0)

        event_services.StartExplorationEventHandler.record(
            'exp_id', 1, 'state_name', 'session_id', {}, feconf.PLAY_TYPE_NORMAL
        )

        all_models = stats_models.StartExplorationEventLogEntryModel.get_all()
        self.assertEqual(all_models.count(), 1)

        model = all_models.get()

        # Ruling out the possibility of None for mypy type checking.
        assert model is not None
        self.assertEqual(model.event_type, feconf.EVENT_TYPE_START_EXPLORATION)
        self.assertEqual(model.exploration_id, 'exp_id')
        self.assertEqual(model.exploration_version, 1)
        self.assertEqual(model.state_name, 'state_name')
        self.assertEqual(model.session_id, 'session_id')
        self.assertEqual(model.params, {})
        self.assertEqual(model.play_type, feconf.PLAY_TYPE_NORMAL)


class MaybeLeaveExplorationEventHandlerTests(test_utils.GenericTestBase):
    def test_recording_exploration_leave_events(self) -> None:

        all_models = (
            stats_models.MaybeLeaveExplorationEventLogEntryModel.get_all()
        )
        self.assertEqual(all_models.count(), 0)

        event_services.MaybeLeaveExplorationEventHandler.record(
            'exp_id',
            1,
            'state name',
            'session_id',
            2,
            {},
            feconf.PLAY_TYPE_NORMAL,
        )

        all_models = (
            stats_models.MaybeLeaveExplorationEventLogEntryModel.get_all()
        )
        self.assertEqual(all_models.count(), 1)

        model = all_models.get()

        # Ruling out the possibility of None for mypy type checking.
        assert model is not None
        self.assertEqual(
            model.event_type, feconf.EVENT_TYPE_MAYBE_LEAVE_EXPLORATION
        )
        self.assertEqual(model.exploration_id, 'exp_id')
        self.assertEqual(model.exploration_version, 1)
        self.assertEqual(model.state_name, 'state name')
        self.assertEqual(model.session_id, 'session_id')
        self.assertEqual(model.client_time_spent_in_secs, 2)
        self.assertEqual(model.params, {})
        self.assertEqual(model.play_type, feconf.PLAY_TYPE_NORMAL)

    def test_recording_leave_event_with_non_string_params(self) -> None:
        # The reader controller accepts int, float, dict and list param
        # values as well as strings, so these must pass validation.
        params = {
            'str_param': 'value',
            'int_param': 3,
            'float_param': 1.5,
            'dict_param': {'key': 'value'},
            'list_param': ['value'],
        }
        event_services.MaybeLeaveExplorationEventHandler.record(
            'exp_id',
            1,
            'state name',
            'session_id',
            2.5,
            params,
            feconf.PLAY_TYPE_NORMAL,
        )

        model = (
            stats_models.MaybeLeaveExplorationEventLogEntryModel.get_all().get()
        )
        # Ruling out the possibility of None for mypy type checking.
        assert model is not None
        self.assertEqual(model.params, params)

    def test_get_maybe_leave_exp_event_from_model(self) -> None:
        event_services.MaybeLeaveExplorationEventHandler.record(
            'exp_id',
            1,
            'state name',
            'session_id',
            2.5,
            {'param1': 'val1'},
            feconf.PLAY_TYPE_NORMAL,
        )
        model = (
            stats_models.MaybeLeaveExplorationEventLogEntryModel.get_all().get()
        )
        # Ruling out the possibility of None for mypy type checking.
        assert model is not None

        domain_entry = event_services.get_maybe_leave_exp_event_from_model(
            model
        )
        self.assertEqual(
            domain_entry.event_type, feconf.EVENT_TYPE_MAYBE_LEAVE_EXPLORATION
        )
        self.assertEqual(domain_entry.exploration_id, 'exp_id')
        self.assertEqual(domain_entry.exploration_version, 1)
        self.assertEqual(domain_entry.state_name, 'state name')
        self.assertEqual(domain_entry.session_id, 'session_id')
        self.assertEqual(domain_entry.client_time_spent_in_secs, 2.5)
        self.assertEqual(domain_entry.params, {'param1': 'val1'})
        self.assertEqual(domain_entry.play_type, feconf.PLAY_TYPE_NORMAL)
        self.assertEqual(
            domain_entry.event_schema_version,
            feconf.CURRENT_EVENT_MODELS_SCHEMA_VERSION,
        )

    def test_save_maybe_leave_exp_event(self) -> None:
        maybe_leave_event = stats_domain.MaybeLeaveExplorationEventLogEntry(
            feconf.EVENT_TYPE_MAYBE_LEAVE_EXPLORATION,
            'exp_id',
            1,
            'state name',
            'session_id',
            2.5,
            {'param1': 'val1'},
            feconf.PLAY_TYPE_NORMAL,
            feconf.CURRENT_EVENT_MODELS_SCHEMA_VERSION,
        )

        event_id = event_services.save_maybe_leave_exp_event(maybe_leave_event)

        model = stats_models.MaybeLeaveExplorationEventLogEntryModel.get(
            event_id
        )
        # Ruling out the possibility of None for mypy type checking.
        assert model is not None
        self.assertEqual(
            event_services.get_maybe_leave_exp_event_from_model(
                model
            ).to_dict(),
            maybe_leave_event.to_dict(),
        )

    def test_recording_leave_event_with_invalid_data_raises_error(
        self,
    ) -> None:
        with self.assertRaisesRegex(
            utils.ValidationError, 'Invalid exploration_id'
        ):
            event_services.MaybeLeaveExplorationEventHandler.record(
                'invalid@id!',
                1,
                'state name',
                'session_id',
                2.5,
                {},
                feconf.PLAY_TYPE_NORMAL,
            )

        # Nothing is saved when validation fails.
        all_models = (
            stats_models.MaybeLeaveExplorationEventLogEntryModel.get_all()
        )
        self.assertEqual(all_models.count(), 0)


class CompleteExplorationEventHandlerTests(test_utils.GenericTestBase):
    def test_recording_exploration_leave_events(self) -> None:

        all_models = (
            stats_models.CompleteExplorationEventLogEntryModel.get_all()
        )
        self.assertEqual(all_models.count(), 0)

        event_services.CompleteExplorationEventHandler.record(
            'exp_id',
            1,
            'state_name',
            'session_id',
            2,
            {},
            feconf.PLAY_TYPE_NORMAL,
        )

        all_models = (
            stats_models.CompleteExplorationEventLogEntryModel.get_all()
        )
        self.assertEqual(all_models.count(), 1)

        model = all_models.get()

        # Ruling out the possibility of None for mypy type checking.
        assert model is not None
        self.assertEqual(
            model.event_type, feconf.EVENT_TYPE_COMPLETE_EXPLORATION
        )
        self.assertEqual(model.exploration_id, 'exp_id')
        self.assertEqual(model.exploration_version, 1)
        self.assertEqual(model.state_name, 'state_name')
        self.assertEqual(model.session_id, 'session_id')
        self.assertEqual(model.client_time_spent_in_secs, 2)
        self.assertEqual(model.params, {})
        self.assertEqual(model.play_type, feconf.PLAY_TYPE_NORMAL)


class RateExplorationEventHandlerTests(test_utils.GenericTestBase):
    def test_recording_exploration_rating_events(self) -> None:

        all_models = stats_models.RateExplorationEventLogEntryModel.get_all()
        self.assertEqual(all_models.count(), 0)

        event_services.RateExplorationEventHandler.record(
            'exp_id', 'user_id', 3, 2
        )

        all_models = stats_models.RateExplorationEventLogEntryModel.get_all()
        self.assertEqual(all_models.count(), 1)

        model = all_models.get()

        # Ruling out the possibility of None for mypy type checking.
        assert model is not None
        self.assertEqual(model.event_type, feconf.EVENT_TYPE_RATE_EXPLORATION)
        self.assertEqual(model.exploration_id, 'exp_id')
        self.assertEqual(model.rating, 3)
        self.assertEqual(model.old_rating, 2)


class StateHitEventHandlerTests(test_utils.GenericTestBase):
    def test_record_state_hit_events(self) -> None:
        all_models = stats_models.StateHitEventLogEntryModel.get_all()
        self.assertEqual(all_models.count(), 0)

        event_services.StateHitEventHandler.record(
            'exp_id',
            1,
            'state_name',
            'session_id',
            {},
            feconf.PLAY_TYPE_PLAYTEST,
        )

        all_models = stats_models.StateHitEventLogEntryModel.get_all()
        self.assertEqual(all_models.count(), 1)

        model = all_models.get()

        # Ruling out the possibility of None for mypy type checking.
        assert model is not None
        self.assertEqual(model.exploration_id, 'exp_id')
        self.assertEqual(model.state_name, 'state_name')
        self.assertEqual(model.session_id, 'session_id')
        self.assertEqual(model.exploration_version, 1)
        self.assertEqual(model.params, {})
        self.assertEqual(model.play_type, feconf.PLAY_TYPE_PLAYTEST)


class StateCompleteEventHandlerTests(test_utils.GenericTestBase):
    def test_record_state_complete_events(self) -> None:
        all_models = stats_models.StateCompleteEventLogEntryModel.get_all()
        self.assertEqual(all_models.count(), 0)

        event_services.StateCompleteEventHandler.record(
            'exp_id', 1, 'state_name', 'session_id', 2.0
        )

        all_models = stats_models.StateCompleteEventLogEntryModel.get_all()
        self.assertEqual(all_models.count(), 1)

        model = all_models.get()

        # Ruling out the possibility of None for mypy type checking.
        assert model is not None
        self.assertEqual(model.exp_id, 'exp_id')
        self.assertEqual(model.state_name, 'state_name')
        self.assertEqual(model.session_id, 'session_id')
        self.assertEqual(model.exp_version, 1)
        self.assertEqual(model.time_spent_in_state_secs, 2.0)


class LeaveForRefresherExpEventHandlerTests(test_utils.GenericTestBase):
    def test_record_leave_for_refresher_exploration_events(self) -> None:
        all_models = stats_models.LeaveForRefresherExplorationEventLogEntryModel.get_all()
        self.assertEqual(all_models.count(), 0)

        event_services.LeaveForRefresherExpEventHandler.record(
            'exp_id', 'ref_exp_id', 1, 'state_name', 'session_id', 2.0
        )

        all_models = stats_models.LeaveForRefresherExplorationEventLogEntryModel.get_all()
        self.assertEqual(all_models.count(), 1)

        model = all_models.get()

        # Ruling out the possibility of None for mypy type checking.
        assert model is not None
        self.assertEqual(model.exp_id, 'exp_id')
        self.assertEqual(model.refresher_exp_id, 'ref_exp_id')
        self.assertEqual(model.state_name, 'state_name')
        self.assertEqual(model.session_id, 'session_id')
        self.assertEqual(model.exp_version, 1)
        self.assertEqual(model.time_spent_in_state_secs, 2.0)


class LeaveForRefresherExplorationEventTests(test_utils.GenericTestBase):
    """Tests for leave for refresher exploration event conversion and
    saving."""

    def test_get_leave_for_refresher_exp_event_from_model(self) -> None:
        event_id = (
            stats_models.LeaveForRefresherExplorationEventLogEntryModel.create(
                'exp_id1',
                'ref_exp_id1',
                1,
                'state_name1',
                'session_id1',
                2.0,
            )
        )
        event_model = (
            stats_models.LeaveForRefresherExplorationEventLogEntryModel.get(
                event_id
            )
        )

        # Ruling out the possibility of None for mypy type checking.
        assert event_model is not None
        event = event_services.get_leave_for_refresher_exp_event_from_model(
            event_model
        )

        self.assertEqual(event.exp_id, 'exp_id1')
        self.assertEqual(event.refresher_exp_id, 'ref_exp_id1')
        self.assertEqual(event.exp_version, 1)
        self.assertEqual(event.state_name, 'state_name1')
        self.assertEqual(event.session_id, 'session_id1')
        self.assertEqual(event.time_spent_in_state_secs, 2.0)
        self.assertEqual(
            event.event_schema_version,
            feconf.CURRENT_EVENT_MODELS_SCHEMA_VERSION,
        )

    def test_save_leave_for_refresher_exp_event(self) -> None:
        event = stats_domain.LeaveForRefresherExplorationEventLogEntry(
            'exp_id1',
            'ref_exp_id1',
            1,
            'state_name1',
            'session_id1',
            2.0,
            2,
        )

        event_id = event_services.save_leave_for_refresher_exp_event(event)

        saved_model = (
            stats_models.LeaveForRefresherExplorationEventLogEntryModel.get(
                event_id
            )
        )

        # Ruling out the possibility of None for mypy type checking.
        assert saved_model is not None
        self.assertEqual(saved_model.exp_id, 'exp_id1')
        self.assertEqual(saved_model.refresher_exp_id, 'ref_exp_id1')
        self.assertEqual(saved_model.exp_version, 1)
        self.assertEqual(saved_model.state_name, 'state_name1')
        self.assertEqual(saved_model.session_id, 'session_id1')
        self.assertEqual(saved_model.time_spent_in_state_secs, 2.0)
        self.assertEqual(
            saved_model.event_schema_version,
            feconf.CURRENT_EVENT_MODELS_SCHEMA_VERSION,
        )

    def test_save_leave_for_refresher_exp_event_with_invalid_event(
        self,
    ) -> None:
        event = stats_domain.LeaveForRefresherExplorationEventLogEntry(
            'exp_id1',
            'ref_exp_id1',
            0,
            'state_name1',
            'session_id1',
            2.0,
            2,
        )

        with self.assertRaisesRegex(
            utils.ValidationError,
            'Expected exp_version to be greater than 0',
        ):
            event_services.save_leave_for_refresher_exp_event(event)


class FeedbackThreadCreatedEventHandlerTests(test_utils.GenericTestBase):
    def test_new_feedback_thread_creation_events(self) -> None:

        exp_id = 'exp_id'

        event_services.FeedbackThreadCreatedEventHandler.record(exp_id)
        thread = feedback_services.get_thread_analytics(exp_id)
        self.assertEqual(thread.id, exp_id)
        self.assertEqual(thread.num_open_threads, 1)
        self.assertEqual(thread.num_total_threads, 1)

        event_services.FeedbackThreadCreatedEventHandler.record(exp_id)
        thread = feedback_services.get_thread_analytics(exp_id)
        self.assertEqual(thread.id, exp_id)
        self.assertEqual(thread.num_open_threads, 2)
        self.assertEqual(thread.num_total_threads, 2)


class FeedbackThreadStatusChangedEventHandlerTests(test_utils.GenericTestBase):
    def test_recording_reopening_feedback_thread_events(self) -> None:

        exp_id = 'exp_id'

        # Changing Status from closed to open.
        event_services.FeedbackThreadStatusChangedEventHandler.record(
            exp_id, '', feedback_models.STATUS_CHOICES_OPEN
        )

        thread = feedback_services.get_thread_analytics(exp_id)
        self.assertEqual(thread.id, exp_id)
        self.assertEqual(thread.num_open_threads, 1)

        # Changing Status from open to closed.
        event_services.FeedbackThreadStatusChangedEventHandler.record(
            exp_id, feedback_models.STATUS_CHOICES_OPEN, ''
        )

        thread = feedback_services.get_thread_analytics(exp_id)
        self.assertEqual(thread.id, exp_id)
        self.assertEqual(thread.num_open_threads, 0)


class TestEventHandler(event_services.BaseEventHandler):
    """Mock event class for processing events of type 'test_event'."""

    EVENT_TYPE = 'test_event'

    @classmethod
    def _handle_event(cls, number: int) -> None:
        """Mock event handler method to process 'test_event' events."""
        MockNumbersModel(number=number).put()


class EventHandlerUnitTests(test_utils.GenericTestBase):
    """Test basic event handler operations."""

    def test_handle_event_method_is_called(self) -> None:
        self.assertEqual(MockNumbersModel.query().count(), 0)
        TestEventHandler.record(2)
        self.assertEqual(MockNumbersModel.query().count(), 1)
        self.assertEqual(
            [
                numbers_model.number
                for numbers_model in MockNumbersModel.query()
            ],
            [2],
        )


class StatsEventsHandlerUnitTests(test_utils.GenericTestBase):
    """Tests related to the stats events handler."""

    def test_stats_events_with_undefined_state_name_gets_logged(self) -> None:
        observed_log_messages = []

        def _mock_logging_function(msg: str, *args: str) -> None:
            """Mocks logging.error()."""
            observed_log_messages.append(msg % args)

        logging_swap = self.swap(logging, 'error', _mock_logging_function)
        with logging_swap:
            event_services.StatsEventsHandler.record(
                'eid1',
                1,
                {
                    'num_starts': 1,
                    'num_actual_starts': 0,
                    'num_completions': 0,
                    'state_stats_mapping': {'undefined': {}},
                },
            )
        self.process_and_flush_pending_tasks()

        self.assertEqual(len(observed_log_messages), 1)
        self.assertEqual(
            observed_log_messages,
            [
                'Aggregated stats contains an undefined state name: [\''
                'undefined\']'
            ],
        )

    def test_stats_events_successfully_updated(self) -> None:

        all_models = stats_models.ExplorationStatsModel.get_all()
        self.assertEqual(all_models.count(), 0)

        exp_id = 'eid1'
        self.save_new_valid_exploration(exp_id, self.OWNER_EMAIL)
        exploration = exp_fetchers.get_exploration_by_id(exp_id)
        event_services.StatsEventsHandler.record(
            exp_id,
            exploration.version,
            {'state_stats_mapping': {'Introduction': {}}},
        )

        all_models = stats_models.ExplorationStatsModel.get_all()
        self.assertEqual(all_models.count(), 1)
        model = all_models.get()
        # Ruling out the possibility of None for mypy type checking.
        assert model is not None
        self.assertEqual(model.exp_id, exp_id)
        self.assertEqual(model.exp_version, exploration.version)

    def test_stats_events_not_latest_version_does_not_defer_task(self) -> None:
        """Checks that stats event is not deferred when not latest version."""
        exp_id = 'eid1'
        self.save_new_valid_exploration(exp_id, self.OWNER_EMAIL)
        exploration = exp_fetchers.get_exploration_by_id(exp_id)

        defer_calls = []

        def _mock_defer(fn_identifier: str, queue_name: str) -> None:
            defer_calls.append((queue_name, fn_identifier))

        defer_swap = self.swap(taskqueue_services, 'defer', _mock_defer)

        with defer_swap:
            event_services.StatsEventsHandler.record(
                exp_id,
                exploration.version - 1,
                {'state_stats_mapping': {'Introduction': {}}},
            )

        self.assertEqual(defer_calls, [])


class AnswerSubmissionEventHandlerTests(test_utils.GenericTestBase):
    def test_answer_submission(self) -> None:
        all_models = stats_models.AnswerSubmittedEventLogEntryModel.get_all()
        self.assertEqual(all_models.count(), 0)

        exp_id = 'eid1'
        session_id = 'sid1'
        category = exp_domain.DEFAULT_OUTCOME_CLASSIFICATION
        self.save_new_valid_exploration(exp_id, self.OWNER_EMAIL)
        exploration = exp_fetchers.get_exploration_by_id(exp_id)

        event_services.AnswerSubmissionEventHandler.record(
            exp_id,
            exploration.version,
            state_name=feconf.DEFAULT_INIT_STATE_NAME,
            interaction_id='TextInput',
            answer_group_index=1,
            rule_spec_index=1,
            classification_categorization=category,
            session_id=session_id,
            time_spent_in_secs=2,
            params={},
            normalized_answer='answer_submitted',
        )

        state_answers = stats_services.get_state_answers(
            exp_id, exploration.version, exploration.init_state_name
        )
        # Ruling out the possibility of None for mypy type checking.
        assert state_answers is not None

        self.assertEqual(
            state_answers.get_submitted_answer_dict_list(),
            [
                {
                    'answer': 'answer_submitted',
                    'time_spent_in_sec': 2.0,
                    'answer_group_index': 1,
                    'rule_spec_index': 1,
                    'classification_categorization': category,
                    'session_id': session_id,
                    'interaction_id': 'TextInput',
                    'params': {},
                    'rule_spec_str': None,
                    'answer_str': None,
                }
            ],
        )

        all_models = stats_models.AnswerSubmittedEventLogEntryModel.get_all()
        self.assertEqual(all_models.count(), 1)

        model = all_models.get()

        # Ruling out the possibility of None for mypy type checking.
        assert model is not None
        self.assertEqual(model.exp_id, exp_id)
        self.assertEqual(model.exp_version, exploration.version)


class EventHandlerNameTests(test_utils.GenericTestBase):
    def test_event_handler_names(self) -> None:
        """This function checks for duplicate event handlers."""

        all_python_files = self.get_all_python_files()
        all_event_handlers = []

        for file_name in all_python_files:
            if file_name.endswith('_test'):
                continue

            python_module = importlib.import_module(file_name)
            for name, clazz in inspect.getmembers(
                python_module, predicate=inspect.isclass
            ):
                all_base_classes = [
                    base_class.__name__
                    for base_class in (inspect.getmro(clazz))
                ]
                # Check that it is a subclass of 'BaseEventHandler'.
                if (
                    'BaseEventHandler' in all_base_classes
                    and name != 'BaseEventHandler'
                ):
                    # Event handler class should specify an event type.
                    self.assertIsNotNone(clazz.EVENT_TYPE)

                    all_event_handlers.append(name)

        expected_event_handlers = [
            'StatsEventsHandler',
            'AnswerSubmissionEventHandler',
            'ExplorationActualStartEventHandler',
            'SolutionHitEventHandler',
            'StartExplorationEventHandler',
            'MaybeLeaveExplorationEventHandler',
            'CompleteExplorationEventHandler',
            'RateExplorationEventHandler',
            'StateHitEventHandler',
            'StateCompleteEventHandler',
            'LeaveForRefresherExpEventHandler',
            'FeedbackThreadCreatedEventHandler',
            'FeedbackThreadStatusChangedEventHandler',
        ]

        self.assertEqual(
            sorted(all_event_handlers), sorted(expected_event_handlers)
        )


class UserStatsEventsFunctionsTests(test_utils.GenericTestBase):
    def setUp(self) -> None:
        super().setUp()
        self.signup(self.CURRICULUM_ADMIN_EMAIL, self.CURRICULUM_ADMIN_USERNAME)
        self.admin_id = self.get_user_id_from_email(self.CURRICULUM_ADMIN_EMAIL)
        self.exploration = self.save_new_valid_exploration(
            'exp_id', self.admin_id
        )

    def test_average_ratings_of_users_exps_are_calculated_correctly(
        self,
    ) -> None:

        admin_average_ratings = user_services.get_dashboard_stats(
            self.admin_id
        )['average_ratings']
        self.assertIsNone(admin_average_ratings)

        event_services.handle_exploration_rating('exp_id', 5, None)
        admin_average_ratings = user_services.get_dashboard_stats(
            self.admin_id
        )['average_ratings']
        self.assertEqual(admin_average_ratings, 5)

        user_models.UserStatsModel(
            id=self.admin_id, average_ratings=None, num_ratings=0, total_plays=0
        ).put()

        admin_average_ratings = user_services.get_dashboard_stats(
            self.admin_id
        )['average_ratings']
        self.assertIsNone(admin_average_ratings)

        event_services.handle_exploration_rating('exp_id', 5, None)
        admin_average_ratings = user_services.get_dashboard_stats(
            self.admin_id
        )['average_ratings']
        self.assertEqual(admin_average_ratings, 5)

        event_services.handle_exploration_rating('exp_id', 1, None)
        admin_average_ratings = user_services.get_dashboard_stats(
            self.admin_id
        )['average_ratings']
        self.assertEqual(admin_average_ratings, 3)

        event_services.handle_exploration_rating('exp_id', 1, 5)
        admin_average_ratings = user_services.get_dashboard_stats(
            self.admin_id
        )['average_ratings']
        self.assertEqual(admin_average_ratings, 1)

    def test_total_plays_of_users_exps_are_calculated_correctly(self) -> None:
        admin_total_plays = user_services.get_dashboard_stats(self.admin_id)[
            'total_plays'
        ]
        self.assertEqual(admin_total_plays, 0)

        event_services.handle_exploration_start('exp_id')
        admin_total_plays = user_services.get_dashboard_stats(self.admin_id)[
            'total_plays'
        ]
        self.assertEqual(admin_total_plays, 1)

        event_services.handle_exploration_start('exp_id')
        admin_total_plays = user_services.get_dashboard_stats(self.admin_id)[
            'total_plays'
        ]
        self.assertEqual(admin_total_plays, 2)
