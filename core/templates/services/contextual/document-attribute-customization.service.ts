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
 * @fileoverview Service to add custom attributes to the <html> element.
 */

import {Inject, Injectable, DOCUMENT} from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class DocumentAttributeCustomizationService {
  constructor(@Inject(DOCUMENT) private document: Document) {}

  addAttribute(attribute: string, value: string): void {
    // DOCUMENT is provided by Angular on both the browser and the server, so
    // this service remains usable while rendering the lightweight pages with
    // Angular SSR.
    this.document.documentElement.setAttribute(attribute, value);
  }
}
