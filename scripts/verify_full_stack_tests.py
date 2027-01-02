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

"""Plan full-stack tests and verify all required CI checks for one run."""

from __future__ import annotations

import json
import os
import subprocess
import sys

from typing import Final, TypedDict

# TODO(#22448): Remove entries as the corresponding suites are repaired.
EXCLUDED_SUITES: Final = {
    'exploration-editor/manage-exploration-misconceptions',
    'exploration-editor/modify-translations-through-modal',
    'practice-question-submitter/submit-practice-questions-with-different-'
    'interactions-and-difficulties',
}


class SuiteDict(TypedDict):
    """A named entry from the suite selector."""

    name: str


class GroupDict(TypedDict):
    """A selector group, including its independently reported count."""

    count: int
    suites: list[SuiteDict]


class PlanDict(TypedDict):
    """The exact matrices scheduled from one verified selection."""

    sha: str
    attempt: int
    acceptance: GroupDict
    lighthouse: GroupDict


class StepDict(TypedDict):
    """The job and step fields used to verify execution."""

    name: str
    conclusion: str | None


class JobDict(StepDict):
    """An individual matrix job returned by GitHub Actions."""

    head_sha: str
    run_attempt: int
    steps: list[StepDict]


def _suites(group: GroupDict) -> list[SuiteDict]:
    """Reject incomplete or ambiguous selections, including false empties.

    Args:
        group: dict. The suite list and its declared count.

    Returns:
        list(dict). The checked suite definitions.

    Raises:
        ValueError. The count or suite names are inconsistent.
    """
    suites = group['suites']
    if (
        not isinstance(suites, list)
        or not isinstance(group['count'], int)
        or isinstance(group['count'], bool)
        or group['count'] != len(suites)
    ):
        raise ValueError('Invalid full-stack suite count.')
    names = {suite['name'] for suite in suites}
    if len(names) != len(suites) or not all(names):
        raise ValueError('Duplicate or empty suite name.')
    return suites


def select() -> None:
    """Apply existing exclusions once, before scheduling any matrix jobs.

    Raises:
        ValueError. The selected queue suites differ from the Playwright
            subset of the acceptance suites.
    """
    groups: dict[str, GroupDict] = json.loads(os.environ['TEST_SUITES_TO_RUN'])
    acceptance = _suites(groups['acceptance'])
    lighthouse = _suites(groups['lighthouse'])
    excluded = [
        f"- `{s['name']}` (https://github.com/oppia/oppia/issues/22448)"
        for s in acceptance
        if s['name'] in EXCLUDED_SUITES
    ]
    if os.environ['GITHUB_EVENT_NAME'] == 'merge_group':
        playwright = _suites(groups['acceptance_playwright'])
        if playwright != [
            s for s in acceptance if s.get('framework') == 'playwright'
        ]:
            raise ValueError('Inconsistent Playwright selection.')
        excluded.extend(
            f"- `{s['name']}` (queue runs Playwright only, "
            'https://github.com/oppia/oppia/issues/24715)'
            for s in acceptance
            if s not in playwright and s['name'] not in EXCLUDED_SUITES
        )
        acceptance = playwright

    acceptance = [s for s in acceptance if s['name'] not in EXCLUDED_SUITES]
    if os.environ['GITHUB_EVENT_NAME'] == 'pull_request' and os.environ.get(
        'GITHUB_HEAD_REF', ''
    ).lower().startswith('update-changelog-for-release'):
        excluded.extend(
            f"- Lighthouse shard {s['name']} (release changelog PR)"
            for s in lighthouse
        )
        lighthouse = []

    plan: PlanDict = {
        'sha': os.environ['GITHUB_SHA'],
        'attempt': int(os.environ['GITHUB_RUN_ATTEMPT']),
        'acceptance': {'count': len(acceptance), 'suites': acceptance},
        'lighthouse': {'count': len(lighthouse), 'suites': lighthouse},
    }
    with open(
        os.environ['GITHUB_STEP_SUMMARY'], 'a', encoding='utf-8'
    ) as summary:
        print(f"### Full-stack selection for `{plan['sha']}`", file=summary)
        print(
            f"{len(acceptance)} acceptance suites and "
            f"{len(lighthouse)} Lighthouse shards.\n",
            file=summary,
        )
        if excluded:
            print('Intentionally excluded', *excluded, sep='\n', file=summary)
    with open(os.environ['GITHUB_OUTPUT'], 'a', encoding='utf-8') as output:
        print(f'plan={json.dumps(plan)}', file=output)


def _get_jobs(plan: PlanDict) -> dict[str, JobDict]:
    """Keep the latest result per job since this selection.

    Re-running failed jobs preserves the successful siblings from earlier
    attempts. Re-running the selector starts a new set of expected results.

    Args:
        plan: dict. The selection for this run.

    Returns:
        dict. The latest job for each name.

    Raises:
        ValueError. GitHub returned incomplete or ambiguous job results.
    """
    repo = os.environ['GITHUB_REPOSITORY']
    run_id = os.environ['GITHUB_RUN_ID']
    pages = json.loads(
        subprocess.check_output(
            [
                'gh',
                'api',
                '--paginate',
                '--slurp',
                f'repos/{repo}/actions/runs/{run_id}/jobs'
                '?filter=all&per_page=100',
            ]
        )
    )
    jobs: list[JobDict] = [job for page in pages for job in page['jobs']]
    if len(jobs) != pages[0]['total_count']:
        raise ValueError('Incomplete job list.')

    latest: dict[str, JobDict] = {}
    for job in jobs:
        name = job['name']
        attempt = job['run_attempt']
        if attempt < plan['attempt']:
            continue
        if attempt > int(os.environ['GITHUB_RUN_ATTEMPT']) or (
            job['head_sha'] != os.environ['RUN_HEAD_SHA']
        ):
            raise ValueError(f'Wrong commit or attempt for {name}.')
        if name in latest:
            if latest[name]['run_attempt'] == attempt:
                raise ValueError(f'Duplicate result for {name}.')
            if latest[name]['run_attempt'] > attempt:
                continue
        latest[name] = job
    return latest


def verify() -> None:
    """Check every dependency and every selected job, including its steps.

    Raises:
        ValueError. The selection is stale or required work did not pass.
    """
    needs = json.loads(os.environ['NEEDS'])
    # An empty selection skips only the build and the browser matrices.
    for key in (
        'setup_merge_sha',
        'lint',
        'type_checks',
        'run_backend_associated_test_file_checks',
        'generate-job-strategy-matrix',
        'acceptance_coverage',
        'check_test_suites_to_run',
        'backend_tests',
        'frontend_tests',
        'check_combined_coverage',
        'check_backend_test_times',
    ):
        result = needs[key]['result']
        if result != 'success':
            raise ValueError(f'{key} was {result}, expected success.')
    selection = needs['check_test_suites_to_run']['outputs'].get('plan')
    if not selection:
        raise ValueError('Missing full-stack suite selection.')
    plan: PlanDict = json.loads(selection)
    if plan['sha'] != os.environ['GITHUB_SHA'] or not (
        1 <= plan['attempt'] <= int(os.environ['GITHUB_RUN_ATTEMPT'])
    ):
        raise ValueError('Selection is for a different commit or attempt.')

    acceptance = _suites(plan['acceptance'])
    lighthouse = _suites(plan['lighthouse'])
    required = {
        'build': bool(acceptance or lighthouse),
        'acceptance_test': bool(acceptance),
        'lighthouse_test': bool(lighthouse),
    }
    for key, scheduled in required.items():
        expected = 'success' if scheduled else 'skipped'
        result = needs[key]['result']
        if result != expected:
            raise ValueError(f'{key} was {result}, expected {expected}.')

    if not required['build']:
        print('Verified empty full-stack selection.')
        return

    tests: dict[str, set[str]] = {}
    for suite in acceptance:
        name = suite['name']
        tests[f'Acceptance ({name})'] = {
            f'Run Desktop Acceptance Test {name}',
            f'Run Mobile Acceptance Test {name}',
        }
    for shard in lighthouse:
        name = shard['name']
        tests[f'Lighthouse tests (shard {name})'] = {
            f'Run Lighthouse checks (shard {name})'
        }

    jobs = _get_jobs(plan)
    for name, steps in tests.items():
        job = jobs.get(name)
        if job is None or job['conclusion'] != 'success':
            raise ValueError(f'Missing or unsuccessful job: {name}.')
        passed = {
            step['name']
            for step in job['steps']
            if step['conclusion'] == 'success'
        }
        if steps - passed:
            raise ValueError(
                f'Missing or unsuccessful tests: {steps - passed}.'
            )
    print(f"Verified {len(tests)} full-stack jobs on {plan['sha']}.")


if __name__ == '__main__':  # pragma: no cover
    if sys.argv[1:] == ['select']:
        select()
    else:
        verify()
