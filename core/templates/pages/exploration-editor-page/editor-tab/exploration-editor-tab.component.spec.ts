// Copyright 2014 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Unit tests for the component of the 'State Editor'.
 */

import {EventEmitter, NO_ERRORS_SCHEMA} from '@angular/core';
import {
  fakeAsync,
  TestBed,
  tick,
  flush,
  ComponentFixture,
  waitForAsync,
} from '@angular/core/testing';
import {AnswerGroup} from 'domain/exploration/answer-group.model';
import {ExplorationFeaturesService} from 'services/exploration-features.service';
import {Hint} from 'domain/exploration/hint-object.model';
import {Outcome} from 'domain/exploration/outcome.model';
import {SiteAnalyticsService} from 'services/site-analytics.service';
import {StateCardIsCheckpointService} from 'components/state-editor/state-editor-properties-services/state-card-is-checkpoint.service';
import {StateEditorService} from 'components/state-editor/state-editor-properties-services/state-editor.service';
import {Solution} from 'domain/exploration/solution.model';
import {SubtitledUnicode} from 'domain/exploration/subtitled-unicode.model';
import {FocusManagerService} from 'services/stateful/focus-manager.service';
import {SubtitledHtml} from 'domain/exploration/subtitled-html.model';
import {ExplorationDataService} from '../services/exploration-data.service';
import {GenerateContentIdService} from 'services/generate-content-id.service';
import {EditabilityService} from 'services/editability.service';
import {ExplorationInitStateNameService} from '../services/exploration-init-state-name.service';
import {ExplorationStatesService} from '../services/exploration-states.service';
import {ExplorationWarningsService} from '../services/exploration-warnings.service';
import {RouterService} from '../services/router.service';
import {StateEditorRefreshService} from '../services/state-editor-refresh.service';
import {UserExplorationPermissionsService} from '../services/user-exploration-permissions.service';
import {HttpClientTestingModule} from '@angular/common/http/testing';
import {FormsModule} from '@angular/forms';
import {ExplorationEditorTabComponent} from './exploration-editor-tab.component';
import {ShepherdService} from 'angular-shepherd';
import {Router} from '@angular/router';
import {ExplorationPermissions} from 'domain/exploration/exploration-permissions.model';
import {State, StateBackendDict} from 'domain/state/state.model';
import {Interaction} from 'domain/exploration/interaction.model';
import {PageContextService} from 'services/page-context.service';
import {WindowRef} from 'services/contextual/window-ref.service';
import {ExplorationNextContentIdIndexService} from '../services/exploration-next-content-id-index.service';
import {VersionHistoryService} from '../services/version-history.service';
import {VersionHistoryBackendApiService} from '../services/version-history-backend-api.service';
import {
  FetchSkillResponse,
  SkillBackendApiService,
} from 'domain/skill/skill-backend-api.service';
import {Skill} from 'domain/skill/skill.model';
import {Misconception} from 'domain/skill/misconception.model';
import {AlertsService} from 'services/alerts.service';
import {ChangeListService} from '../services/change-list.service';
import {InteractionData} from 'interactions/customization-args-defs';

describe('Exploration editor tab component', () => {
  let component: ExplorationEditorTabComponent;
  let fixture: ComponentFixture<ExplorationEditorTabComponent>;
  let editabilityService: EditabilityService;
  let explorationFeaturesService: ExplorationFeaturesService;
  let explorationInitStateNameService: ExplorationInitStateNameService;
  let explorationStatesService: ExplorationStatesService;
  let explorationWarningsService: ExplorationWarningsService;
  let routerService: RouterService;
  let siteAnalyticsService: SiteAnalyticsService;
  let stateEditorRefreshService: StateEditorRefreshService;
  let stateCardIsCheckpointService: StateCardIsCheckpointService;
  let stateEditorService: StateEditorService;
  let userExplorationPermissionsService: UserExplorationPermissionsService;
  let focusManagerService: FocusManagerService;
  let pageContextService: PageContextService;
  var generateContentIdService: GenerateContentIdService;
  var explorationNextContentIdIndexService: ExplorationNextContentIdIndexService;
  let mockRefreshStateEditorEventEmitter: EventEmitter<void> | null = null;
  let versionHistoryService: VersionHistoryService;
  let stateObject: StateBackendDict;
  let versionHistoryBackendApiService: VersionHistoryBackendApiService;
  let changeListService: ChangeListService;
  let skillBackendApiService: SkillBackendApiService;
  let alertsService: AlertsService;

  class MockShepherdService {
    defaultStepOptions = {};
    modal = false;
    steps: object[] = [];
    tourObject: {
      on: (eventName: string, cb: () => void) => void;
      start: () => void;
      complete: () => void;
      cancel: () => void;
    } | null = null;

    addSteps(steps: object[]) {
      this.steps = steps;
      this.tourObject = {
        on: (eventName: string, cb: () => void) => {},
        start: () => {},
        complete: () => {},
        cancel: () => {},
      };
    }

    start() {
      this.tourObject?.start();
    }
    complete() {
      this.tourObject?.complete();
    }
    back() {}
    cancel() {
      this.tourObject?.cancel();
    }
  }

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
      addEventListener: (value1: string, value2: () => void) => {},
    };
  }

  class MockRouter {}

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule, FormsModule],
      declarations: [ExplorationEditorTabComponent],
      providers: [
        {
          provide: Router,
          useClass: MockRouter,
        },
        {
          provide: WindowRef,
          useClass: MockWindowRef,
        },
        {
          provide: ShepherdService,
          useClass: MockShepherdService,
        },
        {
          provide: ExplorationDataService,
          useValue: {
            explorationId: 0,
            autosaveChangeListAsync() {
              return;
            },
          },
        },
        VersionHistoryService,
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ExplorationEditorTabComponent);
    component = fixture.componentInstance;

    explorationFeaturesService = TestBed.inject(ExplorationFeaturesService);
    generateContentIdService = TestBed.inject(GenerateContentIdService);
    focusManagerService = TestBed.inject(FocusManagerService);
    stateEditorService = TestBed.inject(StateEditorService);
    stateCardIsCheckpointService = TestBed.inject(StateCardIsCheckpointService);
    editabilityService = TestBed.inject(EditabilityService);
    focusManagerService = TestBed.inject(FocusManagerService);
    explorationInitStateNameService = TestBed.inject(
      ExplorationInitStateNameService
    );
    explorationStatesService = TestBed.inject(ExplorationStatesService);
    explorationWarningsService = TestBed.inject(ExplorationWarningsService);
    routerService = TestBed.inject(RouterService);
    siteAnalyticsService = TestBed.inject(SiteAnalyticsService);
    stateEditorRefreshService = TestBed.inject(StateEditorRefreshService);
    userExplorationPermissionsService = TestBed.inject(
      UserExplorationPermissionsService
    );
    pageContextService = TestBed.inject(PageContextService);
    explorationNextContentIdIndexService = TestBed.inject(
      ExplorationNextContentIdIndexService
    );
    versionHistoryService = TestBed.inject(VersionHistoryService);
    versionHistoryBackendApiService = TestBed.inject(
      VersionHistoryBackendApiService
    );
    skillBackendApiService = TestBed.inject(SkillBackendApiService);
    alertsService = TestBed.inject(AlertsService);
    changeListService = TestBed.inject(ChangeListService);

    mockRefreshStateEditorEventEmitter = new EventEmitter();
    spyOn(pageContextService, 'getExplorationId').and.returnValue(
      'explorationId'
    );
    spyOn(
      stateEditorService,
      'checkEventListenerRegistrationStatus'
    ).and.returnValue(true);
    spyOn(document, 'getElementById').and.returnValue({
      offsetTop: 400,
    } as HTMLElement);
    spyOnProperty(
      stateEditorRefreshService,
      'onRefreshStateEditor'
    ).and.returnValue(mockRefreshStateEditorEventEmitter);
    let element = document.createElement('div');
    spyOn(document, 'querySelector').and.returnValue(element as HTMLElement);
    spyOn(
      versionHistoryService,
      'getLatestVersionOfExploration'
    ).and.returnValue(3);

    stateObject = {
      classifier_model_id: null,
      content: {
        content_id: 'content',
        html: '',
      },
      interaction: {
        answer_groups: [],
        confirmed_unclassified_answers: [],
        customization_args: {
          rows: {
            value: 1,
          },
          placeholder: {
            value: {
              unicode_str: 'Type your answer here.',
              content_id: '',
            },
          },
        },
        default_outcome: {
          dest: '(untitled state)',
          dest_if_really_stuck: null,
          feedback: {
            content_id: 'default_outcome',
            html: '',
          },
          param_changes: [],
          labelled_as_correct: false,
          refresher_exploration_id: null,
          missing_prerequisite_skill_id: null,
        },
        hints: [],
        solution: null,
        id: 'TextInput',
      },
      linked_skill_id: null,
      inapplicable_skill_misconception_ids: [],
      param_changes: [],
      solicit_answer_details: false,
      card_is_checkpoint: false,
    };

    explorationStatesService.init(
      {
        'First State': {
          classifier_model_id: null,
          card_is_checkpoint: true,
          content: {
            content_id: 'content',
            html: 'First State Content',
          },
          interaction: {
            id: 'TextInput',
            confirmed_unclassified_answers: [],
            customization_args: {
              placeholder: {
                value: {
                  content_id: 'ca_placeholder',
                  unicode_str: '',
                },
              },
              rows: {value: 1},
              catchMisspellings: {
                value: false,
              },
            },
            answer_groups: [
              {
                rule_specs: [],
                training_data: [],
                tagged_skill_misconception_id: null,
                outcome: {
                  dest: 'unused',
                  missing_prerequisite_skill_id: null,
                  dest_if_really_stuck: null,
                  feedback: {
                    content_id: 'feedback_1',
                    html: '',
                  },
                  labelled_as_correct: false,
                  param_changes: [],
                  refresher_exploration_id: null,
                },
              },
            ],
            default_outcome: {
              dest: 'default',
              dest_if_really_stuck: null,
              missing_prerequisite_skill_id: null,
              feedback: {
                content_id: 'default_outcome',
                html: '',
              },
              labelled_as_correct: false,
              param_changes: [],
              refresher_exploration_id: null,
            },
            solution: {
              correct_answer: 'This is the correct answer',
              answer_is_exclusive: false,
              explanation: {
                html: 'Solution explanation',
                content_id: 'content_4',
              },
            },
            hints: [],
          },
          linked_skill_id: null,
          inapplicable_skill_misconception_ids: [],
          param_changes: [],
          solicit_answer_details: false,
        },
        'Second State': {
          classifier_model_id: null,
          card_is_checkpoint: false,
          content: {
            content_id: 'content',
            html: 'Second State Content',
          },
          interaction: {
            id: 'TextInput',
            confirmed_unclassified_answers: [],
            solution: null,
            customization_args: {
              placeholder: {
                value: {
                  content_id: 'ca_placeholder',
                  unicode_str: '',
                },
              },
              rows: {value: 1},
              catchMisspellings: {
                value: false,
              },
            },
            answer_groups: [
              {
                rule_specs: [],
                training_data: [],
                tagged_skill_misconception_id: null,
                outcome: {
                  missing_prerequisite_skill_id: null,
                  dest: 'unused',
                  dest_if_really_stuck: null,
                  feedback: {
                    content_id: 'feedback_1',
                    html: '',
                  },
                  labelled_as_correct: false,
                  param_changes: [],
                  refresher_exploration_id: null,
                },
              },
            ],
            default_outcome: {
              dest: 'default',
              dest_if_really_stuck: null,
              feedback: {
                content_id: 'default_outcome',
                html: '',
              },
              missing_prerequisite_skill_id: null,
              labelled_as_correct: false,
              param_changes: [],
              refresher_exploration_id: null,
            },
            hints: [],
          },
          linked_skill_id: null,
          inapplicable_skill_misconception_ids: [],
          param_changes: [],
          solicit_answer_details: false,
        },
      },
      false
    );

    component.ngOnInit();
  });

  afterEach(() => {
    component.ngOnDestroy();
  });

  it('should apply autofocus to elements in active tab', () => {
    spyOn(routerService, 'getActiveTabName').and.returnValues(
      'main',
      'feedback',
      'history'
    );
    spyOn(focusManagerService, 'setFocus');

    component.windowOnload();

    expect(component.TabName).toBe('main');
    expect(focusManagerService.setFocus).toHaveBeenCalledWith(
      'oppiaEditableSection'
    );

    component.windowOnload();

    expect(component.TabName).toBe('feedback');
    expect(focusManagerService.setFocus).toHaveBeenCalledWith(
      'newThreadButton'
    );

    component.windowOnload();

    expect(component.TabName).toBe('history');
    expect(focusManagerService.setFocus).toHaveBeenCalledWith(
      'usernameInputField'
    );
  });

  it('should call focus method when window loads', fakeAsync(() => {
    stateEditorService.setActiveStateName('First State');
    let ctrlSpy = spyOn(component, 'windowOnload');
    component.initStateEditor();

    tick();
    flush();

    expect(ctrlSpy).toHaveBeenCalled();
  }));

  it('should initialize controller properties after its initialization', () => {
    expect(component.interactionIsShown).toBe(false);
  });

  it('should correctly initialize generateContentIdService', () => {
    explorationNextContentIdIndexService.init(5);

    generateContentIdService.getNextStateId('content');
    expect(explorationNextContentIdIndexService.displayed).toBe(6);
    expect(explorationNextContentIdIndexService.savedMemento).toBe(5);

    generateContentIdService.revertUnusedContentIdIndex();
    expect(explorationNextContentIdIndexService.displayed).toBe(5);
    expect(explorationNextContentIdIndexService.savedMemento).toBe(5);
  });

  it('should correctly save next contentId index', () => {
    explorationNextContentIdIndexService.init(5);
    generateContentIdService.getNextStateId('content');
    expect(explorationNextContentIdIndexService.displayed).toBe(6);
    expect(explorationNextContentIdIndexService.savedMemento).toBe(5);

    component.saveNextContentIdIndex();

    expect(explorationNextContentIdIndexService.displayed).toBe(6);
    expect(explorationNextContentIdIndexService.savedMemento).toBe(6);
  });

  it(
    'should get state content placeholder text when init state name' +
      ' is equal to active state name',
    () => {
      stateEditorService.setActiveStateName('First State');
      explorationInitStateNameService.init('First State');

      expect(component.getStateContentPlaceholder()).toBe(
        'This is the first card of your exploration. Use this space ' +
          'to introduce your topic and engage the learner, then ask ' +
          'them a question.'
      );
    }
  );

  it(
    'should get state content placeholder text when init state name is' +
      ' different from active state name',
    () => {
      stateEditorService.setActiveStateName('First State');
      explorationInitStateNameService.init('Second State');

      expect(component.getStateContentPlaceholder()).toBe(
        'You can speak to the learner here, then ask them a question.'
      );
    }
  );

  it('should get state content save button placeholder', () => {
    expect(component.getStateContentSaveButtonPlaceholder()).toBe(
      'Save Content'
    );
  });

  it('should add state in exploration states', () => {
    spyOn(explorationStatesService, 'addState').and.callThrough();

    component.addState('Fourth State');

    expect(explorationStatesService.addState).toHaveBeenCalledWith(
      'Fourth State',
      jasmine.any(Function)
    );
  });

  it('should refresh warnings', () => {
    spyOn(explorationWarningsService, 'updateWarnings');

    component.refreshWarnings();

    expect(explorationWarningsService.updateWarnings).toHaveBeenCalled();
  });

  it('should save state content', () => {
    stateEditorService.setActiveStateName('First State');
    expect(explorationStatesService.getState('First State').content).toEqual(
      SubtitledHtml.createFromBackendDict({
        content_id: 'content',
        html: 'First State Content',
      })
    );

    let displayedValue = SubtitledHtml.createFromBackendDict({
      content_id: 'content',
      html: 'First State Content Changed',
    });
    component.saveStateContent(displayedValue);

    expect(explorationStatesService.getState('First State').content).toEqual(
      displayedValue
    );
    expect(component.interactionIsShown).toBe(true);
  });

  it('should forward the translation check flag when saving state content', () => {
    stateEditorService.setActiveStateName('First State');
    spyOn(explorationStatesService, 'saveStateContent');
    const content = new SubtitledHtml('<p>Autosaved content</p>', 'content');

    component.saveStateContent(content, false);

    expect(explorationStatesService.saveStateContent).toHaveBeenCalledOnceWith(
      'First State',
      content,
      false
    );
  });

  it(
    'should save state interaction data when customization args' +
      ' are changed',
    () => {
      stateEditorService.setActiveStateName('First State');
      stateEditorService.setInteraction(
        explorationStatesService.getState('First State').interaction
      );

      expect(stateEditorService.interaction.id).toBe('TextInput');
      expect(stateEditorService.interaction.customizationArgs).toEqual({
        rows: {value: 1},
        placeholder: {value: new SubtitledUnicode('', 'ca_placeholder')},
        catchMisspellings: {
          value: false,
        },
      });

      let newInteractionData: InteractionData = {
        interactionId: 'TextInput',
        customizationArgs: {
          placeholder: {
            value: new SubtitledUnicode('Placeholder value', 'ca_placeholder'),
          },
          rows: {
            value: 2,
          },
          catchMisspellings: {
            value: false,
          },
        },
      };
      component.saveInteractionData(newInteractionData);

      expect(stateEditorService.interaction.id).toBe(
        newInteractionData.interactionId
      );
      expect(stateEditorService.interaction.customizationArgs).toEqual(
        newInteractionData.customizationArgs
      );
    }
  );

  it('should save linked skill id', () => {
    stateEditorService.setActiveStateName('First State');
    expect(
      explorationStatesService.getState('First State').linkedSkillId
    ).toEqual(null);

    component.saveLinkedSkillId('skill_id1');
    expect(explorationStatesService.getState('First State').linkedSkillId).toBe(
      'skill_id1'
    );
  });

  it('should save inapplicable misconception ids', () => {
    stateEditorService.setActiveStateName('First State');
    expect(
      explorationStatesService.getState('First State')
        .inapplicableSkillMisconceptionIds
    ).toEqual([]);

    component.saveInapplicableSkillMisconceptionIds(['skill_id1']);
    expect(
      explorationStatesService.getState('First State')
        .inapplicableSkillMisconceptionIds
    ).toEqual(['skill_id1']);
  });

  it('should throw if active state name is empty', () => {
    stateEditorService.setActiveStateName('');
    const firstStateInteraction =
      explorationStatesService.getState('First State').interaction;

    spyOn(explorationStatesService, 'saveInteractionId');
    spyOn(explorationStatesService, 'saveInteractionCustomizationArgs');
    spyOn(explorationStatesService, 'saveInteractionAnswerGroups');
    spyOn(explorationStatesService, 'saveInteractionDefaultOutcome');
    spyOn(explorationStatesService, 'saveSolution');
    spyOn(explorationStatesService, 'saveHints');
    spyOn(explorationStatesService, 'saveSolicitAnswerDetails');
    spyOn(explorationStatesService, 'saveCardIsCheckpoint');
    spyOn(explorationStatesService, 'saveStateContent');
    spyOn(explorationStatesService, 'saveLinkedSkillId');
    spyOn(explorationStatesService, 'saveInapplicableSkillMisconceptionIds');

    expect(() => {
      component.saveInteractionData({
        interactionId: firstStateInteraction.id || null,
        customizationArgs: firstStateInteraction.customizationArgs,
      });
    }).toThrowError('Expected active state name to be non-null.');
    expect(() => {
      component.saveInteractionAnswerGroups([]);
    }).toThrowError('Expected active state name to be non-null.');
    expect(() => {
      component.saveInteractionDefaultOutcome(
        firstStateInteraction.defaultOutcome as Outcome
      );
    }).toThrowError('Expected active state name to be non-null.');
    expect(() => {
      component.saveSolution(firstStateInteraction.solution as Solution);
    }).toThrowError('Expected active state name to be non-null.');
    expect(() => {
      component.saveHints([]);
    }).toThrowError('Expected active state name to be non-null.');
    expect(() => {
      component.saveSolicitAnswerDetails(true);
    }).toThrowError('Expected active state name to be non-null.');
    expect(() => {
      component.onChangeCardIsCheckpoint();
    }).toThrowError('Expected active state name to be non-null.');
    expect(() => {
      component.saveStateContent(
        SubtitledHtml.createFromBackendDict({
          content_id: 'content',
          html: 'test',
        })
      );
    }).toThrowError('Expected active state name to be non-null.');
    expect(() => {
      component.saveLinkedSkillId('skill_id_1');
    }).toThrowError('Expected active state name to be non-null.');
    expect(() => {
      component.saveInapplicableSkillMisconceptionIds(['skill_id_1']);
    }).toThrowError('Expected active state name to be non-null.');

    expect(component.getStateContentPlaceholder()).toBe(
      'You can speak to the learner here, then ask them a question.'
    );
    expect(() => {
      component.initStateEditor();
    }).not.toThrowError();

    expect(explorationStatesService.saveInteractionId).not.toHaveBeenCalled();
    expect(
      explorationStatesService.saveInteractionCustomizationArgs
    ).not.toHaveBeenCalled();
    expect(
      explorationStatesService.saveInteractionAnswerGroups
    ).not.toHaveBeenCalled();
    expect(
      explorationStatesService.saveInteractionDefaultOutcome
    ).not.toHaveBeenCalled();
    expect(explorationStatesService.saveSolution).not.toHaveBeenCalled();
    expect(explorationStatesService.saveHints).not.toHaveBeenCalled();
    expect(
      explorationStatesService.saveSolicitAnswerDetails
    ).not.toHaveBeenCalled();
    expect(
      explorationStatesService.saveCardIsCheckpoint
    ).not.toHaveBeenCalled();
    expect(explorationStatesService.saveStateContent).not.toHaveBeenCalled();
    expect(explorationStatesService.saveLinkedSkillId).not.toHaveBeenCalled();
    expect(
      explorationStatesService.saveInapplicableSkillMisconceptionIds
    ).not.toHaveBeenCalled();
  });

  it('should populate misconceptions for state', fakeAsync(() => {
    spyOn(skillBackendApiService, 'fetchSkillAsync').and.returnValue(
      Promise.resolve({
        skill: Skill.createFromBackendDict({
          id: 'skill_id1',
          description: 'test description 1',
          misconceptions: [
            {
              id: 2,
              name: 'test name',
              notes: 'test notes',
              feedback: 'test feedback',
              must_be_addressed: true,
            },
          ],
          rubrics: [
            {
              difficulty: 'Easy',
              explanations: ['explanation'],
            },
          ],
          skill_contents: {
            explanation: {
              html: 'test explanation',
              content_id: 'explanation',
            },
            recorded_voiceovers: {
              voiceovers_mapping: {},
            },
          },
          language_code: 'en',
          version: 3,
          prerequisite_skill_ids: ['skill_id1'],
          all_questions_merged: false,
          next_misconception_id: 0,
          superseding_skill_id: '',
        }),
      } as FetchSkillResponse)
    );
    spyOn(stateEditorService, 'setMisconceptionsBySkill');

    component.populateMisconceptionsForState('skill_id1');
    tick();

    expect(component.misconceptionsBySkill).toEqual({
      skill_id1: [
        Misconception.createFromBackendDict({
          id: 2,
          name: 'test name',
          notes: 'test notes',
          feedback: 'test feedback',
          must_be_addressed: true,
        }),
      ],
    });
    expect(stateEditorService.setMisconceptionsBySkill).toHaveBeenCalledWith({
      skill_id1: [
        Misconception.createFromBackendDict({
          id: 2,
          name: 'test name',
          notes: 'test notes',
          feedback: 'test feedback',
          must_be_addressed: true,
        }),
      ],
    });
  }));

  it('should show warning message if fetching skill fails', fakeAsync(() => {
    spyOn(alertsService, 'addWarning');
    spyOn(skillBackendApiService, 'fetchSkillAsync').and.returnValue(
      Promise.reject('Error occurred.')
    );

    component.populateMisconceptionsForState('');
    tick();

    expect(skillBackendApiService.fetchSkillAsync).toHaveBeenCalled();
    expect(alertsService.addWarning).toHaveBeenCalled();
  }));

  it('should save interaction answer groups', () => {
    stateEditorService.setActiveStateName('First State');
    stateEditorService.setInteraction(
      explorationStatesService.getState('First State').interaction
    );

    expect(stateEditorService.interaction.answerGroups).toEqual([
      AnswerGroup.createFromBackendDict(
        {
          rule_specs: [],
          training_data: [],
          tagged_skill_misconception_id: null,
          outcome: {
            missing_prerequisite_skill_id: null,
            dest: 'unused',
            dest_if_really_stuck: null,
            feedback: {
              content_id: 'feedback_1',
              html: '',
            },
            labelled_as_correct: false,
            param_changes: [],
            refresher_exploration_id: null,
          },
        },
        'TextInput'
      ),
    ]);

    let displayedValue = [
      AnswerGroup.createFromBackendDict(
        {
          rule_specs: [],
          outcome: {
            missing_prerequisite_skill_id: null,
            dest: 'Second State',
            dest_if_really_stuck: null,
            feedback: {
              content_id: 'feedback_1',
              html: '',
            },
            labelled_as_correct: false,
            param_changes: [],
            refresher_exploration_id: null,
          },
          training_data: [],
          tagged_skill_misconception_id: '',
        },
        'TextInput'
      ),
    ];
    component.saveInteractionAnswerGroups(displayedValue);

    expect(stateEditorService.interaction.answerGroups).toEqual(displayedValue);
  });

  it('should save interaction default outcome', () => {
    stateEditorService.setActiveStateName('First State');
    stateEditorService.setInteraction(
      explorationStatesService.getState('First State').interaction
    );

    expect(stateEditorService.interaction.defaultOutcome).toEqual(
      Outcome.createFromBackendDict({
        dest: 'default',
        dest_if_really_stuck: null,
        feedback: {
          content_id: 'default_outcome',
          html: '',
        },
        labelled_as_correct: false,
        param_changes: [],
        missing_prerequisite_skill_id: null,
        refresher_exploration_id: null,
      })
    );

    let displayedValue = Outcome.createFromBackendDict({
      dest: 'Second State',
      dest_if_really_stuck: null,
      feedback: {
        content_id: 'default_outcome_changed',
        html: 'This is the default outcome changed',
      },
      missing_prerequisite_skill_id: null,
      labelled_as_correct: false,
      param_changes: [],
      refresher_exploration_id: null,
    });
    component.saveInteractionDefaultOutcome(displayedValue);

    expect(stateEditorService.interaction.defaultOutcome).toEqual(
      displayedValue
    );
  });

  it('should save interaction solution', () => {
    stateEditorService.setActiveStateName('First State');
    stateEditorService.setInteraction(
      explorationStatesService.getState('First State').interaction
    );

    expect(stateEditorService.interaction.solution).toEqual(
      Solution.createFromBackendDict({
        correct_answer: 'This is the correct answer',
        answer_is_exclusive: false,
        explanation: {
          html: 'Solution explanation',
          content_id: 'content_4',
        },
      })
    );

    let displayedValue = Solution.createFromBackendDict({
      correct_answer: 'This is the second correct answer',
      answer_is_exclusive: true,
      explanation: {
        html: 'Solution complete explanation',
        content_id: 'content_4',
      },
    });
    component.saveSolution(displayedValue);

    expect(stateEditorService.interaction.solution).toEqual(displayedValue);
  });

  it('should save interaction hints', () => {
    stateEditorService.setActiveStateName('First State');
    stateEditorService.setInteraction(
      explorationStatesService.getState('First State').interaction
    );

    expect(stateEditorService.interaction.hints).toEqual([]);

    let displayedValue = [
      Hint.createFromBackendDict({
        hint_content: {
          content_id: '',
          html: 'This is a hint',
        },
      }),
    ];
    component.saveHints(displayedValue);

    expect(stateEditorService.interaction.hints).toEqual(displayedValue);
  });

  it('should save solicit answer details', () => {
    stateEditorService.setActiveStateName('First State');
    stateEditorService.setSolicitAnswerDetails(
      explorationStatesService.getState('First State').solicitAnswerDetails
    );

    expect(stateEditorService.solicitAnswerDetails).toBe(false);

    component.saveSolicitAnswerDetails(true);

    expect(stateEditorService.solicitAnswerDetails).toBe(true);
  });

  it('should save card is checkpoint on change', () => {
    stateEditorService.setActiveStateName('Second State');
    stateEditorService.setCardIsCheckpoint(
      explorationStatesService.getState('Second State').cardIsCheckpoint
    );

    expect(stateEditorService.cardIsCheckpoint).toBe(false);

    stateCardIsCheckpointService.displayed = true;
    component.onChangeCardIsCheckpoint();

    expect(stateEditorService.cardIsCheckpoint).toBe(true);
  });

  it('should navigate to main tab in specific state name', () => {
    spyOn(routerService, 'navigateToMainTab');

    let stateName = 'Second State';
    component.navigateToState(stateName);

    expect(routerService.navigateToMainTab).toHaveBeenCalledWith(stateName);
  });

  it('should evaluate if parameters are enabled', () => {
    let areParametersEnabledSpy = spyOn(
      explorationFeaturesService,
      'areParametersEnabled'
    );

    areParametersEnabledSpy.and.returnValue(true);
    expect(component.areParametersEnabled()).toBe(true);

    areParametersEnabledSpy.and.returnValue(false);
    expect(component.areParametersEnabled()).toBe(false);
  });

  it(
    'should correctly broadcast the stateEditorInitialized flag with ' +
      'the state data',
    fakeAsync(() => {
      const state = new State(
        'stateName',
        'id',
        'some',
        SubtitledHtml.createDefault('', 'content'),
        new Interaction(
          [],
          [],
          {} as Interaction['customizationArgs'],
          null,
          [],
          'TextInput',
          null
        ),
        [],
        false,
        true,
        null
      );
      component.stateName = 'stateName';

      spyOn(explorationStatesService, 'getState').and.returnValues(state);
      spyOn(explorationStatesService, 'isInitialized').and.returnValue(true);
      stateEditorService.setActiveStateName('Second State');
      stateEditorService.updateStateInteractionEditorInitialised();
      stateEditorService.updateStateResponsesInitialised();
      stateEditorService.updateStateEditorDirectiveInitialised();
      spyOn(component, 'initStateEditor').and.stub();

      mockRefreshStateEditorEventEmitter?.emit();
      tick();
      component.initStateEditor();
      tick();

      expect(component.initStateEditor).toHaveBeenCalled();
    })
  );

  it('should start tutorial if in tutorial mode on page load', () => {
    const state = new State(
      'stateName',
      'id',
      'some',
      SubtitledHtml.createDefault('', 'content'),
      new Interaction(
        [],
        [],
        {} as Interaction['customizationArgs'],
        null,
        [],
        'TextInput',
        null
      ),
      [],
      false,
      true,
      null
    );
    component.stateName = 'stateName';
    spyOn(explorationStatesService, 'getState').and.returnValues(state);
    spyOn(explorationStatesService, 'isInitialized').and.returnValue(true);
    spyOn(component, 'startTutorial');
    stateEditorService.setActiveStateName('First State');
    editabilityService.onStartTutorial();

    component.initStateEditor();
    mockRefreshStateEditorEventEmitter?.emit();

    expect(component.startTutorial).toHaveBeenCalled();
  });

  it('should check if exploration is editable', () => {
    spyOn(editabilityService, 'isEditable').and.returnValue(true);
    expect(component.isEditable()).toBe(true);
  });

  it('should not start tutorial if not in tutorial mode on page load', () => {
    spyOn(component, 'startTutorial');
    stateEditorService.setActiveStateName('First State');
    editabilityService.onEndTutorial();

    component.initStateEditor();

    expect(component.startTutorial).not.toHaveBeenCalled();
  });

  it('should finish tutorial if finish tutorial button is clicked', fakeAsync(() => {
    let registerFinishTutorialEventSpy = spyOn(
      siteAnalyticsService,
      'registerFinishTutorialEvent'
    );
    spyOn(editabilityService, 'onEndTutorial');
    stateEditorService.setActiveStateName('First State');
    editabilityService.onStartTutorial();

    component.initStateEditor();
    component.leaveTutorial();
    tick();

    expect(registerFinishTutorialEventSpy).toHaveBeenCalled();
    expect(editabilityService.onEndTutorial).toHaveBeenCalled();
    expect(component.tutorialInProgress).toBe(false);

    flush();
    flush();
  }));

  it('should skip tutorial if skip tutorial button is clicked', () => {
    spyOn(editabilityService, 'onEndTutorial');
    spyOn(
      userExplorationPermissionsService,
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
          false,
          false
        )
      )
    );
    stateEditorService.setActiveStateName('First State');
    editabilityService.onStartTutorial();

    component.initStateEditor();
    component.leaveTutorial();

    expect(editabilityService.onEndTutorial).toHaveBeenCalled();
    expect(component.tutorialInProgress).toBe(false);
  });

  it('should smoothly scroll to target position', () => {
    let scrollToSpy = spyOn(window, 'scrollTo');
    let callbacks: FrameRequestCallback[] = [];
    spyOn(window, 'requestAnimationFrame').and.callFake(
      (cb: FrameRequestCallback) => {
        callbacks.push(cb);
        return 1;
      }
    );
    let mockPerformanceNow = spyOn(performance, 'now');

    mockPerformanceNow.and.returnValue(0);
    // eslint-disable-next-line dot-notation
    component['smoothScrollTo'](100, 1000);

    expect(callbacks.length).toBe(1);

    mockPerformanceNow.and.returnValue(100);
    callbacks[0](100);
    expect(scrollToSpy).toHaveBeenCalledWith(0, jasmine.any(Number));
    expect(callbacks.length).toBe(2);

    mockPerformanceNow.and.returnValue(600);
    callbacks[1](600);
    expect(callbacks.length).toBe(3);

    mockPerformanceNow.and.returnValue(1000);
    callbacks[2](1000);
    expect(scrollToSpy).toHaveBeenCalledWith(0, 100);
    expect(callbacks.length).toBe(3);
  });

  it('should trigger all tutorial tour step callbacks, done button, and cancel events', fakeAsync(() => {
    interface TourStep {
      id: string;
      buttons: {text: string; action?: () => void}[];
      when?: {
        show?: () => void;
      };
    }

    interface TestShepherdService {
      steps: TourStep[];
      tourObject: {
        on: (eventName: string, cb: () => void) => void;
        start: () => void;
        complete: () => void;
        cancel: () => void;
      } | null;
      addSteps: (steps: object[]) => void;
    }

    const shepherdService = TestBed.inject(
      ShepherdService
    ) as unknown as TestShepherdService;
    spyOn(
      userExplorationPermissionsService,
      'getPermissionsAsync'
    ).and.returnValue(
      Promise.resolve({
        canEdit: true,
      } as ExplorationPermissions)
    );

    const smoothScrollToSpy = spyOn(
      component as unknown as {
        smoothScrollTo: (targetY: number, duration: number) => void;
      },
      'smoothScrollTo'
    );
    // eslint-disable-next-line dot-notation
    const tickSpy = spyOn(component['applicationRef'], 'tick');

    const registeredCallbacks: Record<string, () => void> = {};
    spyOn(shepherdService, 'addSteps').and.callFake((steps: object[]) => {
      shepherdService.steps = steps as unknown as TourStep[];
      shepherdService.tourObject = {
        on: (eventName: string, cb: () => void) => {
          registeredCallbacks[eventName] = cb;
        },
        start: () => {},
        complete: () => {},
        cancel: () => {},
      };
    });

    component.startTutorial();
    tick();

    const steps = shepherdService.steps;
    expect(steps.length).toBeGreaterThan(0);

    steps.forEach(step => {
      if (step.when && typeof step.when.show === 'function') {
        step.when.show();
      }
    });

    expect(smoothScrollToSpy).toHaveBeenCalled();

    const lastStep = steps[steps.length - 1];
    const doneButton = lastStep.buttons.find(btn => btn.text === 'Done');
    expect(doneButton).toBeDefined();
    if (doneButton && doneButton.action) {
      doneButton.action();
    }
    expect(component.tutorialInProgress).toBe(false);

    component.tutorialInProgress = true;
    expect(registeredCallbacks.cancel).toBeDefined();
    registeredCallbacks.cancel();
    expect(tickSpy).toHaveBeenCalled();
    expect(component.tutorialInProgress).toBe(false);
  }));

  it('should add step counters even if buttons are missing and cover step counter action', () => {
    interface StepWithButtons {
      buttons?: {text: string; classes?: string; action?: () => void}[];
    }
    const stepsWithoutButtons: StepWithButtons[] = [{}];
    // eslint-disable-next-line dot-notation
    component['addStepCounters'](stepsWithoutButtons);
    const step = stepsWithoutButtons[0];
    expect(step.buttons).toBeDefined();
    if (step.buttons) {
      expect(step.buttons.length).toBe(1);
      expect(step.buttons[0].text).toBe('1/1');
      expect(step.buttons[0].classes).toBe('shepherd-step-counter');

      expect(step.buttons[0].action).toBeDefined();
      if (step.buttons[0].action) {
        step.buttons[0].action();
      }
    }
  });

  it('should remove the save step from the tour when user lacks edit permissions', fakeAsync(() => {
    spyOn(
      userExplorationPermissionsService,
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
          false,
          false
        )
      )
    );
    const mockSteps: {id: string}[] = [
      {id: 'step1'},
      {id: 'editorTabTourSaveDraft'},
      {id: 'step3'},
    ];
    // eslint-disable-next-line dot-notation
    component['removeTutorialSaveButtonIfNoPermissions'](mockSteps);
    tick();
    expect(mockSteps.length).toBe(2);
    expect(mockSteps.findIndex(s => s.id === 'editorTabTourSaveDraft')).toBe(
      -1
    );
  }));

  it('should not call handleTourFinish on cancel when tutorialInProgress is false', fakeAsync(() => {
    spyOn(
      userExplorationPermissionsService,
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
    const registeredCallbacks: Record<string, () => void> = {};
    const shepherdService = TestBed.inject(ShepherdService);
    spyOn(shepherdService, 'addSteps').and.callFake((_steps: object[]) => {
      const tourObj = {
        on: (eventName: string, cb: () => void) => {
          registeredCallbacks[eventName] = cb;
        },
        start: () => {},
        complete: () => {},
        cancel: () => {},
      };
      // eslint-disable-next-line dot-notation
      shepherdService['tourObject'] = tourObj;
    });
    // eslint-disable-next-line dot-notation
    const tickSpy = spyOn(component['applicationRef'], 'tick');

    component.startTutorial();
    tick();

    component.tutorialInProgress = false;
    registeredCallbacks.cancel();
    expect(tickSpy).not.toHaveBeenCalled();
  }));

  it('should get the last edited version number in case of error', () => {
    versionHistoryService.insertStateVersionHistoryData(4, null, '');

    expect(component.getLastEditedVersionNumberInCaseOfError()).toEqual(4);
  });

  it('should fetch the version history data on initialization of state editor', fakeAsync(() => {
    stateEditorService.setActiveStateName('First State');
    let stateData = State.createFromBackendDict('State', stateObject);
    spyOn(
      versionHistoryBackendApiService,
      'fetchStateVersionHistoryAsync'
    ).and.resolveTo({
      lastEditedVersionNumber: 2,
      stateNameInPreviousVersion: 'State',
      stateInPreviousVersion: stateData,
      lastEditedCommitterUsername: 'some',
    });

    component.initStateEditor();
    tick();
    flush();

    expect(
      versionHistoryBackendApiService.fetchStateVersionHistoryAsync
    ).toHaveBeenCalled();
  }));

  it('should fetch the version history of a renamed state by its saved name', fakeAsync(() => {
    stateEditorService.setActiveStateName('First State');
    spyOn(changeListService, 'getSavedStateName').and.returnValue(
      'Saved State'
    );
    spyOn(
      versionHistoryBackendApiService,
      'fetchStateVersionHistoryAsync'
    ).and.resolveTo(null);

    component.initStateEditor();
    tick();
    flush();

    expect(changeListService.getSavedStateName).toHaveBeenCalledWith(
      'First State'
    );
    expect(
      versionHistoryBackendApiService.fetchStateVersionHistoryAsync
    ).toHaveBeenCalledWith('explorationId', 'Saved State', 3);
    expect(component.stateIsNotSavedYet).toBe(false);
  }));

  it('should not fetch the version history of a state that is not saved yet', fakeAsync(() => {
    stateEditorService.setActiveStateName('First State');
    spyOn(changeListService, 'getSavedStateName').and.returnValue(null);
    spyOn(
      versionHistoryBackendApiService,
      'fetchStateVersionHistoryAsync'
    ).and.resolveTo(null);

    component.initStateEditor();
    tick();
    flush();

    expect(
      versionHistoryBackendApiService.fetchStateVersionHistoryAsync
    ).not.toHaveBeenCalled();
    expect(component.stateIsNotSavedYet).toBe(true);
    expect(component.validationErrorIsShown).toBe(false);
  }));

  it('should show error message if the backend api fails', fakeAsync(() => {
    stateEditorService.setActiveStateName('First State');
    spyOn(
      versionHistoryBackendApiService,
      'fetchStateVersionHistoryAsync'
    ).and.resolveTo(null);

    expect(component.validationErrorIsShown).toBe(false);

    component.initStateEditor();
    tick();
    flush();

    expect(component.validationErrorIsShown).toBe(true);
  }));
});
