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
 * @fileoverview Module for the terms page.
 */

import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {MatCardModule} from '@angular/material/card';
import {TranslateModule} from '@ngx-translate/core';

import {BaseModule} from 'base-components/base.module';
import {TermsPageComponent} from 'pages/terms-page/terms-page.component';
import {TermsPageRootComponent} from './terms-page-root.component';
import {TermsPageRoutingModule} from './terms-page-routing.module';

@NgModule({
  imports: [
    BaseModule,
    CommonModule,
    MatCardModule,
    TermsPageRoutingModule,
    TranslateModule,
  ],
  declarations: [TermsPageComponent, TermsPageRootComponent],
  exports: [TermsPageComponent, TermsPageRootComponent],
})
export class TermsPageModule {}
