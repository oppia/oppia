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
 * @fileoverview Unit tests for the state content editor directive.
 */

import {ComponentFixture, TestBed, waitForAsync} from '@angular/core/testing';
import {EventEmitter, NO_ERRORS_SCHEMA} from '@angular/core';
import {fakeAsync, tick} from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController,
  TestRequest,
} from '@angular/common/http/testing';
import {By} from '@angular/platform-browser';
import {NgbModal, NgbModalRef} from '@ng-bootstrap/ng-bootstrap';

import {StateContentEditorComponent} from './state-content-editor.component';
import {MarkTranslationsAsNeedingUpdateModalComponent} from 'components/forms/forms-templates/mark-translations-as-needing-update-modal.component';
import {MockTranslatePipe} from 'tests/unit-test-utils';
import {SubtitledHtml} from 'domain/exploration/subtitled-html.model';
import {ExplorationBackendDict} from 'domain/exploration/exploration.model';
import {State} from 'domain/state/state.model';
import {UserInfo} from 'domain/user/user-info.model';

import {ChangeListService} from 'pages/exploration-editor-page/services/change-list.service';
import {ExplorationDataService} from 'pages/exploration-editor-page/services/exploration-data.service';
import {ExplorationStatesService} from 'pages/exploration-editor-page/services/exploration-states.service';
import {ExternalSaveService} from 'services/external-save.service';
import {ExternalRteSaveService} from 'services/external-rte-save.service';
import {StateContentService} from 'components/state-editor/state-editor-properties-services/state-content.service';
import {MathFormulaDetectionService} from 'services/math-formula-detection.service';
import {PageContextService} from 'services/page-context.service';
import {UserService} from 'services/user.service';
import cloneDeep from 'lodash/cloneDeep';

describe('StateContentEditorComponent', () => {
  let component: StateContentEditorComponent;
  let fixture: ComponentFixture<StateContentEditorComponent>;
  let changeListService: ChangeListService;
  let externalSaveService: ExternalSaveService;
  let externalRteSaveService: ExternalRteSaveService;
  let stateContentService: StateContentService;

  let _getContent = function (contentId: string, contentString: string) {
    return SubtitledHtml.createFromBackendDict({
      content_id: contentId,
      html: contentString,
    });
  };

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      declarations: [StateContentEditorComponent, MockTranslatePipe],
      providers: [ChangeListService, ExternalSaveService, StateContentService],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  }));

  beforeEach(() => {
    spyOn(TestBed.inject(UserService), 'getUserInfoAsync').and.resolveTo(
      UserInfo.createDefault()
    );
    fixture = TestBed.createComponent(StateContentEditorComponent);
    component = fixture.componentInstance;

    changeListService = TestBed.inject(ChangeListService);
    externalSaveService = TestBed.inject(ExternalSaveService);
    externalRteSaveService = TestBed.inject(ExternalRteSaveService);
    stateContentService = TestBed.inject(StateContentService);

    fixture.detectChanges();
  });

  it('should start with the content editor not being open', function () {
    component.ngOnInit();

    expect(component.contentEditorIsOpen).toBeFalse();
  });

  it('should save hint when external save event is triggered', fakeAsync(() => {
    let onExternalSaveEmitter = new EventEmitter();
    spyOnProperty(externalSaveService, 'onExternalSave').and.returnValue(
      onExternalSaveEmitter
    );
    spyOn(component.saveStateContent, 'emit').and.callThrough();

    component.ngOnInit();
    component.contentEditorIsOpen = true;

    onExternalSaveEmitter.emit();
    tick();

    expect(component.saveStateContent.emit).toHaveBeenCalled();
  }));

  it('should hide card height limit warning', function () {
    component.cardHeightLimitWarningIsShown = true;
    component.hideCardHeightLimitWarning();

    expect(component.cardHeightLimitWarningIsShown).toBeFalse();
  });

  it('should show card height limit warning', function () {
    stateContentService.displayed = _getContent('content', '');

    expect(component.isCardContentLengthLimitReached()).toBeFalse();
  });

  it('should correctly handle no-op edits', function () {
    component.ngOnInit();

    expect(component.contentEditorIsOpen).toBeFalse();
    expect(stateContentService.savedMemento).toEqual(
      _getContent('content', '')
    );

    component.openStateContentEditor();

    expect(component.contentEditorIsOpen).toBeTrue();

    stateContentService.displayed = _getContent('content', '');
    component.onSaveContentButtonClicked();

    expect(component.contentEditorIsOpen).toBeFalse();
    expect(changeListService.getChangeList()).toEqual([]);
  });

  it('should check that content edits are saved correctly', function () {
    spyOn(component.saveStateContent, 'emit');

    component.ngOnInit();

    expect(changeListService.getChangeList()).toEqual([]);

    component.openStateContentEditor();
    stateContentService.displayed = _getContent('content', 'babababa');
    component.onSaveContentButtonClicked();

    expect(component.saveStateContent.emit).toHaveBeenCalled();

    component.openStateContentEditor();
    stateContentService.displayed = _getContent(
      'content',
      'And now for something completely different.'
    );
    component.onSaveContentButtonClicked();

    expect(component.saveStateContent.emit).toHaveBeenCalled();
  });

  it('should not save changes to content when edit is cancelled', function () {
    component.ngOnInit();
    const contentBeforeEdit = cloneDeep(stateContentService.savedMemento);

    stateContentService.displayed = _getContent('content', 'Test Content');

    component.cancelEdit();

    expect(component.contentEditorIsOpen).toBeFalse();
    expect(stateContentService.savedMemento).toEqual(contentBeforeEdit);
    expect(stateContentService.displayed).toEqual(contentBeforeEdit);
  });

  it('should call the callback function on-save', function () {
    spyOn(component.saveStateContent, 'emit');

    component.onSaveContentButtonClicked();

    expect(component.saveStateContent.emit).toHaveBeenCalled();
  });

  it('should update content html on local value change', function () {
    stateContentService.displayed = _getContent('content', 'old html');
    component.updateContentHtml('new html');
    expect(stateContentService.displayed._html).toBe('new html');

    component.updateContentHtml(null);
    expect(stateContentService.displayed._html).toBe('');
  });

  describe('content autosave', () => {
    let isInExplorationEditorPage: jasmine.Spy<() => boolean>;

    beforeEach(() => {
      const pageContextService = TestBed.inject(PageContextService);
      isInExplorationEditorPage = spyOn(
        pageContextService,
        'isInExplorationEditorPage'
      ).and.returnValue(true);
      spyOn(component.saveStateContent, 'emit');
      stateContentService.init('Introduction', _getContent('content', 'Start'));
      component.openStateContentEditor();
    });

    it('should save the latest edit without closing the editor', fakeAsync(() => {
      component.updateContentHtml('First edit');
      tick(300);
      component.updateContentHtml('Second edit');
      tick(499);

      expect(component.saveStateContent.emit).not.toHaveBeenCalled();

      tick(1);

      const savedContent = _getContent('content', 'Second edit');
      expect(component.saveStateContent.emit).toHaveBeenCalledOnceWith({
        content: savedContent,
        checkTranslations: false,
      });
      expect(stateContentService.savedMemento).toEqual(savedContent);
      expect(component.contentEditorIsOpen).toBeTrue();
    }));

    it('should skip unchanged content', fakeAsync(() => {
      component.updateContentHtml('Start');
      tick(500);

      expect(component.saveStateContent.emit).not.toHaveBeenCalled();
    }));

    it('should autosave a content update without an open edit session', fakeAsync(() => {
      component.cancelEdit();
      component.updateContentHtml('Updated content');
      tick(500);

      expect(component.saveStateContent.emit).toHaveBeenCalledOnceWith({
        content: _getContent('content', 'Updated content'),
        checkTranslations: false,
      });
    }));

    it('should ignore an added XHTML namespace', fakeAsync(() => {
      stateContentService.init(
        'Introduction',
        _getContent('content', '<p>Original</p>')
      );
      component.updateContentHtml(
        '<p xmlns="http://www.w3.org/1999/xhtml">Original</p>'
      );
      tick(500);

      expect(component.saveStateContent.emit).not.toHaveBeenCalled();
    }));

    it('should save text changes with an added XHTML namespace', fakeAsync(() => {
      stateContentService.init(
        'Introduction',
        _getContent('content', '<p>Original</p>')
      );
      const editedHtml = '<p xmlns="http://www.w3.org/1999/xhtml">Edited</p>';
      component.updateContentHtml(editedHtml);
      tick(500);

      expect(component.saveStateContent.emit).toHaveBeenCalledOnceWith({
        content: _getContent('content', editedHtml),
        checkTranslations: false,
      });
    }));

    it('should skip autosave if the edit is reverted in time', fakeAsync(() => {
      stateContentService.init(
        'Introduction',
        _getContent('content', '<p>Start</p>')
      );
      component.updateContentHtml('<p>Pending edit</p>');
      tick(300);
      component.updateContentHtml(
        '<p xmlns="http://www.w3.org/1999/xhtml">Start</p>'
      );
      tick(500);

      expect(component.saveStateContent.emit).not.toHaveBeenCalled();
      expect(stateContentService.savedMemento.html).toBe('<p>Start</p>');
    }));

    it('should autosave content at the exact length limit', fakeAsync(() => {
      const content = 'a'.repeat(4500);
      component.updateContentHtml(content);
      tick(500);

      expect(component.saveStateContent.emit).toHaveBeenCalledOnceWith({
        content: _getContent('content', content),
        checkTranslations: false,
      });
    }));

    it('should skip content that exceeds the length limit', fakeAsync(() => {
      component.updateContentHtml('a'.repeat(4501));
      tick(500);

      expect(component.isCardContentLengthLimitReached()).toBeTrue();
      expect(component.saveStateContent.emit).not.toHaveBeenCalled();
      expect(stateContentService.savedMemento.html).toBe('Start');
    }));

    it('should skip autosaving a replaced state', fakeAsync(() => {
      component.updateContentHtml('Pending edit');
      stateContentService.init('Another card', _getContent('content', 'Other'));
      stateContentService.displayed.html = 'Other pending edit';
      tick(500);

      expect(component.saveStateContent.emit).not.toHaveBeenCalled();
      expect(stateContentService.savedMemento.html).toBe('Other');
    }));

    it('should skip autosave outside the exploration editor', fakeAsync(() => {
      isInExplorationEditorPage.and.returnValue(false);
      component.updateContentHtml('Question edit');
      tick(500);

      expect(component.saveStateContent.emit).not.toHaveBeenCalled();
      expect(stateContentService.displayed.html).toBe('Question edit');
    }));

    it('should preserve manual Save and Cancel for questions', fakeAsync(() => {
      component.cancelEdit();
      isInExplorationEditorPage.and.returnValue(false);
      component.openStateContentEditor();
      component.updateContentHtml('Question edit');
      tick(500);

      expect(component.saveStateContent.emit).not.toHaveBeenCalled();
      component.cancelEdit();
      expect(stateContentService.displayed.html).toBe('Start');

      component.openStateContentEditor();
      component.updateContentHtml('Saved question edit');
      component.onSaveContentButtonClicked();
      tick(500);

      expect(component.saveStateContent.emit).toHaveBeenCalledOnceWith({
        content: _getContent('content', 'Saved question edit'),
        checkTranslations: true,
      });
      expect(stateContentService.savedMemento.html).toBe('Saved question edit');
    }));

    it('should flush a pending edit on destruction', fakeAsync(() => {
      component.updateContentHtml('Pending edit');
      tick(100);
      fixture.destroy();

      expect(component.saveStateContent.emit).toHaveBeenCalledOnceWith({
        content: _getContent('content', 'Pending edit'),
        checkTranslations: false,
      });

      tick(500);

      expect(component.saveStateContent.emit).toHaveBeenCalledTimes(1);
    }));

    it('should discard pending edits on Cancel', fakeAsync(() => {
      component.updateContentHtml('Pending edit');
      component.cancelEdit();
      tick(500);

      expect(component.saveStateContent.emit).not.toHaveBeenCalled();
      expect(stateContentService.displayed.html).toBe('Start');
      expect(stateContentService.savedMemento.html).toBe('Start');
      expect(component.contentEditorIsOpen).toBeFalse();
    }));

    it('should leave a replaced state intact on Cancel', fakeAsync(() => {
      component.updateContentHtml('Pending edit');
      stateContentService.init('Another card', _getContent('content', 'Other'));
      component.cancelEdit();
      tick(500);

      expect(component.saveStateContent.emit).not.toHaveBeenCalled();
      expect(stateContentService.displayed.html).toBe('Other');
      expect(stateContentService.savedMemento.html).toBe('Other');
    }));

    it('should discard pending edits via the Cancel button', fakeAsync(() => {
      fixture.detectChanges();
      component.updateContentHtml('Pending edit');
      tick(100);

      fixture.debugElement
        .query(By.css('button.btn-secondary'))
        .triggerEventHandler('click', null);
      fixture.destroy();
      tick(500);

      expect(component.saveStateContent.emit).not.toHaveBeenCalled();
      expect(stateContentService.displayed.html).toBe('Start');
      expect(component.contentEditorIsOpen).toBeFalse();
    }));

    it('should restart autosave after reopening the editor', fakeAsync(() => {
      component.updateContentHtml('Cancelled edit');
      tick(300);
      component.cancelEdit();
      component.openStateContentEditor();
      component.updateContentHtml('New edit');
      tick(200);

      expect(component.saveStateContent.emit).not.toHaveBeenCalled();

      tick(300);

      expect(component.saveStateContent.emit).toHaveBeenCalledOnceWith({
        content: _getContent('content', 'New edit'),
        checkTranslations: false,
      });
      expect(stateContentService.savedMemento.html).toBe('New edit');
    }));

    it('should save pending edits via the Save Content button', fakeAsync(() => {
      component.updateContentHtml('Manual edit');
      component.onSaveContentButtonClicked();
      tick(500);

      expect(component.saveStateContent.emit).toHaveBeenCalledOnceWith({
        content: _getContent('content', 'Manual edit'),
        checkTranslations: true,
      });
      expect(component.contentEditorIsOpen).toBeFalse();
    }));

    it('should save pending edits on external save', fakeAsync(() => {
      component.updateContentHtml('External edit');
      externalSaveService.onExternalSave.emit();
      tick(500);

      expect(component.saveStateContent.emit).toHaveBeenCalledOnceWith({
        content: _getContent('content', 'External edit'),
        checkTranslations: true,
      });
      expect(component.contentEditorIsOpen).toBeFalse();
    }));
  });

  describe('autosaving exploration content', () => {
    const stateName = 'Introduction';
    const draftUrl = '/createhandler/autosave_draft/test';
    let explorationStatesService: ExplorationStatesService;
    let httpTestingController: HttpTestingController;
    let openModal: jasmine.Spy<NgbModal['open']>;

    const flushDraftRequest = (request: TestRequest): void => {
      request.flush({
        draft_change_list_id: 1,
        is_version_of_draft_valid: true,
        changes_are_mergeable: true,
      });
      tick();
    };

    beforeEach(() => {
      spyOn(
        TestBed.inject(PageContextService),
        'isInExplorationEditorPage'
      ).and.returnValue(true);
      explorationStatesService = TestBed.inject(ExplorationStatesService);
      httpTestingController = TestBed.inject(HttpTestingController);
      openModal = spyOn(TestBed.inject(NgbModal), 'open').and.returnValue({
        componentInstance: {},
      } as NgbModalRef);
      const explorationDataService = TestBed.inject(ExplorationDataService);
      explorationDataService.explorationId = 'test';
      explorationDataService.explorationDraftAutosaveUrl = draftUrl;
      explorationDataService.data = {version: 1} as ExplorationBackendDict;

      const state = State.createDefaultState(stateName, 'content', 'feedback');
      state.content.html = 'Start';
      explorationStatesService.init({[stateName]: state.toBackendDict()}, true);
      stateContentService.init(stateName, state.content);
      component.directiveSubscriptions.add(
        component.saveStateContent.subscribe(({content, checkTranslations}) =>
          explorationStatesService.saveStateContent(
            stateName,
            cloneDeep(content),
            checkTranslations
          )
        )
      );
      spyOn(explorationStatesService, 'saveStateContent').and.callThrough();
    });

    afterEach(() => {
      httpTestingController.verify();
    });

    it('should clear a single autosave after the in-flight draft write', fakeAsync(() => {
      component.openStateContentEditor();
      component.updateContentHtml('Autosaved edit');
      tick(500 + changeListService.DEFAULT_WAIT_FOR_AUTOSAVE_MSEC);
      const autosaveRequest = httpTestingController.expectOne(draftUrl);
      expect(changeListService.getChangeList().length).toBe(1);
      expect(
        explorationStatesService.getStateContentMemento(stateName).html
      ).toBe('Autosaved edit');
      expect(openModal).not.toHaveBeenCalled();
      expect(explorationStatesService.initalContentsMapping.content).toEqual(
        _getContent('content', 'Start')
      );

      component.cancelEdit();

      expect(changeListService.getChangeList()).toEqual([]);
      expect(explorationStatesService.saveStateContent).toHaveBeenCalledTimes(
        1
      );
      expect(
        explorationStatesService.getStateContentMemento(stateName).html
      ).toBe('Start');
      expect(stateContentService.displayed.html).toBe('Start');
      expect(stateContentService.savedMemento.html).toBe('Start');
      expect(component.contentEditorIsOpen).toBeFalse();
      expect(openModal).not.toHaveBeenCalled();
      httpTestingController.expectNone(draftUrl);

      flushDraftRequest(autosaveRequest);
      const cancelRequest = httpTestingController.expectOne(draftUrl);
      expect(cancelRequest.request.method).toBe('PUT');
      expect(cancelRequest.request.body).toEqual({change_list: [], version: 1});
      flushDraftRequest(cancelRequest);
    }));

    it('should wait only for the Cancel write and keep edits made while it waits', fakeAsync(() => {
      const autosaveDelay =
        500 + changeListService.DEFAULT_WAIT_FOR_AUTOSAVE_MSEC;
      component.openStateContentEditor();
      component.updateContentHtml('First edit');
      tick(autosaveDelay);
      const firstAutosave = httpTestingController.expectOne(draftUrl);
      component.updateContentHtml('Second edit');
      tick(autosaveDelay);
      const secondAutosave = httpTestingController.expectOne(draftUrl);

      component.cancelEdit();
      httpTestingController.expectNone(draftUrl);

      changeListService.editExplorationProperty('title', 'New title', 'Title');
      tick(changeListService.DEFAULT_WAIT_FOR_AUTOSAVE_MSEC);
      const titleAutosave = httpTestingController.expectOne(draftUrl);
      const remainingChanges = changeListService.getChangeList();
      expect(remainingChanges.length).toBe(1);

      flushDraftRequest(titleAutosave);
      flushDraftRequest(secondAutosave);
      httpTestingController.expectNone(draftUrl);
      flushDraftRequest(firstAutosave);

      const cancelRequest = httpTestingController.expectOne(draftUrl);
      expect(cancelRequest.request.body).toEqual({
        change_list: remainingChanges,
        version: 1,
      });
      flushDraftRequest(cancelRequest);
    }));

    it('should remove both autosaves and keep the previous confirmed content', fakeAsync(() => {
      component.openStateContentEditor();
      component.updateContentHtml('Manual edit');
      component.onSaveContentButtonClicked();
      tick(changeListService.DEFAULT_WAIT_FOR_AUTOSAVE_MSEC);
      flushDraftRequest(httpTestingController.expectOne(draftUrl));
      const previousChanges = changeListService.getChangeList();

      component.openStateContentEditor();
      component.updateContentHtml('First autosave');
      tick(500 + changeListService.DEFAULT_WAIT_FOR_AUTOSAVE_MSEC);
      flushDraftRequest(httpTestingController.expectOne(draftUrl));
      component.updateContentHtml('Second autosave');
      tick(500);
      expect(changeListService.getChangeList().length).toBe(3);

      component.updateContentHtml('Pending edit');
      component.cancelEdit();

      expect(changeListService.getChangeList()).toEqual(previousChanges);
      expect(explorationStatesService.saveStateContent).toHaveBeenCalledTimes(
        3
      );
      expect(
        explorationStatesService.getStateContentMemento(stateName).html
      ).toBe('Manual edit');
      expect(stateContentService.displayed.html).toBe('Manual edit');
      expect(stateContentService.savedMemento.html).toBe('Manual edit');

      const cancelRequest = httpTestingController.expectOne(draftUrl);
      expect(cancelRequest.request.body).toEqual({
        change_list: previousChanges,
        version: 1,
      });
      flushDraftRequest(cancelRequest);
      tick(500);
    }));

    it('should keep an intervening change and record the revert without a translation prompt', fakeAsync(() => {
      const baseline = _getContent('content', 'Previous baseline');
      explorationStatesService.initalContentsMapping.content = baseline;
      component.openStateContentEditor();
      component.updateContentHtml('Autosaved edit');
      tick(500);
      explorationStatesService.saveCardIsCheckpoint(stateName, true);
      const mixedChanges = changeListService.getChangeList();
      expect(mixedChanges.length).toBe(2);

      component.cancelEdit();
      tick(changeListService.DEFAULT_WAIT_FOR_AUTOSAVE_MSEC);

      const changes = changeListService.getChangeList();
      expect(changes).toEqual([
        ...mixedChanges,
        {
          cmd: 'edit_state_property',
          state_name: stateName,
          property_name: 'content',
          old_value: _getContent('content', 'Autosaved edit').toBackendDict(),
          new_value: _getContent('content', 'Start').toBackendDict(),
        },
      ]);
      expect(
        explorationStatesService.getState(stateName).cardIsCheckpoint
      ).toBeTrue();
      expect(
        explorationStatesService.getStateContentMemento(stateName).html
      ).toBe('Start');
      expect(openModal).not.toHaveBeenCalled();
      expect(explorationStatesService.initalContentsMapping.content).toEqual(
        baseline
      );

      const cancelRequest = httpTestingController.expectOne(draftUrl);
      expect(cancelRequest.request.body).toEqual({
        change_list: changes,
        version: 1,
      });
      flushDraftRequest(cancelRequest);
    }));

    const expectPromptAfterAutosave = (confirmSave: () => void): void => {
      component.openStateContentEditor();
      component.updateContentHtml('Autosaved edit');
      tick(500 + changeListService.DEFAULT_WAIT_FOR_AUTOSAVE_MSEC);
      flushDraftRequest(httpTestingController.expectOne(draftUrl));
      expect(openModal).not.toHaveBeenCalled();

      confirmSave();

      expect(openModal).toHaveBeenCalledOnceWith(
        MarkTranslationsAsNeedingUpdateModalComponent,
        jasmine.any(Object)
      );
      expect(explorationStatesService.initalContentsMapping.content).toEqual(
        _getContent('content', 'Autosaved edit')
      );
      expect(changeListService.getChangeList().length).toBe(1);
      expect(component.contentEditorIsOpen).toBeFalse();
      tick(changeListService.DEFAULT_WAIT_FOR_AUTOSAVE_MSEC);
    };

    it('should prompt on Save Content after autosaving the same text', fakeAsync(() => {
      expectPromptAfterAutosave(() => component.onSaveContentButtonClicked());
    }));

    it('should prompt on external save after autosaving the same text', fakeAsync(() => {
      expectPromptAfterAutosave(() =>
        externalSaveService.onExternalSave.emit()
      );
    }));

    it('should save without a translation prompt outside a story-linked lesson', fakeAsync(() => {
      explorationStatesService.contentChangesCanAffectTranslations = false;
      component.openStateContentEditor();
      component.updateContentHtml('Autosaved edit');
      tick(500);
      component.updateContentHtml('Manual edit');
      component.onSaveContentButtonClicked();
      tick(changeListService.DEFAULT_WAIT_FOR_AUTOSAVE_MSEC);
      flushDraftRequest(httpTestingController.expectOne(draftUrl));

      expect(openModal).not.toHaveBeenCalled();
      expect(explorationStatesService.initalContentsMapping.content).toEqual(
        _getContent('content', 'Start')
      );
      expect(
        explorationStatesService.getStateContentMemento(stateName).html
      ).toBe('Manual edit');
      expect(changeListService.getChangeList().length).toBe(2);
    }));
  });

  it('should emit onExternalRteSave before saving content', function () {
    spyOn(externalRteSaveService.onExternalRteSave, 'emit');

    component.onSaveContentButtonClicked();

    expect(externalRteSaveService.onExternalRteSave.emit).toHaveBeenCalled();
  });

  it('should update when card height limit is reached', () => {
    component.cardHeightLimitReached = false;
    spyOn(component, 'isCardHeightLimitReached').and.returnValue(
      !component.cardHeightLimitReached
    );

    component.ngAfterViewChecked();

    expect(component.cardHeightLimitReached).toBeTrue();
    expect(component.isCardHeightLimitReached).toHaveBeenCalled();
  });

  it('should return false if shadow preview card is not present', () => {
    spyOn(document, 'querySelector').and.returnValue(null);

    const result = component.isCardHeightLimitReached();

    expect(result).toBeFalse();
  });

  describe('isFormulaAsText', () => {
    it('should call mathFormulaDetectionService', () => {
      const mathService = TestBed.inject(MathFormulaDetectionService);
      spyOn(mathService, 'isFormulaAsText').and.returnValue(true);

      const result = component.isFormulaAsText('1+1=2');

      expect(mathService.isFormulaAsText).toHaveBeenCalledWith('1+1=2');
      expect(result).toBeTrue();
    });
  });

  describe('toggleMathWarning', () => {
    it('should toggle mathWarningIsMinimized', () => {
      expect(component.mathWarningIsMinimized).toBeFalse();
      component.toggleMathWarning();
      expect(component.mathWarningIsMinimized).toBeTrue();
      component.toggleMathWarning();
      expect(component.mathWarningIsMinimized).toBeFalse();
    });
  });
});
