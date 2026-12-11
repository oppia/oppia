// Copyright 2019 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Tests for Directive for applying validation.
 */

import {Component, ChangeDetectionStrategy} from '@angular/core';
import {By} from '@angular/platform-browser';
import {ComponentFixture, TestBed, waitForAsync} from '@angular/core/testing';
import {UntypedFormControl} from '@angular/forms';
import {ApplyValidationDirective} from './apply-validation.directive';
import {NumberConversionService} from 'services/number-conversion.service';
import {I18nLanguageCodeService} from 'services/i18n-language-code.service';

@Component({
  selector: 'mock-comp-a',
  template: '<div applyValidation></div>',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
class MockCompA {}

describe('Apply validation directive', () => {
  let fixture: ComponentFixture<MockCompA>;
  let directiveInstance: ApplyValidationDirective;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [MockCompA, ApplyValidationDirective],
      providers: [NumberConversionService, I18nLanguageCodeService],
    }).compileComponents();
    fixture = TestBed.createComponent(MockCompA);
    fixture.detectChanges();

    const directiveEl = fixture.debugElement.query(
      By.directive(ApplyValidationDirective)
    );
    expect(directiveEl).not.toBeNull();
    directiveInstance = directiveEl.injector.get(ApplyValidationDirective);
  }));

  it('should return null on validating with empty validators', () => {
    directiveInstance.validators = [];

    expect(directiveInstance.validate(new UntypedFormControl(1))).toBeNull();
  });

  it('should validate value', () => {
    directiveInstance.validators = [
      {
        id: 'isAtLeast',
        minValue: -2.5,
      },
    ];

    expect(directiveInstance.validate(new UntypedFormControl(2))).toBeNull();

    expect(directiveInstance.validate(new UntypedFormControl(null))).toEqual({
      isAtLeast: {
        minValue: -2.5,
        actual: null,
      },
    });
  });

  it('should combine errors from schema validators and skip unrecognized validators', () => {
    directiveInstance.validators = [
      {id: 'has_length_at_least', min_value: 2},
      {id: 'is_nonempty'},
      {id: 'is_regex_matched', regex_pattern: '^a+$'},
      {id: 'unrecognized'},
    ];

    const errors = directiveInstance.validate(new UntypedFormControl(''));
    expect(Object.keys(errors ?? {}).sort()).toEqual([
      'hasLengthAtLeast',
      'isNonempty',
      'isRegexMatched',
    ]);
  });

  it('should validate length limits, numeric values and URL fragments', () => {
    const cases = [
      {spec: {id: 'has_length_at_most', max_value: 2}, value: 'ab'},
      {spec: {id: 'is_at_most', maxValue: 2}, value: 2},
      {spec: {id: 'is_float'}, value: 1.5},
      {spec: {id: 'is_integer'}, value: 1},
      {spec: {id: 'is_url_fragment', char_limit: 10}, value: 'test-url'},
    ];

    for (const {spec, value} of cases) {
      directiveInstance.validators = [spec];
      expect(directiveInstance.validate(new UntypedFormControl(value)))
        .withContext(spec.id)
        .toBeNull();
    }
  });
});
