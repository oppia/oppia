# coding: utf-8
#
# Copyright 2018 The Oppia Authors. All Rights Reserved.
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

"""Controllers for suggestions."""

from __future__ import annotations

import base64

from core import feature_flag_list, feconf
from core.constants import constants
from core.controllers import acl_decorators, base, domain_objects_validator
from core.domain import (
    change_domain,
    exp_fetchers,
    feature_flag_services,
    fs_services,
    html_cleaner,
    image_validation_services,
    opportunity_domain,
    opportunity_services,
    skill_domain,
    skill_fetchers,
    state_domain,
    suggestion_registry,
    suggestion_services,
    topic_fetchers,
    translation_domain,
    user_services,
)

from typing import (
    Dict,
    List,
    Mapping,
    Optional,
    Sequence,
    Set,
    Tuple,
    TypedDict,
    TypeVar,
    Union,
    cast,
)

# Note: These private type variables are only defined to implement
# the Generic typing structure of SuggestionsProviderHandler, because
# SuggestionsProviderHandler is a super-class of some other handlers.
# So, to transfer the generic typing pattern of self.normalized_* to those
# sub-handlers as well, we used generics here. So, do not make these
# private type variables public in the future.
_SuggestionsProviderHandlerNormalizedRequestDictType = TypeVar(
    '_SuggestionsProviderHandlerNormalizedRequestDictType'
)
_SuggestionsProviderHandlerNormalizedPayloadDictType = TypeVar(
    '_SuggestionsProviderHandlerNormalizedPayloadDictType'
)


class FrontendSkillOpportunityDict(opportunity_domain.SkillOpportunityDict):
    """A dictionary representing SkillOpportunity domain object for frontend."""

    skill_rubrics: List[skill_domain.RubricDict]


class FrontendBaseSuggestionDict(TypedDict):
    """Dictionary representing the frontend BaseSuggestion object
    with additional 'entity_content_html' key.
    """

    suggestion_id: str
    suggestion_type: str
    target_type: str
    target_id: str
    target_version_at_submission: int
    status: str
    author_name: str
    final_reviewer_id: Optional[str]
    change_cmd: Dict[str, change_domain.AcceptableChangeDictTypes]
    score_category: str
    language_code: str
    last_updated: float
    edited_by_reviewer: bool
    entity_content_html: Optional[Union[str, List[str]]]


SuggestionsProviderHandlerUrlPathArgsSchemaDictType = Dict[
    str, Dict[str, Union[Dict[str, str], List[str]]]
]

SuggestionsProviderHandlerArgsSchemaDictType = Dict[
    str,
    Dict[
        str,
        Dict[
            str,
            Union[
                Optional[
                    Dict[str, Union[str, List[Dict[str, Union[str, int]]]]]
                ],
                List[str],
            ],
        ],
    ],
]


SCHEMA_FOR_SUBTITLED_HTML_DICT = {
    'type': 'dict',
    'properties': [
        {'name': 'content_id', 'schema': {'type': 'basestring'}},
        {'name': 'html', 'schema': {'type': 'basestring'}},
    ],
}

SCHEMA_FOR_TARGET_ID = {
    'type': 'basestring',
    'validators': [
        {'id': 'is_regex_matched', 'regex_pattern': constants.ENTITY_ID_REGEX}
    ],
}


class SuggestionHandlerNormalizedPayloadDict(TypedDict):
    """Dict representation of SuggestionHandler's
    normalized_payload dictionary.
    """

    suggestion_type: str
    target_type: str
    target_id: str
    target_version_at_submission: int
    change_cmd: Mapping[str, change_domain.AcceptableChangeDictTypes]
    description: str
    files: Optional[Dict[str, str]]


class SuggestionHandler(
    base.BaseHandler[SuggestionHandlerNormalizedPayloadDict, Dict[str, str]]
):
    """ "Handles operations relating to suggestions."""

    URL_PATH_ARGS_SCHEMAS: Dict[str, str] = {}
    HANDLER_ARGS_SCHEMAS = {
        'POST': {
            'suggestion_type': {
                'schema': {
                    'type': 'basestring',
                    'choices': feconf.SUGGESTION_TYPE_CHOICES,
                }
            },
            'target_type': {
                'schema': {
                    'type': 'basestring',
                    'choices': feconf.SUGGESTION_TARGET_TYPE_CHOICES,
                }
            },
            'target_id': {'schema': {'type': 'basestring'}},
            'target_version_at_submission': {
                'schema': {
                    'type': 'int',
                    'validators': [{'id': 'is_at_least', 'min_value': 1}],
                }
            },
            'change_cmd': {
                'schema': {
                    'type': 'object_dict',
                    'validation_method': (
                        domain_objects_validator.validate_suggestion_change
                    ),
                }
            },
            'description': {'schema': {'type': 'basestring'}},
            'files': {
                'schema': {
                    'type': 'object_dict',
                    'validation_method': (
                        domain_objects_validator.validate_suggestion_images
                    ),
                },
                'default_value': None,
            },
        }
    }

    @acl_decorators.can_suggest_changes
    def post(self) -> None:
        """Handles POST requests.

        Raises:
            InvalidInputException. The suggestion type is 'edit_state_content',
                as content suggestion submissions are no longer supported.
        """
        assert self.user_id is not None
        assert self.normalized_payload is not None
        suggestion_type = self.normalized_payload['suggestion_type']
        if suggestion_type == feconf.SUGGESTION_TYPE_EDIT_STATE_CONTENT:
            raise self.InvalidInputException(
                'Content suggestion submissions are no longer supported.'
            )

        suggestion = suggestion_services.create_suggestion(
            suggestion_type,
            self.normalized_payload['target_type'],
            self.normalized_payload['target_id'],
            self.normalized_payload['target_version_at_submission'],
            self.user_id,
            self.normalized_payload['change_cmd'],
            self.normalized_payload['description'],
        )

        if suggestion.suggestion_type == (
            feconf.SUGGESTION_TYPE_TRANSLATE_CONTENT
        ):
            (
                suggestion_services
            ).update_translation_contribution_stats_at_submission(suggestion)

        if suggestion.suggestion_type == (feconf.SUGGESTION_TYPE_ADD_QUESTION):
            (
                suggestion_services
            ).update_question_contribution_stats_at_submission(suggestion)

        suggestion_change = suggestion.change_cmd
        if suggestion_change.cmd == 'add_written_translation' and (
            translation_domain.TranslatableContentFormat.is_data_format_list(
                suggestion_change.data_format
            )
        ):
            self.render_json(self.values)
            return

        # Images for question suggestions are already stored in the server
        # before actually the question is submitted. Therefore no need of
        # uploading images when the suggestion type is 'add_question'. But this
        # is not good, since when the user cancels a question suggestion after
        # adding an image, there is no method to remove the uploaded image.
        # See more - https://github.com/oppia/oppia/issues/14298
        if suggestion_type != feconf.SUGGESTION_TYPE_ADD_QUESTION:
            assert isinstance(
                suggestion, suggestion_registry.SuggestionTranslateContent
            )
            self._copy_images_from_target_content_to_translation(suggestion)

            files = self.normalized_payload.get('files')
            new_image_filenames = (
                suggestion.get_new_image_filenames_added_in_suggestion()
            )
            if new_image_filenames and files is not None:
                new_image_files = {
                    filename: image_blob
                    for filename, image_blob in files.items()
                    if filename in new_image_filenames
                }
                self._save_new_images_added_in_translation(
                    new_image_files, suggestion
                )

        self.render_json(self.values)

    def _save_new_images_added_in_translation(
        self,
        new_files: Dict[str, str],
        suggestion: suggestion_registry.SuggestionTranslateContent,
    ) -> None:
        """Saves new images introduced in translation suggestion to storage.

        Args:
            new_files: dict. A mapping from each new image's filename to its
                corresponding image blob.
            suggestion: SuggestionTranslateContent. The translation suggestion
                for which images are being uploaded.
        """
        for filename, image in new_files.items():
            decoded_image = base64.decodebytes(image.encode('utf-8'))
            file_format = image_validation_services.validate_image_and_filename(
                decoded_image, filename
            )
            image_is_compressible = (
                file_format in feconf.COMPRESSIBLE_IMAGE_FORMATS
            )
            fs_services.save_original_and_compressed_versions_of_image(
                filename,
                suggestion.image_context,
                suggestion.target_id,
                decoded_image,
                'image',
                image_is_compressible,
            )

    def _copy_images_from_target_content_to_translation(
        self, suggestion: suggestion_registry.SuggestionTranslateContent
    ) -> None:
        """Creates copies of images from the suggestion's target content
        for the translation suggestion to use.

        Args:
            suggestion: SuggestionTranslateContent. The translation suggestion
                to copy its target content's images to.

        Raises:
            Exception. An image in the target entity's content is not a
                saved asset belonging to the target entity.
        """
        target_image_filenames = (
            html_cleaner.get_image_filenames_from_html_strings(
                suggestion.get_target_entity_html_strings()
            )
        )
        try:
            fs_services.copy_images(
                suggestion.target_type,
                suggestion.target_id,
                suggestion.image_context,
                suggestion.target_id,
                target_image_filenames,
            )
        except ValueError as error:
            _, source_asset_path, *_ = error.args
            filename_start_index = source_asset_path.rfind('/') + 1
            source_asset_filename = source_asset_path[filename_start_index:]
            source_asset_directory = source_asset_path[:filename_start_index]
            raise Exception(
                'An image in the submitted translation\'s original content '
                'named "%s" cannot be found. Please save it to the '
                % (source_asset_filename)
                + 'backend file system at /%s ' % (source_asset_directory)
                + 'before submitting this translation again.'
            ) from error


class SuggestionToExplorationActionHandlerNormalizedPayloadDict(TypedDict):
    """Dict representation of SuggestionToExplorationActionHandler's
    normalized_payload dictionary.
    """

    action: str
    commit_message: Optional[str]
    review_message: str


class SuggestionToExplorationActionHandler(
    base.BaseHandler[
        SuggestionToExplorationActionHandlerNormalizedPayloadDict,
        Dict[str, str],
    ]
):
    """Handles actions performed on suggestions to explorations."""

    GET_HANDLER_ERROR_RETURN_TYPE = feconf.HANDLER_TYPE_JSON
    URL_PATH_ARGS_SCHEMAS = {
        'target_id': {'schema': SCHEMA_FOR_TARGET_ID},
        'suggestion_id': {'schema': {'type': 'basestring'}},
    }
    HANDLER_ARGS_SCHEMAS = {
        'PUT': {
            'action': {
                'schema': {
                    'type': 'basestring',
                    'choices': [
                        constants.ACTION_ACCEPT_SUGGESTION,
                        constants.ACTION_REJECT_SUGGESTION,
                    ],
                }
            },
            'commit_message': {
                'schema': {
                    'type': 'basestring',
                    'validators': [
                        {
                            'id': 'has_length_at_most',
                            'max_value': constants.MAX_COMMIT_MESSAGE_LENGTH,
                        }
                    ],
                },
                'default_value': None,
            },
            'review_message': {
                'schema': {
                    'type': 'basestring',
                    'validators': [
                        {
                            'id': 'has_length_at_most',
                            'max_value': constants.MAX_REVIEW_MESSAGE_LENGTH,
                        }
                    ],
                }
            },
        }
    }

    @acl_decorators.get_decorator_for_accepting_suggestion(
        acl_decorators.can_edit_exploration
    )
    def put(self, target_id: str, suggestion_id: str) -> None:
        """Handles PUT requests.

        Args:
            target_id: str. The ID of the suggestion target.
            suggestion_id: str. The ID of the suggestion.

        Raises:
            Exception. The 'commit_message' must be provided when the
                action is 'accept suggestion'.
        """
        assert self.user_id is not None
        assert self.normalized_payload is not None
        if suggestion_id.split('.')[0] != feconf.ENTITY_TYPE_EXPLORATION:
            raise self.InvalidInputException(
                'This handler allows actions only'
                ' on suggestions to explorations.'
            )

        if suggestion_id.split('.')[1] != target_id:
            raise self.InvalidInputException(
                'The exploration id provided does not match the exploration id '
                'present as part of the suggestion_id'
            )

        action = self.normalized_payload['action']
        suggestion = suggestion_services.get_suggestion_by_id(suggestion_id)

        if suggestion.author_id == self.user_id:
            raise self.UnauthorizedUserException(
                'You cannot accept/reject your own suggestion.'
            )

        if action == constants.ACTION_ACCEPT_SUGGESTION:
            commit_message = self.normalized_payload.get('commit_message')
            if commit_message is None:
                raise Exception(
                    'The \'commit_message\' must be provided when the '
                    'action is \'accept suggestion\'.'
                )
            suggestion_services.accept_suggestion(
                suggestion_id,
                self.user_id,
                commit_message,
                self.normalized_payload['review_message'],
            )
        else:
            assert action == constants.ACTION_REJECT_SUGGESTION
            suggestion_services.reject_suggestion(
                suggestion_id,
                self.user_id,
                self.normalized_payload['review_message'],
            )

        suggestion = suggestion_services.get_suggestion_by_id(suggestion_id)
        if suggestion.suggestion_type == (
            feconf.SUGGESTION_TYPE_TRANSLATE_CONTENT
        ):
            suggestion_services.update_translation_review_stats(suggestion)

        self.render_json(self.values)


class ResubmitSuggestionHandlerNormalizedPayloadDict(TypedDict):
    """Dict representation of ResubmitSuggestionHandler's
    normalized_payload dictionary.
    """

    action: str
    change_cmd: Dict[str, Union[str, state_domain.SubtitledHtmlDict]]
    summary_message: str


class ResubmitSuggestionHandler(
    base.BaseHandler[
        ResubmitSuggestionHandlerNormalizedPayloadDict, Dict[str, str]
    ]
):
    """Handler to reopen a rejected suggestion."""

    GET_HANDLER_ERROR_RETURN_TYPE = feconf.HANDLER_TYPE_JSON
    URL_PATH_ARGS_SCHEMAS = {
        'suggestion_id': {'schema': {'type': 'basestring'}}
    }
    HANDLER_ARGS_SCHEMAS = {
        'PUT': {
            'action': {
                'schema': {'type': 'basestring', 'choices': ['resubmit']}
            },
            'change_cmd': {
                'schema': {
                    'type': 'dict',
                    'properties': [
                        {'name': 'cmd', 'schema': {'type': 'basestring'}},
                        {
                            'name': 'property_name',
                            'schema': {'type': 'basestring'},
                        },
                        {
                            'name': 'state_name',
                            'schema': {
                                'type': 'basestring',
                                'validators': [
                                    {
                                        'id': 'has_length_at_most',
                                        'max_value': constants.MAX_STATE_NAME_LENGTH,
                                    }
                                ],
                            },
                        },
                        {
                            'name': 'new_value',
                            'schema': SCHEMA_FOR_SUBTITLED_HTML_DICT,
                        },
                        {
                            'name': 'old_value',
                            'schema': SCHEMA_FOR_SUBTITLED_HTML_DICT,
                        },
                    ],
                }
            },
            'summary_message': {'schema': {'type': 'basestring'}},
        }
    }

    @acl_decorators.can_resubmit_suggestion
    def put(self, suggestion_id: str) -> None:
        """Handles PUT requests.

        Args:
            suggestion_id: str. The ID of the suggestion.
        """
        assert self.user_id is not None
        assert self.normalized_payload is not None
        suggestion = suggestion_services.get_suggestion_by_id(suggestion_id)
        new_change = self.normalized_payload['change_cmd']
        change_cls = type(suggestion.change_cmd)
        change_object = change_cls(new_change)
        summary_message = self.normalized_payload['summary_message']
        suggestion_services.resubmit_rejected_suggestion(
            suggestion_id, summary_message, self.user_id, change_object
        )
        self.render_json(self.values)


class SuggestionToSkillActionHandlerNormalizedPayloadDict(TypedDict):
    """Dict representation of SuggestionToSkillActionHandler's
    normalized_payload dictionary.
    """

    action: str
    review_message: str
    skill_difficulty: Optional[str]


class SuggestionToSkillActionHandler(
    base.BaseHandler[
        SuggestionToSkillActionHandlerNormalizedPayloadDict, Dict[str, str]
    ]
):
    """Handles actions performed on suggestions to skills."""

    GET_HANDLER_ERROR_RETURN_TYPE = feconf.HANDLER_TYPE_JSON
    URL_PATH_ARGS_SCHEMAS = {
        'target_id': {'schema': SCHEMA_FOR_TARGET_ID},
        'suggestion_id': {'schema': {'type': 'basestring'}},
    }
    HANDLER_ARGS_SCHEMAS = {
        'PUT': {
            'action': {
                'schema': {
                    'type': 'basestring',
                    'choices': [
                        constants.ACTION_ACCEPT_SUGGESTION,
                        constants.ACTION_REJECT_SUGGESTION,
                    ],
                }
            },
            'review_message': {
                'schema': {
                    'type': 'basestring',
                    'validators': [
                        {
                            'id': 'has_length_at_most',
                            'max_value': constants.MAX_REVIEW_MESSAGE_LENGTH,
                        }
                    ],
                }
            },
            'skill_difficulty': {
                'schema': {
                    'type': 'float',
                    'validators': [
                        {'id': 'is_at_least', 'min_value': 0},
                        {'id': 'is_at_most', 'max_value': 1},
                    ],
                },
                'default_value': None,
            },
        }
    }

    @acl_decorators.get_decorator_for_accepting_suggestion(
        acl_decorators.can_edit_skill
    )
    def put(self, target_id: str, suggestion_id: str) -> None:
        """Handles PUT requests.

        Args:
            target_id: str. The ID of the suggestion target.
            suggestion_id: str. The ID of the suggestion.

        Raises:
            InvalidInputException. The suggestion is not for skills
                or the provided skill ID is invalid.
        """
        assert self.user_id is not None
        assert self.normalized_payload is not None
        if suggestion_id.split('.')[0] != feconf.ENTITY_TYPE_SKILL:
            raise self.InvalidInputException(
                'This handler allows actions only on suggestions to skills.'
            )

        if suggestion_id.split('.')[1] != target_id:
            raise self.InvalidInputException(
                'The skill id provided does not match the skill id present as '
                'part of the suggestion_id'
            )

        action = self.normalized_payload['action']

        if action == constants.ACTION_ACCEPT_SUGGESTION:
            # Question suggestions do not use commit messages.
            suggestion_services.accept_suggestion(
                suggestion_id,
                self.user_id,
                'UNUSED_COMMIT_MESSAGE',
                self.normalized_payload['review_message'],
            )

            suggestion = suggestion_services.get_suggestion_by_id(suggestion_id)
            # Only question suggestions copy images at this point, because they
            # are stored under the question suggestion image context. Images in
            # a translation suggestion are copied at submission time instead,
            # by _copy_images_from_target_content_to_translation, which handles
            # every target type. This mirrors the exploration action handler,
            # which does not copy images on accept either.
            if (
                suggestion.suggestion_type
                == feconf.SUGGESTION_TYPE_ADD_QUESTION
            ):
                target_entity_html_list = (
                    suggestion.get_target_entity_html_strings()
                )
                target_image_filenames = (
                    html_cleaner.get_image_filenames_from_html_strings(
                        target_entity_html_list
                    )
                )

                fs_services.copy_images(
                    suggestion.target_type,
                    suggestion.target_id,
                    feconf.IMAGE_CONTEXT_QUESTION_SUGGESTIONS,
                    suggestion.target_id,
                    target_image_filenames,
                )
        else:
            assert action == constants.ACTION_REJECT_SUGGESTION
            suggestion_services.reject_suggestion(
                suggestion_id,
                self.user_id,
                self.normalized_payload['review_message'],
            )

        suggestion = suggestion_services.get_suggestion_by_id(suggestion_id)
        if suggestion.suggestion_type == feconf.SUGGESTION_TYPE_ADD_QUESTION:
            suggestion_services.update_question_review_stats(suggestion)
        elif suggestion.suggestion_type == (
            feconf.SUGGESTION_TYPE_TRANSLATE_CONTENT
        ):
            suggestion_services.update_translation_review_stats(suggestion)

        self.render_json(self.values)


class SuggestionsProviderHandler(
    base.BaseHandler[
        _SuggestionsProviderHandlerNormalizedPayloadDictType,
        _SuggestionsProviderHandlerNormalizedRequestDictType,
    ]
):
    """Provides suggestions for a user and given suggestion type."""

    GET_HANDLER_ERROR_RETURN_TYPE = feconf.HANDLER_TYPE_JSON
    URL_PATH_ARGS_SCHEMAS: (
        SuggestionsProviderHandlerUrlPathArgsSchemaDictType
    ) = {}
    HANDLER_ARGS_SCHEMAS: SuggestionsProviderHandlerArgsSchemaDictType = {}

    def _require_valid_suggestion_and_target_types(
        self, target_type: str, suggestion_type: str
    ) -> None:
        """Checks whether the given target_type and suggestion_type are valid.

        Args:
            target_type: str. The type of the suggestion target.
            suggestion_type: str. The type of the suggestion.

        Raises:
            InvalidInputException. If the given target_type of suggestion_type
                are invalid.
        """
        if target_type not in feconf.SUGGESTION_LIST_TARGET_TYPE_CHOICES:
            raise self.InvalidInputException(
                'Invalid target_type: %s' % target_type
            )

        if suggestion_type not in feconf.SUGGESTION_TYPE_CHOICES:
            raise self.InvalidInputException(
                'Invalid suggestion_type: %s' % suggestion_type
            )

        # Only translation suggestions span several entity types, so they are
        # the only ones that can be listed without a target type. A question
        # suggestion always targets a skill.
        if (
            target_type == feconf.SUGGESTION_TARGET_TYPE_SENTINEL_ALL
            and suggestion_type != feconf.SUGGESTION_TYPE_TRANSLATE_CONTENT
        ):
            raise self.InvalidInputException(
                'Invalid target_type: %s is only supported for %s suggestions'
                % (target_type, feconf.SUGGESTION_TYPE_TRANSLATE_CONTENT)
            )

    def _get_target_type_filter(self, target_type: str) -> Optional[str]:
        """Returns the target type to filter suggestions by.

        Args:
            target_type: str. The target type supplied in the URL.

        Returns:
            str|None. The target type to filter by, or None when the sentinel
            asking for every target type was supplied.
        """
        if target_type == feconf.SUGGESTION_TARGET_TYPE_SENTINEL_ALL:
            return None
        return target_type

    def _render_suggestions(
        self,
        target_type: str,
        suggestions: Sequence[suggestion_registry.BaseSuggestion],
        next_offset: int,
    ) -> None:
        """Renders retrieved suggestions.

        Args:
            target_type: str. The suggestion type.
            suggestions: list(BaseSuggestion). A list of suggestions to render.
            next_offset: int. The number of results to skip from the beginning
                of all results matching the original query.
        """
        if target_type not in (
            feconf.ENTITY_TYPE_EXPLORATION,
            feconf.ENTITY_TYPE_SKILL,
            feconf.SUGGESTION_TARGET_TYPE_SENTINEL_ALL,
        ):
            self.render_json({})
            return

        # Each suggestion is rendered according to its own target type rather
        # than the requested one, so that a response can mix entity types when
        # the caller asked for every target type.
        exploration_suggestions = [
            suggestion
            for suggestion in suggestions
            if suggestion.target_type == feconf.ENTITY_TYPE_EXPLORATION
        ]
        skill_suggestions = [
            suggestion
            for suggestion in suggestions
            if suggestion.target_type == feconf.ENTITY_TYPE_SKILL
        ]
        suggestion_id_to_exploration_dict = {
            suggestion_dict['suggestion_id']: suggestion_dict
            for suggestion_dict in _construct_exploration_suggestions(
                exploration_suggestions
            )
        }
        target_id_to_opportunity_dict: Dict[
            str,
            Optional[
                Union[
                    opportunity_domain.PartialExplorationOpportunitySummaryDict,
                    opportunity_domain.TranslationOpportunityCardInfoDict,
                    FrontendSkillOpportunityDict,
                ]
            ],
        ] = {
            **_get_target_id_to_exploration_opportunity_dict(
                exploration_suggestions
            ),
            **_get_target_id_to_skill_opportunity_dict(skill_suggestions),
        }
        self.render_json(
            {
                'suggestions': [
                    (
                        suggestion_id_to_exploration_dict[
                            suggestion.suggestion_id
                        ]
                        if suggestion.target_type
                        == feconf.ENTITY_TYPE_EXPLORATION
                        else suggestion.to_dict()
                    )
                    for suggestion in suggestions
                ],
                'target_id_to_opportunity_dict': target_id_to_opportunity_dict,
                'next_offset': next_offset,
            }
        )


class ReviewableSuggestionsHandlerNormalizedRequestDict(TypedDict):
    """Dict representation of ReviewableSuggestionsHandler's
    normalized_request dictionary.
    """

    limit: Optional[int]
    offset: int
    sort_key: str
    entity_id: Optional[str]
    topic_id: Optional[str]


class ReviewableSuggestionsHandler(
    SuggestionsProviderHandler[
        Dict[str, str], ReviewableSuggestionsHandlerNormalizedRequestDict
    ]
):
    """Provides all suggestions which can be reviewed by the user for a given
    suggestion type.
    """

    URL_PATH_ARGS_SCHEMAS = {
        'target_type': {
            'schema': {
                'type': 'basestring',
            },
            'choices': feconf.SUGGESTION_LIST_TARGET_TYPE_CHOICES,
        },
        'suggestion_type': {
            'schema': {
                'type': 'basestring',
            },
            'choices': feconf.SUGGESTION_TYPE_CHOICES,
        },
    }
    HANDLER_ARGS_SCHEMAS = {
        'GET': {
            'limit': {
                'schema': {
                    'type': 'int',
                    'validators': [{'id': 'is_at_least', 'min_value': 1}],
                },
                'default_value': None,
            },
            'offset': {
                'schema': {
                    'type': 'int',
                    'validators': [{'id': 'is_at_least', 'min_value': 0}],
                }
            },
            'sort_key': {
                'schema': {'type': 'basestring'},
                'choices': feconf.SUGGESTIONS_SORT_KEYS,
            },
            'entity_id': {
                'schema': {'type': 'basestring'},
                'default_value': None,
            },
            'topic_id': {
                'schema': {'type': 'basestring'},
                'default_value': None,
            },
        }
    }

    def _get_skill_ids_for_topic(
        self, topic_id: Optional[str]
    ) -> Optional[List[str]]:
        """Gets all skill ids for the provided topic.

        Args:
            topic_id: str|None. The ID of the topic whose skill IDs should be
                returned. If None or empty, no topic filtering is needed.

        Returns:
            list(str)|None. The IDs of all the skills in the topic, or None to
            indicate that no filtering is needed.

        Raises:
            InvalidInputException. The supplied topic ID does not correspond
                to an existing topic.
        """
        if not topic_id:
            return None
        topic = topic_fetchers.get_topic_by_id(topic_id, strict=False)
        if topic is None:
            raise self.InvalidInputException(
                f'The topic ID \'{topic_id}\' is not valid'
            )
        return topic.get_all_skill_ids()

    @acl_decorators.can_view_reviewable_suggestions
    def get(self, target_type: str, suggestion_type: str) -> None:
        """Handles GET requests.

        Args:
            target_type: str. The type of the suggestion target.
            suggestion_type: str. The type of the suggestion.

        Raises:
            ValueError. If limit is None for question suggestions.
        """
        assert self.user_id is not None
        assert self.normalized_request is not None
        self._require_valid_suggestion_and_target_types(
            target_type, suggestion_type
        )
        limit = self.normalized_request.get('limit')
        offset = self.normalized_request['offset']
        sort_key = self.normalized_request['sort_key']
        # A single entity's suggestions can be requested for any translatable
        # entity type, so this argument carries the entity's ID rather than an
        # exploration ID.
        entity_id = self.normalized_request.get('entity_id')
        entity_ids = [entity_id] if entity_id else None
        user_settings = user_services.get_user_settings(self.user_id)
        # User_settings.preferred_translation_language_code is the language
        # selected by user in language filter of contributor dashboard.
        language_code_to_filter_by = (
            user_settings.preferred_translation_language_code
        )
        suggestions: Sequence[suggestion_registry.BaseSuggestion] = []
        next_offset = 0
        if suggestion_type == feconf.SUGGESTION_TYPE_TRANSLATE_CONTENT:
            reviewable_suggestions: List[
                suggestion_registry.SuggestionTranslateContent
            ] = []
            if (
                entity_ids
                and len(entity_ids) == 1
                and language_code_to_filter_by
            ):
                reviewable_suggestions, next_offset = (
                    suggestion_services.get_reviewable_translation_suggestions_for_single_entity(
                        self.user_id, entity_ids[0], language_code_to_filter_by
                    )
                )
            else:
                # TODO(#18745): Deprecate the
                # get_reviewable_translation_suggestions_by_offset method
                # as its limit is unbounded and it can be given an
                # unlimited number of entity ids.
                reviewable_suggestions, next_offset = (
                    suggestion_services.get_reviewable_translation_suggestions_by_offset(
                        self.user_id,
                        entity_ids,
                        limit,
                        offset,
                        sort_key,
                        target_type=self._get_target_type_filter(target_type),
                    )
                )
            suggestions = (
                suggestion_services.get_suggestions_with_editable_explorations(
                    reviewable_suggestions
                )
            )
        elif suggestion_type == feconf.SUGGESTION_TYPE_ADD_QUESTION:
            if limit is None:
                raise self.InvalidInputException(
                    'Limit must be provided for question suggestions.'
                )
            topic_id = self.normalized_request.get('topic_id')
            skill_ids = self._get_skill_ids_for_topic(topic_id)

            suggestions, next_offset = (
                suggestion_services.get_reviewable_question_suggestions_by_offset(
                    self.user_id, limit, offset, sort_key, skill_ids
                )
            )
        self._render_suggestions(target_type, suggestions, next_offset)


class UserSubmittedSuggestionsHandlerNormalizedRequestDict(TypedDict):
    """Dict representation of UserSubmittedSuggestionsHandler's
    normalized_request dictionary.
    """

    limit: int
    offset: int
    sort_key: str
    topic_id: Optional[str]
    language_code: Optional[str]


class UserSubmittedSuggestionsHandler(
    SuggestionsProviderHandler[
        Dict[str, str], UserSubmittedSuggestionsHandlerNormalizedRequestDict
    ]
):
    """Provides all suggestions which are submitted by the user for a given
    suggestion type.
    """

    URL_PATH_ARGS_SCHEMAS = {
        'target_type': {
            'schema': {
                'type': 'basestring',
            },
            'choices': feconf.SUGGESTION_LIST_TARGET_TYPE_CHOICES,
        },
        'suggestion_type': {
            'schema': {
                'type': 'basestring',
            },
            'choices': feconf.SUGGESTION_TYPE_CHOICES,
        },
    }
    HANDLER_ARGS_SCHEMAS = {
        'GET': {
            'limit': {
                'schema': {
                    'type': 'int',
                    'validators': [{'id': 'is_at_least', 'min_value': 1}],
                }
            },
            'offset': {
                'schema': {
                    'type': 'int',
                    'validators': [{'id': 'is_at_least', 'min_value': 0}],
                }
            },
            'sort_key': {
                'schema': {'type': 'basestring'},
                'choices': feconf.SUGGESTIONS_SORT_KEYS,
            },
            'topic_id': {
                'schema': {'type': 'basestring'},
                'default_value': None,
            },
            'language_code': {
                'schema': {
                    'type': 'basestring',
                    'validators': [{'id': 'is_supported_audio_language_code'}],
                },
                'default_value': None,
            },
        }
    }

    def _get_translation_targets_for_topic(
        self, topic_id: Optional[str]
    ) -> Optional[Set[Tuple[str, str]]]:
        """Gets the (target type, target ID) pairs linked to the given topic.

        Args:
            topic_id: str|None. The ID of the topic whose translation targets
                should be returned. If None or empty, no topic filtering is
                needed.

        Returns:
            set(tuple(str, str))|None. The (target type, target ID) pairs
            linked to the topic, or None to indicate that no filtering is
            needed.

        Raises:
            InvalidInputException. The supplied topic ID does not correspond
                to an existing topic.
        """
        if not topic_id:
            return None
        topic = topic_fetchers.get_topic_by_id(topic_id, strict=False)
        if topic is None:
            raise self.InvalidInputException(
                f'The topic ID \'{topic_id}\' is not valid'
            )
        if feature_flag_services.is_feature_flag_enabled(
            feature_flag_list.FeatureNames.ENABLE_TRANSLATION_OPPORTUNITIES_WITH_NEW_OPP_MODELS.value,
            self.user_id,
        ):
            return opportunity_services.get_translation_opportunity_targets_by_topic_id(
                topic.id
            )
        opportunity_summaries = opportunity_services.get_exploration_opportunity_summaries_by_topic_id(
            topic.id
        )
        return {
            (feconf.ENTITY_TYPE_EXPLORATION, summary.id)
            for summary in opportunity_summaries
        }

    def _filter_suggestions_by_topic(
        self,
        suggestions: Sequence[suggestion_registry.BaseSuggestion],
        allowed_targets: Optional[Set[Tuple[str, str]]],
    ) -> Sequence[suggestion_registry.BaseSuggestion]:
        """Keeps suggestions whose target belongs to the selected topic."""
        if allowed_targets is None:
            return suggestions
        return [
            suggestion
            for suggestion in suggestions
            if (suggestion.target_type, suggestion.target_id) in allowed_targets
        ]

    @acl_decorators.can_suggest_changes
    def get(self, target_type: str, suggestion_type: str) -> None:
        """Handles GET requests.

        Args:
            target_type: str. The type of the suggestion target.
            suggestion_type: str. The type of the suggestion.
        """
        assert self.user_id is not None
        assert self.normalized_request is not None
        self._require_valid_suggestion_and_target_types(
            target_type, suggestion_type
        )
        limit = self.normalized_request['limit']
        offset = self.normalized_request['offset']
        sort_key = self.normalized_request['sort_key']
        topic_id = self.normalized_request.get('topic_id')
        language_code = self.normalized_request.get('language_code')
        allowed_targets = None
        if suggestion_type == feconf.SUGGESTION_TYPE_TRANSLATE_CONTENT:
            allowed_targets = self._get_translation_targets_for_topic(topic_id)
        suggestions, next_offset = (
            suggestion_services.get_submitted_suggestions_by_offset(
                self.user_id,
                suggestion_type,
                limit,
                offset,
                sort_key,
                target_type=self._get_target_type_filter(target_type),
                language_code=language_code,
            )
        )
        if suggestion_type == feconf.SUGGESTION_TYPE_TRANSLATE_CONTENT:
            # Here we use cast because the above 'if' condition can only be
            # true if suggestion_type is 'translate_content', and if the above
            # condition is true then it guaranteed that the fetched suggestions
            # will be of type 'SuggestionTranslateContent'. So, to narrow
            # down the type from Sequence[BaseSuggestion] to Sequence[
            # SuggestionTranslateContent], we have used cast here.
            raw_suggestions = suggestions
            translatable_suggestions = cast(
                Sequence[suggestion_registry.SuggestionTranslateContent],
                self._filter_suggestions_by_topic(
                    raw_suggestions, allowed_targets
                ),
            )
            suggestions_with_translatable_exps = (
                suggestion_services.get_suggestions_with_editable_explorations(
                    translatable_suggestions
                )
            )
            while (
                len(raw_suggestions) > 0
                and len(suggestions_with_translatable_exps) == 0
            ):
                # If all of the fetched suggestions are filtered out, then keep
                # fetching until we have some suggestions to return or there
                # are no more results.
                raw_suggestions, next_offset = (
                    suggestion_services.get_submitted_suggestions_by_offset(
                        self.user_id,
                        feconf.SUGGESTION_TYPE_TRANSLATE_CONTENT,
                        limit,
                        next_offset,
                        sort_key,
                        target_type=self._get_target_type_filter(target_type),
                        language_code=language_code,
                    )
                )
                # Here we use cast because this loop only fetches translation
                # suggestions, so the type can be narrowed from
                # Sequence[BaseSuggestion] to
                # Sequence[SuggestionTranslateContent].
                translatable_suggestions = cast(
                    Sequence[suggestion_registry.SuggestionTranslateContent],
                    self._filter_suggestions_by_topic(
                        raw_suggestions, allowed_targets
                    ),
                )
                suggestions_with_translatable_exps = suggestion_services.get_suggestions_with_editable_explorations(
                    translatable_suggestions
                )
            suggestions = suggestions_with_translatable_exps

        self._render_suggestions(target_type, suggestions, next_offset)


class SuggestionListHandler(base.BaseHandler[Dict[str, str], Dict[str, str]]):
    """Handles list operations on suggestions."""

    GET_HANDLER_ERROR_RETURN_TYPE = feconf.HANDLER_TYPE_JSON
    URL_PATH_ARGS_SCHEMAS: Dict[str, str] = {}
    HANDLER_ARGS_SCHEMAS = {
        'GET': {
            'suggestion_type': {
                'schema': {
                    'type': 'basestring',
                    'choices': feconf.SUGGESTION_TYPE_CHOICES,
                },
                'default_value': None,
            },
            'target_type': {
                'schema': {
                    'type': 'basestring',
                    'choices': feconf.SUGGESTION_TARGET_TYPE_CHOICES,
                },
                'default_value': None,
            },
            'target_id': {
                'schema': SCHEMA_FOR_TARGET_ID,
                'default_value': None,
            },
            'author_id': {
                'schema': {
                    'type': 'basestring',
                    'validators': [{'id': 'is_valid_user_id'}],
                },
                'default_value': None,
            },
        }
    }

    @acl_decorators.open_access
    def get(self) -> None:
        """Handles GET requests."""
        # The query_fields_and_values variable is a list of tuples. The first
        # element in each tuple is the field being queried and the second
        # element is the value of the field being queried.
        # request.GET.items() parses the params from the url into the above
        # format. So in the url, the query should be passed as:
        # ?field1=value1&field2=value2...fieldN=valueN.
        query_fields_and_values = list(self.request.GET.items())
        suggestions = suggestion_services.query_suggestions(
            query_fields_and_values
        )

        self.values.update({'suggestions': [s.to_dict() for s in suggestions]})
        self.render_json(self.values)


class UpdateTranslationSuggestionHandlerNormalizedPayloadDict(TypedDict):
    """Dict representation of UpdateTranslationSuggestionHandler's
    normalized_payload dictionary.
    """

    translation_html: str


class UpdateTranslationSuggestionHandler(
    base.BaseHandler[
        UpdateTranslationSuggestionHandlerNormalizedPayloadDict, Dict[str, str]
    ]
):
    """Handles update operations relating to translation suggestions."""

    GET_HANDLER_ERROR_RETURN_TYPE = feconf.HANDLER_TYPE_JSON
    URL_PATH_ARGS_SCHEMAS = {
        'suggestion_id': {
            'schema': {
                'type': 'basestring',
            }
        }
    }
    HANDLER_ARGS_SCHEMAS = {
        'PUT': {
            'translation_html': {
                'schema': {
                    'type': 'basestring',
                }
            }
        }
    }

    @acl_decorators.can_update_suggestion
    def put(self, suggestion_id: str) -> None:
        """Handles PUT requests.

        Raises:
            InvalidInputException. The suggestion is already handled.
        """
        assert self.normalized_payload is not None
        suggestion = suggestion_services.get_suggestion_by_id(suggestion_id)
        if suggestion.is_handled:
            raise self.InvalidInputException(
                'The suggestion with id %s has been accepted or rejected'
                % (suggestion_id)
            )

        suggestion_services.update_translation_suggestion(
            suggestion_id, self.normalized_payload['translation_html']
        )

        self.render_json(self.values)


class UpdateQuestionSuggestionHandlerNormalizedPayloadDict(TypedDict):
    """Dict representation of UpdateQuestionSuggestionHandler's
    normalized_payload dictionary.
    """

    skill_difficulty: float
    question_state_data: state_domain.StateDict
    next_content_id_index: int
    inapplicable_skill_misconception_ids: List[str]


class UpdateQuestionSuggestionHandler(
    base.BaseHandler[
        UpdateQuestionSuggestionHandlerNormalizedPayloadDict, Dict[str, str]
    ]
):
    """Handles update operations relating to question suggestions."""

    GET_HANDLER_ERROR_RETURN_TYPE = feconf.HANDLER_TYPE_JSON
    URL_PATH_ARGS_SCHEMAS = {
        'suggestion_id': {
            'schema': {
                'type': 'basestring',
            }
        }
    }
    HANDLER_ARGS_SCHEMAS = {
        'POST': {
            'skill_difficulty': {
                'schema': {
                    'type': 'float',
                    'validators': [
                        {'id': 'is_at_least', 'min_value': 0},
                        {'id': 'is_at_most', 'max_value': 1},
                    ],
                }
            },
            'question_state_data': {
                'schema': {
                    'type': 'object_dict',
                    'validation_method': (
                        domain_objects_validator.validate_question_state_dict
                    ),
                }
            },
            'next_content_id_index': {'schema': {'type': 'int'}},
            'inapplicable_skill_misconception_ids': {
                'schema': {'type': 'list', 'items': {'type': 'basestring'}},
                'default_value': None,
            },
        }
    }

    @acl_decorators.can_update_suggestion
    def post(self, suggestion_id: str) -> None:
        """Handles PUT requests.

        Raises:
            InvalidInputException. The suggestion is already handled.
        """
        assert self.normalized_payload is not None
        suggestion = suggestion_services.get_suggestion_by_id(suggestion_id)
        if suggestion.is_handled:
            raise self.InvalidInputException(
                'The suggestion with id %s has been accepted or rejected'
                % suggestion_id
            )

        suggestion_services.update_question_suggestion(
            suggestion_id,
            self.normalized_payload['skill_difficulty'],
            self.normalized_payload['question_state_data'],
            self.normalized_payload['next_content_id_index'],
            self.normalized_payload.get('inapplicable_skill_misconception_ids'),
        )

        self.render_json(self.values)


def _get_target_id_to_exploration_opportunity_dict(
    suggestions: Sequence[suggestion_registry.BaseSuggestion],
) -> Dict[
    str,
    Optional[
        Union[
            opportunity_domain.PartialExplorationOpportunitySummaryDict,
            opportunity_domain.TranslationOpportunityCardInfoDict,
        ]
    ],
]:
    """Returns a dict of target_id to exploration opportunity dict, which can be in
    ExplorationOpportunitySummary or TranslationOpportunityCardInfo representation
    depending on the feature flag.

    Args:
        suggestions: list(BaseSuggestion). A list of suggestions to retrieve
            opportunity dicts.

    Returns:
        dict. Dict mapping target_id to corresponding exploration opportunity
        dict, which can be in ExplorationOpportunitySummary or
        TranslationOpportunityCardInfo representation depending on the feature flag.
    """
    target_ids = set(s.target_id for s in suggestions)
    opportunity_id_to_opportunity_dict: Dict[
        str,
        Optional[
            Union[
                opportunity_domain.PartialExplorationOpportunitySummaryDict,
                opportunity_domain.TranslationOpportunityCardInfoDict,
            ]
        ],
    ] = {}

    if feature_flag_services.is_feature_flag_enabled(
        feature_flag_list.FeatureNames.ENABLE_TRANSLATION_OPPORTUNITIES_WITH_NEW_OPP_MODELS.value,
        None,
    ):
        language_code = (
            suggestions[0].language_code
            if suggestions
            else constants.DEFAULT_LANGUAGE_CODE
        )
        card_infos = opportunity_services.get_translation_opportunity_cards_by_entity_ids_with_new_models(
            feconf.ENTITY_TYPE_EXPLORATION,
            list(target_ids),
            language_code,
        )
        for card in card_infos:
            opportunity_id_to_opportunity_dict[card.entity_id] = card.to_dict()
        for tid in target_ids:
            if tid not in opportunity_id_to_opportunity_dict:
                opportunity_id_to_opportunity_dict[tid] = None
    else:
        opportunity_id_to_opportunity_dict = {
            opp_id: (opp.to_dict() if opp is not None else None)
            for opp_id, opp in (
                opportunity_services.get_exploration_opportunity_summaries_by_ids(
                    list(target_ids)
                ).items()
            )
        }
    return opportunity_id_to_opportunity_dict


def _get_target_id_to_skill_opportunity_dict(
    suggestions: Sequence[suggestion_registry.BaseSuggestion],
) -> Dict[str, Optional[FrontendSkillOpportunityDict]]:
    """Returns a dict of target_id to skill opportunity summary dict.

    Args:
        suggestions: list(BaseSuggestion). A list of suggestions to retrieve
            opportunity dicts.

    Returns:
        dict. Dict mapping target_id to corresponding skill opportunity dict.
    """
    target_ids = set(s.target_id for s in suggestions)
    # Here we use MyPy ignore because we are explicitly changing
    # the type from the Dict of 'SkillOpportunityDict' to the Dict of
    # 'FrontendSkillOpportunityDict', and this is done because below we
    # are adding new keys that are not defined on the 'SkillOpportunityDict'.
    opportunity_id_to_opportunity_dict: Dict[
        str, Optional[FrontendSkillOpportunityDict]
    ] = {
        opp_id: opp.to_dict() if opp is not None else None  # type: ignore[misc]
        for opp_id, opp in opportunity_services.get_skill_opportunities_by_ids(
            list(target_ids)
        ).items()
    }
    opportunity_id_to_skill = {
        skill.id: skill
        for skill in skill_fetchers.get_multi_skills(
            [
                opp['id']
                for opp in opportunity_id_to_opportunity_dict.values()
                if opp is not None
            ]
        )
    }

    for opp_id, skill in opportunity_id_to_skill.items():
        opportunity_dict = opportunity_id_to_opportunity_dict[opp_id]
        if skill is not None and opportunity_dict is not None:
            opportunity_dict['skill_rubrics'] = [
                rubric.to_dict() for rubric in skill.rubrics
            ]

    return opportunity_id_to_opportunity_dict


def _construct_exploration_suggestions(
    suggestions: Sequence[suggestion_registry.BaseSuggestion],
) -> List[FrontendBaseSuggestionDict]:
    """Returns exploration suggestions with current exploration content. If the
    exploration content is no longer available, e.g. the exploration state or
    content was deleted, the suggestion's change content is used for the
    exploration content instead.

    Args:
        suggestions: list(BaseSuggestion). A list of suggestions.

    Returns:
        list(dict). List of suggestion dicts with an additional
        entity_content_html field representing the target
        exploration's current content.

    Raises:
        ValueError. Exploration content is unavailable.
    """
    suggestion_dicts: List[FrontendBaseSuggestionDict] = []
    exp_ids = {suggestion.target_id for suggestion in suggestions}
    exp_id_to_exp = exp_fetchers.get_multiple_explorations_by_id(list(exp_ids))
    for suggestion in suggestions:
        exploration = exp_id_to_exp[suggestion.target_id]
        content_html: Optional[Union[str, List[str]]] = None
        try:
            content_html = exploration.get_content_html(
                suggestion.change_cmd.state_name,
                suggestion.change_cmd.content_id,
            )
        except ValueError:
            # Exploration content is no longer available.
            pass
        suggestion_dict = suggestion.to_dict()
        updated_suggestion_dict: FrontendBaseSuggestionDict = {
            'suggestion_id': suggestion_dict['suggestion_id'],
            'suggestion_type': suggestion_dict['suggestion_type'],
            'target_type': suggestion_dict['target_type'],
            'target_id': suggestion_dict['target_id'],
            'target_version_at_submission': (
                suggestion_dict['target_version_at_submission']
            ),
            'status': suggestion_dict['status'],
            'author_name': suggestion_dict['author_name'],
            'final_reviewer_id': suggestion_dict['final_reviewer_id'],
            'change_cmd': suggestion_dict['change_cmd'],
            'score_category': suggestion_dict['score_category'],
            'language_code': suggestion_dict['language_code'],
            'last_updated': suggestion_dict['last_updated'],
            'edited_by_reviewer': suggestion_dict['edited_by_reviewer'],
            'entity_content_html': content_html,
        }
        suggestion_dicts.append(updated_suggestion_dict)
    return suggestion_dicts
