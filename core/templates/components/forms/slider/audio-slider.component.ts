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
 * @fileoverview Wrapper over mat-slider for audio-bar.
 */

import {Component, EventEmitter, Input, Output} from '@angular/core';

@Component({
  selector: 'oppia-audio-slider',
  template: `<div class="oppia-audio-slider-container">
    <div class="oppia-audio-slider-track">
      <div
        class="oppia-audio-slider-buffered"
        [style.width.%]="bufferedPercentage"
      ></div>
    </div>
    <mat-slider
      color="accent"
      [value]="value"
      style="width: 100%;"
      [thumbLabel]="thumbLabel"
      [max]="max"
      (pointerdown)="onSlideStart()"
      (mousedown)="onSlideStart()"
      (touchstart)="onSlideStart()"
      (input)="onSlideInput($event)"
      (change)="setDuration($event)"
      tick-interval="auto"
      [step]="1"
      aria-label="audio-slider"
    >
    </mat-slider>
  </div>`,
  styleUrls: ['./audio-slider.component.css'],
})
export class AudioSliderComponent {
  // These properties are initialized using component interactions
  // and we need to do non-null assertion. For more information, see
  // https://github.com/oppia/oppia/wiki/Guide-on-defining-types#ts-7-1
  @Input() value!: number;
  @Input() max!: number;
  @Input() buffered: number = 0;
  @Input() thumbLabel = false;
  @Output() valueChange = new EventEmitter<{value: number}>();
  @Output() slidingStateChange = new EventEmitter<boolean>();
  constructor() {}

  get bufferedPercentage(): number {
    if (!this.max || this.max <= 0) {
      return 0;
    }
    return Math.min(100, Math.max(0, (this.buffered / this.max) * 100));
  }

  onSlideStart(): void {
    this.slidingStateChange.emit(true);
  }

  onSlideInput(event: {value: number}): void {
    this.value = event.value;
  }

  setDuration(event: {value: number}): void {
    this.slidingStateChange.emit(false);
    this.valueChange.emit(event);
  }
}
