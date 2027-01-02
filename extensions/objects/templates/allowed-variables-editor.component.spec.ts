// Copyright 2020 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Unit tests for the custom OSK letters component.
 */

import {HttpClientTestingModule} from '@angular/common/http/testing';
import {ComponentFixture, waitForAsync, TestBed} from '@angular/core/testing';
import {AllowedVariablesEditorComponent} from './allowed-variables-editor.component';

describe('OnScreenKeyboard', function () {
  let component: AllowedVariablesEditorComponent;
  let fixture: ComponentFixture<AllowedVariablesEditorComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      declarations: [AllowedVariablesEditorComponent],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(AllowedVariablesEditorComponent);
    component = fixture.componentInstance;
    component.value = [];
    component.ngOnInit();
  });

  it('should update letters list', function () {
    expect(component.value).toEqual([]);
    expect(component.getRemainingLettersCount()).toBe(10);
    component.updateLettersList('z');
    expect(component.value).toEqual(['z']);
    expect(component.getRemainingLettersCount()).toBe(9);
    component.updateLettersList('alpha');
    expect(component.value).toEqual(['z', 'alpha']);
    expect(component.getRemainingLettersCount()).toBe(8);
    component.updateLettersList('z');
    expect(component.value).toEqual(['alpha']);
    expect(component.getRemainingLettersCount()).toBe(9);
    component.updateLettersList('alpha');
    expect(component.value).toEqual([]);
    expect(component.getRemainingLettersCount()).toBe(10);
  });

  it('should correctly identify keyboard events', function () {
    component.value = ['x'];
    component.keyDownCallBack({key: 'Backspace'} as KeyboardEvent);
    expect(component.value.length).toBe(0);
    component.keyDownCallBack({key: 'x'} as KeyboardEvent);
    let event: Event = new KeyboardEvent('keydown', {
      code: 'a',
    });
    window.dispatchEvent(event);
    fixture.detectChanges();
    event = new KeyboardEvent('keyup', {
      code: 'a',
    });
    window.dispatchEvent(event);
    fixture.detectChanges();
  });

  const getButton = (ariaLabel: string): HTMLButtonElement =>
    fixture.nativeElement.querySelector(`button[aria-label="${ariaLabel}"]`);

  const pressShiftTab = (target: HTMLElement): void => {
    ['Shift', 'Tab'].forEach(key => {
      const event = new KeyboardEvent('keydown', {
        key,
        shiftKey: true,
        bubbles: true,
        cancelable: true,
      });
      target.dispatchEvent(event);
      expect(event.defaultPrevented).toBeFalse();
    });
    fixture.detectChanges();
    ['Tab', 'Shift'].forEach(key =>
      target.dispatchEvent(new KeyboardEvent('keyup', {key, bubbles: true}))
    );
    fixture.detectChanges();
  };

  it('should keep lowercase letters and focus on Shift+Tab', () => {
    fixture.detectChanges();
    const button = getButton('lowercase q');
    button.focus();

    pressShiftTab(button);

    expect(component.lettersAreLowercase).toBeTrue();
    expect(component.value).toEqual([]);
    expect(document.activeElement).toBe(button);
  });

  it('should keep uppercase letters and focus on Shift+Tab', () => {
    component.lettersAreLowercase = false;
    fixture.detectChanges();
    const button = getButton('uppercase Q');
    button.focus();

    pressShiftTab(button);

    expect(component.lettersAreLowercase).toBeFalse();
    expect(component.value).toEqual([]);
    expect(document.activeElement).toBe(button);
  });

  it('should add an uppercase letter typed with Shift', () => {
    fixture.detectChanges();

    window.dispatchEvent(
      new KeyboardEvent('keydown', {key: 'A', shiftKey: true})
    );

    expect(component.value).toEqual(['A']);
    expect(component.lettersAreLowercase).toBeTrue();
  });

  it('should keep focus on the case toggle in both alphabets', () => {
    fixture.detectChanges();
    ['abc, Latin letters', 'αβγ, Greek letters'].forEach(alphabet => {
      getButton(alphabet).click();
      fixture.detectChanges();
      const caseToggle = getButton('Uppercase');
      caseToggle.focus();
      expect(caseToggle.getAttribute('aria-pressed')).toBe('false');

      caseToggle.click();
      fixture.detectChanges();

      expect(component.lettersAreLowercase).toBeFalse();
      expect(caseToggle.getAttribute('aria-pressed')).toBe('true');
      expect(document.activeElement).toBe(caseToggle);

      caseToggle.click();
      fixture.detectChanges();

      expect(component.lettersAreLowercase).toBeTrue();
      expect(document.activeElement).toBe(caseToggle);
    });
  });

  it('should expose the selected alphabet', () => {
    fixture.detectChanges();
    const latin = getButton('abc, Latin letters');
    const greek = getButton('αβγ, Greek letters');
    expect(latin.getAttribute('aria-pressed')).toBe('true');
    expect(greek.getAttribute('aria-pressed')).toBe('false');

    greek.click();
    fixture.detectChanges();

    expect(latin.getAttribute('aria-pressed')).toBe('false');
    expect(greek.getAttribute('aria-pressed')).toBe('true');

    latin.click();
    fixture.detectChanges();

    expect(latin.getAttribute('aria-pressed')).toBe('true');
  });

  it('should expose the name, case and pressed state of each letter', () => {
    fixture.detectChanges();
    const latinLetter = getButton('lowercase a');
    expect(latinLetter.getAttribute('aria-pressed')).toBe('false');
    latinLetter.click();
    fixture.detectChanges();
    expect(latinLetter.getAttribute('aria-pressed')).toBe('true');

    getButton('αβγ, Greek letters').click();
    fixture.detectChanges();
    expect(getButton('lowercase alpha').innerText.trim()).toBe('α');

    getButton('Uppercase').click();
    fixture.detectChanges();
    expect(getButton('uppercase gamma').innerText.trim()).toBe('Γ');
  });
});
