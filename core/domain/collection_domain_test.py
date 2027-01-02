# coding: utf-8
#
# Copyright 2015 The Oppia Authors. All Rights Reserved.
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

"""Tests for collection domain objects and methods defined on them."""

from __future__ import annotations

import datetime

from core import feconf, utils
from core.constants import constants
from core.domain import (
    change_domain,
    collection_domain,
    collection_domain_errors,
    collection_services,
)
from core.tests import test_utils

from typing import Dict, List, cast

# Dictionary-like data structures within sample YAML must be formatted
# alphabetically to match string equivalence with the YAML generation
# methods tested below.
#
# If evaluating differences in YAML, conversion to dict form via
# utils.dict_from_yaml can isolate differences quickly.

SAMPLE_YAML_CONTENT = (
    """category: A category
language_code: en
nodes:
- exploration_id: an_exploration_id
objective: An objective
schema_version: %d
tags: []
title: A title
"""
) % (feconf.CURRENT_COLLECTION_SCHEMA_VERSION)


class CollectionProgressTests(test_utils.GenericTestBase):
    """Tests validation and serialization of collection progress."""

    USER_ID = 'uid_%s' % ('a' * feconf.USER_ID_RANDOM_PART_LENGTH)

    def test_valid_progress_and_dict_round_trip(self) -> None:
        progress = collection_domain.CollectionProgress(
            self.USER_ID, 'Collection123', ['Exp1', 'exp2']
        )
        progress.validate()
        progress_dict = progress.to_dict()
        self.assertEqual(
            collection_domain.CollectionProgress.from_dict(
                progress_dict
            ).to_dict(),
            progress_dict,
        )
        progress_dict['completed_explorations'].append('Exp3')
        self.assertEqual(progress.completed_explorations, ['Exp1', 'exp2'])

        collection_domain.CollectionProgress(self.USER_ID, 'C1', []).validate()
        collection_domain.CollectionProgress(
            self.USER_ID, 'col_1', ['exp_1']
        ).validate()

    def test_system_and_pseudonymous_user_ids_are_valid(self) -> None:
        collection_domain.CollectionProgress(
            feconf.SYSTEM_COMMITTER_ID, 'C1', []
        ).validate()
        collection_domain.CollectionProgress(
            'pid_%s' % ('a' * feconf.USER_ID_RANDOM_PART_LENGTH), 'C1', []
        ).validate()

    def test_invalid_user_ids_are_rejected(self) -> None:
        for user_id in [None, '', 'invalid', f'{self.USER_ID}extra']:
            with self.subTest(user_id=user_id):
                with self.assertRaisesRegex(
                    utils.ValidationError, 'Invalid user ID'
                ):
                    # Here we use cast because this test passes invalid ID types.
                    collection_domain.CollectionProgress(
                        cast(str, user_id), 'C1', []
                    ).validate()

    def test_invalid_collection_ids_are_rejected(self) -> None:
        for collection_id in [None, '', 'id-1', 'é']:
            with self.subTest(collection_id=collection_id):
                with self.assertRaisesRegex(
                    utils.ValidationError, 'Invalid collection ID'
                ):
                    # Here we use cast because this test passes invalid ID types.
                    collection_domain.CollectionProgress(
                        self.USER_ID, cast(str, collection_id), []
                    ).validate()

    def test_invalid_completed_explorations_are_rejected(self) -> None:
        with self.assertRaisesRegex(
            utils.ValidationError,
            'Expected completed explorations to be a list',
        ):
            # Here we use cast because this test passes a string instead of a list.
            collection_domain.CollectionProgress(
                self.USER_ID, 'C1', cast(List[str], 'Exp1')
            ).validate()

        for exploration_id in [None, '', 'exp-1', 'é']:
            with self.subTest(exploration_id=exploration_id):
                with self.assertRaisesRegex(
                    utils.ValidationError,
                    'Completed explorations must contain valid exploration IDs',
                ):
                    # Here we use cast because this test passes invalid ID types.
                    collection_domain.CollectionProgress(
                        self.USER_ID, 'C1', [cast(str, exploration_id)]
                    ).validate()

        with self.assertRaisesRegex(
            utils.ValidationError,
            'Completed explorations must not contain duplicate IDs',
        ):
            collection_domain.CollectionProgress(
                self.USER_ID, 'C1', ['Exp1', 'Exp1']
            ).validate()


class CollectionChangeTests(test_utils.GenericTestBase):
    def test_collection_change_object_with_missing_cmd(self) -> None:
        with self.assertRaisesRegex(
            utils.ValidationError, 'Missing cmd key in change dict'
        ):
            collection_domain.CollectionChange({'invalid': 'data'})

    def test_collection_change_object_with_invalid_cmd(self) -> None:
        with self.assertRaisesRegex(
            utils.ValidationError, 'Command invalid is not allowed'
        ):
            collection_domain.CollectionChange({'cmd': 'invalid'})

    def test_collection_change_object_with_missing_attribute_in_cmd(
        self,
    ) -> None:
        with self.assertRaisesRegex(
            utils.ValidationError,
            (
                'The following required attributes are missing: '
                'exploration_id, new_value'
            ),
        ):
            collection_domain.CollectionChange(
                {
                    'cmd': 'edit_collection_node_property',
                    'property_name': 'category',
                    'old_value': 'old_value',
                }
            )

    def test_collection_change_object_with_extra_attribute_in_cmd(self) -> None:
        with self.assertRaisesRegex(
            utils.ValidationError,
            ('The following extra attributes are present: invalid'),
        ):
            collection_domain.CollectionChange(
                {
                    'cmd': 'edit_collection_node_property',
                    'exploration_id': 'exploration_id',
                    'property_name': 'category',
                    'old_value': 'old_value',
                    'new_value': 'new_value',
                    'invalid': 'invalid',
                }
            )

    def test_collection_change_object_with_invalid_collection_property(
        self,
    ) -> None:
        with self.assertRaisesRegex(
            utils.ValidationError,
            (
                'Value for property_name in cmd edit_collection_property: '
                'invalid is not allowed'
            ),
        ):
            collection_domain.CollectionChange(
                {
                    'cmd': 'edit_collection_property',
                    'property_name': 'invalid',
                    'old_value': 'old_value',
                    'new_value': 'new_value',
                }
            )

    def test_collection_change_object_with_create_new(self) -> None:
        col_change_object = collection_domain.CollectionChange(
            {'cmd': 'create_new', 'category': 'category', 'title': 'title'}
        )

        self.assertEqual(col_change_object.cmd, 'create_new')
        self.assertEqual(col_change_object.category, 'category')
        self.assertEqual(col_change_object.title, 'title')

    def test_collection_change_object_with_add_collection_node(self) -> None:
        col_change_object = collection_domain.CollectionChange(
            {
                'cmd': 'add_collection_node',
                'exploration_id': 'exploration_id',
            }
        )

        self.assertEqual(col_change_object.cmd, 'add_collection_node')
        self.assertEqual(col_change_object.exploration_id, 'exploration_id')

    def test_collection_change_object_with_delete_collection_node(self) -> None:
        col_change_object = collection_domain.CollectionChange(
            {
                'cmd': 'delete_collection_node',
                'exploration_id': 'exploration_id',
            }
        )

        self.assertEqual(col_change_object.cmd, 'delete_collection_node')
        self.assertEqual(col_change_object.exploration_id, 'exploration_id')

    def test_collection_change_object_with_swap_nodes(self) -> None:
        col_change_object = collection_domain.CollectionChange(
            {
                'cmd': 'swap_nodes',
                'first_index': 'first_index',
                'second_index': 'second_index',
            }
        )

        self.assertEqual(col_change_object.cmd, 'swap_nodes')
        self.assertEqual(col_change_object.first_index, 'first_index')
        self.assertEqual(col_change_object.second_index, 'second_index')

    def test_collection_change_object_with_edit_collection_property(
        self,
    ) -> None:
        col_change_object = collection_domain.CollectionChange(
            {
                'cmd': 'edit_collection_property',
                'property_name': 'category',
                'new_value': 'new_value',
                'old_value': 'old_value',
            }
        )

        self.assertEqual(col_change_object.cmd, 'edit_collection_property')
        self.assertEqual(col_change_object.property_name, 'category')
        self.assertEqual(col_change_object.new_value, 'new_value')
        self.assertEqual(col_change_object.old_value, 'old_value')

    def test_collection_change_object_with_edit_collection_node_property(
        self,
    ) -> None:
        col_change_object = collection_domain.CollectionChange(
            {
                'cmd': 'edit_collection_node_property',
                'exploration_id': 'exploration_id',
                'property_name': 'title',
                'new_value': 'new_value',
                'old_value': 'old_value',
            }
        )

        self.assertEqual(col_change_object.cmd, 'edit_collection_node_property')
        self.assertEqual(col_change_object.exploration_id, 'exploration_id')
        self.assertEqual(col_change_object.property_name, 'title')
        self.assertEqual(col_change_object.new_value, 'new_value')
        self.assertEqual(col_change_object.old_value, 'old_value')

    def test_collection_change_object_with_migrate_schema_to_latest_version(
        self,
    ) -> None:
        col_change_object = collection_domain.CollectionChange(
            {
                'cmd': 'migrate_schema_to_latest_version',
                'from_version': 'from_version',
                'to_version': 'to_version',
            }
        )

        self.assertEqual(
            col_change_object.cmd, 'migrate_schema_to_latest_version'
        )
        self.assertEqual(col_change_object.from_version, 'from_version')
        self.assertEqual(col_change_object.to_version, 'to_version')

    def test_collection_change_object_with_add_collection_skill(self) -> None:
        col_change_object = collection_domain.CollectionChange(
            {'cmd': 'add_collection_skill', 'name': 'name'}
        )

        self.assertEqual(col_change_object.cmd, 'add_collection_skill')
        self.assertEqual(col_change_object.name, 'name')

    def test_collection_change_object_with_delete_collection_skill(
        self,
    ) -> None:
        col_change_object = collection_domain.CollectionChange(
            {'cmd': 'delete_collection_skill', 'skill_id': 'skill_id'}
        )

        self.assertEqual(col_change_object.cmd, 'delete_collection_skill')
        self.assertEqual(col_change_object.skill_id, 'skill_id')

    def test_collection_change_object_with_add_question_id_to_skill(
        self,
    ) -> None:
        col_change_object = collection_domain.CollectionChange(
            {
                'cmd': 'add_question_id_to_skill',
                'skill_id': 'skill_id',
                'question_id': 'question_id',
            }
        )

        self.assertEqual(col_change_object.cmd, 'add_question_id_to_skill')
        self.assertEqual(col_change_object.skill_id, 'skill_id')
        self.assertEqual(col_change_object.question_id, 'question_id')

    def test_collection_change_object_with_remove_question_id_from_skill(
        self,
    ) -> None:
        col_change_object = collection_domain.CollectionChange(
            {
                'cmd': 'remove_question_id_from_skill',
                'skill_id': 'skill_id',
                'question_id': 'question_id',
            }
        )

        self.assertEqual(col_change_object.cmd, 'remove_question_id_from_skill')
        self.assertEqual(col_change_object.skill_id, 'skill_id')
        self.assertEqual(col_change_object.question_id, 'question_id')

    def test_to_dict(self) -> None:
        col_change_dict = {
            'cmd': 'remove_question_id_from_skill',
            'skill_id': 'skill_id',
            'question_id': 'question_id',
        }
        col_change_object = collection_domain.CollectionChange(col_change_dict)
        self.assertEqual(col_change_object.to_dict(), col_change_dict)


class CollectionDomainUnitTests(test_utils.GenericTestBase):
    """Test the collection domain object."""

    COLLECTION_ID = 'collection_id'
    EXPLORATION_ID = 'exp_id_0'

    def setUp(self) -> None:
        super().setUp()
        self.save_new_valid_collection(
            self.COLLECTION_ID,
            'user@example.com',
            title='Title',
            category='Category',
            objective='Objective',
            exploration_id=self.EXPLORATION_ID,
        )
        self.collection = collection_services.get_collection_by_id(
            self.COLLECTION_ID
        )

    # Here we use MyPy ignore because the signature of this method
    # doesn't match with TestBase._assert_validation_error().
    def _assert_validation_error(  # type: ignore[override]
        self, expected_error_substring: str
    ) -> None:
        """Checks that the collection passes strict validation."""
        with self.assertRaisesRegex(
            utils.ValidationError, expected_error_substring
        ):
            self.collection.validate()

    def test_initial_validation(self) -> None:
        """Test validating a new, valid collection."""
        self.collection.validate()

    # TODO(#13059): Here we use MyPy ignore because after we fully type
    # the codebase we plan to get rid of the tests that intentionally
    # test wrong inputs that we can normally catch by typing.
    def test_title_validation(self) -> None:
        self.collection.title = 0  # type: ignore[assignment]
        self._assert_validation_error('Expected title to be a string')

        self.collection.title = 'Mosin_es_testing'
        self.collection.validate()

        self.collection.title = 'A' * 51
        self._assert_validation_error(
            'The length of the collection title should be between 1 and 50 '
            'characters'
        )

        self.collection.title = ' Leading whitespace'
        self._assert_validation_error(
            'The collection title should not start or end with whitespace.'
        )

        self.collection.title = 'Trailing whitespace '
        self._assert_validation_error(
            'The collection title should not start or end with whitespace.'
        )

        self.collection.title = 'Adjacent  whitespace'
        self._assert_validation_error(
            'Adjacent whitespace in the collection title should be collapsed.'
        )

    # TODO(#13059): Here we use MyPy ignore because after we fully type
    # the codebase we plan to get rid of the tests that intentionally
    # test wrong inputs that we can normally catch by typing.
    def test_category_validation(self) -> None:
        self.collection.category = 0  # type: ignore[assignment]
        self._assert_validation_error('Expected category to be a string')

    def test_objective_validation(self) -> None:
        self.collection.objective = ''
        self._assert_validation_error('objective must be specified')

        # TODO(#13059): Here we use MyPy ignore because after we fully type
        # the codebase we plan to get rid of the tests that intentionally
        # test wrong inputs that we can normally catch by typing.
        self.collection.objective = 0  # type: ignore[assignment]
        self._assert_validation_error('Expected objective to be a string')

    def test_language_code_validation(self) -> None:
        self.collection.language_code = ''
        self._assert_validation_error('language must be specified')

        # TODO(#13059): Here we use MyPy ignore because after we fully type
        # the codebase we plan to get rid of the tests that intentionally
        # test wrong inputs that we can normally catch by typing.
        self.collection.language_code = 0  # type: ignore[assignment]
        self._assert_validation_error('Expected language code to be a string')

        self.collection.language_code = 'xz'
        self._assert_validation_error('Invalid language code')

    def test_tags_validation(self) -> None:
        # TODO(#13059): Here we use MyPy ignore because after we fully type
        # the codebase we plan to get rid of the tests that intentionally
        # test wrong inputs that we can normally catch by typing.
        self.collection.tags = 'abc'  # type: ignore[assignment]
        self._assert_validation_error('Expected tags to be a list')

        # TODO(#13059): Here we use MyPy ignore because after we fully type
        # the codebase we plan to get rid of the tests that intentionally
        # test wrong inputs that we can normally catch by typing.
        self.collection.tags = [2, 3]  # type: ignore[list-item]
        self._assert_validation_error('Expected each tag to be a string')

        self.collection.tags = ['', 'tag']
        self._assert_validation_error('Tags should be non-empty')

        self.collection.tags = ['234']
        self._assert_validation_error(
            'Tags should only contain lowercase letters and spaces'
        )

        self.collection.tags = ['   abc']
        self._assert_validation_error(
            'Tags should not start or end with whitespace'
        )

        self.collection.tags = ['abc  def']
        self._assert_validation_error(
            'Adjacent whitespace in tags should be collapsed'
        )

        self.collection.tags = ['abc', 'abc']
        self._assert_validation_error(
            'Expected tags to be unique, but found duplicates'
        )

    # TODO(#13059): Here we use MyPy ignore because after we fully type
    # the codebase we plan to get rid of the tests that intentionally
    # test wrong inputs that we can normally catch by typing.
    def test_schema_version_validation(self) -> None:
        self.collection.schema_version = 'some_schema_version'  # type: ignore[assignment]
        self._assert_validation_error('Expected schema version to be an int')

        self.collection.schema_version = 100
        self._assert_validation_error(
            'Expected schema version to be %s'
            % feconf.CURRENT_COLLECTION_SCHEMA_VERSION
        )

    # TODO(#13059): Here we use MyPy ignore because after we fully type
    # the codebase we plan to get rid of the tests that intentionally
    # test wrong inputs that we can normally catch by typing.
    def test_nodes_validation(self) -> None:
        self.collection.nodes = {}  # type: ignore[assignment]
        self._assert_validation_error('Expected nodes to be a list')

        self.collection.nodes = [
            collection_domain.CollectionNode.from_dict({'exploration_id': '0'}),
            collection_domain.CollectionNode.from_dict({'exploration_id': '0'}),
        ]

        self._assert_validation_error(
            'There are explorations referenced in the collection more than '
            'once.'
        )

    def test_initial_explorations_validation(self) -> None:
        # Having no collection nodes is fine for non-strict validation.
        self.collection.nodes = []
        self.collection.validate(strict=False)

        # But it's not okay for strict validation.
        self._assert_validation_error(
            'Expected to have at least 1 exploration in the collection.'
        )

    def test_metadata_validation(self) -> None:
        self.collection.title = ''
        self.collection.objective = ''
        self.collection.category = ''
        self.collection.nodes = []

        # Having no title is fine for non-strict validation.
        self.collection.validate(strict=False)
        # But it's not okay for strict validation.
        self._assert_validation_error(
            'A title must be specified for the collection.'
        )
        self.collection.title = 'A title'

        # Having no objective is fine for non-strict validation.
        self.collection.validate(strict=False)
        # But it's not okay for strict validation.
        self._assert_validation_error(
            'An objective must be specified for the collection.'
        )
        self.collection.objective = 'An objective'

        # Having no category is fine for non-strict validation.
        self.collection.validate(strict=False)
        # But it's not okay for strict validation.
        self._assert_validation_error(
            'A category must be specified for the collection.'
        )
        self.collection.category = 'A category'

        # Having no exploration is fine for non-strict validation.
        self.collection.validate(strict=False)
        # But it's not okay for strict validation.
        self._assert_validation_error(
            'Expected to have at least 1 exploration in the collection.'
        )
        self.collection.add_node('exp_id_1')

        # Now the collection passes both strict and non-strict validation.
        self.collection.validate(strict=False)
        self.collection.validate(strict=True)

    # TODO(#13059): Here we use MyPy ignore because after we fully type
    # the codebase we plan to get rid of the tests that intentionally
    # test wrong inputs that we can normally catch by typing.
    def test_collection_node_exploration_id_validation(self) -> None:
        # Validate CollectionNode's exploration_id.
        collection_node0 = self.collection.get_node('exp_id_0')
        collection_node0.exploration_id = 2  # type: ignore[union-attr]
        self._assert_validation_error('Expected exploration ID to be a string')

    def test_is_demo_property(self) -> None:
        """Test the is_demo property."""
        demo = collection_domain.Collection.create_default_collection('0')
        self.assertEqual(demo.is_demo, True)

        notdemo1 = collection_domain.Collection.create_default_collection('a')
        self.assertEqual(notdemo1.is_demo, False)

        notdemo2 = collection_domain.Collection.create_default_collection(
            'abcd'
        )
        self.assertEqual(notdemo2.is_demo, False)

    def test_update_title(self) -> None:
        """Test update_title."""
        self.assertEqual(self.collection.title, 'Title')
        self.collection.update_title('new title')
        self.assertEqual(self.collection.title, 'new title')

    def test_update_category(self) -> None:
        """Test update_category."""
        self.collection.update_category('new category')
        self.assertEqual(self.collection.category, 'new category')

    def test_update_objective(self) -> None:
        """Test update_objective."""
        self.collection.update_objective('new objective')
        self.assertEqual(self.collection.objective, 'new objective')

    def test_update_language_code(self) -> None:
        """Test update_language_code."""
        self.collection.update_language_code('en')
        self.assertEqual(self.collection.language_code, 'en')

    def test_update_tags(self) -> None:
        """Test update_tags."""
        self.assertEqual(self.collection.tags, [])
        self.collection.update_tags(['abc', 'def'])
        self.assertEqual(self.collection.tags, ['abc', 'def'])

    def test_collection_export_import(self) -> None:
        """Test that to_dict and from_dict preserve all data within an
        collection.
        """
        self.save_new_valid_exploration(
            '0', 'user@example.com', end_state_name='End'
        )
        collection = collection_domain.Collection.create_default_collection(
            '0', title='title', category='category', objective='objective'
        )
        collection_dict = collection.to_dict()
        collection_from_dict = collection_domain.Collection.from_dict(
            collection_dict
        )
        self.assertEqual(collection_from_dict.to_dict(), collection_dict)

    def test_add_delete_swap_nodes(self) -> None:
        """Test that add_node, delete_node and swap_nodes fail in the correct
        situations.
        """
        collection = collection_domain.Collection.create_default_collection('0')
        self.assertEqual(len(collection.nodes), 0)

        collection.add_node('test_exp')
        self.assertEqual(len(collection.nodes), 1)

        with self.assertRaisesRegex(
            ValueError,
            'Exploration is already part of this collection: test_exp',
        ):
            collection.add_node('test_exp')

        collection.add_node('another_exp')
        self.assertEqual(len(collection.nodes), 2)

        collection.swap_nodes(0, 1)
        self.assertEqual(collection.nodes[0].exploration_id, 'another_exp')
        self.assertEqual(collection.nodes[1].exploration_id, 'test_exp')
        with self.assertRaisesRegex(
            ValueError, 'Both indices point to the same collection node.'
        ):
            collection.swap_nodes(0, 0)

        collection.delete_node('another_exp')
        self.assertEqual(len(collection.nodes), 1)

        with self.assertRaisesRegex(
            ValueError,
            'Exploration is not part of this collection: another_exp',
        ):
            collection.delete_node('another_exp')

        collection.delete_node('test_exp')
        self.assertEqual(len(collection.nodes), 0)

    def test_update_collection_contents_from_model(self) -> None:
        # Here we use MyPy ignore because for test purposes we're defining
        # fields that do not match with defined VersionedCollectionDict. So,
        # in order to prevent MyPy errors we add an ignore statement here.
        versioned_collection_contents: collection_domain.VersionedCollectionDict = {
            'schema_version': 1,
            'collection_contents': {},  # type: ignore[typeddict-item]
        }

        collection_domain.Collection.update_collection_contents_from_model(
            versioned_collection_contents, 1
        )

        self.assertEqual(versioned_collection_contents['schema_version'], 2)
        self.assertEqual(
            versioned_collection_contents['collection_contents'], {}
        )

        collection_domain.Collection.update_collection_contents_from_model(
            versioned_collection_contents, 2
        )

        self.assertEqual(versioned_collection_contents['schema_version'], 3)
        self.assertEqual(
            versioned_collection_contents['collection_contents'], {}
        )

    def test_update_collection_contents_from_model_with_schema_version_5(
        self,
    ) -> None:
        # Here we use MyPy ignore because for test purposes we're defining
        # fields that do not match with defined VersionedCollectionDict. So,
        # in order to prevent MyPy errors we add an ignore statement here.
        versioned_collection_contents: collection_domain.VersionedCollectionDict = {
            'schema_version': 5,
            'collection_contents': {  # type: ignore[typeddict-item]
                'nodes': [
                    {
                        'prerequisite_skill_ids': ['11', '22'],
                        'acquired_skill_ids': ['33', '44'],
                        'other_field': 'value1',
                    },
                    {
                        'prerequisite_skill_ids': ['11', '22'],
                        'acquired_skill_ids': ['33', '44'],
                        'other_field': 'value2',
                    },
                ]
            },
        }

        collection_domain.Collection.update_collection_contents_from_model(
            versioned_collection_contents, 5
        )

        self.assertEqual(versioned_collection_contents['schema_version'], 6)
        self.assertEqual(
            versioned_collection_contents['collection_contents']['nodes'],
            [{'other_field': 'value1'}, {'other_field': 'value2'}],
        )

    def test_update_collection_contents_from_model_with_invalid_schema_version(
        self,
    ) -> None:
        # Here we use MyPy ignore because for test purposes we're defining
        # fields that do not match with defined VersionedCollectionDict. So,
        # in order to prevent MyPy errors we add an ignore statement here.
        versioned_collection_contents: collection_domain.VersionedCollectionDict = {
            'schema_version': feconf.CURRENT_COLLECTION_SCHEMA_VERSION,
            'collection_contents': {},  # type: ignore[typeddict-item]
        }

        with self.assertRaisesRegex(
            Exception,
            'Collection is version .+ but current collection schema version '
            'is %d' % feconf.CURRENT_COLLECTION_SCHEMA_VERSION,
        ):
            collection_domain.Collection.update_collection_contents_from_model(
                versioned_collection_contents,
                feconf.CURRENT_COLLECTION_SCHEMA_VERSION,
            )

    def test_serialize_and_deserialize_returns_unchanged_collection(
        self,
    ) -> None:
        """Checks that serializing and then deserializing a default collection
        works as intended by leaving the collection unchanged.
        """
        self.assertEqual(
            self.collection.to_dict(),
            collection_domain.Collection.deserialize(
                self.collection.serialize()
            ).to_dict(),
        )


class ExplorationGraphUnitTests(test_utils.GenericTestBase):
    """Test the general structure of explorations within a collection."""

    def test_initial_explorations(self) -> None:
        """Any exploration without prerequisites should be an initial
        exploration.
        """
        collection = collection_domain.Collection.create_default_collection(
            'collection_id'
        )

        # If there are no explorations in the collection, there can be no
        # initial explorations.
        self.assertEqual(collection.nodes, [])
        self.assertEqual(collection.first_exploration_id, None)

        # A freshly added exploration will be an initial one.
        collection.add_node('exp_id_0')
        self.assertEqual(collection.first_exploration_id, 'exp_id_0')

        # Having prerequisites will make an exploration no longer initial.
        collection.add_node('exp_id_1')
        self.assertEqual(len(collection.nodes), 2)
        self.assertEqual(collection.first_exploration_id, 'exp_id_0')

    def test_next_explorations(self) -> None:
        """Explorations should be suggested based on their index in the node
        list.
        """
        collection = collection_domain.Collection.create_default_collection(
            'collection_id'
        )

        # There should be no next explorations for an empty collection.
        self.assertEqual(collection.get_next_exploration_id([]), None)

        # If a new exploration is added, the next exploration IDs should be the
        # same as the initial exploration.
        collection.add_node('exp_id_0')
        self.assertEqual(collection.get_next_exploration_id([]), 'exp_id_0')
        self.assertEqual(
            collection.first_exploration_id,
            collection.get_next_exploration_id([]),
        )

        # Completing the only exploration of the collection should lead to no
        # available explorations thereafter.
        self.assertEqual(collection.get_next_exploration_id(['exp_id_0']), None)

        # If another exploration has been added, then the first exploration
        # should be the next one to complete.
        collection.add_node('exp_id_1')
        self.assertEqual(
            collection.get_next_exploration_id(['exp_id_0']), 'exp_id_1'
        )

        # If another exploration is added, then based on explorations
        # completed, the correct exploration should be shown as the next one.
        collection.add_node('exp_id_2')
        self.assertEqual(collection.get_next_exploration_id([]), 'exp_id_0')
        self.assertEqual(
            collection.get_next_exploration_id(['exp_id_0']), 'exp_id_1'
        )
        self.assertEqual(
            collection.get_next_exploration_id(['exp_id_0', 'exp_id_1']),
            'exp_id_2',
        )

        # If all explorations have been completed, none should be suggested.
        self.assertEqual(
            collection.get_next_exploration_id(
                ['exp_id_0', 'exp_id_1', 'exp_id_2']
            ),
            None,
        )

    def test_next_explorations_in_sequence(self) -> None:
        collection = collection_domain.Collection.create_default_collection(
            'collection_id'
        )
        exploration_id = 'exp_id_0'
        collection.add_node(exploration_id)

        # Completing the only exploration of the collection should lead to no
        # available explorations thereafter.
        self.assertEqual(
            collection.get_next_exploration_id_in_sequence(exploration_id), None
        )

        collection.add_node('exp_id_1')
        collection.add_node('exp_id_2')
        self.assertEqual(
            collection.get_next_exploration_id_in_sequence(exploration_id),
            'exp_id_1',
        )

        self.assertEqual(
            collection.get_next_exploration_id_in_sequence('exp_id_1'),
            'exp_id_2',
        )

    def test_nodes_are_in_playble_order(self) -> None:
        # Create collection.
        collection = collection_domain.Collection.create_default_collection(
            'collection_id'
        )

        # There should be an empty node list in playable order for an empty
        # collection.
        self.assertEqual(collection.nodes, [])

        # Add nodes to collection.
        collection.add_node('exp_id_0')
        collection.add_node('exp_id_1')
        collection.add_node('exp_id_2')

        sorted_nodes = collection.nodes
        expected_explorations_ids = ['exp_id_0', 'exp_id_1', 'exp_id_2']
        observed_exploration_ids = [
            node.exploration_id for node in sorted_nodes
        ]

        self.assertEqual(expected_explorations_ids, observed_exploration_ids)

    def test_next_explorations_with_invalid_exploration_ids(self) -> None:
        collection = collection_domain.Collection.create_default_collection(
            'collection_id'
        )
        collection.add_node('exp_id_1')

        # There should be one suggested exploration to complete by default.
        self.assertEqual(collection.get_next_exploration_id([]), 'exp_id_1')

        # If an invalid exploration ID is passed to get_next_exploration_id(),
        # it should be ignored. This tests the situation where an exploration
        # is deleted from a collection after being completed by a user.
        self.assertEqual(
            collection.get_next_exploration_id(['fake_exp_id']), 'exp_id_1'
        )


class YamlCreationUnitTests(test_utils.GenericTestBase):
    """Test creation of collections from YAML files."""

    COLLECTION_ID = 'a_collection_id'
    EXPLORATION_ID = 'an_exploration_id'

    def test_yaml_import_and_export(self) -> None:
        """Test the from_yaml() and to_yaml() methods."""
        self.save_new_valid_exploration(
            self.EXPLORATION_ID, 'user@example.com', end_state_name='End'
        )

        collection = collection_domain.Collection.create_default_collection(
            self.COLLECTION_ID,
            title='A title',
            category='A category',
            objective='An objective',
        )
        collection.add_node(self.EXPLORATION_ID)
        self.assertEqual(len(collection.nodes), 1)

        collection.validate()

        yaml_content = collection.to_yaml()
        self.assertEqual(yaml_content, SAMPLE_YAML_CONTENT)

        collection2 = collection_domain.Collection.from_yaml(
            'collection2', yaml_content
        )
        self.assertEqual(len(collection2.nodes), 1)
        yaml_content_2 = collection2.to_yaml()
        self.assertEqual(yaml_content_2, yaml_content)

        # Should not be able to create a collection from no YAML content.
        with self.assertRaisesRegex(
            utils.InvalidInputException,
            'Please ensure that you are uploading a YAML text file, '
            'not a zip file. The YAML parser returned the following error: ',
        ):
            collection_domain.Collection.from_yaml('collection3', '')

    def test_from_yaml_with_no_schema_version_specified_raises_error(
        self,
    ) -> None:
        # Here we use MyPy ignore because the argument schema_version of
        # collection expects int value but here we are passing None which
        # causes MyPy to throw an error. Thus we add an ignore here.
        collection = collection_domain.Collection(
            self.COLLECTION_ID,
            'title',
            'category',
            'objective',
            'en',
            [],
            None,  # type: ignore[arg-type]
            [],
            0,
        )

        yaml_content = collection.to_yaml()

        with self.assertRaisesRegex(
            Exception, 'Invalid YAML file: no schema version specified.'
        ):
            collection_domain.Collection.from_yaml(
                self.COLLECTION_ID, yaml_content
            )

    def test_from_yaml_with_invalid_schema_version_raises_error(self) -> None:
        collection = collection_domain.Collection(
            self.COLLECTION_ID,
            'title',
            'category',
            'objective',
            'en',
            [],
            0,
            [],
            0,
        )

        yaml_content = collection.to_yaml()

        with self.assertRaisesRegex(
            Exception,
            'Sorry, we can only process v1 to .+ collection YAML files at '
            'present.',
        ):
            collection_domain.Collection.from_yaml(
                self.COLLECTION_ID, yaml_content
            )


class SchemaMigrationMethodsUnitTests(test_utils.GenericTestBase):
    """Tests the presence of appropriate schema migration methods in the
    Collection domain object class.
    """

    def test_correct_collection_contents_schema_conversion_methods_exist(
        self,
    ) -> None:
        """Test that the right collection_contents schema conversion methods
        exist.
        """
        current_collection_schema_version = (
            feconf.CURRENT_COLLECTION_SCHEMA_VERSION
        )
        for version_num in range(1, current_collection_schema_version):
            self.assertTrue(
                hasattr(
                    collection_domain.Collection,
                    '_convert_collection_contents_v%s_dict_to_v%s_dict'
                    % (version_num, version_num + 1),
                )
            )

        self.assertFalse(
            hasattr(
                collection_domain.Collection,
                '_convert_collection_contents_v%s_dict_to_v%s_dict'
                % (
                    current_collection_schema_version,
                    current_collection_schema_version + 1,
                ),
            )
        )

    def test_correct_collection_schema_conversion_methods_exist(self) -> None:
        """Test that the right collection schema conversion methods exist."""
        current_collection_schema_version = (
            feconf.CURRENT_COLLECTION_SCHEMA_VERSION
        )

        for version_num in range(1, current_collection_schema_version):
            self.assertTrue(
                hasattr(
                    collection_domain.Collection,
                    '_convert_v%s_dict_to_v%s_dict'
                    % (version_num, version_num + 1),
                )
            )

        self.assertFalse(
            hasattr(
                collection_domain.Collection,
                '_convert_v%s_dict_to_v%s_dict'
                % (
                    current_collection_schema_version,
                    current_collection_schema_version + 1,
                ),
            )
        )


class SchemaMigrationUnitTests(test_utils.GenericTestBase):
    """Test migration methods for yaml content."""

    YAML_CONTENT_V1 = """category: A category
nodes:
- acquired_skills:
  - Skill1
  - Skill2
  exploration_id: Exp1
  prerequisite_skills: []
- acquired_skills: []
  exploration_id: Exp2
  prerequisite_skills:
  - Skill1
objective: ''
schema_version: 1
title: A title
"""
    YAML_CONTENT_V2 = """category: A category
language_code: en
nodes:
- acquired_skills:
  - Skill1
  - Skill2
  exploration_id: Exp1
  prerequisite_skills: []
- acquired_skills: []
  exploration_id: Exp2
  prerequisite_skills:
  - Skill1
objective: ''
schema_version: 2
tags: []
title: A title
"""
    YAML_CONTENT_V3 = """category: A category
language_code: en
nodes:
- acquired_skills:
  - Skill1
  - Skill2
  exploration_id: Exp1
  prerequisite_skills: []
- acquired_skills: []
  exploration_id: Exp2
  prerequisite_skills:
  - Skill1
objective: ''
schema_version: 2
tags: []
title: A title
"""
    YAML_CONTENT_V4 = """category: A category
language_code: en
next_skill_id: 2
nodes:
- acquired_skill_ids:
  - skill0
  - skill1
  exploration_id: Exp1
  prerequisite_skill_ids: []
- acquired_skill_ids: []
  exploration_id: Exp2
  prerequisite_skill_ids:
  - skill0
objective: ''
schema_version: 4
skills:
  skill0:
    name: Skill1
    question_ids: []
  skill1:
    name: Skill2
    question_ids: []
tags: []
title: A title
"""
    YAML_CONTENT_V5 = """category: A category
language_code: en
next_skill_index: 2
nodes:
- acquired_skill_ids:
  - skill0
  - skill1
  exploration_id: Exp1
  prerequisite_skill_ids: []
- acquired_skill_ids: []
  exploration_id: Exp2
  prerequisite_skill_ids:
  - skill0
objective: ''
schema_version: 5
skills:
  skill0:
    name: Skill1
    question_ids: []
  skill1:
    name: Skill2
    question_ids: []
tags: []
title: A title
"""
    YAML_CONTENT_V6 = """category: A category
language_code: en
nodes:
- exploration_id: Exp1
- exploration_id: Exp2
objective: ''
schema_version: 6
tags: []
title: A title
"""

    _LATEST_YAML_CONTENT = YAML_CONTENT_V6

    def test_load_from_v1(self) -> None:
        """Test direct loading from a v1 yaml file."""
        self.save_new_valid_exploration(
            'Exp1', 'user@example.com', end_state_name='End'
        )
        collection = collection_domain.Collection.from_yaml(
            'cid', self.YAML_CONTENT_V1
        )
        self.assertEqual(collection.to_yaml(), self._LATEST_YAML_CONTENT)

    def test_load_from_v2(self) -> None:
        """Test direct loading from a v2 yaml file."""
        self.save_new_valid_exploration(
            'Exp1', 'user@example.com', end_state_name='End'
        )
        collection = collection_domain.Collection.from_yaml(
            'cid', self.YAML_CONTENT_V2
        )
        self.assertEqual(collection.to_yaml(), self._LATEST_YAML_CONTENT)

    def test_load_from_v3(self) -> None:
        """Test direct loading from a v3 yaml file."""
        self.save_new_valid_exploration(
            'Exp1', 'user@example.com', end_state_name='End'
        )
        collection = collection_domain.Collection.from_yaml(
            'cid', self.YAML_CONTENT_V3
        )
        self.assertEqual(collection.to_yaml(), self._LATEST_YAML_CONTENT)

    def test_load_from_v4(self) -> None:
        """Test direct loading from a v4 yaml file."""
        self.save_new_valid_exploration(
            'Exp1', 'user@example.com', end_state_name='End'
        )
        collection = collection_domain.Collection.from_yaml(
            'cid', self.YAML_CONTENT_V4
        )
        self.assertEqual(collection.to_yaml(), self._LATEST_YAML_CONTENT)

    def test_load_from_v5(self) -> None:
        """Test direct loading from a v5 yaml file."""
        self.save_new_valid_exploration(
            'Exp1', 'user@example.com', end_state_name='End'
        )
        collection = collection_domain.Collection.from_yaml(
            'cid', self.YAML_CONTENT_V5
        )
        self.assertEqual(collection.to_yaml(), self._LATEST_YAML_CONTENT)

    def test_load_from_v6(self) -> None:
        """Test direct loading from a v6 yaml file."""
        self.save_new_valid_exploration(
            'Exp1', 'user@example.com', end_state_name='End'
        )
        collection = collection_domain.Collection.from_yaml(
            'cid', self.YAML_CONTENT_V6
        )
        self.assertEqual(collection.to_yaml(), self._LATEST_YAML_CONTENT)


class CollectionSummaryTests(test_utils.GenericTestBase):
    def setUp(self) -> None:
        super().setUp()
        current_time = utils.get_current_utc_datetime()
        self.collection_summary_dict = {
            'category': 'category',
            'status': constants.ACTIVITY_STATUS_PRIVATE,
            'community_owned': True,
            'viewer_ids': ['viewer_id'],
            'version': 1,
            'editor_ids': ['editor_id'],
            'title': 'title',
            'collection_model_created_on': current_time,
            'tags': [],
            'collection_model_last_updated': current_time,
            'contributor_ids': ['contributor_id'],
            'language_code': 'en',
            'objective': 'objective',
            'contributors_summary': {},
            'id': 'col_id',
            'owner_ids': ['owner_id'],
        }

        self.collection_summary = collection_domain.CollectionSummary(
            'col_id',
            'title',
            'category',
            'objective',
            'en',
            [],
            constants.ACTIVITY_STATUS_PRIVATE,
            True,
            ['owner_id'],
            ['editor_id'],
            ['viewer_id'],
            ['contributor_id'],
            {},
            1,
            1,
            current_time,
            current_time,
        )

    def test_collection_summary_gets_created(self) -> None:
        self.assertEqual(
            self.collection_summary.to_dict(), self.collection_summary_dict
        )

    def test_validation_passes_with_valid_properties(self) -> None:
        self.collection_summary.validate()

    # TODO(#13059): Here we use MyPy ignore because after we fully type
    # the codebase we plan to get rid of the tests that intentionally
    # test wrong inputs that we can normally catch by typing.
    def test_title_validation(self) -> None:
        self.collection_summary.title = 0  # type: ignore[assignment]
        with self.assertRaisesRegex(
            collection_domain_errors.InvalidCollectionTitleError,
            'Expected the collection title to be a string',
        ):
            self.collection_summary.validate()

        self.collection_summary.title = 'Mosin_es_testing'
        self.collection_summary.validate()

        self.collection_summary.title = 'A' * 51
        with self.assertRaisesRegex(
            collection_domain_errors.InvalidCollectionTitleError,
            'The length of the collection title should be between 1 and 50 '
            'characters',
        ):
            self.collection_summary.validate()

    # TODO(#13059): Here we use MyPy ignore because after we fully type
    # the codebase we plan to get rid of the tests that intentionally
    # test wrong inputs that we can normally catch by typing.
    def test_category_validation(self) -> None:
        self.collection_summary.category = 0  # type: ignore[assignment]
        with self.assertRaisesRegex(
            collection_domain_errors.InvalidCollectionCategoryError,
            '0 must be a string',
        ):
            self.collection_summary.validate()

        self.collection_summary.category = 'category'
        self.collection_summary.validate()

    def test_validation_fails_with_unallowed_language_code(self) -> None:
        self.collection_summary.language_code = 'invalid'
        with self.assertRaisesRegex(
            collection_domain_errors.InvalidCollectionLanguageCodeError,
            'Invalid language code: invalid',
        ):
            self.collection_summary.validate()

    def test_validation_fails_with_empty_tag_in_tags(self) -> None:
        self.collection_summary.tags = ['', 'abc']
        with self.assertRaisesRegex(
            collection_domain_errors.InvalidCollectionTagError,
            'Tags should be non-empty',
        ):
            self.collection_summary.validate()

    def test_validation_fails_with_unallowed_characters_in_tag(self) -> None:
        self.collection_summary.tags = ['123', 'abc']
        with self.assertRaisesRegex(
            collection_domain_errors.InvalidCollectionTagError,
            (
                'Tags should only contain lowercase '
                'letters and spaces, received \'123\''
            ),
        ):
            self.collection_summary.validate()

    def test_validation_fails_with_whitespace_in_tag_start(self) -> None:
        self.collection_summary.tags = [' ab', 'abc']
        with self.assertRaisesRegex(
            collection_domain_errors.InvalidCollectionTagError,
            'Tags should not start or end with whitespace, received \' ab\'',
        ):
            self.collection_summary.validate()

    def test_validation_fails_with_whitespace_in_tag_end(self) -> None:
        self.collection_summary.tags = ['ab ', 'abc']
        with self.assertRaisesRegex(
            collection_domain_errors.InvalidCollectionTagError,
            'Tags should not start or end with whitespace, received \'ab \'',
        ):
            self.collection_summary.validate()

    def test_validation_fails_with_adjacent_whitespace_in_tag(self) -> None:
        self.collection_summary.tags = ['a   b', 'abc']
        with self.assertRaisesRegex(
            collection_domain_errors.InvalidCollectionTagError,
            (
                'Adjacent whitespace in tags should '
                'be collapsed, received \'a   b\''
            ),
        ):
            self.collection_summary.validate()

    def test_validation_fails_with_duplicate_tags(self) -> None:
        self.collection_summary.tags = ['abc', 'abc', 'ab']
        with self.assertRaisesRegex(
            collection_domain_errors.DuplicateCollectionTagError,
            'Expected tags to be unique, but found duplicates',
        ):
            self.collection_summary.validate()

    def test_validation_fails_with_invalid_category_name(self) -> None:
        self.collection_summary.category = 'a  b'
        with self.assertRaisesRegex(
            collection_domain_errors.InvalidCollectionCategoryError,
            'Adjacent whitespace in the collection category should be '
            'collapsed.',
        ):
            self.collection_summary.validate()

    # TODO(#13059): Here we use MyPy ignore because after we fully type
    # the codebase we plan to get rid of the tests that intentionally
    # test wrong inputs that we can normally catch by typing.
    def test_validation_fails_with_non_string_objective(self) -> None:
        self.collection_summary.objective = 0  # type: ignore[assignment]
        with self.assertRaisesRegex(
            collection_domain_errors.InvalidCollectionObjectiveError,
            'Expected objective to be a string, received 0',
        ):
            self.collection_summary.validate()

    # TODO(#13059): Here we use MyPy ignore because after we fully type
    # the codebase we plan to get rid of the tests that intentionally
    # test wrong inputs that we can normally catch by typing.
    def test_validation_fails_with_non_list_tags(self) -> None:
        self.collection_summary.tags = 'abc'  # type: ignore[assignment]
        with self.assertRaisesRegex(
            collection_domain_errors.InvalidCollectionTagError,
            'Expected \'tags\' to be a list, received abc',
        ):
            self.collection_summary.validate()

    # TODO(#13059): Here we use MyPy ignore because after we fully type
    # the codebase we plan to get rid of the tests that intentionally
    # test wrong inputs that we can normally catch by typing.
    def test_validation_fails_with_non_string_tag(self) -> None:
        self.collection_summary.tags = [2, 3]  # type: ignore[list-item]
        with self.assertRaisesRegex(
            collection_domain_errors.InvalidCollectionTagError,
            'Expected each tag in \'tags\' to be a string, received \'2\'',
        ):
            self.collection_summary.validate()

    def test_validation_fails_with_invalid_status(self) -> None:
        self.collection_summary.status = 'invalid'
        with self.assertRaisesRegex(
            collection_domain_errors.InvalidCollectionStatusError,
            'Expected status to be one of private or public, received invalid',
        ):
            self.collection_summary.validate()

    # TODO(#13059): Here we use MyPy ignore because after we fully type
    # the codebase we plan to get rid of the tests that intentionally
    # test wrong inputs that we can normally catch by typing.
    def test_validation_fails_with_non_bool_community_owned(self) -> None:
        self.collection_summary.community_owned = 1  # type: ignore[assignment]
        with self.assertRaisesRegex(
            collection_domain_errors.InvalidCollectionCommunityOwnedError,
            'Expected community_owned to be a bool, received 1',
        ):
            self.collection_summary.validate()

    # TODO(#13059): Here we use MyPy ignore because after we fully type
    # the codebase we plan to get rid of the tests that intentionally
    # test wrong inputs that we can normally catch by typing.
    def test_validation_fails_with_invalid_user_ids(self) -> None:
        self.collection_summary.owner_ids = ['owner_id', 1]  # type: ignore[list-item]
        with self.assertRaisesRegex(
            collection_domain_errors.InvalidCollectionUserIdsError,
            'Expected owner_ids to be a list of strings, received '
            '\\[\'owner_id\', 1\\]',
        ):
            self.collection_summary.validate()

    # TODO(#13059): Here we use MyPy ignore because after we fully type
    # the codebase we plan to get rid of the tests that intentionally
    # test wrong inputs that we can normally catch by typing.
    def test_validation_fails_with_non_list_editor_ids(self) -> None:
        self.collection_summary.editor_ids = 'editor_id'  # type: ignore[assignment]
        with self.assertRaisesRegex(
            collection_domain_errors.InvalidCollectionUserIdsError,
            'Expected editor_ids to be a list of strings, received editor_id',
        ):
            self.collection_summary.validate()

    def test_validation_fails_with_invalid_version(self) -> None:
        self.collection_summary.version = True
        with self.assertRaisesRegex(
            collection_domain_errors.InvalidCollectionVersionError,
            'Expected version to be an int greater than or equal to 1, '
            'received True',
        ):
            self.collection_summary.validate()

        self.collection_summary.version = 0
        with self.assertRaisesRegex(
            collection_domain_errors.InvalidCollectionVersionError,
            'Expected version to be an int greater than or equal to 1, '
            'received 0',
        ):
            self.collection_summary.validate()

    # TODO(#13059): Here we use MyPy ignore because after we fully type
    # the codebase we plan to get rid of the tests that intentionally
    # test wrong inputs that we can normally catch by typing.
    def test_validation_fails_with_invalid_node_count(self) -> None:
        self.collection_summary.node_count = -1
        with self.assertRaisesRegex(
            collection_domain_errors.InvalidCollectionNodeCountError,
            'Expected node_count to be a non-negative int, received -1',
        ):
            self.collection_summary.validate()

        self.collection_summary.node_count = '1'  # type: ignore[assignment]
        with self.assertRaisesRegex(
            collection_domain_errors.InvalidCollectionNodeCountError,
            'Expected node_count to be a non-negative int, received 1',
        ):
            self.collection_summary.validate()

    # TODO(#13059): Here we use MyPy ignore because after we fully type
    # the codebase we plan to get rid of the tests that intentionally
    # test wrong inputs that we can normally catch by typing.
    def test_validation_fails_with_invalid_timestamp_type(self) -> None:
        self.collection_summary.collection_model_created_on = 'not a datetime'  # type: ignore[assignment]
        with self.assertRaisesRegex(
            collection_domain_errors.InvalidCollectionTimestampError,
            'Expected collection_model_created_on to be a datetime, received '
            'not a datetime',
        ):
            self.collection_summary.validate()

    def test_validation_fails_when_created_on_is_after_last_updated(
        self,
    ) -> None:
        now = utils.get_current_utc_datetime()
        self.collection_summary.collection_model_created_on = now
        self.collection_summary.collection_model_last_updated = (
            now - datetime.timedelta(days=1)
        )
        with self.assertRaisesRegex(
            collection_domain_errors.InconsistentCollectionSummaryTimestampsError,
            'Expected collection_model_created_on',
        ):
            self.collection_summary.validate()

    def test_is_private(self) -> None:
        self.assertTrue(self.collection_summary.is_private())
        self.collection_summary = collection_domain.CollectionSummary(
            'col_id',
            'title',
            'category',
            'objective',
            'en',
            [],
            constants.ACTIVITY_STATUS_PUBLIC,
            True,
            ['owner_id'],
            ['editor_id'],
            ['viewer_id'],
            ['contributor_id'],
            {},
            1,
            1,
            utils.get_current_utc_datetime(),
            utils.get_current_utc_datetime(),
        )
        self.assertFalse(self.collection_summary.is_private())

    def test_is_editable_by(self) -> None:
        self.assertTrue(self.collection_summary.is_editable_by('editor_id'))
        self.assertTrue(self.collection_summary.is_editable_by('other_id'))
        self.collection_summary = collection_domain.CollectionSummary(
            'col_id',
            'title',
            'category',
            'objective',
            'en',
            [],
            constants.ACTIVITY_STATUS_PUBLIC,
            False,
            ['owner_id'],
            ['editor_id'],
            ['viewer_id'],
            ['contributor_id'],
            {},
            1,
            1,
            utils.get_current_utc_datetime(),
            utils.get_current_utc_datetime(),
        )
        self.assertFalse(self.collection_summary.is_editable_by('other_id'))

    def test_is_solely_owned_by_user_one_owner(self) -> None:
        self.assertTrue(
            self.collection_summary.is_solely_owned_by_user('owner_id')
        )
        self.assertFalse(
            self.collection_summary.is_solely_owned_by_user('other_id')
        )
        self.collection_summary = collection_domain.CollectionSummary(
            'col_id',
            'title',
            'category',
            'objective',
            'en',
            [],
            constants.ACTIVITY_STATUS_PUBLIC,
            True,
            ['other_id'],
            ['editor_id'],
            ['viewer_id'],
            ['contributor_id'],
            {},
            1,
            1,
            utils.get_current_utc_datetime(),
            utils.get_current_utc_datetime(),
        )
        self.assertFalse(
            self.collection_summary.is_solely_owned_by_user('owner_id')
        )
        self.assertTrue(
            self.collection_summary.is_solely_owned_by_user('other_id')
        )

    def test_is_solely_owned_by_user_multiple_owners(self) -> None:
        self.assertTrue(
            self.collection_summary.is_solely_owned_by_user('owner_id')
        )
        self.assertFalse(
            self.collection_summary.is_solely_owned_by_user('other_id')
        )
        self.collection_summary = collection_domain.CollectionSummary(
            'col_id',
            'title',
            'category',
            'objective',
            'en',
            [],
            constants.ACTIVITY_STATUS_PUBLIC,
            True,
            ['owner_id', 'other_id'],
            ['editor_id'],
            ['viewer_id'],
            ['contributor_id'],
            {},
            1,
            1,
            utils.get_current_utc_datetime(),
            utils.get_current_utc_datetime(),
        )
        self.assertFalse(
            self.collection_summary.is_solely_owned_by_user('owner_id')
        )
        self.assertFalse(
            self.collection_summary.is_solely_owned_by_user('other_id')
        )

    def test_is_solely_owned_by_user_other_users(self) -> None:
        self.assertFalse(
            self.collection_summary.is_solely_owned_by_user('editor_id')
        )
        self.assertFalse(
            self.collection_summary.is_solely_owned_by_user('viewer_id')
        )
        self.assertFalse(
            self.collection_summary.is_solely_owned_by_user('contributor_id')
        )

    def test_does_user_have_any_role(self) -> None:
        self.assertTrue(
            self.collection_summary.does_user_have_any_role('owner_id')
        )
        self.assertTrue(
            self.collection_summary.does_user_have_any_role('viewer_id')
        )
        self.assertFalse(
            self.collection_summary.does_user_have_any_role('other_id')
        )

    def test_add_new_contribution_for_user_adds_user_to_contributors(
        self,
    ) -> None:
        self.collection_summary.add_contribution_by_user('user_id')
        self.assertIn('user_id', self.collection_summary.contributors_summary)
        self.assertEqual(
            self.collection_summary.contributors_summary['user_id'], 1
        )
        self.assertIn('user_id', self.collection_summary.contributor_ids)

    def test_add_new_contribution_for_user_increases_score_in_contributors(
        self,
    ) -> None:
        self.collection_summary.add_contribution_by_user('user_id')
        self.collection_summary.add_contribution_by_user('user_id')
        self.assertIn('user_id', self.collection_summary.contributors_summary)
        self.assertEqual(
            self.collection_summary.contributors_summary['user_id'], 2
        )

    def test_add_new_contribution_for_user_does_not_add_system_user(
        self,
    ) -> None:
        self.collection_summary.add_contribution_by_user(
            feconf.SYSTEM_COMMITTER_ID
        )
        self.assertNotIn(
            feconf.SYSTEM_COMMITTER_ID,
            self.collection_summary.contributors_summary,
        )
        self.assertNotIn(
            feconf.SYSTEM_COMMITTER_ID, self.collection_summary.contributor_ids
        )


class CollectionSnapshotMetadataTests(test_utils.GenericTestBase):
    """Tests for CollectionSnapshotMetadata domain object."""

    def setUp(self) -> None:
        super().setUp()
        self.created_on = utils.get_current_utc_datetime()
        self.last_updated = self.created_on + datetime.timedelta(hours=1)
        self.valid_user_id = 'uid_%s' % ('a' * 32)
        self.valid_commit_cmds: List[
            Dict[str, change_domain.AcceptableChangeDictTypes]
        ] = [
            {
                'cmd': 'create_new',
                'title': 'A title',
                'category': 'A category',
            }
        ]
        self.snapshot_metadata_dict: collection_domain.CollectionSnapshotMetadataDict = {
            'collection_id': 'col123',
            'version': 1,
            'committer_id': self.valid_user_id,
            'commit_type': feconf.COMMIT_TYPE_CREATE,
            'commit_message': 'Commit message',
            'commit_cmds': self.valid_commit_cmds,
            'commit_cmds_user_ids': [self.valid_user_id],
            'content_user_ids': [self.valid_user_id],
            'created_on': self.created_on,
            'last_updated': self.last_updated,
            'deleted': False,
        }
        self.snapshot_metadata = collection_domain.CollectionSnapshotMetadata(
            'col123',
            1,
            self.valid_user_id,
            feconf.COMMIT_TYPE_CREATE,
            'Commit message',
            self.valid_commit_cmds,
            [self.valid_user_id],
            [self.valid_user_id],
            self.created_on,
            self.last_updated,
            False,
        )

    def test_to_dict_and_from_dict(self) -> None:
        self.assertEqual(
            self.snapshot_metadata.to_dict(), self.snapshot_metadata_dict
        )
        reconstituted_metadata = (
            collection_domain.CollectionSnapshotMetadata.from_dict(
                self.snapshot_metadata_dict
            )
        )
        self.assertEqual(
            reconstituted_metadata.to_dict(), self.snapshot_metadata_dict
        )

    def test_validation_passes_with_valid_properties(self) -> None:
        self.snapshot_metadata.validate()

    # TODO(#13059): Here we use MyPy ignore because after we fully type
    # the codebase we plan to get rid of the tests that intentionally
    # test wrong inputs that we can normally catch by typing.
    def test_collection_id_validation(self) -> None:
        self.snapshot_metadata.collection_id = 123  # type: ignore[assignment]
        with self.assertRaisesRegex(
            utils.ValidationError,
            'Expected collection_id to be a string, received 123',
        ):
            self.snapshot_metadata.validate()

        self.snapshot_metadata.collection_id = ''
        with self.assertRaisesRegex(
            utils.ValidationError,
            'Expected collection_id to be a nonempty alphanumeric string, '
            'received ',
        ):
            self.snapshot_metadata.validate()

        self.snapshot_metadata.collection_id = 'col-id!'
        with self.assertRaisesRegex(
            utils.ValidationError,
            'Expected collection_id to be a nonempty alphanumeric string, '
            'received col-id!',
        ):
            self.snapshot_metadata.validate()

    # TODO(#13059): Here we use MyPy ignore because after we fully type
    # the codebase we plan to get rid of the tests that intentionally
    # test wrong inputs that we can normally catch by typing.
    def test_version_validation(self) -> None:
        self.snapshot_metadata.version = '1'  # type: ignore[assignment]
        with self.assertRaisesRegex(
            utils.ValidationError,
            'Expected version to be an int, received 1',
        ):
            self.snapshot_metadata.validate()

        self.snapshot_metadata.version = True
        with self.assertRaisesRegex(
            utils.ValidationError,
            'Expected version to be an int, received True',
        ):
            self.snapshot_metadata.validate()

        self.snapshot_metadata.version = False
        with self.assertRaisesRegex(
            utils.ValidationError,
            'Expected version to be an int, received False',
        ):
            self.snapshot_metadata.validate()

        self.snapshot_metadata.version = 0
        with self.assertRaisesRegex(
            utils.ValidationError,
            'Expected version to be greater than 0, received 0',
        ):
            self.snapshot_metadata.validate()

        self.snapshot_metadata.version = -1
        with self.assertRaisesRegex(
            utils.ValidationError,
            'Expected version to be greater than 0, received -1',
        ):
            self.snapshot_metadata.validate()

    # TODO(#13059): Here we use MyPy ignore because after we fully type
    # the codebase we plan to get rid of the tests that intentionally
    # test wrong inputs that we can normally catch by typing.
    def test_committer_id_validation(self) -> None:
        self.snapshot_metadata.committer_id = 123  # type: ignore[assignment]
        with self.assertRaisesRegex(
            utils.ValidationError,
            'Expected committer_id to be a string, received 123',
        ):
            self.snapshot_metadata.validate()

        self.snapshot_metadata.committer_id = 'invalid_committer_id'
        with self.assertRaisesRegex(
            utils.ValidationError,
            'Expected committer_id to be a valid user ID, received '
            'invalid_committer_id',
        ):
            self.snapshot_metadata.validate()

        # System committer ID should be valid.
        self.snapshot_metadata.committer_id = feconf.SYSTEM_COMMITTER_ID
        self.snapshot_metadata.validate()

        # Pseudonymous ID should be valid.
        self.snapshot_metadata.committer_id = 'pid_%s' % ('a' * 32)
        self.snapshot_metadata.validate()

    # TODO(#13059): Here we use MyPy ignore because after we fully type
    # the codebase we plan to get rid of the tests that intentionally
    # test wrong inputs that we can normally catch by typing.
    def test_commit_type_validation(self) -> None:
        self.snapshot_metadata.commit_type = 123  # type: ignore[assignment]
        with self.assertRaisesRegex(
            utils.ValidationError,
            'Expected commit_type to be a string, received 123',
        ):
            self.snapshot_metadata.validate()

        self.snapshot_metadata.commit_type = 'invalid_type'
        with self.assertRaisesRegex(
            utils.ValidationError,
            'Invalid commit_type: invalid_type. Must be one of',
        ):
            self.snapshot_metadata.validate()

        for commit_type in (
            collection_domain.CollectionSnapshotMetadata.SUPPORTED_COMMIT_TYPES
        ):
            self.snapshot_metadata.commit_type = commit_type
            self.snapshot_metadata.validate()

    # TODO(#13059): Here we use MyPy ignore because after we fully type
    # the codebase we plan to get rid of the tests that intentionally
    # test wrong inputs that we can normally catch by typing.
    def test_commit_message_validation(self) -> None:
        self.snapshot_metadata.commit_message = 123  # type: ignore[assignment]
        with self.assertRaisesRegex(
            utils.ValidationError,
            'Expected commit_message to be a string or None, received 123',
        ):
            self.snapshot_metadata.validate()

        self.snapshot_metadata.commit_message = ''
        self.snapshot_metadata.validate()

        self.snapshot_metadata.commit_message = None
        self.snapshot_metadata.validate()

    def test_commit_cmds_validation(self) -> None:
        # TODO(#13059): Here we use MyPy ignore because after we fully type
        # the codebase we plan to get rid of the tests that intentionally
        # test wrong inputs that we can normally catch by typing.
        self.snapshot_metadata.commit_cmds = 'not_a_list'  # type: ignore[assignment]
        with self.assertRaisesRegex(
            utils.ValidationError,
            'Expected commit_cmds to be a list, received not_a_list',
        ):
            self.snapshot_metadata.validate()

        # TODO(#13059): Here we use MyPy ignore because after we fully type
        # the codebase we plan to get rid of the tests that intentionally
        # test wrong inputs that we can normally catch by typing.
        self.snapshot_metadata.commit_cmds = ['not_a_dict']  # type: ignore[list-item]
        with self.assertRaisesRegex(
            utils.ValidationError,
            'Expected commit_cmd to be a dict, received not_a_dict',
        ):
            self.snapshot_metadata.validate()

        self.snapshot_metadata.commit_cmds = [{'cmd': 'invalid_cmd'}]
        with self.assertRaisesRegex(
            utils.ValidationError,
            'Commit command .* is not valid: .*Command invalid_cmd is not '
            'allowed',
        ):
            self.snapshot_metadata.validate()

        self.snapshot_metadata.commit_cmds = []
        self.snapshot_metadata.validate()

    def test_commit_cmds_user_ids_validation(self) -> None:
        # TODO(#13059): Here we use MyPy ignore because after we fully type
        # the codebase we plan to get rid of the tests that intentionally
        # test wrong inputs that we can normally catch by typing.
        self.snapshot_metadata.commit_cmds_user_ids = 'not_a_list'  # type: ignore[assignment]
        with self.assertRaisesRegex(
            utils.ValidationError,
            'Expected commit_cmds_user_ids to be a list, received not_a_list',
        ):
            self.snapshot_metadata.validate()

        # TODO(#13059): Here we use MyPy ignore because after we fully type
        # the codebase we plan to get rid of the tests that intentionally
        # test wrong inputs that we can normally catch by typing.
        self.snapshot_metadata.commit_cmds_user_ids = [123]  # type: ignore[list-item]
        with self.assertRaisesRegex(
            utils.ValidationError,
            'Expected commit_cmds_user_ids to contain valid user IDs, '
            'received 123',
        ):
            self.snapshot_metadata.validate()

        self.snapshot_metadata.commit_cmds_user_ids = ['invalid_user_id']
        with self.assertRaisesRegex(
            utils.ValidationError,
            'Expected commit_cmds_user_ids to contain valid user IDs, '
            'received invalid_user_id',
        ):
            self.snapshot_metadata.validate()

        self.snapshot_metadata.commit_cmds_user_ids = []
        self.snapshot_metadata.validate()

    def test_content_user_ids_validation(self) -> None:
        # TODO(#13059): Here we use MyPy ignore because after we fully type
        # the codebase we plan to get rid of the tests that intentionally
        # test wrong inputs that we can normally catch by typing.
        self.snapshot_metadata.content_user_ids = 'not_a_list'  # type: ignore[assignment]
        with self.assertRaisesRegex(
            utils.ValidationError,
            'Expected content_user_ids to be a list, received not_a_list',
        ):
            self.snapshot_metadata.validate()

        # TODO(#13059): Here we use MyPy ignore because after we fully type
        # the codebase we plan to get rid of the tests that intentionally
        # test wrong inputs that we can normally catch by typing.
        self.snapshot_metadata.content_user_ids = [123]  # type: ignore[list-item]
        with self.assertRaisesRegex(
            utils.ValidationError,
            'Expected content_user_ids to contain valid user IDs, received 123',
        ):
            self.snapshot_metadata.validate()

        self.snapshot_metadata.content_user_ids = ['invalid_user_id']
        with self.assertRaisesRegex(
            utils.ValidationError,
            'Expected content_user_ids to contain valid user IDs, '
            'received invalid_user_id',
        ):
            self.snapshot_metadata.validate()

        self.snapshot_metadata.content_user_ids = []
        self.snapshot_metadata.validate()

    # TODO(#13059): Here we use MyPy ignore because after we fully type
    # the codebase we plan to get rid of the tests that intentionally
    # test wrong inputs that we can normally catch by typing.
    def test_created_on_validation(self) -> None:
        self.snapshot_metadata.created_on = 'not_a_datetime'  # type: ignore[assignment]
        with self.assertRaisesRegex(
            utils.ValidationError,
            'Expected created_on to be a datetime.datetime, received '
            'not_a_datetime',
        ):
            self.snapshot_metadata.validate()

    # TODO(#13059): Here we use MyPy ignore because after we fully type
    # the codebase we plan to get rid of the tests that intentionally
    # test wrong inputs that we can normally catch by typing.
    def test_last_updated_validation(self) -> None:
        self.snapshot_metadata.last_updated = 'not_a_datetime'  # type: ignore[assignment]
        with self.assertRaisesRegex(
            utils.ValidationError,
            'Expected last_updated to be a datetime.datetime, received '
            'not_a_datetime',
        ):
            self.snapshot_metadata.validate()

        self.snapshot_metadata.last_updated = (
            self.created_on - datetime.timedelta(seconds=1)
        )
        with self.assertRaisesRegex(
            utils.ValidationError,
            'Expected last_updated .* to be greater than or equal to '
            'created_on',
        ):
            self.snapshot_metadata.validate()

        self.snapshot_metadata.last_updated = self.created_on
        self.snapshot_metadata.validate()

    def test_deleted_validation(self) -> None:
        # TODO(#13059): Here we use MyPy ignore because after we fully type
        # the codebase we plan to get rid of the tests that intentionally
        # test wrong inputs that we can normally catch by typing.
        self.snapshot_metadata.deleted = 'not_a_bool'  # type: ignore[assignment]
        with self.assertRaisesRegex(
            utils.ValidationError,
            'Expected deleted to be a bool, received not_a_bool',
        ):
            self.snapshot_metadata.validate()

        # TODO(#13059): Here we use MyPy ignore because after we fully type
        # the codebase we plan to get rid of the tests that intentionally
        # test wrong inputs that we can normally catch by typing.
        self.snapshot_metadata.deleted = 1  # type: ignore[assignment]
        with self.assertRaisesRegex(
            utils.ValidationError,
            'Expected deleted to be a bool, received 1',
        ):
            self.snapshot_metadata.validate()

        self.snapshot_metadata.deleted = True
        self.snapshot_metadata.validate()
