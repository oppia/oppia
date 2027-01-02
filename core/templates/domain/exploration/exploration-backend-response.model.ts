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
 * @fileoverview Types for the backend response returned when fetching
 * read-only exploration data.
 */

import {ExplorationMetadataBackendDict} from 'domain/exploration/exploration-metadata.model';
import type {Exploration} from 'domain/exploration/exploration.model';
import type {ExplorationMetadata} from 'domain/exploration/exploration-metadata.model';
import {ParamChangeBackendDict} from 'domain/exploration/param-change.model';
import {ParamSpecsBackendDict} from 'domain/exploration/param-specs.model';
import {StateObjectsBackendDict} from 'domain/exploration/states.model';

export interface ReadOnlyExplorationBackendDict {
  init_state_name: string;
  param_changes: ParamChangeBackendDict[];
  param_specs: ParamSpecsBackendDict;
  states: StateObjectsBackendDict;
  title: string;
  language_code: string;
  objective: string;
  next_content_id_index: number;
}

export interface RawFetchExplorationBackendResponse {
  can_edit: boolean;
  exploration: ReadOnlyExplorationBackendDict;
  exploration_metadata: ExplorationMetadataBackendDict;
  exploration_id: string;
  is_logged_in: boolean;
  session_id: string;
  version: number;
  preferred_audio_language_code: string;
  preferred_language_codes: string[];
  auto_tts_enabled: boolean;
  record_playthrough_probability: number;
  draft_change_list_id: number;
  has_viewed_lesson_info_modal_once: boolean;
  furthest_reached_checkpoint_exp_version: number;
  furthest_reached_checkpoint_state_name: string;
  most_recently_reached_checkpoint_state_name: string;
  most_recently_reached_checkpoint_exp_version: number;
  displayable_language_codes: string[];
}

export interface FetchExplorationBackendResponse
  extends Omit<
    RawFetchExplorationBackendResponse,
    'exploration' | 'exploration_metadata'
  > {
  exploration: Exploration;
  exploration_metadata: ExplorationMetadata;
}
