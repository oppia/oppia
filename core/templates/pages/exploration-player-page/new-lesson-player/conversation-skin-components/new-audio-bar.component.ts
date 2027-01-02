// Copyright 2024 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Component for the new audio bar
 */

import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  ViewChild,
} from '@angular/core';
import {StateEditorService} from 'components/state-editor/state-editor-properties-services/state-editor.service';
import {Voiceover} from 'domain/exploration/voiceover.model';
import {LanguageAccentToDescription} from 'domain/voiceover/voiceover-backend-api.service';
import {AudioPreloaderService} from 'pages/exploration-player-page/services/audio-preloader.service';
import {PlayerPositionService} from 'pages/exploration-player-page/services/player-position.service';
import {VoiceoverPlayerService} from 'pages/exploration-player-page/services/voiceover-player.service';
import {Subscription} from 'rxjs';
import {AssetsBackendApiService} from 'services/assets-backend-api.service';
import {AudioPlayerService} from 'services/audio-player.service';
import {EntityVoiceoversService} from 'services/entity-voiceovers.services';
import {I18nLanguageCodeService} from 'services/i18n-language-code.service';
import {PageContextService} from 'services/page-context.service';
import {SiteAnalyticsService} from 'services/site-analytics.service';
import {MobileMenuService} from 'pages/exploration-player-page/services/mobile-menu.service';

@Component({
  selector: 'oppia-new-audio-bar',
  templateUrl: './new-audio-bar.component.html',
  styleUrls: ['./new-audio-bar.component.css'],
})
export class NewAudioBarComponent {
  @ViewChild('audioControls', {static: false}) audioControlsRef!: ElementRef;
  lastScrollTop: number = 0;
  isPaused: boolean = true;
  directiveSubscriptions: Subscription = new Subscription();
  progressBarIsShown: boolean = false;
  audioLoadingIndicatorIsShown: boolean = false;
  languageAccentCodesToDescriptions!: LanguageAccentToDescription;
  languageAccentDescriptions: string[] = [];
  selectedLanguageAccentDescription!: string;
  voiceoverToBePlayed!: Voiceover | undefined;
  currentVoiceoverTime: number = 0;
  totalVoiceoverDurationSecs: number = 0;
  bufferedVoiceoverTime: number = 0;
  bufferedVoiceoverRanges: [number, number][] = [];
  isUserSliding: boolean = false;
  private playbackRequestId = 0;
  private waitingForPreloadRestart = false;

  constructor(
    private assetsBackendApiService: AssetsBackendApiService,
    private mobileMenuService: MobileMenuService,
    private audioPlayerService: AudioPlayerService,
    private audioPreloaderService: AudioPreloaderService,
    private pageContextService: PageContextService,
    private playerPositionService: PlayerPositionService,
    private I18nLanguageCodeService: I18nLanguageCodeService,
    private siteAnalyticsService: SiteAnalyticsService,
    private entityVoiceoversService: EntityVoiceoversService,
    private voiceoverPlayerService: VoiceoverPlayerService,
    private stateEditorService: StateEditorService,
    private cdRef: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.directiveSubscriptions.add(
      this.voiceoverPlayerService.onTranslationLanguageChanged.subscribe(() => {
        this.playbackRequestId++;
        this.audioLoadingIndicatorIsShown = false;
        this.audioPlayerService.stop();
        this.audioPlayerService.clear();
        this.voiceoverToBePlayed = undefined;
        this.setProgress({value: 0});
        this.updateDisplayableLanguageAccentDescription();
      })
    );

    this.directiveSubscriptions.add(
      this.voiceoverPlayerService.onActiveVoiceoverChanged.subscribe(() => {
        const voiceover = this.voiceoverPlayerService.getActiveVoiceover();
        if (this.voiceoverToBePlayed?.filename !== voiceover?.filename) {
          this.playbackRequestId++;
          this.audioPlayerService.stop();
          this.audioLoadingIndicatorIsShown = false;
          this.isUserSliding = false;
          this.voiceoverToBePlayed = voiceover;
          this.restartPreloadingIfNeeded();
        } else {
          this.voiceoverToBePlayed = voiceover;
        }
      })
    );

    this.directiveSubscriptions.add(
      this.audioPlayerService.onAutoplayAudio.subscribe(() => {
        const requestId = ++this.playbackRequestId;
        this.audioLoadingIndicatorIsShown = false;
        this.audioPlayerService.stop();
        // We use a timeout to allow for any previous audio to have
        // their 'onend' callback called. This is primarily used to
        // address delays with autogenerated audio callbacks.
        setTimeout(() => {
          if (!this.isPaused && requestId === this.playbackRequestId) {
            this.playPauseUploadedAudioTranslation();
          }
        }, 100);
      })
    );
    this.directiveSubscriptions.add(
      this.audioPlayerService.onStreamFullyBuffered.subscribe(
        (filename: string) => {
          if (this.voiceoverToBePlayed?.filename === filename) {
            this.waitingForPreloadRestart = false;
            this.audioPreloaderService.contentIdsToVoiceovers =
              this.entityVoiceoversService.getAllContentIdsToVoiceovers();
            this.audioPreloaderService.resumePreloading(
              this.getCurrentStateName(),
              filename
            );
          }
        }
      )
    );
    this.directiveSubscriptions.add(
      this.audioPlayerService.onPlaybackError.subscribe(() => {
        this.playbackRequestId++;
        this.audioLoadingIndicatorIsShown = false;
        this.isPaused = true;
        this.isUserSliding = false;
        this.restartPreloadingIfNeeded();
      })
    );
    this.directiveSubscriptions.add(
      this.audioPlayerService.viewUpdate.subscribe(() => {
        const filename = this.voiceoverToBePlayed?.filename;
        if (
          filename &&
          !this.waitingForPreloadRestart &&
          this.audioPlayerService.needsStreamingBandwidth(filename)
        ) {
          this.audioPreloaderService.pausePreloading(filename);
          this.waitingForPreloadRestart = true;
        }
      })
    );
    this.progressBarIsShown = false;
    this.audioLoadingIndicatorIsShown = false;
    this.audioPreloaderService.setAudioLoadedCallback(
      this.onFinishedLoadingAudio.bind(this)
    );

    this.languageAccentDescriptions =
      this.voiceoverPlayerService.getLanguageAccentDescriptions();
  }

  ngOnDestroy(): void {
    this.playbackRequestId++;
    this.directiveSubscriptions.unsubscribe();
    if (this.waitingForPreloadRestart) {
      this.audioPlayerService.stop();
      this.restartPreloadingIfNeeded();
    }
  }

  getSidebarIsExpanded(): boolean {
    return this.mobileMenuService.getSidebarIsExpanded();
  }

  ngAfterContentChecked(): void {
    if (this.audioPlayerService.isTrackLoaded()) {
      if (!this.isUserSliding) {
        this.currentVoiceoverTime =
          this.audioPlayerService.getCurrentTimeInSecs();
      }
      this.bufferedVoiceoverTime =
        this.audioPlayerService.getBufferedTimeInSecs();
      this.bufferedVoiceoverRanges =
        this.audioPlayerService.getBufferedRangesInSecs();
      const audioDuration = this.audioPlayerService.getAudioDuration();
      this.totalVoiceoverDurationSecs =
        audioDuration > 0
          ? audioDuration
          : this.voiceoverToBePlayed?.durationSecs ?? 0;
    } else {
      this.currentVoiceoverTime = 0;
      this.bufferedVoiceoverTime = 0;
      this.bufferedVoiceoverRanges = [];
      if (this.waitingForPreloadRestart && !this.audioLoadingIndicatorIsShown) {
        this.restartPreloadingIfNeeded();
      }
    }
  }

  onSlidingStateChange(isSliding: boolean): void {
    this.isUserSliding = isSliding;
  }

  setProgress(val: {value: number}): void {
    this.isUserSliding = false;
    this.currentVoiceoverTime = val.value;
    this.audioPlayerService.setCurrentTime(val.value);
  }

  isAudioBarAvailable(): boolean {
    return this.languageAccentDescriptions.length > 0;
  }

  isLanguageRTL(): boolean {
    return this.I18nLanguageCodeService.isCurrentLanguageRTL();
  }

  isAudioPlaying(): boolean {
    return this.audioPlayerService.isPlaying();
  }

  isAudioBuffering(): boolean {
    return (
      this.audioLoadingIndicatorIsShown || this.audioPlayerService.isBuffering()
    );
  }

  isAudioAvailableInCurrentLanguageAccent(): boolean {
    return this.voiceoverToBePlayed !== undefined;
  }

  doesCurrentAudioTranslationNeedUpdate(): boolean {
    return this.voiceoverToBePlayed?.needsUpdate ?? false;
  }

  updateDisplayableLanguageAccentDescription(): void {
    this.languageAccentDescriptions =
      this.voiceoverPlayerService.getLanguageAccentDescriptions();

    if (this.languageAccentDescriptions.length > 0) {
      this.selectedLanguageAccentDescription =
        this.languageAccentDescriptions[0];
      this.updateSelectedLanguageAccent();
    }
  }

  updateSelectedLanguageAccent(): void {
    this.playbackRequestId++;
    this.audioLoadingIndicatorIsShown = false;
    this.audioPlayerService.stop();
    this.audioPlayerService.clear();
    this.setProgress({value: 0});
    let languageAccentCode =
      this.voiceoverPlayerService.languageAccentDescriptionsToCodes[
        this.selectedLanguageAccentDescription as string
      ];
    this.entityVoiceoversService.setActiveLanguageAccentCode(
      languageAccentCode
    );
    let entityVoiceover =
      this.entityVoiceoversService.getActiveEntityVoiceovers();

    let contentId = this.voiceoverPlayerService.activeContentId;

    let manualVoiceover = entityVoiceover.getManualVoiceover(
      contentId
    ) as Voiceover;
    let automaticVoiceover = entityVoiceover.getAutomaticVoiceover(
      contentId
    ) as Voiceover;

    this.voiceoverToBePlayed = undefined;
    if (manualVoiceover && manualVoiceover.needsUpdate === false) {
      this.voiceoverToBePlayed = manualVoiceover;
    } else if (automaticVoiceover && automaticVoiceover.needsUpdate === false) {
      this.voiceoverToBePlayed = automaticVoiceover;
    }

    this.audioPreloaderService.contentIdsToVoiceovers =
      this.entityVoiceoversService.getAllContentIdsToVoiceovers();
    if (this.waitingForPreloadRestart) {
      this.restartPreloadingIfNeeded();
    } else {
      this.audioPreloaderService.restartAudioPreloader(
        this.getCurrentStateName()
      );
    }
  }

  getCurrentStateName(): string {
    if (this.pageContextService.isInExplorationPlayerPage()) {
      return this.playerPositionService.getCurrentStateName();
    }
    return this.stateEditorService.getActiveStateName() as string;
  }

  onPlayButtonClicked(): void {
    if (this.audioLoadingIndicatorIsShown) {
      this.playbackRequestId++;
      this.audioLoadingIndicatorIsShown = false;
      this.isPaused = true;
      this.audioPlayerService.stop();
      this.restartPreloadingIfNeeded();
      return;
    }
    this.isPaused = this.isAudioPlaying() || this.isAudioBuffering();
    this.progressBarIsShown = true;

    if (this.voiceoverToBePlayed) {
      this.playPauseUploadedAudioTranslation();
    }

    this.siteAnalyticsService.registerStartAudioPlayedEvent(
      this.pageContextService.getExplorationId(),
      this.playerPositionService.getDisplayedCardIndex()
    );
  }

  isCached(audioTranslation: Voiceover): boolean {
    return this.assetsBackendApiService.isCached(audioTranslation.filename);
  }

  playPauseUploadedAudioTranslation(): void {
    if (!this.isAudioPlaying() && !this.isAudioBuffering()) {
      if (this.audioPlayerService.isTrackLoaded()) {
        this.audioPlayerService.play();
      } else {
        this.loadAndPlayAudioTranslation();
      }
    } else {
      this.audioPlayerService.pause();
      if (!this.audioPlayerService.isTrackLoaded()) {
        this.restartPreloadingIfNeeded();
      }
    }
  }

  playCachedAudioTranslation(audioFilename: string): void {
    const requestId = ++this.playbackRequestId;
    this.audioPlayerService.loadAsync(audioFilename).then(
      () => {
        if (requestId !== this.playbackRequestId) {
          return;
        }
        this.audioLoadingIndicatorIsShown = false;
        this.audioPlayerService.play();
      },
      () => {
        if (requestId !== this.playbackRequestId) {
          return;
        }
        this.audioLoadingIndicatorIsShown = false;
        this.isPaused = true;
        this.restartPreloadingIfNeeded();
      }
    );
  }

  /**
   * Called when an audio file finishes loading.
   * @param {string} audioFilename - Filename of the audio file that
   *                                 finished loading.
   */
  onFinishedLoadingAudio(audioFilename: string): void {
    let mostRecentlyRequestedAudioFilename =
      this.audioPreloaderService.getMostRecentlyRequestedAudioFilename();
    if (
      this.audioLoadingIndicatorIsShown &&
      !this.audioPlayerService.isPlaying() &&
      !this.audioPlayerService.isTrackLoaded() &&
      audioFilename === mostRecentlyRequestedAudioFilename
    ) {
      this.playCachedAudioTranslation(audioFilename);
    }
  }

  private restartPreloadingIfNeeded(): void {
    if (!this.waitingForPreloadRestart) {
      return;
    }
    this.waitingForPreloadRestart = false;
    this.audioPreloaderService.contentIdsToVoiceovers =
      this.entityVoiceoversService.getAllContentIdsToVoiceovers();
    this.audioPreloaderService.resumePreloading(
      this.getCurrentStateName(),
      this.voiceoverToBePlayed?.filename
    );
  }

  loadAndPlayAudioTranslation(): void {
    let audioTranslation = this.voiceoverToBePlayed;

    if (audioTranslation) {
      this.audioLoadingIndicatorIsShown = true;
      this.audioPreloaderService.setMostRecentlyRequestedAudioFilename(
        audioTranslation.filename
      );
      if (!this.isCached(audioTranslation)) {
        this.audioPreloaderService.pausePreloading(audioTranslation.filename);
        this.waitingForPreloadRestart = true;
      }
      this.playCachedAudioTranslation(audioTranslation.filename);
    }
  }
}
