// Copyright 2020 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Unit tests for translationOpportunities.
 */

import {
  ComponentFixture,
  fakeAsync,
  TestBed,
  tick,
} from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';
import {
  NgbActiveModal,
  NgbModal,
  NgbModalRef,
  NgbTooltipModule,
} from '@ng-bootstrap/ng-bootstrap';

import {AppConstants} from 'app.constants';
import {ContributionOpportunitiesService} from 'pages/contributor-dashboard-page/services/contribution-opportunities.service';
import {ExplorationOpportunitySummary} from 'domain/opportunity/exploration-opportunity-summary.model';
import {OpportunitiesListComponent} from 'pages/contributor-dashboard-page/opportunities-list/opportunities-list.component';
import {OpportunitiesListItemComponent} from 'pages/contributor-dashboard-page/opportunities-list-item/opportunities-list-item.component';
import {TranslationLanguageService} from 'pages/exploration-editor-page/translation-tab/services/translation-language.service';
import {TranslationTopicService} from 'pages/exploration-editor-page/translation-tab/services/translation-topic.service';
import {TranslationModalComponent} from 'pages/contributor-dashboard-page/modal-templates/translation-modal.component';
import {TranslationOpportunitiesComponent} from './translation-opportunities.component';
import {UserInfo} from 'domain/user/user-info.model';
import {UserService} from 'services/user.service';
import {PlatformFeatureService} from 'services/platform-feature.service';
import {WrapTextWithEllipsisPipe} from 'filters/string-utility-filters/wrap-text-with-ellipsis.pipe';
import {LazyLoadingComponent} from 'components/common-layout-directives/common-elements/lazy-loading.component';
import {CkEditorCopyToolbarComponent} from 'components/ck-editor-helpers/ck-editor-copy-toolbar/ck-editor-copy-toolbar.component';
import {NO_ERRORS_SCHEMA} from '@angular/core';
import {EventEmitter} from '@angular/core';

class MockUserService {
  isLoggedIn(): boolean {
    return false;
  }

  getUserInfoAsync(): Promise<UserInfo> {
    return Promise.resolve({
      isLoggedIn: () => true,
    } as UserInfo);
  }

  getUserContributionRightsDataAsync(): Promise<{
    can_submit_translation_for_language_codes: [];
    can_review_translation_for_language_codes: string[];
  }> {
    return Promise.resolve({
      can_submit_translation_for_language_codes: [],
      can_review_translation_for_language_codes: [],
    });
  }
}

class MockPlatformFeatureService {
  status = {
    EnableTranslationOppsWithNewOppModels: {
      isEnabled: false,
    },
  };
}

describe('Translation opportunities component', () => {
  let contributionOpportunitiesService: ContributionOpportunitiesService;
  let translationLanguageService: TranslationLanguageService;
  let userService: UserService;
  let modalService: NgbModal;
  let component: TranslationOpportunitiesComponent;
  let fixture: ComponentFixture<TranslationOpportunitiesComponent>;
  let translationModal: NgbModalRef;
  let httpTestingController: HttpTestingController;
  let loggedInUserInfo = new UserInfo(
    ['EXPLORATION_EDITOR'],
    false,
    false,
    false,
    false,
    false,
    'en',
    'username',
    'test@example.com',
    true
  );
  const notLoggedInUserInfo = new UserInfo(
    ['GUEST'],
    false,
    false,
    false,
    false,
    false,
    'en',
    null,
    null,
    false
  );

  let opportunitiesArray: ExplorationOpportunitySummary[] = [];
  let activeLanguageChangedEmitter = new EventEmitter();

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule, NgbTooltipModule],
      declarations: [
        CkEditorCopyToolbarComponent,
        LazyLoadingComponent,
        OpportunitiesListComponent,
        OpportunitiesListItemComponent,
        TranslationModalComponent,
        TranslationOpportunitiesComponent,
        WrapTextWithEllipsisPipe,
      ],
      providers: [
        NgbModal,
        NgbActiveModal,
        {
          provide: UserService,
          useClass: MockUserService,
        },
        {
          provide: PlatformFeatureService,
          useClass: MockPlatformFeatureService,
        },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
    translationModal = TestBed.createComponent(
      TranslationModalComponent
    ) as unknown as NgbModalRef;
    httpTestingController = TestBed.inject(HttpTestingController);
    contributionOpportunitiesService = TestBed.inject(
      ContributionOpportunitiesService
    );
    translationLanguageService = TestBed.inject(TranslationLanguageService);
    userService = TestBed.inject(UserService);
    modalService = TestBed.inject(NgbModal);
    spyOn(modalService, 'open').and.returnValue(translationModal);
    spyOnProperty(
      translationLanguageService,
      'onActiveLanguageChanged'
    ).and.returnValue(activeLanguageChangedEmitter);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  beforeEach(() => {
    opportunitiesArray = [
      ExplorationOpportunitySummary.createFromBackendDict({
        id: '1',
        topic_id: 'topic_id_1',
        topic_name: 'topic_1',
        story_title: 'Story title 1',
        chapter_title: 'Chapter title 1',
        content_count: 4,
        translation_counts: {
          en: 2,
        },
        translation_in_review_counts: {
          en: 2,
        },
        translation_missing_reasons: {},
        language_code: 'en',
        is_pinned: false,
        reviewer_only_content_count: 0,
      }),
      ExplorationOpportunitySummary.createFromBackendDict({
        id: '2',
        topic_id: 'topic_id_2',
        topic_name: 'topic_2',
        story_title: 'Story title 2',
        chapter_title: 'Chapter title 2',
        content_count: 10,
        translation_counts: {
          en: 4,
        },
        translation_in_review_counts: {
          en: 4,
        },
        translation_missing_reasons: {},
        language_code: 'en',
        is_pinned: false,
        reviewer_only_content_count: 0,
      }),
    ];

    fixture = TestBed.createComponent(TranslationOpportunitiesComponent);
    component = fixture.componentInstance;
  });

  it('should load translation opportunities', () => {
    spyOn(translationLanguageService, 'getActiveLanguageCode').and.returnValue(
      'en'
    );
    spyOn(
      contributionOpportunitiesService,
      'getTranslationOpportunitiesAsync'
    ).and.resolveTo({
      opportunities: opportunitiesArray,
      more: false,
    });

    component.loadOpportunitiesAsync().then(({opportunitiesDicts, more}) => {
      expect(opportunitiesDicts.length).toBe(2);
      expect(more).toBe(false);
    });
  });

  it('should fetch opportunities for the active topic ID', fakeAsync(() => {
    const translationTopicService = TestBed.inject(TranslationTopicService);
    spyOn(translationLanguageService, 'getActiveLanguageCode').and.returnValue(
      'en'
    );
    spyOn(translationTopicService, 'getActiveTopicId').and.returnValue(
      'topic_id_1'
    );
    const getOpportunitiesSpy = spyOn(
      contributionOpportunitiesService,
      'getTranslationOpportunitiesAsync'
    ).and.resolveTo({opportunities: opportunitiesArray, more: true});
    const getMoreOpportunitiesSpy = spyOn(
      contributionOpportunitiesService,
      'getMoreTranslationOpportunitiesAsync'
    ).and.resolveTo({opportunities: opportunitiesArray, more: false});

    component.loadOpportunitiesAsync();
    component.loadMoreOpportunitiesAsync();
    tick();

    expect(getOpportunitiesSpy).toHaveBeenCalledWith(
      'en',
      'topic_id_1',
      component.activeEntityType
    );
    expect(getMoreOpportunitiesSpy).toHaveBeenCalledWith(
      'en',
      'topic_id_1',
      component.activeEntityType
    );
  }));

  it('should load more translation opportunities', () => {
    spyOn(translationLanguageService, 'getActiveLanguageCode').and.returnValue(
      'en'
    );
    spyOn(
      contributionOpportunitiesService,
      'getTranslationOpportunitiesAsync'
    ).and.resolveTo({
      opportunities: opportunitiesArray,
      more: true,
    });
    component.loadOpportunitiesAsync().then(({opportunitiesDicts, more}) => {
      expect(opportunitiesDicts.length).toBe(2);
      expect(more).toBe(true);
    });

    spyOn(
      contributionOpportunitiesService,
      'getMoreTranslationOpportunitiesAsync'
    ).and.resolveTo({
      opportunities: opportunitiesArray,
      more: false,
    });

    component
      .loadMoreOpportunitiesAsync()
      .then(({opportunitiesDicts, more}) => {
        expect(opportunitiesDicts.length).toBe(2);
        expect(more).toBe(false);
      });
  });

  it(
    'should move opportunities with no translatable cards to the bottom ' +
      'of opportunity list',
    () => {
      spyOn(
        translationLanguageService,
        'getActiveLanguageCode'
      ).and.returnValue('en');

      const {opportunitiesDicts} = component.getPresentableOpportunitiesData({
        opportunities: opportunitiesArray,
        more: false,
      });

      expect(opportunitiesDicts.length).toBe(2);
      expect(
        opportunitiesDicts[opportunitiesDicts.length - 1].translationsCount +
          opportunitiesDicts[opportunitiesDicts.length - 1].inReviewCount ===
          opportunitiesDicts[opportunitiesDicts.length - 1].totalCount
      ).toBe(true);
      expect(opportunitiesDicts).toEqual([
        {
          id: '2',
          heading: 'Chapter title 2',
          subheading: 'topic_2 - Story title 2',
          progressPercentage: '40.00',
          actionButtonTitle: 'Translate',
          inReviewCount: 4,
          totalCount: 10,
          translationsCount: 4,
          reviewerOnlyContentCount: 0,
          userIsReviewer: false,
          entityType: AppConstants.ENTITY_TYPE.EXPLORATION,
          translationMissingReasons: ['new'],
        },
        {
          id: '1',
          heading: 'Chapter title 1',
          subheading: 'topic_1 - Story title 1',
          progressPercentage: '50.00',
          actionButtonTitle: 'Translate',
          inReviewCount: 2,
          totalCount: 4,
          translationsCount: 2,
          reviewerOnlyContentCount: 0,
          userIsReviewer: false,
          entityType: AppConstants.ENTITY_TYPE.EXPLORATION,
          translationMissingReasons: [],
        },
      ]);
    }
  );

  it(
    'should not chagne contents of each opportunity when get presentable ' +
      'opportunities',
    () => {
      spyOn(
        translationLanguageService,
        'getActiveLanguageCode'
      ).and.returnValue('en');

      expect(component.allOpportunities).toEqual({});

      const {opportunitiesDicts} = component.getPresentableOpportunitiesData({
        opportunities: opportunitiesArray,
        more: false,
      });

      expect(Object.keys(component.allOpportunities).length).toEqual(2);
      expect(component.allOpportunities['1']).toEqual({
        id: '1',
        heading: 'Chapter title 1',
        subheading: 'topic_1 - Story title 1',
        progressPercentage: '50.00',
        actionButtonTitle: 'Translate',
        inReviewCount: 2,
        totalCount: 4,
        translationsCount: 2,
        reviewerOnlyContentCount: 0,
        userIsReviewer: false,
        entityType: AppConstants.ENTITY_TYPE.EXPLORATION,
        translationMissingReasons: [],
      });
      expect(component.allOpportunities['2']).toEqual({
        id: '2',
        heading: 'Chapter title 2',
        subheading: 'topic_2 - Story title 2',
        progressPercentage: '40.00',
        actionButtonTitle: 'Translate',
        inReviewCount: 4,
        totalCount: 10,
        translationsCount: 4,
        reviewerOnlyContentCount: 0,
        userIsReviewer: false,
        entityType: AppConstants.ENTITY_TYPE.EXPLORATION,
        translationMissingReasons: ['new'],
      });

      expect(opportunitiesDicts.length).toBe(2);
      expect(
        opportunitiesDicts.sort((a, b) => {
          return parseInt(a.id) - parseInt(b.id);
        })
      ).toEqual([
        {
          id: '1',
          heading: 'Chapter title 1',
          subheading: 'topic_1 - Story title 1',
          progressPercentage: '50.00',
          actionButtonTitle: 'Translate',
          inReviewCount: 2,
          totalCount: 4,
          translationsCount: 2,
          reviewerOnlyContentCount: 0,
          userIsReviewer: false,
          entityType: AppConstants.ENTITY_TYPE.EXPLORATION,
          translationMissingReasons: [],
        },
        {
          id: '2',
          heading: 'Chapter title 2',
          subheading: 'topic_2 - Story title 2',
          progressPercentage: '40.00',
          actionButtonTitle: 'Translate',
          inReviewCount: 4,
          totalCount: 10,
          translationsCount: 4,
          reviewerOnlyContentCount: 0,
          userIsReviewer: false,
          entityType: AppConstants.ENTITY_TYPE.EXPLORATION,
          translationMissingReasons: ['new'],
        },
      ]);
    }
  );

  it('should keep totalCount as full content count for non-reviewers', () => {
    spyOn(translationLanguageService, 'getActiveLanguageCode').and.returnValue(
      'en'
    );

    // The component defaults to userIsReviewer = false.
    const opportunitiesWithListContent = [
      ExplorationOpportunitySummary.createFromBackendDict({
        id: '1',
        topic_id: 'topic_id_1',
        topic_name: 'topic_1',
        story_title: 'Story title 1',
        chapter_title: 'Chapter title 1',
        content_count: 10,
        translation_counts: {
          en: 3,
        },
        translation_in_review_counts: {
          en: 0,
        },
        translation_missing_reasons: {},
        language_code: 'en',
        is_pinned: false,
        reviewer_only_content_count: 4,
      }),
    ];

    const {opportunitiesDicts} = component.getPresentableOpportunitiesData({
      opportunities: opportunitiesWithListContent,
      more: false,
    });

    // Total count should remain 10 for accurate exploration-wide progress.
    expect(opportunitiesDicts[0].totalCount).toEqual(10);
    // ProgressPercentage = (3 / 10) * 100 = 30.00.
    expect(opportunitiesDicts[0].progressPercentage).toEqual('30.00');
  });

  it(
    'should not subtract reviewer_only_content_count from totalCount for ' +
      'reviewers',
    () => {
      spyOn(
        translationLanguageService,
        'getActiveLanguageCode'
      ).and.returnValue('en');

      component.userIsReviewer = true;

      const opportunitiesWithListContent = [
        ExplorationOpportunitySummary.createFromBackendDict({
          id: '1',
          topic_id: 'topic_id_1',
          topic_name: 'topic_1',
          story_title: 'Story title 1',
          chapter_title: 'Chapter title 1',
          content_count: 10,
          translation_counts: {
            en: 3,
          },
          translation_in_review_counts: {
            en: 0,
          },
          translation_missing_reasons: {},
          language_code: 'en',
          is_pinned: false,
          reviewer_only_content_count: 4,
        }),
      ];

      const {opportunitiesDicts} = component.getPresentableOpportunitiesData({
        opportunities: opportunitiesWithListContent,
        more: false,
      });

      // For reviewers, totalCount should remain 10 (no subtraction).
      expect(opportunitiesDicts[0].totalCount).toEqual(10);
      // ProgressPercentage = (3 / 10) * 100 = 30.00.
      expect(opportunitiesDicts[0].progressPercentage).toEqual('30.00');
      // Should correctly propagate userIsReviewer to the presentation layer.
      expect(opportunitiesDicts[0].userIsReviewer).toBe(true);
    }
  );

  it('should open translation modal and reload opportunities on resolve', fakeAsync(() => {
    spyOn(translationLanguageService, 'getActiveLanguageCode').and.returnValue(
      'en'
    );
    spyOn(userService, 'getUserInfoAsync').and.resolveTo(loggedInUserInfo);
    spyOn(
      contributionOpportunitiesService,
      'getTranslationOpportunitiesAsync'
    ).and.resolveTo({
      opportunities: opportunitiesArray,
      more: false,
    });
    component.ngOnInit();
    tick();

    spyOn(
      contributionOpportunitiesService.reloadOpportunitiesEventEmitter,
      'emit'
    );

    let resolveModal: (value?: unknown) => void = () => {};
    translationModal.result = new Promise((resolve, reject) => {
      resolveModal = resolve;
    });

    component.onClickButton('2');
    tick();
    expect(modalService.open).toHaveBeenCalled();
    expect(
      contributionOpportunitiesService.reloadOpportunitiesEventEmitter.emit
    ).not.toHaveBeenCalled();

    resolveModal();
    tick();

    expect(
      contributionOpportunitiesService.reloadOpportunitiesEventEmitter.emit
    ).toHaveBeenCalled();
  }));

  it('should reload opportunities when translation modal is rejected', fakeAsync(() => {
    spyOn(translationLanguageService, 'getActiveLanguageCode').and.returnValue(
      'en'
    );
    spyOn(userService, 'getUserInfoAsync').and.resolveTo(loggedInUserInfo);
    spyOn(
      contributionOpportunitiesService,
      'getTranslationOpportunitiesAsync'
    ).and.resolveTo({
      opportunities: opportunitiesArray,
      more: false,
    });
    component.ngOnInit();
    tick();

    spyOn(
      contributionOpportunitiesService.reloadOpportunitiesEventEmitter,
      'emit'
    );

    let rejectModal: (reason?: unknown) => void = () => {};
    translationModal.result = new Promise((resolve, reject) => {
      rejectModal = reject;
    });

    component.onClickButton('2');
    tick();
    expect(modalService.open).toHaveBeenCalled();
    expect(
      contributionOpportunitiesService.reloadOpportunitiesEventEmitter.emit
    ).not.toHaveBeenCalled();

    rejectModal();
    tick();

    expect(
      contributionOpportunitiesService.reloadOpportunitiesEventEmitter.emit
    ).toHaveBeenCalled();
  }));

  it('should not open translation modal when user is not logged', fakeAsync(() => {
    spyOn(translationLanguageService, 'getActiveLanguageCode').and.returnValue(
      'en'
    );
    spyOn(userService, 'getUserInfoAsync').and.resolveTo(notLoggedInUserInfo);
    spyOn(
      contributionOpportunitiesService,
      'getTranslationOpportunitiesAsync'
    ).and.resolveTo({
      opportunities: opportunitiesArray,
      more: true,
    });
    spyOn(
      contributionOpportunitiesService,
      'showRequiresLoginModal'
    ).and.stub();

    component.ngOnInit();

    component.onClickButton('2');
    tick();

    expect(modalService.open).not.toHaveBeenCalled();
  }));

  it(
    'should not show translation opportunities when language is not ' +
      'selected',
    fakeAsync(() => {
      spyOn(
        translationLanguageService,
        'getActiveLanguageCode'
      ).and.callThrough();
      spyOn(userService, 'getUserInfoAsync').and.resolveTo(loggedInUserInfo);
      expect(component.languageSelected).toBe(false);

      component.ngOnInit();

      expect(component.languageSelected).toBe(false);
    })
  );

  it('should show translation opportunities when language is changed', fakeAsync(() => {
    spyOn(translationLanguageService, 'getActiveLanguageCode').and.returnValue(
      'en'
    );
    spyOn(userService, 'getUserInfoAsync').and.resolveTo(loggedInUserInfo);
    component.ngOnInit();
    expect(component.languageSelected).toBe(false);

    activeLanguageChangedEmitter.emit();
    // The subscribe callback is async and sets languageSelected after
    // awaiting updateReviewerStatus(). Tick to flush the microtask queue.
    tick();

    expect(component.languageSelected).toBe(true);
  }));

  it('should emit reloadOpportunitiesEventEmitter when activeEntityType changes', () => {
    spyOn(
      contributionOpportunitiesService.reloadOpportunitiesEventEmitter,
      'emit'
    );
    component.ngOnChanges({
      activeEntityType: {
        currentValue: 'skill',
        previousValue: 'exploration',
        firstChange: false,
        isFirstChange: () => false,
      },
    });

    expect(
      contributionOpportunitiesService.reloadOpportunitiesEventEmitter.emit
    ).toHaveBeenCalled();
  });

  it('should load opportunities count async', fakeAsync(() => {
    spyOn(translationLanguageService, 'getActiveLanguageCode').and.returnValue(
      'en'
    );
    spyOn(
      contributionOpportunitiesService,
      'getTranslationOpportunitiesCountAsync'
    ).and.returnValue(Promise.resolve(5));

    let resolvedCount = null;
    component.loadOpportunitiesCountAsync().then(count => {
      resolvedCount = count;
    });

    tick();

    expect(
      contributionOpportunitiesService.getTranslationOpportunitiesCountAsync
    ).toHaveBeenCalledWith('en', undefined, 'all');
    expect(resolvedCount).toEqual(5);
  }));
});
