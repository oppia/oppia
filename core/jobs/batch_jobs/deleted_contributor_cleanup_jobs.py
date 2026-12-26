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

"""One-off jobs to remove deleted users from activity contributor summaries."""

from __future__ import annotations

from core.jobs import base_jobs
from core.jobs.io import ndb_io
from core.jobs.transforms import job_result_transforms
from core.jobs.types import job_run_result
from core.platform import models

import apache_beam as beam
from typing import List, Set, Union

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import collection_models, exp_models, user_models

(collection_models, exp_models, user_models) = models.Registry.import_models(
    [models.Names.COLLECTION, models.Names.EXPLORATION, models.Names.USER]
)

SummaryModel = Union[
    collection_models.CollectionSummaryModel, exp_models.ExpSummaryModel
]


def remove_deleted_contributors(
    summary_model: SummaryModel,
    missing_ids: Set[str],
) -> List[SummaryModel]:
    """Remove references to user IDs without a UserSettingsModel.

    Args:
        summary_model: CollectionSummaryModel|ExpSummaryModel. Model to check.
        missing_ids: set(str). Contributor user IDs missing UserSettingsModel.

    Returns:
        list(SummaryModel). The updated model, or an empty list if unchanged.
    """
    if not missing_ids:
        return []

    summary_model.contributor_ids = [
        contributor_id
        for contributor_id in summary_model.contributor_ids
        if contributor_id not in missing_ids
    ]
    for contributor_id in missing_ids:
        summary_model.contributors_summary.pop(contributor_id, None)
    summary_model.update_timestamps()
    return [summary_model]


class RemoveDeletedContributorsFromSummaryModelsJob(base_jobs.JobBase):
    """Repair exploration and collection summaries left by older deletions."""

    DATASTORE_UPDATES_ALLOWED = True

    def run(self) -> beam.PCollection[job_run_result.JobRunResult]:
        exp_summaries = (
            self.pipeline
            | 'Get exploration summaries'
            >> ndb_io.GetModels(exp_models.ExpSummaryModel.get_all())
            | 'Key exploration summaries'
            >> beam.Map(lambda model: (('exp', model.id), model))
        )
        collection_summaries = (
            self.pipeline
            | 'Get collection summaries'
            >> ndb_io.GetModels(
                collection_models.CollectionSummaryModel.get_all()
            )
            | 'Key collection summaries'
            >> beam.Map(lambda model: (('collection', model.id), model))
        )
        keyed_summaries = (
            exp_summaries,
            collection_summaries,
        ) | 'Merge keyed summaries' >> beam.Flatten()

        existing_users = (
            self.pipeline
            | 'Get user settings models'
            >> ndb_io.GetModels(
                user_models.UserSettingsModel.get_all(include_deleted=True)
            )
            | 'Map user ids to None' >> beam.Map(lambda model: (model.id, None))
        )

        contributor_to_summary_keys = (
            keyed_summaries
            | 'Emit contributor to summary key pairs'
            >> beam.FlatMap(
                lambda item: [
                    (contributor_id, item[0])
                    for contributor_id in (
                        set(item[1].contributor_ids)
                        | set(item[1].contributors_summary)
                    )
                ]
            )
        )

        summary_key_to_missing_contributors = (
            {
                'summaries': contributor_to_summary_keys,
                'users': existing_users,
            }
            | 'CoGroup contributors with user settings' >> beam.CoGroupByKey()
            | 'Emit missing contributor pairs'
            >> beam.FlatMap(
                lambda group: (
                    [
                        (summary_key, group[0])
                        for summary_key in group[1]['summaries']
                    ]
                    if not group[1]['users']
                    else []
                )
            )
        )

        updated_summaries = (
            {
                'summary': keyed_summaries,
                'missing_ids': summary_key_to_missing_contributors,
            }
            | 'CoGroup summaries with missing contributors'
            >> beam.CoGroupByKey()
            | 'Clean summaries'
            >> beam.FlatMap(
                lambda group: [
                    cleaned
                    for summary_model in group[1]['summary']
                    for cleaned in remove_deleted_contributors(
                        summary_model, set(group[1]['missing_ids'])
                    )
                ]
            )
        )
        if self.DATASTORE_UPDATES_ALLOWED:
            unused_put_results = (
                updated_summaries
                | 'Put cleaned summaries' >> ndb_io.PutModels()
            )
        return (
            updated_summaries
            | 'Count cleaned summaries'
            >> job_result_transforms.CountObjectsToJobRunResult(
                'ACTIVITY SUMMARIES CLEANED'
            )
        )


class AuditRemoveDeletedContributorsFromSummaryModelsJob(
    RemoveDeletedContributorsFromSummaryModelsJob
):
    """Audit the cleanup without updating models."""

    DATASTORE_UPDATES_ALLOWED = False
