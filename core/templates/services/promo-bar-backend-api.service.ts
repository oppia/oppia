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
 * @fileoverview The backend API service to fetch promo bar data.
 */

import {HttpClient} from '@angular/common/http';
import {Inject, Injectable, PLATFORM_ID} from '@angular/core';
import {isPlatformBrowser} from '@angular/common';
import {PromoBar, PromoBarBackendDict} from 'domain/promo_bar/promo-bar.model';

import {ServicesConstants} from 'services/services.constants';

@Injectable({
  providedIn: 'root',
})
export class PromoBarBackendApiService {
  constructor(
    private http: HttpClient,
    @Inject(PLATFORM_ID) private platformId: string
  ) {}

  async getPromoBarDataAsync(): Promise<PromoBar> {
    // The promo bar is not part of the server-rendered page, and the server
    // cannot issue XHR requests. Returning the empty promo bar keeps the
    // template's initial render deterministic.
    if (!isPlatformBrowser(this.platformId)) {
      return PromoBar.createEmpty();
    }
    if (!ServicesConstants.ENABLE_PROMO_BAR) {
      return new Promise((resolve, reject) => {
        resolve(PromoBar.createEmpty());
      });
    }

    return new Promise((resolve, reject) => {
      this.http
        .get<PromoBarBackendDict>(ServicesConstants.PROMO_BAR_URL, {})
        .toPromise()
        .then(
          (response: PromoBarBackendDict) => {
            resolve(PromoBar.createFromBackendDict(response));
          },
          errorResponse => {
            reject(errorResponse.error.error);
          }
        );
    });
  }

  async updatePromoBarDataAsync(
    promoBarEnabled: boolean,
    promoBarMessage: string
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      this.http
        .put<PromoBarBackendDict>(ServicesConstants.PROMO_BAR_URL, {
          promo_bar_enabled: promoBarEnabled,
          promo_bar_message: promoBarMessage,
        })
        .toPromise()
        .then(
          () => {
            resolve();
          },
          errorResponse => {
            reject(errorResponse.error.error);
          }
        );
    });
  }
}
