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

"""Base constants and handlers."""

from __future__ import annotations

import base64
import enum
import functools
import hmac
import io
import json
import logging
import os
import re
import time
import traceback
import urllib

from core import feconf, handler_schema_constants, utils
from core.controllers import payload_validator
from core.domain import (
    auth_domain,
    auth_services,
    feature_flag_services,
    user_services,
)

import webapp2
from typing import (
    Any,
    Dict,
    Final,
    Generic,
    Mapping,
    Optional,
    Sequence,
    TypedDict,
    TypeVar,
    Union,
)

# Note: These private type variables are only defined to implement the Generic
# typing structure of BaseHandler. So, do not make them public in the future.
_NormalizedRequestDictType = TypeVar('_NormalizedRequestDictType')
_NormalizedPayloadDictType = TypeVar('_NormalizedPayloadDictType')

ONE_DAY_AGO_IN_SECS: Final = -24 * 60 * 60

# NOTE: These handlers manage user sessions and serve auth pages. Thus, we
# should never reject or replace them when running in maintenance mode;
# otherwise admins will be unable to access the site.
AUTH_HANDLER_PATHS: Final = (
    '/csrfhandler',
    '/login',
    '/session_begin',
    '/session_end',
)


class LogType(str, enum.Enum):
    """Enum for logging types."""

    # Represents the warning logging level.
    WARNING = 'warning'
    # Represents the exception logging level.
    EXCEPTION = 'exception'


class ResponseValueDict(TypedDict):
    """Dict representation of key-value pairs that will be included in the
    response.
    """

    error: str
    status_code: int


@functools.lru_cache(maxsize=128)
def load_template(filename: str) -> str:
    """Return the HTML file contents at filepath.

    Args:
        filename: str. Name of the requested HTML file.

    Returns:
        str. The HTML file content.
    """
    filepath = os.path.join(feconf.FRONTEND_TEMPLATES_DIR, filename)
    with open(filepath, 'r', encoding='utf-8') as f:
        html_text = f.read()
    return html_text


# Here we use type Any because the values argument is a dict of template
# variables whose values can be of any JSON-serializable type (bools,
# strings, nested containers etc.), which are substituted into the template.
def render_html_response(
    response: webapp2.Response,
    filename: str,
    iframe_restriction: Optional[str] = 'DENY',
    *,
    values: Optional[Dict[str, Any]] = None,
) -> None:
    """Writes the HTML file contents to the response with the Oppia security
    and caching headers.

    Template variable substitution is supported via the ``values``
    argument. Each key in ``values`` is substituted for the corresponding
    ``___KEY___`` marker within the template (e.g. a key of
    ``OPPIA_FEATURE_FLAGS`` replaces every ``___OPPIA_FEATURE_FLAGS___``
    occurrence). Non-string values are JSON-encoded before substitution, so
    containers can be injected into ``<script type="application/json">`` tags.
    This allows server-side data (such as feature flag evaluations) to be
    delivered with the initial page load instead of as a separate request.

    Args:
        response: webapp2.Response. The response object to write to.
        filename: str. The template filepath.
        iframe_restriction: str or None. Possible values are 'DENY' and
            'SAMEORIGIN':

            DENY: Strictly prevents the template to load in an iframe.
            SAMEORIGIN: The template can only be displayed in a frame
                on the same origin as the page itself.
        values: dict|None. A dict of template variables to substitute into
            the template. Keys are matched against ``___KEY___`` markers.
            Defaults to None (no substitution).

    Raises:
        Exception. Invalid iframe restriction value.
    """

    # The 'no-store' must be used to properly invalidate the cache when we
    # deploy a new version, using only 'no-cache' doesn't work properly.
    response.cache_control.no_store = True
    response.cache_control.must_revalidate = True
    response.headers['Strict-Transport-Security'] = (
        'max-age=31536000; includeSubDomains'
    )
    response.headers['X-Content-Type-Options'] = 'nosniff'
    response.headers['X-Xss-Protection'] = '1; mode=block'
    if iframe_restriction is not None:
        if iframe_restriction == 'SAMEORIGIN':
            response.headers['Content-Security-Policy'] = (
                'frame-ancestors \'self\''
            )
        elif iframe_restriction == 'DENY':
            response.headers['Content-Security-Policy'] = (
                'frame-ancestors \'none\''
            )
        else:
            raise Exception(
                'Invalid iframe restriction value: %s' % iframe_restriction
            )

    response.expires = 'Mon, 01 Jan 1990 00:00:00 GMT'
    response.pragma = 'no-cache'
    html = load_template(filename)
    if values:
        for key, value in values.items():
            rendered_value = (
                value if isinstance(value, str) else json.dumps(value)
            )
            html = html.replace('___%s___' % key, rendered_value)
    response.write(html)


class SessionBeginHandler(webapp2.RequestHandler):
    """Handler for creating new authentication sessions."""

    def get(self) -> None:
        """Establishes a new auth session."""
        auth_services.establish_auth_session(self.request, self.response)


class SessionEndHandler(webapp2.RequestHandler):
    """Handler for destroying existing authentication sessions."""

    def get(self) -> None:
        """Destroys an existing auth session."""
        auth_services.destroy_auth_session(self.response)


class UserFacingExceptions:
    """This class contains all the exception class definitions used."""

    class NotLoggedInException(Exception):
        """Error class for users that are not logged in (error code 401)."""

        pass

    class InvalidInputException(Exception):
        """Error class for invalid input on the user side (error code 400)."""

        pass

    class UnauthorizedUserException(Exception):
        """Error class for unauthorized access."""

        pass

    class NotFoundException(Exception):
        """Error class for resource not found error (error code 404)."""

        pass

    class InternalErrorException(Exception):
        """Error class for an internal server side error (error code 500)."""

        pass


class BaseHandler(
    webapp2.RequestHandler,
    Generic[_NormalizedPayloadDictType, _NormalizedRequestDictType],
):
    """Base class for all Oppia handlers."""

    # Whether to check POST and PUT payloads for CSRF tokens prior to
    # processing them. Can be overridden by subclasses if this check is
    # not necessary.
    REQUIRE_PAYLOAD_CSRF_CHECK = True
    # Whether to redirect requests corresponding to a logged-in user who has
    # not completed signup in to the signup page. This ensures that logged-in
    # users have agreed to the latest terms.
    REDIRECT_UNFINISHED_SIGNUPS = True

    # What format the get method returns when exception raised, json or html.
    GET_HANDLER_ERROR_RETURN_TYPE = feconf.HANDLER_TYPE_HTML
    POST_HANDLER_ERROR_RETURN_TYPE = feconf.HANDLER_TYPE_JSON
    PUT_HANDLER_ERROR_RETURN_TYPE = feconf.HANDLER_TYPE_JSON
    DELETE_HANDLER_ERROR_RETURN_TYPE = feconf.HANDLER_TYPE_JSON

    # Here we use type Any because the sub-classes of BaseHandler can contain
    # different schemas with different types of values, like str, complex Dicts
    # and etc.
    URL_PATH_ARGS_SCHEMAS: Optional[Dict[str, Any]] = None
    # Here we use type Any because the sub-classes of BaseHandler can contain
    # different schemas with different types of values, like str, complex Dicts
    # and etc.
    HANDLER_ARGS_SCHEMAS: Optional[Dict[str, Any]] = None

    def __init__(  # pylint: disable=super-init-not-called
        self, request: webapp2.Request, response: webapp2.Response
    ) -> None:
        # Set self.request, self.response and self.app.
        self.initialize(request, response)

        self.start_time = utils.get_current_utc_datetime()

        # Here we use type Any because dict 'self.values' is a return dict
        # for the handlers, and different handlers can return different
        # key-value pairs. So, to allow every type of key-value pair, we
        # used Any type here.
        self.values: Dict[str, Any] = {}

        # This try-catch block is intended to log cases where getting the
        # request payload errors with ValueError: Invalid boundary in multipart
        # form: b''. This is done to gather sufficient data to help debug the
        # error if it arises in the future.
        # Malformed JSON is recorded here instead of raised. Handler
        # construction runs before dispatch(), so an exception from __init__
        # never reaches BaseHandler.handle_exception and webapp2 returns 500.
        self.payload_is_malformed = False
        self.payload_is_not_dict = False
        try:
            payload_json_string = self.request.get('payload')
        except ValueError as e:
            logging.error('%s: request %s', e, self.request)
            raise e
        # TODO(#13155): Remove the if-else part once all the handlers have had
        # schema validation implemented.
        if payload_json_string:
            try:
                self.payload = json.loads(payload_json_string)
            except json.JSONDecodeError:
                self.payload = None
                self.payload_is_malformed = True
            else:
                handler_class_name = self.__class__.__name__
                no_schema_handlers = (
                    handler_schema_constants.HANDLER_CLASS_NAMES_WITH_NO_SCHEMA
                )
                if (
                    not isinstance(self.payload, dict)
                    and handler_class_name not in no_schema_handlers
                ):
                    self.payload = None
                    self.payload_is_not_dict = True
        else:
            self.payload = None
        self.iframed = False

        self.user_id = None
        self.username = None
        self.email = None
        self.partially_logged_in = False
        self.user_is_scheduled_for_deletion = False
        self.current_user_is_super_admin = False
        self.normalized_request: Optional[_NormalizedRequestDictType] = None
        self.normalized_payload: Optional[_NormalizedPayloadDictType] = None

        try:
            auth_claims = auth_services.get_auth_claims_from_request(request)
        except auth_domain.StaleAuthSessionError:
            auth_services.destroy_auth_session(self.response)
            self.redirect(user_services.create_login_url(self.request.uri))
            return
        except auth_domain.UserDisabledError:
            auth_services.destroy_auth_session(self.response)
            self.redirect(
                '/logout?redirect_url=%s' % feconf.PENDING_ACCOUNT_DELETION_URL
            )
            return
        except auth_domain.InvalidAuthSessionError:
            logging.exception('User session is invalid!')
            auth_services.destroy_auth_session(self.response)
            self.redirect(user_services.create_login_url(self.request.uri))
            return
        else:
            self.current_user_is_super_admin = (
                auth_claims is not None and auth_claims.role_is_super_admin
            )

        if auth_claims:
            auth_id = auth_claims.auth_id
            user_settings = user_services.get_user_settings_by_auth_id(auth_id)
            if user_settings is None:
                # If the user settings are not yet created and the request leads
                # to signup page create a new user settings. Otherwise logout
                # the not-fully registered user.
                email = auth_claims.email
                if email is None:
                    logging.exception(
                        'No email address was found for the user.'
                    )
                    auth_services.destroy_auth_session(self.response)
                    return
                if 'signup?' in self.request.uri:
                    user_settings = user_services.create_new_user(
                        auth_id, email
                    )
                else:
                    logging.error(
                        'Cannot find user %s with email %s on page %s'
                        % (auth_id, email, self.request.uri)
                    )
                    auth_services.destroy_auth_session(self.response)
                    return

            self.email = user_settings.email
            self.values['user_email'] = user_settings.email
            self.user_id = user_settings.user_id

            if user_settings.deleted:
                self.user_is_scheduled_for_deletion = user_settings.deleted
            elif (
                self.REDIRECT_UNFINISHED_SIGNUPS
                and not user_services.has_fully_registered_account(self.user_id)
            ):
                self.partially_logged_in = True
            else:
                self.username = user_settings.username
                self.values['username'] = self.username
                # In order to avoid too many datastore writes, we do not bother
                # recording a log-in if the current time is sufficiently close
                # to the last log-in time.
                if (
                    user_settings.last_logged_in is None
                    or not utils.are_datetimes_close(
                        utils.get_current_utc_datetime(),
                        user_settings.last_logged_in,
                    )
                ):
                    user_services.record_user_logged_in(self.user_id)

            self.roles = user_settings.roles

        if self.user_id is None:
            self.roles = [feconf.ROLE_ID_GUEST]

        self.user = user_services.get_user_actions_info(self.user_id)

        if not self._is_requested_path_currently_accessible_to_user():
            auth_services.destroy_auth_session(self.response)
            return

        self.values['is_super_admin'] = self.current_user_is_super_admin

    def dispatch(self) -> None:
        """Overrides dispatch method in webapp2 superclass.

        A payload that is not valid JSON is rejected with status 400 before
        the handler method runs.

        Raises:
            Exception. The CSRF token is missing.
            UnauthorizedUserException. The CSRF token is invalid.
        """
        request_split = urllib.parse.urlsplit(self.request.uri)
        # If the request is to the old demo server, redirect it permanently to
        # the new demo server. (Unless it is a cron job or tasks request,
        # because cron job and tasks destination URLs are generated by
        # App Engine and we can't change their destination.)
        if (
            request_split.netloc == 'oppiaserver.appspot.com'
            and not request_split.path.startswith(('/cron/', '/task/'))
        ):
            self.redirect('https://oppiatestserver.appspot.com', permanent=True)
            return

        if (
            not self._is_requested_path_currently_accessible_to_user()
            and request_split.path != '/maintenance'
        ):
            self.redirect('/maintenance')
            return

        if self.user_is_scheduled_for_deletion:
            self.redirect(
                '/logout?redirect_url=%s' % feconf.PENDING_ACCOUNT_DELETION_URL
            )
            return

        if self.partially_logged_in and request_split.path != '/logout':
            if self.GET_HANDLER_ERROR_RETURN_TYPE == feconf.HANDLER_TYPE_JSON:
                self.error(401)
                self.render_json(
                    {
                        'error': (
                            'You must complete signup before accessing this '
                            'resource.'
                        ),
                        'status_code': 401,
                    }
                )
            else:
                self.redirect('/logout?redirect_url=%s' % request_split.path)
            return

        if self.payload is not None and self.REQUIRE_PAYLOAD_CSRF_CHECK:
            try:
                # If user opens a new tab during signup process, the user_id
                # parameter is set to None and this causes the signup session
                # to expire. The code here checks if user is on the signup
                # page and the user_id is None, if that is the case an exception
                # is raised which is handled by the frontend by showing a
                # continue to registration modal.
                if 'signup' in self.request.uri and not self.user_id:
                    raise self.UnauthorizedUserException(
                        'Registration session expired.'
                    )
                csrf_token = self.request.get('csrf_token')
                if not csrf_token:
                    raise self.UnauthorizedUserException(
                        'Missing CSRF token. Changes were not saved. '
                        'Please report this bug.'
                    )

                is_csrf_token_valid = CsrfTokenManager.is_csrf_token_valid(
                    self.user_id, csrf_token
                )

                if not is_csrf_token_valid:
                    raise self.UnauthorizedUserException(
                        'Your session has expired, and unfortunately your '
                        'changes cannot be saved. Please refresh the page.'
                    )
            except Exception as e:
                logging.exception('%s: payload %s', e, self.payload)

                self.handle_exception(e, self.app.debug)
                return

        schema_validation_succeeded = True
        try:
            # Raising in __init__ would skip handle_exception and surface as a
            # 500. The payload is cleared there, so the CSRF check above does
            # not run, and the request is rejected here as invalid input.
            if self.payload_is_malformed:
                raise self.InvalidInputException(
                    'Invalid payload: the payload must be valid JSON.'
                )
            if self.payload_is_not_dict:
                raise self.InvalidInputException(
                    'Invalid payload: the payload must be a valid JSON object.'
                )
            self.validate_and_normalize_args()

        # TODO(#13155): Remove NotImplementedError once all the handlers
        # have had schema validation implemented.
        except (
            NotImplementedError,
            self.InternalErrorException,
            self.InvalidInputException,
        ) as e:
            self.handle_exception(e, self.app.debug)
            schema_validation_succeeded = False
        if not schema_validation_succeeded:
            return

        if not self._handled_as_unsupported_method():
            super().dispatch()

    def validate_and_normalize_args(self) -> None:
        """Validates schema for controller layer handler class arguments.

        Raises:
            InvalidInputException. Schema validation failed.
            NotImplementedError. Schema is not provided in handler class.
        """
        handler_class_name = self.__class__.__name__
        request_method = self.request.environ['REQUEST_METHOD']

        # For HEAD requests, we use the schema of GET handler,
        # because HEAD returns just the handlers of the GET request.
        if request_method == 'HEAD':
            request_method = 'GET'

        url_path_args = self.request.route_kwargs

        if (
            handler_class_name
            in handler_schema_constants.HANDLER_CLASS_NAMES_WITH_NO_SCHEMA
        ):
            # TODO(#13155): Remove this clause once all the handlers have had
            # schema validation implemented.
            if self.URL_PATH_ARGS_SCHEMAS or self.HANDLER_ARGS_SCHEMAS:
                raise self.InternalErrorException(
                    'Remove handler class name from '
                    'HANDLER_CLASS_NAMES_WHICH_STILL_NEED_SCHEMAS'
                )
            return

        handler_args = {}
        payload_arg_keys = []
        request_arg_keys = []
        for arg in self.request.arguments():
            if arg == 'csrf_token':
                # 'csrf_token' has been already validated in the
                # dispatch method.
                pass
            elif arg == 'source':
                source_url = self.request.get('source')
                regex_pattern = r'http[s]?://(?:[a-zA-Z]|[0-9]|[!*\(\),]|(?:%[0-9a-fA-F][0-9a-fA-F]))+'  # pylint: disable=line-too-long
                regex_verified_url = re.findall(regex_pattern, source_url)
                if not regex_verified_url:
                    raise self.InvalidInputException('Not a valid source url.')
            elif arg == 'payload':
                payload_args = self.payload
                if payload_args is not None:
                    payload_arg_keys = list(payload_args.keys())
                    handler_args.update(payload_args)
            else:
                request_arg_keys.append(arg)
                handler_args[arg] = self.request.get(arg)

        # For html handlers, extra args are allowed (to accommodate
        # e.g. utm parameters which are not used by the backend but
        # needed for analytics).
        extra_args_are_allowed = (
            self.GET_HANDLER_ERROR_RETURN_TYPE == feconf.HANDLER_TYPE_HTML
            and request_method == 'GET'
        )

        if self.URL_PATH_ARGS_SCHEMAS is None:
            raise NotImplementedError(
                'Missing schema for url path args in %s handler class.'
                % (handler_class_name)
            )

        schema_for_url_path_args = self.URL_PATH_ARGS_SCHEMAS
        self.request.route_kwargs, errors = (
            payload_validator.validate_arguments_against_schema(
                url_path_args, schema_for_url_path_args, extra_args_are_allowed
            )
        )

        if errors:
            raise self.InvalidInputException(
                'At \'%s\' these errors are happening:\n%s'
                % (self.request.uri, '\n'.join(errors))
            )

        # This check ensures that if a request method is not defined
        # in the handler class then schema validation will not raise
        # NotImplementedError for that corresponding request method.
        if request_method in ['GET', 'POST', 'PUT', 'DELETE'] and not hasattr(
            self.__class__, request_method.lower()
        ):
            return

        try:
            if self.HANDLER_ARGS_SCHEMAS is None:
                raise Exception(
                    'No \'HANDLER_ARGS_SCHEMAS\' Found for the '
                    'handler class: %s' % handler_class_name
                )
            schema_for_request_method = self.HANDLER_ARGS_SCHEMAS[
                request_method
            ]
        except Exception as e:
            raise NotImplementedError(
                'Missing schema for %s method in %s handler class.'
                % (request_method, handler_class_name)
            ) from e

        allow_string_to_bool_conversion = request_method in ['GET', 'DELETE']
        normalized_arg_values, errors = (
            payload_validator.validate_arguments_against_schema(
                handler_args,
                schema_for_request_method,
                extra_args_are_allowed,
                allow_string_to_bool_conversion,
            )
        )

        normalized_payload = {
            arg: normalized_arg_values.get(arg) for arg in payload_arg_keys
        }
        normalized_request = {
            arg: normalized_arg_values.get(arg) for arg in request_arg_keys
        }

        # The following keys are absent in request/payload but present in
        # normalized_arg_values because these args are populated from their
        # default_value provided in the schema.
        keys_that_correspond_to_default_values = list(
            set(normalized_arg_values.keys())
            - set(payload_arg_keys + request_arg_keys)
        )
        # Populate the payload/request with the default args before passing
        # execution onwards to the handler.
        for arg in keys_that_correspond_to_default_values:
            if request_method in ['GET', 'DELETE']:
                normalized_request[arg] = normalized_arg_values.get(arg)
            else:
                normalized_payload[arg] = normalized_arg_values.get(arg)

        # Here we use MyPy ignore because 'normalized_payload' is of
        # Dict[str, Any] type, whereas 'self.normalized_payload' is a Generic
        # type whose type can be decided while defining sub-classes. So, Due
        # to this mismatch in types MyPy throws an error. Thus, to silence the
        # error, we used type ignore here.
        self.normalized_payload = normalized_payload  # type: ignore[assignment]
        # Here we use MyPy ignore because 'normalized_request' is of
        # Dict[str, Any] type, whereas 'self.normalized_request' is a Generic
        # type whose type can be decided while defining sub-classes. So, Due
        # to this mismatch in types MyPy throws an error. Thus, to silence the
        # error, we used type ignore here.
        self.normalized_request = normalized_request  # type: ignore[assignment]

        # Here we use MyPy ignore because here we assigning RaiseErrorOnGet's
        # instance to a 'get' method, and according to MyPy assignment to a
        # method is not allowed.
        self.request.get = RaiseErrorOnGet(  # type: ignore[assignment]
            'Use self.normalized_request instead of self.request.'
        ).get
        self.payload = RaiseErrorOnGet(
            'Use self.normalized_payload instead of self.payload.'
        )

        if errors:
            raise self.InvalidInputException(
                'At \'%s\' these errors are happening:\n%s'
                % (self.request.uri, '\n'.join(errors))
            )

    @property
    def current_user_is_site_maintainer(self) -> bool:
        """Returns whether the current user is a site maintainer.

        A super admin or release coordinator is also a site maintainer.

        Returns:
            bool. Whether the current user is a site maintainer.
        """
        return (
            self.current_user_is_super_admin
            or feconf.ROLE_ID_RELEASE_COORDINATOR in self.roles
        )

    def _is_requested_path_currently_accessible_to_user(self) -> bool:
        """Checks whether the requested path is currently accessible to user.

        Returns:
            bool. Whether the requested path is currently accessible to user.
        """
        return (
            self.request.path in AUTH_HANDLER_PATHS
            or not feconf.ENABLE_MAINTENANCE_MODE
            or self.current_user_is_site_maintainer
        )

    def _handled_as_unsupported_method(self) -> bool:
        """Responds with Oppia's 404 if this handler lacks the requested
        HTTP method.

        Returns:
            bool. Whether the request was handled as an unsupported method.
        """
        http_method = self.request.method.lower()
        if http_method in ('get', 'post', 'put', 'delete') and not hasattr(
            self.__class__, http_method
        ):
            self._handle_unsupported_method(http_method)
            return True
        return False

    def _handle_unsupported_method(self, method_name: str) -> None:
        """Responds with Oppia's 404 for an HTTP method this handler lacks.

        Args:
            method_name: str. Lowercase HTTP method name.
        """
        if method_name == 'get':
            logging.warning('Invalid URL requested: %s', self.request.uri)
            self.error(404)
            values: ResponseValueDict = {
                'error': 'Could not find the resource %s.' % self.request.uri,
                'status_code': 404,
            }
            self._render_exception(values)
        else:
            self.handle_exception(self.NotFoundException(), self.app.debug)

    # Here we use type Any because the sub-classes of 'Basehandler' can have
    # 'head' method with different number of arguments and types.
    def head(self, *args: Any, **kwargs: Any) -> None:
        """Handles HEAD requests as GET, minus the body (RFC 9110 9.3.2).
        If GET is not supported, responds with 405 and an accurate Allow
        header.
        """
        if not hasattr(self.__class__, 'get'):
            allowed = [
                method.upper()
                for method in ('get', 'post', 'put', 'delete')
                if hasattr(self.__class__, method)
            ]
            self.error(405)
            self._render_exception(
                {
                    'error': 'Invalid method HEAD for %s'
                    % self.__class__.__name__,
                    'status_code': 405,
                }
            )
            self.response.headers['Allow'] = ', '.join(allowed)
            return
        getattr(self, 'get')(*args, **kwargs)

    # TODO(#16539): Once all the places are fixed with the type of value
    # that is rendered to JSON, then please remove Sequence[Mapping[str, Any]]
    # from render_json's argument type.
    # Here we use type Any because the argument 'values' can accept various
    # kinds of dictionaries that needs to be sent as a JSON response.
    def render_json(
        self, values: Union[str, Sequence[Mapping[str, Any]], Mapping[str, Any]]
    ) -> None:
        """Prepares JSON response to be sent to the client.

        Args:
            values: str|dict. The key-value pairs to encode in the
                JSON response.
        """
        self.response.content_type = 'application/json; charset=utf-8'
        self.response.headers['Content-Disposition'] = (
            'attachment; filename="oppia-attachment.txt"'
        )
        self.response.headers['Strict-Transport-Security'] = (
            'max-age=31536000; includeSubDomains'
        )
        self.response.headers['X-Content-Type-Options'] = 'nosniff'
        self.response.headers['X-Xss-Protection'] = '1; mode=block'

        json_output = json.dumps(values, cls=utils.JSONEncoderForHTML)
        # Write expects bytes, thus we need to encode the JSON output.
        self.response.write(
            b'%s%s' % (feconf.XSSI_PREFIX, json_output.encode('utf-8'))
        )

    def render_downloadable_file(
        self, file: io.BytesIO, filename: str, content_type: str
    ) -> None:
        """Prepares downloadable content to be sent to the client.

        Args:
            file: BytesIO. The data of the downloadable file.
            filename: str. The name of the file to be rendered.
            content_type: str. The type of file to be rendered.
        """
        self.response.headers['Content-Type'] = content_type
        self.response.headers['Content-Disposition'] = (
            'attachment; filename=%s' % filename
        )
        self.response.charset = 'utf-8'
        # Here we use MyPy ignore because according to MyPy super can
        # accept 'super class and self' as arguments but here we are passing
        # 'webapp2.Response, and self.response' which confuses MyPy about the
        # typing of super, and due to this MyPy is unable to recognize the
        # 'write' method and throws an error. This change in arguments is
        # done because we use 'super' method in order to bypass the write
        # method in webapp2.Response, since webapp2.Response doesn't support
        # writing bytes.
        super(webapp2.Response, self.response).write(file.getvalue())  # type: ignore[misc] # pylint: disable=bad-super-call

    # Here we use type Any because the values dict is a generic substitution
    # map for template variables, and its values can be either plain strings
    # or arbitrary serializable objects (e.g. evaluated feature flags), which
    # are JSON-encoded before substitution.
    def render_template(
        self,
        filepath: str,
        iframe_restriction: Optional[str] = 'DENY',
        *,
        values: Optional[Dict[str, Any]] = None,
    ) -> None:
        """Prepares an HTML response to be sent to the client.

        Template variable substitution is supported via the ``values``
        argument. Each key in ``values`` is substituted for the corresponding
        ``___KEY___`` marker within the template (e.g. a key of
        ``feature_flags`` replaces every ``___feature_flags___`` occurrence).
        Non-string values are JSON-encoded before substitution, so containers
        can be injected into ``<script type="application/json">`` tags. This
        allows server-side data (such as feature flag evaluations) to be
        delivered with the initial page load instead of as a separate request.

        Args:
            filepath: str. The template filepath.
            iframe_restriction: str or None. Possible values are
                'DENY' and 'SAMEORIGIN':

                DENY: Strictly prevents the template to load in an iframe.
                SAMEORIGIN: The template can only be displayed in a frame
                    on the same origin as the page itself.
            values: dict|None. A dict of template variables to substitute into
                the template. Keys are matched against ``___KEY___`` markers.
                Defaults to None (no substitution).

        Raises:
            Exception. Invalid iframe restriction value.
        """

        render_html_response(
            self.response,
            filepath,
            iframe_restriction,
            values=values,
        )

    def _render_exception_json_or_html(
        self, return_type: str, values: ResponseValueDict
    ) -> None:
        """Renders an error page, or an error JSON response.

        Args:
            return_type: str. Indicator to return JSON or HTML.
            values: dict. The key-value pairs to include in the response.
        """

        method = self.request.environ['REQUEST_METHOD']

        if return_type == feconf.HANDLER_TYPE_HTML and method == 'GET':
            self.values.update(values)
            if values['status_code'] == 404:
                # Only 404 routes can be handled with angular router as it only
                # has access to the path, not to the status code.
                # That's why 404 status code is treated differently.
                feature_flags = (
                    feature_flag_services.evaluate_all_feature_flag_configs(
                        self.user_id
                    )
                )
                self.render_template(
                    'oppia-root.mainpage.html',
                    values={'OPPIA_FEATURE_FLAGS': feature_flags},
                )
        else:
            if return_type not in (
                feconf.HANDLER_TYPE_JSON,
                feconf.HANDLER_TYPE_DOWNLOADABLE,
            ):
                logging.warning(
                    'Not a recognized return type: defaulting to render JSON.'
                )
            self.render_json(values)

    def _render_exception(self, values: ResponseValueDict) -> None:
        """Renders an error page, or an error JSON response.

        Args:
            values: dict. The key-value pairs to include in the response.
        """
        # The error codes here should be in sync with the error pages
        # generated via angular cli.
        assert values['status_code'] in [400, 401, 404, 405, 500]
        method = self.request.environ['REQUEST_METHOD']

        if method == 'GET':
            self._render_exception_json_or_html(
                self.GET_HANDLER_ERROR_RETURN_TYPE, values
            )
        elif method == 'POST':
            self._render_exception_json_or_html(
                self.POST_HANDLER_ERROR_RETURN_TYPE, values
            )
        elif method == 'PUT':
            self._render_exception_json_or_html(
                self.PUT_HANDLER_ERROR_RETURN_TYPE, values
            )
        elif method == 'DELETE':
            self._render_exception_json_or_html(
                self.DELETE_HANDLER_ERROR_RETURN_TYPE, values
            )
        else:
            logging.warning('Not a recognized request method.')
            self._render_exception_json_or_html(
                feconf.HANDLER_TYPE_JSON, values
            )

    def _log_exception_message(
        self, exception_type: str, log_type: LogType, error_message: str
    ) -> None:
        """Logs exception details.

        Args:
            exception_type: str. Name of the exception.
            log_type: LogType. Log level ('warning', 'exception').
            error_message: str. Detailed error message.

        Raises:
            Exception. Invalid log type value.
        """

        handler_class_name = self.__class__.__name__
        request_method = self.request.environ['REQUEST_METHOD']
        url = self.request.uri

        # Stack traces are only included for unexpected server errors
        # (LogType.EXCEPTION). Expected, user-facing exceptions such as
        # NotFoundException and NotLoggedInException use LogType.WARNING and
        # should never produce a full traceback in the logs.
        if log_type == LogType.EXCEPTION:
            stack_trace_section = 'Stack Trace: \n%s\n' % traceback.format_exc()
        else:
            stack_trace_section = ''

        msg = (
            '\n\n%s: %s\n\n'
            '%s'
            'URL requested: %s\n'
            'Request method: %s\n'
            'Handler class name: %s\n'
            % (
                exception_type,
                error_message,
                stack_trace_section,
                url,
                request_method,
                handler_class_name,
            )
        )

        if log_type == LogType.WARNING:
            logging.warning(msg)
        elif log_type == LogType.EXCEPTION:
            logging.exception(msg)
        else:
            raise Exception('Invalid log type value: %s' % log_type)

    def handle_exception(
        self, exception: BaseException, unused_debug_mode: bool
    ) -> None:
        """Overwrites the default exception handler.

        Args:
            exception: Exception. The exception that was thrown.
            unused_debug_mode: bool. True if the web application is running
                in debug mode.
        """
        handler_class_name = self.__class__.__name__
        request_method = self.request.environ['REQUEST_METHOD']
        exception_type = type(exception).__name__
        if isinstance(exception, self.NotLoggedInException):
            # This checks if the response should be JSON or HTML.
            # For GET requests, there is no payload, so we check against
            # GET_HANDLER_ERROR_RETURN_TYPE.
            # Otherwise, we check whether self.payload exists.

            # This check is to avoid throwing of 401 when payload doesn't
            # exists and self.payload is replaced by RaiseErrorOnGet object.
            # TODO(#13155): Change this to self.normalized_payload
            #  once schema is implemented for all handlers.
            payload_exists = self.payload is not None and not isinstance(
                self.payload, RaiseErrorOnGet
            )
            self._log_exception_message(
                exception_type, LogType.WARNING, 'Unauthenticated user'
            )
            if (
                payload_exists
                or self.GET_HANDLER_ERROR_RETURN_TYPE
                == feconf.HANDLER_TYPE_JSON
            ):
                self.error(401)
                values: ResponseValueDict = {
                    'error': 'You must be logged in to access this resource.',
                    'status_code': 401,
                }
                self._render_exception(values)
            else:
                self.redirect(user_services.create_login_url(self.request.uri))
            return

        if isinstance(exception, self.NotFoundException):
            self._log_exception_message(
                exception_type, LogType.WARNING, 'Invalid URL requested'
            )
            self.error(404)
            values = {
                'error': 'Could not find the resource %s.' % self.request.uri,
                'status_code': 404,
            }
            self._render_exception(values)
            return

        if isinstance(exception, self.UnauthorizedUserException):
            self._log_exception_message(
                exception_type, LogType.WARNING, 'Unauthorized user'
            )
            self.error(401)
            values = {'error': str(exception), 'status_code': 401}
            self._render_exception(values)
            return

        if isinstance(exception, self.InvalidInputException):
            self._log_exception_message(
                exception_type, LogType.WARNING, 'Invalid input'
            )
            self.error(400)
            values = {'error': str(exception), 'status_code': 400}
            self._render_exception(values)
            return

        if isinstance(exception, self.InternalErrorException):
            self._log_exception_message(
                exception_type, LogType.EXCEPTION, 'Internal error raised'
            )
            self.error(500)
            values = {'error': str(exception), 'status_code': 500}
            self._render_exception(values)
            return

        if isinstance(exception, TypeError):
            self._log_exception_message(
                exception_type, LogType.EXCEPTION, 'Exception raised'
            )
            self.error(405)
            values = {
                'error': 'Invalid method %s for %s'
                % (request_method, handler_class_name),
                'status_code': 405,
            }
            self._render_exception(values)
            return

        self._log_exception_message(
            exception_type, LogType.EXCEPTION, 'Exception raised'
        )
        self.error(500)
        values = {'error': str(exception), 'status_code': 500}
        self._render_exception(values)

    InternalErrorException = UserFacingExceptions.InternalErrorException
    InvalidInputException = UserFacingExceptions.InvalidInputException
    NotLoggedInException = UserFacingExceptions.NotLoggedInException
    NotFoundException = UserFacingExceptions.NotFoundException
    UnauthorizedUserException = UserFacingExceptions.UnauthorizedUserException


class Error404Handler(BaseHandler[Dict[str, str], Dict[str, str]]):
    """Handles 404 errors."""

    pass


class RaiseErrorOnGet:
    """Class that will throw a ValueError when the get function is invoked."""

    def __init__(self, message: str) -> None:
        self.error_message = message

    # Here we use type Any because the 'get' method can accept arbitrary number
    # of arguments with different types.
    def get(self, *args: Any, **kwargs: Any) -> None:
        """Raises an error when invoked."""
        raise ValueError(self.error_message)


class CsrfTokenManager:
    """Manages page/user tokens in memcache to protect against CSRF."""

    # Max age of the token (48 hours).
    _CSRF_TOKEN_AGE_SECS: Final = 60 * 60 * 48
    # Default user id for non-logged-in users.
    _USER_ID_DEFAULT: Final = 'non_logged_in_user'

    @classmethod
    def _create_token(
        cls,
        user_id: Optional[str],
        issued_on: float,
        nonce: Optional[str] = None,
    ) -> str:
        """Creates a new CSRF token.

        Args:
            user_id: str|None. The user_id for which the token is generated.
            issued_on: float. The timestamp at which the token was issued.
            nonce: str|None. A token that is never reused to prevent reply
                attacks. This argument should only be provided when validating a
                received CSRF token, in which case the nonce in the received
                token should be provided here.

        Returns:
            str. The generated CSRF token.
        """
        # The token has 4 parts: hash of the actor user id, hash of the page
        # name, hash of the time issued and plain text of the time issued.

        if user_id is None:
            user_id = cls._USER_ID_DEFAULT

        # Round time to seconds.
        issued_on_str = str(int(issued_on))

        # Generate a nonce (number used once) to ensure that even two
        # consecutive calls to the same endpoint in the same second generate
        # different tokens. Note that this nonce is just for anti-collision
        # purposes, so it's okay that the nonce is stored in the CSRF token and
        # therefore can be controlled by an attacker. See OWASP guidance here:
        # https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html#signed-double-submit-cookie.
        if nonce is None:
            nonce = base64.urlsafe_b64encode(os.urandom(20)).decode('utf-8')

        digester = hmac.new(
            key=auth_services.get_csrf_secret_value().encode('utf-8'),
            digestmod='sha256',
        )
        digester.update(user_id.encode('utf-8'))
        digester.update(b':')
        digester.update(issued_on_str.encode('utf-8'))
        digester.update(b':')
        digester.update(nonce.encode('utf-8'))

        digest = digester.digest()
        # The b64encode returns bytes, so we first need to decode the returned
        # bytes to string.
        token = '%s/%s/%s' % (
            issued_on_str,
            nonce,
            base64.urlsafe_b64encode(digest).decode('utf-8'),
        )

        return token

    @classmethod
    def _get_current_time(cls) -> float:
        """Returns the current server time.

        Returns:
            float. The time in seconds as floating point number.
        """
        return time.time()

    @classmethod
    def create_csrf_token(cls, user_id: Optional[str]) -> str:
        """Creates a CSRF token for the given user_id.

        Args:
            user_id: str|None. The user_id for whom the token is generated.

        Returns:
            str. The generated CSRF token.
        """
        return cls._create_token(user_id, cls._get_current_time())

    @classmethod
    def is_csrf_token_valid(cls, user_id: Optional[str], token: str) -> bool:
        """Validates a given CSRF token.

        Args:
            user_id: str|None. The user_id to validate the CSRF token against.
            token: str. The CSRF token to validate.

        Returns:
            bool. Whether the given CSRF token is valid.
        """
        try:
            parts = token.split('/')
            if len(parts) != 3:
                return False

            issued_on = int(parts[0])
            age = cls._get_current_time() - issued_on
            if age > cls._CSRF_TOKEN_AGE_SECS:
                return False

            nonce = parts[1]

            authentic_token = cls._create_token(user_id, issued_on, nonce)
            if hmac.compare_digest(
                authentic_token.encode('utf-8'), token.encode('utf-8')
            ):
                return True

            return False
        except Exception:
            return False


class CsrfTokenHandler(BaseHandler[Dict[str, str], Dict[str, str]]):
    """Handles sending CSRF tokens to the frontend."""

    GET_HANDLER_ERROR_RETURN_TYPE = feconf.HANDLER_TYPE_JSON
    REDIRECT_UNFINISHED_SIGNUPS = False
    URL_PATH_ARGS_SCHEMAS: Dict[str, str] = {}
    HANDLER_ARGS_SCHEMAS: Dict[str, Dict[str, str]] = {'GET': {}}

    def get(self) -> None:
        """Handles GET requests."""
        csrf_token = CsrfTokenManager.create_csrf_token(self.user_id)
        self.render_json(
            {
                'token': csrf_token,
            }
        )
