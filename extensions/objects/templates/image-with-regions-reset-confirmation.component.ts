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
 * @fileoverview Component for resetting image regions editor.
 */

import {Component, Optional, ChangeDetectionStrategy} from '@angular/core';
import {NgbActiveModal} from '@ng-bootstrap/ng-bootstrap';
import {MatBottomSheetRef} from '@angular/material/bottom-sheet';
import {ConfirmOrCancelModal} from 'components/common-layout-directives/common-elements/confirm-or-cancel-modal.component';

@Component({
  selector: 'oppia-image-with-regions-reset-confirmation-modal',
  templateUrl: './image-with-regions-reset-confirmation.component.html',
  styleUrls: [],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class ImageWithRegionsResetConfirmationModalComponent extends ConfirmOrCancelModal {
  constructor(
    @Optional() ngbActiveModal: NgbActiveModal,
    @Optional()
    imageWithRegionsResetBottomSheetRef?: MatBottomSheetRef<ImageWithRegionsResetConfirmationModalComponent>
  ) {
    super(ngbActiveModal, imageWithRegionsResetBottomSheetRef);
  }
}
