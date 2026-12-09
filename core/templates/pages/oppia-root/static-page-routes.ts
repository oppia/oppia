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
 * @fileoverview Routes shared by the static page renderer and browser module.
 */

import {LoadChildrenCallback, Route} from '@angular/router';
import {AppConstants} from 'app.constants';

type StaticPageKey = (typeof AppConstants.PRERENDERED_PAGE_KEYS)[number];

const pageLoaders: Record<StaticPageKey, LoadChildrenCallback> = {
  TERMS: () =>
    import('pages/terms-page/terms-page.module').then(m => m.TermsPageModule),
  MAINTENANCE: () =>
    import('pages/maintenance-page/maintenance-page.module').then(
      m => m.MaintenancePageModule
    ),
};

export const staticPageRoutes: Route[] = AppConstants.PRERENDERED_PAGE_KEYS.map(
  key => ({
    path: AppConstants.PAGES_REGISTERED_WITH_FRONTEND[key].ROUTE,
    loadChildren: pageLoaders[key],
  })
);
