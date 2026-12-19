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

"""Image validation service."""

from __future__ import annotations

import base64

from core import feconf, utils
from core.constants import constants

import bs4
import defusedxml.ElementTree
import filetype
from typing import List, Optional, Tuple, Union

HUNDRED_KB_IN_BYTES = 100 * 1024
ONE_MB_IN_BYTES = 1 * 1024 * 1024
ENTITY_TYPES_WITH_MAX_SIZE_ONE_MB = [
    feconf.ENTITY_TYPE_BLOG_POST,
    feconf.ENTITY_TYPE_CLASSROOM,
    feconf.ENTITY_TYPE_FEEDBACK,
]


def validate_image_and_filename(
    raw_image: Union[str, bytes],
    filename: str,
    entity_type: Optional[str] = None,
) -> str:
    """Validates the image data and its filename.

    Args:
        raw_image: Union[str, bytes]. The image content.
        filename: str. The filename for the image.
        entity_type: str. The type of the entity.

    Returns:
        str. The file format of the image.

    Raises:
        ValidationError. Image or filename supplied fails one of the
            validation checks.
    """
    if entity_type in ENTITY_TYPES_WITH_MAX_SIZE_ONE_MB:
        max_file_size = ONE_MB_IN_BYTES
    else:
        max_file_size = HUNDRED_KB_IN_BYTES

    if not raw_image:
        raise utils.ValidationError('No image supplied')
    if isinstance(raw_image, str) and utils.is_base64_encoded(raw_image):
        raw_image = base64.decodebytes(raw_image.encode('utf-8'))

    if len(raw_image) > max_file_size:
        raise utils.ValidationError(
            'Image exceeds file size limit of %i KB.' % (max_file_size / 1024)
        )
    allowed_formats = ', '.join(
        list(feconf.ACCEPTED_IMAGE_FORMATS_AND_EXTENSIONS.keys())
    )
    # Ruling out the possibility of str for mypy type checking.
    assert isinstance(raw_image, bytes)
    if is_parsable_as_xml(raw_image):
        file_format = 'svg'
        invalid_tags, invalid_attrs = get_invalid_svg_tags_and_attrs(raw_image)
        if invalid_tags or invalid_attrs:
            invalid_tags_message = (
                'tags: %s' % invalid_tags if invalid_tags else ''
            )
            invalid_attrs_message = (
                'attributes: %s' % invalid_attrs if invalid_attrs else ''
            )
            raise utils.ValidationError(
                'Unsupported tags/attributes found in the SVG:\n%s\n%s'
                % (invalid_tags_message, invalid_attrs_message)
            )
        if not does_svg_tag_contains_xmlns_attribute(raw_image):
            raise utils.ValidationError(
                'The svg tag does not contains the \'xmlns\' attribute.'
            )
    else:
        # Verify that the data is recognized as an image.
        file_details = filetype.guess(raw_image)
        if not file_details:
            raise utils.ValidationError('Image not recognized')
        if (
            file_details.extension
            not in feconf.ACCEPTED_IMAGE_FORMATS_AND_EXTENSIONS
        ):
            raise utils.ValidationError('Image uses unsupported format')

        file_format = file_details.extension

    # Verify that the file type matches the supplied extension.
    if not filename:
        raise utils.ValidationError('No filename supplied')
    if filename.rfind('.') == 0:
        raise utils.ValidationError('Invalid filename')
    if '/' in filename or '..' in filename:
        raise utils.ValidationError(
            'Filenames should not include slashes (/) or consecutive '
            'dot characters.'
        )
    if '.' not in filename:
        raise utils.ValidationError(
            'Image filename with no extension: it should have '
            'one of the following extensions: %s.' % allowed_formats
        )

    dot_index = filename.rfind('.')
    extension = filename[dot_index + 1 :].lower()
    if (
        extension
        not in feconf.ACCEPTED_IMAGE_FORMATS_AND_EXTENSIONS[file_format]
    ):
        raise utils.ValidationError(
            'Expected a filename ending in .%s, received %s'
            % (file_format, filename)
        )

    return file_format


def does_svg_tag_contains_xmlns_attribute(
    svg_string: Union[str, bytes],
) -> bool:
    """Checks whether the svg tag in the given svg string contains the xmlns
    attribute.

    Args:
        svg_string: str|bytes. The SVG string.

    Returns:
        bool. Whether the svg tag in the given svg string contains the xmlns
        attribute.
    """
    # We don't need to encode the svg_string here because, beautiful soup can
    # detect the encoding automatically and process the string.
    # see https://beautiful-soup-4.readthedocs.io/en/latest/#encodings for info
    # on auto encoding detection.
    # Also if we encode the svg_string here manually, then it fails to process
    # SVGs having non-ascii unicode characters and raises a UnicodeDecodeError.
    soup = bs4.BeautifulSoup(svg_string, 'html.parser')
    return all(
        svg_tag.get('xmlns') is not None for svg_tag in soup.findAll(name='svg')
    )


def get_invalid_svg_tags_and_attrs(
    svg_string: Union[str, bytes],
) -> Tuple[List[str], List[str]]:
    """Returns a set of all invalid tags and attributes for the provided SVG.

    Args:
        svg_string: str|bytes. The SVG string.

    Returns:
        tuple(list(str), list(str)). A 2-tuple, the first element of which
        is a list of invalid tags, and the second element of which is a
        list of invalid tag-specific attributes.
        The format for the second element is <tag>:<attribute>, where the
        <tag> represents the SVG tag for which the attribute is invalid
        and <attribute> represents the invalid attribute.
        eg. (['invalid-tag1', 'invalid-tag2'], ['path:invalid-attr'])
    """
    # We don't need to encode the svg_string here because, beautiful soup can
    # detect the encoding automatically and process the string.
    # see https://beautiful-soup-4.readthedocs.io/en/latest/#encodings for info
    # on auto encoding detection.
    # Also if we encode the svg_string here manually, then it fails to process
    # SVGs having non-ascii unicode characters and raises a UnicodeDecodeError.
    soup = bs4.BeautifulSoup(svg_string, 'html.parser')
    invalid_elements = []
    invalid_attrs = []
    for element in soup.find_all():
        if element.name.lower() in constants.SVG_ATTRS_ALLOWLIST:
            for attr in element.attrs:
                if (
                    attr.lower()
                    not in (constants.SVG_ATTRS_ALLOWLIST[element.name.lower()])
                ):
                    invalid_attrs.append('%s:%s' % (element.name, attr))
        else:
            invalid_elements.append(element.name)
    return (invalid_elements, invalid_attrs)


def is_parsable_as_xml(xml_string: bytes) -> bool:
    """Checks if input string is parsable as XML.

    Args:
        xml_string: bytes. The XML string in bytes.

    Returns:
        bool. Whether xml_string is parsable as XML or not.
    """
    try:
        defusedxml.ElementTree.fromstring(xml_string)
        return True
    except defusedxml.ElementTree.ParseError:
        return False
