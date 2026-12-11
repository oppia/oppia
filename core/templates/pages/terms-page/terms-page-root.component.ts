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
 * @fileoverview Root component for Terms Page.
 */

import {
  Component,
  OnDestroy,
  OnInit,
  ChangeDetectionStrategy,
} from '@angular/core';
import {TranslateService} from '@ngx-translate/core';
import {Subscription} from 'rxjs';

import {AppConstants} from 'app.constants';
import {PageHeadService} from 'services/page-head.service';

// The terms body is still authored in English, but the document title is
// translated so the page metadata matches the selected site language.
const TERMS_PAGE = AppConstants.PAGES_REGISTERED_WITH_FRONTEND.TERMS;

export const TERMS_PAGE_TITLE = TERMS_PAGE.TITLE;
export const TERMS_PAGE_META = TERMS_PAGE.META;

import {TermsPageShellComponent} from './terms-page-shell.component';

@Component({
  selector: 'oppia-terms-page-root',
  templateUrl: './terms-page-root.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [TermsPageShellComponent],
})
export class TermsPageRootComponent implements OnInit, OnDestroy {
  private langChangeSubscription: Subscription = new Subscription();

  constructor(
    private pageHeadService: PageHeadService,
    private translateService: TranslateService
  ) {}

  ngOnInit(): void {
    this.updateTitleAndMetaTags();
    // The server renders with the requested language already active. On the
    // browser, the language can still change afterwards (for example when the
    // user picks a new site language), so keep the metadata in sync.
    this.langChangeSubscription = this.translateService.onLangChange.subscribe(
      () => {
        this.updateTitleAndMetaTags();
      }
    );
  }

  ngOnDestroy(): void {
    this.langChangeSubscription.unsubscribe();
  }

  private updateTitleAndMetaTags(): void {
    this.pageHeadService.updateTitleAndMetaTags(
      this.translateService.instant(TERMS_PAGE.TITLE),
      TERMS_PAGE.META
    );
  }
}
