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
import type {TestCase, TestResult, TestStep} from '@playwright/test/reporter';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'fs';
import {tmpdir} from 'os';
import path from 'path';

import CompactReporter from './compact-reporter';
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

test('matches the exact missing baseline in nested assertions', () => {
  withFixture((root, output) => {
    const expected = createFile(root, 'baseline/probe.png');
    const actual = createFile(output, 'probe-actual.png');
    const step: Step = {
      category: 'expect',
      attachments: [
        image('probe-expected.png', expected),
        image('probe-actual.png', actual),
      ],
      steps: [],
    };
    const nested: Step = {
      category: 'test.step',
      attachments: [],
      steps: [step],
    };
    const errors = [{message: `A snapshot doesn't exist at ${expected}.`}];
    assert.deepEqual(collectScreenshotMismatches([nested], output, errors), [
      {snapshotName: 'probe', images: {actual: 'probe-actual.png'}},
    ]);

    step.attachments.pop();
    assert.deepEqual(collectScreenshotMismatches([nested], output, errors), []);
  });
});

const diagnosticsPath = 'PLAYWRIGHT_SCREENSHOT_DIAGNOSTICS_PATH';

const setupReporter = (t: test.TestContext) => {
  const root = mkdtempSync(path.join(tmpdir(), 'reporter-test-'));
  const output = path.join(root, 'results');
  const manifest = path.join(root, 'diagnostics.json');
  const previousPath = process.env[diagnosticsPath];
  t.after(() => {
    if (previousPath === undefined) {
      delete process.env[diagnosticsPath];
    } else {
      process.env[diagnosticsPath] = previousPath;
    }
    rmSync(root, {recursive: true, force: true});
  });
  process.env[diagnosticsPath] = manifest;
  t.mock.method(console, 'log', () => undefined);

  const reporter = new CompactReporter();
  const testCase = {
    id: 'test-id',
    title: 'shows the lesson',
    titlePath: () => ['', 'desktop', 'lesson.spec.ts', 'shows the lesson'],
    expectedStatus: 'passed',
    location: {file: 'lesson.spec.ts', line: 1, column: 1},
    parent: {
      title: 'lesson.spec.ts',
      project: () => ({name: 'desktop', outputDir: output}),
    },
  } as TestCase;
  const actual = createFile(output, 'lesson/probe-actual.png');
  const result: TestResult = {
    status: 'failed',
    duration: 10,
    retry: 1,
    errors: [],
    steps: [failedStep([image('probe-actual.png', actual)]) as TestStep],
    annotations: [],
    attachments: [],
    parallelIndex: 0,
    startTime: new Date(),
    stderr: [],
    stdout: [],
    workerIndex: 0,
  };
  const finish = () =>
    reporter.onEnd({status: 'failed', startTime: new Date(), duration: 10});

  return {reporter, testCase, result, finish, manifest, root};
};

test('writes failed screenshots and retry details at the end', t => {
  const {reporter, testCase, result, finish, manifest} = setupReporter(t);
  reporter.onTestEnd(testCase, result);
  assert.equal(existsSync(manifest), false);
  finish();

  assert.deepEqual(JSON.parse(readFileSync(manifest, 'utf8')), {
    tests: [
      {
        testId: 'test-id',
        test: 'lesson.spec.ts › shows the lesson',
        project: 'desktop',
        retry: 1,
        comparisons: [
          {snapshotName: 'probe', images: {actual: 'lesson/probe-actual.png'}},
        ],
      },
    ],
  });
  assert.equal(existsSync(`${manifest}.tmp`), false);
});

test('reports a missing baseline when only the test records the error', t => {
  const {reporter, testCase, result, finish, manifest, root} = setupReporter(t);
  const expected = createFile(root, 'baseline/probe.png');
  const step = result.steps[0];
  delete step.error;
  step.attachments.push(image('probe-expected.png', expected));
  result.errors.push({
    message: `Error: A snapshot doesn't exist at ${expected}, writing actual.`,
  });

  reporter.onTestEnd(testCase, result);
  finish();
  assert.deepEqual(
    JSON.parse(readFileSync(manifest, 'utf8')).tests[0].comparisons,
    [{snapshotName: 'probe', images: {actual: 'lesson/probe-actual.png'}}]
  );
});

test('ignores unrelated errors that mention the baseline path', t => {
  const {reporter, testCase, result, finish, manifest, root} = setupReporter(t);
  const expected = createFile(root, 'baseline/probe.png');
  delete result.steps[0].error;
  result.steps[0].attachments.push(image('probe-expected.png', expected));
  result.errors.push(
    {value: 'No error message'},
    {message: `Error: Failed to read ${expected}`},
    {
      message: `A snapshot doesn't exist at ${expected}.bak, writing actual.`,
    }
  );
  reporter.onTestEnd(testCase, result);
  finish();
  assert.equal(existsSync(manifest), false);
});

test('does not collect comparisons while diagnostics are disabled', t => {
  const {reporter, testCase, result, finish, manifest} = setupReporter(t);
  delete process.env[diagnosticsPath];
  reporter.onTestEnd(testCase, result);
  process.env[diagnosticsPath] = manifest;
  finish();
  assert.equal(existsSync(manifest), false);
});

test('skips writing when diagnostics are disabled before onEnd', t => {
  const {reporter, testCase, result, finish, manifest} = setupReporter(t);
  const stderr = t.mock.method(process.stderr, 'write', () => true);
  reporter.onTestEnd(testCase, result);
  delete process.env[diagnosticsPath];
  finish();
  assert.equal(existsSync(manifest), false);
  assert.equal(stderr.mock.calls.length, 0);
});

test('ignores expected failures', t => {
  const {reporter, testCase, result, finish, manifest} = setupReporter(t);
  testCase.expectedStatus = 'failed';
  reporter.onTestEnd(testCase, result);
  finish();
  assert.equal(existsSync(manifest), false);
});

test('ignores failures without a project', t => {
  const {reporter, testCase, result, finish, manifest} = setupReporter(t);
  testCase.parent.project = () => undefined;
  reporter.onTestEnd(testCase, result);
  finish();
  assert.equal(existsSync(manifest), false);
});

for (const operation of ['write', 'rename']) {
  test(`reports a manifest ${operation} error and finishes the run`, t => {
    const {reporter, testCase, result, finish, manifest} = setupReporter(t);
    const stderr = t.mock.method(process.stderr, 'write', () => true);
    mkdirSync(operation === 'write' ? `${manifest}.tmp` : manifest);
    reporter.onTestEnd(testCase, result);
    finish();
    assert.equal(stderr.mock.calls.length, 1);
    assert.equal(statSync(`${manifest}.tmp`).isFile(), operation === 'rename');
    assert.match(
      String(stderr.mock.calls[0].arguments[0]),
      /Unable to write screenshot diagnostics/
    );
  });
}
