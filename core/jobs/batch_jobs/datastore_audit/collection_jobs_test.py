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

"""Tests for collection validation jobs."""

from __future__ import annotations

import datetime

from core import feconf
from core.jobs import job_test_utils
from core.jobs.batch_jobs.datastore_audit import collection_jobs
from core.jobs.types import (
    base_validation_errors,
    collection_validation_errors,
    model_property,
)
from core.platform import models

from typing import List, Optional, Type

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import collection_models, user_models

(collection_models, user_models) = models.Registry.import_models(
    [models.Names.COLLECTION, models.Names.USER]
)

COLLECTION_ID = 'collection_id'


class CollectionSummaryModelValidationJobTests(job_test_utils.JobTestBase):
    """Tests CollectionSummaryModelValidationJob."""

    JOB_CLASS: Type[collection_jobs.CollectionSummaryModelValidationJob] = (
        collection_jobs.CollectionSummaryModelValidationJob
    )

    def create_collection_model(
        self,
        collection_id: str = COLLECTION_ID,
        title: str = 'Title',
        category: str = 'category',
        objective: str = 'objective',
        language_code: str = 'en',
        tags: Optional[List[str]] = None,
        version: int = 1,
        node_count: int = 1,
        deleted: bool = False,
    ) -> collection_models.CollectionModel:
        """Creates a CollectionModel instance for testing.

        Args:
            collection_id: str. The collection ID.
            title: str. The collection title.
            category: str. The collection category.
            objective: str. The collection objective.
            language_code: str. The language code.
            tags: list(str)|None. Tags for the collection.
            version: int. The collection version.
            node_count: int. The number of nodes in the collection.
            deleted: bool. Whether the model is deleted.

        Returns:
            CollectionModel. The created model.
        """
        nodes = [
            {'exploration_id': 'exp_id_%s' % index}
            for index in range(node_count)
        ]
        return self.create_model(
            collection_models.CollectionModel,
            id=collection_id,
            title=title,
            category=category,
            objective=objective,
            language_code=language_code,
            tags=tags if tags is not None else [],
            schema_version=feconf.CURRENT_COLLECTION_SCHEMA_VERSION,
            collection_contents={'nodes': nodes},
            version=version,
            deleted=deleted,
            created_on=self.YEAR_AGO,
            last_updated=self.YEAR_AGO,
        )

    def create_rights_model(
        self,
        collection_id: str = COLLECTION_ID,
        status: str = 'private',
        community_owned: bool = False,
        owner_ids: Optional[List[str]] = None,
        editor_ids: Optional[List[str]] = None,
        viewer_ids: Optional[List[str]] = None,
        deleted: bool = False,
    ) -> collection_models.CollectionRightsModel:
        """Creates a CollectionRightsModel instance for testing.

        Args:
            collection_id: str. The collection ID.
            status: str. The publication status.
            community_owned: bool. Whether the collection is community-owned.
            owner_ids: list(str)|None. The owner IDs.
            editor_ids: list(str)|None. The editor IDs.
            viewer_ids: list(str)|None. The viewer IDs.
            deleted: bool. Whether the model is deleted.

        Returns:
            CollectionRightsModel. The created model.
        """
        return self.create_model(
            collection_models.CollectionRightsModel,
            id=collection_id,
            status=status,
            community_owned=community_owned,
            owner_ids=owner_ids if owner_ids is not None else ['owner_id'],
            editor_ids=editor_ids if editor_ids is not None else ['editor_id'],
            viewer_ids=viewer_ids if viewer_ids is not None else ['viewer_id'],
            deleted=deleted,
        )

    def create_collection_summary_model(
        self,
        title: str = 'Title',
        category: str = 'category',
        objective: str = 'objective',
        language_code: str = 'en',
        tags: Optional[List[str]] = None,
        status: str = 'private',
        community_owned: bool = False,
        owner_ids: Optional[List[str]] = None,
        editor_ids: Optional[List[str]] = None,
        viewer_ids: Optional[List[str]] = None,
        version: int = 1,
        node_count: int = 1,
        created_on: Optional[datetime.datetime] = None,
        last_updated: Optional[datetime.datetime] = None,
        deleted: bool = False,
    ) -> collection_models.CollectionSummaryModel:
        """Creates a CollectionSummaryModel for testing.

        Args:
            title: str. The collection title.
            category: str. The collection category.
            objective: str. The collection objective.
            language_code: str. The language code.
            tags: list(str)|None. Tags for the collection.
            status: str. The publication status.
            community_owned: bool. Whether the collection is community-owned.
            owner_ids: list(str)|None. The owner IDs.
            editor_ids: list(str)|None. The editor IDs.
            viewer_ids: list(str)|None. The viewer IDs.
            version: int. The collection version.
            node_count: int. The number of nodes.
            created_on: datetime.datetime|None. The collection model creation
                time.
            last_updated: datetime.datetime|None. The collection model update
                time.
            deleted: bool. Whether the model is deleted.

        Returns:
            CollectionSummaryModel. The created model.
        """
        return self.create_model(
            collection_models.CollectionSummaryModel,
            id=COLLECTION_ID,
            title=title,
            category=category,
            objective=objective,
            language_code=language_code,
            tags=tags if tags is not None else [],
            status=status,
            community_owned=community_owned,
            owner_ids=owner_ids if owner_ids is not None else ['owner_id'],
            editor_ids=editor_ids if editor_ids is not None else ['editor_id'],
            viewer_ids=viewer_ids if viewer_ids is not None else ['viewer_id'],
            contributor_ids=['contributor_id'],
            contributors_summary={'contributor_id': 1},
            version=version,
            node_count=node_count,
            collection_model_created_on=(
                created_on if created_on is not None else self.YEAR_AGO
            ),
            collection_model_last_updated=(
                last_updated if last_updated is not None else self.YEAR_AGO
            ),
            deleted=deleted,
        )

    def test_valid_model_produces_no_errors(self) -> None:
        collection_model = self.create_collection_model()
        rights_model = self.create_rights_model()
        summary_model = self.create_collection_summary_model()
        self.put_multi([collection_model, rights_model, summary_model])

        self.assert_job_output_is([])

    def test_deleted_summary_skips_relationship_checks(self) -> None:
        summary_model = self.create_collection_summary_model(deleted=True)
        self.put_multi([summary_model])

        self.assert_job_output_is([])

    def test_non_collection_summary_model_produces_no_errors(self) -> None:
        model = self.create_model(
            user_models.UserGroupModel,
            id='group_id',
            name='Group name',
            user_ids=[],
        )
        self.put_multi([model])

        self.assert_job_output_is([])

    def test_missing_collection_model_produces_relationship_error(
        self,
    ) -> None:
        rights_model = self.create_rights_model()
        summary_model = self.create_collection_summary_model()
        self.put_multi([rights_model, summary_model])

        expected_error = base_validation_errors.ModelRelationshipError(
            id_property=model_property.ModelProperty(
                collection_models.CollectionSummaryModel,
                collection_models.CollectionSummaryModel.id,
            ),
            model=summary_model,
            target_kind='CollectionModel',
            target_id=COLLECTION_ID,
        )
        self.assert_job_output_is(
            [{'ModelRelationshipError': [expected_error.stderr]}]
        )

    def test_missing_rights_model_produces_relationship_error(self) -> None:
        collection_model = self.create_collection_model()
        summary_model = self.create_collection_summary_model()
        self.put_multi([collection_model, summary_model])

        expected_error = base_validation_errors.ModelRelationshipError(
            id_property=model_property.ModelProperty(
                collection_models.CollectionSummaryModel,
                collection_models.CollectionSummaryModel.id,
            ),
            model=summary_model,
            target_kind='CollectionRightsModel',
            target_id=COLLECTION_ID,
        )
        self.assert_job_output_is(
            [{'ModelRelationshipError': [expected_error.stderr]}]
        )

    def test_collection_model_property_mismatches_produce_errors(
        self,
    ) -> None:
        collection_model = self.create_collection_model(
            title='Collection title',
            category='Collection category',
            objective='Collection objective',
            language_code='fr',
            tags=['tag'],
            version=2,
            node_count=2,
        )
        rights_model = self.create_rights_model()
        summary_model = self.create_collection_summary_model(
            title='Summary title',
            category='Summary category',
            objective='Summary objective',
            language_code='en',
            tags=[],
            version=1,
            node_count=1,
            created_on=self.YEAR_AGO - datetime.timedelta(days=1),
            last_updated=self.YEAR_AGO - datetime.timedelta(days=1),
        )
        self.put_multi([collection_model, rights_model, summary_model])

        mismatched_created_on = self.YEAR_AGO - datetime.timedelta(days=1)
        expected_errors = [
            collection_validation_errors.CollectionSummaryPropertyMismatchError(
                summary_model,
                'title',
                'Summary title',
                'Collection title',
                'CollectionModel',
            ).stderr,
            collection_validation_errors.CollectionSummaryPropertyMismatchError(
                summary_model,
                'category',
                'Summary category',
                'Collection category',
                'CollectionModel',
            ).stderr,
            collection_validation_errors.CollectionSummaryPropertyMismatchError(
                summary_model,
                'objective',
                'Summary objective',
                'Collection objective',
                'CollectionModel',
            ).stderr,
            collection_validation_errors.CollectionSummaryPropertyMismatchError(
                summary_model, 'language_code', 'en', 'fr', 'CollectionModel'
            ).stderr,
            collection_validation_errors.CollectionSummaryPropertyMismatchError(
                summary_model, 'tags', [], ['tag'], 'CollectionModel'
            ).stderr,
            collection_validation_errors.CollectionSummaryPropertyMismatchError(
                summary_model, 'version', 1, 2, 'CollectionModel'
            ).stderr,
            collection_validation_errors.CollectionSummaryPropertyMismatchError(
                summary_model, 'node_count', 1, 2, 'CollectionModel'
            ).stderr,
            collection_validation_errors.CollectionSummaryPropertyMismatchError(
                summary_model,
                'collection_model_created_on',
                mismatched_created_on,
                self.YEAR_AGO,
                'CollectionModel',
            ).stderr,
            collection_validation_errors.CollectionSummaryPropertyMismatchError(
                summary_model,
                'collection_model_last_updated',
                mismatched_created_on,
                self.YEAR_AGO,
                'CollectionModel',
            ).stderr,
        ]
        self.assert_job_output_is(
            [
                {
                    'CollectionSummaryPropertyMismatchError': sorted(
                        expected_errors
                    )
                }
            ]
        )

    def test_rights_model_property_mismatches_produce_errors(self) -> None:
        collection_model = self.create_collection_model()
        rights_model = self.create_rights_model(
            status='public',
            community_owned=True,
            owner_ids=['rights_owner'],
            editor_ids=['rights_editor'],
            viewer_ids=['rights_viewer'],
        )
        summary_model = self.create_collection_summary_model(
            status='private',
            community_owned=False,
            owner_ids=['owner_id'],
            editor_ids=['editor_id'],
            viewer_ids=['viewer_id'],
        )
        self.put_multi([collection_model, rights_model, summary_model])

        expected_errors = [
            collection_validation_errors.CollectionSummaryPropertyMismatchError(
                summary_model,
                'status',
                'private',
                'public',
                'CollectionRightsModel',
            ).stderr,
            collection_validation_errors.CollectionSummaryPropertyMismatchError(
                summary_model,
                'community_owned',
                False,
                True,
                'CollectionRightsModel',
            ).stderr,
            collection_validation_errors.CollectionSummaryPropertyMismatchError(
                summary_model,
                'owner_ids',
                ['owner_id'],
                ['rights_owner'],
                'CollectionRightsModel',
            ).stderr,
            collection_validation_errors.CollectionSummaryPropertyMismatchError(
                summary_model,
                'editor_ids',
                ['editor_id'],
                ['rights_editor'],
                'CollectionRightsModel',
            ).stderr,
            collection_validation_errors.CollectionSummaryPropertyMismatchError(
                summary_model,
                'viewer_ids',
                ['viewer_id'],
                ['rights_viewer'],
                'CollectionRightsModel',
            ).stderr,
        ]
        self.assert_job_output_is(
            [
                {
                    'CollectionSummaryPropertyMismatchError': sorted(
                        expected_errors
                    )
                }
            ]
        )

    def test_model_with_invalid_language_code_produces_domain_error(
        self,
    ) -> None:
        collection_model = self.create_collection_model(language_code='invalid')
        rights_model = self.create_rights_model()
        summary_model = self.create_collection_summary_model(
            language_code='invalid'
        )
        self.put_multi([collection_model, rights_model, summary_model])

        self.assert_job_output_is(
            [
                {
                    'ModelDomainObjectValidateError': [
                        base_validation_errors.ModelDomainObjectValidateError(
                            summary_model,
                            'Invalid language code: invalid',
                        ).stderr
                    ]
                }
            ]
        )

    def test_model_with_invalid_tag_produces_domain_error(self) -> None:
        collection_model = self.create_collection_model(tags=['UPPER'])
        rights_model = self.create_rights_model()
        summary_model = self.create_collection_summary_model(tags=['UPPER'])
        self.put_multi([collection_model, rights_model, summary_model])

        self.assert_job_output_is(
            [
                {
                    'ModelDomainObjectValidateError': [
                        base_validation_errors.ModelDomainObjectValidateError(
                            summary_model,
                            'Tags should only contain lowercase letters and '
                            'spaces, received \'UPPER\'',
                        ).stderr
                    ]
                }
            ]
        )

    def test_model_with_duplicate_tags_produces_domain_error(self) -> None:
        collection_model = self.create_collection_model(tags=['tag', 'tag'])
        rights_model = self.create_rights_model()
        summary_model = self.create_collection_summary_model(
            tags=['tag', 'tag']
        )
        self.put_multi([collection_model, rights_model, summary_model])

        self.assert_job_output_is(
            [
                {
                    'ModelDomainObjectValidateError': [
                        base_validation_errors.ModelDomainObjectValidateError(
                            summary_model,
                            'Expected tags to be unique, but found duplicates',
                        ).stderr
                    ]
                }
            ]
        )
