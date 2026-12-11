// Copyright 2018 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Unit tests for ContributionOpportunitiesBackendApiService.
 */

import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import {TestBed, fakeAsync, flushMicrotasks, tick} from '@angular/core/testing';

import {AppConstants} from 'app.constants';
import {
  ALL_TOPICS_OPTION,
  ContributionOpportunitiesBackendApiService,
  TranslatableTopic,
  // eslint-disable-next-line max-len
} from 'pages/contributor-dashboard-page/services/contribution-opportunities-backend-api.service';
import {ContributorDashboardConstants} from 'pages/contributor-dashboard-page/contributor-dashboard-page.constants';
import {SkillOpportunity} from 'domain/opportunity/skill-opportunity.model';
import {UrlInterpolationService} from 'domain/utilities/url-interpolation.service';
import {UserInfo} from 'domain/user/user-info.model';
import {UserService} from 'services/user.service';
import {PlatformFeatureService} from 'services/platform-feature.service';
import {FeatureStatusChecker} from 'domain/feature-flag/feature-status-summary.model';
import {FeaturedTranslationLanguage} from 'domain/opportunity/featured-translation-language.model';
import {
  ExplorationOpportunitySummary,
  TranslationCountsDict,
  ExplorationOpportunitySummaryBackendDict,
  TranslationOpportunityCardInfoBackendDict,
} from 'domain/opportunity/exploration-opportunity-summary.model';
import {
  provideHttpClient,
  withInterceptorsFromDi,
  withXhr,
} from '@angular/common/http';

class MockPlatformFeatureService {
  get status() {
    return {
      EnableTranslationOppsWithNewOppModels: {
        isEnabled: false,
      },
    };
  }
}

describe('Contribution Opportunities backend API service', function () {
  let contributionOpportunitiesBackendApiService: ContributionOpportunitiesBackendApiService;
  let httpTestingController: HttpTestingController;
  let urlInterpolationService: UrlInterpolationService;
  let userService: UserService;
  let mockPlatformFeatureService: MockPlatformFeatureService;
  const invalidCursor = 'invalidCursor';
  const skillOpportunityResponse = {
    opportunities: [
      {
        id: 'skill_id',
        skill_description: 'A new skill for question',
        topic_name: 'A new topic',
        question_count: 30,
        questions_in_review_count: 0,
      },
    ],
    next_cursor: '6',
    more: true,
  };
  const translationOpportunities: ExplorationOpportunitySummaryBackendDict[] = [
    {
      id: 'exp_id_1',
      topic_id: 'topic_id_1',
      topic_name: 'Topic 1',
      story_title: 'A new story',
      chapter_title: 'Introduction',
      content_count: 100,
      translation_counts: {
        hi: 15,
      } as TranslationCountsDict,
      translation_in_review_counts: {
        hi: 15,
      } as TranslationCountsDict,
      language_code: 'hi',
      is_pinned: true,
      reviewer_only_content_count: 0,
    },
    {
      id: 'exp_id_2',
      topic_id: 'topic_id_2',
      topic_name: 'Topic 2',
      story_title: 'Another story',
      chapter_title: 'Another chapter',
      content_count: 50,
      translation_counts: {
        da: 8,
      } as TranslationCountsDict,
      translation_in_review_counts: {
        da: 2,
      } as TranslationCountsDict,
      language_code: 'da',
      is_pinned: false,
      reviewer_only_content_count: 0,
    },
  ];
  const translationOpportunityResponse = {
    opportunities: translationOpportunities,
    next_cursor: '6',
    more: true,
  };
  const translationOpportunitiesV2: TranslationOpportunityCardInfoBackendDict[] =
    [
      {
        topic_ids: ['topic_id_1'],
        entity_id: 'exp_id_1',
        content_count: 100,
        incomplete_translation_language_codes: ['hi'],
        translation_counts: {
          hi: 15,
        } as TranslationCountsDict,
        entity_type: 'exploration',
        topic_name: 'Topic 1',
        entity_description: 'Introduction',
        is_pinned: true,
        currently_available_to_learners: true,
        translation_in_review_counts: {
          hi: 15,
        } as TranslationCountsDict,
      },
      {
        topic_ids: ['topic_id_2'],
        entity_id: 'exp_id_2',
        content_count: 50,
        incomplete_translation_language_codes: ['da'],
        translation_counts: {
          da: 8,
        } as TranslationCountsDict,
        entity_type: 'exploration',
        topic_name: 'Topic 2',
        entity_description: 'Another chapter',
        is_pinned: false,
        currently_available_to_learners: true,
        translation_in_review_counts: {
          da: 2,
        } as TranslationCountsDict,
      },
    ];
  const translationOpportunityResponseV2 = {
    opportunities: translationOpportunitiesV2,
    next_cursor: '6',
    more: true,
  };
  const userInfoDict = [
    {
      roles: ['USER_ROLE'],
      is_moderator: false,
      is_curriculum_admin: false,
      is_super_admin: false,
      is_topic_manager: false,
      can_create_collections: false,
      preferred_site_language_code: 'en',
      username: 'user',
      email: 'user@example.com',
      user_is_logged_in: true,
    },
    {
      roles: ['USER_ROLE'],
      is_moderator: false,
      is_curriculum_admin: false,
      is_super_admin: false,
      is_topic_manager: false,
      can_create_collections: false,
      preferred_site_language_code: '',
      username: 'guest',
      email: '',
      user_is_logged_in: false,
    },
  ];
  let userInfo: UserInfo[];
  let sampleSkillOpportunitiesResponse: SkillOpportunity[];
  let sampleTranslationOpportunitiesResponse: ExplorationOpportunitySummary[];
  const sampleTopicsPerClassroomBackendDict = {
    topics_per_classroom: [
      {
        classroom: 'Class 1',
        topics: [
          {id: 'topic_id_1', name: 'Topic 1', completeness: 20},
          {id: 'topic_id_2', name: 'Topic 2', completeness: 80},
        ],
      },
      {
        classroom: 'Class 2',
        topics: [{id: 'topic_id_3', name: 'Topic 3', completeness: 50}],
      },
      {
        classroom: '',
        topics: [{id: 'topic_id_4', name: 'Topic 4', completeness: 30}],
      },
    ],
  };

  beforeEach(() => {
    mockPlatformFeatureService = new MockPlatformFeatureService();
    TestBed.configureTestingModule({
      imports: [],
      providers: [
        {
          provide: PlatformFeatureService,
          useValue: mockPlatformFeatureService,
        },
        provideHttpClient(withXhr(), withInterceptorsFromDi()),
        provideHttpClientTesting(),
      ],
    });
    contributionOpportunitiesBackendApiService = TestBed.inject(
      ContributionOpportunitiesBackendApiService
    );
    httpTestingController = TestBed.inject(HttpTestingController);
    urlInterpolationService = TestBed.inject(UrlInterpolationService);
    userService = TestBed.inject(UserService);
    userInfo = [
      UserInfo.createFromBackendDict(userInfoDict[0]),
      UserInfo.createFromBackendDict(userInfoDict[1]),
    ];
    sampleSkillOpportunitiesResponse = [
      SkillOpportunity.createFromBackendDict(
        skillOpportunityResponse.opportunities[0]
      ),
    ];
    sampleTranslationOpportunitiesResponse =
      translationOpportunityResponse.opportunities.map(opportunity =>
        ExplorationOpportunitySummary.createFromBackendDict(opportunity)
      );
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('should successfully fetch the skill opportunities data', fakeAsync(() => {
    const successHandler = jasmine.createSpy('success');
    const failHandler = jasmine.createSpy('fail');

    contributionOpportunitiesBackendApiService
      .fetchSkillOpportunitiesAsync('')
      .then(successHandler, failHandler);
    const req = httpTestingController.expectOne(
      urlInterpolationService.interpolateUrl(
        '/opportunitiessummaryhandler/<opportunityType>',
        {opportunityType: 'skill'}
      ) + '?cursor='
    );
    expect(req.request.method).toEqual('GET');
    req.flush(skillOpportunityResponse);

    flushMicrotasks();

    expect(successHandler).toHaveBeenCalledWith({
      opportunities: sampleSkillOpportunitiesResponse,
      nextCursor: skillOpportunityResponse.next_cursor,
      more: skillOpportunityResponse.more,
    });
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it('should successfully fetch the opportunities count data', fakeAsync(() => {
    const successHandler = jasmine.createSpy('success');
    const failHandler = jasmine.createSpy('fail');

    contributionOpportunitiesBackendApiService
      .fetchOpportunitiesCountAsync('translation', 'topic_id_1', 'hi')
      .then(successHandler, failHandler);

    const req = httpTestingController.expectOne(
      '/opportunitiescounthandler/translation?topic_id=topic_id_1&language_code=hi'
    );
    expect(req.request.method).toEqual('GET');
    req.flush({total_count: 42});

    flushMicrotasks();

    expect(successHandler).toHaveBeenCalledWith(42);
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it('should successfully fetch the opportunities count data with empty topic and language', fakeAsync(() => {
    const successHandler = jasmine.createSpy('success');
    const failHandler = jasmine.createSpy('fail');

    contributionOpportunitiesBackendApiService
      .fetchOpportunitiesCountAsync('translation', '', '')
      .then(successHandler, failHandler);

    const req = httpTestingController.expectOne(
      '/opportunitiescounthandler/translation'
    );
    expect(req.request.method).toEqual('GET');
    req.flush({total_count: 10});

    flushMicrotasks();

    expect(successHandler).toHaveBeenCalledWith(10);
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it('should not send a topic ID for the opportunities count of all topics', fakeAsync(() => {
    const successHandler = jasmine.createSpy('success');
    const failHandler = jasmine.createSpy('fail');

    contributionOpportunitiesBackendApiService
      .fetchOpportunitiesCountAsync(
        'translation',
        ContributorDashboardConstants.TOPIC_SENTINEL_ID_ALL,
        'hi'
      )
      .then(successHandler, failHandler);

    // The "all topics" sentinel is never sent, so topic_id is left off.
    const req = httpTestingController.expectOne(
      '/opportunitiescounthandler/translation?language_code=hi'
    );
    expect(req.request.params.has('topic_id')).toBeFalse();
    req.flush({total_count: 3});

    flushMicrotasks();

    expect(successHandler).toHaveBeenCalledWith(3);
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it('should successfully fetch opportunities count data with specific entityType', fakeAsync(() => {
    const successHandler = jasmine.createSpy('success');
    const failHandler = jasmine.createSpy('fail');

    contributionOpportunitiesBackendApiService
      .fetchOpportunitiesCountAsync('translation', 'topic_id_1', 'hi', 'skill')
      .then(successHandler, failHandler);

    const req = httpTestingController.expectOne(
      '/opportunitiescounthandler/translation?topic_id=topic_id_1&language_code=hi&entity_type=skill'
    );
    expect(req.request.method).toEqual('GET');
    req.flush({total_count: 5});

    flushMicrotasks();

    expect(successHandler).toHaveBeenCalledWith(5);
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it('should omit entity_type from opportunities count request when entityType is all', fakeAsync(() => {
    const successHandler = jasmine.createSpy('success');
    const failHandler = jasmine.createSpy('fail');

    contributionOpportunitiesBackendApiService
      .fetchOpportunitiesCountAsync('translation', 'topic_id_1', 'hi', 'all')
      .then(successHandler, failHandler);

    const req = httpTestingController.expectOne(
      '/opportunitiescounthandler/translation?topic_id=topic_id_1&language_code=hi'
    );
    expect(req.request.method).toEqual('GET');
    req.flush({total_count: 5});

    flushMicrotasks();

    expect(successHandler).toHaveBeenCalledWith(5);
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it('should fail to fetch the opportunities count data on error', fakeAsync(() => {
    const successHandler = jasmine.createSpy('success');
    const failHandler = jasmine.createSpy('fail');

    contributionOpportunitiesBackendApiService
      .fetchOpportunitiesCountAsync('translation', 'topic_id_1', 'hi')
      .then(successHandler, failHandler);

    const req = httpTestingController.expectOne(
      '/opportunitiescounthandler/translation?topic_id=topic_id_1&language_code=hi'
    );
    expect(req.request.method).toEqual('GET');
    req.flush(
      {
        error: 'Failed to fetch opportunities count data.',
      },
      {
        status: 500,
        statusText: 'Internal Server Error',
      }
    );

    flushMicrotasks();

    expect(successHandler).not.toHaveBeenCalled();
    expect(failHandler).toHaveBeenCalledWith(
      new Error('Failed to fetch opportunities count data.')
    );
  }));

  it('should fetch skill opportunities with a search query', fakeAsync(() => {
    const successHandler = jasmine.createSpy('success');
    const failHandler = jasmine.createSpy('fail');

    contributionOpportunitiesBackendApiService
      .fetchSkillOpportunitiesAsync('cursor', 'algebra')
      .then(successHandler, failHandler);

    const req = httpTestingController.expectOne(
      urlInterpolationService.interpolateUrl(
        '/opportunitiessummaryhandler/<opportunityType>',
        {opportunityType: 'skill'}
      ) + '?cursor=cursor&search_query=algebra'
    );
    expect(req.request.method).toEqual('GET');
    req.flush(skillOpportunityResponse);

    flushMicrotasks();

    expect(successHandler).toHaveBeenCalledWith({
      opportunities: sampleSkillOpportunitiesResponse,
      nextCursor: skillOpportunityResponse.next_cursor,
      more: skillOpportunityResponse.more,
    });
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it(
    'should fail to fetch the skill opportunities data ' +
      'given invalid cursor ' +
      "when calling 'fetchSkillOpportunitiesAsync'",
    fakeAsync(() => {
      const successHandler = jasmine.createSpy('success');
      const failHandler = jasmine.createSpy('fail');

      contributionOpportunitiesBackendApiService
        .fetchSkillOpportunitiesAsync(invalidCursor)
        .then(successHandler, failHandler);
      const req = httpTestingController.expectOne(
        urlInterpolationService.interpolateUrl(
          '/opportunitiessummaryhandler/<opportunityType>' +
            '?cursor=<invalidCursor>',
          {opportunityType: 'skill', invalidCursor}
        )
      );

      expect(req.request.method).toEqual('GET');
      req.flush(
        {
          error: 'Failed to fetch skill opportunities data.',
        },
        {
          status: 500,
          statusText: 'Internal Server Error',
        }
      );

      flushMicrotasks();

      expect(successHandler).not.toHaveBeenCalled();
      expect(failHandler).toHaveBeenCalledWith(
        new Error('Failed to fetch skill opportunities data.')
      );
    })
  );

  it('should successfully fetch the translation opportunities data', fakeAsync(() => {
    const successHandler = jasmine.createSpy('success');
    const failHandler = jasmine.createSpy('fail');

    contributionOpportunitiesBackendApiService
      .fetchTranslationOpportunitiesAsync(
        'hi',
        ContributorDashboardConstants.TOPIC_SENTINEL_ID_ALL,
        ''
      )
      .then(successHandler, failHandler);
    // The "all topics" sentinel is never sent, so topic_id is left off.
    const req = httpTestingController.expectOne(
      urlInterpolationService.interpolateUrl(
        '/opportunitiessummaryhandler/<opportunityType>',
        {opportunityType: 'translation'}
      ) + '?language_code=hi&cursor='
    );
    expect(req.request.method).toEqual('GET');
    req.flush(translationOpportunityResponse);

    flushMicrotasks();

    expect(successHandler).toHaveBeenCalledWith({
      opportunities: sampleTranslationOpportunitiesResponse,
      nextCursor: translationOpportunityResponse.next_cursor,
      more: translationOpportunityResponse.more,
    });
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it('should successfully fetch the V2 translation opportunities data when feature flag is enabled', fakeAsync(() => {
    spyOnProperty(mockPlatformFeatureService, 'status').and.returnValue({
      EnableTranslationOppsWithNewOppModels: {
        isEnabled: true,
      },
    } as unknown as FeatureStatusChecker);

    const successHandler = jasmine.createSpy('success');
    const failHandler = jasmine.createSpy('fail');

    contributionOpportunitiesBackendApiService
      .fetchTranslationOpportunitiesAsync(
        'hi',
        ContributorDashboardConstants.TOPIC_SENTINEL_ID_ALL,
        ''
      )
      .then(successHandler, failHandler);
    const req = httpTestingController.expectOne(
      '/opportunitieshandlerv2?language_code=hi&cursor='
    );
    expect(req.request.method).toEqual('GET');
    req.flush(translationOpportunityResponseV2);

    flushMicrotasks();

    const expectedOpportunities = translationOpportunitiesV2.map(
      opportunity => {
        const summary =
          ExplorationOpportunitySummary.createFromBackendDictV2(opportunity);
        summary.languageCode = 'hi';
        return summary;
      }
    );

    expect(successHandler).toHaveBeenCalledWith({
      opportunities: expectedOpportunities,
      nextCursor: translationOpportunityResponseV2.next_cursor,
      more: translationOpportunityResponseV2.more,
    });
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it(
    'should fail to fetch the V2 translation opportunities data ' +
      "when calling 'fetchTranslationOpportunitiesAsync' and feature flag is enabled",
    fakeAsync(() => {
      spyOnProperty(mockPlatformFeatureService, 'status').and.returnValue({
        EnableTranslationOppsWithNewOppModels: {
          isEnabled: true,
        },
      } as unknown as FeatureStatusChecker);

      const successHandler = jasmine.createSpy('success');
      const failHandler = jasmine.createSpy('fail');

      contributionOpportunitiesBackendApiService
        .fetchTranslationOpportunitiesAsync(
          'hi',
          ContributorDashboardConstants.TOPIC_SENTINEL_ID_ALL,
          ''
        )
        .then(successHandler, failHandler);
      const req = httpTestingController.expectOne(
        '/opportunitieshandlerv2?language_code=hi&cursor='
      );

      expect(req.request.method).toEqual('GET');
      req.flush(
        {
          error: 'Failed to fetch V2 translation opportunities data.',
        },
        {
          status: 500,
          statusText: 'Internal Server Error',
        }
      );
      flushMicrotasks();

      expect(successHandler).not.toHaveBeenCalled();
      expect(failHandler).toHaveBeenCalledWith(
        new Error('Failed to fetch V2 translation opportunities data.')
      );
    })
  );

  it('should omit entity_type from the request when entityType is all', fakeAsync(() => {
    spyOnProperty(mockPlatformFeatureService, 'status').and.returnValue({
      EnableTranslationOppsWithNewOppModels: {
        isEnabled: true,
      },
    } as unknown as FeatureStatusChecker);

    const successHandler = jasmine.createSpy('success');
    const failHandler = jasmine.createSpy('fail');

    contributionOpportunitiesBackendApiService
      .fetchTranslationOpportunitiesAsync('hi', 'topic_id_1', '', 'all')
      .then(successHandler, failHandler);

    // "all" means "do not filter by entity type", so the parameter is left
    // off the request entirely rather than being sent as a literal value.
    const req = httpTestingController.expectOne(
      '/opportunitieshandlerv2?language_code=hi&cursor=&topic_id=topic_id_1'
    );
    expect(req.request.method).toEqual('GET');
    expect(req.request.params.has('entity_type')).toBeFalse();
    req.flush(translationOpportunityResponseV2);
    flushMicrotasks();

    expect(successHandler).toHaveBeenCalled();
  }));

  it('should fetch V2 translation opportunities with a specific entityType', fakeAsync(() => {
    spyOnProperty(mockPlatformFeatureService, 'status').and.returnValue({
      EnableTranslationOppsWithNewOppModels: {
        isEnabled: true,
      },
    } as unknown as FeatureStatusChecker);

    const successHandler = jasmine.createSpy('success');
    const failHandler = jasmine.createSpy('fail');

    contributionOpportunitiesBackendApiService
      .fetchTranslationOpportunitiesAsync(
        'hi',
        'topic_id_1',
        '',
        AppConstants.ENTITY_TYPE.SKILL
      )
      .then(successHandler, failHandler);

    const req = httpTestingController.expectOne(
      '/opportunitieshandlerv2?language_code=hi&cursor=&topic_id=topic_id_1' +
        '&entity_type=skill'
    );
    expect(req.request.method).toEqual('GET');
    req.flush(translationOpportunityResponseV2);
    flushMicrotasks();

    expect(successHandler).toHaveBeenCalled();
  }));

  it(
    'should fail to fetch the translation opportunities data ' +
      'given invalid language code ' +
      "when calling 'fetchTranslationOpportunitiesAsync'",
    fakeAsync(() => {
      const topicId = translationOpportunities[0].topic_id;
      const successHandler = jasmine.createSpy('success');
      const failHandler = jasmine.createSpy('fail');

      contributionOpportunitiesBackendApiService
        .fetchTranslationOpportunitiesAsync(
          'invlaidCode',
          topicId,
          invalidCursor
        )
        .then(successHandler, failHandler);
      const req = httpTestingController.expectOne(
        urlInterpolationService.interpolateUrl(
          '/opportunitiessummaryhandler/<opportunityType>' +
            '?language_code=invlaidCode' +
            '&cursor=<invalidCursor>&topic_id=<topicId>',
          {opportunityType: 'translation', topicId, invalidCursor}
        )
      );

      expect(req.request.method).toEqual('GET');
      req.flush(
        {
          error: 'Failed to fetch translation opportunities data.',
        },
        {
          status: 500,
          statusText: 'Internal Server Error',
        }
      );
      flushMicrotasks();

      expect(successHandler).not.toHaveBeenCalled();
      expect(failHandler).toHaveBeenCalledWith(
        new Error('Failed to fetch translation opportunities data.')
      );
    })
  );

  it('should successfully pin reviewable pinned translation opportunities', fakeAsync(() => {
    const topicId = translationOpportunities[0].topic_id;
    const successHandler = jasmine.createSpy('success');
    const failHandler = jasmine.createSpy('fail');

    contributionOpportunitiesBackendApiService
      .pinTranslationOpportunity('en', topicId, 'exp 1')
      .then(successHandler, failHandler);

    const req = httpTestingController.expectOne('/pinned-opportunities');
    expect(req.request.method).toEqual('PUT');
    expect(req.request.body).toEqual({
      language_code: 'en',
      topic_id: 'topic_id_1',
      opportunity_id: 'exp 1',
    });

    req.flush({});
    flushMicrotasks();

    expect(successHandler).toHaveBeenCalled();
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it('should successfully unpin reviewable pinned translation opportunities', fakeAsync(() => {
    const topicId = translationOpportunities[0].topic_id;
    const successHandler = jasmine.createSpy('success');
    const failHandler = jasmine.createSpy('fail');

    contributionOpportunitiesBackendApiService
      .unpinTranslationOpportunity('en', topicId)
      .then(successHandler, failHandler);

    const req = httpTestingController.expectOne('/pinned-opportunities');
    expect(req.request.method).toEqual('PUT');
    expect(req.request.body).toEqual({
      language_code: 'en',
      topic_id: 'topic_id_1',
    });

    req.flush({});
    flushMicrotasks();

    expect(successHandler).toHaveBeenCalled();
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it('should fetch reviewable translation opportunities from all topics', fakeAsync(() => {
    const successHandler = jasmine.createSpy('success');
    const failHandler = jasmine.createSpy('fail');

    contributionOpportunitiesBackendApiService
      .fetchReviewableTranslationOpportunitiesAsync(
        ContributorDashboardConstants.TOPIC_SENTINEL_ID_ALL
      )
      .then(successHandler, failHandler);
    const req = httpTestingController.expectOne(
      urlInterpolationService.interpolateUrl(
        '/getreviewableopportunitieshandler',
        {}
      )
    );
    expect(req.request.method).toEqual('GET');

    req.flush({opportunities: translationOpportunities});
    flushMicrotasks();

    expect(successHandler).toHaveBeenCalledWith({
      opportunities: sampleTranslationOpportunitiesResponse,
    });
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it('should not send a topic ID when it is empty', fakeAsync(() => {
    const successHandler = jasmine.createSpy('success');
    const failHandler = jasmine.createSpy('fail');

    contributionOpportunitiesBackendApiService
      .fetchReviewableTranslationOpportunitiesAsync('')
      .then(successHandler, failHandler);
    const req = httpTestingController.expectOne(
      '/getreviewableopportunitieshandler'
    );
    expect(req.request.params.has('topic_id')).toBeFalse();

    req.flush({opportunities: []});
    flushMicrotasks();

    expect(successHandler).toHaveBeenCalledWith({opportunities: []});
  }));

  it('should fetch V2 reviewable translation opportunities when feature flag is enabled', fakeAsync(() => {
    spyOnProperty(mockPlatformFeatureService, 'status').and.returnValue({
      EnableTranslationOppsWithNewOppModels: {
        isEnabled: true,
      },
    } as unknown as FeatureStatusChecker);

    const successHandler = jasmine.createSpy('success');
    const failHandler = jasmine.createSpy('fail');

    contributionOpportunitiesBackendApiService
      .fetchReviewableTranslationOpportunitiesAsync(
        ContributorDashboardConstants.TOPIC_SENTINEL_ID_ALL,
        'hi'
      )
      .then(successHandler, failHandler);
    // No entity type is supplied, so the parameter is left off and the
    // handler returns opportunities of every entity type.
    const req = httpTestingController.expectOne(
      '/getreviewableopportunitieshandlerv2?language_code=hi'
    );
    expect(req.request.method).toEqual('GET');

    req.flush({
      opportunities: [translationOpportunitiesV2[0]],
    });
    flushMicrotasks();

    const expectedOpportunity =
      ExplorationOpportunitySummary.createFromBackendDictV2(
        translationOpportunitiesV2[0]
      );
    expectedOpportunity.languageCode = 'hi';

    expect(successHandler).toHaveBeenCalledWith({
      opportunities: [expectedOpportunity],
    });
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it('should fetch V2 reviewable translation opportunities of a single entity type', fakeAsync(() => {
    spyOnProperty(mockPlatformFeatureService, 'status').and.returnValue({
      EnableTranslationOppsWithNewOppModels: {
        isEnabled: true,
      },
    } as unknown as FeatureStatusChecker);

    const successHandler = jasmine.createSpy('success');
    const failHandler = jasmine.createSpy('fail');

    contributionOpportunitiesBackendApiService
      .fetchReviewableTranslationOpportunitiesAsync(
        ContributorDashboardConstants.TOPIC_SENTINEL_ID_ALL,
        'hi',
        AppConstants.ENTITY_TYPE.SKILL
      )
      .then(successHandler, failHandler);

    const req = httpTestingController.expectOne(
      '/getreviewableopportunitieshandlerv2?language_code=hi&entity_type=skill'
    );
    expect(req.request.method).toEqual('GET');
    expect(req.request.params.get('entity_type')).toBe(
      AppConstants.ENTITY_TYPE.SKILL
    );

    req.flush({
      opportunities: [],
    });
    flushMicrotasks();

    expect(successHandler).toHaveBeenCalledWith({opportunities: []});
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it('should fetch V2 reviewable translation opportunities from a topic when feature flag is enabled', fakeAsync(() => {
    spyOnProperty(mockPlatformFeatureService, 'status').and.returnValue({
      EnableTranslationOppsWithNewOppModels: {
        isEnabled: true,
      },
    } as unknown as FeatureStatusChecker);

    const topicId = translationOpportunitiesV2[1].topic_ids[0];
    const successHandler = jasmine.createSpy('success');
    const failHandler = jasmine.createSpy('fail');

    contributionOpportunitiesBackendApiService
      .fetchReviewableTranslationOpportunitiesAsync(topicId, 'hi')
      .then(successHandler, failHandler);
    const req = httpTestingController.expectOne(
      '/getreviewableopportunitieshandlerv2?topic_id=topic_id_2&language_code=hi'
    );
    expect(req.request.method).toEqual('GET');

    req.flush({
      opportunities: [translationOpportunitiesV2[1]],
    });
    flushMicrotasks();

    const expectedOpportunity =
      ExplorationOpportunitySummary.createFromBackendDictV2(
        translationOpportunitiesV2[1]
      );
    expectedOpportunity.languageCode = 'hi';

    expect(successHandler).toHaveBeenCalledWith({
      opportunities: [expectedOpportunity],
    });
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it(
    'should fail to fetch the V2 reviewable translation opportunities ' +
      "when calling 'fetchReviewableTranslationOpportunitiesAsync' and feature flag is enabled",
    fakeAsync(() => {
      spyOnProperty(mockPlatformFeatureService, 'status').and.returnValue({
        EnableTranslationOppsWithNewOppModels: {
          isEnabled: true,
        },
      } as unknown as FeatureStatusChecker);

      const successHandler = jasmine.createSpy('success');
      const failHandler = jasmine.createSpy('fail');

      contributionOpportunitiesBackendApiService
        .fetchReviewableTranslationOpportunitiesAsync(
          ContributorDashboardConstants.TOPIC_SENTINEL_ID_ALL,
          'hi'
        )
        .then(successHandler, failHandler);

      const req = httpTestingController.expectOne(
        '/getreviewableopportunitieshandlerv2?language_code=hi'
      );
      expect(req.request.method).toEqual('GET');

      req.flush(
        {
          error: 'Failed to fetch V2 reviewable translation opportunities.',
        },
        {
          status: 500,
          statusText: 'Internal Server Error',
        }
      );
      flushMicrotasks();

      expect(successHandler).not.toHaveBeenCalled();
      expect(failHandler).toHaveBeenCalledWith(
        new Error('Failed to fetch V2 reviewable translation opportunities.')
      );
    })
  );

  it('should fetch reviewable translation opportunities from a topic', fakeAsync(() => {
    const topicId = translationOpportunities[1].topic_id;
    const successHandler = jasmine.createSpy('success');
    const failHandler = jasmine.createSpy('fail');

    contributionOpportunitiesBackendApiService
      .fetchReviewableTranslationOpportunitiesAsync(topicId)
      .then(successHandler, failHandler);
    const req = httpTestingController.expectOne(
      urlInterpolationService.interpolateUrl(
        '/getreviewableopportunitieshandler?topic_id=<topicId>',
        {topicId}
      )
    );
    expect(req.request.method).toEqual('GET');

    req.flush({
      opportunities: translationOpportunities.filter(
        opportunity => opportunity.topic_id === topicId
      ),
    });
    flushMicrotasks();

    expect(successHandler).toHaveBeenCalledWith({
      opportunities: sampleTranslationOpportunitiesResponse.filter(
        opportunity => opportunity.topicId === topicId
      ),
    });
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it('should fetch reviewable translation opportunities by language', fakeAsync(() => {
    const languageCode = translationOpportunities[0].language_code;
    const successHandler = jasmine.createSpy('success');
    const failHandler = jasmine.createSpy('fail');

    contributionOpportunitiesBackendApiService
      .fetchReviewableTranslationOpportunitiesAsync(
        ContributorDashboardConstants.TOPIC_SENTINEL_ID_ALL,
        languageCode
      )
      .then(successHandler, failHandler);

    const req = httpTestingController.expectOne(
      urlInterpolationService.interpolateUrl(
        '/getreviewableopportunitieshandler?language_code=<languageCode>',
        {languageCode}
      )
    );
    expect(req.request.method).toEqual('GET');

    req.flush({
      opportunities: translationOpportunities.filter(
        opportunity => opportunity.language_code === languageCode
      ),
    });
    flushMicrotasks();

    expect(successHandler).toHaveBeenCalledWith({
      opportunities: sampleTranslationOpportunitiesResponse.filter(
        opportunity => opportunity.languageCode === languageCode
      ),
    });
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it(
    'should fail to fetch reviewable translation opportunities ' +
      'given invalid topic ID when calling ' +
      'fetchReviewableTranslationOpportunitiesAsync',
    fakeAsync(() => {
      const invalidTopicId = 'invalid';
      const successHandler = jasmine.createSpy('success');
      const failHandler = jasmine.createSpy('fail');

      contributionOpportunitiesBackendApiService
        .fetchReviewableTranslationOpportunitiesAsync(invalidTopicId)
        .then(successHandler, failHandler);

      const req = httpTestingController.expectOne(
        urlInterpolationService.interpolateUrl(
          '/getreviewableopportunitieshandler?topic_id=<invalidTopicId>',
          {invalidTopicId}
        )
      );
      expect(req.request.method).toEqual('GET');

      req.flush(
        {
          error: 'Failed to fetch reviewable translation opportunities.',
        },
        {
          status: 500,
          statusText: 'Internal Server Error',
        }
      );
      flushMicrotasks();

      expect(successHandler).not.toHaveBeenCalled();
      expect(failHandler).toHaveBeenCalledWith(
        new Error('Failed to fetch reviewable translation opportunities.')
      );
    })
  );

  it('should successfully fetch the featured translation languages', fakeAsync(() => {
    const successHandler = jasmine.createSpy('success');
    const failHandler = jasmine.createSpy('fail');

    contributionOpportunitiesBackendApiService
      .fetchFeaturedTranslationLanguagesAsync()
      .then(successHandler, failHandler);

    const req = httpTestingController.expectOne(
      '/retrievefeaturedtranslationlanguages'
    );
    expect(req.request.method).toEqual('GET');

    req.flush({
      featured_translation_languages: [
        {language_code: 'en', explanation: 'English'},
      ],
    });
    flushMicrotasks();

    expect(successHandler).toHaveBeenCalledWith([
      FeaturedTranslationLanguage.createFromBackendDict({
        language_code: 'en',
        explanation: 'English',
      }),
    ]);
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it(
    'should fail to fetch the featured translation languages ' +
      "when calling 'fetchFeaturedTranslationLanguagesAsync'",
    fakeAsync(() => {
      const successHandler = jasmine.createSpy('success');
      const failHandler = jasmine.createSpy('fail');
      let emptyList: FeaturedTranslationLanguage[] = [];

      contributionOpportunitiesBackendApiService
        .fetchFeaturedTranslationLanguagesAsync()
        .then(successHandler, failHandler);

      const req = httpTestingController.expectOne(
        '/retrievefeaturedtranslationlanguages'
      );
      expect(req.request.method).toEqual('GET');

      req.flush(
        {
          error: 'Failed to fetch featured translation languages.',
        },
        {
          status: 500,
          statusText: 'Internal Server Error',
        }
      );
      flushMicrotasks();

      expect(successHandler).toHaveBeenCalledWith(emptyList);
      expect(failHandler).not.toHaveBeenCalled();
    })
  );

  it('should successfully fetch translatable topics', fakeAsync(() => {
    const topics = [
      {id: 'topic_id_1', name: 'Topic 1'},
      {id: 'topic_id_2', name: 'Topic 2'},
    ];
    const successHandler = jasmine.createSpy('success');
    const failHandler = jasmine.createSpy('fail');

    contributionOpportunitiesBackendApiService
      .fetchTranslatableTopicsAsync()
      .then(successHandler, failHandler);

    const req = httpTestingController.expectOne('/gettranslatabletopicnames');
    expect(req.request.method).toEqual('GET');

    req.flush({topics: topics});
    flushMicrotasks();

    expect(successHandler).toHaveBeenCalledWith([
      {
        id: ContributorDashboardConstants.TOPIC_SENTINEL_ID_ALL,
        name: AppConstants.TOPIC_SENTINEL_NAME_ALL,
      },
      ...topics,
    ]);
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it("should return empty response if 'gettranslatabletopicnames' call fails", fakeAsync(() => {
    const successHandler = jasmine.createSpy('success');
    const failHandler = jasmine.createSpy('fail');
    const emptyResponse: TranslatableTopic[] = [];

    contributionOpportunitiesBackendApiService
      .fetchTranslatableTopicsAsync()
      .then(successHandler, failHandler);

    const req = httpTestingController.expectOne('/gettranslatabletopicnames');
    expect(req.request.method).toEqual('GET');
    req.flush(
      {
        error: 'Failed to fetch translatable topic names.',
      },
      {
        status: 500,
        statusText: 'Internal Server Error',
      }
    );

    flushMicrotasks();

    expect(successHandler).toHaveBeenCalledWith(emptyResponse);
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it('should successfully save the preferred translation language.', fakeAsync(() => {
    const successHandler = jasmine.createSpy('success');
    const failHandler = jasmine.createSpy('fail');
    const params = 'en';

    spyOn(userService, 'getUserInfoAsync').and.returnValue(
      Promise.resolve(userInfo[0])
    );

    contributionOpportunitiesBackendApiService
      .savePreferredTranslationLanguageAsync(params)
      .then(successHandler, failHandler);
    tick();

    const req = httpTestingController.expectOne(
      '/preferredtranslationlanguage'
    );
    expect(req.request.method).toEqual('POST');
    req.flush({});
    flushMicrotasks();

    expect(successHandler).toHaveBeenCalledWith({});
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it(
    'should fail to save the preferred translation language ' +
      'given invalid language code when calling ' +
      "'savePreferredTranslationLanguageAsync'",
    fakeAsync(() => {
      const successHandler = jasmine.createSpy('success');
      const failHandler = jasmine.createSpy('fail');
      const params = 'en';

      spyOn(userService, 'getUserInfoAsync').and.returnValue(
        Promise.resolve(userInfo[0])
      );

      contributionOpportunitiesBackendApiService
        .savePreferredTranslationLanguageAsync(params)
        .then(successHandler, failHandler);
      tick();

      const req = httpTestingController.expectOne(
        urlInterpolationService.interpolateUrl(
          '/preferredtranslationlanguage',
          {language_code: 'invalidCode'}
        )
      );

      expect(req.request.method).toEqual('POST');
      req.flush(
        {
          error: 'Failed to save the preferred translation language.',
        },
        {
          status: 500,
          statusText: 'Internal Server Error',
        }
      );

      flushMicrotasks();

      expect(successHandler).not.toHaveBeenCalled();
      expect(failHandler).toHaveBeenCalledWith(
        new Error('Failed to save the preferred translation language.')
      );
    })
  );

  it('should successfully fetch the preferred translation language', fakeAsync(() => {
    const successHandler = jasmine.createSpy('success');
    const failHandler = jasmine.createSpy('fail');

    spyOn(userService, 'getUserInfoAsync').and.returnValue(
      Promise.resolve(userInfo[0])
    );

    contributionOpportunitiesBackendApiService
      .getPreferredTranslationLanguageAsync()
      .then(successHandler, failHandler);
    tick();

    const req = httpTestingController.expectOne(
      '/preferredtranslationlanguage'
    );
    expect(req.request.method).toEqual('GET');
    req.flush({preferred_translation_language_code: 'en'});

    flushMicrotasks();

    expect(successHandler).toHaveBeenCalledWith('en');
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it(
    "should return null if 'preferredtranslationlanguage' " + 'call fails',
    fakeAsync(() => {
      const successHandler = jasmine.createSpy('success');
      const failHandler = jasmine.createSpy('fail');

      spyOn(userService, 'getUserInfoAsync').and.returnValue(
        Promise.resolve(userInfo[0])
      );

      contributionOpportunitiesBackendApiService
        .getPreferredTranslationLanguageAsync()
        .then(successHandler, failHandler);
      tick();

      const req = httpTestingController.expectOne(
        '/preferredtranslationlanguage'
      );

      expect(req.request.method).toEqual('GET');
      req.flush(
        {
          error: '500 Internal Server Error',
        },
        {
          status: 500,
          statusText: 'Internal Server Error',
        }
      );

      flushMicrotasks();

      expect(successHandler).toHaveBeenCalledWith(null);
      expect(failHandler).not.toHaveBeenCalled();
    })
  );

  it(
    'should return null when calling ' +
      "'getPreferredTranslationLanguageAsync' with guest " +
      'user.',
    fakeAsync(() => {
      const successHandler = jasmine.createSpy('success');
      const failHandler = jasmine.createSpy('fail');

      spyOn(userService, 'getUserInfoAsync').and.returnValue(
        Promise.resolve(userInfo[1])
      );

      contributionOpportunitiesBackendApiService
        .getPreferredTranslationLanguageAsync()
        .then(successHandler, failHandler);
      tick();

      flushMicrotasks();

      expect(successHandler).toHaveBeenCalledWith(null);
      expect(failHandler).not.toHaveBeenCalled();
    })
  );

  it('should successfully fetch translatable topics per classroom', fakeAsync(() => {
    const successHandler = jasmine.createSpy('success');
    const failHandler = jasmine.createSpy('fail');

    contributionOpportunitiesBackendApiService
      .fetchTranslatableTopicsPerClassroomAsync()
      .then(successHandler, failHandler);

    const req = httpTestingController.expectOne(
      '/gettranslatabletopicnamesperclassroom'
    );
    expect(req.request.method).toEqual('GET');

    req.flush(sampleTopicsPerClassroomBackendDict);
    flushMicrotasks();

    // The "all topics" option is only added to the group of topics that do
    // not belong to any classroom.
    const expectedResponse = [
      {
        classroom: 'Class 1',
        topics: [
          {id: 'topic_id_1', name: 'Topic 1', completeness: 20},
          {id: 'topic_id_2', name: 'Topic 2', completeness: 80},
        ],
      },
      {
        classroom: 'Class 2',
        topics: [{id: 'topic_id_3', name: 'Topic 3', completeness: 50}],
      },
      {
        classroom: '',
        topics: [
          {...ALL_TOPICS_OPTION, completeness: null},
          {id: 'topic_id_4', name: 'Topic 4', completeness: 30},
        ],
      },
    ];

    expect(successHandler).toHaveBeenCalledWith(expectedResponse);
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it('should pass language_code when fetching topics for a language', fakeAsync(() => {
    const successHandler = jasmine.createSpy('success');
    const failHandler = jasmine.createSpy('fail');

    contributionOpportunitiesBackendApiService
      .fetchTranslatableTopicsPerClassroomAsync('hi')
      .then(successHandler, failHandler);

    const req = httpTestingController.expectOne(
      '/gettranslatabletopicnamesperclassroom?language_code=hi'
    );
    expect(req.request.method).toEqual('GET');

    req.flush(sampleTopicsPerClassroomBackendDict);
    flushMicrotasks();

    expect(successHandler).toHaveBeenCalled();
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it('should handle error response from backend', fakeAsync(() => {
    const successHandler = jasmine.createSpy('success');
    const failHandler = jasmine.createSpy('fail');

    contributionOpportunitiesBackendApiService
      .fetchTranslatableTopicsPerClassroomAsync()
      .then(successHandler, failHandler);

    const req = httpTestingController.expectOne(
      '/gettranslatabletopicnamesperclassroom'
    );
    expect(req.request.method).toEqual('GET');

    req.flush(
      {error: 'Failed to fetch translatable topic names by classroom.'},
      {status: 500, statusText: 'Internal Server Error'}
    );
    flushMicrotasks();

    expect(successHandler).toHaveBeenCalledWith([]);
    expect(failHandler).not.toHaveBeenCalled();
  }));
});
