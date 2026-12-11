// Copyright 2025 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Unit tests for CheckpointCelebrationFooterComponent.
 */

import {
  ComponentFixture,
  TestBed,
  fakeAsync,
  tick,
} from '@angular/core/testing';
import {Component, Input} from '@angular/core';

import {CheckpointCelebrationFooterComponent} from './checkpoint-celebration-footer.component';

@Component({
  selector: 'oppia-new-end-chapter-confetti',
  template: '',
  standalone: false,
})
class MockEndChapterConfettiComponent {
  @Input() topOffset = '';
  animateConfetti = jasmine.createSpy('animateConfetti');
}

describe('CheckpointCelebrationFooterComponent', () => {
  let fixture: ComponentFixture<CheckpointCelebrationFooterComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [
        CheckpointCelebrationFooterComponent,
        MockEndChapterConfettiComponent,
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CheckpointCelebrationFooterComponent);
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should animate the confetti child asynchronously after view init', fakeAsync(() => {
    fixture.detectChanges();
    const confetti = fixture.componentInstance.confettiComponent;

    expect(confetti).toBeInstanceOf(MockEndChapterConfettiComponent);
    expect(confetti.animateConfetti).not.toHaveBeenCalled();

    tick(0);
    expect(confetti.animateConfetti).toHaveBeenCalledTimes(1);
  }));
});
