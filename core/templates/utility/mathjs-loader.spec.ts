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
 * @fileoverview Unit tests for the mathjs loader.
 */

import {getMathjs} from './mathjs-loader';

describe('Mathjs loader', () => {
  it('should provide the mathjs functions for working with units', () => {
    // The createUnit() function is not called here, because the units it creates
    // would stay registered for the other tests.
    const {createUnit, unit} = getMathjs();

    expect(unit('6 m').equals(unit('600 cm'))).toBeTrue();
    expect(createUnit).toEqual(jasmine.any(Function));
  });

  it('should return the same functions on every call', () => {
    // Units are registered on the mathjs instance, so every caller has to get
    // the same one.
    expect(getMathjs().unit).toBe(getMathjs().unit);
    expect(getMathjs().createUnit).toBe(getMathjs().createUnit);
  });
});
