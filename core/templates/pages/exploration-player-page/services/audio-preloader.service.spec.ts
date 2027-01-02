// Copyright 2017 The Oppia Authors. All Rights Reserved.
//
// Licensed under the Apache License, Version 2.0 (the 'License');
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//      http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an 'AS-IS' BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

/**
 * @fileoverview Unit tests for the audio preloader service.
 */

import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';
import {
  waitForAsync,
  TestBed,
  fakeAsync,
  flushMicrotasks,
  tick,
} from '@angular/core/testing';

import {
  ExplorationBackendDict,
  Exploration,
} from '../../../domain/exploration/exploration.model';
import {InteractionAnswer} from '../../../../../extensions/interactions/answer-defs';
import {AudioPreloaderService} from './audio-preloader.service';
import {AudioFile} from '../../../domain/utilities/audio-file.model';
import {AssetsBackendApiService} from '../../../services/assets-backend-api.service';
import {PageContextService} from '../../../services/page-context.service';
import {LoggerService} from '../../../services/contextual/logger.service';
import {UrlInterpolationService} from '../../../domain/utilities/url-interpolation.service';
import {
  Voiceover,
  VoiceoverBackendDict,
} from '../../../domain/exploration/voiceover.model';

describe('Audio preloader service', () => {
  let httpTestingController: HttpTestingController;
  let interactionAnswer: InteractionAnswer[] = ['Ans1'];

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [],
    }).compileComponents();
    httpTestingController = TestBed.inject(HttpTestingController);
  }));

  afterEach(() => {
    httpTestingController.verify();
  });

  let audioPreloaderService: AudioPreloaderService;
  let pageContextService: PageContextService;
  let loggerService: LoggerService;
  let urlInterpolationService: UrlInterpolationService;

  const audioBlob = new Blob(['audio data'], {type: 'audiotype'});

  let explorationDict: ExplorationBackendDict = {
    draft_change_list_id: 1,
    draft_changes: [],
    auto_tts_enabled: false,
    version: 1,
    is_version_of_draft_valid: true,
    language_code: 'en',
    title: 'My Title',
    init_state_name: 'Introduction',
    next_content_id_index: 7,
    states: {
      'State 1': {
        param_changes: [],
        content: {
          content_id: 'content',
          html: '<p>State 1 Content</p>',
        },
        interaction: {
          id: 'Continue',
          default_outcome: {
            feedback: {
              content_id: 'default_outcome',
              html: '',
            },
            dest: 'State 3',
            dest_if_really_stuck: null,
            param_changes: [],
            labelled_as_correct: false,
            refresher_exploration_id: null,
            missing_prerequisite_skill_id: null,
          },
          confirmed_unclassified_answers: [],
          customization_args: {
            buttonText: {
              value: 'Continue',
            },
          },
          solution: null,
          answer_groups: [],
          hints: [],
        },
        solicit_answer_details: false,
        card_is_checkpoint: false,
        linked_skill_id: null,
        classifier_model_id: null,
        inapplicable_skill_misconception_ids: [],
      },
      'State 3': {
        param_changes: [],
        content: {
          content_id: 'content2',
          html: 'Congratulations, you have finished!',
        },
        interaction: {
          id: 'EndExploration',
          default_outcome: null,
          confirmed_unclassified_answers: [],
          customization_args: {
            recommendedExplorationIds: {
              value: [],
            },
          },
          solution: null,
          answer_groups: [],
          hints: [],
        },
        solicit_answer_details: false,
        card_is_checkpoint: false,
        linked_skill_id: null,
        classifier_model_id: null,
        inapplicable_skill_misconception_ids: [],
      },
      'State 2': {
        param_changes: [],
        content: {
          content_id: 'content',
          html: '<p>State 2 Content</p>',
        },
        interaction: {
          id: 'Continue',
          default_outcome: {
            feedback: {
              content_id: 'default_outcome',
              html: '',
            },
            dest: 'State 3',
            dest_if_really_stuck: null,
            param_changes: [],
            labelled_as_correct: false,
            refresher_exploration_id: null,
            missing_prerequisite_skill_id: null,
          },
          confirmed_unclassified_answers: [],
          customization_args: {
            buttonText: {
              value: 'Continue',
            },
          },
          solution: null,
          answer_groups: [],
          hints: [],
        },
        solicit_answer_details: false,
        card_is_checkpoint: false,
        linked_skill_id: null,
        classifier_model_id: null,
        inapplicable_skill_misconception_ids: [],
      },
      Introduction: {
        param_changes: [],
        content: {
          content_id: 'content',
          html: '<p>Introduction Content</p>',
        },
        interaction: {
          id: 'TextInput',
          default_outcome: {
            dest: 'Introduction',
            dest_if_really_stuck: null,
            feedback: {
              content_id: 'default_outcome',
              html: '<p>Try again.</p>',
            },
            labelled_as_correct: false,
            param_changes: [],
            refresher_exploration_id: null,
            missing_prerequisite_skill_id: null,
          },
          confirmed_unclassified_answers: [],
          customization_args: {
            rows: {
              value: 1,
            },
            placeholder: {
              value: '',
            },
            catchMisspellings: {
              value: false,
            },
          },
          solution: null,
          answer_groups: [
            {
              rule_specs: [
                {
                  rule_type: 'Contains',
                  inputs: {
                    x: {
                      contentId: 'rule_input',
                      normalizedStrSet: ['1'],
                    },
                  },
                },
              ],
              outcome: {
                dest: 'State 1',
                dest_if_really_stuck: null,
                feedback: {
                  content_id: 'feedback_1',
                  html: "<p>Let's go to State 1</p>",
                },
                labelled_as_correct: false,
                param_changes: [],
                refresher_exploration_id: null,
                missing_prerequisite_skill_id: null,
              },
              training_data: interactionAnswer,
              tagged_skill_misconception_id: null,
            },
            {
              rule_specs: [
                {
                  rule_type: 'Contains',
                  inputs: {
                    x: {
                      contentId: 'rule_input',
                      normalizedStrSet: ['2'],
                    },
                  },
                },
              ],
              outcome: {
                dest: 'State 2',
                dest_if_really_stuck: null,
                feedback: {
                  content_id: 'feedback_2',
                  html: "<p>Let's go to State 2</p>",
                },
                labelled_as_correct: false,
                param_changes: [],
                refresher_exploration_id: null,
                missing_prerequisite_skill_id: null,
              },
              training_data: interactionAnswer,
              tagged_skill_misconception_id: null,
            },
          ],
          hints: [],
        },
        solicit_answer_details: false,
        card_is_checkpoint: true,
        linked_skill_id: null,
        classifier_model_id: null,
        inapplicable_skill_misconception_ids: [],
      },
    },
    param_specs: {},
    param_changes: [],
    exploration_metadata: {
      title: 'Exploration',
      category: 'Algebra',
      objective: 'To learn',
      language_code: 'en',
      tags: [],
      blurb: '',
      author_notes: '',
      states_schema_version: 50,
      init_state_name: 'Introduction',
      param_specs: {},
      param_changes: [],
      auto_tts_enabled: false,
      edits_allowed: true,
    },
  };

  beforeEach(() => {
    audioPreloaderService = TestBed.inject(AudioPreloaderService);
    audioPreloaderService.setAudioLoadedCallback((_: string): void => {});
    pageContextService = TestBed.inject(PageContextService);
    loggerService = TestBed.inject(LoggerService);
    urlInterpolationService = TestBed.inject(UrlInterpolationService);
    spyOn(pageContextService, 'getExplorationId').and.returnValue('1');
  });

  it('should maintain the correct number of download requests in queue', fakeAsync(() => {
    const exploration = Exploration.createFromBackendDict(
      explorationDict,
      loggerService,
      urlInterpolationService
    );
    audioPreloaderService.init(exploration);

    let manualVoiceoverBackendDict1: VoiceoverBackendDict = {
      filename: 'a.mp3',
      file_size_bytes: 200000,
      needs_update: false,
      duration_secs: 10.0,
    };

    let manualVoiceover1 = Voiceover.createFromBackendDict(
      manualVoiceoverBackendDict1
    );

    let manualVoiceoverBackendDict2: VoiceoverBackendDict = {
      filename: 'b.mp3',
      file_size_bytes: 200000,
      needs_update: false,
      duration_secs: 10.0,
    };

    let manualVoiceover2 = Voiceover.createFromBackendDict(
      manualVoiceoverBackendDict2
    );

    let manualVoiceoverBackendDict3: VoiceoverBackendDict = {
      filename: 'c.mp3',
      file_size_bytes: 200000,
      needs_update: false,
      duration_secs: 10.0,
    };

    let manualVoiceover3 = Voiceover.createFromBackendDict(
      manualVoiceoverBackendDict3
    );

    let manualVoiceoverBackendDict4: VoiceoverBackendDict = {
      filename: 'd.mp3',
      file_size_bytes: 200000,
      needs_update: false,
      duration_secs: 10.0,
    };

    let manualVoiceover4 = Voiceover.createFromBackendDict(
      manualVoiceoverBackendDict4
    );

    audioPreloaderService.contentIdsToVoiceovers = {
      content: [manualVoiceover1],
      feedback_1: [manualVoiceover2],
      feedback_2: [manualVoiceover3],
      default_outcome: [manualVoiceover4],
    };

    audioPreloaderService.kickOffAudioPreloader(
      exploration.getInitialState().name as string
    );
    expect(
      audioPreloaderService.getFilenamesOfAudioCurrentlyDownloading()
    ).toEqual(['a.mp3', 'b.mp3', 'c.mp3']);

    let requestUrl1 = '/assetsdevhandler/exploration/1/assets/audio/a.mp3';
    let requestUrl2 = '/assetsdevhandler/exploration/1/assets/audio/b.mp3';
    let requestUrl3 = '/assetsdevhandler/exploration/1/assets/audio/c.mp3';
    let requestUrl4 = '/assetsdevhandler/exploration/1/assets/audio/d.mp3';

    httpTestingController.expectOne(requestUrl1).flush(audioBlob);
    httpTestingController.expectOne(requestUrl2).flush(audioBlob);
    httpTestingController.expectOne(requestUrl3).flush(audioBlob);
    flushMicrotasks();

    expect(
      audioPreloaderService.getFilenamesOfAudioCurrentlyDownloading()
    ).toEqual(['d.mp3']);

    httpTestingController.expectOne(requestUrl4).flush(audioBlob);
    flushMicrotasks();

    expect(
      audioPreloaderService.getFilenamesOfAudioCurrentlyDownloading()
    ).toEqual([]);
  }));

  it('should return empty audioFiles list if language code is null', () => {
    const exploration = Exploration.createFromBackendDict(
      explorationDict,
      loggerService,
      urlInterpolationService
    );
    audioPreloaderService.init(exploration);
    audioPreloaderService.kickOffAudioPreloader(
      exploration.getInitialState().name as string
    );

    expect(
      audioPreloaderService.getFilenamesOfAudioCurrentlyDownloading()
    ).toEqual([]);
  });

  it('should properly set most recently requested audio filename', () => {
    audioPreloaderService.clearMostRecentlyRequestedAudioFilename();
    expect(
      audioPreloaderService.getMostRecentlyRequestedAudioFilename()
    ).toEqual(null);
    var filename = 'test_file';
    audioPreloaderService.setMostRecentlyRequestedAudioFilename(filename);
    expect(
      audioPreloaderService.getMostRecentlyRequestedAudioFilename()
    ).toEqual(filename);
  });

  it('should be able to restart audio preloader', () => {
    spyOn(audioPreloaderService, 'kickOffAudioPreloader');
    audioPreloaderService.restartAudioPreloader('State 1');
    expect(audioPreloaderService.kickOffAudioPreloader).toHaveBeenCalledWith(
      'State 1',
      undefined,
      false
    );
  });

  it('should exclude active audio filename when restarting preloader', fakeAsync(() => {
    const exploration = Exploration.createFromBackendDict(
      explorationDict,
      loggerService,
      urlInterpolationService
    );
    audioPreloaderService.init(exploration);
    audioPreloaderService.contentIdsToVoiceovers = {
      content: [
        Voiceover.createFromBackendDict({
          filename: 'a.mp3',
          file_size_bytes: 200000,
          needs_update: false,
          duration_secs: 10.0,
        }),
        Voiceover.createFromBackendDict({
          filename: 'b.mp3',
          file_size_bytes: 200000,
          needs_update: false,
          duration_secs: 10.0,
        }),
      ],
    };

    audioPreloaderService.restartAudioPreloader('Introduction', 'a.mp3');

    expect(
      audioPreloaderService.getFilenamesOfAudioCurrentlyDownloading()
    ).toEqual(['b.mp3']);
    const req = httpTestingController.expectOne(
      '/assetsdevhandler/exploration/1/assets/audio/b.mp3'
    );
    req.flush(new Blob());
    flushMicrotasks();
  }));

  it('should ignore stale callbacks after cancelling preloading', fakeAsync(() => {
    const exploration = Exploration.createFromBackendDict(
      explorationDict,
      loggerService,
      urlInterpolationService
    );
    audioPreloaderService.init(exploration);
    audioPreloaderService.contentIdsToVoiceovers = {
      content: [
        Voiceover.createFromBackendDict({
          filename: 'a.mp3',
          file_size_bytes: 200000,
          needs_update: false,
          duration_secs: 10,
        }),
        Voiceover.createFromBackendDict({
          filename: 'b.mp3',
          file_size_bytes: 200000,
          needs_update: false,
          duration_secs: 10,
        }),
      ],
    };
    const assetsBackendApiService = TestBed.inject(AssetsBackendApiService);
    let resolveLoad!: (file: AudioFile) => void;
    const loadSpy = spyOn(assetsBackendApiService, 'loadAudio').and.returnValue(
      new Promise<AudioFile>(resolve => {
        resolveLoad = resolve;
      })
    );
    const loadedCallback = jasmine.createSpy('audioLoadedCallback');
    audioPreloaderService.setAudioLoadedCallback(loadedCallback);
    audioPreloaderService.kickOffAudioPreloader('Introduction');
    expect(loadSpy).toHaveBeenCalledTimes(2);
    audioPreloaderService.cancelPreloading();
    resolveLoad(new AudioFile('a.mp3', audioBlob));
    flushMicrotasks();
    expect(loadSpy).toHaveBeenCalledTimes(2);
    expect(loadedCallback).not.toHaveBeenCalled();
    expect(
      audioPreloaderService.getFilenamesOfAudioCurrentlyDownloading()
    ).toEqual([]);
  }));

  it('should skip cached and in-flight files and keep repeated preloads idempotent', fakeAsync(() => {
    const exploration = Exploration.createFromBackendDict(
      explorationDict,
      loggerService,
      urlInterpolationService
    );
    audioPreloaderService.init(exploration);
    audioPreloaderService.contentIdsToVoiceovers = {
      content: [
        Voiceover.createFromBackendDict({
          filename: 'a.mp3',
          file_size_bytes: 200000,
          needs_update: false,
          duration_secs: 10,
        }),
        Voiceover.createFromBackendDict({
          filename: 'b.mp3',
          file_size_bytes: 200000,
          needs_update: false,
          duration_secs: 10,
        }),
      ],
    };

    const assetsBackendApiService = TestBed.inject(AssetsBackendApiService);
    spyOn(assetsBackendApiService, 'isCached').and.callFake(
      (filename: string) => filename === 'a.mp3'
    );
    const cancelSpy = spyOn(
      audioPreloaderService,
      'cancelPreloading'
    ).and.callThrough();
    const abortSpy = spyOn(
      assetsBackendApiService,
      'abortAudioDownload'
    ).and.callThrough();

    audioPreloaderService.kickOffAudioPreloader('Introduction');
    httpTestingController.expectOne(
      '/assetsdevhandler/exploration/1/assets/audio/b.mp3'
    );
    expect(
      audioPreloaderService.getFilenamesOfAudioCurrentlyDownloading()
    ).toEqual(['b.mp3']);

    // Repeating kickOff or restart for the same state and voiceovers is idempotent.
    audioPreloaderService.kickOffAudioPreloader('Introduction');
    audioPreloaderService.restartAudioPreloader('Introduction');
    expect(cancelSpy).not.toHaveBeenCalled();
    expect(
      audioPreloaderService.getFilenamesOfAudioCurrentlyDownloading()
    ).toEqual(['b.mp3']);

    // A genuine language/voiceover list change restarts preloading.
    audioPreloaderService.contentIdsToVoiceovers = {
      content: [
        Voiceover.createFromBackendDict({
          filename: 'c.mp3',
          file_size_bytes: 200000,
          needs_update: false,
          duration_secs: 10,
        }),
      ],
    };
    audioPreloaderService.restartAudioPreloader('Introduction');
    expect(abortSpy).toHaveBeenCalledWith('b.mp3');
    expect(
      audioPreloaderService.getFilenamesOfAudioCurrentlyDownloading()
    ).toEqual(['c.mp3']);

    const reqC = httpTestingController.expectOne(
      '/assetsdevhandler/exploration/1/assets/audio/c.mp3'
    );
    reqC.flush(audioBlob);
    flushMicrotasks();
  }));

  it('should skip current state in learner player, limit concurrency to 1, and pause/resume preloading', fakeAsync(() => {
    spyOn(pageContextService, 'isInExplorationPlayerPage').and.returnValue(
      true
    );
    const exploration = Exploration.createFromBackendDict(
      explorationDict,
      loggerService,
      urlInterpolationService
    );
    audioPreloaderService.init(exploration);
    audioPreloaderService.contentIdsToVoiceovers = {
      feedback_1: [
        Voiceover.createFromBackendDict({
          filename: 'intro.mp3',
          file_size_bytes: 200000,
          needs_update: false,
          duration_secs: 10,
        }),
      ],
      content: [
        Voiceover.createFromBackendDict({
          filename: 'state1.mp3',
          file_size_bytes: 200000,
          needs_update: false,
          duration_secs: 10,
        }),
      ],
      content2: [
        Voiceover.createFromBackendDict({
          filename: 'state3.mp3',
          file_size_bytes: 200000,
          needs_update: false,
          duration_secs: 10,
        }),
      ],
    };

    audioPreloaderService.kickOffAudioPreloader('Introduction');
    httpTestingController.expectNone(
      '/assetsdevhandler/exploration/1/assets/audio/state1.mp3'
    );
    tick(2500);
    httpTestingController.expectNone(
      '/assetsdevhandler/exploration/1/assets/audio/intro.mp3'
    );
    const req1 = httpTestingController.expectOne(
      '/assetsdevhandler/exploration/1/assets/audio/state1.mp3'
    );
    httpTestingController.expectNone(
      '/assetsdevhandler/exploration/1/assets/audio/state3.mp3'
    );
    expect(
      audioPreloaderService.getFilenamesOfAudioCurrentlyDownloading()
    ).toEqual(['state1.mp3']);

    // Pausing aborts in-flight upcoming download and requeues it.
    audioPreloaderService.pausePreloading('intro.mp3');
    flushMicrotasks();
    expect(req1.cancelled).toBe(true);
    expect(
      audioPreloaderService.getFilenamesOfAudioCurrentlyDownloading()
    ).toEqual([]);

    // Resuming restarts the requeued upcoming download first.
    audioPreloaderService.resumePreloading('Introduction', 'intro.mp3');
    const req1Retry = httpTestingController.expectOne(
      '/assetsdevhandler/exploration/1/assets/audio/state1.mp3'
    );
    req1Retry.flush(audioBlob);
    flushMicrotasks();
    const req2 = httpTestingController.expectOne(
      '/assetsdevhandler/exploration/1/assets/audio/state3.mp3'
    );
    req2.flush(audioBlob);
    flushMicrotasks();
  }));

  it('should cancel deferred learner kickoff when paused before delay', fakeAsync(() => {
    spyOn(pageContextService, 'isInExplorationPlayerPage').and.returnValue(
      true
    );
    const exploration = Exploration.createFromBackendDict(
      explorationDict,
      loggerService,
      urlInterpolationService
    );
    audioPreloaderService.init(exploration);
    audioPreloaderService.contentIdsToVoiceovers = {
      content: [
        Voiceover.createFromBackendDict({
          filename: 'state1.mp3',
          file_size_bytes: 200000,
          needs_update: false,
          duration_secs: 10,
        }),
      ],
    };

    audioPreloaderService.kickOffAudioPreloader('Introduction');
    audioPreloaderService.pausePreloading('intro.mp3');
    audioPreloaderService.restartAudioPreloader('Introduction');
    tick(2500);
    httpTestingController.expectNone(
      '/assetsdevhandler/exploration/1/assets/audio/state1.mp3'
    );

    audioPreloaderService.resumePreloading('Introduction', 'intro.mp3');
    const req = httpTestingController.expectOne(
      '/assetsdevhandler/exploration/1/assets/audio/state1.mp3'
    );
    req.flush(audioBlob);
    flushMicrotasks();
  }));

  it('should preserve queue offline and recover on online event', fakeAsync(() => {
    const exploration = Exploration.createFromBackendDict(
      explorationDict,
      loggerService,
      urlInterpolationService
    );
    audioPreloaderService.init(exploration);
    audioPreloaderService.contentIdsToVoiceovers = {
      content: [
        Voiceover.createFromBackendDict({
          filename: 'a.mp3',
          file_size_bytes: 200000,
          needs_update: false,
          duration_secs: 10,
        }),
        Voiceover.createFromBackendDict({
          filename: 'b.mp3',
          file_size_bytes: 200000,
          needs_update: false,
          duration_secs: 10,
        }),
      ],
    };

    let isOnline = true;
    const onLineSpy = spyOnProperty(navigator, 'onLine', 'get').and.callFake(
      () => isOnline
    );

    audioPreloaderService.kickOffAudioPreloader('Introduction');
    const reqA = httpTestingController.expectOne(
      '/assetsdevhandler/exploration/1/assets/audio/a.mp3'
    );
    const reqB = httpTestingController.expectOne(
      '/assetsdevhandler/exploration/1/assets/audio/b.mp3'
    );

    isOnline = false;
    reqA.error(new ErrorEvent('error'));
    flushMicrotasks();

    // Must not start another download while offline.
    expect(onLineSpy).toHaveBeenCalled();

    isOnline = true;
    window.dispatchEvent(new Event('online'));
    const reqARetry = httpTestingController.expectOne(
      '/assetsdevhandler/exploration/1/assets/audio/a.mp3'
    );
    reqARetry.flush(audioBlob);
    reqB.flush(audioBlob);
    flushMicrotasks();
  }));

  it('should bound retries on temporary network failures while online', fakeAsync(() => {
    const exploration = Exploration.createFromBackendDict(
      explorationDict,
      loggerService,
      urlInterpolationService
    );
    audioPreloaderService.init(exploration);
    audioPreloaderService.contentIdsToVoiceovers = {
      content: [
        Voiceover.createFromBackendDict({
          filename: 'a.mp3',
          file_size_bytes: 200000,
          needs_update: false,
          duration_secs: 10,
        }),
      ],
    };
    spyOnProperty(navigator, 'onLine', 'get').and.returnValue(true);

    audioPreloaderService.kickOffAudioPreloader('Introduction');
    for (let attempt = 0; attempt < 3; attempt++) {
      const req = httpTestingController.expectOne(
        '/assetsdevhandler/exploration/1/assets/audio/a.mp3'
      );
      req.error(new ErrorEvent('error'));
      flushMicrotasks();
    }

    // No 4th attempt after MAX_AUDIO_PRELOAD_RETRIES (2 retries = 3 total tries).
    httpTestingController.expectNone(
      '/assetsdevhandler/exploration/1/assets/audio/a.mp3'
    );
  }));

  it('should not retry permanent 4xx errors', fakeAsync(() => {
    const exploration = Exploration.createFromBackendDict(
      explorationDict,
      loggerService,
      urlInterpolationService
    );
    audioPreloaderService.init(exploration);
    audioPreloaderService.contentIdsToVoiceovers = {
      content: [
        Voiceover.createFromBackendDict({
          filename: 'missing.mp3',
          file_size_bytes: 200000,
          needs_update: false,
          duration_secs: 10,
        }),
      ],
    };
    spyOnProperty(navigator, 'onLine', 'get').and.returnValue(true);

    audioPreloaderService.kickOffAudioPreloader('Introduction');
    const req = httpTestingController.expectOne(
      '/assetsdevhandler/exploration/1/assets/audio/missing.mp3'
    );
    req.flush(new Blob(), {status: 404, statusText: 'Not Found'});
    flushMicrotasks();

    httpTestingController.expectNone(
      '/assetsdevhandler/exploration/1/assets/audio/missing.mp3'
    );
  }));

  it('should allow bounded retries for transient 408 and 429 responses', fakeAsync(() => {
    const exploration = Exploration.createFromBackendDict(
      explorationDict,
      loggerService,
      urlInterpolationService
    );
    audioPreloaderService.init(exploration);
    audioPreloaderService.contentIdsToVoiceovers = {
      content: [
        Voiceover.createFromBackendDict({
          filename: 'transient.mp3',
          file_size_bytes: 200000,
          needs_update: false,
          duration_secs: 10,
        }),
      ],
    };
    spyOnProperty(navigator, 'onLine', 'get').and.returnValue(true);

    audioPreloaderService.kickOffAudioPreloader('Introduction');
    const req1 = httpTestingController.expectOne(
      '/assetsdevhandler/exploration/1/assets/audio/transient.mp3'
    );
    req1.flush(new Blob(), {status: 408, statusText: 'Request Timeout'});
    flushMicrotasks();

    const req2 = httpTestingController.expectOne(
      '/assetsdevhandler/exploration/1/assets/audio/transient.mp3'
    );
    req2.flush(new Blob(), {status: 429, statusText: 'Too Many Requests'});
    flushMicrotasks();

    const req3 = httpTestingController.expectOne(
      '/assetsdevhandler/exploration/1/assets/audio/transient.mp3'
    );
    req3.flush(new Blob(), {status: 429, statusText: 'Too Many Requests'});
    flushMicrotasks();

    httpTestingController.expectNone(
      '/assetsdevhandler/exploration/1/assets/audio/transient.mp3'
    );
  }));

  it('should cancel downloads and clean up timers and listeners on init and destroy', fakeAsync(() => {
    spyOn(pageContextService, 'isInExplorationPlayerPage').and.returnValue(
      true
    );
    const exploration = Exploration.createFromBackendDict(
      explorationDict,
      loggerService,
      urlInterpolationService
    );
    audioPreloaderService.init(exploration);
    audioPreloaderService.contentIdsToVoiceovers = {
      content: [
        Voiceover.createFromBackendDict({
          filename: 'state1.mp3',
          file_size_bytes: 200000,
          needs_update: false,
          duration_secs: 10,
        }),
      ],
    };

    // Pending deferred kickoff timer should be cancelled on init().
    audioPreloaderService.kickOffAudioPreloader('Introduction');
    audioPreloaderService.init(exploration);
    tick(2500);
    httpTestingController.expectNone(
      '/assetsdevhandler/exploration/1/assets/audio/state1.mp3'
    );

    // Offline listener and in-flight download should be cleaned up on ngOnDestroy().
    audioPreloaderService.restartAudioPreloader('Introduction');
    tick(2500);
    const req = httpTestingController.expectOne(
      '/assetsdevhandler/exploration/1/assets/audio/state1.mp3'
    );
    let isOnline = false;
    spyOnProperty(navigator, 'onLine', 'get').and.callFake(() => isOnline);
    req.error(new ErrorEvent('error'));
    flushMicrotasks();

    audioPreloaderService.ngOnDestroy();
    isOnline = true;
    window.dispatchEvent(new Event('online'));
    httpTestingController.expectNone(
      '/assetsdevhandler/exploration/1/assets/audio/state1.mp3'
    );
  }));

  it('should retain still-needed in-flight downloads across card transitions', fakeAsync(() => {
    const exploration = Exploration.createFromBackendDict(
      explorationDict,
      loggerService,
      urlInterpolationService
    );
    audioPreloaderService.init(exploration);
    audioPreloaderService.contentIdsToVoiceovers = {
      feedback_1: [
        Voiceover.createFromBackendDict({
          filename: 'intro.mp3',
          file_size_bytes: 200000,
          needs_update: false,
          duration_secs: 10,
        }),
      ],
      content: [
        Voiceover.createFromBackendDict({
          filename: 'state1.mp3',
          file_size_bytes: 200000,
          needs_update: false,
          duration_secs: 10,
        }),
      ],
    };
    const assetsBackendApiService = TestBed.inject(AssetsBackendApiService);
    const abortSpy = spyOn(
      assetsBackendApiService,
      'abortAudioDownload'
    ).and.callThrough();

    audioPreloaderService.kickOffAudioPreloader('Introduction');
    const reqState1 = httpTestingController.expectOne(
      '/assetsdevhandler/exploration/1/assets/audio/state1.mp3'
    );
    const reqIntro = httpTestingController.expectOne(
      '/assetsdevhandler/exploration/1/assets/audio/intro.mp3'
    );

    // Moving to State 1 keeps state1.mp3 downloading and aborts intro.mp3.
    audioPreloaderService.restartAudioPreloader('State 1');
    expect(abortSpy).toHaveBeenCalledWith('intro.mp3');
    expect(abortSpy).not.toHaveBeenCalledWith('state1.mp3');
    expect(
      audioPreloaderService.getFilenamesOfAudioCurrentlyDownloading()
    ).toEqual(['state1.mp3']);

    reqState1.flush(audioBlob);
    flushMicrotasks();
    expect(reqIntro.cancelled).toBe(true);
  }));

  it('should check whether an audio file is currently loading', () => {
    expect(audioPreloaderService.isLoadingAudioFile('test.mp3')).toBe(false);

    audioPreloaderService
      .getFilenamesOfAudioCurrentlyDownloading()
      .push('test.mp3');

    expect(audioPreloaderService.isLoadingAudioFile('test.mp3')).toBe(true);
  });
});
