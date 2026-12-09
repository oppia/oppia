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
 * @fileoverview Tests for lazy navigation to prerendered pages.
 */

import {TestBed} from '@angular/core/testing';
import {
  provideRouter,
  Route,
  RouteConfigLoadStart,
  Router,
} from '@angular/router';
import {AppConstants} from 'app.constants';
import {staticPageRoutes} from './static-page-routes';

describe('Static page routes', () => {
  for (const key of AppConstants.PRERENDERED_PAGE_KEYS) {
    const path = AppConstants.PAGES_REGISTERED_WITH_FRONTEND[key].ROUTE;

    it('should load only the requested page module for /' + path, async () => {
      TestBed.configureTestingModule({
        providers: [provideRouter(staticPageRoutes)],
      });
      const router = TestBed.inject(Router);
      const loadedRoutes: Route[] = [];
      const subscription = router.events.subscribe(event => {
        if (event instanceof RouteConfigLoadStart) {
          loadedRoutes.push(event.route);
        }
      });

      expect(await router.navigateByUrl('/' + path)).toBeTrue();
      expect(loadedRoutes.map(route => route.path)).toEqual([path]);
      subscription.unsubscribe();
    });
  }
});
