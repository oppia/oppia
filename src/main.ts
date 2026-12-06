// Copyright 2022 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Entry point for angular AoT build.
 */

// The prerendered document remains readable while Angular is unloaded.
const isPrerendered = document.querySelector('oppia-root[ngh]') !== null;

const bootstrap = async (): Promise<void> => {
  const [{enableProdMode}, {platformBrowser}] = await Promise.all([
    import('@angular/core'),
    import('@angular/platform-browser'),
    import('pages/common-imports'),
  ]);
  enableProdMode();

  const rootModule = isPrerendered
    ? (await import('pages/oppia-root/static-pages-browser.module'))
        .StaticPagesBrowserModule
    : (await import('pages/oppia-root/app.module')).AppModule;
  await platformBrowser().bootstrapModule(rootModule);
};

const start = (): void => {
  bootstrap().catch(err => console.error(err));
};

if (isPrerendered) {
  const listeners = new AbortController();
  const startOnInteraction = (): void => {
    listeners.abort();
    start();
  };
  // Angular's event replay queues input while the static page hydrates.
  for (const event of ['pointerdown', 'focusin', 'keydown', 'click']) {
    document.addEventListener(event, startOnInteraction, {
      capture: true,
      signal: listeners.signal,
    });
  }
} else {
  start();
}
