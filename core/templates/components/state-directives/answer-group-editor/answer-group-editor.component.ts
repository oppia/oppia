// Copyright 2015 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Component for the answer group editor.
 */

import {
  Component,
  EventEmitter,
  Input,
  OnDestroy,
  OnInit,
  Output,
  ChangeDetectionStrategy,
} from '@angular/core';
import {
  AnswerChoice,
  StateEditorService,
} from 'components/state-editor/state-editor-properties-services/state-editor.service';
import {StateInteractionIdService} from 'components/state-editor/state-editor-properties-services/state-interaction-id.service';
import {Rule, RuleInputs, RuleInputTypes} from 'domain/exploration/rule.model';
import isEqual from 'lodash/isEqual';
import {ResponsesService} from 'pages/exploration-editor-page/editor-tab/services/responses.service';
import {TrainingDataEditorPanelService} from 'pages/exploration-editor-page/editor-tab/training-panel/training-data-editor-panel.service';
import INTERACTION_SPECS from 'interactions/interaction_specs.json';
import {Subscription} from 'rxjs';
import {AlertsService} from 'services/alerts.service';
import cloneDeep from 'lodash/cloneDeep';
import {AppConstants} from 'app.constants';
import {ExternalSaveService} from 'services/external-save.service';
import {Outcome} from 'domain/exploration/outcome.model';
import {BaseTranslatableObject} from 'interactions/rule-input-defs';
import {PlatformFeatureService} from 'services/platform-feature.service';
import {InteractionSpecsKey} from 'pages/interaction-specs.constants';
import {SchemaDefaultValue} from 'services/schema-default-value.service';
import {SubtitledHtmlBackendDict} from 'domain/exploration/subtitled-html.model';

interface MisconceptionOutcome {
  feedback: SubtitledHtmlBackendDict;
  labelledAsCorrect: boolean;
}

interface TaggedMisconception {
  skillId: string | null;
  misconceptionId: number;
}

@Component({
  selector: 'oppia-answer-group-editor',
  templateUrl: './answer-group-editor.component.html',
  styleUrls: ['./answer-group-editor.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class AnswerGroupEditor implements OnInit, OnDestroy {
  @Input() displayFeedback!: boolean;
  @Input() taggedSkillMisconceptionId!: string;
  @Input() isEditable!: boolean;
  @Input() outcome!: Outcome;
  @Input() rules!: Rule[];
  @Input() suppressWarnings!: boolean;
  @Input() addState!: (value: string) => void;
  @Output() onSaveAnswerGroupRules = new EventEmitter<Rule[]>();
  @Output() onSaveAnswerGroupCorrectnessLabel = new EventEmitter<Outcome>();
  @Output() onSaveNextContentIdIndex = new EventEmitter();
  @Output() onSaveAnswerGroupDest = new EventEmitter<Outcome>();
  @Output() onSaveAnswerGroupDestIfStuck = new EventEmitter<Outcome>();
  @Output() onSaveAnswerGroupFeedback = new EventEmitter<Outcome>();
  @Output() onSaveTaggedMisconception =
    new EventEmitter<TaggedMisconception | null>();

  rulesMemento: Rule[] | null = null;
  directiveSubscriptions = new Subscription();
  // The 'unknown' type is used here because rule inputs can be of various
  // types (e.g., strings, numbers, or complex objects) depending on the
  // specific interaction and rule.
  originalContentIdToContent!: Record<string, unknown>;
  activeRuleIndex!: number;
  answerChoices!: AnswerChoice[] | null;
  // The 'unknown' type is used here because 'editAnswerGroupForm' is a
  // generic container for form state, where keys are form control names
  // and values can be any type corresponding to the interaction's inputs.
  editAnswerGroupForm: Record<string, unknown> = {};
  tagMisconceptionsFeatureFlagIsEnabled: boolean = false;

  constructor(
    private stateEditorService: StateEditorService,
    private responsesService: ResponsesService,
    private stateInteractionIdService: StateInteractionIdService,
    private alertsService: AlertsService,
    private trainingDataEditorPanelService: TrainingDataEditorPanelService,
    private externalSaveService: ExternalSaveService,
    private platformFeatureService: PlatformFeatureService
  ) {}

  sendOnSaveTaggedMisconception(event: TaggedMisconception | null): void {
    this.onSaveTaggedMisconception.emit(event);
  }

  sendOnSaveAnswerGroupCorrectnessLabel(event: Outcome): void {
    this.onSaveAnswerGroupCorrectnessLabel.emit(event);
  }

  private _misconceptionOutcome!: MisconceptionOutcome;
  private _lastOutcomeHtml: string = '';
  private _lastOutcomeLabelledAsCorrect: boolean = false;
  private _outcomeIsUndefined: boolean = true;

  get misconceptionOutcome(): MisconceptionOutcome {
    if (!this.outcome) {
      if (!this._misconceptionOutcome || !this._outcomeIsUndefined) {
        this._outcomeIsUndefined = true;
        this._misconceptionOutcome = {
          feedback: {
            html: '',
            content_id: 'default_outcome',
          },
          labelledAsCorrect: false,
        };
      }
      return this._misconceptionOutcome;
    }

    const currentHtml = this.outcome.feedback.html;
    const currentLabelledAsCorrect = this.outcome.labelledAsCorrect;

    if (
      !this._misconceptionOutcome ||
      this._outcomeIsUndefined ||
      this._lastOutcomeHtml !== currentHtml ||
      this._lastOutcomeLabelledAsCorrect !== currentLabelledAsCorrect
    ) {
      this._outcomeIsUndefined = false;
      this._lastOutcomeHtml = currentHtml;
      this._lastOutcomeLabelledAsCorrect = currentLabelledAsCorrect;
      this._misconceptionOutcome = {
        feedback: this.outcome.feedback.toBackendDict(),
        labelledAsCorrect: this.outcome.labelledAsCorrect,
      };
    }
    return this._misconceptionOutcome;
  }

  sendOnSaveAnswerGroupFeedback(event: Outcome | MisconceptionOutcome): void {
    if ('getContentIdToHtml' in event) {
      this.onSaveAnswerGroupFeedback.emit(event);
    } else {
      const outcome = cloneDeep(this.outcome);
      outcome.feedback.html = event.feedback.html;
      this.onSaveAnswerGroupFeedback.emit(outcome);
    }
  }

  sendOnSaveAnswerGroupDest(event: Outcome): void {
    this.onSaveAnswerGroupDest.emit(event);
  }

  sendOnSaveAnswerGroupDestIfStuck(event: Outcome): void {
    this.onSaveAnswerGroupDestIfStuck.emit(event);
  }

  isInQuestionMode(): boolean {
    return this.stateEditorService.isInQuestionMode();
  }

  getAnswerChoices(): AnswerChoice[] | null {
    return this.responsesService.getAnswerChoices();
  }

  getCurrentInteractionId(): InteractionSpecsKey | null {
    return this.stateInteractionIdService.savedMemento;
  }

  getDefaultInputValue(varType: string): SchemaDefaultValue {
    // TODO(bhenning): Typed objects in the backend should be required
    // to provide a default value specific for their type.
    switch (varType) {
      default:
      case 'Null':
        return null;
      case 'Boolean':
        return false;
      case 'Real':
      case 'Int':
      case 'NonnegativeInt':
        return 0;
      case 'PositiveInt':
        return 1;
      case 'CodeString':
      case 'UnicodeString':
      case 'NormalizedString':
      case 'MathExpressionContent':
      case 'Html':
      case 'SanitizedUrl':
      case 'Filepath':
        return '';
      case 'CodeEvaluation':
        return {
          code: this.getDefaultInputValue('UnicodeString'),
          error: this.getDefaultInputValue('UnicodeString'),
          evaluation: this.getDefaultInputValue('UnicodeString'),
          output: this.getDefaultInputValue('UnicodeString'),
        };
      case 'CoordTwoDim':
        return [
          this.getDefaultInputValue('Real'),
          this.getDefaultInputValue('Real'),
        ];
      case 'ListOfUnicodeString':
      case 'SetOfAlgebraicIdentifier':
      case 'SetOfUnicodeString':
      case 'SetOfNormalizedString':
      case 'MusicPhrase':
        return [];
      case 'CheckedProof':
        return {
          assumptions_string: this.getDefaultInputValue('UnicodeString'),
          correct: this.getDefaultInputValue('Boolean'),
          proof_string: this.getDefaultInputValue('UnicodeString'),
          target_string: this.getDefaultInputValue('UnicodeString'),
        };
      case 'Graph':
        return {
          edges: [],
          isDirected: this.getDefaultInputValue('Boolean'),
          isLabeled: this.getDefaultInputValue('Boolean'),
          isWeighted: this.getDefaultInputValue('Boolean'),
          vertices: [],
        };
      case 'NormalizedRectangle2D':
        return [
          [
            this.getDefaultInputValue('Real'),
            this.getDefaultInputValue('Real'),
          ],
          [
            this.getDefaultInputValue('Real'),
            this.getDefaultInputValue('Real'),
          ],
        ];
      case 'ImageRegion':
        return {
          area: this.getDefaultInputValue('NormalizedRectangle2D'),
          regionType: this.getDefaultInputValue('UnicodeString'),
        };
      case 'ImageWithRegions':
        return {
          imagePath: this.getDefaultInputValue('Filepath'),
          labeledRegions: [],
        };
      case 'ClickOnImage':
        return {
          clickPosition: [
            this.getDefaultInputValue('Real'),
            this.getDefaultInputValue('Real'),
          ],
          clickedRegions: [],
        };
      case 'TranslatableSetOfNormalizedString':
        return {
          contentId: null,
          normalizedStrSet: this.getDefaultInputValue('SetOfNormalizedString'),
        };
      case 'TranslatableSetOfUnicodeString':
        return {
          contentId: null,
          normalizedStrSet: this.getDefaultInputValue('SetOfUnicodeString'),
        };
    }
  }

  addNewRule(): void {
    // Build an initial blank set of inputs for the initial rule.
    let interactionId = this.getCurrentInteractionId();
    if (interactionId === null) {
      throw new Error('Cannot add a rule before an interaction is selected.');
    }
    // The 'unknown' type is used here because the structure of rule
    // descriptions varies across different interactions, and we only
    // access the 'rule_descriptions' property here.
    let ruleDescriptions = (
      INTERACTION_SPECS as unknown as Record<
        string,
        {rule_descriptions: Record<string, string>}
      >
    )[interactionId].rule_descriptions;

    let ruleTypes = Object.keys(ruleDescriptions);
    if (ruleTypes.length === 0) {
      // This should never happen. An interaction must have at least
      // one rule, as verified in a backend test suite:
      //   extensions.interactions.base_test.InteractionUnitTests.
      return;
    }
    let ruleType = ruleTypes[0];
    let description = ruleDescriptions[ruleType];

    let PATTERN = /\{\{\s*(\w+)\s*(\|\s*\w+\s*)?\}\}/;
    // The 'unknown' type is used here because 'inputs' holds the values for
    // a rule's parameters, which can be any data type (string, number,
    // object, etc.) depending on the specific rule being created.
    let inputs: Record<string, unknown> = {};
    const inputTypes: RuleInputTypes = {};
    let match;
    while ((match = description.match(PATTERN))) {
      let varName = match[1];
      let varType = match[2];
      if (varType) {
        varType = varType.substring(1);
      }

      inputTypes[varName] = varType;
      inputs[varName] = this.getDefaultInputValue(varType);
      description = description.replace(PATTERN, ' ');
    }

    // Save the state of the rules before adding a new one (in case the
    // user cancels the addition).
    this.rulesMemento = cloneDeep(this.rules);

    // TODO(bhenning): Should use functionality in ruleEditor.js, but
    // move it to ResponsesService in StateResponses.js to properly
    // form a new rule.
    const rule = Rule.createNew(ruleType, inputs as RuleInputs, inputTypes);
    this.rules.push(rule);
    this.changeActiveRuleIndex(this.rules.length - 1);
  }

  deleteRule(index: number): void {
    this.rules.splice(index, 1);
    this.saveRules();

    if (this.rules.length === 0) {
      this.alertsService.addWarning(
        'All answer groups must have at least one rule.'
      );
    }
  }

  cancelActiveRuleEdit(): void {
    this.rules.splice(0, this.rules.length);
    if (this.rulesMemento) {
      for (let i = 0; i < this.rulesMemento.length; i++) {
        this.rules.push(this.rulesMemento[i]);
      }
    }
    this.saveRules();
  }

  saveRules(): void {
    if (this.originalContentIdToContent !== undefined) {
      const updatedContentIdToContent =
        this.getTranslatableRulesContentIdToContentMap();

      const contentIdsWithModifiedContent = [];
      Object.keys(this.originalContentIdToContent).forEach(contentId => {
        if (
          this.originalContentIdToContent.hasOwnProperty(contentId) &&
          updatedContentIdToContent.hasOwnProperty(contentId) &&
          !isEqual(
            this.originalContentIdToContent[contentId],
            // The 'unknown' type is used here because rule inputs can be
            // primitives or complex objects.
            (updatedContentIdToContent as Record<string, unknown>)[contentId]
          )
        ) {
          contentIdsWithModifiedContent.push(contentId);
        }
      });
    }

    this.changeActiveRuleIndex(-1);
    this.rulesMemento = null;
    this.onSaveAnswerGroupRules.emit(this.rules);
    this.onSaveNextContentIdIndex.emit();
  }

  changeActiveRuleIndex(newIndex: number): void {
    this.responsesService.changeActiveRuleIndex(newIndex);
    this.activeRuleIndex = this.responsesService.getActiveRuleIndex();
  }

  openRuleEditor(index: number): void {
    if (!this.isEditable) {
      // The rule editor may not be opened in a read-only editor view.
      return;
    }

    this.originalContentIdToContent =
      this.getTranslatableRulesContentIdToContentMap();
    this.rulesMemento = cloneDeep(this.rules);
    this.changeActiveRuleIndex(index);
  }

  isRuleEditorOpen(): boolean {
    return this.activeRuleIndex !== -1;
  }

  isCurrentInteractionTrainable(): boolean {
    let interactionId = this.getCurrentInteractionId();
    if (
      interactionId === null ||
      !INTERACTION_SPECS.hasOwnProperty(interactionId)
    ) {
      throw new Error(
        'Invalid interaction id - ' +
          interactionId +
          '. Answer group rules: ' +
          this.rules.map(rule => rule.type).join(', ')
      );
    }
    // The 'unknown' type is used here because the structure of
    // interaction specifications varies, and we only need to access
    // the 'is_trainable' property here.
    return (
      INTERACTION_SPECS as unknown as Record<string, {is_trainable: boolean}>
    )[interactionId].is_trainable;
  }
  openTrainingDataEditor(): void {
    this.trainingDataEditorPanelService.openTrainingDataEditor();
  }

  isMLEnabled(): boolean {
    return AppConstants.ENABLE_TRAINING_DATA_UI;
  }

  /**
   * Extracts a mapping of content ids of translatable rules to the html
   * or unicode content found in the rule inputs.
   * @returns {Object} A Mapping of content ids (string) to content
   *   (string).
   */
  // The 'unknown' type is used here because the values in the map are
  // rule inputs, which can be any type (primitives or complex objects)
  // depending on the rule and interaction.
  getTranslatableRulesContentIdToContentMap(): Record<string, unknown> {
    const contentIdToContentMap: Record<string, unknown> = {};
    this.rules.forEach(rule => {
      Object.keys(rule.inputs).forEach(ruleName => {
        const ruleInput = rule.inputs[ruleName];
        // All rules input types which are translatable are subclasses of
        // BaseTranslatableObject having dict structure with contentId
        // as a key.
        if (ruleInput && ruleInput.hasOwnProperty('contentId')) {
          contentIdToContentMap[
            (ruleInput as BaseTranslatableObject).contentId as string
          ] = ruleInput;
        }
      });
    });
    return contentIdToContentMap;
  }

  ngOnInit(): void {
    // Updates answer choices when the interaction requires it -- e.g.,
    // the rules for multiple choice need to refer to the multiple
    // choice interaction's customization arguments.
    // TODO(sll): Remove the need for this watcher, or make it less
    // ad hoc.
    this.directiveSubscriptions.add(
      this.externalSaveService.onExternalSave.subscribe(() => {
        if (this.isRuleEditorOpen()) {
          if (this.stateEditorService.checkCurrentRuleInputIsValid()) {
            this.saveRules();
          } else {
            let messageContent =
              'There was an unsaved rule input which was invalid and ' +
              'has been discarded.';
            if (
              !this.alertsService.messages.some(
                messageObject => messageObject.content === messageContent
              )
            ) {
              this.alertsService.addInfoMessage(messageContent);
            }
          }
        }
      })
    );

    this.directiveSubscriptions.add(
      this.stateEditorService.onUpdateAnswerChoices.subscribe(() => {
        this.answerChoices = this.getAnswerChoices();
      })
    );

    this.directiveSubscriptions.add(
      this.stateInteractionIdService.onInteractionIdChanged.subscribe(() => {
        if (this.isRuleEditorOpen()) {
          this.saveRules();
        }
        this.answerChoices = this.getAnswerChoices();
      })
    );

    this.rulesMemento = null;
    this.activeRuleIndex = this.responsesService.getActiveRuleIndex();
    this.editAnswerGroupForm = {};
    this.answerChoices = this.getAnswerChoices();
    this.tagMisconceptionsFeatureFlagIsEnabled =
      this.platformFeatureService.status.ExplorationEditorCanTagMisconceptions.isEnabled;
  }

  ngOnDestroy(): void {
    this.directiveSubscriptions.unsubscribe();
  }
}
