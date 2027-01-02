// Copyright 2014 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Unit tests for ExplorationInitializationService.
 */

import {HttpClientTestingModule} from '@angular/common/http/testing';
import {TestBed, fakeAsync, tick, waitForAsync} from '@angular/core/testing';
import {ExplorationInitializationService} from './exploration-initialization.service';
import {PageContextService} from '../../../services/page-context.service';
import {EditableExplorationBackendApiService} from '../../../domain/exploration/editable-exploration-backend-api.service';
import {ExplorationBackendDict} from '../../../domain/exploration/exploration.model';
import {ExplorationMetadataBackendDict} from '../../../domain/exploration/exploration-metadata.model';
import {
  ExplorationFeatures,
  ExplorationFeaturesBackendApiService,
} from '../../../services/exploration-features-backend-api.service';
import {ExplorationFeaturesService} from '../../../services/exploration-features.service';
import {ExplorationEngineService} from './exploration-engine.service';
import {NumberAttemptsService} from './number-attempts.service';
import {PlayerTranscriptService} from './player-transcript.service';
import {UrlService} from '../../../services/contextual/url.service';
import {ExplorationModeService} from './exploration-mode.service';
import {StatsReportingService} from './stats-reporting.service';
import {PlaythroughService} from '../../../services/playthrough.service';
import {
  FetchExplorationBackendResponse,
  ReadOnlyExplorationBackendApiService,
} from '../../../domain/exploration/read-only-exploration-backend-api.service';
import {CurrentEngineService} from './current-engine.service';
import {EntityTranslationsService} from 'services/entity-translations.services';
import {EntityTranslation} from 'domain/translation/entity-translation.model';
import {AlertsService} from 'services/alerts.service';
import {LoaderService} from 'services/loader.service';

describe('ExplorationInitializationService', () => {
  let service: ExplorationInitializationService;
  let pageContextService: jasmine.SpyObj<PageContextService>;
  let editableBackendApi: jasmine.SpyObj<EditableExplorationBackendApiService>;
  let featuresBackendApi: jasmine.SpyObj<ExplorationFeaturesBackendApiService>;
  let explorationFeaturesService: jasmine.SpyObj<ExplorationFeaturesService>;
  let explorationEngineService: jasmine.SpyObj<ExplorationEngineService>;
  let numberAttemptsService: jasmine.SpyObj<NumberAttemptsService>;
  let transcriptService: jasmine.SpyObj<PlayerTranscriptService>;
  let readOnlyExplorationBackendApiService: jasmine.SpyObj<ReadOnlyExplorationBackendApiService>;
  let statsReportingService: StatsReportingService;
  let playthroughService: PlaythroughService;
  let urlService: UrlService;
  let explorationModeService: ExplorationModeService;
  let entityTranslationsService: EntityTranslationsService;
  let alertsService: AlertsService;
  let loaderService: LoaderService;
  const explorationFeatures: ExplorationFeatures = {
    explorationIsCurated: false,
    alwaysAskLearnersForAnswerDetails: false,
  };
  const explorationMetadata: ExplorationMetadataBackendDict = {
    title: 'Test Exploration',
    category: 'Algebra',
    objective: '',
    language_code: 'en',
    tags: [],
    blurb: '',
    author_notes: '',
    states_schema_version: 1,
    init_state_name: 'Intro',
    param_specs: {},
    param_changes: [],
    auto_tts_enabled: true,
    edits_allowed: true,
  };

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        ExplorationInitializationService,
        EntityTranslationsService,
        UrlService,
        ExplorationModeService,
        StatsReportingService,
        PlaythroughService,
        ReadOnlyExplorationBackendApiService,
        CurrentEngineService,
        {
          provide: PageContextService,
          useValue: jasmine.createSpyObj('PageContextService', [
            'isInExplorationEditorPage',
            'getExplorationId',
            'getExplorationVersion',
            'isInQuestionPlayerMode',
            'getPageContext',
            'setQuestionPlayerIsOpen',
          ]),
        },
        {
          provide: EditableExplorationBackendApiService,
          useValue: jasmine.createSpyObj(
            'EditableExplorationBackendApiService',
            ['fetchApplyDraftExplorationAsync']
          ),
        },
        {
          provide: ExplorationFeaturesBackendApiService,
          useValue: jasmine.createSpyObj(
            'ExplorationFeaturesBackendApiService',
            ['fetchExplorationFeaturesAsync']
          ),
        },
        {
          provide: ExplorationFeaturesService,
          useValue: jasmine.createSpyObj('ExplorationFeaturesService', [
            'init',
          ]),
        },
        {
          provide: ExplorationEngineService,
          useValue: jasmine.createSpyObj('ExplorationEngineService', ['init']),
        },
        {
          provide: NumberAttemptsService,
          useValue: jasmine.createSpyObj('NumberAttemptsService', ['reset']),
        },
        {
          provide: PlayerTranscriptService,
          useValue: jasmine.createSpyObj('PlayerTranscriptService', ['init']),
        },
      ],
    }).compileComponents();
  }));

  beforeEach(() => {
    service = TestBed.inject(ExplorationInitializationService);
    statsReportingService = TestBed.inject(StatsReportingService);
    explorationModeService = TestBed.inject(ExplorationModeService);
    playthroughService = TestBed.inject(PlaythroughService);
    urlService = TestBed.inject(UrlService);
    pageContextService = TestBed.inject(
      PageContextService
    ) as jasmine.SpyObj<PageContextService>;
    editableBackendApi = TestBed.inject(
      EditableExplorationBackendApiService
    ) as jasmine.SpyObj<EditableExplorationBackendApiService>;
    featuresBackendApi = TestBed.inject(
      ExplorationFeaturesBackendApiService
    ) as jasmine.SpyObj<ExplorationFeaturesBackendApiService>;
    explorationFeaturesService = TestBed.inject(
      ExplorationFeaturesService
    ) as jasmine.SpyObj<ExplorationFeaturesService>;
    explorationEngineService = TestBed.inject(
      ExplorationEngineService
    ) as jasmine.SpyObj<ExplorationEngineService>;
    numberAttemptsService = TestBed.inject(
      NumberAttemptsService
    ) as jasmine.SpyObj<NumberAttemptsService>;
    transcriptService = TestBed.inject(
      PlayerTranscriptService
    ) as jasmine.SpyObj<PlayerTranscriptService>;
    readOnlyExplorationBackendApiService = TestBed.inject(
      ReadOnlyExplorationBackendApiService
    ) as jasmine.SpyObj<ReadOnlyExplorationBackendApiService>;
    entityTranslationsService = TestBed.inject(EntityTranslationsService);
    alertsService = TestBed.inject(AlertsService);
    loaderService = TestBed.inject(LoaderService);
    entityTranslationsService.languageCodeToLatestEntityTranslations = {};
  });

  it('should initialize preview player when on exploration editor page', fakeAsync(() => {
    pageContextService.isInExplorationEditorPage.and.returnValue(true);
    pageContextService.getExplorationId.and.returnValue('exp123');

    const explorationDict: ExplorationBackendDict = {
      auto_tts_enabled: false,
      draft_changes: [],
      is_version_of_draft_valid: true,
      init_state_name: 'Intro',
      param_changes: [],
      param_specs: {},
      states: {},
      title: 'Test Exploration',
      language_code: 'en',
      draft_change_list_id: 0,
      version: 1,
      next_content_id_index: 0,
      exploration_metadata: explorationMetadata,
      displayable_language_codes: ['es'],
      preferred_language_codes: ['es'],
    };

    editableBackendApi.fetchApplyDraftExplorationAsync.and.returnValue(
      Promise.resolve(explorationDict)
    );
    featuresBackendApi.fetchExplorationFeaturesAsync.and.returnValue(
      Promise.resolve(explorationFeatures)
    );

    entityTranslationsService.languageCodeToLatestEntityTranslations = {
      hi: EntityTranslation.createFromBackendDict({
        entity_id: 'exp123',
        entity_type: 'exploration',
        entity_version: 1,
        language_code: 'hi',
        translations: {
          content_id_1: {
            content_value: 'नमस्ते',
            content_format: 'html',
            needs_update: false,
          },
        },
      }),
      fr: EntityTranslation.createFromBackendDict({
        entity_id: 'exp123',
        entity_type: 'exploration',
        entity_version: 1,
        language_code: 'fr',
        translations: {},
      }),
      en: EntityTranslation.createFromBackendDict({
        entity_id: 'exp123',
        entity_type: 'exploration',
        entity_version: 1,
        language_code: 'en',
        translations: {},
      }),
    };

    const callback = jasmine.createSpy('callback');
    service.initializePlayer(callback);

    expect(transcriptService.init).toHaveBeenCalled();

    tick();

    expect(explorationFeaturesService.init).toHaveBeenCalledWith(
      {param_changes: [], states: {}},
      explorationFeatures
    );
    expect(explorationEngineService.init).toHaveBeenCalledWith(
      explorationDict,
      0,
      null,
      false,
      ['es'],
      ['es', 'hi'],
      callback
    );
    expect(numberAttemptsService.reset).toHaveBeenCalled();
  }));

  it('should initialize player in story mode when story_url_fragment and node_id are in URL', fakeAsync(() => {
    pageContextService.isInExplorationEditorPage.and.returnValue(false);
    pageContextService.getExplorationId.and.returnValue('exp123');
    pageContextService.getExplorationVersion.and.returnValue(null);

    const mockExplorationData: FetchExplorationBackendResponse = {
      can_edit: false,
      exploration: {
        title: 'Story Mode Exploration',
        init_state_name: 'Intro',
        param_changes: [],
        param_specs: {},
        states: {},
        language_code: 'en',
        objective: '',
        next_content_id_index: 0,
      },
      exploration_id: 'exp123',
      is_logged_in: false,
      version: 1,
      session_id: 'session_story',
      auto_tts_enabled: true,
      preferred_audio_language_code: null,
      preferred_language_codes: [],
      displayable_language_codes: [],
      draft_change_list_id: 1,
      record_playthrough_probability: 1.0,
      has_viewed_lesson_info_modal_once: false,
      furthest_reached_checkpoint_exp_version: 1,
      furthest_reached_checkpoint_state_name: 'Intro',
      most_recently_reached_checkpoint_state_name: 'Intro',
      most_recently_reached_checkpoint_exp_version: 1,
      exploration_metadata: explorationMetadata,
    };

    spyOn(
      readOnlyExplorationBackendApiService,
      'loadLatestExplorationAsync'
    ).and.returnValue(Promise.resolve(mockExplorationData));
    featuresBackendApi.fetchExplorationFeaturesAsync.and.returnValue(
      Promise.resolve(explorationFeatures)
    );

    spyOn(urlService, 'getUrlParams').and.returnValue({
      story_url_fragment: 'math',
      node_id: 'node_1',
    });

    spyOn(statsReportingService, 'initSession');
    spyOn(playthroughService, 'initSession');
    spyOn(explorationModeService, 'setStoryChapterMode');

    const callback = jasmine.createSpy('callback');
    service.initializePlayer(callback);

    tick();

    expect(explorationModeService.setStoryChapterMode).toHaveBeenCalled();
    expect(explorationEngineService.init).toHaveBeenCalledWith(
      jasmine.anything(),
      1,
      null,
      true,
      [],
      [],
      callback
    );
  }));

  it('should initialize player when not on exploration editor page', fakeAsync(() => {
    pageContextService.isInExplorationEditorPage.and.returnValue(false);
    pageContextService.getExplorationId.and.returnValue('exp123');
    pageContextService.getExplorationVersion.and.returnValue(null);

    spyOn(urlService, 'getCollectionIdFromExplorationUrl').and.returnValue(
      'col_123'
    );
    spyOn(urlService, 'getUrlParams').and.returnValue({});

    const mockExplorationData: FetchExplorationBackendResponse = {
      can_edit: false,
      exploration: {
        title: 'Test Exploration',
        init_state_name: 'Intro',
        param_changes: [],
        param_specs: {},
        states: {},
        language_code: 'en',
        objective: '',
        next_content_id_index: 0,
      },
      exploration_id: 'exp123',
      is_logged_in: false,
      version: 1,
      session_id: 'session_123',
      auto_tts_enabled: true,
      preferred_audio_language_code: null,
      preferred_language_codes: [],
      displayable_language_codes: [],
      draft_change_list_id: 1,
      record_playthrough_probability: 1.0,
      has_viewed_lesson_info_modal_once: false,
      furthest_reached_checkpoint_exp_version: 1,
      furthest_reached_checkpoint_state_name: 'Intro',
      most_recently_reached_checkpoint_state_name: 'Intro',
      most_recently_reached_checkpoint_exp_version: 1,
      exploration_metadata: explorationMetadata,
    };

    spyOn(
      readOnlyExplorationBackendApiService,
      'loadLatestExplorationAsync'
    ).and.returnValue(Promise.resolve(mockExplorationData));
    featuresBackendApi.fetchExplorationFeaturesAsync.and.returnValue(
      Promise.resolve(explorationFeatures)
    );

    spyOn(statsReportingService, 'initSession');
    spyOn(playthroughService, 'initSession');
    spyOn(explorationModeService, 'setExplorationMode');

    const callback = jasmine.createSpy('callback');
    service.initializePlayer(callback);

    expect(transcriptService.init).toHaveBeenCalled();

    tick();

    expect(explorationModeService.setExplorationMode).toHaveBeenCalled();

    expect(explorationFeaturesService.init).toHaveBeenCalledWith(
      mockExplorationData.exploration,
      explorationFeatures
    );

    expect(statsReportingService.initSession).toHaveBeenCalledWith(
      'exp123',
      'Test Exploration',
      1,
      'session_123',
      'col_123'
    );

    expect(explorationEngineService.init).toHaveBeenCalledWith(
      jasmine.objectContaining({
        title: 'Test Exploration',
        states: {},
      }),
      1,
      null,
      true,
      [],
      [],
      callback
    );
  }));

  it('should show a warning if the exploration cannot be loaded in the player', fakeAsync(() => {
    pageContextService.isInExplorationEditorPage.and.returnValue(false);
    pageContextService.getExplorationId.and.returnValue('exp123');
    pageContextService.getExplorationVersion.and.returnValue(null);
    spyOn(
      readOnlyExplorationBackendApiService,
      'loadLatestExplorationAsync'
    ).and.returnValue(
      Promise.reject(
        'Http failure response for /explorehandler/init/exp123: ' +
          '500 Internal Server Error'
      )
    );
    featuresBackendApi.fetchExplorationFeaturesAsync.and.returnValue(
      Promise.resolve(explorationFeatures)
    );
    spyOn(alertsService, 'addWarning');
    spyOn(loaderService, 'hideLoadingScreen');

    service.initializePlayer(jasmine.createSpy('callback'));
    tick();

    expect(alertsService.addWarning).toHaveBeenCalledWith(
      'Failed to load the exploration.'
    );
    expect(loaderService.hideLoadingScreen).toHaveBeenCalled();
    expect(explorationFeaturesService.init).not.toHaveBeenCalled();
    expect(explorationEngineService.init).not.toHaveBeenCalled();
  }));

  it('should show a warning if the exploration cannot be loaded in the preview player', fakeAsync(() => {
    pageContextService.isInExplorationEditorPage.and.returnValue(true);
    pageContextService.getExplorationId.and.returnValue('exp123');
    editableBackendApi.fetchApplyDraftExplorationAsync.and.returnValue(
      Promise.reject('Error loading exploration.')
    );
    featuresBackendApi.fetchExplorationFeaturesAsync.and.returnValue(
      Promise.resolve(explorationFeatures)
    );
    spyOn(alertsService, 'addWarning');
    spyOn(loaderService, 'hideLoadingScreen');

    service.initializePlayer(jasmine.createSpy('callback'));
    tick();

    expect(alertsService.addWarning).toHaveBeenCalledWith(
      'Failed to load the exploration.'
    );
    expect(loaderService.hideLoadingScreen).toHaveBeenCalled();
    expect(explorationFeaturesService.init).not.toHaveBeenCalled();
    expect(explorationEngineService.init).not.toHaveBeenCalled();
    expect(numberAttemptsService.reset).not.toHaveBeenCalled();
  }));
});
