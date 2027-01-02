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

"""Provides a seam for transaction services."""

from __future__ import annotations

import functools

from google.cloud import ndb
from typing import Callable, TypeVar

# TypeVar for the decorator to maintain function return type.
ReturnType = TypeVar('ReturnType')


class CommitCallbackError(Exception):
    """Raised when a callback passed to call_on_commit() fails."""

    pass


def run_in_transaction_wrapper(
    fn: Callable[..., ReturnType],
) -> Callable[..., ReturnType]:
    """Runs a decorated function in a transaction. Either all of the operations
    in the transaction are applied, or none of them are applied.

    If the transaction fails because of contention, the function is run
    again, so it should not do anything outside the datastore, like sending
    emails or enqueuing tasks. Use call_on_commit() for those. If this is
    called inside another transaction, it joins that transaction.

    Args:
        fn: Callable[..., ReturnType]. The function to wrap in a transaction.

    Returns:
        Callable[..., ReturnType]. Function wrapped in transaction.

    Raises:
        Exception. Whatever fn() raises.
        datastore_errors.TransactionFailedError. The transaction failed.
    """

    # Here we use object because the wrapper needs to accept any argument types
    # that the wrapped function accepts.
    @functools.wraps(fn)
    def wrapper(*args: object, **kwargs: object) -> ReturnType:
        """Wrapper for the transaction.

        Args:
            *args: list(*). Variable positional arguments.
            **kwargs: object. Variable keyword arguments.

        Returns:
            ReturnType. The return value from the wrapped function.
        """
        result = ndb.transaction(lambda: fn(*args, **kwargs), join=True)
        ndb.get_context().flush()
        return result

    return wrapper


def call_on_commit(callback: Callable[[], None]) -> None:
    """Runs the callback after the current transaction commits, or right away
    if there is no transaction. The callback is not run if the transaction
    fails, and it runs only once even if the transaction is retried.

    If the callback fails, its error is raised as a CommitCallbackError. NDB
    would otherwise retry the committed transaction for errors like Aborted.

    Args:
        callback: Callable[[], None]. The function to run.
    """

    def run_callback() -> None:
        """Runs the callback and converts any error it raises.

        Raises:
            CommitCallbackError. The callback failed.
        """
        try:
            callback()
        except Exception as e:
            raise CommitCallbackError('Commit callback failed: %s' % e) from e

    ndb.get_context().call_on_commit(run_callback)
