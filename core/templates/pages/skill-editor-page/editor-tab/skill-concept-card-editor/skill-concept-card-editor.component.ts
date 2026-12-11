// Copyright 2018 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Component for the concept card editor.
 */

import {
  Component,
  EventEmitter,
  OnInit,
  Output,
  ChangeDetectionStrategy,
} from '@angular/core';
import {NgbModal, NgbModalRef} from '@ng-bootstrap/ng-bootstrap';
import {Subscription} from 'rxjs';
import {SubtitledHtml} from 'domain/exploration/subtitled-html.model';
import {SkillUpdateService} from 'domain/skill/skill-update.service';
import {UrlInterpolationService} from 'domain/utilities/url-interpolation.service';
import {SkillEditorStateService} from 'pages/skill-editor-page/services/skill-editor-state.service';
import {WindowDimensionsService} from 'services/contextual/window-dimensions.service';
import {GenerateContentIdService} from 'services/generate-content-id.service';
import {FormatRtePreviewPipe} from 'filters/format-rte-preview.pipe';
import {SkillPreviewModalComponent} from '../skill-preview-modal.component';
import {Skill} from 'domain/skill/skill.model';

interface BindableFieldDict {
  displayedConceptCardExplanation: string;
}

@Component({
  selector: 'oppia-skill-concept-card-editor',
  templateUrl: './skill-concept-card-editor.component.html',
  styleUrls: ['./skill-concept-card-editor.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class SkillConceptCardEditorComponent implements OnInit {
  @Output() getConceptCardChange: EventEmitter<void> = new EventEmitter();
  directiveSubscriptions: Subscription = new Subscription();
  // These properties are initialized using Angular lifecycle hooks
  // and we need to do non-null assertion. For more information, see
  // https://github.com/oppia/oppia/wiki/Guide-on-defining-types#ts-7-1
  skill!: Skill;
  bindableFieldsDict!: BindableFieldDict;
  isEditable: boolean = false;
  skillEditorCardIsShown: boolean = false;
  windowIsNarrow!: boolean;

  constructor(
    private formatRtePreviewPipe: FormatRtePreviewPipe,
    private generateContentIdService: GenerateContentIdService,
    private ngbModal: NgbModal,
    private skillEditorStateService: SkillEditorStateService,
    private skillUpdateService: SkillUpdateService,
    private urlInterpolationService: UrlInterpolationService,
    private windowDimensionsService: WindowDimensionsService
  ) {}

  getStaticImageUrl(imagePath: string): string {
    return this.urlInterpolationService.getStaticImageUrl(imagePath);
  }

  initBindableFieldsDict(): void {
    this.bindableFieldsDict = {
      displayedConceptCardExplanation: this.skill
        .getConceptCard()
        .getExplanation().html,
    };
  }

  onSaveExplanation(explanationObject: SubtitledHtml): void {
    this.skillUpdateService.setConceptCardExplanation(
      this.skill,
      explanationObject
    );
    this.bindableFieldsDict.displayedConceptCardExplanation = this.skill
      .getConceptCard()
      .getExplanation().html;
    this.getConceptCardChange.emit();
  }

  onSaveDescription(): void {
    this.getConceptCardChange.emit();
  }

  showSkillPreview(): void {
    let skillDescription = this.skillEditorStateService
      .getSkill()
      .getDescription();
    let skillExplanation =
      this.bindableFieldsDict.displayedConceptCardExplanation;
    const modalInstance: NgbModalRef = this.ngbModal.open(
      SkillPreviewModalComponent,
      {
        backdrop: true,
      }
    );
    modalInstance.componentInstance.skillDescription = skillDescription;
    modalInstance.componentInstance.skillExplanation = skillExplanation;
    modalInstance.result.then(
      () => {},
      () => {
        // Note to developers:
        // This callback is triggered when the Cancel button is clicked.
        // No further action is needed.
      }
    );
  }

  toggleSkillEditorCard(): void {
    if (this.windowDimensionsService.isWindowNarrow()) {
      this.skillEditorCardIsShown = !this.skillEditorCardIsShown;
    }
  }

  ngOnInit(): void {
    this.windowIsNarrow = this.windowDimensionsService.isWindowNarrow();
    this.directiveSubscriptions.add(
      this.windowDimensionsService.getResizeEvent().subscribe(() => {
        this.windowIsNarrow = this.windowDimensionsService.isWindowNarrow();
      })
    );

    this.isEditable = true;
    this.skill = this.skillEditorStateService.getSkill();
    this.initBindableFieldsDict();
    this.skillEditorCardIsShown = true;
    this.directiveSubscriptions.add(
      this.skillEditorStateService.onSkillChange.subscribe(() => {
        this.initBindableFieldsDict();
      })
    );
    this.directiveSubscriptions.add(
      this.windowDimensionsService.getResizeEvent().subscribe(() => {})
    );
  }

  ngOnDestroy(): void {
    this.directiveSubscriptions.unsubscribe();
  }
}
