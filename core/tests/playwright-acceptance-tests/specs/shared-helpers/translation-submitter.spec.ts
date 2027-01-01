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
 * @fileoverview Regression tests for the shared translation submitter helper.
 */

import {expect, test} from '@playwright/test';
import {TranslationSubmitterFactory} from '../../utilities/user/translation-submitter';

test('should skip consecutive items with identical text and different IDs', async ({
  page,
}) => {
  await page.setContent(`
    <div class="oppia-text-to-translate-container"
         data-translation-index="0" id="content_1">Same text</div>
    <button class="e2e-test-skip-translation-button">Skip</button>
  `);
  await page.evaluate(() => {
    const source = document.querySelector<HTMLElement>(
      '[data-translation-index]'
    );
    const skip = document.querySelector<HTMLButtonElement>(
      '.e2e-test-skip-translation-button'
    );
    if (!source || !skip) {
      throw new Error('Translation fixture is missing required elements.');
    }

    skip.addEventListener('click', () => {
      source.dataset.skipPending = 'true';
      skip.remove();
    });
  });

  const source = page.locator('[data-translation-index]');
  await expect(source).toHaveId('content_1');

  let firstCheck = true;

  // Keep the original item visible during the first assertion check so
  // that the helper must wait for the queue to advance.
  await page.addLocatorHandler(
    page.locator('[data-skip-pending]'),
    async pending => {
      if (firstCheck) {
        firstCheck = false;
        return;
      }

      await pending.evaluate(element => {
        element.setAttribute('data-translation-index', '1');
        element.id = 'content_2';
        element.removeAttribute('data-skip-pending');
      });
    },
    {noWaitAfter: true, times: 2}
  );

  await TranslationSubmitterFactory(page).clickOnSkipTranslationButton();

  // Read the state without triggering another auto-retrying assertion.
  const state = await page.evaluate(() => {
    const item = document.querySelector('[data-translation-index]');
    return {
      index: item?.getAttribute('data-translation-index'),
      id: item?.id,
      text: item?.textContent,
    };
  });

  expect(state).toEqual({
    index: '1',
    id: 'content_2',
    text: 'Same text',
  });
});

test('should target only the source when a submitted translation is visible', async ({
  page,
}) => {
  await page.setContent(`
    <div class="oppia-text-to-translate-container"
         data-translation-index="0">First source</div>
    <div class="oppia-text-to-translate-container">Submitted translation</div>
    <button class="e2e-test-skip-translation-button">Skip</button>
  `);
  await page.evaluate(() => {
    const source = document.querySelector<HTMLElement>(
      '[data-translation-index]'
    );
    const skip = document.querySelector<HTMLButtonElement>(
      '.e2e-test-skip-translation-button'
    );
    if (!source || !skip) {
      throw new Error('Translation fixture is missing required elements.');
    }

    skip.addEventListener('click', () => {
      source.dataset.translationIndex = '1';
      source.textContent = 'Next source';
      skip.remove();
    });
  });

  await TranslationSubmitterFactory(page).clickOnSkipTranslationButton();
  await expect(page.locator('[data-translation-index]')).toHaveText(
    'Next source'
  );
});

test('should reject an invalid translation index before clicking Skip', async ({
  page,
}) => {
  await page.setContent(`
    <div class="oppia-text-to-translate-container"
         data-translation-index="">Same text</div>
    <button class="e2e-test-skip-translation-button"
            onclick="this.remove()">Skip</button>
  `);
  await expect(
    TranslationSubmitterFactory(page).clickOnSkipTranslationButton()
  ).rejects.toThrowError('Expected a numeric translation index');
  await expect(page.locator('.e2e-test-skip-translation-button')).toBeVisible();
});
