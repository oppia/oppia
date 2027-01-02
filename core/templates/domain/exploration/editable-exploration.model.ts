// Copyright 2026 The Oppia Authors. All Rights Reserved.
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//      http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS-IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

/**
 * @fileoverview Domain response model for editable exploration data.
 */

import {
  Exploration,
  ExplorationBackendDict,
} from 'domain/exploration/exploration.model';
import {ExplorationMetadata} from 'domain/exploration/exploration-metadata.model';
import {ExplorationChange} from 'domain/exploration/exploration-draft.model';
import {LoggerService} from 'services/contextual/logger.service';
import {UrlInterpolationService} from 'domain/utilities/url-interpolation.service';

export interface ExplorationRightsBackendDict {
  owner_names: string[];
  editor_names: string[];
  voice_artist_names: string[];
  viewer_names: string[];
  status: string;
  cloned_from: string | null;
  community_owned: boolean;
  viewable_if_private: boolean;
}

export interface ExplorationEmailPreferencesBackendDict {
  mute_feedback_notifications: boolean;
  mute_suggestion_notifications: boolean;
}

export type EditableExplorationBackendDict = Omit<
  ExplorationBackendDict,
  'draft_changes' | 'is_version_of_draft_valid'
> & {
  draft_changes: ExplorationChange[] | null;
  is_version_of_draft_valid: boolean | null;
  exploration_id: string;
  category: string;
  objective: string;
  tags: string[];
  rights: ExplorationRightsBackendDict;
  email_preferences: ExplorationEmailPreferencesBackendDict;
  exploration_is_linked_to_story: boolean;
  show_state_editor_tutorial_on_load: boolean;
  show_state_translation_tutorial_on_load: boolean;
  displayable_language_codes: string[];
  preferred_language_codes: string[];
  edits_allowed: boolean;
};

export interface EditableExplorationBackendResponse
  extends Omit<
    EditableExplorationBackendDict,
    | 'init_state_name'
    | 'param_changes'
    | 'param_specs'
    | 'states'
    | 'title'
    | 'language_code'
    | 'next_content_id_index'
    | 'exploration_metadata'
  > {
  exploration: Exploration;
  exploration_metadata: ExplorationMetadata;
}

export function createEditableExplorationFromBackendDict(
  backendDict: EditableExplorationBackendDict,
  loggerService: LoggerService,
  urlInterpolationService: UrlInterpolationService
): EditableExplorationBackendResponse {
  const {
    init_state_name,
    param_changes,
    param_specs,
    states,
    title,
    language_code,
    next_content_id_index,
    exploration_metadata,
    ...responseMetadata
  } = backendDict;

  return {
    ...responseMetadata,
    exploration: Exploration.createFromBackendDict(
      {
        init_state_name,
        param_changes,
        param_specs,
        states,
        title,
        language_code,
        next_content_id_index,
      },
      loggerService,
      urlInterpolationService
    ),
    exploration_metadata: ExplorationMetadata.createFromBackendDict(
      exploration_metadata
    ),
  };
}
