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
 * @fileoverview Component for Training Modal.
 */

import {
  Component,
  EventEmitter,
  Injector,
  Input,
  OnInit,
  Output,
} from '@angular/core';
import {NgbActiveModal} from '@ng-bootstrap/ng-bootstrap';
import {ConfirmOrCancelModal} from 'components/common-layout-directives/common-elements/confirm-or-cancel-modal.component';
import {ResponsesService} from '../services/responses.service';
import {StateEditorService} from 'components/state-editor/state-editor-properties-services/state-editor.service';
import {StateInteractionIdService} from 'components/state-editor/state-editor-properties-services/state-interaction-id.service';
import {AnswerGroup} from 'domain/exploration/answer-group.model';
import {AngularNameService} from 'pages/exploration-editor-page/services/angular-name.service';
import {ExplorationNextContentIdIndexService} from 'pages/exploration-editor-page/services/exploration-next-content-id-index.service';
import {ExplorationStatesService} from 'pages/exploration-editor-page/services/exploration-states.service';
import {ExplorationWarningsService} from 'pages/exploration-editor-page/services/exploration-warnings.service';
import {GraphDataService} from 'pages/exploration-editor-page/services/graph-data.service';
import {AnswerClassificationService} from 'pages/exploration-player-page/services/answer-classification.service';
import {InteractionRulesService} from 'pages/exploration-player-page/services/answer-classification.service';
import {GenerateContentIdService} from 'services/generate-content-id.service';
import {TrainingDataService} from './training-data.service';
import cloneDeep from 'lodash/cloneDeep';
import type {InteractionAnswer} from 'interactions/answer-defs';
import {Outcome} from 'domain/exploration/outcome.model';
import {AlgebraicExpressionInputRulesService} from 'interactions/AlgebraicExpressionInput/directives/algebraic-expression-input-rules.service';
import {CodeReplRulesService} from 'interactions/CodeRepl/directives/code-repl-rules.service';
import {ContinueRulesService} from 'interactions/Continue/directives/continue-rules.service';
import {FractionInputRulesService} from 'interactions/FractionInput/directives/fraction-input-rules.service';
import {GraphInputRulesService} from 'interactions/GraphInput/directives/graph-input-rules.service';
import {ImageClickInputRulesService} from 'interactions/ImageClickInput/directives/image-click-input-rules.service';
import {InteractiveMapRulesService} from 'interactions/InteractiveMap/directives/interactive-map-rules.service';
import {MathEquationInputRulesService} from 'interactions/MathEquationInput/directives/math-equation-input-rules.service';
import {NumericExpressionInputRulesService} from 'interactions/NumericExpressionInput/directives/numeric-expression-input-rules.service';
import {NumericInputRulesService} from 'interactions/NumericInput/directives/numeric-input-rules.service';
import {PencilCodeEditorRulesService} from 'interactions/PencilCodeEditor/directives/pencil-code-editor-rules.service';
import {SetInputRulesService} from 'interactions/SetInput/directives/set-input-rules.service';
import {TextInputRulesService} from 'interactions/TextInput/directives/text-input-rules.service';

export const RULES_SERVICE_MAPPING = {
  AlgebraicExpressionInputRulesService: AlgebraicExpressionInputRulesService,
  CodeReplRulesService: CodeReplRulesService,
  ContinueRulesService: ContinueRulesService,
  FractionInputRulesService: FractionInputRulesService,
  ImageClickInputRulesService: ImageClickInputRulesService,
  InteractiveMapRulesService: InteractiveMapRulesService,
  MathEquationInputRulesService: MathEquationInputRulesService,
  NumericExpressionInputRulesService: NumericExpressionInputRulesService,
  NumericInputRulesService: NumericInputRulesService,
  PencilCodeEditorRulesService: PencilCodeEditorRulesService,
  GraphInputRulesService: GraphInputRulesService,
  SetInputRulesService: SetInputRulesService,
  TextInputRulesService: TextInputRulesService,
} as const;

type InteractionRulesServiceName = keyof typeof RULES_SERVICE_MAPPING;

const isInteractionRulesServiceName = (
  serviceName: string
): serviceName is InteractionRulesServiceName => {
  return serviceName in RULES_SERVICE_MAPPING;
};

interface Classification {
  answerGroupIndex: number;
  newOutcome: Outcome;
}

@Component({
  selector: 'oppia-training-modal',
  templateUrl: './training-modal.component.html',
})
export class TrainingModalComponent
  extends ConfirmOrCancelModal
  implements OnInit
{
  @Input() unhandledAnswer: InteractionAnswer = '';
  @Output() finishTrainingCallback: EventEmitter<void> = new EventEmitter();

  trainingDataAnswer: InteractionAnswer | string = '';
  // See the training panel directive in ExplorationEditorTab for an
  // explanation on the structure of this object.
  classification: Classification = {
    answerGroupIndex: 0,
    newOutcome: Outcome.createNew('', '', '', []),
  };
  addingNewResponse: boolean = false;

  constructor(
    private injector: Injector,
    private ngbActiveModal: NgbActiveModal,
    private responsesService: ResponsesService,
    private explorationStatesService: ExplorationStatesService,
    private stateEditorService: StateEditorService,
    private graphDataService: GraphDataService,
    private explorationWarningsService: ExplorationWarningsService,
    private trainingDataService: TrainingDataService,
    private angularNameService: AngularNameService,
    private answerClassificationService: AnswerClassificationService,
    private stateInteractionIdService: StateInteractionIdService,
    private explorationNextContentIdIndexService: ExplorationNextContentIdIndexService,
    private generateContentIdService: GenerateContentIdService
  ) {
    super(ngbActiveModal);
  }

  ngOnInit(): void {
    this.classification = {
      answerGroupIndex: 0,
      newOutcome: Outcome.createNew('', '', '', []),
    };
    this.addingNewResponse = false;

    this.init();
  }

  private getValidActiveStateName(): string {
    const activeStateName = this.stateEditorService.getActiveStateName();
    if (!activeStateName) {
      throw new Error('Expected active state name to be non-null.');
    }
    return activeStateName;
  }

  _saveNewAnswerGroup(newAnswerGroup: AnswerGroup): void {
    let answerGroups = this.responsesService.getAnswerGroups();
    answerGroups.push(newAnswerGroup);

    this.responsesService.save(
      answerGroups,
      this.responsesService.getDefaultOutcome(),
      (newAnswerGroups, newDefaultOutcome) => {
        const activeStateName = this.getValidActiveStateName();

        this.explorationStatesService.saveInteractionAnswerGroups(
          activeStateName,
          cloneDeep(newAnswerGroups)
        );

        this.explorationStatesService.saveInteractionDefaultOutcome(
          activeStateName,
          cloneDeep(newDefaultOutcome) ?? Outcome.createNew('', '', '', [])
        );

        this.explorationNextContentIdIndexService.saveDisplayedValue();

        this.graphDataService.recompute();
        this.explorationWarningsService.updateWarnings();
      }
    );
  }

  exitTrainer(): void {
    this.generateContentIdService.revertUnusedContentIdIndex();
    this.ngbActiveModal.close();
  }

  onConfirm(): void {
    let index = this.classification.answerGroupIndex;
    const answerGroupCount = this.responsesService.getAnswerGroupCount();
    if (index > answerGroupCount) {
      let newOutcome = this.classification.newOutcome;
      let newAnswerGroup = AnswerGroup.createNew(
        [],
        cloneDeep(newOutcome),
        [this.unhandledAnswer],
        null
      );
      this._saveNewAnswerGroup(newAnswerGroup);
      this.trainingDataService.associateWithAnswerGroup(
        this.responsesService.getAnswerGroupCount() - 1,
        this.unhandledAnswer
      );
    } else {
      this.generateContentIdService.revertUnusedContentIdIndex();
      if (index === answerGroupCount) {
        this.trainingDataService.associateWithDefaultResponse(
          this.unhandledAnswer
        );
      } else {
        this.trainingDataService.associateWithAnswerGroup(
          index,
          this.unhandledAnswer
        );
      }
    }

    this.finishTrainingCallback.emit();
    this.ngbActiveModal.close();
  }

  init(): void {
    let currentStateName = this.getValidActiveStateName();
    let state = this.explorationStatesService.getState(currentStateName);

    // Retrieve the interaction ID.
    let interactionId = this.stateInteractionIdService.savedMemento;
    if (interactionId === null) {
      throw new Error('Expected interaction ID to be non-null.');
    }
    let rulesServiceName =
      this.angularNameService.getNameOfInteractionRulesService(interactionId);
    if (!isInteractionRulesServiceName(rulesServiceName)) {
      throw new Error(
        `Unrecognized interaction rules service: ${rulesServiceName}`
      );
    }

    // Inject RulesService dynamically.
    let rulesService = this.injector.get(
      RULES_SERVICE_MAPPING[rulesServiceName]
    ) as InteractionRulesService;

    let classificationResult =
      this.answerClassificationService.getMatchingClassificationResult(
        currentStateName,
        state.interaction,
        this.unhandledAnswer,
        rulesService
      );

    // This.trainingDataAnswer, this.trainingDataFeedback
    // this.trainingDataOutcomeDest are intended to be local
    // to this modal and should not be used to populate any
    // information in the active exploration (including the
    // feedback). The feedback here refers to a representation
    // of the outcome of an answer group, rather than the
    // specific feedback of the outcome (for instance, it
    // includes the destination state within the feedback).
    this.trainingDataAnswer = this.unhandledAnswer;
    this.classification.answerGroupIndex =
      classificationResult.answerGroupIndex;
    this.classification.newOutcome = classificationResult.outcome;
  }
}
