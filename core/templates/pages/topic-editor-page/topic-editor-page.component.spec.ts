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
 * @fileoverview Unit tests for topic editor page component.
 */

// @ts-nocheck

import {EventEmitter, NO_ERRORS_SCHEMA} from '@angular/core';
import {Subtopic} from 'domain/topic/subtopic.model';
import {ShortSkillSummary} from 'domain/skill/short-skill-summary.model';
import {StoryReference} from 'domain/topic/story-reference-object.model';
import {Topic} from 'domain/topic/topic-object.model';
import {HttpClientTestingModule} from '@angular/common/http/testing';
import {
  ComponentFixture,
  waitForAsync,
  TestBed,
  tick,
  fakeAsync,
} from '@angular/core/testing';
import {TopicEditorRoutingService} from './services/topic-editor-routing.service';
import {TopicEditorStateService} from './services/topic-editor-state.service';
import {TopicEditorPageComponent} from './topic-editor-page.component';
import {UndoRedoService} from 'domain/editor/undo_redo/undo-redo.service';
import {PageContextService} from 'services/page-context.service';
import {UrlService} from 'services/contextual/url.service';
import {PageTitleService} from 'services/page-title.service';
import {PreventPageUnloadEventService} from 'services/prevent-page-unload-event.service';
import {QuestionUndoRedoService} from 'domain/editor/undo_redo/question-undo-redo.service';
import {ConfirmQuestionExitModalComponent} from 'components/question-directives/modal-templates/confirm-question-exit-modal.component';
import {NgbModal} from '@ng-bootstrap/ng-bootstrap';
import {PlatformFeatureService} from 'services/platform-feature.service';

class MockPlatformFeatureService {
  status = {
    RedesignedTopicViewerPage: {
      isEnabled: false,
    },
  };
}

class MockPageContextService {
  getExplorationId() {
    return 'explorationId';
  }

  getEntityType() {
    return 'exploration';
  }

  getEntityId() {
    return 'dkfn32sxssasd';
  }
}

describe('Topic editor page', () => {
  let component: TopicEditorPageComponent;
  let fixture: ComponentFixture<TopicEditorPageComponent>;
  let pageTitleService: PageTitleService;
  let preventPageUnloadEventService: PreventPageUnloadEventService;
  let questionUndoRedoService: QuestionUndoRedoService;
  let topicEditorRoutingService: TopicEditorRoutingService;
  let undoRedoService: UndoRedoService;
  let topicEditorStateService: TopicEditorStateService;
  let urlService: UrlService;
  let topic: Topic;
  let ngbModal: NgbModal;
  let runSpy: jasmine.Spy;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      declarations: [TopicEditorPageComponent],
      providers: [
        NgbModal,
        {
          provide: PageContextService,
          useClass: MockPageContextService,
        },
        PageTitleService,
        PreventPageUnloadEventService,
        QuestionUndoRedoService,
        TopicEditorRoutingService,
        UndoRedoService,
        TopicEditorStateService,
        UrlService,
        {
          provide: PlatformFeatureService,
          useClass: MockPlatformFeatureService,
        },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(TopicEditorPageComponent);
    component = fixture.componentInstance;

    undoRedoService = TestBed.inject(UndoRedoService);
    pageTitleService = TestBed.inject(PageTitleService);
    preventPageUnloadEventService = TestBed.inject(
      PreventPageUnloadEventService
    );
    topicEditorRoutingService = TestBed.inject(TopicEditorRoutingService);
    topicEditorStateService = TestBed.inject(TopicEditorStateService);
    urlService = TestBed.inject(UrlService);
    questionUndoRedoService = TestBed.inject(QuestionUndoRedoService);
    ngbModal = TestBed.inject(NgbModal);
    runSpy = jasmine.createSpy('run');

    let subtopic = Subtopic.createFromTitle(1, 'subtopic1');
    subtopic._thumbnailFilename = 'b.svg';
    let skillSummary = ShortSkillSummary.create('skill1', 'Addition');
    subtopic._skillSummaries = [skillSummary];
    topic = new Topic(
      'id',
      'Topic name loading',
      'Abbrev. name loading',
      'Url Fragment loading',
      'Topic description loading',
      'en',
      [],
      [],
      [],
      1,
      1,
      [],
      'str',
      '',
      {},
      false,
      '',
      '',
      []
    );
    topic._subtopics = [subtopic];
    topic._thumbnailFilename = 'a.svg';
    topic._metaTagContent = 'topic';
    let story1 = StoryReference.createFromStoryId('storyId1');
    let story2 = StoryReference.createFromStoryId('storyId2');
    topic._canonicalStoryReferences = [story1, story2];
    topic.setName('New Name');
    topic.setUrlFragment('topic-url-fragment');
    topic.setPageTitleFragmentForWeb('topic page title');
    topic.setSkillSummariesForDiagnosticTest([skillSummary]);

    topicEditorStateService.setTopic(topic);
    spyOn(topicEditorStateService, 'getTopic').and.returnValue(topic);
  });

  it('should render the warnings indicator as an accessible button', () => {
    spyOn(urlService, 'getTopicIdFromUrl').and.returnValue('topic_1');
    spyOn(topicEditorStateService, 'loadTopic').and.stub();
    spyOn(component, 'getActiveTabName').and.returnValue('main');

    fixture.detectChanges();

    component.topic = topic;
    component.validationIssues = ['Example validation warning'];
    component.prepublishValidationIssues = [];
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;
    const warningButton = element.querySelector<HTMLButtonElement>(
      'button.oppia-editor-warnings-indicator'
    );

    if (!warningButton) {
      throw new Error('Expected a native warnings indicator button.');
    }

    expect(warningButton.type).toBe('button');
    expect(warningButton.getAttribute('aria-label')).toBe('1 Warnings');
    expect(warningButton.hidden).toBeFalse();

    warningButton.dispatchEvent(new FocusEvent('focus'));
    fixture.detectChanges();

    expect(component.warningsAreShown).toBeTrue();

    const warningList = element.querySelector('.topic-warning-container');

    expect(warningList).not.toBeNull();
    expect(warningButton.contains(warningList)).toBeFalse();
  });

  it('should navigate only once when the warnings indicator is clicked', () => {
    spyOn(urlService, 'getTopicIdFromUrl').and.returnValue('topic_1');
    spyOn(topicEditorStateService, 'loadTopic').and.stub();
    spyOn(component, 'getActiveTabName').and.returnValue('main');
    const navigationSpy = spyOn(component, 'selectMainTab');

    fixture.detectChanges();

    component.topic = topic;
    component.validationIssues = ['Example validation warning'];
    component.prepublishValidationIssues = [];
    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;
    const warningIndicator = element.querySelector<HTMLElement>(
      '.oppia-editor-warnings-indicator'
    );

    if (!warningIndicator) {
      throw new Error('Expected warnings indicator to exist.');
    }

    warningIndicator.click();

    expect(navigationSpy).toHaveBeenCalledTimes(1);
  });

  it('should retain warnings when focus moves within the warning container', () => {
    const container = document.createElement('li');
    const warningList = document.createElement('ul');
    container.appendChild(warningList);

    component.warningsAreShown = true;

    component.onWarningsFocusOut(
      new FocusEvent('focusout', {relatedTarget: warningList}),
      container
    );

    expect(component.warningsAreShown).toBeTrue();
  });

  it('should hide warnings when focus moves outside the warning container', () => {
    const container = document.createElement('li');
    const outsideButton = document.createElement('button');

    component.warningsAreShown = true;

    component.onWarningsFocusOut(
      new FocusEvent('focusout', {relatedTarget: outsideButton}),
      container
    );

    expect(component.warningsAreShown).toBeFalse();
  });

  it('should hide warnings when focus leaves without a related target', () => {
    const container = document.createElement('li');

    component.warningsAreShown = true;

    component.onWarningsFocusOut(
      new FocusEvent('focusout', {relatedTarget: null}),
      container
    );

    expect(component.warningsAreShown).toBeFalse();
  });

  describe('Warning popup mouse-leave behaviour', () => {
    let container: HTMLElement;
    let warningButton: HTMLButtonElement;
    let warningList: HTMLUListElement;
    let warningChild: HTMLButtonElement;
    let outsideButton: HTMLButtonElement;
    let mainEditorButton: HTMLButtonElement;

    beforeEach(() => {
      container = document.createElement('li');

      warningButton = document.createElement('button');
      warningButton.className = 'oppia-editor-warnings-indicator';

      warningList = document.createElement('ul');
      warningList.className = 'topic-warning-container';
      warningList.tabIndex = 0;

      warningChild = document.createElement('button');
      warningList.appendChild(warningChild);

      mainEditorButton = document.createElement('button');
      container.appendChild(mainEditorButton);
      container.appendChild(warningButton);
      container.appendChild(warningList);

      outsideButton = document.createElement('button');

      document.body.appendChild(container);
      document.body.appendChild(outsideButton);

      component.warningsAreShown = true;
    });

    afterEach(() => {
      container.remove();
      outsideButton.remove();
    });

    it('should retain warnings when the warning button has keyboard focus', () => {
      warningButton.focus();
      expect(document.activeElement).toBe(warningButton);

      spyOn(warningButton, 'matches').and.callThrough();
      (warningButton.matches as jasmine.Spy)
        .withArgs(':focus-visible')
        .and.returnValue(true);

      component.onWarningsMouseLeave(container);

      expect(component.warningsAreShown).toBeTrue();
    });

    it('should retain warnings when the warning list has keyboard focus', () => {
      warningList.focus();
      expect(document.activeElement).toBe(warningList);

      spyOn(warningList, 'matches').and.callThrough();
      (warningList.matches as jasmine.Spy)
        .withArgs(':focus-visible')
        .and.returnValue(true);

      component.onWarningsMouseLeave(container);

      expect(component.warningsAreShown).toBeTrue();
    });

    it('should retain warnings when a warning descendant has keyboard focus', () => {
      warningChild.focus();
      expect(document.activeElement).toBe(warningChild);

      spyOn(warningChild, 'matches').and.callThrough();
      (warningChild.matches as jasmine.Spy)
        .withArgs(':focus-visible')
        .and.returnValue(true);

      component.onWarningsMouseLeave(container);

      expect(component.warningsAreShown).toBeTrue();
    });

    it('should hide warnings when the warning button has mouse focus', () => {
      warningButton.focus();
      expect(document.activeElement).toBe(warningButton);

      spyOn(warningButton, 'matches').and.callThrough();
      (warningButton.matches as jasmine.Spy)
        .withArgs(':focus-visible')
        .and.returnValue(false);

      component.onWarningsMouseLeave(container);

      expect(component.warningsAreShown).toBeFalse();
    });

    it('should hide warnings when focus is outside the container', () => {
      outsideButton.focus();
      expect(document.activeElement).toBe(outsideButton);

      component.onWarningsMouseLeave(container);

      expect(component.warningsAreShown).toBeFalse();
    });

    it('should hide warnings when an unrelated editor button is focused', () => {
      mainEditorButton.focus();
      expect(document.activeElement).toBe(mainEditorButton);

      component.onWarningsMouseLeave(container);

      expect(component.warningsAreShown).toBeFalse();
    });
  });

  it('should render accessible editor navigation buttons', () => {
    spyOn(urlService, 'getTopicIdFromUrl').and.returnValue('topic_1');
    spyOn(topicEditorStateService, 'loadTopic').and.stub();
    component.validationIssues = [];
    component.prepublishValidationIssues = [];
    component.warningsAreShown = false;
    component.topic = topic;
    spyOn(component, 'getActiveTabName').and.returnValue('main');
    spyOn(component, 'isInTopicEditorTabs').and.returnValue(true);
    const navigationSpy0 = spyOn(component, 'selectMainTab');
    const navigationSpy1 = spyOn(component, 'selectQuestionsTab');
    const navigationSpy2 = spyOn(component, 'openTopicViewer');

    fixture.detectChanges();

    const element: HTMLElement = fixture.nativeElement;
    const navigation = element.querySelector('ul.navbar-icons');
    expect(navigation).not.toBeNull();

    const buttons = element.querySelectorAll<HTMLButtonElement>(
      'ul.navbar-icons > li > button.navbar-tab'
    );
    expect(buttons.length).toBe(3);

    expect(buttons[0].type).toBe('button');
    expect(buttons[0].getAttribute('aria-label')).toBe('Main Editor');
    buttons[0].click();
    expect(navigationSpy0).toHaveBeenCalledTimes(1);

    expect(buttons[1].type).toBe('button');
    expect(buttons[1].getAttribute('aria-label')).toBe('Question editor');
    buttons[1].click();
    expect(navigationSpy1).toHaveBeenCalledTimes(1);

    expect(buttons[2].type).toBe('button');
    expect(buttons[2].getAttribute('aria-label')).toBe('Preview button');
    buttons[2].click();
    expect(navigationSpy2).toHaveBeenCalledTimes(1);
  });

  it(
    'should load topic based on its id on url when component is initialized' +
      ' and set page title',
    () => {
      let topicInitializedEventEmitter = new EventEmitter();
      let topicReinitializedEventEmitter = new EventEmitter();
      let undoRedoChangeEventEmitter = new EventEmitter();
      let topicUpdateViewEmitter = new EventEmitter();

      spyOn(topicEditorStateService, 'loadTopic').and.callFake(() => {
        topicInitializedEventEmitter.emit();
        topicReinitializedEventEmitter.emit();
        undoRedoChangeEventEmitter.emit();
        topicUpdateViewEmitter.emit();
      });
      spyOnProperty(
        topicEditorStateService,
        'onTopicInitialized'
      ).and.returnValue(topicInitializedEventEmitter);
      spyOnProperty(
        topicEditorStateService,
        'onTopicReinitialized'
      ).and.returnValue(topicReinitializedEventEmitter);
      spyOnProperty(
        topicEditorRoutingService,
        'updateViewEventEmitter'
      ).and.returnValue(topicUpdateViewEmitter);
      spyOn(urlService, 'getTopicIdFromUrl').and.returnValue('topic_1');
      spyOn(pageTitleService, 'setDocumentTitle').and.callThrough();

      component.ngOnInit();

      expect(topicEditorStateService.loadTopic).toHaveBeenCalledWith('topic_1');
      expect(pageTitleService.setDocumentTitle).toHaveBeenCalledTimes(2);

      component.ngOnDestroy();
    }
  );

  it('should get active tab name', () => {
    component.selectQuestionsTab();
    spyOn(topicEditorRoutingService, 'getActiveTabName').and.returnValue(
      'questions'
    );
    expect(component.getActiveTabName()).toBe('questions');
    expect(component.isInTopicEditorTabs()).toBe(true);
    expect(component.isInPreviewTab()).toBe(false);
    expect(component.isMainEditorTabSelected()).toBe(false);
    expect(component.getNavbarText()).toBe('Question Editor');

    component.hideWarnings();
    expect(component.warningsAreShown).toBe(false);
  });

  it('should open modal, clear changes, reset flag and run callback when confirmed', fakeAsync(() => {
    spyOn(component, 'getActiveTabName').and.returnValue('questions');
    spyOn(questionUndoRedoService, 'hasChanges').and.returnValue(true);
    spyOn(questionUndoRedoService, 'clearChanges');

    const mockModalRef = {
      result: Promise.resolve(),
    };
    spyOn(ngbModal, 'open').and.returnValue(mockModalRef);

    component.confirmBeforeLeavingQuestions(runSpy);
    tick();

    expect(ngbModal.open).toHaveBeenCalledWith(
      ConfirmQuestionExitModalComponent,
      {backdrop: true}
    );
    expect(questionUndoRedoService.clearChanges).toHaveBeenCalled();
    expect(component.cancelNavigationOnce).toBe(false);
    expect(runSpy).toHaveBeenCalled();
  }));

  it('should open modal and set cancelNavigationOnce when dismissed', fakeAsync(() => {
    spyOn(component, 'getActiveTabName').and.returnValue('questions');
    spyOn(questionUndoRedoService, 'hasChanges').and.returnValue(true);
    spyOn(questionUndoRedoService, 'clearChanges');

    const mockModalRef = {
      result: Promise.reject(),
    };
    spyOn(ngbModal, 'open').and.returnValue(mockModalRef);

    component.confirmBeforeLeavingQuestions(runSpy);
    tick();

    expect(ngbModal.open).toHaveBeenCalled();
    expect(questionUndoRedoService.clearChanges).not.toHaveBeenCalled();
    expect(component.cancelNavigationOnce).toBe(true);
    expect(runSpy).not.toHaveBeenCalled();
  }));

  it('should skip modal if cancelNavigationOnce is true and reset it', () => {
    spyOn(component, 'getActiveTabName').and.returnValue('questions');
    spyOn(questionUndoRedoService, 'hasChanges').and.returnValue(true);
    component.cancelNavigationOnce = true;

    component.confirmBeforeLeavingQuestions(runSpy);

    expect(component.cancelNavigationOnce).toBe(false);
    expect(runSpy).not.toHaveBeenCalled();
  });

  it('should directly run callback when not in questions tab', () => {
    spyOn(component, 'getActiveTabName').and.returnValue('topic');
    spyOn(questionUndoRedoService, 'hasChanges').and.returnValue(false);

    component.confirmBeforeLeavingQuestions(runSpy);

    expect(runSpy).toHaveBeenCalled();
  });

  it(
    'should addListener by passing getChangeCount to ' +
      'PreventPageUnloadEventService',
    () => {
      spyOn(urlService, 'getTopicIdFromUrl').and.returnValue('topic_1');
      spyOn(pageTitleService, 'setDocumentTitle').and.callThrough();
      spyOn(undoRedoService, 'getChangeCount').and.returnValue(10);
      spyOn(preventPageUnloadEventService, 'addListener').and.callFake(
        (callback: () => boolean) => callback()
      );

      component.ngOnInit();

      expect(preventPageUnloadEventService.addListener).toHaveBeenCalledWith(
        jasmine.any(Function)
      );
    }
  );

  it('should return the change count', () => {
    spyOn(undoRedoService, 'getChangeCount').and.returnValue(10);
    expect(component.getChangeListLength()).toBe(10);
  });

  it('should get entity type from context service', () => {
    expect(component.getEntityType()).toBe('exploration');
  });

  it('should open subtopic preview tab if active tab is subtopic editor', () => {
    spyOn(topicEditorRoutingService, 'getActiveTabName').and.returnValue(
      'subtopic_editor'
    );
    const topicPreviewSpy = spyOn(
      topicEditorRoutingService,
      'navigateToSubtopicPreviewTab'
    );
    component.openTopicViewer();
    expect(topicPreviewSpy).toHaveBeenCalled();
  });

  it('should open topic preview if active tab is topic editor', () => {
    spyOn(topicEditorRoutingService, 'getActiveTabName').and.returnValue(
      'topic_editor'
    );
    const topicPreviewSpy = spyOn(
      topicEditorRoutingService,
      'navigateToTopicPreviewTab'
    );
    component.openTopicViewer();
    expect(topicPreviewSpy).toHaveBeenCalled();
  });

  it('should navigate to topic editor tab in topic editor', () => {
    spyOn(topicEditorRoutingService, 'getActiveTabName').and.returnValue(
      'topic_preview'
    );
    const topicPreviewSpy = spyOn(
      topicEditorRoutingService,
      'navigateToMainTab'
    );
    component.selectMainTab();
    expect(topicPreviewSpy).toHaveBeenCalled();
  });

  it('should select navigate to the subtopic editor tab in subtopic editor', () => {
    spyOn(topicEditorRoutingService, 'getActiveTabName').and.returnValue(
      'subtopic_preview'
    );
    const topicPreviewSpy = spyOn(
      topicEditorRoutingService,
      'navigateToSubtopicEditorWithId'
    );
    component.selectMainTab();
    expect(topicPreviewSpy).toHaveBeenCalled();
  });

  it('should not set document title when topic is not loaded', () => {
    (topicEditorStateService.getTopic as jasmine.Spy).and.returnValue(
      undefined
    );
    const setDocumentTitleSpy = spyOn(pageTitleService, 'setDocumentTitle');
    const setNavbarSubtitleSpy = spyOn(
      pageTitleService,
      'setNavbarSubtitleForMobileView'
    );

    component.setDocumentTitle();

    expect(setDocumentTitleSpy).not.toHaveBeenCalled();
    expect(setNavbarSubtitleSpy).not.toHaveBeenCalled();
  });

  it('should not set document title when topic has no name', () => {
    let topicWithoutName = new Topic(
      'id',
      '',
      'Abbrev.',
      'url-frag',
      'Description',
      'en',
      [],
      [],
      [],
      1,
      1,
      [],
      'str',
      '',
      {},
      false,
      '',
      '',
      []
    );
    topicWithoutName.setName('');
    (topicEditorStateService.getTopic as jasmine.Spy).and.returnValue(
      topicWithoutName
    );
    const setDocumentTitleSpy = spyOn(pageTitleService, 'setDocumentTitle');
    const setNavbarSubtitleSpy = spyOn(
      pageTitleService,
      'setNavbarSubtitleForMobileView'
    );

    component.setDocumentTitle();

    expect(setDocumentTitleSpy).not.toHaveBeenCalled();
    expect(setNavbarSubtitleSpy).not.toHaveBeenCalled();
  });

  it('should not validate when topic is not set', () => {
    component.topic = null;
    component.validationIssues = ['existing'];
    component.prepublishValidationIssues = ['pre-existing'];

    component._validateTopic();

    expect(component.validationIssues).toEqual(['existing']);
    expect(component.prepublishValidationIssues).toEqual(['pre-existing']);
  });

  it('should validate the topic and return validation issues', () => {
    component.topic = topic;
    spyOn(topicEditorStateService, 'getTopicWithNameExists').and.returnValue(
      true
    );
    spyOn(
      topicEditorStateService,
      'getTopicWithUrlFragmentExists'
    ).and.returnValue(true);
    component._validateTopic();
    expect(component.validationIssues.length).toEqual(2);
    expect(component.validationIssues[0]).toEqual(
      'A topic with this name already exists.'
    );
    expect(component.validationIssues[1]).toEqual(
      'Topic URL fragment already exists.'
    );
    expect(component.getWarningsCount()).toEqual(2);
    expect(component.getTotalWarningsCount()).toEqual(2);
  });

  it('should return the navbar text', () => {
    component.selectQuestionsTab();
    let routingSpy = spyOn(
      topicEditorRoutingService,
      'getActiveTabName'
    ).and.returnValue('questions');
    expect(component.getNavbarText()).toBe('Question Editor');
    routingSpy.and.returnValue('subtopic_editor');
    expect(component.getNavbarText()).toEqual('Subtopic Editor');
    routingSpy.and.returnValue('subtopic_preview');
    expect(component.getNavbarText()).toEqual('Subtopic Preview');
    routingSpy.and.returnValue('topic_preview');
    expect(component.getNavbarText()).toEqual('Topic Preview');
    routingSpy.and.returnValue('main');
    expect(component.getNavbarText()).toEqual('Topic Editor');
  });

  it(
    'should load topic based on its id on url when undo or redo action' +
      ' is performed',
    () => {
      let mockUndoRedoChangeEventEmitter = new EventEmitter();
      spyOn(undoRedoService, 'getUndoRedoChangeEventEmitter').and.returnValue(
        mockUndoRedoChangeEventEmitter
      );
      spyOn(pageTitleService, 'setDocumentTitle').and.callThrough();
      spyOn(urlService, 'getTopicIdFromUrl').and.returnValue('topic_1');
      component.ngOnInit();
      mockUndoRedoChangeEventEmitter.emit();

      expect(pageTitleService.setDocumentTitle).toHaveBeenCalledWith(
        'New Name - Oppia'
      );
      expect(component.topic).toEqual(topic);

      component.ngOnDestroy();
    }
  );

  it('should return "Topic Editor" when topic has not loaded', () => {
    spyOn(topicEditorStateService, 'hasLoadedTopic').and.returnValue(false);
    expect(component.getNavbarText()).toBe('Topic Editor');
  });

  it('should navigate to subtopic preview when lastSubtopicIdVisited is set', () => {
    spyOn(topicEditorRoutingService, 'getActiveTabName').and.returnValue(
      'main'
    );
    spyOn(
      topicEditorRoutingService,
      'getLastSubtopicIdVisited'
    ).and.returnValue(2);
    const subtopicPreviewSpy = spyOn(
      topicEditorRoutingService,
      'navigateToSubtopicPreviewTab'
    );
    component.openTopicViewer();
    expect(subtopicPreviewSpy).toHaveBeenCalledWith(2);
  });

  it('should navigate to subtopic editor when lastTabVisited is subtopic', () => {
    spyOn(topicEditorRoutingService, 'getActiveTabName').and.returnValue(
      'main'
    );
    spyOn(topicEditorRoutingService, 'getLastTabVisited').and.returnValue(
      'subtopic'
    );
    spyOn(topicEditorRoutingService, 'getSubtopicIdFromUrl').and.returnValue(
      null
    );
    spyOn(
      topicEditorRoutingService,
      'getLastSubtopicIdVisited'
    ).and.returnValue(3);
    const subtopicEditorSpy = spyOn(
      topicEditorRoutingService,
      'navigateToSubtopicEditorWithId'
    );
    component.selectMainTab();
    expect(subtopicEditorSpy).toHaveBeenCalledWith(3);
  });

  it('should directly run callback when no changes in questions tab', () => {
    spyOn(component, 'getActiveTabName').and.returnValue('questions');
    spyOn(questionUndoRedoService, 'hasChanges').and.returnValue(false);

    component.confirmBeforeLeavingQuestions(runSpy);

    expect(runSpy).toHaveBeenCalled();
  });
});
