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
 * @fileoverview Unit tests for previewTab.
 */

// @ts-nocheck

import {
  ComponentFixture,
  fakeAsync,
  flush,
  flushMicrotasks,
  TestBed,
  tick,
  waitForAsync,
  discardPeriodicTasks,
} from '@angular/core/testing';
import {ParamChange} from 'domain/exploration/param-change.model';
import {State} from 'domain/state/state.model';
import {StateCard} from 'domain/state_card/state-card.model';
import {ExplorationBackendDict} from 'domain/exploration/exploration.model';
import {InteractionSpecsKey} from 'pages/interaction-specs.constants';
import {PlayerPositionService} from 'pages/exploration-player-page/services/player-position.service';
import {EventEmitter, NO_ERRORS_SCHEMA} from '@angular/core';
import {NgbModal, NgbModalRef} from '@ng-bootstrap/ng-bootstrap';
import {TranslateService} from '@ngx-translate/core';
import {MockTranslateService} from 'components/forms/schema-based-editors/integration-tests/schema-based-editors.integration.spec';
import {StateEditorService} from 'components/state-editor/state-editor-properties-services/state-editor.service';
import {EditableExplorationBackendApiService} from 'domain/exploration/editable-exploration-backend-api.service';
import {ExplorationEngineService} from 'pages/exploration-player-page/services/exploration-engine.service';
import {ConversationFlowService} from 'pages/exploration-player-page/services/conversation-flow.service';
import {PageContextService} from 'services/page-context.service';
import {ExplorationFeaturesService} from 'services/exploration-features.service';
import {ExplorationInitStateNameService} from '../services/exploration-init-state-name.service';
import {ExplorationParamChangesService} from '../services/exploration-param-changes.service';
import {ExplorationStatesService} from '../services/exploration-states.service';
import {GraphDataService} from '../services/graph-data.service';
import {ParameterMetadataService} from '../services/parameter-metadata.service';
import {PreviewTabComponent} from './preview-tab.component';
import {HttpClientTestingModule} from '@angular/common/http/testing';
import {ExplorationDataService} from '../services/exploration-data.service';
import {NumberAttemptsService} from 'pages/exploration-player-page/services/number-attempts.service';
import {RouterService} from '../services/router.service';
import {EntityVoiceoversService} from 'services/entity-voiceovers.services';
import {PlatformFeatureService} from '../../../services/platform-feature.service';
import {ChangeListService} from '../services/change-list.service';
import {VoiceoverBackendDict} from 'domain/exploration/voiceover.model';
import {MockTranslatePipe} from 'tests/unit-test-utils';

class MockNgbModalRef {
  componentInstance!: {
    manualParamChanges: null;
  };
}

class MockPlatformFeatureService {
  status = {
    NewLessonPlayer: {
      isEnabled: false,
    },
  };
}

class MockNgbModal {
  open(): object {
    return {
      result: Promise.resolve(),
    };
  }
}

describe('Preview Tab Component', () => {
  let component: PreviewTabComponent;
  let fixture: ComponentFixture<PreviewTabComponent>;
  let ngbModal: NgbModal;
  let pageContextService: PageContextService;
  let editableExplorationBackendApiService: EditableExplorationBackendApiService;
  let explorationEngineService: ExplorationEngineService;
  let explorationInitStateNameService: ExplorationInitStateNameService;
  let explorationFeaturesService: ExplorationFeaturesService;
  let mockPlatformFeatureService = new MockPlatformFeatureService();
  let conversationFlowService: ConversationFlowService;
  let explorationParamChangesService: ExplorationParamChangesService;
  let explorationStatesService: ExplorationStatesService;
  let graphDataService: GraphDataService;
  let routerService: RouterService;
  let stateEditorService: StateEditorService;
  let parameterMetadataService: ParameterMetadataService;
  let mockUpdateActiveStateIfInEditorEventEmitter = new EventEmitter();
  let mockPlayerStateChangeEventEmitter = new EventEmitter();
  let numberAttemptsService: NumberAttemptsService;
  let entityVoiceoversService: EntityVoiceoversService;
  let changeListService: ChangeListService;

  let getUnsetParametersInfo: jasmine.Spy;
  let explorationId = 'exp1';
  let stateName = 'State1';
  let changeObjectName = 'change';
  let exploration = {
    auto_tts_enabled: false,
    draft_changes: [],
    is_version_of_draft_valid: false,
    init_state_name: stateName,
    param_changes: [],
    param_specs: {},
    states: {},
    title: 'Exploration Title',
    language_code: 'en',
    draft_change_list_id: 0,
    exploration_metadata: {
      title: 'Exploration',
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
    next_content_id_index: 5,
  };
  let parameters = [
    {
      paramName: 'paramName1',
      stateName: null,
    },
    {
      paramName: 'paramName2',
      stateName: null,
    },
  ];

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      declarations: [PreviewTabComponent, MockTranslatePipe],
      providers: [
        {
          provide: NgbModal,
          useClass: MockNgbModal,
        },
        {
          provide: PlatformFeatureService,
          useValue: mockPlatformFeatureService,
        },
        {
          provide: ExplorationDataService,
          useValue: {
            getDataAsync: () =>
              Promise.resolve({
                param_changes: [
                  ParamChange.createEmpty(changeObjectName).toBackendDict(),
                ],
                states: [
                  State.createDefaultState(
                    stateName,
                    'content_0',
                    'default_outcome_1'
                  ),
                ],
                init_state_name: stateName,
              }),
          },
        },
        {
          provide: TranslateService,
          useClass: MockTranslateService,
        },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(PreviewTabComponent);
    component = fixture.componentInstance;
    numberAttemptsService = TestBed.inject(NumberAttemptsService);
    routerService = TestBed.inject(RouterService);
    explorationEngineService = TestBed.inject(ExplorationEngineService);
    editableExplorationBackendApiService = TestBed.inject(
      EditableExplorationBackendApiService
    );
    explorationFeaturesService = TestBed.inject(ExplorationFeaturesService);
    explorationInitStateNameService = TestBed.inject(
      ExplorationInitStateNameService
    );
    conversationFlowService = TestBed.inject(ConversationFlowService);
    explorationParamChangesService = TestBed.inject(
      ExplorationParamChangesService
    );
    explorationStatesService = TestBed.inject(ExplorationStatesService);
    graphDataService = TestBed.inject(GraphDataService);
    parameterMetadataService = TestBed.inject(ParameterMetadataService);
    stateEditorService = TestBed.inject(StateEditorService);

    ngbModal = TestBed.inject(NgbModal);
    pageContextService = TestBed.inject(PageContextService);
    entityVoiceoversService = TestBed.inject(EntityVoiceoversService);
    changeListService = TestBed.inject(ChangeListService);

    spyOn(pageContextService, 'getExplorationId').and.returnValue(
      explorationId
    );
    getUnsetParametersInfo = spyOn(
      parameterMetadataService,
      'getUnsetParametersInfo'
    );
    getUnsetParametersInfo.and.returnValue(parameters);
    spyOn(
      editableExplorationBackendApiService,
      'fetchApplyDraftExplorationAsync'
    ).and.returnValue(Promise.resolve(exploration));
    explorationParamChangesService.savedMemento = [
      ParamChange.createEmpty(changeObjectName).toBackendDict(),
    ];
    spyOnProperty(
      stateEditorService,
      'onUpdateActiveStateIfInEditor'
    ).and.returnValue(mockUpdateActiveStateIfInEditorEventEmitter);
    spyOnProperty(
      conversationFlowService,
      'onPlayerStateChange'
    ).and.returnValue(mockPlayerStateChangeEventEmitter);
    spyOn(explorationEngineService, 'initSettingsFromEditor').and.stub();

    explorationInitStateNameService.savedMemento = 'state';
    explorationParamChangesService.savedMemento = null;
  });

  it('should initialize controller properties after its initialization', fakeAsync(() => {
    spyOn(stateEditorService, 'getActiveStateName').and.returnValue('state');
    spyOn(explorationParamChangesService, 'init').and.stub();
    spyOn(explorationStatesService, 'init').and.stub();
    spyOn(explorationInitStateNameService, 'init').and.stub();
    spyOn(graphDataService, 'recompute').and.stub();
    // This throws "Type 'null' is not assignable to type 'State'."
    // We need to suppress this error because of the need to test validations.
    // @ts-ignore
    spyOn(explorationStatesService, 'getState').and.returnValue(null);
    spyOn(component, 'getManualParamChanges').and.returnValue(
      Promise.resolve([])
    );
    spyOn(component, 'loadPreviewState').and.stub();
    spyOn(ngbModal, 'open').and.returnValue({
      componentInstance: new MockNgbModalRef(),
      result: Promise.resolve(),
    } as NgbModalRef);
    spyOn(entityVoiceoversService, 'fetchEntityVoiceovers').and.resolveTo();

    component.ngOnInit();
    tick();
    flush();

    // Get data from exploration data service.
    expect(component.isExplorationPopulated).toBe(false);
    expect(component.previewWarning).toBe('');

    component.ngOnDestroy();
  }));

  it('should initialize controller properties after its initialization', fakeAsync(() => {
    explorationInitStateNameService.savedMemento = 'state2';
    explorationParamChangesService.savedMemento = null;
    spyOn(stateEditorService, 'getActiveStateName').and.returnValue('state');
    spyOn(explorationParamChangesService, 'init').and.stub();
    spyOn(explorationStatesService, 'init').and.stub();
    spyOn(explorationInitStateNameService, 'init').and.stub();
    spyOn(graphDataService, 'recompute').and.stub();
    // This throws "Type 'null' is not assignable to type 'State'."
    // We need to suppress this error because of the need to test validations.
    // @ts-ignore
    spyOn(explorationStatesService, 'getState').and.returnValue(null);
    spyOn(component, 'getManualParamChanges').and.returnValue(
      Promise.resolve([])
    );
    spyOn(component, 'loadPreviewState').and.stub();
    spyOn(ngbModal, 'open').and.returnValue({
      componentInstance: new MockNgbModalRef(),
      result: Promise.resolve(),
    } as NgbModalRef);
    spyOn(entityVoiceoversService, 'fetchEntityVoiceovers').and.resolveTo();

    component.ngOnInit();
    tick();
    mockUpdateActiveStateIfInEditorEventEmitter.emit('stateName');
    mockPlayerStateChangeEventEmitter.emit();
    tick();
    flush();

    // Get data from exploration data service.
    expect(component.isExplorationPopulated).toBe(false);
    expect(component.previewWarning).toBe('Preview started from "state"');
  }));

  it('should initialize open ngbModal and navigate to mainTab', fakeAsync(() => {
    spyOn(explorationFeaturesService, 'areParametersEnabled').and.returnValue(
      false
    );
    spyOn(routerService, 'navigateToMainTab');
    component.allParams = {};

    expect(component.showParameterSummary()).toBe(false);

    spyOn(ngbModal, 'open').and.returnValue({
      componentInstance: {
        manualParamChanges: null,
      },
      result: Promise.reject(),
    } as NgbModalRef);

    component.loadPreviewState('', '');
    component.showSetParamsModal([], () => {});
    tick();
    tick();
    flush();
    flushMicrotasks();

    expect(ngbModal.open).toHaveBeenCalled();
    expect(routerService.navigateToMainTab).toHaveBeenCalled();
  }));

  it('should getManualParamChanges', fakeAsync(() => {
    spyOn(ngbModal, 'open').and.returnValue({
      componentInstance: {
        manualParamChanges: null,
      },
      result: Promise.resolve(),
    } as NgbModalRef);
    component.getManualParamChanges('state');
    tick();
    flush();

    expect(ngbModal.open).toHaveBeenCalled();
  }));

  it('should exmpty getManualParamChanges', () => {
    spyOn(ngbModal, 'open').and.returnValue({
      componentInstance: {
        manualParamChanges: null,
      },
      result: Promise.resolve(),
    } as NgbModalRef);
    getUnsetParametersInfo.and.returnValue([]);

    component.getManualParamChanges('state').then(value => {
      expect(value).toEqual([]);
    });

    expect(ngbModal.open).not.toHaveBeenCalled();
  });

  it('should reset preview settings', fakeAsync(() => {
    spyOn(component, 'loadPreviewState');
    explorationInitStateNameService.savedMemento = 'state';
    spyOn(numberAttemptsService, 'reset').and.stub();
    spyOn(explorationEngineService, 'init').and.callFake(
      (value, value1, value2, value3, value4, value5, callback) => {
        // This throws "Type 'null' is not assignable to type 'State'."
        // We need to suppress this error because of the need to test
        // validations.
        // @ts-ignore
        callback(null, null);
      }
    );

    // Get data from exploration data service and resolve promise in open
    // modal.
    component.previewEmptyStateMessage = 'Previous card guidance';
    component.resetPreview();
    expect(component.previewEmptyStateMessage).toBe('');
    tick(300);
    flush();

    expect(component.loadPreviewState).toHaveBeenCalled();
  }));

  it('should check new lesson player feature flag is enabled', () => {
    mockPlatformFeatureService.status.NewLessonPlayer.isEnabled = true;
    expect(component.isNewLessonPlayerEnabled()).toBe(true);
  });

  it('should be able to update voiceover with the active change list', fakeAsync(() => {
    let voiceover1: VoiceoverBackendDict = {
      filename: 'b.mp3',
      file_size_bytes: 100000,
      needs_update: false,
      duration_secs: 12.0,
    };

    let changeDicts = [
      {
        cmd: 'update_voiceovers',
        language_accent_code: 'en-US',
        content_id: 'content_id_1',
        voiceovers: {
          manual: voiceover1,
        },
      },
      {
        cmd: 'update_voiceovers',
        language_accent_code: 'en-US',
        content_id: 'content_id_2',
        voiceovers: {},
      },
    ];

    spyOn(changeListService, 'getVoiceoverChangeList').and.returnValue(
      changeDicts
    );

    spyOn(
      entityVoiceoversService,
      'getEntityVoiceoversByLanguageAccentCode'
    ).and.returnValue(undefined);

    spyOn(entityVoiceoversService, 'addEntityVoiceovers');

    component.updateManualVoiceoverWithChangeList();
    flush();
    discardPeriodicTasks();

    expect(entityVoiceoversService.addEntityVoiceovers).toHaveBeenCalled();
  }));

  describe('incomplete card guidance', () => {
    let playerPositionService: PlayerPositionService;
    let getDisplayedCardSpy: jasmine.Spy;

    const setPreviewCard = (
      name: string,
      html: string,
      interactionId: InteractionSpecsKey | null,
      renderedHtml: string = html
    ): void => {
      const state = explorationStatesService.getState(name);
      state.content.html = html;
      state.interaction.id = interactionId;
      explorationStatesService.setState(name, state);
      conversationFlowService.setDisplayedCard(
        StateCard.createNewCard(
          name,
          renderedHtml,
          '',
          state.interaction,
          'content_0'
        )
      );
    };

    beforeEach(() => {
      const introduction = State.createDefaultState(
        'Introduction',
        'content_0',
        'default_outcome_1'
      );
      const second = State.createDefaultState(
        'Second',
        'content_0',
        'default_outcome_1'
      );
      explorationStatesService.init(
        {
          Introduction: introduction.toBackendDict(),
          Second: second.toBackendDict(),
        },
        false
      );
      setPreviewCard('Introduction', '', null);
      getDisplayedCardSpy = spyOn(
        conversationFlowService,
        'getDisplayedCard'
      ).and.callThrough();
      playerPositionService = TestBed.inject(PlayerPositionService);
      mockPlatformFeatureService.status.NewLessonPlayer.isEnabled = false;
      // Keep asynchronous page loading pending to isolate the real template.
      spyOn(
        TestBed.inject(ExplorationDataService),
        'getDataAsync'
      ).and.returnValue(new Promise<ExplorationBackendDict>(() => {}));
    });

    afterEach(() => {
      fixture.destroy();
      mockPlatformFeatureService.status.NewLessonPlayer.isEnabled = false;
    });

    const configurations: {
      description: string;
      html: string;
      interactionId: InteractionSpecsKey | null;
      message: string;
    }[] = [
      {
        description: 'both content and interaction are missing',
        html: '',
        interactionId: null,
        message: 'I18N_PREVIEW_TAB_MISSING_CONTENT_AND_INTERACTION',
      },
      {
        description: 'only interaction is missing',
        html: '<p>Preview content</p>',
        interactionId: null,
        message: 'I18N_PREVIEW_TAB_MISSING_INTERACTION',
      },
      {
        description: 'only content is missing',
        html: '',
        interactionId: 'Continue',
        message: 'I18N_PREVIEW_TAB_MISSING_CONTENT',
      },
      {
        description: 'the card is complete',
        html: '<p>Preview content</p>',
        interactionId: 'Continue',
        message: '',
      },
    ];
    for (const configuration of configurations) {
      it('should show guidance when ' + configuration.description, () => {
        setPreviewCard(
          'Introduction',
          configuration.html,
          configuration.interactionId
        );
        component.updatePreviewEmptyStateMessage();
        expect(component.previewEmptyStateMessage).toBe(configuration.message);
      });
    }

    for (const html of [
      '   ',
      '<p></p>',
      '<p><br></p>',
      '<p><strong> </strong></p>',
      '<p>&nbsp;&#160;\u200B\u2060\uFEFF</p>',
    ]) {
      it('should recognize empty formatting in ' + html, () => {
        setPreviewCard('Introduction', html, 'Continue');
        component.updatePreviewEmptyStateMessage();
        expect(component.previewEmptyStateMessage).toBe(
          'I18N_PREVIEW_TAB_MISSING_CONTENT'
        );
      });
    }

    for (const componentName of [
      'image',
      'math',
      'video',
      'tabs',
      'collapsible',
      'link',
      'skillreview',
      'workedexample',
    ]) {
      it('should preserve ' + componentName + '-only content', () => {
        setPreviewCard(
          'Introduction',
          '<oppia-noninteractive-' +
            componentName +
            '></oppia-noninteractive-' +
            componentName +
            '>',
          'Continue'
        );
        component.updatePreviewEmptyStateMessage();
        expect(component.previewEmptyStateMessage).toBe('');
      });
    }

    it('should preserve literal quotes and entity-encoded text', () => {
      setPreviewCard('Introduction', '<p>&quot;&lt;</p>', 'Continue');
      component.updatePreviewEmptyStateMessage();
      expect(component.previewEmptyStateMessage).toBe('');
    });

    it('should inspect authored parameters even when they render empty', () => {
      setPreviewCard('Introduction', '<p>{{greeting}}</p>', 'Continue', '');
      component.updatePreviewEmptyStateMessage();
      expect(component.previewEmptyStateMessage).toBe('');
    });

    it('should recognize terminal interactions as configured', () => {
      setPreviewCard('Introduction', '', 'EndExploration');
      component.updatePreviewEmptyStateMessage();
      expect(component.previewEmptyStateMessage).toBe(
        'I18N_PREVIEW_TAB_MISSING_CONTENT'
      );
      setPreviewCard('Introduction', '<p>Finished</p>', 'EndExploration');
      component.updatePreviewEmptyStateMessage();
      expect(component.previewEmptyStateMessage).toBe('');
    });

    it('should clear stale guidance when a displayed card is unavailable', () => {
      component.previewEmptyStateMessage = 'Previous guidance';
      getDisplayedCardSpy.and.stub();
      component.updatePreviewEmptyStateMessage();
      expect(component.previewEmptyStateMessage).toBe('');
    });

    it('should clear stale guidance before states initialize', () => {
      component.previewEmptyStateMessage = 'Previous guidance';
      spyOn(explorationStatesService, 'isInitialized').and.returnValue(false);
      component.updatePreviewEmptyStateMessage();
      expect(component.previewEmptyStateMessage).toBe('');
    });

    for (const name of ['', 'Removed state']) {
      it('should ignore cards without an authored state: ' + name, () => {
        component.previewEmptyStateMessage = 'Previous guidance';
        const state = explorationStatesService.getState('Introduction');
        conversationFlowService.setDisplayedCard(
          StateCard.createNewCard(name, '', '', state.interaction, 'content_0')
        );
        component.updatePreviewEmptyStateMessage();
        expect(component.previewEmptyStateMessage).toBe('');
      });
    }

    it('should wait for the first displayed card during initialization', () => {
      getDisplayedCardSpy.and.stub();
      fixture.detectChanges();
      expect(component.previewEmptyStateMessage).toBe('');
      getDisplayedCardSpy.and.callThrough();
      playerPositionService.onActiveCardChanged.emit();
      expect(component.previewEmptyStateMessage).toBe(
        'I18N_PREVIEW_TAB_MISSING_CONTENT_AND_INTERACTION'
      );
    });

    it('should follow forward and backward displayed-card navigation', () => {
      fixture.detectChanges();
      playerPositionService.onActiveCardChanged.emit();
      expect(component.previewEmptyStateMessage).toBe(
        'I18N_PREVIEW_TAB_MISSING_CONTENT_AND_INTERACTION'
      );
      setPreviewCard('Second', '<p>Second card</p>', 'Continue');
      playerPositionService.onActiveCardChanged.emit();
      expect(component.previewEmptyStateMessage).toBe('');
      setPreviewCard('Introduction', '', null);
      playerPositionService.onActiveCardChanged.emit();
      expect(component.previewEmptyStateMessage).toBe(
        'I18N_PREVIEW_TAB_MISSING_CONTENT_AND_INTERACTION'
      );
    });

    it('should unsubscribe when the preview is destroyed', () => {
      fixture.detectChanges();
      fixture.destroy();
      playerPositionService.onActiveCardChanged.emit();
      expect(component.previewEmptyStateMessage).toBe('');
    });

    for (const newPlayerIsEnabled of [false, true]) {
      it(
        'should preserve warnings and the selected skin: ' + newPlayerIsEnabled,
        () => {
          mockPlatformFeatureService.status.NewLessonPlayer.isEnabled =
            newPlayerIsEnabled;
          fixture.detectChanges();
          component.isExplorationPopulated = true;
          component.voiceoversAreLoaded = true;
          component.previewWarning = 'Preview started from "Second"';
          playerPositionService.onActiveCardChanged.emit();
          fixture.detectChanges();
          const element: HTMLElement = fixture.nativeElement;
          expect(
            element.querySelector('.e2e-test-preview-empty-state-message')
              ?.textContent
          ).toContain('I18N_PREVIEW_TAB_MISSING_CONTENT_AND_INTERACTION');
          expect(
            element.querySelector('[role="status"]')?.textContent
          ).toContain('Preview started from "Second"');
          expect(
            element.querySelector('oppia-conversation-skin') !== null
          ).toBe(!newPlayerIsEnabled);
          expect(
            element.querySelector('oppia-new-conversation-skin') !== null
          ).toBe(newPlayerIsEnabled);
          expect(
            element.querySelector('.oppia-preview-state-warning-new-player') !==
              null
          ).toBe(newPlayerIsEnabled);
          setPreviewCard('Introduction', '<p>Ready</p>', 'Continue');
          playerPositionService.onActiveCardChanged.emit();
          fixture.detectChanges();
          expect(
            element.querySelector('.e2e-test-preview-empty-state-message')
          ).toBeNull();
          expect(
            element.querySelector('[role="status"]')?.textContent
          ).toContain('Preview started from "Second"');
          expect(
            element.querySelector('.preview-conversation-skin-with-warning') !==
              null
          ).toBe(newPlayerIsEnabled);
          component.previewWarning = '';
          fixture.detectChanges();
          expect(
            element.querySelector('.oppia-preview-state-warning')
          ).toBeNull();
          expect(
            element.querySelector('[role="status"]')?.textContent?.trim()
          ).toBe('');
          expect(
            element.querySelector('.preview-conversation-skin-with-warning')
          ).toBeNull();
          setPreviewCard('Introduction', '', null);
          playerPositionService.onActiveCardChanged.emit();
          fixture.detectChanges();
          expect(
            element.querySelector('.preview-conversation-skin-with-warning') !==
              null
          ).toBe(newPlayerIsEnabled);
        }
      );
    }
  });
});
