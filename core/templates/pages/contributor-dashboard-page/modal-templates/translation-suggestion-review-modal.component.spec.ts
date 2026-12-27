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
 * @fileoverview Unit tests for TranslationSuggestionReviewModalComponent.
 */

import {HttpClientTestingModule} from '@angular/common/http/testing';
import {
  ComponentFixture,
  fakeAsync,
  flush,
  TestBed,
  tick,
  waitForAsync,
} from '@angular/core/testing';
import {TranslationSuggestionReviewModalComponent} from './translation-suggestion-review-modal.component';
import {ChangeDetectorRef, ElementRef, NO_ERRORS_SCHEMA} from '@angular/core';
import {NgbActiveModal} from '@ng-bootstrap/ng-bootstrap';
import {AppConstants} from 'app.constants';
import {PageContextService} from 'services/page-context.service';
import {ContributorDashboardConstants} from 'pages/contributor-dashboard-page/contributor-dashboard-page.constants';
import {AlertsService} from 'services/alerts.service';
import {ContributionAndReviewService} from '../services/contribution-and-review.service';
import {LanguageUtilService} from 'domain/utilities/language-util.service';
import {SiteAnalyticsService} from 'services/site-analytics.service';
import {ThreadDataBackendApiService} from 'pages/exploration-editor-page/feedback-tab/services/thread-data-backend-api.service';
import {UserService} from 'services/user.service';
import {UserInfo} from 'domain/user/user-info.model';
import {OverlayModule} from '@angular/cdk/overlay';
import cloneDeep from 'lodash/cloneDeep';
import {
  MatSnackBar,
  MatSnackBarModule,
  MatSnackBarRef,
} from '@angular/material/snack-bar';
import {of} from 'rxjs';
// This throws "TS2307". We need to
// suppress this error because rte-output-display is not strictly typed yet.
// @ts-ignore
import {RteOutputDisplayComponent} from 'rich_text_components/rte-output-display.component';
import {UndoSnackbarComponent} from 'components/custom-snackbar/undo-snackbar.component';
import {PlatformFeatureService} from 'services/platform-feature.service';

class MockChangeDetectorRef {
  detectChanges(): void {}
}

class MockMatSnackBarRef {
  instance = {message: ''};
  afterDismissed = () => of({action: '', dismissedByAction: false});
  onAction = () => of(undefined);
  dismiss = () => of(undefined);
}

class MockPlatformFeatureService {
  status = {
    CdAllowUndoingTranslationReview: {
      isEnabled: false,
    },
    EnableTranslationOppsWithNewOppModels: {
      isEnabled: false,
    },
  };
}

describe('Translation Suggestion Review Modal Component', function () {
  let fixture: ComponentFixture<TranslationSuggestionReviewModalComponent>;
  let component: TranslationSuggestionReviewModalComponent;
  let alertsService: AlertsService;
  let contributionAndReviewService: ContributionAndReviewService;
  let languageUtilService: LanguageUtilService;
  let siteAnalyticsService: SiteAnalyticsService;
  let threadDataBackendApiService: ThreadDataBackendApiService;
  let userService: UserService;
  let activeModal: NgbActiveModal;
  let changeDetectorRef: MockChangeDetectorRef = new MockChangeDetectorRef();
  let snackBar: MatSnackBar;
  let mockPlatformFeatureService = new MockPlatformFeatureService();

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule, OverlayModule, MatSnackBarModule],
      declarations: [
        TranslationSuggestionReviewModalComponent,
        UndoSnackbarComponent,
      ],
      providers: [
        NgbActiveModal,
        AlertsService,
        ContributionAndReviewService,
        LanguageUtilService,
        SiteAnalyticsService,
        ThreadDataBackendApiService,
        UserService,
        {
          provide: ChangeDetectorRef,
          useValue: changeDetectorRef,
        },
        MatSnackBar,
        {
          provide: PlatformFeatureService,
          useValue: mockPlatformFeatureService,
        },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(
      TranslationSuggestionReviewModalComponent
    );
    snackBar = TestBed.inject(MatSnackBar);
    component = fixture.componentInstance;
    activeModal = TestBed.inject(NgbActiveModal);
    alertsService = TestBed.inject(AlertsService);
    siteAnalyticsService = TestBed.inject(SiteAnalyticsService);
    threadDataBackendApiService = TestBed.inject(ThreadDataBackendApiService);
    userService = TestBed.inject(UserService);
    contributionAndReviewService = TestBed.inject(ContributionAndReviewService);
    languageUtilService = TestBed.inject(LanguageUtilService);

    spyOn(
      siteAnalyticsService,
      'registerContributorDashboardViewSuggestionForReview'
    );
    spyOn(languageUtilService, 'getAudioLanguageDescription').and.returnValue(
      'audio_language_description'
    );

    spyOn(snackBar, 'openFromComponent').and.returnValue(
      new MockMatSnackBarRef() as unknown as MatSnackBarRef<unknown>
    );

    component.contentContainer = new ElementRef({offsetHeight: 150});
    component.translationContainer = new ElementRef({offsetHeight: 150});
    component.contentPanel = new RteOutputDisplayComponent(
      null as never,
      null as never,
      new ElementRef({offsetHeight: 200}),
      null as never,
      null as never,
      null as never,
      null as never,
      null as never,
      null as never,
      null as never,
      null as never,
      null as never
    );
    component.translationPanel = new RteOutputDisplayComponent(
      null as never,
      null as never,
      new ElementRef({offsetHeight: 200}),
      null as never,
      null as never,
      null as never,
      null as never,
      null as never,
      null as never,
      null as never,
      null as never,
      null as never
    );
    component.initialSuggestionId = 'suggestion_1';
    component.suggestionIdToContribution = {
      suggestion_1: {
        suggestion: {
          author_name: 'author_name',
          language_code: 'language_code',
          last_updated_msecs: 1559074000000,
          status: 'status',
          suggestion_id: 'suggestion_1',
          target_id: '1',
          target_type: 'exploration',
          suggestion_type: 'translate_content',
          change_cmd: {
            content_id: 'hint_1',
            content_html: '<p>content</p>',
            translation_html: 'Translation content',
            state_name: 'StateName',
            cmd: 'edit_state_property',
            data_format: 'html',
            language_code: 'language_code',
          },
          entity_content_html: '<p>content</p>',
        },
        details: {
          topic_name: 'topic_1',
          story_title: 'story_1',
          chapter_title: 'chapter_1',
        },
      },
    };
  });

  describe('when initializing the modal ', () => {
    const reviewable = true;
    const subheading = 'topic_1 / story_1 / chapter_1';

    const suggestion1 = {
      author_name: 'author_name',
      language_code: 'language_code',
      last_updated_msecs: 1559074000000,
      status: 'status',
      suggestion_id: 'suggestion_1',
      target_id: '1',
      target_type: 'exploration',
      suggestion_type: 'translate_content',
      change_cmd: {
        content_id: 'hint_1',
        content_html: '<p>content</p><p>&nbsp;</p>',
        translation_html: 'Tradução',
        state_name: 'StateName',
        cmd: 'edit_state_property',
        data_format: 'html',
        language_code: 'language_code',
      },
      entity_content_html: '<p>content</p><p>&nbsp;</p>',
    };
    const suggestion2 = {
      author_name: 'author_name',
      language_code: 'language_code',
      last_updated_msecs: 1559074000000,
      status: 'status',
      suggestion_id: 'suggestion_2',
      target_id: '2',
      target_type: 'exploration',
      suggestion_type: 'translate_content',
      change_cmd: {
        content_id: 'hint_1',
        content_html: '<p>content</p>',
        translation_html: 'Tradução',
        state_name: 'StateName',
        cmd: 'edit_state_property',
        data_format: 'html',
        language_code: 'language_code',
      },
      entity_content_html: '<p>content CHANGED</p>',
    };
    const suggestion3 = {
      author_name: 'author_name',
      language_code: 'language_code',
      last_updated_msecs: 1559074000000,
      status: 'status',
      suggestion_id: 'suggestion_3',
      target_id: '3',
      target_type: 'exploration',
      suggestion_type: 'translate_content',
      change_cmd: {
        content_id: 'hint_1',
        content_html: '<p>content</p>',
        translation_html: 'Tradução',
        state_name: 'StateName',
        cmd: 'edit_state_property',
        data_format: 'html',
        language_code: 'language_code',
      },
      entity_content_html: '<p>content CHANGED</p>',
    };

    const contribution1 = {
      suggestion: suggestion1,
      details: {
        topic_name: 'topic_1',
        story_title: 'story_1',
        chapter_title: 'chapter_1',
      },
    };
    const contribution2 = {
      suggestion: suggestion2,
      details: {
        topic_name: 'topic_2',
        story_title: 'story_2',
        chapter_title: 'chapter_2',
      },
    };
    const contribution3 = {
      suggestion: suggestion3,
      details: {
        topic_name: 'topic_3',
        story_title: 'story_3',
        chapter_title: 'chapter_3',
      },
    };

    const suggestionIdToContribution = {
      suggestion_1: contribution1,
      suggestion_2: contribution2,
      suggestion_3: contribution3,
    };
    const editedContent = {
      html: '<p>In Hindi</p>',
    };

    beforeEach(() => {
      component.subheading = subheading;
      component.reviewable = reviewable;
      component.suggestionIdToContribution = cloneDeep(
        suggestionIdToContribution
      );
      component.editedContent = editedContent;
    });

    it('should restrict RTE image uploads while open and reset on destroy', () => {
      const pageContextService = TestBed.inject(PageContextService);
      pageContextService.resetRteImageFormatsOverride();
      component.initialSuggestionId = 'suggestion_2';

      component.ngOnInit();
      expect(pageContextService.getRteImageFormatsOverride()).toEqual(
        AppConstants.ALLOWED_TRANSLATION_IMAGE_FORMATS
      );

      component.ngOnDestroy();
      expect(pageContextService.getRteImageFormatsOverride()).toBeNull();
    });

    it(
      'should be able to navigate to both previous suggestion and ' +
        'next suggestion if initial suggestion is in middle of list',
      () => {
        component.initialSuggestionId = 'suggestion_2';
        component.ngOnInit();

        expect(component.activeSuggestionId).toBe('suggestion_2');
        expect(component.skippedContributionIds).toEqual(['suggestion_1']);
        expect(component.remainingContributionIds).toEqual(['suggestion_3']);
      }
    );

    it(
      'should be able to navigate to only previous suggestion ' +
        'if initial suggestion is the last suggestion of the list',
      () => {
        component.initialSuggestionId = 'suggestion_3';
        component.ngOnInit();

        expect(component.activeSuggestionId).toBe('suggestion_3');
        expect(component.skippedContributionIds.sort()).toEqual([
          'suggestion_1',
          'suggestion_2',
        ]);
        expect(component.remainingContributionIds).toEqual([]);
      }
    );

    it(
      'should be able to navigate to only next suggestion ' +
        'if initial suggestion is in first suggestion of the list',
      () => {
        component.initialSuggestionId = 'suggestion_1';
        component.ngOnInit();

        expect(component.activeSuggestionId).toBe('suggestion_1');
        expect(component.skippedContributionIds).toEqual([]);
        expect(component.remainingContributionIds.sort()).toEqual([
          'suggestion_2',
          'suggestion_3',
        ]);
      }
    );

    it(
      'should set subheading and chapterTitle correctly when ' +
        'EnableTranslationOppsWithNewOppModels is enabled',
      () => {
        mockPlatformFeatureService.status.EnableTranslationOppsWithNewOppModels.isEnabled =
          true;
        component.suggestionIdToContribution = {
          suggestion_1: {
            suggestion: suggestion1,
            details: {
              topic_name: 'topic_1',
              entity_description: 'entity_description_1',
            },
          },
        };
        component.initialSuggestionId = 'suggestion_1';
        component.ngOnInit();

        expect(component.subheading).toBe('topic_1 / entity_description_1');
        expect(component.chapterTitle).toBe('entity_description_1');

        // Reset the flag.
        mockPlatformFeatureService.status.EnableTranslationOppsWithNewOppModels.isEnabled =
          false;
      }
    );
  });

  describe('when reviewing suggestion when flag CdAllowUndoingTranslationReview is enabled', function () {
    const reviewable = true;
    const subheading = 'topic_1 / story_1 / chapter_1';
    const suggestion1 = {
      author_name: 'author_name',
      language_code: 'language_code',
      last_updated_msecs: 1559074000000,
      status: 'status',
      suggestion_id: 'suggestion_1',
      target_id: '1',
      target_type: 'exploration',
      suggestion_type: 'translate_content',
      change_cmd: {
        content_id: 'hint_1',
        content_html: '<p>content</p><p>&nbsp;</p>',
        translation_html: 'Tradução',
        state_name: 'StateName',
        cmd: 'edit_state_property',
        data_format: 'html',
        language_code: 'language_code',
      },
      entity_content_html: '<p>content</p><p>&nbsp;</p>',
    };

    const suggestion2 = {
      author_name: 'author_name',
      language_code: 'language_code',
      last_updated_msecs: 1559074000000,
      status: 'status',
      suggestion_id: 'suggestion_2',
      target_id: '2',
      target_type: 'exploration',
      suggestion_type: 'translate_content',
      change_cmd: {
        content_id: 'hint_1',
        content_html: '<p>content</p>',
        translation_html: 'Tradução',
        state_name: 'StateName',
        cmd: 'edit_state_property',
        data_format: 'html',
        language_code: 'language_code',
      },
      entity_content_html: '<p>content CHANGED</p>',
    };

    const contribution1 = {
      suggestion: suggestion1,
      details: {
        topic_name: 'topic_1',
        story_title: 'story_1',
        chapter_title: 'chapter_1',
      },
    };
    const contribution2 = {
      suggestion: suggestion2,
      details: {
        topic_name: 'topic_2',
        story_title: 'story_2',
        chapter_title: 'chapter_2',
      },
    };

    const suggestionIdToContribution = {
      suggestion_1: contribution1,
      suggestion_2: contribution2,
    };

    const editedContent = {
      html: '<p>In Hindi</p>',
    };

    const userInfo = new UserInfo(
      ['USER_ROLE'],
      true,
      false,
      false,
      false,
      true,
      'en',
      'username1',
      'tester@example.com',
      true
    );

    beforeEach(() => {
      component.initialSuggestionId = 'suggestion_1';
      component.subheading = subheading;
      component.reviewable = reviewable;
      component.suggestionIdToContribution = cloneDeep(
        suggestionIdToContribution
      );
      component.editedContent = editedContent;
      mockPlatformFeatureService.status.CdAllowUndoingTranslationReview.isEnabled =
        true;
    });

    it('should call user service at initialization.', function () {
      const userInfoSpy = spyOn(
        userService,
        'getUserInfoAsync'
      ).and.returnValue(Promise.resolve(userInfo));

      const contributionRightsDataSpy = spyOn(
        userService,
        'getUserContributionRightsDataAsync'
      ).and.returnValue(
        Promise.resolve({
          can_submit_translation_for_language_codes: [],
          can_review_translation_for_language_codes: ['ar'],
          can_review_voiceover_for_language_codes: [],
          can_review_questions: false,
          can_suggest_questions: false,
        })
      );
      component.ngOnInit();
      expect(userInfoSpy).toHaveBeenCalled();
      expect(contributionRightsDataSpy).toHaveBeenCalled();
    });

    it('should throw error if username is invalid', fakeAsync(() => {
      const defaultUserInfo = new UserInfo(
        ['GUEST'],
        false,
        false,
        false,
        false,
        false,
        null,
        null,
        null,
        false
      );
      spyOn(userService, 'getUserInfoAsync').and.returnValue(
        Promise.resolve(defaultUserInfo)
      );

      expect(() => {
        component.ngOnInit();
        tick();
      }).toThrowError();
      flush();
    }));

    it('should initialize $scope properties after controller is initialized', function () {
      component.ngOnInit();
      expect(component.subheading).toBe(subheading);
      expect(component.reviewable).toBe(reviewable);
      expect(component.activeSuggestionId).toBe('suggestion_1');
      expect(component.activeSuggestion).toEqual(suggestion1);
      expect(component.reviewMessage).toBe('');
      expect(component.isSubmitting).toBe(false);
    });

    it(
      'should register Contributor Dashboard view suggestion for review ' +
        'event after controller is initialized',
      function () {
        component.ngOnInit();
        expect(
          siteAnalyticsService.registerContributorDashboardViewSuggestionForReview
        ).toHaveBeenCalledWith('Translation');
      }
    );

    it('should notify user on failed suggestion update', function () {
      component.ngOnInit();
      const error = new Error('Error');
      expect(component.errorFound).toBe(false);
      expect(component.errorMessage).toBe('');
      component.isSubmitting = true;

      component.showTranslationSuggestionUpdateError(error);

      expect(component.errorFound).toBe(true);
      expect(component.errorMessage).toBe('Invalid Suggestion: Error');
      expect(component.isSubmitting).toBe(false);
    });

    it('should remove suggestion_id from resolvedSuggestionIds if it exists', () => {
      component.ngOnInit();
      component.resolvedSuggestionIds = ['suggestion_1', 'suggestion_2'];
      component.queuedSuggestion = {
        suggestion_id: 'suggestion_1',
        action_status: 'accept',
        target_id: '1',
        reviewer_message: '',
      };
      component.removedSuggestion = contribution1;

      component.revertSuggestionResolution();

      expect(component.resolvedSuggestionIds).toEqual(['suggestion_2']);
    });

    it(
      'should cancel suggestion in suggestion modal service when clicking ' +
        'on cancel suggestion button',
      function () {
        spyOn(activeModal, 'close');
        component.cancel();
        expect(activeModal.close).toHaveBeenCalledWith([]);
      }
    );

    it('should open the translation editor when the edit button is clicked', function () {
      component.editSuggestion();
      expect(component.startedEditing).toBe(true);
    });

    it('should close the translation editor when the cancel button is clicked', function () {
      component.cancelEdit();
      expect(component.startedEditing).toBe(false);
    });

    it('should expand the content area', () => {
      spyOn(component, 'toggleExpansionState').and.callThrough();
      // The content area is contracted by default.
      expect(component.isContentExpanded).toBe(false);
      // The content area should expand when the users clicks
      // on the 'View More' button.
      component.toggleExpansionState(0);

      expect(component.isContentExpanded).toBe(true);
    });

    it('should contract the content area', () => {
      spyOn(component, 'toggleExpansionState').and.callThrough();
      component.isContentExpanded = true;
      // The content area should contract when the users clicks
      // on the 'View Less' button.
      component.toggleExpansionState(0);

      expect(component.isContentExpanded).toBe(false);
    });

    it('should expand the translation area', () => {
      spyOn(component, 'toggleExpansionState').and.callThrough();
      // The translation area is contracted by default.
      expect(component.isTranslationExpanded).toBe(false);
      // The translation area should expand when the users clicks
      // on the 'View More' button.
      component.toggleExpansionState(1);

      expect(component.isTranslationExpanded).toBe(true);
    });

    it('should contract the translation area', () => {
      spyOn(component, 'toggleExpansionState').and.callThrough();
      component.isTranslationExpanded = true;
      // The translation area should contract when the users clicks
      // on the 'View Less' button.
      component.toggleExpansionState(1);

      expect(component.isTranslationExpanded).toBe(false);
    });

    it('should update translation when the update button is clicked', function () {
      component.ngOnInit();
      let isSubmittingInServiceCall = false;
      spyOn(
        contributionAndReviewService,
        'updateTranslationSuggestionAsync'
      ).and.callFake(
        (
          suggestionId: string,
          translationHtml: string,
          successCallback: () => void,
          errorCallback: (error: Error) => void
        ) => {
          isSubmittingInServiceCall = component.isSubmitting;
          return Promise.resolve(successCallback());
        }
      );

      component.updateSuggestion();

      expect(isSubmittingInServiceCall).toBe(true);
      expect(component.isSubmitting).toBe(false);
      expect(
        contributionAndReviewService.updateTranslationSuggestionAsync
      ).toHaveBeenCalledWith(
        'suggestion_1',
        component.editedContent.html,
        jasmine.any(Function),
        jasmine.any(Function)
      );
    });

    it('should handle error when updating translation suggestion fails', function () {
      component.ngOnInit();
      const error = new Error('Test error');
      spyOn(
        component,
        'showTranslationSuggestionUpdateError'
      ).and.callThrough();
      spyOn(
        contributionAndReviewService,
        'updateTranslationSuggestionAsync'
      ).and.callFake(
        (suggestionId, translationHtml, successCallback, errorCallback) => {
          errorCallback(error);
          return Promise.resolve();
        }
      );

      component.updateSuggestion();

      expect(
        component.showTranslationSuggestionUpdateError
      ).toHaveBeenCalledWith(error);
      expect(component.isSubmitting).toBe(false);
    });

    it('should emit queuedSuggestion Emit when suggestions are accepted', () => {
      component.ngOnInit();
      spyOn(component, 'generateCommitMessage').and.returnValue(
        'Generated Commit Message'
      );
      const queuedSuggestionSpy = spyOn(
        component.queuedSuggestionSummaryEmit,
        'emit'
      );

      component.queuedSuggestion = {
        suggestion_id: 'suggestion_2',
        target_id: '2',
        action_status: 'ACCEPTED',
        reviewer_message: '',
      };

      component.acceptAndReviewNext();
      expect(queuedSuggestionSpy).toHaveBeenCalled();
    });

    it('should emit queuedSuggestion Emit when suggestions are rejected', () => {
      component.ngOnInit();
      spyOn(component, 'generateCommitMessage').and.returnValue(
        'Generated Commit Message'
      );
      const queuedSuggestionSpy = spyOn(
        component.queuedSuggestionSummaryEmit,
        'emit'
      );

      component.queuedSuggestion = {
        suggestion_id: 'suggestion_2',
        target_id: '2',
        action_status: 'REJECTED',
        reviewer_message: '',
      };
      component.lastSuggestionToReview = true;

      component.rejectAndReviewNext('');
      expect(queuedSuggestionSpy).toHaveBeenCalled();
    });

    describe('isHtmlContentEqual', function () {
      it('should return true regardless of &nbsp; differences', function () {
        expect(
          component.isHtmlContentEqual(
            '<p>content</p><p>&nbsp;&nbsp;</p>',
            '<p>content</p><p> </p>'
          )
        ).toBe(true);
      });

      it('should return true regardless of new line differences', function () {
        expect(
          component.isHtmlContentEqual(
            '<p>content</p>\r\n\n<p>content2</p>',
            '<p>content</p><p>content2</p>'
          )
        ).toBe(true);
      });

      it('should return false if html content differ', function () {
        expect(
          component.isHtmlContentEqual(
            '<p>content</p>',
            '<p>content CHANGED</p>'
          )
        ).toBe(false);
      });

      it('should return false if array contents differ', function () {
        expect(
          component.isHtmlContentEqual(
            ['<p>content1</p>', '<p>content2</p>'],
            ['<p>content1</p>', '<p>content2 CHANGED</p>']
          )
        ).toBe(false);
      });

      it('should return true if array contents are equal', function () {
        expect(
          component.isHtmlContentEqual(
            ['<p>content1</p>', '<p>content2</p>'],
            ['<p>content1</p>', '<p>content2</p>']
          )
        ).toBe(true);
      });

      it('should return false if type is different', function () {
        expect(
          component.isHtmlContentEqual(
            ['<p>content1</p>', '<p>content2</p>'],
            '<p>content2</p>'
          )
        ).toBe(false);
      });

      it('should queue skill translation suggestion when accepting', fakeAsync(() => {
        component.ngOnInit();
        component.activeSuggestion.target_type = AppConstants.ENTITY_TYPE.SKILL;
        spyOn(component.queuedSuggestionSummaryEmit, 'emit');

        component.acceptAndReviewNext();
        tick();

        expect(component.queuedSuggestionSummaryEmit.emit).toHaveBeenCalledWith(
          jasmine.objectContaining({
            target_type: AppConstants.ENTITY_TYPE.SKILL,
          })
        );
      }));
    });
  });

  describe('when reviewing suggestions with deleted opportunites when flag CdAllowUndoingTranslationReview is enabled', function () {
    const reviewable = true;
    const subheading = 'topic_1 / story_1 / chapter_1';

    const suggestion1 = {
      suggestion_id: 'suggestion_1',
      target_id: '1',
      suggestion_type: 'translate_content',
      change_cmd: {
        content_id: 'hint_1',
        content_html: ['Translation1', 'Translation2'],
        translation_html: 'Tradução',
        state_name: 'StateName',
        cmd: 'edit_state_property',
        data_format: 'html',
        language_code: 'language_code',
      },
      entity_content_html: ['Translation1', 'Translation2 CHANGED'],
      status: 'rejected',
      author_name: 'author_name',
      language_code: 'language_code',
      last_updated_msecs: 1559074000000,
      target_type: 'exploration',
    };
    const suggestion2 = {
      suggestion_id: 'suggestion_2',
      target_id: '2',
      suggestion_type: 'translate_content',
      change_cmd: {
        content_id: 'hint_1',
        content_html: 'Translation',
        translation_html: 'Tradução',
        state_name: 'StateName',
        cmd: 'edit_state_property',
        data_format: 'html',
        language_code: 'language_code',
      },
      entity_content_html: 'Translation',
      status: 'rejected',
      author_name: 'author_name',
      language_code: 'language_code',
      last_updated_msecs: 1559074000000,
      target_type: 'exploration',
    };

    const contribution1 = {
      suggestion: suggestion1,
      details: {
        topic_name: 'topic_1',
        story_title: 'story_1',
        chapter_title: 'chapter_1',
      },
    };

    const deletedContribution = {
      suggestion: suggestion2,
      details: null,
    };

    const suggestionIdToContribution = {
      suggestion_1: contribution1,
      suggestion_deleted: deletedContribution,
    };

    beforeEach(() => {
      component.initialSuggestionId = 'suggestion_1';
      component.subheading = subheading;
      component.reviewable = reviewable;
      component.suggestionIdToContribution = cloneDeep(
        suggestionIdToContribution
      );
      mockPlatformFeatureService.status.CdAllowUndoingTranslationReview.isEnabled =
        true;
      component.ngOnInit();
    });
  });

  describe('when reviewing suggestion when flag CdAllowUndoingTranslationReview is disabled', function () {
    const reviewable = true;
    const subheading = 'topic_1 / story_1 / chapter_1';
    const suggestion1 = {
      author_name: 'author_name',
      language_code: 'language_code',
      last_updated_msecs: 1559074000000,
      status: 'status',
      suggestion_id: 'suggestion_1',
      target_id: '1',
      target_type: 'exploration',
      suggestion_type: 'translate_content',
      change_cmd: {
        content_id: 'hint_1',
        content_html: '<p>content</p><p>&nbsp;</p>',
        translation_html: 'Tradução',
        state_name: 'StateName',
        cmd: 'edit_state_property',
        data_format: 'html',
        language_code: 'language_code',
      },
      entity_content_html: '<p>content</p><p>&nbsp;</p>',
    };

    const suggestion2 = {
      author_name: 'author_name',
      language_code: 'language_code',
      last_updated_msecs: 1559074000000,
      status: 'status',
      suggestion_id: 'suggestion_2',
      target_id: '2',
      target_type: 'exploration',
      suggestion_type: 'translate_content',
      change_cmd: {
        content_id: 'hint_1',
        content_html: '<p>content</p>',
        translation_html: 'Tradução',
        state_name: 'StateName',
        cmd: 'edit_state_property',
        data_format: 'html',
        language_code: 'language_code',
      },
      entity_content_html: '<p>content CHANGED</p>',
    };

    const contribution1 = {
      suggestion: suggestion1,
      details: {
        topic_name: 'topic_1',
        story_title: 'story_1',
        chapter_title: 'chapter_1',
      },
    };
    const contribution2 = {
      suggestion: suggestion2,
      details: {
        topic_name: 'topic_2',
        story_title: 'story_2',
        chapter_title: 'chapter_2',
      },
    };

    const suggestionIdToContribution = {
      suggestion_1: contribution1,
      suggestion_2: contribution2,
    };

    const editedContent = {
      html: '<p>In Hindi</p>',
    };

    const userInfo = new UserInfo(
      ['USER_ROLE'],
      true,
      false,
      false,
      false,
      true,
      'en',
      'username1',
      'tester@example.com',
      true
    );

    beforeEach(() => {
      component.initialSuggestionId = 'suggestion_1';
      component.subheading = subheading;
      component.reviewable = reviewable;
      component.suggestionIdToContribution = cloneDeep(
        suggestionIdToContribution
      );
      component.editedContent = editedContent;
      mockPlatformFeatureService.status.CdAllowUndoingTranslationReview.isEnabled =
        false;
    });

    it('should call user service at initialization.', function () {
      const userInfoSpy = spyOn(
        userService,
        'getUserInfoAsync'
      ).and.returnValue(Promise.resolve(userInfo));

      const contributionRightsDataSpy = spyOn(
        userService,
        'getUserContributionRightsDataAsync'
      ).and.returnValue(
        Promise.resolve({
          can_submit_translation_for_language_codes: [],
          can_review_translation_for_language_codes: ['ar'],
          can_review_voiceover_for_language_codes: [],
          can_review_questions: false,
          can_suggest_questions: false,
        })
      );
      component.ngOnInit();
      expect(userInfoSpy).toHaveBeenCalled();
      expect(contributionRightsDataSpy).toHaveBeenCalled();
    });

    it('should throw error if username is invalid', fakeAsync(() => {
      const defaultUserInfo = new UserInfo(
        ['GUEST'],
        false,
        false,
        false,
        false,
        false,
        null,
        null,
        null,
        false
      );
      spyOn(userService, 'getUserInfoAsync').and.returnValue(
        Promise.resolve(defaultUserInfo)
      );

      expect(() => {
        component.ngOnInit();
        tick();
      }).toThrowError();
      flush();
    }));

    it('should initialize $scope properties after controller is initialized', function () {
      component.ngOnInit();
      expect(component.subheading).toBe(subheading);
      expect(component.reviewable).toBe(reviewable);
      expect(component.activeSuggestionId).toBe('suggestion_1');
      expect(component.activeSuggestion).toEqual(suggestion1);
      expect(component.reviewMessage).toBe('');
      expect(component.isSubmitting).toBe(false);
    });

    it(
      'should register Contributor Dashboard view suggestion for review ' +
        'event after controller is initialized',
      function () {
        component.ngOnInit();
        expect(
          siteAnalyticsService.registerContributorDashboardViewSuggestionForReview
        ).toHaveBeenCalledWith('Translation');
      }
    );

    it('should notify user on failed suggestion update', function () {
      component.ngOnInit();
      const error = new Error('Error');
      expect(component.errorFound).toBe(false);
      expect(component.errorMessage).toBe('');
      component.isSubmitting = true;

      component.showTranslationSuggestionUpdateError(error);

      expect(component.errorFound).toBe(true);
      expect(component.errorMessage).toBe('Invalid Suggestion: Error');
      expect(component.isSubmitting).toBe(false);
    });

    it('should reset resolvingSuggestion to false when acceptAndReviewNext fails', function () {
      component.ngOnInit();
      spyOn(
        contributionAndReviewService,
        'reviewTranslationSuggestion'
      ).and.callFake(
        (
          targetType,
          targetId,
          suggestionId,
          action,
          reviewMessage,
          commitMessage,
          successCallback,
          errorCallback
        ) => {
          errorCallback('Error');
          return Promise.resolve();
        }
      );
      spyOn(alertsService, 'addWarning');
      component.resolvingSuggestion = true;

      component.acceptAndReviewNext();

      expect(component.resolvingSuggestion).toBe(false);
      expect(alertsService.addWarning).toHaveBeenCalledWith(
        'Invalid Suggestion: Error'
      );
    });

    it('should reset resolvingSuggestion to false when rejectAndReviewNext fails', function () {
      component.ngOnInit();
      component.reviewMessage = 'Review message';
      spyOn(
        contributionAndReviewService,
        'reviewTranslationSuggestion'
      ).and.callFake(
        (
          targetType,
          targetId,
          suggestionId,
          action,
          reviewMessage,
          commitMessage,
          successCallback,
          errorCallback
        ) => {
          errorCallback('Error');
          return Promise.resolve();
        }
      );
      spyOn(alertsService, 'addWarning');
      component.resolvingSuggestion = true;

      component.rejectAndReviewNext(component.reviewMessage);

      expect(component.resolvingSuggestion).toBe(false);
      expect(alertsService.addWarning).toHaveBeenCalledWith(
        'Invalid Suggestion: Error'
      );
    });

    it(
      'should accept suggestion in suggestion modal service when clicking' +
        ' on accept and review next suggestion button',
      function () {
        component.ngOnInit();
        expect(component.activeSuggestionId).toBe('suggestion_1');
        expect(component.activeSuggestion).toEqual(suggestion1);
        expect(component.reviewable).toBe(reviewable);
        expect(component.reviewMessage).toBe('');
        // Suggestion 1's entity_content_html matches its content_html.
        expect(component.hasExplorationContentChanged()).toBe(false);

        spyOn(
          siteAnalyticsService,
          'registerContributorDashboardAcceptSuggestion'
        );
        spyOn(
          contributionAndReviewService,
          'reviewTranslationSuggestion'
        ).and.callFake(
          (
            targetType,
            targetId,
            suggestionId,
            action,
            reviewMessage,
            commitMessage,
            successCallback,
            errorCallback
          ) => {
            return Promise.resolve(successCallback(suggestionId));
          }
        );
        spyOn(activeModal, 'close');
        spyOn(alertsService, 'addSuccessMessage');

        component.reviewMessage = 'Review message example';
        component.translationUpdated = true;
        component.acceptAndReviewNext();

        expect(component.activeSuggestionId).toBe('suggestion_2');
        expect(component.activeSuggestion).toEqual(suggestion2);
        expect(component.reviewable).toBe(reviewable);
        expect(component.reviewMessage).toBe('');
        // Suggestion 2's entity_content_html does not match its
        // content_html.
        expect(component.hasExplorationContentChanged()).toBe(true);
        expect(
          siteAnalyticsService.registerContributorDashboardAcceptSuggestion
        ).toHaveBeenCalledWith('Translation');
        expect(
          contributionAndReviewService.reviewTranslationSuggestion
        ).toHaveBeenCalledWith(
          AppConstants.ENTITY_TYPE.EXPLORATION,
          '1',
          'suggestion_1',
          'accept',
          'Review message example: ' +
            '(Note: This suggestion was submitted with reviewer edits.)',
          'hint section of "StateName" card',
          jasmine.any(Function),
          jasmine.any(Function)
        );
        expect(alertsService.addSuccessMessage).toHaveBeenCalled();

        component.reviewMessage = 'Review message example 2';
        component.translationUpdated = false;
        component.acceptAndReviewNext();

        expect(
          siteAnalyticsService.registerContributorDashboardAcceptSuggestion
        ).toHaveBeenCalledWith('Translation');
        expect(
          contributionAndReviewService.reviewTranslationSuggestion
        ).toHaveBeenCalledWith(
          AppConstants.ENTITY_TYPE.EXPLORATION,
          '2',
          'suggestion_2',
          'accept',
          'Review message example 2',
          'hint section of "StateName" card',
          jasmine.any(Function),
          jasmine.any(Function)
        );
        expect(alertsService.addSuccessMessage).toHaveBeenCalled();
        expect(activeModal.close).toHaveBeenCalledWith([
          'suggestion_1',
          'suggestion_2',
        ]);
      }
    );

    it(
      'should set suggestion review message to auto-generated note when ' +
        'suggestion is accepted with edits and no user-supplied review message',
      function () {
        component.ngOnInit();
        expect(component.activeSuggestionId).toBe('suggestion_1');
        expect(component.activeSuggestion).toEqual(suggestion1);
        expect(component.reviewable).toBe(reviewable);
        expect(component.reviewMessage).toBe('');

        spyOn(
          siteAnalyticsService,
          'registerContributorDashboardAcceptSuggestion'
        );
        spyOn(
          contributionAndReviewService,
          'reviewTranslationSuggestion'
        ).and.callFake(
          (
            targetType,
            targetId,
            suggestionId,
            action,
            reviewMessage,
            commitMessage,
            successCallback,
            errorCallback
          ) => {
            return Promise.resolve(successCallback(suggestionId));
          }
        );
        spyOn(alertsService, 'addSuccessMessage');

        component.translationUpdated = true;
        component.acceptAndReviewNext();

        expect(
          siteAnalyticsService.registerContributorDashboardAcceptSuggestion
        ).toHaveBeenCalledWith('Translation');
        expect(
          contributionAndReviewService.reviewTranslationSuggestion
        ).toHaveBeenCalledWith(
          AppConstants.ENTITY_TYPE.EXPLORATION,
          '1',
          'suggestion_1',
          'accept',
          '(Note: This suggestion was submitted with reviewer edits.)',
          'hint section of "StateName" card',
          jasmine.any(Function),
          jasmine.any(Function)
        );
        expect(alertsService.addSuccessMessage).toHaveBeenCalled();
      }
    );

    it(
      'should reject suggestion in suggestion modal service when clicking ' +
        'on reject and review next suggestion button',
      function () {
        component.ngOnInit();
        expect(component.activeSuggestionId).toBe('suggestion_1');
        expect(component.activeSuggestion).toEqual(suggestion1);
        expect(component.reviewable).toBe(reviewable);
        expect(component.reviewMessage).toBe('');

        spyOn(
          contributionAndReviewService,
          'reviewTranslationSuggestion'
        ).and.callFake(
          (
            targetType,
            targetId,
            suggestionId,
            action,
            reviewMessage,
            commitMessage,
            successCallback,
            errorCallback
          ) => {
            return Promise.resolve(successCallback(suggestionId));
          }
        );
        spyOn(
          siteAnalyticsService,
          'registerContributorDashboardRejectSuggestion'
        );
        spyOn(activeModal, 'close');
        spyOn(alertsService, 'addSuccessMessage');

        component.reviewMessage = 'Review message example';
        component.translationUpdated = true;
        component.rejectAndReviewNext(component.reviewMessage);

        expect(component.activeSuggestionId).toBe('suggestion_2');
        expect(component.activeSuggestion).toEqual(suggestion2);
        expect(component.reviewable).toBe(reviewable);
        expect(component.reviewMessage).toBe('');
        expect(
          siteAnalyticsService.registerContributorDashboardRejectSuggestion
        ).toHaveBeenCalledWith('Translation');
        expect(
          contributionAndReviewService.reviewTranslationSuggestion
        ).toHaveBeenCalledWith(
          AppConstants.ENTITY_TYPE.EXPLORATION,
          '1',
          'suggestion_1',
          'reject',
          'Review message example',
          null,
          jasmine.any(Function),
          jasmine.any(Function)
        );
        expect(alertsService.addSuccessMessage).toHaveBeenCalled();

        component.reviewMessage = 'Review message example 2';
        component.translationUpdated = false;
        component.rejectAndReviewNext(component.reviewMessage);

        expect(
          siteAnalyticsService.registerContributorDashboardRejectSuggestion
        ).toHaveBeenCalledWith('Translation');
        expect(alertsService.addSuccessMessage).toHaveBeenCalled();
        expect(activeModal.close).toHaveBeenCalledWith([
          'suggestion_1',
          'suggestion_2',
        ]);
      }
    );

    it('should review a skill translation suggestion when accepting', fakeAsync(() => {
      component.ngOnInit();
      component.activeSuggestion.target_type = AppConstants.ENTITY_TYPE.SKILL;
      spyOn(
        contributionAndReviewService,
        'reviewTranslationSuggestion'
      ).and.callFake(
        (
          targetType,
          targetId,
          suggestionId,
          action,
          message,
          commitMessage,
          successCallback,
          errorCallback
        ) => {
          successCallback(suggestionId);
          return Promise.resolve();
        }
      );
      spyOn(alertsService, 'addSuccessMessage');

      component.acceptAndReviewNext();
      tick();

      expect(
        contributionAndReviewService.reviewTranslationSuggestion
      ).toHaveBeenCalledWith(
        AppConstants.ENTITY_TYPE.SKILL,
        '1',
        'suggestion_1',
        AppConstants.ACTION_ACCEPT_SUGGESTION,
        '',
        // The caller passes the commit message for every accept, and the
        // service drops it for a skill, which is not applied as a new version.
        component.finalCommitMessage,
        jasmine.any(Function),
        jasmine.any(Function)
      );
      expect(alertsService.addSuccessMessage).toHaveBeenCalledWith(
        'Suggestion accepted.'
      );
    }));

    it('should send a commit message when accepting an exploration translation suggestion', fakeAsync(() => {
      component.ngOnInit();
      component.activeSuggestion.target_type =
        AppConstants.ENTITY_TYPE.EXPLORATION;
      spyOn(
        contributionAndReviewService,
        'reviewTranslationSuggestion'
      ).and.callFake(
        (
          targetType,
          targetId,
          suggestionId,
          action,
          message,
          commitMessage,
          successCallback,
          errorCallback
        ) => {
          successCallback(suggestionId);
          return Promise.resolve();
        }
      );

      component.acceptAndReviewNext();
      tick();

      expect(
        contributionAndReviewService.reviewTranslationSuggestion
      ).toHaveBeenCalledWith(
        AppConstants.ENTITY_TYPE.EXPLORATION,
        '1',
        'suggestion_1',
        AppConstants.ACTION_ACCEPT_SUGGESTION,
        '',
        component.finalCommitMessage,
        jasmine.any(Function),
        jasmine.any(Function)
      );
    }));

    it('should warn when accepting a skill translation suggestion fails', fakeAsync(() => {
      component.ngOnInit();
      component.activeSuggestion.target_type = AppConstants.ENTITY_TYPE.SKILL;
      spyOn(
        contributionAndReviewService,
        'reviewTranslationSuggestion'
      ).and.callFake(
        (
          targetType,
          targetId,
          suggestionId,
          action,
          message,
          commitMessage,
          successCallback,
          errorCallback
        ) => {
          errorCallback(
            ContributorDashboardConstants.SUGGESTION_REVIEW_FAILURE_MESSAGE
          );
          return Promise.resolve();
        }
      );
      spyOn(alertsService, 'clearWarnings');
      spyOn(alertsService, 'addWarning');

      component.acceptAndReviewNext();
      tick();

      expect(component.resolvingSuggestion).toBeFalse();
      expect(alertsService.clearWarnings).toHaveBeenCalled();
      expect(alertsService.addWarning).toHaveBeenCalledWith(
        'Invalid Suggestion: Error updating suggestion'
      );
    }));

    it('should review a skill translation suggestion when rejecting', fakeAsync(() => {
      component.ngOnInit();
      component.activeSuggestion.target_type = AppConstants.ENTITY_TYPE.SKILL;
      spyOn(
        contributionAndReviewService,
        'reviewTranslationSuggestion'
      ).and.callFake(
        (
          targetType,
          targetId,
          suggestionId,
          action,
          message,
          commitMessage,
          successCallback,
          errorCallback
        ) => {
          successCallback(suggestionId);
          return Promise.resolve();
        }
      );
      spyOn(alertsService, 'addSuccessMessage');

      component.rejectAndReviewNext('Review message example');
      tick();

      expect(
        contributionAndReviewService.reviewTranslationSuggestion
      ).toHaveBeenCalledWith(
        AppConstants.ENTITY_TYPE.SKILL,
        '1',
        'suggestion_1',
        AppConstants.ACTION_REJECT_SUGGESTION,
        'Review message example',
        null,
        jasmine.any(Function),
        jasmine.any(Function)
      );
      expect(alertsService.addSuccessMessage).toHaveBeenCalledWith(
        'Suggestion rejected.'
      );
    }));

    it('should warn when rejecting a skill translation suggestion fails', fakeAsync(() => {
      component.ngOnInit();
      component.activeSuggestion.target_type = AppConstants.ENTITY_TYPE.SKILL;
      spyOn(
        contributionAndReviewService,
        'reviewTranslationSuggestion'
      ).and.callFake(
        (
          targetType,
          targetId,
          suggestionId,
          action,
          message,
          commitMessage,
          successCallback,
          errorCallback
        ) => {
          errorCallback(
            ContributorDashboardConstants.SUGGESTION_REVIEW_FAILURE_MESSAGE
          );
          return Promise.resolve();
        }
      );
      spyOn(alertsService, 'clearWarnings');
      spyOn(alertsService, 'addWarning');

      component.rejectAndReviewNext('Review message example');
      tick();

      expect(component.resolvingSuggestion).toBeFalse();
      expect(alertsService.clearWarnings).toHaveBeenCalled();
      expect(alertsService.addWarning).toHaveBeenCalledWith(
        'Invalid Suggestion: Error updating suggestion'
      );
    }));

    it('should return exploration content html for every supported shape', () => {
      component.ngOnInit();

      component.entityContentHtml = ['<p>first</p>', '<p>second</p>'];
      expect(component.entityContentHtmlAsString).toBe('<p>first</p>');

      component.entityContentHtml = [];
      expect(component.entityContentHtmlAsString).toBe('');

      // The active suggestion may carry no exploration content at all, in
      // which case the getter must still return a string.
      component.entityContentHtml = null;
      expect(component.entityContentHtmlAsString).toBe('');
    });

    it(
      'should allow the reviewer to fix the suggestion if the backend pre' +
        ' accept/reject validation failed',
      function () {
        const responseMessage = 'Pre accept validation failed.';

        component.ngOnInit();
        expect(component.activeSuggestionId).toBe('suggestion_1');
        expect(component.activeSuggestion).toEqual(suggestion1);
        expect(component.reviewable).toBe(reviewable);
        expect(component.reviewMessage).toBe('');
        spyOn(
          siteAnalyticsService,
          'registerContributorDashboardAcceptSuggestion'
        );
        spyOn(
          siteAnalyticsService,
          'registerContributorDashboardRejectSuggestion'
        );
        spyOn(
          contributionAndReviewService,
          'reviewTranslationSuggestion'
        ).and.callFake(
          (
            targetType,
            targetId,
            suggestionId,
            action,
            reviewMessage,
            commitMessage,
            successCallback,
            errorCallback
          ) => {
            return Promise.reject(errorCallback(responseMessage));
          }
        );
        spyOn(alertsService, 'addWarning');

        component.reviewMessage = 'Review message example';
        component.acceptAndReviewNext();

        expect(component.activeSuggestionId).toBe('suggestion_1');
        expect(component.activeSuggestion).toEqual(suggestion1);
        expect(component.reviewable).toBe(reviewable);
        expect(component.reviewMessage).toBe('Review message example');
        expect(
          siteAnalyticsService.registerContributorDashboardAcceptSuggestion
        ).toHaveBeenCalledWith('Translation');
        expect(
          contributionAndReviewService.reviewTranslationSuggestion
        ).toHaveBeenCalledWith(
          AppConstants.ENTITY_TYPE.EXPLORATION,
          '1',
          'suggestion_1',
          'accept',
          'Review message example',
          'hint section of "StateName" card',
          jasmine.any(Function),
          jasmine.any(Function)
        );
        expect(alertsService.addWarning).toHaveBeenCalledWith(
          jasmine.stringContaining(responseMessage)
        );

        component.reviewMessage = 'Edited review message example';
        component.rejectAndReviewNext(component.reviewMessage);

        expect(component.activeSuggestionId).toBe('suggestion_1');
        expect(component.activeSuggestion).toEqual(suggestion1);
        expect(component.reviewable).toBe(reviewable);
        expect(component.reviewMessage).toBe('Edited review message example');
        expect(
          siteAnalyticsService.registerContributorDashboardRejectSuggestion
        ).toHaveBeenCalledWith('Translation');
        expect(
          contributionAndReviewService.reviewTranslationSuggestion
        ).toHaveBeenCalledWith(
          AppConstants.ENTITY_TYPE.EXPLORATION,
          '1',
          'suggestion_1',
          'reject',
          'Edited review message example',
          null,
          jasmine.any(Function),
          jasmine.any(Function)
        );
        expect(alertsService.addWarning).toHaveBeenCalledWith(
          jasmine.stringContaining(responseMessage)
        );
      }
    );

    it(
      'should cancel suggestion in suggestion modal service when clicking ' +
        'on cancel suggestion button',
      function () {
        spyOn(activeModal, 'close');
        component.cancel();
        expect(activeModal.close).toHaveBeenCalledWith([]);
      }
    );

    it('should open the translation editor when the edit button is clicked', function () {
      component.editSuggestion();
      expect(component.startedEditing).toBe(true);
    });

    it('should close the translation editor when the cancel button is clicked', function () {
      component.cancelEdit();
      expect(component.startedEditing).toBe(false);
    });

    it('should expand the content area', () => {
      spyOn(component, 'toggleExpansionState').and.callThrough();
      // The content area is contracted by default.
      expect(component.isContentExpanded).toBe(false);
      // The content area should expand when the users clicks
      // on the 'View More' button.
      component.toggleExpansionState(0);

      expect(component.isContentExpanded).toBe(true);
    });

    it('should contract the content area', () => {
      spyOn(component, 'toggleExpansionState').and.callThrough();
      component.isContentExpanded = true;
      // The content area should contract when the users clicks
      // on the 'View Less' button.
      component.toggleExpansionState(0);

      expect(component.isContentExpanded).toBe(false);
    });

    it('should expand the translation area', () => {
      spyOn(component, 'toggleExpansionState').and.callThrough();
      // The translation area is contracted by default.
      expect(component.isTranslationExpanded).toBe(false);
      // The translation area should expand when the users clicks
      // on the 'View More' button.
      component.toggleExpansionState(1);

      expect(component.isTranslationExpanded).toBe(true);
    });

    it('should contract the translation area', () => {
      spyOn(component, 'toggleExpansionState').and.callThrough();
      component.isTranslationExpanded = true;
      // The translation area should contract when the users clicks
      // on the 'View Less' button.
      component.toggleExpansionState(1);

      expect(component.isTranslationExpanded).toBe(false);
    });

    it('should update translation when the update button is clicked', function () {
      component.ngOnInit();
      let isSubmittingInServiceCall = false;
      spyOn(
        contributionAndReviewService,
        'updateTranslationSuggestionAsync'
      ).and.callFake(
        (
          suggestionId: string,
          translationHtml: string,
          successCallback: () => void,
          errorCallback: (error: Error) => void
        ) => {
          isSubmittingInServiceCall = component.isSubmitting;
          return Promise.resolve(successCallback());
        }
      );

      component.updateSuggestion();

      expect(isSubmittingInServiceCall).toBe(true);
      expect(component.isSubmitting).toBe(false);
      expect(
        contributionAndReviewService.updateTranslationSuggestionAsync
      ).toHaveBeenCalledWith(
        'suggestion_1',
        component.editedContent.html,
        jasmine.any(Function),
        jasmine.any(Function)
      );
    });

    it('should handle error when updating translation suggestion fails', function () {
      component.ngOnInit();
      const error = new Error('Test error');
      spyOn(
        component,
        'showTranslationSuggestionUpdateError'
      ).and.callThrough();
      spyOn(
        contributionAndReviewService,
        'updateTranslationSuggestionAsync'
      ).and.callFake(
        (suggestionId, translationHtml, successCallback, errorCallback) => {
          errorCallback(error);
          return Promise.resolve();
        }
      );

      component.updateSuggestion();

      expect(
        component.showTranslationSuggestionUpdateError
      ).toHaveBeenCalledWith(error);
      expect(component.isSubmitting).toBe(false);
    });

    describe('isHtmlContentEqual', function () {
      it('should return true regardless of &nbsp; differences', function () {
        expect(
          component.isHtmlContentEqual(
            '<p>content</p><p>&nbsp;&nbsp;</p>',
            '<p>content</p><p> </p>'
          )
        ).toBe(true);
      });

      it('should return true regardless of new line differences', function () {
        expect(
          component.isHtmlContentEqual(
            '<p>content</p>\r\n\n<p>content2</p>',
            '<p>content</p><p>content2</p>'
          )
        ).toBe(true);
      });

      it('should return false if html content differ', function () {
        expect(
          component.isHtmlContentEqual(
            '<p>content</p>',
            '<p>content CHANGED</p>'
          )
        ).toBe(false);
      });

      it('should return false if array contents differ', function () {
        expect(
          component.isHtmlContentEqual(
            ['<p>content1</p>', '<p>content2</p>'],
            ['<p>content1</p>', '<p>content2 CHANGED</p>']
          )
        ).toBe(false);
      });

      it('should return true if array contents are equal', function () {
        expect(
          component.isHtmlContentEqual(
            ['<p>content1</p>', '<p>content2</p>'],
            ['<p>content1</p>', '<p>content2</p>']
          )
        ).toBe(true);
      });

      it('should return false if type is different', function () {
        expect(
          component.isHtmlContentEqual(
            ['<p>content1</p>', '<p>content2</p>'],
            '<p>content2</p>'
          )
        ).toBe(false);
      });
    });
  });

  describe('when reviewing suggestions with deleted opportunites when flag CdAllowUndoingTranslationReview is disabled', function () {
    const reviewable = true;
    const subheading = 'topic_1 / story_1 / chapter_1';

    const suggestion1 = {
      suggestion_id: 'suggestion_1',
      target_id: '1',
      suggestion_type: 'translate_content',
      change_cmd: {
        content_id: 'hint_1',
        content_html: ['Translation1', 'Translation2'],
        translation_html: 'Tradução',
        state_name: 'StateName',
        cmd: 'edit_state_property',
        data_format: 'html',
        language_code: 'language_code',
      },
      entity_content_html: ['Translation1', 'Translation2 CHANGED'],
      status: 'rejected',
      author_name: 'author_name',
      language_code: 'language_code',
      last_updated_msecs: 1559074000000,
      target_type: 'exploration',
    };
    const suggestion2 = {
      suggestion_id: 'suggestion_2',
      target_id: '2',
      suggestion_type: 'translate_content',
      change_cmd: {
        content_id: 'hint_1',
        content_html: 'Translation',
        translation_html: 'Tradução',
        state_name: 'StateName',
        cmd: 'edit_state_property',
        data_format: 'html',
        language_code: 'language_code',
      },
      entity_content_html: 'Translation',
      status: 'rejected',
      author_name: 'author_name',
      language_code: 'language_code',
      last_updated_msecs: 1559074000000,
      target_type: 'exploration',
    };

    const contribution1 = {
      suggestion: suggestion1,
      details: {
        topic_name: 'topic_1',
        story_title: 'story_1',
        chapter_title: 'chapter_1',
      },
    };

    const deletedContribution = {
      suggestion: suggestion2,
      details: null,
    };

    const suggestionIdToContribution = {
      suggestion_1: contribution1,
      suggestion_deleted: deletedContribution,
    };

    beforeEach(() => {
      component.initialSuggestionId = 'suggestion_1';
      component.subheading = subheading;
      component.reviewable = reviewable;
      component.suggestionIdToContribution = cloneDeep(
        suggestionIdToContribution
      );
      mockPlatformFeatureService.status.CdAllowUndoingTranslationReview.isEnabled =
        false;
      component.ngOnInit();
    });

    it(
      'should reject suggestion in suggestion modal service when clicking ' +
        'on reject and review next suggestion button',
      function () {
        expect(component.activeSuggestionId).toBe('suggestion_1');
        expect(component.activeSuggestion).toEqual(suggestion1);
        expect(component.reviewable).toBe(reviewable);
        expect(component.reviewMessage).toBe('');

        spyOn(
          contributionAndReviewService,
          'reviewTranslationSuggestion'
        ).and.callFake(
          (
            targetType,
            targetId,
            suggestionId,
            action,
            reviewMessage,
            commitMessage,
            successCallback,
            errorCallback
          ) => {
            return Promise.resolve(successCallback(suggestionId));
          }
        );
        spyOn(
          siteAnalyticsService,
          'registerContributorDashboardRejectSuggestion'
        );
        spyOn(activeModal, 'close');
        spyOn(alertsService, 'addSuccessMessage');

        component.reviewMessage = 'Review message example';
        component.rejectAndReviewNext(component.reviewMessage);

        expect(
          siteAnalyticsService.registerContributorDashboardRejectSuggestion
        ).toHaveBeenCalledWith('Translation');
        expect(
          contributionAndReviewService.reviewTranslationSuggestion
        ).toHaveBeenCalledWith(
          AppConstants.ENTITY_TYPE.EXPLORATION,
          '1',
          'suggestion_1',
          'reject',
          'Review message example',
          null,
          jasmine.any(Function),
          jasmine.any(Function)
        );
        expect(alertsService.addSuccessMessage).toHaveBeenCalledWith(
          'Suggestion rejected.'
        );
        expect(activeModal.close).toHaveBeenCalledWith(['suggestion_1']);
      }
    );
  });

  describe('when viewing suggestion', function () {
    const reviewable = false;
    const subheading = 'topic_1 / story_1 / chapter_1';

    const suggestion1 = {
      suggestion_id: 'suggestion_1',
      target_id: '1',
      suggestion_type: 'translate_content',
      change_cmd: {
        content_id: 'hint_1',
        content_html: ['Translation1', 'Translation2'],
        translation_html: 'Tradução',
        state_name: 'StateName',
        cmd: 'edit_state_property',
        data_format: 'html',
        language_code: 'language_code',
      },
      entity_content_html: ['Translation1', 'Translation2 CHANGED'],
      status: 'rejected',
      author_name: 'author_name',
      language_code: 'language_code',
      last_updated_msecs: 1559074000000,
      target_type: 'exploration',
    };
    const suggestion2 = {
      suggestion_id: 'suggestion_2',
      target_id: '2',
      suggestion_type: 'translate_content',
      change_cmd: {
        content_id: 'hint_1',
        content_html: 'Translation',
        translation_html: 'Tradução',
        state_name: 'StateName',
        cmd: 'edit_state_property',
        data_format: 'html',
        language_code: 'language_code',
      },
      entity_content_html: 'Translation',
      author_name: 'author_name',
      language_code: 'language_code',
      last_updated_msecs: 1559074000000,
      status: 'status',
      target_type: 'exploration',
    };
    const obsoleteSuggestion = {
      suggestion_id: 'suggestion_3',
      target_id: '3',
      suggestion_type: 'translate_content',
      change_cmd: {
        content_id: 'hint_1',
        content_html: 'Translation',
        translation_html: 'Tradução',
        state_name: 'StateName',
        cmd: 'edit_state_property',
        data_format: 'html',
        language_code: 'language_code',
      },
      // This suggestion is obsolete.
      entity_content_html: null,
      author_name: 'author_name',
      language_code: 'language_code',
      last_updated_msecs: 1559074000000,
      status: 'status',
      target_type: 'exploration',
    };

    const contribution1 = {
      suggestion: suggestion1,
      details: {
        topic_name: 'topic_1',
        story_title: 'story_1',
        chapter_title: 'chapter_1',
      },
    };
    const contribution2 = {
      suggestion: suggestion2,
      details: {
        topic_name: 'topic_2',
        story_title: 'story_2',
        chapter_title: 'chapter_2',
      },
    };
    const contribution3 = {
      suggestion: obsoleteSuggestion,
      details: {
        topic_name: 'topic_3',
        story_title: 'story_3',
        chapter_title: 'chapter_3',
      },
    };

    const suggestionIdToContribution = {
      suggestion_1: contribution1,
      suggestion_2: contribution2,
      suggestion_3: contribution3,
    };

    beforeEach(() => {
      component.initialSuggestionId = 'suggestion_1';
      component.subheading = subheading;
      component.reviewable = reviewable;
      component.suggestionIdToContribution = cloneDeep(
        suggestionIdToContribution
      );
    });

    it('should initialize $scope properties after controller is initialized', fakeAsync(function () {
      const messages = [
        {
          author_username: '',
          created_on_msecs: 0,
          entity_type: '',
          entity_id: '',
          message_id: 0,
          text: '',
          updated_status: '',
          updated_subject: '',
        },
        {
          author_username: 'Reviewer',
          created_on_msecs: 0,
          entity_type: '',
          entity_id: '',
          message_id: 0,
          text: 'Review Message',
          updated_status: 'fixed',
          updated_subject: null,
        },
      ];

      const fetchMessagesAsyncSpy = spyOn(
        threadDataBackendApiService,
        'fetchMessagesAsync'
      ).and.returnValue(Promise.resolve({messages: messages}));

      component.ngOnInit();
      component.refreshActiveContributionState();
      tick();

      expect(component.activeSuggestionId).toBe('suggestion_1');
      expect(component.activeSuggestion).toEqual(suggestion1);
      expect(component.reviewable).toBe(reviewable);
      expect(component.subheading).toBe('topic_1 / story_1 / chapter_1');
      // Suggestion 1's entity_content_html does not match its
      // content_html.
      expect(component.hasExplorationContentChanged()).toBe(true);
      expect(fetchMessagesAsyncSpy).toHaveBeenCalledWith('suggestion_1');
      expect(component.reviewMessage).toBe('Review Message');
      expect(component.reviewer).toBe('Reviewer');
    }));

    it('should correctly determine whether the panel data is overflowing', fakeAsync(() => {
      // Pre-check.
      // The default values for the overflow states are false.
      expect(component.isContentOverflowing).toBe(false);
      expect(component.isTranslationOverflowing).toBe(false);
      // Setup.
      component.contentPanel.elementRef.nativeElement.offsetHeight = 100;
      component.translationPanel.elementRef.nativeElement.offsetHeight = 200;
      component.contentContainer.nativeElement.offsetHeight = 150;
      component.translationContainer.nativeElement.offsetHeight = 150;
      // Action.
      component.computePanelOverflowState();
      tick(0);
      // Expectations.
      expect(component.isContentOverflowing).toBe(false);
      expect(component.isTranslationOverflowing).toBe(true);
      // Change panel height to simulate changing of the modal data.
      component.contentPanel.elementRef.nativeElement.offsetHeight = 300;
      // Action.
      component.computePanelOverflowState();
      tick(0);
      // Expectations.
      expect(component.isContentOverflowing).toBe(true);
      expect(component.isTranslationOverflowing).toBe(true);
    }));

    it('should determine panel height after view initialization', () => {
      spyOn(component, 'computePanelOverflowState').and.callFake(() => {});

      component.ngAfterViewInit();

      expect(component.computePanelOverflowState).toHaveBeenCalled();
    });

    it('should set Obsolete review message for obsolete suggestions', fakeAsync(function () {
      const fetchMessagesAsyncSpy = spyOn(
        threadDataBackendApiService,
        'fetchMessagesAsync'
      ).and.returnValue(Promise.resolve({messages: []}));
      component.initialSuggestionId = 'suggestion_3';

      component.ngOnInit();
      component.refreshActiveContributionState();
      tick();

      expect(component.activeSuggestionId).toBe('suggestion_3');
      expect(component.activeSuggestion).toEqual(obsoleteSuggestion);
      expect(component.reviewable).toBe(reviewable);
      expect(component.subheading).toBe('topic_3 / story_3 / chapter_3');
      // Suggestion 3's entity_content_html does not match its
      // content_html.
      expect(component.hasExplorationContentChanged()).toBe(true);
      expect(fetchMessagesAsyncSpy).toHaveBeenCalledWith('suggestion_3');
      expect(component.reviewMessage).toBe(
        AppConstants.OBSOLETE_TRANSLATION_SUGGESTION_REVIEW_MSG
      );
    }));

    it('should not set Obsolete review message for a suggestion that is not an exploration', fakeAsync(function () {
      spyOn(threadDataBackendApiService, 'fetchMessagesAsync').and.returnValue(
        Promise.resolve({messages: []})
      );
      // Only exploration suggestions carry entity content and only they are
      // auto-rejected when their content is deleted, so a skill suggestion
      // without content must not be reported as obsolete.
      component.suggestionIdToContribution.suggestion_3.suggestion.target_type =
        AppConstants.ENTITY_TYPE.SKILL;
      component.initialSuggestionId = 'suggestion_3';

      component.ngOnInit();
      component.refreshActiveContributionState();
      tick();

      expect(component.entityContentHtml).toBeNull();
      expect(component.reviewMessage).toBe('');
    }));
  });

  describe('when viewing suggestion', function () {
    const reviewable = false;
    const subheading = 'topic_1 / story_1 / chapter_1';

    const suggestion1 = {
      suggestion_id: 'suggestion_1',
      target_id: '1',
      suggestion_type: 'translate_content',
      change_cmd: {
        content_id: 'hint_1',
        content_html: ['Translation1', 'Translation2'],
        translation_html: 'Tradução',
        state_name: 'StateName',
        cmd: 'edit_state_property',
        data_format: 'html',
        language_code: 'language_code',
      },
      entity_content_html: ['Translation1', 'Translation2 CHANGED'],
      status: 'rejected',
      author_name: 'author_name',
      language_code: 'language_code',
      last_updated_msecs: 1559074000000,
      target_type: 'exploration',
    };
    const suggestion2 = {
      suggestion_id: 'suggestion_2',
      target_id: '2',
      suggestion_type: 'translate_content',
      change_cmd: {
        content_id: 'hint_1',
        content_html: 'Translation',
        translation_html: 'Tradução',
        state_name: 'StateName',
        cmd: 'edit_state_property',
        data_format: 'html',
        language_code: 'language_code',
      },
      entity_content_html: 'Translation',
      author_name: 'author_name',
      language_code: 'language_code',
      last_updated_msecs: 1559074000000,
      status: 'status',
      target_type: 'exploration',
    };
    const obsoleteSuggestion = {
      suggestion_id: 'suggestion_3',
      target_id: '3',
      suggestion_type: 'translate_content',
      change_cmd: {
        content_id: 'hint_1',
        content_html: 'Translation',
        translation_html: 'Tradução',
        state_name: 'StateName',
        cmd: 'edit_state_property',
        data_format: 'html',
        language_code: 'language_code',
      },
      // This suggestion is obsolete.
      entity_content_html: null,
      author_name: 'author_name',
      language_code: 'language_code',
      last_updated_msecs: 1559074000000,
      status: 'status',
      target_type: 'exploration',
    };

    const contribution1 = {
      suggestion: suggestion1,
      details: {
        topic_name: 'topic_1',
        story_title: 'story_1',
        chapter_title: 'chapter_1',
      },
    };
    const contribution2 = {
      suggestion: suggestion2,
      details: {
        topic_name: 'topic_2',
        story_title: 'story_2',
        chapter_title: 'chapter_2',
      },
    };
    const contribution3 = {
      suggestion: obsoleteSuggestion,
      details: {
        topic_name: 'topic_3',
        story_title: 'story_3',
        chapter_title: 'chapter_3',
      },
    };

    const suggestionIdToContribution = {
      suggestion_1: contribution1,
      suggestion_2: contribution2,
      suggestion_3: contribution3,
    };

    beforeEach(() => {
      component.initialSuggestionId = 'suggestion_1';
      component.subheading = subheading;
      component.reviewable = reviewable;
      component.suggestionIdToContribution = cloneDeep(
        suggestionIdToContribution
      );
    });

    it('should initialize $scope properties after controller is initialized', fakeAsync(function () {
      const messages = [
        {
          author_username: '',
          created_on_msecs: 0,
          entity_type: '',
          entity_id: '',
          message_id: 0,
          text: '',
          updated_status: '',
          updated_subject: '',
        },
        {
          author_username: 'Reviewer',
          created_on_msecs: 0,
          entity_type: '',
          entity_id: '',
          message_id: 0,
          text: 'Review Message',
          updated_status: 'fixed',
          updated_subject: null,
        },
      ];

      const fetchMessagesAsyncSpy = spyOn(
        threadDataBackendApiService,
        'fetchMessagesAsync'
      ).and.returnValue(Promise.resolve({messages: messages}));

      component.ngOnInit();
      component.refreshActiveContributionState();
      tick();

      expect(component.activeSuggestionId).toBe('suggestion_1');
      expect(component.activeSuggestion).toEqual(suggestion1);
      expect(component.reviewable).toBe(reviewable);
      expect(component.subheading).toBe('topic_1 / story_1 / chapter_1');
      // Suggestion 1's entity_content_html does not match its
      // content_html.
      expect(component.hasExplorationContentChanged()).toBe(true);
      expect(fetchMessagesAsyncSpy).toHaveBeenCalledWith('suggestion_1');
      expect(component.reviewMessage).toBe('Review Message');
      expect(component.reviewer).toBe('Reviewer');
    }));

    it('should correctly determine whether the panel data is overflowing', fakeAsync(() => {
      // Pre-check.
      // The default values for the overflow states are false.
      expect(component.isContentOverflowing).toBe(false);
      expect(component.isTranslationOverflowing).toBe(false);
      // Setup.
      component.contentPanel.elementRef.nativeElement.offsetHeight = 100;
      component.translationPanel.elementRef.nativeElement.offsetHeight = 200;
      component.contentContainer.nativeElement.offsetHeight = 150;
      component.translationContainer.nativeElement.offsetHeight = 150;
      // Action.
      component.computePanelOverflowState();
      tick(0);
      // Expectations.
      expect(component.isContentOverflowing).toBe(false);
      expect(component.isTranslationOverflowing).toBe(true);
      // Change panel height to simulate changing of the modal data.
      component.contentPanel.elementRef.nativeElement.offsetHeight = 300;
      // Action.
      component.computePanelOverflowState();
      tick(0);
      // Expectations.
      expect(component.isContentOverflowing).toBe(true);
      expect(component.isTranslationOverflowing).toBe(true);
    }));

    it('should determine panel height after view initialization', () => {
      spyOn(component, 'computePanelOverflowState').and.callFake(() => {});

      component.ngAfterViewInit();

      expect(component.computePanelOverflowState).toHaveBeenCalled();
    });

    it('should set Obsolete review message for obsolete suggestions', fakeAsync(function () {
      const fetchMessagesAsyncSpy = spyOn(
        threadDataBackendApiService,
        'fetchMessagesAsync'
      ).and.returnValue(Promise.resolve({messages: []}));
      component.initialSuggestionId = 'suggestion_3';

      component.ngOnInit();
      component.refreshActiveContributionState();
      tick();

      expect(component.activeSuggestionId).toBe('suggestion_3');
      expect(component.activeSuggestion).toEqual(obsoleteSuggestion);
      expect(component.reviewable).toBe(reviewable);
      expect(component.subheading).toBe('topic_3 / story_3 / chapter_3');
      // Suggestion 3's entity_content_html does not match its
      // content_html.
      expect(component.hasExplorationContentChanged()).toBe(true);
      expect(fetchMessagesAsyncSpy).toHaveBeenCalledWith('suggestion_3');
      expect(component.reviewMessage).toBe(
        AppConstants.OBSOLETE_TRANSLATION_SUGGESTION_REVIEW_MSG
      );
    }));
  });

  describe('when navigating through suggestions', function () {
    const reviewable = false;
    const subheading = 'topic_1 / story_1 / chapter_1';

    const suggestion1 = {
      suggestion_id: 'suggestion_1',
      target_id: '1',
      suggestion_type: 'translate_content',
      change_cmd: {
        content_id: 'hint_1',
        content_html: ['Translation1', 'Translation2'],
        translation_html: 'Tradução',
        state_name: 'StateName',
        cmd: 'edit_state_property',
        data_format: 'html',
        language_code: 'language_code',
      },
      entity_content_html: ['Translation1', 'Translation2 CHANGED'],
      status: 'rejected',
      author_name: 'author_name',
      language_code: 'language_code',
      last_updated_msecs: 1559074000000,
      target_type: 'exploration',
    };
    const suggestion2 = {
      suggestion_id: 'suggestion_2',
      target_id: '2',
      suggestion_type: 'translate_content',
      change_cmd: {
        content_id: 'hint_1',
        content_html: 'Translation',
        translation_html: 'Tradução',
        state_name: 'StateName',
        cmd: 'edit_state_property',
        data_format: 'html',
        language_code: 'language_code',
      },
      entity_content_html: 'Translation',
      author_name: 'author_name',
      language_code: 'language_code',
      last_updated_msecs: 1559074000000,
      status: 'status',
      target_type: 'exploration',
    };

    const contribution1 = {
      suggestion: suggestion1,
      details: {
        topic_name: 'topic_1',
        story_title: 'story_1',
        chapter_title: 'chapter_1',
      },
    };
    const contribution2 = {
      suggestion: suggestion2,
      details: {
        topic_name: 'topic_2',
        story_title: 'story_2',
        chapter_title: 'chapter_2',
      },
    };

    const suggestionIdToContribution = {
      suggestion_1: contribution1,
      suggestion_2: contribution2,
    };

    const suggestionIdToContributionOne = {
      suggestion_1: contribution1,
    };

    beforeEach(() => {
      component.initialSuggestionId = 'suggestion_1';
      component.subheading = subheading;
      component.reviewable = reviewable;
    });

    it('should correctly set variables if there is only one item', () => {
      component.suggestionIdToContribution = cloneDeep(
        suggestionIdToContributionOne
      );
      component.ngOnInit();

      expect(component.isFirstItem).toBe(true);
      expect(component.isLastItem).toBe(true);
      expect(component.remainingContributionIds.length).toEqual(0);
      expect(component.skippedContributionIds.length).toEqual(0);
    });

    it('should correctly set variables if there are multiple items', () => {
      component.suggestionIdToContribution = cloneDeep(
        suggestionIdToContribution
      );
      component.ngOnInit();

      expect(component.isFirstItem).toBe(true);
      expect(component.isLastItem).toBe(false);
      expect(component.remainingContributionIds.length).toEqual(1);
      expect(component.skippedContributionIds.length).toEqual(0);
    });

    it('should successfully navigate between items', () => {
      component.suggestionIdToContribution = cloneDeep(
        suggestionIdToContribution
      );
      component.ngOnInit();
      spyOn(component, 'refreshActiveContributionState').and.callThrough();

      expect(component.isFirstItem).toBe(true);
      expect(component.isLastItem).toBe(false);
      expect(component.remainingContributionIds).toEqual(['suggestion_2']);
      expect(component.skippedContributionIds.length).toEqual(0);
      expect(component.activeSuggestionId).toEqual('suggestion_1');

      component.goToPreviousItem();
      // As we are on the first item, goToPreviousItem shouldn't navigate.
      expect(component.isFirstItem).toBe(true);
      expect(component.isLastItem).toBe(false);
      expect(component.remainingContributionIds).toEqual(['suggestion_2']);
      expect(component.skippedContributionIds.length).toEqual(0);
      expect(component.activeSuggestionId).toEqual('suggestion_1');

      component.goToNextItem();

      expect(component.isFirstItem).toBe(false);
      expect(component.isLastItem).toBe(true);
      expect(component.remainingContributionIds.length).toEqual(0);
      expect(component.skippedContributionIds).toEqual(['suggestion_1']);
      expect(component.activeSuggestionId).toEqual('suggestion_2');
      expect(component.refreshActiveContributionState).toHaveBeenCalled();

      component.goToNextItem();
      // As we are on the last item, goToNextItem shoudn't navigate.
      expect(component.isFirstItem).toBe(false);
      expect(component.isLastItem).toBe(true);
      expect(component.remainingContributionIds.length).toEqual(0);
      expect(component.skippedContributionIds).toEqual(['suggestion_1']);
      expect(component.activeSuggestionId).toEqual('suggestion_2');

      component.goToPreviousItem();

      expect(component.isFirstItem).toBe(true);
      expect(component.isLastItem).toBe(false);
      expect(component.remainingContributionIds).toEqual(['suggestion_2']);
      expect(component.skippedContributionIds.length).toEqual(0);
      expect(component.activeSuggestionId).toEqual('suggestion_1');
      expect(component.refreshActiveContributionState).toHaveBeenCalled();
    });

    it(
      'should close the modal if the opportunity is' +
        ' deleted when navigating forward',
      () => {
        component.suggestionIdToContribution = cloneDeep(
          suggestionIdToContribution
        );
        component.ngOnInit();
        spyOn(activeModal, 'close');
        component.allContributions.suggestion_2.details = null;

        component.goToNextItem();

        expect(activeModal.close).toHaveBeenCalledWith([]);
      }
    );

    it(
      'should close the modal if the opportunity is' +
        ' deleted when navigating backward',
      () => {
        component.suggestionIdToContribution = cloneDeep(
          suggestionIdToContribution
        );
        component.ngOnInit();
        spyOn(activeModal, 'close');

        component.goToNextItem();

        expect(component.activeSuggestionId).toEqual('suggestion_2');
        // Delete the opportunity of the previous item.
        component.allContributions.suggestion_1.details = null;

        component.goToPreviousItem();

        expect(activeModal.close).toHaveBeenCalledWith([]);
      }
    );
  });

  describe('when set the schema constant', function () {
    it('should reset isSubmitting to false when refreshActiveContributionState is called', () => {
      component.isSubmitting = true;
      component.refreshActiveContributionState();
      expect(component.isSubmitting).toBe(false);
    });

    const reviewable = true;
    const subheading = 'topic_1 / story_1 / chapter_1';
    const suggestion1 = {
      suggestion_id: 'suggestion_1',
      target_id: '1',
      suggestion_type: 'translate_content',
      change_cmd: {
        content_id: 'hint_1',
        content_html: '<p>content</p><p>&nbsp;</p>',
        translation_html: 'Tradução',
        state_name: 'StateName',
        cmd: 'edit_state_property',
        data_format: 'html',
        language_code: 'language_code',
      },
      entity_content_html: '<p>content</p><p>&nbsp;</p>',
      status: 'rejected',
      author_name: 'author_name',
      language_code: 'language_code',
      last_updated_msecs: 1559074000000,
      target_type: 'exploration',
    };
    const suggestion2 = {
      suggestion_id: 'suggestion_2',
      target_id: '2',
      suggestion_type: 'translate_content',
      change_cmd: {
        content_id: 'hint_1',
        content_html: '<p>content</p>',
        translation_html: 'Tradução',
        state_name: 'StateName',
        cmd: 'edit_state_property',
        data_format: 'html',
        language_code: 'language_code',
      },
      entity_content_html: '<p>content CHANGED</p>',
      status: 'rejected',
      author_name: 'author_name',
      language_code: 'language_code',
      last_updated_msecs: 1559074000000,
      target_type: 'exploration',
    };

    const contribution1 = {
      suggestion: suggestion1,
      details: {
        topic_name: 'topic_1',
        story_title: 'story_1',
        chapter_title: 'chapter_1',
      },
    };
    const contribution2 = {
      suggestion: suggestion2,
      details: {
        topic_name: 'topic_2',
        story_title: 'story_2',
        chapter_title: 'chapter_2',
      },
    };

    const suggestionIdToContribution = {
      suggestion_1: contribution1,
      suggestion_2: contribution2,
    };

    const editedContent = {
      html: '<p>In Hindi</p>',
    };

    beforeEach(fakeAsync(() => {
      component.initialSuggestionId = 'suggestion_2';
      component.subheading = subheading;
      component.reviewable = reviewable;
      component.suggestionIdToContribution = cloneDeep(
        suggestionIdToContribution
      );
      component.editedContent = editedContent;
      component.ngOnInit();
      tick();
    }));

    it('should get html schema', () => {
      expect(component.getHtmlSchema()).toEqual({
        type: 'html',
        ui_config: {
          rte_component_config_id: 'CURATED_LESSON_COMPONENTS',
        },
      });
    });

    it('should allow worked examples when reviewing a skill translation', () => {
      component.allContributions[
        component.activeSuggestionId
      ].suggestion.target_type = AppConstants.ENTITY_TYPE.SKILL;

      component.refreshActiveContributionState();

      expect(component.getHtmlSchema()).toEqual({
        type: 'html',
        ui_config: {
          rte_component_config_id: 'SKILL_AND_STUDY_GUIDE_EDITOR_COMPONENTS',
        },
      });
    });

    it('should get unicode schema', () => {
      expect(component.getUnicodeSchema()).toEqual({
        type: 'unicode',
      });
    });

    it('should get set of strings schema', () => {
      expect(component.getSetOfStringsSchema()).toEqual({
        type: 'list',
        items: {
          type: 'unicode',
        },
      });
    });

    it('should invoke change detection when html is updated', () => {
      component.editedContent.html = 'old';
      spyOn(changeDetectorRef, 'detectChanges').and.callThrough();
      component.updateHtml('new');
      expect(component.editedContent.html).toEqual('new');
    });

    it('should not invoke change detection when html is not updated', () => {
      component.editedContent.html = 'old';
      spyOn(changeDetectorRef, 'detectChanges').and.callThrough();
      component.updateHtml('old');
      expect(component.editedContent.html).toEqual('old');
      expect(changeDetectorRef.detectChanges).toHaveBeenCalledTimes(0);
    });

    it('should check if the change cmd is deprecated', () => {
      const deprecatedCmd = 'add_translation';
      const validCmd = 'add_written_translation';

      component.activeSuggestion.change_cmd.cmd = validCmd;
      expect(component.isDeprecatedTranslationSuggestionCommand()).toBe(false);

      component.activeSuggestion.change_cmd.cmd = deprecatedCmd;
      expect(component.isDeprecatedTranslationSuggestionCommand()).toBe(true);
    });

    it('should check if translation contains HTML tags', () => {
      const translationWithTags = '<p>translation with tags</p>';
      const translationWithoutTags = 'translation without tags';

      component.translationHtml = translationWithTags;
      expect(component.doesTranslationContainTags()).toBe(true);

      component.translationHtml = translationWithoutTags;
      expect(component.doesTranslationContainTags()).toBe(false);
    });

    it('should tell the reviewer whether the translation was auto-generated', () => {
      const changeCmd = component.activeSuggestion.change_cmd;

      changeCmd.was_auto_generated = undefined;
      expect(component.getAutoGenerationNote()).toBe('');

      changeCmd.was_auto_generated = null;
      expect(component.getAutoGenerationNote()).toBe('');

      changeCmd.was_auto_generated = true;
      changeCmd.was_edited = false;
      expect(component.getAutoGenerationNote()).toBe(
        '(Auto-generated, not edited)'
      );

      changeCmd.was_edited = true;
      expect(component.getAutoGenerationNote()).toBe(
        '(Auto-generated, edited by translator)'
      );
    });
  });

  it('should extract html related to images', () => {
    const content =
      '<oppia-noninteractive-image src="image1.jpg">' +
      'something</oppia-noninteractive-image>' +
      '<another-tag value="a"></another-tag>' +
      '<oppia-noninteractive-image src="image2.jpg"></oppia-noninteractive-image>';
    const expectedHtmlString =
      '<oppia-noninteractive-image src="image1.jpg">' +
      'something</oppia-noninteractive-image>' +
      '<oppia-noninteractive-image src="image2.jpg"></oppia-noninteractive-image>';

    const result = component.getImageInfoForSuggestion(content);

    expect(result).toEqual(expectedHtmlString);
  });

  describe('Translation Suggestion Review Modal - Component Validation', () => {
    const htmlWithComponents = `
    <p>Content with components</p>
    <oppia-noninteractive-image
      alt-with-value="&amp;quot;Image description&amp;quot;"
      caption-with-value="&amp;quot;Image caption&amp;quot;"
      filepath-with-value="&amp;quot;img_20241109_030945_oc195e5356_height_350_width_450.svg&amp;quot;">
    </oppia-noninteractive-image>
    <oppia-noninteractive-math 
      math_content-with-value="{\u0026amp;quot;raw_latex\u0026amp;quot;:\u0026amp;quot;\\\\frac{x}{y}\u0026amp;quot;,\u0026amp;quot;svg_filename\u0026amp;quot;:\u0026amp;quot;mathImg_20250126_225215_x5vy0sjj6v_height_3d205_width_1d784_vertical_1d306.svg\u0026amp;quot;}">
    </oppia-noninteractive-math>
    <oppia-noninteractive-skillreview 
      skill_id-with-value="&amp;quot;wfLsQD3CTfrI&amp;quot;" 
      text-with-value="&amp;quot;concept card&amp;quot;">
    </oppia-noninteractive-skillreview>
  `;
    const htmlWithoutComponents = '<p>Content without components</p>';
    const htmlWithMultipleComponents = `
  <p>Content with multiple components</p>
  <oppia-noninteractive-image
    alt-with-value="&amp;quot;Image 1&amp;quot;"
    caption-with-value="&amp;quot;Image 1 caption&amp;quot;"
    filepath-with-value="&amp;quot;img1.svg&amp;quot;">
  </oppia-noninteractive-image>
  <oppia-noninteractive-image
    alt-with-value="&amp;quot;Image 2&amp;quot;"
    caption-with-value="&amp;quot;Image 2 caption&amp;quot;"
    filepath-with-value="&amp;quot;img2.svg&amp;quot;">
  </oppia-noninteractive-image>
  <oppia-noninteractive-math 
    math_content-with-value="{\u0026amp;quot;raw_latex\u0026amp;quot;:\u0026amp;quot;\\\\frac{x}{y}\u0026amp;quot;}">
  </oppia-noninteractive-math>
  <oppia-noninteractive-math 
    math_content-with-value="{\u0026amp;quot;raw_latex\u0026amp;quot;:\u0026amp;quot;\\\\frac{a}{b}\u0026amp;quot;}">
  </oppia-noninteractive-math>
  <oppia-noninteractive-skillreview 
    skill_id-with-value="&amp;quot;skill1&amp;quot;"
    text-with-value="&amp;quot;concept card 1&amp;quot;">
  </oppia-noninteractive-skillreview>
  <oppia-noninteractive-skillreview 
    skill_id-with-value="&amp;quot;skill2&amp;quot;"
    text-with-value="&amp;quot;concept card 2&amp;quot;">
  </oppia-noninteractive-skillreview>
`;

    beforeEach(() => {
      component.initialSuggestionId = 'suggestion_1';
      component.suggestionIdToContribution = {
        suggestion_1: {
          suggestion: {
            author_name: 'author_name',
            language_code: 'language_code',
            last_updated_msecs: 1559074000000,
            status: 'status',
            suggestion_id: 'suggestion_1',
            target_id: '1',
            target_type: 'exploration',
            suggestion_type: 'translate_content',
            change_cmd: {
              content_id: 'hint_1',
              content_html: htmlWithComponents,
              translation_html: htmlWithComponents,
              state_name: 'StateName',
              cmd: 'edit_state_property',
              data_format: 'html',
              language_code: 'language_code',
            },
            entity_content_html: '<p>content</p>',
          },
          details: {
            topic_name: 'topic_1',
            story_title: 'story_1',
            chapter_title: 'chapter_1',
          },
        },
        suggestion_2: {
          suggestion: {
            author_name: 'author_name',
            language_code: 'language_code',
            last_updated_msecs: 1559074000000,
            status: 'status',
            suggestion_id: 'suggestion_2',
            target_id: '2',
            target_type: 'exploration',
            suggestion_type: 'translate_content',
            change_cmd: {
              content_id: 'hint_2',
              content_html: htmlWithoutComponents,
              translation_html: htmlWithoutComponents,
              state_name: 'StateName',
              cmd: 'edit_state_property',
              data_format: 'html',
              language_code: 'language_code',
            },
            entity_content_html: '<p>content</p>',
          },
          details: {
            topic_name: 'topic_2',
            story_title: 'story_2',
            chapter_title: 'chapter_2',
          },
        },
        suggestion_3: {
          suggestion: {
            author_name: 'author_name',
            language_code: 'language_code',
            last_updated_msecs: 1559074000000,
            status: 'status',
            suggestion_id: 'suggestion_3',
            target_id: '3',
            target_type: 'exploration',
            suggestion_type: 'translate_content',
            change_cmd: {
              content_id: 'hint_3',
              content_html: htmlWithMultipleComponents,
              translation_html: htmlWithMultipleComponents,
              state_name: 'StateName',
              cmd: 'edit_state_property',
              data_format: 'html',
              language_code: 'language_code',
            },
            entity_content_html: '<p>content</p>',
          },
          details: {
            topic_name: 'topic_3',
            story_title: 'story_3',
            chapter_title: 'chapter_3',
          },
        },
      };
    });

    it('should initialize validation state correctly from original content', () => {
      expect(component.initialSuggestionId).toBeDefined();
      expect(component.suggestionIdToContribution).toBeDefined();
      expect(component.suggestionIdToContribution.suggestion_1).toBeDefined();
      expect(
        component.suggestionIdToContribution.suggestion_1.suggestion
      ).toBeDefined();
      expect(
        component.suggestionIdToContribution.suggestion_1.suggestion.change_cmd
      ).toBeDefined();
      expect(
        component.suggestionIdToContribution.suggestion_1.suggestion.change_cmd
          .content_html
      ).toBe(htmlWithComponents);

      expect(component.incompleteTranslationErrorIsShown).toBe(false);

      component.ngOnInit();

      expect(component.incompleteTranslationErrorIsShown).toBe(false);

      expect(component.translationHtml).toBe(htmlWithComponents);
    });

    it('should detect component mismatch when removing components', () => {
      expect(component.initialSuggestionId).toBeDefined();
      expect(component.suggestionIdToContribution).toBeDefined();
      expect(
        component.suggestionIdToContribution.suggestion_1.suggestion.change_cmd
          .content_html
      ).toBe(htmlWithComponents);
      expect(component.incompleteTranslationErrorIsShown).toBe(false);

      component.ngOnInit();

      component.editedContent = {html: htmlWithoutComponents};
      expect(component.editedContent).toBeDefined();
      expect(component.editedContent.html).toBe(htmlWithoutComponents);

      expect(component.areComponentsMismatched()).toBe(true);
      expect(component.incompleteTranslationErrorIsShown).toBe(true);
    });

    it('should detect component mismatch when adding components', () => {
      expect(component.initialSuggestionId).toBeDefined();
      expect(component.suggestionIdToContribution).toBeDefined();

      component.initialSuggestionId = 'suggestion_2';
      expect(
        component.suggestionIdToContribution.suggestion_2.suggestion.change_cmd
          .content_html
      ).toBe(htmlWithoutComponents);
      expect(component.incompleteTranslationErrorIsShown).toBe(false);

      component.ngOnInit();
      expect(component.incompleteTranslationErrorIsShown).toBe(false);

      component.editedContent = {html: htmlWithComponents};
      expect(component.editedContent).toBeDefined();
      expect(component.editedContent.html).toBe(htmlWithComponents);

      expect(component.areComponentsMismatched()).toBe(true);
      expect(component.incompleteTranslationErrorIsShown).toBe(true);
    });

    it('should detect no mismatch when components match', () => {
      expect(component.initialSuggestionId).toBeDefined();
      expect(component.suggestionIdToContribution).toBeDefined();
      expect(
        component.suggestionIdToContribution.suggestion_1.suggestion.change_cmd
          .content_html
      ).toBe(htmlWithComponents);
      expect(component.incompleteTranslationErrorIsShown).toBe(false);

      component.ngOnInit();
      expect(component.incompleteTranslationErrorIsShown).toBe(false);

      component.editedContent = {html: htmlWithComponents};
      expect(component.editedContent).toBeDefined();
      expect(component.editedContent.html).toBe(htmlWithComponents);

      expect(component.areComponentsMismatched()).toBe(false);
      expect(component.incompleteTranslationErrorIsShown).toBe(false);
    });

    it('should handle multiple components correctly', () => {
      expect(component.initialSuggestionId).toBeDefined();
      expect(component.suggestionIdToContribution).toBeDefined();

      component.initialSuggestionId = 'suggestion_3';
      expect(
        component.suggestionIdToContribution.suggestion_3.suggestion.change_cmd
          .content_html
      ).toBe(htmlWithMultipleComponents);
      expect(component.incompleteTranslationErrorIsShown).toBe(false);

      component.ngOnInit();
      expect(component.incompleteTranslationErrorIsShown).toBe(false);

      component.editedContent = {html: htmlWithMultipleComponents};
      expect(component.editedContent).toBeDefined();
      expect(component.editedContent.html).toBe(htmlWithMultipleComponents);

      expect(component.areComponentsMismatched()).toBe(false);
      expect(component.incompleteTranslationErrorIsShown).toBe(false);
    });

    it('should disable update button when components mismatch', () => {
      expect(component.initialSuggestionId).toBeDefined();
      expect(component.suggestionIdToContribution).toBeDefined();
      expect(
        component.suggestionIdToContribution.suggestion_1.suggestion.change_cmd
          .content_html
      ).toBe(htmlWithComponents);
      expect(component.incompleteTranslationErrorIsShown).toBe(false);
      expect(component.startedEditing).toBe(false);

      component.ngOnInit();
      expect(component.incompleteTranslationErrorIsShown).toBe(false);

      component.startedEditing = true;
      expect(component.startedEditing).toBe(true);

      component.editedContent = {html: htmlWithoutComponents};
      expect(component.editedContent).toBeDefined();
      expect(component.editedContent.html).toBe(htmlWithoutComponents);

      expect(component.updateIsDisabled).toBe(true);
      expect(component.incompleteTranslationErrorIsShown).toBe(true);
    });

    it('should handle successful update when components match', () => {
      expect(component.initialSuggestionId).toBeDefined();
      expect(component.suggestionIdToContribution).toBeDefined();
      expect(
        component.suggestionIdToContribution.suggestion_1.suggestion.change_cmd
          .content_html
      ).toBe(htmlWithComponents);
      expect(component.incompleteTranslationErrorIsShown).toBe(false);
      expect(component.errorFound).toBe(false);

      const updateSpy = spyOn(
        contributionAndReviewService,
        'updateTranslationSuggestionAsync'
      );
      expect(updateSpy).not.toHaveBeenCalled();

      component.ngOnInit();
      expect(component.incompleteTranslationErrorIsShown).toBe(false);

      component.editedContent = {html: htmlWithComponents};
      expect(component.editedContent).toBeDefined();
      expect(component.editedContent.html).toBe(htmlWithComponents);

      component.updateSuggestion();
      expect(component.errorFound).toBe(false);
      expect(updateSpy).toHaveBeenCalledWith(
        component.initialSuggestionId,
        htmlWithComponents,
        jasmine.any(Function),
        jasmine.any(Function)
      );
    });

    it('should show error message when attempting update with mismatched components', () => {
      expect(component.initialSuggestionId).toBeDefined();
      expect(component.suggestionIdToContribution).toBeDefined();
      expect(
        component.suggestionIdToContribution.suggestion_1.suggestion.change_cmd
          .content_html
      ).toBe(htmlWithComponents);

      component.translationHtml = htmlWithComponents;
      component.ngOnInit();

      component.editedContent = {html: htmlWithoutComponents};
      component.updateSuggestion();

      expect(component.errorMessage).toBe(
        'Please ensure all components (images, math formulas, concept cards, videos) in your translation match the original content.'
      );
      expect(component.errorFound).toBe(true);
    });

    it('should clear error when no component mismatch', () => {
      component.errorMessage = 'Some error';
      component.errorFound = true;
      component.incompleteTranslationErrorIsShown = false;

      component.activeSuggestion = {
        author_name: 'author_name',
        change_cmd: {
          cmd: 'edit_state_property',
          content_html: htmlWithComponents,
          content_id: 'content_1',
          data_format: 'html',
          language_code: 'en',
          state_name: 'Introduction',
          translation_html: htmlWithComponents,
        },
        entity_content_html: '<p>content</p>',
        language_code: 'en',
        last_updated_msecs: 1559074000000,
        status: 'review',
        suggestion_id: 'suggestion_1',
        suggestion_type: 'translate_content',
        target_id: '1',
        target_type: 'exploration',
      };

      component.editedContent = {html: htmlWithComponents};

      component.ngOnChanges({
        editedContent: {
          currentValue: {html: htmlWithComponents},
          previousValue: undefined,
          firstChange: true,
          isFirstChange: () => true,
        },
      });

      expect(component.errorMessage).toBe('');
      expect(component.errorFound).toBe(false);
    });

    it('should keep error when component mismatch exists', () => {
      component.errorMessage = 'Some error';
      component.errorFound = true;
      component.incompleteTranslationErrorIsShown = true;

      component.activeSuggestion = {
        author_name: 'author_name',
        change_cmd: {
          cmd: 'edit_state_property',
          content_html: htmlWithComponents,
          content_id: 'content_1',
          data_format: 'html',
          language_code: 'en',
          state_name: 'Introduction',
          translation_html: htmlWithComponents,
        },
        entity_content_html: '<p>content</p>',
        language_code: 'en',
        last_updated_msecs: 1559074000000,
        status: 'review',
        suggestion_id: 'suggestion_1',
        suggestion_type: 'translate_content',
        target_id: '1',
        target_type: 'exploration',
      };

      component.editedContent = {html: htmlWithoutComponents};

      component.ngOnChanges({
        editedContent: {
          currentValue: {html: htmlWithoutComponents},
          previousValue: undefined,
          firstChange: true,
          isFirstChange: () => true,
        },
      });

      expect(component.errorMessage).toBe('Some error');
      expect(component.errorFound).toBe(true);
    });

    it('should not process when editedContent is null', () => {
      component.errorMessage = 'Some error';
      component.errorFound = true;
      component.editedContent = {html: ''};

      component.activeSuggestion = {
        author_name: 'author_name',
        change_cmd: {
          cmd: 'edit_state_property',
          content_html: htmlWithComponents,
          content_id: 'content_1',
          data_format: 'html',
          language_code: 'en',
          state_name: 'Introduction',
          translation_html: htmlWithComponents,
        },
        entity_content_html: '<p>content</p>',
        language_code: 'en',
        last_updated_msecs: 1559074000000,
        status: 'review',
        suggestion_id: 'suggestion_1',
        suggestion_type: 'translate_content',
        target_id: '1',
        target_type: 'exploration',
      };

      component.ngOnChanges({
        editedContent: {
          currentValue: null,
          previousValue: {html: htmlWithComponents},
          firstChange: false,
          isFirstChange: () => false,
        },
      });

      expect(component.errorMessage).toBe('Some error');
      expect(component.errorFound).toBe(true);
    });

    it('should not update when an image is replaced with a math formula', () => {
      expect(component.initialSuggestionId).toBeDefined();
      expect(component.suggestionIdToContribution).toBeDefined();

      component.translationHtml = `
        <p>Content with components</p>
        <oppia-noninteractive-image
          alt-with-value="&amp;quot;Image description&amp;quot;"
          caption-with-value="&amp;quot;Image caption&amp;quot;"
          filepath-with-value="&amp;quot;img_20241109_030945_oc195e5356_height_350_width_450.svg&amp;quot;">
        </oppia-noninteractive-image>
      `;
      component.ngOnInit();
      const updatedHtml = `
        <p>Content with components</p>
        <oppia-noninteractive-math
          math_content-with-value="{\u0026amp;quot;raw_latex\u0026amp;quot;:\u0026amp;quot;\\\\frac{x}{y}\u0026amp;quot;,\u0026amp;quot;svg_filename\u0026amp;quot;:\u0026amp;quot;mathImg_20250126_225215_x5vy0sjj6v_height_3d205_width_1d784_vertical_1d306.svg\u0026amp;quot;}">
        </oppia-noninteractive-math>
      `;
      component.editedContent = {
        html: updatedHtml,
      };

      component.updateSuggestion();

      expect(component.errorMessage).toBe(
        'Please ensure all components (images, math formulas, concept cards, videos) in your translation match the original content.'
      );
      expect(component.errorFound).toBe(true);
    });
  });
});
