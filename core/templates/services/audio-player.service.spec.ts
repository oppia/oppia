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
      audioPlayerService.loadAsync('test.mp3');
      flushMicrotasks();
      audioPlayerService.loadAsync('test.mp3');
      flushMicrotasks();

      expect(assetsBackendApiService.loadAudio).toHaveBeenCalledTimes(1);
    }));

    it('should play audio when user clicks the play button', fakeAsync(() => {
      spyOn(console, 'error');

      audioPlayerService.loadAsync('test.mp3');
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

      audioPlayerService.loadAsync('test.mp3');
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
      audioPlayerService.loadAsync('test.mp3');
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
        audioPlayerService.loadAsync('test.mp3');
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
      audioPlayerService.loadAsync('test.mp3');
      flushMicrotasks();

      audioPlayerService.stop();

      expect(console.error).toHaveBeenCalledWith('Howl.stop');
      expect(subjectNext).toHaveBeenCalledTimes(2);
    }));

    it(
      "should rewind the track when user clicks the 'Rewind' " + 'button',
      fakeAsync(() => {
        spyOn(console, 'error');
        audioPlayerService.loadAsync('test.mp3');
        flushMicrotasks();

        audioPlayerService.rewind(5);

        expect(console.error).toHaveBeenCalledWith('Howl.seek ', 5);
      })
    );

    it(
      "should forward the track when user clicks the 'forward'" + ' button',
      fakeAsync(() => {
        spyOn(console, 'error');
        audioPlayerService.loadAsync('test.mp3');
        flushMicrotasks();

        audioPlayerService.forward(5);

        expect(console.error).toHaveBeenCalledWith('Howl.seek ', 15);
      })
    );

    it('should get the current time of the track when it is being played', fakeAsync(() => {
      audioPlayerService.loadAsync('test.mp3');
      flushMicrotasks();

      expect(audioPlayerService.getCurrentTimeInSecs()).toBe(10);
    }));

    it('should set the time when user clicks on the track', fakeAsync(() => {
      spyOn(console, 'error');
      audioPlayerService.loadAsync('test.mp3');
      flushMicrotasks();

      audioPlayerService.setCurrentTime(15);

      expect(console.error).toHaveBeenCalledWith('Howl.seek ', 15);
    }));

    it(
      'should set the time as track duration when user clicks on end ' +
        'of the track',
      fakeAsync(() => {
        spyOn(console, 'error');
        audioPlayerService.loadAsync('test.mp3');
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
        audioPlayerService.loadAsync('test.mp3');
        flushMicrotasks();

        audioPlayerService.setCurrentTime(-1);

        expect(console.error).toHaveBeenCalledWith('Howl.seek ', 0);
      })
    );

    it('should return duration of the track when called', fakeAsync(() => {
      audioPlayerService.loadAsync('test.mp3');
      flushMicrotasks();

      expect(audioPlayerService.getAudioDuration()).toBe(30);
    }));

    it('should return buffered time of the track when called', fakeAsync(() => {
      audioPlayerService.loadAsync('test.mp3');
      flushMicrotasks();

      expect(audioPlayerService.getBufferedTimeInSecs()).toBe(30);
    }));

    it('should return buffered time from HTML5 audio element when available', fakeAsync(() => {
      audioPlayerService.loadAsync('test.mp3');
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
      audioPlayerService.loadAsync('test.mp3');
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
      audioPlayerService.loadAsync('test.mp3');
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
      audioPlayerService.loadAsync('test.mp3');
      flushMicrotasks();

      expect(audioPlayerService.isPlaying()).toBe(false);
    }));

    it('should return whether track is loaded', fakeAsync(() => {
      expect(audioPlayerService.isTrackLoaded()).toBe(false);

      audioPlayerService.loadAsync('test.mp3');
      flushMicrotasks();

      expect(audioPlayerService.isTrackLoaded()).toBe(true);

      audioPlayerService.clear();

      expect(audioPlayerService.isTrackLoaded()).toBe(false);
    }));

    it('should clear track when called', fakeAsync(() => {
      spyOn(audioPlayerService, 'isPlaying').and.callThrough();
      spyOn(audioPlayerService, 'stop');
      audioPlayerService.loadAsync('test.mp3');
      flushMicrotasks();

      expect(audioPlayerService.isTrackLoaded()).toBe(true);

      audioPlayerService.clear();

      expect(audioPlayerService.stop).not.toHaveBeenCalled();
      expect(audioPlayerService.isTrackLoaded()).toBe(false);
    }));

    it('should stop and clear track when called', fakeAsync(() => {
      spyOn(audioPlayerService, 'isPlaying').and.returnValue(true);
      spyOn(audioPlayerService, 'stop');
      audioPlayerService.loadAsync('test.mp3');
      flushMicrotasks();

      expect(audioPlayerService.isTrackLoaded()).toBe(true);

      audioPlayerService.clear();

      expect(audioPlayerService.stop).toHaveBeenCalled();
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
      audioPlayerService.loadAsync('test.mp3');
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
      audioPlayerService.loadAsync('test.mp3');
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
        audioPlayerService.loadAsync('test.mp3');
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
      audioPlayerService.loadAsync('test.mp3');
      flushMicrotasks();

      expect(audioPlayerService.isPlaying()).toBe(true);
    }));
  });

  describe('when audio is not cached', () => {
    beforeEach(() => {
      spyOn(assetsBackendApiService, 'isCached').and.returnValue(false);
      spyOn(assetsBackendApiService, 'getAudioDownloadUrl').and.returnValue(
        'https://audio-url'
      );
      spyOn(assetsBackendApiService, 'loadAudio').and.returnValue(
        Promise.resolve({
          data: new Blob(),
          filename: 'test.mp3',
        })
      );
      spyOn(howler, 'Howl').and.returnValue({
        on: (evt: string, func: () => void) => {
          if (evt === 'load') {
            func();
          }
        },
      } as Howl);
    });

    it('should stream audio directly using html5 mode', fakeAsync(() => {
      audioPlayerService.loadAsync('test.mp3');
      flushMicrotasks();

      expect(assetsBackendApiService.loadAudio).not.toHaveBeenCalled();
      expect(assetsBackendApiService.getAudioDownloadUrl).toHaveBeenCalledWith(
        'exploration',
        '1',
        'test.mp3'
      );
      expect(howler.Howl).toHaveBeenCalledWith({
        src: ['https://audio-url'],
        format: ['mp3'],
        html5: true,
      });
    }));

    it('should not reload streamed track when already loaded', fakeAsync(() => {
      audioPlayerService.loadAsync('test.mp3');
      flushMicrotasks();

      audioPlayerService.loadAsync('test.mp3');
      flushMicrotasks();

      expect(assetsBackendApiService.getAudioDownloadUrl).toHaveBeenCalledTimes(
        1
      );
    }));

    it('should resolve streaming load without waiting for load event', fakeAsync(() => {
      (howler.Howl as unknown as jasmine.Spy).and.returnValue({
        on: (_evt: string, _func: () => void) => {
          // Simulates load event not firing yet.
        },
      } as Howl);

      audioPlayerService
        .loadAsync('test.mp3')
        .then(successHandler, failHandler);
      flushMicrotasks();

      expect(successHandler).toHaveBeenCalled();
      expect(failHandler).not.toHaveBeenCalled();
    }));

    it('should stop previous track when loading a new track', fakeAsync(() => {
      const stopSpy = jasmine.createSpy('stop');
      const unloadSpy = jasmine.createSpy('unload');
      (howler.Howl as unknown as jasmine.Spy).and.returnValue({
        on: () => {},
        stop: stopSpy,
        unload: unloadSpy,
      } as unknown as Howl);

      audioPlayerService.loadAsync('test.mp3');
      flushMicrotasks();
      audioPlayerService.loadAsync('other.mp3');
      flushMicrotasks();

      expect(stopSpy).toHaveBeenCalled();
      expect(unloadSpy).toHaveBeenCalled();
    }));

    it('should handle html5 node events and callbacks', fakeAsync(() => {
      const listeners: Record<string, () => void> = {};
      const howlHandlers: Record<string, () => void> = {};
      const mockNode = {
        currentTime: 10,
        seeking: false,
        pause: () => {},
        addEventListener: (evt: string, fn: () => void) => {
          listeners[evt] = fn;
        },
      };
      (howler.Howl as unknown as jasmine.Spy).and.returnValue({
        on: (evt: string, fn: () => void) => {
          howlHandlers[evt] = fn;
        },
        seek: () => 10,
        duration: () => 30,
        _sounds: [{_node: mockNode}],
      } as unknown as Howl);

      audioPlayerService.loadAsync('test.mp3');
      flushMicrotasks();

      const viewSpy = jasmine.createSpy('viewUpdate');
      audioPlayerService.viewUpdate.subscribe(viewSpy);
      listeners.progress();
      expect(viewSpy).toHaveBeenCalled();

      const canPlayThroughSpy = jasmine.createSpy('canPlayThrough');
      audioPlayerService.onCanPlayThrough.subscribe(canPlayThroughSpy);
      listeners.canplaythrough();
      expect(canPlayThroughSpy).toHaveBeenCalledWith('test.mp3');

      audioPlayerService.setCurrentTime(10);
      mockNode.currentTime = 20;
      listeners.seeked();
      expect(audioPlayerService.getCurrentTimeInSecs()).toBe(10);

      mockNode.currentTime = 10.2;
      listeners.seeked();
      expect(audioPlayerService.getCurrentTimeInSecs()).toBe(10);

      audioPlayerService.setCurrentTime(15);
      howlHandlers.seek();
      expect(audioPlayerService.getCurrentTimeInSecs()).toBe(10);

      howlHandlers.end();
      expect(audioPlayerService.isTrackLoaded()).toBe(false);
    }));
  });

  it('should handle seek grace and buffered fallback', fakeAsync(() => {
    const howlHandlers: Record<string, () => void> = {};
    let isPlaying = false;
    let currentSeek: unknown = 10;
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

    expect(audioPlayerService.getBufferedTimeInSecs()).toBe(12.3);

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
          if (evt === 'end') {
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
