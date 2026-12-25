// Copyright 2022 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Component for the topic editor page.
 */

import {Component, OnDestroy, OnInit} from '@angular/core';
import {UndoRedoService} from 'domain/editor/undo_redo/undo-redo.service';
import {Topic} from 'domain/topic/topic-object.model';
import {TopicRights} from 'domain/topic/topic-rights.model';
import {NgbModal} from '@ng-bootstrap/ng-bootstrap';
import {Subscription} from 'rxjs';
import {BottomNavbarStatusService} from 'services/bottom-navbar-status.service';
import {PageContextService} from 'services/page-context.service';
import {ConfirmQuestionExitModalComponent} from 'components/question-directives/modal-templates/confirm-question-exit-modal.component';
import {QuestionUndoRedoService} from 'domain/editor/undo_redo/question-undo-redo.service';
import {UrlService} from 'services/contextual/url.service';
import {LoaderService} from 'services/loader.service';
import {PageTitleService} from 'services/page-title.service';
import {PreventPageUnloadEventService} from 'services/prevent-page-unload-event.service';
import {PlatformFeatureService} from 'services/platform-feature.service';
import {TopicEditorRoutingService} from './services/topic-editor-routing.service';
import {TopicEditorStateService} from './services/topic-editor-state.service';

@Component({
  selector: 'oppia-topic-editor-page',
  templateUrl: './topic-editor-page.component.html',
  styleUrls: ['./topic-editor-page.component.css'],
})
export class TopicEditorPageComponent implements OnInit, OnDestroy {
  topic: Topic | null = null;
  validationIssues: string[] = [];
  prepublishValidationIssues: string[] = [];
  warningsAreShown = false;
  topicRights: TopicRights | null = null;
  cancelNavigationOnce = false;

  constructor(
    private bottomNavbarStatusService: BottomNavbarStatusService,
    private pageContextService: PageContextService,
    private loaderService: LoaderService,
    private pageTitleService: PageTitleService,
    private platformFeatureService: PlatformFeatureService,
    private preventPageUnloadEventService: PreventPageUnloadEventService,
    private ngbModal: NgbModal,
    private questionUndoRedoService: QuestionUndoRedoService,
    private topicEditorRoutingService: TopicEditorRoutingService,
    private topicEditorStateService: TopicEditorStateService,
    private undoRedoService: UndoRedoService,
    private urlService: UrlService
  ) {}

  directiveSubscriptions = new Subscription();

  getActiveTabName(): string {
    return this.topicEditorRoutingService.getActiveTabName();
  }

  getEntityType(): string {
    return this.pageContextService.getEntityType() || '';
  }

  setDocumentTitle(): void {
    let topicName = this.topicEditorStateService.getTopic()?.getName();
    if (!topicName) {
      return;
    }
    this.pageTitleService.setDocumentTitle(topicName + ' - Oppia');
    this.pageTitleService.setNavbarSubtitleForMobileView(topicName);
    this.topic = this.topicEditorStateService.getTopic();
    this._validateTopic();
  }

  getChangeListLength(): number {
    return this.undoRedoService.getChangeCount();
  }

  isInTopicEditorTabs(): boolean {
    let activeTab = this.topicEditorRoutingService.getActiveTabName();
    return !activeTab.startsWith('subtopic');
  }

  confirmBeforeLeavingQuestions(run: () => void): void {
    const active = this.getActiveTabName();

    if (active === 'questions' && this.questionUndoRedoService.hasChanges()) {
      if (this.cancelNavigationOnce) {
        this.cancelNavigationOnce = false;
        return;
      }

      const modalRef = this.ngbModal.open(ConfirmQuestionExitModalComponent, {
        backdrop: true,
      });

      modalRef.result.then(
        () => {
          this.questionUndoRedoService.clearChanges();
          this.cancelNavigationOnce = false;
          run();
        },
        () => {
          // Cancel pressed → remember this once.
          this.cancelNavigationOnce = true;
        }
      );
    } else {
      run();
    }
  }

  openTopicViewer(): void {
    this.confirmBeforeLeavingQuestions(() => {
      const activeTab = this.topicEditorRoutingService.getActiveTabName();
      const lastSubtopicIdVisited =
        this.topicEditorRoutingService.getLastSubtopicIdVisited();

      if (!activeTab.startsWith('subtopic') && !lastSubtopicIdVisited) {
        this.topicEditorRoutingService.navigateToTopicPreviewTab();
      } else {
        const subtopicIdFromUrl =
          this.topicEditorRoutingService.getSubtopicIdFromUrl();
        const subtopicId = activeTab.startsWith('subtopic')
          ? subtopicIdFromUrl !== null &&
            subtopicIdFromUrl !== undefined &&
            !Number.isNaN(subtopicIdFromUrl)
            ? subtopicIdFromUrl
            : lastSubtopicIdVisited
          : lastSubtopicIdVisited;
        this.topicEditorRoutingService.navigateToSubtopicPreviewTab(subtopicId);
      }
    });
  }

  selectMainTab(): void {
    this.confirmBeforeLeavingQuestions(() => {
      const activeTab = this.getActiveTabName();
      const subtopicIdFromUrl =
        this.topicEditorRoutingService.getSubtopicIdFromUrl();
      const lastSubtopicIdVisited =
        this.topicEditorRoutingService.getLastSubtopicIdVisited();
      const subtopicId =
        subtopicIdFromUrl !== null &&
        subtopicIdFromUrl !== undefined &&
        !Number.isNaN(subtopicIdFromUrl)
          ? subtopicIdFromUrl
          : lastSubtopicIdVisited;
      const lastTabVisited = this.topicEditorRoutingService.getLastTabVisited();

      if (activeTab.startsWith('subtopic') || lastTabVisited === 'subtopic') {
        this.topicEditorRoutingService.navigateToSubtopicEditorWithId(
          subtopicId
        );
        return;
      }
      this.topicEditorRoutingService.navigateToMainTab();
    });
  }

  isInPreviewTab(): boolean {
    let activeTab = this.topicEditorRoutingService.getActiveTabName();
    return activeTab === 'subtopic_preview' || activeTab === 'topic_preview';
  }

  hideWarnings(): void {
    this.warningsAreShown = false;
  }

  onWarningsMouseLeave(container: HTMLElement): void {
    const focusedElement = container.ownerDocument.activeElement;
    if (
      focusedElement &&
      container.contains(focusedElement) &&
      focusedElement.matches(':focus-visible') &&
      focusedElement.matches(
        '.oppia-editor-warnings-indicator, .topic-warning-container, ' +
          '.topic-warning-container *'
      )
    ) {
      return;
    }
    this.hideWarnings();
  }

  onWarningsFocusOut(event: FocusEvent, container: HTMLElement): void {
    const nextFocusedElement = event.relatedTarget;
    if (
      !(nextFocusedElement instanceof Node) ||
      !container.contains(nextFocusedElement)
    ) {
      this.hideWarnings();
    }
  }

  isMainEditorTabSelected(): boolean {
    const activeTab = this.getActiveTabName();
    return activeTab === 'main' || activeTab === 'subtopic_editor';
  }

  selectQuestionsTab(): void {
    this.topicEditorRoutingService.navigateToQuestionsTab();
  }

  getNavbarText(): string {
    if (this.topicEditorStateService.hasLoadedTopic()) {
      const activeTab = this.getActiveTabName();
      if (activeTab === 'main') {
        return 'Topic Editor';
      } else if (activeTab === 'subtopic_editor') {
        return 'Subtopic Editor';
      } else if (activeTab === 'subtopic_preview') {
        return 'Subtopic Preview';
      } else if (activeTab === 'questions') {
        return 'Question Editor';
      } else if (activeTab === 'topic_preview') {
        return 'Topic Preview';
      }
    }
    return 'Topic Editor';
  }

  _validateTopic(): void {
    if (!this.topic) {
      return;
    }
    this.validationIssues = this.topic.validate();
    if (this.topicEditorStateService.getTopicWithNameExists()) {
      this.validationIssues.push('A topic with this name already exists.');
    }
    if (this.topicEditorStateService.getTopicWithUrlFragmentExists()) {
      this.validationIssues.push('Topic URL fragment already exists.');
    }
    let prepublishTopicValidationIssues = this.topic.prepublishValidate();
    let subtopicPrepublishValidationIssues: string[] = [];
    this.topic.getSubtopics().forEach(subtopic => {
      subtopicPrepublishValidationIssues =
        subtopicPrepublishValidationIssues.concat(
          subtopic.prepublishValidate()
        );
    });
    this.prepublishValidationIssues = prepublishTopicValidationIssues.concat(
      subtopicPrepublishValidationIssues
    );
  }

  getWarningsCount(): number {
    return this.validationIssues.length;
  }

  getTotalWarningsCount(): number {
    let validationIssuesCount = this.validationIssues.length;
    let prepublishValidationIssuesCount =
      this.prepublishValidationIssues.length;
    return validationIssuesCount + prepublishValidationIssuesCount;
  }

  ngOnInit(): void {
    this.loaderService.showLoadingScreen('Loading Topic');
    this.directiveSubscriptions.add(
      this.topicEditorStateService.onTopicInitialized.subscribe(() => {
        this.loaderService.hideLoadingScreen();
        this.setDocumentTitle();
      })
    );
    this.directiveSubscriptions.add(
      this.topicEditorStateService.onTopicReinitialized.subscribe(() => {
        this.setDocumentTitle();
      })
    );
    this.topicEditorStateService.loadTopic(this.urlService.getTopicIdFromUrl());
    this.pageTitleService.setNavbarTitleForMobileView('Topic Editor');
    this.preventPageUnloadEventService.addListener(() => {
      return (
        this.undoRedoService.getChangeCount() > 0 ||
        this.questionUndoRedoService.hasChanges()
      );
    });
    this.validationIssues = [];
    this.prepublishValidationIssues = [];
    this.warningsAreShown = false;
    this.bottomNavbarStatusService.markBottomNavbarStatus(true);
    this.topicRights = this.topicEditorStateService.getTopicRights();
    this.directiveSubscriptions.add(
      this.undoRedoService
        .getUndoRedoChangeEventEmitter()
        .subscribe(() => this.setDocumentTitle())
    );
  }

  ngOnDestroy(): void {
    this.directiveSubscriptions.unsubscribe();
  }
}
