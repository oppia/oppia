// Copyright 2020 The Oppia Authors. All Rights Reserved.
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// you may obtain a copy of the License at
//
//      http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS-IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

/**
 * @fileoverview Unit tests for EditableExplorationBackendApiService.
 */

import {TestBed, fakeAsync, flushMicrotasks} from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';
import {HttpErrorResponse} from '@angular/common/http';
import {EditableExplorationBackendApiService} from 'domain/exploration/editable-exploration-backend-api.service';
import {
  EditableExplorationBackendDict,
  EditableExplorationBackendResponse,
} from 'domain/exploration/editable-exploration.model';
import {Exploration} from 'domain/exploration/exploration.model';
import {ExplorationMetadata} from 'domain/exploration/exploration-metadata.model';
import {
  FetchExplorationBackendResponse,
  ReadOnlyExplorationBackendApiService,
} from 'domain/exploration/read-only-exploration-backend-api.service';
import {CsrfTokenService} from 'services/csrf-token.service';

describe('EditableExplorationBackendApiService', () => {
  let editableExplorationBackendApiService: EditableExplorationBackendApiService;
  let readOnlyExplorationBackendApiService: ReadOnlyExplorationBackendApiService;
  let httpTestingController: HttpTestingController;
  let csrfService: CsrfTokenService;

  // Sample raw response returned by the editable exploration endpoint.
  const sampleDataResults: EditableExplorationBackendDict = {
    exploration_id: '0',
    auto_tts_enabled: false,
    draft_changes: [],
    is_version_of_draft_valid: true,
    init_state_name: 'Introduction',
    param_changes: [],
    param_specs: {},
    states: {},
    title: 'Test Exploration',
    language_code: 'en',
    draft_change_list_id: 0,
    version: 1,
    next_content_id_index: 1,
    exploration_metadata: {
      title: 'Test Exploration',
      category: 'Algebra',
      objective: 'To learn',
      language_code: 'en',
      tags: [],
      blurb: '',
      author_notes: '',
      states_schema_version: 50,
      init_state_name: 'Introduction',
      param_specs: {},
      param_changes: [],
      auto_tts_enabled: false,
      edits_allowed: true,
    },
    category: 'Algebra',
    objective: 'To learn',
    tags: [],
    rights: {
      owner_names: [],
      editor_names: [],
      voice_artist_names: [],
      viewer_names: [],
      status: 'private',
      cloned_from: null,
      community_owned: false,
      viewable_if_private: true,
    },
    email_preferences: {
      mute_feedback_notifications: false,
      mute_suggestion_notifications: false,
    },
    exploration_is_linked_to_story: false,
    show_state_editor_tutorial_on_load: false,
    show_state_translation_tutorial_on_load: false,
    displayable_language_codes: [],
    preferred_language_codes: [],
    edits_allowed: true,
  };

  const sampleReadOnlyDataResults: FetchExplorationBackendResponse = {
    can_edit: true,
    exploration: {
      init_state_name: 'Introduction',
      param_changes: [],
      param_specs: {},
      states: {},
      title: 'Test Exploration',
      language_code: 'en',
      objective: 'To learn',
      next_content_id_index: 1,
    },
    exploration_metadata: sampleDataResults.exploration_metadata,
    exploration_id: '0',
    is_logged_in: true,
    session_id: 'sample-session',
    version: 1,
    preferred_audio_language_code: 'en',
    preferred_language_codes: [],
    auto_tts_enabled: false,
    record_playthrough_probability: 1,
    draft_change_list_id: 0,
    has_viewed_lesson_info_modal_once: false,
    furthest_reached_checkpoint_exp_version: 1,
    furthest_reached_checkpoint_state_name: 'Introduction',
    most_recently_reached_checkpoint_state_name: 'Introduction',
    most_recently_reached_checkpoint_exp_version: 1,
    displayable_language_codes: [],
  };

  const expectConvertedResponse = (
    successHandler: jasmine.Spy,
    expectedTitle: string,
    expectedVersion: number
  ): void => {
    const response = successHandler.calls.mostRecent()
      .args[0] as EditableExplorationBackendResponse;

    expect(response.exploration instanceof Exploration).toBe(true);
    expect(response.exploration.title).toBe(expectedTitle);
    expect(
      response.exploration_metadata instanceof ExplorationMetadata
    ).toBe(true);
    expect(response.exploration_id).toBe('0');
    expect(response.version).toBe(expectedVersion);
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        EditableExplorationBackendApiService,
        ReadOnlyExplorationBackendApiService,
        CsrfTokenService,
      ],
    });

    editableExplorationBackendApiService = TestBed.inject(
      EditableExplorationBackendApiService
    );
    readOnlyExplorationBackendApiService = TestBed.inject(
      ReadOnlyExplorationBackendApiService
    );
    csrfService = TestBed.inject(CsrfTokenService);
    httpTestingController = TestBed.inject(HttpTestingController);

    spyOn(csrfService, 'getTokenAsync').and.returnValue(
      Promise.resolve('sample-csrf-token')
    );
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('should successfully fetch an existing exploration from the backend', fakeAsync(() => {
    const successHandler = jasmine.createSpy('success');
    const failHandler = jasmine.createSpy('fail');

    editableExplorationBackendApiService
      .fetchExplorationAsync('0')
      .then(successHandler, failHandler);

    const req = httpTestingController.expectOne('/createhandler/data/0');
    expect(req.request.method).toEqual('GET');
    req.flush(sampleDataResults);

    flushMicrotasks();

    expectConvertedResponse(successHandler, 'Test Exploration', 1);
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it('should preserve nullable draft fields from the backend', fakeAsync(() => {
    const successHandler = jasmine.createSpy('success');
    const failHandler = jasmine.createSpy('fail');

    editableExplorationBackendApiService
      .fetchExplorationAsync('0')
      .then(successHandler, failHandler);

    const req = httpTestingController.expectOne('/createhandler/data/0');
    expect(req.request.method).toEqual('GET');
    req.flush({
      ...sampleDataResults,
      draft_changes: null,
      is_version_of_draft_valid: null,
    });

    flushMicrotasks();

    const response = successHandler.calls.mostRecent()
      .args[0] as EditableExplorationBackendResponse;

    expect(response.draft_changes).toBeNull();
    expect(response.is_version_of_draft_valid).toBeNull();
    expect(response.exploration instanceof Exploration).toBe(true);
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it('should fetch and apply the draft of an exploration', fakeAsync(() => {
    const successHandler = jasmine.createSpy('success');
    const failHandler = jasmine.createSpy('fail');

    editableExplorationBackendApiService
      .fetchApplyDraftExplorationAsync('0')
      .then(successHandler, failHandler);

    const req = httpTestingController.expectOne(
      '/createhandler/data/0?apply_draft=true'
    );
    expect(req.request.method).toEqual('GET');
    req.flush(sampleDataResults);

    flushMicrotasks();

    expectConvertedResponse(successHandler, 'Test Exploration', 1);
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it('should use the rejection handler if the backend request failed', fakeAsync(() => {
    const successHandler = jasmine.createSpy('success');
    const failHandler = jasmine.createSpy('fail');

    editableExplorationBackendApiService
      .fetchExplorationAsync('1')
      .then(successHandler, failHandler);

    const req = httpTestingController.expectOne('/createhandler/data/1');
    const errorResponse = new HttpErrorResponse({
      error: 'Error loading exploration 1.',
      status: 500,
      statusText: 'Internal Server Error',
    });
    expect(req.request.method).toEqual('GET');
    req.error(new ErrorEvent('Error'), errorResponse);

    flushMicrotasks();

    expect(successHandler).not.toHaveBeenCalled();
    expect(failHandler).toHaveBeenCalled();
  }));

  it('should update an exploration after fetching it from the backend', fakeAsync(() => {
    const successHandler = jasmine.createSpy('success');
    const failHandler = jasmine.createSpy('fail');
    let exploration!: EditableExplorationBackendResponse;

    editableExplorationBackendApiService
      .fetchExplorationAsync('0')
      .then(data => {
        exploration = data;
      });

    const req = httpTestingController.expectOne('/createhandler/data/0');
    expect(req.request.method).toEqual('GET');
    req.flush(sampleDataResults);

    flushMicrotasks();

    exploration.exploration.title = 'New Title';
    exploration.version = 2;

    editableExplorationBackendApiService
      .updateExplorationAsync(
        exploration.exploration_id ?? '',
        exploration.version ?? 0,
        exploration.exploration.title,
        []
      )
      .then(successHandler, failHandler);

    const updateReq = httpTestingController.expectOne('/createhandler/data/0');
    expect(updateReq.request.method).toEqual('PUT');
    updateReq.flush({...sampleDataResults, title: 'New Title', version: 2});

    flushMicrotasks();

    expectConvertedResponse(successHandler, 'New Title', 2);
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it('should not cache exploration from backend into read only service', fakeAsync(() => {
    const successHandler = jasmine.createSpy('success');
    const failHandler = jasmine.createSpy('fail');
    let exploration!: FetchExplorationBackendResponse;

    readOnlyExplorationBackendApiService
      .loadLatestExplorationAsync('0')
      .then(data => {
        exploration = data;
      });

    const req = httpTestingController.expectOne('/explorehandler/init/0');
    expect(req.request.method).toEqual('GET');
    req.flush(sampleReadOnlyDataResults);

    flushMicrotasks();

    expect(readOnlyExplorationBackendApiService.isCached('0')).toBe(true);

    exploration.version = 2;

    editableExplorationBackendApiService
      .updateExplorationAsync(
        exploration.exploration_id,
        exploration.version,
        'Minor edits',
        []
      )
      .then(successHandler, failHandler);

    const updateReq = httpTestingController.expectOne('/createhandler/data/0');
    expect(updateReq.request.method).toEqual('PUT');
    updateReq.flush({...sampleDataResults, version: 2});

    flushMicrotasks();

    expectConvertedResponse(successHandler, 'Test Exploration', 2);
    expect(failHandler).not.toHaveBeenCalled();
    expect(readOnlyExplorationBackendApiService.isCached('0')).toBe(false);
  }));

  it('should delete exploration from the backend', fakeAsync(() => {
    const successHandler = jasmine.createSpy('success');
    const failHandler = jasmine.createSpy('fail');
    let exploration!: EditableExplorationBackendResponse;

    editableExplorationBackendApiService
      .fetchExplorationAsync('0')
      .then(data => {
        exploration = data;
      });

    const req = httpTestingController.expectOne('/createhandler/data/0');
    expect(req.request.method).toEqual('GET');
    req.flush(sampleDataResults);

    flushMicrotasks();

    exploration.exploration.title = 'New Title';
    exploration.version = 2;

    editableExplorationBackendApiService
      .updateExplorationAsync(
        exploration.exploration_id ?? '',
        exploration.version ?? 0,
        'Minor edits',
        []
      )
      .then(successHandler, failHandler);

    const updateReq = httpTestingController.expectOne('/createhandler/data/0');
    expect(updateReq.request.method).toEqual('PUT');
    updateReq.flush({...sampleDataResults, title: 'New Title', version: 2});

    flushMicrotasks();

    expectConvertedResponse(successHandler, 'New Title', 2);
    expect(failHandler).not.toHaveBeenCalled();

    editableExplorationBackendApiService
      .deleteExplorationAsync(exploration.exploration_id ?? '')
      .then(successHandler, failHandler);

    const deleteReq = httpTestingController.expectOne('/createhandler/data/0');
    expect(deleteReq.request.method).toEqual('DELETE');
    deleteReq.flush({});

    flushMicrotasks();

    expect(successHandler).toHaveBeenCalledWith({});
    expect(failHandler).not.toHaveBeenCalled();
    expect(readOnlyExplorationBackendApiService.isCached('0')).toBe(false);
  }));

  it('should update most recently reached checkpoint state name and most recently reached checkpoint exploration version for logged-in learner', fakeAsync(() => {
    const successHandler = jasmine.createSpy(' success');
    const failHandler = jasmine.createSpy('fail');

    const explorationId = '0';
    const mostRecentlyReachedCheckpointExpVersion = 1;
    const mostRecentlyReachedCheckpointStateName = 'State A';

    const payload = {
      most_recently_reached_checkpoint_exp_version:
        mostRecentlyReachedCheckpointExpVersion,
      most_recently_reached_checkpoint_state_name:
        mostRecentlyReachedCheckpointStateName,
    };

    editableExplorationBackendApiService
      .recordMostRecentlyReachedCheckpointAsync(
        explorationId,
        mostRecentlyReachedCheckpointExpVersion,
        mostRecentlyReachedCheckpointStateName,
        true
      )
      .then(successHandler, failHandler);

    const req = httpTestingController.expectOne(
      `/explorehandler/checkpoint_reached/${explorationId}`
    );
    expect(req.request.method).toEqual('PUT');
    expect(req.request.body).toEqual(payload);

    req.flush({status: 200, statusText: 'Success.'});
    flushMicrotasks();

    expect(successHandler).toHaveBeenCalled();
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it('should update most recently reached checkpoint state name and most recently reached checkpoint exploration version for logged-out learner', fakeAsync(() => {
    const successHandler = jasmine.createSpy('success');
    const failHandler = jasmine.createSpy('fail');

    const explorationId = '0';
    const mostRecentlyReachedCheckpointExpVersion = 1;
    const mostRecentlyReachedCheckpointStateName = 'State A';

    const loggedOutPayload = {
      unique_progress_url_id: '123456',
      most_recently_reached_checkpoint_exp_version:
        mostRecentlyReachedCheckpointExpVersion,
      most_recently_reached_checkpoint_state_name:
        mostRecentlyReachedCheckpointStateName,
    };

    editableExplorationBackendApiService
      .recordMostRecentlyReachedCheckpointAsync(
        explorationId,
        mostRecentlyReachedCheckpointExpVersion,
        mostRecentlyReachedCheckpointStateName,
        false,
        '123456'
      )
      .then(successHandler, failHandler);

    const req = httpTestingController.expectOne(
      `/explorehandler/checkpoint_reached_by_logged_out_user/${explorationId}`
    );
    expect(req.request.method).toEqual('PUT');
    expect(req.request.body).toEqual(loggedOutPayload);

    req.flush({status: 200, statusText: 'Success.'});
    flushMicrotasks();

    expect(successHandler).toHaveBeenCalled();
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it('should record checkpoint progress and return unique progress id of logged out learner', fakeAsync(() => {
    const successHandler = jasmine.createSpy('success');
    const failHandler = jasmine.createSpy('fail');

    const explorationId = '0';
    const mostRecentlyReachedCheckpointExpVersion = 1;
    const mostRecentlyReachedCheckpointStateName = 'State A';

    const payload = {
      most_recently_reached_checkpoint_exp_version:
        mostRecentlyReachedCheckpointExpVersion,
      most_recently_reached_checkpoint_state_name:
        mostRecentlyReachedCheckpointStateName,
    };

    editableExplorationBackendApiService
      .recordProgressAndFetchUniqueProgressIdOfLoggedOutLearner(
        explorationId,
        mostRecentlyReachedCheckpointExpVersion,
        mostRecentlyReachedCheckpointStateName
      )
      .then(successHandler, failHandler);

    const req = httpTestingController.expectOne(
      `/explorehandler/checkpoint_reached_by_logged_out_user/${explorationId}`
    );
    expect(req.request.method).toEqual('POST');
    expect(req.request.body).toEqual(payload);

    req.flush({status: 200, statusText: 'Success.'});
    flushMicrotasks();

    expect(successHandler).toHaveBeenCalled();
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it('should convert logged out progress to logged in progress successfully', fakeAsync(() => {
    const successHandler = jasmine.createSpy('success');
    const failHandler = jasmine.createSpy('fail');

    const explorationId = '0';
    const payload = {
      unique_progress_url_id: 'abcdef',
    };

    editableExplorationBackendApiService
      .changeLoggedOutProgressToLoggedInProgressAsync(explorationId, 'abcdef')
      .then(successHandler, failHandler);

    const req = httpTestingController.expectOne(
      `/sync_logged_out_and_logged_in_progress/${explorationId}`
    );
    expect(req.request.method).toEqual('POST');
    expect(req.request.body).toEqual(payload);

    req.flush({status: 200, statusText: 'Success.'});
    flushMicrotasks();

    expect(successHandler).toHaveBeenCalled();
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it('should reset the exploration progress successfully', fakeAsync(() => {
    const successHandler = jasmine.createSpy('success');
    const failHandler = jasmine.createSpy('fail');

    const explorationId = '0';
    const payload = {
      most_recently_reached_checkpoint_state_name: null,
    };

    editableExplorationBackendApiService
      .resetExplorationProgressAsync(explorationId)
      .then(successHandler, failHandler);

    const req = httpTestingController.expectOne(
      `/explorehandler/restart/${explorationId}`
    );
    expect(req.request.method).toEqual('PUT');
    expect(req.request.body).toEqual(payload);

    req.flush({status: 200, statusText: 'Success.'});
    flushMicrotasks();

    expect(successHandler).toHaveBeenCalled();
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it('should mark lesson info viewed once by the learner', fakeAsync(() => {
    const successHandler = jasmine.createSpy('success');
    const failHandler = jasmine.createSpy('fail');

    const payload = {
      user_has_viewed_lesson_info_modal_once: true,
    };

    editableExplorationBackendApiService
      .recordLearnerHasViewedLessonInfoModalOnce()
      .then(successHandler, failHandler);

    const req = httpTestingController.expectOne('/userinfohandler/data');
    expect(req.request.method).toEqual('PUT');
    expect(req.request.body).toEqual(payload);

    req.flush({status: 200});
    flushMicrotasks();

    expect(successHandler).toHaveBeenCalled();
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it('should use the rejection handler if the backend request failed', fakeAsync(() => {
    const successHandler = jasmine.createSpy('success');
    const failHandler = jasmine.createSpy('fail');

    let exploration!: EditableExplorationBackendResponse;

    editableExplorationBackendApiService
      .fetchExplorationAsync('0')
      .then(data => {
        exploration = data;
      });

    const req = httpTestingController.expectOne('/createhandler/data/0');
    expect(req.request.method).toEqual('GET');
    req.flush(sampleDataResults);

    flushMicrotasks();

    editableExplorationBackendApiService
      .deleteExplorationAsync(exploration.exploration_id ?? '')
      .then(successHandler, failHandler);

    const deleteReq = httpTestingController.expectOne('/createhandler/data/0');
    expect(deleteReq.request.method).toEqual('DELETE');
    deleteReq.flush(
      {error: 'Error deleting exploration 1.'},
      {status: 500, statusText: 'Internal Server Error'}
    );

    flushMicrotasks();

    expect(successHandler).not.toHaveBeenCalled();
    expect(failHandler).toHaveBeenCalled();
  }));
});
