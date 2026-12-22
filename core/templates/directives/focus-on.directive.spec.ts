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
 * @fileoverview Unit tests for Focus on directive.
 */

import {Component, EventEmitter} from '@angular/core';
import {
  ComponentFixture,
  fakeAsync,
  TestBed,
  tick,
  waitForAsync,
} from '@angular/core/testing';
import {By} from '@angular/platform-browser';
import {FocusManagerService} from 'services/stateful/focus-manager.service';
import {FocusOnDirective} from './focus-on.directive';

@Component({
  selector: 'mock-comp-a',
  template: '<div [oppiaFocusOn]="label" class="focus-label"></div>',
})
class MockCompA {
  label!: 'label';
}

describe('Focus on component', () => {
  let fixture: ComponentFixture<MockCompA>;
  let directiveInstance: FocusOnDirective;
  let mockEventEmitter = new EventEmitter();
  let focusManagerService: FocusManagerService;
  let focusSpy: jasmine.Spy;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [MockCompA, FocusOnDirective],
    }).compileComponents();
    focusManagerService = TestBed.inject(FocusManagerService);
    focusSpy = spyOnProperty(focusManagerService, 'onFocus').and.returnValue(
      mockEventEmitter
    );

    fixture = TestBed.createComponent(MockCompA);
    fixture.detectChanges();

    const directiveEl = fixture.debugElement.query(
      By.directive(FocusOnDirective)
    );
    expect(directiveEl).not.toBeNull();
    directiveInstance = directiveEl.injector.get(FocusOnDirective);
  }));

  afterEach(() => {
    directiveInstance.ngOnDestroy();
  });

  it('should successfully compile the given component', fakeAsync(() => {
    let el = (fixture.debugElement.nativeElement.getElementsByClassName(
      'focus-label'
    )[0].innerHtml = '<div class="focus-label"></div>');

    directiveInstance.focusOn = 'label';
    mockEventEmitter.emit('labelForClearingFocus');
    tick();

    expect(el).toEqual('<div class="focus-label"></div>');
  }));

  it('should focus on the given label', fakeAsync(() => {
    directiveInstance.focusOn = 'label';

    mockEventEmitter.emit('label');
    tick();

    expect(focusSpy).toHaveBeenCalled();
  }));

  it('should focus the element when its label is broadcast', fakeAsync(() => {
    const element: HTMLElement =
      fixture.debugElement.nativeElement.getElementsByClassName(
        'focus-label'
      )[0];
    const elementFocusSpy = spyOn(element, 'focus');
    directiveInstance.focusOn = 'label';

    mockEventEmitter.emit('label');
    tick();

    expect(elementFocusSpy).toHaveBeenCalled();
  }));

  it('should not focus an unlabelled element when an empty label is broadcast', fakeAsync(() => {
    const element: HTMLElement =
      fixture.debugElement.nativeElement.getElementsByClassName(
        'focus-label'
      )[0];
    const elementFocusSpy = spyOn(element, 'focus');
    directiveInstance.focusOn = '';

    mockEventEmitter.emit('');
    tick();

    expect(elementFocusSpy).not.toHaveBeenCalled();
  }));
});

@Component({
  selector: 'oppia-mock-focus-integration',
  template: `
    <input
      type="text"
      class="placeholder-input"
      [oppiaFocusOn]="undefinedLabel"
    />
    <input
      type="checkbox"
      class="catch-misspellings"
      [oppiaFocusOn]="undefinedLabel"
    />
    <input type="text" class="labeled-input" [oppiaFocusOn]="validLabel" />
  `,
})
class MockFocusIntegrationComponent {
  undefinedLabel!: string;
  validLabel = 'validFocusTarget';
}

describe('Focus on directive integration', () => {
  let fixture: ComponentFixture<MockFocusIntegrationComponent>;
  let focusManagerService: FocusManagerService;
  let placeholderInput: HTMLInputElement;
  let checkboxInput: HTMLInputElement;
  let labeledInput: HTMLInputElement;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [MockFocusIntegrationComponent, FocusOnDirective],
    }).compileComponents();

    focusManagerService = TestBed.inject(FocusManagerService);

    fixture = TestBed.createComponent(MockFocusIntegrationComponent);
    fixture.detectChanges();

    placeholderInput =
      fixture.nativeElement.querySelector('.placeholder-input');
    checkboxInput = fixture.nativeElement.querySelector('.catch-misspellings');
    labeledInput = fixture.nativeElement.querySelector('.labeled-input');
  }));

  afterEach(() => {
    fixture.destroy();
  });

  it('should retain focus on a partially completed input after an undefined focus request', fakeAsync(() => {
    placeholderInput.focus();
    placeholderInput.value = 'He';

    expect(document.activeElement).toBe(placeholderInput);

    focusManagerService.setFocus(fixture.componentInstance.undefinedLabel);
    tick();

    expect(document.activeElement).toBe(placeholderInput);
    expect(document.activeElement).not.toBe(checkboxInput);
    expect(placeholderInput.value).toBe('He');
  }));

  it('should retain input focus after a delayed undefined focus request', fakeAsync(() => {
    placeholderInput.focus();
    placeholderInput.value = 'He';

    expect(document.activeElement).toBe(placeholderInput);

    setTimeout(() => {
      focusManagerService.setFocusWithoutScroll(
        fixture.componentInstance.undefinedLabel
      );
    }, 50);

    tick(100);

    expect(document.activeElement).toBe(placeholderInput);
    expect(document.activeElement).not.toBe(checkboxInput);
  }));

  it('should move focus to an explicitly labeled input', fakeAsync(() => {
    placeholderInput.focus();

    focusManagerService.setFocus(fixture.componentInstance.validLabel);
    tick();

    expect(document.activeElement).toBe(labeledInput);
  }));

  it('should clear focus when explicitly requested', fakeAsync(() => {
    placeholderInput.focus();

    expect(document.activeElement).toBe(placeholderInput);

    focusManagerService.clearFocus();
    tick();

    expect(document.activeElement).not.toBe(placeholderInput);
  }));
});
