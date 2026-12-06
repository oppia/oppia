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
 * @fileoverview Unit tests for FeedbackBackendApiService.
 */

import {
  HttpErrorResponse,
  provideHttpClient,
  withInterceptorsFromDi,
  withXhr,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import {fakeAsync, flushMicrotasks, TestBed} from '@angular/core/testing';

import {FeedbackBackendApiService} from 'domain/feedback/feedback-backend-api.service';
import {
  ReportType,
  LessonFeedbackModel,
  PlatformFeedbackModel,
  ReportAnIssueCategory,
} from 'domain/feedback/feedback.model';
import {ImageLocalStorageService} from 'services/image-local-storage.service';
import {ImageUploadHelperService} from 'services/image-upload-helper.service';
import {throwError} from 'rxjs';
import {
  CreatorFeedbackType,
  FeedbackFilterState,
  FeedbackStatus,
  FeedbackStatusCountsBackendResponse,
  LessonFeedbackDetailResponse,
  TechnicalTeamType,
} from './feedback.model';

describe('Feedback backend api service', () => {
  let feedbackBackendApiService: FeedbackBackendApiService;
  let httpTestingController: HttpTestingController;
  let imageLocalStorageService: ImageLocalStorageService;
  let imageUploadHelperService: ImageUploadHelperService;

  const sendALessonFeedbackPayload = LessonFeedbackModel.createForSubmission({
    feedbackText: 'Hello',
    lesson_metadata: {
      explorationId: 'test',
      explorationVersion: 1,
      stateName: 'intro',
      stateIndex: 1,
      learnerCurrentAnswer: 'test',
    },
  });

  const issueReportPayload = PlatformFeedbackModel.createForSubmission({
    source: ReportType.LESSON,
    reportMessage: 'text',
    pageUrl: 'http://localhost:8181/explore/test',
    explorationContext: {
      explorationId: 'test',
      explorationVersion: 1,
      stateName: 'intro',
      stateIndex: 1,
      learnerCurrentAnswer: 'test',
    },
    category: ReportAnIssueCategory.BROKEN_LAYOUT_OR_IMAGE,
    includeTechnicalLogs: false,
    sessionInfo: null,
    screenshotFilename: null,
  });

  const filterState1 = {
    status: FeedbackStatus.OPEN,
    searchText: 'test',
    dateRange: {
      start: new Date('2021-01-01'),
      end: new Date('2021-02-01'),
    },
    technicalTeam: TechnicalTeamType.TECH_EXTERNAL,
    creatorFeedbackType: CreatorFeedbackType.FEEDBACK,
  };

  const filterState2 = {
    status: FeedbackStatus.OPEN,
    searchText: 'test',
    dateRange: {
      start: new Date('2021-01-01'),
      end: new Date('2021-02-01'),
    },
    technicalTeam: TechnicalTeamType.TECH_INTERNAL,
    creatorFeedbackType: CreatorFeedbackType.FEEDBACK,
  };

  const filterState3 = {
    status: FeedbackStatus.OPEN,
    searchText: 'test',
    dateRange: {
      start: new Date('2021-01-01'),
      end: null,
    },
    technicalTeam: TechnicalTeamType.TECH_EXTERNAL,
    creatorFeedbackType: CreatorFeedbackType.FEEDBACK,
  };

  const createLearnerFeedbackFilterState = (
    status: FeedbackStatus,
    dateRange: {start: Date | null; end: Date | null} = {start: null, end: null}
  ): FeedbackFilterState => ({
    searchText: '',
    status,
    technicalTeam: TechnicalTeamType.TECH_EXTERNAL,
    creatorFeedbackType: CreatorFeedbackType.FEEDBACK,
    dateRange,
  });

  const detailedReportResponse = {
    id: 'test_report_id',
    report_message: 'Test report',
    source: 'lesson',
    status: 'open',
    platform: 'web',
    destination_dashboard: TechnicalTeamType.TECH_EXTERNAL,
    page_url: 'http://localhost',
    category: null,
    lesson_metadata: null,
    include_technical_logs: false,
    session_info: null,
    screenshot_filename: null,
    screenshot_entity_id: null,
    created_on_msecs: 123456,
  };

  const detailLessonFeedbackResponse: LessonFeedbackDetailResponse = {
    id: 'test_report_id',
    feedback_text: 'Test report',
    status: FeedbackStatus.OPEN,
    lesson_metadata: {
      exploration_id: 'test',
      exploration_version: 1,
      state_name: 'intro',
      state_index: 1,
      learner_current_answer: 'test',
    },
    parent_feedback_id: null,
    response_list: [],
    unread_response_count: 0,
    created_on_msecs: 123456,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [],
      providers: [
        provideHttpClient(withXhr(), withInterceptorsFromDi()),
        provideHttpClientTesting(),
      ],
    });

    feedbackBackendApiService = TestBed.inject(FeedbackBackendApiService);
    httpTestingController = TestBed.inject(HttpTestingController);
    imageLocalStorageService = TestBed.inject(ImageLocalStorageService);
    imageUploadHelperService = TestBed.inject(ImageUploadHelperService);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('should fetch captcha config', fakeAsync(() => {
    const onSuccess = jasmine.createSpy('onSuccess');

    feedbackBackendApiService.fetchCaptchaConfigAsync().then(onSuccess);

    const req = httpTestingController.expectOne(
      '/feedback_captcha_config_handler'
    );
    expect(req.request.method).toEqual('GET');
    req.flush({site_key: 'site_key'});
    flushMicrotasks();

    expect(onSuccess).toHaveBeenCalledWith({site_key: 'site_key'});
  }));

  it('should return empty screenshot data when no screenshot is staged', fakeAsync(() => {
    const onSuccess = jasmine.createSpy('onSuccess');

    feedbackBackendApiService
      .getStagedScreenshotSubmissionDataAsync(null)
      .then(onSuccess);
    flushMicrotasks();

    expect(onSuccess).toHaveBeenCalledWith({
      screenshotFilename: null,
      screenshotFile: null,
    });
  }));

  it('should serialize a staged screenshot from local storage', fakeAsync(() => {
    const imageBlob = new Blob(['image-data'], {type: 'image/png'});
    spyOn(imageLocalStorageService, 'getRawImageData').and.returnValue(
      'data:image/png;base64,aW1hZ2UtZGF0YQ=='
    );
    spyOn(
      imageUploadHelperService,
      'convertImageDataToImageFile'
    ).and.returnValue(imageBlob);
    spyOn(
      imageLocalStorageService,
      'getFilenameToBase64MappingAsync'
    ).and.resolveTo({
      'reply.png': 'aW1hZ2UtZGF0YQ==',
    });
    const onSuccess = jasmine.createSpy('onSuccess');

    feedbackBackendApiService
      .getStagedScreenshotSubmissionDataAsync('reply.png')
      .then(onSuccess);
    flushMicrotasks();

    expect(imageLocalStorageService.getRawImageData).toHaveBeenCalledWith(
      'reply.png'
    );
    expect(
      imageUploadHelperService.convertImageDataToImageFile
    ).toHaveBeenCalledWith('data:image/png;base64,aW1hZ2UtZGF0YQ==');
    expect(
      imageLocalStorageService.getFilenameToBase64MappingAsync
    ).toHaveBeenCalledWith([
      {
        filename: 'reply.png',
        imageBlob,
      },
    ]);
    expect(onSuccess).toHaveBeenCalledWith({
      screenshotFilename: 'reply.png',
      screenshotFile: 'aW1hZ2UtZGF0YQ==',
    });
  }));

  it('should reject if staged screenshot is missing from local storage', fakeAsync(() => {
    const onFailure = jasmine.createSpy('onFailure');
    spyOn(imageLocalStorageService, 'getRawImageData').and.returnValue(null);

    feedbackBackendApiService
      .getStagedScreenshotSubmissionDataAsync('missing.png')
      .catch(onFailure);
    flushMicrotasks();

    expect(onFailure).toHaveBeenCalledWith(
      new Error('No staged feedback screenshot found.')
    );
  }));

  it('should submit send a lesson feedback', fakeAsync(() => {
    const onSuccess = jasmine.createSpy('onSuccess');

    feedbackBackendApiService
      .submitLessonFeedbackAsync(sendALessonFeedbackPayload, null)
      .then(onSuccess);

    const req = httpTestingController.expectOne('/feedback');
    expect(req.request.method).toEqual('POST');
    expect(req.request.body).toEqual(
      sendALessonFeedbackPayload.toBackendDict()
    );
    req.flush({id: 'thread_id'});
    flushMicrotasks();

    expect(onSuccess).toHaveBeenCalledWith({id: 'thread_id'});
  }));

  it('should reject with http error when feedback submission fails', fakeAsync(() => {
    const onFailure = jasmine.createSpy('onFailure');

    feedbackBackendApiService
      .submitLessonFeedbackAsync(sendALessonFeedbackPayload, null)
      .catch(onFailure);

    const req = httpTestingController.expectOne('/feedback');
    req.flush(
      {error: 'Invalid feedback.'},
      {
        status: 400,
        statusText: 'Bad Request',
      }
    );
    flushMicrotasks();

    expect(
      onFailure.calls.mostRecent().args[0] instanceof HttpErrorResponse
    ).toBe(true);
  }));

  it('should rethrow non-http errors during feedback submission', fakeAsync(() => {
    const error = new Error('Unexpected error.');
    const serviceWithFailingHttp = new FeedbackBackendApiService(
      {
        post: () => throwError(error),
      } as never,
      imageLocalStorageService,
      imageUploadHelperService
    );
    const onFailure = jasmine.createSpy('onFailure');

    serviceWithFailingHttp
      .submitLessonFeedbackAsync(sendALessonFeedbackPayload, null)
      .catch(onFailure);
    flushMicrotasks();

    expect(onFailure).toHaveBeenCalledWith(error);
  }));

  it('should submit site and lesson issue report', fakeAsync(() => {
    const onSuccess = jasmine.createSpy('onSuccess');

    feedbackBackendApiService
      .submitSiteAndLessonIssueReportAsync(issueReportPayload, 'captcha-token')
      .then(onSuccess);
    flushMicrotasks();
    const req = httpTestingController.expectOne('/platform-feedback');
    expect(req.request.method).toEqual('POST');
    expect(req.request.body).toEqual({
      ...issueReportPayload.toBackendDict(),
      screenshot_file: null,
      captcha_token: 'captcha-token',
    });
    req.flush({id: 'thread_id'});
    flushMicrotasks();

    expect(onSuccess).toHaveBeenCalledWith({id: 'thread_id'});
  }));

  it('should fetch LEAP technical dashboard report list', fakeAsync(() => {
    const onSuccess = jasmine.createSpy('onSuccess');
    feedbackBackendApiService
      .fetchTechnicalDashboardFeedbackListAsync(filterState1, 'cursor')
      .then(onSuccess);

    const req = httpTestingController.expectOne(
      request =>
        request.method === 'GET' &&
        request.url ===
          `/platform-feedback/technical/${filterState1.technicalTeam}`
    );
    expect(req.request.params.get('status')).toBe(filterState1.status);
    expect(req.request.params.get('cursor')).toBe('cursor');
    expect(req.request.params.get('date_from_msecs')).toBe(
      String(filterState1.dateRange.start.getTime())
    );

    expect(req.request.params.get('date_to_msecs')).toBe(
      String(filterState1.dateRange.end.getTime())
    );

    req.flush({
      summaries: [],
      next_cursor: 'cursor',
      more: false,
    });

    flushMicrotasks();
    expect(onSuccess).toHaveBeenCalledWith({
      summaries: [],
      next_cursor: 'cursor',
      more: false,
    });
  }));

  it('should omit optional query parameters when they are not provided', fakeAsync(() => {
    const onSuccess = jasmine.createSpy('onSuccess');
    feedbackBackendApiService.fetchMyFeedbackListAsync().then(onSuccess);

    const req = httpTestingController.expectOne(
      request => request.method === 'GET' && request.url === '/my_feedback'
    );
    expect(req.request.params.toString()).toBe('');

    req.flush({summaries: [], next_cursor: null, more: false});
    flushMicrotasks();
    expect(onSuccess).toHaveBeenCalledWith({
      summaries: [],
      next_cursor: null,
      more: false,
    });
  }));

  it('should omit the status parameter for an empty status list', fakeAsync(() => {
    const onSuccess = jasmine.createSpy('onSuccess');
    feedbackBackendApiService
      .fetchMyFeedbackListAsync(null, [])
      .then(onSuccess);

    const req = httpTestingController.expectOne(
      request => request.method === 'GET' && request.url === '/my_feedback'
    );
    expect(req.request.params.get('status')).toBeNull();

    req.flush({summaries: [], next_cursor: null, more: false});
    flushMicrotasks();
    expect(onSuccess).toHaveBeenCalled();
  }));

  it('should keep zero-millisecond date bounds in the request', fakeAsync(() => {
    const onSuccess = jasmine.createSpy('onSuccess');
    feedbackBackendApiService
      .fetchMyFeedbackListAsync(null, null, 0, 0)
      .then(onSuccess);

    const req = httpTestingController.expectOne(
      request => request.method === 'GET' && request.url === '/my_feedback'
    );
    // Zero is a valid timestamp bound and must not be dropped from the query.
    expect(req.request.params.get('date_from_msecs')).toBe('0');
    expect(req.request.params.get('date_to_msecs')).toBe('0');

    req.flush({summaries: [], next_cursor: null, more: false});
    flushMicrotasks();
    expect(onSuccess).toHaveBeenCalled();
  }));

  it(
    'should send no status filter when fetching learner feedback with' +
      ' the all statuses filter',
    fakeAsync(() => {
      const onSuccess = jasmine.createSpy('onSuccess');
      feedbackBackendApiService
        .fetchLearnerLessonFeedbackListAsync(
          createLearnerFeedbackFilterState(FeedbackStatus.ALL),
          'cursor1'
        )
        .then(onSuccess);

      const req = httpTestingController.expectOne(
        request => request.method === 'GET' && request.url === '/my_feedback'
      );
      expect(req.request.params.get('status')).toBeNull();
      expect(req.request.params.get('cursor')).toBe('cursor1');

      req.flush({summaries: [], next_cursor: null, more: false});
      flushMicrotasks();
      expect(onSuccess).toHaveBeenCalled();
    })
  );

  it(
    'should map the lesson updated learner filter to the fixed backend' +
      ' status',
    fakeAsync(() => {
      feedbackBackendApiService.fetchLearnerLessonFeedbackListAsync(
        createLearnerFeedbackFilterState(FeedbackStatus.LESSON_UPDATED)
      );

      const req = httpTestingController.expectOne(
        request => request.method === 'GET' && request.url === '/my_feedback'
      );
      expect(req.request.params.get('status')).toBe(FeedbackStatus.FIXED);

      req.flush({summaries: [], next_cursor: null, more: false});
      flushMicrotasks();
    })
  );

  it(
    'should map the reviewed by team learner filter to the compliment and' +
      ' not actionable backend statuses',
    fakeAsync(() => {
      feedbackBackendApiService.fetchLearnerLessonFeedbackListAsync(
        createLearnerFeedbackFilterState(FeedbackStatus.REVIEWED_BY_TEAM)
      );

      const req = httpTestingController.expectOne(
        request => request.method === 'GET' && request.url === '/my_feedback'
      );
      expect(req.request.params.get('status')).toBe(
        `${FeedbackStatus.COMPLIMENT},${FeedbackStatus.NOT_ACTIONABLE}`
      );

      req.flush({summaries: [], next_cursor: null, more: false});
      flushMicrotasks();
    })
  );

  it(
    'should map the open learner filter to the open backend status and pass' +
      ' through date bounds',
    fakeAsync(() => {
      feedbackBackendApiService.fetchLearnerLessonFeedbackListAsync(
        createLearnerFeedbackFilterState(FeedbackStatus.OPEN, {
          start: new Date(1000),
          end: new Date(2000),
        })
      );

      const req = httpTestingController.expectOne(
        request => request.method === 'GET' && request.url === '/my_feedback'
      );
      expect(req.request.params.get('status')).toBe(FeedbackStatus.OPEN);
      expect(req.request.params.get('date_from_msecs')).toBe('1000');
      expect(req.request.params.get('date_to_msecs')).toBe('2000');

      req.flush({summaries: [], next_cursor: null, more: false});
      flushMicrotasks();
    })
  );

  it('should fetch CORE technical dashboard report list', fakeAsync(() => {
    const onSuccess = jasmine.createSpy('onSuccess');
    feedbackBackendApiService
      .fetchTechnicalDashboardFeedbackListAsync(filterState2, 'cursor')
      .then(onSuccess);

    const req = httpTestingController.expectOne(
      request =>
        request.method === 'GET' &&
        request.url ===
          `/platform-feedback/technical/${filterState2.technicalTeam}`
    );
    expect(req.request.params.get('status')).toBe(filterState2.status);
    expect(req.request.params.get('cursor')).toBe('cursor');
    expect(req.request.params.get('date_from_msecs')).toBe(
      String(filterState2.dateRange.start.getTime())
    );

    expect(req.request.params.get('date_to_msecs')).toBe(
      String(filterState2.dateRange.end.getTime())
    );

    req.flush({
      summaries: [],
      next_cursor: 'cursor',
      more: false,
    });

    flushMicrotasks();
    expect(onSuccess).toHaveBeenCalledWith({
      summaries: [],
      next_cursor: 'cursor',
      more: false,
    });
  }));

  it('should fetch creator feedback tab report list', fakeAsync(() => {
    const onSuccess = jasmine.createSpy('onSuccess');
    feedbackBackendApiService
      .fetchCreatorDashboardFeedbackListAsync(
        'test_exploration_id',
        filterState3,
        'cursor'
      )
      .then(onSuccess);

    const req = httpTestingController.expectOne(
      request =>
        request.method === 'GET' &&
        request.url === '/platform-feedback/curriculum/test_exploration_id'
    );
    expect(req.request.params.get('status')).toBe(filterState3.status);
    expect(req.request.params.get('cursor')).toBe('cursor');
    expect(req.request.params.get('date_from_msecs')).toBe(
      String(filterState3.dateRange.start.getTime())
    );

    expect(req.request.params.get('date_to_msecs')).toBeNull();

    req.flush({
      summaries: [],
      next_cursor: 'cursor',
      more: false,
    });

    flushMicrotasks();
    expect(onSuccess).toHaveBeenCalledWith({
      summaries: [],
      next_cursor: 'cursor',
      more: false,
    });
  }));

  it('should fetch details of a Platform Feedback', fakeAsync(() => {
    const onSuccess = jasmine.createSpy('onSuccess');
    feedbackBackendApiService
      .fetchPlatformFeedbackDetailAsync(
        'technical',
        'tech-external',
        'test_report_id'
      )
      .then(onSuccess);

    const req = httpTestingController.expectOne(
      request =>
        request.method === 'GET' &&
        request.url ===
          '/platform-feedback/technical/tech-external/test_report_id'
    );

    req.flush(detailedReportResponse);

    flushMicrotasks();
    expect(onSuccess).toHaveBeenCalledWith(detailedReportResponse);
  }));

  it('should update status of a Platform Feedback', fakeAsync(() => {
    const onSuccess = jasmine.createSpy('onSuccess');
    feedbackBackendApiService
      .updatePlatformFeedbackStatusAsync(
        'technical',
        'tech-external',
        'test_report_id',
        'fixed'
      )
      .then(onSuccess);

    const req = httpTestingController.expectOne(
      request =>
        request.method === 'POST' &&
        request.url ===
          '/platform-feedback/technical/tech-external/test_report_id'
    );

    expect(req.request.body).toEqual({
      status: 'fixed',
    });

    req.flush({success: true});
    flushMicrotasks();
    expect(onSuccess).toHaveBeenCalledWith({success: true});
  }));

  it('should fetch creator feedback tab lesson list', fakeAsync(() => {
    const onSuccess = jasmine.createSpy('onSuccess');
    feedbackBackendApiService
      .fetchCreatorLessonFeedbackListAsync(
        'test_exploration_id',
        filterState2,
        'cursor'
      )
      .then(onSuccess);

    const req = httpTestingController.expectOne(
      request =>
        request.method === 'GET' &&
        request.url === '/feedback/test_exploration_id'
    );
    expect(req.request.params.get('status')).toBe(filterState2.status);
    expect(req.request.params.get('cursor')).toBe('cursor');
    expect(req.request.params.get('date_from_msecs')).toBe(
      String(filterState2.dateRange.start.getTime())
    );

    expect(req.request.params.get('date_to_msecs')).toBe(
      String(filterState2.dateRange.end.getTime())
    );

    req.flush({
      summaries: [],
      next_cursor: 'cursor',
      more: false,
    });

    flushMicrotasks();
    expect(onSuccess).toHaveBeenCalledWith({
      summaries: [],
      next_cursor: 'cursor',
      more: false,
    });
  }));

  it('should fetch details of a lesson Feedback', fakeAsync(() => {
    const onSuccess = jasmine.createSpy('onSuccess');
    feedbackBackendApiService
      .fetchLessonFeedbackDetailAsync('test_exp_id', 'feedback_1')
      .then(onSuccess);

    const req = httpTestingController.expectOne(
      request =>
        request.method === 'GET' &&
        request.url === '/feedback/test_exp_id/feedback_1'
    );

    req.flush(detailLessonFeedbackResponse);

    flushMicrotasks();
    expect(onSuccess).toHaveBeenCalledWith(detailLessonFeedbackResponse);
  }));

  it('should update status of a Lesson Feedback and send reply', fakeAsync(() => {
    const onSuccess = jasmine.createSpy('onSuccess');
    feedbackBackendApiService
      .updateLessonFeedbackAsync(
        'test_exp_id',
        'feedback_1',
        FeedbackStatus.FIXED,
        'Fixed, thanks'
      )
      .then(onSuccess);

    const req = httpTestingController.expectOne(
      request =>
        request.method === 'POST' &&
        request.url === '/feedback/test_exp_id/feedback_1'
    );

    expect(req.request.body).toEqual({
      status: FeedbackStatus.FIXED,
      reply_text: 'Fixed, thanks',
    });

    req.flush({success: true});
    flushMicrotasks();
    expect(onSuccess).toHaveBeenCalledWith({success: true});
  }));

  it('should fetch my suggestions tab feedback list', fakeAsync(() => {
    const onSuccess = jasmine.createSpy('onSuccess');
    feedbackBackendApiService
      .fetchMyFeedbackListAsync(
        'cursor',
        [filterState2.status],
        filterState2.dateRange.start.getTime(),
        filterState2.dateRange.end.getTime()
      )
      .then(onSuccess);

    const req = httpTestingController.expectOne(
      request => request.method === 'GET' && request.url === '/my_feedback'
    );
    expect(req.request.params.get('status')).toBe(filterState2.status);
    expect(req.request.params.get('cursor')).toBe('cursor');
    expect(req.request.params.get('date_from_msecs')).toBe(
      String(filterState2.dateRange.start.getTime())
    );

    expect(req.request.params.get('date_to_msecs')).toBe(
      String(filterState2.dateRange.end.getTime())
    );

    req.flush({
      summaries: [],
      next_cursor: 'cursor',
      more: false,
    });

    flushMicrotasks();
    expect(onSuccess).toHaveBeenCalledWith({
      summaries: [],
      next_cursor: 'cursor',
      more: false,
    });
  }));

  it('should fetch details of a my suggestion Feedback entry', fakeAsync(() => {
    const onSuccess = jasmine.createSpy('onSuccess');
    feedbackBackendApiService
      .fetchMyFeedbackDetailAsync('feedback_1')
      .then(onSuccess);

    const req = httpTestingController.expectOne(
      request =>
        request.method === 'GET' && request.url === '/my_feedback/feedback_1'
    );

    req.flush(detailLessonFeedbackResponse);

    flushMicrotasks();
    expect(onSuccess).toHaveBeenCalledWith(detailLessonFeedbackResponse);
  }));

  it('should fetch the global unread feedback response count', fakeAsync(() => {
    const onSuccess = jasmine.createSpy('onSuccess');
    feedbackBackendApiService.fetchMyFeedbackUnreadCountAsync().then(onSuccess);

    const req = httpTestingController.expectOne(
      request =>
        request.method === 'GET' && request.url === '/my_feedback/unread_count'
    );

    req.flush({unread_count: 3});

    flushMicrotasks();
    expect(onSuccess).toHaveBeenCalledWith(3);
  }));

  it('should fetch the feedback status counts for an exploration', fakeAsync(() => {
    const onSuccess = jasmine.createSpy('onSuccess');
    const statusCountsResponse: FeedbackStatusCountsBackendResponse = {
      lesson_feedback_counts: {
        open: 2,
        fixed: 1,
        compliment: 0,
        not_actionable: 0,
        transferred_to_github: 0,
        total: 3,
      },
      platform_report_counts: {
        open: 1,
        fixed: 0,
        compliment: 0,
        not_actionable: 1,
        transferred_to_github: 0,
        total: 2,
      },
    };
    feedbackBackendApiService
      .fetchLessonFeedbackStatusCountsAsync('exp_1')
      .then(onSuccess);

    const req = httpTestingController.expectOne(
      request =>
        request.method === 'GET' &&
        request.url === '/feedbackstatuscounts/exp_1'
    );

    req.flush(statusCountsResponse);

    flushMicrotasks();
    expect(onSuccess).toHaveBeenCalledWith(statusCountsResponse);
  }));

  it('should be able to submit a FollowUo note from my suggestions tab', fakeAsync(() => {
    const onSuccess = jasmine.createSpy('onSuccess');
    feedbackBackendApiService
      .submitMyFeedbackFollowUpAsync('feedback_1', 'This is a follow up note')
      .then(onSuccess);

    const req = httpTestingController.expectOne(
      request =>
        request.method === 'POST' && request.url === '/my_feedback/feedback_1'
    );

    req.flush({success: true});
    flushMicrotasks();
    expect(onSuccess).toHaveBeenCalledWith({success: true});
  }));
});
