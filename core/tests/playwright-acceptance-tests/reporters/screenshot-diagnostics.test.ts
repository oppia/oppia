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
 * @fileoverview Tests for screenshot comparison diagnostics.
 */

import assert from 'node:assert/strict';
import test from 'node:test';
import {mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'fs';
import {tmpdir} from 'os';
import path from 'path';

import {collectScreenshotMismatches} from './screenshot-diagnostics';

type Step = Parameters<typeof collectScreenshotMismatches>[0][number];

const createFile = (root: string, name: string): string => {
  const file = path.join(root, name);
  mkdirSync(path.dirname(file), {recursive: true});
  writeFileSync(file, '');
  return file;
};

const image = (name: string, filePath: string) => {
  return {
    name,
    path: filePath,
    contentType: 'image/png',
  };
};

const failedStep = (attachments: Step['attachments']): Step => {
  return {
    category: 'expect',
    error: {message: 'Screenshot mismatch'},
    attachments,
    steps: [],
  };
};

const withFixture = (
  callback: (root: string, output: string) => void
): void => {
  const root = mkdtempSync(path.join(tmpdir(), 'screenshot-test-'));
  const output = path.join(root, 'results');

  mkdirSync(output);

  try {
    callback(root, output);
  } finally {
    rmSync(root, {recursive: true, force: true});
  }
};

test('resolves the expected image copy in the artifact', () => {
  withFixture((root, output) => {
    const expected = createFile(root, 'baseline/probe.png');

    createFile(output, 'test/probe-expected.png');

    const actual = createFile(output, 'test/probe-actual.png');
    const diff = createFile(output, 'test/probe-diff.png');

    const result = collectScreenshotMismatches(
      [
        failedStep([
          image('probe-expected.png', expected),
          image('probe-actual.png', actual),
          image('probe-diff.png', diff),
        ]),
      ],
      output
    );

    assert.deepEqual(result, [
      {
        snapshotName: 'probe',
        images: {
          expected: 'test/probe-expected.png',
          actual: 'test/probe-actual.png',
          diff: 'test/probe-diff.png',
        },
      },
    ]);
  });
});

test('handles unavailable expected and diff images', () => {
  withFixture((root, output) => {
    const expected = createFile(root, 'baseline/probe.png');
    const actual = createFile(output, 'probe-actual.png');

    const result = collectScreenshotMismatches(
      [
        failedStep([
          image('probe-expected.png', expected),
          image('probe-actual.png', actual),
        ]),
      ],
      output
    );

    assert.deepEqual(result, [
      {
        snapshotName: 'probe',
        images: {actual: 'probe-actual.png'},
      },
    ]);
  });
});

test('keeps nested comparisons with the same name separate', () => {
  withFixture((_root, output) => {
    const first = createFile(output, 'first/probe-actual.png');
    const second = createFile(output, 'second/probe-actual.png');

    const nested: Step = {
      category: 'test.step',
      attachments: [],
      steps: [
        failedStep([image('probe-actual.png', first)]),
        failedStep([image('probe-actual.png', second)]),
      ],
    };

    const result = collectScreenshotMismatches([nested], output);

    assert.equal(result.length, 2);
    assert.equal(result[0].images.actual, 'first/probe-actual.png');
    assert.equal(result[1].images.actual, 'second/probe-actual.png');
  });
});

test('ignores unrelated attachments and successful assertions', () => {
  withFixture((_root, output) => {
    const actual = createFile(output, 'probe-actual.png');

    const successful: Step = {
      category: 'expect',
      attachments: [image('probe-actual.png', actual)],
      steps: [],
    };

    const failed = failedStep([
      {
        name: 'trace.zip',
        contentType: 'application/zip',
      },
      image('unrelated.png', actual),
    ]);

    assert.deepEqual(
      collectScreenshotMismatches([successful, failed], output),
      []
    );
  });
});

test('rejects paths outside the artifact directory', () => {
  withFixture((root, output) => {
    const actual = createFile(root, 'external/probe-actual.png');

    const result = collectScreenshotMismatches(
      [failedStep([image('probe-actual.png', actual)])],
      output
    );

    assert.deepEqual(result, [
      {
        snapshotName: 'probe',
        images: {},
      },
    ]);
  });
});

test('preserves previous screenshots when a comparison is unstable', () => {
  withFixture((_root, output) => {
    const actual = createFile(output, 'probe-actual.png');
    const previous = createFile(output, 'probe-previous.png');

    const result = collectScreenshotMismatches(
      [
        failedStep([
          image('probe-actual.png', actual),
          image('probe-previous.png', previous),
        ]),
      ],
      output
    );

    assert.deepEqual(result, [
      {
        snapshotName: 'probe',
        images: {
          actual: 'probe-actual.png',
          previous: 'probe-previous.png',
        },
      },
    ]);
  });
});

test('does not mistake the actual image for the expected copy', () => {
  withFixture((root, output) => {
    const expected = createFile(root, 'baseline/probe.png');
    const actual = createFile(output, 'probe-current.png');

    const result = collectScreenshotMismatches(
      [
        failedStep([
          image('probe-expected.png', expected),
          image('probe-actual.png', actual),
        ]),
      ],
      output
    );

    assert.equal(result[0].images.expected, undefined);
    assert.equal(result[0].images.actual, 'probe-current.png');
  });
});

test('checks another sibling when the first expected copy is missing', () => {
  withFixture((root, output) => {
    const expected = createFile(root, 'baseline/probe.png');
    const actual = createFile(output, 'first/probe-actual.png');
    const diff = createFile(output, 'second/probe-diff.png');

    createFile(output, 'second/probe-expected.png');

    const result = collectScreenshotMismatches(
      [
        failedStep([
          image('probe-expected.png', expected),
          image('probe-actual.png', actual),
          image('probe-diff.png', diff),
        ]),
      ],
      output
    );

    assert.equal(result[0].images.expected, 'second/probe-expected.png');
  });
});
