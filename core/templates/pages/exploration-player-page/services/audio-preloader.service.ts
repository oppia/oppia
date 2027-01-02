// Copyright 2017 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Service to preload audio into AssetsBackendApiService's cache.
 */

import {Injectable, OnDestroy} from '@angular/core';

import {AppConstants} from 'app.constants';
import {Exploration} from 'domain/exploration/exploration.model';
import {Voiceover} from 'domain/exploration/voiceover.model';
import {AssetsBackendApiService} from 'services/assets-backend-api.service';
import {ComputeGraphService} from 'services/compute-graph.service';
import {PageContextService} from 'services/page-context.service';

const DEFERRED_PLAYER_PRELOAD_DELAY_MS = 2500;
const MAX_AUDIO_PRELOAD_RETRIES = 2;

@Injectable({
  providedIn: 'root',
})
export class AudioPreloaderService implements OnDestroy {
  private preloadGeneration = 0;
  private activePreloadKey: string | null = null;
  private isPaused = false;
  private waitingForOnline = false;
  private retryCounts: {[filename: string]: number} = {};
  private onlineListener: (() => void) | null = null;
  private kickOffTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private filenamesOfAudioCurrentlyDownloading: string[] = [];
  private filenamesOfAudioToBeDownloaded: string[] = [];
  public contentIdsToVoiceovers: {[contentId: string]: Voiceover[]} = {};

  // These properties are initialized using Angular lifecycle hooks
  // and we need to do non-null assertion. For more information, see
  // https://github.com/oppia/oppia/wiki/Guide-on-defining-types#ts-7-1
  public exploration!: Exploration;
  private audioLoadedCallback!: (_: string) => void;
  // The following property can be null, when there is no recently
  // requested audio filename.
  private mostRecentlyRequestedAudioFilename: string | null = null;

  constructor(
    private assetsBackendApiService: AssetsBackendApiService,
    private computeGraphService: ComputeGraphService,
    private pageContextService: PageContextService
  ) {}

  init(exploration: Exploration): void {
    this.cancelPreloading();
    this.exploration = exploration;
  }

  ngOnDestroy(): void {
    this.cancelPreloading();
  }

  private clearOnlineListener(): void {
    this.waitingForOnline = false;
    if (typeof window !== 'undefined' && this.onlineListener !== null) {
      window.removeEventListener('online', this.onlineListener);
      this.onlineListener = null;
    }
  }

  private waitForOnline(): void {
    this.waitingForOnline = true;
    if (typeof window !== 'undefined' && this.onlineListener === null) {
      this.onlineListener = () => {
        this.clearOnlineListener();
        this.fillDownloadQueue();
      };
      window.addEventListener('online', this.onlineListener);
    }
  }

  private isBrowserOffline(): boolean {
    return typeof navigator !== 'undefined' && navigator.onLine === false;
  }

  private clearDeferredKickOffTimer(): void {
    if (this.kickOffTimeoutId !== null) {
      clearTimeout(this.kickOffTimeoutId);
      this.kickOffTimeoutId = null;
    }
  }

  private getMaxConcurrentDownloads(): number {
    return this.pageContextService.isInExplorationPlayerPage()
      ? 1
      : AppConstants.MAX_NUM_AUDIO_FILES_TO_DOWNLOAD_SIMULTANEOUSLY;
  }

  private buildPreloadKey(
    sourceStateName: string,
    targetFilenames: string[],
    excludedAudioFilename?: string
  ): string {
    return JSON.stringify({
      sourceStateName,
      excludedAudioFilename: excludedAudioFilename ?? null,
      filenames: targetFilenames,
    });
  }

  private fillDownloadQueue(): void {
    if (this.isPaused || this.waitingForOnline) {
      return;
    }
    if (this.isBrowserOffline()) {
      this.waitForOnline();
      return;
    }
    const numFilesToDownload =
      this.getMaxConcurrentDownloads() -
      this.filenamesOfAudioCurrentlyDownloading.length;
    if (numFilesToDownload > 0) {
      const filesToDownload = this.filenamesOfAudioToBeDownloaded.splice(
        0,
        numFilesToDownload
      );
      filesToDownload.forEach(filename => this.loadAudio(filename));
      this.filenamesOfAudioCurrentlyDownloading.push(...filesToDownload);
    }
  }

  kickOffAudioPreloader(
    sourceStateName: string,
    excludedAudioFilename?: string,
    deferInPlayer = true
  ): void {
    const targetFilenames = this.getAudioFilenamesInBfsOrder(
      sourceStateName
    ).filter(filename => filename !== excludedAudioFilename);
    const preloadKey = this.buildPreloadKey(
      sourceStateName,
      targetFilenames,
      excludedAudioFilename
    );
    if (this.activePreloadKey === preloadKey) {
      if (this.kickOffTimeoutId === null) {
        this.fillDownloadQueue();
      }
      return;
    }
    this.clearDeferredKickOffTimer();
    this.activePreloadKey = preloadKey;
    this.filenamesOfAudioToBeDownloaded = targetFilenames.filter(
      filename =>
        !this.assetsBackendApiService.isCached(filename) &&
        !this.isLoadingAudioFile(filename)
    );
    if (
      !this.isPaused &&
      deferInPlayer &&
      this.pageContextService.isInExplorationPlayerPage()
    ) {
      this.kickOffTimeoutId = setTimeout(() => {
        this.kickOffTimeoutId = null;
        this.fillDownloadQueue();
      }, DEFERRED_PLAYER_PRELOAD_DELAY_MS);
      return;
    }
    this.fillDownloadQueue();
  }

  isLoadingAudioFile(filename: string): boolean {
    return this.filenamesOfAudioCurrentlyDownloading.indexOf(filename) !== -1;
  }

  restartAudioPreloader(
    sourceStateName: string,
    excludedAudioFilename?: string
  ): void {
    if (this.exploration === undefined) {
      this.cancelPreloading();
      this.kickOffAudioPreloader(sourceStateName, excludedAudioFilename, false);
      return;
    }
    const targetFilenames = this.getAudioFilenamesInBfsOrder(
      sourceStateName
    ).filter(filename => filename !== excludedAudioFilename);
    const preloadKey = this.buildPreloadKey(
      sourceStateName,
      targetFilenames,
      excludedAudioFilename
    );
    if (this.activePreloadKey === preloadKey) {
      if (this.kickOffTimeoutId === null) {
        this.fillDownloadQueue();
      }
      return;
    }
    this.clearDeferredKickOffTimer();
    const targetSet = new Set(targetFilenames);
    const downloadsToAbort = this.filenamesOfAudioCurrentlyDownloading.filter(
      filename => !targetSet.has(filename)
    );
    downloadsToAbort.forEach(filename => {
      this.assetsBackendApiService.abortAudioDownload(filename);
    });
    this.filenamesOfAudioCurrentlyDownloading =
      this.filenamesOfAudioCurrentlyDownloading.filter(filename =>
        targetSet.has(filename)
      );
    this.activePreloadKey = null;
    this.kickOffAudioPreloader(sourceStateName, excludedAudioFilename);
  }

  pausePreloading(excludedAudioFilename?: string): void {
    this.clearDeferredKickOffTimer();
    this.isPaused = true;
    if (excludedAudioFilename !== undefined) {
      this.filenamesOfAudioToBeDownloaded =
        this.filenamesOfAudioToBeDownloaded.filter(
          filename => filename !== excludedAudioFilename
        );
    }
    if (this.filenamesOfAudioCurrentlyDownloading.length > 0) {
      this.preloadGeneration++;
      const inFlightFiles = [...this.filenamesOfAudioCurrentlyDownloading];
      this.filenamesOfAudioCurrentlyDownloading.length = 0;
      const filesToRequeue: string[] = [];
      inFlightFiles.forEach(filename => {
        this.assetsBackendApiService.abortAudioDownload(filename);
        if (filename === excludedAudioFilename) {
          this.activePreloadKey = null;
        } else if (
          this.filenamesOfAudioToBeDownloaded.indexOf(filename) === -1
        ) {
          filesToRequeue.push(filename);
        }
      });
      if (filesToRequeue.length > 0) {
        this.filenamesOfAudioToBeDownloaded.unshift(...filesToRequeue);
      }
    }
  }

  resumePreloading(
    sourceStateName?: string,
    excludedAudioFilename?: string
  ): void {
    this.clearDeferredKickOffTimer();
    this.isPaused = false;
    if (sourceStateName !== undefined) {
      this.restartAudioPreloader(sourceStateName, excludedAudioFilename);
      this.clearDeferredKickOffTimer();
      this.fillDownloadQueue();
    } else {
      this.fillDownloadQueue();
    }
  }

  setAudioLoadedCallback(audioLoadedCallback: (_: string) => void): void {
    this.audioLoadedCallback = audioLoadedCallback;
  }

  setMostRecentlyRequestedAudioFilename(filename: string): void {
    this.mostRecentlyRequestedAudioFilename = filename;
  }

  clearMostRecentlyRequestedAudioFilename(): void {
    this.mostRecentlyRequestedAudioFilename = null;
  }

  // This function returns null when there is no recently requested
  // audio filename.
  getMostRecentlyRequestedAudioFilename(): string | null {
    return this.mostRecentlyRequestedAudioFilename;
  }

  getFilenamesOfAudioCurrentlyDownloading(): string[] {
    return this.filenamesOfAudioCurrentlyDownloading;
  }

  private getAudioFilenamesInBfsOrder(sourceStateName: string): string[] {
    const initialStateName = this.exploration.getInitialState().name;
    let bfsTraversalOfStates: string[] = [];
    if (initialStateName !== null) {
      bfsTraversalOfStates =
        this.computeGraphService.computeBfsTraversalOfStates(
          initialStateName,
          this.exploration.getStates(),
          sourceStateName
        );
    }
    const statesToPreload = this.pageContextService.isInExplorationPlayerPage()
      ? bfsTraversalOfStates.filter(stateName => stateName !== sourceStateName)
      : bfsTraversalOfStates;
    const audioFilenamesInBfsOrder = [];
    for (const stateName of statesToPreload) {
      let contentIds = this.getAllContentIdsFromState(stateName) as string[];
      for (let contentId of contentIds) {
        let voiceovers = this.contentIdsToVoiceovers[contentId];
        if (voiceovers === undefined) {
          continue;
        }

        for (let voiceover of voiceovers) {
          let filename = voiceover.filename;
          if (audioFilenamesInBfsOrder.indexOf(filename) === -1) {
            audioFilenamesInBfsOrder.push(voiceover.filename);
          }
        }
      }
    }
    return audioFilenamesInBfsOrder;
  }

  getAllContentIdsFromState(stateName: string): string[] | undefined {
    let state = this.exploration.states.getState(stateName);
    if (state !== undefined) {
      return state.getAllContentIds();
    }
  }

  private loadAudio(audioFilename: string): void {
    const generation = this.preloadGeneration;
    this.assetsBackendApiService
      .loadAudio(this.pageContextService.getExplorationId(), audioFilename)
      .then(
        loadedAudio => {
          if (generation !== this.preloadGeneration) {
            return;
          }
          const index = this.filenamesOfAudioCurrentlyDownloading.findIndex(
            filename => filename === loadedAudio.filename
          );
          if (index !== -1) {
            this.filenamesOfAudioCurrentlyDownloading.splice(index, 1);
          }

          delete this.retryCounts[loadedAudio.filename];
          this.fillDownloadQueue();

          if (this.audioLoadedCallback) {
            this.audioLoadedCallback(loadedAudio.filename);
          }
        },
        () => {
          if (generation !== this.preloadGeneration) {
            return;
          }
          const index = this.filenamesOfAudioCurrentlyDownloading.findIndex(
            filename => filename === audioFilename
          );
          if (index !== -1) {
            this.filenamesOfAudioCurrentlyDownloading.splice(index, 1);
          }

          if (this.isBrowserOffline()) {
            if (
              this.filenamesOfAudioToBeDownloaded.indexOf(audioFilename) === -1
            ) {
              this.filenamesOfAudioToBeDownloaded.unshift(audioFilename);
            }
            this.waitForOnline();
            return;
          }

          const status =
            this.assetsBackendApiService.getLastFailedDownloadStatus(
              audioFilename
            );
          if (
            status !== undefined &&
            status >= 400 &&
            status < 500 &&
            status !== 408 &&
            status !== 429
          ) {
            this.fillDownloadQueue();
            return;
          }

          const retries = (this.retryCounts[audioFilename] || 0) + 1;
          if (retries <= MAX_AUDIO_PRELOAD_RETRIES) {
            this.retryCounts[audioFilename] = retries;
            if (
              this.filenamesOfAudioToBeDownloaded.indexOf(audioFilename) === -1
            ) {
              this.filenamesOfAudioToBeDownloaded.push(audioFilename);
            }
          }
          this.fillDownloadQueue();
        }
      );
  }

  cancelPreloading(): void {
    this.clearDeferredKickOffTimer();
    this.clearOnlineListener();
    this.retryCounts = {};
    this.preloadGeneration++;
    this.activePreloadKey = null;
    this.isPaused = false;
    this.filenamesOfAudioToBeDownloaded.length = 0;
    this.assetsBackendApiService.abortAllCurrentAudioDownloads();
    this.filenamesOfAudioCurrentlyDownloading.length = 0;
  }
}
