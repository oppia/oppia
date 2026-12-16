// Copyright 2021 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Unit test for State Editor Component.
 */

import {HttpClientTestingModule} from '@angular/common/http/testing';
import {EventEmitter, NO_ERRORS_SCHEMA} from '@angular/core';
import {By} from '@angular/platform-browser';
import {
  ComponentFixture,
  fakeAsync,
  TestBed,
  tick,
  waitForAsync,
} from '@angular/core/testing';
import {AnswerGroup} from 'domain/exploration/answer-group.model';
import {Outcome} from 'domain/exploration/outcome.model';
import {Solution} from 'domain/exploration/solution.model';
import {SubtitledHtml} from 'domain/exploration/subtitled-html.model';
import {State} from 'domain/state/state.model';
import {WindowDimensionsService} from 'services/contextual/window-dimensions.service';
import {StateContentService} from './state-editor-properties-services/state-content.service';
import {StateEditorService} from './state-editor-properties-services/state-editor.service';
import {StateInteractionIdService} from './state-editor-properties-services/state-interaction-id.service';
import {StateEditorComponent} from './state-editor.component';

describe('State Editor Component', () => {
  let component: StateEditorComponent;
  let fixture: ComponentFixture<StateEditorComponent>;
  let windowDimensionsService: WindowDimensionsService;
  let stateEditorService: StateEditorService;
  let stateInteractionIdService: StateInteractionIdService;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      declarations: [StateEditorComponent],
      providers: [
        WindowDimensionsService,
        StateEditorService,
        StateInteractionIdService,
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(StateEditorComponent);
    component = fixture.componentInstance;

    windowDimensionsService = TestBed.inject(WindowDimensionsService);
    stateEditorService = TestBed.inject(StateEditorService);
    stateInteractionIdService = TestBed.inject(StateInteractionIdService);

    spyOn(stateEditorService, 'getActiveStateName').and.returnValue(
      'Introduction'
    );
  });

  afterEach(() => {
    component.ngOnDestroy();
  });

  it('should leave state content scrolling normally by default', () => {
    fixture.detectChanges();

    const card = fixture.nativeElement.querySelector('mat-card');
    expect(component.stateContentShouldStayVisibleOnScroll).toBeFalse();
    expect(getComputedStyle(card).position).not.toBe('sticky');
    expect(
      fixture.nativeElement.querySelector('.oppia-review-question-header')
    ).toBeNull();
    expect(
      fixture.nativeElement.querySelector('#editorTabTourContentEditorTab')
        .hidden
    ).toBeFalse();
  });

  it('should start collapsed and toggle the full question without recreating it', () => {
    spyOn(windowDimensionsService, 'isWindowNarrow').and.returnValue(false);
    component.stateContentShouldStayVisibleOnScroll = true;
    TestBed.inject(StateContentService).savedMemento = new SubtitledHtml(
      '<p>What is <strong>2 &lt; 3</strong> &amp; why?</p>',
      'content'
    );
    fixture.detectChanges();

    const editor: HTMLElement = fixture.nativeElement;
    const toggle = editor.querySelector('button') as HTMLButtonElement;
    const content = editor.querySelector(
      '#editorTabTourContentEditorTab'
    ) as HTMLElement;
    const stateContentEditor = editor.querySelector(
      'oppia-state-content-editor'
    );
    const preview = editor.querySelector('.oppia-review-question-preview');

    expect(content.hidden).toBeTrue();
    expect(preview?.textContent?.trim()).toBe('What is 2 < 3 & why?');
    expect(toggle.textContent?.trim()).toBe('Expand');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(toggle.getAttribute('aria-controls')).toBe(content.id);
    expect(toggle.getAttribute('aria-label')).toBe('Expand question');

    toggle.click();
    fixture.detectChanges();

    expect(content.hidden).toBeFalse();
    expect(editor.querySelector('.oppia-review-question-preview')).toBeNull();
    expect(toggle.textContent?.trim()).toBe('Collapse');
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(toggle.getAttribute('aria-label')).toBe('Collapse question');
    expect(content.querySelector('.oppia-editor-card-avatar')).not.toBeNull();
    const avatar = content.querySelector(
      '.oppia-editor-card-avatar'
    ) as HTMLElement;
    expect(getComputedStyle(avatar).left).toBe('0px');
    expect(avatar.getBoundingClientRect().left).toBeGreaterThanOrEqual(
      content.getBoundingClientRect().left
    );
    expect(
      getComputedStyle(editor.querySelector('mat-card') as HTMLElement).overflow
    ).toBe('visible');

    toggle.click();
    fixture.detectChanges();

    expect(content.hidden).toBeTrue();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(editor.querySelector('oppia-state-content-editor')).toBe(
      stateContentEditor
    );
  });

  it('should allow expanding a question without a text preview on narrow windows', () => {
    spyOn(windowDimensionsService, 'isWindowNarrow').and.returnValue(true);
    component.stateContentShouldStayVisibleOnScroll = true;
    fixture.detectChanges();

    const editor: HTMLElement = fixture.nativeElement;
    expect(
      editor
        .querySelector('.oppia-review-question-preview')
        ?.textContent?.trim()
    ).toBe('Question');
    expect(editor.querySelector('.state-content-header-container')).toBeNull();

    (editor.querySelector('button') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(
      (editor.querySelector('#editorTabTourContentEditorTab') as HTMLElement)
        .hidden
    ).toBeFalse();
  });

  it('should truncate a long preview without hiding the expand text control', () => {
    component.stateContentShouldStayVisibleOnScroll = true;
    TestBed.inject(StateContentService).savedMemento = new SubtitledHtml(
      '<p>' + 'A very long question. '.repeat(100) + '</p>',
      'content'
    );
    fixture.detectChanges();

    const editor: HTMLElement = fixture.nativeElement;
    editor.style.display = 'block';
    editor.style.width = '280px';
    const preview = editor.querySelector(
      '.oppia-review-question-preview'
    ) as HTMLElement;
    const toggle = editor.querySelector('button') as HTMLButtonElement;
    const header = editor.querySelector(
      '.oppia-review-question-header'
    ) as HTMLElement;

    expect(preview.scrollWidth).toBeGreaterThan(preview.clientWidth);
    expect(getComputedStyle(preview).textOverflow).toBe('ellipsis');
    expect(preview.clientHeight).toBeLessThanOrEqual(
      parseFloat(getComputedStyle(preview).lineHeight)
    );
    expect(toggle.getBoundingClientRect().right).toBeLessThanOrEqual(
      header.getBoundingClientRect().right
    );
  });

  [280, 700].forEach(width => {
    it(
      'should keep expand and collapse aligned on the right at ' + width + 'px',
      () => {
        component.stateContentShouldStayVisibleOnScroll = true;
        TestBed.inject(StateContentService).savedMemento = new SubtitledHtml(
          '<p>A short question?</p>',
          'content'
        );
        fixture.detectChanges();

        const editor: HTMLElement = fixture.nativeElement;
        editor.style.display = 'block';
        editor.style.width = `${width}px`;
        const header = editor.querySelector(
          '.oppia-review-question-header'
        ) as HTMLElement;
        const toggle = editor.querySelector(
          '.oppia-review-question-toggle'
        ) as HTMLButtonElement;
        const headerRight =
          header.getBoundingClientRect().right -
          parseFloat(getComputedStyle(header).paddingRight);
        const collapsedBounds = toggle.getBoundingClientRect();

        expect(collapsedBounds.right).toBeCloseTo(headerRight, 0);

        toggle.click();
        fixture.detectChanges();

        const expandedBounds = toggle.getBoundingClientRect();
        expect(expandedBounds.right).toBeCloseTo(headerRight, 0);
        expect(expandedBounds.left).toBeCloseTo(collapsedBounds.left, 0);
        expect(getComputedStyle(toggle).textAlign).toBe('right');

        toggle.click();
        fixture.detectChanges();

        expect(toggle.getBoundingClientRect().right).toBeCloseTo(
          headerRight,
          0
        );
      }
    );
  });

  it('should shade and separate the header only while the question is expanded', () => {
    component.stateContentShouldStayVisibleOnScroll = true;
    fixture.detectChanges();

    const editor: HTMLElement = fixture.nativeElement;
    const header = editor.querySelector(
      '.oppia-review-question-header'
    ) as HTMLElement;
    const toggle = editor.querySelector(
      '.oppia-review-question-toggle'
    ) as HTMLButtonElement;

    expect(getComputedStyle(header).backgroundColor).toBe('rgb(255, 255, 255)');
    expect(getComputedStyle(header).borderBottomWidth).toBe('0px');

    toggle.click();
    fixture.detectChanges();

    expect(getComputedStyle(header).backgroundColor).toBe('rgb(245, 245, 245)');
    expect(getComputedStyle(header).borderBottomWidth).toBe('1px');
    expect(getComputedStyle(header).borderBottomStyle).toBe('solid');
    expect(getComputedStyle(header).borderBottomColor).toBe(
      'rgb(221, 221, 221)'
    );
    const content = editor.querySelector(
      '#editorTabTourContentEditorTab'
    ) as HTMLElement;
    expect(
      getComputedStyle(editor.querySelector('mat-card') as HTMLElement)
        .backgroundColor
    ).toBe('rgb(255, 255, 255)');
    expect(content.hidden).toBeFalse();

    toggle.click();
    fixture.detectChanges();

    expect(getComputedStyle(header).backgroundColor).toBe('rgb(255, 255, 255)');
    expect(getComputedStyle(header).borderBottomWidth).toBe('0px');
  });

  it('should keep opted-in state content visible while scrolling answers', () => {
    component.stateContentShouldStayVisibleOnScroll = true;
    fixture.detectChanges();

    const editor: HTMLElement = fixture.nativeElement;
    const card: HTMLElement = fixture.debugElement.query(
      By.css('mat-card')
    ).nativeElement;
    const responses: HTMLElement = fixture.debugElement.query(
      By.css('#editorTabTourStateResponsesTab')
    ).nativeElement;
    const originalParent = editor.parentElement as HTMLElement;
    const scroller = document.createElement('div');
    scroller.style.height = '400px';
    scroller.style.overflowY = 'auto';
    editor.style.display = 'block';
    responses.style.height = '1500px';
    originalParent.insertBefore(scroller, editor);
    scroller.appendChild(editor);

    try {
      expect(getComputedStyle(card).display).toBe('flex');
      const initialTop = card.getBoundingClientRect().top;
      scroller.scrollTop = 200;

      expect(scroller.scrollTop).toBe(200);
      expect(card.getBoundingClientRect().top).toBeLessThanOrEqual(initialTop);
      expect(card.getBoundingClientRect().top).toBeCloseTo(
        scroller.getBoundingClientRect().top,
        0
      );

      const content = editor.querySelector(
        '#editorTabTourContentEditorTab'
      ) as HTMLElement;
      const toggle = editor.querySelector('button') as HTMLButtonElement;
      toggle.click();
      fixture.detectChanges();

      editor.style.setProperty('--oppia-review-question-max-height', '160px');
      const longQuestion = document.createElement('div');
      longQuestion.style.height = '1000px';
      content.appendChild(longQuestion);

      expect(card.getBoundingClientRect().height).toBeLessThanOrEqual(160);
      expect(content.scrollHeight).toBeGreaterThan(content.clientHeight);
      const toggleTop = toggle.getBoundingClientRect().top;
      content.scrollTop = 100;
      expect(content.scrollTop).toBe(100);
      expect(toggle.getBoundingClientRect().top).toBe(toggleTop);

      toggle.click();
      fixture.detectChanges();
      expect(content.hidden).toBeTrue();
      expect(scroller.scrollTop).toBe(200);
    } finally {
      originalParent.insertBefore(editor, scroller);
      scroller.remove();
    }
  });

  it('should emit values properly', () => {
    spyOn(component.recomputeGraph, 'emit').and.stub();
    spyOn(component.onSaveLinkedSkillId, 'emit').and.stub();
    spyOn(component.onSaveSolicitAnswerDetails, 'emit').and.stub();
    spyOn(component.onSaveHints, 'emit').and.stub();
    spyOn(component.refreshWarnings, 'emit').and.stub();
    spyOn(component.onSaveInteractionDefaultOutcome, 'emit').and.stub();
    spyOn(component.onSaveInteractionAnswerGroups, 'emit').and.stub();
    spyOn(component.onSaveInapplicableSkillMisconceptionIds, 'emit').and.stub();
    spyOn(component.navigateToState, 'emit').and.stub();
    spyOn(component.onSaveSolution, 'emit').and.stub();
    spyOn(component.onSaveNextContentIdIndex, 'emit').and.stub();
    spyOn(component.onSaveInteractionData, 'emit').and.stub();
    spyOn(component.onSaveStateContent, 'emit').and.stub();

    component.sendRecomputeGraph();
    component.sendOnSaveLinkedSkillId('');
    component.sendOnSaveSolicitAnswerDetails(false);
    component.sendOnSaveHints([]);
    component.sendRefreshWarnings();
    component.sendOnSaveInteractionDefaultOutcome(
      new Outcome(
        'Hola',
        null,
        new SubtitledHtml('<p> Previous HTML string </p>', 'Id'),
        true,
        [],
        null,
        null
      )
    );
    component.sendOnSaveInteractionAnswerGroups([]);
    component.sendOnSaveInapplicableSkillMisconceptionIds([]);
    component.sendNavigateToState('');
    component.sendOnSaveSolution(
      new Solution(
        true,
        [],
        new SubtitledHtml('<p> Previous HTML string </p>', 'Id')
      )
    );
    component.sendOnSaveNextContentIdIndex(0);
    let interactionData = {
      interactionId: null,
      customizationArgs: {},
    };
    component.sendOnSaveInteractionData(interactionData);
    component.sendOnSaveStateContent(
      new SubtitledHtml('<p> Previous HTML string </p>', 'Id')
    );

    expect(component.recomputeGraph.emit).toHaveBeenCalled();
    expect(component.onSaveLinkedSkillId.emit).toHaveBeenCalled();
    expect(component.onSaveSolicitAnswerDetails.emit).toHaveBeenCalled();
    expect(component.onSaveHints.emit).toHaveBeenCalled();
    expect(component.refreshWarnings.emit).toHaveBeenCalled();
    expect(component.onSaveInteractionDefaultOutcome.emit).toHaveBeenCalled();
    expect(component.onSaveInteractionAnswerGroups.emit).toHaveBeenCalled();
    expect(
      component.onSaveInapplicableSkillMisconceptionIds.emit
    ).toHaveBeenCalled();
    expect(component.navigateToState.emit).toHaveBeenCalled();
    expect(component.onSaveSolution.emit).toHaveBeenCalled();
    expect(component.onSaveNextContentIdIndex.emit).toHaveBeenCalled();
    expect(component.onSaveInteractionData.emit).toHaveBeenCalled();
    expect(component.onSaveStateContent.emit).toHaveBeenCalled();
  });

  it('should emit a single answer group as an array', () => {
    spyOn(component.onSaveInteractionAnswerGroups, 'emit').and.stub();
    const answerGroup = AnswerGroup.createNew(
      [],
      new Outcome(
        'Hola',
        null,
        new SubtitledHtml('<p> Previous HTML string </p>', 'Id'),
        true,
        [],
        null,
        null
      ),
      [],
      null
    );

    component.sendOnSaveInteractionAnswerGroups(answerGroup);

    expect(component.onSaveInteractionAnswerGroups.emit).toHaveBeenCalledWith([
      answerGroup,
    ]);
  });

  it('should set component properties initialization', () => {
    spyOn(windowDimensionsService, 'isWindowNarrow').and.returnValue(false);

    expect(component.oppiaBlackImgUrl).toBeUndefined();
    expect(component.currentStateIsTerminal).toBeFalse();
    expect(component.conceptCardIsShown).toBeTrue();
    expect(component.windowIsNarrow).toBeFalse();
    expect(component.interactionIdIsSet).toBeFalse();
    expect(component.stateName).toBe(undefined);

    component.ngOnInit();

    expect(component.oppiaBlackImgUrl).toBe(
      '/assets/copyrighted-images/avatar/oppia_avatar_100px.svg'
    );
    expect(component.currentStateIsTerminal).toBe(false);
    expect(component.conceptCardIsShown).toBe(true);
    expect(component.windowIsNarrow).toBe(false);
    expect(component.interactionIdIsSet).toBe(false);
    expect(component.stateName).toBe('Introduction');
  });

  it('should update interaction visibility when interaction is changed', () => {
    let onInteractionIdChangedEmitter = new EventEmitter();
    spyOnProperty(
      stateInteractionIdService,
      'onInteractionIdChanged'
    ).and.returnValue(onInteractionIdChangedEmitter);

    expect(component.interactionIdIsSet).toBeFalse();
    expect(component.currentInteractionCanHaveSolution).toBeFalse();
    expect(component.currentStateIsTerminal).toBeFalse();

    component.ngOnInit();

    onInteractionIdChangedEmitter.emit('TextInput');

    expect(component.interactionIdIsSet).toBe(true);
    expect(component.currentInteractionCanHaveSolution).toBe(true);
    expect(component.currentStateIsTerminal).toBe(false);
  });

  it('should toggle concept card', () => {
    expect(component.conceptCardIsShown).toBe(true);

    component.toggleConceptCard();

    expect(component.conceptCardIsShown).toBe(false);

    component.toggleConceptCard();

    expect(component.conceptCardIsShown).toBe(true);
  });

  it('should initialize services when component is reinitialized', () => {
    let onStateEditorInitializedEmitter = new EventEmitter();
    let stateData = {
      content: {},
      interaction: {
        id: null,
        answer_groups: [],
        default_outcome: {
          dest: 'default',
          dest_if_really_stuck: null,
          feedback: {
            content_id: 'default_outcome',
            html: '',
          },
          labelled_as_correct: false,
          param_changes: [],
          refresher_exploration_id: null,
        },
        hints: [],
      },
      param_changes: [],
      solicit_answer_details: false,
    };
    spyOnProperty(
      stateEditorService,
      'onStateEditorInitialized'
    ).and.returnValue(onStateEditorInitializedEmitter);

    component.ngOnInit();

    expect(component.servicesInitialized).toBe(false);

    onStateEditorInitializedEmitter.emit(stateData);

    expect(component.servicesInitialized).toBe(true);
  });

  it(
    'should throw error if state data is not defined and' +
      ' component is reinitialized',
    fakeAsync(() => {
      let onStateEditorInitializedEmitter = new EventEmitter<State>();
      let stateData: State | null = null;
      spyOnProperty(
        stateEditorService,
        'onStateEditorInitialized'
      ).and.returnValue(onStateEditorInitializedEmitter);

      component.ngOnInit();

      expect(() => {
        onStateEditorInitializedEmitter.emit(stateData as State);
        tick();
      }).toThrowError('Expected stateData to be defined but received null');
    })
  );

  it('should reinitialize editor when responses change', () => {
    spyOn(stateEditorService.onStateEditorInitialized, 'emit').and.stub();

    component.reinitializeEditor();

    expect(stateEditorService.onStateEditorInitialized.emit).toHaveBeenCalled();
  });
});
