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
 * @fileoverview Unit tests for RefresherExplorationConfirmationModalComponent.
 */

import {HttpClientTestingModule} from '@angular/common/http/testing';
import {
  ComponentFixture,
  fakeAsync,
  flushMicrotasks,
  TestBed,
  waitForAsync,
} from '@angular/core/testing';
import {NgbActiveModal} from '@ng-bootstrap/ng-bootstrap';
import {TranslateService} from '@ngx-translate/core';
import {MockTranslateService} from '../../../../components/forms/schema-based-editors/integration-tests/schema-based-editors.integration.spec';
import {UrlInterpolationService} from '../../../../domain/utilities/url-interpolation.service';
import {UrlService} from '../../../../services/contextual/url.service';
import {WindowRef} from '../../../../services/contextual/window-ref.service';
import {RefresherExplorationConfirmationModal} from './refresher-exploration-confirmation-modal.component';
import {MockTranslatePipe} from '../../../../tests/unit-test-utils';
import {PageContextService} from '../../../../services/page-context.service';

describe('Refresher Exploration Confirmation Modal', () => {
  let fixture: ComponentFixture<RefresherExplorationConfirmationModal>;
  let componentInstance: RefresherExplorationConfirmationModal;
  let collectionId: string = 'test_id';
  let mockUrlService: MockUrlService;
  let pageContextService: PageContextService;
  let ngbActiveModal: NgbActiveModal;
  let windowRef: WindowRef;

  class MockUrlService {
    getUrlParams(): object {
      return {collection_id: collectionId};
    }

    getQueryFieldValuesAsList(feildName: string): string[] {
      return ['parent_id_1', 'parent_id_2'];
    }

    getPathname(): string {
      return 'path_name';
    }

    addField(url: string, fieldname: string, fieldvalue: string) {}
  }

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      declarations: [MockTranslatePipe, RefresherExplorationConfirmationModal],
      providers: [
        WindowRef,
        PageContextService,
        UrlInterpolationService,
        {
          provide: UrlService,
          useClass: MockUrlService,
        },
        NgbActiveModal,
        {
          provide: TranslateService,
          useClass: MockTranslateService,
        },
      ],
    });
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(RefresherExplorationConfirmationModal);
    componentInstance = fixture.componentInstance;
    componentInstance.refresherExplorationId = 'test_id';
    mockUrlService = TestBed.inject(UrlService);
    windowRef = TestBed.inject(WindowRef);
    ngbActiveModal = TestBed.inject(NgbActiveModal);
    pageContextService = TestBed.inject(PageContextService);
    spyOn(pageContextService, 'getExplorationId').and.returnValue('test_id');
  });

  it('should create', () => {
    expect(componentInstance).toBeDefined();
  });

  it('should confirm redirect', fakeAsync(() => {
    const callbackSpy = jasmine
      .createSpy('confirmRedirectCallback')
      .and.returnValue(Promise.resolve());
    componentInstance.confirmRedirectCallback = callbackSpy;
    spyOn(mockUrlService, 'addField').and.callFake(() => 'redirect_url');
    spyOn(windowRef.nativeWindow, 'open');
    spyOn(ngbActiveModal, 'close');

    componentInstance.confirmRedirect();
    flushMicrotasks();

    expect(callbackSpy).toHaveBeenCalled();
    expect(mockUrlService.addField).toHaveBeenCalledTimes(4);
    expect(windowRef.nativeWindow.open).toHaveBeenCalledWith(
      'redirect_url',
      '_self'
    );
    expect(ngbActiveModal.close).toHaveBeenCalled();
  }));

  it('should wait for the callback to finish before redirecting', fakeAsync(() => {
    let finishCallback!: () => void;
    componentInstance.confirmRedirectCallback = () =>
      new Promise<void>(resolve => {
        finishCallback = resolve;
      });
    spyOn(mockUrlService, 'addField');
    spyOn(windowRef.nativeWindow, 'open');
    spyOn(ngbActiveModal, 'close');

    componentInstance.confirmRedirect();
    flushMicrotasks();

    // The modal is closed straight away, but the page must not be redirected
    // while the callback is still pending.
    expect(ngbActiveModal.close).toHaveBeenCalled();
    expect(windowRef.nativeWindow.open).not.toHaveBeenCalled();

    finishCallback();
    flushMicrotasks();

    expect(windowRef.nativeWindow.open).toHaveBeenCalledTimes(1);
  }));

  it('should still redirect when the callback fails', fakeAsync(() => {
    componentInstance.confirmRedirectCallback = () =>
      Promise.reject(new Error('Request failed'));
    spyOn(mockUrlService, 'addField');
    spyOn(windowRef.nativeWindow, 'open');
    spyOn(ngbActiveModal, 'close');

    componentInstance.confirmRedirect();
    flushMicrotasks();

    expect(windowRef.nativeWindow.open).toHaveBeenCalledTimes(1);
  }));
});
