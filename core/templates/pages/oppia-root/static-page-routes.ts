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

import {Route} from '@angular/router';
import {AppConstants} from 'app.constants';
import {MaintenancePageRootComponent} from 'pages/maintenance-page/maintenance-page-root.component';
import {TermsPageRootComponent} from 'pages/terms-page/terms-page-root.component';

export const staticPageRoutes: Route[] = [
  {
    path: AppConstants.PAGES_REGISTERED_WITH_FRONTEND.TERMS.ROUTE,
    component: TermsPageRootComponent,
  },
  {
    path: AppConstants.PAGES_REGISTERED_WITH_FRONTEND.MAINTENANCE.ROUTE,
    component: MaintenancePageRootComponent,
  },
];
