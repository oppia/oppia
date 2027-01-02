# Copyright 2022 The Oppia Authors. All Rights Reserved.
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

"""Unit tests for the cloud_transaction_services.py"""

from __future__ import annotations

import threading

from core.platform import models
from core.platform.transactions import cloud_transaction_services
from core.tests import test_utils

from google.api_core import exceptions
from typing import Callable, List

(stats_models,) = models.Registry.import_models([models.Names.STATISTICS])
datastore_services = models.Registry.import_datastore_services()


class CloudTransactionServicesTests(test_utils.GenericTestBase):
    """Unit tests for the cloud_transaction_services.py"""

    def test_run_in_transaction_wrapper(self) -> None:
        def add(x: int, y: int) -> int:
            return x + y

        wrapper_fn = cloud_transaction_services.run_in_transaction_wrapper(add)

        self.assertEqual(wrapper_fn(1, 2), 3)

    def test_changes_are_rolled_back_when_function_raises(self) -> None:
        @cloud_transaction_services.run_in_transaction_wrapper
        def create_model_and_fail() -> None:
            stats_models.ExplorationStatsModel.create(
                'exp_id', 1, 0, 0, 0, 0, 0, 0, {}
            )
            raise Exception('Failed')

        with self.assertRaisesRegex(Exception, 'Failed'):
            create_model_and_fail()

        self.assertIsNone(
            stats_models.ExplorationStatsModel.get_model('exp_id', 1)
        )

    def test_overlapping_updates_are_not_lost(self) -> None:
        stats_models.ExplorationStatsModel.create(
            'exp_id', 1, 0, 0, 0, 0, 0, 0, {}
        )

        @cloud_transaction_services.run_in_transaction_wrapper
        def add_start(after_read: Callable[[], None]) -> None:
            model = stats_models.ExplorationStatsModel.get_model('exp_id', 1)
            assert model is not None
            model.num_starts_v2 += 1
            after_read()
            model.update_timestamps()
            model.put()

        def run_other_update() -> None:
            with datastore_services.get_ndb_context(namespace=self.namespace):
                add_start(lambda: None)

        other_update = threading.Thread(target=run_other_update)

        def start_other_update_once() -> None:
            if other_update.ident is None:
                other_update.start()
                other_update.join(timeout=5)

        add_start(start_other_update_once)
        other_update.join()

        model = stats_models.ExplorationStatsModel.get_model('exp_id', 1)
        assert model is not None
        self.assertEqual(model.num_starts_v2, 2)

    def test_call_on_commit_runs_callback_after_commit(self) -> None:
        calls: List[str] = []

        @cloud_transaction_services.run_in_transaction_wrapper
        def register_callback() -> None:
            cloud_transaction_services.call_on_commit(
                lambda: calls.append('called')
            )
            self.assertEqual(calls, [])

        register_callback()

        self.assertEqual(calls, ['called'])

    def test_call_on_commit_skips_callback_when_transaction_fails(
        self,
    ) -> None:
        calls: List[str] = []

        @cloud_transaction_services.run_in_transaction_wrapper
        def register_callback_and_fail() -> None:
            cloud_transaction_services.call_on_commit(
                lambda: calls.append('called')
            )
            raise Exception('Failed')

        with self.assertRaisesRegex(Exception, 'Failed'):
            register_callback_and_fail()

        self.assertEqual(calls, [])

    def test_call_on_commit_runs_callback_outside_transaction(self) -> None:
        calls: List[str] = []

        cloud_transaction_services.call_on_commit(
            lambda: calls.append('called')
        )

        self.assertEqual(calls, ['called'])

    def test_call_on_commit_error_does_not_rerun_transaction(self) -> None:
        runs: List[str] = []
        error = exceptions.Aborted('Failed')

        def fail() -> None:
            raise error

        @cloud_transaction_services.run_in_transaction_wrapper
        def register_callback() -> None:
            runs.append('run')
            stats_models.ExplorationStatsModel.create(
                'exp_id', len(runs), 0, 0, 0, 0, 0, 0, {}
            )
            cloud_transaction_services.call_on_commit(fail)

        with self.assertRaisesRegex(
            cloud_transaction_services.CommitCallbackError, 'Failed'
        ) as context:
            register_callback()

        self.assertIs(context.exception.__cause__, error)
        self.assertEqual(runs, ['run'])
        self.assertIsNotNone(
            stats_models.ExplorationStatsModel.get_model('exp_id', 1)
        )
