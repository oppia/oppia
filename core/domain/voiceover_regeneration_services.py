# coding: utf-8
#
# Copyright 2024 The Oppia Authors. All Rights Reserved.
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

"""Service functions related to automatic voiceover regenration using the cloud
services.
"""

from __future__ import annotations

import html
import io
import json
import logging
import os
import uuid

from core import feconf, utils
from core.domain import (
    exp_fetchers,
    fs_services,
    html_cleaner,
    rte_component_registry,
    state_domain,
    suggestion_services,
    taskqueue_services,
    translation_fetchers,
    voiceover_cloud_task_services,
    voiceover_services,
)
from core.platform import models

import bs4
from mutagen import mp3
from pylatexenc import latex2text
from typing import TYPE_CHECKING, Dict, List, Optional, Tuple, Union

if TYPE_CHECKING:  # pragma: no cover
    from mypy_imports import speech_synthesis_services, voiceover_models

(voiceover_models,) = models.Registry.import_models([models.Names.VOICEOVER])

speech_synthesis_services = models.Registry.import_speech_synthesis_services()


def _extract_text_from_link_tag(element: bs4.Tag) -> str:
    """Extracts and returns the text from an oppia-noninteractive-link tag.

    Args:
        element: Tag. The oppia-noninteractive-link tag from which to extract
            text.

    Returns:
        str. The extracted text.
    """
    escaped_text = element.get('text-with-value')
    text = html.unescape(escaped_text)
    output_str: str = json.loads(text) if escaped_text else ''
    return output_str


def _extract_text_from_skillreview_tag(element: bs4.Tag) -> str:
    """Extracts and returns the text from an oppia-noninteractive-skillreview
    tag.

    Args:
        element: Tag. The oppia-noninteractive-skillreview tag from which to
            extract text.

    Returns:
        str. The extracted text.
    """
    escaped_text = element.get('text-with-value')
    text = html.unescape(escaped_text)
    output_str: str = json.loads(text) if escaped_text else ''
    return output_str


def _extract_text_from_workedexample_tag(element: bs4.Tag) -> str:
    """Extracts and returns the text from an oppia-noninteractive-workedexample
    tag.

    Args:
        element: Tag. The oppia-noninteractive-workedexample tag from which to
            extract text.

    Returns:
        str. The extracted text.
    """
    escaped_text_question = element.get('question-with-value')
    question_text = html.unescape(escaped_text_question)
    output_str_question: str = (
        json.loads(question_text) if escaped_text_question else ''
    )

    escaped_text_answer = element.get('answer-with-value')
    answer_text = html.unescape(escaped_text_answer)
    output_str_answer: str = (
        json.loads(answer_text) if escaped_text_answer else ''
    )
    return (
        f'Example:\n\n{output_str_question}\n\nSolution:\n\n{output_str_answer}'
    )


def _extract_text_from_math_tag(element: bs4.Tag) -> str:
    """Extracts and returns the text from an oppia-noninteractive-math tag.

    Args:
        element: Tag. The oppia-noninteractive-math tag from which to extract
            text.

    Returns:
        str. The extracted text.
    """
    escaped_math_content = element.get('math_content-with-value')
    math_content = json.loads(html.unescape(escaped_math_content))
    latex_expr = math_content['raw_latex']
    converter = latex2text.LatexNodes2Text()
    output_str: str = converter.latex_to_text(latex_expr)
    return output_str


def _return_empty_string(_: bs4.Tag) -> str:
    """Returns an empty string for the given element.

    Args:
        _: Tag. The HTML tag for which to return an empty string.

    Returns:
        str. An empty string.
    """
    return ''


# A dictionary mapping custom Oppia RTE tags to their respective text extraction
# methods used during voiceover regeneration. Tags like images, videos, etc
# currently return an empty string, indicating that they are not yet included in
# voiceover generation (but may be in the future). When introducing new tags,
# add a corresponding extraction rule here to ensure their learner-facing text
# can be included in voiceovers.
CUSTOM_RTE_TAGS_TO_VOICEOVER_TEXT_EXTRACTION_RULES = {
    'oppia-noninteractive-link': _extract_text_from_link_tag,
    'oppia-noninteractive-math': _extract_text_from_math_tag,
    'oppia-noninteractive-skillreview': _extract_text_from_skillreview_tag,
    'oppia-noninteractive-collapsible': _return_empty_string,
    'oppia-noninteractive-image': _return_empty_string,
    'oppia-noninteractive-video': _return_empty_string,
    'oppia-noninteractive-tabs': _return_empty_string,
    'oppia-noninteractive-workedexample': _extract_text_from_workedexample_tag,
}


def convert_custom_oppia_tags_to_generic_tags(element: bs4.Tag) -> bs4.Tag:
    """The method transforms custom Oppia tags into standard paragraph tags.

    Args:
        element: Tag. A custom Oppia tag that will be transformed into a
            standard paragraph tag.

    Returns:
        Tag. The transformed paragraph tag.
    """
    tag_name = element.name
    voiceover_text_extractor_fn = (
        CUSTOM_RTE_TAGS_TO_VOICEOVER_TEXT_EXTRACTION_RULES.get(
            tag_name, _return_empty_string
        )
    )

    element.string = voiceover_text_extractor_fn(element)
    element.name = 'p'
    return element


def parse_html(html_content: str) -> str:
    """The method processes the HTML content and extracts the plain text.

    Args:
        html_content: str. HTML content that will be transformed into plain
            text.

    Returns:
        str. The plain text retrieved from the HTML content.

    Raises:
        Exception. The HTML content contains invalid or unsupported tags.
    """
    html_cleaner.validate_rte_tags(html_content)
    soup = bs4.BeautifulSoup(html_content, 'html.parser')

    allowed_custom_oppia_rte_tags = list(
        rte_component_registry.Registry.get_tag_list_with_attrs().keys()
    )

    for custom_tag_element in allowed_custom_oppia_rte_tags:
        for element in soup.find_all(custom_tag_element):
            convert_custom_oppia_tags_to_generic_tags(element)

    text_content: str = get_text_with_delimiters(
        soup, delimiter=feconf.OPPIA_CONTENT_TAG_DELIMITER
    )

    return text_content


def get_text_with_delimiters(soup: bs4.BeautifulSoup, delimiter: str) -> str:
    """The method extracts text from the BeautifulSoup object and
    adds delimiters between text segments based on the block-level HTML tags.

    Args:
        soup: BeautifulSoup. The BeautifulSoup object containing the HTML
            content.
        delimiter: str. The delimiter to be added between text segments.

    Returns:
        str. The text content with delimiters added between segments.
    """
    block_tags_for_delimiter = [
        'p',
        'li',
        'pre',
        'oppia-noninteractive-math',
        'oppia-noninteractive-skillreview',
        'oppia-noninteractive-link',
    ]
    list_tags = ['ul', 'ol']

    text_segments = []

    for element in soup.body.children if soup.body else soup.children:
        if isinstance(element, bs4.Tag):
            if element.name in list_tags:
                for li in element.find_all('li', recursive=False):
                    li_text = li.get_text(separator=' ', strip=True)
                    if li_text:
                        text_segments.append(li_text)
                        text_segments.append(delimiter)
            else:
                text = element.get_text(separator=' ', strip=True)
                if text:
                    text_segments.append(text)
                    if element.name in block_tags_for_delimiter:
                        text_segments.append(delimiter)
        elif isinstance(element, bs4.NavigableString):
            text = str(element).strip()
            if text:
                text_segments.append(text)
                text_segments.append(delimiter)

    # Remove trailing delimiters, if any.
    while text_segments and text_segments[-1] == delimiter:
        text_segments.pop()

    return ''.join(text_segments)


def empty_voiceover_raw_audio_data() -> bytes:
    """Provides the byte string to represent the raw audio data for an empty voiceover.

    Returns:
        bytes. The byte string representing the raw audio data for an empty
        voiceover.
    """

    voiceover_path = os.path.join(
        feconf.SAMPLE_AUTO_VOICEOVERS_DATA_DIR, 'empty.mp3'
    )

    with open(voiceover_path, 'rb', encoding=None) as file:
        binary_audio_data = file.read()
    return binary_audio_data


def synthesize_voiceover_for_html_string(
    exploration_id: str,
    content_html: str,
    language_accent_code: str,
    voiceover_filename: str,
    oppia_project_id: Optional[str] = None,
) -> List[Dict[str, Union[str, float]]]:
    """The method generates automated voiceovers for the given HTML content
    using cloud service helper functions.

    Args:
        exploration_id: str. The exploration ID associated with the content.
        content_html: str. The HTML content string for which the automated
            voiceover is to be generated.
        language_accent_code: str. The language accent code for generating the
            automated voiceover.
        voiceover_filename: str. The filename for the generated voiceover.
        oppia_project_id: Optional[str]. The Google Cloud Project ID. Explicitly
            required when running on Beam Dataflow, as workers cannot
            retrieve the ID from environment variables.

    Returns:
        list(dict(str, str|float)). A list of dictionaries. Each dictionary
        contains two keys: 'token', which holds a string representing a word
        or punctionation from the content, and 'audio_offset_msecs', which
        stores a float value representing the associated time offset in the
        audio in msecs.
        Note: This field only contains the audio offset for automated
        voiceovers that are synthesized from using cloud service. These audio
        offsets are not provided or stored for manual voiceovers.

    Raises:
        Exception. Error encountered during automatic voiceover regeneration.
    """
    # When voiceover regeneration is triggered through a Beam Dataflow job,
    # the `oppia_project_id` is passed explicitly as an argument. This serves
    # as a reliable indicator that the method is being invoked from a Beam job.
    # Otherwise, the project ID is retrieved from the environment via
    # `app_identity_service`.
    is_called_from_beam_job = oppia_project_id is not None

    # Audio files are stored to the datastore in the dev env, and to GCS
    # in production.
    fs = fs_services.GcsFileSystem(
        feconf.ENTITY_TYPE_EXPLORATION,
        exploration_id,
        oppia_project_id=oppia_project_id,
    )
    parsed_text = parse_html(content_html)

    content_hash_code = (
        voiceover_models.CachedAutomaticVoiceoversModel.generate_hash_from_text(
            parsed_text
        )
    )
    cached_model: Optional[voiceover_models.CachedAutomaticVoiceoversModel] = (
        voiceover_models.CachedAutomaticVoiceoversModel.get_cached_automatic_voiceover_model(
            content_hash_code,
            language_accent_code,
            feconf.OPPIA_AUTOMATIC_VOICEOVER_PROVIDER,
        )
    )
    audio_offset_list: List[Dict[str, Union[str, float]]] = []

    is_cached_model_used_for_voiceovers = False
    error_details = None

    if cached_model is not None:
        try:
            if cached_model.plaintext == parsed_text:
                audio_offset_list = cached_model.audio_offset_list
                filename = cached_model.voiceover_filename
                binary_audio_data = fs.get('%s/%s' % ('audio', filename))
                is_cached_model_used_for_voiceovers = True
                logging.info(
                    'Voiceover synthesis log: Using cached voiceover for exploration ID: %s, content_html: %s'
                    % (exploration_id, content_html)
                )
        except Exception as e:
            cached_model = None
            logging.warning('Failed to retrieve voiceover from cache: %s' % e)

    # Generate automatic voiceover only if retrieving the voiceover from the
    # cache fails; otherwise, utilize the cached voiceovers.
    if not is_cached_model_used_for_voiceovers:
        try:
            binary_audio_data, audio_offset_list, error_details = (
                speech_synthesis_services.regenerate_speech_from_text(
                    parsed_text, language_accent_code, oppia_project_id
                )
            )
            logging.info(
                'Voiceover synthesis log: Generated new voiceover for exploration ID: %s, content_html: %s'
                % (exploration_id, content_html)
            )
        except Exception as e:
            error_details = str(e)
    if error_details:
        logging.error(
            'Voiceover synthesis error: Error during speech synthesis for exploration ID: %s, content_html: %s. Error details: %s'
            % (exploration_id, content_html, error_details)
        )
        raise Exception(error_details)

    if not binary_audio_data:
        logging.info(
            'Voiceover synthesis log: Empty voiceover generated for exploration ID: %s, content_html: %s'
            % (exploration_id, content_html)
        )
        audio_offset_list = []

        # In the Beam environment, the default audio file for empty voiceovers
        # cannot be accessed due to filesystem limitations. Since the binary
        # data is empty in this scenario, it is safe to return an empty list.
        if is_called_from_beam_job:
            return audio_offset_list

        binary_audio_data = empty_voiceover_raw_audio_data()

    with io.BytesIO(binary_audio_data) as tempbuffer:
        audio = mp3.MP3(tempbuffer)

    mimetype = 'audio/mpeg'
    # For a strange, unknown reason, the audio variable must be
    # deleted before opening cloud storage. If not, cloud storage
    # throws a very mysterious error that entails a mutagen
    # object being recursively passed around in app engine.
    del audio

    logging.info(
        'Voiceover synthesis log: Voiceover filename: %s.' % voiceover_filename
    )
    fs.commit(
        '%s/%s' % ('audio', voiceover_filename),
        binary_audio_data,
        mimetype=mimetype,
    )

    # In case the content is not available in the cache, store the generated
    # voiceovers in the cache.
    if cached_model is not None:
        if cached_model.plaintext != parsed_text:
            if len(str(parsed_text)) < len(str(cached_model.plaintext)):
                # Since the current text is shorter than the one in the cached
                # model, there is a higher likelihood of repetition in
                # other content. Thus, updating the cached model to store the
                # current data.
                cached_model.plaintext = parsed_text
                cached_model.voiceover_filename = voiceover_filename
                cached_model.audio_offset_list = audio_offset_list
                cached_model.update_timestamps()
                cached_model.put()
    else:
        new_cached_model = (
            voiceover_models.CachedAutomaticVoiceoversModel.create_cache_model(
                language_accent_code,
                parsed_text,
                voiceover_filename,
                audio_offset_list,
            )
        )
        new_cached_model.update_timestamps()
        new_cached_model.put()

    return audio_offset_list


def generate_new_voiceover_filename(
    content_id: str, language_accent_code: str
) -> str:
    """Generates a unique filename for a new voiceover. The filename is composed
    of the content ID, language accent code, and a random 10-character string.

    Args:
        content_id: str. The content ID for which the voiceover is generated.
        language_accent_code: str. The language accent code for the voiceover.

    Returns:
        str. The generated filename for the voiceover.
    """
    random_string_for_filename = utils.convert_to_hash(uuid.uuid4().hex, 10)
    return '%s-%s-%s.mp3' % (
        content_id,
        language_accent_code,
        random_string_for_filename,
    )


def get_content_html_in_requested_language(
    exploration_id: str,
    exploration_version: int,
    state_name: str,
    content_id: str,
    language_accent_code: str,
) -> str:
    """Fetches the content HTML in the requested language using the translation
    service.

    Args:
        exploration_id: str. The ID of the exploration.
        exploration_version: int. The version of the exploration.
        state_name: str. The name of the state.
        content_id: str. The content ID.
        language_accent_code: str. The language accent code.

    Returns:
        str. The content HTML in the requested language.

    Raises:
        Exception. The translation for the content ID is not found in the
            requested language.
    """
    language_code = (
        voiceover_services.get_language_code_from_language_accent_code(
            language_accent_code
        )
    )
    assert isinstance(language_code, str)

    if language_code == 'en':
        exploration = exp_fetchers.get_exploration_by_id(exploration_id)
        content_html = exploration.get_content_html(state_name, content_id)
        assert isinstance(content_html, str)
        return content_html
    else:
        entity_translations = translation_fetchers.get_entity_translation(
            feconf.TranslatableEntityType(feconf.ENTITY_TYPE_EXPLORATION),
            exploration_id,
            exploration_version,
            language_code,
        )
        try:
            translated_content_html = entity_translations.translations[
                content_id
            ].content_value
            assert isinstance(translated_content_html, str)
        except Exception as e:
            raise Exception(
                'Translation for content_id %s not found in language %s'
                % (content_id, language_code)
            ) from e
        return translated_content_html


def regenerate_voiceover_for_exploration_content(
    exploration_id: str,
    exploration_version: int,
    state_name: str,
    content_id: str,
    language_accent_code: str,
) -> Tuple[state_domain.Voiceover, List[Dict[str, Union[str, float]]]]:
    """Regenerates the voiceover for the given exploration content in the
    requested language accent code.

    Args:
        exploration_id: str. The ID of the exploration.
        exploration_version: int. The version of the exploration.
        state_name: str. The name of the state.
        content_id: str. The content ID.
        language_accent_code: str. The language accent code for the voiceover.

    Raises:
        ValueError. If content_id is a rule input content ID.

    Returns:
        tuple(Voiceover, list(dict(str, str|float))). A tuple containing the
        voiceover object and a list of dictionaries. The voiceover object
        contains the voiceover filename, audio size in bytes, duration in
        seconds, and whether the voiceover is needs update. The list of
        dictionaries contains the audio offset for each token in the content.
        Each dictionary contains two keys.
        - 'token': str. The token representing a word or punctuation in the
        content.
        - 'audio_offset_msecs': float. The time offset in milliseconds in the
        audio for the token.
        Note: This field only contains the audio offset for automated
        voiceovers that are synthesized from using cloud service.
    """
    if voiceover_services.is_rule_input_content_id(content_id):
        raise ValueError(
            'Rule input content IDs are not eligible for automatic voiceover '
            'generation.'
        )

    content_html = get_content_html_in_requested_language(
        exploration_id,
        exploration_version,
        state_name,
        content_id,
        language_accent_code,
    )
    voiceover_filename = generate_new_voiceover_filename(
        content_id, language_accent_code
    )

    sentence_tokens_with_durations = synthesize_voiceover_for_html_string(
        exploration_id, content_html, language_accent_code, voiceover_filename
    )

    voiceover = fetch_voiceover_by_filename(exploration_id, voiceover_filename)

    voiceover_cloud_task_services.update_voiceover_regeneration_job_status(
        exploration_id, language_accent_code, content_id, 'SUCCEEDED'
    )

    entity_voiceovers = (
        voiceover_services.get_voiceovers_for_given_language_accent_code(
            feconf.ENTITY_TYPE_EXPLORATION,
            exploration_id,
            exploration_version,
            language_accent_code,
        )
    )
    entity_voiceovers.add_voiceover(
        content_id, feconf.VoiceoverType.AUTO, voiceover
    )
    entity_voiceovers.add_automated_voiceovers_audio_offsets(
        content_id, sentence_tokens_with_durations
    )
    entity_voiceovers.validate()
    voiceover_services.save_entity_voiceovers(entity_voiceovers)

    return voiceover, sentence_tokens_with_durations


def fetch_voiceover_by_filename(
    exploration_id: str, filename: str, oppia_project_id: Optional[str] = None
) -> state_domain.Voiceover:
    """Fetches the voiceover by filename from the GCS file system.

    Args:
        exploration_id: str. The ID of the exploration.
        filename: str. The filename of the voiceover to be fetched.
        oppia_project_id: Optional[str]. The Google Cloud Project ID. Explicitly
            required when running on Beam Dataflow, as workers cannot
            retrieve the ID from environment variables.

    Returns:
        Voiceover. The fetched voiceover object.
    """
    fs = fs_services.GcsFileSystem(
        feconf.ENTITY_TYPE_EXPLORATION,
        exploration_id,
        oppia_project_id=oppia_project_id,
    )

    binary_audio_data = fs.get('%s/%s' % ('audio', filename))

    with io.BytesIO(binary_audio_data) as tempbuffer:
        audio = mp3.MP3(tempbuffer)
        duration_secs = audio.info.length
        audio_size_bytes = tempbuffer.getbuffer().nbytes

    return state_domain.Voiceover(
        filename, audio_size_bytes, False, duration_secs
    )


def regenerate_voiceovers_of_exploration(
    exploration_id: str,
    exploration_version: int,
    content_id_to_content_html: Dict[str, str],
    language_accent_code: str,
) -> List[Tuple[str, str]]:
    """Regenerates voiceovers for the updated content (in English or any
    other supported language) of a curated exploration.

    Args:
        exploration_id: str. The ID of the exploration.
        exploration_version: int. The version of the exploration.
        content_id_to_content_html: dict(str, str). A dictionary mapping content
            IDs to their corresponding updated HTML content strings.
        language_accent_code: str. The language accent code for the voiceover.

    Returns:
        list(tuple(str, str)). A list of tuples containing content IDs and
        error messages for any content IDs that failed to regenerate voiceovers.
    """
    errors_while_voiceover_regeneration = []
    for content_id, content_html in content_id_to_content_html.items():
        if voiceover_services.is_rule_input_content_id(content_id):
            continue

        voiceover_filename = generate_new_voiceover_filename(
            content_id, language_accent_code
        )

        try:
            # Generates a voiceover for the provided HTML content in the
            # specified language accent.
            sentence_tokens_with_durations = (
                synthesize_voiceover_for_html_string(
                    exploration_id,
                    content_html,
                    language_accent_code,
                    voiceover_filename,
                )
            )

            # Fetches the generated voiceover.
            voiceover = fetch_voiceover_by_filename(
                exploration_id, voiceover_filename
            )

            # Saves the voiceover into EntityVoiceoversModel.
            entity_voiceovers = voiceover_services.get_voiceovers_for_given_language_accent_code(
                feconf.ENTITY_TYPE_EXPLORATION,
                exploration_id,
                exploration_version,
                language_accent_code,
            )
            entity_voiceovers.add_voiceover(
                content_id, feconf.VoiceoverType.AUTO, voiceover
            )
            entity_voiceovers.add_automated_voiceovers_audio_offsets(
                content_id, sentence_tokens_with_durations
            )
            entity_voiceovers.validate()
            voiceover_services.save_entity_voiceovers(entity_voiceovers)
        except Exception as e:
            logging.error(
                'Failed to regenerate voiceover for content_id %s in '
                'exploration %s: %s' % (content_id, exploration_id, str(e))
            )
            errors_while_voiceover_regeneration.append((content_id, str(e)))
            continue

    return errors_while_voiceover_regeneration


def regenerate_voiceovers_for_batch_contents(
    exploration_id: str,
    parent_cloud_task_run_id: str,
    child_cloud_task_run_id: str,
) -> None:
    """Regenerates automatic voiceovers for some contents of an exploration, so
    that we can't hit the state where in an async deferred request due to large
    numbers of contents to regenerate in one go we have a timeout because of
    Gunicorn's timeout of 60 secs.

    Args:
        exploration_id: str. The ID of the exploration for which voiceovers
            need to be regenerated.
        parent_cloud_task_run_id: str. The unique identifier for the parent
            cloud task run, which is responsible for regenerating voiceovers
            for all the contents of the exploration in batches.
        child_cloud_task_run_id: str. The unique identifier for the child
            cloud task run, which is responsible for regenerating voiceovers
            for a batch of contents of the exploration in a language accent.

    Raises:
        Exception. Raised when there is an error during the voiceover
            regeneration process for the batch of contents.
    """
    logging.info(
        'Voiceover regeneration logs: Starting to regenerate voiceovers for '
        'batch contents for exploration_id: %s, parent_cloud_task_run_id: %s, '
        'child_cloud_task_run_id: %s'
        % (exploration_id, parent_cloud_task_run_id, child_cloud_task_run_id)
    )

    voiceover_regeneration_batch_execution_job = voiceover_cloud_task_services.get_voiceover_regeneration_task_batch_model(
        parent_cloud_task_run_id, child_cloud_task_run_id
    )

    logging.info(
        'Voiceover regeneration logs: Trying to fetch voiceover regeneration batch execution job, '
        'parent_cloud_task_run_id: %s, child_cloud_task_run_id: %s.'
        % (parent_cloud_task_run_id, child_cloud_task_run_id)
    )

    # Ruling out the possibility of None for mypy type checking.
    assert voiceover_regeneration_batch_execution_job is not None

    exploration_id = voiceover_regeneration_batch_execution_job.exploration_id
    exploration_version = (
        voiceover_regeneration_batch_execution_job.exploration_version
    )
    language_accent_code = (
        voiceover_regeneration_batch_execution_job.language_accent_code
    )
    content_ids_to_content_values = (
        voiceover_regeneration_batch_execution_job.content_ids_to_contents_map
    )

    try:
        errors_while_voiceover_regeneration = (
            regenerate_voiceovers_of_exploration(
                exploration_id,
                exploration_version,
                content_ids_to_content_values,
                language_accent_code,
            )
        )
    except Exception as e:
        errors_while_voiceover_regeneration = [
            (content_id, str(e))
            for content_id in content_ids_to_content_values.keys()
        ]

    error_collections_during_voiceover_regeneration = []

    error_collections_during_voiceover_regeneration.append(
        json.dumps(
            {
                'exploration_id': exploration_id,
                'language_accent_code': language_accent_code,
                'error_messages': errors_while_voiceover_regeneration,
            }
        )
    )

    child_cloud_task_run = taskqueue_services.get_cloud_task_run_by_model_id(
        child_cloud_task_run_id
    )
    # Ruling out the possibility of None for mypy type checking.
    assert child_cloud_task_run is not None

    child_cloud_task_run.exception_messages_for_failed_runs.extend(
        error_collections_during_voiceover_regeneration
    )
    if len(errors_while_voiceover_regeneration) > 0:
        child_cloud_task_run.latest_job_state = 'PERMANENTLY_FAILED'
    else:
        child_cloud_task_run.latest_job_state = 'SUCCEEDED'

    taskqueue_services.update_cloud_task_run_model(child_cloud_task_run)

    voiceover_services.wrap_up_voiceover_regeneration_task(
        exploration_id, parent_cloud_task_run_id
    )


def regenerate_voiceovers_after_accepting_suggestion(
    suggestion_id: str,
    task_run_id: str,
) -> None:
    """Regenerates voiceover for the given content ID and language code after
    accepting a translation suggestion.

    Args:
        suggestion_id: str. The ID of the suggestion.
        task_run_id: str. The ID of the task run.
    """
    logging.info(
        'Voiceover regeneration logs: Started regenerating voiceovers after '
        'accepting suggestion with ID: %s.' % suggestion_id,
    )
    suggestion = suggestion_services.get_suggestion_by_id(suggestion_id)
    translated_html_content = suggestion.change_cmd.translation_html
    content_id = suggestion.change_cmd.content_id
    language_code = suggestion.language_code
    exploration_id = suggestion.target_id
    exploration_version = suggestion.target_version_at_submission
    language_code_to_contents_mapping = {
        language_code: {content_id: translated_html_content}
    }
    try:
        exploration_summary = exp_fetchers.get_exploration_summary_by_id(
            exploration_id
        )
        exploration_title = exploration_summary.title

        additional_contextual_information = {
            'exploration_title': exploration_title,
            'language': voiceover_services.get_language_description_from_code(
                language_code
            )
            or language_code,
        }
    except Exception as _:
        additional_contextual_information = {}

    logging.info(
        'Voiceover regeneration logs: %s' % language_code_to_contents_mapping
    )
    voiceover_services.regenerate_voiceovers_for_given_contents(
        exploration_id,
        exploration_version,
        language_code_to_contents_mapping,
        task_run_id,
        additional_contextual_information,
    )
