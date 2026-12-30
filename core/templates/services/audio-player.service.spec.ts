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
 * @fileoverview Unit tests to operate the playback of audio.
 */

import {
  discardPeriodicTasks,
  fakeAsync,
  flushMicrotasks,
  TestBed,
  tick,
  waitForAsync,
} from '@angular/core/testing';
import {AudioPlayerService} from './audio-player.service';
import {AssetsBackendApiService} from './assets-backend-api.service';
import {PageContextService} from './page-context.service';
import {EventEmitter, NO_ERRORS_SCHEMA} from '@angular/core';
import {HttpClientTestingModule} from '@angular/common/http/testing';
import * as howler from 'howler';
import {Subject} from 'rxjs';
import {Howl} from 'howler';

describe('AudioPlayerService', () => {
  let audioPlayerService: AudioPlayerService;
  let pageContextService: PageContextService;
  let assetsBackendApiService: AssetsBackendApiService;
  let successHandler: jasmine.Spy;
  let failHandler: jasmine.Spy;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        AudioPlayerService,
        PageContextService,
        AssetsBackendApiService,
      ],
      schemas: [NO_ERRORS_SCHEMA],
    });
  }));

  beforeEach(() => {
    audioPlayerService = TestBed.inject(AudioPlayerService);
    pageContextService = TestBed.inject(PageContextService);
    assetsBackendApiService = TestBed.inject(AssetsBackendApiService);
    spyOn(pageContextService, 'getExplorationId').and.returnValue('1');
    successHandler = jasmine.createSpy('success');
    failHandler = jasmine.createSpy('fail');
  });

  describe('when audio loads successfully', () => {
    beforeEach(() => {
      spyOn(assetsBackendApiService, 'isCached').and.returnValue(true);
      spyOn(howler, 'Howl').and.returnValue({
        on: (evt: string, func: () => void) => {
          if (evt === 'load') {
            func();
          }
        },
        stop: () => {
          console.error('Howl.stop');
        },
        pause: () => {
          console.error('Howl.pause');
        },
        playing: () => {
          return false;
        },
        play: () => {
          console.error('Howl.play');
          return 2;
        },
        seek: (num?: number) => {
          if (typeof num !== 'undefined') {
            console.error('Howl.seek ', num);
            return num;
          }
          return 10;
        },
        duration: () => {
          return 30;
        },
      } as Howl);
      spyOn(assetsBackendApiService, 'loadAudio').and.returnValue(
        Promise.resolve({
          data: new Blob(),
          filename: 'test.mp3',
        })
      );
    });

    it('should load track when user plays audio', fakeAsync(async () => {
      audioPlayerService
        .loadAsync('test.mp3')
        .then(successHandler, failHandler);
      flushMicrotasks();

      expect(successHandler).toHaveBeenCalled();
      expect(failHandler).not.toHaveBeenCalled();
    }));

    it('should not load track when a track has already been loaded', fakeAsync(() => {
      audioPlayerService.loadAsync('test.mp3').catch(() => {});
      flushMicrotasks();
      audioPlayerService.loadAsync('test.mp3').catch(() => {});
      flushMicrotasks();

      expect(assetsBackendApiService.loadAudio).toHaveBeenCalledTimes(1);
    }));

    it('should play audio when user clicks the play button', fakeAsync(() => {
      spyOn(console, 'error');

      audioPlayerService.loadAsync('test.mp3').catch(() => {});
      flushMicrotasks();

      audioPlayerService.play();
      tick(501);
      discardPeriodicTasks();

      // The play function of the Howl calss is called when the user clicks
      // the  play button. Since the Howl class is mocked, a cosole.error stmt
      // is placed inside the play function and is tested if the console.error
      // stmt inside it triggered.
      expect(console.error).toHaveBeenCalledWith('Howl.play');
    }));

    it('should not play audio again when audio is already being played', fakeAsync(() => {
      spyOn(console, 'error');
      spyOn(audioPlayerService, 'isPlaying').and.returnValue(true);

      audioPlayerService.loadAsync('test.mp3').catch(() => {});
      flushMicrotasks();

      audioPlayerService.play();
      discardPeriodicTasks();

      // The play function of the Howl calss is called when the user clicks
      // the  play button. Since the Howl class is mocked, a cosole.error stmt
      // is placed inside the play function and is tested if the console.error
      // stmt inside it triggered.
      expect(console.error).not.toHaveBeenCalledWith('Howl.play');
    }));

    it('should not pause track when audio is not being played', fakeAsync(() => {
      spyOn(audioPlayerService, 'isPlaying').and.returnValue(false);
      spyOn(audioPlayerService, 'getCurrentTimeInSecs');
      let subjectNext = spyOn(Subject.prototype, 'next');
      audioPlayerService.loadAsync('test.mp3').catch(() => {});
      flushMicrotasks();

      audioPlayerService.pause();

      expect(audioPlayerService.getCurrentTimeInSecs).not.toHaveBeenCalled();
      expect(subjectNext).toHaveBeenCalledTimes(1);
    }));

    it(
      "should pause track when user clicks the 'Pause' " + 'button',
      fakeAsync(() => {
        spyOn(audioPlayerService, 'isPlaying').and.returnValue(true);
        let subjectNext = spyOn(Subject.prototype, 'next');
        spyOn(audioPlayerService, 'getCurrentTimeInSecs');
        audioPlayerService.loadAsync('test.mp3').catch(() => {});
        flushMicrotasks();

        audioPlayerService.pause();

        expect(audioPlayerService.getCurrentTimeInSecs).toHaveBeenCalled();
        expect(subjectNext).toHaveBeenCalled();
      })
    );

    it('should stop playing track when called', fakeAsync(() => {
      spyOn(audioPlayerService, 'setCurrentTime');
      spyOn(console, 'error');
      let subjectNext = spyOn(Subject.prototype, 'next');
      audioPlayerService.loadAsync('test.mp3').catch(() => {});
      flushMicrotasks();

      audioPlayerService.stop();

      expect(console.error).toHaveBeenCalledWith('Howl.stop');
      expect(subjectNext).toHaveBeenCalledTimes(2);
    }));

    it(
      "should rewind the track when user clicks the 'Rewind' " + 'button',
      fakeAsync(() => {
        spyOn(console, 'error');
        audioPlayerService.loadAsync('test.mp3').catch(() => {});
        flushMicrotasks();

        audioPlayerService.rewind(5);

        expect(console.error).toHaveBeenCalledWith('Howl.seek ', 5);
      })
    );

    it(
      "should forward the track when user clicks the 'forward'" + ' button',
      fakeAsync(() => {
        spyOn(console, 'error');
        audioPlayerService.loadAsync('test.mp3').catch(() => {});
        flushMicrotasks();

        audioPlayerService.forward(5);

        expect(console.error).toHaveBeenCalledWith('Howl.seek ', 15);
      })
    );

    it('should get the current time of the track when it is being played', fakeAsync(() => {
      audioPlayerService.loadAsync('test.mp3').catch(() => {});
      flushMicrotasks();

      expect(audioPlayerService.getCurrentTimeInSecs()).toBe(10);
    }));

    it('should set the time when user clicks on the track', fakeAsync(() => {
      spyOn(console, 'error');
      audioPlayerService.loadAsync('test.mp3').catch(() => {});
      flushMicrotasks();

      audioPlayerService.setCurrentTime(15);

      expect(console.error).toHaveBeenCalledWith('Howl.seek ', 15);
    }));

    it(
      'should set the time as track duration when user clicks on end ' +
        'of the track',
      fakeAsync(() => {
        spyOn(console, 'error');
        audioPlayerService.loadAsync('test.mp3').catch(() => {});
        flushMicrotasks();

        audioPlayerService.setCurrentTime(31);

        expect(console.error).toHaveBeenCalledWith('Howl.seek ', 30);
      })
    );

    it(
      'should set the time as 0 when user clicks on beginning ' +
        'of the track',
      fakeAsync(() => {
        spyOn(console, 'error');
        audioPlayerService.loadAsync('test.mp3').catch(() => {});
        flushMicrotasks();

        audioPlayerService.setCurrentTime(-1);

        expect(console.error).toHaveBeenCalledWith('Howl.seek ', 0);
      })
    );

    it('should return duration of the track when called', fakeAsync(() => {
      audioPlayerService.loadAsync('test.mp3').catch(() => {});
      flushMicrotasks();

      expect(audioPlayerService.getAudioDuration()).toBe(30);
    }));

    it('should return buffered time of the track when called', fakeAsync(() => {
      audioPlayerService.loadAsync('test.mp3').catch(() => {});
      flushMicrotasks();

      expect(audioPlayerService.getBufferedTimeInSecs()).toBe(30);
    }));

    it('should return buffered time from HTML5 audio element when available', fakeAsync(() => {
      audioPlayerService.loadAsync('test.mp3').catch(() => {});
      flushMicrotasks();

      const mockAudioNode = {
        currentTime: 5,
        buffered: {
          length: 1,
          start: () => 0,
          end: () => 18.5,
        },
      };
      (
        audioPlayerService as unknown as {
          _currentTrack: {_sounds: {_node: unknown}[]};
        }
      )._currentTrack = {
        _sounds: [{_node: mockAudioNode}],
      };

      expect(audioPlayerService.getBufferedTimeInSecs()).toBe(18.5);
    }));

    it('should return 0 when HTML5 audio element has no buffered ranges yet', fakeAsync(() => {
      audioPlayerService.loadAsync('test.mp3').catch(() => {});
      flushMicrotasks();

      const mockAudioNode = {
        currentTime: 0,
        buffered: {
          length: 0,
        },
      };
      (
        audioPlayerService as unknown as {
          _currentTrack: {_sounds: {_node: unknown}[]};
        }
      )._currentTrack = {
        _sounds: [{_node: mockAudioNode}],
      };

      expect(audioPlayerService.getBufferedTimeInSecs()).toBe(0);
    }));

    it('should return last seek pos while HTML5 audio element is seeking', fakeAsync(() => {
      audioPlayerService.loadAsync('test.mp3').catch(() => {});
      flushMicrotasks();
      audioPlayerService.setCurrentTime(12);

      const mockAudioNode = {seeking: true};
      (
        audioPlayerService as unknown as {
          _currentTrack: {_sounds: {_node: unknown}[]; seek: () => number};
        }
      )._currentTrack = {
        _sounds: [{_node: mockAudioNode}],
        seek: () => 25,
      };

      expect(audioPlayerService.getCurrentTimeInSecs()).toBe(12);
    }));

    it('should return false when audio is not being played', fakeAsync(() => {
      audioPlayerService.loadAsync('test.mp3').catch(() => {});
      flushMicrotasks();

      expect(audioPlayerService.isPlaying()).toBe(false);
    }));

    it('should return whether track is loaded', fakeAsync(() => {
      expect(audioPlayerService.isTrackLoaded()).toBe(false);

      audioPlayerService.loadAsync('test.mp3').catch(() => {});
      flushMicrotasks();

      expect(audioPlayerService.isTrackLoaded()).toBe(true);

      audioPlayerService.clear();

      expect(audioPlayerService.isTrackLoaded()).toBe(false);
    }));

    it('should clear track when called', fakeAsync(() => {
      spyOn(audioPlayerService, 'isPlaying').and.callThrough();
      const stopSpy = spyOn(audioPlayerService, 'stop').and.callThrough();
      audioPlayerService.loadAsync('test.mp3').catch(() => {});
      flushMicrotasks();

      expect(audioPlayerService.isTrackLoaded()).toBe(true);

      stopSpy.calls.reset();
      audioPlayerService.clear();

      expect(stopSpy).toHaveBeenCalledTimes(1);
      expect(audioPlayerService.isTrackLoaded()).toBe(false);
    }));

    it('should stop and clear track when called', fakeAsync(() => {
      spyOn(audioPlayerService, 'isPlaying').and.returnValue(true);
      const stopSpy = spyOn(audioPlayerService, 'stop').and.callThrough();
      audioPlayerService.loadAsync('test.mp3').catch(() => {});
      flushMicrotasks();

      expect(audioPlayerService.isTrackLoaded()).toBe(true);

      stopSpy.calls.reset();
      audioPlayerService.clear();

      expect(stopSpy).toHaveBeenCalledTimes(1);
      expect(audioPlayerService.isTrackLoaded()).toBe(false);
    }));
  });

  describe('when track is not loaded', () => {
    beforeEach(() => {
      spyOn(assetsBackendApiService, 'isCached').and.returnValue(true);
      spyOn(howler, 'Howl').and.returnValue({
        on: (evt: string, func: () => void) => {
          if (evt === 'load') {
            func();
          }
        },
        seek: (num: number) => {
          if (typeof num !== 'undefined') {
            console.error('Howl.seek ', num);
            return num;
          }
          console.error('Howl.seek');
          return {};
        },
        stop: () => {
          console.error('Howl.stop');
        },
        playing: () => {
          return true;
        },
      } as Howl);
      spyOn(assetsBackendApiService, 'loadAudio').and.returnValue(
        Promise.resolve({
          data: new Blob(),
          filename: 'test.mp3',
        })
      );
      spyOn(console, 'error');
    });

    it('should not call Howl.stop when no audio is loaded', fakeAsync(() => {
      spyOn(audioPlayerService, 'setCurrentTime');
      let subjectNext = spyOn(Subject.prototype, 'next');

      audioPlayerService.stop();

      expect(console.error).not.toHaveBeenCalledWith('Howl.stop');
      expect(subjectNext).not.toHaveBeenCalledTimes(2);
    }));

    it('should not rewind track when no audio is loaded', fakeAsync(() => {
      audioPlayerService.rewind(5);

      expect(console.error).not.toHaveBeenCalled();
    }));

    it('should not rewind track when seek does not return an number', fakeAsync(() => {
      audioPlayerService.loadAsync('test.mp3').catch(() => {});
      flushMicrotasks();

      audioPlayerService.rewind(5);

      expect(console.error).toHaveBeenCalledTimes(1);
      expect(console.error).toHaveBeenCalledWith('Howl.seek');
    }));

    it('should not forward track when no audio is loaded', fakeAsync(() => {
      audioPlayerService.forward(5);

      expect(console.error).not.toHaveBeenCalled();
    }));

    it('should not foward track when seek does not return an number', fakeAsync(() => {
      audioPlayerService.loadAsync('test.mp3').catch(() => {});
      flushMicrotasks();

      audioPlayerService.forward(5);

      expect(console.error).toHaveBeenCalledTimes(1);
      expect(console.error).toHaveBeenCalledWith('Howl.seek');
    }));

    it(
      'should not get the current time of track when no audio is' + ' loaded',
      () => {
        expect(audioPlayerService.getCurrentTimeInSecs()).toBe(0);
      }
    );

    it(
      'should not get the current time of track when seek does not ' +
        'return an number',
      fakeAsync(() => {
        audioPlayerService.loadAsync('test.mp3').catch(() => {});
        flushMicrotasks();

        expect(audioPlayerService.getCurrentTimeInSecs()).toBe(0);
      })
    );

    it('should not forward track when no audio is loaded', fakeAsync(() => {
      audioPlayerService.forward(5);

      expect(console.error).not.toHaveBeenCalled();
    }));

    it('should not set time of the track when audio is not loaded', () => {
      audioPlayerService.setCurrentTime(5);

      expect(console.error).not.toHaveBeenCalled();
    });

    it('should return 0 duration when no audio is loaded', fakeAsync(() => {
      expect(audioPlayerService.getAudioDuration()).toBe(0);
    }));

    it('should return 0 buffered time when no audio is loaded', fakeAsync(() => {
      expect(audioPlayerService.getBufferedTimeInSecs()).toBe(0);
    }));

    it('should return whether audio is playing', fakeAsync(() => {
      audioPlayerService.loadAsync('test.mp3').catch(() => {});
      flushMicrotasks();

      expect(audioPlayerService.isPlaying()).toBe(true);
    }));
  });

  describe('when audio is not cached', () => {
    let node: HTMLAudioElement;
    let position: number;
    let readyState: number;
    let paused: boolean;
    let ranges: [number, number][];
    let isOnline: boolean;

    beforeEach(() => {
      position = 0;
      readyState = 0;
      paused = true;
      ranges = [];
      isOnline = true;
      node = document.createElement('audio');
      spyOnProperty(node, 'src', 'set').and.stub();
      spyOnProperty(node, 'duration', 'get').and.returnValue(60);
      spyOnProperty(node, 'readyState', 'get').and.callFake(() => readyState);
      spyOnProperty(node, 'paused', 'get').and.callFake(() => paused);
      spyOnProperty(node, 'currentTime', 'get').and.callFake(() => position);
      spyOnProperty(node, 'currentTime', 'set').and.callFake(value => {
        position = value;
      });
      spyOnProperty(node, 'buffered', 'get').and.callFake(() => ({
        length: ranges.length,
        start: (index: number) => ranges[index][0],
        end: (index: number) => ranges[index][1],
      }));
      spyOn(node, 'play').and.callFake(() => {
        paused = false;
        return Promise.resolve();
      });
      spyOn(node, 'pause').and.callFake(() => {
        paused = true;
      });
      spyOn(node, 'load').and.stub();
      spyOn(window, 'Audio').and.returnValue(node);
      spyOnProperty(navigator, 'onLine', 'get').and.callFake(() => isOnline);
      spyOn(assetsBackendApiService, 'isCached').and.returnValue(false);
      spyOn(assetsBackendApiService, 'getAudioDownloadUrl').and.returnValue(
        '/audio.mp3'
      );
      spyOn(assetsBackendApiService, 'loadAudio');
      spyOn(howler, 'Howl');
    });

    afterEach(() => {
      audioPlayerService.clear();
    });

    it('should request native playback without waiting for canplaythrough', fakeAsync(() => {
      audioPlayerService.loadAsync('test.mp3').then(successHandler);
      flushMicrotasks();
      expect(successHandler).toHaveBeenCalled();
      expect(assetsBackendApiService.loadAudio).not.toHaveBeenCalled();
      expect(howler.Howl).not.toHaveBeenCalled();
      expect(assetsBackendApiService.getAudioDownloadUrl).toHaveBeenCalledWith(
        'exploration',
        '1',
        'test.mp3'
      );
      audioPlayerService.play();
      expect(node.play).toHaveBeenCalledTimes(1);
      expect(audioPlayerService.isBuffering()).toBeTrue();
      expect(audioPlayerService.isPlaying()).toBeFalse();
      readyState = 3;
      node.dispatchEvent(new Event('playing'));
      expect(audioPlayerService.isPlaying()).toBeTrue();
      expect(audioPlayerService.isBuffering()).toBeFalse();
      flushMicrotasks();
    }));

    it('should keep one active resource for repeated load and play calls', fakeAsync(() => {
      audioPlayerService.loadAsync('test.mp3').catch(() => {});
      audioPlayerService.loadAsync('test.mp3').catch(() => {});
      flushMicrotasks();
      audioPlayerService.play();
      audioPlayerService.play();
      expect(node.play).toHaveBeenCalledTimes(1);
      expect(assetsBackendApiService.getAudioDownloadUrl).toHaveBeenCalledTimes(
        1
      );
      flushMicrotasks();
    }));

    it('should continue within the actual buffer offline and reflect waiting at its edge', fakeAsync(() => {
      audioPlayerService.loadAsync('test.mp3').catch(() => {});
      flushMicrotasks();
      audioPlayerService.play();
      readyState = 3;
      ranges = [
        [0, 10],
        [40, 50],
      ];
      node.dispatchEvent(new Event('playing'));
      isOnline = false;
      window.dispatchEvent(new Event('offline'));
      position = 8;
      node.dispatchEvent(new Event('timeupdate'));
      expect(audioPlayerService.isPlaying()).toBeTrue();
      expect(audioPlayerService.getBufferedRangesInSecs()).toEqual(ranges);
      expect(audioPlayerService.getBufferedTimeInSecs()).toBe(10);
      position = 10;
      readyState = 2;
      node.dispatchEvent(new Event('waiting'));
      expect(audioPlayerService.isBuffering()).toBeTrue();
      expect(audioPlayerService.isPlaying()).toBeFalse();
      expect(audioPlayerService.getCurrentTimeInSecs()).toBe(10);
      isOnline = true;
      window.dispatchEvent(new Event('online'));
      readyState = 3;
      node.dispatchEvent(new Event('playing'));
      expect(audioPlayerService.isPlaying()).toBeTrue();
      expect(node.load).not.toHaveBeenCalled();
      flushMicrotasks();
    }));

    it('should retry a terminal offline error at the last position on reconnection', fakeAsync(() => {
      audioPlayerService.loadAsync('test.mp3').catch(() => {});
      flushMicrotasks();
      audioPlayerService.play();
      readyState = 3;
      node.dispatchEvent(new Event('playing'));
      position = 17.5;
      node.dispatchEvent(new Event('timeupdate'));
      isOnline = false;
      node.dispatchEvent(new Event('error'));
      expect(audioPlayerService.isBuffering()).toBeTrue();
      expect(audioPlayerService.getCurrentTimeInSecs()).toBe(17.5);
      expect(node.load).not.toHaveBeenCalled();
      readyState = 0;
      position = 0;
      isOnline = true;
      window.dispatchEvent(new Event('online'));
      expect(node.load).toHaveBeenCalledTimes(1);
      readyState = 1;
      node.dispatchEvent(new Event('loadedmetadata'));
      expect(position).toBe(17.5);
      expect(node.play).toHaveBeenCalledTimes(2);
      flushMicrotasks();
    }));

    it('should retry a stuck resource only after reconnect grace expires', fakeAsync(() => {
      audioPlayerService.loadAsync('test.mp3').catch(() => {});
      flushMicrotasks();
      audioPlayerService.play();
      readyState = 3;
      node.dispatchEvent(new Event('playing'));
      position = 11;
      readyState = 2;
      node.dispatchEvent(new Event('waiting'));
      window.dispatchEvent(new Event('online'));
      tick(7999);
      expect(node.load).not.toHaveBeenCalled();
      tick(1);
      expect(node.load).toHaveBeenCalledTimes(1);
      readyState = 1;
      node.dispatchEvent(new Event('loadedmetadata'));
      expect(position).toBe(11);
      flushMicrotasks();
    }));

    it('should retry one terminal network error even when navigator is online', fakeAsync(() => {
      spyOnProperty(node, 'error', 'get').and.returnValue({
        code: MediaError.MEDIA_ERR_NETWORK,
      } as MediaError);
      audioPlayerService.loadAsync('test.mp3').catch(() => {});
      flushMicrotasks();
      audioPlayerService.play();
      readyState = 3;
      node.dispatchEvent(new Event('playing'));
      position = 13;
      node.dispatchEvent(new Event('timeupdate'));
      node.dispatchEvent(new Event('error'));
      expect(audioPlayerService.isBuffering()).toBeTrue();
      tick(1000);
      expect(node.load).toHaveBeenCalledTimes(1);
      readyState = 1;
      node.dispatchEvent(new Event('loadedmetadata'));
      expect(position).toBe(13);
      node.dispatchEvent(new Event('error'));
      expect(audioPlayerService.isTrackLoaded()).toBeFalse();
      flushMicrotasks();
    }));

    it('should preserve a paused seek and never resume it on reconnection', fakeAsync(() => {
      audioPlayerService.loadAsync('test.mp3').catch(() => {});
      flushMicrotasks();
      audioPlayerService.play();
      readyState = 3;
      node.dispatchEvent(new Event('playing'));
      position = 8;
      node.dispatchEvent(new Event('waiting'));
      audioPlayerService.pause();
      audioPlayerService.setCurrentTime(42.5);
      window.dispatchEvent(new Event('online'));
      expect(node.play).toHaveBeenCalledTimes(1);
      expect(audioPlayerService.getCurrentTimeInSecs()).toBe(42.5);
      expect(audioPlayerService.isBuffering()).toBeFalse();
      flushMicrotasks();
    }));

    it('should never treat disjoint buffered ranges as full coverage', fakeAsync(() => {
      const fullyBuffered = jasmine.createSpy('fullyBuffered');
      audioPlayerService.onStreamFullyBuffered.subscribe(fullyBuffered);
      audioPlayerService.loadAsync('test.mp3').catch(() => {});
      flushMicrotasks();
      audioPlayerService.play();
      readyState = 3;
      ranges = [
        [0, 5],
        [40, 60],
      ];
      node.dispatchEvent(new Event('canplaythrough'));
      expect(fullyBuffered).not.toHaveBeenCalled();
      position = 25;
      expect(audioPlayerService.getBufferedTimeInSecs()).toBe(0);
      ranges = [[0, 60]];
      node.dispatchEvent(new Event('progress'));
      expect(fullyBuffered).toHaveBeenCalledWith('test.mp3');
      expect(fullyBuffered).toHaveBeenCalledTimes(1);
      ranges = [
        [0, 5],
        [40, 60],
      ];
      node.dispatchEvent(new Event('progress'));
      expect(audioPlayerService.needsStreamingBandwidth('test.mp3')).toBeTrue();
      flushMicrotasks();
    }));

    it('should release a pending stream and ignore stale media events on clear', fakeAsync(() => {
      audioPlayerService.loadAsync('test.mp3').catch(() => {});
      flushMicrotasks();
      audioPlayerService.play();
      audioPlayerService.clear();
      readyState = 4;
      node.dispatchEvent(new Event('playing'));
      window.dispatchEvent(new Event('online'));
      expect(node.pause).toHaveBeenCalled();
      expect(node.load).toHaveBeenCalled();
      expect(audioPlayerService.isTrackLoaded()).toBeFalse();
      expect(audioPlayerService.isPlaying()).toBeFalse();
      flushMicrotasks();
    }));

    it('should release a terminal online error and permit retry', fakeAsync(() => {
      const errorSpy = jasmine.createSpy('error');
      audioPlayerService.onPlaybackError.subscribe(errorSpy);
      audioPlayerService.loadAsync('test.mp3').catch(() => {});
      flushMicrotasks();
      audioPlayerService.play();
      node.dispatchEvent(new Event('error'));
      expect(errorSpy).toHaveBeenCalled();
      expect(audioPlayerService.isTrackLoaded()).toBeFalse();
      audioPlayerService.loadAsync('test.mp3').catch(() => {});
      flushMicrotasks();
      expect(assetsBackendApiService.getAudioDownloadUrl).toHaveBeenCalledTimes(
        2
      );
    }));

    it('should handle rejected native play promise online and allow retry', fakeAsync(() => {
      const errorSpy = jasmine.createSpy('error');
      audioPlayerService.onPlaybackError.subscribe(errorSpy);
      let playCalls = 0;
      (node.play as jasmine.Spy).and.callFake(() => {
        if (++playCalls === 1) {
          return Promise.reject(new Error('NotAllowedError'));
        }
        paused = false;
        return Promise.resolve();
      });

      audioPlayerService.loadAsync('test.mp3').catch(() => {});
      flushMicrotasks();
      audioPlayerService.play();
      flushMicrotasks();

      expect(errorSpy).toHaveBeenCalledTimes(1);
      expect(audioPlayerService.isTrackLoaded()).toBe(false);

      audioPlayerService.loadAsync('test.mp3').catch(() => {});
      flushMicrotasks();
      audioPlayerService.play();
      readyState = 4;
      node.dispatchEvent(new Event('playing'));
      flushMicrotasks();

      expect(audioPlayerService.isPlaying()).toBe(true);
    }));

    it('should enter buffering and recover when native play rejects offline', fakeAsync(() => {
      const errorSpy = jasmine.createSpy('error');
      audioPlayerService.onPlaybackError.subscribe(errorSpy);
      isOnline = false;
      position = 9.5;
      readyState = 2;
      let playCalls = 0;
      (node.play as jasmine.Spy).and.callFake(() => {
        if (++playCalls === 1) {
          return Promise.reject(new Error('offline'));
        }
        paused = false;
        return Promise.resolve();
      });

      audioPlayerService.loadAsync('test.mp3').catch(() => {});
      flushMicrotasks();
      audioPlayerService.play();
      flushMicrotasks();

      expect(errorSpy).not.toHaveBeenCalled();
      expect(audioPlayerService.isBuffering()).toBe(true);
      expect(audioPlayerService.getCurrentTimeInSecs()).toBeCloseTo(9.5, 2);

      isOnline = true;
      window.dispatchEvent(new Event('online'));
      readyState = 1;
      node.dispatchEvent(new Event('loadedmetadata'));
      readyState = 4;
      node.dispatchEvent(new Event('playing'));
      flushMicrotasks();

      expect(audioPlayerService.isPlaying()).toBe(true);
    }));

    it('should ignore rejected native play promise after pause', fakeAsync(() => {
      const errorSpy = jasmine.createSpy('error');
      audioPlayerService.onPlaybackError.subscribe(errorSpy);
      let rejectPlay!: (err: Error) => void;
      (node.play as jasmine.Spy).and.returnValue(
        new Promise<void>((_resolve, reject) => {
          rejectPlay = reject;
        })
      );

      audioPlayerService.loadAsync('test.mp3');
      flushMicrotasks();
      audioPlayerService.play();
      audioPlayerService.pause();
      rejectPlay(new Error('aborted'));
      flushMicrotasks();

      expect(errorSpy).not.toHaveBeenCalled();
      expect(audioPlayerService.isPlaying()).toBe(false);
    }));

    it('should ignore rejected native play promise after clear', fakeAsync(() => {
      const errorSpy = jasmine.createSpy('error');
      audioPlayerService.onPlaybackError.subscribe(errorSpy);
      let rejectPlay!: (err: Error) => void;
      (node.play as jasmine.Spy).and.returnValue(
        new Promise<void>((_resolve, reject) => {
          rejectPlay = reject;
        })
      );

      audioPlayerService.loadAsync('test.mp3');
      flushMicrotasks();
      audioPlayerService.play();
      audioPlayerService.clear();
      rejectPlay(new Error('cleared'));
      flushMicrotasks();

      expect(errorSpy).not.toHaveBeenCalled();
      expect(audioPlayerService.isTrackLoaded()).toBe(false);
    }));
  });

  it('should not report a disconnected later buffered range', fakeAsync(() => {
    const node = {
      currentTime: 20,
      buffered: {
        length: 2,
        start: (index: number) => [0, 40][index],
        end: (index: number) => [10, 50][index],
      },
    };
    const howlHandlers: Record<string, () => void> = {};
    spyOn(assetsBackendApiService, 'isCached').and.returnValue(true);
    spyOn(assetsBackendApiService, 'loadAudio').and.returnValue(
      Promise.resolve({data: new Blob(), filename: 'test.mp3'})
    );
    const howlTrack = jasmine.createSpyObj<Howl>('Howl', [
      'on',
      'playing',
      'stop',
      'unload',
    ]);
    howlTrack.on.and.callFake(
      (event: string, cb: howler.HowlCallback | howler.HowlErrorCallback) => {
        howlHandlers[event] = cb as () => void;
        return howlTrack;
      }
    );
    howlTrack.playing.and.returnValue(false);
    const typedTrack: Howl & {_sounds: {_node: Partial<HTMLAudioElement>}[]} =
      Object.assign(howlTrack, {_sounds: [{_node: node}]});
    spyOn(howler, 'Howl').and.returnValue(typedTrack);

    audioPlayerService.loadAsync('test.mp3');
    flushMicrotasks();
    howlHandlers.load();
    flushMicrotasks();

    expect(audioPlayerService.getBufferedTimeInSecs()).toBe(0);
    expect(audioPlayerService.getBufferedRangesInSecs()).toEqual([
      [0, 10],
      [40, 50],
    ]);
    node.currentTime = 42;
    expect(audioPlayerService.getBufferedTimeInSecs()).toBe(50);
  }));

  it('should handle seek grace and buffered fallback', fakeAsync(() => {
    const howlHandlers: Record<string, () => void> = {};
    let isPlaying = false;
    let currentSeek: number | Record<string, never> = 10;
    const seekSpy = jasmine.createSpy('seek').and.callFake(() => currentSeek);
    const playSpy = jasmine.createSpy('play').and.callFake(() => {
      isPlaying = true;
      return 1;
    });
    const pauseSpy = jasmine.createSpy('pause').and.callFake(() => {
      isPlaying = false;
    });
    const mockNode = {
      currentTime: 25,
      buffered: {
        length: 1,
        start: () => 0,
        end: () => 12.34,
      },
    };
    spyOn(assetsBackendApiService, 'isCached').and.returnValue(true);
    spyOn(assetsBackendApiService, 'loadAudio').and.returnValue(
      Promise.resolve({
        data: new Blob(),
        filename: 'test.mp3',
      })
    );
    spyOn(howler, 'Howl').and.returnValue({
      on: (evt: string, fn: () => void) => {
        howlHandlers[evt] = fn;
        if (evt === 'load') {
          fn();
        }
      },
      seek: seekSpy,
      play: playSpy,
      pause: pauseSpy,
      playing: () => isPlaying,
      duration: () => 30,
      _sounds: [{_node: mockNode}],
    } as unknown as Howl);

    audioPlayerService.loadAsync('test.mp3');
    flushMicrotasks();

    expect(audioPlayerService.getBufferedTimeInSecs()).toBe(0);

    audioPlayerService.setCurrentTime(12);
    expect(seekSpy).toHaveBeenCalledWith(12);

    audioPlayerService.rewind(2);
    expect(seekSpy).toHaveBeenCalledWith(10);

    audioPlayerService.forward(5);
    expect(seekSpy).toHaveBeenCalledWith(15);

    audioPlayerService.play();
    expect(seekSpy).toHaveBeenCalledWith(15);
    expect(playSpy).toHaveBeenCalled();

    audioPlayerService.pause();
    audioPlayerService.play();
    expect(seekSpy).toHaveBeenCalledWith(15, 1);
    expect(playSpy).toHaveBeenCalledWith(1);

    audioPlayerService.setCurrentTime(8);
    expect(seekSpy).toHaveBeenCalledWith(8, 1);

    howlHandlers.seek();
    currentSeek = {};
    expect(audioPlayerService.getCurrentTimeInSecs()).toBe(8);

    (
      audioPlayerService as unknown as {_lastPauseOrSeekPos: number | null}
    )._lastPauseOrSeekPos = null;
    expect(audioPlayerService.getCurrentTimeInSecs()).toBe(0);

    discardPeriodicTasks();
  }));

  it(
    'should clear secondary audio translations when audio ' + 'ends',
    fakeAsync(async () => {
      spyOn(assetsBackendApiService, 'isCached').and.returnValue(true);
      spyOn(howler, 'Howl').and.returnValue({
        on: (evt: string, func: () => void) => {
          if (evt === 'load' || evt === 'end') {
            func();
          }
        },
      } as Howl);
      spyOn(assetsBackendApiService, 'loadAudio').and.returnValue(
        Promise.resolve({
          data: new Blob(),
          filename: 'test',
        })
      );

      audioPlayerService.loadAsync('test.mp3');
      flushMicrotasks();
    })
  );

  it('should settle a pending cached load when replaced before load fires', fakeAsync(() => {
    spyOn(assetsBackendApiService, 'isCached').and.returnValue(true);
    spyOn(assetsBackendApiService, 'loadAudio').and.returnValues(
      Promise.resolve({data: new Blob(), filename: 'first.mp3'}),
      Promise.resolve({data: new Blob(), filename: 'second.mp3'})
    );
    const secondHandlers: Record<string, () => void> = {};
    const firstTrack = jasmine.createSpyObj<Howl>('Howl', [
      'on',
      'unload',
      'stop',
    ]);
    const secondTrack = jasmine.createSpyObj<Howl>('Howl', [
      'on',
      'unload',
      'stop',
    ]);
    secondTrack.on.and.callFake(
      (event: string, cb: howler.HowlCallback | howler.HowlErrorCallback) => {
        secondHandlers[event] = cb as () => void;
        return secondTrack;
      }
    );
    spyOn(howler, 'Howl').and.returnValues(firstTrack, secondTrack);

    const firstSuccess = jasmine.createSpy('firstSuccess');
    const firstFail = jasmine.createSpy('firstFail');
    const secondSuccess = jasmine.createSpy('secondSuccess');
    const secondFail = jasmine.createSpy('secondFail');

    audioPlayerService.loadAsync('first.mp3').then(firstSuccess, firstFail);
    flushMicrotasks();

    audioPlayerService.loadAsync('second.mp3').then(secondSuccess, secondFail);
    flushMicrotasks();

    expect(firstSuccess).not.toHaveBeenCalled();
    expect(firstFail).toHaveBeenCalledTimes(1);

    secondHandlers.load();
    flushMicrotasks();
    expect(secondSuccess).toHaveBeenCalledTimes(1);
    expect(secondFail).not.toHaveBeenCalled();
  }));

  it('should display error when audio fails to load', fakeAsync(() => {
    spyOn(assetsBackendApiService, 'isCached').and.returnValue(true);
    spyOn(assetsBackendApiService, 'loadAudio').and.returnValue(
      Promise.reject('Error')
    );

    audioPlayerService.loadAsync('test.mp3').then(successHandler, failHandler);
    flushMicrotasks();

    expect(successHandler).not.toHaveBeenCalled();
    expect(failHandler).toHaveBeenCalledWith('Error');
  }));

  it('should fetch event emitter for update in view', () => {
    let mockEventEmitter = new EventEmitter();
    expect(audioPlayerService.viewUpdate).toEqual(mockEventEmitter);
  });

  it('should fetch event emitter for auto play audio', () => {
    let mockEventEmitter = new EventEmitter();
    expect(audioPlayerService.onAutoplayAudio).toEqual(mockEventEmitter);
  });

  it('should return subject when audio stops playing', () => {
    let mockSubject = new Subject<void>();
    expect(audioPlayerService.onAudioStop).toEqual(mockSubject);
  });
});
