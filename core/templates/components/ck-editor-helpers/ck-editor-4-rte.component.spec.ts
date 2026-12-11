// Copyright 2020 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Tests for lazy initialization of the rich-text editor.
 */

import {provideHttpClient} from '@angular/common/http';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {CkEditor4RteComponent} from './ck-editor-4-rte.component';
import {CkEditorInitializerService} from './ck-editor-4-widgets.initializer';

describe('CkEditor4RteComponent', () => {
  let fixture: ComponentFixture<CkEditor4RteComponent>;
  let initialize: jasmine.Spy;
  let finishLoading: () => void;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [CkEditor4RteComponent],
      providers: [provideHttpClient()],
    }).overrideTemplate(CkEditor4RteComponent, '');
    fixture = TestBed.createComponent(CkEditor4RteComponent);
    initialize = spyOn(
      CkEditorInitializerService,
      'ckEditorInitializer'
    ).and.returnValue(
      new Promise<void>(resolve => {
        finishLoading = resolve;
      })
    );
  });

  it('should hide a newly mounted editor while CKEditor loads', async () => {
    const host: HTMLElement = fixture.nativeElement;
    const initialization = fixture.componentInstance.ngAfterViewInit();

    expect(initialize).toHaveBeenCalledTimes(1);
    expect(host.style.display).toBe('none');
    expect(host.nextElementSibling?.textContent).toBe('Loading...');

    // Closing the dialog must clean up the loading indicator and prevent
    // the pending initialization from touching the destroyed editor.
    fixture.destroy();
    expect(host.nextElementSibling).toBeNull();
    finishLoading();
    await initialization;
  });

  it('should skip loading CKEditor for an invalid editor configuration', async () => {
    fixture.componentInstance.configError = 'Invalid configuration';

    await fixture.componentInstance.ngAfterViewInit();

    expect(initialize).not.toHaveBeenCalled();
  });
});
