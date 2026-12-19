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

"""Registry for Android-only platform parameters."""

from __future__ import annotations

from core import feconf
from core.domain import (
    android_platform_parameter_domain,
    android_platform_parameter_list,
    caching_services,
)
from core.platform import models

from typing import Dict, List, Optional

MYPY = False
if MYPY:  # pragma: no cover
    from mypy_imports import config_models

(config_models,) = models.Registry.import_models([models.Names.CONFIG])


class Registry:
    """Registry of Android-only platform parameters."""

    parameter_registry: Dict[
        str, android_platform_parameter_domain.AndroidPlatformParameter
    ] = {}

    @classmethod
    def create_platform_parameter(
        cls,
        name: android_platform_parameter_list.ParamName,
        description: str,
        data_type: str,
        default_value: android_platform_parameter_domain.AndroidPlatformDataTypes,
    ) -> android_platform_parameter_domain.AndroidPlatformParameter:
        """Creates and registers an Android platform parameter.

        Args:
            name: ParamName. The parameter name.
            description: str. The parameter description.
            data_type: str. The parameter data type.
            default_value: AndroidPlatformDataTypes. The default value.

        Returns:
            AndroidPlatformParameter. The created parameter.
        """
        parameter = android_platform_parameter_domain.AndroidPlatformParameter(
            name.value,
            description,
            data_type,
            [],
            feconf.CURRENT_ANDROID_PLATFORM_PARAMETER_RULE_SCHEMA_VERSION,
            default_value,
        )
        cls.init_platform_parameter(parameter.name, parameter)
        return parameter

    @classmethod
    def _get_registered_name(cls, name: str) -> Optional[str]:
        """Returns the registered string name for a name.

        Args:
            name: str. The name to look up.

        Returns:
            str|None. The registered name, or None if it is not registered.
        """
        for (
            registered_name
        ) in android_platform_parameter_list.ALL_ANDROID_PLATFORM_PARAMS_LIST:
            registered_name_value = (
                registered_name.value
                if hasattr(registered_name, 'value')
                else registered_name
            )
            if registered_name_value == name:
                return registered_name_value
        return None

    @classmethod
    def init_platform_parameter(
        cls,
        name: str,
        instance: android_platform_parameter_domain.AndroidPlatformParameter,
    ) -> None:
        """Registers a default Android platform parameter.

        Args:
            name: str. The parameter name.
            instance: AndroidPlatformParameter. The default parameter.

        Raises:
            Exception. A parameter with the same name is already registered.
        """
        if name in cls.parameter_registry:
            raise Exception('Parameter with name %s already exists.' % name)
        cls.parameter_registry[name] = instance

    @classmethod
    def init_platform_parameter_from_dict(
        cls,
        parameter_dict: android_platform_parameter_domain.AndroidPlatformParameterDict,
    ) -> android_platform_parameter_domain.AndroidPlatformParameter:
        """Creates and registers an Android platform parameter from a dict.

        Args:
            parameter_dict: dict. The Android platform parameter representation.

        Returns:
            AndroidPlatformParameter. The registered parameter.
        """
        parameter = android_platform_parameter_domain.AndroidPlatformParameter.from_dict(
            parameter_dict
        )
        cls.init_platform_parameter(parameter.name, parameter)
        return parameter

    @classmethod
    def load_platform_parameter_from_memcache(
        cls, name: str
    ) -> Optional[android_platform_parameter_domain.AndroidPlatformParameter]:
        """Loads an Android platform parameter from memcache.

        Args:
            name: str. The parameter name.

        Returns:
            AndroidPlatformParameter|None. The cached parameter, if present.
        """
        return caching_services.get_multi(
            caching_services.CACHE_NAMESPACE_ANDROID_PLATFORM_PARAMETER,
            None,
            [name],
        ).get(name)

    @classmethod
    def load_platform_parameter_from_storage(
        cls, name: str
    ) -> Optional[android_platform_parameter_domain.AndroidPlatformParameter]:
        """Loads an Android platform parameter from Datastore.

        Args:
            name: str. The parameter name.

        Returns:
            AndroidPlatformParameter|None. The stored parameter, if present.
        """
        parameter_model = config_models.AndroidPlatformParameterConfigModel.get(
            name, strict=False
        )
        if parameter_model is None:
            return None

        default_parameter = cls.parameter_registry.get(name)
        if default_parameter is None:
            default_parameter = android_platform_parameter_domain.AndroidPlatformParameter(
                name,
                '',
                (
                    android_platform_parameter_domain.AndroidPlatformParameter.DATA_TYPE_BY_DEFAULT_TYPE.get(
                        type(parameter_model.default_value), ''
                    )
                ),
                [],
                parameter_model.rule_schema_version,
                parameter_model.default_value,
            )
        default_value = (
            parameter_model.default_value
            if parameter_model.default_value is not None
            else default_parameter.default_value
        )
        return android_platform_parameter_domain.AndroidPlatformParameter.from_dict(
            {
                'name': default_parameter.name,
                'description': default_parameter.description,
                'data_type': default_parameter.data_type,
                'rules': parameter_model.rules,
                'rule_schema_version': (parameter_model.rule_schema_version),
                'default_value': default_value,
            }
        )

    @classmethod
    def get_platform_parameter(
        cls, name: str
    ) -> android_platform_parameter_domain.AndroidPlatformParameter:
        """Returns the Android platform parameter with the given name.

        Args:
            name: str. The parameter name.

        Returns:
            AndroidPlatformParameter. The requested parameter.

        Raises:
            Exception. The parameter name is not registered.
        """
        registered_name = cls._get_registered_name(name)
        if registered_name is None:
            raise Exception('Android platform parameter not found: %s.' % name)

        cached_parameter = cls.load_platform_parameter_from_memcache(name)
        if cached_parameter is not None:
            return cached_parameter

        parameter = cls.load_platform_parameter_from_storage(name)
        if parameter is None:
            if name not in cls.parameter_registry:
                data_type = (
                    'number'
                    if ('version' in name or 'api_level' in name)
                    else 'string'
                )
                parameter = android_platform_parameter_domain.AndroidPlatformParameter(
                    name,
                    '',
                    data_type,
                    [],
                    (
                        feconf.CURRENT_ANDROID_PLATFORM_PARAMETER_RULE_SCHEMA_VERSION
                    ),
                    0 if data_type == 'number' else '',
                )
            else:
                parameter = cls.parameter_registry[name]

        caching_services.set_multi(
            caching_services.CACHE_NAMESPACE_ANDROID_PLATFORM_PARAMETER,
            None,
            {name: parameter},
        )
        return parameter

    @classmethod
    def update_platform_parameter(
        cls,
        name: str,
        committer_id: str,
        commit_message: str,
        new_rules: List[
            android_platform_parameter_domain.AndroidPlatformParameterRule
        ],
        default_value: android_platform_parameter_domain.AndroidPlatformDataTypes,
    ) -> None:
        """Updates an Android platform parameter.

        Args:
            name: str. The parameter name.
            committer_id: str. The committer ID.
            commit_message: str. The commit message.
            new_rules: list(AndroidPlatformParameterRule). New rules.
            default_value: AndroidPlatformDataTypes. The new default value.

        Raises:
            Exception. The parameter name is not registered.
            ValidationError. The updated parameter is invalid.
        """
        param = cls.get_platform_parameter(name)
        new_rule_dicts = [rule.to_dict() for rule in new_rules]
        param_dict = param.to_dict()
        param_dict['rules'] = new_rule_dicts
        param_dict['default_value'] = default_value
        updated_param = android_platform_parameter_domain.AndroidPlatformParameter.from_dict(
            param_dict
        )
        updated_param.validate()

        model_instance = cls._to_platform_parameter_model(param)
        param.set_rules(new_rules)
        param.set_default_value(default_value)
        cls.parameter_registry[param.name] = param

        model_instance.rules = [rule.to_dict() for rule in param.rules]
        model_instance.default_value = default_value
        model_instance.commit(
            committer_id,
            commit_message,
            [
                {
                    'cmd': (
                        android_platform_parameter_domain.AndroidPlatformParameterChange.CMD_EDIT_RULES
                    ),
                    'new_rules': new_rule_dicts,
                    'default_value': default_value,
                }
            ],
        )
        caching_services.delete_multi(
            caching_services.CACHE_NAMESPACE_ANDROID_PLATFORM_PARAMETER,
            None,
            [name],
        )

    @classmethod
    def get_all_platform_parameters(
        cls,
    ) -> List[android_platform_parameter_domain.AndroidPlatformParameter]:
        """Returns all registered Android platform parameters.

        Returns:
            list(AndroidPlatformParameter). All registered parameters.
        """
        parameters = []
        for (
            registered_name
        ) in android_platform_parameter_list.ALL_ANDROID_PLATFORM_PARAMS_LIST:
            name = (
                registered_name.value
                if hasattr(registered_name, 'value')
                else registered_name
            )
            parameters.append(cls.get_platform_parameter(name))
        return parameters

    @classmethod
    def _to_platform_parameter_model(
        cls,
        param: android_platform_parameter_domain.AndroidPlatformParameter,
    ) -> config_models.AndroidPlatformParameterConfigModel:
        """Returns the storage model for an Android platform parameter.

        Args:
            param: AndroidPlatformParameter. The parameter domain object.

        Returns:
            AndroidPlatformParameterConfigModel. The corresponding model.
        """
        model_instance = config_models.AndroidPlatformParameterConfigModel.get(
            param.name, strict=False
        )
        if model_instance is None:
            model_instance = config_models.AndroidPlatformParameterConfigModel.create(
                param.name,
                [rule.to_dict() for rule in param.rules],
                feconf.CURRENT_ANDROID_PLATFORM_PARAMETER_RULE_SCHEMA_VERSION,
                param.default_value,
            )
        return model_instance


# Android platform parameters should be defined here.
Registry.create_platform_parameter(
    android_platform_parameter_list.ParamName.AUTOMATIC_UPDATE_TOPIC_SETTING,
    'Whether topics are automatically updated.',
    'boolean',
    False,
)
Registry.create_platform_parameter(
    android_platform_parameter_list.ParamName.SPLASH_SCREEN_WELCOME_MSG,
    'Whether to show the splash screen welcome message.',
    'boolean',
    False,
)
Registry.create_platform_parameter(
    android_platform_parameter_list.ParamName.SYNC_UP_WORKER_TIME_PERIOD_IN_HOURS,
    'Time period in hours after which platform parameters are synced.',
    'number',
    12,
)
Registry.create_platform_parameter(
    android_platform_parameter_list.ParamName.CACHE_LATEX_RENDERING,
    'Whether LaTeX rendering is cached using Glide.',
    'boolean',
    True,
)
Registry.create_platform_parameter(
    android_platform_parameter_list.ParamName.PERFORMANCE_METRICS_COLLECTION_UPLOAD_TIME_INTERVAL_IN_MINUTES,
    'Upload interval in minutes for previously recorded performance metrics.',
    'number',
    15,
)
Registry.create_platform_parameter(
    android_platform_parameter_list.ParamName.PERFORMANCE_METRICS_COLLECTION_HIGH_FREQUENCY_TIME_INTERVAL_IN_MINUTES,
    'High-frequency performance metrics recording interval in minutes.',
    'number',
    15,
)
Registry.create_platform_parameter(
    android_platform_parameter_list.ParamName.PERFORMANCE_METRICS_COLLECTION_LOW_FREQUENCY_TIME_INTERVAL_IN_MINUTES,
    'Low-frequency performance metrics recording interval in minutes.',
    'number',
    1440,
)
Registry.create_platform_parameter(
    android_platform_parameter_list.ParamName.OPTIONAL_APP_UPDATE_VERSION_CODE,
    'Version code of the latest optional app update.',
    'number',
    0,
)
Registry.create_platform_parameter(
    android_platform_parameter_list.ParamName.FORCED_APP_UPDATE_VERSION_CODE,
    'Version code of the latest forced app update.',
    'number',
    0,
)
Registry.create_platform_parameter(
    android_platform_parameter_list.ParamName.LOWEST_SUPPORTED_API_LEVEL,
    'Lowest supported Android API level.',
    'number',
    19,
)
Registry.create_platform_parameter(
    android_platform_parameter_list.ParamName.NPS_SURVEY_GRACE_PERIOD_IN_DAYS,
    'Grace period in days between NPS surveys.',
    'number',
    30,
)
Registry.create_platform_parameter(
    android_platform_parameter_list.ParamName.NPS_SURVEY_MINIMUM_AGGREGATE_LEARNING_TIME_IN_A_TOPIC_IN_MINUTES,
    'Minimum aggregate learning time in a topic before an NPS survey.',
    'number',
    5,
)
