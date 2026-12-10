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
 * @fileoverview Component to get changes in human readable form.
 */

import {Component, Input, ChangeDetectionStrategy} from '@angular/core';
import {
  LostChange,
  LostChangeValue,
} from 'domain/exploration/lost-change.model';
import {HintBackendDict} from 'domain/exploration/hint-object.model';
import {SolutionBackendDict} from 'domain/exploration/solution.model';

@Component({
  selector: 'oppia-changes-in-human-readable-form',
  templateUrl: './changes-in-human-readable-form.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class ChangesInHumanReadableFormComponent {
  // This property is initialized using Angular lifecycle hooks
  // and we need to do non-null assertion. For more information, see
  // https://github.com/oppia/oppia/wiki/Guide-on-defining-types#ts-7-1
  @Input() lostChanges!: LostChange[];

  getContentHtml(value: LostChangeValue | null | undefined): string {
    return value && typeof value === 'object' && 'html' in value
      ? value.html ?? ''
      : '';
  }

  getDestination(value: LostChangeValue | null | undefined): string {
    return value && typeof value === 'object' && 'dest' in value
      ? value.dest ?? ''
      : '';
  }

  getFeedbackHtml(value: LostChangeValue | null | undefined): string {
    return value && typeof value === 'object' && 'feedback' in value
      ? value.feedback?.html ?? ''
      : '';
  }

  getHints(value: LostChangeValue | null | undefined): HintBackendDict[] {
    return Array.isArray(value)
      ? value.filter(
          (hint): hint is HintBackendDict =>
            typeof hint === 'object' && 'hint_content' in hint
        )
      : [];
  }

  getSolution(
    value: LostChangeValue | null | undefined
  ): SolutionBackendDict | null {
    return value && typeof value === 'object' && 'answer_is_exclusive' in value
      ? value
      : null;
  }
}
