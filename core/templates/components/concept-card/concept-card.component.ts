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
 * @fileoverview Component for the concept cards viewer.
 */

import {
  Component,
  EventEmitter,
  Input,
  OnInit,
  Output,
  ChangeDetectionStrategy,
} from '@angular/core';
import {ConceptCardBackendApiService} from 'domain/skill/concept-card-backend-api.service';
import {ConceptCard} from 'domain/skill/concept-card.model';
import {I18nLanguageCodeService} from 'services/i18n-language-code.service';
import {ContentTranslationLanguageService} from 'pages/exploration-player-page/services/content-translation-language.service';

@Component({
  selector: 'oppia-concept-card',
  templateUrl: './concept-card.component.html',
  styleUrls: ['./concept-card.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class ConceptCardComponent implements OnInit {
  // These properties are initialized using Angular lifecycle hooks
  // and we need to do non-null assertion. For more information, see
  // https://github.com/oppia/oppia/wiki/Guide-on-defining-types#ts-7-1
  @Input() skillIds!: string[];
  @Input() index!: number;
  // The skill description is translated by the backend, so it is emitted for
  // any surrounding UI (such as a modal heading) that displays it.
  @Output() skillDescriptionLoaded: EventEmitter<string> =
    new EventEmitter<string>();
  currentConceptCard!: ConceptCard;
  loadingMessage!: string;
  skillDeletedMessage!: string;
  conceptsCards: ConceptCard[] = [];
  explanationIsShown: boolean = false;

  constructor(
    private conceptCardBackendApiService: ConceptCardBackendApiService,
    private i18nLanguageCodeService: I18nLanguageCodeService,
    private contentTranslationLanguageService: ContentTranslationLanguageService
  ) {}

  ngOnInit(): void {
    this.loadingMessage = 'Loading';
    let languageCode =
      this.i18nLanguageCodeService.getCurrentI18nLanguageCode();
    if (
      this.contentTranslationLanguageService.getCurrentContentLanguageCode()
    ) {
      languageCode =
        this.contentTranslationLanguageService.getCurrentContentLanguageCode();
    }
    this.conceptCardBackendApiService
      .loadConceptCardsAsync(this.skillIds, languageCode)
      .then(
        conceptCardObjects => {
          conceptCardObjects.forEach(conceptCardObject => {
            this.conceptsCards.push(conceptCardObject);
          });
          this.loadingMessage = '';
          this.currentConceptCard = this.conceptsCards[this.index];
          this.skillDescriptionLoaded.emit(
            this.currentConceptCard.getSkillDescription()
          );
        },
        errorResponse => {
          this.loadingMessage = '';
          this.skillDeletedMessage =
            'Oops, it looks like this skill has' + ' been deleted.';
        }
      );
  }
}
