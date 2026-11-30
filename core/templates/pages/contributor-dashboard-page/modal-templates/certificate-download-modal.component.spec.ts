// Copyright 2022 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Unit tests for CertificateDownloadModalComponent.
 */

import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';
import {ChangeDetectorRef, NO_ERRORS_SCHEMA} from '@angular/core';

import {
  ComponentFixture,
  fakeAsync,
  flushMicrotasks,
  TestBed,
  tick,
  waitForAsync,
} from '@angular/core/testing';
import {NgbActiveModal} from '@ng-bootstrap/ng-bootstrap';
import {OppiaAngularRootComponent} from 'components/oppia-angular-root.component';
import {PageContextService} from 'services/page-context.service';
import {WrapTextWithEllipsisPipe} from 'filters/string-utility-filters/wrap-text-with-ellipsis.pipe';
import {CertificateDownloadModalComponent} from './certificate-download-modal.component';
import {ContributionAndReviewService} from '../services/contribution-and-review.service';
import {AlertsService} from 'services/alerts.service';
import {
  ContributorCertificateResponse,
  ContributorCertificateInfo,
} from '../services/contribution-and-review-backend-api.service';
import {HttpErrorResponse} from '@angular/common/http';
import {SiteAnalyticsService} from 'services/site-analytics.service';

class MockChangeDetectorRef {
  detectChanges(): void {}
}
class MockSiteAnalyticsService {
  registerDownloadContributorCertificateEvent(contributionType: string): void {}
}

describe('Contributor Certificate Download Modal Component', () => {
  let activeModal: NgbActiveModal;
  let httpTestingController: HttpTestingController;
  let fixture: ComponentFixture<CertificateDownloadModalComponent>;
  let component: CertificateDownloadModalComponent;
  let changeDetectorRef: MockChangeDetectorRef = new MockChangeDetectorRef();
  let contributionAndReviewService: ContributionAndReviewService;
  let alertsService: AlertsService;
  let siteAnalyticsService: SiteAnalyticsService;
  const certificateData: ContributorCertificateInfo = {
    from_date: '1 Jan 2022',
    to_date: '31 Oct 2022',
    team_lead: 'Test User',
    contribution_hours: 1.0,
    contribution_word_count: 300,
    language: 'Hindi',
    certificate_profile_name: 'test_name',
  };
  const certificateDataResponse: ContributorCertificateResponse = {
    certificate_data: certificateData,
  };
  const emptyCertificateDataResponse: ContributorCertificateResponse = {
    certificate_data: null,
  };

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      declarations: [
        CertificateDownloadModalComponent,
        WrapTextWithEllipsisPipe,
      ],
      providers: [
        NgbActiveModal,
        AlertsService,
        {
          provide: SiteAnalyticsService,
          useClass: MockSiteAnalyticsService,
        },
        {
          provide: ChangeDetectorRef,
          useValue: changeDetectorRef,
        },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
    OppiaAngularRootComponent.pageContextService =
      TestBed.inject(PageContextService);
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(CertificateDownloadModalComponent);
    component = fixture.componentInstance;
    component.suggestionType = 'translate_content';
    component.username = 'test_user';
    component.languageCode = 'hi';
    component.fromDate = '2022/01/01';
    component.toDate = '2022/12/31';
    component = fixture.componentInstance;
    httpTestingController = TestBed.inject(HttpTestingController);
    activeModal = TestBed.inject(NgbActiveModal);
    contributionAndReviewService = TestBed.inject(ContributionAndReviewService);
    alertsService = TestBed.inject(AlertsService);
    siteAnalyticsService = TestBed.inject(SiteAnalyticsService);
    fixture.detectChanges();
  });

  it('should download translation submitter certificate when available', () => {
    component.fromDate = '2022/01/01';
    component.toDate = '2022/10/31';
    spyOn(
      contributionAndReviewService,
      'downloadContributorCertificateAsync'
    ).and.returnValue(Promise.resolve(certificateDataResponse));
    spyOn(alertsService, 'addInfoMessage').and.stub();

    component.downloadCertificate();

    expect(component.errorsFound).toBe(false);
    expect(
      contributionAndReviewService.downloadContributorCertificateAsync
    ).toHaveBeenCalled();
  });

  it('should download translation submitter certificate with minutes', fakeAsync(() => {
    const certificateDataWithMinutes: ContributorCertificateInfo = {
      ...certificateData,
      contribution_hours: 0.15,
      contribution_word_count: 45,
    };
    const certificateDataWithMinutesResponse: ContributorCertificateResponse = {
      certificate_data: certificateDataWithMinutes,
    };
    component.fromDate = '2022/01/01';
    component.toDate = '2022/10/31';
    spyOn(
      contributionAndReviewService,
      'downloadContributorCertificateAsync'
    ).and.returnValue(Promise.resolve(certificateDataWithMinutesResponse));
    spyOn(alertsService, 'addInfoMessage').and.stub();

    component.downloadCertificate();
    flushMicrotasks();

    expect(component.errorsFound).toBe(false);
    expect(
      contributionAndReviewService.downloadContributorCertificateAsync
    ).toHaveBeenCalled();
  }));

  it('should download question submitter certificate when available', () => {
    component.fromDate = '2022/01/01';
    component.toDate = '2022/10/31';
    component.suggestionType = 'add_question';
    spyOn(
      contributionAndReviewService,
      'downloadContributorCertificateAsync'
    ).and.returnValue(Promise.resolve(certificateDataResponse));
    spyOn(alertsService, 'addInfoMessage').and.stub();

    component.downloadCertificate();

    expect(component.errorsFound).toBe(false);
    expect(
      contributionAndReviewService.downloadContributorCertificateAsync
    ).toHaveBeenCalled();
  });

  it('should register analytics event on successful certificate download', fakeAsync(() => {
    component.fromDate = '2022/01/01';
    component.toDate = '2022/10/31';
    spyOn(
      contributionAndReviewService,
      'downloadContributorCertificateAsync'
    ).and.returnValue(Promise.resolve(certificateDataResponse));
    spyOn(component, 'createCertificate').and.stub();
    const analyticsSpy = spyOn(
      siteAnalyticsService,
      'registerDownloadContributorCertificateEvent'
    );

    component.downloadCertificate();
    flushMicrotasks();

    expect(analyticsSpy).toHaveBeenCalledWith('translate_content');
  }));

  it('should register analytics event on successful certificate print', fakeAsync(() => {
    component.fromDate = '2022/01/01';
    component.toDate = '2022/10/31';
    spyOn(
      contributionAndReviewService,
      'downloadContributorCertificateAsync'
    ).and.returnValue(Promise.resolve(certificateDataResponse));
    spyOn(component, 'createCertificate').and.stub();
    const analyticsSpy = spyOn(
      siteAnalyticsService,
      'registerDownloadContributorCertificateEvent'
    );

    component.printCertificate();
    flushMicrotasks();

    expect(analyticsSpy).toHaveBeenCalledWith('translate_content');
  }));

  it('should not register analytics event when no certificate data', fakeAsync(() => {
    component.fromDate = '2022/01/01';
    component.toDate = '2022/10/31';
    spyOn(
      contributionAndReviewService,
      'downloadContributorCertificateAsync'
    ).and.returnValue(Promise.resolve(emptyCertificateDataResponse));
    const analyticsSpy = spyOn(
      siteAnalyticsService,
      'registerDownloadContributorCertificateEvent'
    );

    component.downloadCertificate();
    flushMicrotasks();

    expect(analyticsSpy).not.toHaveBeenCalled();
  }));

  it('should set max selectable date on both date pickers', () => {
    const dateInputs =
      fixture.nativeElement.querySelectorAll('input[type="date"]');

    expect(dateInputs.length).toBe(2);
    dateInputs.forEach((input: HTMLInputElement) => {
      expect(input.max).toBe(component.maxSelectableDate);
    });
  });

  // Formats a date the same way an <input type="date"> does (YYYY-MM-DD,
  // in local time).
  const toInputFormat = (date: Date): string => {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
  };

  it('should set errorsFound and errorMessage for To date in the future', () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    component.fromDate = '2023-10-01';
    component.toDate = toInputFormat(tomorrow);
    component.validateDate();
    expect(component.errorsFound).toBe(true);
    expect(component.errorMessage).toBe(
      "Please select a 'To' date that is not in the future."
    );
  });

  it('should show error for invalid to date', () => {
    const today = new Date();
    const tomorrow = new Date();
    tomorrow.setDate(today.getDate() + 1);
    component.fromDate = toInputFormat(today);
    component.toDate = toInputFormat(tomorrow);

    component.validateDate();

    expect(component.errorsFound).toBe(true);
    expect(component.errorMessage).toEqual(
      "Please select a 'To' date that is not in the future."
    );
  });

  it('should show error for no contributions found', fakeAsync(() => {
    component.fromDate = '2020/01/01';
    component.toDate = '2020/01/31';
    spyOn(
      contributionAndReviewService,
      'downloadContributorCertificateAsync'
    ).and.returnValue(Promise.resolve(emptyCertificateDataResponse));
    spyOn(alertsService, 'addInfoMessage').and.stub();

    component.downloadCertificate();

    flushMicrotasks();

    expect(component.errorsFound).toBe(true);
    expect(component.errorMessage).toEqual(
      'There are no contributions for the given date range.'
    );
  }));

  it('should show error for invalid date ranges', () => {
    const today = new Date();
    const tomorrow = new Date();
    tomorrow.setDate(today.getDate() + 1);
    component.fromDate = toInputFormat(tomorrow);
    component.toDate = toInputFormat(today);

    component.validateDate();

    expect(component.errorsFound).toBe(true);
    expect(component.errorMessage).toEqual('Invalid date range.');
  });

  it('should not show errors for valid dates', () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    component.fromDate = toInputFormat(yesterday);
    component.toDate = toInputFormat(yesterday);

    component.validateDate();

    expect(component.errorsFound).toBe(false);
    expect(component.errorMessage).toEqual('');
  });

  it('should allow the same From and To date', () => {
    component.fromDate = '2026-11-20';
    component.toDate = '2026-11-20';

    component.validateDate();

    expect(component.errorsFound).toBe(false);
    expect(component.errorMessage).toEqual('');
  });

  it('should allow today as the To date', () => {
    const today = toInputFormat(new Date());
    component.fromDate = today;
    component.toDate = today;

    component.validateDate();

    expect(component.errorsFound).toBe(false);
    expect(component.errorMessage).toEqual('');
  });

  it('should close', () => {
    spyOn(activeModal, 'close');
    component.close();
    expect(activeModal.close).toHaveBeenCalled();
  });

  it('should handle errors properly', fakeAsync(() => {
    const mockError = new HttpErrorResponse({error: {error: 'Error message'}});
    spyOn(
      contributionAndReviewService,
      'downloadContributorCertificateAsync'
    ).and.returnValue(Promise.reject(mockError));

    component.downloadCertificate();

    flushMicrotasks();

    expect(component.errorsFound).toBe(true);
    expect(component.isDownloading).toBe(false);
    expect(component.errorMessage).toBe('Error message');
  }));

  it('should throw error when canvas context is null', () => {
    spyOn(document, 'createElement').and.callFake(
      jasmine.createSpy('createElement').and.returnValue({
        width: 0,
        height: 0,
        getContext: (txt: string) => {
          return null;
        },
      })
    );

    expect(() => {
      component.createCertificate(certificateData);
      tick();
    }).toThrowError();
  });

  it('should print certificate when data is available', fakeAsync(() => {
    component.fromDate = '2022/01/01';
    component.toDate = '2022/10/31';
    spyOn(
      contributionAndReviewService,
      'downloadContributorCertificateAsync'
    ).and.returnValue(Promise.resolve(certificateDataResponse));
    spyOn(component, 'createCertificate');

    component.printCertificate();

    expect(component.isPrinting).toBe(true);
    expect(component.isCancelled).toBe(false);

    flushMicrotasks();

    expect(component.createCertificate).toHaveBeenCalledWith(
      certificateData,
      true
    );
    expect(component.isPrinting).toBe(false);
  }));

  it('should show error when printing with no contributions', fakeAsync(() => {
    component.fromDate = '2020/01/01';
    component.toDate = '2020/01/31';
    spyOn(
      contributionAndReviewService,
      'downloadContributorCertificateAsync'
    ).and.returnValue(Promise.resolve(emptyCertificateDataResponse));

    component.printCertificate();

    flushMicrotasks();

    expect(component.errorsFound).toBe(true);
    expect(component.errorMessage).toEqual(
      'There are no contributions for the given date range.'
    );
    expect(component.isPrinting).toBe(false);
  }));

  it('should handle errors in printCertificate', fakeAsync(() => {
    const mockError = new HttpErrorResponse({error: {error: 'Print error'}});
    spyOn(
      contributionAndReviewService,
      'downloadContributorCertificateAsync'
    ).and.returnValue(Promise.reject(mockError));

    component.printCertificate();

    flushMicrotasks();

    expect(component.errorsFound).toBe(true);
    expect(component.isPrinting).toBe(false);
    expect(component.errorMessage).toBe('Print error');
  }));

  it('should not proceed with print if cancelled', fakeAsync(() => {
    spyOn(
      contributionAndReviewService,
      'downloadContributorCertificateAsync'
    ).and.returnValue(Promise.resolve(certificateDataResponse));
    spyOn(component, 'createCertificate');

    component.printCertificate();
    component.close();

    flushMicrotasks();

    expect(component.isCancelled).toBe(true);
    expect(component.createCertificate).not.toHaveBeenCalled();
  }));

  it('should not proceed with download if cancelled', fakeAsync(() => {
    spyOn(
      contributionAndReviewService,
      'downloadContributorCertificateAsync'
    ).and.returnValue(Promise.resolve(certificateDataResponse));
    spyOn(component, 'createCertificate');

    component.downloadCertificate();
    component.close();

    flushMicrotasks();

    expect(component.isCancelled).toBe(true);
    expect(component.createCertificate).not.toHaveBeenCalled();
  }));

  it('should not show error if download is cancelled during error', fakeAsync(() => {
    const mockError = new HttpErrorResponse({error: {error: 'Network error'}});
    spyOn(
      contributionAndReviewService,
      'downloadContributorCertificateAsync'
    ).and.returnValue(Promise.reject(mockError));

    component.downloadCertificate();
    component.close();

    flushMicrotasks();

    expect(component.isCancelled).toBe(true);
    expect(component.errorsFound).toBe(false);
  }));

  it('should not show error if print is cancelled during error', fakeAsync(() => {
    const mockError = new HttpErrorResponse({error: {error: 'Network error'}});
    spyOn(
      contributionAndReviewService,
      'downloadContributorCertificateAsync'
    ).and.returnValue(Promise.reject(mockError));

    component.printCertificate();
    component.close();

    flushMicrotasks();

    expect(component.isCancelled).toBe(true);
    expect(component.errorsFound).toBe(false);
  }));

  it('should return true for isDownloadDisabled when downloading', () => {
    component.isDownloading = true;
    expect(component.isDownloadDisabled).toBe(true);
  });

  it('should return true for isDownloadDisabled when printing', () => {
    component.isPrinting = true;
    expect(component.isDownloadDisabled).toBe(true);
  });

  it('should return true for isDownloadDisabled when errors found', () => {
    component.errorsFound = true;
    expect(component.isDownloadDisabled).toBe(true);
  });

  it('should return true for isDownloadDisabled when dates are undefined', () => {
    component.fromDate = undefined as unknown as string;
    expect(component.isDownloadDisabled).toBe(true);
  });

  it('should return false for isDownloadDisabled when everything is valid', () => {
    component.isDownloading = false;
    component.isPrinting = false;
    component.errorsFound = false;
    component.fromDate = '2022/01/01';
    component.toDate = '2022/10/31';
    expect(component.isDownloadDisabled).toBe(false);
  });

  it('should set isCancelled to true when close is called', () => {
    spyOn(activeModal, 'close');
    expect(component.isCancelled).toBe(false);
    component.close();
    expect(component.isCancelled).toBe(true);
    expect(activeModal.close).toHaveBeenCalled();
  });

  it('should show error for invalid date range when fromDate is not set', () => {
    component.fromDate = '' as unknown as string;
    component.toDate = '2022/10/31';

    component.validateDate();

    expect(component.errorsFound).toBe(true);
    expect(component.errorMessage).toEqual('Invalid date range.');
  });

  it('should show error for invalid date range when toDate is not set', () => {
    component.fromDate = '2022/01/01';
    component.toDate = '' as unknown as string;

    component.validateDate();

    expect(component.errorsFound).toBe(true);
    expect(component.errorMessage).toEqual('Invalid date range.');
  });

  it('should return true for disableDownloadButton when toDate is undefined', () => {
    component.toDate = undefined as unknown as string;
    expect(component.disableDownloadButton()).toBe(true);
  });

  it('should trigger print flow when createCertificate is called with isPrinting true', fakeAsync(() => {
    const mockBlob = new Blob(['image'], {type: 'image/png'});
    const mockUrl = 'blob:mock-url';
    let capturedIframeOnload: () => void = () => {};
    const mockPrint = jasmine.createSpy('print');
    const mockIframe = {
      style: {display: ''},
      src: '',
      contentWindow: {print: mockPrint},
      set onload(fn: () => void) {
        capturedIframeOnload = fn;
      },
    };

    const mockCanvas = {
      width: 0,
      height: 0,
      getContext: () => ({
        fillStyle: '',
        fillRect: () => {},
        drawImage: () => {},
        font: '',
        textAlign: '',
        fillText: () => {},
        moveTo: () => {},
        lineTo: () => {},
        stroke: () => {},
        save: () => {},
        restore: () => {},
      }),
      toBlob: (cb: (blob: Blob | null) => void) => cb(mockBlob),
      toDataURL: () => '',
    };

    const mockImage = {
      set onload(fn: () => void) {
        fn();
      },
      src: '',
      width: 0,
      height: 0,
    };

    spyOn(document, 'createElement').and.callFake((tag: string) => {
      if (tag === 'canvas') {
        return mockCanvas as unknown as HTMLCanvasElement;
      }
      if (tag === 'iframe') {
        return mockIframe as unknown as HTMLIFrameElement;
      }
      return document.createElement(tag);
    });

    const originalImage = window.Image;
    (window as unknown as {Image: () => void}).Image = function () {
      return mockImage;
    };

    spyOn(URL, 'createObjectURL').and.returnValue(mockUrl);
    spyOn(URL, 'revokeObjectURL');
    spyOn(document.body, 'appendChild');
    spyOn(document.body, 'removeChild');

    component.createCertificate(certificateData, true);

    window.Image = originalImage;

    expect(URL.createObjectURL).toHaveBeenCalledWith(mockBlob);
    expect(document.body.appendChild).toHaveBeenCalled();

    // Trigger iframe.onload to cover the print and cleanup logic.
    expect(capturedIframeOnload).not.toBeNull();
    if (capturedIframeOnload) {
      capturedIframeOnload();
    }

    expect(mockPrint).toHaveBeenCalled();

    // Advance past the 1000ms setTimeout inside iframe.onload.
    tick(1000);

    expect(document.body.removeChild).toHaveBeenCalled();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith(mockUrl);
  }));

  it('should not throw error when toBlob returns null during print', () => {
    const mockCanvas = {
      width: 0,
      height: 0,
      getContext: () => ({
        fillStyle: '',
        fillRect: () => {},
        drawImage: () => {},
        font: '',
        textAlign: '',
        fillText: () => {},
        moveTo: () => {},
        lineTo: () => {},
        stroke: () => {},
        save: () => {},
        restore: () => {},
      }),
      toBlob: (cb: (blob: Blob | null) => void) => cb(null),
      toDataURL: () => '',
    };

    const mockImage = {
      set onload(fn: () => void) {
        fn();
      },
      src: '',
      width: 0,
      height: 0,
    };

    spyOn(document, 'createElement').and.callFake((tag: string) => {
      if (tag === 'canvas') {
        return mockCanvas as unknown as HTMLCanvasElement;
      }
      return document.createElement(tag);
    });

    const originalImage = window.Image;
    (window as unknown as {Image: () => void}).Image = function () {
      return mockImage;
    };

    spyOn(URL, 'createObjectURL');

    component.createCertificate(certificateData, true);

    window.Image = originalImage;

    expect(URL.createObjectURL).not.toHaveBeenCalled();
  });

  it('should draw updated three-line text for translation certificates', () => {
    const fillTextCalls: {text: string; x: number; y: number}[] = [];
    const mockCanvas = {
      width: 0,
      height: 0,
      getContext: () => ({
        fillStyle: '',
        fillRect: () => {},
        drawImage: () => {},
        font: '',
        textAlign: '',
        fillText: (text: string, x: number, y: number) => {
          fillTextCalls.push({text, x, y});
        },
        moveTo: () => {},
        lineTo: () => {},
        stroke: () => {},
        save: () => {},
        restore: () => {},
      }),
      toBlob: () => {},
      toDataURL: () => 'data:image/png;base64,',
    };

    // Mock Image so that assigning onload synchronously triggers the
    // callback. This is needed because the source code sets image.src
    // before image.onload, so the callback must fire on assignment.
    const mockImage = {
      set onload(fn: () => void) {
        fn();
      },
      src: '',
      width: 0,
      height: 0,
    };

    spyOn(document, 'createElement').and.callFake((tag: string) => {
      if (tag === 'canvas') {
        return mockCanvas as unknown as HTMLCanvasElement;
      }
      if (tag === 'a') {
        return {
          download: '',
          href: '',
          click: () => {},
        } as unknown as HTMLAnchorElement;
      }
      return document.createElement(tag);
    });

    // Override the global Image constructor.
    const originalImage = window.Image;
    (window as unknown as {Image: () => void}).Image = function () {
      return mockImage;
    };

    component.suggestionType = 'translate_content';
    component.createCertificate(certificateData);

    // Restore the original Image constructor.
    window.Image = originalImage;

    const drawnTexts = fillTextCalls.map(call => call.text);

    // Verify the inverted-pyramid text split for the updated certificate.
    expect(drawnTexts).toContain(
      "for their dedication and time in translating Oppia's " +
        'basic maths, science,'
    );
    expect(drawnTexts).toContain(
      'and financial literacy lessons to Hindi which will help our ' +
        'Hindi-speaking'
    );
    expect(drawnTexts).toContain('learners better understand the lessons.');
  });

  it('should draw reviewer wording for reviewer-only certificates', () => {
    const fillTextCalls: {text: string; x: number; y: number}[] = [];
    const mockCanvas = {
      width: 0,
      height: 0,
      getContext: () => ({
        fillStyle: '',
        fillRect: () => {},
        drawImage: () => {},
        font: '',
        textAlign: '',
        fillText: (text: string, x: number, y: number) => {
          fillTextCalls.push({text, x, y});
        },
        moveTo: () => {},
        lineTo: () => {},
        stroke: () => {},
        save: () => {},
        restore: () => {},
      }),
      toBlob: () => {},
      toDataURL: () => 'data:image/png;base64,',
    };

    const mockImage = {
      set onload(fn: () => void) {
        fn();
      },
      src: '',
      width: 0,
      height: 0,
    };

    spyOn(document, 'createElement').and.callFake((tag: string) => {
      if (tag === 'canvas') {
        return mockCanvas as unknown as HTMLCanvasElement;
      }
      if (tag === 'a') {
        return {
          download: '',
          href: '',
          click: () => {},
        } as unknown as HTMLAnchorElement;
      }
      return document.createElement(tag);
    });

    const originalImage = window.Image;
    (window as unknown as {Image: () => void}).Image = function () {
      return mockImage;
    };

    component.suggestionType = 'translate_content';
    component.createCertificate({
      ...certificateData,
      translated_word_count: 0,
      reviewed_word_count: 300,
    });

    window.Image = originalImage;

    const drawnTexts = fillTextCalls.map(call => call.text);
    expect(
      drawnTexts.some(text =>
        text.includes("reviewing Oppia's basic maths, science,")
      )
    ).toBe(true);
    expect(
      drawnTexts.some(text =>
        text.includes(
          'financial literacy lessons submitted by translators in Hindi'
        )
      )
    ).toBe(true);
    expect(
      drawnTexts.some(text => text.includes('words of reviewed content'))
    ).toBe(true);
  });

  it('should draw combined wording for translator+reviewer certificates', () => {
    const fillTextCalls: {text: string; x: number; y: number}[] = [];
    const mockCanvas = {
      width: 0,
      height: 0,
      getContext: () => ({
        fillStyle: '',
        fillRect: () => {},
        drawImage: () => {},
        font: '',
        textAlign: '',
        fillText: (text: string, x: number, y: number) => {
          fillTextCalls.push({text, x, y});
        },
        moveTo: () => {},
        lineTo: () => {},
        stroke: () => {},
        save: () => {},
        restore: () => {},
      }),
      toBlob: () => {},
      toDataURL: () => 'data:image/png;base64,',
    };

    const mockImage = {
      set onload(fn: () => void) {
        fn();
      },
      src: '',
      width: 0,
      height: 0,
    };

    spyOn(document, 'createElement').and.callFake((tag: string) => {
      if (tag === 'canvas') {
        return mockCanvas as unknown as HTMLCanvasElement;
      }
      if (tag === 'a') {
        return {
          download: '',
          href: '',
          click: () => {},
        } as unknown as HTMLAnchorElement;
      }
      return document.createElement(tag);
    });

    const originalImage = window.Image;
    (window as unknown as {Image: () => void}).Image = function () {
      return mockImage;
    };

    component.suggestionType = 'translate_content';
    component.createCertificate({
      ...certificateData,
      translated_word_count: 150,
      reviewed_word_count: 150,
    });

    window.Image = originalImage;

    const drawnTexts = fillTextCalls.map(call => call.text);
    expect(
      drawnTexts.some(text =>
        text.includes("translating and reviewing Oppia's")
      )
    ).toBe(true);
    expect(
      drawnTexts.some(text =>
        text.includes('financial literacy lessons in Hindi')
      )
    ).toBe(true);
    expect(
      drawnTexts.some(text =>
        text.includes('words of translated and reviewed content')
      )
    ).toBe(true);
  });

  it('should draw Translations Coordinator title below the signature', () => {
    const fillTextCalls: {text: string; x: number; y: number}[] = [];
    const mockCanvas = {
      width: 0,
      height: 0,
      getContext: () => ({
        fillStyle: '',
        fillRect: () => {},
        drawImage: () => {},
        font: '',
        textAlign: '',
        fillText: (text: string, x: number, y: number) => {
          fillTextCalls.push({text, x, y});
        },
        moveTo: () => {},
        lineTo: () => {},
        stroke: () => {},
        save: () => {},
        restore: () => {},
      }),
      toBlob: () => {},
      toDataURL: () => 'data:image/png;base64,',
    };

    const mockImage = {
      set onload(fn: () => void) {
        fn();
      },
      src: '',
      width: 0,
      height: 0,
    };

    spyOn(document, 'createElement').and.callFake((tag: string) => {
      if (tag === 'canvas') {
        return mockCanvas as unknown as HTMLCanvasElement;
      }
      if (tag === 'a') {
        return {
          download: '',
          href: '',
          click: () => {},
        } as unknown as HTMLAnchorElement;
      }
      return document.createElement(tag);
    });

    const originalImage = window.Image;
    (window as unknown as {Image: () => void}).Image = function () {
      return mockImage;
    };

    component.suggestionType = 'translate_content';
    component.createCertificate(certificateData);

    window.Image = originalImage;

    // Find the signature name and title calls.
    const signatureCall = fillTextCalls.find(
      call => call.text === certificateData.team_lead
    );
    const titleCall = fillTextCalls.find(
      call => call.text === 'Translations Coordinator'
    );

    expect(signatureCall).toBeDefined();
    expect(titleCall).toBeDefined();

    if (signatureCall && titleCall) {
      // The title should be drawn 20px below the signature name
      // (name is at linePosition - 25, title is at linePosition - 5).
      expect(titleCall.y).toBe(signatureCall.y + 20);
      // Both should share the same X coordinate (SIGNATURE_BASE_COORDINATE).
      expect(titleCall.x).toBe(signatureCall.x);
    }
  });

  it('should display singular minute for exactly 1 minute of contribution', () => {
    const fillTextCalls: {text: string; x: number; y: number}[] = [];
    const mockCanvas = {
      width: 0,
      height: 0,
      getContext: () => ({
        fillStyle: '',
        fillRect: () => {},
        drawImage: () => {},
        font: '',
        textAlign: '',
        fillText: (text: string, x: number, y: number) => {
          fillTextCalls.push({text, x, y});
        },
        moveTo: () => {},
        lineTo: () => {},
        stroke: () => {},
        save: () => {},
        restore: () => {},
      }),
      toBlob: () => {},
      toDataURL: () => 'data:image/png;base64,',
    };

    const mockImage = {
      set onload(fn: () => void) {
        fn();
      },
      src: '',
      width: 0,
      height: 0,
    };

    spyOn(document, 'createElement').and.callFake((tag: string) => {
      if (tag === 'canvas') {
        return mockCanvas as unknown as HTMLCanvasElement;
      }
      if (tag === 'a') {
        return {
          download: '',
          href: '',
          click: () => {},
        } as unknown as HTMLAnchorElement;
      }
      return document.createElement(tag);
    });

    const originalImage = window.Image;
    (window as unknown as {Image: () => void}).Image = function () {
      return mockImage;
    };

    // 1/60 hours = exactly 1 minute.
    const oneMinuteData: ContributorCertificateInfo = {
      ...certificateData,
      contribution_hours: 1 / 60,
    };
    component.suggestionType = 'translate_content';
    component.createCertificate(oneMinuteData);

    window.Image = originalImage;

    const drawnTexts = fillTextCalls.map(call => call.text);
    const timeText = drawnTexts.find(text => text.includes('1 minute'));

    expect(timeText).toBeDefined();
    // Should say "1 minute" not "1 minutes".
    expect(timeText).toContain('1 minute of service');
  });

  it('should not draw Translations Coordinator title on question certificates', () => {
    const fillTextCalls: {text: string; x: number; y: number}[] = [];
    const mockCanvas = {
      width: 0,
      height: 0,
      getContext: () => ({
        fillStyle: '',
        fillRect: () => {},
        drawImage: () => {},
        font: '',
        textAlign: '',
        fillText: (text: string, x: number, y: number) => {
          fillTextCalls.push({text, x, y});
        },
        moveTo: () => {},
        lineTo: () => {},
        stroke: () => {},
        save: () => {},
        restore: () => {},
      }),
      toBlob: () => {},
      toDataURL: () => 'data:image/png;base64,',
    };

    const mockImage = {
      set onload(fn: () => void) {
        fn();
      },
      src: '',
      width: 0,
      height: 0,
    };

    spyOn(document, 'createElement').and.callFake((tag: string) => {
      if (tag === 'canvas') {
        return mockCanvas as unknown as HTMLCanvasElement;
      }
      if (tag === 'a') {
        return {
          download: '',
          href: '',
          click: () => {},
        } as unknown as HTMLAnchorElement;
      }
      return document.createElement(tag);
    });

    const originalImage = window.Image;
    (window as unknown as {Image: () => void}).Image = function () {
      return mockImage;
    };

    component.suggestionType = 'add_question';
    component.createCertificate(certificateData);

    window.Image = originalImage;

    const drawnTexts = fillTextCalls.map(call => call.text);

    // The title should NOT appear on question certificates.
    expect(drawnTexts).not.toContain('Translations Coordinator');

    // The signature name should still be drawn.
    expect(drawnTexts).toContain(certificateData.team_lead);
  });

  afterEach(() => {
    httpTestingController.verify();
  });
});
