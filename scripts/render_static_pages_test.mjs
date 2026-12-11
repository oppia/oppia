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
 * @fileoverview Tests for localized prerendered pages and their critical CSS.
 */

import assert from 'node:assert/strict';
import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  writeFile,
} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {renderStaticPages} from './render_static_pages.mjs';

test('inlines styles for rendered content and preserves hydration comments', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'oppia-prerender-'));
  try {
    const browserDir = join(directory, 'build', 'browser');
    const serverDir = join(directory, 'build', 'server');
    await mkdir(browserDir, {recursive: true});
    await mkdir(serverDir, {recursive: true});
    await writeFile(
      join(serverDir, 'index.server.html'),
      '<!doctype html><html><head>' +
        '<link rel="stylesheet" href="/build/browser/styles.css">' +
        '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Roboto&amp;display=swap">' +
        '</head><body><oppia-root></oppia-root></body></html>'
    );
    await writeFile(
      join(browserDir, 'styles.css'),
      '.terms-card{min-height:200px}.maintenance-card{min-height:100px}'
    );
    const routes = ['terms', 'maintenance', 'another-page'];
    await writeFile(
      join(serverDir, 'main.server.mjs'),
      `export const staticPageRoutes = ${JSON.stringify(routes.map(path => ({path})))};
      export const renderPage = (index, url) => {
        const {pathname, searchParams} = new URL(url);
        return index.replace('</oppia-root>', '<main class="' +
          pathname.slice(1) + '-card" lang="' + searchParams.get('lang') +
          '"></main><!--container--></oppia-root>');
      };`
    );

    const languages = ['en', 'fr'];
    await renderStaticPages(join(directory, 'build'), languages);
    const outputDir = join(browserDir, 'prerendered');
    assert.deepEqual((await readdir(outputDir)).sort(), [...routes].sort());
    for (const route of routes) {
      const pageDir = join(outputDir, route);
      assert.deepEqual((await readdir(pageDir)).sort(), ['en.html', 'fr.html']);
      for (const lang of languages) {
        const html = await readFile(join(pageDir, `${lang}.html`), 'utf-8');
        assert.ok(html.includes(`<main class="${route}-card" lang="${lang}">`));
      }
    }
    const termsHtml = await readFile(
      join(outputDir, 'terms', 'en.html'),
      'utf-8'
    );
    assert.match(termsHtml, /<style>\.terms-card\{min-height:200px\}<\/style>/);
    assert.match(termsHtml, /<!--container-->/);
    assert.doesNotMatch(termsHtml, /\.maintenance-card/);
    assert.match(termsHtml, /href="\/build\/browser\/styles.css"/);
    assert.match(termsHtml, /display=optional" media="print" onload=/);
    assert.match(termsHtml, /<noscript><link[^>]+display=optional"/);
    assert.match(
      termsHtml,
      /<html data-oppia-cookies-acknowledged="___OPPIA_COOKIES_ACKNOWLEDGED___"/
    );
  } finally {
    await rm(directory, {recursive: true, force: true});
  }
});
