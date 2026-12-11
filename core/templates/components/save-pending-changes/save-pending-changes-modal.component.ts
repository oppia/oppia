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
 * @fileoverview Component for the save pending changes modal.
 */

import {
  Component,
  Input,
  Optional,
  Inject,
  ChangeDetectionStrategy,
} from '@angular/core';
import {NgbActiveModal} from '@ng-bootstrap/ng-bootstrap';
import {
  MatBottomSheetRef,
  MAT_BOTTOM_SHEET_DATA,
} from '@angular/material/bottom-sheet';
import {ConfirmOrCancelModal} from 'components/common-layout-directives/common-elements/confirm-or-cancel-modal.component';

interface SavePendingChangesModalData {
  body: string;
}

@Component({
  selector: 'oppia-save-pending-changes-modal',
  templateUrl: './save-pending-changes-modal.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class SavePendingChangesModalComponent extends ConfirmOrCancelModal {
  // These properties are initialized using Angular lifecycle hooks
  // and we need to do non-null assertion. For more information, see
  // https://github.com/oppia/oppia/wiki/Guide-on-defining-types#ts-7-1
  @Input() body!: string;

  constructor(
    @Optional() private ngbActiveModal: NgbActiveModal,
    @Optional()
    savePendingChangesBottomSheetRef?: MatBottomSheetRef<SavePendingChangesModalComponent>,
    @Optional()
    @Inject(MAT_BOTTOM_SHEET_DATA)
    data?: SavePendingChangesModalData
  ) {
    super(ngbActiveModal, savePendingChangesBottomSheetRef);
    if (data) {
      this.body = data.body;
    }
  }
}
