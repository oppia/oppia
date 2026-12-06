// Copyright 2024 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Maintenance page root component.
 */

import {Component, OnInit, ChangeDetectionStrategy} from '@angular/core';

import {AppConstants} from 'app.constants';
import {PageHeadService} from 'services/page-head.service';

const MAINTENANCE_PAGE =
  AppConstants.PAGES_REGISTERED_WITH_FRONTEND.MAINTENANCE;

export const MAINTENANCE_PAGE_TITLE = MAINTENANCE_PAGE.TITLE;
export const MAINTENANCE_PAGE_META = MAINTENANCE_PAGE.META;

import {MaintenancePageShellComponent} from './maintenance-page-shell.component';

@Component({
  selector: 'oppia-maintenance-page-root',
  templateUrl: './maintenance-page-root.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [MaintenancePageShellComponent],
})
export class MaintenancePageRootComponent implements OnInit {
  constructor(private pageHeadService: PageHeadService) {}

  ngOnInit(): void {
    // The maintenance page is intentionally English-only, so its title and
    // meta tags do not depend on the selected site language.
    this.pageHeadService.updateTitleAndMetaTags(
      MAINTENANCE_PAGE_TITLE,
      MAINTENANCE_PAGE_META
    );
  }
}
