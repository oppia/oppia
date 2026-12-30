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
 * @fileoverview Focused unit tests for doesDestinationUrlMatch in
 * playwright-utils.ts.
 */

import {expect, test} from '@playwright/test';
import {doesDestinationUrlMatch} from '../../utilities/common/playwright-utils';

test.describe('doesDestinationUrlMatch', () => {
  test('matches exact URLs', () => {
    expect(
      doesDestinationUrlMatch(
        'http://localhost:8181/explore/exp123?v=4#section',
        'http://localhost:8181/explore/exp123?v=4#section'
      )
    ).toBe(true);
  });

  test('matches valid /explore/{expId} to /lesson/{expId} redirect with query and hash', () => {
    expect(
      doesDestinationUrlMatch(
        'http://localhost:8181/lesson/exp123?v=4&mode=play#top',
        'http://localhost:8181/explore/exp123?mode=play&v=4#top'
      )
    ).toBe(true);
  });

  test('rejects invalid URLs', () => {
    expect(
      doesDestinationUrlMatch(
        'not-a-valid-url',
        'http://localhost:8181/explore/1'
      )
    ).toBe(false);
    expect(
      doesDestinationUrlMatch(
        'http://localhost:8181/explore/1',
        'not-a-valid-url'
      )
    ).toBe(false);
  });

  test('rejects mismatched origins and hashes', () => {
    expect(
      doesDestinationUrlMatch(
        'https://example.com/explore/exp123',
        'http://localhost:8181/explore/exp123'
      )
    ).toBe(false);
    expect(
      doesDestinationUrlMatch(
        'http://localhost:8181/explore/exp123#other',
        'http://localhost:8181/explore/exp123#section'
      )
    ).toBe(false);
  });

  test('rejects empty or mismatched exploration IDs and non-matching paths', () => {
    expect(
      doesDestinationUrlMatch(
        'http://localhost:8181/lesson/exp123',
        'http://localhost:8181/explore/'
      )
    ).toBe(false);
    expect(
      doesDestinationUrlMatch(
        'http://localhost:8181/lesson/exp999',
        'http://localhost:8181/explore/exp123'
      )
    ).toBe(false);
    expect(
      doesDestinationUrlMatch(
        'http://localhost:8181/explore/exp999',
        'http://localhost:8181/explore/exp123'
      )
    ).toBe(false);
    expect(
      doesDestinationUrlMatch(
        'http://localhost:8181/collection/col2',
        'http://localhost:8181/collection/col1'
      )
    ).toBe(false);
  });

  test('rejects missing, extra, or different query parameter keys', () => {
    expect(
      doesDestinationUrlMatch(
        'http://localhost:8181/explore/exp123?v=4&extra=1',
        'http://localhost:8181/explore/exp123?v=4'
      )
    ).toBe(false);
    expect(
      doesDestinationUrlMatch(
        'http://localhost:8181/explore/exp123?v=4',
        'http://localhost:8181/explore/exp123?v=4&extra=1'
      )
    ).toBe(false);
    expect(
      doesDestinationUrlMatch(
        'http://localhost:8181/explore/exp123?other=4',
        'http://localhost:8181/explore/exp123?v=4'
      )
    ).toBe(false);
  });

  test('rejects mismatched query parameter values and duplicate value counts', () => {
    expect(
      doesDestinationUrlMatch(
        'http://localhost:8181/explore/exp123?v=40',
        'http://localhost:8181/explore/exp123?v=4'
      )
    ).toBe(false);
    expect(
      doesDestinationUrlMatch(
        'http://localhost:8181/explore/exp123?tag=a&tag=a',
        'http://localhost:8181/explore/exp123?tag=a'
      )
    ).toBe(false);
    expect(
      doesDestinationUrlMatch(
        'http://localhost:8181/explore/exp123?tag=a&tag=c',
        'http://localhost:8181/explore/exp123?tag=a&tag=b'
      )
    ).toBe(false);
  });
});
