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
 * @fileoverview Browser providers shared by the full and static page applications.
 */

import {
  HTTP_INTERCEPTORS,
  provideHttpClient,
  withInterceptorsFromDi,
  withXhr,
} from '@angular/common/http';
import {NgModule, inject, provideAppInitializer} from '@angular/core';

// Modules.
import {BrowserModule} from '@angular/platform-browser';
import {BrowserAnimationsModule} from '@angular/platform-browser/animations';

// Miscellaneous.
import {
  platformFeatureInitFactory,
  PlatformFeatureService,
} from 'services/platform-feature.service';
import {RequestInterceptor} from 'services/request-interceptor.service';
import {SessionInfoHttpInterceptorService} from 'services/session-info-http-interceptor.service';
import {CookieModule} from 'ngx-cookie';
import {ToastrModule} from 'ngx-toastr';
import {AppErrorHandlerProvider} from './app-error-handler';
import {I18nModule} from 'i18n/i18n.module';

// Config for ToastrModule (helps in flashing messages and alerts).
export const toastrConfig = {
  allowHtml: false,
  iconClasses: {
    error: 'toast-error',
    info: 'toast-info',
    success: 'toast-success',
    warning: 'toast-warning',
  },
  positionClass: 'toast-bottom-right',
  messageClass: 'toast-message e2e-test-toast-message',
  progressBar: false,
  tapToDismiss: true,
  titleClass: 'toast-title',
};

@NgModule({
  imports: [
    BrowserModule,
    BrowserAnimationsModule,
    CookieModule.forRoot(),
    I18nModule,
    ToastrModule.forRoot(toastrConfig),
  ],
  providers: [
    {
      provide: HTTP_INTERCEPTORS,
      useClass: RequestInterceptor,
      multi: true,
    },
    {
      provide: HTTP_INTERCEPTORS,
      useClass: SessionInfoHttpInterceptorService,
      multi: true,
    },
    provideAppInitializer(() => {
      const initializerFn = platformFeatureInitFactory(
        inject(PlatformFeatureService)
      );
      return initializerFn();
    }),
    AppErrorHandlerProvider,
    provideHttpClient(withXhr(), withInterceptorsFromDi()),
  ],
})
export class AppBrowserModule {}
