// Copyright 2026 The Oppia Authors. All Rights Reserved.
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//      http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

/**
 * @fileoverview Unit tests for certificate offering available page component.
 */

import {ComponentFixture, TestBed} from '@angular/core/testing';
import {NO_ERRORS_SCHEMA} from '@angular/core';
import {By} from '@angular/platform-browser';
import {RouterLink} from '@angular/router';
import {RouterTestingModule} from '@angular/router/testing';

import {AvailableCertificateAssessmentOfferingData} from 'domain/certificate-assessment/certificate-assessment.model';
import {CertificateAssessmentOfferingBackendApiService} from 'domain/certificate-assessment/certificate-assessment-offering-backend-api.service';
import {AlertsService} from 'services/alerts.service';
import {AvailableCertificateOfferingPageComponent} from './certificate-offering-available-page.component';
import {MockTranslatePipe} from 'tests/unit-test-utils';

describe('AvailableCertificateOfferingPageComponent', () => {
  let component: AvailableCertificateOfferingPageComponent;
  let fixture: ComponentFixture<AvailableCertificateOfferingPageComponent>;
  let certificateAssessmentOfferingBackendApiService: jasmine.SpyObj<CertificateAssessmentOfferingBackendApiService>;
  let alertsService: jasmine.SpyObj<AlertsService>;

  beforeEach(async () => {
    certificateAssessmentOfferingBackendApiService = jasmine.createSpyObj(
      'CertificateAssessmentOfferingBackendApiService',
      ['getAvailableCertificateOfferingsForClassroomAsync']
    );
    alertsService = jasmine.createSpyObj('AlertsService', ['addWarning']);

    await TestBed.configureTestingModule({
      imports: [RouterTestingModule],
      declarations: [
        AvailableCertificateOfferingPageComponent,
        MockTranslatePipe,
      ],
      providers: [
        {
          provide: CertificateAssessmentOfferingBackendApiService,
          useValue: certificateAssessmentOfferingBackendApiService,
        },
        {provide: AlertsService, useValue: alertsService},
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(
      AvailableCertificateOfferingPageComponent
    );
    component = fixture.componentInstance;
    component.classroomUrlFragment = 'math';
  });

  it('should load and render certificate offerings', async () => {
    certificateAssessmentOfferingBackendApiService.getAvailableCertificateOfferingsForClassroomAsync.and.returnValue(
      Promise.resolve([
        new AvailableCertificateAssessmentOfferingData(
          'certificate-2',
          'Zoology',
          'Passed'
        ),
        new AvailableCertificateAssessmentOfferingData(
          'certificate-1',
          'Arithmetic',
          'Not Attempted'
        ),
      ])
    );

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const tiles: HTMLElement[] = Array.from(
      fixture.nativeElement.querySelectorAll(
        '.oppia-certificate-offering-available-page-tile'
      )
    );

    expect(
      certificateAssessmentOfferingBackendApiService.getAvailableCertificateOfferingsForClassroomAsync
    ).toHaveBeenCalledWith('math');
    expect(tiles.length).toBe(2);
    expect(tiles[0].querySelector('h3')?.textContent?.trim()).toBe(
      'Arithmetic'
    );
    expect(tiles[1].querySelector('h3')?.textContent?.trim()).toBe('Zoology');
    expect(component.hasError).toBe(false);
    expect(fixture.nativeElement.textContent).not.toContain(
      'No certificates available yet.'
    );
  });

  it('should show an empty state when no offerings are returned', async () => {
    certificateAssessmentOfferingBackendApiService.getAvailableCertificateOfferingsForClassroomAsync.and.returnValue(
      Promise.resolve([])
    );

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'No certificates available yet.'
    );
    expect(component.hasError).toBe(false);
    expect(alertsService.addWarning).not.toHaveBeenCalled();
  });

  it('should show an error message when the API call fails', async () => {
    certificateAssessmentOfferingBackendApiService.getAvailableCertificateOfferingsForClassroomAsync.and.returnValue(
      Promise.reject('API error')
    );

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(alertsService.addWarning).toHaveBeenCalledWith(
      'Failed to load certificate assessment offerings.'
    );
    expect(component.isLoading).toBe(false);
    expect(component.hasError).toBe(true);
    expect(component.availableCertificateOfferings).toEqual([]);
    expect(fixture.nativeElement.textContent).toContain(
      'Failed to load certificate assessment offerings.'
    );
    expect(fixture.nativeElement.textContent).not.toContain(
      'No certificates available yet.'
    );
  });

  it('should link assessment buttons to the certificate assessment page', async () => {
    certificateAssessmentOfferingBackendApiService.getAvailableCertificateOfferingsForClassroomAsync.and.returnValue(
      Promise.resolve([
        new AvailableCertificateAssessmentOfferingData(
          'certificate-1',
          'Arithmetic',
          'Not Attempted'
        ),
      ])
    );

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const assessmentButtons = fixture.debugElement
      .queryAll(By.css('button'))
      .filter(debugElement =>
        [
          'I18N_CERTIFICATE_OFFERING_AVAILABLE_PAGE_CONTINUE_TO_ASSESSMENT_BUTTON_TEXT',
          'I18N_CERTIFICATE_OFFERING_AVAILABLE_PAGE_RETRY_ASSESSMENT_BUTTON_TEXT',
        ].includes(debugElement.nativeElement.textContent?.trim() || '')
      );

    expect(assessmentButtons.length).toBe(
      component.availableCertificates.length
    );
    assessmentButtons.forEach(debugElement => {
      const routerLink = debugElement.injector.get(RouterLink);
      expect(routerLink.urlTree?.toString()).toContain(
        '/certificate-assessment'
      );
    });
  });

  it('should show a Check Score button for passed and failed certificates', async () => {
    certificateAssessmentOfferingBackendApiService.getAvailableCertificateOfferingsForClassroomAsync.and.returnValue(
      Promise.resolve([
        new AvailableCertificateAssessmentOfferingData(
          'certificate-1',
          'Arithmetic',
          'Passed',
          'attempt-1'
        ),
        new AvailableCertificateAssessmentOfferingData(
          'certificate-2',
          'Zoology',
          'Failed',
          'attempt-2'
        ),
        new AvailableCertificateAssessmentOfferingData(
          'certificate-3',
          'History',
          'Not Attempted'
        ),
      ])
    );

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const checkScoreButtons = fixture.debugElement
      .queryAll(By.css('button'))
      .filter(
        debugElement =>
          debugElement.nativeElement.textContent?.trim() ===
          'I18N_CERTIFICATE_OFFERING_AVAILABLE_PAGE_CHECK_SCORE_BUTTON_TEXT'
      );
    const passedOrFailedCount = component.availableCertificates.filter(
      c => c.status === 'passed' || c.status === 'failed'
    ).length;

    expect(checkScoreButtons.length).toBe(passedOrFailedCount);
    expect(checkScoreButtons.length).toBe(2);
    checkScoreButtons.forEach(debugElement => {
      const routerLink = debugElement.injector.get(RouterLink);
      expect(routerLink.urlTree?.toString()).toContain(
        '/certificate-assessment-result'
      );
    });
  });

  it('should show passed and failed on dates for passed and failed certificates', async () => {
    certificateAssessmentOfferingBackendApiService.getAvailableCertificateOfferingsForClassroomAsync.and.returnValue(
      Promise.resolve([
        new AvailableCertificateAssessmentOfferingData(
          'certificate-1',
          'Arithmetic',
          'Passed',
          'attempt-1',
          1788300000000,
          null
        ),
        new AvailableCertificateAssessmentOfferingData(
          'certificate-2',
          'Zoology',
          'Not Passed',
          'attempt-2',
          null,
          1788300000000
        ),
        new AvailableCertificateAssessmentOfferingData(
          'certificate-3',
          'History',
          'Not Attempted'
        ),
      ])
    );

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const statusDateElements = Array.from(
      fixture.nativeElement.querySelectorAll(
        '.oppia-certificate-offering-available-page-status-date'
      )
    );
    expect(statusDateElements.length).toBe(2);
    expect(fixture.nativeElement.textContent).toContain(
      'I18N_CERTIFICATE_OFFERING_AVAILABLE_PAGE_STATUS_PASSED_ON'
    );
    expect(fixture.nativeElement.textContent).toContain(
      'I18N_CERTIFICATE_OFFERING_AVAILABLE_PAGE_STATUS_FAILED_ON'
    );
  });

  it('should not show date labels when dates are absent', async () => {
    certificateAssessmentOfferingBackendApiService.getAvailableCertificateOfferingsForClassroomAsync.and.returnValue(
      Promise.resolve([
        new AvailableCertificateAssessmentOfferingData(
          'certificate-1',
          'Arithmetic',
          'Passed'
        ),
        new AvailableCertificateAssessmentOfferingData(
          'certificate-2',
          'Zoology',
          'Not Passed'
        ),
      ])
    );

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const statusDateElements = Array.from(
      fixture.nativeElement.querySelectorAll(
        '.oppia-certificate-offering-available-page-status-date'
      )
    );
    expect(statusDateElements.length).toBe(0);
    expect(fixture.nativeElement.textContent).not.toContain(
      'I18N_CERTIFICATE_OFFERING_AVAILABLE_PAGE_STATUS_PASSED_ON'
    );
    expect(fixture.nativeElement.textContent).not.toContain(
      'I18N_CERTIFICATE_OFFERING_AVAILABLE_PAGE_STATUS_FAILED_ON'
    );
  });

  it('should route the Exit button to the classroom page', () => {
    fixture.detectChanges();
    const exitButton = fixture.debugElement.query(
      By.css('.oppia-certificate-offering-available-page-exit-button')
    );

    expect(exitButton.nativeElement.textContent?.trim()).toBe(
      'I18N_CERTIFICATE_OFFERING_AVAILABLE_PAGE_EXIT_BUTTON_TEXT'
    );
    const routerLink = exitButton.injector.get(RouterLink);
    expect(routerLink.urlTree?.toString()).toContain('/learn/math');
  });

  it('should build the certificate assessment route with the certificate id', () => {
    expect(component.getCertificateAssessmentRoute('some_cert_id')).toEqual([
      '/certificate-assessment',
      'some_cert_id',
    ]);
  });

  it('should build the result route with the attempt id', () => {
    expect(component.getCertificateResultRoute('attempt-123')).toEqual([
      '/certificate-assessment-result',
      'attempt-123',
    ]);
  });

  it('should return an empty result route when there is no attempt id', () => {
    expect(component.getCertificateResultRoute(null)).toEqual([]);
  });
});
