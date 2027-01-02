// Copyright 2021 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Unit tests for the AudioBarComponent.
 */

import {EventEmitter, NO_ERRORS_SCHEMA, ElementRef} from '@angular/core';
import {HttpClientTestingModule} from '@angular/common/http/testing';
import {
  ComponentFixture,
  discardPeriodicTasks,
  fakeAsync,
  TestBed,
  flush,
  tick,
  waitForAsync,
} from '@angular/core/testing';
import {MockTranslatePipe} from '../../../../tests/unit-test-utils';

import {AudioBarComponent} from '../layout-directives/audio-bar.component';
import {Voiceover} from '../../../../domain/exploration/voiceover.model';
import {AssetsBackendApiService} from '../../../../services/assets-backend-api.service';
import {AudioBarStatusService} from '../../../../services/audio-bar-status.service';
import {AudioPlayerService} from '../../../../services/audio-player.service';
import {AudioPreloaderService} from '../../services/audio-preloader.service';
import {PlayerPositionService} from '../../services/player-position.service';
import {PageContextService} from '../../../../services/page-context.service';
import {I18nLanguageCodeService} from '../../../../services/i18n-language-code.service';
import {VoiceoverPlayerService} from '../../services/voiceover-player.service';
import {EntityVoiceoversService} from '../../../../services/entity-voiceovers.services';
import {EntityVoiceovers} from '../../../../domain/voiceover/entity-voiceovers.model';
import {VoiceoverBackendDict} from '../../../../domain/exploration/voiceover.model';
import {StateEditorService} from 'components/state-editor/state-editor-properties-services/state-editor.service';
import {PlatformFeatureService} from 'services/platform-feature.service';
import {ServicesConstants} from 'services/services.constants';

class MockPlatformFeatureService {
  status = {
    ShowRegeneratedVoiceoversToLearners: {
      isEnabled: false,
    },
    AutomaticVoiceoverRegenerationFromExp: {
      isEnabled: false,
    },
  };
}

describe('Audio Bar Component', () => {
  let component: AudioBarComponent;
  let fixture: ComponentFixture<AudioBarComponent>;

  let assetsBackendApiService: AssetsBackendApiService;
  let audioBarStatusService: AudioBarStatusService;
  let audioPlayerService: AudioPlayerService;
  let audioPreloaderService: AudioPreloaderService;
  let playerPositionService: PlayerPositionService;
  let pageContextService: PageContextService;
  let i18nLanguageCodeService: I18nLanguageCodeService;
  let voiceoverPlayerService: VoiceoverPlayerService;
  let entityVoiceoversService: EntityVoiceoversService;
  let stateEditorService: StateEditorService;
  let mockPlatformFeatureService = new MockPlatformFeatureService();

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      declarations: [AudioBarComponent, MockTranslatePipe],
      providers: [
        {
          provide: PlatformFeatureService,
          useValue: mockPlatformFeatureService,
        },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(AudioBarComponent);
    component = fixture.componentInstance;
    audioPlayerService = TestBed.inject(AudioPlayerService);
    audioBarStatusService = TestBed.inject(AudioBarStatusService);
    audioPreloaderService = TestBed.inject(AudioPreloaderService);
    assetsBackendApiService = TestBed.inject(AssetsBackendApiService);
    playerPositionService = TestBed.inject(PlayerPositionService);
    pageContextService = TestBed.inject(PageContextService);
    i18nLanguageCodeService = TestBed.inject(I18nLanguageCodeService);
    voiceoverPlayerService = TestBed.inject(VoiceoverPlayerService);
    entityVoiceoversService = TestBed.inject(EntityVoiceoversService);
    stateEditorService = TestBed.inject(StateEditorService);
    fixture.detectChanges();

    spyOn(voiceoverPlayerService, 'onActiveVoiceoverChanged').and.returnValue(
      new EventEmitter<void>()
    );
    spyOn(
      voiceoverPlayerService,
      'onTranslationLanguageChanged'
    ).and.returnValue(new EventEmitter<void>());
  });
  beforeEach(() => {
    spyOn(audioBarStatusService, 'markAudioBarExpanded').and.callThrough();
    spyOn(audioBarStatusService, 'markAudioBarCollapsed').and.callThrough();
    spyOn(pageContextService, 'getExplorationId').and.returnValue('exp1');
  });

  afterEach(() => {
    component.ngOnDestroy();
  });

  it(
    'should correctly set audio for autoplay when audio bar ' +
      'is opened and audio is playing',
    fakeAsync(() => {
      let mockOnAutoplayAudioEventEmitter = new EventEmitter();
      spyOnProperty(audioPlayerService, 'onAutoplayAudio').and.returnValue(
        mockOnAutoplayAudioEventEmitter
      );

      component.ngOnInit();
      component.expandAudioBar();
      component.isPaused = false;
      fixture.detectChanges();

      mockOnAutoplayAudioEventEmitter.emit();
      voiceoverPlayerService.onActiveVoiceoverChanged.emit();
      voiceoverPlayerService.onTranslationLanguageChanged.emit();

      flush();
      discardPeriodicTasks();
      fixture.detectChanges();

      expect(component.isPaused).toBe(false);
    })
  );

  it("should set current time when calling 'setProgress'", () => {
    // This time period is used to set progress
    // when user pulls the drag button in audio bar.
    let param = {
      value: 100,
    };
    let currentTimeSpy = spyOn(
      audioPlayerService,
      'setCurrentTime'
    ).and.callThrough();

    component.setProgress(param);

    expect(currentTimeSpy).toHaveBeenCalledWith(100);
  });

  it('should set current voiceover time after the view has changed', () => {
    spyOn(audioPlayerService, 'isTrackLoaded').and.returnValue(true);
    spyOn(audioPlayerService, 'isPlaying').and.returnValue(true);
    spyOn(audioPlayerService, 'getCurrentTimeInSecs').and.returnValue(5);
    spyOn(audioPlayerService, 'getBufferedTimeInSecs').and.returnValue(10);
    spyOn(audioPlayerService, 'getAudioDuration').and.returnValue(20.4);

    component.currentVoiceoverTime = 0;
    component.ngAfterContentChecked();

    expect(component.currentVoiceoverTime).toEqual(5);
    expect(component.bufferedVoiceoverTime).toEqual(10);
    expect(component.totalVoiceoverDurationSecs).toEqual(20.4);
  });

  it('should not update currentVoiceoverTime while user is sliding', () => {
    spyOn(audioPlayerService, 'isTrackLoaded').and.returnValue(true);
    spyOn(audioPlayerService, 'isPlaying').and.returnValue(true);
    spyOn(audioPlayerService, 'getCurrentTimeInSecs').and.returnValue(15);
    spyOn(audioPlayerService, 'getAudioDuration').and.returnValue(0);
    component.voiceoverToBePlayed = Voiceover.createFromBackendDict({
      filename: 'audio-en.mp3',
      file_size_bytes: 0.5,
      needs_update: false,
      duration_secs: 12,
    });
    component.currentVoiceoverTime = 3;

    component.onSlidingStateChange(true);
    component.ngAfterContentChecked();

    expect(component.isUserSliding).toBe(true);
    expect(component.currentVoiceoverTime).toEqual(3);
    expect(component.totalVoiceoverDurationSecs).toEqual(12);

    component.onSlidingStateChange(false);
    expect(component.isUserSliding).toBe(false);
  });

  it('should call focusOnAudioControls when expanding the audio bar', () => {
    spyOn(component, 'focusOnAudioControls');
    component.expandAudioBar();
    expect(component.focusOnAudioControls).toHaveBeenCalled();
  });

  it('should focus on audio controls element when focusOnAudioControls is called', () => {
    const mockElementRef = {
      nativeElement: {
        focus: jasmine.createSpy('focus'),
      },
    };
    component.audioControlsRef = mockElementRef as ElementRef;

    component.focusOnAudioControls();

    expect(mockElementRef.nativeElement.focus).toHaveBeenCalled();
  });

  it('should check if the audio bar is available', () => {
    component.languageAccentDecriptions = [
      'English (India)',
      'English (United States)',
    ];

    let result = component.isAudioBarAvailable();
    expect(result).toBe(true);

    component.languageAccentDecriptions = [];
    result = component.isAudioBarAvailable();
    expect(result).toBe(false);
  });

  it('should return true if the selected language is RTL', () => {
    spyOn(i18nLanguageCodeService, 'isCurrentLanguageRTL').and.returnValue(
      true
    );

    expect(component.isLanguageRTL()).toBe(true);
  });

  it('should return false if the selected language is not RTL', () => {
    spyOn(i18nLanguageCodeService, 'isCurrentLanguageRTL').and.returnValue(
      false
    );

    expect(component.isLanguageRTL()).toBe(false);
  });

  it(
    'should forward audio with time interval of five seconds ' +
      'when audio forward button is clicked',
    () => {
      let forwardSpy = spyOn(audioPlayerService, 'forward').and.callThrough();

      component.onForwardButtonClicked();

      expect(forwardSpy).toHaveBeenCalledWith(5);
    }
  );

  it(
    'should rewind audio with time interval of five seconds ' +
      'when audio rewind button is clicked',
    () => {
      let rewindSpy = spyOn(audioPlayerService, 'rewind').and.callThrough();

      component.onBackwardButtonClicked();

      expect(rewindSpy).toHaveBeenCalledWith(5);
    }
  );

  it('should expand audio bar when clicking expand button', () => {
    // Setting audio bar in collapsed view.
    component.audioBarIsExpanded = false;
    component.expandAudioBar();
    expect(component.audioBarIsExpanded).toBe(true);
  });

  it('should collapse audio bar when clicking expand button', () => {
    // Setting audio bar in expanded view.
    component.audioBarIsExpanded = true;
    component.collapseAudioBar();
    expect(component.audioBarIsExpanded).toBe(false);
  });

  it('should check whether the audio is playing currently', () => {
    let isPlayingSpy = spyOn(audioPlayerService, 'isPlaying').and.returnValue(
      false
    );
    let result = component.isAudioPlaying();

    expect(result).toBe(false);
    expect(isPlayingSpy).toHaveBeenCalled();
  });

  it('should check if the audio is available in selected language-accent', () => {
    component.voiceoverToBePlayed = undefined;

    let result = component.isAudioAvailableInCurrentLanguageAccent();
    expect(result).toBe(false);

    component.voiceoverToBePlayed = Voiceover.createFromBackendDict({
      filename: 'audio-en.mp3',
      file_size_bytes: 0.5,
      needs_update: true,
      duration_secs: 0.5,
    });

    result = component.isAudioAvailableInCurrentLanguageAccent();
    expect(result).toBe(true);
  });

  it(
    'should return true if the selected audio translation ' +
      'needs to be updated',
    () => {
      component.voiceoverToBePlayed = Voiceover.createFromBackendDict({
        filename: 'audio-en.mp3',
        file_size_bytes: 0.5,
        needs_update: true,
        duration_secs: 0.5,
      });

      let result = component.doesCurrentAudioTranslationNeedUpdate();

      expect(result).toBe(true);
    }
  );

  describe('on clicking play pause button ', () => {
    it(
      'should play uploaded audio translation when ' +
        'play button is clicked and when tracks are loaded',
      () => {
        component.voiceoverToBePlayed = Voiceover.createFromBackendDict({
          filename: 'audio-en.mp3',
          file_size_bytes: 0.5,
          needs_update: true,
          duration_secs: 0.5,
        });
        // Setting audio is playing to be true.
        spyOn(audioPlayerService, 'isPlaying').and.returnValue(false);
        // Settings audio tracks loaded to be true.
        spyOn(audioPlayerService, 'isTrackLoaded').and.returnValue(true);
        let playSpy = spyOn(audioPlayerService, 'play').and.callThrough();

        component.onPlayButtonClicked();
        expect(playSpy).toHaveBeenCalled();
      }
    );

    it('should not play voiceover if new audio is loading', () => {
      component.audioLoadingIndicatorIsShown = true;
      component.isPaused = true;

      component.onPlayButtonClicked();
      // Voiceover is still paused.
      expect(component.isPaused).toBeTruthy();
    });

    it('should load audio track and play audio when play button is clicked', () => {
      component.voiceoverToBePlayed = Voiceover.createFromBackendDict({
        filename: 'audio-en.mp3',
        file_size_bytes: 0.5,
        needs_update: true,
        duration_secs: 0.5,
      });

      // Setting audio is playing to be true.
      spyOn(audioPlayerService, 'isPlaying').and.returnValue(false);
      // Settings audio tracks loaded to be false.
      spyOn(audioPreloaderService, 'pausePreloading');
      spyOn(audioPreloaderService, 'resumePreloading');
      spyOn(audioPlayerService, 'isTrackLoaded').and.returnValue(false);
      let loadAndPlaySpy = spyOn(component, 'loadAndPlayAudioTranslation');
      spyOn(playerPositionService, 'getCurrentStateName').and.returnValue(
        'Start'
      );
      spyOn(audioPreloaderService, 'restartAudioPreloader').and.returnValue();

      component.onPlayButtonClicked();
      expect(loadAndPlaySpy).toHaveBeenCalled();
    });

    it('should be able to update displayable language accent code for manual voiceover', () => {
      let manualVoiceoverBackendDict: VoiceoverBackendDict = {
        filename: 'a.mp3',
        file_size_bytes: 200000,
        needs_update: false,
        duration_secs: 10.0,
      };
      let contentIdToVoiceoversMappingBackendDict = {
        content0: {
          manual: manualVoiceoverBackendDict,
        },
      };
      let entityId = 'exploration_1';
      let entityType = 'exploration';
      let entityVersion = 1;
      let languageAccentCode = 'en-US';
      let entityVoiceoversBackendDict = {
        entity_id: entityId,
        entity_type: entityType,
        entity_version: entityVersion,
        language_accent_code: languageAccentCode,
        voiceovers_mapping: contentIdToVoiceoversMappingBackendDict,
        automated_voiceovers_audio_offsets_msecs: {},
      };
      let entityVoiceovers = EntityVoiceovers.createFromBackendDict(
        entityVoiceoversBackendDict
      );
      let languageAccentDecriptions = ['en-US', 'en-IN'];

      spyOn(pageContextService, 'isInExplorationEditorPage').and.returnValue(
        true
      );
      spyOn(pageContextService, 'getEditorTabContext').and.returnValue(
        ServicesConstants.EXPLORATION_EDITOR_TAB_CONTEXT.PREVIEW
      );

      spyOn(
        voiceoverPlayerService,
        'getLanguageAccentDescriptions'
      ).and.returnValue(languageAccentDecriptions);
      spyOn(
        entityVoiceoversService,
        'getActiveEntityVoiceovers'
      ).and.returnValue(entityVoiceovers);
      spyOn(playerPositionService, 'getCurrentStateName');
      spyOn(audioPreloaderService, 'restartAudioPreloader');
      voiceoverPlayerService.activeContentId = 'content0';

      component.voiceoverToBePlayed = undefined;
      component.updateDisplayableLanguageAccentDescription();

      // Fix: Only cast to Voiceover if not undefined.
      expect(
        (component.voiceoverToBePlayed as Voiceover | undefined)?.filename
      ).toEqual('a.mp3');
    });

    it('should be able to update displayable language accent code for auto voiceover', () => {
      let autoVoiceoverBackendDict: VoiceoverBackendDict = {
        filename: 'b.mp3',
        file_size_bytes: 200000,
        needs_update: false,
        duration_secs: 10.0,
      };
      let contentIdToVoiceoversMappingBackendDict = {
        content0: {
          auto: autoVoiceoverBackendDict,
        },
      };
      let contentIdToVoiceoversAudioOffsetsMsecsBackendDict = {
        content0: [
          {token: 'This', audio_offset_msecs: 0.0},
          {token: 'is', audio_offset_msecs: 100.0},
          {token: 'from', audio_offset_msecs: 200.0},
          {token: 'cached', audio_offset_msecs: 300.0},
          {token: 'model', audio_offset_msecs: 400.0},
        ],
      };
      let entityId = 'exploration_1';
      let entityType = 'exploration';
      let entityVersion = 1;
      let languageAccentCode = 'en-US';
      let entityVoiceoversBackendDict = {
        entity_id: entityId,
        entity_type: entityType,
        entity_version: entityVersion,
        language_accent_code: languageAccentCode,
        voiceovers_mapping: contentIdToVoiceoversMappingBackendDict,
        automated_voiceovers_audio_offsets_msecs:
          contentIdToVoiceoversAudioOffsetsMsecsBackendDict,
      };
      let entityVoiceovers = EntityVoiceovers.createFromBackendDict(
        entityVoiceoversBackendDict
      );
      let languageAccentDecriptions = ['en-US', 'en-IN'];

      spyOn(
        voiceoverPlayerService,
        'getLanguageAccentDescriptions'
      ).and.returnValue(languageAccentDecriptions);
      spyOn(
        entityVoiceoversService,
        'getActiveEntityVoiceovers'
      ).and.returnValue(entityVoiceovers);
      spyOn(playerPositionService, 'getCurrentStateName');
      spyOn(audioPreloaderService, 'restartAudioPreloader');
      spyOn(component, 'isAutoVoiceoversEnabled').and.returnValue(true);
      voiceoverPlayerService.activeContentId = 'content0';

      component.voiceoverToBePlayed = undefined;
      component.updateDisplayableLanguageAccentDescription();
      expect(
        (component.voiceoverToBePlayed as Voiceover | undefined)?.filename
      ).toEqual('b.mp3');
    });

    it('should pause uploaded voiceover when pause button is clicked', () => {
      component.voiceoverToBePlayed = Voiceover.createFromBackendDict({
        filename: 'audio-en.mp3',
        file_size_bytes: 0.5,
        needs_update: true,
        duration_secs: 0.5,
      });
      // Setting audio is playing to be true.
      spyOn(audioPlayerService, 'isPlaying').and.returnValue(true);
      let pauseSpy = spyOn(audioPlayerService, 'pause').and.callThrough();

      component.onPlayButtonClicked();
      expect(pauseSpy).toHaveBeenCalled();
    });

    it(
      'should load audio track and play audio ' + 'which are stored in cache',
      fakeAsync(() => {
        component.voiceoverToBePlayed = Voiceover.createFromBackendDict({
          filename: 'audio-en.mp3',
          file_size_bytes: 0.5,
          needs_update: false,
          duration_secs: 0.5,
        });
        spyOn(
          audioPreloaderService,
          'setMostRecentlyRequestedAudioFilename'
        ).and.callThrough();
        // Setting cached value to be true.
        spyOn(assetsBackendApiService, 'isCached').and.returnValue(true);
        spyOn(audioPlayerService, 'loadAsync').and.returnValue(
          Promise.resolve()
        );
        let playCacheAudioSpy = spyOn(
          component,
          'playCachedAudioTranslation'
        ).and.callThrough();
        let playSpy = spyOn(audioPlayerService, 'play').and.callThrough();

        component.loadAndPlayAudioTranslation();
        tick();
        discardPeriodicTasks();

        expect(playCacheAudioSpy).toHaveBeenCalled();
        expect(playSpy).toHaveBeenCalled();
      })
    );

    it('should load audio track and play audio with accent', fakeAsync(() => {
      component.voiceoverToBePlayed = Voiceover.createFromBackendDict({
        filename: 'audio-en.mp3',
        file_size_bytes: 0.5,
        needs_update: false,
        duration_secs: 0.5,
      });
      spyOn(
        audioPreloaderService,
        'setMostRecentlyRequestedAudioFilename'
      ).and.callThrough();
      // Setting cached value to be true.
      spyOn(assetsBackendApiService, 'isCached').and.returnValue(true);
      spyOn(audioPlayerService, 'loadAsync').and.returnValue(Promise.resolve());
      let playCacheAudioSpy = spyOn(
        component,
        'playCachedAudioTranslation'
      ).and.callThrough();
      let playSpy = spyOn(audioPlayerService, 'play').and.callThrough();

      component.loadAndPlayAudioTranslation();
      tick();
      discardPeriodicTasks();

      expect(playCacheAudioSpy).toHaveBeenCalled();
      expect(playSpy).toHaveBeenCalled();
    }));

    it('should play audio even when not cached', fakeAsync(() => {
      component.voiceoverToBePlayed = Voiceover.createFromBackendDict({
        filename: 'audio-en.mp3',
        file_size_bytes: 0.5,
        needs_update: true,
        duration_secs: 0.5,
      });
      spyOn(
        audioPreloaderService,
        'setMostRecentlyRequestedAudioFilename'
      ).and.callThrough();
      spyOn(assetsBackendApiService, 'isCached').and.returnValue(false);
      const pausePreloadSpy = spyOn(audioPreloaderService, 'pausePreloading');
      const getVoiceoversSpy = spyOn(
        entityVoiceoversService,
        'getAllContentIdsToVoiceovers'
      );
      getVoiceoversSpy.and.returnValue({});
      const getStateSpy = spyOn(component, 'getCurrentStateName');
      getStateSpy.and.returnValue('Start');
      const resumeAudioSpy = spyOn(audioPreloaderService, 'resumePreloading');
      const playCacheAudioSpy = spyOn(
        component,
        'playCachedAudioTranslation'
      ).and.callThrough();
      const playSpy = spyOn(audioPlayerService, 'play').and.callThrough();
      const loadSpy = spyOn(audioPlayerService, 'loadAsync');
      loadSpy.and.returnValue(Promise.resolve());

      component.loadAndPlayAudioTranslation();
      tick();
      discardPeriodicTasks();

      expect(pausePreloadSpy).toHaveBeenCalledWith('audio-en.mp3');
      expect(playCacheAudioSpy).toHaveBeenCalledWith('audio-en.mp3');
      expect(playSpy).toHaveBeenCalled();
      expect(resumeAudioSpy).not.toHaveBeenCalled();

      audioPlayerService.onCanPlayThrough.emit('audio-en.mp3');
      expect(resumeAudioSpy).not.toHaveBeenCalled();

      audioPlayerService.onStreamFullyBuffered.emit('other.mp3');
      expect(resumeAudioSpy).not.toHaveBeenCalled();

      audioPlayerService.onStreamFullyBuffered.emit('audio-en.mp3');
      expect(resumeAudioSpy).toHaveBeenCalledWith('Start', 'audio-en.mp3');
    }));

    it('should ignore stream buffered event when no voiceover is set', () => {
      component.voiceoverToBePlayed = undefined;
      const restartAudioSpy = spyOn(
        audioPreloaderService,
        'restartAudioPreloader'
      );

      audioPlayerService.onStreamFullyBuffered.emit('audio-en.mp3');
      expect(restartAudioSpy).not.toHaveBeenCalled();
    });
  });

  it('should play audio from cache after finishing loading', () => {
    spyOn(
      audioPreloaderService,
      'getMostRecentlyRequestedAudioFilename'
    ).and.returnValue('audio-en.mp3');
    component.audioLoadingIndicatorIsShown = true;
    let playCacheAudioSpy = spyOn(component, 'playCachedAudioTranslation');

    component.onFinishedLoadingAudio('audio-en.mp3');
    expect(playCacheAudioSpy).toHaveBeenCalled();
  });

  it('should not interrupt active playback on finished loading', () => {
    spyOn(
      audioPreloaderService,
      'getMostRecentlyRequestedAudioFilename'
    ).and.returnValue('audio-en.mp3');
    const isPlayingSpy = spyOn(audioPlayerService, 'isPlaying');
    isPlayingSpy.and.returnValue(true);
    const isLoadedSpy = spyOn(audioPlayerService, 'isTrackLoaded');
    isLoadedSpy.and.returnValue(false);
    component.audioLoadingIndicatorIsShown = true;
    const playCacheAudioSpy = spyOn(component, 'playCachedAudioTranslation');

    component.onFinishedLoadingAudio('audio-en.mp3');
    expect(playCacheAudioSpy).not.toHaveBeenCalled();

    isPlayingSpy.and.returnValue(false);
    isLoadedSpy.and.returnValue(true);

    component.onFinishedLoadingAudio('audio-en.mp3');
    expect(playCacheAudioSpy).not.toHaveBeenCalled();
  });

  it('should be able to get current state name', () => {
    let explorationPlayerPageSpy = spyOn(
      pageContextService,
      'isInExplorationPlayerPage'
    );

    spyOn(playerPositionService, 'getCurrentStateName').and.returnValue(
      'Introduction'
    );
    explorationPlayerPageSpy.and.returnValue(true);
    let currentStateName = component.getCurrentStateName();
    expect(currentStateName).toEqual('Introduction');

    spyOn(stateEditorService, 'getActiveStateName').and.returnValue(
      'Second State'
    );
    explorationPlayerPageSpy.and.returnValue(false);
    currentStateName = component.getCurrentStateName();
    expect(currentStateName).toEqual('Second State');
  });

  it('should be able to return auto voiceovers enabled status', () => {
    spyOn(pageContextService, 'isInExplorationPlayerPage').and.returnValue(
      true
    );
    mockPlatformFeatureService.status.ShowRegeneratedVoiceoversToLearners.isEnabled =
      true;

    expect(component.isAutoVoiceoversEnabled()).toEqual(true);

    spyOn(pageContextService, 'isInExplorationEditorPage').and.returnValue(
      true
    );
    mockPlatformFeatureService.status.ShowRegeneratedVoiceoversToLearners.isEnabled =
      false;
    mockPlatformFeatureService.status.AutomaticVoiceoverRegenerationFromExp.isEnabled =
      true;

    expect(component.isAutoVoiceoversEnabled()).toEqual(true);

    mockPlatformFeatureService.status.AutomaticVoiceoverRegenerationFromExp.isEnabled =
      false;

    expect(component.isAutoVoiceoversEnabled()).toEqual(false);
  });

  it('should restore preloading after leaving an unready stream', () => {
    spyOn(component, 'isCached').and.returnValue(false);
    spyOn(component, 'playCachedAudioTranslation');
    spyOn(component, 'getCurrentStateName').and.returnValue('State B');
    spyOn(audioPreloaderService, 'pausePreloading');
    spyOn(
      entityVoiceoversService,
      'getAllContentIdsToVoiceovers'
    ).and.returnValue({});
    const resumeSpy = spyOn(audioPreloaderService, 'resumePreloading');
    component.voiceoverToBePlayed = Voiceover.createFromBackendDict({
      filename: 'a.mp3',
      file_size_bytes: 1000,
      needs_update: false,
      duration_secs: 10,
    });
    const nextVoiceover = Voiceover.createFromBackendDict({
      filename: 'b.mp3',
      file_size_bytes: 1000,
      needs_update: false,
      duration_secs: 10,
    });
    spyOn(voiceoverPlayerService, 'getActiveVoiceover').and.returnValue(
      nextVoiceover
    );
    component.ngOnInit();
    component.loadAndPlayAudioTranslation();
    component.isPaused = true;
    voiceoverPlayerService.onActiveVoiceoverChanged.emit();
    expect(resumeSpy).toHaveBeenCalledWith('State B', 'b.mp3');
  });

  it('should restart learner preloading excluding active stream on buffer', () => {
    spyOn(pageContextService, 'isInExplorationPlayerPage').and.returnValue(
      true
    );
    spyOn(playerPositionService, 'getCurrentStateName').and.returnValue(
      'State A'
    );
    spyOn(
      entityVoiceoversService,
      'getAllContentIdsToVoiceovers'
    ).and.returnValue({});
    const resumeSpy = spyOn(audioPreloaderService, 'resumePreloading');
    component.voiceoverToBePlayed = Voiceover.createFromBackendDict({
      filename: 'audio.mp3',
      file_size_bytes: 1000,
      needs_update: false,
      duration_secs: 10,
    });
    audioPlayerService.onStreamFullyBuffered.emit('audio.mp3');
    expect(resumeSpy).toHaveBeenCalledWith('State A', 'audio.mp3');
  });

  it('should cancel pending load when play button is clicked while buffering', () => {
    component.audioLoadingIndicatorIsShown = true;
    const stopSpy = spyOn(audioPlayerService, 'stop');
    spyOn(audioPreloaderService, 'resumePreloading');

    component.onPlayButtonClicked();

    expect(component.audioLoadingIndicatorIsShown).toBe(false);
    expect(stopSpy).toHaveBeenCalled();
  });

  it('should resume preloading when streaming ends before buffering', () => {
    spyOn(component, 'isCached').and.returnValue(false);
    spyOn(component, 'playCachedAudioTranslation');
    spyOn(component, 'getCurrentStateName').and.returnValue('State A');
    spyOn(audioPreloaderService, 'pausePreloading');
    spyOn(
      entityVoiceoversService,
      'getAllContentIdsToVoiceovers'
    ).and.returnValue({});
    const resumeSpy = spyOn(audioPreloaderService, 'resumePreloading');
    component.voiceoverToBePlayed = Voiceover.createFromBackendDict({
      filename: 'audio.mp3',
      file_size_bytes: 1000,
      needs_update: false,
      duration_secs: 10,
    });
    component.loadAndPlayAudioTranslation();
    component.audioLoadingIndicatorIsShown = false;
    spyOn(audioPlayerService, 'isTrackLoaded').and.returnValue(false);
    component.ngAfterContentChecked();
    expect(resumeSpy).toHaveBeenCalledWith('State A', 'audio.mp3');
  });

  it('should clear the loading indicator on streaming failure and recover on retry', fakeAsync(() => {
    component.ngOnInit();
    component.voiceoverToBePlayed = Voiceover.createFromBackendDict({
      filename: 'audio-en.mp3',
      file_size_bytes: 1000,
      needs_update: false,
      duration_secs: 10,
    });
    spyOn(audioPreloaderService, 'pausePreloading');
    spyOn(audioPreloaderService, 'resumePreloading');
    spyOn(
      entityVoiceoversService,
      'getAllContentIdsToVoiceovers'
    ).and.returnValue({});
    spyOn(audioPlayerService, 'isTrackLoaded').and.returnValue(false);
    const loadSpy = spyOn(audioPlayerService, 'loadAsync').and.returnValue(
      Promise.resolve()
    );
    const playSpy = spyOn(audioPlayerService, 'play');

    component.onPlayButtonClicked();
    tick();
    expect(loadSpy).toHaveBeenCalledTimes(1);

    audioPlayerService.onPlaybackError.emit();
    expect(component.audioLoadingIndicatorIsShown).toBe(false);
    expect(component.isPaused).toBe(true);

    component.onPlayButtonClicked();
    tick();
    discardPeriodicTasks();
    expect(loadSpy).toHaveBeenCalledTimes(2);
    expect(loadSpy).toHaveBeenCalledWith('audio-en.mp3');
    expect(playSpy).toHaveBeenCalledTimes(2);
  }));
});
