// Copyright 2021 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Browser module for the full application.
 */

import {NgModule, provideZoneChangeDetection} from '@angular/core';
import {
  AngularFireAuth,
  AngularFireAuthModule,
  USE_EMULATOR,
} from '@angular/fire/compat/auth';
import {AngularFireModule} from '@angular/fire/compat';
import {AuthService} from 'services/auth.service';

import {AppBrowserModule} from './app-browser.module';
import {AppRoutingModule} from './routing/app.routing.module';
import {OppiaRootComponent, OppiaRootModule} from './oppia-root.component';

export {toastrConfig} from './app-browser.module';

@NgModule({
  imports: [
    AppBrowserModule,
    AngularFireModule.initializeApp(AuthService.firebaseConfig),
    AngularFireAuthModule,
    OppiaRootModule,
    AppRoutingModule,
  ],
  bootstrap: [OppiaRootComponent],
  providers: [
    // Legacy feature modules update view state from asynchronous callbacks.
    provideZoneChangeDetection(),
    AngularFireAuth,
    {
      provide: USE_EMULATOR,
      useValue: AuthService.firebaseEmulatorConfig,
    },
  ],
})
export class AppModule {}
