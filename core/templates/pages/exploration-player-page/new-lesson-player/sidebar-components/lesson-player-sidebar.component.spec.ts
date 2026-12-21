// Copyright 2024 The Oppia Authors. All Rights Reserved.
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//      [http://www.apache.org/licenses/LICENSE-2.0](http://www.apache.org/licenses/LICENSE-2.0)
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS-IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

/**
 * @fileoverview Unit tests for new lesson player sidebar component.
 */

import {HttpClientTestingModule} from '@angular/common/http/testing';
import {
  ComponentFixture,
  TestBed,
  fakeAsync,
  tick,
  waitForAsync,
} from '@angular/core/testing';
import {LessonPlayerSidebarComponent} from './lesson-player-sidebar.component';
import {NO_ERRORS_SCHEMA, Pipe, PipeTransform, Type} from '@angular/core';
import {MobileMenuService} from '../../services/mobile-menu.service';
import {I18nLanguageCodeService} from '../../../../services/i18n-language-code.service';
import {
  createDomainResponseFromRawBackendResponse,
  ReadOnlyExplorationBackendApiService,
} from '../../../../domain/exploration/read-only-exploration-backend-api.service';
import {LoggerService} from '../../../../services/contextual/logger.service';
import {UrlInterpolationService} from '../../../../domain/utilities/url-interpolation.service';
import {UrlService} from '../../../../services/contextual/url.service';
import {BehaviorSubject} from 'rxjs';
import {MockTranslatePipe} from '../../../../tests/unit-test-utils';
import {TranslateService} from '@ngx-translate/core';
import {MockTranslateService} from '../../../../components/forms/schema-based-editors/integration-tests/schema-based-editors.integration.spec';
import {PlatformFeatureService} from 'services/platform-feature.service';
import {PageContextService} from '../../../../services/page-context.service';
import {NgbModal} from '@ng-bootstrap/ng-bootstrap';
import {
  MatBottomSheet,
  MatBottomSheetConfig,
  MatBottomSheetRef,
} from '@angular/material/bottom-sheet';
import {WindowDimensionsService} from '../../../../services/contextual/window-dimensions.service';
import {ShareLessonModalComponent} from './share-lesson-modal.component';
import {NewFlagExplorationModalComponent} from './flag-lesson-modal.component';
import {LessonFeedbackModalComponent} from './lesson-feedback-modal.component';
import {ConversationFlowService} from '../../services/conversation-flow.service';
import {FeedbackModalComponent} from '../../../../base-components/feedback-modal.component';

// These tests exercise the component overload rather than the template overload.
interface ComponentBottomSheet {
  open: (
    component: Type<object>,
    config?: MatBottomSheetConfig
  ) => MatBottomSheetRef<object>;
}

@Pipe({name: 'truncateAndCapitalize'})
class MockTruncateAndCapitalizePipe implements PipeTransform {
  transform(value: string, params: Object | undefined): string {
    return value;
  }
}

class MockPlatformFeatureService {
  status = {
    WebFeedbackModalEnabled: {
      isEnabled: false,
    },
  };
}

describe('LessonPlayerSidebarComponent', () => {
  let component: LessonPlayerSidebarComponent;
  let fixture: ComponentFixture<LessonPlayerSidebarComponent>;
  let mockMobileMenuService: Partial<MobileMenuService>;
  let pageContextService: PageContextService;
  let platformFeatureService: MockPlatformFeatureService;
  let i18nLanguageCodeService: I18nLanguageCodeService;
  let readOnlyExplorationBackendApiService: ReadOnlyExplorationBackendApiService;
  let urlService: UrlService;
  let mockNgbModal: jasmine.SpyObj<NgbModal>;
  let mockBottomSheet: jasmine.SpyObj<ComponentBottomSheet>;
  let conversationFlowService: ConversationFlowService;
  let mockWindowDimensionsService: jasmine.SpyObj<WindowDimensionsService>;
  let visibilitySubject: BehaviorSubject<boolean>;

  beforeEach(waitForAsync(() => {
    visibilitySubject = new BehaviorSubject<boolean>(false);
    mockMobileMenuService = {
      getMenuVisibility: () => visibilitySubject.asObservable(),
      toggleMenuVisibility: jasmine.createSpy('toggleMenuVisibility'),
      toggleSidebar: jasmine.createSpy('toggleSidebar'),
      getSidebarIsExpanded: jasmine
        .createSpy('getSidebarIsExpanded')
        .and.returnValue(true),
    };

    const ngbModalSpy = jasmine.createSpyObj('NgbModal', ['open']);
    const bottomSheetSpy = jasmine.createSpyObj<ComponentBottomSheet>(
      'MatBottomSheet',
      ['open']
    ) as jasmine.SpyObj<ComponentBottomSheet>;
    mockBottomSheet = bottomSheetSpy;
    const windowDimensionsServiceSpy = jasmine.createSpyObj(
      'WindowDimensionsService',
      ['getWidth']
    );

    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      declarations: [
        LessonPlayerSidebarComponent,
        MockTruncateAndCapitalizePipe,
        MockTranslatePipe,
      ],
      providers: [
        ReadOnlyExplorationBackendApiService,
        PageContextService,
        I18nLanguageCodeService,
        ConversationFlowService,
        UrlService,
        {
          provide: MobileMenuService,
          useValue: mockMobileMenuService,
        },
        {
          provide: PlatformFeatureService,
          useClass: MockPlatformFeatureService,
        },
        {
          provide: TranslateService,
          useClass: MockTranslateService,
        },
        {
          provide: NgbModal,
          useValue: ngbModalSpy,
        },
        {
          provide: MatBottomSheet,
          useValue: bottomSheetSpy,
        },
        {
          provide: WindowDimensionsService,
          useValue: windowDimensionsServiceSpy,
        },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(LessonPlayerSidebarComponent);
    component = fixture.componentInstance;
    pageContextService = TestBed.inject(PageContextService);
    platformFeatureService = TestBed.inject(PlatformFeatureService);
    conversationFlowService = TestBed.inject(ConversationFlowService);
    readOnlyExplorationBackendApiService = TestBed.inject(
      ReadOnlyExplorationBackendApiService
    );
    urlService = TestBed.inject(UrlService);
    i18nLanguageCodeService = TestBed.inject(I18nLanguageCodeService);
    mockNgbModal = TestBed.inject(NgbModal) as jasmine.SpyObj<NgbModal>;
    mockWindowDimensionsService = TestBed.inject(
      WindowDimensionsService
    ) as jasmine.SpyObj<WindowDimensionsService>;
  });

  afterEach(() => {
    window.sessionStorage.clear();
  });

  it('should initialize when component loads into view', fakeAsync(() => {
    let explorationId = 'expId';
    let explorationTitle = 'Exploration Title';
    let explorationObjective = 'Exploration Objective';

    spyOn(pageContextService, 'getExplorationId').and.returnValue(
      explorationId
    );
    const response = createDomainResponseFromRawBackendResponse(
      {
        can_edit: true,
        exploration: {
          init_state_name: 'Introduction',
          param_changes: [],
          param_specs: {},
          states: {},
          title: explorationTitle,
          language_code: 'en',
          objective: explorationObjective,
          next_content_id_index: 0,
        },
        exploration_metadata: {
          title: explorationTitle,
          category: 'Algebra',
          objective: explorationObjective,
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
        exploration_id: explorationId,
        is_logged_in: true,
        session_id: 'session_id',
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
        displayable_language_codes: ['en'],
      },
      TestBed.inject(LoggerService),
      TestBed.inject(UrlInterpolationService)
    );

    spyOn(
      readOnlyExplorationBackendApiService,
      'fetchExplorationAsync'
    ).and.returnValue(Promise.resolve(response));
    spyOn(urlService, 'getExplorationVersionFromUrl').and.returnValue(1);
    spyOn(urlService, 'getPidFromUrl').and.returnValue('');
    spyOn(i18nLanguageCodeService, 'getExplorationTranslationKey');

    component.ngOnInit();
    tick();

    expect(urlService.getExplorationVersionFromUrl).toHaveBeenCalled();
    expect(urlService.getPidFromUrl).toHaveBeenCalled();
    expect(pageContextService.getExplorationId).toHaveBeenCalled();
    expect(
      readOnlyExplorationBackendApiService.fetchExplorationAsync
    ).toHaveBeenCalled();
    expect(
      i18nLanguageCodeService.getExplorationTranslationKey
    ).toHaveBeenCalled();
    expect(component.expDescription).toBe(explorationObjective);
    expect(component.explorationTitle).toBe(explorationTitle);
  }));

  it('should toggle sidebar and update sidebarIsExpanded', () => {
    expect(component.sidebarIsExpanded).toBe(false);
    component.toggleSidebar();

    expect(mockMobileMenuService.toggleSidebar).toHaveBeenCalled();
    expect(mockMobileMenuService.getSidebarIsExpanded).toHaveBeenCalled();

    expect(component.sidebarIsExpanded).toBe(true);
  });

  it('should toggle menu visibility', () => {
    component.toggleMenuVisibility();

    expect(mockMobileMenuService.toggleMenuVisibility).toHaveBeenCalled();
  });

  it('should handle mobile menu visibility changes', () => {
    component.ngOnInit();
    expect(component.mobileMenuVisible).toBe(false);

    visibilitySubject.next(true);
    expect(component.mobileMenuVisible).toBe(true);

    visibilitySubject.next(false);
    expect(component.mobileMenuVisible).toBe(false);
  });

  it('should check if hacky exp desc translation is displayed', () => {
    spyOn(
      i18nLanguageCodeService,
      'isHackyTranslationAvailable'
    ).and.returnValue(true);
    spyOn(i18nLanguageCodeService, 'isCurrentLanguageEnglish').and.returnValue(
      false
    );

    let hackyExpDescTranslationIsDisplayed =
      component.isHackyExpDescTranslationDisplayed();
    expect(hackyExpDescTranslationIsDisplayed).toBe(true);

    (
      i18nLanguageCodeService.isCurrentLanguageEnglish as jasmine.Spy
    ).and.returnValue(true);
    hackyExpDescTranslationIsDisplayed =
      component.isHackyExpDescTranslationDisplayed();
    expect(hackyExpDescTranslationIsDisplayed).toBe(false);

    (
      i18nLanguageCodeService.isHackyTranslationAvailable as jasmine.Spy
    ).and.returnValue(false);
    (
      i18nLanguageCodeService.isCurrentLanguageEnglish as jasmine.Spy
    ).and.returnValue(false);
    hackyExpDescTranslationIsDisplayed =
      component.isHackyExpDescTranslationDisplayed();
    expect(hackyExpDescTranslationIsDisplayed).toBe(false);
  });

  it('should check WebfeedbackModal feature flag is enabled', () => {
    platformFeatureService.status.WebFeedbackModalEnabled.isEnabled = true;
    expect(component.isWebFeedbackModalFeatureFlagEnabled()).toBe(true);

    platformFeatureService.status.WebFeedbackModalEnabled.isEnabled = false;
    expect(component.isWebFeedbackModalFeatureFlagEnabled()).toBe(false);
  });

  it('should open report an issue modal', () => {
    const mockModalRef = jasmine.createSpyObj('NgbModalRef', ['close']);
    mockModalRef.componentInstance = {};
    mockNgbModal.open.and.returnValue(mockModalRef);

    component.showReportAnIssueModal();

    expect(mockNgbModal.open).toHaveBeenCalledWith(FeedbackModalComponent, {
      backdrop: 'static',
    });
  });

  it('should open send a lesson feedback modal', () => {
    const mockModalRef = jasmine.createSpyObj('NgbModalRef', ['close']);
    mockModalRef.componentInstance = {};
    mockNgbModal.open.and.returnValue(mockModalRef);

    component.showSendLessonFeedbackModal();
    expect(mockNgbModal.open).toHaveBeenCalledWith(FeedbackModalComponent, {
      backdrop: 'static',
    });
  });

  it('should show share lesson modal on mobile', () => {
    mockWindowDimensionsService.getWidth.and.returnValue(400);
    const mockBottomSheetRef = jasmine.createSpyObj('MatBottomSheetRef', [
      'afterDismissed',
    ]);
    mockBottomSheet.open.and.returnValue(mockBottomSheetRef);
    component.explorationTitle = 'Test Title';

    const result = component.showShareLessonModal();

    expect(mockBottomSheet.open).toHaveBeenCalledWith(
      ShareLessonModalComponent,
      {
        data: {
          explorationTitle: 'Test Title',
        },
      }
    );
    expect(result).toBe(mockBottomSheetRef);
  });

  it('should show share lesson modal on desktop', () => {
    mockWindowDimensionsService.getWidth.and.returnValue(800);
    const mockModalRef = jasmine.createSpyObj('NgbModalRef', [
      'componentInstance',
    ]);
    mockModalRef.componentInstance = {};
    mockNgbModal.open.and.returnValue(mockModalRef);
    component.explorationTitle = 'Test Title';

    const result = component.showShareLessonModal();

    expect(mockNgbModal.open).toHaveBeenCalledWith(ShareLessonModalComponent, {
      backdrop: 'static',
    });
    expect(mockModalRef.componentInstance.explorationTitle).toBe('Test Title');
    expect(result).toBe(mockModalRef);
  });

  it('should show flag exploration modal on mobile', () => {
    mockWindowDimensionsService.getWidth.and.returnValue(400);
    const mockBottomSheetRef = jasmine.createSpyObj('MatBottomSheetRef', [
      'afterDismissed',
    ]);
    mockBottomSheet.open.and.returnValue(mockBottomSheetRef);

    const result = component.showFlagExplorationModal();

    expect(mockBottomSheet.open).toHaveBeenCalledWith(
      NewFlagExplorationModalComponent
    );
    expect(result).toBe(mockBottomSheetRef);
  });

  it('should show flag exploration modal on desktop', () => {
    mockWindowDimensionsService.getWidth.and.returnValue(800);
    const mockModalRef = jasmine.createSpyObj('NgbModalRef', ['result']);
    mockNgbModal.open.and.returnValue(mockModalRef);

    const result = component.showFlagExplorationModal();

    expect(mockNgbModal.open).toHaveBeenCalledWith(
      NewFlagExplorationModalComponent,
      {
        backdrop: 'static',
      }
    );
    expect(result).toBe(mockModalRef);
  });

  it('should show feedback modal on mobile', () => {
    mockWindowDimensionsService.getWidth.and.returnValue(400);
    const mockBottomSheetRef = jasmine.createSpyObj('MatBottomSheetRef', [
      'afterDismissed',
    ]);
    mockBottomSheet.open.and.returnValue(mockBottomSheetRef);

    const result = component.showFeedbackModal();

    expect(mockBottomSheet.open).toHaveBeenCalledWith(
      LessonFeedbackModalComponent
    );
    expect(result).toBe(mockBottomSheetRef);
  });

  it('should show feedback modal on desktop', () => {
    mockWindowDimensionsService.getWidth.and.returnValue(800);
    const mockModalRef = jasmine.createSpyObj('NgbModalRef', ['result']);
    mockNgbModal.open.and.returnValue(mockModalRef);

    const result = component.showFeedbackModal();

    expect(mockNgbModal.open).toHaveBeenCalledWith(
      LessonFeedbackModalComponent,
      {
        backdrop: 'static',
      }
    );
    expect(result).toBe(mockModalRef);
  });

  it('should correctly identify mobile screen size', () => {
    mockWindowDimensionsService.getWidth.and.returnValue(400);
    expect(component.isMobileScreenSize()).toBe(true);

    mockWindowDimensionsService.getWidth.and.returnValue(800);
    expect(component.isMobileScreenSize()).toBe(false);

    mockWindowDimensionsService.getWidth.and.returnValue(480);
    expect(component.isMobileScreenSize()).toBe(false);

    mockWindowDimensionsService.getWidth.and.returnValue(479);
    expect(component.isMobileScreenSize()).toBe(true);
  });

  it('should get is user logged in', () => {
    spyOn(conversationFlowService, 'getIsLoggedIn').and.returnValue(true);
    expect(component.isUserLoggedIn()).toBe(true);
  });

  it('should reopen the lesson feedback modal when the session storage flag is present', () => {
    spyOn(window.sessionStorage, 'getItem').and.returnValue('true');
    const removeItemSpy = spyOn(window.sessionStorage, 'removeItem');
    const showModalSpy = spyOn(component, 'showSendLessonFeedbackModal');

    component.ngOnInit();

    expect(window.sessionStorage.getItem).toHaveBeenCalledWith(
      'reopenLessonFeedbackModal'
    );
    expect(showModalSpy).toHaveBeenCalled();
    expect(removeItemSpy).toHaveBeenCalledWith('reopenLessonFeedbackModal');
  });

  it('should not reopen the lesson feedback modal when the session storage flag is absent', () => {
    spyOn(window.sessionStorage, 'getItem').and.returnValue(null);
    const removeItemSpy = spyOn(window.sessionStorage, 'removeItem');
    const showModalSpy = spyOn(component, 'showSendLessonFeedbackModal');

    component.ngOnInit();

    expect(showModalSpy).not.toHaveBeenCalled();
    expect(removeItemSpy).not.toHaveBeenCalled();
  });
});
