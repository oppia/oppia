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
 * @fileoverview Component for the certificate download modal.
 */

import {Component, Input} from '@angular/core';
import {HttpErrorResponse} from '@angular/common/http';
import {NgbActiveModal} from '@ng-bootstrap/ng-bootstrap';
import {AppConstants} from 'app.constants';
import {
  ContributorCertificateResponse,
  ContributorCertificateInfo,
} from '../services/contribution-and-review-backend-api.service';
import {ContributionAndReviewService} from '../services/contribution-and-review.service';
import {SiteAnalyticsService} from 'services/site-analytics.service';

interface CertificateContentData {
  text: string;
  linePosition: number;
}

@Component({
  selector: 'certificate-download-modal',
  templateUrl: './certificate-download-modal.component.html',
  styleUrls: ['./certificate-download-modal.component.css'],
})
export class CertificateDownloadModalComponent {
  @Input() suggestionType!: string;
  @Input() username!: string;
  @Input() languageCode!: string | null;
  maxSelectableDate: string = this.getDateInInputFormat(new Date());
  fromDate!: string;
  toDate!: string;
  errorMessage!: string;
  errorsFound = false;
  isDownloading = false;
  isPrinting = false;
  isCancelled = false;
  datesSelected = false;

  CERTIFICATE_WIDTH: number = 1500;
  CERTIFICATE_HEIGHT: number = 1300;
  CERTIFICATE_MID_POINT: number = 750;
  CERTIFICATE_INNER_BOX_WIDTH: number = 1300;
  CERTIFICATE_INNER_BOX_HEIGHT: number = 1100;
  CANVAS_ROOT_COORDINATE: number = 0;
  INNER_BOX_COORDINATE: number = 100;
  LOGO_X_COORDINATE: number = 650;
  LOGO_Y_COORDINATE: number = 150;
  LOGO_WIDTH: number = 200;
  LOGO_HEIGHT: number = 80;
  SIGNATURE_BASE_COORDINATE: number = 400;
  DATE_BASE_COORDINATE: number = 1100;
  SIGNATURE_LINE_STARTING_POSITION: number = 300;
  SIGNATURE_LINE_ENDING_POSITION: number = 500;
  DATE_LINE_STARTING_POSITION: number = 1000;
  DATE_LINE_ENDING_POSITION: number = 1200;

  constructor(
    private readonly activeModal: NgbActiveModal,
    private contributionAndReviewService: ContributionAndReviewService,
    private siteAnalyticsService: SiteAnalyticsService
  ) {}

  close(): void {
    this.isCancelled = true;
    this.activeModal.close();
  }

  private getDateInInputFormat(date: Date): string {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
  }

  validateDate(): void {
    // The date inputs give 'YYYY-MM-DD' strings. These are compared as
    // strings (which sorts them chronologically) instead of being parsed into
    // Date objects, because new Date('YYYY-MM-DD') is parsed as UTC midnight,
    // which shifts the date by a day for users outside UTC. See #28327.
    const today = this.getDateInInputFormat(new Date());
    if (!this.fromDate || !this.toDate || this.fromDate > this.toDate) {
      this.errorsFound = true;
      this.errorMessage = 'Invalid date range.';
      return;
    }
    if (this.toDate > today) {
      this.errorsFound = true;
      this.errorMessage =
        "Please select a 'To' date that is not in the future.";
      return;
    }
    this.errorsFound = false;
    this.errorMessage = '';
  }
  get isDownloadDisabled(): boolean {
    return (
      this.isDownloading ||
      this.isPrinting ||
      this.disableDownloadButton() ||
      this.errorsFound
    );
  }

  printCertificate(): void {
    this.errorsFound = false;
    this.errorMessage = '';
    this.isPrinting = true;
    this.isCancelled = false;

    this.contributionAndReviewService
      .downloadContributorCertificateAsync(
        this.username,
        this.suggestionType,
        this.languageCode,
        this.fromDate,
        this.toDate
      )
      .then((response: ContributorCertificateResponse) => {
        if (this.isCancelled) {
          return;
        }
        if (response.certificate_data) {
          this.siteAnalyticsService.registerDownloadContributorCertificateEvent(
            this.suggestionType
          );
          this.createCertificate(response.certificate_data, true);
        } else {
          this.errorsFound = true;
          this.errorMessage =
            'There are no contributions for the given date range.';
        }
        this.isPrinting = false;
      })
      .catch((err: HttpErrorResponse) => {
        if (this.isCancelled) {
          return;
        }
        this.errorsFound = true;
        this.isPrinting = false;
        this.errorMessage = err.error.error;
      });
  }
  downloadCertificate(): void {
    this.errorsFound = false;
    this.errorMessage = '';
    this.isDownloading = true;
    this.isCancelled = false;
    this.contributionAndReviewService
      .downloadContributorCertificateAsync(
        this.username,
        this.suggestionType,
        this.languageCode,
        this.fromDate,
        this.toDate
      )
      .then((response: ContributorCertificateResponse) => {
        if (this.isCancelled) {
          return;
        }
        if (response.certificate_data) {
          this.siteAnalyticsService.registerDownloadContributorCertificateEvent(
            this.suggestionType
          );
          this.createCertificate(response.certificate_data);
        } else {
          this.errorsFound = true;
          this.errorMessage =
            'There are no contributions for the given date range.';
        }
        this.isDownloading = false;
      })
      .catch((err: HttpErrorResponse) => {
        if (this.isCancelled) {
          return;
        }
        this.errorsFound = true;
        this.isDownloading = false;
        this.errorMessage = err.error.error;
      });
  }

  disableDownloadButton(): boolean {
    return this.fromDate === undefined || this.toDate === undefined;
  }

  createCertificate(
    info: ContributorCertificateInfo,
    isPrinting: boolean = false
  ): void {
    const canvas = document.createElement('canvas');
    const currentDate = new Date();
    // Intl.DateTimeFormatOptions is used to enable language sensitive date
    // formatting.
    // https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat/DateTimeFormat
    const dateOptions: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    };
    // Textual parts are starting when y coordinate is equals to 350.
    let linePosition = 350;
    const image = new Image(this.LOGO_WIDTH, this.LOGO_HEIGHT);
    image.src = AppConstants.CONTRIBUTOR_CERTIFICATE_LOGO;
    canvas.width = this.CERTIFICATE_WIDTH;
    canvas.height = this.CERTIFICATE_HEIGHT;
    const ctx = canvas.getContext('2d');

    if (ctx === null) {
      throw new Error('Canvas context not found.');
    }

    image.onload = () => {
      ctx.fillStyle = '#D0E1F0';
      ctx.fillRect(
        this.CANVAS_ROOT_COORDINATE,
        this.CANVAS_ROOT_COORDINATE,
        this.CERTIFICATE_WIDTH,
        this.CERTIFICATE_HEIGHT
      );

      ctx.fillStyle = '#F7FDFF';
      ctx.fillRect(
        this.INNER_BOX_COORDINATE,
        this.INNER_BOX_COORDINATE,
        this.CERTIFICATE_INNER_BOX_WIDTH,
        this.CERTIFICATE_INNER_BOX_HEIGHT
      );

      ctx.drawImage(
        image,
        this.LOGO_X_COORDINATE,
        this.LOGO_Y_COORDINATE,
        this.LOGO_WIDTH,
        this.LOGO_HEIGHT
      );

      ctx.font = '37px Capriola';
      ctx.fillStyle = '#00645C';
      ctx.textAlign = 'center';
      ctx.fillText(
        'CERTIFICATE OF APPRECIATION',
        this.CERTIFICATE_MID_POINT,
        linePosition
      );

      ctx.font = '30px Capriola';
      ctx.fillStyle = '#8F9899';
      linePosition += 150;
      ctx.fillText(
        'WE GRATEFULLY ACKNOWLEDGE',
        this.CERTIFICATE_MID_POINT,
        linePosition
      );

      ctx.font = '40px Capriola';
      ctx.fillStyle = '#00645C';
      linePosition += 100;
      ctx.fillText(
        info.certificate_profile_name,
        this.CERTIFICATE_MID_POINT,
        linePosition
      );

      ctx.font = '28px Capriola';
      ctx.fillStyle = '#8F9899';
      linePosition += 100;

      if (this.suggestionType === 'translate_content') {
        // Wording is derived from the contribution data, never from which
        // dashboard card opened this modal. `?? 0` guards the optional
        // interface fields (the backend always sends them at runtime).
        const translatedWords = info.translated_word_count ?? 0;
        const reviewedWords = info.reviewed_word_count ?? 0;
        const isBoth = translatedWords > 0 && reviewedWords > 0;
        const isReviewOnly = translatedWords === 0 && reviewedWords > 0;

        const contentDescription = isBoth
          ? 'translated and reviewed'
          : isReviewOnly
            ? 'reviewed'
            : 'translated';

        // Dedication lines are pre-wrapped so each line fits inside the
        // certificate box (the canvas does not wrap text automatically).
        let dedicationLines: string[];
        if (isBoth) {
          dedicationLines = [
            'for their dedication and time in translating and reviewing ' +
              "Oppia's",
            'basic maths, science, and financial literacy lessons in ' +
              info.language +
              ',',
            'which will help our ' +
              info.language +
              '-speaking learners better understand',
            'the lessons.',
          ];
        } else if (isReviewOnly) {
          dedicationLines = [
            "for their dedication and time in reviewing Oppia's basic maths, " +
              'science,',
            'and financial literacy lessons submitted by translators in ' +
              info.language +
              ',',
            'which will help our ' +
              info.language +
              '-speaking learners better understand',
            'the lessons.',
          ];
        } else {
          dedicationLines = [
            "for their dedication and time in translating Oppia's " +
              'basic maths, science,',
            'and financial literacy lessons to ' +
              info.language +
              ' which will help our ' +
              info.language +
              '-speaking',
            'learners better understand the lessons.',
          ];
        }

        // Determine time display: use minutes if less than 1 hour,
        // otherwise use hours.
        let timeDisplay: string;
        if (info.contribution_hours < 1) {
          const minutes = Math.round(info.contribution_hours * 60);
          timeDisplay = minutes === 1 ? '1 minute' : minutes + ' minutes';
        } else {
          timeDisplay = info.contribution_hours + ' hours';
        }

        const certificateContentData: CertificateContentData[] = [];
        dedicationLines.forEach((line, index) => {
          certificateContentData.push({
            text: line,
            linePosition: index === 0 ? linePosition : (linePosition += 40),
          });
        });
        certificateContentData.push({
          text:
            'This certificate confirms the completion of ' +
            info.contribution_word_count +
            ' words of ' +
            contentDescription +
            ' content,',
          linePosition: (linePosition += 80),
        });
        certificateContentData.push({
          text:
            'representing ' +
            timeDisplay +
            ' of service from ' +
            info.from_date +
            ' to ' +
            info.to_date +
            '.',
          linePosition: (linePosition += 40),
        });
        this.fillCertificateContent(ctx, certificateContentData);
        linePosition += dedicationLines.length > 3 ? 60 : 100;
      } else {
        const certificateContentData: CertificateContentData[] = [
          {
            text:
              'for their dedication and time in contributing practice ' +
              "questions to Oppia's",
            linePosition: linePosition,
          },
          {
            text: 'Math Classroom, which supports our mission of improving',
            linePosition: (linePosition += 40),
          },
          {
            text: 'access to quality education.',
            linePosition: (linePosition += 40),
          },
          {
            text:
              'This certificate confirms that ' +
              info.certificate_profile_name +
              ' has contributed ' +
              info.contribution_hours +
              ' hours',
            linePosition: (linePosition += 80),
          },
          {
            text: `to Oppia from ${info.from_date} to ${info.to_date}.`,
            linePosition: (linePosition += 40),
          },
        ];
        this.fillCertificateContent(ctx, certificateContentData);
        linePosition += 40;
      }

      ctx.font = '24px Brush Script MT';
      ctx.fillStyle = '#000000';
      linePosition += 100;

      // For translation certificates, shift the cursive name UP by 25
      // pixels to make room for the title between the name and divider line.
      // For question certificates, draw the name at the standard position.
      const signatureY =
        this.suggestionType === 'translate_content'
          ? linePosition - 25
          : linePosition;
      ctx.fillText(info.team_lead, this.SIGNATURE_BASE_COORDINATE, signatureY);

      // Only show the coordinator title on translation certificates.
      if (this.suggestionType === 'translate_content') {
        // Save the canvas state so the smaller grey font doesn't leak
        // into the Date text and divider lines that follow.
        ctx.save();

        ctx.font = '16px Roboto';
        ctx.fillStyle = '#8F9899';
        ctx.fillText(
          'Translations Coordinator',
          this.SIGNATURE_BASE_COORDINATE,
          linePosition - 5
        );

        ctx.restore();
      }

      ctx.font = '24px Roboto';
      ctx.fillText(
        currentDate.toLocaleDateString('en-us', dateOptions),
        this.DATE_BASE_COORDINATE,
        linePosition
      );

      linePosition += 20;
      ctx.moveTo(this.SIGNATURE_LINE_STARTING_POSITION, linePosition);
      ctx.lineTo(this.SIGNATURE_LINE_ENDING_POSITION, linePosition);
      ctx.moveTo(this.DATE_LINE_STARTING_POSITION, linePosition);
      ctx.lineTo(this.DATE_LINE_ENDING_POSITION, linePosition);
      ctx.stroke();

      linePosition += 40;
      ctx.font = '24px Roboto';
      ctx.fillStyle = '#8F9899';
      ctx.fillText('SIGNATURE', this.SIGNATURE_BASE_COORDINATE, linePosition);
      ctx.fillText('DATE', this.DATE_BASE_COORDINATE, linePosition);

      if (isPrinting) {
        canvas.toBlob(blob => {
          if (blob) {
            const url = URL.createObjectURL(blob);
            const iframe = document.createElement('iframe');
            iframe.style.display = 'none';
            iframe.src = url;
            document.body.appendChild(iframe);

            iframe.onload = () => {
              iframe.contentWindow?.print();
              setTimeout(() => {
                document.body.removeChild(iframe);
                URL.revokeObjectURL(url);
              }, 1000);
            };
          }
        });
      } else {
        // Create an HTML link and clicks on it to download.
        const link = document.createElement('a');
        link.download = 'certificate.png';
        link.href = canvas.toDataURL();
        link.click();
      }
    };
  }

  fillCertificateContent(
    ctx: CanvasRenderingContext2D,
    data: CertificateContentData[]
  ): void {
    data.forEach((data: CertificateContentData) => {
      ctx.fillText(data.text, this.CERTIFICATE_MID_POINT, data.linePosition);
    });
  }
}
