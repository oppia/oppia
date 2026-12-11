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
 * @fileoverview Component for add outcome modal.
 */

import {Component, Input, OnInit, ChangeDetectionStrategy} from '@angular/core';
import {NgbActiveModal} from '@ng-bootstrap/ng-bootstrap';
import cloneDeep from 'lodash/cloneDeep';
import {ConfirmOrCancelModal} from 'components/common-layout-directives/common-elements/confirm-or-cancel-modal.component';
import {Outcome} from 'domain/exploration/outcome.model';

@Component({
  selector: 'oppia-add-outcome-modal',
  templateUrl: './add-outcome-modal.component.html',
  styleUrls: ['./add-outcome-modal.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class AddOutcomeModalComponent
  extends ConfirmOrCancelModal
  implements OnInit
{
  @Input() outcome!: Outcome;

  constructor(private ngbActiveModal: NgbActiveModal) {
    super(ngbActiveModal);
  }

  ngOnInit(): void {}

  isFeedbackLengthExceeded(): boolean {
    // TODO(#13764): Edit this check after appropriate limits are found.
    return this.outcome.feedback._html.length > 10000;
  }

  save(): void {
    // Close the modal and save it afterwards.
    this.ngbActiveModal.close({
      outcome: cloneDeep(this.outcome),
    });
  }
}
