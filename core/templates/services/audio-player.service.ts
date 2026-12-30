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
 * @fileoverview Service to operate the playback of audio.
 */

import {EventEmitter, Injectable, NgZone} from '@angular/core';
import {AppConstants} from 'app.constants';
import {AudioFile} from 'domain/utilities/audio-file.model';
import {AudioTranslations} from 'pages/exploration-player-page/services/audio-translation-manager.service';
import {AssetsBackendApiService} from './assets-backend-api.service';
import {PageContextService} from './page-context.service';
import {Howl} from 'howler';
import {NativeAudioStream} from './native-audio-stream';
import {interval, Subject} from 'rxjs';
import {takeUntil} from 'rxjs/operators';

export interface AutoPlayAudioEvent {
  audioTranslations: AudioTranslations;
  html: string;
  componentName: string;
}

const SEEK_GRACE_PERIOD_MS = 1500;

interface HowlSound {
  _node?: HTMLAudioElement;
  _seek?: number;
}

@Injectable({
  providedIn: 'root',
})
export class AudioPlayerService {
  // 'currentTrackFilename','currentTrack' and 'lastPauseOrSeekPos'
  // will be 'null' when the track is not selected or ended.
  private _currentTrackFilename: string | null = null;
  private _currentTrack: Howl | null = null;
  private _loadGeneration = 0;
  private _pendingLoadReject: (() => void) | null = null;
  private _stream: NativeAudioStream | null = null;
  private _objectUrl: string | null = null;
  private _playRequested = false;
  private _currentSoundId: number | null = null;
  private _lastPauseOrSeekPos: number | null = null;
  private _seekGraceUntil: number = 0;
  private _updateViewEventEmitter = new EventEmitter<void>();
  private _autoplayAudioEventEmitter =
    new EventEmitter<void | AutoPlayAudioEvent>();
  private _canPlayThroughEventEmitter = new EventEmitter<string>();
  private _streamFullyBufferedEventEmitter = new EventEmitter<string>();
  private _playbackErrorEventEmitter = new EventEmitter<void>();

  private _stopIntervalSubject = new Subject<void>();
  constructor(
    private assetsBackendApiService: AssetsBackendApiService,
    private pageContextService: PageContextService,
    private ngZone: NgZone
  ) {}

  private async _loadAsync(
    filename: string,
    successCallback: () => void,
    errorCallback: (reason?: string[]) => void
  ) {
    if (this._currentTrackFilename === filename) {
      successCallback();
      return;
    }
    this.stop();
    const generation = this._loadGeneration;
    const explorationId = this.pageContextService.getExplorationId();

    if (!this.assetsBackendApiService.isCached(filename)) {
      const audioDownloadUrl = this.assetsBackendApiService.getAudioDownloadUrl(
        AppConstants.ENTITY_TYPE.EXPLORATION,
        explorationId,
        filename
      );
      const stream: NativeAudioStream = new NativeAudioStream(
        audioDownloadUrl,
        {
          update: () =>
            this.ngZone.run(() => {
              if (this._stream === stream) {
                this._updateViewEventEmitter.emit();
              }
            }),
          ended: () =>
            this.ngZone.run(() => {
              if (this._stream === stream) {
                this._releaseTrack(false);
                this._updateViewEventEmitter.emit();
              }
            }),
          error: () =>
            this.ngZone.run(() => {
              if (this._stream === stream) {
                this._releaseTrack(true);
                this._playbackErrorEventEmitter.emit();
                this._updateViewEventEmitter.emit();
              }
            }),
          fullyBuffered: () =>
            this.ngZone.run(() => {
              if (this._stream === stream) {
                this._streamFullyBufferedEventEmitter.emit(filename);
              }
            }),
          canPlayThrough: () =>
            this.ngZone.run(() => {
              if (this._stream === stream) {
                this._canPlayThroughEventEmitter.emit(filename);
              }
            }),
        }
      );
      this._stream = stream;
      this._currentTrackFilename = filename;
      successCallback();
      return;
    }

    this.assetsBackendApiService.loadAudio(explorationId, filename).then(
      (loadedAudioFile: AudioFile) => {
        if (generation !== this._loadGeneration) {
          errorCallback();
          return;
        }
        this._objectUrl = URL.createObjectURL(loadedAudioFile.data);
        const track = new Howl({
          src: [this._objectUrl],
          format: ['mp3'],
        });
        this._currentTrack = track;
        this._pendingLoadReject = () => errorCallback();
        track.on('load', () => {
          if (this._currentTrack !== track) {
            return;
          }
          this._pendingLoadReject = null;
          this._stopIntervalSubject.next();
          this._currentTrackFilename = loadedAudioFile.filename;
          this._lastPauseOrSeekPos = 0;
          this._seekGraceUntil = 0;
          successCallback();
        });
        this._registerTrackEvents(track, errorCallback);
      },
      e => errorCallback(e)
    );
  }

  private _registerTrackEvents(
    track: Howl,
    errorCallback?: (reason?: string[]) => void
  ): void {
    track.on('seek', () => {
      if (this._currentTrack === track) {
        this._seekGraceUntil = 0;
      }
    });
    track.on('end', () => {
      if (this._currentTrack === track) {
        this.ngZone.run(() => {
          this._releaseTrack(false);
          this._updateViewEventEmitter.emit();
        });
      }
    });
    const handleError = () => {
      if (this._currentTrack !== track) {
        return;
      }
      this.ngZone.run(() => {
        this._pendingLoadReject = null;
        this._releaseTrack(true);
        errorCallback?.();
        this._playbackErrorEventEmitter.emit();
        this._updateViewEventEmitter.emit();
      });
    };
    track.on('loaderror', handleError);
    track.on('playerror', handleError);
  }

  async loadAsync(filename: string): Promise<void> {
    return new Promise((resolve, reject) => {
      this._loadAsync(filename, resolve, reject);
    });
  }

  play(): void {
    if (this._stream) {
      this.ngZone.runOutsideAngular(() => this._stream?.play());
      return;
    }
    if (!this._currentTrack || this._playRequested || this.isPlaying()) {
      return;
    }
    this._playRequested = true;

    this.ngZone.runOutsideAngular(() => {
      this._stopIntervalSubject.next();
      if (this._currentTrack !== null && this._lastPauseOrSeekPos) {
        if (this._currentSoundId !== null) {
          this._currentTrack.seek(
            this._lastPauseOrSeekPos,
            this._currentSoundId
          );
        } else {
          this._currentTrack.seek(this._lastPauseOrSeekPos);
        }
      }
      interval(500)
        .pipe(takeUntil(this._stopIntervalSubject))
        .subscribe(() => {
          this.ngZone.run(() => {
            this._updateViewEventEmitter.emit();
          });
        });
      // 'currentTrack' is not null since the audio event has been emitted
      // and that is why we use '?'.
      if (this._currentTrack) {
        const track = this._currentTrack;
        const soundId =
          this._currentSoundId !== null
            ? track.play(this._currentSoundId)
            : track.play();
        if (this._currentTrack === track) {
          this._currentSoundId = soundId;
        }
      }
    });
  }

  pause(): void {
    if (this._stream) {
      this._stream.pause();
      this._stopIntervalSubject.next();
      return;
    }
    if (!this.isPlaying() && !this._playRequested) {
      return;
    }
    this._playRequested = false;
    this._lastPauseOrSeekPos = Math.floor(this.getCurrentTimeInSecs());
    this._currentTrack?.pause();
    this._stopIntervalSubject.next();
  }

  stop(): void {
    this._releaseTrack(true);
  }

  private _releaseTrack(stopPlayback: boolean): void {
    this._loadGeneration++;
    const pendingLoadReject = this._pendingLoadReject;
    this._pendingLoadReject = null;
    if (pendingLoadReject) {
      pendingLoadReject();
    }
    const track = this._currentTrack;
    const stream = this._stream;
    this._stream = null;
    this._currentTrack = null;
    this._currentTrackFilename = null;
    this._lastPauseOrSeekPos = null;
    this._seekGraceUntil = 0;
    this._currentSoundId = null;
    this._playRequested = false;
    if (stream) {
      stream.dispose();
      this._stopIntervalSubject.next();
    }
    if (track) {
      this._stopIntervalSubject.next();
      if (stopPlayback) {
        track.stop();
      }
      track.unload?.();
    }
    if (this._objectUrl !== null) {
      URL.revokeObjectURL(this._objectUrl);
      this._objectUrl = null;
    }
  }

  private _getPrimarySound(): HowlSound | undefined {
    const track = this._currentTrack as unknown as {_sounds?: HowlSound[]};
    return track?._sounds?.[0];
  }

  private _seekTo(currentTrack: Howl, targetPos: number): void {
    const roundedPos = Math.floor(targetPos * 10) / 10;
    this._lastPauseOrSeekPos = roundedPos;
    this._seekGraceUntil = Date.now() + SEEK_GRACE_PERIOD_MS;

    const track = currentTrack as unknown as {_webAudio?: boolean};
    const sound = this._getPrimarySound();
    const node = sound?._node;
    // On HTML5 audio, Howl.seek() pauses and restarts playback via setTimeout,
    // which causes play/pause flicker and race conditions on rapid seeks.
    // Updating node.currentTime directly seeks natively without pausing.
    if (!track._webAudio && node && typeof node.pause === 'function') {
      (sound as HowlSound)._seek = targetPos;
      node.currentTime = targetPos;
    } else if (this._currentSoundId !== null) {
      currentTrack.seek(targetPos, this._currentSoundId);
    } else {
      currentTrack.seek(targetPos);
    }
  }

  rewind(seconds: number): void {
    if (this._stream) {
      this._stream.seek(this._stream.currentTime - seconds);
      return;
    }
    if (!this._currentTrack) {
      return;
    }
    const currentSeconds = this._currentTrack.seek();
    if (typeof currentSeconds !== 'number') {
      return;
    }
    const basePos =
      Date.now() < this._seekGraceUntil && this._lastPauseOrSeekPos !== null
        ? this._lastPauseOrSeekPos
        : currentSeconds;
    const rewindTo = basePos - seconds;
    const targetPos = rewindTo > 0 ? rewindTo : 0;
    this._seekTo(this._currentTrack, targetPos);
  }

  forward(seconds: number): void {
    if (this._stream) {
      this._stream.seek(this._stream.currentTime + seconds);
      return;
    }
    if (!this._currentTrack) {
      return;
    }
    const currentSeconds = this._currentTrack.seek();
    if (typeof currentSeconds !== 'number') {
      return;
    }
    const basePos =
      Date.now() < this._seekGraceUntil && this._lastPauseOrSeekPos !== null
        ? this._lastPauseOrSeekPos
        : currentSeconds;
    if (basePos + seconds < this._currentTrack.duration()) {
      this._seekTo(this._currentTrack, basePos + seconds);
    }
  }

  getCurrentTimeInSecs(): number {
    if (this._stream) {
      return this._stream.currentTime;
    }
    if (!this._currentTrack) {
      return 0;
    }
    const sound = this._getPrimarySound();
    if (sound?._node?.seeking || Date.now() < this._seekGraceUntil) {
      return this._lastPauseOrSeekPos ?? 0;
    }
    const currentTime = this._currentTrack.seek();
    if (typeof currentTime !== 'number') {
      return this._lastPauseOrSeekPos ?? 0;
    }
    return Math.floor(currentTime * 10) / 10;
  }

  setCurrentTime(val: number): void {
    if (this._stream) {
      this._stream.seek(val);
      return;
    }
    if (!this._currentTrack) {
      return;
    }
    if (val < 0) {
      this._seekTo(this._currentTrack, 0);
      return;
    }
    const trackDuration = this._currentTrack.duration();
    if (trackDuration > 0 && val > trackDuration) {
      this._seekTo(this._currentTrack, trackDuration);
      return;
    }
    this._seekTo(this._currentTrack, Math.floor(val));
  }

  getAudioDuration(): number {
    if (this._stream) {
      return this._stream.duration;
    }
    if (this._currentTrack) {
      return this._currentTrack.duration();
    } else {
      return 0;
    }
  }

  getBufferedTimeInSecs(): number {
    if (this._stream) {
      const position = this._stream.currentTime;
      return (
        this._stream.bufferedRanges.find(
          ([start, end]) => start <= position && position <= end
        )?.[1] ?? 0
      );
    }
    if (!this._currentTrack) {
      return 0;
    }
    const node = this._getPrimarySound()?._node;
    if (node && node.buffered) {
      if (node.buffered.length === 0) {
        return 0;
      }
      const currentTime = node.currentTime;
      for (let i = 0; i < node.buffered.length; i++) {
        if (
          node.buffered.start(i) <= currentTime &&
          currentTime <= node.buffered.end(i)
        ) {
          return Math.floor(node.buffered.end(i) * 10) / 10;
        }
      }
      return 0;
    }
    return this.getAudioDuration();
  }

  getBufferedRangesInSecs(): [number, number][] {
    if (this._stream) {
      return this._stream.bufferedRanges;
    }
    if (!this._currentTrack) {
      return [];
    }
    const node = this._getPrimarySound()?._node;
    if (node && node.buffered) {
      const ranges: [number, number][] = [];
      for (let i = 0; i < node.buffered.length; i++) {
        const start = Math.floor(node.buffered.start(i) * 10) / 10;
        const end = Math.floor(node.buffered.end(i) * 10) / 10;
        if (end > start) {
          ranges.push([start, end]);
        }
      }
      return ranges;
    }
    const duration = this.getAudioDuration();
    return duration > 0 ? [[0, duration]] : [];
  }

  isPlaying(): boolean {
    return this._stream
      ? this._stream.isPlaying
      : this._currentTrack !== null && this._currentTrack.playing();
  }

  needsStreamingBandwidth(filename: string): boolean {
    return (
      this._currentTrackFilename === filename &&
      this._stream !== null &&
      this._stream.isPlaybackRequested &&
      !this._stream.isFullyBuffered
    );
  }

  isBuffering(): boolean {
    return this._stream?.isBuffering ?? false;
  }

  isTrackLoaded(): boolean {
    return this._stream !== null || this._currentTrack !== null;
  }

  clear(): void {
    this.stop();
  }

  isPlaybackRequested(): boolean {
    return this._stream?.isPlaybackRequested ?? this._playRequested;
  }

  get onPlaybackError(): EventEmitter<void> {
    return this._playbackErrorEventEmitter;
  }

  get viewUpdate(): EventEmitter<void> {
    return this._updateViewEventEmitter;
  }

  get onAutoplayAudio(): EventEmitter<void | AutoPlayAudioEvent> {
    return this._autoplayAudioEventEmitter;
  }

  get onCanPlayThrough(): EventEmitter<string> {
    return this._canPlayThroughEventEmitter;
  }

  get onStreamFullyBuffered(): EventEmitter<string> {
    return this._streamFullyBufferedEventEmitter;
  }

  get onAudioStop(): Subject<void> {
    return this._stopIntervalSubject;
  }
}
