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

"""Services for computing, saving, and regenerating activity summaries."""

from __future__ import annotations

import collections
import copy
import math

from core import feconf, utils
from core.constants import constants
from core.domain import (
    change_domain,
    collection_domain,
    exp_domain,
    exp_fetchers,
    exp_rights_domain,
    user_services,
)
from core.platform import models

from typing import TYPE_CHECKING, Dict, List, Optional, TypedDict

if TYPE_CHECKING:  # pragma: no cover
    from mypy_imports import collection_models, exp_models

(collection_models, exp_models) = models.Registry.import_models(
    [models.Names.COLLECTION, models.Names.EXPLORATION]
)


class SnapshotsMetadataDict(TypedDict):
    """Dictionary representing the snapshot metadata for an activity model."""

    committer_id: str
    commit_message: str
    commit_cmds: List[Dict[str, change_domain.AcceptableChangeDictTypes]]
    commit_type: str
    version_number: int
    created_on_ms: float


def get_number_of_ratings(ratings: Dict[str, int]) -> int:
    """Gets the total number of ratings represented by the given ratings
    object.

    Args:
        ratings: dict. A dict whose keys are '1', '2', '3', '4', '5' and whose
            values are nonnegative integers representing frequency counts.

    Returns:
        int. The total number of ratings given.
    """
    return sum(ratings.values()) if ratings else 0


def get_average_rating(ratings: Dict[str, int]) -> float:
    """Returns the average rating of the ratings as a float.
    If there are no ratings, it will return 0.

    Args:
        ratings: dict. A dict whose keys are '1', '2', '3', '4', '5' and whose
            values are nonnegative integers representing frequency counts.

    Returns:
        float. The average of all the ratings given, or 0 if there are no
        ratings.
    """
    rating_weightings = {'1': 1, '2': 2, '3': 3, '4': 4, '5': 5}
    if ratings:
        rating_sum = 0.0
        number_of_ratings = get_number_of_ratings(ratings)
        if number_of_ratings == 0:
            return 0

        for rating_value, rating_count in ratings.items():
            rating_sum += rating_weightings[rating_value] * rating_count
        return rating_sum / number_of_ratings
    return 0


def get_scaled_average_rating(ratings: Dict[str, int]) -> float:
    """Returns the lower bound Wilson score of the ratings. If there are
    no ratings, it will return 0. The confidence of this result is 95%.

    Args:
        ratings: dict. A dict whose keys are '1', '2', '3', '4', '5' and whose
            values are nonnegative integers representing frequency counts.

    Returns:
        float. The lower bound Wilson score of the ratings.
    """
    n = get_number_of_ratings(ratings)
    if n == 0:
        return 0
    average_rating = get_average_rating(ratings)
    z = 1.9599639715843482
    x = (average_rating - 1) / 4
    # The following calculates the lower bound Wilson Score as documented at
    # http://www.goproblems.com/test/wilson/wilson.php?v1=0&v2=0&v3=0&v4=&v5=1
    a = x + ((z**2) / (2 * n))
    b = z * math.sqrt(((x * (1 - x)) / n) + ((z**2) / (4 * n**2)))
    wilson_score_lower_bound = (a - b) / (1 + ((z**2) / n))
    return 1 + 4 * wilson_score_lower_bound


def get_exploration_snapshots_metadata(
    exploration_id: str, allow_deleted: bool = False
) -> List[SnapshotsMetadataDict]:
    """Returns the snapshots for this exploration, as dicts, up to and including
    the latest version of the exploration.

    Args:
        exploration_id: str. The id of the exploration whose snapshots_metadata
            is required.
        allow_deleted: bool. Whether to allow retrieval of deleted snapshots.

    Returns:
        list(dict). List of dicts, each representing a recent snapshot.
    """
    exploration = exp_fetchers.get_exploration_by_id(exploration_id)
    current_version = exploration.version
    version_nums = list(range(1, current_version + 1))

    return exp_models.ExplorationModel.get_snapshots_metadata(
        exploration_id, version_nums, allow_deleted=allow_deleted
    )


def get_last_updated_by_human_ms(exp_id: str) -> float:
    """Returns the last time, in milliseconds, when the given exploration was
    updated by a human.

    Args:
        exp_id: str. The id of the exploration.

    Returns:
        float. The last time in milliseconds when a given exploration was
        updated by a human.
    """
    last_human_update_ms: float = 0
    snapshots_metadata = get_exploration_snapshots_metadata(exp_id)
    for snapshot_metadata in reversed(snapshots_metadata):
        if snapshot_metadata['committer_id'] != feconf.MIGRATION_BOT_USER_ID:
            last_human_update_ms = snapshot_metadata['created_on_ms']
            break

    return last_human_update_ms


def populate_exp_summary_model_fields(
    exp_summary_model: Optional[exp_models.ExpSummaryModel],
    exp_summary: exp_domain.ExplorationSummary,
) -> exp_models.ExpSummaryModel:
    """Populates exploration summary model with the data from
    ExplorationSummary object.

    Args:
        exp_summary_model: ExpSummaryModel|None. The model to populate.
            If None, a new model is created instead.
        exp_summary: ExplorationSummary. The exploration domain object which
            should be used to populate the model.

    Returns:
        ExpSummaryModel. Populated model.
    """
    exp_summary_dict = {
        'title': exp_summary.title,
        'category': exp_summary.category,
        'objective': exp_summary.objective,
        'language_code': exp_summary.language_code,
        'tags': exp_summary.tags,
        'ratings': exp_summary.ratings,
        'scaled_average_rating': exp_summary.scaled_average_rating,
        'exploration_model_last_updated': (
            exp_summary.exploration_model_last_updated
        ),
        'exploration_model_created_on': (
            exp_summary.exploration_model_created_on
        ),
        'first_published_msec': exp_summary.first_published_msec,
        'status': exp_summary.status,
        'community_owned': exp_summary.community_owned,
        'owner_ids': exp_summary.owner_ids,
        'editor_ids': exp_summary.editor_ids,
        'voice_artist_ids': exp_summary.voice_artist_ids,
        'viewer_ids': exp_summary.viewer_ids,
        'contributor_ids': list(exp_summary.contributors_summary.keys()),
        'contributors_summary': exp_summary.contributors_summary,
        'version': exp_summary.version,
    }
    if exp_summary_model is not None:
        exp_summary_model.populate(**exp_summary_dict)
    else:
        exp_summary_dict['id'] = exp_summary.id
        exp_summary_model = exp_models.ExpSummaryModel(**exp_summary_dict)

    return exp_summary_model


def update_exploration_summary(
    exploration: exp_domain.Exploration,
    exp_rights: exp_rights_domain.ExplorationRights,
    exp_summary: exp_domain.ExplorationSummary,
    skip_exploration_model_last_updated: bool = False,
) -> exp_domain.ExplorationSummary:
    """Updates an exploration summary domain object from a given exploration
    and its rights.

    Args:
        exploration: Exploration. The exploration whose summary is to be
            computed.
        exp_rights: ExplorationRights. The exploration rights model, used
            to compute summary.
        exp_summary: ExplorationSummary. The exploration summary
            model whose summary needs to be recomputed.
        skip_exploration_model_last_updated: bool. Whether the update of
            exploration_model_last_updated should be skipped.

    Returns:
        ExplorationSummary. The resulting exploration summary domain object.

    Raises:
        Exception. No data available for when the exploration was created_on.
    """
    scaled_average_rating = get_scaled_average_rating(exp_summary.ratings)

    if skip_exploration_model_last_updated:
        exploration_model_last_updated = (
            exp_summary.exploration_model_last_updated
        )
    else:
        # TODO(#15895): Revisit this after we have validations for the model to
        # see whether exploration_model_last_updated and
        # ExplorationModel.last_updated are in sync or not.
        exploration_model_last_updated = (
            utils.convert_millisecs_time_to_datetime_object(
                get_last_updated_by_human_ms(exploration.id)
            )
        )

    contributor_ids = list(exp_summary.contributors_summary.keys())

    if exploration.created_on is None:
        raise Exception(
            'No data available for when the exploration was created_on.'
        )

    return exp_domain.ExplorationSummary(
        exploration.id,
        exploration.title,
        exploration.category,
        exploration.objective,
        exploration.language_code,
        exploration.tags,
        exp_summary.ratings,
        scaled_average_rating,
        exp_rights.status,
        exp_rights.community_owned,
        exp_rights.owner_ids,
        exp_rights.editor_ids,
        exp_rights.voice_artist_ids,
        exp_rights.viewer_ids,
        contributor_ids,
        exp_summary.contributors_summary,
        exploration.version,
        exploration.created_on,
        exploration_model_last_updated,
        exp_rights.first_published_msec,
    )


def compute_exploration_contributors_summary(
    exploration_id: str,
) -> Dict[str, int]:
    """Returns a dict whose keys are user_ids and whose values are
    the number of (non-revert) commits made to the given exploration
    by that user_id. This does not count commits which have since been reverted.

    Args:
        exploration_id: str. The id of the exploration.

    Returns:
        dict. The keys are all user_ids who have made commits to the given
        exploration.
    """
    snapshots_metadata = get_exploration_snapshots_metadata(exploration_id)
    current_version = len(snapshots_metadata)
    contributors_summary: Dict[str, int] = collections.defaultdict(int)
    while True:
        snapshot_metadata = snapshots_metadata[current_version - 1]
        committer_id = snapshot_metadata['committer_id']
        is_revert = snapshot_metadata['commit_type'] == 'revert'
        if not is_revert and committer_id not in constants.SYSTEM_USER_IDS:
            contributors_summary[committer_id] += 1
        if current_version == 1:
            break

        if is_revert:
            version_number = snapshot_metadata['commit_cmds'][0][
                'version_number'
            ]
            # Ruling out the possibility of any other type for mypy
            # type checking.
            assert isinstance(version_number, int)
            current_version = version_number
        else:
            current_version -= 1

    contributor_ids = list(contributors_summary)
    # Remove IDs that are deleted or do not exist.
    users_settings = user_services.get_users_settings(contributor_ids)
    for contributor_id, user_settings in zip(contributor_ids, users_settings):
        if user_settings is None:
            del contributors_summary[contributor_id]

    return contributors_summary


def save_exploration_summary(
    exp_summary: exp_domain.ExplorationSummary,
) -> None:
    """Saves an exploration summary domain object as an ExpSummaryModel entity
    in the datastore.

    Args:
        exp_summary: ExplorationSummary. The exploration summary to save.
    """
    existing_exp_summary_model = exp_models.ExpSummaryModel.get(
        exp_summary.id, strict=False
    )
    exp_summary_model = populate_exp_summary_model_fields(
        existing_exp_summary_model, exp_summary
    )
    exp_summary_model.update_timestamps()
    exp_summary_model.put()


def regenerate_exploration_and_contributors_summaries(
    exploration_id: str,
    exp_rights: exp_rights_domain.ExplorationRights,
) -> None:
    """Regenerates a summary of the given exploration and also regenerates
    the contributors summary from the snapshots.

    Args:
        exploration_id: str. ID of the exploration.
        exp_rights: ExplorationRights. The rights domain object for the
            exploration.
    """
    exploration = exp_fetchers.get_exploration_by_id(exploration_id)
    exp_summary = exp_fetchers.get_exploration_summary_by_id(
        exploration_id, strict=True
    )
    updated_exp_summary = update_exploration_summary(
        exploration, exp_rights, exp_summary
    )
    updated_exp_summary.contributors_summary = (
        compute_exploration_contributors_summary(updated_exp_summary.id)
    )
    save_exploration_summary(updated_exp_summary)


def _migrate_collection_contents_to_latest_schema(
    versioned_collection_contents: collection_domain.VersionedCollectionDict,
) -> None:
    """Migrates versioned collection contents to the latest schema version.

    Args:
        versioned_collection_contents: dict. A dict with two keys:
            - schema_version: str. The schema version for the collection.
            - collection_contents: dict. The dict comprising the collection
                contents.

    Raises:
        Exception. The schema version of the collection is outside of what is
            supported at present.
    """
    collection_schema_version = versioned_collection_contents['schema_version']
    if not (
        1
        <= collection_schema_version
        <= feconf.CURRENT_COLLECTION_SCHEMA_VERSION
    ):
        raise Exception(
            'Sorry, we can only process v1-v%d collection schemas at '
            'present.' % feconf.CURRENT_COLLECTION_SCHEMA_VERSION
        )

    while collection_schema_version < feconf.CURRENT_COLLECTION_SCHEMA_VERSION:
        collection_domain.Collection.update_collection_contents_from_model(
            versioned_collection_contents, collection_schema_version
        )
        collection_schema_version += 1


def get_collection_from_model(
    collection_model: collection_models.CollectionModel,
) -> collection_domain.Collection:
    """Returns a Collection domain object given a collection model loaded
    from the datastore.

    Args:
        collection_model: CollectionModel. The collection model loaded from the
            datastore.

    Returns:
        Collection. A Collection domain object corresponding to the given
        collection model.
    """
    versioned_collection_contents: collection_domain.VersionedCollectionDict = {
        'schema_version': collection_model.schema_version,
        'collection_contents': copy.deepcopy(
            collection_model.collection_contents
        ),
    }

    if collection_model.schema_version == 2:
        # Here we use MyPy ignore because the expected value for
        # `collection_contents` key is a dictionary of type CollectionDict,
        # but here due to a different schema version we are assigning a
        # different dictionary which causes MyPy to throw an error. Thus
        # to avoid the error, we used an ignore here.
        versioned_collection_contents['collection_contents'] = {  # type: ignore[typeddict-item]
            'nodes': copy.deepcopy(collection_model.nodes)
        }

    if (
        collection_model.schema_version
        != feconf.CURRENT_COLLECTION_SCHEMA_VERSION
    ):
        _migrate_collection_contents_to_latest_schema(
            versioned_collection_contents
        )

    return collection_domain.Collection(
        collection_model.id,
        collection_model.title,
        collection_model.category,
        collection_model.objective,
        collection_model.language_code,
        collection_model.tags,
        versioned_collection_contents['schema_version'],
        [
            collection_domain.CollectionNode.from_dict(collection_node_dict)
            for collection_node_dict in versioned_collection_contents[
                'collection_contents'
            ]['nodes']
        ],
        collection_model.version,
        collection_model.created_on,
        collection_model.last_updated,
    )


def compute_summary_of_collection(
    collection: collection_domain.Collection,
) -> collection_domain.CollectionSummary:
    """Creates a CollectionSummary domain object for a given Collection domain
    object and returns it.

    Args:
        collection: Collection. The domain object.

    Returns:
        CollectionSummary. The computed summary for the given collection.

    Raises:
        Exception. No data available for when the collection was last_updated.
        Exception. No data available for when the collection was created.
    """
    collection_rights = collection_models.CollectionRightsModel.get_by_id(
        collection.id
    )
    collection_summary_model = (
        collection_models.CollectionSummaryModel.get_by_id(collection.id)
    )

    contributors_summary = (
        collection_summary_model.contributors_summary
        if collection_summary_model
        else {}
    )
    contributor_ids = list(contributors_summary.keys())

    collection_model_last_updated = collection.last_updated
    collection_model_created_on = collection.created_on
    collection_model_node_count = len(collection.nodes)

    if collection_model_last_updated is None:
        raise Exception(
            'No data available for when the collection was last_updated.'
        )

    if collection_model_created_on is None:
        raise Exception(
            'No data available for when the collection was created.'
        )

    return collection_domain.CollectionSummary(
        collection.id,
        collection.title,
        collection.category,
        collection.objective,
        collection.language_code,
        collection.tags,
        collection_rights.status,
        collection_rights.community_owned,
        collection_rights.owner_ids,
        collection_rights.editor_ids,
        collection_rights.viewer_ids,
        contributor_ids,
        contributors_summary,
        collection.version,
        collection_model_node_count,
        collection_model_created_on,
        collection_model_last_updated,
    )


def compute_collection_contributors_summary(
    collection_id: str,
    current_version: Optional[int] = None,
) -> Dict[str, int]:
    """Computes the contributors' summary for a given collection.

    Args:
        collection_id: str. ID of the collection.
        current_version: int|None. The current version of the collection. If
            None, fetched from storage.

    Returns:
        dict. A dict whose keys are user_ids and whose values are the number of
        (non-revert) commits made to the given collection by that user_id.
    """
    if current_version is None:
        collection_model = collection_models.CollectionModel.get(
            collection_id, strict=True
        )
        current_version = collection_model.version

    version_nums = list(range(1, current_version + 1))
    snapshots_metadata = (
        collection_models.CollectionModel.get_snapshots_metadata(
            collection_id, version_nums
        )
    )
    version = len(snapshots_metadata)
    contributors_summary: Dict[str, int] = collections.defaultdict(int)
    while True:
        snapshot_metadata = snapshots_metadata[version - 1]
        committer_id = snapshot_metadata['committer_id']
        if committer_id not in constants.SYSTEM_USER_IDS:
            contributors_summary[committer_id] += 1

        if version == 1:
            break

        version -= 1

    contributor_ids = list(contributors_summary)
    # Remove IDs that are deleted or do not exist.
    users_settings = user_services.get_users_settings(contributor_ids)
    for contributor_id, user_settings in zip(contributor_ids, users_settings):
        if user_settings is None:
            del contributors_summary[contributor_id]

    return contributors_summary


def save_collection_summary(
    collection_summary: collection_domain.CollectionSummary,
) -> None:
    """Saves a collection summary domain object as a CollectionSummaryModel
    entity in the datastore.

    Args:
        collection_summary: CollectionSummary. The collection summary
            object to be saved in the datastore.
    """
    collection_summary_dict = {
        'title': collection_summary.title,
        'category': collection_summary.category,
        'objective': collection_summary.objective,
        'language_code': collection_summary.language_code,
        'tags': collection_summary.tags,
        'status': collection_summary.status,
        'community_owned': collection_summary.community_owned,
        'owner_ids': collection_summary.owner_ids,
        'editor_ids': collection_summary.editor_ids,
        'viewer_ids': collection_summary.viewer_ids,
        'contributor_ids': list(collection_summary.contributors_summary.keys()),
        'contributors_summary': collection_summary.contributors_summary,
        'version': collection_summary.version,
        'node_count': collection_summary.node_count,
        'collection_model_last_updated': (
            collection_summary.collection_model_last_updated
        ),
        'collection_model_created_on': (
            collection_summary.collection_model_created_on
        ),
    }

    collection_summary_model: Optional[
        collection_models.CollectionSummaryModel
    ] = collection_models.CollectionSummaryModel.get_by_id(
        collection_summary.id
    )
    if collection_summary_model is not None:
        collection_summary_model.populate(**collection_summary_dict)
        collection_summary_model.update_timestamps()
        collection_summary_model.put()
    else:
        collection_summary_dict['id'] = collection_summary.id
        model = collection_models.CollectionSummaryModel(
            **collection_summary_dict
        )
        model.update_timestamps()
        model.put()


def regenerate_collection_summary_from_collection(
    collection: collection_domain.Collection,
) -> None:
    """Regenerates and saves the collection and contributors summaries for the
    given collection domain object.

    Args:
        collection: Collection. The collection domain object.
    """
    collection_summary = compute_summary_of_collection(collection)
    collection_summary.contributors_summary = (
        compute_collection_contributors_summary(
            collection_summary.id, current_version=collection.version
        )
    )
    save_collection_summary(collection_summary)


def regenerate_collection_and_contributors_summaries(
    collection_id: str,
) -> None:
    """Regenerates a summary of the given collection and also regenerates
    the contributors summary from the snapshots.

    Args:
        collection_id: str. ID of the collection.
    """
    collection_model = collection_models.CollectionModel.get(
        collection_id, strict=True
    )
    collection = get_collection_from_model(collection_model)
    regenerate_collection_summary_from_collection(collection)
