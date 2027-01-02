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
import {EntityTranslationsService} from 'services/entity-translations.services';
import {EntityTranslation} from 'domain/translation/entity-translation.model';
import {HtmlEscaperService} from 'services/html-escaper.service';
import {I18nLanguageCodeService} from 'services/i18n-language-code.service';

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
  let exploration: ExplorationBackendDict = {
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

    component.previewEmptyStateMessage = 'Previous card guidance';
    component.resetPreview();
    expect(component.previewEmptyStateMessage).toBe('');
    tick(300);
    flush();

    expect(explorationEngineService.init).toHaveBeenCalledWith(
      explorationWithLanguages,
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

    const richTextComponents: {
      name: string;
      customizationArgs: {[name: string]: Object};
    }[] = [
      {
        name: 'image',
        customizationArgs: {
          filepath: 'image_20261128_120000.png',
          caption: '',
          alt: 'A sample diagram',
        },
      },
      {
        name: 'math',
        customizationArgs: {
          math_content: {
            raw_latex: 'x^2',
            svg_filename:
              'mathImg_20261128_abc_height_2_width_3_vertical_0.svg',
          },
        },
      },
      {
        name: 'video',
        customizationArgs: {
          video_id: 'Ntcw0H0hwPU',
          start: 0,
          end: 0,
          autoplay: false,
        },
      },
      {
        name: 'tabs',
        customizationArgs: {
          tab_contents: [{title: 'Example', content: '<p>Tab content</p>'}],
        },
      },
      {
        name: 'collapsible',
        customizationArgs: {heading: 'Example', content: '<p>Details</p>'},
      },
      {
        name: 'link',
        customizationArgs: {url: 'https://www.oppia.org', text: 'Oppia'},
      },
      {
        name: 'skillreview',
        customizationArgs: {skill_id: 'abcdefghijkl', text: 'Review skill'},
      },
      {
        name: 'workedexample',
        customizationArgs: {
          question: '<p>What is 1 + 1?</p>',
          answer: '<p>2</p>',
        },
      },
    ];
    for (const richTextComponent of richTextComponents) {
      it('should preserve ' + richTextComponent.name + '-only content', () => {
        const htmlEscaperService = TestBed.inject(HtmlEscaperService);
        const attributes = Object.entries(richTextComponent.customizationArgs)
          .map(
            ([name, value]) =>
              name +
              '-with-value="' +
              htmlEscaperService.objToEscapedJson(value) +
              '"'
          )
          .join(' ');
        const tag = 'oppia-noninteractive-' + richTextComponent.name;
        setPreviewCard(
          'Introduction',
          '<' + tag + ' ' + attributes + '></' + tag + '>',
          'Continue'
        );
        component.updatePreviewEmptyStateMessage();
        expect(component.previewEmptyStateMessage).toBe('');
      });
    }

    for (const html of [
      '<oppia-noninteractive-image></oppia-noninteractive-image>',
      '<oppia-noninteractive-video></oppia-noninteractive-video>',
      '<oppia-noninteractive-tabs></oppia-noninteractive-tabs>',
    ]) {
      it(
        'should leave malformed component validation to the editor: ' + html,
        () => {
          setPreviewCard('Introduction', html, 'Continue');
          component.updatePreviewEmptyStateMessage();
          expect(component.previewEmptyStateMessage).toBe('');
        }
      );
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

    it('should preserve dismissal for repeated unchanged-card events', () => {
      fixture.detectChanges();
      playerPositionService.onActiveCardChanged.emit();
      component.dismissPreviewEmptyStateMessage();
      const stateBefore = explorationStatesService
        .getState('Introduction')
        .toBackendDict();
      playerPositionService.onActiveCardChanged.emit();
      playerPositionService.onActiveCardChanged.emit();
      expect(component.previewEmptyStateMessage).toBe('');
      expect(
        explorationStatesService.getState('Introduction').toBackendDict()
      ).toEqual(stateBefore);
    });

    it('should restore guidance on forward and backward navigation', () => {
      fixture.detectChanges();
      playerPositionService.onActiveCardChanged.emit();
      component.dismissPreviewEmptyStateMessage();
      const firstCard = conversationFlowService.getDisplayedCard();
      setPreviewCard('Second', '<p>Second card</p>', null);
      playerPositionService.onActiveCardChanged.emit();
      expect(component.previewEmptyStateMessage).toBe(
        'I18N_PREVIEW_TAB_MISSING_INTERACTION'
      );
      component.dismissPreviewEmptyStateMessage();
      conversationFlowService.setDisplayedCard(firstCard);
      playerPositionService.onActiveCardChanged.emit();
      expect(component.previewEmptyStateMessage).toBe(
        'I18N_PREVIEW_TAB_MISSING_CONTENT_AND_INTERACTION'
      );
    });

    it('should restore guidance for another card visiting the same state', () => {
      fixture.detectChanges();
      playerPositionService.onActiveCardChanged.emit();
      component.dismissPreviewEmptyStateMessage();
      setPreviewCard('Introduction', '', null);
      playerPositionService.onActiveCardChanged.emit();
      expect(component.previewEmptyStateMessage).toBe(
        'I18N_PREVIEW_TAB_MISSING_CONTENT_AND_INTERACTION'
      );
    });

    it('should recompute guidance after content and interaction edits', () => {
      fixture.detectChanges();
      setPreviewCard('Introduction', '<p>Ready</p>', 'Continue');
      playerPositionService.onActiveCardChanged.emit();
      expect(component.previewEmptyStateMessage).toBe('');
      const state = explorationStatesService.getState('Introduction');
      const card = conversationFlowService.getDisplayedCard();
      const saveConfiguration = (): void => {
        explorationStatesService.setState('Introduction', state);
        card.getInteraction().id = state.interaction.id;
        playerPositionService.onActiveCardChanged.emit();
      };
      state.content.html = '';
      saveConfiguration();
      expect(component.previewEmptyStateMessage).toBe(
        'I18N_PREVIEW_TAB_MISSING_CONTENT'
      );
      component.dismissPreviewEmptyStateMessage();
      state.content.html = '<p>Restored</p>';
      saveConfiguration();
      expect(component.previewEmptyStateMessage).toBe('');
      state.interaction.id = null;
      saveConfiguration();
      expect(component.previewEmptyStateMessage).toBe(
        'I18N_PREVIEW_TAB_MISSING_INTERACTION'
      );
      component.dismissPreviewEmptyStateMessage();
      state.content.html = '';
      saveConfiguration();
      expect(component.previewEmptyStateMessage).toBe(
        'I18N_PREVIEW_TAB_MISSING_CONTENT_AND_INTERACTION'
      );
      state.interaction.id = 'Continue';
      saveConfiguration();
      expect(component.previewEmptyStateMessage).toBe(
        'I18N_PREVIEW_TAB_MISSING_CONTENT'
      );
      component.dismissPreviewEmptyStateMessage();
      state.interaction.confirmedUnclassifiedAnswers.push('An authored answer');
      saveConfiguration();
      expect(component.previewEmptyStateMessage).toBe(
        'I18N_PREVIEW_TAB_MISSING_CONTENT'
      );
    });

    it('should clear dismissal during loading and when reopening preview', () => {
      fixture.detectChanges();
      playerPositionService.onActiveCardChanged.emit();
      component.dismissPreviewEmptyStateMessage();
      getDisplayedCardSpy.and.stub();
      playerPositionService.onActiveCardChanged.emit();
      expect(component.previewEmptyStateMessage).toBe('');
      getDisplayedCardSpy.and.callThrough();
      playerPositionService.onActiveCardChanged.emit();
      expect(component.previewEmptyStateMessage).toBe(
        'I18N_PREVIEW_TAB_MISSING_CONTENT_AND_INTERACTION'
      );
      component.dismissPreviewEmptyStateMessage();
      fixture.destroy();
      fixture = TestBed.createComponent(PreviewTabComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();
      playerPositionService.onActiveCardChanged.emit();
      expect(component.previewEmptyStateMessage).toBe(
        'I18N_PREVIEW_TAB_MISSING_CONTENT_AND_INTERACTION'
      );
    });

    it('should recompute initial-card guidance after asynchronous reset', fakeAsync(() => {
      fixture.detectChanges();
      playerPositionService.onActiveCardChanged.emit();
      component.dismissPreviewEmptyStateMessage();
      let finishFetch: (value: typeof exploration) => void = () => {};
      editableExplorationBackendApiService.fetchApplyDraftExplorationAsync.and.returnValue(
        new Promise(resolve => {
          finishFetch = resolve;
        })
      );
      explorationInitStateNameService.savedMemento = 'Introduction';
      spyOn(explorationEngineService, 'init').and.callFake(
        (data, version, state, mode, ids, skills, callback) => callback()
      );
      // Simulate the engine loading its card and publishing the same event
      // as navigation. Keep the component's load and recomputation real.
      explorationEngineService.initSettingsFromEditor.and.callFake(name => {
        expect(name).toBe('Introduction');
        setPreviewCard(name, '<p>Initial card content</p>', null);
        playerPositionService.onActiveCardChanged.emit();
      });
      const loadPreviewStateSpy = spyOn(
        component,
        'loadPreviewState'
      ).and.callThrough();
      const activeCardChangedSpy = spyOn(
        playerPositionService.onActiveCardChanged,
        'emit'
      ).and.callThrough();
      spyOn(numberAttemptsService, 'reset');
      component.previewWarning = 'Preview started from "Second"';
      component.resetPreview();
      expect(component.previewEmptyStateMessage).toBe('');
      expect(component.previewWarning).toBe('');
      expect(component.isExplorationPopulated).toBe(false);
      tick(200);
      expect(loadPreviewStateSpy).not.toHaveBeenCalled();
      expect(component.previewEmptyStateMessage).toBe('');
      finishFetch(exploration);
      flushMicrotasks();
      expect(explorationEngineService.init).toHaveBeenCalled();
      expect(loadPreviewStateSpy).toHaveBeenCalledWith('Introduction', []);
      expect(
        explorationEngineService.initSettingsFromEditor
      ).toHaveBeenCalledWith('Introduction', []);
      expect(conversationFlowService.getDisplayedCard().getStateName()).toBe(
        'Introduction'
      );
      expect(activeCardChangedSpy).toHaveBeenCalledTimes(1);
      expect(component.previewEmptyStateMessage).toBe(
        'I18N_PREVIEW_TAB_MISSING_INTERACTION'
      );
      expect(component.isExplorationPopulated).toBe(true);
      expect(numberAttemptsService.reset).toHaveBeenCalled();
      flush();
    }));

    for (const newPlayerIsEnabled of [false, true]) {
      for (const direction of ['ltr', 'rtl']) {
        it(
          'should dismiss only guidance with ' +
            direction +
            ' and new skin ' +
            newPlayerIsEnabled,
          () => {
            mockPlatformFeatureService.status.NewLessonPlayer.isEnabled =
              newPlayerIsEnabled;
            spyOn(
              TestBed.inject(I18nLanguageCodeService),
              'getCurrentLanguageDirection'
            ).and.returnValue(direction);
            fixture.detectChanges();
            component.isExplorationPopulated = true;
            component.voiceoversAreLoaded = true;
            component.previewWarning = 'Preview started from "Second"';
            playerPositionService.onActiveCardChanged.emit();
            fixture.detectChanges();
            const element: HTMLElement = fixture.nativeElement;
            const notice = element.querySelector(
              '.oppia-preview-state-warning'
            );
            expect(notice.getAttribute('dir')).toBe(direction);
            expect(notice.querySelector('span').getAttribute('dir')).toBe(
              'auto'
            );
            const liveRegion: HTMLElement =
              element.querySelector('[role="status"]');
            const button: HTMLButtonElement = element.querySelector(
              '.e2e-test-dismiss-preview-guidance'
            );
            expect(button.type).toBe('button');
            expect(button.getAttribute('aria-label')).toBe(
              'I18N_PREVIEW_TAB_DISMISS_GUIDANCE'
            );
            // Only the guidance text is announced as a status update.
            expect(element.querySelectorAll('[role="status"]').length).toBe(1);
            expect(liveRegion.tagName).toBe('SPAN');
            expect(liveRegion.getAttribute('aria-atomic')).toBe('true');
            expect(liveRegion.textContent).toContain(
              'I18N_PREVIEW_TAB_MISSING_CONTENT_AND_INTERACTION'
            );
            expect(liveRegion.textContent).not.toContain(
              'Preview started from "Second"'
            );
            expect(liveRegion.contains(button)).toBe(false);
            expect(liveRegion.querySelector('button')).toBeNull();
            expect(notice.textContent).toContain(
              'Preview started from "Second"'
            );
            button.click();
            fixture.detectChanges();
            expect(
              element.querySelector('.e2e-test-preview-empty-state-message')
            ).toBeNull();
            // The live region stays mounted so later guidance is announced.
            expect(element.querySelector('[role="status"]')).toBe(liveRegion);
            expect(liveRegion.textContent).toBe('');
            expect(notice.textContent).toContain(
              'Preview started from "Second"'
            );
            playerPositionService.onActiveCardChanged.emit();
            fixture.detectChanges();
            expect(
              element.querySelector('.e2e-test-dismiss-preview-guidance')
            ).toBeNull();
            component.previewWarning = '';
            fixture.detectChanges();
            expect(
              element.querySelector('.oppia-preview-state-warning')
            ).toBeNull();
          }
        );
      }
    }

    it('should keep one live region mounted across guidance updates', () => {
      fixture.detectChanges();
      const element: HTMLElement = fixture.nativeElement;
      const liveRegion: HTMLElement = element.querySelector('[role="status"]');

      // The region must exist before the first message so that the message is
      // inserted into an already-mounted live region.
      expect(liveRegion).not.toBeNull();
      expect(liveRegion.tagName).toBe('SPAN');
      expect(liveRegion.getAttribute('aria-atomic')).toBe('true');
      expect(liveRegion.getAttribute('dir')).toBe('auto');
      expect(liveRegion.textContent).toBe('');
      expect(element.querySelectorAll('[role="status"]').length).toBe(1);

      component.isExplorationPopulated = true;
      component.voiceoversAreLoaded = true;
      playerPositionService.onActiveCardChanged.emit();
      fixture.detectChanges();
      expect(element.querySelector('[role="status"]')).toBe(liveRegion);
      expect(liveRegion.textContent).toContain(
        'I18N_PREVIEW_TAB_MISSING_CONTENT_AND_INTERACTION'
      );
      const notice: HTMLElement = element.querySelector(
        '.oppia-preview-state-warning'
      );
      expect(notice.contains(liveRegion)).toBe(false);
      expect(notice.querySelectorAll('[role="status"]').length).toBe(0);

      // A new message for the same card reuses the mounted region.
      setPreviewCard('Introduction', '<p>Preview content</p>', null);
      playerPositionService.onActiveCardChanged.emit();
      fixture.detectChanges();
      expect(element.querySelector('[role="status"]')).toBe(liveRegion);
      expect(liveRegion.textContent).toContain(
        'I18N_PREVIEW_TAB_MISSING_INTERACTION'
      );
      expect(liveRegion.textContent).not.toContain(
        'I18N_PREVIEW_TAB_MISSING_CONTENT_AND_INTERACTION'
      );
    });

    it('should provide at least a 24px target for the dismiss button', () => {
      mockPlatformFeatureService.status.NewLessonPlayer.isEnabled = true;
      fixture.detectChanges();
      component.isExplorationPopulated = true;
      component.voiceoversAreLoaded = true;
      playerPositionService.onActiveCardChanged.emit();
      fixture.detectChanges();
      const element: HTMLElement = fixture.nativeElement;
      const button: HTMLButtonElement = element.querySelector(
        '.e2e-test-dismiss-preview-guidance'
      );
      const buttonRect = button.getBoundingClientRect();
      expect(buttonRect.width).toBeGreaterThanOrEqual(24);
      expect(buttonRect.height).toBeGreaterThanOrEqual(24);
      expect(window.getComputedStyle(button).backgroundSize).toBe('12px 12px');
    });

    it('should keep wrapped guidance and its dismiss control in flow', () => {
      mockPlatformFeatureService.status.NewLessonPlayer.isEnabled = true;
      fixture.detectChanges();
      component.isExplorationPopulated = true;
      component.voiceoversAreLoaded = true;
      fixture.detectChanges();
      const element: HTMLElement = fixture.nativeElement;
      const longGuidance =
        'This guidance message is intentionally long so that it wraps ' +
        'across multiple lines inside the preview notice container.';
      component.previewEmptyStateMessage = longGuidance;
      fixture.detectChanges();
      const guidance: HTMLElement = element.querySelector(
        '.e2e-test-preview-empty-state-message'
      );
      const visibleText: HTMLElement = guidance.querySelector('span');
      const liveRegion: HTMLElement = element.querySelector('[role="status"]');
      expect(visibleText.textContent).toBe(longGuidance);
      expect(visibleText.getAttribute('aria-hidden')).toBe('true');
      expect(window.getComputedStyle(visibleText).overflowWrap).toBe(
        'anywhere'
      );
      expect(liveRegion.textContent).toBe(longGuidance);
      expect(
        guidance.querySelector('.e2e-test-dismiss-preview-guidance')
      ).not.toBeNull();
    });

    for (const newPlayerIsEnabled of [false, true]) {
      it(
        'should keep a stable preview layout with new skin ' +
          newPlayerIsEnabled,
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
          const container: HTMLElement = element.querySelector(
            '.oppia-preview-tab-container'
          );
          const content: HTMLElement = element.querySelector(
            '.oppia-preview-content'
          );
          const notice: HTMLElement = element.querySelector(
            '.oppia-preview-state-warning'
          );
          const restart: HTMLElement = element.querySelector(
            '.oppia-preview-bottom-right-container'
          );
          expect(
            container.classList.contains(
              'oppia-preview-tab-container-new-player'
            )
          ).toBe(newPlayerIsEnabled);
          expect(
            element.querySelector('oppia-conversation-skin') !== null
          ).toBe(!newPlayerIsEnabled);
          expect(
            element.querySelector('.preview-conversation-skin') !== null
          ).toBe(newPlayerIsEnabled);
          expect(restart.parentElement).toBe(container);
          expect(content.contains(notice)).toBe(true);
          expect(content.contains(restart)).toBe(false);
          if (newPlayerIsEnabled) {
            const containerStyle = window.getComputedStyle(container);
            expect(containerStyle.position).toBe('fixed');
            expect(containerStyle.display).toBe('grid');
            expect(window.getComputedStyle(content).display).toBe('flex');
            const skin: HTMLElement = element.querySelector(
              '.preview-conversation-skin'
            );
            expect(window.getComputedStyle(skin).position).not.toBe('fixed');
            expect(window.getComputedStyle(restart).position).toBe('static');
            expect(restart.getBoundingClientRect().bottom).toBeLessThanOrEqual(
              notice.getBoundingClientRect().top
            );
          } else {
            expect(window.getComputedStyle(restart).position).toBe('fixed');
          }
        }
      );
    }

    for (const newPlayerIsEnabled of [false, true]) {
      it(
        'should transfer focus to restart when dismissing guidance with new skin ' +
          newPlayerIsEnabled,
        () => {
          mockPlatformFeatureService.status.NewLessonPlayer.isEnabled =
            newPlayerIsEnabled;
          fixture.detectChanges();
          component.isExplorationPopulated = true;
          component.voiceoversAreLoaded = true;
          playerPositionService.onActiveCardChanged.emit();
          fixture.detectChanges();

          const element: HTMLElement = fixture.nativeElement;
          const dismissButton = element.querySelector<HTMLButtonElement>(
            '.e2e-test-dismiss-preview-guidance'
          );
          const restartButton = element.querySelector<HTMLButtonElement>(
            '.e2e-test-preview-restart-button'
          );
          dismissButton.focus();
          expect(document.activeElement).toBe(dismissButton);

          dismissButton.click();
          fixture.detectChanges();

          expect(dismissButton.isConnected).toBeFalse();
          expect(document.activeElement).toBe(restartButton);
        }
      );

      it(
        'should keep restart clear after dismissing guidance with new skin ' +
          newPlayerIsEnabled,
        () => {
          mockPlatformFeatureService.status.NewLessonPlayer.isEnabled =
            newPlayerIsEnabled;
          fixture.detectChanges();
          component.isExplorationPopulated = true;
          component.voiceoversAreLoaded = true;
          playerPositionService.onActiveCardChanged.emit();
          fixture.detectChanges();
          const element: HTMLElement = fixture.nativeElement;
          const button: HTMLButtonElement = element.querySelector(
            '.e2e-test-dismiss-preview-guidance'
          );
          button.click();
          fixture.detectChanges();
          expect(
            element.querySelector('.oppia-preview-state-warning')
          ).toBeNull();
          const container: HTMLElement = element.querySelector(
            '.oppia-preview-tab-container'
          );
          expect(
            container.classList.contains(
              'oppia-preview-tab-container-new-player'
            )
          ).toBe(newPlayerIsEnabled);
          const previewSkin: HTMLElement = element.querySelector(
            '.preview-conversation-skin'
          );
          expect(previewSkin !== null).toBe(newPlayerIsEnabled);
          if (newPlayerIsEnabled) {
            expect(window.getComputedStyle(container).position).toBe('fixed');
            expect(window.getComputedStyle(previewSkin).position).not.toBe(
              'fixed'
            );
            const restart: HTMLElement = element.querySelector(
              '.oppia-preview-bottom-right-container'
            );
            expect(restart.getBoundingClientRect().bottom).toBeLessThanOrEqual(
              previewSkin.getBoundingClientRect().top
            );
          }
          setPreviewCard('Introduction', '<p>Ready</p>', 'Continue');
          playerPositionService.onActiveCardChanged.emit();
          fixture.detectChanges();
          expect(
            element.querySelector('.e2e-test-preview-empty-state-message')
          ).toBeNull();
          expect(
            container.classList.contains(
              'oppia-preview-tab-container-new-player'
            )
          ).toBe(newPlayerIsEnabled);
        }
      );
    }

    it(
      'should bound and scroll a long parameter summary without hiding ' +
        'the restart control',
      () => {
        spyOn(
          explorationFeaturesService,
          'areParametersEnabled'
        ).and.returnValue(true);
        mockPlatformFeatureService.status.NewLessonPlayer.isEnabled = true;
        for (let index = 0; index < 80; index++) {
          component.allParams['parameter' + index] = 'value' + index;
        }
        fixture.detectChanges();
        component.isExplorationPopulated = true;
        component.voiceoversAreLoaded = true;
        playerPositionService.onActiveCardChanged.emit();
        fixture.detectChanges();

        const element: HTMLElement = fixture.nativeElement;
        const container: HTMLElement = element.querySelector(
          '.oppia-preview-tab-container'
        );
        const summary: HTMLElement = element.querySelector(
          '.oppia-parameter-summary'
        );
        const restart: HTMLElement = element.querySelector(
          '.oppia-preview-bottom-right-container'
        );
        const restartButton: HTMLElement = element.querySelector(
          '.e2e-test-preview-restart-button'
        );
        const notice: HTMLElement = element.querySelector(
          '.oppia-preview-state-warning'
        );

        expect(summary).not.toBeNull();
        expect(summary.querySelectorAll('tr').length).toBe(80);
        const summaryStyle = window.getComputedStyle(summary);
        expect(summaryStyle.overflowY).toBe('auto');
        const maxHeight = parseFloat(summaryStyle.maxHeight);
        expect(maxHeight).toBeGreaterThan(0);

        // Measure 30vh without relying on window dimensions mocked by other specs.
        const viewportHeightProbe = document.createElement('div');
        viewportHeightProbe.style.position = 'fixed';
        viewportHeightProbe.style.height = '30vh';
        document.body.appendChild(viewportHeightProbe);
        const expectedMaxHeight =
          viewportHeightProbe.getBoundingClientRect().height;
        viewportHeightProbe.remove();
        expect(maxHeight).toBeCloseTo(expectedMaxHeight, 1);

        const summaryRect = summary.getBoundingClientRect();
        expect(summaryRect.height).toBeLessThanOrEqual(maxHeight + 1);
        // Every parameter remains reachable by scrolling inside the summary.
        expect(summary.scrollHeight).toBeGreaterThan(summary.clientHeight);
        summary.scrollTop = summary.scrollHeight;
        expect(summary.scrollTop).toBeGreaterThan(0);
        // Neither the summary nor the restart control overlaps the guidance.
        expect(summaryRect.bottom).toBeLessThanOrEqual(
          notice.getBoundingClientRect().top
        );
        expect(restart.getBoundingClientRect().bottom).toBeLessThanOrEqual(
          notice.getBoundingClientRect().top
        );
        // The restart button stays inside the visible preview region.
        expect(
          restartButton.getBoundingClientRect().top
        ).toBeGreaterThanOrEqual(container.getBoundingClientRect().top);
        expect(
          restartButton.getBoundingClientRect().bottom
        ).toBeLessThanOrEqual(container.getBoundingClientRect().bottom);

        // The old lesson player keeps its previous unbounded summary.
        mockPlatformFeatureService.status.NewLessonPlayer.isEnabled = false;
        fixture.detectChanges();
        expect(window.getComputedStyle(summary).maxHeight).toBe('none');
        expect(window.getComputedStyle(restart).position).toBe('fixed');
      }
    );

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
          const warning: HTMLElement = element.querySelector(
            '.oppia-preview-state-warning'
          );
          const liveRegion: HTMLElement =
            element.querySelector('[role="status"]');
          expect(
            element.querySelector('.e2e-test-preview-empty-state-message')
              ?.textContent
          ).toContain('I18N_PREVIEW_TAB_MISSING_CONTENT_AND_INTERACTION');
          expect(warning.textContent).toContain(
            'Preview started from "Second"'
          );
          expect(liveRegion.textContent).toContain(
            'I18N_PREVIEW_TAB_MISSING_CONTENT_AND_INTERACTION'
          );
          expect(liveRegion.textContent).not.toContain(
            'Preview started from "Second"'
          );
          expect(
            element.querySelector('oppia-conversation-skin') !== null
          ).toBe(!newPlayerIsEnabled);
          expect(
            element.querySelector('oppia-new-conversation-skin') !== null
          ).toBe(newPlayerIsEnabled);
          expect(
            element
              .querySelector('.oppia-preview-tab-container')
              .classList.contains('oppia-preview-tab-container-new-player')
          ).toBe(newPlayerIsEnabled);
          setPreviewCard('Introduction', '<p>Ready</p>', 'Continue');
          playerPositionService.onActiveCardChanged.emit();
          fixture.detectChanges();
          expect(
            element.querySelector('.e2e-test-preview-empty-state-message')
          ).toBeNull();
          expect(
            element.querySelector('.oppia-preview-state-warning').textContent
          ).toContain('Preview started from "Second"');
          expect(element.querySelector('[role="status"]')).toBe(liveRegion);
          expect(liveRegion.textContent).toBe('');
          expect(
            element
              .querySelector('.oppia-preview-tab-container')
              .classList.contains('oppia-preview-tab-container-new-player')
          ).toBe(newPlayerIsEnabled);
          component.previewWarning = '';
          fixture.detectChanges();
          expect(
            element.querySelector('.oppia-preview-state-warning')
          ).toBeNull();
          expect(element.querySelector('[role="status"]')).toBe(liveRegion);
          expect(liveRegion.textContent).toBe('');
          expect(
            element
              .querySelector('.oppia-preview-tab-container')
              .classList.contains('oppia-preview-tab-container-new-player')
          ).toBe(newPlayerIsEnabled);
          // Changing the previewed card re-evaluates and restores guidance.
          setPreviewCard('Introduction', '', null);
          playerPositionService.onActiveCardChanged.emit();
          fixture.detectChanges();
          expect(
            element.querySelector('.e2e-test-preview-empty-state-message')
              ?.textContent
          ).toContain('I18N_PREVIEW_TAB_MISSING_CONTENT_AND_INTERACTION');
          expect(
            element.querySelector('[role="status"]')?.textContent
          ).toContain('I18N_PREVIEW_TAB_MISSING_CONTENT_AND_INTERACTION');
          expect(element.querySelector('[role="status"] button')).toBeNull();
        }
      );
    }
  });
});
