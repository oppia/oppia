// Copyright 2021 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Service to retrieve information of learner dashboard from the
 * backend.
 */

import {lastValueFrom} from 'rxjs';
import {HttpClient} from '@angular/common/http';
import {Injectable} from '@angular/core';

import {CollectionSummaryBackendDict} from 'domain/collection/collection-summary.model';
import {CreatorExplorationSummaryBackendDict} from 'domain/summary/creator-exploration-summary.model';
import {TranslatableExplorationMetadataField} from 'domain/summary/learner-exploration-summary.model';
import {ExplorationRatings} from 'domain/summary/learner-exploration-summary.model';
import {I18nLanguageCodeService} from 'services/i18n-language-code.service';

// 'activity_summary_dicts' mixes exploration and collection summaries. Each
// summary type only carries some of the fields below: exploration summaries
// have 'last_updated_msec', 'ratings' and 'translated_metadata_fields', while
// collection summaries have 'node_count'. The template reads each of them only
// inside the branch matching 'activity_type', so they are kept non-optional
// here.
export interface ActivityDict {
  activity_type: string;
  category: string;
  community_owned: boolean;
  id: string;
  language_code: string;
  last_updated_msec: number;
  node_count: number;
  num_views: number;
  objective: string;
  ratings: ExplorationRatings;
  status: string;
  tags: [];
  thumbnail_bg_color: string;
  thumbnail_icon_url: string;
  title: string;
  translated_metadata_fields?: TranslatableExplorationMetadataField[];
}
export interface SummaryDict {
  activity_summary_dicts: ActivityDict[];
  categories: [];
  header_i18n_id: string;
  has_full_results_page: boolean;
  full_results_url: string;
  protractor_id: string;
}

interface CreatorDashboardDataBackendDict {
  explorations_list: CreatorExplorationSummaryBackendDict[];
  collections_list: CollectionSummaryBackendDict[];
}

export interface LibraryIndexData {
  activity_summary_dicts_by_category: SummaryDict[];
  preferred_language_codes: string[];
}

export interface CreatorDashboardData {
  explorations_list: CreatorExplorationSummaryBackendDict[];
  collections_list: CollectionSummaryBackendDict[];
}

@Injectable({
  providedIn: 'root',
})
export class LibraryPageBackendApiService {
  LIBRARY_INDEX_HANDLER: string = '/libraryindexhandler';
  CREATOR_DASHBOARD_HANDLER: string = '/creatordashboardhandler/data';

  constructor(
    private http: HttpClient,
    private i18nLanguageCodeService: I18nLanguageCodeService
  ) {}

  // The cards are displayed in the learner's site language, so that the
  // exploration metadata matches the rest of the page.
  private getDisplayLanguageParams(): {display_in_language_code: string} {
    return {
      display_in_language_code:
        this.i18nLanguageCodeService.getCurrentI18nLanguageCode(),
    };
  }

  async fetchLibraryIndexDataAsync(): Promise<LibraryIndexData> {
    return lastValueFrom(
      this.http.get<LibraryIndexData>(this.LIBRARY_INDEX_HANDLER, {
        params: this.getDisplayLanguageParams(),
      })
    );
  }

  async fetchCreatorDashboardDataAsync(): Promise<CreatorDashboardData> {
    return lastValueFrom(
      this.http.get<CreatorDashboardDataBackendDict>(
        this.CREATOR_DASHBOARD_HANDLER
      )
    );
  }
}
