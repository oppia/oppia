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

"""Models relating to configuration properties and platform parameters."""

from __future__ import annotations

import logging

import core.storage.base_model.gae_models as base_models
from core.platform import models

from typing import Dict, List, Optional

MYPY = False
if MYPY:  # pragma: no cover
    # Here, we are importing 'platform_parameter_domain' only for type checking.
    from core.domain import (  # pylint: disable=invalid-import
        android_platform_parameter_domain,
        platform_parameter_domain,
    )
    from mypy_imports import base_models, datastore_services

datastore_services = models.Registry.import_datastore_services()
logger = logging.getLogger(__name__)


class PlatformParameterSnapshotMetadataModel(
    base_models.BaseSnapshotMetadataModel
):
    """Storage model for the metadata for a platform parameter snapshot."""

    pass


class PlatformParameterSnapshotContentModel(
    base_models.BaseSnapshotContentModel
):
    """Storage model for the content for a platform parameter snapshot."""

    @staticmethod
    def get_deletion_policy() -> base_models.DELETION_POLICY:
        """Model doesn't contain any data directly corresponding to a user."""
        return base_models.DELETION_POLICY.NOT_APPLICABLE


class PlatformParameterModel(base_models.VersionedModel):
    """A class that represents a named dynamic platform parameter.
    This model only stores fields that can be updated in run time.

    The id is the name of the parameter.
    """

    SNAPSHOT_METADATA_CLASS = PlatformParameterSnapshotMetadataModel
    SNAPSHOT_CONTENT_CLASS = PlatformParameterSnapshotContentModel

    rules = datastore_services.JsonProperty(repeated=True)
    rule_schema_version = datastore_services.IntegerProperty(
        required=True, indexed=True
    )
    default_value = datastore_services.JsonProperty()

    @staticmethod
    def get_deletion_policy() -> base_models.DELETION_POLICY:
        """PlatformParameterModel is not related to users."""
        return base_models.DELETION_POLICY.NOT_APPLICABLE

    @staticmethod
    def get_model_association_to_user() -> (
        base_models.MODEL_ASSOCIATION_TO_USER
    ):
        """Model does not contain user data."""
        return base_models.MODEL_ASSOCIATION_TO_USER.NOT_CORRESPONDING_TO_USER

    @classmethod
    def get_export_policy(cls) -> Dict[str, base_models.EXPORT_POLICY]:
        """Model doesn't contain any data directly corresponding to a user."""
        return dict(
            super(cls, cls).get_export_policy(),
            **{
                'rules': base_models.EXPORT_POLICY.NOT_APPLICABLE,
                'rule_schema_version': base_models.EXPORT_POLICY.NOT_APPLICABLE,
                'default_value': base_models.EXPORT_POLICY.NOT_APPLICABLE,
            },
        )

    @classmethod
    def create(
        cls,
        param_name: str,
        rule_dicts: List[platform_parameter_domain.PlatformParameterRuleDict],
        rule_schema_version: int,
        default_value: platform_parameter_domain.PlatformDataTypes,
    ) -> PlatformParameterModel:
        """Creates a PlatformParameterModel instance.

        Args:
            param_name: str. The name of the parameter, which is immutable.
            rule_dicts: list(dict). List of dict representation of
                PlatformParameterRule objects, which have the following
                structure:
                    - value_when_matched: *. The result of the rule when it's
                        matched.
                    - filters: list(dict). List of dict representation of
                        PlatformParameterFilter objects, having the following
                        structure:
                            - type: str. The type of the filter.
                            - conditions: list((str, str)). Each element of the
                                list is a 2-tuple (op, value), where op is the
                                operator for comparison and value is the value
                                used for comparison.
            rule_schema_version: int. The schema version for the rule dicts.
            default_value: PlatformDataTypes. The default value of the platform
                parameter.

        Returns:
            PlatformParameterModel. The created PlatformParameterModel
            instance.
        """
        return cls(
            id=param_name,
            rules=rule_dicts,
            rule_schema_version=rule_schema_version,
            default_value=default_value,
        )


class AndroidPlatformParameterConfigSnapshotMetadataModel(
    base_models.BaseSnapshotMetadataModel
):
    """Storage model for metadata of an Android parameter snapshot."""

    pass


class AndroidPlatformParameterConfigSnapshotContentModel(
    base_models.BaseSnapshotContentModel
):
    """Storage model for content of an Android parameter snapshot."""

    @staticmethod
    def get_deletion_policy() -> base_models.DELETION_POLICY:
        """Model doesn't contain any data directly corresponding to a user."""
        return base_models.DELETION_POLICY.NOT_APPLICABLE


class AndroidPlatformParameterConfigModel(
    base_models.BasePlatformParameterConfigModel
):
    """A class that represents a named dynamic android platform parameter.
    This model only stores fields that can be updated in run time.

    The id is the name of the parameter.
    """

    SNAPSHOT_METADATA_CLASS = (
        AndroidPlatformParameterConfigSnapshotMetadataModel
    )
    SNAPSHOT_CONTENT_CLASS = AndroidPlatformParameterConfigSnapshotContentModel

    rules = datastore_services.JsonProperty(repeated=True)
    rule_schema_version = datastore_services.IntegerProperty(
        required=True, indexed=True
    )
    default_value = datastore_services.JsonProperty(required=True)

    @staticmethod
    def get_deletion_policy() -> base_models.DELETION_POLICY:
        """Android platform parameter configs are not related to users."""
        return base_models.DELETION_POLICY.NOT_APPLICABLE

    @staticmethod
    def get_model_association_to_user() -> (
        base_models.MODEL_ASSOCIATION_TO_USER
    ):
        """Android platform parameter configs contain no user data."""
        return base_models.MODEL_ASSOCIATION_TO_USER.NOT_CORRESPONDING_TO_USER

    @classmethod
    def get_export_policy(cls) -> Dict[str, base_models.EXPORT_POLICY]:
        """Model doesn't contain any data directly corresponding to a user."""
        return dict(
            super(cls, cls).get_export_policy(),
            **{
                'rules': base_models.EXPORT_POLICY.NOT_APPLICABLE,
                'rule_schema_version': base_models.EXPORT_POLICY.NOT_APPLICABLE,
                'default_value': base_models.EXPORT_POLICY.NOT_APPLICABLE,
            },
        )

    @classmethod
    def create(
        cls,
        param_name: str,
        rule_dicts: List[
            android_platform_parameter_domain.AndroidPlatformParameterRuleDict
        ],
        rule_schema_version: int,
        default_value: android_platform_parameter_domain.AndroidPlatformDataTypes,
    ) -> AndroidPlatformParameterConfigModel:
        """Creates a AndroidPlatformParameterConfigModel instance.

        Args:
            param_name: str. The name of the parameter, which is immutable.
            rule_dicts: list(dict). List of dict representation of
                AndroidPlatformParameterRule objects, which have the following
                structure:
                    - value_when_matched: *. The result of the rule when it's
                        matched.
                    - filters: list(dict). List of dict representation of
                        AndroidPlatformParameterFilter objects, having the following
                        structure:
                            - type: str. The type of the filter.
                            - conditions: list((str, str)). Each element of the
                                list is a 2-tuple (op, value), where op is the
                                operator for comparison and value is the value
                                used for comparison.
            rule_schema_version: int. The schema version for the rule dicts.
            default_value: AndroidPlatformDataTypes. The default value of the platform
                parameter.

        Returns:
            AndroidPlatformParameterConfigModel. The created AndroidPlatformParameterConfigModel
            instance.
        """
        return cls(
            id=param_name,
            rules=rule_dicts,
            rule_schema_version=rule_schema_version,
            default_value=default_value,
        )


class FeatureFlagConfigModel(base_models.BaseModel):
    """A class that represents named dynamic feature-flag.
    This model only stores fields that can be updated in run time.

    The id is the name of the feature-flag.
    """

    # Whether the feature flag is force enabled for all the users.
    force_enable_for_all_users = datastore_services.BooleanProperty(
        default=False, indexed=True
    )
    # The percentage of logged-in users for which the feature flag will
    # be enabled. The value of this field should be between 0 and 100.
    rollout_percentage = datastore_services.IntegerProperty(
        default=0, indexed=True
    )
    # A list of IDs of user groups for which the feature flag will be enabled.
    user_group_ids = datastore_services.StringProperty(repeated=True)

    @staticmethod
    def get_deletion_policy() -> base_models.DELETION_POLICY:
        """FeatureFlagConfigModel is not related to users."""
        return base_models.DELETION_POLICY.NOT_APPLICABLE

    @staticmethod
    def get_model_association_to_user() -> (
        base_models.MODEL_ASSOCIATION_TO_USER
    ):
        """Model does not contain user data."""
        return base_models.MODEL_ASSOCIATION_TO_USER.NOT_CORRESPONDING_TO_USER

    @classmethod
    def get_export_policy(cls) -> Dict[str, base_models.EXPORT_POLICY]:
        """Model doesn't contain any data directly corresponding to a user."""
        return dict(
            super(cls, cls).get_export_policy(),
            **{
                'force_enable_for_all_users': (
                    base_models.EXPORT_POLICY.NOT_APPLICABLE
                ),
                'rollout_percentage': base_models.EXPORT_POLICY.NOT_APPLICABLE,
                'user_group_ids': base_models.EXPORT_POLICY.NOT_APPLICABLE,
            },
        )

    @classmethod
    def create(
        cls,
        feature_flag_name: str,
        force_enable_for_all_users: bool,
        rollout_percentage: int,
        user_group_ids: List[str],
    ) -> FeatureFlagConfigModel:
        """Creates FeatureFlagConfigModel instance.

        Args:
            feature_flag_name: str. The name of the feature-flag.
            force_enable_for_all_users: bool. Whether to force-enable the
                feature-flag for all the users.
            rollout_percentage: int. The defined percentage of logged-in
                users for which the feature should be enabled.
            user_group_ids: List[str]. The list of ids of UserGroup objects.

        Returns:
            FeatureFlagConfigModel. The created FeatureFlagConfigModel instance.
        """
        return cls.save_config(
            feature_flag_name,
            force_enable_for_all_users,
            rollout_percentage,
            user_group_ids,
        )

    @classmethod
    def save_config(
        cls,
        feature_flag_name: str,
        force_enable_for_all_users: bool,
        rollout_percentage: int,
        user_group_ids: List[str],
    ) -> FeatureFlagConfigModel:
        """Writes the legacy model first, then the secondary web model."""
        legacy_model = cls.get(feature_flag_name, strict=False)
        if legacy_model is None:
            legacy_model = cls(id=feature_flag_name)
        legacy_model.force_enable_for_all_users = force_enable_for_all_users
        legacy_model.rollout_percentage = rollout_percentage
        legacy_model.user_group_ids = user_group_ids
        legacy_model.update_timestamps()
        legacy_model.put()

        try:
            web_model = WebFeatureFlagConfigModel.get(
                feature_flag_name, strict=False
            )
            if web_model is None:
                web_model = WebFeatureFlagConfigModel(
                    id=feature_flag_name,
                    created_on=legacy_model.created_on,
                    last_updated=legacy_model.last_updated,
                )
                web_model.update_timestamps(update_last_updated_time=False)
            else:
                web_model.update_timestamps()
            web_model.force_enable_for_all_users = force_enable_for_all_users
            web_model.rollout_percentage = rollout_percentage
            web_model.user_group_ids = user_group_ids
            web_model.put()
        except Exception:
            logger.exception(
                'Failed to dual-write WebFeatureFlagConfigModel for %s after '
                'successfully writing the legacy feature flag config.',
                feature_flag_name,
            )

        return legacy_model


class WebFeatureFlagConfigModel(base_models.BaseFeatureFlagConfigModel):
    """A class that represents named dynamic web-feature-flag.

    This model only stores fields that can be updated in run time.

    The id is the name of the web-feature-flag.
    """

    # Whether the web feature flag is force enabled for all the users.
    force_enable_for_all_users = datastore_services.BooleanProperty(
        default=False, indexed=True
    )
    # The percentage of logged-in users for which the web feature flag will
    # be enabled. The value of this field should be between 0 and 100.
    rollout_percentage = datastore_services.IntegerProperty(
        default=0, indexed=True
    )
    # A list of IDs of user groups for which the web feature flag will be enabled.
    user_group_ids = datastore_services.StringProperty(repeated=True)

    @staticmethod
    def get_deletion_policy() -> base_models.DELETION_POLICY:
        """WebFeatureFlagConfigModel is not related to users."""
        return base_models.DELETION_POLICY.NOT_APPLICABLE

    @staticmethod
    def get_model_association_to_user() -> (
        base_models.MODEL_ASSOCIATION_TO_USER
    ):
        """Model does not contain user data."""
        return base_models.MODEL_ASSOCIATION_TO_USER.NOT_CORRESPONDING_TO_USER

    @classmethod
    def get_export_policy(cls) -> Dict[str, base_models.EXPORT_POLICY]:
        """Model doesn't contain any data directly corresponding to a user."""
        return dict(
            super(cls, cls).get_export_policy(),
            **{
                'force_enable_for_all_users': (
                    base_models.EXPORT_POLICY.NOT_APPLICABLE
                ),
                'rollout_percentage': base_models.EXPORT_POLICY.NOT_APPLICABLE,
                'user_group_ids': base_models.EXPORT_POLICY.NOT_APPLICABLE,
            },
        )

    @classmethod
    def create(
        cls,
        web_feature_flag_name: str,
        force_enable_for_all_users: bool,
        rollout_percentage: int,
        user_group_ids: List[str],
    ) -> Optional[WebFeatureFlagConfigModel]:
        """Creates both models, returning None if the secondary write fails.

        Args:
            web_feature_flag_name: str. The name of the web-feature-flag.
            force_enable_for_all_users: bool. Whether to force-enable the
                feature-flag for all the users.
            rollout_percentage: int. The defined percentage of logged-in
                users for which the feature should be enabled.
            user_group_ids: List[str]. The list of ids of UserGroup objects.

        Returns:
            WebFeatureFlagConfigModel|None. The created web config, or None if
            the secondary write failed after the legacy model was saved.
        """
        FeatureFlagConfigModel.save_config(
            web_feature_flag_name,
            force_enable_for_all_users,
            rollout_percentage,
            user_group_ids,
        )
        return cls.get(web_feature_flag_name, strict=False)


class AndroidFeatureFlagConfigModel(base_models.BaseFeatureFlagConfigModel):
    """A class that represents named dynamic android feature-flag.

    The id is the name of the android feature-flag.
    """

    # State of the android feature flag. It can be either 'LIVE' or 'FINAL'.
    # The 'LIVE' state indicates that the feature flag is configurable and can be updated.
    # The 'FINAL' state indicates that the feature flag is locked and immutable.
    state = datastore_services.StringProperty(required=True, indexed=True)
    # Minimum Android app version for which the flag applies.
    min_app_version = datastore_services.StringProperty(
        default=None, indexed=True
    )
    # Maximum Android app version for which the flag applies.
    max_app_version = datastore_services.StringProperty(
        default=None, indexed=True
    )
    # The percentage of logged-in users for which the feature flag will
    # be enabled. The value of this field should be between 0 and 100.
    rollout_percentage = datastore_services.IntegerProperty(
        default=0, indexed=True
    )

    @staticmethod
    def get_deletion_policy() -> base_models.DELETION_POLICY:
        """Android feature flags are not related to users."""
        return base_models.DELETION_POLICY.NOT_APPLICABLE

    @staticmethod
    def get_model_association_to_user() -> (
        base_models.MODEL_ASSOCIATION_TO_USER
    ):
        """Model does not contain user data."""
        return base_models.MODEL_ASSOCIATION_TO_USER.NOT_CORRESPONDING_TO_USER

    @classmethod
    def get_export_policy(cls) -> Dict[str, base_models.EXPORT_POLICY]:
        """Model doesn't contain any data directly corresponding to a user."""
        return dict(
            super(cls, cls).get_export_policy(),
            **{
                'state': base_models.EXPORT_POLICY.NOT_APPLICABLE,
                'min_app_version': base_models.EXPORT_POLICY.NOT_APPLICABLE,
                'max_app_version': base_models.EXPORT_POLICY.NOT_APPLICABLE,
                'rollout_percentage': base_models.EXPORT_POLICY.NOT_APPLICABLE,
            },
        )

    @classmethod
    def create(
        cls,
        android_feature_flag_name: str,
        state: str,
        min_app_version: str,
        max_app_version: str | None,
        rollout_percentage: int,
    ) -> AndroidFeatureFlagConfigModel:
        """Creates an AndroidFeatureFlagConfigModel instance.

        Args:
            android_feature_flag_name: str. The name of the android feature-flag.
            state: str. The lifecycle state of the feature flag. Allowed values
                are:
                - LIVE: The feature flag is configurable and may be updated.
                - FINAL: The feature flag is locked and must not be modified.
            min_app_version: str. The minimum Android app version for which the
                feature flag applies.
            max_app_version: Optional[str]. The maximum Android app version for
                which the feature flag applies. If None, the flag applies to all
                versions greater than or equal to min_app_version.
            rollout_percentage: int. Percentage of users for which the feature
                flag is enabled. Must be in the range [0, 100].

        Returns:
            AndroidFeatureFlagConfigModel. The created AndroidFeatureFlagConfigModel instance.
        """
        model = cls(
            id=android_feature_flag_name,
            state=state,
            min_app_version=min_app_version,
            max_app_version=max_app_version,
            rollout_percentage=rollout_percentage,
        )
        model.update_timestamps()
        model.put()
        return model
