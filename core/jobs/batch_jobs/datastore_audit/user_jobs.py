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

"""Validation jobs for user models."""

from __future__ import annotations

from core import feconf, utils
from core.domain import user_domain
from core.jobs.batch_jobs.datastore_audit import base_validation_jobs
from core.jobs.io import ndb_io
from core.jobs.types import (
    base_validation_errors,
    job_run_result,
    model_property,
    user_validation_errors,
)
from core.platform import models

import apache_beam as beam
from typing import Callable, Dict, Iterable, Iterator, List, Tuple, Union

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import base_models, story_models, user_models

(base_models, story_models, user_models) = models.Registry.import_models(
    [models.Names.BASE_MODEL, models.Names.STORY, models.Names.USER]
)


class StoryProgressModelValidationJob(base_validation_jobs.BaseValidationJob):
    """Job that validates StoryProgressModel instances in Datastore."""

    def run(self) -> beam.PCollection[Dict[str, List[str]]]:
        """Runs the validation job.

        Returns:
            PCollection. A PCollection of dictionaries, where keys are error
            types and values are lists of truncated model IDs.
        """
        story_progress_models_pcoll = (
            self.pipeline
            | 'Get all StoryProgressModels'
            >> ndb_io.GetModels(
                user_models.StoryProgressModel.get_all(include_deleted=False)
            )
        )
        user_settings_models_pcoll = (
            self.pipeline
            | 'Get all UserSettingsModels'
            >> ndb_io.GetModels(
                user_models.UserSettingsModel.get_all(include_deleted=False)
            )
        )
        story_models_pcoll = (
            self.pipeline
            | 'Get all StoryModels'
            >> ndb_io.GetModels(
                story_models.StoryModel.get_all(include_deleted=True)
            )
        )

        per_model_validation_fns = [
            self.validate_created_on_less_than_last_updated,
            self.get_validate_domain_object_fn(),
        ] + self.get_validation_fns()
        per_model_errors = (
            story_progress_models_pcoll
            | 'Apply per-model validations'
            >> beam.ParDo(
                base_validation_jobs.ApplyAllValidations(
                    per_model_validation_fns
                )
            )
        )

        keyed_progress_by_user = (
            story_progress_models_pcoll
            | 'Filter non-system users'
            >> beam.Filter(
                lambda model: model.user_id not in feconf.SYSTEM_USERS
            )
            | 'Key StoryProgress by user_id'
            >> beam.Map(lambda model: (model.user_id, model))
        )
        keyed_user_settings = (
            user_settings_models_pcoll
            | 'Key UserSettings by id'
            >> beam.Map(lambda model: (model.id, model))
        )
        user_settings_errors = (
            {
                'progress': keyed_progress_by_user,
                'user_settings': keyed_user_settings,
            }
            | 'Group by user_id' >> beam.CoGroupByKey()
            | 'Validate UserSettings relationships'
            >> beam.FlatMap(self.validate_user_settings_relationship)
        )

        keyed_progress_by_story = (
            story_progress_models_pcoll
            | 'Key StoryProgress by story_id'
            >> beam.Map(lambda model: (model.story_id, model))
        )
        keyed_stories = (
            story_models_pcoll
            | 'Key StoryModels by id'
            >> beam.Map(lambda model: (model.id, model))
        )
        story_errors = (
            {
                'progress': keyed_progress_by_story,
                'story': keyed_stories,
            }
            | 'Group by story_id' >> beam.CoGroupByKey()
            | 'Validate Story relationships'
            >> beam.FlatMap(self.validate_story_relationship)
        )

        results = (
            per_model_errors,
            user_settings_errors,
            story_errors,
        ) | 'Flatten validation errors' >> beam.Flatten()

        return (
            results
            | 'Group Errors by Type'
            >> beam.GroupBy(lambda error: type(error).__name__)
            | 'Extract Error Messages'
            >> beam.Map(
                lambda group: {
                    group[0]: sorted([error.stderr for error in group[1]])[
                        : base_validation_jobs.ERROR_TRUNCATION_LIMIT
                    ]
                }
            )
        )

    def get_validation_fns(
        self,
    ) -> List[
        Callable[[base_models.BaseModel], Iterator[job_run_result.JobRunResult]]
    ]:
        return [
            self.validate_model_id,
        ]

    def get_validate_domain_object_fn(
        self,
    ) -> Callable[
        [base_models.BaseModel], Iterator[job_run_result.JobRunResult]
    ]:
        return self.validate_domain_object

    def validate_domain_object(
        self, model: base_models.BaseModel
    ) -> Iterator[base_validation_errors.ModelDomainObjectValidateError]:
        """Validates that the domain object for StoryProgressModel is valid.

        Args:
            model: base_models.BaseModel. The model to validate.

        Yields:
            JobRunResult. The result of the validation (if any error is found).
        """
        if not isinstance(model, user_models.StoryProgressModel):
            return

        domain_object = user_domain.StoryProgress(
            model.user_id, model.story_id, model.completed_node_ids
        )
        try:
            domain_object.validate()
        except utils.ValidationError as e:
            yield base_validation_errors.ModelDomainObjectValidateError(
                model, str(e)
            )

    def validate_model_id(
        self, model: base_models.BaseModel
    ) -> Iterator[user_validation_errors.StoryProgressModelIdMismatchError]:
        """Validates that the model ID matches [user_id].[story_id].

        Args:
            model: base_models.BaseModel. The model to validate.

        Yields:
            JobRunResult. The result of the validation (if any error is found).
        """
        if not isinstance(model, user_models.StoryProgressModel):
            return

        expected_id = '%s.%s' % (model.user_id, model.story_id)
        if model.id != expected_id:
            yield user_validation_errors.StoryProgressModelIdMismatchError(
                model
            )

    def validate_user_settings_relationship(
        self,
        grouped_element: Tuple[
            str,
            Dict[
                str,
                Iterable[
                    Union[
                        user_models.StoryProgressModel,
                        user_models.UserSettingsModel,
                    ]
                ],
            ],
        ],
    ) -> Iterator[base_validation_errors.ModelRelationshipError]:
        """Validates that the user_id corresponds to an existing
        UserSettingsModel.

        Args:
            grouped_element: tuple(str, dict(str, iterable)). CoGroupByKey
                element keyed by user_id containing StoryProgressModel and
                UserSettingsModel iterables.

        Yields:
            ModelRelationshipError. Error for each StoryProgressModel whose
            user_id has no active UserSettingsModel.
        """
        _, grouped = grouped_element
        progress_models = list(grouped['progress'])
        if not progress_models:
            return

        user_settings_models = [
            model
            for model in grouped['user_settings']
            if isinstance(model, user_models.UserSettingsModel)
            and not model.deleted
        ]
        if not user_settings_models:
            for model in progress_models:
                if isinstance(model, user_models.StoryProgressModel):
                    yield base_validation_errors.ModelRelationshipError(
                        id_property=model_property.ModelProperty(
                            user_models.StoryProgressModel,
                            user_models.StoryProgressModel.user_id,
                        ),
                        model=model,
                        target_kind='UserSettingsModel',
                        target_id=model.user_id,
                    )

    def validate_story_relationship(
        self,
        grouped_element: Tuple[
            str,
            Dict[
                str,
                Iterable[
                    Union[
                        user_models.StoryProgressModel,
                        story_models.StoryModel,
                    ]
                ],
            ],
        ],
    ) -> Iterator[
        Union[
            base_validation_errors.ModelRelationshipError,
            user_validation_errors.NonexistentCompletedNodeIdError,
        ]
    ]:
        """Validates that the story_id corresponds to an existing StoryModel,
        and that completed_node_ids belong to the story.

        Args:
            grouped_element: tuple(str, dict(str, iterable)). CoGroupByKey
                element keyed by story_id containing StoryProgressModel and
                StoryModel iterables.

        Yields:
            JobRunResult. The result of the validation (if any error is found).
        """
        _, grouped = grouped_element
        progress_models = [
            model
            for model in grouped['progress']
            if isinstance(model, user_models.StoryProgressModel)
        ]
        if not progress_models:
            return

        story_models_list = [
            model
            for model in grouped['story']
            if isinstance(model, story_models.StoryModel)
        ]
        if not story_models_list:
            for model in progress_models:
                yield base_validation_errors.ModelRelationshipError(
                    id_property=model_property.ModelProperty(
                        user_models.StoryProgressModel,
                        user_models.StoryProgressModel.story_id,
                    ),
                    model=model,
                    target_kind='StoryModel',
                    target_id=model.story_id,
                )
            return

        story_model = story_models_list[0]
        if not story_model.deleted:
            story_nodes = story_model.story_contents.get('nodes', [])
            valid_node_ids = {
                node['id'] for node in story_nodes if 'id' in node
            }
            for model in progress_models:
                nonexistent_node_ids = [
                    node_id
                    for node_id in model.completed_node_ids
                    if node_id not in valid_node_ids
                ]
                if nonexistent_node_ids:
                    yield (
                        user_validation_errors.NonexistentCompletedNodeIdError(
                            model, nonexistent_node_ids
                        )
                    )
