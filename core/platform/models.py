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

"""Interface for storage model switching."""

from __future__ import annotations

import importlib
import inspect
from types import ModuleType  # pylint: disable=import-only-modules

from core import feconf
from core.constants import constants

from typing import TYPE_CHECKING, Dict, Final, List, Tuple, Type

if TYPE_CHECKING:  # pragma: no cover
    from mypy_imports import base_models

# Constant for valid model names.
Names = feconf.ValidModelNames

# Types of deletion policies. The pragma comment is needed because Enums are
# evaluated as classes in Python and they should use PascalCase, but using
# UPPER_CASE seems more appropriate here.


MODULES_WITH_PSEUDONYMIZABLE_CLASSES = (  # pylint: disable=invalid-name
    Names.APP_FEEDBACK_REPORT,
    Names.BLOG,
    Names.CERTIFICATE_ASSESSMENT_OFFERING,
    Names.COLLECTION,
    Names.CONFIG,
    Names.EXPLORATION,
    Names.FEEDBACK,
    Names.GENERAL_FEEDBACK,
    Names.QUESTION,
    Names.SKILL,
    Names.STORY,
    Names.SUBTOPIC,
    Names.SUGGESTION,
    Names.TOPIC,
)

GAE_PLATFORM = 'gae'


class Platform:
    """A base class for platform-specific imports related to GAE."""

    @classmethod
    def import_models(
        cls, unused_model_names: List[Names]
    ) -> Tuple[ModuleType, ...]:
        """An abstract method that should be implemented on inherited
        classes.

        Raises:
            NotImplementedError. The method is not overwritten in derived
                classes.
        """
        raise NotImplementedError(
            'import_models() method is not overwritten in derived classes'
        )


class _Gae(Platform):
    """Provides platform-specific imports related to
    GAE (Google App Engine).
    """

    _MODEL_NAME_TO_MODULE_PATH: Final[Dict[Names, str]] = {
        Names.ACTIVITY: 'core.storage.activity.gae_models',
        Names.APP_FEEDBACK_REPORT: (
            'core.storage.app_feedback_report.gae_models'
        ),
        Names.AUDIT: 'core.storage.audit.gae_models',
        Names.AUTH: 'core.storage.auth.gae_models',
        Names.BASE_MODEL: 'core.storage.base_model.gae_models',
        Names.BEAM_JOB: 'core.storage.beam_job.gae_models',
        Names.BLOG: 'core.storage.blog.gae_models',
        Names.BLOG_STATISTICS: 'core.storage.blog_statistics.gae_models',
        Names.CERTIFICATE_ASSESSMENT_OFFERING: (
            'core.storage.certificate_assessment.gae_models'
        ),
        Names.CLASSROOM: 'core.storage.classroom.gae_models',
        Names.CLOUD_TASK: 'core.storage.cloud_task.gae_models',
        Names.COLLECTION: 'core.storage.collection.gae_models',
        Names.CONFIG: 'core.storage.config.gae_models',
        Names.EMAIL: 'core.storage.email.gae_models',
        Names.EXPLORATION: 'core.storage.exploration.gae_models',
        Names.FEEDBACK: 'core.storage.feedback.gae_models',
        Names.GENERAL_FEEDBACK: 'core.storage.general_feedback.gae_models',
        Names.IMPROVEMENTS: 'core.storage.improvements.gae_models',
        Names.JOB: 'core.storage.job.gae_models',
        Names.LEARNER_GROUP: 'core.storage.learner_group.gae_models',
        Names.OPPORTUNITY: 'core.storage.opportunity.gae_models',
        Names.QUESTION: 'core.storage.question.gae_models',
        Names.RECOMMENDATIONS: 'core.storage.recommendations.gae_models',
        Names.SKILL: 'core.storage.skill.gae_models',
        Names.STATISTICS: 'core.storage.statistics.gae_models',
        Names.STORY: 'core.storage.story.gae_models',
        Names.SUBTOPIC: 'core.storage.subtopic.gae_models',
        Names.SUGGESTION: 'core.storage.suggestion.gae_models',
        Names.TOPIC: 'core.storage.topic.gae_models',
        Names.TRANSLATION: 'core.storage.translation.gae_models',
        Names.USER: 'core.storage.user.gae_models',
        Names.VOICEOVER: 'core.storage.voiceover.gae_models',
    }

    # We have ignored [override] here because the signature of this method
    # doesn't match with BaseModel.delete_multi().
    # https://mypy.readthedocs.io/en/stable/error_code_list.html#check-validity-of-overrides-override
    @classmethod
    def import_models(cls, model_names: List[Names]) -> Tuple[ModuleType, ...]:
        """Imports and returns the storage modules listed in model_names.

        Args:
            model_names: list(Names). List of storage module names.

        Returns:
            tuple(module). Tuple of storage modules.

        Raises:
            Exception. Invalid model name.
        """
        returned_models: List[ModuleType] = []
        for name in model_names:
            module_path = cls._MODEL_NAME_TO_MODULE_PATH.get(name)
            if module_path is None:
                raise Exception('Invalid model name: %s' % name)
            returned_models.append(importlib.import_module(module_path))

        return tuple(returned_models)

    @classmethod
    def get_storage_model_classes(
        cls, model_names: List[Names]
    ) -> List[Type[base_models.BaseModel]]:
        """Get the storage model classes that are in the modules listed in
        model_names.

        Args:
            model_names: list(str). List of storage module names.

        Returns:
            list(class). The corresponding storage-layer model classes.
        """

        model_classes = []
        for module in cls.import_models(model_names):
            for member_name, member_obj in inspect.getmembers(module):
                if inspect.isclass(member_obj):
                    clazz = getattr(module, member_name)
                    all_base_classes = [
                        base_class.__name__
                        for base_class in inspect.getmro(clazz)
                    ]
                    if 'Model' in all_base_classes:
                        model_classes.append(clazz)
        return model_classes

    @classmethod
    def get_all_storage_model_classes(cls) -> List[Type[base_models.BaseModel]]:
        """Get all model classes that are saved in the storage, NOT model
        classes that are just inherited from (BaseModel,
        BaseCommitLogEntryModel, etc.).

        Returns:
            list(class). The corresponding storage-layer model classes.
        """
        model_names: List[feconf.ValidModelNames] = [
            name for name in Names if name != Names.BASE_MODEL
        ]
        return cls.get_storage_model_classes(model_names)

    @classmethod
    def import_auth_services(cls) -> ModuleType:
        """Imports and returns firebase_auth_services module.

        Returns:
            module. The firebase_auth_services module.
        """
        return importlib.import_module(
            'core.platform.auth.firebase_auth_services'
        )

    @classmethod
    def import_transaction_services(cls) -> ModuleType:
        """Imports and returns gae_transaction_services module.

        Returns:
            module. The gae_transaction_services module.
        """
        return importlib.import_module(
            'core.platform.transactions.cloud_transaction_services'
        )

    @classmethod
    def import_datastore_services(cls) -> ModuleType:
        """Imports and returns gae_datastore_services module.

        Returns:
            module. The gae_datastore_services module.
        """
        return importlib.import_module(
            'core.platform.datastore.cloud_datastore_services'
        )

    @classmethod
    def import_app_identity_services(cls) -> ModuleType:
        """Imports and returns gae_app_identity_services module.

        Returns:
            module. The gae_app_identity_services module.
        """
        return importlib.import_module(
            'core.platform.app_identity.gae_app_identity_services'
        )

    @classmethod
    def import_speech_synthesis_services(cls) -> ModuleType:
        """Imports and returns the speech synthesis services module.

        Returns:
            module. The speech synthesis services module based on the current
            environment.
        """
        if constants.EMULATOR_MODE:
            return importlib.import_module(
                'core.platform.speech_synthesis.'
                'dev_mode_speech_synthesis_services'
            )

        return importlib.import_module(
            'core.platform.speech_synthesis.azure_speech_synthesis_services'
        )

    @classmethod
    def import_email_services(cls) -> ModuleType:
        """Imports and returns the email services module specified in feconf.py.
        If in DEV_MODE, uses the dev mode version of email services.

        Returns:
            module. The email_services module to use, based on the feconf.py
            setting and DEV_MODE setting.

        Raises:
            Exception. The value of feconf.EMAIL_SERVICE_PROVIDER does not
                correspond to a valid email_services module.
        """
        if constants.DEV_MODE:
            return importlib.import_module(
                'core.platform.email.dev_mode_email_services'
            )
        elif (
            feconf.EMAIL_SERVICE_PROVIDER
            == feconf.EMAIL_SERVICE_PROVIDER_MAILGUN
        ):
            return importlib.import_module(
                'core.platform.email.mailgun_email_services'
            )
        else:
            raise Exception(
                'Invalid email service provider: %s'
                % (feconf.EMAIL_SERVICE_PROVIDER)
            )

    @classmethod
    def import_bulk_email_services(cls) -> ModuleType:
        """Imports and returns the bulk email services module specified in
        feconf.py. If in DEV_MODE, uses the dev mode version of email services.

        Returns:
            module. The email_services module to use, based on the feconf.py
            setting and DEV_MODE setting.

        Raises:
            Exception. The value of feconf.BULK_EMAIL_SERVICE_PROVIDER does not
                correspond to a valid email_services module.
        """
        if constants.EMULATOR_MODE:
            return importlib.import_module(
                'core.platform.bulk_email.dev_mode_bulk_email_services'
            )
        elif (
            feconf.BULK_EMAIL_SERVICE_PROVIDER
            == feconf.BULK_EMAIL_SERVICE_PROVIDER_MAILCHIMP
        ):
            return importlib.import_module(
                'core.platform.bulk_email.mailchimp_bulk_email_services'
            )
        else:
            raise Exception(
                'Invalid bulk email service provider: %s'
                % (feconf.BULK_EMAIL_SERVICE_PROVIDER)
            )

    @classmethod
    def import_cache_services(cls) -> ModuleType:
        """Imports and returns a cache_services module from core.platform.cache.

        Returns:
            module. The core.platform.cache services module.
        """
        return importlib.import_module(
            'core.platform.cache.redis_cache_services'
        )

    @classmethod
    def import_taskqueue_services(cls) -> ModuleType:
        """Imports and returns a taskqueue_services module from
        core.platform.taskqueue.

        Returns:
            module. The core.platform.taskqueue services module.
        """
        if constants.EMULATOR_MODE:
            return importlib.import_module(
                'core.platform.taskqueue.dev_mode_taskqueue_services'
            )
        else:
            return importlib.import_module(
                'core.platform.taskqueue.cloud_taskqueue_services'
            )

    @classmethod
    def import_translate_services(cls) -> ModuleType:
        """Imports and returns cloud_translate_services module.

        Returns:
            module. The cloud_translate_services module.
        """
        if constants.EMULATOR_MODE:
            return importlib.import_module(
                'core.platform.translate.dev_mode_translate_services'
            )
        else:
            return importlib.import_module(
                'core.platform.translate.cloud_translate_services'
            )

    @classmethod
    def import_machine_translate_services(cls) -> ModuleType:
        """Imports and returns the machine translation services module.

        Returns:
            module. The machine translation services module.
        """
        if constants.EMULATOR_MODE:
            return importlib.import_module(
                'core.platform.translate.translate_emulator'
            )
        else:
            return importlib.import_module(
                'core.platform.translate.gcp_translate_services'
            )

    @classmethod
    def import_storage_services(cls) -> ModuleType:
        """Imports and returns cloud_translate_services module.

        Returns:
            module. The cloud_translate_services module.
        """
        if constants.EMULATOR_MODE:
            return importlib.import_module(
                'core.platform.storage.dev_mode_storage_services'
            )
        else:
            return importlib.import_module(
                'core.platform.storage.cloud_storage_services'
            )

    @classmethod
    def import_secrets_services(cls) -> ModuleType:
        """Imports and returns cloud_secrets_services module.

        Returns:
            module. The cloud_secrets_services module.
        """
        if constants.DEV_MODE:
            return importlib.import_module(
                'core.platform.secrets.dev_mode_secrets_services'
            )
        else:
            return importlib.import_module(
                'core.platform.secrets.cloud_secrets_services'
            )

    NAME = 'gae'


class Registry:
    """Platform-agnostic interface for retrieving platform-specific
    modules.
    """

    # Maps platform names to the corresponding module registry classes.
    _PLATFORM_MAPPING = {
        _Gae.NAME: _Gae,
    }

    @classmethod
    def import_machine_translate_services(cls) -> ModuleType:
        """Imports and returns machine_translate_services module.

        Returns:
            module. The machine_translate_services module.
        """
        return cls._get().import_machine_translate_services()

    @classmethod
    def _get(cls) -> Type[_Gae]:
        """Returns the appropriate interface class for platform-specific
        imports.

        Returns:
            class. The corresponding platform-specific interface class.
        """
        klass = cls._PLATFORM_MAPPING.get(GAE_PLATFORM)
        # Ruling out the possibility of None for mypy type checking.
        assert klass is not None
        return klass

    @classmethod
    def import_models(cls, model_names: List[Names]) -> Tuple[ModuleType, ...]:
        """Imports and returns the storage modules listed in model_names.

        Args:
            model_names: list(Names). List of storage modules.

        Returns:
            tuple(module). The corresponding storage-layer modules.
        """
        return cls._get().import_models(model_names)

    @classmethod
    def get_storage_model_classes(
        cls, model_names: List[Names]
    ) -> List[Type[base_models.BaseModel]]:
        """Get the storage model classes that are in the modules listed in
        model_names.

        Args:
            model_names: list(str). List of storage module names.

        Returns:
            list(class). The corresponding storage-layer model classes.
        """
        return cls._get().get_storage_model_classes(model_names)

    @classmethod
    def get_all_storage_model_classes(cls) -> List[Type[base_models.BaseModel]]:
        """Get all model classes that are saved in the storage, NOT model
        classes that are just inherited from (BaseModel,
        BaseCommitLogEntryModel, etc.).

        Returns:
            list(class). The corresponding storage-layer model classes.
        """
        return cls._get().get_all_storage_model_classes()

    @classmethod
    def import_auth_services(cls) -> ModuleType:
        """Imports and returns auth_services module.

        Returns:
            module. The auth_services module.
        """
        return cls._get().import_auth_services()

    @classmethod
    def import_datastore_services(cls) -> ModuleType:
        """Imports and returns datastore_services module.

        Returns:
            module. The datastore_services module.
        """
        return cls._get().import_datastore_services()

    @classmethod
    def import_transaction_services(cls) -> ModuleType:
        """Imports and returns transaction_services module.

        Returns:
            module. The transaction_services module.
        """
        return cls._get().import_transaction_services()

    @classmethod
    def import_app_identity_services(cls) -> ModuleType:
        """Imports and returns app_identity_services module.

        Returns:
            module. The app_identity_services module.
        """
        return cls._get().import_app_identity_services()

    @classmethod
    def import_speech_synthesis_services(cls) -> ModuleType:
        """Imports and returns speech synthesis services module.

        Returns:
            module. The speech synthesis services module.
        """
        return cls._get().import_speech_synthesis_services()

    @classmethod
    def import_email_services(cls) -> ModuleType:
        """Imports and returns email_services module.

        Returns:
            module. The email_services module.
        """
        return cls._get().import_email_services()

    @classmethod
    def import_bulk_email_services(cls) -> ModuleType:
        """Imports and returns bulk email_services module.

        Returns:
            module. The bulk email_services module.
        """
        return cls._get().import_bulk_email_services()

    @classmethod
    def import_cache_services(cls) -> ModuleType:
        """Imports and returns the platform cache_services module.

        Returns:
            module. The platform cache_services module.
        """
        return cls._get().import_cache_services()

    @classmethod
    def import_taskqueue_services(cls) -> ModuleType:
        """Imports and returns taskqueue_services module.

        Returns:
            module. The taskqueue_services module.
        """
        return cls._get().import_taskqueue_services()

    @classmethod
    def import_translate_services(cls) -> ModuleType:
        """Imports and returns cloud_translate_services module.

        Returns:
            module. The cloud_translate_services module.
        """
        return cls._get().import_translate_services()

    @classmethod
    def import_storage_services(cls) -> ModuleType:
        """Imports and returns storage_services module.

        Returns:
            module. The storage_services module.
        """
        return cls._get().import_storage_services()

    @classmethod
    def import_secrets_services(cls) -> ModuleType:
        """Imports and returns secrets_services module.

        Returns:
            module. The secrets_services module.
        """
        return cls._get().import_secrets_services()
