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
 * @fileoverview Component for the state content editor.
 */

import {
  AfterViewChecked,
  Component,
  OnDestroy,
  OnInit,
  ChangeDetectorRef,
  Input,
  Output,
  EventEmitter,
} from '@angular/core';
import cloneDeep from 'lodash/cloneDeep';
import debounce from 'lodash/debounce';

import {PageContextService} from 'services/page-context.service';
import {EditabilityService} from 'services/editability.service';
import {EditorFirstTimeEventsService} from 'pages/exploration-editor-page/services/editor-first-time-events.service';
import {MathFormulaDetectionService} from 'services/math-formula-detection.service';
import {ExternalSaveService} from 'services/external-save.service';
import {ExternalRteSaveService} from 'services/external-rte-save.service';
import {StateContentService} from 'components/state-editor/state-editor-properties-services/state-content.service';
import {StateEditorService} from 'components/state-editor/state-editor-properties-services/state-editor.service';
import {ChangeListService} from 'pages/exploration-editor-page/services/change-list.service';
import {ExplorationStatesService} from 'pages/exploration-editor-page/services/exploration-states.service';

import {SubtitledHtml} from 'domain/exploration/subtitled-html.model';
import {Subscription} from 'rxjs';
import {SchemaDefaultValue} from 'services/schema-default-value.service';

interface HTMLSchema {
  type: 'html';
  ui_config: {
    rte_component_config_id: 'ALL_COMPONENTS';
    hide_complex_extensions: boolean;
  };
}

export interface StateContentSaveEvent {
  content: SubtitledHtml;
  checkTranslations?: boolean;
}

@Component({
  selector: 'oppia-state-content-editor',
  templateUrl: './state-content-editor.component.html',
  styleUrls: ['./state-content-editor.component.css'],
})
export class StateContentEditorComponent
  implements OnInit, AfterViewChecked, OnDestroy
{
  @Output() intialize: EventEmitter<void> = new EventEmitter();
  @Output() saveStateContent = new EventEmitter<StateContentSaveEvent>();

  @Input() stateContentPlaceholder!: string;
  @Input() stateContentSaveButtonPlaceholder!: string;
  cardHeightLimitWarningIsShown!: boolean;
  mathWarningIsMinimized: boolean = false;
  contentId!: string | null;
  contentEditorIsOpen: boolean = false;
  directiveSubscriptions = new Subscription();
  isEditable!: boolean;
  HTML_SCHEMA!: HTMLSchema;

  cardHeightLimitReached = false;

  private contentEditSession: {
    stateName: string;
    initialChangeListLength: number;
    autosaveCount: number;
    originalContent: SubtitledHtml;
    displayedContent: SubtitledHtml;
    wasContentReviewed: boolean;
  } | null = null;

  private autosaveContent = debounce((content: SubtitledHtml) => {
    // The displayed content can be replaced when the state is reinitialized.
    if (
      content === this.stateContentService.displayed &&
      this.stateContentService.hasChanged() &&
      !this.isCardContentLengthLimitReached()
    ) {
      const editSession = this.contentEditSession;
      const previousLength = this.changeListService.getChangeList().length;
      this.saveDisplayedContent(false);
      if (editSession) {
        const currentLength = this.changeListService.getChangeList().length;
        const merged =
          currentLength === previousLength + 1 &&
          this.changeListService.collapseLastStateContentChange(
            editSession.stateName,
            editSession.initialChangeListLength
          );
        if (!merged) {
          editSession.autosaveCount++;
        }
      }
    }
  }, 500);

  constructor(
    private changeDetectorRef: ChangeDetectorRef,
    private pageContextService: PageContextService,
    private editorFirstTimeEventsService: EditorFirstTimeEventsService,
    private externalSaveService: ExternalSaveService,
    private mathFormulaDetectionService: MathFormulaDetectionService,
    private externalRteSaveService: ExternalRteSaveService,
    public stateContentService: StateContentService,
    private stateEditorService: StateEditorService,
    private editabilityService: EditabilityService,
    private changeListService: ChangeListService,
    private explorationStatesService: ExplorationStatesService
  ) {}

  ngOnInit(): void {
    this.HTML_SCHEMA = {
      type: 'html',
      ui_config: {
        rte_component_config_id: 'ALL_COMPONENTS',
        hide_complex_extensions:
          this.pageContextService.getEntityType() === 'question',
      },
    };
    if (this.stateContentService.displayed) {
      this.contentId = this.stateContentService.displayed.contentId;
    }

    this.cardHeightLimitWarningIsShown = true;
    this.directiveSubscriptions.add(
      this.externalSaveService.onExternalSave.subscribe(() => {
        if (this.contentEditorIsOpen) {
          this.saveContent();
        }
      })
    );
    this.stateEditorService.updateStateContentEditorInitialised();
  }

  isCardContentLengthLimitReached(): boolean {
    let content = this.stateContentService.displayed.html;
    return content.length > 4500;
  }

  isCardHeightLimitReached(): boolean {
    const shadowPreviewCard = document.querySelector(
      '.oppia-shadow-preview-card .oppia-learner-view-card-top-section'
    ) as HTMLElement | null;

    if (!shadowPreviewCard) {
      return false;
    }
    const height = shadowPreviewCard.offsetHeight;
    return height > 630;
  }

  ngAfterViewChecked(): void {
    let cardHeightLimitReached = this.isCardHeightLimitReached();
    if (cardHeightLimitReached !== this.cardHeightLimitReached) {
      this.cardHeightLimitReached = cardHeightLimitReached;
      this.changeDetectorRef.detectChanges();
    }
  }

  hideCardHeightLimitWarning(): void {
    this.cardHeightLimitWarningIsShown = false;
  }

  private saveDisplayedContent(checkTranslations?: boolean): void {
    this.stateContentService.saveDisplayedValue();
    this.saveStateContent.emit({
      content: this.stateContentService.displayed,
      checkTranslations,
    });
  }

  saveContent(): void {
    this.autosaveContent.cancel();
    this.contentEditSession = null;
    this.saveDisplayedContent(true);
    this.contentEditorIsOpen = false;
    this.intialize.emit();
  }

  openStateContentEditor(): void {
    this.editorFirstTimeEventsService.registerFirstOpenContentBoxEvent();
    if (
      !this.contentEditorIsOpen &&
      this.pageContextService.isInExplorationEditorPage()
    ) {
      const contentId = this.stateContentService.displayed.contentId;
      this.contentEditSession = {
        stateName: this.stateContentService.stateName,
        initialChangeListLength: this.changeListService.getChangeList().length,
        autosaveCount: 0,
        originalContent: cloneDeep(this.stateContentService.displayed),
        displayedContent: this.stateContentService.displayed,
        wasContentReviewed:
          contentId !== null &&
          this.explorationStatesService.isContentReviewedInSession(contentId),
      };
    }
    this.contentEditorIsOpen = true;
  }

  isFormulaAsText(htmlString: string | string[]): boolean {
    return this.mathFormulaDetectionService.isFormulaAsText(htmlString);
  }

  toggleMathWarning(): void {
    this.mathWarningIsMinimized = !this.mathWarningIsMinimized;
  }

  onSaveContentButtonClicked(): void {
    this.editorFirstTimeEventsService.registerFirstSaveContentEvent();
    this.externalRteSaveService.onExternalRteSave.emit();
    this.saveContent();
  }

  cancelEdit(): void {
    this.autosaveContent.cancel();
    // Autosave advances the memento, so restore the edit-session snapshot.
    // The displayed content can be replaced when the state is reinitialized.
    const editSession = this.contentEditSession;
    this.contentEditSession = null;
    if (
      editSession &&
      editSession.displayedContent === this.stateContentService.displayed
    ) {
      this.stateContentService.displayed = editSession.originalContent;
      const restoredContentId = editSession.originalContent.contentId;
      if (
        this.changeListService.discardStateContentChanges(
          editSession.stateName,
          editSession.initialChangeListLength,
          editSession.autosaveCount
        )
      ) {
        const state = this.explorationStatesService.getState(
          editSession.stateName
        );
        state.content = editSession.originalContent;
        this.stateContentService.saveDisplayedValue();
        this.explorationStatesService.setState(editSession.stateName, state);
        if (editSession.wasContentReviewed && restoredContentId !== null) {
          this.explorationStatesService.markContentReviewedInSession(
            restoredContentId
          );
        }
      } else if (this.stateContentService.hasChanged()) {
        this.saveDisplayedContent(false);
        if (editSession.wasContentReviewed && restoredContentId !== null) {
          this.explorationStatesService.markContentReviewedInSession(
            restoredContentId
          );
        }
      }
    } else {
      this.stateContentService.restoreFromMemento();
    }
    this.contentEditorIsOpen = false;
  }

  isContentEditable(): boolean {
    return this.editabilityService.isEditable();
  }

  private normalizeHtmlForAutosave(html: string): HTMLElement {
    const parsedHtml = new DOMParser().parseFromString(html, 'text/html');
    // CKEditor's XMLSerializer can add this namespace when the editor opens.
    parsedHtml
      .querySelectorAll('[xmlns="http://www.w3.org/1999/xhtml"]')
      .forEach(element => element.removeAttribute('xmlns'));
    return parsedHtml.body;
  }

  updateContentHtml(contentHtml: SchemaDefaultValue): void {
    const newHtml = typeof contentHtml === 'string' ? contentHtml : '';
    this.stateContentService.displayed._html = newHtml;
    if (!this.pageContextService.isInExplorationEditorPage()) {
      return;
    }
    const newContent = this.normalizeHtmlForAutosave(newHtml);
    const savedContent = this.normalizeHtmlForAutosave(
      this.stateContentService.savedMemento.html
    );
    if (newContent.isEqualNode(savedContent)) {
      // An earlier edit may still be waiting to autosave after being reverted.
      this.autosaveContent.cancel();
      return;
    }
    this.autosaveContent(this.stateContentService.displayed);
  }

  ngOnDestroy(): void {
    this.autosaveContent.flush();
    this.directiveSubscriptions.unsubscribe();
  }
}
