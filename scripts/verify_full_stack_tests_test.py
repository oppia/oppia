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

"""Offline tests for PR validation, test selection and CI results."""

from __future__ import annotations

import json
import os
import pathlib
import subprocess
import tempfile
import unittest
from unittest import mock

from scripts import verify_full_stack_tests as verifier

import yaml
from typing import Final, Mapping

_WORKFLOW: Final = pathlib.Path('.github/workflows/full_stack_tests.yml')
_LEVEL_ONE_JOBS: Final = (
    'lint',
    'type_checks',
    'run_backend_associated_test_file_checks',
    'generate-job-strategy-matrix',
    'acceptance_coverage',
    'check_test_suites_to_run',
)
_UNCONDITIONAL_JOBS: Final = (
    'setup_merge_sha',
    *_LEVEL_ONE_JOBS,
    'backend_tests',
    'frontend_tests',
    'check_combined_coverage',
    'check_backend_test_times',
)


class VerifyFullStackTests(unittest.TestCase):
    def setUp(self) -> None:
        super().setUp()
        directory = pathlib.Path(
            self.enterContext(tempfile.TemporaryDirectory())
        )
        self.output = directory / 'output'
        self.summary = directory / 'summary'
        self.enterContext(
            mock.patch.dict(
                os.environ,
                {
                    'GITHUB_SHA': 'merge',
                    'RUN_HEAD_SHA': 'head',
                    'GITHUB_REPOSITORY': 'oppia/oppia',
                    'GITHUB_RUN_ID': '42',
                    'GITHUB_RUN_ATTEMPT': '2',
                    'GITHUB_EVENT_NAME': 'pull_request',
                    'GITHUB_HEAD_REF': 'feature',
                    'GITHUB_OUTPUT': str(self.output),
                    'GITHUB_STEP_SUMMARY': str(self.summary),
                },
            )
        )
        self.api = self.enterContext(mock.patch('subprocess.check_output'))
        self.acceptance = {'count': 1, 'suites': [{'name': 'editor'}]}
        self.lighthouse = {'count': 1, 'suites': [{'name': '1'}]}
        self.empty = {'count': 0, 'suites': []}
        self.plan = {
            'acceptance': self.acceptance,
            'lighthouse': self.lighthouse,
            'sha': 'merge',
            'attempt': 1,
        }
        self.desktop = {
            'name': 'Run Desktop Acceptance Test editor',
            'conclusion': 'success',
        }
        self.mobile = {
            'name': 'Run Mobile Acceptance Test editor',
            'conclusion': 'success',
        }
        self.editor = {
            'name': 'Acceptance (editor)',
            'conclusion': 'success',
            'head_sha': 'head',
            'run_attempt': 1,
            'steps': [self.desktop, self.mobile],
        }
        self.shard = dict(
            self.editor,
            name='Lighthouse tests (shard 1)',
            steps=[
                {
                    'name': 'Run Lighthouse checks (shard 1)',
                    'conclusion': 'success',
                }
            ],
        )
        self._needs(self.plan)

    # Here we use object because tests also supply malformed plans.
    def _needs(self, plan: object, **results: str) -> None:
        """Simulate dependency results and the selector output."""
        jobs = (
            *_UNCONDITIONAL_JOBS,
            'build',
            'acceptance_test',
            'lighthouse_test',
        )
        # Here we use object because outputs and results have different types.
        needs: dict[str, dict[str, object]] = {
            job: {'result': results.get(job, 'success')} for job in jobs
        }
        needs['check_test_suites_to_run']['outputs'] = {
            'plan': json.dumps(plan)
        }
        os.environ['NEEDS'] = json.dumps(needs)

    # Here we use object because the mock accepts arbitrary GitHub job data.
    def _respond(self, *jobs: object) -> None:
        """Provide one job per API page."""
        self.api.return_value = json.dumps(
            [{'total_count': len(jobs), 'jobs': [job]} for job in jobs]
        ).encode('utf-8')

    def test_queue_selects_playwright_and_records_exclusions(self) -> None:
        os.environ['GITHUB_EVENT_NAME'] = 'merge_group'
        del os.environ['GITHUB_HEAD_REF']
        suite = {'name': 'story', 'framework': 'playwright'}
        broken = 'exploration-editor/modify-translations-through-modal'
        os.environ['TEST_SUITES_TO_RUN'] = json.dumps(
            {
                'acceptance': {
                    'count': 3,
                    'suites': [suite, {'name': broken}, {'name': 'legacy'}],
                },
                'acceptance_playwright': {'count': 1, 'suites': [suite]},
                'lighthouse': self.lighthouse,
            }
        )
        verifier.select()
        self.assertEqual(
            json.loads(
                self.output.read_text(encoding='utf-8').removeprefix('plan=')
            ),
            dict(
                self.plan, attempt=2, acceptance={'count': 1, 'suites': [suite]}
            ),
        )
        summary = self.summary.read_text(encoding='utf-8')
        self.assertIn(broken, summary)
        self.assertIn('https://github.com/oppia/oppia/issues/22448', summary)
        self.assertIn('legacy', summary)
        self.assertIn('https://github.com/oppia/oppia/issues/24715', summary)

    def test_queue_rejects_inconsistent_playwright_subset(self) -> None:
        os.environ['GITHUB_EVENT_NAME'] = 'merge_group'
        os.environ['TEST_SUITES_TO_RUN'] = json.dumps(
            dict(self.plan, acceptance_playwright=self.acceptance)
        )
        with self.assertRaisesRegex(ValueError, 'Inconsistent Playwright'):
            verifier.select()

    def test_release_pr_excludes_lighthouse_only(self) -> None:
        os.environ['GITHUB_HEAD_REF'] = 'update-changelog-for-release-1'
        os.environ['TEST_SUITES_TO_RUN'] = json.dumps(self.plan)
        verifier.select()
        self.assertEqual(
            json.loads(
                self.output.read_text(encoding='utf-8').removeprefix('plan=')
            ),
            dict(self.plan, attempt=2, lighthouse=self.empty),
        )
        self.assertIn(
            'Lighthouse shard 1', self.summary.read_text(encoding='utf-8')
        )

    def test_verified_empty_selection_needs_no_api_call(self) -> None:
        os.environ['TEST_SUITES_TO_RUN'] = json.dumps(
            {
                'acceptance': self.empty,
                'lighthouse': self.empty,
            }
        )
        verifier.select()
        self._needs(
            json.loads(
                self.output.read_text(encoding='utf-8').removeprefix('plan=')
            ),
            build='skipped',
            acceptance_test='skipped',
            lighthouse_test='skipped',
        )
        verifier.verify()
        self.api.assert_not_called()

    def test_rejects_malformed_or_stale_plan(self) -> None:
        for plan in (
            dict(self.plan, sha='other'),
            dict(self.plan, attempt=3),
            dict(self.plan, acceptance={'count': '0', 'suites': []}),
            dict(self.plan, acceptance={'count': 0, 'suites': None}),
            dict(self.plan, acceptance={'count': False, 'suites': []}),
            dict(self.plan, acceptance={'count': 0, 'suites': [{'name': 'a'}]}),
            dict(
                self.plan,
                acceptance={'count': 2, 'suites': [{'name': 'a'}] * 2},
            ),
            dict(self.plan, lighthouse={'count': 1, 'suites': [{'name': ''}]}),
        ):
            with self.subTest(plan=plan), self.assertRaises(ValueError):
                self._needs(plan)
                verifier.verify()
        self._needs({})
        with self.assertRaises(KeyError):
            verifier.verify()

    def test_missing_selection_is_not_an_empty_selection(self) -> None:
        needs = json.loads(os.environ['NEEDS'])
        needs['check_test_suites_to_run']['outputs'] = {}
        os.environ['NEEDS'] = json.dumps(needs)
        with self.assertRaisesRegex(ValueError, 'Missing full-stack'):
            verifier.verify()

    def test_rejects_unsuccessful_dependencies(self) -> None:
        for job, result in (
            ('setup_merge_sha', 'failure'),
            ('acceptance_coverage', 'failure'),
            ('check_test_suites_to_run', 'cancelled'),
            ('build', 'failure'),
            ('acceptance_test', 'skipped'),
            ('lighthouse_test', 'unknown'),
        ):
            with self.subTest(job=job), self.assertRaisesRegex(ValueError, job):
                self._needs(self.plan, **{job: result})
                verifier.verify()

    def test_empty_selection_still_requires_all_other_checks(self) -> None:
        plan = dict(self.plan, acceptance=self.empty, lighthouse=self.empty)
        for job in _UNCONDITIONAL_JOBS:
            for result in ('skipped', 'failure', 'cancelled'):
                with self.subTest(job=job, result=result):
                    self._needs(
                        plan,
                        build='skipped',
                        acceptance_test='skipped',
                        lighthouse_test='skipped',
                        **{job: result},
                    )
                    with self.assertRaisesRegex(ValueError, job):
                        verifier.verify()
        self.api.assert_not_called()

    def test_partial_retry_keeps_successful_siblings_across_pages(self) -> None:
        failed = dict(self.editor, conclusion='failure')
        passed = dict(self.editor, run_attempt=2)
        for jobs in ((failed, passed), (passed, failed)):
            self._respond(*jobs, self.shard)
            verifier.verify()
        self.api.assert_called_with(
            [
                'gh',
                'api',
                '--paginate',
                '--slurp',
                'repos/oppia/oppia/actions/runs/42/jobs'
                '?filter=all&per_page=100',
            ]
        )

    def test_rejects_missing_or_unsuccessful_results(self) -> None:
        for jobs in (
            (self.shard,),
            (
                self.shard,
                self.editor,
                dict(self.editor, run_attempt=2, conclusion='cancelled'),
            ),
            (self.shard, dict(self.editor, steps=[self.desktop])),
            (
                self.shard,
                dict(
                    self.editor,
                    steps=[
                        self.desktop,
                        dict(self.mobile, conclusion='skipped'),
                    ],
                ),
            ),
            (self.editor, dict(self.shard, steps=[])),
            (self.shard, self.editor, self.editor),
            (self.shard, dict(self.editor, head_sha='other')),
            (self.shard, dict(self.editor, run_attempt=3)),
        ):
            with self.subTest(jobs=jobs), self.assertRaises(ValueError):
                self._respond(*jobs)
                verifier.verify()

    def test_new_selection_invalidates_earlier_success(self) -> None:
        self._needs(dict(self.plan, attempt=2))
        self._respond(self.shard, self.editor)
        with self.assertRaisesRegex(ValueError, 'Missing'):
            verifier.verify()

    def test_incomplete_pagination_fails_closed(self) -> None:
        self.api.return_value = b'[{"total_count": 1, "jobs": []}]'
        with self.assertRaisesRegex(ValueError, 'Incomplete job list'):
            verifier.verify()

    def test_required_check_runs_after_failures_but_not_cleanup(self) -> None:
        jobs = yaml.safe_load(_WORKFLOW.read_text(encoding='utf-8'))['jobs']
        summary = jobs['check_workflow_statuses']
        self.assertIn('Check that all necessary tests pass', summary['name'])
        self.assertIn('always()', summary['if'])
        self.assertEqual(
            set(summary['needs']), set(json.loads(os.environ['NEEDS']))
        )
        for action in ('closed', 'destroyed'):
            self.assertIn(f"action != '{action}'", summary['if'])
            self.assertIn(f"action == '{action}'", summary['name'])
        for step in jobs['acceptance_test']['steps']:
            if step['name'].startswith(('Re-run', 'Run Mobile')):
                self.assertIn('!cancelled()', step['if'])

    def test_cla_credentials_stay_in_the_trusted_workflow(self) -> None:
        caller = _WORKFLOW.read_text(encoding='utf-8')
        for secret in ('SHEETS_CRED', 'SHEETS_TOKEN', 'SPREADSHEET_ID'):
            self.assertNotIn(secret, caller)
        jobs = yaml.safe_load(caller)['jobs']
        gate = jobs['setup_merge_sha']
        for action in ('closed', 'destroyed'):
            self.assertIn(f"action != '{action}'", gate['if'])
        event = 'pull_request'
        self.assertEqual(
            gate['steps'][-1]['if'], f"github.event_name == '{event}'"
        )
        path = _WORKFLOW.with_name('oppiabot.yml')
        trusted = yaml.safe_load(path.read_text(encoding='utf-8'))
        events = trusted.get('on', trusted.get(True, {}))
        self.assertNotIn('pull_request', events)
        self.assertCountEqual(
            events['pull_request_target']['types'],
            ('opened', 'reopened', 'synchronize'),
        )
        for step in trusted['jobs']['oppiabot']['steps']:
            self.assertFalse(
                step.get('uses', '').startswith(('actions/checkout', './'))
            )

    def test_ci_levels_gate_build_and_browser_tests(self) -> None:
        jobs = yaml.safe_load(_WORKFLOW.read_text(encoding='utf-8'))['jobs']
        for job in _LEVEL_ONE_JOBS:
            self.assertEqual(jobs[job]['needs'], 'setup_merge_sha')
        level_two = ('build', 'backend_tests', 'frontend_tests')
        for job in level_two:
            self.assertCountEqual(
                jobs[job]['needs'], ('setup_merge_sha', *_LEVEL_ONE_JOBS)
            )
        for job in ('acceptance_test', 'lighthouse_test'):
            self.assertCountEqual(
                jobs[job]['needs'],
                ('setup_merge_sha', 'check_test_suites_to_run', *level_two),
            )
        for job in ('check_combined_coverage', 'check_backend_test_times'):
            self.assertCountEqual(
                jobs[job]['needs'], ('setup_merge_sha', 'backend_tests')
            )

    def test_release_changelog_skips_timing_steps_but_keeps_job(self) -> None:
        jobs = yaml.safe_load(_WORKFLOW.read_text(encoding='utf-8'))['jobs']
        timing = jobs['check_backend_test_times']
        self.assertNotIn('if', timing)
        path = pathlib.Path(jobs['backend_tests']['uses'])
        backend = yaml.safe_load(path.read_text(encoding='utf-8'))['jobs'][
            'run_tests'
        ]
        conditions = {
            step['name']: step.get('if')
            for job in (backend, timing)
            for step in job['steps']
        }
        shards = backend['strategy']['matrix']['shard']
        prefix = 'update-changelog-for-release'
        for name in (
            'Run backend test shard',
            'Upload time report',
            *(f'Download time report for shard {shard}' for shard in shards),
            'Move time reports from artifact folders to '
            'backend_test_time_reports folder',
            'Check test times',
        ):
            with self.subTest(step=name):
                self.assertEqual(
                    conditions[name],
                    f"startsWith(github.head_ref, '{prefix}') == false",
                )

    def test_reusable_checks_have_no_independent_triggers(self) -> None:
        jobs = yaml.safe_load(_WORKFLOW.read_text(encoding='utf-8'))['jobs']
        for job in ('lint', 'type_checks', 'backend_tests', 'frontend_tests'):
            source = pathlib.Path(jobs[job]['uses']).read_text(encoding='utf-8')
            called = yaml.safe_load(source)
            # PyYAML parses an unquoted 'on' key as True.
            triggers = called.get('on', called.get(True, {}))
            self.assertEqual(set(triggers), {'workflow_call'})

    def test_workflow_job_and_step_names_match_verifier(self) -> None:
        jobs = yaml.safe_load(_WORKFLOW.read_text(encoding='utf-8'))['jobs']
        results = []
        for job_id, suite in (
            ('acceptance_test', 'editor'),
            ('lighthouse_test', '1'),
        ):
            job = jobs[job_id]
            placeholder = '${{ matrix.suite.name }}'
            results.append(
                dict(
                    self.editor,
                    name=job['name'].replace(placeholder, suite),
                    steps=[
                        {
                            'name': step['name'].replace(placeholder, suite),
                            'conclusion': 'success',
                        }
                        for step in job['steps']
                    ],
                )
            )
        self._respond(*results)
        verifier.verify()


# Here we use object because the fixtures include deliberately malformed
# GitHub and Google API responses as well as valid nested JSON data.
_JsonDict = Mapping[str, object]


class ClaWorkflowTests(unittest.TestCase):
    """Run the actual github-script steps offline in the backend test shard."""

    # Give the scripts only the Actions globals they use. Stub timers so
    # retry tests never sleep and Node 16 can run the Sheets timeout code.
    _RUNNER = """
        const {script, pr, action, batches, base, current, env, responses} =
            JSON.parse(require('fs').readFileSync(0, 'utf8'));
        const result = {errors: [], delays: [], polls: 0, requests: []};
        const github = {
            rest: {
                actions: {listWorkflowRuns: async query => {
                    result.query = query;
                    const index = Math.min(result.polls++, batches.length - 1);
                    return {data: {workflow_runs: batches[index]}};
                }},
                repos: {getContent: async query => {
                    result.base = query;
                    return {data: {sha: base}};
                }}
            },
            graphql: async () => ({repository: {pullRequest: current}})
        };
        const globals = {
            github,
            context: {repo: {owner: 'oppia', repo: 'oppia'},
                      payload: {pull_request: pr, action}},
            core: {setFailed: msg => result.errors.push(msg), info: () => {}},
            setTimeout: (done, ms) => { result.delays.push(ms); done(); },
            process: {env},
            URLSearchParams,
            AbortSignal: {timeout: () => undefined},
            fetch: async (url, options) => {
                const auth = options.headers?.Authorization;
                const form = auth || Object.fromEntries(options.body);
                result.requests.push([url, form]);
                const [status, body] = responses.shift();
                if (!status) throw new Error('private error details');
                return {ok: status === 200, status, json: async () => body};
            }
        };
        const source = '(async () => {' + script + '})()';
        require('vm').runInNewContext(source, globals)
            .then(() => console.log(JSON.stringify(result)));
    """

    # Here we use object because each script takes different JSON fixtures.
    def _execute(
        self, path: pathlib.Path, job: str, **fixtures: object
    ) -> _JsonDict:
        """Run the workflow step and return its recorded calls and errors."""
        workflow = yaml.safe_load(path.read_text(encoding='utf-8'))
        (script,) = [
            step['with']['script']
            for step in workflow['jobs'][job]['steps']
            if step.get('uses', '').startswith('actions/github-script@')
        ]
        process = subprocess.run(
            ['node', '-e', self._RUNNER],
            input=json.dumps(dict(fixtures, script=script)),
            env={'PATH': os.environ['PATH']},
            text=True,
            capture_output=True,
            timeout=10,
            check=False,
        )
        self.assertEqual(process.returncode, 0, process.stderr)
        result: _JsonDict = json.loads(process.stdout)
        return result

    def setUp(self) -> None:
        super().setUp()
        self.pr = {
            'number': 71,
            'title': 'Change tests',
            'user': {'id': 9, 'login': 'Author'},
            'head': {'ref': 'feature', 'sha': 'head', 'repo': {'id': 42}},
            'base': {'ref': 'develop', 'sha': 'base'},
            'created_at': '2027-01-01T00:00:00Z',
            'updated_at': '2027-01-01T00:00:00Z',
        }
        self.run_data: _JsonDict = {
            'head_repository': {'id': 42},
            'head_branch': 'feature',
            'head_sha': 'head',
            'event': 'pull_request_target',
            'created_at': '2027-01-01T00:00:01Z',
            'display_title': 'CLA for PR #71 by 9 (synchronize)',
            'actor': {'id': 9},
            'status': 'completed',
            'conclusion': 'success',
        }

    def _gate(
        self,
        *batches: list[_JsonDict],
        action: str = 'synchronize',
        base: str = '',
        changes: _JsonDict | None = None,
    ) -> _JsonDict:
        """Return one batch of runs per poll, repeating the last batch."""
        current = {
            'headRefOid': 'head',
            'baseRefName': 'develop',
            'state': 'OPEN',
            'body': (
                '## Overview\n## Essential Checklist\n'
                '## Proof that changes are correct\n## PR Pointers'
            ),
            'timelineItems': {'nodes': []},
            **(changes or {}),
        }
        return self._execute(
            _WORKFLOW,
            'setup_merge_sha',
            pr=self.pr,
            action=action,
            batches=batches,
            base=base,
            current=current,
        )

    def test_disallowed_branch_stops_before_polling(self) -> None:
        for branch in ('develop', 'test-new', 'release-1'):
            with self.subTest(branch=branch):
                self.pr['head'] = {'ref': branch}
                result = self._gate([])
                self.assertTrue(result['errors'])
                self.assertEqual(result['polls'], 0)

    def test_waits_for_matching_completed_run(self) -> None:
        pending = dict(self.run_data, status='in_progress', conclusion=None)
        other = dict(self.run_data, head_sha='old', conclusion='failure')
        result = self._gate([], [pending], [other, self.run_data])
        self.assertEqual(result['errors'], [])
        self.assertEqual(result['delays'], [5000, 10000])
        self.assertEqual(result['polls'], 3)
        self.assertEqual(
            result['query'],
            {
                'owner': 'oppia',
                'repo': 'oppia',
                'workflow_id': 'oppiabot.yml',
                'head_sha': 'head',
                'event': 'pull_request_target',
                'per_page': 100,
            },
        )

    def test_accepts_named_open_and_reopen_runs_without_fallback(self) -> None:
        for action in ('opened', 'reopened'):
            with self.subTest(action=action):
                run = dict(
                    self.run_data,
                    display_title=f'CLA for PR #71 by 9 ({action})',
                )
                result = self._gate([run], action=action)
                self.assertEqual(result['errors'], [])
                self.assertNotIn('base', result)

    def test_polling_stops_after_six_empty_responses(self) -> None:
        result = self._gate([])
        self.assertTrue(result['errors'])
        self.assertEqual(result['polls'], 6)
        self.assertEqual(result['delays'], [5000, 10000, 20000, 40000, 60000])

    def test_rejects_stale_or_untrusted_runs(self) -> None:
        for change in (
            {'head_repository': {'id': 99}},
            {'head_branch': 'other'},
            {'head_sha': 'other'},
            {'event': 'pull_request'},
            {'created_at': '2026-12-31T23:59:59Z'},
            {'display_title': 'CLA for PR #71 by 8 (synchronize)'},
            {'display_title': 'CLA for PR #72 by 9 (synchronize)'},
            {'display_title': 'CLA for PR #71 by 9 (opened)'},
            {'status': 'queued'},
        ):
            with self.subTest(change=change):
                result = self._gate([dict(self.run_data, **change)])
                self.assertTrue(result['errors'])

    def test_completed_failure_stops_polling(self) -> None:
        for conclusion in ('failure', 'cancelled', 'skipped'):
            with self.subTest(conclusion=conclusion):
                failed = dict(self.run_data, conclusion=conclusion)
                result = self._gate([failed], [self.run_data])
                self.assertTrue(result['errors'])
                self.assertEqual(result['polls'], 1)

    def test_rollout_fallback_only_accepts_trusted_opening_run(self) -> None:
        pinned = '898c824d9b10fb66de6adf91da9352fa6c1f635e'
        old = dict(self.run_data, display_title=self.pr['title'])
        result = self._gate([old], action='opened', base=pinned)
        self.assertEqual(result['errors'], [])
        self.assertEqual(
            result['base'],
            {
                'owner': 'oppia',
                'repo': 'oppia',
                'ref': 'base',
                'path': '.github/workflows/oppiabot.yml',
            },
        )
        for action, base, run in (
            ('opened', 'different', old),
            ('reopened', pinned, old),
            ('synchronize', pinned, old),
            ('opened', pinned, dict(old, actor={'id': 8})),
            ('opened', pinned, dict(old, created_at='2027-01-01T00:01:00Z')),
        ):
            with self.subTest(action=action, base=base, run=run):
                self.assertTrue(
                    self._gate([run], action=action, base=base)['errors']
                )

    def test_rechecks_pr_after_cla_passes(self) -> None:
        change: _JsonDict
        for change in (
            {'state': 'CLOSED'},
            {'headRefOid': 'new'},
            {'baseRefName': 'other'},
            {'timelineItems': {'nodes': [{}]}},
            {'body': '## Overview'},
        ):
            with self.subTest(change=change):
                self.assertTrue(
                    self._gate([self.run_data], changes=change)['errors']
                )

    def _lookup(
        self, *responses: tuple[int, _JsonDict], **token: str | int
    ) -> _JsonDict:
        """Supply fake authorization and Sheets responses in call order."""
        credentials = {'installed': {'client_id': 'id', 'client_secret': 'key'}}
        return self._execute(
            _WORKFLOW.with_name('oppiabot.yml'),
            'oppiabot',
            pr=self.pr,
            env={
                'SHEETS_CRED': json.dumps(credentials),
                'SHEETS_TOKEN': json.dumps(
                    {
                        'access_token': 'cached',
                        'refresh_token': 'refresh',
                        **token,
                    }
                ),
                'SPREADSHEET_ID': 'sheet',
            },
            responses=responses,
        )

    def test_refreshes_only_expired_or_rejected_tokens(self) -> None:
        signed = (200, {'values': [['Name'], [], ['aUtHoR']]})
        refreshed = (200, {'access_token': 'new'})
        sheet = (
            'https://sheets.googleapis.com/v4/spreadsheets/sheet/'
            'values/Usernames!A:A'
        )
        refresh = [
            'https://oauth2.googleapis.com/token',
            {
                'client_id': 'id',
                'client_secret': 'key',
                'refresh_token': 'refresh',
                'grant_type': 'refresh_token',
            },
        ]
        cached = [sheet, 'Bearer cached']
        retried = [refresh, [sheet, 'Bearer new']]
        for result, requests in (
            (self._lookup(signed), [cached]),
            (self._lookup(refreshed, signed, expiry_date=1), retried),
            (self._lookup((401, {}), refreshed, signed), [cached, *retried]),
        ):
            with self.subTest(requests=requests):
                self.assertEqual(result['errors'], [])
                self.assertEqual(result['requests'], requests)

    def test_registry_and_authorization_errors_fail_closed(self) -> None:
        response: tuple[int, _JsonDict]
        for response, reason in (
            ((200, {'values': [['other']]}), 'No signed CLA'),
            ((200, {'values': []}), 'Could not read'),
            ((200, {'values': ['Author']}), 'Could not read'),
            ((503, {}), 'Could not read'),
            ((0, {}), 'Could not verify'),
        ):
            with self.subTest(response=response):
                errors = self._lookup(response)['errors']
                self.assertIn(reason, str(errors))
                self.assertNotIn('private error details', str(errors))
        missing = self._lookup(expiry_date=1, refresh_token='')
        self.assertEqual(missing['requests'], [])
        self.assertTrue(missing['errors'])
        failed = self._lookup((401, {}), (400, {}))
        self.assertEqual(
            failed['errors'], ['Could not refresh CLA authorization.']
        )
