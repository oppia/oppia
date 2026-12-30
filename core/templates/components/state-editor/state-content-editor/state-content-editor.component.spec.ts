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
import {HttpClientTestingModule} from '@angular/common/http/testing';
import {By} from '@angular/platform-browser';

import {StateContentEditorComponent} from './state-content-editor.component';
import {MockTranslatePipe} from 'tests/unit-test-utils';
import {SubtitledHtml} from 'domain/exploration/subtitled-html.model';

import {ChangeListService} from 'pages/exploration-editor-page/services/change-list.service';
import {ExternalSaveService} from 'services/external-save.service';
import {ExternalRteSaveService} from 'services/external-rte-save.service';
import {StateContentService} from 'components/state-editor/state-editor-properties-services/state-content.service';
import {MathFormulaDetectionService} from 'services/math-formula-detection.service';
import {PageContextService} from 'services/page-context.service';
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
      expect(component.saveStateContent.emit).toHaveBeenCalledOnceWith(
        savedContent
      );
      expect(stateContentService.savedMemento).toEqual(savedContent);
      expect(component.contentEditorIsOpen).toBeTrue();
    }));

    it('should skip unchanged content', fakeAsync(() => {
      component.updateContentHtml('Start');
      tick(500);

      expect(component.saveStateContent.emit).not.toHaveBeenCalled();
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

      expect(component.saveStateContent.emit).toHaveBeenCalledOnceWith(
        _getContent('content', editedHtml)
      );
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

      expect(component.saveStateContent.emit).toHaveBeenCalledOnceWith(
        _getContent('content', content)
      );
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

      expect(component.saveStateContent.emit).toHaveBeenCalledOnceWith(
        _getContent('content', 'Saved question edit')
      );
      expect(stateContentService.savedMemento.html).toBe('Saved question edit');
    }));

    it('should flush a pending edit on destruction', fakeAsync(() => {
      component.updateContentHtml('Pending edit');
      tick(100);
      fixture.destroy();

      expect(component.saveStateContent.emit).toHaveBeenCalledOnceWith(
        _getContent('content', 'Pending edit')
      );

      tick(500);

      expect(component.saveStateContent.emit).toHaveBeenCalledTimes(1);
    }));

    it('should save the original content on Cancel', fakeAsync(() => {
      component.cancelEdit();
      stateContentService.init(
        'Introduction',
        _getContent('content', '<p>Original</p>')
      );
      component.openStateContentEditor();
      component.updateContentHtml(
        '<p xmlns="http://www.w3.org/1999/xhtml">First edit</p>'
      );
      tick(500);
      component.updateContentHtml(
        '<p xmlns="http://www.w3.org/1999/xhtml">Second edit</p>'
      );
      tick(500);

      expect(component.saveStateContent.emit).toHaveBeenCalledTimes(2);

      component.updateContentHtml('Pending edit');
      component.cancelEdit();
      tick(500);

      expect(component.saveStateContent.emit).toHaveBeenCalledTimes(3);
      expect(component.saveStateContent.emit).toHaveBeenCalledWith(
        _getContent('content', '<p>Original</p>')
      );
      expect(stateContentService.displayed.html).toBe('<p>Original</p>');
      expect(stateContentService.savedMemento.html).toBe('<p>Original</p>');
      expect(component.contentEditorIsOpen).toBeFalse();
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

    it('should restore the last confirmed content on Cancel', fakeAsync(() => {
      component.updateContentHtml('Manual edit');
      component.onSaveContentButtonClicked();
      component.openStateContentEditor();
      component.updateContentHtml('Autosaved edit');
      tick(500);
      component.cancelEdit();

      expect(stateContentService.displayed.html).toBe('Manual edit');
      expect(stateContentService.savedMemento.html).toBe('Manual edit');
      expect(component.saveStateContent.emit).toHaveBeenCalledTimes(3);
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

      expect(component.saveStateContent.emit).toHaveBeenCalledOnceWith(
        _getContent('content', 'New edit')
      );
      expect(stateContentService.savedMemento.html).toBe('New edit');
    }));

    it('should save pending edits via the Save Content button', fakeAsync(() => {
      component.updateContentHtml('Manual edit');
      component.onSaveContentButtonClicked();
      tick(500);

      expect(component.saveStateContent.emit).toHaveBeenCalledOnceWith(
        _getContent('content', 'Manual edit')
      );
      expect(component.contentEditorIsOpen).toBeFalse();
    }));

    it('should save pending edits on external save', fakeAsync(() => {
      component.updateContentHtml('External edit');
      externalSaveService.onExternalSave.emit();
      tick(500);

      expect(component.saveStateContent.emit).toHaveBeenCalledOnceWith(
        _getContent('content', 'External edit')
      );
      expect(component.contentEditorIsOpen).toBeFalse();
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
