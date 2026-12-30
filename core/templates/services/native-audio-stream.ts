// Copyright 2026 The Oppia Authors. All Rights Reserved.
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
// https://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS-IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

/**
 * @fileoverview Native playback of an uncached audio URL.
 */

interface StreamCallbacks {
  update: () => void;
  ended: () => void;
  error: () => void;
  fullyBuffered: () => void;
  canPlayThrough: () => void;
}

// Give the browser a chance to recover a suspended request itself before
// restarting a stalled resource after connectivity returns.
const RECONNECT_GRACE_MS = 8000;

export class NativeAudioStream {
  private audio: HTMLAudioElement;
  private requested = false;
  private state: 'paused' | 'buffering' | 'playing' = 'paused';
  private disposed = false;
  private requestId = 0;
  private pendingSeek: number | null = null;
  private lastPosition = 0;
  private lastDuration = 0;
  private needsReload = false;
  private resumeAfterMetadata = false;
  private fullyBuffered = false;
  private hasStarted = false;
  private hasRetriedNetworkError = false;
  private recoveryTimer: ReturnType<typeof setTimeout> | null = null;
  private listeners: [string, EventListener][] = [];

  constructor(
    private url: string,
    private callbacks: StreamCallbacks
  ) {
    this.audio = new Audio();
    this.audio.preload = 'metadata';
    this.listen('loadedmetadata', () => {
      this.rememberPosition();
      if (this.pendingSeek !== null) {
        this.audio.currentTime =
          this.duration > 0
            ? Math.min(this.pendingSeek, this.duration)
            : this.pendingSeek;
        this.pendingSeek = null;
      }
      if (this.resumeAfterMetadata) {
        this.resumeAfterMetadata = false;
        if (this.requested) {
          this.requestPlayback();
        }
      }
      this.update();
    });
    for (const event of [
      'progress',
      'durationchange',
      'timeupdate',
      'canplay',
    ]) {
      this.listen(event, () => this.update());
    }
    this.listen('seeked', () => {
      if (
        this.hasStarted &&
        this.requested &&
        !this.audio.paused &&
        this.audio.readyState >= 3
      ) {
        this.state = 'playing';
      }
      this.update();
    });
    this.listen('canplaythrough', () => {
      this.callbacks.canPlayThrough();
      this.update();
    });
    this.listen('playing', () => {
      if (this.requested && !this.audio.paused) {
        this.hasStarted = true;
        this.hasRetriedNetworkError = false;
        this.state = 'playing';
        this.clearRecoveryTimer();
        this.update();
      }
    });
    for (const event of ['waiting', 'seeking']) {
      this.listen(event, () => {
        if (this.requested) {
          this.state = 'buffering';
          this.update();
        }
      });
    }
    this.listen('pause', () => {
      if (!this.requested) {
        this.state = 'paused';
        this.update();
      }
    });
    this.listen('ended', () => {
      this.requested = false;
      this.state = 'paused';
      this.callbacks.ended();
    });
    this.listen('error', () => {
      // A terminal network error cannot recover on the same media resource.
      // Keep the last position and wait for connectivity; do not discard
      // usable buffered audio just because an offline event was received.
      if (!navigator.onLine) {
        this.rememberPosition();
        this.needsReload = true;
        this.requestId++;
        this.state = this.requested ? 'buffering' : 'paused';
        this.update();
      } else if (
        this.requested &&
        this.audio.error?.code === 2 &&
        !this.hasRetriedNetworkError
      ) {
        // Connectivity can fail without navigator.onLine changing. Retry
        // one terminal network failure, preserving the last playhead.
        this.rememberPosition();
        this.needsReload = true;
        this.hasRetriedNetworkError = true;
        this.requestId++;
        this.state = 'buffering';
        this.clearRecoveryTimer();
        this.recoveryTimer = setTimeout(() => {
          this.recoveryTimer = null;
          if (this.requested && navigator.onLine) {
            this.reloadAtPosition();
          }
        }, 1000);
        this.update();
      } else {
        this.fail();
      }
    });
    window.addEventListener('online', this.onOnline);
    this.audio.src = this.url;
  }

  private listen(name: string, callback: () => void): void {
    const listener: EventListener = () => {
      if (!this.disposed) {
        callback();
      }
    };
    this.listeners.push([name, listener]);
    this.audio.addEventListener(name, listener);
  }

  private rememberPosition(): void {
    if (
      this.pendingSeek === null &&
      !this.needsReload &&
      this.audio.readyState >= 1 &&
      Number.isFinite(this.audio.currentTime)
    ) {
      this.lastPosition = this.audio.currentTime;
    }
    if (Number.isFinite(this.audio.duration) && this.audio.duration > 0) {
      this.lastDuration = this.audio.duration;
    }
  }

  private update(): void {
    this.rememberPosition();
    const ranges = this.bufferedRanges;
    const duration = this.duration;
    // Only continuous coverage of the entire resource frees bandwidth for
    // preloading. canplaythrough is an estimate, not proof of full coverage.
    const fullyBuffered =
      duration > 0 &&
      ranges.length === 1 &&
      ranges[0][0] <= 0.05 &&
      ranges[0][1] >= duration - 0.05;
    const becameFullyBuffered = fullyBuffered && !this.fullyBuffered;
    this.fullyBuffered = fullyBuffered;
    this.callbacks.update();
    if (becameFullyBuffered) {
      this.callbacks.fullyBuffered();
    }
  }

  private fail(): void {
    this.requested = false;
    this.state = 'paused';
    this.clearRecoveryTimer();
    this.callbacks.error();
  }

  private requestPlayback(): void {
    const id = ++this.requestId;
    this.audio.play().catch(() => {
      if (this.disposed || id !== this.requestId || !this.requested) {
        return;
      }
      if (!navigator.onLine) {
        this.rememberPosition();
        this.needsReload = true;
        this.state = 'buffering';
        this.update();
      } else {
        this.fail();
      }
    });
  }

  play(): void {
    if (this.disposed || this.requested) {
      return;
    }
    this.requested = true;
    this.state = 'buffering';
    if (this.needsReload) {
      if (navigator.onLine) {
        this.reloadAtPosition();
      }
    } else if (this.pendingSeek !== null && this.audio.readyState < 1) {
      this.resumeAfterMetadata = true;
      this.audio.load();
    } else {
      // Invoke play directly: the media element starts when it can decode
      // enough data, rather than waiting for Howler's canplaythrough gate.
      this.requestPlayback();
    }
    this.update();
  }

  pause(): void {
    this.requestId++;
    this.requested = false;
    this.resumeAfterMetadata = false;
    this.state = 'paused';
    this.clearRecoveryTimer();
    this.audio.pause();
    this.update();
  }

  seek(position: number): void {
    if (!Number.isFinite(position)) {
      return;
    }
    const target = Math.max(
      0,
      this.duration > 0 ? Math.min(position, this.duration) : position
    );
    this.lastPosition = target;
    if (this.needsReload || this.audio.readyState < 1) {
      this.pendingSeek = target;
    } else {
      this.pendingSeek = null;
      this.audio.currentTime = target;
    }
    this.update();
  }

  private reloadAtPosition(): void {
    if (this.disposed || !this.requested) {
      return;
    }
    const position = this.currentTime;
    this.requestId++;
    this.clearRecoveryTimer();
    this.needsReload = false;
    this.fullyBuffered = false;
    this.pendingSeek = position;
    this.resumeAfterMetadata = true;
    this.state = 'buffering';
    this.audio.pause();
    this.audio.load();
    this.update();
  }

  private clearRecoveryTimer(): void {
    if (this.recoveryTimer !== null) {
      clearTimeout(this.recoveryTimer);
      this.recoveryTimer = null;
    }
  }

  private onOnline = (): void => {
    if (!this.requested || this.disposed) {
      return;
    }
    if (this.needsReload) {
      this.reloadAtPosition();
      return;
    }
    if (this.state !== 'buffering') {
      return;
    }
    // Native playback may recover without a new request. Retry only if
    // neither playback nor the available buffered ranges have progressed.
    this.clearRecoveryTimer();
    const position = this.currentTime;
    const ranges = JSON.stringify(this.bufferedRanges);
    this.recoveryTimer = setTimeout(() => {
      this.recoveryTimer = null;
      if (
        this.requested &&
        this.state === 'buffering' &&
        navigator.onLine &&
        this.currentTime === position &&
        JSON.stringify(this.bufferedRanges) === ranges
      ) {
        this.reloadAtPosition();
      }
    }, RECONNECT_GRACE_MS);
  };

  get currentTime(): number {
    if (this.pendingSeek !== null || this.needsReload) {
      return this.pendingSeek ?? this.lastPosition;
    }
    return this.audio.readyState >= 1
      ? this.audio.currentTime
      : this.lastPosition;
  }

  get duration(): number {
    return Number.isFinite(this.audio.duration) && this.audio.duration > 0
      ? this.audio.duration
      : this.lastDuration;
  }

  get bufferedRanges(): [number, number][] {
    if (this.needsReload) {
      return [];
    }
    const ranges: [number, number][] = [];
    for (let i = 0; i < this.audio.buffered.length; i++) {
      ranges.push([this.audio.buffered.start(i), this.audio.buffered.end(i)]);
    }
    return ranges;
  }

  get isFullyBuffered(): boolean {
    return this.fullyBuffered;
  }

  get isPlaying(): boolean {
    return this.state === 'playing';
  }

  get isBuffering(): boolean {
    return this.state === 'buffering';
  }

  get isPlaybackRequested(): boolean {
    return this.requested;
  }

  dispose(): void {
    this.disposed = true;
    this.requestId++;
    this.clearRecoveryTimer();
    window.removeEventListener('online', this.onOnline);
    for (const [name, listener] of this.listeners) {
      this.audio.removeEventListener(name, listener);
    }
    this.audio.pause();
    this.audio.removeAttribute('src');
    this.audio.load();
  }
}
