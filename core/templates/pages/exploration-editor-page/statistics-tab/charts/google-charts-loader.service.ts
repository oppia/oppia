// Copyright 2027 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Service for asynchronously loading Google Charts.
 */

import {Injectable} from '@angular/core';
import {
  InsertScriptService,
  KNOWN_SCRIPTS,
} from 'services/insert-script.service';

@Injectable({
  providedIn: 'root',
})
export class GoogleChartsLoaderService {
  private loadPromise: Promise<void> | null = null;

  constructor(private insertScriptService: InsertScriptService) {}

  loadCoreChartAsync(): Promise<void> {
    if (!this.loadPromise) {
      this.loadPromise = this.loadScriptAndCoreChartAsync().catch(error => {
        console.error('Failed to load Google Charts:', error);
        this.loadPromise = null;
        throw error;
      });
    }
    return this.loadPromise;
  }

  private async loadScriptAndCoreChartAsync(): Promise<void> {
    await new Promise<void>((resolve, reject) => {
      this.insertScriptService.loadScript(
        KNOWN_SCRIPTS.GOOGLE_CHARTS,
        () => resolve(),
        () => reject(new Error('Failed to load Google Charts loader script.'))
      );
    });

    if (typeof google === 'undefined' || !google.charts) {
      throw new Error('Google Charts loader is unavailable.');
    }

    await google.charts.load('current', {packages: ['corechart']});

    if (!google.visualization) {
      throw new Error('Google Charts corechart package failed to initialize.');
    }
  }
}
