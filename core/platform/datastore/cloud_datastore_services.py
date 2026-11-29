# coding: utf-8
#
# Copyright 2020 The Oppia Authors. All Rights Reserved.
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

"""Provides a seam for datastore services."""

from __future__ import annotations

import contextlib
import datetime
import logging

from core import utils
from core.platform import models

from google.cloud import ndb
from google.cloud.ndb import exceptions as ndb_exceptions
from typing import (
    TYPE_CHECKING,
    Any,
    ContextManager,
    Dict,
    List,
    Optional,
    Sequence,
    Tuple,
    TypeVar,
    Union,
)

if TYPE_CHECKING:  # pragma: no cover
    from mypy_imports import base_models, transaction_services

transaction_services = models.Registry.import_transaction_services()


# TypeVar for the singleton metaclass to maintain type information.
T = TypeVar('T')

Cursor = ndb.Cursor
Model = ndb.Model
Key = ndb.Key
Property = ndb.Property
Query = ndb.Query
RedisCache = ndb.RedisCache

BooleanProperty = ndb.BooleanProperty
DateProperty = ndb.DateProperty
DateTimeProperty = ndb.DateTimeProperty


class AwareDateTimeProperty(ndb.DateTimeProperty):
    """DateTimeProperty that exposes aware UTC datetimes to app code.

    Datastore stores datetime values as naive UTC datetimes. This property
    accepts naive or aware datetimes, normalizes them to UTC, stores them as
    naive UTC values, and returns aware UTC datetimes when read.

    This keeps the naive datetime representation restricted to the datastore
    boundary while allowing application code to use timezone-aware UTC
    datetimes consistently.
    """

    def _validate(self, value: datetime.datetime) -> datetime.datetime:
        """Normalise input to an aware UTC datetime.

        Args:
            value: datetime.datetime. The value to check. Subclasses of
                datetime.datetime are also accepted, since Datastore returns
                values as DatetimeWithNanoseconds.

        Returns:
            datetime.datetime. An aware UTC datetime.

        Raises:
            ndb.exceptions.BadValueError. If value is not a datetime instance.
        """
        # NDB invokes this hook with whatever value the caller assigned or used
        # in a query filter, so the check is kept at runtime to reject
        # non-datetimes the same way ndb.DateTimeProperty._validate does.
        if not isinstance(value, datetime.datetime):
            raise ndb_exceptions.BadValueError(
                'Expected datetime, got %r' % value
            )
        return utils.normalize_datetime_to_utc(value)

    def _to_base_type(self, value: datetime.datetime) -> datetime.datetime:
        """Strip tzinfo to produce the naive UTC datetime stored in Datastore.

        Args:
            value: datetime.datetime. An aware (or naive) UTC datetime.

        Returns:
            datetime.datetime. The equivalent naive UTC datetime.
        """
        return utils.normalize_datetime_to_utc(value).replace(tzinfo=None)

    def _from_base_type(self, value: datetime.datetime) -> datetime.datetime:
        """Converts Datastore datetime values to aware UTC datetimes.

        Args:
            value: datetime.datetime. The value read from Datastore.

        Returns:
            datetime.datetime. An aware UTC datetime.
        """
        return utils.normalize_datetime_to_utc(value)


FloatProperty = ndb.FloatProperty
IntegerProperty = ndb.IntegerProperty
JsonProperty = ndb.JsonProperty
StringProperty = ndb.StringProperty
TextProperty = ndb.TextProperty

TYPE_MODEL_SUBCLASS = TypeVar(  # pylint: disable=invalid-name
    'TYPE_MODEL_SUBCLASS', bound=Model
)
MAX_GET_RETRIES = 3


class NdbClientSingleton(metaclass=utils.SingletonMeta):
    """Singleton wrapper for the NDB client."""

    def __init__(self) -> None:
        """Initialize the NDB client."""
        self._client: ndb.Client = ndb.Client()

    def get_client(self) -> ndb.Client:
        """Return the NDB client instance.

        Returns:
            ndb.Client. The NDB client instance.
        """
        return self._client


def get_client() -> ndb.Client:
    """Get or create the NDB client lazily.

    Returns:
        ndb.Client. The NDB client instance.
    """
    return NdbClientSingleton().get_client()


def get_ndb_context(
    namespace: Optional[str] = None, global_cache: Optional[RedisCache] = None
) -> ContextManager[ndb.context.Context]:
    """Get the context of the Cloud NDB. This context needs to be entered in
    order to do any Cloud NDB operations.

    Returns:
        ndb.context.Context. Cloud NDB context.
    """
    # The raise_context_error arg is set to False, because we want to generate
    # a new context if we are outside of one. This is used because in some
    # places we need a context but we are unsure if it exists.
    context = ndb.get_context(raise_context_error=False)
    return (
        get_client().context(namespace=namespace, global_cache=global_cache)
        if context is None
        else contextlib.nullcontext(enter_result=context)
    )


def get_multi(keys: List[Key]) -> List[Optional[TYPE_MODEL_SUBCLASS]]:
    """Fetches models corresponding to a sequence of keys.

    Args:
        keys: list(str). The keys to look up.

    Returns:
        list(datastore_services.Model | None). List whose items are either a
        Model instance or None if the corresponding key wasn't found.

    Raises:
        Exception. If ndb.get_multi fails for MAX_GET_RETRIES.
    """
    for unused_i in range(0, MAX_GET_RETRIES):
        try:
            return ndb.get_multi(keys)
        except Exception as e:
            logging.exception('Exception raised: %s', e)
            continue
    raise Exception('get_multi failed after %s retries' % MAX_GET_RETRIES)


def update_timestamps_multi(
    entities: Sequence[base_models.BaseModel],
    update_last_updated_time: bool = True,
) -> None:
    """Update the created_on and last_updated fields of all given entities.

    Args:
        entities: list(datastore_services.Model). List of model instances to
            be stored.
        update_last_updated_time: bool. Whether to update the
            last_updated field of the model.
    """
    for entity in entities:
        entity.update_timestamps(
            update_last_updated_time=update_last_updated_time
        )


def put_multi(entities: Sequence[Model]) -> List[str]:
    """Stores a sequence of Model instances.

    Args:
        entities: list(datastore_services.Model). A list of Model instances.

    Returns:
        list(str). A list with the stored keys.
    """
    return ndb.put_multi(list(entities))


@transaction_services.run_in_transaction_wrapper
def delete_multi_transactional(keys: List[Key]) -> List[None]:
    """Deletes models corresponding to a sequence of keys and runs it through
    a transaction. Either all models are deleted, or none of them in the case
    when the transaction fails.

    Args:
        keys: list(str). A list of keys.

    Returns:
        list(None). A list of Nones, one per deleted model.
    """
    return ndb.delete_multi(keys)


def delete_multi(keys: Sequence[Key]) -> List[None]:
    """Deletes models corresponding to a sequence of keys.

    Args:
        keys: list(str). A list of keys.

    Returns:
        list(None). A list of Nones, one per deleted model.
    """
    return ndb.delete_multi(keys)


# Here we use type Any because it mimics the types defined in
# the stubs for this library.
def query_everything(**kwargs: Dict[str, Any]) -> Query:
    """Returns a query that targets every single entity in the datastore.

    IMPORTANT: DO NOT USE THIS FUNCTION OUTSIDE OF UNIT TESTS. Querying
    everything in the datastore is almost always a bad idea, ESPECIALLY in
    production. Always prefer querying for specific models and combining them
    afterwards.

    Args:
        **kwargs: Dict[str, Any]. Variable keyword arguments passed to
            ndb.Query.

    Returns:
        Query. A query targeting all entities.
    """
    return ndb.Query(**kwargs)


def all_of(*nodes: ndb.Node) -> ndb.Node:
    """Returns a query node which performs a boolean AND on their conditions.

    Args:
        *nodes: datastore_services.Node. The nodes to combine.

    Returns:
        datastore_services.Node. A node combining the conditions using boolean
        AND.
    """
    return ndb.AND(*nodes)


def any_of(*nodes: ndb.Node) -> ndb.Node:
    """Returns a query node which performs a boolean OR on their conditions.

    Args:
        *nodes: datastore_services.Node. The nodes to combine.

    Returns:
        datastore_services.Node. A node combining the conditions using boolean
        OR.
    """
    return ndb.OR(*nodes)


def not_equal(prop: ndb.Property, value: Union[str, int, float]) -> ndb.Node:
    """Returns a query node which represents the condition of the property not
    being equal to the value.

    See the guidance in the NDB 2.3.0 upgrade notes for why this is needed:
    https://github.com/googleapis/python-ndb/wiki/Upgrade-Notes

    Args:
        prop: ndb.Property. The property to compare.
        value: Union[str, int, float]. The value to compare it to.

    Returns:
        datastore_services.Node. A node representing "not equals" as a "greater
        than" condition and a "less than" condition, combined by boolean OR.
    """
    return any_of(prop > value, prop < value)


def make_cursor(urlsafe_cursor: Optional[str] = None) -> Cursor:
    """Makes an immutable cursor that points to a relative position in a query.

    The position denoted by a Cursor is relative to the result of a query, even
    if the result is removed later on. Usually, the position points to whatever
    immediately follows the last result of a batch.

    A cursor should only be used on a query with an identical signature to the
    one that produced it, or on a query with its sort order reversed.

    A Cursor constructed with no arguments points to the first result of any
    query. If such a Cursor is used as an end_cursor, no results will be
    returned.

    Args:
        urlsafe_cursor: str | None. The base64-encoded serialization of a
            cursor. When None, the cursor returned will point to the first
            result of any query.

    Returns:
        Cursor. A cursor into an arbitrary query.
    """
    return Cursor(urlsafe=urlsafe_cursor)


def fetch_multiple_entities_by_ids_and_models(
    ids_and_models: List[Tuple[str, List[str]]],
) -> List[List[Optional[TYPE_MODEL_SUBCLASS]]]:
    """Fetches the entities from the datastore corresponding to the given ids
    and models.

    Args:
        ids_and_models: list(tuple(str, list(str))). The ids and their
            corresponding model names for which we have to fetch entities.

    Raises:
        Exception. Model names should not be duplicated in input list.

    Returns:
        list(list(datastore_services.Model)). The model instances corresponding
        to the ids and models. The models corresponding to the same tuple in the
        input are grouped together.
    """
    entity_keys: List[Key] = []
    model_names = [model_name for (model_name, _) in ids_and_models]
    if len(model_names) != len(list(set(model_names))):
        raise Exception('Model names should not be duplicated in input list.')
    for model_name, entity_ids in ids_and_models:
        # Add the keys to the list of keys whose entities we have to fetch.
        entity_keys = entity_keys + [
            ndb.Key(model_name, entity_id) for entity_id in entity_ids
        ]

    all_models: List[Optional[TYPE_MODEL_SUBCLASS]] = ndb.get_multi(entity_keys)
    all_models_grouped_by_model_type: List[
        List[Optional[TYPE_MODEL_SUBCLASS]]
    ] = []

    start_index = 0
    for _, entity_ids in ids_and_models:
        all_models_grouped_by_model_type.append(
            all_models[start_index : start_index + len(entity_ids)]
        )
        start_index = start_index + len(entity_ids)

    return all_models_grouped_by_model_type
