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

import {
  Component,
  EventEmitter,
  HostListener,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
} from '@angular/core';

@Component({
  selector: 'oppia-audio-slider',
  templateUrl: './audio-slider.component.html',
  styleUrls: ['./audio-slider.component.css'],
})
export class AudioSliderComponent implements OnChanges, OnDestroy {
  // These properties are initialized using component interactions
  // and we need to do non-null assertion. For more information, see
  // https://github.com/oppia/oppia/wiki/Guide-on-defining-types#ts-7-1
  @Input() value!: number;
  @Input() max!: number;
  @Input() buffered: number = 0;
  @Input() bufferedRanges: [number, number][] | null = null;
  @Input() dir: 'ltr' | 'rtl' = 'ltr';
  @Input() thumbLabel = false;
  @Output() valueChange = new EventEmitter<{value: number}>();
  @Output() slidingStateChange = new EventEmitter<boolean>();

  bufferedPercentage: number = 0;
  bufferedRangeStyles: {leftPercent: number; widthPercent: number}[] = [];
  private sliding = false;
  private slideEndTimeout: ReturnType<typeof setTimeout> | null = null;

  constructor() {}

  ngOnDestroy(): void {
    if (this.slideEndTimeout !== null) {
      clearTimeout(this.slideEndTimeout);
      this.slideEndTimeout = null;
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes.buffered || changes.bufferedRanges || changes.max) {
      if (!this.max || this.max <= 0) {
        this.bufferedPercentage = 0;
        this.bufferedRangeStyles = [];
      } else {
        this.bufferedPercentage = Math.min(
          100,
          Math.max(0, (this.buffered / this.max) * 100)
        );
        if (this.bufferedRanges !== null) {
          this.bufferedRangeStyles = this.bufferedRanges
            .map(([start, end]) => {
              const leftPercent = Math.min(
                100,
                Math.max(0, (start / this.max) * 100)
              );
              const rightPercent = Math.min(
                100,
                Math.max(0, (end / this.max) * 100)
              );
              return {
                leftPercent,
                widthPercent: Math.max(0, rightPercent - leftPercent),
              };
            })
            .filter(r => r.widthPercent > 0);
        } else if (this.bufferedPercentage > 0) {
          this.bufferedRangeStyles = [
            {leftPercent: 0, widthPercent: this.bufferedPercentage},
          ];
        } else {
          this.bufferedRangeStyles = [];
        }
      }
    }
  }

  onSlideStart(): void {
    if (this.slideEndTimeout !== null) {
      clearTimeout(this.slideEndTimeout);
      this.slideEndTimeout = null;
    }
    if (!this.sliding) {
      this.sliding = true;
      this.slidingStateChange.emit(true);
    }
  }

  @HostListener('window:pointerup')
  @HostListener('window:pointercancel')
  @HostListener('window:mouseup')
  @HostListener('window:touchend')
  @HostListener('window:touchcancel')
  @HostListener('window:blur')
  onSlideEnd(): void {
    // Defer ending the slide until mat-slider's (change) event runs so
    // periodic playback updates do not overwrite the dragged value first.
    if (this.sliding && this.slideEndTimeout === null) {
      this.slideEndTimeout = setTimeout(() => {
        this.slideEndTimeout = null;
        this.finishSlide();
      }, 0);
    }
  }

  private finishSlide(): void {
    if (this.slideEndTimeout !== null) {
      clearTimeout(this.slideEndTimeout);
      this.slideEndTimeout = null;
    }
    if (this.sliding) {
      this.sliding = false;
      this.slidingStateChange.emit(false);
    }
  }

  // Updates value live while dragging before (change) fires on release.
  onSlideInput(event: {value: number}): void {
    this.value = event.value;
  }

  setDuration(event: {value: number}): void {
    this.value = event.value;
    this.valueChange.emit(event);
    this.finishSlide();
  }
}
