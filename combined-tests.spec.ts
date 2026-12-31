// Copyright 2019 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Main entry point for the Angular test target.
 *
 * This file initializes the Angular testing environment, sets up the
 * jasmine reporter, and explicitly discovers all spec files under
 * core/templates and extensions via require.context.
 */

// These polyfills are necessary to help the TestBed resolve parameters for
// ApplicationModule
// https://github.com/angular/angular/issues/29281

import 'reflect-metadata';
import 'zone.js/dist/zone';
import 'zone.js/dist/long-stack-trace-zone';
import 'zone.js/dist/proxy.js';
import 'zone.js/dist/sync-test';
import 'zone.js/dist/jasmine-patch';
import 'zone.js/dist/async-test';
import 'zone.js/dist/fake-async-test';
import {getTestBed} from '@angular/core/testing';
import {
  BrowserDynamicTestingModule,
  platformBrowserDynamicTesting,
} from '@angular/platform-browser-dynamic/testing';
import {AppConstants} from 'app.constants';
import {PageContextService} from 'services/page-context.service';

// Angular CLI 14 finds --include paths from sourceRoot and generates imports
// relative to this file. Keep both at the repository root so focused runs and
// coverage work for both core/templates and extensions.
// NOTE - These types are defined by taking
// https://webpack.js.org/guides/dependency-management/#context-module-api
// as a reference.
interface RequireContext {
  context: (
    directory: string,
    useSubdirectories: boolean,
    regExp: RegExp
  ) => Context;
}

interface Context {
  (request: Object): void;
  resolve: () => string;
  keys: () => Object[];
  id: string;
}

declare const require: RequireContext;

// First, initialize the Angular testing environment.
// Preserve Angular 12 teardown behavior during migration because enabling
// destroyAfterEach surfaces cross-spec state leakage in existing frontend
// tests; fixing that cleanup is tracked separately.
// TODO(#29027): Re-enable the default destroyAfterEach teardown after
// fixing specs that rely on shared TestBed/global state.
getTestBed().initTestEnvironment(
  BrowserDynamicTestingModule,
  platformBrowserDynamicTesting(),
  {teardown: {destroyAfterEach: false}}
);

// PageContextService keeps the current entity context and image save
// destination in static fields that survive TestBed resets, so a value set by
// one spec file can change the behavior of a later spec file (see #27555).
// Reset them before every test so that each test starts from a known state.
beforeEach(() => {
  PageContextService.customEntityContext = null;
  PageContextService.imageSaveDestination =
    AppConstants.IMAGE_SAVE_DESTINATION_SERVER;
});

// The CLI replaces this context with direct imports for focused test runs.
const context = require.context(
  './',
  true,
  /^\.\/(?:core\/templates|extensions)\/.*\.spec\.ts$/
);
context.keys().forEach(context);

jasmine.getEnv().addReporter({
  specDone: function (result) {
    // Specs that are being excluded when using fit or fdescribe will not
    // be reported.
    if (result.status !== 'excluded') {
      // eslint-disable-next-line no-console
      console.log('Spec: ' + result.fullName + ' has ' + result.status);
    }
  },
});
