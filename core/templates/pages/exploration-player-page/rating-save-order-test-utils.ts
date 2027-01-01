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
import {RatingDisplayComponent} from 'components/ratings/rating-display/rating-display.component';
import {AlertsService} from 'services/alerts.service';
import {ExplorationModeService} from './services/exploration-mode.service';
import {LearnerViewRatingBackendApiService} from './services/learner-view-rating-backend-api.service';
import {LearnerViewRatingService} from './services/learner-view-rating.service';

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

  const startLoad = (): void => {
    fixture.componentInstance.userIsLoggedIn = true;
    fixture.componentInstance.explorationIsInPreviewMode = false;
    fixture.detectChanges();
  };

  const finishLoad = (): void => {
    http.expectOne({method: 'GET', url: ratingUrl}).flush({user_rating: 2});
    tick();
    fixture.detectChanges();
    stars = fixture.nativeElement.querySelectorAll('.oppia-rating-star');
  };

  beforeEach(fakeAsync(() => {
    fixture = getFixture();
    http = TestBed.inject(HttpTestingController);
    alertsService = TestBed.inject(AlertsService);
    spyOn(
      TestBed.inject(ExplorationModeService),
      'isInStoryChapterMode'
    ).and.returnValue(false);
    spyOn(alertsService, 'addWarning');
    startLoad();
    finishLoad();
  }));

  const remountPlayer = (): void => {
    const player = fixture.componentRef.componentType;
    fixture.destroy();
    fixture = TestBed.createComponent(player);
    startLoad();
  };

  const selectRating = (rating: number): void => {
    stars[rating - 1].dispatchEvent(
      new KeyboardEvent('keydown', {key: 'Enter'})
    );
  };

  const expectSave = (rating: number): TestRequest => {
    const request = http.expectOne({method: 'PUT', url: ratingUrl});
    expect(request.request.body).toEqual({user_rating: rating});
    return request;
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

  it('should keep a confirmed rating when the remount load finishes after the save', fakeAsync(() => {
    selectRating(4);
    remountPlayer();
    finishSave(expectSave(4));
    finishLoad();

    expect(TestBed.inject(LearnerViewRatingService).getUserRating()).toBe(4);
    expect(stars[3].classList.contains('fas')).toBeTrue();
    expect(stars[4].classList.contains('far')).toBeTrue();

    selectRating(2);
    tick();
    finishSave(expectSave(2));
  }));

  it('should compare against the pending selection after remounting', fakeAsync(() => {
    selectRating(4);
    const pendingSave = expectSave(4);
    remountPlayer();
    finishLoad();
    expect(stars[3].classList.contains('fas')).toBeTrue();

    selectRating(4);
    selectRating(2);
    finishSave(pendingSave);
    finishSave(expectSave(2));
    http.expectNone(ratingUrl);
    expect(TestBed.inject(LearnerViewRatingService).getUserRating()).toBe(2);
    expect(stars[2].classList.contains('far')).toBeTrue();
  }));

  it('should ignore a failed save superseded by a selection on a remounted card', fakeAsync(() => {
    selectRating(3);
    const earlierSave = expectSave(3);
    const restoreRating = spyOn(
      RatingDisplayComponent.prototype,
      'restoreRating'
    );
    spyOn(alertsService, 'addSuccessMessage');

    remountPlayer();
    finishLoad();
    selectRating(4);
    failSave(earlierSave);

    expect(alertsService.addWarning).not.toHaveBeenCalled();
    expect(restoreRating).not.toHaveBeenCalled();
    expect(stars[3].classList.contains('fas')).toBeTrue();
    finishSave(expectSave(4));
    expect(alertsService.addSuccessMessage).toHaveBeenCalledTimes(1);
    expect(TestBed.inject(LearnerViewRatingService).getUserRating()).toBe(4);
  }));

  it('should ignore a failed save when the rating display is hidden', fakeAsync(() => {
    selectRating(4);
    fixture.componentInstance.userIsLoggedIn = false;
    fixture.detectChanges();

    failSave(expectSave(4));
    expect(alertsService.addWarning).not.toHaveBeenCalled();
  }));

  it('should restore the saved rating after a pending selection fails across remounts', fakeAsync(() => {
    selectRating(3);
    selectRating(4);
    const restoreRating = spyOn(
      RatingDisplayComponent.prototype,
      'restoreRating'
    );
    remountPlayer();
    finishLoad();

    finishSave(expectSave(3));
    expect(stars[3].classList.contains('fas')).toBeTrue();
    stars[4].focus();
    failSave(expectSave(4));
    expect(restoreRating).not.toHaveBeenCalled();
    expect(stars[4].classList.contains('fas')).toBeTrue();
    stars[4].blur();
    fixture.detectChanges();
    expect(stars[3].classList.contains('far')).toBeTrue();

    selectRating(4);
    tick();
    finishSave(expectSave(4));
  }));

  it('should show the saved rating when tabbing out after a failed save', fakeAsync(() => {
    stars[3].focus();
    selectRating(4);
    failSave(expectSave(4));

    stars[4].focus();
    fixture.detectChanges();
    expect(stars[4].classList.contains('fas')).toBeTrue();

    stars[4].blur();
    fixture.detectChanges();
    expect(stars[1].classList.contains('fas')).toBeTrue();
    expect(stars[2].classList.contains('far')).toBeTrue();
    expect(stars[4].classList.contains('far')).toBeTrue();
  }));

  it('should keep the final selection when save responses resolve in reverse order', fakeAsync(() => {
    const service = TestBed.inject(LearnerViewRatingService);
    const backend = TestBed.inject(LearnerViewRatingBackendApiService);
    let finishFirstSave!: () => void;
    const firstSave = new Promise<{user_rating: number}>(resolve => {
      finishFirstSave = () => resolve({user_rating: 3});
    });
    // Make the second response ready before the first save finishes.
    const save = spyOn(backend, 'submitUserRatingAsync').and.returnValues(
      firstSave,
      Promise.resolve({user_rating: 4})
    );

    selectRating(3);
    selectRating(4);
    tick();
    expect(save).toHaveBeenCalledOnceWith(3);

    finishFirstSave();
    tick();
    fixture.detectChanges();
    selectRating(4);
    tick();

    expect(save.calls.allArgs()).toEqual([[3], [4]]);
    expect(service.getUserRating()).toBe(4);
    expect(stars[3].classList.contains('fas')).toBeTrue();
  }));

  it('should ignore a failed save for an earlier selection of the same star', fakeAsync(() => {
    selectRating(3);
    selectRating(4);
    selectRating(3);

    failSave(expectSave(3));
    finishSave(expectSave(4));
    expect(stars[2].classList.contains('fas')).toBeTrue();
    expect(stars[3].classList.contains('far')).toBeTrue();
    expect(alertsService.addWarning).not.toHaveBeenCalled();
    finishSave(expectSave(3));
  }));

  it('should restore an earlier save when the latest rating fails', fakeAsync(() => {
    selectRating(3);
    selectRating(4);

    finishSave(expectSave(3));
    failSave(expectSave(4));
    expect(stars[2].classList.contains('fas')).toBeTrue();
    expect(stars[3].classList.contains('far')).toBeTrue();
    expect(alertsService.addWarning).toHaveBeenCalledTimes(1);
  }));

  it('should save the latest selection after an earlier save fails', fakeAsync(() => {
    selectRating(3);
    selectRating(4);

    failSave(expectSave(3));
    expect(stars[3].classList.contains('fas')).toBeTrue();
    expect(alertsService.addWarning).not.toHaveBeenCalled();
    finishSave(expectSave(4));
    expect(TestBed.inject(LearnerViewRatingService).getUserRating()).toBe(4);
  }));
};
