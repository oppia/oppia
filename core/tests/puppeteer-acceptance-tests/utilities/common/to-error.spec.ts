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
 * @fileoverview Tests for the toError helper.
 */

import puppeteer from 'puppeteer';
import {toError} from './puppeteer-utils';

describe('toError', () => {
  it('should preserve the identity and stack of an existing Error', () => {
    const originalError = new Error('Original failure');
    const originalStack = originalError.stack;

    const result = toError(originalError);

    expect(result).toBe(originalError);
    expect(result.stack).toBe(originalStack);
    expect(result.message).toBe('Original failure');
  });

  it('should preserve the identity, subtype, and stack of a TimeoutError', () => {
    const timeoutError = new puppeteer.errors.TimeoutError('Timed out');
    const originalStack = timeoutError.stack;

    const result = toError(timeoutError);

    expect(result).toBe(timeoutError);
    expect(result).toBeInstanceOf(puppeteer.errors.TimeoutError);
    expect(result.stack).toBe(originalStack);
    expect(result.message).toBe('Timed out');
  });

  it('should wrap a string into an Error with the same message', () => {
    const result = toError('String failure');

    expect(result).toBeInstanceOf(Error);
    expect(result.message).toBe('String failure');
  });

  it('should wrap null into an Error with the stringified message', () => {
    const result = toError(null);

    expect(result).toBeInstanceOf(Error);
    expect(result.message).toBe('null');
  });

  it('should wrap undefined into an Error with the stringified message', () => {
    const result = toError(undefined);

    expect(result).toBeInstanceOf(Error);
    expect(result.message).toBe('undefined');
  });
});
