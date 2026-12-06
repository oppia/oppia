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
 * @fileoverview Unit tests for paramChangesEditor.
 */

import {CdkDragSortEvent} from '@angular/cdk/drag-drop';
import {provideHttpClientTesting} from '@angular/common/http/testing';
import {EventEmitter, NO_ERRORS_SCHEMA} from '@angular/core';
import {
  ComponentFixture,
  fakeAsync,
  TestBed,
  tick,
  waitForAsync,
} from '@angular/core/testing';
import {NgbModal} from '@ng-bootstrap/ng-bootstrap';
import {StateParamChangesService} from 'components/state-editor/state-editor-properties-services/state-param-changes.service';
import {ParamChange} from 'domain/exploration/param-change.model';
import {ParamSpecs} from 'domain/exploration/param-specs.model';
import {AlertsService} from 'services/alerts.service';
import {EditabilityService} from 'services/editability.service';
import {ExternalSaveService} from 'services/external-save.service';
import {ExplorationDataService} from '../services/exploration-data.service';
import {ExplorationParamSpecsService} from '../services/exploration-param-specs.service';
import {ExplorationStatesService} from '../services/exploration-states.service';
import {ParamChangesEditorComponent} from './param-changes-editor.component';
import {
  provideHttpClient,
  withInterceptorsFromDi,
  withXhr,
} from '@angular/common/http';

class MockNgbModal {
  open() {
    return {
      result: Promise.resolve(),
    };
  }
}

describe('Param Changes Editor Component', () => {
  let component: ParamChangesEditorComponent;
  let fixture: ComponentFixture<ParamChangesEditorComponent>;
  let alertsService: AlertsService;
  let editabilityService: EditabilityService;
  let explorationParamSpecsService: ExplorationParamSpecsService;
  let explorationStatesService: ExplorationStatesService;
  let stateParamChangesService: StateParamChangesService;
  let postSaveHookSpy = jasmine.createSpy('postSaveHook', () => {});
  let mockExternalSaveEventEmitter = new EventEmitter();

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [ParamChangesEditorComponent],
      schemas: [NO_ERRORS_SCHEMA],
      imports: [],
      providers: [
        {
          provide: ExplorationDataService,
          useValue: {
            explorationId: 0,
            autosaveChangeListAsync() {
              return;
            },
          },
        },
        {
          provide: NgbModal,
          useClass: MockNgbModal,
        },
        {
          provide: ExternalSaveService,
          useValue: {
            onExternalSave: mockExternalSaveEventEmitter,
          },
        },
        provideHttpClient(withXhr(), withInterceptorsFromDi()),
        provideHttpClientTesting(),
      ],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(ParamChangesEditorComponent);
    component = fixture.componentInstance;

    alertsService = TestBed.inject(AlertsService);
    stateParamChangesService = TestBed.inject(StateParamChangesService);
    editabilityService = TestBed.inject(EditabilityService);
    explorationParamSpecsService = TestBed.inject(ExplorationParamSpecsService);
    explorationStatesService = TestBed.inject(ExplorationStatesService);
    explorationParamSpecsService.init(
      ParamSpecs.createFromBackendDict({
        y: {
          obj_type: 'UnicodeString',
        },
        a: {
          obj_type: 'UnicodeString',
        },
      }) as ParamSpecs
    );

    stateParamChangesService.init('', []);

    component.paramChangesServiceName = 'explorationParamChangesService';
    component.postSaveHook = postSaveHookSpy;
    component.currentlyInSettingsTab = false;

    fixture.detectChanges();
    component.ngOnInit();

    component.paramChangesService.displayed = [];
  });

  afterEach(() => {
    component.ngOnDestroy();
  });

  it('should initialize component properties after controller is initialized', () => {
    expect(component.isParamChangesEditorOpen).toBe(false);
    expect(component.warningText).toBe('');
    expect(component.paramNameChoices).toEqual([]);
  });

  it('should return the displayed and saved param changes', () => {
    const paramChange = ParamChange.createDefault('x');
    component.paramChangesService.displayed = [paramChange];
    component.paramChangesService.savedMemento = [paramChange];

    expect(component.displayedParamChanges).toEqual([paramChange]);
    expect(component.savedParamChanges).toEqual([paramChange]);
  });

  it(
    'should reset customization args from param change when changing ' +
      'generator type',
    () => {
      const paramChange = ParamChange.createFromBackendDict({
        customization_args: {
          list_of_values: ['first value', 'second value'],
        },
        generator_id: 'RandomSelector',
        name: 'a',
      });

      component.onChangeGeneratorType(paramChange);

      expect(paramChange.customizationArgs).toEqual({
        list_of_values: ['sample value'],
      });
    }
  );

  it('should return the customization args and human readable args for a param change', () => {
    const copierParamChange = ParamChange.createFromBackendDict({
      customization_args: {
        value: '5',
      },
      generator_id: 'Copier',
      name: 'a',
    });
    const randomSelectorParamChange = ParamChange.createFromBackendDict({
      customization_args: {
        list_of_values: ['first value', 'second value'],
      },
      generator_id: 'RandomSelector',
      name: 'b',
    });

    expect(component.getHumanReadableArgs(copierParamChange)).toBe('to 5');
    // Mutating the returned object must update the param change's args in
    // place, since the value generator binds to its args by reference.
    component.getCustomizationArgs(copierParamChange).value = 'updated';
    expect(copierParamChange.customizationArgs.value).toBe('updated');
    expect(component.getHumanReadableArgs(randomSelectorParamChange)).toBe(
      'to one of [first value, second value] at random'
    );
  });

  it('should get complete image path corresponding to a given relative path', () => {
    expect(component.getStaticImageUrl('/path/to/image.png')).toBe(
      '/assets/images/path/to/image.png'
    );
  });

  it('should save param changes when externalSave is broadcasted', fakeAsync(() => {
    component.paramChangesService.displayed = [];
    spyOn(component, 'generateParamNameChoices').and.stub();
    spyOn(component.paramChangesService, 'saveDisplayedValue').and.stub();
    spyOn(explorationParamSpecsService, 'saveDisplayedValue').and.stub();
    spyOn(editabilityService, 'isEditable').and.returnValue(true);
    let saveParamChangesSpy = spyOn(
      explorationStatesService,
      'saveStateParamChanges'
    ).and.callFake(() => {});
    component.addParamChange();
    component.openParamChangesEditor();

    mockExternalSaveEventEmitter.emit();
    tick();

    expect(saveParamChangesSpy).toHaveBeenCalled();
    expect(postSaveHookSpy).toHaveBeenCalled();
  }));

  it('should add a new param change when there are no param changes displayed', () => {
    expect(
      (component.paramChangesService.displayed as ParamChange[]).length
    ).toBe(0);
    component.addParamChange();

    expect(component.paramNameChoices).toEqual([
      {
        id: 'a',
        text: 'a',
      },
      {
        id: 'x',
        text: 'x',
      },
      {
        id: 'y',
        text: 'y',
      },
    ]);
    expect(
      (component.paramChangesService.displayed as ParamChange[]).length
    ).toBe(1);
  });

  it('should not open param changes editor when it is not editable', () => {
    spyOn(editabilityService, 'isEditable').and.returnValue(false);

    expect(
      (component.paramChangesService.displayed as ParamChange[]).length
    ).toBe(0);
    component.openParamChangesEditor();

    expect(component.isParamChangesEditorOpen).toBe(false);
    expect(
      (component.paramChangesService.displayed as ParamChange[]).length
    ).toBe(0);
  });

  it('should open param changes editor and cancel edit', fakeAsync(() => {
    component.paramChangesService.displayed = [];
    spyOn(component, 'generateParamNameChoices').and.returnValue([]);
    spyOn(component.paramChangesService, 'restoreFromMemento').and.stub();
    spyOn(component.paramChangesService, 'saveDisplayedValue').and.stub();
    spyOn(explorationParamSpecsService, 'saveDisplayedValue').and.stub();
    spyOn(editabilityService, 'isEditable').and.returnValue(true);

    component.openParamChangesEditor();
    tick();

    expect(component.isParamChangesEditorOpen).toBe(true);
    expect(
      (component.paramChangesService.displayed as ParamChange[]).length
    ).toBe(1);

    component.cancelEdit();
    tick();

    expect(component.isParamChangesEditorOpen).toBe(false);
    expect(
      (component.paramChangesService.displayed as ParamChange[]).length
    ).toBe(1);
  }));

  it('should open param changes editor and add a param change', () => {
    spyOn(editabilityService, 'isEditable').and.returnValue(true);

    component.openParamChangesEditor();

    expect(component.isParamChangesEditorOpen).toBe(true);
    expect(component.paramNameChoices).toEqual([
      {
        id: 'a',
        text: 'a',
      },
      {
        id: 'y',
        text: 'y',
      },
    ]);
    expect(
      (component.paramChangesService.displayed as ParamChange[]).length
    ).toBe(1);
  });

  it('should check whenever param changes are valid', () => {
    component.addParamChange();

    expect(component.areDisplayedParamChangesValid()).toBe(true);
    expect(component.warningText).toBe('');
  });

  it('should return false when displayed param changes is not an array', () => {
    component.paramChangesService.displayed = {} as ParamChange[];

    expect(component.areDisplayedParamChangesValid()).toBe(false);
    expect(component.warningText).toBe('');
  });

  it('should check param changes as invalid when it has an empty parameter name', () => {
    component.paramChangesService.displayed = [ParamChange.createDefault('')];

    expect(component.areDisplayedParamChangesValid()).toBe(false);
    expect(component.warningText).toBe(
      'Please pick a non-empty parameter name.'
    );
  });

  it('should check param changes as invalid when it has a reserved parameter name', () => {
    component.paramChangesService.displayed = [
      ParamChange.createDefault('answer'),
    ];

    expect(component.areDisplayedParamChangesValid()).toBe(false);
    expect(component.warningText).toBe(
      "The parameter name 'answer' is reserved."
    );
  });

  it('should check param changes as invalid when it has non-alphabetic characters in parameter name', () => {
    component.paramChangesService.displayed = [
      ParamChange.createDefault('123'),
    ];

    expect(component.areDisplayedParamChangesValid()).toBe(false);
    expect(component.warningText).toBe(
      'Parameter names should use only alphabetic characters.'
    );
  });

  it('should check param changes as invalid when it has no default generator id', () => {
    component.paramChangesService.displayed = [
      ParamChange.createFromBackendDict({
        customization_args: {},
        generator_id: '',
        name: 'a',
      }),
    ];

    expect(component.areDisplayedParamChangesValid()).toBe(false);
    expect(component.warningText).toBe(
      'Each parameter should have a generator id.'
    );
  });

  it('should check param changes as invalid when it has no values and generator id is RandomSelector', () => {
    component.paramChangesService.displayed = [
      ParamChange.createFromBackendDict({
        customization_args: {
          list_of_values: [],
        },
        generator_id: 'RandomSelector',
        name: 'a',
      }),
    ];

    expect(component.areDisplayedParamChangesValid()).toBe(false);
    expect(component.warningText).toBe(
      'Each parameter should have at least one possible value.'
    );
  });

  it('should not save param changes when they are invalid', fakeAsync(() => {
    spyOn(alertsService, 'addWarning');

    component.paramChangesService.displayed = [
      ParamChange.createDefault('123'),
    ];

    component.postSaveHook = () => 'value';

    component.currentlyInSettingsTab = false;
    component.saveParamChanges();
    tick();

    expect(alertsService.addWarning).toHaveBeenCalledWith(
      'Invalid parameter changes.'
    );
  }));

  it('should save param changes when it is valid', fakeAsync(() => {
    spyOn(component, 'generateParamNameChoices').and.stub();
    spyOn(component.paramChangesService, 'saveDisplayedValue').and.stub();
    spyOn(explorationParamSpecsService, 'saveDisplayedValue').and.stub();

    let saveParamChangesSpy = spyOn(
      explorationStatesService,
      'saveStateParamChanges'
    ).and.callFake(() => {});

    component.currentlyInSettingsTab = false;
    component.addParamChange();
    component.saveParamChanges();
    tick();

    expect(saveParamChangesSpy).toHaveBeenCalled();
    expect(postSaveHookSpy).toHaveBeenCalled();
  }));

  it('should not delete a param change when index is less than 0', () => {
    component.addParamChange();
    expect(
      (component.paramChangesService.displayed as ParamChange[]).length
    ).toBe(1);

    spyOn(alertsService, 'addWarning');
    component.deleteParamChange(-1);
    expect(alertsService.addWarning).toHaveBeenCalledWith(
      'Cannot delete parameter change at position -1: index out of range'
    );
  });

  it(
    'should not delete a param change when index is greather than param' +
      ' changes length',
    () => {
      component.addParamChange();
      expect(
        (component.paramChangesService.displayed as ParamChange[]).length
      ).toBe(1);

      spyOn(alertsService, 'addWarning');
      component.deleteParamChange(5);
      expect(alertsService.addWarning).toHaveBeenCalledWith(
        'Cannot delete parameter change at position 5: index out of range'
      );
    }
  );

  it('should delete a param change', () => {
    component.addParamChange();
    expect(
      (component.paramChangesService.displayed as ParamChange[]).length
    ).toBe(1);

    component.deleteParamChange(0);
    expect(
      (component.paramChangesService.displayed as ParamChange[]).length
    ).toBe(0);
  });

  it('should change customization args values to be human readable', () => {
    expect(
      component.HUMAN_READABLE_ARGS_RENDERERS.Copier({
        value: 'Copier value',
      })
    ).toBe('to Copier value');

    expect(
      component.HUMAN_READABLE_ARGS_RENDERERS.RandomSelector({
        list_of_values: ['first value', 'second value'],
      })
    ).toBe('to one of [first value, second value] at random');
  });

  it('should change list order properly', () => {
    jasmine.createSpy('moveItemInArray').and.stub();

    component.paramChangesService.displayed = [
      ParamChange.createDefault(''),
      ParamChange.createDefault(''),
    ];

    component.drop({
      previousIndex: 1,
      currentIndex: 2,
    } as CdkDragSortEvent<ParamChange[]>);
  });
});
