// Copyright 2019 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Component for the state translation editor.
 */

import {
  Component,
  OnDestroy,
  OnInit,
  ChangeDetectionStrategy,
} from '@angular/core';
import {Subscription} from 'rxjs';
import {MarkAudioAsNeedingUpdateModalComponent} from 'components/forms/forms-templates/mark-audio-as-needing-update-modal.component';
import {NgbModal} from '@ng-bootstrap/ng-bootstrap';
import {I18nLanguageCodeService} from 'services/i18n-language-code.service';
import {StateEditorService} from 'components/state-editor/state-editor-properties-services/state-editor.service';
import {ExplorationStatesService} from 'pages/exploration-editor-page/services/exploration-states.service';
import {GraphDataService} from 'pages/exploration-editor-page/services/graph-data.service';
import {EditabilityService} from 'services/editability.service';
import {ExternalSaveService} from 'services/external-save.service';
import {ExternalRteSaveService} from 'services/external-rte-save.service';
import {TranslationLanguageService} from '../services/translation-language.service';
import {TranslationStatusService} from '../services/translation-status.service';
import {TranslationTabActiveContentIdService} from '../services/translation-tab-active-content-id.service';
import {EntityTranslationsService} from 'services/entity-translations.services';
import {
  DataFormatToDefaultValuesKey,
  TranslatedContent,
} from 'domain/exploration/translated-content.model';
import {Schema, UnicodeSchema} from 'services/schema-default-value.service';
import {ChangeListService} from 'pages/exploration-editor-page/services/change-list.service';
import {EntityTranslation} from 'domain/translation/entity-translation.model';
import {PageContextService} from 'services/page-context.service';
import {EntityVoiceoversService} from 'services/entity-voiceovers.services';

interface HTMLSchema {
  type: 'html';
  ui_config: {
    rte_component_config_id: string;
    language: string;
    languageDirection: string;
  };
}

interface ListSchema {
  type: 'list';
  items: Schema;
  validators: {id: string}[];
}

@Component({
  selector: 'oppia-state-translation-editor',
  templateUrl: './state-translation-editor.component.html',
  styleUrls: ['./state-translation-editor.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class StateTranslationEditorComponent implements OnInit, OnDestroy {
  directiveSubscriptions = new Subscription();

  contentId: string = '';
  languageCode: string = '';
  activeWrittenTranslation: TranslatedContent | null = null;
  translationEditorIsOpen: boolean = false;
  dataFormat: DataFormatToDefaultValuesKey | string = '';
  UNICODE_SCHEMA: UnicodeSchema = {
    type: 'unicode',
  };
  explorationId!: string;
  explorationVersion!: number;

  SET_OF_STRINGS_SCHEMA: ListSchema = {
    type: 'list',
    items: {
      type: 'unicode',
    },
    validators: [
      {
        id: 'is_uniquified',
      },
    ],
  };

  HTML_SCHEMA: HTMLSchema | null = null;

  constructor(
    private editabilityService: EditabilityService,
    private entityTranslationsService: EntityTranslationsService,
    private explorationStatesService: ExplorationStatesService,
    private changeListService: ChangeListService,
    private externalSaveService: ExternalSaveService,
    private externalRteSaveService: ExternalRteSaveService,
    private graphDataService: GraphDataService,
    private ngbModal: NgbModal,
    private stateEditorService: StateEditorService,
    private translationLanguageService: TranslationLanguageService,
    private translationStatusService: TranslationStatusService,
    private translationTabActiveContentIdService: TranslationTabActiveContentIdService,
    private pageContextService: PageContextService,
    private entityVoiceoversService: EntityVoiceoversService,
    private i18nLanguageCodeService: I18nLanguageCodeService
  ) {}

  showMarkAudioAsNeedingUpdateModalIfRequired(
    contentId: string,
    languageCode: string
  ): void {
    let canShowModal =
      this.entityVoiceoversService.languageCode === languageCode &&
      this.entityVoiceoversService.getAllVoiceovers().length > 0;
    if (canShowModal) {
      this.ngbModal
        .open(MarkAudioAsNeedingUpdateModalComponent, {
          backdrop: 'static',
        })
        .result.then(
          () => {
            this.changeListService.markVoiceoversAsNeedingUpdate(
              contentId,
              languageCode
            );
          },
          () => {
            // Note to developers:
            // This callback is triggered when the Cancel button is clicked.
            // No further action is needed.
          }
        );
    }
  }

  isEditable(): boolean {
    return this.editabilityService.isEditable();
  }

  initEditor(): void {
    this.translationEditorIsOpen = false;
    this.contentId =
      this.translationTabActiveContentIdService.getActiveContentId() as string;
    this.languageCode = this.translationLanguageService.getActiveLanguageCode();

    this.HTML_SCHEMA = {
      type: 'html',
      ui_config: {
        rte_component_config_id: 'ALL_COMPONENTS',
        language: this.languageCode,
        languageDirection:
          this.translationLanguageService.getActiveLanguageDirection(),
      },
    };

    const entityTranslations =
      this.entityTranslationsService.languageCodeToLatestEntityTranslations[
        this.languageCode
      ];
    if (entityTranslations) {
      this.activeWrittenTranslation = entityTranslations.getWrittenTranslation(
        this.translationTabActiveContentIdService.getActiveContentId() as string
      );
    } else {
      this.activeWrittenTranslation = TranslatedContent.createNew(
        this.dataFormat
      );
    }
  }

  saveTranslation(): void {
    this.contentId =
      this.translationTabActiveContentIdService.getActiveContentId() as string;
    this.languageCode = this.translationLanguageService.getActiveLanguageCode();

    this.showMarkAudioAsNeedingUpdateModalIfRequired(
      this.contentId,
      this.languageCode
    );
    this.activeWrittenTranslation = this
      .activeWrittenTranslation as TranslatedContent;
    this.changeListService.editTranslation(
      this.contentId,
      this.languageCode,
      this.activeWrittenTranslation
    );

    let newTranslation = this.activeWrittenTranslation.translation;

    // Check if the new translation isn't empty.
    if (newTranslation) {
      // Initialize the entity translation object if it doesn't exist.
      if (
        !this.entityTranslationsService.languageCodeToLatestEntityTranslations.hasOwnProperty(
          this.languageCode
        )
      ) {
        this.entityTranslationsService.languageCodeToLatestEntityTranslations[
          this.languageCode
        ] = EntityTranslation.createFromBackendDict({
          entity_id: this.explorationId,
          entity_type: 'exploration',
          entity_version: this.explorationVersion,
          language_code: this.languageCode,
          translations: {},
        });
      }
      this.entityTranslationsService.languageCodeToLatestEntityTranslations[
        this.languageCode
      ].updateTranslation(this.contentId, this.activeWrittenTranslation);
    } else {
      // If the translation is blank, remove the existing translation appropriately.
      if (
        this.entityTranslationsService.languageCodeToLatestEntityTranslations.hasOwnProperty(
          this.languageCode
        )
      ) {
        this.entityTranslationsService.languageCodeToLatestEntityTranslations[
          this.languageCode
        ].removeTranslation(this.contentId);
      }
    }

    this.translationStatusService.refresh();
    this.translationEditorIsOpen = false;

    setTimeout(() => {
      this.graphDataService.recompute();
    });
  }

  openTranslationEditor(): void {
    if (this.isEditable()) {
      this.translationEditorIsOpen = true;
      if (!this.activeWrittenTranslation) {
        this.activeWrittenTranslation = TranslatedContent.createNew(
          this.dataFormat
        );
      }
    }
  }

  onSaveTranslationButtonClicked(): void {
    this.externalRteSaveService.onExternalRteSave.emit();
    this.activeWrittenTranslation = this
      .activeWrittenTranslation as TranslatedContent;
    this.activeWrittenTranslation.needsUpdate = false;
    this.saveTranslation();
  }

  cancelEdit(): void {
    this.initEditor();
  }

  markAsNeedingUpdate(): void {
    let contentId =
      this.translationTabActiveContentIdService.getActiveContentId() as string;
    let languageCode = this.translationLanguageService.getActiveLanguageCode();
    this.activeWrittenTranslation = this
      .activeWrittenTranslation as TranslatedContent;
    this.activeWrittenTranslation.markAsNeedingUpdate();
    this.changeListService.editTranslation(
      contentId,
      languageCode,
      this.activeWrittenTranslation
    );
    this.translationStatusService.refresh();
  }

  ngOnInit(): void {
    this.dataFormat =
      this.translationTabActiveContentIdService.getActiveDataFormat() as string;
    this.explorationId = this.pageContextService.getExplorationId();
    this.explorationVersion =
      this.pageContextService.getExplorationVersion() as number;

    this.directiveSubscriptions.add(
      this.translationTabActiveContentIdService.onActiveContentIdChanged.subscribe(
        dataFormat => {
          this.dataFormat = dataFormat;
          this.initEditor();
        }
      )
    );

    this.directiveSubscriptions.add(
      this.translationLanguageService.onActiveLanguageChanged.subscribe(() =>
        this.initEditor()
      )
    );

    this.initEditor();

    this.directiveSubscriptions.add(
      this.externalSaveService.onExternalSave.subscribe(() => {
        if (this.translationEditorIsOpen) {
          this.saveTranslation();
        }
      })
    );
  }

  ngOnDestroy(): void {
    this.directiveSubscriptions.unsubscribe();
  }

  isTranslationLanguageRTL(): boolean {
    return this.i18nLanguageCodeService.isLanguageRTL(this.languageCode);
  }

  getActiveTranslationAsHtml(): string {
    // This method is only invoked when the active written translation is in
    // the HTML data format, so the translation is guaranteed to be a string.
    const translation = this.activeWrittenTranslation?.getTranslation();
    return typeof translation === 'string' ? translation : '';
  }
}
