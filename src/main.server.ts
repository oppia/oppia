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
 * @fileoverview Server entry point for Angular SSR.
 *
 * The renderer is intentionally exported from this entry point (instead of
 * being required directly from `node_modules` by the Node server) so that the
 * server process uses a single, bundled instance of Angular. Mixing the
 * bundled Angular packages with the ones resolved from `node_modules` breaks
 * Angular's metadata lookups because the internal symbols differ between the
 * two copies.
 */

import 'zone.js/node';

import {enableProdMode, REQUEST} from '@angular/core';
import {APP_BASE_HREF} from '@angular/common';
import {renderModule} from '@angular/platform-server';

import {AppServerModule} from 'pages/oppia-root/app.server.module';

enableProdMode();

// From Angular 15 onwards the server builder appends its own
// `export {renderModule, ɵSERVER_CONTEXT}` to this entry point, so re-exporting
// `renderModule` here would be a duplicate export and break the build.
export {APP_BASE_HREF};
export {staticPageRoutes} from 'pages/oppia-root/static-page-routes';
export {AppServerModule} from 'pages/oppia-root/app.server.module';
export {AppServerModule as default} from 'pages/oppia-root/app.server.module';

/**
 * Renders one HTML document for the given URL.
 *
 * The build script calls this once per route and language. It lives in the
 * bundled server entry point so the renderer and the module share a single
 * copy of Angular, and so the `REQUEST` token used by the server language
 * initializer is the same one Angular sees.
 */
export const renderPage = (html: string, url: string): Promise<string> => {
  return renderModule(AppServerModule, {
    document: html,
    url,
    // renderModule validates the render URL against this list to avoid
    // server-side request forgery. The renderer only ever renders the local
    // static routes, so the URL's own host is the only one that needs to be
    // allowed.
    allowedHosts: [new URL(url).hostname],
    extraProviders: [{provide: REQUEST, useValue: new Request(url)}],
  });
};
