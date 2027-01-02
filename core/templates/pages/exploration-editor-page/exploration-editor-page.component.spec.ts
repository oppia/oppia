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
 * @fileoverview Unit tests for exploration editor page component.
 */

// @ts-nocheck

import {EventEmitter, NO_ERRORS_SCHEMA} from '@angular/core';
import {
  TestBed,
  fakeAsync,
  flushMicrotasks,
  discardPeriodicTasks,
  tick,
  flush,
  ComponentFixture,
} from '@angular/core/testing';
import {NgbModal, NgbModalRef} from '@ng-bootstrap/ng-bootstrap';
import {StateEditorService} from 'components/state-editor/state-editor-properties-services/state-editor.service';
import {UrlInterpolationService} from 'domain/utilities/url-interpolation.service';
import {StateEditorRefreshService} from 'pages/exploration-editor-page/services/state-editor-refresh.service';
import {UserExplorationPermissionsService} from 'pages/exploration-editor-page/services/user-exploration-permissions.service';
import {AlertsService} from 'services/alerts.service';
import {InternetConnectivityService} from 'services/internet-connectivity.service';
import {PageContextService} from 'services/page-context.service';
import {EditabilityService} from 'services/editability.service';
import {
  ExplorationFeatures,
  ExplorationFeaturesBackendApiService,
} from 'services/exploration-features-backend-api.service';
import {ExplorationFeaturesService} from 'services/exploration-features.service';
import {LoaderService} from 'services/loader.service';
import {PageTitleService} from 'services/page-title.service';
import {SiteAnalyticsService} from 'services/site-analytics.service';
import {StateTopAnswersStatsBackendApiService} from 'services/state-top-answers-stats-backend-api.service';
import {FocusManagerService} from 'services/stateful/focus-manager.service';
import {LostChangesModalComponent} from './modal-templates/lost-changes-modal.component';
import {AutosaveInfoModalsService} from './services/autosave-info-modals.service';
import {ChangeListService} from './services/change-list.service';
import {ExplorationDataService} from './services/exploration-data.service';
import {UserInfo} from 'domain/user/user-info.model';
import {WelcomeModalComponent} from './modal-templates/welcome-modal.component';
import {HelpModalComponent} from './modal-templates/help-modal.component';
import {FeedbackPromptModalComponent} from './modal-templates/feedback-prompt-modal.component';
import {ExplorationImprovementsService} from 'services/exploration-improvements.service';
import {UserService} from 'services/user.service';
import {ExplorationEditorPageComponent} from './exploration-editor-page.component';
import {ThreadDataBackendApiService} from './feedback-tab/services/thread-data-backend-api.service';
import {ExplorationPropertyService} from './services/exploration-property.service';
import {ExplorationRightsService} from './services/exploration-rights.service';
import {ExplorationSaveService} from './services/exploration-save.service';
import {ExplorationStatesService} from './services/exploration-states.service';
import {ExplorationTitleService} from './services/exploration-title.service';
import {ExplorationWarningsService} from './services/exploration-warnings.service';
import {GraphDataService} from './services/graph-data.service';
import {RouterService} from './services/router.service';
import {StateTutorialFirstTimeService} from './services/state-tutorial-first-time.service';
import {HttpClientTestingModule} from '@angular/common/http/testing';
import {ExplorationPermissions} from 'domain/exploration/exploration-permissions.model';
import {WindowRef} from 'services/contextual/window-ref.service';
import {ExplorationPermissionsBackendApiService} from 'domain/exploration/exploration-permissions-backend-api.service';
import {EntityTranslationsService} from 'services/entity-translations.services';
import {EntityTranslation} from 'domain/translation/entity-translation.model';
import {EntityBulkTranslationsBackendApiService} from './services/entity-bulk-translations-backend-api.service';
import {LanguageCodeToEntityTranslations} from '../../services/entity-translations.services';
import {PlatformFeatureService} from 'services/platform-feature.service';
import {LostChange} from 'domain/exploration/lost-change.model';
import {ExplorationChange} from 'domain/exploration/exploration-draft.model';
import {FeedbackBackendApiService} from 'domain/feedback/feedback-backend-api.service';
import {FeedbackStatusCountsBackendResponse} from 'domain/feedback/feedback.model';
import {InsertScriptService} from 'services/insert-script.service';

class MockNgbModalRef {
  componentInstance = {
    openThreadsCount: 0,
  };
  openThreadsCount = 0;
}

class MockNgbModal {
  open() {
    return {
      componentInstance: {
        openThreadsCount: 0,
      },
      result: Promise.resolve(),
    };
  }
}

class MockPlatformFeatureService {
  status = {
    ExplorationEditorCanModifyTranslations: {
      isEnabled: false,
    },
    ShowVoiceoverTabForNonCuratedExplorations: {
      isEnabled: false,
    },
    ExplorationEditorNewCreatorFeedbackTab: {
      isEnabled: false,
    },
  };
}

class MockInsertScriptService {
  loadScript(): boolean {
    return true;
  }
}

describe('Exploration editor page component', () => {
  let component: ExplorationEditorPageComponent;
  let fixture: ComponentFixture<ExplorationEditorPageComponent>;
  let cls: ChangeListService;
  let as: AlertsService;
  let efbas: ExplorationFeaturesBackendApiService;
  let eis: ExplorationImprovementsService;
  let ers: ExplorationRightsService;
  let eps: ExplorationPropertyService;
  let ess: ExplorationStatesService;
  let esaves: ExplorationSaveService;
  let ets: ExplorationTitleService;
  let ews: ExplorationWarningsService;
  let gds: GraphDataService;
  let pts: PageTitleService;
  let rs: RouterService;
  let autosaveInfoModalsService: AutosaveInfoModalsService;
  let sas: SiteAnalyticsService;
  let feedbackBackendApiService: FeedbackBackendApiService;
  let sers: StateEditorRefreshService;
  let sts: StateTutorialFirstTimeService;
  let stfts: StateTutorialFirstTimeService;
  let tds: ThreadDataBackendApiService;
  let userService: UserService;
  let ueps: UserExplorationPermissionsService;
  let ics: InternetConnectivityService;
  let pageContextService: PageContextService;
  let mockEnterEditorForTheFirstTime: EventEmitter<void>;
  let registerAcceptTutorialModalEventSpy: jasmine.Spy;
  let registerDeclineTutorialModalEventSpy: jasmine.Spy;
  let isAutosaveModalOpenSpy: jasmine.Spy;
  let focusManagerService: FocusManagerService;
  let explorationPermissionsBackendApiService: ExplorationPermissionsBackendApiService;
  let entityTranslationsService: EntityTranslationsService;
  let entityBulkTranslationsBackendApiService: EntityBulkTranslationsBackendApiService;
  let ngbModal: NgbModal;
  let refreshGraphEmitter = new EventEmitter<void>();
  let mockRefreshTranslationTabEventEmitter = new EventEmitter<void>();
  let autosaveIsInProgress = new EventEmitter<boolean>();
  let mockConnectionServiceEmitter = new EventEmitter<boolean>();
  let mockOpenEditorTutorialEmitter = new EventEmitter<void>();
  let mockOpenTranslationTutorialEmitter = new EventEmitter<void>();
  let mockInitExplorationPageEmitter = new EventEmitter<void>();
  let isLocationSetToNonStateEditorTabSpy: jasmine.Spy;
  let mockPlatformFeatureService = new MockPlatformFeatureService();

  let explorationId = 'exp1';
  // Tests change fields of explorationData (for example, version), and
  // Karma runs the tests in a random order. A fresh copy is built before
  // each test so that one test's changes cannot leak into another.
  const createExplorationData = () => ({
    exploration_is_linked_to_story: true,
    states: {
      Introduction: {
        param_changes: [],
        content: {
          html: '',
        },
        unresolved_answers: {},
        interaction: {
          customization_args: {},
          answer_groups: [],
          default_outcome: {
            param_changes: [],
            dest: 'Final',
            dest_if_really_stuck: null,
            feedback: {
              content_id: 'content_1',
              html: '',
            },
          },
          confirmed_unclassified_answers: [],
          id: null,
          hints: [],
        },
      },
      Final: {
        param_changes: [],
        content: {
          html: '',
          audio_translations: {},
        },
        unresolved_answers: {},
        interaction: {
          customization_args: {},
          answer_groups: [],
          default_outcome: {
            param_changes: [],
            dest: 'Final',
            dest_if_really_stuck: null,
            feedback: {
              html: '',
              audio_translations: {},
            },
          },
          confirmed_unclassified_answers: [],
          id: null,
          hints: [],
        },
      },
    },
    title: 'Exploration Title',
    category: 'Exploration Category',
    objective: 'Exploration Objective',
    language_code: 'en',
    init_state_name: 'Introduction',
    tags: [],
    param_specs: [],
    param_changes: [],
    auto_tts_enabled: {},
    edits_allowed: true,
    user: {},
    version: 1,
    rights: {},
    email_preferences: {},
    draft_changes: [{}, {}, {}],
    is_version_of_draft_valid: false,
    show_state_editor_tutorial_on_load: true,
    show_state_translation_tutorial_on_load: true,
  });
  let explorationData = createExplorationData();

  class MockWindowRef {
    location = {path: '/create/2234'};
    nativeWindow = {
      scrollTo: (value1: number, value2: number) => {},
      sessionStorage: {
        promoIsDismissed: null,
        setItem: (testKey1: string, testKey2: string) => {},
        removeItem: (testKey: string) => {},
      },
      gtag: (value1: string, value2: string, value3: object) => {},
      navigator: {
        onLine: true,
        userAgent: null,
      },
      location: {
        path: '/create/2234',
        pathname: '/',
        hostname: 'oppiaserver.appspot.com',
        search: '',
        protocol: '',
        reload: () => {},
        hash: '',
        href: '',
      },
      document: {
        documentElement: {
          setAttribute: (value1: string, value2: string) => {},
          clientWidth: null,
          clientHeight: null,
        },
        body: {
          clientWidth: null,
          clientHeight: null,
          style: {
            overflowY: '',
          },
        },
      },
      addEventListener: (value1: string, value2: EventListener) => {},
    };
  }

  beforeEach(() => {
    explorationData = createExplorationData();
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      declarations: [
        ExplorationEditorPageComponent,
        LostChangesModalComponent,
        WelcomeModalComponent,
        HelpModalComponent,
        FeedbackPromptModalComponent,
      ],
      providers: [
        ThreadDataBackendApiService,
        AlertsService,
        AutosaveInfoModalsService,
        ChangeListService,
        {
          provide: PageContextService,
          useValue: {
            getExplorationId: () => {
              return explorationId;
            },
            setExplorationIsLinkedToStory: () => {},
            setExplorationVersion: (expVersion: string) => {},
            isExplorationLinkedToStory: () => {},
          },
        },
        EditabilityService,
        ExplorationFeaturesBackendApiService,
        ExplorationFeaturesService,
        ExplorationWarningsService,
        InternetConnectivityService,
        PageTitleService,
        LoaderService,
        RouterService,
        SiteAnalyticsService,
        StateEditorRefreshService,
        StateEditorService,
        StateTopAnswersStatsBackendApiService,
        UserExplorationPermissionsService,
        UrlInterpolationService,
        FocusManagerService,
        {
          provide: NgbModal,
          useClass: MockNgbModal,
        },
        {
          provide: WindowRef,
          useClass: MockWindowRef,
        },
        {
          provide: InsertScriptService,
          useClass: MockInsertScriptService,
        },
        {
          provide: PlatformFeatureService,
          useValue: mockPlatformFeatureService,
        },
        {
          provide: ExplorationDataService,
          useValue: {
            getDataAsync: (callback: () => void) => {
              callback();
              return Promise.resolve(explorationData);
            },
            autosaveChangeListAsync: () => {
              return;
            },
          },
        },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    });
  });

  beforeEach(() => {
    mockPlatformFeatureService.status.ExplorationEditorNewCreatorFeedbackTab.isEnabled =
      false;
    fixture = TestBed.createComponent(ExplorationEditorPageComponent);
    component = fixture.componentInstance;

    cls = TestBed.inject(ChangeListService);
    as = TestBed.inject(AlertsService);
    ngbModal = TestBed.inject(NgbModal);
    efbas = TestBed.inject(ExplorationFeaturesBackendApiService);
    ics = TestBed.inject(InternetConnectivityService);
    eis = TestBed.inject(ExplorationImprovementsService);
    ers = TestBed.inject(ExplorationRightsService);
    eps = TestBed.inject(ExplorationPropertyService);
    ess = TestBed.inject(ExplorationStatesService);
    esaves = TestBed.inject(ExplorationSaveService);
    ets = TestBed.inject(ExplorationTitleService);
    ews = TestBed.inject(ExplorationWarningsService);
    gds = TestBed.inject(GraphDataService);
    pts = TestBed.inject(PageTitleService);
    rs = TestBed.inject(RouterService);
    sas = TestBed.inject(SiteAnalyticsService);
    sers = TestBed.inject(StateEditorRefreshService);
    feedbackBackendApiService = TestBed.inject(FeedbackBackendApiService);
    sts = TestBed.inject(StateTutorialFirstTimeService);
    stfts = TestBed.inject(StateTutorialFirstTimeService);
    tds = TestBed.inject(ThreadDataBackendApiService);
    userService = TestBed.inject(UserService);
    autosaveInfoModalsService = TestBed.inject(AutosaveInfoModalsService);
    ueps = TestBed.inject(UserExplorationPermissionsService);
    focusManagerService = TestBed.inject(FocusManagerService);
    explorationPermissionsBackendApiService = TestBed.inject(
      ExplorationPermissionsBackendApiService
    );
    entityTranslationsService = TestBed.inject(EntityTranslationsService);
    entityBulkTranslationsBackendApiService = TestBed.inject(
      EntityBulkTranslationsBackendApiService
    );
    pageContextService = TestBed.inject(PageContextService);

    isLocationSetToNonStateEditorTabSpy = spyOn(
      rs,
      'isLocationSetToNonStateEditorTab'
    );
    isLocationSetToNonStateEditorTabSpy.and.returnValue(null);

    spyOn(
      explorationPermissionsBackendApiService,
      'getPermissionsAsync'
    ).and.returnValue(
      Promise.resolve(
        new ExplorationPermissions(
          false,
          false,
          false,
          false,
          false,
          false,
          true,
          false
        )
      )
    );
    spyOn(autosaveInfoModalsService, 'showVersionMismatchModal').and.callFake(
      (value: LostChange[] | ExplorationChange[]) => {}
    );
    spyOn(autosaveInfoModalsService, 'showLostChangesModal').and.stub();
    isAutosaveModalOpenSpy = spyOn(
      autosaveInfoModalsService,
      'isModalOpen'
    ).and.returnValue(false);

    fixture.detectChanges();
  });

  afterEach(() => {
    component.ngOnDestroy();
    // This will destroy the fixture once the test gone end
    // this is going to makesure that each testcase is going
    // to run independent of another test case.
    fixture.destroy();
  });

  describe('when user permission is true and draft changes not valid', () => {
    beforeEach(() => {
      ngbModal = TestBed.inject(NgbModal);
      tds = TestBed.inject(ThreadDataBackendApiService);
      rs = TestBed.inject(RouterService);
      ews = TestBed.inject(ExplorationWarningsService);
      ueps = TestBed.inject(UserExplorationPermissionsService);

      registerAcceptTutorialModalEventSpy = spyOn(
        sas,
        'registerAcceptTutorialModalEvent'
      );
      registerDeclineTutorialModalEventSpy = spyOn(
        sas,
        'registerDeclineTutorialModalEvent'
      );
      spyOn(efbas, 'fetchExplorationFeaturesAsync').and.returnValue(
        Promise.resolve({
          explorationIsCurated: false,
          alwaysAskLearnersForAnswerDetails: false,
        } as ExplorationFeatures)
      );
      spyOn(eis, 'initAsync').and.returnValue(Promise.resolve());
      spyOn(eis, 'flushUpdatedTasksToBackend').and.returnValue(
        Promise.resolve()
      );
      spyOn(ews, 'updateWarnings').and.callThrough();
      spyOn(gds, 'recompute').and.callThrough();
      spyOn(pts, 'setDocumentTitle').and.callThrough();
      spyOn(tds, 'getFeedbackThreadsAsync').and.returnValue(
        Promise.resolve([])
      );
      spyOn(ueps, 'getPermissionsAsync').and.returnValue(
        Promise.resolve({
          canEdit: true,
          canVoiceover: true,
        } as ExplorationPermissions)
      );
      spyOnProperty(rs, 'onRefreshTranslationTab').and.returnValue(
        mockRefreshTranslationTabEventEmitter
      );
      spyOn(cls, 'getChangeList').and.returnValue(null);
      spyOn(userService, 'getUserInfoAsync').and.returnValue(
        Promise.resolve(
          new UserInfo(
            ['USER_ROLE'],
            true,
            true,
            false,
            false,
            false,
            null,
            null,
            null,
            false
          )
        )
      );
      spyOnProperty(stfts, 'onOpenEditorTutorial').and.returnValue(
        mockOpenEditorTutorialEmitter
      );
      spyOnProperty(stfts, 'onOpenTranslationTutorial').and.returnValue(
        mockOpenTranslationTutorialEmitter
      );

      explorationData.is_version_of_draft_valid = false;
      explorationData.draft_changes = ['data1', 'data2'];

      component.ngOnInit();
    });

    afterEach(() => {
      component.ngOnDestroy();
    });

    it('should create the preview only after required services initialize', fakeAsync(() => {
      flushMicrotasks();
      let finishFeatureFetch!: (features: ExplorationFeatures) => void;
      const featuresRequest = new Promise<ExplorationFeatures>(resolve => {
        finishFeatureFetch = resolve;
      });
      efbas.fetchExplorationFeaturesAsync.and.returnValue(featuresRequest);
      spyOn(component, 'getActiveTabName').and.returnValue('preview');
      component.explorationEditorPageHasInitialized = true;
      fixture.detectChanges();
      const previousPreview =
        fixture.nativeElement.querySelector('oppia-preview-tab');
      expect(previousPreview).not.toBeNull();

      component.initExplorationPage();
      fixture.detectChanges();

      expect(component.explorationEditorPageHasInitialized).toBe(false);
      expect(
        fixture.nativeElement.querySelector('oppia-preview-tab')
      ).toBeNull();

      flushMicrotasks();
      fixture.detectChanges();
      expect(
        fixture.nativeElement.querySelector('oppia-preview-tab')
      ).toBeNull();

      finishFeatureFetch({
        explorationIsCurated: false,
        alwaysAskLearnersForAnswerDetails: false,
      } as ExplorationFeatures);
      flushMicrotasks();
      fixture.detectChanges();
      expect(component.explorationEditorPageHasInitialized).toBe(true);
      expect(
        fixture.nativeElement.querySelector('oppia-preview-tab')
      ).not.toBeNull();
      expect(fixture.nativeElement.querySelector('oppia-preview-tab')).not.toBe(
        previousPreview
      );

      rs.navigateToMainTab(null);
      discardPeriodicTasks();
    }));

    it('should show the preview while improvements are loading', fakeAsync(() => {
      flushMicrotasks();
      let finishImprovements!: () => void;
      const improvementsRequest = new Promise<void>(resolve => {
        finishImprovements = resolve;
      });
      eis.initAsync.and.returnValue(improvementsRequest);
      spyOn(component, 'getActiveTabName').and.returnValue('preview');

      component.initExplorationPage();
      flushMicrotasks();
      fixture.detectChanges();

      expect(component.explorationEditorPageHasInitialized).toBe(true);
      expect(
        fixture.nativeElement.querySelector('oppia-preview-tab')
      ).not.toBeNull();

      finishImprovements();
      flushMicrotasks();
      rs.navigateToMainTab(null);
      discardPeriodicTasks();
    }));

    it('should keep the preview available if improvements fail to load', fakeAsync(() => {
      flushMicrotasks();
      spyOn(as, 'addWarning');
      eis.initAsync.and.callFake(() =>
        Promise.reject(new Error('Improvements unavailable.'))
      );
      spyOn(component, 'getActiveTabName').and.returnValue('preview');

      component.initExplorationPage();
      flushMicrotasks();
      fixture.detectChanges();

      expect(component.explorationEditorPageHasInitialized).toBe(true);
      expect(
        fixture.nativeElement.querySelector('oppia-preview-tab')
      ).not.toBeNull();
      expect(as.addWarning).toHaveBeenCalledWith(
        'Unable to load exploration improvements.'
      );

      rs.navigateToMainTab(null);
      discardPeriodicTasks();
    }));

    it('should leave the improvements tab disabled when its check fails', fakeAsync(() => {
      flushMicrotasks();
      spyOn(eis, 'isImprovementsTabEnabledAsync').and.callFake(() =>
        Promise.reject(new Error('Improvements unavailable.'))
      );

      component.ngOnInit();
      flushMicrotasks();

      expect(eis.isImprovementsTabEnabledAsync).toHaveBeenCalled();
      expect(component.improvementsTabIsEnabled).toBe(false);
      discardPeriodicTasks();
    }));

    it('should use the initial state when preview opens with an invalid active state', fakeAsync(() => {
      const stateEditorService = TestBed.inject(StateEditorService);
      stateEditorService.setActiveStateName('missing-state');
      isLocationSetToNonStateEditorTabSpy.and.returnValue(true);
      spyOn(component, 'getActiveTabName').and.returnValue('preview');

      component.initExplorationPage();
      fixture.detectChanges();
      expect(
        fixture.nativeElement.querySelector('oppia-preview-tab')
      ).toBeNull();

      flushMicrotasks();
      fixture.detectChanges();
      expect(stateEditorService.getActiveStateName()).toBe('Introduction');
      expect(
        fixture.nativeElement.querySelector('oppia-preview-tab')
      ).not.toBeNull();

      rs.navigateToMainTab(null);
      discardPeriodicTasks();
    }));

    it('should start editor tutorial when on main page', fakeAsync(() => {
      explorationData.version = 1;
      tds.countOfOpenFeedbackThreads = 2;
      isLocationSetToNonStateEditorTabSpy.and.returnValue(false);
      spyOn(tds, 'getOpenThreadsCount').and.returnValue(2);
      spyOn(component, 'startEditorTutorial').and.callThrough();
      spyOn(sers.onRefreshStateEditor, 'emit');

      component.ngOnInit();
      tick();
      rs.navigateToMainTab(null);
      component.isWarningsAreShown(true);
      tick();

      mockOpenEditorTutorialEmitter.emit();
      expect(component.startEditorTutorial).toHaveBeenCalled();
      expect(sers.onRefreshStateEditor.emit).toHaveBeenCalled();

      flush();
      discardPeriodicTasks();
    }));

    it('should skip to main content', () => {
      const mockElement = document.createElement('div');
      mockElement.classList.add('exploration-editor-content');
      document.body.appendChild(mockElement);

      component.skipEditorNavbar();

      const focusedElement = document.activeElement as HTMLElement;
      expect(focusedElement.tabIndex).toBe(-1);
    });

    it('should render the desktop editor tab as a button', () => {
      const editorTab = fixture.nativeElement.querySelector(
        '.e2e-test-main-tab'
      ) as HTMLButtonElement;

      expect(editorTab.tagName).toBe('BUTTON');
      expect(editorTab.type).toBe('button');
      expect(editorTab.hasAttribute('href')).toBe(false);
      expect(editorTab.getAttribute('aria-label')).toBe(
        'Exploration Editor Button'
      );

      const navigateToMainTabSpy = spyOn(rs, 'navigateToMainTab');
      editorTab.click();

      expect(navigateToMainTabSpy).toHaveBeenCalled();
    });

    it('should start editor tutorial when not on main page', fakeAsync(() => {
      tds.countOfOpenFeedbackThreads = 2;
      spyOn(tds, 'getOpenThreadsCount').and.returnValue(2);
      spyOn(component, 'startEditorTutorial').and.callThrough();
      spyOn(rs, 'navigateToMainTab');
      rs.navigateToSettingsTab();

      tick();

      expect(rs.getActiveTabName()).toBe('settings');
      mockOpenEditorTutorialEmitter.emit();
      expect(component.startEditorTutorial).toHaveBeenCalled();
      expect(rs.navigateToMainTab).toHaveBeenCalled();
    }));

    it('should start translation tutorial when on translation page', fakeAsync(() => {
      tds.countOfOpenFeedbackThreads = 2;
      spyOn(tds, 'getOpenThreadsCount').and.returnValue(2);
      spyOn(component, 'startTranslationTutorial').and.callThrough();
      rs.navigateToTranslationTab();
      mockRefreshTranslationTabEventEmitter.emit();

      tick();

      mockOpenTranslationTutorialEmitter.emit();
      expect(component.startTranslationTutorial).toHaveBeenCalled();

      flush();
      discardPeriodicTasks();
    }));

    it('should start translation tutorial when not on translation page', fakeAsync(() => {
      tds.countOfOpenFeedbackThreads = 2;
      spyOn(tds, 'getOpenThreadsCount').and.returnValue(2);
      spyOn(component, 'startTranslationTutorial').and.callThrough();
      spyOn(rs, 'navigateToTranslationTab');

      rs.navigateToSettingsTab();
      tick();
      mockOpenTranslationTutorialEmitter.emit();
      tick();

      expect(component.startTranslationTutorial).toHaveBeenCalled();
      expect(rs.navigateToTranslationTab).toHaveBeenCalled();

      flush();
      discardPeriodicTasks();
    }));

    it('should return navbar text', () => {
      expect(component.getNavbarText()).toEqual('Exploration Editor');
    });

    it('should return warning count, warnings list & critical warning', () => {
      spyOn(ews, 'countWarnings').and.returnValue(1);
      expect(component.countWarnings()).toEqual(1);
      spyOn(ews, 'getWarnings').and.returnValue([]);
      expect(component.getWarnings()).toEqual([]);
    });

    it('should return the thread count', () => {
      tds.countOfOpenFeedbackThreads = 2;
      spyOn(tds, 'getOpenThreadsCount').and.returnValue(2);
      component.hasCriticalWarnings();
      expect(component.getOpenThreadsCount()).toEqual(2);
    });

    it('should navigate to main tab', fakeAsync(() => {
      explorationData.version = 1;
      tds.countOfOpenFeedbackThreads = 2;
      spyOn(tds, 'getOpenThreadsCount').and.returnValue(0);
      isLocationSetToNonStateEditorTabSpy.and.returnValue(null);
      spyOn(rs, 'getCurrentStateFromLocationPath').and.returnValue(null);
      spyOn(rs, 'navigateToMainTab').and.callThrough();

      component.selectMainTab();
      component.initExplorationPage();
      tick();

      expect(rs.navigateToMainTab).toHaveBeenCalled();
      flush();
      discardPeriodicTasks();
    }));

    it('should navigate between tabs', () => {
      tds.countOfOpenFeedbackThreads = 2;
      spyOn(tds, 'getOpenThreadsCount').and.returnValue(2);
      let focusSpy = spyOn(component, 'setFocusOnActiveTab');
      spyOn(rs, 'navigateToMainTab').and.stub();
      component.selectMainTab();
      expect(rs.navigateToMainTab).toHaveBeenCalled();

      spyOn(rs, 'navigateToTranslationTab').and.stub();
      component.selectTranslationTab();
      expect(rs.navigateToTranslationTab).toHaveBeenCalled();

      spyOn(rs, 'navigateToPreviewTab').and.stub();
      component.selectPreviewTab();
      expect(rs.navigateToPreviewTab).toHaveBeenCalled();

      spyOn(rs, 'navigateToSettingsTab').and.stub();
      component.selectSettingsTab();
      expect(rs.navigateToSettingsTab).toHaveBeenCalled();

      spyOn(rs, 'navigateToStatsTab').and.stub();
      component.selectStatsTab();
      expect(rs.navigateToStatsTab).toHaveBeenCalled();

      spyOn(rs, 'navigateToImprovementsTab').and.stub();
      component.selectImprovementsTab();
      expect(rs.navigateToImprovementsTab).toHaveBeenCalled();

      spyOn(rs, 'navigateToHistoryTab').and.stub();
      component.selectHistoryTab();
      expect(rs.navigateToHistoryTab).toHaveBeenCalled();
      expect(focusSpy).toHaveBeenCalledWith('history');

      spyOn(rs, 'navigateToFeedbackTab').and.stub();
      component.selectFeedbackTab();
      expect(rs.navigateToFeedbackTab).toHaveBeenCalled();
      expect(focusSpy).toHaveBeenCalledWith('feedback');
    });

    it('should call maybeShowFeedbackPromptModal in initExplorationPage', fakeAsync(() => {
      isLocationSetToNonStateEditorTabSpy.and.returnValue(false);
      spyOn(rs, 'getCurrentStateFromLocationPath').and.returnValue(null);
      spyOn(component, 'maybeShowFeedbackPromptModal');
      component.initExplorationPage();
      tick();
      expect(component.maybeShowFeedbackPromptModal).toHaveBeenCalled();
      flush();
      discardPeriodicTasks();
    }));

    it('should set focus on active tab', () => {
      let focusSpy = spyOn(focusManagerService, 'setFocus');
      component.setFocusOnActiveTab('history');

      expect(focusSpy).toHaveBeenCalledWith('usernameInputField');

      component.activeThread = 'true';
      component.setFocusOnActiveTab('feedback');

      expect(focusSpy).toHaveBeenCalledWith('tmpMessageText');

      component.activeThread = 'false';
      component.setFocusOnActiveTab('feedback');

      expect(focusSpy).toHaveBeenCalled();
    });

    it('should generate the aria label correctly', () => {
      const mockWarnings = [
        {type: 'critical', message: 'Warning 1'},
        {type: 'non-critical', message: 'Warning 2'},
        {type: 'non-critical', message: 'Warning 3'},
      ];

      spyOn(component, 'getWarnings').and.returnValue(mockWarnings);
      spyOn(component, 'countWarnings').and.returnValue(mockWarnings.length);

      const ariaLabel = component.generateAriaLabelForWarnings();

      expect(ariaLabel).toBe(
        'Total warnings: 3. Warning 1: Warning 1. Warning 2: ' +
          'Warning 2. Warning 3: Warning 3'
      );
    });

    it('should show the user help modal for editor tutorial', fakeAsync(() => {
      spyOn(ngbModal, 'open').and.returnValue({
        result: Promise.resolve('editor'),
      } as NgbModalRef);

      component.showUserHelpModal();
      tick();

      expect(ngbModal.open).toHaveBeenCalled();
      flush();
      discardPeriodicTasks();
    }));

    it('should show the user help modal for editor tutorial', fakeAsync(() => {
      spyOn(ngbModal, 'open').and.returnValue({
        result: Promise.resolve('translation'),
      } as NgbModalRef);

      component.showUserHelpModal();
      tick();

      expect(ngbModal.open).toHaveBeenCalled();
      flush();
      discardPeriodicTasks();
    }));

    it('should handle dismissing the help modal', fakeAsync(() => {
      spyOn(ngbModal, 'open').and.callFake(
        () =>
          ({
            result: Promise.reject(),
          }) as NgbModalRef
      );

      component.showUserHelpModal();
      tick();

      expect(ngbModal.open).toHaveBeenCalled();

      flush();
      discardPeriodicTasks();
    }));
  });

  describe('Checking internet Connection', () => {
    beforeEach(() => {
      ueps = TestBed.inject(UserExplorationPermissionsService);
      registerAcceptTutorialModalEventSpy = spyOn(
        sas,
        'registerAcceptTutorialModalEvent'
      );
      registerDeclineTutorialModalEventSpy = spyOn(
        sas,
        'registerDeclineTutorialModalEvent'
      );
      spyOn(efbas, 'fetchExplorationFeaturesAsync').and.returnValue(
        Promise.resolve(null)
      );
      spyOn(eis, 'initAsync').and.returnValue(Promise.resolve());
      spyOn(eis, 'flushUpdatedTasksToBackend').and.returnValue(
        Promise.resolve()
      );
      spyOn(ews, 'updateWarnings').and.callThrough();
      spyOn(gds, 'recompute').and.callThrough();
      spyOn(pts, 'setDocumentTitle').and.callThrough();
      spyOn(tds, 'getOpenThreadsCount').and.returnValue(0);
      spyOn(tds, 'getFeedbackThreadsAsync').and.returnValue(
        Promise.resolve([])
      );
      spyOn(ueps, 'getPermissionsAsync').and.returnValue(
        Promise.resolve({
          canEdit: true,
          canVoiceover: true,
        } as ExplorationPermissions)
      );
      spyOnProperty(stfts, 'onOpenEditorTutorial').and.returnValue(
        mockOpenEditorTutorialEmitter
      );
      spyOnProperty(ics, 'onInternetStateChange').and.returnValue(
        mockConnectionServiceEmitter
      );
      spyOnProperty(stfts, 'onOpenTranslationTutorial').and.returnValue(
        mockOpenTranslationTutorialEmitter
      );
      spyOn(as, 'addInfoMessage');
      spyOn(as, 'addSuccessMessage');
      explorationData.is_version_of_draft_valid = false;
      explorationData.draft_changes = ['data1', 'data2'];

      component.ngOnInit();
    });

    afterEach(() => {
      component.ngOnDestroy();
    });

    it('should change status to ONLINE when internet is connected', () => {
      mockConnectionServiceEmitter.emit(true);

      expect(as.addSuccessMessage).toHaveBeenCalled();
    });

    it('should change status to OFFLINE when internet disconnects', () => {
      mockConnectionServiceEmitter.emit(false);

      expect(as.addInfoMessage).toHaveBeenCalled();
    });

    it('should navigate to editor tab when internet disconnects', () => {
      let activeTabNameSpy = spyOn(rs, 'getActiveTabName');
      activeTabNameSpy.and.returnValue('settings');
      spyOn(rs, 'navigateToMainTab');
      mockConnectionServiceEmitter.emit(false);

      expect(as.addInfoMessage).toHaveBeenCalled();
      expect(rs.navigateToMainTab).toHaveBeenCalled();
    });
  });

  describe('when user permission is false and draft changes are true', () => {
    let mockExplorationPropertyChangedEventEmitter = new EventEmitter();
    let lastPublishedTranslations: LanguageCodeToEntityTranslations;
    let getOpenThreadsCountSpy: jasmine.Spy;

    beforeEach(() => {
      ueps = TestBed.inject(UserExplorationPermissionsService);
      tds = TestBed.inject(ThreadDataBackendApiService);
      registerAcceptTutorialModalEventSpy = spyOn(
        sas,
        'registerAcceptTutorialModalEvent'
      );
      registerDeclineTutorialModalEventSpy = spyOn(
        sas,
        'registerDeclineTutorialModalEvent'
      );
      spyOn(efbas, 'fetchExplorationFeaturesAsync').and.returnValue(
        Promise.resolve({
          explorationIsCurated: false,
          alwaysAskLearnersForAnswerDetails: false,
        } as ExplorationFeatures)
      );
      spyOn(eis, 'initAsync').and.returnValue(Promise.resolve());
      spyOn(eis, 'flushUpdatedTasksToBackend').and.returnValue(
        Promise.resolve()
      );
      spyOnProperty(eps, 'onExplorationPropertyChanged').and.returnValue(
        mockExplorationPropertyChangedEventEmitter
      );
      spyOn(ews, 'updateWarnings');
      spyOn(gds, 'recompute');
      spyOn(pts, 'setDocumentTitle').and.callThrough();
      getOpenThreadsCountSpy = spyOn(
        tds,
        'getOpenThreadsCount'
      ).and.returnValue(1);
      spyOn(tds, 'getFeedbackThreadsAsync').and.returnValue(
        Promise.resolve([])
      );
      spyOn(ueps, 'getPermissionsAsync').and.returnValue(
        Promise.resolve({
          canEdit: true,
          canVoiceover: true,
        } as ExplorationPermissions)
      );
      spyOn(userService, 'getUserInfoAsync').and.returnValue(
        Promise.resolve(
          new UserInfo(
            ['USER_ROLE'],
            true,
            true,
            false,
            false,
            false,
            null,
            null,
            null,
            false
          )
        )
      );
      spyOnProperty(ess, 'onRefreshGraph').and.returnValue(refreshGraphEmitter);
      spyOnProperty(cls, 'autosaveIsInProgress$').and.returnValue(
        autosaveIsInProgress
      );
      spyOnProperty(esaves, 'onInitExplorationPage').and.returnValue(
        mockInitExplorationPageEmitter
      );
      lastPublishedTranslations = {
        hi: EntityTranslation.createFromBackendDict({
          entity_id: 'exp1',
          entity_type: 'exploration',
          entity_version: 5,
          language_code: 'hi',
          translations: {
            content1: {
              content_value: '<p>This is content 1.</p>',
              content_format: 'html',
              needs_update: true,
            },
          },
        }),
      };
      spyOn(
        entityBulkTranslationsBackendApiService,
        'fetchEntityBulkTranslationsAsync'
      ).and.returnValue(Promise.resolve(lastPublishedTranslations));
      explorationData.is_version_of_draft_valid = false;
      explorationData.draft_changes = [
        {
          cmd: 'edit_translation',
          language_code: 'fr',
          content_id: 'content0',
          translation: {
            content_value: '<p>test content one</p>',
            content_format: 'html',
            needs_update: false,
          },
        },
        {
          cmd: 'mark_translations_needs_update',
          content_id: 'content0',
        },
        {
          cmd: 'edit_translation',
          language_code: 'fr',
          content_id: 'content0',
          translation: {
            content_value: '',
            content_format: 'html',
            needs_update: false,
          },
        },
        {
          cmd: 'remove_translations',
          content_id: 'content0',
        },
        {
          cmd: 'edit_translation',
          language_code: 'fr',
          content_id: 'content0',
          translation: {
            content_value: '<p>new test content one</p>',
            content_format: 'html',
            needs_update: false,
          },
        },
        {
          cmd: 'mark_translation_needs_update_for_language',
          content_id: 'content0',
          language_code: 'fr',
        },
      ];
      mockPlatformFeatureService.status.ExplorationEditorCanModifyTranslations.isEnabled =
        true;
      component.ngOnInit();
    });

    afterEach(() => {
      component.ngOnDestroy();
    });

    it('should change the value of autosavingIsInProgress', fakeAsync(() => {
      autosaveIsInProgress.emit(true);
      tick();

      component.autosaveIsInProgress = true;
    }));

    it('should have component properties correspond to backend data', () => {
      expect(component.explorationUrl).toBe('/create/' + explorationId);
      expect(component.explorationDownloadUrl).toBe(
        '/createhandler/download/' + explorationId
      );
      expect(component.revertExplorationUrl).toBe(
        '/createhandler/revert/' + explorationId
      );
      expect(component.areExplorationWarningsVisible).toBe(false);
    });

    it('should throw error when exploration version is null', fakeAsync(() => {
      explorationData.version = null as never;

      expectAsync(component.initExplorationPage()).toBeRejectedWithError(
        'Exploration version cannot be null.'
      );

      flush();
    }));

    it('should navigate to feedback tab', fakeAsync(() => {
      isLocationSetToNonStateEditorTabSpy.and.returnValue(null);
      spyOn(rs, 'getCurrentStateFromLocationPath').and.returnValue(null);
      spyOn(rs, 'navigateToFeedbackTab').and.callThrough();

      component.selectFeedbackTab();
      tick();

      expect(rs.navigateToFeedbackTab).toHaveBeenCalled();
    }));

    it('should react when exploration property changes', () => {
      ets.init('Exploration Title');
      mockExplorationPropertyChangedEventEmitter.emit();

      expect(pts.setDocumentTitle).toHaveBeenCalledWith(
        'Exploration Title - Oppia Editor'
      );
    });

    it('should react when untitled exploration property changes', () => {
      ets.init('');
      mockExplorationPropertyChangedEventEmitter.emit();

      expect(pts.setDocumentTitle).toHaveBeenCalledWith(
        'Untitled Exploration - Oppia Editor'
      );
    });

    it('should react when refreshing graph', () => {
      refreshGraphEmitter.emit();

      expect(gds.recompute).toHaveBeenCalled();
      expect(ews.updateWarnings).toHaveBeenCalled();
    });

    it('should react to initExplorationPage broadcasts', fakeAsync(() => {
      explorationData.version = 1;
      const stateEditorService = TestBed.inject(StateEditorService);
      spyOn(ics, 'startCheckingConnection');
      spyOn(cls, 'loadAutosavedChangeList');
      spyOn(stateEditorService, 'getActiveStateName').and.returnValue(
        'Introduction'
      );
      spyOn(sers.onRefreshStateEditor, 'emit');
      isLocationSetToNonStateEditorTabSpy.and.returnValue(true);

      expect(component.explorationEditorPageHasInitialized).toEqual(false);
      mockInitExplorationPageEmitter.emit();
      tick();

      expect(cls.loadAutosavedChangeList).toHaveBeenCalled();
      expect(sers.onRefreshStateEditor.emit).toHaveBeenCalled();
      expect(component.explorationEditorPageHasInitialized).toEqual(true);

      flush();
      discardPeriodicTasks();
    }));

    it('should update entity translations dict with draft changes', fakeAsync(() => {
      explorationData.version = 1;
      spyOn(EntityTranslation, 'createFromBackendDict').and.callThrough();
      let entityTranslation = EntityTranslation.createFromBackendDict({
        entity_id: explorationId,
        entity_type: 'exploration',
        entity_version: explorationData.version,
        language_code: 'fr',
        translations: {
          content0: {
            content_value: '<p>new test content one</p>',
            content_format: 'html',
            needs_update: true,
          },
        },
      });
      expect(
        entityTranslationsService.languageCodeToLatestEntityTranslations
      ).toEqual({});

      mockInitExplorationPageEmitter.emit();
      tick();

      expect(EntityTranslation.createFromBackendDict).toHaveBeenCalledWith({
        entity_id: explorationId,
        entity_type: 'exploration',
        entity_version: explorationData.version,
        language_code: 'fr',
        translations: {},
      });

      expect(
        entityTranslationsService.languageCodeToLatestEntityTranslations.fr
      ).toEqual(entityTranslation);

      flush();
      discardPeriodicTasks();
    }));

    it('should initialize entity translation object for last published translations', fakeAsync(() => {
      explorationData.version = 1;
      mockInitExplorationPageEmitter.emit();
      tick();

      expect(
        entityTranslationsService.languageCodeToLastPublishedEntityTranslations
      ).toEqual(lastPublishedTranslations);

      flush();
      discardPeriodicTasks();
    }));

    it('should initialize only latest draft changes when feature flag is disabled', fakeAsync(() => {
      explorationData.version = 1;
      spyOn(EntityTranslation, 'createFromBackendDict').and.callThrough();
      let entityTranslation = EntityTranslation.createFromBackendDict({
        entity_id: explorationId,
        entity_type: 'exploration',
        entity_version: explorationData.version,
        language_code: 'fr',
        translations: {
          content0: {
            content_value: '<p>new test content one</p>',
            content_format: 'html',
            needs_update: true,
          },
        },
      });
      mockPlatformFeatureService.status.ExplorationEditorCanModifyTranslations.isEnabled =
        false;

      expect(
        entityTranslationsService.languageCodeToLastPublishedEntityTranslations
      ).toEqual({});
      expect(
        entityTranslationsService.languageCodeToLatestEntityTranslations
      ).toEqual({});

      mockInitExplorationPageEmitter.emit();
      tick();

      expect(
        entityTranslationsService.languageCodeToLastPublishedEntityTranslations
      ).toEqual({});
      expect(
        entityTranslationsService.languageCodeToLatestEntityTranslations.fr
      ).toEqual(entityTranslation);

      flush();
      discardPeriodicTasks();
    }));

    it(
      'should start editor tutorial when closing welcome exploration' +
        ' modal',
      fakeAsync(() => {
        spyOn(component, 'startEditorTutorial').and.callThrough();
        spyOn(ngbModal, 'open').and.returnValue({
          componentInstance: new MockNgbModalRef(),
          result: Promise.resolve(explorationId),
        } as NgbModalRef);

        component.isModalOpenable = true;
        component.showWelcomeExplorationModal();
        tick();
        tick();

        expect(registerAcceptTutorialModalEventSpy).toHaveBeenCalledWith(
          explorationId
        );
        expect(component.startEditorTutorial).toHaveBeenCalled();

        flush();
        discardPeriodicTasks();
      })
    );

    it(
      'should dismiss tutorial when dismissing welcome exploration' + ' modal',
      fakeAsync(() => {
        spyOn(component, 'startEditorTutorial').and.callThrough();
        const modalOpenSpy = spyOn(ngbModal, 'open').and.callFake(
          () =>
            ({
              componentInstance: new MockNgbModalRef(),
              result: Promise.reject(explorationId),
            }) as NgbModalRef
        );

        component.showWelcomeExplorationModal();
        tick();

        expect(registerDeclineTutorialModalEventSpy).toHaveBeenCalled();
        expect(component.startEditorTutorial).not.toHaveBeenCalled();

        component.showWelcomeExplorationModal();
        tick();

        expect(modalOpenSpy).toHaveBeenCalledTimes(2);
      })
    );

    it('should toggle exploration warning visibility', () => {
      expect(component.areExplorationWarningsVisible).toBe(false);

      component.toggleExplorationWarningVisibility();
      expect(component.areExplorationWarningsVisible).toBe(true);

      component.toggleExplorationWarningVisibility();
      expect(component.areExplorationWarningsVisible).toBe(false);
    });

    it('should open feedback prompt modal and navigate to feedback tab when confirmed when new creator feedback tab is enabled', fakeAsync(() => {
      mockPlatformFeatureService.status.ExplorationEditorNewCreatorFeedbackTab.isEnabled =
        true;
      const mockFeedbackStatusCounts: FeedbackStatusCountsBackendResponse = {
        lesson_feedback_counts: {
          open: 2,
          fixed: 0,
          compliment: 0,
          not_actionable: 0,
          transferred_to_github: 0,
          total: 2,
        },
        platform_report_counts: {
          open: 0,
          fixed: 0,
          compliment: 0,
          not_actionable: 0,
          transferred_to_github: 0,
          total: 0,
        },
      };

      spyOn(
        feedbackBackendApiService,
        'fetchLessonFeedbackStatusCountsAsync'
      ).and.returnValue(Promise.resolve(mockFeedbackStatusCounts));
      spyOn(rs, 'navigateToFeedbackTab');
      spyOn(ngbModal, 'open').and.returnValue({
        componentInstance: new MockNgbModalRef(),
        result: Promise.resolve(),
      } as NgbModalRef);

      expect(rs.navigateToFeedbackTab).not.toHaveBeenCalled();
      expect(ngbModal.open).not.toHaveBeenCalled();

      component.feedbackPromptModalHasBeenShown = false;
      component.isModalOpenable = true;

      component.maybeShowFeedbackPromptModal();
      tick();

      expect(ngbModal.open).toHaveBeenCalled();
      expect(ngbModal.open).toHaveBeenCalledWith(
        FeedbackPromptModalComponent,
        jasmine.objectContaining({
          ariaLabelledBy: 'feedback-prompt-modal-title',
        })
      );
      expect(rs.navigateToFeedbackTab).toHaveBeenCalled();
      expect(component.isModalOpenable).toBe(true);
      expect(component.feedbackPromptModalHasBeenShown).toBe(true);
    }));

    it('should not navigate to feedback tab when feedback prompt modal is dismissed when new creator feedback tab is enabled', fakeAsync(() => {
      mockPlatformFeatureService.status.ExplorationEditorNewCreatorFeedbackTab.isEnabled =
        true;
      const mockFeedbackStatusCounts: FeedbackStatusCountsBackendResponse = {
        lesson_feedback_counts: {
          open: 2,
          fixed: 0,
          compliment: 0,
          not_actionable: 0,
          transferred_to_github: 0,
          total: 2,
        },
        platform_report_counts: {
          open: 0,
          fixed: 0,
          compliment: 0,
          not_actionable: 0,
          transferred_to_github: 0,
          total: 0,
        },
      };

      spyOn(
        feedbackBackendApiService,
        'fetchLessonFeedbackStatusCountsAsync'
      ).and.returnValue(Promise.resolve(mockFeedbackStatusCounts));
      spyOn(rs, 'navigateToFeedbackTab');
      spyOn(ngbModal, 'open').and.returnValue({
        componentInstance: new MockNgbModalRef(),
        result: Promise.reject(),
      } as NgbModalRef);

      expect(rs.navigateToFeedbackTab).not.toHaveBeenCalled();
      expect(ngbModal.open).not.toHaveBeenCalled();

      component.feedbackPromptModalHasBeenShown = false;
      component.isModalOpenable = true;

      component.maybeShowFeedbackPromptModal();
      tick();

      expect(ngbModal.open).toHaveBeenCalled();
      expect(rs.navigateToFeedbackTab).not.toHaveBeenCalled();
      expect(component.isModalOpenable).toBe(true);
      expect(component.feedbackPromptModalHasBeenShown).toBe(true);
    }));

    it('should not open feedback prompt modal if open feedback count is 0 when new creator feedback tab is enabled', fakeAsync(() => {
      mockPlatformFeatureService.status.ExplorationEditorNewCreatorFeedbackTab.isEnabled =
        true;
      const mockFeedbackStatusCounts: FeedbackStatusCountsBackendResponse = {
        lesson_feedback_counts: {
          open: 0,
          fixed: 0,
          compliment: 0,
          not_actionable: 0,
          transferred_to_github: 0,
          total: 0,
        },
        platform_report_counts: {
          open: 0,
          fixed: 0,
          compliment: 0,
          not_actionable: 0,
          transferred_to_github: 0,
          total: 0,
        },
      };

      spyOn(
        feedbackBackendApiService,
        'fetchLessonFeedbackStatusCountsAsync'
      ).and.returnValue(Promise.resolve(mockFeedbackStatusCounts));
      spyOn(ngbModal, 'open');

      component.feedbackPromptModalHasBeenShown = false;
      component.isModalOpenable = true;

      component.maybeShowFeedbackPromptModal();
      tick();

      expect(ngbModal.open).not.toHaveBeenCalled();
    }));

    it('should open feedback prompt modal and navigate to feedback tab when confirmed when new creator feedback tab is disabled', fakeAsync(() => {
      mockPlatformFeatureService.status.ExplorationEditorNewCreatorFeedbackTab.isEnabled =
        false;
      getOpenThreadsCountSpy.and.returnValue(2);
      spyOn(rs, 'navigateToFeedbackTab');
      spyOn(ngbModal, 'open').and.returnValue({
        componentInstance: new MockNgbModalRef(),
        result: Promise.resolve(),
      } as NgbModalRef);

      expect(rs.navigateToFeedbackTab).not.toHaveBeenCalled();
      expect(ngbModal.open).not.toHaveBeenCalled();

      component.feedbackPromptModalHasBeenShown = false;
      component.isModalOpenable = true;

      component.maybeShowFeedbackPromptModal();
      tick();

      expect(ngbModal.open).toHaveBeenCalled();
      expect(rs.navigateToFeedbackTab).toHaveBeenCalled();
      expect(component.isModalOpenable).toBe(true);
      expect(component.feedbackPromptModalHasBeenShown).toBe(true);
    }));

    it('should not open feedback prompt modal when new creator feedback tab is disabled and open threads count is 0', fakeAsync(() => {
      mockPlatformFeatureService.status.ExplorationEditorNewCreatorFeedbackTab.isEnabled =
        false;
      getOpenThreadsCountSpy.and.returnValue(0);
      spyOn(ngbModal, 'open');

      component.feedbackPromptModalHasBeenShown = false;
      component.isModalOpenable = true;

      component.maybeShowFeedbackPromptModal();
      tick();

      expect(ngbModal.open).not.toHaveBeenCalled();
    }));

    it('should not open feedback prompt modal if already shown or modal is not openable', () => {
      spyOn(feedbackBackendApiService, 'fetchLessonFeedbackStatusCountsAsync');
      spyOn(ngbModal, 'open');

      // Case 1: Modal is not openable.
      component.feedbackPromptModalHasBeenShown = false;
      component.isModalOpenable = false;
      component.maybeShowFeedbackPromptModal();
      expect(ngbModal.open).not.toHaveBeenCalled();
      expect(
        feedbackBackendApiService.fetchLessonFeedbackStatusCountsAsync
      ).not.toHaveBeenCalled();

      // Case 2: Modal was already shown.
      component.feedbackPromptModalHasBeenShown = true;
      component.isModalOpenable = true;
      component.maybeShowFeedbackPromptModal();
      expect(ngbModal.open).not.toHaveBeenCalled();
      expect(
        feedbackBackendApiService.fetchLessonFeedbackStatusCountsAsync
      ).not.toHaveBeenCalled();

      // Case 3: Autosave modal is already open.
      component.feedbackPromptModalHasBeenShown = false;
      component.isModalOpenable = true;
      isAutosaveModalOpenSpy.and.returnValue(true);
      component.maybeShowFeedbackPromptModal();
      expect(ngbModal.open).not.toHaveBeenCalled();
      expect(
        feedbackBackendApiService.fetchLessonFeedbackStatusCountsAsync
      ).not.toHaveBeenCalled();
      isAutosaveModalOpenSpy.and.returnValue(false);

      // Case 4: Component is already destroyed.
      component.ngOnDestroy();
      component.maybeShowFeedbackPromptModal();
      expect(ngbModal.open).not.toHaveBeenCalled();
      expect(
        feedbackBackendApiService.fetchLessonFeedbackStatusCountsAsync
      ).not.toHaveBeenCalled();
    });

    it('should not open feedback prompt modal if modal becomes not openable during fetch', fakeAsync(() => {
      mockPlatformFeatureService.status.ExplorationEditorNewCreatorFeedbackTab.isEnabled =
        true;
      const mockFeedbackStatusCounts: FeedbackStatusCountsBackendResponse = {
        lesson_feedback_counts: {
          open: 2,
          fixed: 0,
          compliment: 0,
          not_actionable: 0,
          transferred_to_github: 0,
          total: 2,
        },
        platform_report_counts: {
          open: 0,
          fixed: 0,
          compliment: 0,
          not_actionable: 0,
          transferred_to_github: 0,
          total: 0,
        },
      };

      spyOn(
        feedbackBackendApiService,
        'fetchLessonFeedbackStatusCountsAsync'
      ).and.returnValue(Promise.resolve(mockFeedbackStatusCounts));
      spyOn(ngbModal, 'open');

      component.feedbackPromptModalHasBeenShown = false;
      component.isModalOpenable = true;

      component.maybeShowFeedbackPromptModal();
      // Simulate another modal opening while fetch was in flight.
      component.isModalOpenable = false;
      tick();

      expect(ngbModal.open).not.toHaveBeenCalled();
    }));

    it('should not open feedback prompt modal if modal was already shown during fetch', fakeAsync(() => {
      mockPlatformFeatureService.status.ExplorationEditorNewCreatorFeedbackTab.isEnabled =
        true;
      const mockFeedbackStatusCounts: FeedbackStatusCountsBackendResponse = {
        lesson_feedback_counts: {
          open: 2,
          fixed: 0,
          compliment: 0,
          not_actionable: 0,
          transferred_to_github: 0,
          total: 2,
        },
        platform_report_counts: {
          open: 0,
          fixed: 0,
          compliment: 0,
          not_actionable: 0,
          transferred_to_github: 0,
          total: 0,
        },
      };

      spyOn(
        feedbackBackendApiService,
        'fetchLessonFeedbackStatusCountsAsync'
      ).and.returnValue(Promise.resolve(mockFeedbackStatusCounts));
      spyOn(ngbModal, 'open');

      component.feedbackPromptModalHasBeenShown = false;
      component.isModalOpenable = true;

      component.maybeShowFeedbackPromptModal();
      // Simulate modal already marked shown while fetch was in flight.
      component.feedbackPromptModalHasBeenShown = true;
      tick();

      expect(ngbModal.open).not.toHaveBeenCalled();
    }));

    it('should not open feedback prompt modal if autosave modal opens during fetch', fakeAsync(() => {
      mockPlatformFeatureService.status.ExplorationEditorNewCreatorFeedbackTab.isEnabled =
        true;
      const mockFeedbackStatusCounts: FeedbackStatusCountsBackendResponse = {
        lesson_feedback_counts: {
          open: 2,
          fixed: 0,
          compliment: 0,
          not_actionable: 0,
          transferred_to_github: 0,
          total: 2,
        },
        platform_report_counts: {
          open: 0,
          fixed: 0,
          compliment: 0,
          not_actionable: 0,
          transferred_to_github: 0,
          total: 0,
        },
      };

      spyOn(
        feedbackBackendApiService,
        'fetchLessonFeedbackStatusCountsAsync'
      ).and.returnValue(Promise.resolve(mockFeedbackStatusCounts));
      spyOn(ngbModal, 'open');

      component.feedbackPromptModalHasBeenShown = false;
      component.isModalOpenable = true;

      component.maybeShowFeedbackPromptModal();
      // Simulate autosave modal opening while fetch was in flight.
      isAutosaveModalOpenSpy.and.returnValue(true);
      tick();

      expect(ngbModal.open).not.toHaveBeenCalled();
    }));

    it('should not open feedback prompt modal if component is destroyed during fetch', fakeAsync(() => {
      mockPlatformFeatureService.status.ExplorationEditorNewCreatorFeedbackTab.isEnabled =
        true;
      const mockFeedbackStatusCounts: FeedbackStatusCountsBackendResponse = {
        lesson_feedback_counts: {
          open: 2,
          fixed: 0,
          compliment: 0,
          not_actionable: 0,
          transferred_to_github: 0,
          total: 2,
        },
        platform_report_counts: {
          open: 0,
          fixed: 0,
          compliment: 0,
          not_actionable: 0,
          transferred_to_github: 0,
          total: 0,
        },
      };

      spyOn(
        feedbackBackendApiService,
        'fetchLessonFeedbackStatusCountsAsync'
      ).and.returnValue(Promise.resolve(mockFeedbackStatusCounts));
      spyOn(ngbModal, 'open');

      component.feedbackPromptModalHasBeenShown = false;
      component.isModalOpenable = true;

      component.maybeShowFeedbackPromptModal();
      // Simulate navigating away from the editor while fetch was in flight.
      component.ngOnDestroy();
      tick();

      expect(ngbModal.open).not.toHaveBeenCalled();
    }));

    it('should handle error when fetching feedback status counts fails', fakeAsync(() => {
      mockPlatformFeatureService.status.ExplorationEditorNewCreatorFeedbackTab.isEnabled =
        true;
      spyOn(
        feedbackBackendApiService,
        'fetchLessonFeedbackStatusCountsAsync'
      ).and.returnValue(Promise.reject(new Error('Network error')));
      spyOn(ngbModal, 'open');

      component.feedbackPromptModalHasBeenShown = false;
      component.isModalOpenable = true;

      component.maybeShowFeedbackPromptModal();
      tick();

      expect(ngbModal.open).not.toHaveBeenCalled();
      expect(component.feedbackPromptModalHasBeenShown).toBe(false);
    }));

    it('should correctly check if new creator feedback tab is enabled', () => {
      mockPlatformFeatureService.status.ExplorationEditorNewCreatorFeedbackTab.isEnabled =
        true;
      expect(component.isNewCreatorFeedbackTabEnabled()).toBe(true);

      mockPlatformFeatureService.status.ExplorationEditorNewCreatorFeedbackTab.isEnabled =
        false;
      expect(component.isNewCreatorFeedbackTabEnabled()).toBe(false);
    });

    it('should get exploration url', () => {
      expect(component.getExplorationUrl(explorationId)).toBe('/explore/exp1');
      expect(component.getExplorationUrl('')).toBe('');
    });

    it('should get active tab name', () => {
      let activeTabNameSpy = spyOn(rs, 'getActiveTabName');

      activeTabNameSpy.and.returnValue('preview');
      expect(component.getActiveTabName()).toBe('preview');

      activeTabNameSpy.and.returnValue('history');
      expect(component.getActiveTabName()).toBe('history');
    });
  });

  describe('Initializing improvements tab', () => {
    beforeEach(() => {
      tds = TestBed.inject(ThreadDataBackendApiService);
      ueps = TestBed.inject(UserExplorationPermissionsService);

      registerAcceptTutorialModalEventSpy = spyOn(
        sas,
        'registerAcceptTutorialModalEvent'
      );
      registerDeclineTutorialModalEventSpy = spyOn(
        sas,
        'registerDeclineTutorialModalEvent'
      );
      mockEnterEditorForTheFirstTime = new EventEmitter();
      spyOn(efbas, 'fetchExplorationFeaturesAsync').and.returnValue(
        Promise.resolve(null)
      );
      spyOn(eis, 'initAsync').and.returnValue(Promise.resolve());
      spyOn(eis, 'flushUpdatedTasksToBackend').and.returnValue(
        Promise.resolve()
      );
      spyOn(ers, 'isPublic').and.returnValue(true);
      spyOn(ews, 'updateWarnings').and.callThrough();
      spyOn(gds, 'recompute').and.callThrough();
      spyOn(pts, 'setDocumentTitle').and.callThrough();
      spyOn(tds, 'getOpenThreadsCount').and.returnValue(5);
      spyOn(tds, 'getFeedbackThreadsAsync').and.returnValue(
        Promise.resolve([])
      );
      spyOn(ueps, 'getPermissionsAsync').and.returnValue(
        Promise.resolve({
          canEdit: true,
        } as ExplorationPermissions)
      );
      spyOnProperty(sts, 'onEnterEditorForTheFirstTime').and.returnValue(
        mockEnterEditorForTheFirstTime
      );

      explorationData.is_version_of_draft_valid = false;
      explorationData.draft_changes = ['data1', 'data2'];
    });

    afterEach(() => {
      component.ngOnDestroy();
    });

    it('should recognize when improvements tab is enabled', fakeAsync(() => {
      spyOn(ics, 'startCheckingConnection');
      spyOn(eis, 'isImprovementsTabEnabledAsync').and.returnValue(
        Promise.resolve(true)
      );

      component.ngOnInit();
      tick();
      flushMicrotasks();

      expect(component.isImprovementsTabEnabled()).toBe(true);
    }));

    it('should recognize when improvements tab is disabled', fakeAsync(() => {
      spyOn(ics, 'startCheckingConnection');
      spyOn(eis, 'isImprovementsTabEnabledAsync').and.returnValue(
        Promise.resolve(false)
      );

      component.ngOnInit();
      tick();
      flushMicrotasks();

      expect(component.isImprovementsTabEnabled()).toBe(false);
    }));

    it('should react to enterEditorForTheFirstTime event', fakeAsync(() => {
      spyOn(component, 'showWelcomeExplorationModal').and.callThrough();
      component.ngOnInit();
      tick();
      mockEnterEditorForTheFirstTime.emit();
      tick();

      expect(component.showWelcomeExplorationModal).toHaveBeenCalled();
      flush();
      discardPeriodicTasks();
    }));
  });

  describe('voiceover tab', () => {
    it('should be shwon correctly', () => {
      let isExplorationLinkedToStorySpy = spyOn(
        pageContextService,
        'isExplorationLinkedToStory'
      );

      // Curated exploration must show voiceover tab.
      isExplorationLinkedToStorySpy.and.returnValue(true);
      let voiceoverTabIsEnabled = component.isVoiceoverTabEnabled();
      expect(voiceoverTabIsEnabled).toBe(true);

      // Non curated exploration, when feature flag is disabled, must not show voiceover tab.
      isExplorationLinkedToStorySpy.and.returnValue(false);
      mockPlatformFeatureService.status.ShowVoiceoverTabForNonCuratedExplorations.isEnabled =
        false;
      expect(component.isVoiceoverTabEnabled()).toBe(false);

      // Non curated exploration, when feature flag is enabled, must show voiceover tab.
      isExplorationLinkedToStorySpy.and.returnValue(false);
      mockPlatformFeatureService.status.ShowVoiceoverTabForNonCuratedExplorations.isEnabled =
        true;
      expect(component.isVoiceoverTabEnabled()).toBe(true);
    });
  });
});
