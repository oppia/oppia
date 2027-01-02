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

    const expectAutosave = (html: string, checkTranslations: boolean): void => {
      expect(component.saveStateContent.emit).toHaveBeenCalledOnceWith({
        content: _getContent('content', html),
        checkTranslations,
      });
    };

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

      expectAutosave('Second edit', false);
      expect(stateContentService.savedMemento.html).toBe('Second edit');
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

      expectAutosave('Updated content', false);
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

      expectAutosave(editedHtml, false);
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

      expectAutosave(content, false);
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

    it('should skip autosave when the memento catches up before the timer', fakeAsync(() => {
      component.updateContentHtml('Caught up');
      stateContentService.saveDisplayedValue();
      tick(500);

      expect(component.saveStateContent.emit).not.toHaveBeenCalled();
    }));

    it('should skip autosave outside the exploration editor', fakeAsync(() => {
      isInExplorationEditorPage.and.returnValue(false);
      component.updateContentHtml('Question edit');
      tick(500);

      expect(component.saveStateContent.emit).not.toHaveBeenCalled();
      expect(stateContentService.displayed.html).toBe('Question edit');
    }));

    it('should flush a pending edit on destruction', fakeAsync(() => {
      component.updateContentHtml('Pending edit');
      tick(100);
      fixture.destroy();

      expectAutosave('Pending edit', false);

      tick(500);

      expect(component.saveStateContent.emit).toHaveBeenCalledTimes(1);
    }));

    it('should discard pending edits on Cancel', fakeAsync(() => {
      component.updateContentHtml('Pending edit');
      component.cancelEdit();
      fixture.destroy();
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

    it('should save pending edits via the Save Content button', fakeAsync(() => {
      component.updateContentHtml('Manual edit');
      component.onSaveContentButtonClicked();
      tick(500);

      expectAutosave('Manual edit', true);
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

    const draftDelay = (): number =>
      500 + changeListService.DEFAULT_WAIT_FOR_AUTOSAVE_MSEC;

    const queueDraftEdit = (html: string): TestRequest => {
      component.updateContentHtml(html);
      tick(draftDelay());
      return httpTestingController.expectOne(draftUrl);
    };

    const expectDraft = (
      request: TestRequest,
      changeList: ReturnType<ChangeListService['getChangeList']>
    ): void => {
      expect(request.request.body).toEqual({
        change_list: changeList,
        version: 1,
      });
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
        result: Promise.resolve(),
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
      const autosaveRequest = queueDraftEdit('Autosaved edit');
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
      expectDraft(cancelRequest, []);
      flushDraftRequest(cancelRequest);
    }));

    it('should serialize the Cancel write and keep edits made while it waits', fakeAsync(() => {
      component.openStateContentEditor();
      const firstAutosave = queueDraftEdit('First edit');
      component.updateContentHtml('Second edit');
      tick(500);
      tick(changeListService.DEFAULT_WAIT_FOR_AUTOSAVE_MSEC);
      httpTestingController.expectNone(draftUrl);

      component.cancelEdit();
      httpTestingController.expectNone(draftUrl);

      changeListService.editExplorationProperty('title', 'New title', 'Title');
      tick(changeListService.DEFAULT_WAIT_FOR_AUTOSAVE_MSEC);
      httpTestingController.expectNone(draftUrl);
      const remainingChanges = changeListService.getChangeList();
      expect(remainingChanges.length).toBe(1);

      flushDraftRequest(firstAutosave);

      const latestRequest = httpTestingController.expectOne(draftUrl);
      expectDraft(latestRequest, remainingChanges);
      flushDraftRequest(latestRequest);
    }));

    it('should remove both autosaves and keep the previous confirmed content', fakeAsync(() => {
      component.openStateContentEditor();
      component.updateContentHtml('Manual edit');
      component.onSaveContentButtonClicked();
      tick(changeListService.DEFAULT_WAIT_FOR_AUTOSAVE_MSEC);
      flushDraftRequest(httpTestingController.expectOne(draftUrl));
      const previousChanges = changeListService.getChangeList();

      component.openStateContentEditor();
      flushDraftRequest(queueDraftEdit('First autosave'));
      component.updateContentHtml('Second autosave');
      tick(500);
      expect(changeListService.getChangeList().length).toBe(2);
      expect(changeListService.getChangeList()[1]).toEqual({
        cmd: 'edit_state_property',
        state_name: stateName,
        property_name: 'content',
        old_value: _getContent('content', 'Manual edit').toBackendDict(),
        new_value: _getContent('content', 'Second autosave').toBackendDict(),
      });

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
      expectDraft(cancelRequest, previousChanges);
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
      expectDraft(cancelRequest, changes);
      flushDraftRequest(cancelRequest);
    }));

    it('should restore the Leave as is decision when Cancel restores content', fakeAsync(() => {
      component.openStateContentEditor();
      component.updateContentHtml('Saved B');
      component.onSaveContentButtonClicked();
      tick(changeListService.DEFAULT_WAIT_FOR_AUTOSAVE_MSEC);
      flushDraftRequest(httpTestingController.expectOne(draftUrl));
      expect(openModal).toHaveBeenCalledTimes(1);
      openModal.calls.reset();

      // Reopen, autosave C, then Cancel (discard branch).
      component.openStateContentEditor();
      flushDraftRequest(queueDraftEdit('Autosaved C'));
      component.cancelEdit();
      flushDraftRequest(httpTestingController.expectOne(draftUrl));

      let reviewPassed = false;
      explorationStatesService
        .reviewDraftContentTranslations()
        .then(result => (reviewPassed = result));
      tick();
      expect(reviewPassed).toBeTrue();
      expect(openModal).not.toHaveBeenCalled();

      // Reopen, autosave C, make an unrelated change, then Cancel (fallback branch).
      component.openStateContentEditor();
      component.updateContentHtml('Autosaved C2');
      tick(500);
      explorationStatesService.saveCardIsCheckpoint(stateName, true);
      component.cancelEdit();
      tick(changeListService.DEFAULT_WAIT_FOR_AUTOSAVE_MSEC);
      flushDraftRequest(httpTestingController.expectOne(draftUrl));

      reviewPassed = false;
      explorationStatesService
        .reviewDraftContentTranslations()
        .then(result => (reviewPassed = result));
      tick();
      expect(reviewPassed).toBeTrue();
      expect(openModal).not.toHaveBeenCalled();

      // Reopen, autosave C then back to B, change checkpoint, then Cancel
      // (fallback branch where hasChanged() is false).
      component.openStateContentEditor();
      component.updateContentHtml('Autosaved C3');
      tick(500);
      component.updateContentHtml('Saved B');
      tick(500);
      explorationStatesService.saveCardIsCheckpoint(stateName, false);
      component.cancelEdit();
      tick(changeListService.DEFAULT_WAIT_FOR_AUTOSAVE_MSEC);
      flushDraftRequest(httpTestingController.expectOne(draftUrl));

      reviewPassed = false;
      explorationStatesService
        .reviewDraftContentTranslations()
        .then(result => (reviewPassed = result));
      tick();
      expect(reviewPassed).toBeTrue();
      expect(openModal).not.toHaveBeenCalled();
    }));

    it('should prompt on Save Content after autosaving the same text', fakeAsync(() => {
      component.openStateContentEditor();
      flushDraftRequest(queueDraftEdit('Autosaved edit'));
      expect(openModal).not.toHaveBeenCalled();

      component.onSaveContentButtonClicked();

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
