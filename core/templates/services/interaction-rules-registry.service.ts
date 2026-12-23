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
 * @fileoverview Service for getting the rules services of interactions.
 */

import {Injectable} from '@angular/core';

import {
  AlgebraicExpressionInputRulesService,
  // eslint-disable-next-line max-len
} from 'interactions/AlgebraicExpressionInput/directives/algebraic-expression-input-rules.service';
import {CodeReplRulesService} from 'interactions/CodeRepl/directives/code-repl-rules.service';
import {ContinueRulesService} from 'interactions/Continue/directives/continue-rules.service';
import {
  DragAndDropSortInputRulesService,
  // eslint-disable-next-line max-len
} from 'interactions/DragAndDropSortInput/directives/drag-and-drop-sort-input-rules.service';
import {EndExplorationRulesService} from 'interactions/EndExploration/directives/end-exploration-rules.service';
import {FractionInputRulesService} from 'interactions/FractionInput/directives/fraction-input-rules.service';
import {GraphInputRulesService} from 'interactions/GraphInput/directives/graph-input-rules.service';
import {ImageClickInputRulesService} from 'interactions/ImageClickInput/directives/image-click-input-rules.service';
import {InteractiveMapRulesService} from 'interactions/InteractiveMap/directives/interactive-map-rules.service';
import {
  ItemSelectionInputRulesService,
  // eslint-disable-next-line max-len
} from 'interactions/ItemSelectionInput/directives/item-selection-input-rules.service';
import {
  MathEquationInputRulesService,
  // eslint-disable-next-line max-len
} from 'interactions/MathEquationInput/directives/math-equation-input-rules.service';
import {
  MultipleChoiceInputRulesService,
  // eslint-disable-next-line max-len
} from 'interactions/MultipleChoiceInput/directives/multiple-choice-input-rules.service';
import {MusicNotesInputRulesService} from 'interactions/MusicNotesInput/directives/music-notes-input-rules.service';
import {NumberWithUnitsRulesService} from 'interactions/NumberWithUnits/directives/number-with-units-rules.service';
import {
  NumericExpressionInputRulesService,
  // eslint-disable-next-line max-len
} from 'interactions/NumericExpressionInput/directives/numeric-expression-input-rules.service';
import {NumericInputRulesService} from 'interactions/NumericInput/directives/numeric-input-rules.service';
import {PencilCodeEditorRulesService} from 'interactions/PencilCodeEditor/directives/pencil-code-editor-rules.service';
import {
  RatioExpressionInputRulesService,
  // eslint-disable-next-line max-len
} from 'interactions/RatioExpressionInput/directives/ratio-expression-input-rules.service';
import {SetInputRulesService} from 'interactions/SetInput/directives/set-input-rules.service';
import {TextInputRulesService} from 'interactions/TextInput/directives/text-input-rules.service';
import {InteractionSpecsKey} from 'pages/interaction-specs.constants';

export interface InteractionRulesServiceRegistry {
  AlgebraicExpressionInput: AlgebraicExpressionInputRulesService;
  CodeRepl: CodeReplRulesService;
  Continue: ContinueRulesService;
  DragAndDropSortInput: DragAndDropSortInputRulesService;
  EndExploration: EndExplorationRulesService;
  FractionInput: FractionInputRulesService;
  GraphInput: GraphInputRulesService;
  ImageClickInput: ImageClickInputRulesService;
  InteractiveMap: InteractiveMapRulesService;
  ItemSelectionInput: ItemSelectionInputRulesService;
  MathEquationInput: MathEquationInputRulesService;
  MultipleChoiceInput: MultipleChoiceInputRulesService;
  MusicNotesInput: MusicNotesInputRulesService;
  NumberWithUnits: NumberWithUnitsRulesService;
  NumericExpressionInput: NumericExpressionInputRulesService;
  NumericInput: NumericInputRulesService;
  PencilCodeEditor: PencilCodeEditorRulesService;
  RatioExpressionInput: RatioExpressionInputRulesService;
  SetInput: SetInputRulesService;
  TextInput: TextInputRulesService;
}

export type InteractionRulesServiceName =
  keyof InteractionRulesServiceRegistry & InteractionSpecsKey;

export type InteractionRulesService =
  InteractionRulesServiceRegistry[InteractionRulesServiceName];

export type InteractionRuleName<I extends InteractionRulesServiceName> =
  Extract<keyof InteractionRulesServiceRegistry[I], string>;

export type InteractionRuleMethod<
  I extends InteractionRulesServiceName,
  R extends InteractionRuleName<I>,
> = Extract<
  InteractionRulesServiceRegistry[I][R],
  (...args: never[]) => boolean
>;

export type InteractionRuleAnswer<
  I extends InteractionRulesServiceName,
  R extends InteractionRuleName<I>,
> = Parameters<InteractionRuleMethod<I, R>>[0];

export type InteractionRuleInputs<
  I extends InteractionRulesServiceName,
  R extends InteractionRuleName<I>,
> = Parameters<InteractionRuleMethod<I, R>>[1];

export const isInteractionRulesServiceRegistryKey = (
  interactionId: string
): interactionId is InteractionRulesServiceName => {
  return Object.prototype.hasOwnProperty.call(
    INTERACTION_SERVICE_NAMES,
    interactionId
  );
};

const INTERACTION_SERVICE_NAMES: Record<InteractionSpecsKey, true> = {
  AlgebraicExpressionInput: true,
  CodeRepl: true,
  Continue: true,
  DragAndDropSortInput: true,
  EndExploration: true,
  FractionInput: true,
  GraphInput: true,
  ImageClickInput: true,
  InteractiveMap: true,
  ItemSelectionInput: true,
  MathEquationInput: true,
  MultipleChoiceInput: true,
  MusicNotesInput: true,
  NumberWithUnits: true,
  NumericExpressionInput: true,
  NumericInput: true,
  PencilCodeEditor: true,
  RatioExpressionInput: true,
  SetInput: true,
  TextInput: true,
};

@Injectable({providedIn: 'root'})
export class InteractionRulesRegistryService {
  private rulesServiceRegistry: InteractionRulesServiceRegistry;

  constructor(
    private algebraicExpressionInputRulesService: AlgebraicExpressionInputRulesService,
    private codeReplRulesService: CodeReplRulesService,
    private continueRulesService: ContinueRulesService,
    private dragAndDropSortInputRulesService: DragAndDropSortInputRulesService,
    private endExplorationRulesService: EndExplorationRulesService,
    private fractionInputRulesService: FractionInputRulesService,
    private graphInputRulesService: GraphInputRulesService,
    private imageClickInputRulesService: ImageClickInputRulesService,
    private interactiveMapRulesService: InteractiveMapRulesService,
    private itemSelectionInputRulesService: ItemSelectionInputRulesService,
    private mathEquationInputRulesService: MathEquationInputRulesService,
    private multipleChoiceInputRulesService: MultipleChoiceInputRulesService,
    private musicNotesInputRulesService: MusicNotesInputRulesService,
    private numberWithUnitsRulesService: NumberWithUnitsRulesService,
    private numericExpressionInputRulesService: NumericExpressionInputRulesService,
    private numericInputRulesService: NumericInputRulesService,
    private pencilCodeEditorRulesService: PencilCodeEditorRulesService,
    private ratioExpressionInputRulesService: RatioExpressionInputRulesService,
    private setInputRulesService: SetInputRulesService,
    private textInputRulesService: TextInputRulesService
  ) {
    this.rulesServiceRegistry = {
      AlgebraicExpressionInput: this.algebraicExpressionInputRulesService,
      CodeRepl: this.codeReplRulesService,
      Continue: this.continueRulesService,
      DragAndDropSortInput: this.dragAndDropSortInputRulesService,
      EndExploration: this.endExplorationRulesService,
      FractionInput: this.fractionInputRulesService,
      GraphInput: this.graphInputRulesService,
      ImageClickInput: this.imageClickInputRulesService,
      InteractiveMap: this.interactiveMapRulesService,
      ItemSelectionInput: this.itemSelectionInputRulesService,
      MathEquationInput: this.mathEquationInputRulesService,
      MultipleChoiceInput: this.multipleChoiceInputRulesService,
      MusicNotesInput: this.musicNotesInputRulesService,
      NumberWithUnits: this.numberWithUnitsRulesService,
      NumericExpressionInput: this.numericExpressionInputRulesService,
      NumericInput: this.numericInputRulesService,
      PencilCodeEditor: this.pencilCodeEditorRulesService,
      RatioExpressionInput: this.ratioExpressionInputRulesService,
      SetInput: this.setInputRulesService,
      TextInput: this.textInputRulesService,
    };
  }

  getRulesServiceByInteractionId<I extends InteractionRulesServiceName>(
    interactionId: I
  ): InteractionRulesServiceRegistry[I];
  getRulesServiceByInteractionId(
    interactionId: string
  ): InteractionRulesService;
  getRulesServiceByInteractionId(
    interactionId: string
  ): InteractionRulesService {
    if (!interactionId) {
      throw new Error('Interaction ID must not be empty');
    }
    if (!isInteractionRulesServiceRegistryKey(interactionId)) {
      throw new Error('Unknown interaction ID: ' + interactionId);
    }
    return this.rulesServiceRegistry[interactionId];
  }
}
