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

"""Tests for the CodeRabbit approval check using offline GitHub responses."""

from __future__ import annotations

import io
import json
import os
import unittest
from unittest import mock

from scripts import verify_coderabbit_approval as verifier


class VerifyCodeRabbitApprovalTests(unittest.TestCase):
    def setUp(self) -> None:
        super().setUp()
        self.enterContext(
            mock.patch.dict(
                os.environ,
                {
                    'GITHUB_API_URL': 'https://api.github.test',
                    'GITHUB_REPOSITORY': 'oppia/oppia',
                    'GH_TOKEN': 'test-token',
                    'PR_NUMBER': '42',
                    'HEAD_SHA': 'current',
                },
            )
        )
        self.urlopen = self.enterContext(mock.patch('urllib.request.urlopen'))
        self.sleep = self.enterContext(mock.patch('time.sleep'))
        self.output = self.enterContext(mock.patch('builtins.print'))
        self.approval = {
            'user': {'id': 136622811, 'type': 'Bot'},
            'commit_id': 'current',
            'state': 'APPROVED',
        }
        self.check = {
            'id': 1,
            'name': 'CodeRabbit',
            'head_sha': 'current',
            'app': {'id': 347564},
            'status': 'completed',
            'conclusion': 'success',
        }
        self.success = {'check_runs': [self.check]}
        self.pr = {'head': {'sha': 'current'}}

    # Here we use object because the API returns lists of reviews as well
    # as differently structured JSON objects for check runs and PRs.
    def _respond(self, *responses: object) -> None:
        """Provide one independent HTTP response per request."""
        self.urlopen.side_effect = [
            io.BytesIO(json.dumps(response).encode('utf-8'))
            for response in responses
        ]

    def test_approves_current_commit_with_successful_app_check(self) -> None:
        reviews = [self.approval, dict(self.approval, state='COMMENTED')]
        self._respond(reviews, self.success, self.pr, reviews)
        verifier.main()
        self.output.assert_called_once_with(
            'CodeRabbit approved PR #42 at current.'
        )
        requests = [call.args[0] for call in self.urlopen.call_args_list]
        base = 'https://api.github.test/repos/oppia/oppia'
        self.assertEqual(
            [req.full_url for req in requests],
            [
                f'{base}/pulls/42/reviews?per_page=100&page=1',
                f'{base}/commits/current/check-runs?check_name=CodeRabbit'
                '&app_id=347564&filter=latest&per_page=100',
                f'{base}/pulls/42',
                f'{base}/pulls/42/reviews?per_page=100&page=1',
            ],
        )
        for req in requests:
            self.assertEqual(req.get_method(), 'GET')
            self.assertEqual(
                req.get_header('Authorization'), 'Bearer test-token'
            )

    def test_rejects_missing_stale_or_unrelated_approvals(self) -> None:
        for reviews in (
            [],
            [dict(self.approval, commit_id='old')],
            [dict(self.approval, state='COMMENTED')],
            [dict(self.approval, user=None)],
            [dict(self.approval, user={'id': 1, 'type': 'Bot'})],
            [dict(self.approval, user={'id': 136622811, 'type': 'User'})],
        ):
            with self.subTest(reviews=reviews):
                self._respond(reviews)
                with self.assertRaisesRegex(SystemExit, 'Awaiting CodeRabbit'):
                    verifier.main()

    def test_rejects_approval_followed_by_dismissal_or_change_request(
        self,
    ) -> None:
        for state in ('DISMISSED', 'CHANGES_REQUESTED'):
            with self.subTest(state=state):
                self._respond([self.approval, dict(self.approval, state=state)])
                with self.assertRaisesRegex(SystemExit, 'Awaiting CodeRabbit'):
                    verifier.main()

    def test_reads_later_pages_before_accepting_approval(self) -> None:
        page = [self.approval] * 100
        self._respond(page, [dict(self.approval, state='DISMISSED')])
        with self.assertRaisesRegex(SystemExit, 'Awaiting CodeRabbit'):
            verifier.main()
        self.assertTrue(
            self.urlopen.call_args.args[0].full_url.endswith('&page=2')
        )

    def test_approval_on_second_page_survives_final_recheck(self) -> None:
        page = [dict(self.approval, state='COMMENTED')] * 100
        self._respond(
            page, [self.approval], self.success, self.pr, page, [self.approval]
        )
        verifier.main()

    def test_rejects_missing_or_unrelated_checks_after_retries(self) -> None:
        for runs in (
            [],
            [dict(self.check, app=None)],
            [dict(self.check, app={'id': 1})],
            [dict(self.check, head_sha='old')],
            [dict(self.check, name='Other check')],
            [dict(self.check, status='in_progress', conclusion=None)],
        ):
            with self.subTest(runs=runs):
                self._respond([self.approval], *[{'check_runs': runs}] * 5)
                with self.assertRaisesRegex(SystemExit, 'pending or missing'):
                    verifier.main()

    def test_newer_unsuccessful_check_overrides_earlier_success(self) -> None:
        for result in (
            'failure',
            'skipped',
            'neutral',
            'cancelled',
            'timed_out',
        ):
            with self.subTest(result=result):
                failed = dict(self.check, id=2, conclusion=result)
                self._respond(
                    [self.approval], {'check_runs': [failed, self.check]}
                )
                with self.assertRaisesRegex(SystemExit, result):
                    verifier.main()

    def test_waits_for_check_to_finish_after_approval(self) -> None:
        pending = dict(self.check, status='in_progress', conclusion=None)
        self._respond(
            [self.approval],
            {'check_runs': [pending]},
            self.success,
            self.pr,
            [self.approval],
        )
        verifier.main()
        self.sleep.assert_called_once_with(5)

    def test_rejects_head_change_before_success(self) -> None:
        self._respond([self.approval], self.success, {'head': {'sha': 'new'}})
        with self.assertRaisesRegex(SystemExit, 'PR head changed'):
            verifier.main()

    def test_rechecks_approval_after_check_succeeds(self) -> None:
        dismissed = dict(self.approval, state='DISMISSED')
        self._respond([self.approval], self.success, self.pr, [dismissed])
        with self.assertRaisesRegex(SystemExit, 'approval changed'):
            verifier.main()

    def test_api_failure_cannot_report_success(self) -> None:
        self.urlopen.side_effect = TimeoutError('GitHub timed out')
        with self.assertRaisesRegex(TimeoutError, 'GitHub timed out'):
            verifier.main()
        self.output.assert_not_called()
