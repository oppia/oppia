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
 * @fileoverview Extracts screenshot comparison diagnostics from Playwright.
 */

import type {TestStep} from '@playwright/test/reporter';
import {existsSync} from 'fs';
import path from 'path';

type ScreenshotRole = 'expected' | 'actual' | 'diff' | 'previous';

type ScreenshotImages = Partial<Record<ScreenshotRole, string>>;

type ScreenshotStep = Pick<TestStep, 'category' | 'error' | 'attachments'> & {
  steps: readonly ScreenshotStep[];
};

export interface ScreenshotComparison {
  snapshotName: string;
  images: ScreenshotImages;
}

const getArtifactPath = (
  filePath: string | undefined,
  outputDir: string
): string | undefined => {
  if (!filePath || !existsSync(filePath)) {
    return undefined;
  }

  const relative = path.relative(outputDir, filePath);

  if (
    !relative ||
    relative === '..' ||
    relative.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relative)
  ) {
    return undefined;
  }

  return relative.split(path.sep).join('/');
};

export const collectScreenshotMismatches = (
  steps: readonly ScreenshotStep[],
  outputDir: string
): ScreenshotComparison[] => {
  const comparisons: ScreenshotComparison[] = [];

  for (const step of steps) {
    if (step.category === 'expect' && step.error) {
      const groups = new Map<string, ScreenshotImages>();

      for (const attachment of step.attachments) {
        if (attachment.contentType !== 'image/png') {
          continue;
        }

        const match = attachment.name.match(
          /^(.*)-(expected|actual|diff|previous)\.png$/
        );

        if (!match) {
          continue;
        }

        const snapshotName = match[1];
        const role = match[2] as ScreenshotRole;
        const images = groups.get(snapshotName) ?? {};

        images[role] = attachment.path;
        groups.set(snapshotName, images);
      }

      for (const [snapshotName, rawImages] of groups) {
        const images: ScreenshotImages = {};

        for (const role of [
          'expected',
          'actual',
          'diff',
          'previous',
        ] as const) {
          const artifactPath = getArtifactPath(rawImages[role], outputDir);

          if (artifactPath) {
            images[role] = artifactPath;
          }
        }

        if (rawImages.expected && !images.expected) {
          for (const sibling of [
            rawImages.actual,
            rawImages.diff,
            rawImages.previous,
          ]) {
            if (!sibling) {
              continue;
            }

            const expectedCopy = sibling.replace(
              /-(actual|diff|previous)\.png$/,
              '-expected.png'
            );

            if (expectedCopy === sibling) {
              continue;
            }

            const artifactPath = getArtifactPath(expectedCopy, outputDir);

            if (artifactPath) {
              images.expected = artifactPath;
              break;
            }
          }
        }

        comparisons.push({snapshotName, images});
      }
    }

    comparisons.push(...collectScreenshotMismatches(step.steps, outputDir));
  }

  return comparisons;
};
