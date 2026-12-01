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
 * @fileoverview Component for the exploration preview in the
 * editor page.
 */

import {Component, OnInit, OnDestroy} from '@angular/core';
import {NgbModal} from '@ng-bootstrap/ng-bootstrap';
import isEqual from 'lodash/isEqual';
import cloneDeep from 'lodash/cloneDeep';
import {StateCard} from 'domain/state_card/state-card.model';
import {InteractionBackendDict} from 'domain/exploration/interaction.model';
import {I18nLanguageCodeService} from 'services/i18n-language-code.service';
import {StateEditorService} from 'components/state-editor/state-editor-properties-services/state-editor.service';
import {EditableExplorationBackendApiService} from 'domain/exploration/editable-exploration-backend-api.service';
import {ParamChange} from 'domain/exploration/param-change.model';
import {ParamChanges} from 'domain/exploration/param-changes.model';
import {ExplorationEngineService} from 'pages/exploration-player-page/services/exploration-engine.service';
import {
  ExplorationParams,
  LearnerParamsService,
} from 'pages/exploration-player-page/services/learner-params.service';
import {NumberAttemptsService} from 'pages/exploration-player-page/services/number-attempts.service';
import {PlayerPositionService} from 'pages/exploration-player-page/services/player-position.service';
import {Subscription} from 'rxjs';
import {PageContextService} from 'services/page-context.service';
import {ExplorationFeaturesService} from 'services/exploration-features.service';
import {ExplorationDataService} from '../services/exploration-data.service';
import {ExplorationInitStateNameService} from '../services/exploration-init-state-name.service';
import {ExplorationParamChangesService} from '../services/exploration-param-changes.service';
import {ExplorationStatesService} from '../services/exploration-states.service';
import {GraphDataService} from '../services/graph-data.service';
import {ConversationFlowService} from 'pages/exploration-player-page/services/conversation-flow.service';
import {ParameterMetadataService} from '../services/parameter-metadata.service';
import {RouterService} from '../services/router.service';
import {PreviewSetParametersModalComponent} from './templates/preview-set-parameters-modal.component';
import {EntityVoiceoversService} from 'services/entity-voiceovers.services';
import {PlatformFeatureService} from 'services/platform-feature.service';
import {ExplorationChangeEditVoiceovers} from 'domain/exploration/exploration-draft.model';
import {ChangeListService} from '../services/change-list.service';
import {EntityVoiceovers} from 'domain/voiceover/entity-voiceovers.model';
import {Voiceover} from 'domain/exploration/voiceover.model';
import {EntityTranslationsService} from 'services/entity-translations.services';

@Component({
  selector: 'oppia-preview-tab',
  templateUrl: './preview-tab.component.html',
  styleUrls: ['./preview-tab.component.css'],
})
export class PreviewTabComponent implements OnInit, OnDestroy {
  directiveSubscriptions = new Subscription();

  previewWarning!: string;
  previewEmptyStateMessage: string = '';
  private previewCardConfiguration: {
    card: StateCard;
    contentHtml: string;
    interaction: InteractionBackendDict;
  } | null = null;
  previewEmptyStateMessageDismissed: boolean = false;
  isExplorationPopulated!: boolean;
  allParams: ExplorationParams = {};
  voiceoversAreLoaded: boolean = false;

  constructor(
    private pageContextService: PageContextService,
    private editableExplorationBackendApiService: EditableExplorationBackendApiService,
    private explorationDataService: ExplorationDataService,
    private explorationEngineService: ExplorationEngineService,
    private explorationFeaturesService: ExplorationFeaturesService,
    private explorationInitStateNameService: ExplorationInitStateNameService,
    private explorationParamChangesService: ExplorationParamChangesService,
    private explorationStatesService: ExplorationStatesService,
    private platformFeatureService: PlatformFeatureService,
    private graphDataService: GraphDataService,
    private i18nLanguageCodeService: I18nLanguageCodeService,
    private learnerParamsService: LearnerParamsService,
    private ngbModal: NgbModal,
    private numberAttemptsService: NumberAttemptsService,
    private parameterMetadataService: ParameterMetadataService,
    private playerPositionService: PlayerPositionService,
    private routerService: RouterService,
    private stateEditorService: StateEditorService,
    private entityVoiceoversService: EntityVoiceoversService,
    private conversationFlowService: ConversationFlowService,
    private changeListService: ChangeListService,
    private entityTranslationsService: EntityTranslationsService
  ) {}

  getManualParamChanges(
    initStateNameForPreview: string
  ): Promise<ParamChange[]> {
    let unsetParametersInfo =
      this.parameterMetadataService.getUnsetParametersInfo([
        initStateNameForPreview,
      ]);

    let manualParamChanges: ParamChange[] = [];
    for (let i = 0; i < unsetParametersInfo.length; i++) {
      let newParamChange = ParamChange.createEmpty(
        unsetParametersInfo[i].paramName
      );
      manualParamChanges.push(newParamChange);
    }

    if (manualParamChanges.length > 0) {
      this.showSetParamsModal(manualParamChanges, () => {
        return Promise.resolve(manualParamChanges);
      });
    }

    return Promise.resolve([]);
  }

  showParameterSummary(): boolean {
    return (
      this.explorationFeaturesService.areParametersEnabled() &&
      !isEqual({}, this.allParams)
    );
  }

  showSetParamsModal(
    manualParamChanges: ParamChange[],
    callback: Function
  ): void {
    const modalRef = this.ngbModal.open(PreviewSetParametersModalComponent, {
      backdrop: 'static',
      windowClass: 'oppia-preview-set-params-modal',
    });
    modalRef.componentInstance.manualParamChanges = manualParamChanges;
    modalRef.result.then(
      () => {
        if (callback) {
          callback();
        }
      },
      () => {
        this.routerService.navigateToMainTab(null);
      }
    );
  }

  loadPreviewState(
    stateName: string[] | string,
    manualParamChanges: ParamChange[] | string[] | string
  ): void {
    this.explorationEngineService.initSettingsFromEditor(
      stateName as string,
      manualParamChanges as ParamChange[]
    );
    this.isExplorationPopulated = true;
  }

  resetPreview(): void {
    this.previewWarning = '';
    this.previewEmptyStateMessage = '';
    this.previewCardConfiguration = null;
    this.previewEmptyStateMessageDismissed = false;
    this.isExplorationPopulated = false;
    const initStateNameForPreview =
      this.explorationInitStateNameService.savedMemento;
    setTimeout(() => {
      const explorationId = this.pageContextService.getExplorationId();
      this.editableExplorationBackendApiService
        .fetchApplyDraftExplorationAsync(explorationId)
        .then(returnDict => {
          const explorationLanguageCode = returnDict.language_code;
          const displayableLanguageCodes =
            this.entityTranslationsService.getDisplayableLanguageCodesForPreview(
              returnDict.displayable_language_codes || [],
              explorationLanguageCode
            );
          this.explorationEngineService.init(
            returnDict,
            0,
            null,
            returnDict.auto_tts_enabled,
            returnDict.preferred_language_codes || [],
            displayableLanguageCodes,
            () => {
              this.loadPreviewState(initStateNameForPreview, []);
            }
          );
          this.numberAttemptsService.reset();
        });
    }, 200);
  }

  getLanguageDirection(): string {
    return this.i18nLanguageCodeService.getCurrentLanguageDirection();
  }

  dismissPreviewEmptyStateMessage(): void {
    this.previewEmptyStateMessage = '';
    this.previewEmptyStateMessageDismissed = true;
  }

  updatePreviewEmptyStateMessage(): void {
    this.previewEmptyStateMessage = '';
    const card = this.conversationFlowService.getDisplayedCard();
    // Ignore loading and transient cards without an authored state.
    if (
      !card ||
      !this.explorationStatesService.isInitialized() ||
      !this.explorationStatesService.hasState(card.getStateName())
    ) {
      this.previewCardConfiguration = null;
      this.previewEmptyStateMessageDismissed = false;
      return;
    }

    const state = this.explorationStatesService.getState(card.getStateName());
    const interaction = state.interaction.toBackendDict();
    // Repeated events for the same unchanged card must preserve dismissal.
    if (
      this.previewCardConfiguration?.card !== card ||
      this.previewCardConfiguration.contentHtml !== state.content.html ||
      !isEqual(this.previewCardConfiguration.interaction, interaction)
    ) {
      this.previewCardConfiguration = {
        card,
        contentHtml: state.content.html,
        interaction: cloneDeep(interaction),
      };
      this.previewEmptyStateMessageDismissed = false;
    }
    if (this.previewEmptyStateMessageDismissed) {
      return;
    }
    const body = new DOMParser().parseFromString(
      state.content.html,
      'text/html'
    ).body;
    // The editor serializes configured RTE content in attributes, so it may
    // have no text nodes. This is not RTE validation: malformed imported tags
    // can also count as content.
    const customContentIsPresent = Array.from(body.querySelectorAll('*')).some(
      element =>
        element.tagName.toLowerCase().startsWith('oppia-noninteractive-')
    );
    const textContent = (body.textContent || '')
      .replace(/[\u200B\u2060\uFEFF]/g, '')
      .trim();
    const contentIsMissing = !customContentIsPresent && !textContent;
    const interactionIsMissing = !card.getInteractionId();

    if (contentIsMissing && interactionIsMissing) {
      this.previewEmptyStateMessage =
        'I18N_PREVIEW_TAB_MISSING_CONTENT_AND_INTERACTION';
    } else if (contentIsMissing) {
      this.previewEmptyStateMessage = 'I18N_PREVIEW_TAB_MISSING_CONTENT';
    } else if (interactionIsMissing) {
      this.previewEmptyStateMessage = 'I18N_PREVIEW_TAB_MISSING_INTERACTION';
    }
  }

  ngOnInit(): void {
    this.directiveSubscriptions.add(
      this.playerPositionService.onActiveCardChanged.subscribe(() => {
        this.updatePreviewEmptyStateMessage();
      })
    );

    // This allows the active state to be kept up-to-date whilst
    // navigating in preview mode, ensuring that the state does not
    // change when toggling between editor and preview.
    this.directiveSubscriptions.add(
      this.stateEditorService.onUpdateActiveStateIfInEditor.subscribe(
        stateName => {
          this.stateEditorService.setActiveStateName(stateName);
        }
      )
    );

    this.directiveSubscriptions.add(
      this.conversationFlowService.onPlayerStateChange.subscribe(() => {
        this.allParams = this.learnerParamsService.getAllParams();
      })
    );

    this.isExplorationPopulated = false;

    this.explorationDataService
      .getDataAsync(() => {})
      .then(async explorationData => {
        // TODO(#13564): Remove this part of code and make sure that this
        // function is executed only after the Promise in initExplorationPage
        // is fully finished.
        if (!this.explorationParamChangesService.savedMemento) {
          this.explorationParamChangesService.init(
            ParamChanges.createFromBackendList(explorationData.param_changes)
          );
          this.explorationStatesService.init(explorationData.states, false);
          this.explorationInitStateNameService.init(
            explorationData.init_state_name
          );
          this.graphDataService.recompute();
          let stateName = this.stateEditorService.getActiveStateName();
          if (
            !stateName ||
            !this.explorationStatesService.getState(stateName)
          ) {
            this.stateEditorService.setActiveStateName(
              this.explorationInitStateNameService.displayed as string
            );
          }
        }
        let initStateNameForPreview =
          this.stateEditorService.getActiveStateName();

        // Show a warning message if preview doesn't start from the first
        // state.
        if (
          initStateNameForPreview &&
          initStateNameForPreview !==
            this.explorationInitStateNameService.savedMemento
        ) {
          this.previewWarning =
            'Preview started from "' + initStateNameForPreview + '"';
        } else {
          this.previewWarning = '';
        }

        if (initStateNameForPreview) {
          // Prompt user to enter any unset parameters, then populate
          // exploration.
          this.getManualParamChanges(initStateNameForPreview).then(
            manualParamChanges => {
              if (initStateNameForPreview) {
                this.loadPreviewState(
                  initStateNameForPreview,
                  manualParamChanges
                );
              }
            }
          );
        }

        this.entityVoiceoversService.init(
          this.pageContextService.getExplorationId(),
          'exploration',
          explorationData.version as number,
          explorationData.language_code
        );

        this.entityVoiceoversService.fetchEntityVoiceovers().then(() => {
          this.updateManualVoiceoverWithChangeList();
          this.voiceoversAreLoaded = true;
        });
      });
  }

  updateManualVoiceoverWithChangeList(): void {
    this.changeListService.getVoiceoverChangeList().forEach(changeDict => {
      changeDict = changeDict as ExplorationChangeEditVoiceovers;
      let contentId = changeDict.content_id;
      let voiceovers = changeDict.voiceovers;
      let languageAccentCode = changeDict.language_accent_code;

      let entityVoiceovers =
        this.entityVoiceoversService.getEntityVoiceoversByLanguageAccentCode(
          languageAccentCode
        );
      if (entityVoiceovers === undefined) {
        entityVoiceovers = new EntityVoiceovers(
          this.entityVoiceoversService.entityId,
          this.entityVoiceoversService.entityType,
          this.entityVoiceoversService.entityVersion,
          languageAccentCode,
          {},
          {}
        );
      }

      if (!entityVoiceovers.voiceoversMapping.hasOwnProperty(contentId)) {
        entityVoiceovers.voiceoversMapping[contentId] = {};
      }

      if (voiceovers.hasOwnProperty('manual')) {
        let manualVoiceover = Voiceover.createFromBackendDict(
          voiceovers.manual
        );
        entityVoiceovers.voiceoversMapping[contentId].manual = manualVoiceover;
      } else {
        entityVoiceovers.voiceoversMapping[contentId].manual = undefined;
        if (entityVoiceovers.voiceoversMapping[contentId].auto === undefined) {
          delete entityVoiceovers.voiceoversMapping[contentId];
        }
      }

      this.entityVoiceoversService.addEntityVoiceovers(
        languageAccentCode,
        entityVoiceovers
      );
    });
  }

  ngOnDestroy(): void {
    this.directiveSubscriptions.unsubscribe();
  }

  isNewLessonPlayerEnabled(): boolean {
    return this.platformFeatureService.status.NewLessonPlayer.isEnabled;
  }
}
