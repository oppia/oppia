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
 * @fileoverview Tests for the expandable skill description.
 */

import {ComponentFixture, TestBed, waitForAsync} from '@angular/core/testing';
import {MockTranslatePipe} from 'tests/unit-test-utils';
import {SkillDescriptionComponent} from './skill-description.component';

describe('SkillDescriptionComponent', () => {
  let fixture: ComponentFixture<SkillDescriptionComponent>;
  let component: SkillDescriptionComponent;
  let onResize: ResizeObserverCallback;
  let observer: MockResizeObserver;
  const nativeResizeObserver = window.ResizeObserver;

  class MockResizeObserver implements ResizeObserver {
    observeSpy = jasmine.createSpy('observe');
    disconnectSpy = jasmine.createSpy('disconnect');

    constructor(callback: ResizeObserverCallback) {
      observer = this;
      onResize = callback;
    }

    observe(target: Element, options?: ResizeObserverOptions): void {
      this.observeSpy(target, options);
    }

    unobserve(_target: Element): void {}

    disconnect(): void {
      this.disconnectSpy();
    }
  }

  afterEach(() => {
    Object.defineProperty(window, 'ResizeObserver', {
      configurable: true,
      value: nativeResizeObserver,
    });
  });

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [SkillDescriptionComponent, MockTranslatePipe],
    }).compileComponents();
  }));

  beforeEach(() => {
    Object.defineProperty(window, 'ResizeObserver', {
      configurable: true,
      value: MockResizeObserver,
    });
    fixture = TestBed.createComponent(SkillDescriptionComponent);
    component = fixture.componentInstance;
    component.description = 'Compare numbers and explain place value.';
    component.descriptionId = 'description-test';
    fixture.detectChanges();
  });

  it('should only offer expansion when the description exceeds three lines', () => {
    const element: HTMLElement = fixture.nativeElement;
    const text = element.querySelector<HTMLElement>('.description-text');
    if (!text) {
      fail('Expected description text');
      return;
    }
    text.style.lineHeight = '20px';
    const height = spyOnProperty(text, 'scrollHeight', 'get').and.returnValue(
      60
    );
    onResize([], observer);
    fixture.detectChanges();
    expect(element.querySelector('button')).toBeNull();

    height.and.returnValue(100);
    onResize([], observer);
    fixture.detectChanges();
    const button = element.querySelector('button');
    expect(button).not.toBeNull();
    expect(element.querySelector('.description-collapsed')).not.toBeNull();
    expect(button?.getAttribute('aria-expanded')).toBe('false');
    expect(button?.getAttribute('aria-controls')).toBe('description-test');
    expect(button?.textContent?.trim()).toBe(
      'I18N_CONTRIBUTOR_DASHBOARD_STATS_SHOW_MORE'
    );

    button?.click();
    fixture.detectChanges();
    expect(element.querySelector('.description-collapsed')).toBeNull();
    expect(button?.getAttribute('aria-expanded')).toBe('true');
    expect(button?.textContent?.trim()).toBe(
      'I18N_CONTRIBUTOR_DASHBOARD_STATS_SHOW_LESS'
    );

    button?.click();
    fixture.detectChanges();
    expect(element.querySelector('.description-collapsed')).not.toBeNull();
    button?.click();
    height.and.returnValue(40);
    onResize([], observer);
    fixture.detectChanges();
    expect(component.expanded).toBe(false);
    expect(element.querySelector('button')).toBeNull();
  });

  it('should stop observing the description when destroyed', () => {
    expect(observer.observeSpy).toHaveBeenCalled();
    fixture.destroy();
    expect(observer.disconnectSpy).toHaveBeenCalledTimes(1);
  });
});
