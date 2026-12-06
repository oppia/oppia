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
 * @fileoverview Component for the footer.
 */

import {Component, ChangeDetectionStrategy} from '@angular/core';
import {Router} from '@angular/router';
import {PlatformFeatureService} from 'services/platform-feature.service';

import {NgbModal} from '@ng-bootstrap/ng-bootstrap';
import {AppConstants} from 'app.constants';
import {NavbarAndFooterGATrackingPages} from 'app.constants';
import {AlertsService} from 'services/alerts.service';
import {ThanksForSubscribingModalComponent} from './thanks-for-subscribing-modal.component';
import {MailingListBackendApiService} from 'domain/mailing-list/mailing-list-backend-api.service';
import {WindowRef} from 'services/contextual/window-ref.service';
import {SiteAnalyticsService} from 'services/site-analytics.service';

import {FeedbackModalComponent} from './feedback-modal.component';
import {FeedbackModalType} from 'domain/feedback/feedback.model';

@Component({
  selector: 'oppia-footer',
  templateUrl: './oppia-footer.component.html',
  styleUrls: ['./oppia-footer.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class OppiaFooterComponent {
  emailAddress: string | null = null;
  name: string | null = null;
  newsletterTouched: boolean = false;
  siteFeedbackFormUrl: string = AppConstants.SITE_FEEDBACK_FORM_URL;
  currentYear: number = new Date().getFullYear();
  PAGES_REGISTERED_WITH_FRONTEND = AppConstants.PAGES_REGISTERED_WITH_FRONTEND;

  BRANCH_NAME = AppConstants.BRANCH_NAME;

  SHORT_COMMIT_HASH = AppConstants.SHORT_COMMIT_HASH;

  versionInformationIsShown: boolean = this.router.url === '/about';

  subscriptionProcessing: boolean = false;
  emailDuplicated: boolean = false;
  emailsSubscribed: Set<string> = new Set();

  constructor(
    private alertsService: AlertsService,
    private ngbModal: NgbModal,
    private mailingListBackendApiService: MailingListBackendApiService,
    private platformFeatureService: PlatformFeatureService,
    private router: Router,
    private windowRef: WindowRef,
    private siteAnalyticsService: SiteAnalyticsService
  ) {}

  getOppiaBlogUrl(): string {
    return '/blog';
  }

  validateEmailAddress(): boolean {
    if (!this.emailAddress) {
      return false;
    }
    let regex = new RegExp(AppConstants.EMAIL_REGEX);
    return regex.test(String(this.emailAddress));
  }

  disableNewsletterSubscription(): boolean {
    if (!this.subscriptionProcessing) {
      return !this.validateEmailAddress();
    }
    return this.subscriptionProcessing;
  }

  isAlreadySubscribed(email: string): boolean {
    return this.emailsSubscribed.has(email);
  }

  clearNewsletterWarning(): void {
    this.emailDuplicated = false;
  }

  subscribeToMailingList(): void {
    this.newsletterTouched = true;
    if (!this.validateEmailAddress()) {
      return;
    }
    // Convert null or empty string to null for consistency.
    const userName = this.name ? String(this.name) : null;
    if (this.isAlreadySubscribed(String(this.emailAddress))) {
      this.emailDuplicated = true;
    } else {
      this.subscriptionProcessing = true;
      this.emailsSubscribed.add(String(this.emailAddress));
      this.mailingListBackendApiService
        .subscribeUserToMailingList(
          String(this.emailAddress),
          userName,
          AppConstants.MAILING_LIST_WEB_TAG
        )
        .then(status => {
          if (status) {
            this.alertsService.addInfoMessage('Done!', 1000);
            this.ngbModal.open(ThanksForSubscribingModalComponent, {
              backdrop: 'static',
              size: 'xl',
            });
          } else {
            this.alertsService.addInfoMessage(
              AppConstants.MAILING_LIST_UNEXPECTED_ERROR_MESSAGE,
              10000
            );
          }
          this.subscriptionProcessing = false;
        })
        .catch(errorResponse => {
          this.alertsService.addInfoMessage(
            AppConstants.MAILING_LIST_UNEXPECTED_ERROR_MESSAGE,
            10000
          );
          this.subscriptionProcessing = false;
        });
    }
  }

  onAboutLinkClick(): void {
    this.siteAnalyticsService.registerClickFooterButtonEvent(
      NavbarAndFooterGATrackingPages.ABOUT
    );
  }

  onTeachLinkClick(): void {
    this.siteAnalyticsService.registerClickFooterButtonEvent(
      NavbarAndFooterGATrackingPages.TEACH
    );
  }

  openSiteFeedbackModal(): void {
    const modalRef = this.ngbModal.open(FeedbackModalComponent, {
      backdrop: 'static',
    });

    modalRef.componentInstance.feedbackModalType = FeedbackModalType.SITE_ISSUE;
  }

  isWebFeedbackModalFeatureFlagEnabled(): boolean {
    return this.platformFeatureService.status.WebFeedbackModalEnabled.isEnabled;
  }
}
