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
 * The Angular build produces an unoptimized `index.server.html` shell. This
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
import Beasties from 'beasties';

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

export const renderStaticPages = async (buildDirectory, languages) => {
  const browserDir = join(buildDirectory, 'browser');
  const serverDir = join(buildDirectory, 'server');
  const outputDir = join(browserDir, 'prerendered');
  const [{renderPage}, indexHtml] = await Promise.all([
    import(pathToFileURL(join(serverDir, 'main.server.mjs')).href),
    readFile(join(serverDir, 'index.server.html'), 'utf-8'),
  ]);
  // System fonts let the static content paint while the web fonts download.
  // Optional font faces avoid a late swap on slower connections.
  const staticIndexHtml = indexHtml
    .replace(
      '<html',
      '<html data-oppia-cookies-acknowledged="___OPPIA_COOKIES_ACKNOWLEDGED___"'
    )
    // Keep the banner in the DOM so Angular can reconcile it on hydration.
    .replace(
      '</head>',
      '<style>html[data-oppia-cookies-acknowledged="true"] .oppia-cookie-banner-container{display:none}</style></head>'
    )
    .replace(
      /<link rel="stylesheet" href="(https:\/\/fonts\.googleapis\.com\/css2\?[^"]+)">/g,
      (_link, href) => {
        const optionalFontHref = href.replace(
          'display=swap',
          'display=optional'
        );
        return (
          `<link rel="stylesheet" href="${optionalFontHref}" media="print" onload="this.media='all'">` +
          `<noscript><link rel="stylesheet" href="${optionalFontHref}"></noscript>`
        );
      }
    );
  // The browser index only contains critical CSS for an empty app shell.
  // Extract it from the rendered markup so the first paint uses page layout.
  const criticalCss = new Beasties({
    path: browserDir,
    publicPath: '/build/browser/',
    preload: 'media',
    pruneSource: false,
    reduceInlineStyles: false,
    mergeStylesheets: false,
    noscriptFallback: true,
    logLevel: 'error',
  });

  await mkdir(outputDir, {recursive: true});

  for (const page of STATIC_PAGES) {
    for (const languageCode of languages) {
      const url = `${SITE_ORIGIN}${page.route}?lang=${encodeURIComponent(
        languageCode
      )}`;
      // eslint-disable-next-line no-await-in-loop
      const renderedHtml = await renderPage(staticIndexHtml, url);
      const outputFilepath = join(
        outputDir,
        `${page.filenamePrefix}.${languageCode}.html`
      );
      // eslint-disable-next-line no-await-in-loop
      const styledHtml = await criticalCss.process(renderedHtml);
      // eslint-disable-next-line no-await-in-loop
      await writeFile(outputFilepath, styledHtml, 'utf-8');
      console.log(
        `Prerendered ${page.route} (${languageCode}) -> ${outputFilepath}`
      );
    }
  }
};

if (import.meta.main) {
  renderStaticPages(
    join(process.cwd(), 'build'),
    getSupportedLanguages()
  ).catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
}
