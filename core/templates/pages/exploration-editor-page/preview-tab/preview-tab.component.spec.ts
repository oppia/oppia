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
import {ExplorationBackendDict} from 'domain/exploration/exploration.model';
import {ExplorationChange} from 'domain/exploration/exploration-draft.model';
import {ParamChange} from 'domain/exploration/param-change.model';
import {State} from 'domain/state/state.model';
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
import {EntityTranslationsService} from 'services/entity-translations.services';
import {EntityTranslation} from 'domain/translation/entity-translation.model';
import {
  createEditableExplorationFromBackendDict,
  EditableExplorationBackendDict,
  EditableExplorationBackendResponse,
} from 'domain/exploration/editable-exploration.model';
import {UrlInterpolationService} from 'domain/utilities/url-interpolation.service';
import {LoggerService} from 'services/contextual/logger.service';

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
  let entityTranslationsService: EntityTranslationsService;
  let changeListService: ChangeListService;

  let getUnsetParametersInfo: jasmine.Spy;
  let explorationId = 'exp1';
  let stateName = 'State1';
  let changeObjectName = 'change';
  let exploration: EditableExplorationBackendResponse;
  const explorationBackendDict: EditableExplorationBackendDict = {
    exploration_id: 'exp1',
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
    version: 1,
    next_content_id_index: 5,
    exploration_metadata: {
      title: 'Exploration Title',
      category: 'Algebra',
      objective: 'To learn',
      language_code: 'en',
      tags: [],
      blurb: '',
      author_notes: '',
      states_schema_version: 50,
      init_state_name: stateName,
      param_specs: {},
      param_changes: [],
      auto_tts_enabled: false,
      edits_allowed: true,
    },
    category: 'Algebra',
    objective: 'To learn',
    tags: [],
    rights: {
      owner_names: [],
      editor_names: [],
      voice_artist_names: [],
      viewer_names: [],
      status: 'private',
      cloned_from: null,
      community_owned: false,
      viewable_if_private: true,
    },
    email_preferences: {
      mute_feedback_notifications: false,
      mute_suggestion_notifications: false,
    },
    exploration_is_linked_to_story: false,
    show_state_editor_tutorial_on_load: false,
    show_state_translation_tutorial_on_load: false,
    displayable_language_codes: [],
    preferred_language_codes: [],
    edits_allowed: true,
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
      declarations: [PreviewTabComponent],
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
            getDataAsync: () => Promise.resolve(exploration),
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
    exploration = createEditableExplorationFromBackendDict(
      explorationBackendDict,
      TestBed.inject(LoggerService),
      TestBed.inject(UrlInterpolationService)
    );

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
    entityTranslationsService = TestBed.inject(EntityTranslationsService);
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
  });

  it('should use the shared services initialized by the editor', fakeAsync(() => {
    spyOn(stateEditorService, 'getActiveStateName').and.returnValue('state');
    spyOn(explorationParamChangesService, 'init').and.stub();
    spyOn(explorationStatesService, 'init').and.stub();
    spyOn(explorationInitStateNameService, 'init').and.stub();
    spyOn(graphDataService, 'recompute').and.stub();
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
    expect(explorationParamChangesService.init).not.toHaveBeenCalled();
    expect(explorationStatesService.init).not.toHaveBeenCalled();
    expect(explorationInitStateNameService.init).not.toHaveBeenCalled();
    expect(graphDataService.recompute).not.toHaveBeenCalled();

    component.ngOnDestroy();
  }));

  it('should warn when the preview starts from a different state', fakeAsync(() => {
    explorationInitStateNameService.savedMemento = 'state2';
    spyOn(stateEditorService, 'getActiveStateName').and.returnValue('state');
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

  it('should reset preview settings and retain displayable language codes', fakeAsync(() => {
    spyOn(component, 'loadPreviewState');
    explorationInitStateNameService.savedMemento = 'state';
    spyOn(numberAttemptsService, 'reset').and.stub();

    entityTranslationsService.languageCodeToLatestEntityTranslations = {
      hi: EntityTranslation.createFromBackendDict({
        entity_id: 'exp1',
        entity_type: 'exploration',
        entity_version: 1,
        language_code: 'hi',
        translations: {
          content_id_1: {
            content_value: 'नमस्ते',
            content_format: 'html',
            needs_update: false,
          },
        },
      }),
      fr: EntityTranslation.createFromBackendDict({
        entity_id: 'exp1',
        entity_type: 'exploration',
        entity_version: 1,
        language_code: 'fr',
        translations: {},
      }),
      en: EntityTranslation.createFromBackendDict({
        entity_id: 'exp1',
        entity_type: 'exploration',
        entity_version: 1,
        language_code: 'en',
        translations: {},
      }),
    };

    let explorationWithLanguages = {
      ...exploration,
      version: 2,
      displayable_language_codes: ['es'],
      preferred_language_codes: ['es'],
    };

    (
      editableExplorationBackendApiService.fetchApplyDraftExplorationAsync as jasmine.Spy
    ).and.returnValue(Promise.resolve(explorationWithLanguages));

    spyOn(explorationEngineService, 'init').and.callFake(
      (value, value1, value2, value3, value4, value5, callback) => {
        // This throws "Type 'null' is not assignable to type 'State'."
        // We need to suppress this error because of the need to test
        // validations.
        // @ts-ignore
        callback(null, null);
      }
    );

    component.resetPreview();
    tick(300);
    flush();

    expect(explorationEngineService.init).toHaveBeenCalledWith(
      explorationWithLanguages.exploration,
      0,
      null,
      false,
      ['es'],
      ['es', 'hi'],
      jasmine.any(Function)
    );
    expect(component.loadPreviewState).toHaveBeenCalledWith('state', []);
    expect(numberAttemptsService.reset).toHaveBeenCalled();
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

    let changeDicts: ExplorationChange[] = [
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
});
