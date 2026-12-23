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

"""Verify CodeRabbit's approval and check run for the current PR commit."""

from __future__ import annotations

import json
import os
import time
from urllib import request

from typing import Final, TypedDict

# GitHub.com assigns separate IDs to the CodeRabbit app and its bot account.
APP_ID: Final = 347564
BOT_ID: Final = 136622811
PAGE_SIZE: Final = 100


class ReviewerDict(TypedDict):
    """Identity of the account that submitted a review."""

    id: int
    type: str


class AppDict(TypedDict):
    """Identity of the app that published a check."""

    id: int


class ReviewDict(TypedDict):
    """Fields used from a GitHub pull request review."""

    user: ReviewerDict | None
    commit_id: str
    state: str


class CheckRunDict(TypedDict):
    """Fields used from a GitHub check run."""

    id: int
    name: str
    head_sha: str
    app: AppDict | None
    status: str
    conclusion: str | None


def _get(path: str) -> bytes:
    """Fetch a repository API response, propagating errors to the workflow."""
    api = os.environ['GITHUB_API_URL']
    repo = os.environ['GITHUB_REPOSITORY']
    req = request.Request(
        f'{api}/repos/{repo}{path}',
        headers={
            'Authorization': 'Bearer %s' % os.environ['GH_TOKEN'],
            'Accept': 'application/vnd.github+json',
        },
    )
    with request.urlopen(req, timeout=15) as response:
        data: bytes = response.read()
    return data


def _has_approval(number: int, head: str) -> bool:
    """Check the bot's last formal review of this commit across all pages."""
    approved = False
    page = 1
    while True:
        path = f'/pulls/{number}/reviews?per_page={PAGE_SIZE}&page={page}'
        reviews: list[ReviewDict] = json.loads(_get(path))
        # Reviews are chronological. Comments leave a formal decision intact.
        for review in reviews:
            author = review['user']
            if (
                author is not None
                and author['id'] == BOT_ID
                and author['type'] == 'Bot'
                and review['commit_id'] == head
                and review['state']
                in ('APPROVED', 'CHANGES_REQUESTED', 'DISMISSED')
            ):
                approved = review['state'] == 'APPROVED'
        if len(reviews) < PAGE_SIZE:
            return approved
        page += 1


def _check_result(head: str) -> str | None:
    """Return the latest app check's conclusion, or None while waiting."""
    path = (
        f'/commits/{head}/check-runs?check_name=CodeRabbit'
        f'&app_id={APP_ID}&filter=latest&per_page={PAGE_SIZE}'
    )
    runs: list[CheckRunDict] = json.loads(_get(path))['check_runs']
    matching = (
        run
        for run in runs
        if run['name'] == 'CodeRabbit'
        and run['head_sha'] == head
        and run['app'] is not None
        and run['app']['id'] == APP_ID
    )
    latest = max(matching, key=lambda run: run['id'], default=None)
    if latest is None or latest['status'] != 'completed':
        return None
    return latest['conclusion']


def main() -> None:
    """Require approval and a successful CodeRabbit check on the same head.

    Raises:
        SystemExit. The PR lacks approval, its check did not succeed, or the
            approval or commit changed during verification.
    """
    number = int(os.environ['PR_NUMBER'])
    head = os.environ['HEAD_SHA']
    if not _has_approval(number, head):
        raise SystemExit('Awaiting CodeRabbit approval on this PR head.')

    # The bot can approve before the app finishes its check.
    result = _check_result(head)
    for delay in (5, 10, 15, 30):
        if result is not None:
            break
        time.sleep(delay)
        result = _check_result(head)
    if result != 'success':
        description = result or 'pending or missing'
        raise SystemExit(
            f'Expected a successful CodeRabbit check run. Found {description}.'
        )

    if json.loads(_get(f'/pulls/{number}'))['head']['sha'] != head:
        raise SystemExit('The PR head changed. Waiting for its own review.')
    if not _has_approval(number, head):
        raise SystemExit('The approval changed during verification.')
    print(f'CodeRabbit approved PR #{number} at {head}.')


# Unit tests call main directly instead of invoking the command line.
if __name__ == '__main__':  # pragma: no cover
    main()
