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
 * @fileoverview Component for view learner group invitation modal.
 */

import {Component, ChangeDetectionStrategy} from '@angular/core';
import {NgbActiveModal} from '@ng-bootstrap/ng-bootstrap';
import {ConfirmOrCancelModal} from 'components/common-layout-directives/common-elements/confirm-or-cancel-modal.component';
import {ShortLearnerGroupSummary} from 'domain/learner_group/short-learner-group-summary.model';

@Component({
  selector: 'oppia-view-learner-group-invitation-modal',
  templateUrl: './view-learner-group-invitation-modal.component.html',
  styleUrls: ['./view-learner-group-invitation-modal.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class ViewLearnerGroupInvitationModalComponent extends ConfirmOrCancelModal {
  learnerGroup!: ShortLearnerGroupSummary;
  progressSharingPermission: boolean = true;

  constructor(private ngbActiveModal: NgbActiveModal) {
    super(ngbActiveModal);
  }

  toggleProgressSharingPermission(): void {
    this.progressSharingPermission = !this.progressSharingPermission;
  }

  confirm(): void {
    this.ngbActiveModal.close({
      progressSharingPermission: this.progressSharingPermission,
    });
  }
}
