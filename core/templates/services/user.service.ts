// Copyright 2018 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Service for user data.
 */

import {Inject, Injectable, PLATFORM_ID} from '@angular/core';
import {isPlatformBrowser} from '@angular/common';

import {AppConstants} from 'app.constants';
import {ImageLocalStorageService} from 'services/image-local-storage.service';
import {UserInfo} from 'domain/user/user-info.model';
import {UrlInterpolationService} from 'domain/utilities/url-interpolation.service';
import {UrlService} from 'services/contextual/url.service';
import {WindowRef} from 'services/contextual/window-ref.service';
import {
  UpdatePreferencesResponse,
  UserBackendApiService,
  UserContributionRightsDataBackendDict,
} from 'services/user-backend-api.service';
import {AssetsBackendApiService} from 'services/assets-backend-api.service';

@Injectable({
  providedIn: 'root',
})
export class UserService {
  constructor(
    private assetsBackendApiService: AssetsBackendApiService,
    private imageLocalStorageService: ImageLocalStorageService,
    private urlInterpolationService: UrlInterpolationService,
    private urlService: UrlService,
    private windowRef: WindowRef,
    private userBackendApiService: UserBackendApiService,
    @Inject(PLATFORM_ID) private platformId: string
  ) {}

  // This property will be null when the user does not have
  // enough rights to review translations, voiceover and questions.
  private userContributionRightsInfo: UserContributionRightsDataBackendDict | null =
    null;

  // This property will be null when the user is not logged in.
  private userInfo: UserInfo | null = null;

  // The in-flight (or resolved) request for the user info. Storing the Promise
  // itself (instead of only the resolved value) ensures that concurrent callers
  // share the same HTTP request, rather than each firing a separate request
  // because they all observe this.userInfo === null before the first one
  // resolves. This property will be null until the first call is made.
  private asyncGetUserInfoPromise: Promise<UserInfo> | null = null;

  private returnUrl = '';

  async getUserInfoAsync(): Promise<UserInfo> {
    // Server-side rendering has no logged-in session and cannot issue XHR
    // requests, so every component that reads the user info during the render
    // should see the anonymous user instead of waiting on a failed request.
    if (!isPlatformBrowser(this.platformId)) {
      return UserInfo.createDefault();
    }
    const pathname = this.urlService.getPathname();
    if (['/logout', '/signup'].includes(pathname)) {
      return UserInfo.createDefault();
    }
    if (this.asyncGetUserInfoPromise === null) {
      this.asyncGetUserInfoPromise = this.userBackendApiService
        .getUserInfoAsync()
        .then(
          userInfo => {
            this.userInfo = userInfo;
            return userInfo;
          },
          error => {
            // Clear the cached promise on failure so that later calls retry
            // instead of reusing the rejected promise, then propagate the
            // error to the current callers.
            this.asyncGetUserInfoPromise = null;
            throw error;
          }
        );
    }
    return this.asyncGetUserInfoPromise;
  }

  getProfileImageDataUrl(username: string): [string, string] {
    // TODO(#17663): Remove use of performance.now with a long term fix
    // in order to avoid cache problems.
    // Here we are using prformanceTime in order to avoid cache problems.
    // For details have a look at - https://stackoverflow.com/a/126831
    let prformanceTime = '?' + performance.now().toString();
    if (AssetsBackendApiService.EMULATOR_MODE) {
      let localStoredImage = this.imageLocalStorageService.getRawImageData(
        username + '_profile_picture.png'
      );
      let defaultUrlWebp = this.urlInterpolationService.getStaticImageUrl(
        AppConstants.DEFAULT_PROFILE_IMAGE_WEBP_PATH
      );
      let defaultUrlPng = this.urlInterpolationService.getStaticImageUrl(
        AppConstants.DEFAULT_PROFILE_IMAGE_PNG_PATH
      );
      if (localStoredImage === null) {
        return [
          defaultUrlPng + prformanceTime,
          defaultUrlWebp + prformanceTime,
        ];
      }
      // Normally, we return a tuple of PNG image URL and WebP image URL.
      // In emulator mode we use local storage and we only store the PNG image.
      // To handle this we return a tuple of the same PNG images in
      // emulator mode.
      return [localStoredImage, localStoredImage];
    } else {
      let pngImageUrl = this.urlInterpolationService.interpolateUrl(
        this.assetsBackendApiService.profileImagePngUrlTemplate,
        {username: username}
      );
      let WebpImageUrl = this.urlInterpolationService.interpolateUrl(
        this.assetsBackendApiService.profileImageWebpUrlTemplate,
        {username: username}
      );
      return [pngImageUrl + prformanceTime, WebpImageUrl + prformanceTime];
    }
  }

  async setProfileImageDataUrlAsync(
    newProfileImageDataUrl: string
  ): Promise<UpdatePreferencesResponse> {
    return this.userBackendApiService.setProfileImageDataUrlAsync(
      newProfileImageDataUrl
    );
  }

  async getLoginUrlAsync(): Promise<string> {
    return this.userBackendApiService.getLoginUrlAsync(
      this.returnUrl || this.windowRef.nativeWindow.location.pathname
    );
  }

  setReturnUrl(newReturnUrl: string): void {
    this.returnUrl = newReturnUrl;
  }

  async getUserContributionRightsDataAsync(): Promise<UserContributionRightsDataBackendDict | null> {
    if (this.userContributionRightsInfo) {
      return new Promise((resolve, reject) => {
        resolve(this.userContributionRightsInfo);
      });
    }
    return this.userBackendApiService
      .getUserContributionRightsDataAsync()
      .then(userContributionRightsInfo => {
        this.userContributionRightsInfo = userContributionRightsInfo;
        return this.userContributionRightsInfo;
      });
  }

  async getUserPreferredDashboardAsync(): Promise<string> {
    return this.userBackendApiService.getPreferencesAsync().then(data => {
      return data.default_dashboard;
    });
  }

  async canUserAccessTopicsAndSkillsDashboard(): Promise<boolean> {
    return this.getUserInfoAsync().then(userInfo => {
      return (
        userInfo.isLoggedIn() &&
        (userInfo.isCurriculumAdmin() ||
          userInfo.isTopicManager() ||
          userInfo.isQuestionAdmin())
      );
    });
  }

  async canUserEditBlogPosts(): Promise<boolean> {
    return this.getUserInfoAsync().then(info => {
      return info.isBlogAdmin() || info.isBlogPostEditor();
    });
  }

  isLoggedIn(): boolean {
    return this.userInfo !== null && this.userInfo.isLoggedIn();
  }
}
