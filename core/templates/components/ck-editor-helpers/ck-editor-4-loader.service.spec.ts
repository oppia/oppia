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
 * @fileoverview Unit tests for CkEditorLoaderService.
 */

import {HttpClientTestingModule} from '@angular/common/http/testing';
import {TestBed} from '@angular/core/testing';

import {CkEditorLoaderService} from './ck-editor-4-loader.service';
import {
  CkEditorInitializerService,
  RteHelperService,
} from './ck-editor-4-widgets.initializer';

describe('CkEditorLoaderService', () => {
  let ckEditorLoaderService: CkEditorLoaderService;
  const rteHelperService = {} as RteHelperService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
    });
    ckEditorLoaderService = TestBed.inject(CkEditorLoaderService);
  });

  it('should load CKEditor and register the plugins only once', async () => {
    const importSpy = spyOn(
      ckEditorLoaderService,
      'importCkEditor'
    ).and.returnValue(Promise.resolve());
    const initializerSpy = spyOn(
      CkEditorInitializerService,
      'ckEditorInitializer'
    );

    const firstLoad = ckEditorLoaderService.load(rteHelperService);
    const secondLoad = ckEditorLoaderService.load(rteHelperService);
    expect(secondLoad).toBe(firstLoad);
    await firstLoad;

    expect(importSpy).toHaveBeenCalledTimes(1);
    expect(initializerSpy).toHaveBeenCalledTimes(1);
    expect(initializerSpy.calls.mostRecent().args[0]).toBe(rteHelperService);
  });

  it('should allow loading again after a failed load', async () => {
    const importSpy = spyOn(
      ckEditorLoaderService,
      'importCkEditor'
    ).and.returnValues(
      Promise.reject(new Error('Failed to load')),
      Promise.resolve()
    );
    const initializerSpy = spyOn(
      CkEditorInitializerService,
      'ckEditorInitializer'
    );

    await expectAsync(
      ckEditorLoaderService.load(rteHelperService)
    ).toBeRejectedWithError('Failed to load');
    await ckEditorLoaderService.load(rteHelperService);

    expect(importSpy).toHaveBeenCalledTimes(2);
    expect(initializerSpy).toHaveBeenCalledTimes(1);
  });

  it('should import the CKEditor library', async () => {
    await ckEditorLoaderService.importCkEditor();

    expect(typeof CKEDITOR).not.toBe('undefined');
  });
});
