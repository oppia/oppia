// Copyright 2026 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Expandable skill description for the contributor stats table.
 */

import {
  AfterViewInit,
  Component,
  ElementRef,
  Input,
  NgZone,
  OnDestroy,
  ViewChild,
} from '@angular/core';

@Component({
  selector: 'oppia-stats-skill-description',
  templateUrl: './skill-description.component.html',
  styleUrls: ['./skill-description.component.css'],
})
export class SkillDescriptionComponent implements AfterViewInit, OnDestroy {
  @Input() description!: string;
  @Input() descriptionId!: string;
  @ViewChild('descriptionText') descriptionText!: ElementRef<HTMLElement>;

  expanded = false;
  hasOverflow = false;
  private resizeObserver?: ResizeObserver;

  constructor(private ngZone: NgZone) {}

  ngAfterViewInit(): void {
    const text = this.descriptionText.nativeElement;
    this.resizeObserver = new ResizeObserver(() => {
      const lineHeight = parseFloat(getComputedStyle(text).lineHeight);
      const hasOverflow = text.scrollHeight > lineHeight * 3 + 1;
      this.ngZone.run(() => {
        this.hasOverflow = hasOverflow;
        if (!hasOverflow) {
          this.expanded = false;
        }
      });
    });
    this.resizeObserver.observe(text);
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
  }

  toggleExpanded(): void {
    this.expanded = !this.expanded;
  }
}
