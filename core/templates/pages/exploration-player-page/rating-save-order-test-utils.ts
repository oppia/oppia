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
 * @fileoverview Shared rating response-order tests for both lesson players.
 */

import {HttpTestingController, TestRequest} from '@angular/common/http/testing';
import {
  ComponentFixture,
  fakeAsync,
  TestBed,
  tick,
} from '@angular/core/testing';
import {AlertsService} from 'services/alerts.service';
import {ExplorationModeService} from './services/exploration-mode.service';

interface RatingPlayer {
  userIsLoggedIn: boolean;
  explorationIsInPreviewMode: boolean;
}

export const testRatingSaveOrder = (
  getFixture: () => ComponentFixture<RatingPlayer>
): void => {
  const ratingUrl = '/explorehandler/rating/test_id';
  let http: HttpTestingController;
  let fixture: ComponentFixture<RatingPlayer>;
  let stars: NodeListOf<HTMLElement>;
  let alertsService: AlertsService;

  beforeEach(fakeAsync(() => {
    fixture = getFixture();
    http = TestBed.inject(HttpTestingController);
    alertsService = TestBed.inject(AlertsService);
    fixture.componentInstance.userIsLoggedIn = true;
    fixture.componentInstance.explorationIsInPreviewMode = false;
    spyOn(
      TestBed.inject(ExplorationModeService),
      'isInStoryChapterMode'
    ).and.returnValue(false);
    spyOn(alertsService, 'addWarning');
    fixture.detectChanges();
    http.expectOne(ratingUrl).flush({user_rating: 2});
    tick();
    fixture.detectChanges();
    stars = fixture.nativeElement.querySelectorAll('.oppia-rating-star');
  }));

  const submitRating = (rating: number): TestRequest => {
    stars[rating - 1].dispatchEvent(
      new KeyboardEvent('keydown', {key: 'Enter'})
    );
    return http.expectOne(ratingUrl);
  };

  const failSave = (request: TestRequest): void => {
    request.flush('Save failed', {status: 500, statusText: 'Error'});
    tick();
    fixture.detectChanges();
  };

  const finishSave = (request: TestRequest): void => {
    request.flush({});
    tick();
    fixture.detectChanges();
  };

  it('should ignore a failed save for an earlier selection of the same star', fakeAsync(() => {
    const firstSave = submitRating(3);
    const secondSave = submitRating(4);
    const latestSave = submitRating(3);

    finishSave(secondSave);
    failSave(firstSave);
    expect(stars[2].classList.contains('fas')).toBeTrue();
    expect(stars[3].classList.contains('far')).toBeTrue();
    expect(alertsService.addWarning).not.toHaveBeenCalled();
    finishSave(latestSave);
  }));

  it('should restore an earlier save when the latest rating fails', fakeAsync(() => {
    const firstSave = submitRating(3);
    const latestSave = submitRating(4);

    finishSave(firstSave);
    failSave(latestSave);
    expect(stars[2].classList.contains('fas')).toBeTrue();
    expect(stars[3].classList.contains('far')).toBeTrue();
    expect(alertsService.addWarning).toHaveBeenCalledTimes(1);
  }));

  it('should redraw an earlier save that completes after the latest rating fails', fakeAsync(() => {
    const firstSave = submitRating(3);
    const latestSave = submitRating(4);

    failSave(latestSave);
    expect(stars[2].classList.contains('far')).toBeTrue();
    finishSave(firstSave);
    expect(stars[2].classList.contains('fas')).toBeTrue();
    expect(stars[3].classList.contains('far')).toBeTrue();
  }));
};
