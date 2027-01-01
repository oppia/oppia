// Copyright 2014 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Service for the rating functionality in the learner view.
 */

import {EventEmitter} from '@angular/core';

import {Injectable} from '@angular/core';
import {ExplorationEngineService} from './exploration-engine.service';
import {LearnerViewRatingBackendApiService} from './learner-view-rating-backend-api.service';

@Injectable({
  providedIn: 'root',
})
export class LearnerViewRatingService {
  // This property is initialized using int method and we need to do
  // non-null assertion. For more information, see
  // https://github.com/oppia/oppia/wiki/Guide-on-defining-types#ts-7-1
  userRating!: number;
  // A remounted player can load the saved rating while a newer choice is queued.
  pendingRating?: number;
  private lastSave?: Promise<void>;
  private saveVersion = 0;
  private _ratingUpdatedEventEmitter: EventEmitter<void> = new EventEmitter();

  constructor(
    private explorationEngineService: ExplorationEngineService,
    private learnerViewRatingBackendApiService: LearnerViewRatingBackendApiService
  ) {}

  init(successCallback: (usrRating: number) => void): void {
    const versionAtLoad = this.saveVersion;
    this.learnerViewRatingBackendApiService
      .getUserRatingAsync()
      .then(response => {
        // A save confirmed during the load supersedes the GET response.
        if (versionAtLoad === this.saveVersion) {
          this.userRating = response.user_rating;
        }
        successCallback(this.userRating);
      });
  }

  submitUserRating(ratingValue: number): Promise<void> {
    const save = async (): Promise<void> => {
      await this.learnerViewRatingBackendApiService.submitUserRatingAsync(
        ratingValue
      );
      this.saveVersion++;
      this.userRating = ratingValue;
      this._ratingUpdatedEventEmitter.emit();
    };

    // Preserve selection order even when an earlier save fails.
    this.pendingRating = ratingValue;
    const saveResult = this.lastSave ? this.lastSave.then(save, save) : save();
    const request = saveResult.finally(() => {
      if (this.isLatestRatingRequest(request)) {
        this.pendingRating = undefined;
      }
    });
    this.lastSave = request;
    return request;
  }

  isLatestRatingRequest(request: Promise<void>): boolean {
    return this.lastSave === request;
  }

  getUserRating(): number {
    return this.userRating;
  }

  get onRatingUpdated(): EventEmitter<void> {
    return this._ratingUpdatedEventEmitter;
  }
}
