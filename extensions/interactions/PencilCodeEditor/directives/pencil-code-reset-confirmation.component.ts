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
 * @fileoverview Component for the Pencil code reset confirmation modal.
 */

import {Component, Optional, ChangeDetectionStrategy} from '@angular/core';
import {NgbActiveModal} from '@ng-bootstrap/ng-bootstrap';
import {MatBottomSheetRef} from '@angular/material/bottom-sheet';

@Component({
  selector: 'oppia-pencil-code-reset-confirmation',
  templateUrl: './pencil-code-reset-confirmation.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class PencilCodeResetConfirmation {
  constructor(
    @Optional() private ngbActiveModal: NgbActiveModal,
    @Optional()
    private pencilCodeResetBottomSheetRef?: MatBottomSheetRef<PencilCodeResetConfirmation>
  ) {
    if (this.pencilCodeResetBottomSheetRef) {
      this.pencilCodeResetBottomSheetRef.keydownEvents().subscribe(event => {
        if (event.key === 'Escape') {
          this.pencilCodeResetBottomSheetRef?.dismiss();
        }
      });
    }
  }

  confirm(): void {
    if (this.pencilCodeResetBottomSheetRef) {
      this.pencilCodeResetBottomSheetRef.dismiss(true);
    } else {
      this.ngbActiveModal.close();
    }
  }

  cancel(): void {
    if (this.pencilCodeResetBottomSheetRef) {
      this.pencilCodeResetBottomSheetRef.dismiss(false);
    } else {
      this.ngbActiveModal.dismiss();
    }
  }
}
