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
 * @fileoverview Deterministic regression tests for CodeRabbit review fixes on
 * contributor topic filtering, concept card skill selection, and translation
 * modal item advancement.
 */

import {expect, test} from '@playwright/test';
import {
  Contributor,
  opportunityItemSelector,
} from '../../utilities/user/contributor';
import {ExplorationEditor} from '../../utilities/user/exploration-editor';
import {TranslationSubmitter} from '../../utilities/user/translation-submitter';

test.describe('CodeRabbit review fixes regression tests', () => {
  test('filterContentByTopic waits for delayed opportunities request even while placeholder stays hidden and old rows remain in DOM', async ({
    page,
  }) => {
    let releaseOpportunitiesResponse!: () => void;
    const opportunitiesResponseGate = new Promise<void>(resolve => {
      releaseOpportunitiesResponse = resolve;
    });
    let requestIntercepted = false;

    await page.route('http://oppia.test/contributor-dashboard', async route => {
      await route.fulfill({
        contentType: 'text/html',
        body: `
          <!DOCTYPE html>
          <html>
            <body>
              <div class="e2e-test-topic-selector">
                <span class="e2e-test-topic-selector-selected">All</span>
              </div>
              <div class="e2e-test-topic-dropdown" hidden>
                <div class="e2e-test-topic-selector-option" data-topic="All">
                  <span class="e2e-test-topic-name">All</span>
                </div>
                <div class="e2e-test-topic-selector-option" data-topic="Fractions">
                  <span class="e2e-test-topic-name">Fractions</span>
                </div>
              </div>
              <div class="e2e-test-opportunity-loading-placeholder" hidden>
                Loading...
              </div>
              <div id="opportunities-list">
                <div class="e2e-test-opportunity-list-item">Old Topic Opp</div>
              </div>
              <script>
                const selector = document.querySelector('.e2e-test-topic-selector');
                const selected = document.querySelector('.e2e-test-topic-selector-selected');
                const dropdown = document.querySelector('.e2e-test-topic-dropdown');
                const list = document.getElementById('opportunities-list');

                selector.addEventListener('click', () => {
                  dropdown.hidden = false;
                });

                document.querySelectorAll('.e2e-test-topic-selector-option').forEach(opt => {
                  opt.addEventListener('click', async () => {
                    const topic = opt.dataset.topic;
                    selected.textContent = topic;
                    dropdown.hidden = true;

                    // Keep the loading placeholder hidden so only request tracking
                    // prevents waitForOpportunityListToStabilize() from returning early
                    // while old hidden rows stay in the DOM.
                    document.querySelectorAll('.e2e-test-opportunity-list-item').forEach(el => {
                      el.hidden = true;
                    });

                    const res = await fetch(
                      'http://oppia.test/opportunitiessummaryhandler/translation?topic_id=' +
                        encodeURIComponent(topic)
                    );
                    const data = await res.json();
                    list.innerHTML = data.opportunities
                      .map(title => '<div class="e2e-test-opportunity-list-item">' + title + '</div>')
                      .join('');
                  });
                });
              </script>
            </body>
          </html>
        `,
      });
    });

    await page.route(
      'http://oppia.test/opportunitiessummaryhandler/translation*',
      async route => {
        requestIntercepted = true;
        await opportunitiesResponseGate;
        await route.fulfill({
          contentType: 'application/json',
          body: JSON.stringify({
            opportunities: ['Fractions Opp'],
          }),
        });
      }
    );

    await page.goto('http://oppia.test/contributor-dashboard');

    const contributor = new Contributor(page);
    let filterSettled = false;
    const filterPromise = contributor
      .filterContentByTopic('Fractions')
      .then(() => {
        filterSettled = true;
      });

    // Wait until the opportunities request is in flight, then wait longer than
    // the 200ms stabilization sample interval to prove request tracking holds it.
    await expect.poll(() => requestIntercepted).toBe(true);
    await page.waitForTimeout(600);
    expect(filterSettled).toBe(false);

    releaseOpportunitiesResponse();
    await filterPromise;
    expect(filterSettled).toBe(true);

    const visibleItems = page.locator(opportunityItemSelector);
    await expect(visibleItems).toHaveCount(1);
    await expect(visibleItems.first()).toHaveText('Fractions Opp');
  });

  test('filterContentByTopic waits for sequential gettranslatabletopicnames lookup then opportunities reload', async ({
    page,
  }) => {
    let releaseLookupResponse!: () => void;
    const lookupResponseGate = new Promise<void>(resolve => {
      releaseLookupResponse = resolve;
    });
    let releaseOpportunitiesResponse!: () => void;
    const opportunitiesResponseGate = new Promise<void>(resolve => {
      releaseOpportunitiesResponse = resolve;
    });

    let lookupIntercepted = false;
    let opportunitiesIntercepted = false;

    await page.route(
      'http://oppia.test/contributor-dashboard-seq',
      async route => {
        await route.fulfill({
          contentType: 'text/html',
          body: `
            <!DOCTYPE html>
            <html>
              <body>
                <div class="e2e-test-topic-selector">
                  <span class="e2e-test-topic-selector-selected">All</span>
                </div>
                <div class="e2e-test-topic-dropdown" hidden>
                  <div class="e2e-test-topic-selector-option" data-topic="All">
                    <span class="e2e-test-topic-name">All</span>
                  </div>
                  <div class="e2e-test-topic-selector-option" data-topic="Fractions">
                    <span class="e2e-test-topic-name">Fractions</span>
                  </div>
                </div>
                <div class="e2e-test-opportunity-loading-placeholder" hidden>
                  Loading...
                </div>
                <div id="opportunities-list">
                  <div class="e2e-test-opportunity-list-item">Old Topic Opp</div>
                </div>
                <script>
                  const selector = document.querySelector('.e2e-test-topic-selector');
                  const selected = document.querySelector('.e2e-test-topic-selector-selected');
                  const dropdown = document.querySelector('.e2e-test-topic-dropdown');
                  const list = document.getElementById('opportunities-list');

                  selector.addEventListener('click', () => {
                    dropdown.hidden = false;
                  });

                  document.querySelectorAll('.e2e-test-topic-selector-option').forEach(opt => {
                    opt.addEventListener('click', () => {
                      const topic = opt.dataset.topic;
                      selected.textContent = topic;
                      dropdown.hidden = true;

                      // Stage 1: TranslationTopicService.setActiveTopicId() fetches
                      // /gettranslatabletopicnames before emitting onActiveTopicChanged.
                      fetch('http://oppia.test/gettranslatabletopicnames')
                        .then(res => res.json())
                        .then(() => {
                          // Stage 2: Opportunities list reloads after lookup resolves.
                          return fetch(
                            'http://oppia.test/opportunitiessummaryhandler/translation?topic_id=' +
                              encodeURIComponent(topic)
                          );
                        })
                        .then(res => res.json())
                        .then(data => {
                          list.innerHTML = data.opportunities
                            .map(title => '<div class="e2e-test-opportunity-list-item">' + title + '</div>')
                            .join('');
                        });
                    });
                  });
                </script>
              </body>
            </html>
          `,
        });
      }
    );

    await page.route(
      'http://oppia.test/gettranslatabletopicnames',
      async route => {
        lookupIntercepted = true;
        await lookupResponseGate;
        await route.fulfill({
          contentType: 'application/json',
          body: JSON.stringify({
            topics: [{id: 'fractions', name: 'Fractions'}],
          }),
        });
      }
    );

    await page.route(
      'http://oppia.test/opportunitiessummaryhandler/translation*',
      async route => {
        opportunitiesIntercepted = true;
        await opportunitiesResponseGate;
        await route.fulfill({
          contentType: 'application/json',
          body: JSON.stringify({
            opportunities: ['Fractions Opp'],
          }),
        });
      }
    );

    await page.goto('http://oppia.test/contributor-dashboard-seq');

    const contributor = new Contributor(page);
    let filterSettled = false;
    const filterPromise = contributor
      .filterContentByTopic('Fractions')
      .then(() => {
        filterSettled = true;
      });

    // Stage 1: Lookup is pending while old rows remain visible and placeholder
    // stays hidden; filterContentByTopic must not return early.
    await expect.poll(() => lookupIntercepted).toBe(true);
    await page.waitForTimeout(600);
    expect(filterSettled).toBe(false);

    // Release Stage 1 and verify Stage 2 starts and still holds the helper.
    releaseLookupResponse();
    await expect.poll(() => opportunitiesIntercepted).toBe(true);
    await page.waitForTimeout(600);
    expect(filterSettled).toBe(false);

    // Release Stage 2 and verify the new topic list is rendered.
    releaseOpportunitiesResponse();
    await filterPromise;
    expect(filterSettled).toBe(true);

    const visibleItems = page.locator(opportunityItemSelector);
    await expect(visibleItems).toHaveCount(1);
    await expect(visibleItems.first()).toHaveText('Fractions Opp');
  });

  test('updateCardContentWithConceptCard selects exact skillName when multiple skills exist', async ({
    page,
  }) => {
    await page.setContent(`
      <!DOCTYPE html>
      <html>
        <body>
          <button class="e2e-test-state-edit-content">Edit</button>
          <div class="e2e-test-rte" contenteditable="true" hidden></div>
          <button class="cke_button__oppiaskillreview" hidden>Add Skill</button>
          <div id="skill-modal" hidden>
            <input class="e2e-test-skill-name-input" type="text" />
            <div id="skill-list">
              <div class="e2e-test-rte-skill-selector-item" data-skill="addition">
                <label class="list-group-item-heading">addition</label>
              </div>
              <div class="e2e-test-rte-skill-selector-item" data-skill="unit fractions extra">
                <label class="list-group-item-heading">unit fractions extra</label>
              </div>
              <div class="e2e-test-rte-skill-selector-item" data-skill="unit fractions">
                <label class="list-group-item-heading">unit fractions</label>
              </div>
            </div>
            <button class="e2e-test-close-rich-text-component-editor">Done</button>
          </div>
          <button class="e2e-test-save-state-content" hidden>Save</button>
          <div id="selected-skill"></div>
          <script>
            const editBtn = document.querySelector('.e2e-test-state-edit-content');
            const rte = document.querySelector('.e2e-test-rte');
            const addSkillBtn = document.querySelector('.cke_button__oppiaskillreview');
            const skillModal = document.getElementById('skill-modal');
            const skillInput = document.querySelector('.e2e-test-skill-name-input');
            const saveBtn = document.querySelector('.e2e-test-save-state-content');
            const selectedOut = document.getElementById('selected-skill');
            const items = Array.from(document.querySelectorAll('.e2e-test-rte-skill-selector-item'));

            editBtn.addEventListener('click', () => {
              rte.hidden = false;
              addSkillBtn.hidden = false;
              saveBtn.hidden = false;
            });

            addSkillBtn.addEventListener('click', () => {
              skillModal.hidden = false;
            });

            skillInput.addEventListener('input', () => {
              const q = skillInput.value.trim().toLowerCase();
              items.forEach(item => {
                const text = item.querySelector('label').textContent.trim().toLowerCase();
                item.hidden = q.length > 0 && !text.includes(q);
              });
            });

            items.forEach(item => {
              item.addEventListener('click', () => {
                selectedOut.dataset.chosen = item.dataset.skill;
              });
            });

            document.querySelector('.e2e-test-close-rich-text-component-editor').addEventListener('click', () => {
              skillModal.hidden = true;
            });

            saveBtn.addEventListener('click', () => {
              rte.hidden = true;
              saveBtn.hidden = true;
            });
          </script>
        </body>
      </html>
    `);

    const editor = new ExplorationEditor(page);
    await editor.updateCardContentWithConceptCard(
      'Card content ',
      'unit fractions'
    );
    await expect(page.locator('#selected-skill')).toHaveAttribute(
      'data-chosen',
      'unit fractions'
    );
  });

  test('updateCardContentWithConceptCard preserves first-item selection when skillName is omitted', async ({
    page,
  }) => {
    await page.setContent(`
      <!DOCTYPE html>
      <html>
        <body>
          <button class="e2e-test-state-edit-content">Edit</button>
          <div class="e2e-test-rte" contenteditable="true" hidden></div>
          <button class="cke_button__oppiaskillreview" hidden>Add Skill</button>
          <div id="skill-modal" hidden>
            <input class="e2e-test-skill-name-input" type="text" />
            <div id="skill-list">
              <div class="e2e-test-rte-skill-selector-item" data-skill="addition">
                <label class="list-group-item-heading">addition</label>
              </div>
              <div class="e2e-test-rte-skill-selector-item" data-skill="unit fractions">
                <label class="list-group-item-heading">unit fractions</label>
              </div>
            </div>
            <button class="e2e-test-close-rich-text-component-editor">Done</button>
          </div>
          <button class="e2e-test-save-state-content" hidden>Save</button>
          <div id="selected-skill"></div>
          <script>
            const editBtn = document.querySelector('.e2e-test-state-edit-content');
            const rte = document.querySelector('.e2e-test-rte');
            const addSkillBtn = document.querySelector('.cke_button__oppiaskillreview');
            const skillModal = document.getElementById('skill-modal');
            const saveBtn = document.querySelector('.e2e-test-save-state-content');
            const selectedOut = document.getElementById('selected-skill');
            const items = Array.from(document.querySelectorAll('.e2e-test-rte-skill-selector-item'));

            editBtn.addEventListener('click', () => {
              rte.hidden = false;
              addSkillBtn.hidden = false;
              saveBtn.hidden = false;
            });

            addSkillBtn.addEventListener('click', () => {
              skillModal.hidden = false;
            });

            items.forEach(item => {
              item.addEventListener('click', () => {
                selectedOut.dataset.chosen = item.dataset.skill;
              });
            });

            document.querySelector('.e2e-test-close-rich-text-component-editor').addEventListener('click', () => {
              skillModal.hidden = true;
            });

            saveBtn.addEventListener('click', () => {
              rte.hidden = true;
              saveBtn.hidden = true;
            });
          </script>
        </body>
      </html>
    `);

    const editor = new ExplorationEditor(page);
    await editor.updateCardContentWithConceptCard('Card content ');
    await expect(page.locator('#selected-skill')).toHaveAttribute(
      'data-chosen',
      'addition'
    );
  });

  test('saveTranslationAndMoveToNextItem waits for gated next-item transition after POST suggestionhandler', async ({
    page,
  }) => {
    let postCompleted = false;

    await page.route('http://oppia.test/translation-modal', async route => {
      await route.fulfill({
        contentType: 'text/html',
        body: `
          <!DOCTYPE html>
          <html>
            <body>
              <div class="e2e-test-translate-text-header-container">Header</div>
              <div class="oppia-translatable-text-section">
                <strong>Please translate the given title in Hindi:</strong>
                <a class="e2e-test-skip-translation-button">Skip</a>
              </div>
              <div id="source-wrapper">
                <div class="oppia-text-to-translate-container">Fair Shares</div>
              </div>
              <button class="e2e-test-save-button">
                <span>Save and translate another</span>
              </button>
              <script>
                window.__releaseTransition = null;
                document.querySelector('.e2e-test-save-button').addEventListener('click', async () => {
                  await fetch('http://oppia.test/suggestionhandler/', {method: 'POST'});
                  await new Promise(resolve => {
                    window.__releaseTransition = resolve;
                  });
                  document.querySelector('.oppia-translatable-text-section strong').textContent =
                    'Please translate the given objective in Hindi:';
                  const wrapper = document.getElementById('source-wrapper');
                  wrapper.innerHTML =
                    '<div class="oppia-text-to-translate-container">Learn dividing a birthday cake</div>';
                });
              </script>
            </body>
          </html>
        `,
      });
    });

    await page.route('http://oppia.test/suggestionhandler/', async route => {
      postCompleted = true;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({}),
      });
    });

    await page.goto('http://oppia.test/translation-modal');

    const submitter = new TranslationSubmitter(page);
    let saveSettled = false;
    const savePromise = submitter
      .saveTranslationAndMoveToNextItem()
      .then(result => {
        saveSettled = true;
        return result;
      });

    await expect.poll(() => postCompleted).toBe(true);
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            typeof (
              window as Window & {
                __releaseTransition?: (() => void) | null;
              }
            ).__releaseTransition === 'function'
        )
      )
      .toBe(true);
    await page.waitForTimeout(200);
    expect(saveSettled).toBe(false);

    await page.evaluate(() => {
      (
        window as Window & {__releaseTransition?: (() => void) | null}
      ).__releaseTransition?.();
    });

    const hasMore = await savePromise;
    expect(hasMore).toBe(true);

    const captured = await page.evaluate(() => ({
      sourceText:
        document
          .querySelector('.oppia-text-to-translate-container')
          ?.textContent?.trim() ?? '',
      instructionText:
        document
          .querySelector('.oppia-translatable-text-section strong')
          ?.textContent?.trim() ?? '',
    }));
    expect(captured.sourceText).toBe('Learn dividing a birthday cake');
    expect(captured.instructionText).toBe(
      'Please translate the given objective in Hindi:'
    );
  });

  test('saveTranslationAndMoveToNextItem waits for gated data-translation-index increment when attribute is present', async ({
    page,
  }) => {
    let postCompleted = false;

    await page.route(
      'http://oppia.test/translation-modal-indexed',
      async route => {
        await route.fulfill({
          contentType: 'text/html',
          body: `
            <!DOCTYPE html>
            <html>
              <body>
                <div class="e2e-test-translate-text-header-container">Header</div>
                <div class="oppia-translatable-text-section">
                  <strong>Please translate the given title in Hindi:</strong>
                  <a class="e2e-test-skip-translation-button">Skip</a>
                </div>
                <div class="oppia-text-to-translate-container" data-translation-index="0">Fair Shares</div>
                <button class="e2e-test-save-button">
                  <span>Save and translate another</span>
                </button>
                <script>
                  window.__releaseTransition = null;
                  document.querySelector('.e2e-test-save-button').addEventListener('click', async () => {
                    await fetch('http://oppia.test/suggestionhandler/', {method: 'POST'});
                    await new Promise(resolve => {
                      window.__releaseTransition = resolve;
                    });
                    const container = document.querySelector('.oppia-text-to-translate-container');
                    container.setAttribute('data-translation-index', '1');
                    container.textContent = 'Learn dividing a birthday cake';
                  });
                </script>
              </body>
            </html>
          `,
        });
      }
    );

    await page.route('http://oppia.test/suggestionhandler/', async route => {
      postCompleted = true;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({}),
      });
    });

    await page.goto('http://oppia.test/translation-modal-indexed');

    const submitter = new TranslationSubmitter(page);
    let saveSettled = false;
    const savePromise = submitter
      .saveTranslationAndMoveToNextItem()
      .then(result => {
        saveSettled = true;
        return result;
      });

    await expect.poll(() => postCompleted).toBe(true);
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            typeof (
              window as Window & {
                __releaseTransition?: (() => void) | null;
              }
            ).__releaseTransition === 'function'
        )
      )
      .toBe(true);
    await page.waitForTimeout(200);
    expect(saveSettled).toBe(false);

    await page.evaluate(() => {
      (
        window as Window & {__releaseTransition?: (() => void) | null}
      ).__releaseTransition?.();
    });

    const hasMore = await savePromise;
    expect(hasMore).toBe(true);

    // Capture the translation index immediately upon resolution without retrying.
    const capturedIndex = await page.evaluate(() =>
      document
        .querySelector('.oppia-text-to-translate-container')
        ?.getAttribute('data-translation-index')
    );
    expect(capturedIndex).toBe('1');
  });
});
