// Copyright 2025 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Component for an input/response pair in the learner view.
 */

import {Component, EventEmitter, Input, Output, ViewChild} from '@angular/core';
import {NgbPopover} from '@ng-bootstrap/ng-bootstrap';
import {AppConstants} from 'app.constants';
import {Direction} from '@angular/cdk/bidi';
import {InputResponsePair} from 'domain/state_card/state-card.model';
import {
  InteractionSpecsConstants,
  InteractionSpecsKey,
} from 'pages/interaction-specs.constants';
import {AudioPlayerService} from 'services/audio-player.service';
import {ExplorationHtmlFormatterService} from 'services/exploration-html-formatter.service';
import {NewLessonPlayerConstants} from '../../../new-lesson-player/lesson-player-page.constants';
import {PlayerPositionService} from '../../../services/player-position.service';
import {PlayerTranscriptService} from '../../../services/player-transcript.service';
import {Interaction} from 'domain/exploration/interaction.model';
import {NumberConversionService} from 'services/number-conversion.service';
import isNumber from 'lodash/isNumber';
import isString from 'lodash/isString';

import {VoiceoverPlayerService} from '../../../services/voiceover-player.service';
import {I18nLanguageCodeService} from 'services/i18n-language-code.service';
import {animate, style, transition, trigger} from '@angular/animations';

@Component({
  selector: 'oppia-new-input-response-pair',
  templateUrl: './new-input-response-pair.component.html',
  styleUrls: ['./new-input-response-pair.component.css'],
  animations: [
    trigger('fadeInOut', [
      transition(':enter', [
        style({
          opacity: 0,
          height: '0px',
          marginTop: '0px',
          marginBottom: '0px',
          overflow: 'hidden',
        }),
        animate(
          '500ms ease',
          style({
            opacity: 1,
            height: '*',
            marginTop: '*',
            marginBottom: '*',
          })
        ),
      ]),
      transition(':leave', [
        style({
          overflow: 'hidden',
        }),
        animate(
          '500ms ease',
          style({
            opacity: 0,
            height: '0px',
            marginTop: '0px',
            marginBottom: '0px',
          })
        ),
      ]),
    ]),
  ],
})
export class NewInputResponsePairComponent {
  // This property is initialized using component interactions
  // and we need to do non-null assertion. For more information, see
  // https://github.com/oppia/oppia/wiki/Guide-on-defining-types#ts-7-1
  @Input() data!: InputResponsePair;
  @Input() oppiaAvatarImageUrl!: string;
  @Input() profilePicturePngDataUrl!: string;
  @Input() profilePictureWebpDataUrl!: string;
  @Input() inputResponsePairId!: string;
  @Input() bottomSection!: boolean;
  @Input() isLastPair!: boolean;
  @Input() feedbackIsEnabled!: boolean;
  // When unset, the site direction is used for RTL checks.
  @Input() contentDir?: Direction;
  @Output() dataChange: EventEmitter<InputResponsePair> = new EventEmitter();
  @ViewChild('popover') popover!: NgbPopover;

  constructor(
    private audioPlayerService: AudioPlayerService,
    private i18nLanguageCodeService: I18nLanguageCodeService,
    private explorationHtmlFormatterService: ExplorationHtmlFormatterService,
    private playerPositionService: PlayerPositionService,
    private playerTranscriptService: PlayerTranscriptService,
    private numberConversionService: NumberConversionService,
    private voiceoverPlayerService: VoiceoverPlayerService
  ) {}

  private isLearnerInputWithAnswerDetails(
    learnerInput: InputResponsePair['learnerInput']
  ): learnerInput is {answerDetails: string} {
    return (
      typeof learnerInput === 'object' &&
      learnerInput !== null &&
      'answerDetails' in learnerInput
    );
  }

  getLearnerInputAsString(): string {
    if (this.isLearnerInputWithAnswerDetails(this.data.learnerInput)) {
      return this.data.learnerInput.answerDetails;
    }
    return this.data.learnerInput;
  }

  isVideoRteElementPresentInResponse(): boolean {
    if (this.data.oppiaResponse) {
      return this.data.oppiaResponse.includes('oppia-noninteractive-video');
    }
    return false;
  }

  isCurrentCardAtEndOfTranscript(): boolean {
    return this.playerTranscriptService.isLastCard(
      this.playerPositionService.getDisplayedCardIndex()
    );
  }

  isStringifiedNumber(value: string): boolean {
    const validRegex = /.*[^0-9.\-].*/g;
    if (validRegex.test(value)) {
      return false;
    }
    return true;
  }

  convertAnswerToLocalFormat(data: string): string {
    // We need to use the numberConversionService, only if the data is number.
    if (isString(data) ? !this.isStringifiedNumber(data) : !isNumber(data)) {
      return data;
    }

    return this.numberConversionService.convertToLocalizedNumber(data);
  }

  getAnswerHtml(): string {
    let displayedCard = this.playerTranscriptService.getCard(
      this.playerPositionService.getDisplayedCardIndex()
    );
    let interaction = displayedCard.getInteraction();
    return this.explorationHtmlFormatterService.getAnswerHtml(
      this.convertAnswerToLocalFormat(
        this.isLearnerInputWithAnswerDetails(this.data.learnerInput)
          ? this.data.learnerInput.answerDetails
          : this.data.learnerInput
      ),
      interaction.id,
      interaction.customizationArgs
    );
  }

  isLanguageRTL(): boolean {
    return this.i18nLanguageCodeService.isCurrentLanguageRTL();
  }

  isEffectiveRTL(): boolean {
    return this.contentDir ? this.contentDir === 'rtl' : this.isLanguageRTL();
  }
  // Returns a HTML string representing a short summary of the answer
  // , or null if the answer does not have to be summarized.
  getShortAnswerHtml(): string {
    let displayedCard = this.playerTranscriptService.getCard(
      this.playerPositionService.getDisplayedCardIndex()
    );
    let interaction: Interaction = displayedCard.getInteraction();
    let shortAnswerHtml = '';
    if (this.isLearnerInputWithAnswerDetails(this.data.learnerInput)) {
      shortAnswerHtml = this.data.learnerInput.answerDetails;
    } else if (
      this.data &&
      interaction.id &&
      InteractionSpecsConstants.INTERACTION_SPECS[
        interaction.id as InteractionSpecsKey
      ].needs_summary
    ) {
      shortAnswerHtml = this.explorationHtmlFormatterService.getShortAnswerHtml(
        this.convertAnswerToLocalFormat(this.data.learnerInput),
        interaction.id,
        interaction.customizationArgs
      );
    }
    return shortAnswerHtml;
  }

  getFeedbackAudioHighlightClass(): string {
    if (!this.isLastPair) {
      return '';
    }
    if (
      this.voiceoverPlayerService.getActiveComponentName() ===
        AppConstants.COMPONENT_NAME_FEEDBACK &&
      this.audioPlayerService.isPlaying()
    ) {
      return NewLessonPlayerConstants.AUDIO_HIGHLIGHT_CSS_CLASS;
    }
    return '';
  }

  togglePopover(): void {
    this.popover.toggle();
  }
}
