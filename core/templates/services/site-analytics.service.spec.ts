import {DOCUMENT} from '@angular/core';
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
 * @fileoverview Unit tests for SiteAnalyticsService.
 */

import {fakeAsync, flushMicrotasks, TestBed} from '@angular/core/testing';

import {SiteAnalyticsService} from 'services/site-analytics.service';
import {WindowRef} from 'services/contextual/window-ref.service';
import {LocalStorageService} from 'services/local-storage.service';
import {UserService} from 'services/user.service';
import {UserInfo} from 'domain/user/user-info.model';
import {NavbarAndFooterGATrackingPages} from 'app.constants';

describe('Site Analytics Service', () => {
  let sas: SiteAnalyticsService;
  let ws: WindowRef;
  let gtagSpy: jasmine.Spy;
  let pathname = 'pathname';
  let localStorageService: jasmine.SpyObj<LocalStorageService>;
  let userService: jasmine.SpyObj<UserService>;
  const explorationId = 'abc1';

  class MockWindowRef {
    nativeWindow = {
      gtag: () => {},
      dataLayer: [],
      location: {
        pathname,
      },
    };
  }

  beforeEach(() => {
    const localStorageServiceSpy = jasmine.createSpyObj('LocalStorageService', [
      'getLastPageViewTime',
      'setLastPageViewTime',
    ]);
    const userServiceSpy = jasmine.createSpyObj('UserService', [
      'isLoggedIn',
      'getUserInfoAsync',
    ]);
    userServiceSpy.getUserInfoAsync.and.returnValue(Promise.resolve());
    TestBed.configureTestingModule({
      providers: [
        SiteAnalyticsService,
        {
          provide: WindowRef,
          useClass: MockWindowRef,
        },
        {provide: LocalStorageService, useValue: localStorageServiceSpy},
        {provide: UserService, useValue: userServiceSpy},
        {provide: DOCUMENT, useValue: document},
      ],
    }).compileComponents();

    sas = TestBed.inject(SiteAnalyticsService);
    ws = TestBed.inject(WindowRef);
    localStorageService = TestBed.inject(
      LocalStorageService
    ) as jasmine.SpyObj<LocalStorageService>;
    userService = TestBed.inject(UserService) as jasmine.SpyObj<UserService>;

    userService.isLoggedIn.and.returnValue(true);
  });

  it('should initialize google analytics', () => {
    expect(ws.nativeWindow.gtag).toBeDefined();
  });

  it('should skip analytics initialization during server rendering', () => {
    userService.getUserInfoAsync.calls.reset();
    const serverWindow = new WindowRef(document, null, 'server');
    const serverAnalytics = new SiteAnalyticsService(
      serverWindow,
      localStorageService,
      userService,
      document,
      'server'
    );

    expect(serverAnalytics).toBeDefined();
    expect(userService.getUserInfoAsync).not.toHaveBeenCalled();
    expect(serverWindow.nativeWindow.gtag).toBeUndefined();
  });

  describe('when tested using gtag spy', () => {
    beforeEach(async () => {
      await Promise.resolve();
      gtagSpy = spyOn(ws.nativeWindow, 'gtag');
    });

    it('should register navigation, lesson engagement and account deletion events', () => {
      sas.registerSiteLanguageChangeEvent('es');
      sas.registerClickGuideParentsButtonEvent();
      sas.registerClickTipforParentsButtonEvent();
      sas.registerClickExploreLessonsButtonEvent();
      sas.registerClickStartTeachingButtonEvent();
      sas.registerClickVisitClassroomButtonEvent();
      sas.registerClickBrowseLibraryButtonEvent();
      sas.registerCommunityLessonEngagedWithEvent('lesson1', 'es');
      sas.registerLessonEngagedWithEvent('lesson1', 'es');
      sas.registerAccountDeletion();

      expect(gtagSpy.calls.allArgs().map(call => call[1])).toEqual([
        'page_load',
        'guide_parents_button_click',
        'tip_for_parents_button_click',
        'explore_lessons_button_click',
        'start_teaching_button_click',
        'classroom_button_click',
        'browse_library_button_click',
        'community_lesson_engaged_with',
        'lesson_engaged_with',
        'account_deletion',
      ]);
    });

    it('should register start login event', () => {
      const element = 'LoginEventButton';
      sas.registerStartLoginEvent(element);

      expect(gtagSpy).toHaveBeenCalledWith('event', 'login', {
        source_element: 'LoginEventButton',
        page_path: pathname,
        login_status: 'logged_in',
      });
    });

    it('should register new signup event', () => {
      sas.registerNewSignupEvent('srcElement');

      expect(gtagSpy).toHaveBeenCalledWith('event', 'sign_up', {
        source_element: 'srcElement',
        login_status: 'logged_in',
      });
    });

    it('should register click browse lessons event', () => {
      sas.registerClickBrowseLessonsButtonEvent();

      expect(gtagSpy).toHaveBeenCalledWith(
        'event',
        'browse_lessons_button_click',
        {
          page_path: pathname,
          login_status: 'logged_in',
        }
      );
    });

    it('should register click start learning button event', () => {
      sas.registerClickStartLearningButtonEvent();

      expect(gtagSpy).toHaveBeenCalledWith(
        'event',
        'start_learning_button_click',
        {
          page_path: pathname,
          login_status: 'logged_in',
        }
      );
    });

    it('should register click start contributing button event', () => {
      sas.registerClickStartContributingButtonEvent();

      expect(gtagSpy).toHaveBeenCalledWith(
        'event',
        'start_contributing_button_click',
        {
          page_path: pathname,
          login_status: 'logged_in',
        }
      );
    });

    it('should register go to donation site event', () => {
      const donationSite = 'https://donation.com';
      sas.registerGoToDonationSiteEvent(donationSite);

      expect(gtagSpy).toHaveBeenCalledWith('event', 'go_to_donation_site', {
        donation_site_name: donationSite,
        login_status: 'logged_in',
      });
    });

    it('should register apply to teach with oppia event', () => {
      sas.registerApplyToTeachWithOppiaEvent();

      expect(gtagSpy).toHaveBeenCalledWith(
        'event',
        'apply_to_teach_with_oppia',
        {login_status: 'logged_in'}
      );
    });

    it('should register click create exploration button event', () => {
      sas.registerClickCreateExplorationButtonEvent();

      expect(gtagSpy).toHaveBeenCalledWith(
        'event',
        'create_exploration_button_click',
        {
          page_path: pathname,
          login_status: 'logged_in',
        }
      );
    });

    it('should register create new exploration event', () => {
      const explorationId = 'exp123';
      sas.registerCreateNewExplorationEvent(explorationId);

      expect(gtagSpy).toHaveBeenCalledWith('event', 'create_new_exploration', {
        exploration_id: explorationId,
        login_status: 'logged_in',
      });
    });

    it('should register create new exploration in collection event', () => {
      const explorationId = 'exp123';
      sas.registerCreateNewExplorationInCollectionEvent(explorationId);

      expect(gtagSpy).toHaveBeenCalledWith(
        'event',
        'create_new_exploration_in_collection',
        {
          exploration_id: explorationId,
          login_status: 'logged_in',
        }
      );
    });

    it('should register new collection event', () => {
      const collectionId = 'abc1';
      sas.registerCreateNewCollectionEvent(collectionId);

      expect(gtagSpy).toHaveBeenCalledWith('event', 'create_new_collection', {
        collection_id: collectionId,
        login_status: 'logged_in',
      });
    });

    it('should register commit changes to private exploration event', () => {
      const explorationId = 'exp123';
      sas.registerCommitChangesToPrivateExplorationEvent(explorationId);

      expect(gtagSpy).toHaveBeenCalledWith(
        'event',
        'commit_changes_to_private_exploration',
        {
          exploration_id: explorationId,
          login_status: 'logged_in',
        }
      );
    });

    it('should register share exploration event', () => {
      const network = 'ShareExplorationNetwork';
      sas.registerShareExplorationEvent(network);

      expect(gtagSpy).toHaveBeenCalledWith('event', 'share_exploration', {
        network: network,
        page_path: pathname,
        login_status: 'logged_in',
      });
    });

    it('should register share collection event', () => {
      const network = 'ShareCollectionNetwork';
      sas.registerShareCollectionEvent(network);

      expect(gtagSpy).toHaveBeenCalledWith('event', 'share_collection', {
        network: network,
        page_path: pathname,
        login_status: 'logged_in',
      });
    });

    it('should register share blog post event', () => {
      const network = 'ShareBlogPostNetwork';
      sas.registerShareBlogPostEvent(network);

      expect(gtagSpy).toHaveBeenCalledWith('event', 'share_blog_post', {
        network: network,
        page_path: pathname,
        login_status: 'logged_in',
      });
    });

    it('should register open embed info event', () => {
      sas.registerOpenEmbedInfoEvent(explorationId);

      expect(gtagSpy).toHaveBeenCalledWith('event', 'open_embed_info_modal', {
        exploration_id: explorationId,
        login_status: 'logged_in',
      });
    });

    it('should register commit changes to public exploration event', () => {
      sas.registerCommitChangesToPublicExplorationEvent(explorationId);

      expect(gtagSpy).toHaveBeenCalledWith(
        'event',
        'commit_changes_to_public_exploration',
        {
          exploration_id: explorationId,
          login_status: 'logged_in',
        }
      );
    });

    it('should register tutorial modal open event', () => {
      sas.registerTutorialModalOpenEvent(explorationId);

      expect(gtagSpy).toHaveBeenCalledWith('event', 'tutorial_modal_open', {
        exploration_id: explorationId,
        login_status: 'logged_in',
      });
    });

    it('should register decline tutorial modal event', () => {
      sas.registerDeclineTutorialModalEvent(explorationId);

      expect(gtagSpy).toHaveBeenCalledWith('event', 'decline_tutorial_modal', {
        exploration_id: explorationId,
        login_status: 'logged_in',
      });
    });

    it('should register accept tutorial modal event', () => {
      sas.registerAcceptTutorialModalEvent(explorationId);

      expect(gtagSpy).toHaveBeenCalledWith('event', 'accept_tutorial_modal', {
        exploration_id: explorationId,
        login_status: 'logged_in',
      });
    });

    it('should register click help button event', () => {
      sas.registerClickHelpButtonEvent(explorationId);

      expect(gtagSpy).toHaveBeenCalledWith('event', 'click_help_button', {
        exploration_id: explorationId,
        login_status: 'logged_in',
      });
    });

    it('should register visit help center event', () => {
      sas.registerVisitHelpCenterEvent(explorationId);

      expect(gtagSpy).toHaveBeenCalledWith('event', 'visit_help_center', {
        exploration_id: explorationId,
        login_status: 'logged_in',
      });
    });

    it('should register open tutorial from help center event', () => {
      sas.registerOpenTutorialFromHelpCenterEvent(explorationId);

      expect(gtagSpy).toHaveBeenCalledWith(
        'event',
        'open_tutorial_from_help_center',
        {
          exploration_id: explorationId,
          login_status: 'logged_in',
        }
      );
    });

    it('should register skip tutorial event', () => {
      sas.registerSkipTutorialEvent(explorationId);

      expect(gtagSpy).toHaveBeenCalledWith('event', 'skip_tutorial', {
        exploration_id: explorationId,
        login_status: 'logged_in',
      });
    });

    it('should register finish tutorial event', () => {
      sas.registerFinishTutorialEvent(explorationId);

      expect(gtagSpy).toHaveBeenCalledWith('event', 'finish_tutorial', {
        exploration_id: explorationId,
        login_status: 'logged_in',
      });
    });

    it('should register editor first entry event', () => {
      sas.registerEditorFirstEntryEvent(explorationId);

      expect(gtagSpy).toHaveBeenCalledWith('event', 'editor_first_entry', {
        exploration_id: explorationId,
        login_status: 'logged_in',
      });
    });

    it('should register first open content box event', () => {
      sas.registerFirstOpenContentBoxEvent(explorationId);

      expect(gtagSpy).toHaveBeenCalledWith('event', 'first_open_content_box', {
        exploration_id: explorationId,
        login_status: 'logged_in',
      });
    });

    it('should register first save content event', () => {
      sas.registerFirstSaveContentEvent(explorationId);

      expect(gtagSpy).toHaveBeenCalledWith('event', 'first_save_content', {
        exploration_id: explorationId,
        login_status: 'logged_in',
      });
    });

    it('should register first click add interaction event', () => {
      sas.registerFirstClickAddInteractionEvent(explorationId);

      expect(gtagSpy).toHaveBeenCalledWith(
        'event',
        'first_click_add_interaction',
        {
          exploration_id: explorationId,
          login_status: 'logged_in',
        }
      );
    });

    it('should register select interaction type event', () => {
      sas.registerFirstSelectInteractionTypeEvent(explorationId);

      expect(gtagSpy).toHaveBeenCalledWith(
        'event',
        'first_select_interaction_type',
        {
          exploration_id: explorationId,
          login_status: 'logged_in',
        }
      );
    });

    it('should register first save interaction event', () => {
      sas.registerFirstSaveInteractionEvent(explorationId);

      expect(gtagSpy).toHaveBeenCalledWith('event', 'first_save_interaction', {
        exploration_id: explorationId,
        login_status: 'logged_in',
      });
    });

    it('should register first save rule event', () => {
      sas.registerFirstSaveRuleEvent(explorationId);

      expect(gtagSpy).toHaveBeenCalledWith('event', 'first_save_rule', {
        exploration_id: explorationId,
        login_status: 'logged_in',
      });
    });

    it('should register first create second state event', () => {
      sas.registerFirstCreateSecondStateEvent(explorationId);

      expect(gtagSpy).toHaveBeenCalledWith(
        'event',
        'first_create_second_state',
        {
          exploration_id: explorationId,
          login_status: 'logged_in',
        }
      );
    });

    it('should register save playable exploration event', () => {
      sas.registerSavePlayableExplorationEvent(explorationId);

      expect(gtagSpy).toHaveBeenCalledWith(
        'event',
        'save_playable_exploration',
        {
          exploration_id: explorationId,
          login_status: 'logged_in',
        }
      );
    });

    it('should register open publish exploration modal event', () => {
      sas.registerOpenPublishExplorationModalEvent(explorationId);

      expect(gtagSpy).toHaveBeenCalledWith(
        'event',
        'open_publish_exploration_modal',
        {
          exploration_id: explorationId,
          login_status: 'logged_in',
        }
      );
    });

    it('should register publish exploration event', () => {
      sas.registerPublishExplorationEvent(explorationId);

      expect(gtagSpy).toHaveBeenCalledWith('event', 'publish_exploration', {
        exploration_id: explorationId,
        login_status: 'logged_in',
      });
    });

    it('should register visit oppia from iframe event', () => {
      sas.registerVisitOppiaFromIframeEvent(explorationId);

      expect(gtagSpy).toHaveBeenCalledWith('event', 'visit_oppia_from_iframe', {
        exploration_id: explorationId,
        login_status: 'logged_in',
      });
    });

    it('should register new card when card number is less than 10', () => {
      const cardNumber = 1;
      sas.registerNewCard(cardNumber, 'abc1');

      expect(gtagSpy).toHaveBeenCalledWith('event', 'new_card_load', {
        exploration_id: 'abc1',
        card_number: cardNumber,
        login_status: 'logged_in',
      });
    });

    it(
      'should register new card when card number is greater than 10 and' +
        " it's a multiple of 10",
      () => {
        const cardNumber = 20;
        sas.registerNewCard(cardNumber, 'abc1');

        expect(gtagSpy).toHaveBeenCalledWith('event', 'new_card_load', {
          exploration_id: 'abc1',
          card_number: cardNumber,
          login_status: 'logged_in',
        });
      }
    );

    it('should not register new card', () => {
      const cardNumber = 35;
      sas.registerNewCard(cardNumber, 'abc1');

      expect(gtagSpy).not.toHaveBeenCalled();
    });

    it('should register finish exploration event', () => {
      sas.registerFinishExploration('123');

      expect(gtagSpy).toHaveBeenCalledWith('event', 'lesson_completed', {
        exploration_id: '123',
        login_status: 'logged_in',
      });
    });

    it('should register curated lesson started event', () => {
      sas.registerCuratedLessonStarted('Fractions', '123');

      expect(gtagSpy).toHaveBeenCalledWith(
        'event',
        'classroom_lesson_started',
        {
          topic_name: 'Fractions',
          exploration_id: '123',
          login_status: 'logged_in',
        }
      );
    });

    it('should register curated lesson completed event', () => {
      sas.registerCuratedLessonCompleted(
        'math',
        'Fractions',
        'ch1',
        '123',
        '2',
        '3',
        'en'
      );

      expect(gtagSpy).toHaveBeenCalledWith(
        'event',
        'classroom_lesson_completed',
        {
          classroom_name: 'math',
          topic_name: 'Fractions',
          chapter_name: 'ch1',
          exploration_id: '123',
          chapter_number: '2',
          chapter_card_count: '3',
          exploration_language: 'en',
          login_status: 'logged_in',
        }
      );
    });

    it('should register open collection from landing page event', () => {
      const collectionId = 'abc1';
      sas.registerOpenCollectionFromLandingPageEvent(collectionId);

      expect(gtagSpy).toHaveBeenCalledWith(
        'event',
        'open_fractions_from_landing_page',
        {
          collection_id: collectionId,
          login_status: 'logged_in',
        }
      );
    });

    it('should register upload audio event', () => {
      sas.registerUploadAudioEvent(explorationId);

      expect(gtagSpy).toHaveBeenCalledWith('event', 'upload_recorded_audio', {
        exploration_id: explorationId,
        login_status: 'logged_in',
      });
    });

    it('should register Contributor Dashboard suggest event', () => {
      const contributionType = 'Translation';
      sas.registerContributorDashboardSuggestEvent(contributionType);

      expect(gtagSpy).toHaveBeenCalledWith(
        'event',
        'contributor_dashboard_suggest',
        {
          contribution_type: contributionType,
          login_status: 'logged_in',
        }
      );
    });

    it('should register Contributor Dashboard submit suggestion event', () => {
      const contributionType = 'Translation';
      sas.registerContributorDashboardSubmitSuggestionEvent(contributionType);

      expect(gtagSpy).toHaveBeenCalledWith(
        'event',
        'contributor_dashboard_submit_suggestion',
        {
          contribution_type: contributionType,
          login_status: 'logged_in',
        }
      );
    });

    it('should register Contributor Dashboard view suggestion for review event', () => {
      const contributionType = 'Translation';
      sas.registerContributorDashboardViewSuggestionForReview(contributionType);

      expect(gtagSpy).toHaveBeenCalledWith(
        'event',
        'contributor_dashboard_view_suggestion_for_review',
        {
          contribution_type: contributionType,
          login_status: 'logged_in',
        }
      );
    });

    it('should register Contributor Dashboard accept suggestion event', () => {
      const contributionType = 'Translation';
      sas.registerContributorDashboardAcceptSuggestion(contributionType);

      expect(gtagSpy).toHaveBeenCalledWith(
        'event',
        'contributor_dashboard_accept_suggestion',
        {
          contribution_type: contributionType,
          login_status: 'logged_in',
        }
      );
    });

    it('should register Contributor Dashboard reject suggestion event', () => {
      const contributionType = 'Translation';
      sas.registerContributorDashboardRejectSuggestion(contributionType);

      expect(gtagSpy).toHaveBeenCalledWith(
        'event',
        'contributor_dashboard_reject_suggestion',
        {
          contribution_type: contributionType,
          login_status: 'logged_in',
        }
      );
    });

    it('should register download contributor certificate event', () => {
      const contributionType = 'Translation';
      sas.registerDownloadContributorCertificateEvent(contributionType);

      expect(gtagSpy).toHaveBeenCalledWith(
        'event',
        'contributor_dashboard_download_certificate',
        {
          contribution_type: contributionType,
          login_status: 'logged_in',
        }
      );
    });

    it('should register active lesson usage', () => {
      sas.registerLessonActiveUse();

      expect(gtagSpy).toHaveBeenCalledWith(
        'event',
        'active_user_start_and_saw_cards',
        {
          login_status: 'logged_in',
        }
      );
    });

    it('should register exploration start', () => {
      sas.registerStartExploration(explorationId);

      expect(gtagSpy).toHaveBeenCalledWith('event', 'lesson_started', {
        exploration_id: explorationId,
        login_status: 'logged_in',
      });
    });

    it('should wait for user info before sending event if login state is unresolved', fakeAsync(() => {
      let resolveUserInfoPromise!: (value: UserInfo) => void;
      const userInfoPromise = new Promise<UserInfo>(resolve => {
        resolveUserInfoPromise = resolve;
      });

      userService.getUserInfoAsync.and.returnValue(userInfoPromise);
      userService.isLoggedIn.and.returnValue(false);

      const delayedInitSas = new SiteAnalyticsService(
        ws,
        localStorageService,
        userService,
        document
      );

      delayedInitSas.registerCommunityLessonStarted(explorationId);
      expect(gtagSpy).not.toHaveBeenCalled();

      userService.isLoggedIn.and.returnValue(true);
      resolveUserInfoPromise(UserInfo.createDefault());
      flushMicrotasks();

      expect(gtagSpy).toHaveBeenCalledWith(
        'event',
        'community_lesson_started',
        {
          exploration_id: explorationId,
          login_status: 'logged_in',
        }
      );
    }));

    it('should register classroom page viewed', () => {
      spyOn(
        sas as unknown as {_sendEventToGoogleAnalytics: Function},
        '_sendEventToGoogleAnalytics'
      );

      sas.registerClassroomPageViewed();
      expect(
        (sas as unknown as {_sendEventToGoogleAnalytics: jasmine.Spy})
          ._sendEventToGoogleAnalytics
      ).toHaveBeenCalledWith('view_classroom', {});
    });

    it('should register active classroom lesson usage', () => {
      let explorationId = '123';
      sas.registerClassroomLessonEngagedWithEvent(
        'math',
        'Fractions',
        'ch1',
        explorationId,
        '2',
        '3',
        'en'
      );

      expect(gtagSpy).toHaveBeenCalledWith(
        'event',
        'classroom_lesson_engaged_with',
        {
          classroom_name: 'math',
          topic_name: 'Fractions',
          chapter_name: 'ch1',
          exploration_id: '123',
          chapter_number: '2',
          chapter_card_count: '3',
          exploration_language: 'en',
          login_status: 'logged_in',
        }
      );
    });

    it('should register community lesson completed event', () => {
      sas.registerCommunityLessonCompleted('exp_id');

      expect(gtagSpy).toHaveBeenCalledWith(
        'event',
        'community_lesson_completed',
        {
          exploration_id: 'exp_id',
          login_status: 'logged_in',
        }
      );
    });

    it('should register community lesson started event', () => {
      sas.registerCommunityLessonStarted('exp_id');

      expect(gtagSpy).toHaveBeenCalledWith(
        'event',
        'community_lesson_started',
        {
          exploration_id: 'exp_id',
          login_status: 'logged_in',
        }
      );
    });

    it('should register audio play event', () => {
      sas.registerStartAudioPlayedEvent('exp_id', 0);

      expect(gtagSpy).toHaveBeenCalledWith('event', 'audio_played', {
        exploration_id: 'exp_id',
        card_number: 0,
        login_status: 'logged_in',
      });
    });

    it('should register practice session start event', () => {
      sas.registerPracticeSessionStartEvent('math', 'topic', '1,2,3');

      expect(gtagSpy).toHaveBeenCalledWith('event', 'practice_session_start', {
        classroom_name: 'math',
        topic_name: 'topic',
        practice_session_id: '1,2,3',
        login_status: 'logged_in',
      });
    });

    it('should register practice session end event', () => {
      sas.registerPracticeSessionEndEvent('math', 'topic', '1,2,3', 10, 10);

      expect(gtagSpy).toHaveBeenCalledWith(
        'event',
        'practice_session_complete',
        {
          classroom_name: 'math',
          topic_name: 'topic',
          practice_session_id: '1,2,3',
          questions_answered: 10,
          total_score: 10,
          login_status: 'logged_in',
        }
      );
    });

    it('should register search results viewed event', () => {
      sas.registerSearchResultsViewedEvent();

      expect(gtagSpy).toHaveBeenCalledWith('event', 'view_search_results', {
        login_status: 'logged_in',
      });
    });

    it('should register homepage start learning button click event', () => {
      sas.registerClickHomePageStartLearningButtonEvent();

      expect(gtagSpy).toHaveBeenCalledWith(
        'event',
        'discovery_start_learning',
        {
          login_status: 'logged_in',
        }
      );
    });

    it('should register submitted answer', () => {
      const answerIsCorrect = true;
      sas.registerAnswerSubmitted(explorationId, answerIsCorrect);

      expect(gtagSpy).toHaveBeenCalledWith('event', 'answer_submitted', {
        exploration_id: explorationId,
        answer_is_correct: answerIsCorrect,
        login_status: 'logged_in',
      });
    });

    it('should register Volunteer CTA button click event', () => {
      const srcElement = 'Volunteer with Oppia';
      sas.registerClickVolunteerCTAButtonEvent(srcElement);

      expect(gtagSpy).toHaveBeenCalledWith(
        'event',
        'volunteer_cta_button_click',
        {
          page_path: pathname,
          source_element: srcElement,
          login_status: 'logged_in',
        }
      );
    });

    it('should register Partner CTA button click event', () => {
      const srcElement = 'Partner with us at the top of the page';
      sas.registerClickPartnerCTAButtonEvent(srcElement);

      expect(gtagSpy).toHaveBeenCalledWith(
        'event',
        'partner_cta_button_click',
        {
          page_path: pathname,
          source_element: srcElement,
          login_status: 'logged_in',
        }
      );
    });

    it('should register Donate CTA button click event', () => {
      sas.registerClickDonateCTAButtonEvent();

      expect(gtagSpy).toHaveBeenCalledWith('event', 'donate_cta_button_click', {
        page_path: pathname,
        login_status: 'logged_in',
      });
    });

    it('should register Get the Android App button click event', () => {
      sas.registerClickGetAndroidAppButtonEvent();

      expect(gtagSpy).toHaveBeenCalledWith(
        'event',
        'get_android_app_button_click',
        {
          page_path: pathname,
          login_status: 'logged_in',
        }
      );
    });

    it('should register Volunteer Learn more button click event', () => {
      sas.registerClickLearnMoreVolunteerButtonEvent();

      expect(gtagSpy).toHaveBeenCalledWith(
        'event',
        'learn_more_volunteer_button_click',
        {
          page_path: pathname,
          login_status: 'logged_in',
        }
      );
    });

    it('should register Partner Learn more button click event', () => {
      sas.registerClickLearnMorePartnerButtonEvent();

      expect(gtagSpy).toHaveBeenCalledWith(
        'event',
        'learn_more_partner_button_click',
        {
          page_path: pathname,
          login_status: 'logged_in',
        }
      );
    });

    it('should register Navbar button click events', () => {
      const buttonName = NavbarAndFooterGATrackingPages.ABOUT;
      sas.registerClickNavbarButtonEvent(buttonName);

      expect(gtagSpy).toHaveBeenCalledWith('event', 'navbar_button_click', {
        button_name: buttonName,
        page_path: pathname,
        login_status: 'logged_in',
      });
    });

    it('should register Footer button click events', () => {
      const buttonName = NavbarAndFooterGATrackingPages.ABOUT;
      sas.registerClickFooterButtonEvent(buttonName);

      expect(gtagSpy).toHaveBeenCalledWith('event', 'footer_button_click', {
        button_name: buttonName,
        page_path: pathname,
        login_status: 'logged_in',
      });
    });

    it('should send first time page view in month event if time difference is more than one month', () => {
      const thirtyOneDaysInMillis = 31 * 24 * 60 * 60 * 1000;
      const lastPageViewTime = new Date().getTime() - thirtyOneDaysInMillis;
      localStorageService.getLastPageViewTime.and.returnValue(lastPageViewTime);
      const testKey = 'testKey';
      sas.registerFirstTimePageViewEvent(testKey);

      expect(gtagSpy).toHaveBeenCalledWith(
        'event',
        'first_time_page_view_in_month',
        {
          page_path: pathname,
          login_status: 'logged_in',
        }
      );
      expect(localStorageService.setLastPageViewTime).toHaveBeenCalledWith(
        testKey
      );
    });

    it('should send first time page view in week event if time difference is more than one week', () => {
      const eightDaysInMillis = 8 * 24 * 60 * 60 * 1000;
      const lastPageViewTime = new Date().getTime() - eightDaysInMillis;
      localStorageService.getLastPageViewTime.and.returnValue(lastPageViewTime);
      const testKey = 'testKey';
      sas.registerFirstTimePageViewEvent(testKey);

      expect(gtagSpy).toHaveBeenCalledWith(
        'event',
        'first_time_page_view_in_week',
        {
          page_path: pathname,
          login_status: 'logged_in',
        }
      );
      expect(localStorageService.setLastPageViewTime).toHaveBeenCalledWith(
        testKey
      );
    });

    it('should not send any event if time difference is less than one week', () => {
      const sixDaysInMillis = 6 * 24 * 60 * 60 * 1000;
      const lastPageViewTime = new Date().getTime() - sixDaysInMillis;
      localStorageService.getLastPageViewTime.and.returnValue(lastPageViewTime);
      const testKey = 'testKey';
      sas.registerFirstTimePageViewEvent(testKey);

      expect(gtagSpy).not.toHaveBeenCalled();
      expect(localStorageService.setLastPageViewTime).toHaveBeenCalledWith(
        testKey
      );
    });

    it('should set last page view time if lastPageViewTime is null', () => {
      localStorageService.getLastPageViewTime.and.returnValue(null);
      const testKey = 'testKey';
      sas.registerFirstTimePageViewEvent(testKey);

      expect(gtagSpy).not.toHaveBeenCalled();
      expect(localStorageService.setLastPageViewTime).toHaveBeenCalledWith(
        testKey
      );
    });

    it('should register classroom card click event', () => {
      const srcElement = 'Classroom card in the navigation dropdown';
      sas.registerClickClassroomCardEvent(srcElement, 'Math');

      expect(gtagSpy).toHaveBeenCalledWith('event', 'classroom_card_click', {
        page_path: pathname,
        source_element: srcElement,
        classroom_name: 'Math',
        login_status: 'logged_in',
      });
    });

    it('should register diagnostic test completion event', () => {
      const classroomName = 'Math101';

      sas.registerDiagnosticTestCompletionEvent(classroomName);

      expect(gtagSpy).toHaveBeenCalledWith(
        'event',
        'diagnostic_test_completion',
        {
          classroom_name: classroomName,
          login_status: 'logged_in',
        }
      );
    });

    it('should register recommendation accepted event with topic ID', () => {
      const classroomName = 'Math101';
      const topicId = 'algebra-fundamentals';

      sas.registerDiagnosticTestRecommendationAcceptedEvent(
        classroomName,
        topicId
      );

      expect(gtagSpy).toHaveBeenCalledWith(
        'event',
        'diagnostic_test_recommendation_accepted',
        {
          classroom_name: classroomName,
          topic_id: topicId,
          login_status: 'logged_in',
        }
      );
    });

    it('should register diagnostic test started event', () => {
      const classroomName = 'Math101';

      expect(gtagSpy).not.toHaveBeenCalled();
      sas.registerDiagnosticTestStartedEvent(classroomName);

      expect(gtagSpy).toHaveBeenCalledWith('event', 'diagnostic_test_started', {
        classroom_name: classroomName,
        login_status: 'logged_in',
      });
    });

    it('should register campaign page Donate CTA button click event', () => {
      sas.registerCampaignBannerDonateButtonClick();
      expect(gtagSpy).toHaveBeenCalledWith(
        'event',
        'financial_literacy_campaign_banner_donate_button_click',
        {
          page_path: pathname,
          login_status: 'logged_in',
        }
      );
    });

    it('should register campaign page shown event', () => {
      sas.registerCampaignBannerVisibility();
      expect(gtagSpy).toHaveBeenCalledWith(
        'event',
        'financial_literacy_campaign_banner_shown',
        {
          page_path: pathname,
          login_status: 'logged_in',
        }
      );
    });

    it('should register lesson feedback modal open event', () => {
      const expId: string = 'exp_id';
      sas.registerLessonFeedbackModalOpenEvent(expId);
      expect(gtagSpy).toHaveBeenCalledWith(
        'event',
        'lesson_feedback_modal_open',
        {
          exploration_id: expId,
          login_status: 'logged_in',
        }
      );
    });

    it('should register lesson issue modal open event', () => {
      const expId: string = 'exp_id';
      sas.registerLessonIssueModalOpenEvent(expId);
      expect(gtagSpy).toHaveBeenCalledWith('event', 'lesson_issue_modal_open', {
        exploration_id: expId,
        login_status: 'logged_in',
      });
    });

    it('should register website issue modal open event', () => {
      sas.registerWebsiteIssueModalOpenEvent();
      expect(gtagSpy).toHaveBeenCalledWith(
        'event',
        'website_issue_modal_open',
        {
          page_path: pathname,
          login_status: 'logged_in',
        }
      );
    });

    it('should register lesson feedback modal submit event', () => {
      const expId: string = 'exp_id';
      const feedbackId: string = 'feedback_id';
      sas.registerLessonFeedbackSubmittedEvent(expId, feedbackId);
      expect(gtagSpy).toHaveBeenCalledWith(
        'event',
        'lesson_feedback_submitted',
        {
          exploration_id: expId,
          feedbackId: feedbackId,
          login_status: 'logged_in',
        }
      );
    });

    it('should register lesson issue modal submit event', () => {
      const expId: string = 'exp_id';
      const feedbackId: string = 'feedback_id';
      sas.registerLessonIssueSubmittedEvent(expId, feedbackId);
      expect(gtagSpy).toHaveBeenCalledWith('event', 'lesson_issue_submitted', {
        exploration_id: expId,
        feedbackId: feedbackId,
        login_status: 'logged_in',
      });
    });

    it('should register website issue modal open event', () => {
      const feedbackId: string = 'feedback_id';
      sas.registerWebsiteIssueSubmittedEvent(feedbackId);
      expect(gtagSpy).toHaveBeenCalledWith('event', 'website_issue_submitted', {
        page_path: pathname,
        feedbackId: feedbackId,
        login_status: 'logged_in',
      });
    });
  });
});
