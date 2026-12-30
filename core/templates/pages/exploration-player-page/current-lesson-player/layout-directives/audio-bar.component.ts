// Copyright 2021 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Component for a set of audio controls for a specific
 * audio translation in the learner view.
 */

import {
  Component,
  ViewChild,
  ElementRef,
  ChangeDetectorRef,
} from '@angular/core';
import {Voiceover} from 'domain/exploration/voiceover.model';
import {Subscription} from 'rxjs';
import {AssetsBackendApiService} from 'services/assets-backend-api.service';
import {AudioBarStatusService} from 'services/audio-bar-status.service';
import {AudioPlayerService} from 'services/audio-player.service';
import {PageContextService} from 'services/page-context.service';
import {SiteAnalyticsService} from 'services/site-analytics.service';
import {AudioPreloaderService} from '../../services/audio-preloader.service';
import {PlayerPositionService} from '../../services/player-position.service';
import {I18nLanguageCodeService} from 'services/i18n-language-code.service';
import {EntityVoiceoversService} from 'services/entity-voiceovers.services';
import {VoiceoverPlayerService} from '../../services/voiceover-player.service';
import {LanguageAccentToDescription} from 'domain/voiceover/voiceover-backend-api.service';
import {LocalStorageService} from 'services/local-storage.service';
import {StateEditorService} from 'components/state-editor/state-editor-properties-services/state-editor.service';
import {PlatformFeatureService} from 'services/platform-feature.service';

@Component({
  selector: 'oppia-audio-bar',
  templateUrl: './audio-bar.component.html',
  styleUrls: ['./audio-bar.component.css'],
})
export class AudioBarComponent {
  @ViewChild('audioControls', {static: false}) audioControlsRef!: ElementRef;
  lastScrollTop: number = 0;
  isPaused: boolean = true;
  directiveSubscriptions: Subscription = new Subscription();
  audioBarIsExpanded: boolean = false;
  progressBarIsShown: boolean = false;
  audioLoadingIndicatorIsShown: boolean = false;
  explorationPlayerModeIsActive: boolean;
  languageAccentCodesToDescriptions!: LanguageAccentToDescription;
  languageAccentDecriptions: string[] = [];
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
    private audioBarStatusService: AudioBarStatusService,
    private audioPlayerService: AudioPlayerService,
    private audioPreloaderService: AudioPreloaderService,
    private pageContextService: PageContextService,
    private playerPositionService: PlayerPositionService,
    private I18nLanguageCodeService: I18nLanguageCodeService,
    private siteAnalyticsService: SiteAnalyticsService,
    private entityVoiceoversService: EntityVoiceoversService,
    private voiceoverPlayerService: VoiceoverPlayerService,
    private localStorageService: LocalStorageService,
    private stateEditorService: StateEditorService,
    private cdRef: ChangeDetectorRef,
    private platformFeatureService: PlatformFeatureService
  ) {
    this.explorationPlayerModeIsActive =
      this.pageContextService.isInExplorationPlayerPage();
  }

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
        if (this.audioBarIsExpanded) {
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
        }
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
    this.audioBarIsExpanded = false;
    this.directiveSubscriptions.add(
      this.audioPlayerService.onPlaybackError.subscribe(() => {
        this.playbackRequestId++;
        this.audioLoadingIndicatorIsShown = false;
        this.isPaused = true;
        this.isUserSliding = false;
        this.restartPreloadingIfNeeded();
      })
    );
    this.progressBarIsShown = false;
    this.audioLoadingIndicatorIsShown = false;
    this.audioPreloaderService.setAudioLoadedCallback(
      this.onFinishedLoadingAudio.bind(this)
    );

    this.languageAccentDecriptions =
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
    return this.languageAccentDecriptions.length > 0;
  }

  isLanguageRTL(): boolean {
    return this.I18nLanguageCodeService.isCurrentLanguageRTL();
  }

  focusOnAudioControls(): void {
    this.audioControlsRef?.nativeElement.focus();
  }

  expandAudioBar(): void {
    this.audioBarIsExpanded = true;
    this.audioBarStatusService.markAudioBarExpanded();
    this.cdRef.detectChanges();
    this.focusOnAudioControls();
  }

  collapseAudioBar(): void {
    this.audioBarStatusService.markAudioBarCollapsed();
    this.audioBarIsExpanded = false;
    this.playbackRequestId++;
    this.audioLoadingIndicatorIsShown = false;
    this.audioPlayerService.stop();
    this.audioPlayerService.clear();
    this.restartPreloadingIfNeeded();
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

  onBackwardButtonClicked(): void {
    this.audioPlayerService.rewind(5);
    this.currentVoiceoverTime = this.audioPlayerService.getCurrentTimeInSecs();
  }

  onForwardButtonClicked(): void {
    this.audioPlayerService.forward(5);
    this.currentVoiceoverTime = this.audioPlayerService.getCurrentTimeInSecs();
  }

  updateDisplayableLanguageAccentDescription(): void {
    this.languageAccentDecriptions =
      this.voiceoverPlayerService.getLanguageAccentDescriptions();

    if (this.languageAccentDecriptions.length > 0) {
      this.selectedLanguageAccentDescription =
        this.languageAccentDecriptions[0];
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
    let entityVoiceovers =
      this.entityVoiceoversService.getActiveEntityVoiceovers();
    this.entityVoiceoversService.languageAccentCodeChangeEventEmitter.emit();

    let contentId = this.voiceoverPlayerService.activeContentId;

    let manualVoiceover = entityVoiceovers.getManualVoiceover(
      contentId
    ) as Voiceover;
    let automaticVoiceover = entityVoiceovers.getAutomaticVoiceover(
      contentId
    ) as Voiceover;

    const hasValidManualVoiceover =
      manualVoiceover && manualVoiceover.needsUpdate === false;
    const hasOutdatedOrMissingManualVoiceover =
      manualVoiceover === undefined ||
      (manualVoiceover && manualVoiceover.needsUpdate === true);

    if (hasValidManualVoiceover) {
      this.voiceoverToBePlayed = manualVoiceover;
    } else if (hasOutdatedOrMissingManualVoiceover) {
      this.voiceoverToBePlayed =
        this.isAutoVoiceoversEnabled() && automaticVoiceover
          ? automaticVoiceover
          : manualVoiceover;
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

  isAutoVoiceoversEnabled(): boolean {
    const showToLearners =
      this.platformFeatureService.status.ShowRegeneratedVoiceoversToLearners
        .isEnabled;
    const showToEditors =
      this.platformFeatureService.status.AutomaticVoiceoverRegenerationFromExp
        .isEnabled;

    const onPlayerPage = this.pageContextService.isInExplorationPlayerPage();
    const onEditorPage = this.pageContextService.isInExplorationEditorPage();

    return (onPlayerPage && showToLearners) || (onEditorPage && showToEditors);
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
