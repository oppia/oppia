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

import {HttpClientTestingModule} from '@angular/common/http/testing';
import {NO_ERRORS_SCHEMA, EventEmitter} from '@angular/core';
import {
  ComponentFixture,
  fakeAsync,
  TestBed,
  tick,
  waitForAsync,
} from '@angular/core/testing';
import {TranslateService} from '@ngx-translate/core';

import {
  FetchExplorationBackendResponse,
  ReadOnlyExplorationBackendApiService,
} from '../../../domain/exploration/read-only-exploration-backend-api.service';
import {Exploration} from '../../../domain/exploration/exploration.model';
import {ExplorationMetadata} from '../../../domain/exploration/exploration-metadata.model';
import {States} from '../../../domain/exploration/states.model';
import {ParamSpecs} from '../../../domain/exploration/param-specs.model';
import {LoggerService} from '../../../services/contextual/logger.service';
import {UrlInterpolationService} from '../../../domain/utilities/url-interpolation.service';
import {PageContextService} from '../../../services/page-context.service';
import {MetaTagCustomizationService} from '../../../services/contextual/meta-tag-customization.service';
import {MockTranslatePipe} from '../../../tests/unit-test-utils';
import {KeyboardShortcutService} from '../../../services/keyboard-shortcut.service';
import {PageTitleService} from '../../../services/page-title.service';
import {ExplorationPermissions} from '../../../domain/exploration/exploration-permissions.model';
import {ExplorationPermissionsBackendApiService} from '../../../domain/exploration/exploration-permissions-backend-api.service';
import {EntityVoiceoversService} from '../../../services/entity-voiceovers.services';
import {ExplorationPlayerPageComponent} from './exploration-player-page.component';
import {MatBottomSheet} from '@angular/material/bottom-sheet';
import {NgbModal} from '@ng-bootstrap/ng-bootstrap';
import {WindowDimensionsService} from '../../../services/contextual/window-dimensions.service';
import {FeedbackModalComponent} from '../../../base-components/feedback-modal.component';
import {FeedbackModalType} from '../../../domain/feedback/feedback.model';
/**
 * @fileoverview Unit tests for exploration player page component.
 */

class MockTranslateService {
  onLangChange: EventEmitter<string> = new EventEmitter();
  instant(key: string, interpolateParams?: Object): string {
    return key;
  }
}

class MockMatBottomSheet {
  open = jasmine.createSpy('open').and.returnValue({});
}

class MockNgbModal {
  open = jasmine.createSpy('open').and.returnValue({
    componentInstance: {} as {feedbackModalType?: FeedbackModalType},
  });
}

describe('Exploration Player Page', () => {
  let fixture: ComponentFixture<ExplorationPlayerPageComponent>;
  let componentInstance: ExplorationPlayerPageComponent;
  let pageContextService: PageContextService;
  let keyboardShortcutService: KeyboardShortcutService;
  let metaTagCustomizationService: MetaTagCustomizationService;
  let pageTitleService: PageTitleService;
  let readOnlyExplorationBackendApiService: ReadOnlyExplorationBackendApiService;
  let translateService: TranslateService;
  let explorationPermissionsBackendApiService: ExplorationPermissionsBackendApiService;
  let entityVoiceoversService: EntityVoiceoversService;
  let bottomSheet: MockMatBottomSheet;
  let ngbModal: MockNgbModal;
  let windowDimensionsService: WindowDimensionsService;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      declarations: [ExplorationPlayerPageComponent, MockTranslatePipe],
      providers: [
        {
          provide: TranslateService,
          useClass: MockTranslateService,
        },
        {
          provide: MatBottomSheet,
          useClass: MockMatBottomSheet,
        },
        {
          provide: NgbModal,
          useClass: MockNgbModal,
        },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(ExplorationPlayerPageComponent);
    componentInstance = fixture.componentInstance;
    pageContextService = TestBed.inject(PageContextService);
    keyboardShortcutService = TestBed.inject(KeyboardShortcutService);
    metaTagCustomizationService = TestBed.inject(MetaTagCustomizationService);
    pageTitleService = TestBed.inject(PageTitleService);
    readOnlyExplorationBackendApiService = TestBed.inject(
      ReadOnlyExplorationBackendApiService
    );
    translateService = TestBed.inject(TranslateService);
    explorationPermissionsBackendApiService = TestBed.inject(
      ExplorationPermissionsBackendApiService
    );
    entityVoiceoversService = TestBed.inject(EntityVoiceoversService);
    bottomSheet = TestBed.inject(
      MatBottomSheet
    ) as unknown as MockMatBottomSheet;
    ngbModal = TestBed.inject(NgbModal) as unknown as MockNgbModal;
    windowDimensionsService = TestBed.inject(WindowDimensionsService);
  }));

  afterEach(() => {
    window.sessionStorage.clear();
  });

  it('should create', () => {
    expect(componentInstance).toBeDefined();
  });

  it('should initialize component', fakeAsync(() => {
    const expId = 'exp_id';
    const response: FetchExplorationBackendResponse = {
      can_edit: true,
      exploration: new Exploration(
        'Introduction',
        [],
        ParamSpecs.createFromBackendDict({}),
        States.createFromBackendDict({}),
        'Test',
        1,
        'en',
        TestBed.inject(LoggerService),
        TestBed.inject(UrlInterpolationService)
      ),
      exploration_metadata: ExplorationMetadata.createFromBackendDict({
        title: 'Test',
        category: 'Algebra',
        objective: 'test objective',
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
      }),
      exploration_id: 'exp_id',
      is_logged_in: true,
      session_id: 'session_id',
      version: 1,
      preferred_audio_language_code: 'en',
      preferred_language_codes: [],
      auto_tts_enabled: false,
      record_playthrough_probability: 1,
      draft_change_list_id: 0,
      has_viewed_lesson_info_modal_once: false,
      furthest_reached_checkpoint_exp_version: 0,
      furthest_reached_checkpoint_state_name: '',
      most_recently_reached_checkpoint_state_name: '',
      most_recently_reached_checkpoint_exp_version: 0,
      displayable_language_codes: [],
    };
    const explorationPermissionResponse = {
      canPublish: true,
    };

    spyOn(pageContextService, 'getExplorationId').and.returnValue(expId);
    spyOn(
      readOnlyExplorationBackendApiService,
      'fetchExplorationAsync'
    ).and.returnValue(Promise.resolve(response));
    spyOn(componentInstance, 'setPageTitle');
    spyOn(componentInstance, 'subscribeToOnLangChange');
    spyOn(metaTagCustomizationService, 'addOrReplaceMetaTags');
    spyOn(keyboardShortcutService, 'bindExplorationPlayerShortcuts');
    spyOn(
      explorationPermissionsBackendApiService,
      'getPermissionsAsync'
    ).and.returnValue(
      Promise.resolve(explorationPermissionResponse as ExplorationPermissions)
    );
    spyOn(entityVoiceoversService, 'fetchEntityVoiceovers').and.returnValue(
      Promise.resolve()
    );

    componentInstance.ngOnInit();
    tick();

    expect(pageContextService.getExplorationId).toHaveBeenCalled();
    expect(
      readOnlyExplorationBackendApiService.fetchExplorationAsync
    ).toHaveBeenCalledWith(expId, null);
    expect(componentInstance.setPageTitle).toHaveBeenCalled();
    expect(componentInstance.subscribeToOnLangChange).toHaveBeenCalled();
    expect(
      explorationPermissionsBackendApiService.getPermissionsAsync
    ).toHaveBeenCalled();
    expect(
      metaTagCustomizationService.addOrReplaceMetaTags
    ).toHaveBeenCalledWith([
      {
        propertyType: 'itemprop',
        propertyValue: 'name',
        content: response.exploration.title,
      },
      {
        propertyType: 'itemprop',
        propertyValue: 'description',
        content: response.exploration_metadata.getObjective(),
      },
      {
        propertyType: 'property',
        propertyValue: 'og:title',
        content: response.exploration.title,
      },
      {
        propertyType: 'property',
        propertyValue: 'og:description',
        content: response.exploration_metadata.getObjective(),
      },
    ]);
    expect(
      keyboardShortcutService.bindExplorationPlayerShortcuts
    ).toHaveBeenCalled();
    expect(componentInstance.explorationIsUnpublished).toBe(true);
  }));

  it(
    'should obtain translated page title whenever the selected' +
      'language changes',
    () => {
      componentInstance.subscribeToOnLangChange();
      spyOn(componentInstance, 'setPageTitle');
      translateService.onLangChange.emit();

      expect(componentInstance.directiveSubscriptions.closed).toBe(false);
      expect(componentInstance.setPageTitle).toHaveBeenCalled();
    }
  );

  it('should set new page title', () => {
    spyOn(translateService, 'instant').and.callThrough();
    spyOn(pageTitleService, 'setDocumentTitle');
    componentInstance.explorationTitle = 'dummy_name';
    componentInstance.setPageTitle();

    expect(translateService.instant).toHaveBeenCalledWith(
      'I18N_EXPLORATION_PLAYER_PAGE_TITLE',
      {
        explorationTitle: 'dummy_name',
      }
    );
    expect(pageTitleService.setDocumentTitle).toHaveBeenCalledWith(
      'I18N_EXPLORATION_PLAYER_PAGE_TITLE'
    );
  });

  it('should unsubscribe on component destruction', () => {
    componentInstance.subscribeToOnLangChange();
    expect(componentInstance.directiveSubscriptions.closed).toBe(false);
    componentInstance.ngOnDestroy();

    expect(componentInstance.directiveSubscriptions.closed).toBe(true);
  });

  it('should reopen the lesson feedback modal when the session storage flag is present', () => {
    spyOn(window.sessionStorage, 'getItem').and.returnValue('true');
    const removeItemSpy = spyOn(window.sessionStorage, 'removeItem');
    const showModalSpy = spyOn(
      componentInstance,
      'showSendLessonFeedbackModal'
    );

    componentInstance.ngOnInit();

    expect(window.sessionStorage.getItem).toHaveBeenCalledWith(
      'reopenLessonFeedbackModal'
    );
    expect(showModalSpy).toHaveBeenCalled();
    expect(removeItemSpy).toHaveBeenCalledWith('reopenLessonFeedbackModal');
  });

  it('should not reopen the lesson feedback modal when the session storage flag is absent', () => {
    spyOn(window.sessionStorage, 'getItem').and.returnValue(null);
    const removeItemSpy = spyOn(window.sessionStorage, 'removeItem');
    const showModalSpy = spyOn(
      componentInstance,
      'showSendLessonFeedbackModal'
    );

    componentInstance.ngOnInit();

    expect(showModalSpy).not.toHaveBeenCalled();
    expect(removeItemSpy).not.toHaveBeenCalled();
  });

  it('should open the lesson feedback bottom sheet on mobile screens', () => {
    spyOn(windowDimensionsService, 'getWidth').and.returnValue(768);

    componentInstance.showSendLessonFeedbackModal();

    expect(bottomSheet.open).toHaveBeenCalledWith(FeedbackModalComponent, {
      data: {feedbackModalType: FeedbackModalType.LESSON_FEEDBACK},
    });
    expect(ngbModal.open).not.toHaveBeenCalled();
  });

  it('should open the lesson feedback modal on desktop screens', () => {
    spyOn(windowDimensionsService, 'getWidth').and.returnValue(1024);

    componentInstance.showSendLessonFeedbackModal();

    expect(ngbModal.open).toHaveBeenCalledWith(FeedbackModalComponent, {
      backdrop: 'static',
    });
    expect(
      ngbModal.open.calls.mostRecent().returnValue.componentInstance
        .feedbackModalType
    ).toBe(FeedbackModalType.LESSON_FEEDBACK);
    expect(bottomSheet.open).not.toHaveBeenCalled();
  });

  it('should detect whether the screen is mobile sized', () => {
    const getWidthSpy = spyOn(windowDimensionsService, 'getWidth');

    getWidthSpy.and.returnValue(768);
    expect(componentInstance.isMobileScreenSize()).toBe(true);

    getWidthSpy.and.returnValue(769);
    expect(componentInstance.isMobileScreenSize()).toBe(false);
  });
});
