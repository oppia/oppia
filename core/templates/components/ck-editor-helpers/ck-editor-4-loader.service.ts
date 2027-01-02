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
 * @fileoverview Service that loads CKEditor on demand and registers the
 * Oppia rich-text component plugins with it, so that pages without an
 * editor do not download or run CKEditor.
 */

import {Injectable, NgZone} from '@angular/core';

import {HtmlEscaperService} from 'services/html-escaper.service';
import {PageContextService} from 'services/page-context.service';
import {
  CkEditorInitializerService,
  RteHelperService,
} from './ck-editor-4-widgets.initializer';

@Injectable({
  providedIn: 'root',
})
export class CkEditorLoaderService {
  private loadPromise: Promise<void> | null = null;

  constructor(
    private htmlEscaperService: HtmlEscaperService,
    private ngZone: NgZone,
    private pageContextService: PageContextService
  ) {}

  /**
   * Loads CKEditor the first time it is called and registers the rich-text
   * component plugins with it. Later calls return the same promise.
   *
   * @param rteHelperService The RteHelperService of the current page,
   *     used to open the rich-text component customization modals.
   */
  load(rteHelperService: RteHelperService): Promise<void> {
    if (this.loadPromise === null) {
      this.loadPromise = this.importCkEditor()
        .then(() => {
          this.ngZone.runOutsideAngular(() => {
            CkEditorInitializerService.ckEditorInitializer(
              rteHelperService,
              this.htmlEscaperService,
              this.pageContextService,
              this.ngZone
            );
          });
        })
        .catch((error: unknown) => {
          // Allow a later call to retry if loading failed.
          this.loadPromise = null;
          throw error;
        });
    }
    return this.loadPromise;
  }

  /**
   * Imports the CKEditor library. This is a separate method so that tests
   * can replace the import.
   */
  importCkEditor(): Promise<unknown> {
    return import('third-party-imports/ckeditor.import');
  }
}
