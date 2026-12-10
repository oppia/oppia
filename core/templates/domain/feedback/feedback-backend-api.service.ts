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
 * @fileoverview Backend API service for web feedback submission and triage.
 */

import {lastValueFrom} from 'rxjs';
import {HttpClient, HttpParams} from '@angular/common/http';
import {Injectable} from '@angular/core';

import {ImageUploadHelperService} from 'services/image-upload-helper.service';
import {
  ImageLocalStorageService,
  ImagesData,
} from 'services/image-local-storage.service';
import {
  FeedbackCaptchaConfigResponse,
  LessonFeedbackModel,
  PlatformFeedbackModel,
  FeedbackSubmitResponse,
  PlatformFeedbackBackendResponse,
  DashboardType,
  FeedbackFilterState,
  LessonFeedbackBackendResponse,
  PlatformFeedbackDetailResponse,
  SuccessResponse,
  LessonFeedbackDetailResponse,
  FeedbackStatus,
  MyFeedbackUnreadCountResponse,
  FeedbackStatusCountsBackendResponse,
} from './feedback.model';

interface FeedbackScreenshotSubmissionData {
  screenshotFilename: string | null;
  screenshotFile: string | null;
}

@Injectable({
  providedIn: 'root',
})
export class FeedbackBackendApiService {
  private lessonFeedbackUrl = '/feedback';
  private reportUrl = '/platform-feedback';
  private myFeedbackUrl = '/my_feedback';
  private myFeedbackUnreadCountUrl = '/my_feedback/unread_count';
  private feedbackStatusCountsUrl = '/feedbackstatuscounts';
  private captchaConfigUrl = '/feedback_captcha_config_handler';

  constructor(
    private http: HttpClient,
    private imageLocalStorageService: ImageLocalStorageService,
    private imageUploadHelperService: ImageUploadHelperService
  ) {}

  private getStagedScreenshotData(filename: string): ImagesData | null {
    const rawImageData =
      this.imageLocalStorageService.getRawImageData(filename);
    if (rawImageData === null) {
      return null;
    }
    return {
      filename,
      imageBlob:
        this.imageUploadHelperService.convertImageDataToImageFile(rawImageData),
    };
  }

  async fetchCaptchaConfigAsync(): Promise<FeedbackCaptchaConfigResponse> {
    return lastValueFrom(
      this.http.get<FeedbackCaptchaConfigResponse>(this.captchaConfigUrl)
    );
  }

  async getStagedScreenshotSubmissionDataAsync(
    screenshotFilename: string | null
  ): Promise<FeedbackScreenshotSubmissionData> {
    if (screenshotFilename === null) {
      return {
        screenshotFilename: null,
        screenshotFile: null,
      };
    }
    const imageData = this.getStagedScreenshotData(screenshotFilename);
    if (imageData === null) {
      throw new Error('No staged feedback screenshot found.');
    }
    const screenshotFile =
      await this.imageLocalStorageService.getFilenameToBase64MappingAsync([
        imageData,
      ]);
    return {
      screenshotFilename,
      screenshotFile: screenshotFile[screenshotFilename],
    };
  }

  async submitLessonFeedbackAsync(
    payload: LessonFeedbackModel,
    captchaToken: string | null
  ): Promise<FeedbackSubmitResponse> {
    const requestPayload = {
      ...payload.toBackendDict(),
      ...(captchaToken ? {captcha_token: captchaToken} : {}),
    };
    return await lastValueFrom(
      this.http.post<FeedbackSubmitResponse>(
        this.lessonFeedbackUrl,
        requestPayload
      )
    );
  }

  async fetchMyFeedbackListAsync(
    cursor: string | null = null,
    statusFilter: string[] | null = null,
    dateFromMsecs: number | null = null,
    dateToMsecs: number | null = null
  ): Promise<LessonFeedbackBackendResponse> {
    let params = new HttpParams();
    if (cursor) {
      params = params.set('cursor', cursor);
    }
    if (statusFilter && statusFilter.length > 0) {
      params = params.set('status', statusFilter.join(','));
    }
    if (dateFromMsecs !== null) {
      params = params.set('date_from_msecs', String(dateFromMsecs));
    }
    if (dateToMsecs !== null) {
      params = params.set('date_to_msecs', String(dateToMsecs));
    }

    return await lastValueFrom(
      this.http.get<LessonFeedbackBackendResponse>(this.myFeedbackUrl, {params})
    );
  }

  async fetchMyFeedbackDetailAsync(
    feedbackId: string
  ): Promise<LessonFeedbackDetailResponse> {
    const url = [this.myFeedbackUrl, encodeURIComponent(feedbackId)].join('/');
    return await lastValueFrom(
      this.http.get<LessonFeedbackDetailResponse>(url)
    );
  }

  async fetchMyFeedbackUnreadCountAsync(): Promise<number> {
    const response = await lastValueFrom(
      this.http.get<MyFeedbackUnreadCountResponse>(
        this.myFeedbackUnreadCountUrl
      )
    );
    return response.unread_count;
  }

  async fetchLearnerLessonFeedbackListAsync(
    filterState: FeedbackFilterState,
    cursor: string | null = null
  ): Promise<LessonFeedbackBackendResponse> {
    const dateFromMsecs = filterState.dateRange.start?.getTime() ?? null;
    const dateToMsecs = filterState.dateRange.end?.getTime() ?? null;

    let statuses: string[] | null = null;

    if (filterState.status === FeedbackStatus.ALL) {
      statuses = null;
    } else if (filterState.status === FeedbackStatus.LESSON_UPDATED) {
      statuses = [FeedbackStatus.FIXED];
    } else if (filterState.status === FeedbackStatus.REVIEWED_BY_TEAM) {
      statuses = [FeedbackStatus.COMPLIMENT, FeedbackStatus.NOT_ACTIONABLE];
    } else {
      statuses = [FeedbackStatus.OPEN];
    }

    return await this.fetchMyFeedbackListAsync(
      cursor,
      statuses,
      dateFromMsecs,
      dateToMsecs
    );
  }

  async submitMyFeedbackFollowUpAsync(
    feedbackId: string,
    feedbackText: string
  ): Promise<SuccessResponse> {
    const url = [this.myFeedbackUrl, encodeURIComponent(feedbackId)].join('/');
    return await lastValueFrom(
      this.http.post<SuccessResponse>(url, {
        feedback_text: feedbackText,
      })
    );
  }

  async submitSiteAndLessonIssueReportAsync(
    payload: PlatformFeedbackModel,
    captchaToken: string | null
  ): Promise<FeedbackSubmitResponse> {
    const screenshotData = await this.getStagedScreenshotSubmissionDataAsync(
      payload.screenshotFilename
    );
    return await lastValueFrom(
      this.http.post<FeedbackSubmitResponse>(this.reportUrl, {
        ...payload.toBackendDict(),
        screenshot_file: screenshotData.screenshotFile,
        ...(captchaToken ? {captcha_token: captchaToken} : {}),
      })
    );
  }

  private async fetchLessonFeedbackListAsync(
    explorationId: string,
    cursor: string | null,
    statusFilter: string | null,
    dateFromMsecs: number | null,
    dateToMsecs: number | null
  ): Promise<LessonFeedbackBackendResponse> {
    let params = new HttpParams();
    if (cursor) {
      params = params.set('cursor', cursor);
    }
    if (statusFilter) {
      params = params.set('status', statusFilter);
    }
    if (dateFromMsecs !== null) {
      params = params.set('date_from_msecs', String(dateFromMsecs));
    }
    if (dateToMsecs !== null) {
      params = params.set('date_to_msecs', String(dateToMsecs));
    }

    const url = [
      this.lessonFeedbackUrl,
      encodeURIComponent(explorationId),
    ].join('/');
    return await lastValueFrom(
      this.http.get<LessonFeedbackBackendResponse>(url, {
        params,
      })
    );
  }

  async fetchCreatorLessonFeedbackListAsync(
    explorationId: string,
    filterState: FeedbackFilterState,
    cursor: string | null = null
  ): Promise<LessonFeedbackBackendResponse> {
    const dateFromMsecs = filterState.dateRange.start?.getTime() ?? null;
    const dateToMsecs = filterState.dateRange.end?.getTime() ?? null;

    return await this.fetchLessonFeedbackListAsync(
      explorationId,
      cursor,
      filterState.status,
      dateFromMsecs,
      dateToMsecs
    );
  }

  async fetchLessonFeedbackDetailAsync(
    explorationId: string,
    feedbackId: string
  ): Promise<LessonFeedbackDetailResponse> {
    const url = [
      this.lessonFeedbackUrl,
      encodeURIComponent(explorationId),
      encodeURIComponent(feedbackId),
    ].join('/');
    return await lastValueFrom(
      this.http.get<LessonFeedbackDetailResponse>(url)
    );
  }

  async updateLessonFeedbackAsync(
    explorationId: string,
    feedbackId: string,
    newStatus: FeedbackStatus,
    replyText: string | null = null
  ): Promise<SuccessResponse> {
    const url = [
      this.lessonFeedbackUrl,
      encodeURIComponent(explorationId),
      encodeURIComponent(feedbackId),
    ].join('/');
    return await lastValueFrom(
      this.http.post<SuccessResponse>(url, {
        status: newStatus,
        reply_text: replyText,
      })
    );
  }

  async fetchLessonFeedbackStatusCountsAsync(
    explorationId: string
  ): Promise<FeedbackStatusCountsBackendResponse> {
    const url = [
      this.feedbackStatusCountsUrl,
      encodeURIComponent(explorationId),
    ].join('/');
    return await lastValueFrom(
      this.http.get<FeedbackStatusCountsBackendResponse>(url)
    );
  }

  private async fetchPlatformFeedbackListAsync(
    dashboardType: DashboardType,
    dashboardId: string,
    cursor: string | null,
    statusFilter: string | null,
    dateFromMsecs: number | null,
    dateToMsecs: number | null
  ): Promise<PlatformFeedbackBackendResponse> {
    let params = new HttpParams();
    if (cursor) {
      params = params.set('cursor', cursor);
    }
    if (statusFilter) {
      params = params.set('status', statusFilter);
    }
    if (dateFromMsecs) {
      params = params.set('date_from_msecs', String(dateFromMsecs));
    }
    if (dateToMsecs) {
      params = params.set('date_to_msecs', String(dateToMsecs));
    }

    const url = [
      this.reportUrl,
      encodeURIComponent(dashboardType),
      encodeURIComponent(dashboardId),
    ].join('/');
    return await lastValueFrom(
      this.http.get<PlatformFeedbackBackendResponse>(url, {
        params,
      })
    );
  }

  async fetchTechnicalDashboardFeedbackListAsync(
    filterState: FeedbackFilterState,
    cursor: string | null
  ): Promise<PlatformFeedbackBackendResponse> {
    const dateFromMsecs = filterState.dateRange.start?.getTime() ?? null;
    const dateToMsecs = filterState.dateRange.end?.getTime() ?? null;
    return await this.fetchPlatformFeedbackListAsync(
      'technical',
      filterState.technicalTeam,
      cursor,
      filterState.status,
      dateFromMsecs,
      dateToMsecs
    );
  }

  async fetchCreatorDashboardFeedbackListAsync(
    explorationId: string,
    filterState: FeedbackFilterState,
    cursor: string | null = null
  ): Promise<PlatformFeedbackBackendResponse> {
    const dateFromMsecs = filterState.dateRange.start?.getTime() ?? null;
    const dateToMsecs = filterState.dateRange.end?.getTime() ?? null;

    return await this.fetchPlatformFeedbackListAsync(
      'curriculum',
      explorationId,
      cursor,
      filterState.status,
      dateFromMsecs,
      dateToMsecs
    );
  }

  async fetchPlatformFeedbackDetailAsync(
    dashboardType: DashboardType,
    dashboardId: string,
    reportId: string
  ): Promise<PlatformFeedbackDetailResponse> {
    const url = [
      this.reportUrl,
      encodeURIComponent(dashboardType),
      encodeURIComponent(dashboardId),
      encodeURIComponent(reportId),
    ].join('/');
    return await lastValueFrom(
      this.http.get<PlatformFeedbackDetailResponse>(url)
    );
  }

  async updatePlatformFeedbackStatusAsync(
    dashboardType: DashboardType,
    dashboardId: string,
    reportId: string,
    newStatus: string
  ): Promise<SuccessResponse> {
    const url = [
      this.reportUrl,
      encodeURIComponent(dashboardType),
      encodeURIComponent(dashboardId),
      encodeURIComponent(reportId),
    ].join('/');
    return await lastValueFrom(
      this.http.post<SuccessResponse>(url, {
        status: newStatus,
      })
    );
  }
}
