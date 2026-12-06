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
 * @fileoverview Browser bootstrap for the prerendered static pages.
 */

import {Component, NgModule, OnInit} from '@angular/core';
import {provideClientHydration} from '@angular/platform-browser';
import {RouterModule} from '@angular/router';

import {MaintenancePageModule} from 'pages/maintenance-page/maintenance-page.module';
import {TermsPageModule} from 'pages/terms-page/terms-page.module';
import {WindowRef} from 'services/contextual/window-ref.service';

import {AppBrowserModule} from './app-browser.module';
import {OppiaRootComponent, OppiaRootModule} from './oppia-root.component';
import {staticPageRoutes} from './static-page-routes';

@Component({
  selector: 'oppia-load-full-app',
  template: '',
  standalone: false,
})
export class LoadFullAppComponent implements OnInit {
  constructor(private windowRef: WindowRef) {}

  ngOnInit(): void {
    // The router has already updated the URL. A document navigation lets the
    // server choose the appropriate shell for the destination.
    this.windowRef.nativeWindow.location.reload();
  }
}

@NgModule({
  imports: [
    AppBrowserModule,
    OppiaRootModule,
    RouterModule.forRoot(
      [...staticPageRoutes, {path: '**', component: LoadFullAppComponent}],
      {
        initialNavigation: 'enabledBlocking',
        urlUpdateStrategy: 'eager',
      }
    ),
    TermsPageModule,
    MaintenancePageModule,
  ],
  declarations: [LoadFullAppComponent],
  bootstrap: [OppiaRootComponent],
  providers: [provideClientHydration()],
})
export class StaticPagesBrowserModule {}
