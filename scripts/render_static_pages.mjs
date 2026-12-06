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
 * @fileoverview Prerenders the static pages once per supported language.
 *
 * The Angular build produces a single `oppia-root.mainpage.html` shell. This
 * script boots the server module from the build output for every
 * `(route, language)` pair, so the generated HTML includes the real Angular
 * component styles and translated navigation/footer chrome.
 *
 * Usage:
 *   OPPIA_SUPPORTED_SITE_LANGUAGES=en,fr node scripts/render_static_pages.mjs
 *
 * Without the environment variable the script renders English only.
 */

import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const BUILD_BROWSER_DIR = join(process.cwd(), 'build', 'browser');
const INDEX_FILEPATH = join(BUILD_BROWSER_DIR, 'oppia-root.mainpage.html');
const SERVER_ENTRYPOINT = join(
  process.cwd(),
  'build',
  'server',
  'main.server.mjs'
);
const OUTPUT_DIR = join(BUILD_BROWSER_DIR, 'prerendered');

// Each entry describes the route as it is served and the file name prefix used
// for the generated documents.
const STATIC_PAGES = [
  {route: '/terms', filenamePrefix: 'terms'},
  {route: '/maintenance', filenamePrefix: 'maintenance'},
];

// The SITE_URL is only used to give Angular an absolute URL while rendering.
// It never appears in the generated markup because the app uses relative
// paths, so a fixed local origin is safe.
const SITE_ORIGIN = 'http://localhost';

const getSupportedLanguages = () => {
  const configuredLanguages = process.env.OPPIA_SUPPORTED_SITE_LANGUAGES;
  if (!configuredLanguages) {
    return ['en'];
  }
  return configuredLanguages
    .split(',')
    .map(languageCode => languageCode.trim())
    .filter(languageCode => languageCode.length > 0);
};

const main = async () => {
  const [{renderPage}, indexHtml] = await Promise.all([
    import(pathToFileURL(SERVER_ENTRYPOINT).href),
    readFile(INDEX_FILEPATH, 'utf-8'),
  ]);
  const languages = getSupportedLanguages();

  await mkdir(OUTPUT_DIR, {recursive: true});

  for (const page of STATIC_PAGES) {
    for (const languageCode of languages) {
      const url = `${SITE_ORIGIN}${page.route}?lang=${encodeURIComponent(
        languageCode
      )}`;
      // eslint-disable-next-line no-await-in-loop
      const renderedHtml = await renderPage(indexHtml, url);
      const outputFilepath = join(
        OUTPUT_DIR,
        `${page.filenamePrefix}.${languageCode}.html`
      );
      // eslint-disable-next-line no-await-in-loop
      await writeFile(outputFilepath, renderedHtml, 'utf-8');
      console.log(
        `Prerendered ${page.route} (${languageCode}) -> ${outputFilepath}`
      );
    }
  }
};

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
