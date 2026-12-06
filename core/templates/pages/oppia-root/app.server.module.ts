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
 * @fileoverview Angular module used to render the static pages on the server.
 *
 * The browser always boots the full `AppModule`. This module exists only to
 * prerender `/terms` and `/maintenance`, so it deliberately avoids `AppModule`
 * dependencies (Firebase, Toastr, HTTP interceptors) that either need a
 * browser or would change the rendered output.
 */

import {readFileSync} from 'fs';
import {join} from 'path';
import {firstValueFrom, Observable, of} from 'rxjs';

import {
  DOCUMENT,
  inject,
  NgModule,
  provideAppInitializer,
  REQUEST,
} from '@angular/core';
import {provideHttpClient, withInterceptorsFromDi} from '@angular/common/http';
import {provideClientHydration} from '@angular/platform-browser';
import {ServerModule} from '@angular/platform-server';
import {RouterModule} from '@angular/router';
import {TranslateLoader, TranslateService} from '@ngx-translate/core';
import {CookieModule} from 'ngx-cookie';

import {AppConstants} from 'app.constants';
import {I18nModule} from 'i18n/i18n.module';
import {MaintenancePageModule} from 'pages/maintenance-page/maintenance-page.module';
import {TermsPageModule} from 'pages/terms-page/terms-page.module';
import {I18nLanguageCodeService} from 'services/i18n-language-code.service';
import {
  platformFeatureInitFactory,
  PlatformFeatureService,
} from 'services/platform-feature.service';

import {OppiaRootComponent, OppiaRootModule} from './oppia-root.component';

import {staticPageRoutes} from './static-page-routes';

/**
 * Reads translations from disk. The browser build loads them over HTTP, which
 * is not available while prerendering, so the server uses the same JSON files
 * directly from the build output (falling back to the source tree).
 */
export class ServerTranslateLoader implements TranslateLoader {
  private readonly translationDirectories: string[] = [
    join(process.cwd(), 'build', 'browser', 'assets', 'i18n'),
    join(process.cwd(), 'assets', 'i18n'),
  ];

  getTranslation(lang: string): Observable<Record<string, string>> {
    // English is the base language, so merge it first and let the requested
    // language override it. This keeps the shell fully translated even when a
    // particular key has not been translated yet.
    const baseTranslations = this.readTranslations(
      AppConstants.DEFAULT_LANGUAGE_CODE
    );
    if (lang === AppConstants.DEFAULT_LANGUAGE_CODE) {
      return of(baseTranslations);
    }
    return of({...baseTranslations, ...this.readTranslations(lang)});
  }

  private readTranslations(lang: string): Record<string, string> {
    for (const directory of this.translationDirectories) {
      try {
        const contents = readFileSync(join(directory, `${lang}.json`), 'utf-8');
        return JSON.parse(contents) as Record<string, string>;
      } catch (error) {
        // Try the next location; the build output is not present in every
        // environment (for example when running the renderer from source).
      }
    }
    return {};
  }
}

/**
 * Applies the `?lang=` query parameter to the server render. This mirrors the
 * browser's `I18nService` without touching cookies, storage or the history API.
 */
export const initializeServerLanguage = (): Promise<void> => {
  const request = inject(REQUEST, {optional: true});
  const translateService = inject(TranslateService);
  const i18nLanguageCodeService = inject(I18nLanguageCodeService);
  const document = inject(DOCUMENT);

  const languageCode = getRequestedLanguage(request);
  i18nLanguageCodeService.setI18nLanguageCode(languageCode);
  document.documentElement.setAttribute('lang', languageCode);
  document.documentElement.setAttribute(
    'dir',
    i18nLanguageCodeService.isLanguageRTL(languageCode) ? 'rtl' : 'ltr'
  );

  return firstValueFrom(translateService.use(languageCode)).then(
    () => undefined
  );
};

const getRequestedLanguage = (request: Request | null): string => {
  const defaultLanguageCode = AppConstants.DEFAULT_LANGUAGE_CODE;
  if (!request || !request.url) {
    return defaultLanguageCode;
  }
  const requestedLanguageCode = new URL(request.url).searchParams.get('lang');
  const isSupported = AppConstants.SUPPORTED_SITE_LANGUAGES.some(
    languageInfo => languageInfo.id === requestedLanguageCode
  );
  return isSupported && requestedLanguageCode
    ? requestedLanguageCode
    : defaultLanguageCode;
};

@NgModule({
  imports: [
    ServerModule,
    CookieModule.forRoot(),
    OppiaRootModule,
    RouterModule.forRoot(staticPageRoutes),
    I18nModule,
    TermsPageModule,
    MaintenancePageModule,
  ],
  bootstrap: [OppiaRootComponent],
  providers: [
    provideClientHydration(),
    // The root module's own providers override the HTTP loader that
    // `I18nModule` provides for the browser.
    {provide: TranslateLoader, useClass: ServerTranslateLoader},
    provideAppInitializer(initializeServerLanguage),
    provideAppInitializer(() => {
      const initializerFn = platformFeatureInitFactory(
        inject(PlatformFeatureService)
      );
      return initializerFn();
    }),
    provideHttpClient(withInterceptorsFromDi()),
  ],
})
export class AppServerModule {}
