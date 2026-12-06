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
 * This file initializes the Angular testing environment and adds a Jasmine
 * reporter that logs each spec result.
 */

// These polyfills are necessary to help the TestBed resolve parameters for
// ApplicationModule
// https://github.com/angular/angular/issues/29281

import 'reflect-metadata';
import {getTestBed, TestBed} from '@angular/core/testing';
import {provideZoneChangeDetection} from '@angular/core';
import {
  BrowserDynamicTestingModule,
  platformBrowserDynamicTesting,
} from '@angular/platform-browser-dynamic/testing';
import {AppConstants} from 'app.constants';
import {PageContextService} from 'services/page-context.service';

// First, initialize the Angular testing environment.
getTestBed().initTestEnvironment(
  BrowserDynamicTestingModule,
  platformBrowserDynamicTesting(),
  {
    teardown: {destroyAfterEach: false},
  }
);

// Angular 21 makes the TestBed zoneless by default. The application still uses
// zone-based change detection (it bootstraps an NgModule that imports
// BrowserModule), so tests must opt back into zones to keep matching production
// behavior. Without this, state mutations that happen inside plain promises are
// not picked up by change detection, which breaks async specs.
beforeEach(() => {
  TestBed.configureTestingModule({
    providers: [provideZoneChangeDetection()],
  });
});

// PageContextService keeps the current entity context and image save
// destination in static fields that survive TestBed resets, so a value set by
// one spec file can change the behavior of a later spec file (see #27555).
// Reset them before every test so that each test starts from a known state.
beforeEach(() => {
  PageContextService.customEntityContext = null;
  PageContextService.imageSaveDestination =
    AppConstants.IMAGE_SAVE_DESTINATION_SERVER;
});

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
