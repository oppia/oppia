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
 * @fileoverview Directive for applying validation.
 */

import {Directive, Input} from '@angular/core';
import {
  NG_VALIDATORS,
  Validator,
  ValidatorFn,
  AbstractControl,
  ValidationErrors,
} from '@angular/forms';
import {NumberConversionService} from 'services/number-conversion.service';
import {UnderscoresToCamelCasePipe} from 'filters/string-utility-filters/underscores-to-camel-case.pipe';
import {SchemaValidators} from '../validators/schema-validators';

interface SchemaValidatorSpec {
  id: string;
  min_value?: number;
  minValue?: number;
  max_value?: number;
  maxValue?: number;
  regex_pattern?: string;
  regexPattern?: string;
  char_limit?: number;
  charLimit?: number;
}

@Directive({
  selector: '[applyValidation]',
  providers: [
    {
      provide: NG_VALIDATORS,
      useExisting: ApplyValidationDirective,
      multi: true,
    },
  ],
  standalone: false,
})
export class ApplyValidationDirective implements Validator {
  @Input() validators!: SchemaValidatorSpec[];
  underscoresToCamelCasePipe = new UnderscoresToCamelCasePipe();
  constructor(private numberConversionService: NumberConversionService) {}
  validate(control: AbstractControl): ValidationErrors | null {
    if (!this.validators || this.validators.length === 0) {
      return null;
    }
    let errorsPresent = false;
    let allValidationErrors: ValidationErrors = {};
    for (const validatorSpec of this.validators) {
      const error = this.createValidator(validatorSpec)?.(control);
      if (error) {
        errorsPresent = true;
        allValidationErrors = {...allValidationErrors, ...error};
      }
    }
    if (!errorsPresent) {
      return null;
    }
    return allValidationErrors;
  }

  private createValidator(spec: SchemaValidatorSpec): ValidatorFn | undefined {
    const minValue = spec.min_value ?? spec.minValue ?? NaN;
    const maxValue = spec.max_value ?? spec.maxValue ?? NaN;
    switch (this.underscoresToCamelCasePipe.transform(spec.id)) {
      case 'hasLengthAtLeast':
        return SchemaValidators.hasLengthAtLeast({minValue});
      case 'hasLengthAtMost':
        return SchemaValidators.hasLengthAtMost({maxValue});
      case 'isAtLeast':
        return SchemaValidators.isAtLeast(
          {minValue},
          this.numberConversionService
        );
      case 'isAtMost':
        return SchemaValidators.isAtMost(
          {maxValue},
          this.numberConversionService
        );
      case 'isFloat':
        return SchemaValidators.isFloat(null, this.numberConversionService);
      case 'isInteger':
        return SchemaValidators.isInteger();
      case 'isNonempty':
        return SchemaValidators.isNonempty();
      case 'isRegexMatched':
        return SchemaValidators.isRegexMatched({
          regexPattern: spec.regex_pattern ?? spec.regexPattern ?? '',
        });
      case 'isUrlFragment':
        return SchemaValidators.isUrlFragment({
          charLimit: spec.char_limit ?? spec.charLimit ?? NaN,
        });
      default:
        return undefined;
    }
  }
}
