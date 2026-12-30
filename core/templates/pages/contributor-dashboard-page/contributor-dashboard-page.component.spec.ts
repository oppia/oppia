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
 * @fileoverview Unit tests for contributor dashboard page component.
 */

import {
  ComponentFixture,
  fakeAsync,
  flush,
  TestBed,
  waitForAsync,
} from '@angular/core/testing';
import {HttpClientTestingModule} from '@angular/common/http/testing';
import {FocusManagerService} from 'services/stateful/focus-manager.service';
import {ContributorDashboardPageComponent} from 'pages/contributor-dashboard-page/contributor-dashboard-page.component';
import {EntityTypeSelectorComponent} from './entity-type-selector/entity-type-selector.component';
import {ContributionAndReviewService} from './services/contribution-and-review.service';
import {ContributionOpportunitiesService} from './services/contribution-opportunities.service';
import {TranslationTopicService} from 'pages/exploration-editor-page/translation-tab/services/translation-topic.service';
import {TranslationLanguageService} from 'pages/exploration-editor-page/translation-tab/services/translation-language.service';
import {UserService} from 'services/user.service';
import {UrlService} from 'services/contextual/url.service';
import {LocalStorageService} from 'services/local-storage.service';
import {PlatformFeatureService} from 'services/platform-feature.service';
import {NO_ERRORS_SCHEMA} from '@angular/core';
import {UserInfo} from 'domain/user/user-info.model';
import {AppConstants} from 'app.constants';
import {UrlInterpolationService} from 'domain/utilities/url-interpolation.service';
import {ContributorDashboardConstants} from 'pages/contributor-dashboard-page/contributor-dashboard-page.constants';

class MockPlatformFeatureService {
  status = {
    EnableTranslationOppsWithNewOppModels: {
      isEnabled: true,
    },
  };
}

describe('Contributor dashboard page', () => {
  let component: ContributorDashboardPageComponent;
  let fixture: ComponentFixture<ContributorDashboardPageComponent>;
  let localStorageService: LocalStorageService;
  let userService: UserService;
  let translationLanguageService: TranslationLanguageService;
  let translationTopicService: TranslationTopicService;
  let contributionOpportunitiesService: ContributionOpportunitiesService;
  let mockPlatformFeatureService: MockPlatformFeatureService;
  let userContributionRights = {
    can_submit_translation_for_language_codes: [],
    can_review_translation_for_language_codes: ['en', 'pt', 'hi'],
    can_review_voiceover_for_language_codes: ['en', 'pt', 'hi'],
    can_review_questions: true,
    can_suggest_questions: true,
  };
  let focusManagerService: FocusManagerService;
  let getTranslatableTopicsAsyncSpy: jasmine.Spy;
  let getLastSelectedTranslationTopicIdSpy: jasmine.Spy;
  let getUserInfoAsyncSpy: jasmine.Spy;
  let urlInterpolationService: UrlInterpolationService;
  let contributionAndReviewService: ContributionAndReviewService;

  beforeEach(waitForAsync(() => {
    mockPlatformFeatureService = new MockPlatformFeatureService();
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      declarations: [
        ContributorDashboardPageComponent,
        EntityTypeSelectorComponent,
      ],
      providers: [
        LocalStorageService,
        UserService,
        TranslationLanguageService,
        TranslationTopicService,
        ContributionOpportunitiesService,
        ContributionAndReviewService,
        {
          provide: PlatformFeatureService,
          useValue: mockPlatformFeatureService,
        },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ContributorDashboardPageComponent);
    component = fixture.componentInstance;

    contributionAndReviewService = TestBed.inject(ContributionAndReviewService);
    contributionOpportunitiesService = TestBed.inject(
      ContributionOpportunitiesService
    );
    localStorageService = TestBed.inject(LocalStorageService);
    translationLanguageService = TestBed.inject(TranslationLanguageService);
    translationTopicService = TestBed.inject(TranslationTopicService);
    userService = TestBed.inject(UserService);
    focusManagerService = TestBed.inject(FocusManagerService);
    urlInterpolationService = TestBed.inject(UrlInterpolationService);

    getTranslatableTopicsAsyncSpy = spyOn(
      contributionOpportunitiesService,
      'getTranslatableTopicsAsync'
    );
    getTranslatableTopicsAsyncSpy.and.returnValue(
      Promise.resolve([
        {id: 'topic_id_1', name: 'Topic 1'},
        {id: 'topic_id_2', name: 'Topic 2'},
      ])
    );
    spyOn(
      localStorageService,
      'getLastSelectedTranslationLanguageCode'
    ).and.returnValue('');
    getLastSelectedTranslationTopicIdSpy = spyOn(
      localStorageService,
      'getLastSelectedTranslationTopicId'
    ).and.returnValue('topic_id_2');
    spyOn(
      translationLanguageService,
      'setActiveLanguageCode'
    ).and.callThrough();
    spyOn(translationTopicService, 'setActiveTopicId').and.callThrough();

    let userInfo = {
      isLoggedIn: () => true,
      getUsername: () => 'username1',
    };

    getUserInfoAsyncSpy = spyOn(userService, 'getUserInfoAsync');
    getUserInfoAsyncSpy.and.returnValue(Promise.resolve(userInfo as UserInfo));
    spyOn(userService, 'getProfileImageDataUrl').and.returnValue([
      'default-image-url-png',
      'default-image-url-webp',
    ]);

    component.ngOnInit();
  });

  it('should retain the default tab and topic for an unavailable deep link', fakeAsync(() => {
    spyOn(TestBed.inject(UrlService), 'getCurrentQueryString').and.returnValue(
      '?active_tab=translate-text&language_code=unsupported&topic_id=missing'
    );
    spyOn(userService, 'getUserContributionRightsDataAsync').and.returnValue(
      Promise.resolve(userContributionRights)
    );
    component.ngOnInit();
    flush();
    expect(component.activeTabName).toBe('myContributionTab');
    expect(component.topicId).toBe('topic_id_2');
    expect(component.languageCode).not.toBe('unsupported');
  }));

  it('should open the translation tab with the requested language and topic', fakeAsync(() => {
    spyOn(TestBed.inject(UrlService), 'getCurrentQueryString').and.returnValue(
      '?active_tab=translate-text&language_code=es&topic_id=topic_id_1'
    );
    spyOn(userService, 'getUserContributionRightsDataAsync').and.returnValue(
      Promise.resolve({
        ...userContributionRights,
        can_submit_translation_for_language_codes: ['es'],
      })
    );
    component.ngOnInit();
    flush();
    expect(component.activeTabName).toBe('translateTextTab');
    expect(component.languageCode).toBe('es');
    expect(component.topicId).toBe('topic_id_1');
  }));

  it('should set focus on select lang field', fakeAsync(() => {
    spyOn(userService, 'getUserContributionRightsDataAsync').and.returnValue(
      Promise.resolve(userContributionRights)
    );
    let focusSpy = spyOn(focusManagerService, 'setFocusWithoutScroll');

    component.onTabClick('translateTextTab');
    flush();

    expect(focusSpy).toHaveBeenCalled();
  }));

  it('should throw error if contribution rights is null', fakeAsync(() => {
    spyOn(userService, 'getUserContributionRightsDataAsync').and.returnValue(
      Promise.resolve(null)
    );
    expect(() => {
      component.ngOnInit();
      flush();
    }).toThrowError();
  }));

  it('should set default profile pictures when username is null', fakeAsync(() => {
    spyOn(userService, 'getUserContributionRightsDataAsync').and.returnValue(
      Promise.resolve(userContributionRights)
    );
    let userInfo = {
      isLoggedIn: () => true,
      getUsername: () => null,
    };

    getUserInfoAsyncSpy.and.returnValue(Promise.resolve(userInfo as UserInfo));

    component.ngOnInit();
    flush();

    expect(component.profilePicturePngDataUrl).toBe(
      urlInterpolationService.getStaticImageUrl(
        AppConstants.DEFAULT_PROFILE_IMAGE_PNG_PATH
      )
    );
    expect(component.profilePictureWebpDataUrl).toBe(
      urlInterpolationService.getStaticImageUrl(
        AppConstants.DEFAULT_PROFILE_IMAGE_WEBP_PATH
      )
    );
  }));

  it('should username equal to "" when user is not loggedIn', fakeAsync(() => {
    spyOn(userService, 'getUserContributionRightsDataAsync').and.returnValue(
      Promise.resolve(userContributionRights)
    );
    let userInfo = {
      isLoggedIn: () => false,
      getUsername: () => 'username1',
    };

    getUserInfoAsyncSpy.and.returnValue(Promise.resolve(userInfo as UserInfo));

    component.ngOnInit();
    flush();

    expect(component.username).toEqual('');
    expect(component.userIsLoggedIn).toBeFalse();
    expect(component.profilePicturePngDataUrl).toBe(
      urlInterpolationService.getStaticImageUrl(
        AppConstants.DEFAULT_PROFILE_IMAGE_PNG_PATH
      )
    );
    expect(component.profilePictureWebpDataUrl).toBe(
      urlInterpolationService.getStaticImageUrl(
        AppConstants.DEFAULT_PROFILE_IMAGE_WEBP_PATH
      )
    );
  }));

  describe('when user is logged in', () => {
    it('should set specific properties after ngOnInit is called', fakeAsync(() => {
      spyOn(userService, 'getUserContributionRightsDataAsync').and.returnValue(
        Promise.resolve(userContributionRights)
      );
      component.ngOnInit();
      flush();

      // The previously selected topic is restored by its ID.
      expect(component.topicId).toBe('topic_id_2');
      expect(translationTopicService.setActiveTopicId).toHaveBeenCalledWith(
        'topic_id_2'
      );
      expect(component.activeTabName).toBe('myContributionTab');
      expect(component.OPPIA_AVATAR_IMAGE_URL).toBe(
        '/assets/copyrighted-images/avatar/oppia_avatar_100px.svg'
      );
      expect(component.profilePicturePngDataUrl).toEqual(
        'default-image-url-png'
      );
      expect(component.profilePictureWebpDataUrl).toEqual(
        'default-image-url-webp'
      );
    }));

    it('should fall back to the first topic when the stored topic is unknown', fakeAsync(() => {
      spyOn(userService, 'getUserContributionRightsDataAsync').and.returnValue(
        Promise.resolve(userContributionRights)
      );
      // For example, a topic name stored before topics were tracked by ID.
      getLastSelectedTranslationTopicIdSpy.and.returnValue('Topic 2');

      component.ngOnInit();
      flush();

      expect(component.topicId).toBe('topic_id_1');
      expect(translationTopicService.setActiveTopicId).toHaveBeenCalledWith(
        'topic_id_1'
      );
    }));

    it('should set the "all topics" sentinel when no topics are returned', fakeAsync(() => {
      spyOn(userService, 'getUserContributionRightsDataAsync').and.returnValue(
        Promise.resolve(userContributionRights)
      );
      getTranslatableTopicsAsyncSpy.and.returnValue(Promise.resolve([]));

      component.ngOnInit();
      flush();

      expect(component.topicId).toBeUndefined();
      expect(translationTopicService.setActiveTopicId).toHaveBeenCalledWith(
        ContributorDashboardConstants.TOPIC_SENTINEL_ID_ALL
      );
    }));

    it('should return language description in kebab case format', () => {
      spyOn(userService, 'getUserContributionRightsDataAsync').and.returnValue(
        Promise.resolve(userContributionRights)
      );
      let languageDescription = 'Deutsch (German)';

      expect(
        component.provideLanguageForProtractorClass(languageDescription)
      ).toEqual('deutsch-german');
    });

    it(
      'should initialize component properties after component is initialized' +
        ' and get data from backend',
      () => {
        spyOn(
          userService,
          'getUserContributionRightsDataAsync'
        ).and.returnValue(Promise.resolve(userContributionRights));
        expect(component.userIsLoggedIn).toBe(false);
        expect(component.username).toBe('');
        expect(component.userCanReviewQuestions).toBe(false);
        expect(component.userIsReviewer).toBe(false);
      }
    );

    it('should change active tab name when clicking on translate text tab', () => {
      spyOn(userService, 'getUserContributionRightsDataAsync').and.returnValue(
        Promise.resolve(userContributionRights)
      );
      let changedTab = 'translateTextTab';
      expect(component.activeTabName).toBe('myContributionTab');
      component.onTabClick(changedTab);
      expect(component.activeTabName).toBe(changedTab);
    });

    it('should render enabled dashboard tabs as focusable buttons', fakeAsync(() => {
      // The translate tab is only shown to users who can submit translations.
      spyOn(userService, 'getUserContributionRightsDataAsync').and.returnValue(
        Promise.resolve({
          ...userContributionRights,
          can_submit_translation_for_language_codes: ['hi'],
        })
      );
      component.ngOnInit();
      flush();
      component.tabsDetails.submitQuestionTab.enabled = true;
      spyOn(focusManagerService, 'setFocusWithoutScroll');
      fixture.detectChanges();

      const tabButtons = fixture.nativeElement.querySelectorAll(
        '.oppia-opportunities-tabs-button'
      ) as NodeListOf<HTMLButtonElement>;
      expect(tabButtons.length).toBe(3);

      tabButtons.forEach(tabButton => {
        expect(tabButton.tagName).toBe('BUTTON');
        expect(tabButton.type).toBe('button');
        expect(tabButton.hasAttribute('href')).toBe(false);
        expect(tabButton.tabIndex).toBe(0);
      });

      const tabNames = [
        'myContributionTab',
        'submitQuestionTab',
        'translateTextTab',
      ];
      const initialHash = window.location.hash;

      tabButtons.forEach((tabButton, index) => {
        tabButton.click();
        fixture.detectChanges();

        expect(component.activeTabName).toBe(tabNames[index]);
        expect(
          fixture.nativeElement
            .querySelector('.e2e-test-active-tab')
            .contains(tabButton)
        ).toBe(true);
        expect(window.location.hash).toBe(initialHash);
      });
      flush();
    }));

    it('should hide question submission without contribution rights', fakeAsync(() => {
      spyOn(userService, 'getUserContributionRightsDataAsync').and.returnValue(
        Promise.resolve({
          ...userContributionRights,
          can_submit_translation_for_language_codes: ['hi'],
          can_suggest_questions: false,
        })
      );

      component.ngOnInit();
      flush();
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('.e2e-test-submitQuestionTab')
      ).toBeNull();
      expect(
        fixture.nativeElement.querySelectorAll(
          '.oppia-opportunities-tabs-button'
        ).length
      ).toBe(2);
      expect(
        fixture.nativeElement.querySelector('.e2e-test-myContributionTab')
      ).not.toBeNull();
      expect(
        fixture.nativeElement.querySelector('.e2e-test-translateTextTab')
      ).not.toBeNull();
    }));

    it('should change active language when clicking on language selector', () => {
      spyOn(userService, 'getUserContributionRightsDataAsync').and.returnValue(
        Promise.resolve(userContributionRights)
      );
      spyOn(
        localStorageService,
        'updateLastSelectedTranslationLanguageCode'
      ).and.callThrough();

      component.onChangeLanguage('hi');

      expect(
        translationLanguageService.setActiveLanguageCode
      ).toHaveBeenCalledWith('hi');
      expect(
        localStorageService.updateLastSelectedTranslationLanguageCode
      ).toHaveBeenCalledWith('hi');
    });

    it('should show language selector based on active tab', () => {
      spyOn(userService, 'getUserContributionRightsDataAsync').and.returnValue(
        Promise.resolve(userContributionRights)
      );
      let changedTab = 'translateTextTab';

      expect(component.activeTabName).toBe('myContributionTab');
      expect(component.showLanguageSelector()).toBe(false);

      component.onTabClick(changedTab);
      expect(component.activeTabName).toBe(changedTab);
      expect(component.showLanguageSelector()).toBe(true);
    });

    it('should change active topic when clicking on topic selector', () => {
      spyOn(userService, 'getUserContributionRightsDataAsync').and.returnValue(
        Promise.resolve(userContributionRights)
      );
      spyOn(
        localStorageService,
        'updateLastSelectedTranslationTopicId'
      ).and.callThrough();

      component.onChangeTopic('topic_id_2');

      expect(component.topicId).toBe('topic_id_2');
      expect(translationTopicService.setActiveTopicId).toHaveBeenCalledWith(
        'topic_id_2'
      );
      expect(
        localStorageService.updateLastSelectedTranslationTopicId
      ).toHaveBeenCalledWith('topic_id_2');
    });

    it('should show topic selector based on active tab', () => {
      spyOn(userService, 'getUserContributionRightsDataAsync').and.returnValue(
        Promise.resolve(userContributionRights)
      );
      let changedTab = 'translateTextTab';

      expect(component.activeTabName).toBe('myContributionTab');
      expect(component.showLanguageSelector()).toBe(false);

      component.onTabClick(changedTab);
      expect(component.activeTabName).toBe(changedTab);
      expect(component.showTopicSelector()).toBe(true);
    });

    it('should change active entity type when clicking on entity type selector', () => {
      spyOn(userService, 'getUserContributionRightsDataAsync').and.returnValue(
        Promise.resolve(userContributionRights)
      );
      expect(component.activeEntityType).toBe(
        ContributorDashboardConstants.ENTITY_TYPE_SENTINEL_ALL
      );

      component.onChangeEntityType(AppConstants.ENTITY_TYPE.SKILL);

      expect(component.activeEntityType).toBe(AppConstants.ENTITY_TYPE.SKILL);
    });

    it('should show entity type selector based on active tab and feature flag', () => {
      spyOn(userService, 'getUserContributionRightsDataAsync').and.returnValue(
        Promise.resolve(userContributionRights)
      );
      spyOn(
        contributionAndReviewService,
        'getActiveSuggestionType'
      ).and.returnValue('translate_content');

      mockPlatformFeatureService.status.EnableTranslationOppsWithNewOppModels.isEnabled =
        true;
      expect(component.activeTabName).toBe('myContributionTab');
      expect(component.showEntityTypeSelector()).toBe(true);

      component.onTabClick('translateTextTab');
      expect(component.showEntityTypeSelector()).toBe(true);

      mockPlatformFeatureService.status.EnableTranslationOppsWithNewOppModels.isEnabled =
        false;
      expect(component.showEntityTypeSelector()).toBe(false);
    });

    it('should show the entity type selector on the Translate Text tab whatever was last viewed', () => {
      spyOn(userService, 'getUserContributionRightsDataAsync').and.returnValue(
        Promise.resolve(userContributionRights)
      );
      // The Translate Text tab lists only translation opportunities, so it is
      // filterable no matter which list the user came from.
      spyOn(
        contributionAndReviewService,
        'getActiveSuggestionType'
      ).and.returnValue('add_question');
      mockPlatformFeatureService.status.EnableTranslationOppsWithNewOppModels.isEnabled =
        true;

      component.onTabClick('translateTextTab');

      expect(component.showEntityTypeSelector()).toBe(true);

      mockPlatformFeatureService.status.EnableTranslationOppsWithNewOppModels.isEnabled =
        false;
    });

    it('should hide entity type selector for question suggestions', () => {
      spyOn(userService, 'getUserContributionRightsDataAsync').and.returnValue(
        Promise.resolve(userContributionRights)
      );
      const activeSuggestionTypeSpy = spyOn(
        contributionAndReviewService,
        'getActiveSuggestionType'
      );
      mockPlatformFeatureService.status.EnableTranslationOppsWithNewOppModels.isEnabled =
        true;

      // Question contributions and question reviews are both shown inside the
      // My Contributions tab, and neither can be filtered by entity type.
      component.onTabClick('myContributionTab');
      activeSuggestionTypeSpy.and.returnValue('add_question');
      expect(component.showEntityTypeSelector()).toBe(false);

      activeSuggestionTypeSpy.and.returnValue('translate_content');
      expect(component.showEntityTypeSelector()).toBe(true);

      // The accomplishments pages show contribution stats and badges rather
      // than a list of suggestions, so there is nothing to filter there.
      activeSuggestionTypeSpy.and.returnValue('stats');
      expect(component.showEntityTypeSelector()).toBe(false);

      activeSuggestionTypeSpy.and.returnValue('badges');
      expect(component.showEntityTypeSelector()).toBe(false);

      // The Submit Question tab has no entity type filter either.
      activeSuggestionTypeSpy.and.returnValue('translate_content');
      component.onTabClick('submitQuestionTab');
      expect(component.showEntityTypeSelector()).toBe(false);

      mockPlatformFeatureService.status.EnableTranslationOppsWithNewOppModels.isEnabled =
        false;
    });

    it('should show topic selector for questions reviews', () => {
      spyOn(userService, 'getUserContributionRightsDataAsync').and.returnValue(
        Promise.resolve(userContributionRights)
      );
      spyOn(
        contributionAndReviewService,
        'getActiveSuggestionType'
      ).and.returnValue('add_question');
      spyOn(contributionAndReviewService, 'getActiveTabType').and.returnValue(
        'reviews'
      );
      let changedTab = 'myContributionTab';

      component.onTabClick(changedTab);
      expect(component.activeTabName).toBe(changedTab);
      expect(component.showTopicSelector()).toBe(true);
    });
  });
});
