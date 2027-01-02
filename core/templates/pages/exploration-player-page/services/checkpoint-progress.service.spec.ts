// Copyright 2025 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Unit tests for the CheckpointProgressService.
 */

import {TestBed, waitForAsync} from '@angular/core/testing';
import {CheckpointProgressService} from './checkpoint-progress.service';
import {HttpClientTestingModule} from '@angular/common/http/testing';
import {TranslateModule} from '@ngx-translate/core';
import {PlayerTranscriptService} from './player-transcript.service';
import {ExplorationEngineService} from './exploration-engine.service';
import {UrlService} from 'services/contextual/url.service';
import {StoryViewerBackendApiService} from 'domain/story_viewer/story-viewer-backend-api.service';
import {StoryPlaythrough} from 'domain/story_viewer/story-playthrough.model';
import {PlatformFeatureService} from 'services/platform-feature.service';
import {Exploration} from 'domain/exploration/exploration.model';
import {ParamChanges} from 'domain/exploration/param-changes.model';
import {ParamSpecs} from 'domain/exploration/param-specs.model';
import {StateObjectsDict, States} from 'domain/exploration/states.model';
import {State} from 'domain/state/state.model';
import {StateCard} from 'domain/state_card/state-card.model';
import {UrlInterpolationService} from 'domain/utilities/url-interpolation.service';
import {LoggerService} from 'services/contextual/logger.service';

describe('CheckpointProgressService', () => {
  let checkpointProgressService: CheckpointProgressService;
  let playerTranscriptService: PlayerTranscriptService;
  let explorationEngineService: ExplorationEngineService;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule, TranslateModule.forRoot()],
      providers: [CheckpointProgressService],
    }).compileComponents();
  }));

  beforeEach(() => {
    checkpointProgressService = TestBed.inject(CheckpointProgressService);
    playerTranscriptService = TestBed.inject(PlayerTranscriptService);
    explorationEngineService = TestBed.inject(ExplorationEngineService);
  });

  // Returns a state with the given name and checkpoint flag.
  const createState = (
    name: string | null,
    cardIsCheckpoint: boolean
  ): State => {
    const state = State.createDefaultState(name, 'content', 'default_outcome');
    state.cardIsCheckpoint = cardIsCheckpoint;
    return state;
  };

  // Returns a card for the state with the given name.
  const createCard = (stateName: string): StateCard =>
    StateCard.createNewCard(
      stateName,
      '',
      '',
      createState(stateName, false).interaction,
      'content'
    );

  // Returns an exploration that contains the given states.
  const createExploration = (states: State[]): Exploration => {
    const stateObjects: StateObjectsDict = {};
    for (const state of states) {
      stateObjects[state.name ?? 'state_without_name'] = state;
    }
    return new Exploration(
      'Introduction',
      ParamChanges.createFromBackendList([]),
      ParamSpecs.createFromBackendDict({}),
      new States(stateObjects),
      'Exploration',
      0,
      'en',
      TestBed.inject(LoggerService),
      TestBed.inject(UrlInterpolationService)
    );
  };

  it('should be created', () => {
    expect(checkpointProgressService).toBeTruthy();
  });

  it('should get most recently reached checkpoint index correctly', () => {
    const mockCards = [
      createCard('Introduction'),
      createCard('Checkpoint1'),
      createCard('MiddleState'),
      createCard('Checkpoint2'),
    ];

    spyOn(playerTranscriptService, 'getNumCards').and.returnValue(4);
    spyOn(playerTranscriptService, 'getCard').and.callFake((index: number) => {
      return mockCards[index];
    });
    spyOn(explorationEngineService, 'getStateFromStateName').and.callFake(
      (stateName: string) => {
        const checkpointStates = ['Checkpoint1', 'Checkpoint2'];
        return createState(stateName, checkpointStates.includes(stateName));
      }
    );

    const checkpointIndex =
      checkpointProgressService.getMostRecentlyReachedCheckpointIndex();

    expect(playerTranscriptService.getNumCards).toHaveBeenCalled();
    expect(playerTranscriptService.getCard).toHaveBeenCalledTimes(4);
    expect(
      explorationEngineService.getStateFromStateName
    ).toHaveBeenCalledTimes(4);
    expect(checkpointIndex).toBe(2);
  });

  it('should return correct checkpoint count when checkpoints exist', () => {
    const mockStates = [
      createState('Introduction', false),
      createState('Checkpoint1', true),
      createState('MiddleState', false),
      createState('Checkpoint2', true),
    ];

    spyOn(explorationEngineService, 'getExploration').and.returnValue(
      createExploration(mockStates)
    );

    const count = checkpointProgressService.fetchCheckpointCount();
    expect(count).toBe(2);
  });

  it('should return zero when no checkpoints exist', () => {
    const mockStates = [
      createState('Introduction', false),
      createState('MiddleState', false),
    ];

    spyOn(explorationEngineService, 'getExploration').and.returnValue(
      createExploration(mockStates)
    );

    const count = checkpointProgressService.fetchCheckpointCount();
    expect(count).toBe(0);
  });

  it('should count all states with cardIsCheckpoint true', () => {
    const mockStates = [
      createState('Checkpoint1', true),
      createState('Checkpoint2', true),
      createState('Checkpoint3', true),
    ];

    spyOn(explorationEngineService, 'getExploration').and.returnValue(
      createExploration(mockStates)
    );

    const count = checkpointProgressService.fetchCheckpointCount();
    expect(count).toBe(3);
  });

  it('should return sorted checkpoint indexes from getCheckpointStates', () => {
    const mockDepthGraph = {
      Introduction: 0,
      Checkpoint1: 1,
      MiddleState: 2,
      Checkpoint2: 3,
    };
    const mockStates = [
      createState('Introduction', false),
      createState('Checkpoint1', true),
      createState('MiddleState', false),
      createState('Checkpoint2', true),
    ];

    spyOn(explorationEngineService, 'extractDepthGraph').and.returnValue(
      mockDepthGraph
    );
    spyOn(explorationEngineService, 'getExploration').and.returnValue(
      createExploration(mockStates)
    );

    const checkpointIndexes = checkpointProgressService.getCheckpointStates();

    expect(checkpointIndexes).toEqual([1, 3]);
    expect(checkpointIndexes).toEqual(
      checkpointIndexes.slice().sort((a, b) => a - b)
    );
  });

  it('should return empty array if no checkpoints exist in getCheckpointStates', () => {
    const mockDepthGraph = {
      Introduction: 0,
      MiddleState: 1,
    };
    const mockStates = [
      createState('Introduction', false),
      createState('MiddleState', false),
    ];

    spyOn(explorationEngineService, 'extractDepthGraph').and.returnValue(
      mockDepthGraph
    );
    spyOn(explorationEngineService, 'getExploration').and.returnValue(
      createExploration(mockStates)
    );

    const checkpointIndexes = checkpointProgressService.getCheckpointStates();

    expect(checkpointIndexes).toEqual([]);
  });

  it('should ignore states with null name in getCheckpointStates', () => {
    const mockDepthGraph = {
      Checkpoint1: 1,
      Checkpoint2: 3,
    };
    const mockStates = [
      createState(null, true),
      createState('Checkpoint1', true),
      createState('Checkpoint2', true),
    ];

    spyOn(explorationEngineService, 'extractDepthGraph').and.returnValue(
      mockDepthGraph
    );
    spyOn(explorationEngineService, 'getExploration').and.returnValue(
      createExploration(mockStates)
    );

    const checkpointIndexes = checkpointProgressService.getCheckpointStates();

    expect(checkpointIndexes).toEqual([1, 3]);
  });

  it('should get most recently reached checkpoint index with no checkpoints', () => {
    const mockCards = [createCard('Introduction'), createCard('MiddleState')];

    spyOn(playerTranscriptService, 'getNumCards').and.returnValue(2);
    spyOn(playerTranscriptService, 'getCard').and.callFake((index: number) => {
      return mockCards[index];
    });
    spyOn(explorationEngineService, 'getStateFromStateName').and.returnValue(
      createState('Introduction', false)
    );

    const checkpointIndex =
      checkpointProgressService.getMostRecentlyReachedCheckpointIndex();

    expect(checkpointIndex).toBe(0);
  });

  it('should throw an error when setting a null checkpoint', () => {
    expect(() => {
      checkpointProgressService.setMostRecentlyReachedCheckpoint(null);
    }).toThrowError('Checkpoint state name cannot be null.');
  });

  it('should throw an error when checking if a null checkpoint is visited', () => {
    expect(() => {
      checkpointProgressService.checkIfCheckpointIsVisited(null);
    }).toThrowError('Checkpoint state name cannot be null.');
  });

  it('should set and get most recently reached checkpoint correctly', () => {
    const checkpointStateName = 'checkpoint_1';
    checkpointProgressService.setMostRecentlyReachedCheckpoint(
      checkpointStateName
    );
    expect(checkpointProgressService.getMostRecentlyReachedCheckpoint()).toBe(
      checkpointStateName
    );
  });

  it('should throw error if most recently reached checkpoint is not set', () => {
    expect(() =>
      checkpointProgressService.getMostRecentlyReachedCheckpoint()
    ).toThrowError('Last completed checkpoint is not set.');
  });

  it('should return visited checkpoint state names when they exist', () => {
    const expectedStateNames = ['checkpoint1', 'checkpoint2'];
    checkpointProgressService.visitedCheckpointStateNames = expectedStateNames;
    const result = checkpointProgressService.getVisitedCheckpointStateNames();
    expect(result).toEqual(expectedStateNames);
  });

  it('should throw an error when no checkpoints have been visited', () => {
    checkpointProgressService.visitedCheckpointStateNames = [];
    expect(() => {
      checkpointProgressService.getVisitedCheckpointStateNames();
    }).toThrowError('No checkpoints have been visited yet.');
  });

  it('should set visited checkpoint state names correctly', () => {
    const checkpointStateName = 'checkpoint1';

    checkpointProgressService.setVisitedCheckpointStateNames(
      checkpointStateName
    );

    expect(checkpointProgressService.visitedCheckpointStateNames).toContain(
      checkpointStateName
    );
    expect(checkpointProgressService.visitedCheckpointStateNames.length).toBe(
      1
    );
  });

  it('should not add duplicate checkpoint state names', () => {
    const checkpointStateName = 'checkpoint1';

    checkpointProgressService.setVisitedCheckpointStateNames(
      checkpointStateName
    );
    checkpointProgressService.setVisitedCheckpointStateNames(
      checkpointStateName
    );

    expect(checkpointProgressService.visitedCheckpointStateNames.length).toBe(
      1
    );
    expect(checkpointProgressService.visitedCheckpointStateNames).toEqual([
      checkpointStateName,
    ]);
  });

  it('should reset visited checkpoint state names correctly', () => {
    const checkpointStateNames = ['checkpoint1', 'checkpoint2'];
    checkpointProgressService.visitedCheckpointStateNames =
      checkpointStateNames;

    checkpointProgressService.resetVisitedCheckpointStateNames();

    expect(checkpointProgressService.visitedCheckpointStateNames).toEqual([]);
  });

  it('should check if checkpoint is visited correctly when checkpoint is visited', () => {
    const checkpointStateName = 'checkpoint1';
    checkpointProgressService.visitedCheckpointStateNames = [
      checkpointStateName,
      'checkpoint2',
    ];

    const result =
      checkpointProgressService.checkIfCheckpointIsVisited(checkpointStateName);

    expect(result).toBe(true);
  });

  it('should check if checkpoint is visited correctly when checkpoint is not visited', () => {
    const checkpointStateName = 'checkpoint3';
    checkpointProgressService.visitedCheckpointStateNames = [
      'checkpoint1',
      'checkpoint2',
    ];

    const result =
      checkpointProgressService.checkIfCheckpointIsVisited(checkpointStateName);

    expect(result).toBe(false);
  });

  it('should set and get exploration completion status', () => {
    expect(checkpointProgressService.getIsExplorationCompleted()).toBe(false);

    checkpointProgressService.setIsExplorationCompleted(true);
    expect(checkpointProgressService.getIsExplorationCompleted()).toBe(true);
  });

  it('should return empty story navigation URLs when not in story mode', async () => {
    const urlService = TestBed.inject(UrlService);
    spyOn(urlService, 'getUrlParams').and.returnValue({});

    const result =
      await checkpointProgressService.getStoryNavigationUrlsAsync();
    expect(result).toEqual({nextLessonUrl: '', storyViewerUrl: ''});
  });

  it('should return story viewer and next lesson URLs in story mode', async () => {
    const urlService = TestBed.inject(UrlService);
    const storyViewerBackendApiService = TestBed.inject(
      StoryViewerBackendApiService
    );
    spyOn(urlService, 'getUrlParams').and.returnValue({
      topic_url_fragment: 'topic',
      classroom_url_fragment: 'math',
      story_url_fragment: 'story',
      node_id: 'node_1',
    });
    const mockStoryPlaythrough = StoryPlaythrough.createFromBackendDict({
      story_id: 'story_id',
      story_title: 'Story Title',
      story_description: 'Desc',
      story_nodes: [
        {
          id: 'node_1',
          title: 'Chapter 1',
          description: 'Desc 1',
          destination_node_ids: ['node_2'],
          prerequisite_skill_ids: [],
          acquired_skill_ids: [],
          outline: '',
          outline_is_finalized: false,
          exploration_id: 'exp_1',
          exp_summary_dict: {
            id: 'exp_1',
            activity_type: 'exploration',
            created_on_msec: 0,
            title: 'Exp 1',
            category: 'Algebra',
            objective: 'Obj',
            language_code: 'en',
            last_updated_msec: 0,
            human_readable_contributors_summary: {},
            status: 'public',
            ratings: {1: 0, 2: 0, 3: 0, 4: 0, 5: 0},
            community_owned: false,
            thumbnail_bg_color: '#fff',
            thumbnail_icon_url: '',
            num_views: 0,
            tags: [],
          },
          completed: true,
          status: 'Published',
          thumbnail_filename: '',
          thumbnail_bg_color: '',
        },
        {
          id: 'node_2',
          title: 'Chapter 2',
          description: 'Desc 2',
          destination_node_ids: [],
          prerequisite_skill_ids: [],
          acquired_skill_ids: [],
          outline: '',
          outline_is_finalized: false,
          exploration_id: 'exp_2',
          exp_summary_dict: {
            id: 'exp_2',
            activity_type: 'exploration',
            created_on_msec: 0,
            title: 'Exp 2',
            category: 'Algebra',
            objective: 'Obj',
            language_code: 'en',
            last_updated_msec: 0,
            human_readable_contributors_summary: {},
            status: 'public',
            ratings: {1: 0, 2: 0, 3: 0, 4: 0, 5: 0},
            community_owned: false,
            thumbnail_bg_color: '#fff',
            thumbnail_icon_url: '',
            num_views: 0,
            tags: [],
          },
          completed: false,
          status: 'Published',
          thumbnail_filename: '',
          thumbnail_bg_color: '',
        },
      ],
      topic_name: 'Topic',
      meta_tag_content: '',
    });
    spyOn(storyViewerBackendApiService, 'fetchStoryDataAsync').and.resolveTo(
      mockStoryPlaythrough
    );

    const result =
      await checkpointProgressService.getStoryNavigationUrlsAsync();
    expect(result.storyViewerUrl).toBe('/learn/math/topic/story/story');
    expect(result.nextLessonUrl).toBe(
      '/explore/exp_2?topic_url_fragment=topic&classroom_url_fragment=math&story_url_fragment=story&node_id=node_2'
    );
  });

  it('should return story viewer URL and empty nextLessonUrl when story fetch fails', async () => {
    const urlService = TestBed.inject(UrlService);
    const storyViewerBackendApiService = TestBed.inject(
      StoryViewerBackendApiService
    );
    spyOn(urlService, 'getUrlParams').and.returnValue({
      topic_url_fragment: 'topic',
      classroom_url_fragment: 'math',
      story_url_fragment: 'story',
      node_id: 'node_1',
    });
    spyOn(storyViewerBackendApiService, 'fetchStoryDataAsync').and.rejectWith(
      new Error('Network error')
    );

    const result =
      await checkpointProgressService.getStoryNavigationUrlsAsync();
    expect(result.storyViewerUrl).toBe('/learn/math/topic/story/story');
    expect(result.nextLessonUrl).toBe('');
  });

  it('should return empty nextLessonUrl when on the last node or next node has no exploration id', async () => {
    const urlService = TestBed.inject(UrlService);
    const storyViewerBackendApiService = TestBed.inject(
      StoryViewerBackendApiService
    );
    spyOn(urlService, 'getUrlParams').and.returnValue({
      topic_url_fragment: 'topic',
      classroom_url_fragment: 'math',
      story_url_fragment: 'story',
      node_id: 'node_1',
    });
    const mockStoryPlaythrough = StoryPlaythrough.createFromBackendDict({
      story_id: 'story_id',
      story_title: 'Story Title',
      story_description: 'Desc',
      story_nodes: [
        {
          id: 'node_1',
          title: 'Chapter 1',
          description: 'Desc 1',
          destination_node_ids: ['node_2'],
          prerequisite_skill_ids: [],
          acquired_skill_ids: [],
          outline: '',
          outline_is_finalized: false,
          exploration_id: 'exp_1',
          exp_summary_dict: {
            id: 'exp_1',
            activity_type: 'exploration',
            created_on_msec: 0,
            title: 'Exp 1',
            category: 'Algebra',
            objective: 'Obj',
            language_code: 'en',
            last_updated_msec: 0,
            human_readable_contributors_summary: {},
            status: 'public',
            ratings: {1: 0, 2: 0, 3: 0, 4: 0, 5: 0},
            community_owned: false,
            thumbnail_bg_color: '#fff',
            thumbnail_icon_url: '',
            num_views: 0,
            tags: [],
          },
          completed: true,
          status: 'Published',
          thumbnail_filename: '',
          thumbnail_bg_color: '',
        },
        {
          id: 'node_2',
          title: 'Chapter 2',
          description: 'Desc 2',
          destination_node_ids: [],
          prerequisite_skill_ids: [],
          acquired_skill_ids: [],
          outline: '',
          outline_is_finalized: false,
          exploration_id: '',
          exp_summary_dict: {
            id: '',
            activity_type: 'exploration',
            created_on_msec: 0,
            title: 'Exp 2',
            category: 'Algebra',
            objective: 'Obj',
            language_code: 'en',
            last_updated_msec: 0,
            human_readable_contributors_summary: {},
            status: 'public',
            ratings: {1: 0, 2: 0, 3: 0, 4: 0, 5: 0},
            community_owned: false,
            thumbnail_bg_color: '#fff',
            thumbnail_icon_url: '',
            num_views: 0,
            tags: [],
          },
          completed: false,
          status: 'Published',
          thumbnail_filename: '',
          thumbnail_bg_color: '',
        },
      ],
      topic_name: 'Topic',
      meta_tag_content: '',
    });
    spyOn(storyViewerBackendApiService, 'fetchStoryDataAsync').and.resolveTo(
      mockStoryPlaythrough
    );

    const result =
      await checkpointProgressService.getStoryNavigationUrlsAsync();
    expect(result.storyViewerUrl).toBe('/learn/math/topic/story/story');
    expect(result.nextLessonUrl).toBe('');
  });

  it('should omit nextLessonUrl when next node is Ready To Publish and SerialChapterLaunchLearnerView is enabled', async () => {
    const urlService = TestBed.inject(UrlService);
    const storyViewerBackendApiService = TestBed.inject(
      StoryViewerBackendApiService
    );
    const platformFeatureService = TestBed.inject(PlatformFeatureService);
    spyOnProperty(platformFeatureService, 'status', 'get').and.returnValue({
      SerialChapterLaunchLearnerView: {isEnabled: true},
    } as never);
    spyOn(urlService, 'getUrlParams').and.returnValue({
      topic_url_fragment: 'topic',
      classroom_url_fragment: 'math',
      story_url_fragment: 'story',
      node_id: 'node_1',
    });
    const mockStoryPlaythrough = StoryPlaythrough.createFromBackendDict({
      story_id: 'story_id',
      story_title: 'Story Title',
      story_description: 'Desc',
      story_nodes: [
        {
          id: 'node_1',
          title: 'Chapter 1',
          description: 'Desc 1',
          destination_node_ids: ['node_2'],
          prerequisite_skill_ids: [],
          acquired_skill_ids: [],
          outline: '',
          outline_is_finalized: false,
          exploration_id: 'exp_1',
          exp_summary_dict: {
            id: 'exp_1',
            activity_type: 'exploration',
            created_on_msec: 0,
            title: 'Exp 1',
            category: 'Algebra',
            objective: 'Obj',
            language_code: 'en',
            last_updated_msec: 0,
            human_readable_contributors_summary: {},
            status: 'public',
            ratings: {1: 0, 2: 0, 3: 0, 4: 0, 5: 0},
            community_owned: false,
            thumbnail_bg_color: '#fff',
            thumbnail_icon_url: '',
            num_views: 0,
            tags: [],
          },
          completed: true,
          status: 'Published',
          thumbnail_filename: '',
          thumbnail_bg_color: '',
        },
        {
          id: 'node_2',
          title: 'Chapter 2',
          description: 'Desc 2',
          destination_node_ids: [],
          prerequisite_skill_ids: [],
          acquired_skill_ids: [],
          outline: '',
          outline_is_finalized: false,
          exploration_id: 'exp_2',
          exp_summary_dict: {
            id: 'exp_2',
            activity_type: 'exploration',
            created_on_msec: 0,
            title: 'Exp 2',
            category: 'Algebra',
            objective: 'Obj',
            language_code: 'en',
            last_updated_msec: 0,
            human_readable_contributors_summary: {},
            status: 'public',
            ratings: {1: 0, 2: 0, 3: 0, 4: 0, 5: 0},
            community_owned: false,
            thumbnail_bg_color: '#fff',
            thumbnail_icon_url: '',
            num_views: 0,
            tags: [],
          },
          completed: false,
          status: 'Ready To Publish',
          thumbnail_filename: '',
          thumbnail_bg_color: '',
        },
      ],
      topic_name: 'Topic',
      meta_tag_content: '',
    });
    spyOn(storyViewerBackendApiService, 'fetchStoryDataAsync').and.resolveTo(
      mockStoryPlaythrough
    );

    const result =
      await checkpointProgressService.getStoryNavigationUrlsAsync();
    expect(result.storyViewerUrl).toBe('/learn/math/topic/story/story');
    expect(result.nextLessonUrl).toBe('');
  });
});
