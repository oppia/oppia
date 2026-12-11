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
 * @fileoverview Certificate offering available page component.
 */

import {Component, Input, OnInit, ChangeDetectionStrategy} from '@angular/core';

import {AppConstants} from 'app.constants';
import {AvailableCertificateAssessmentOfferingData} from 'domain/certificate-assessment/certificate-assessment.model';
import {CertificateAssessmentOfferingBackendApiService} from 'domain/certificate-assessment/certificate-assessment-offering-backend-api.service';
import {AlertsService} from 'services/alerts.service';
import {DateTimeFormatService} from 'services/date-time-format.service';

export type CertificateAssessmentStatus = 'passed' | 'failed' | 'not_attempted';

interface AvailableCertificateViewModel {
  id: string;
  title: string;
  status: CertificateAssessmentStatus;
  assessmentRoute: string[];
  resultRoute: string[];
  passedOnDate?: string;
  failedOnDate?: string;
}

@Component({
  selector: 'oppia-available-certificate-offering-page',
  templateUrl: './certificate-offering-available-page.component.html',
  styleUrls: ['./certificate-offering-available-page.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class AvailableCertificateOfferingPageComponent implements OnInit {
  @Input() classroomUrlFragment: string = '';
  availableCertificateOfferings: AvailableCertificateAssessmentOfferingData[] =
    [];
  isLoading = true;
  hasError = false;

  constructor(
    private alertsService: AlertsService,
    private certificateAssessmentOfferingBackendApiService: CertificateAssessmentOfferingBackendApiService,
    private dateTimeFormatService: DateTimeFormatService
  ) {}

  async ngOnInit(): Promise<void> {
    await this.loadAvailableCertificateOfferings();
  }

  private async loadAvailableCertificateOfferings(): Promise<void> {
    try {
      this.availableCertificateOfferings =
        await this.certificateAssessmentOfferingBackendApiService.getAvailableCertificateOfferingsForClassroomAsync(
          this.classroomUrlFragment
        );
      this.availableCertificateOfferings.sort((first, second) =>
        first.title.localeCompare(second.title)
      );
    } catch {
      this.hasError = true;
      this.alertsService.addWarning(
        'Failed to load certificate assessment offerings.'
      );
    } finally {
      this.isLoading = false;
    }
  }

  private mapAttemptStatus(attemptStatus: string): CertificateAssessmentStatus {
    switch (attemptStatus) {
      case 'Passed':
        return 'passed';
      case 'Not Passed':
      case 'Failed':
        return 'failed';
      default:
        return 'not_attempted';
    }
  }

  get availableCertificates(): AvailableCertificateViewModel[] {
    return this.availableCertificateOfferings.map(offering => ({
      id: offering.certificateId,
      title: offering.title,
      status: this.mapAttemptStatus(offering.attemptStatus),
      assessmentRoute: this.getCertificateAssessmentRoute(
        offering.certificateId
      ),
      resultRoute: this.getCertificateResultRoute(offering.attemptId),
      passedOnDate:
        offering.passedOnDate === null
          ? undefined
          : this.dateTimeFormatService.getLocaleDateString(
              offering.passedOnDate
            ),
      failedOnDate:
        offering.failedOnDate === null
          ? undefined
          : this.dateTimeFormatService.getLocaleDateString(
              offering.failedOnDate
            ),
    }));
  }

  getCertificateAssessmentRoute(certificateId: string): string[] {
    return ['/certificate-assessment', certificateId];
  }

  getCertificateResultRoute(attemptId: string | null): string[] {
    if (attemptId === null) {
      return [];
    }
    return [
      `/${AppConstants.PAGES_REGISTERED_WITH_FRONTEND.CERTIFICATE_ASSESSMENT_RESULT.ROUTE.split('/')[0]}`,
      attemptId,
    ];
  }
}
