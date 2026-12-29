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
 * @fileoverview Service to manage learner checkpoints in an exploration.
 *
 * This service handles the logic for tracking and recording learner progress through checkpoints. It provides methods to:
 * - Get the total and completed checkpoint counts.
 * - Mark checkpoints as reached.
 * - Track and update the last completed checkpoint.
 */

import {Injectable} from '@angular/core';
import {TopicViewerDomainConstants} from 'domain/topic_viewer/topic-viewer-domain.constants';
import {StoryViewerBackendApiService} from 'domain/story_viewer/story-viewer-backend-api.service';
import {UrlInterpolationService} from 'domain/utilities/url-interpolation.service';
import {UrlService} from 'services/contextual/url.service';
import {PlatformFeatureService} from 'services/platform-feature.service';
import constants from 'assets/constants';
import {ExplorationEngineService} from './exploration-engine.service';
import {PlayerTranscriptService} from './player-transcript.service';

@Injectable({
  providedIn: 'root',
})
export class CheckpointProgressService {
  mostRecentlyReachedCheckpoint!: string;
  visitedCheckpointStateNames: string[] = [];
  isExplorationCompleted: boolean = false;

  constructor(
    private playerTranscriptService: PlayerTranscriptService,
    private explorationEngineService: ExplorationEngineService,
    private urlService: UrlService,
    private urlInterpolationService: UrlInterpolationService,
    private storyViewerBackendApiService: StoryViewerBackendApiService,
    private platformFeatureService: PlatformFeatureService
  ) {}

  getCheckpointStates(): number[] {
    const depthGraph = this.explorationEngineService.extractDepthGraph();
    const expStates = this.explorationEngineService
      .getExploration()
      .states.getStates();
    let checkpointIndexes: number[] = [];
    for (let value of expStates) {
      if (value.cardIsCheckpoint && value.name !== null) {
        checkpointIndexes.push(depthGraph[value.name]);
      }
    }
    checkpointIndexes.sort((a, b) => a - b);
    return checkpointIndexes;
  }

  fetchCheckpointCount(): number {
    const expStates = this.explorationEngineService
      .getExploration()
      .states.getStates();
    let count = 0;
    for (let value of expStates) {
      if (value.cardIsCheckpoint) {
        count++;
      }
    }
    return count;
  }

  getMostRecentlyReachedCheckpointIndex(): number {
    let checkpointIndex = 0;
    let numberOfCards = this.playerTranscriptService.getNumCards();
    for (let i = 0; i < numberOfCards; i++) {
      let stateName = this.playerTranscriptService.getCard(i).getStateName();
      let correspondingState =
        this.explorationEngineService.getStateFromStateName(stateName);
      if (correspondingState.cardIsCheckpoint) {
        checkpointIndex++;
      }
    }
    return checkpointIndex;
  }

  setMostRecentlyReachedCheckpoint(checkpointStateName: string | null): void {
    if (!checkpointStateName) {
      throw new Error('Checkpoint state name cannot be null.');
    }
    this.mostRecentlyReachedCheckpoint = checkpointStateName;
  }

  getMostRecentlyReachedCheckpoint(): string {
    if (!this.mostRecentlyReachedCheckpoint) {
      throw new Error('Last completed checkpoint is not set.');
    }
    return this.mostRecentlyReachedCheckpoint;
  }

  getVisitedCheckpointStateNames(): string[] {
    if (this.visitedCheckpointStateNames.length === 0) {
      throw new Error('No checkpoints have been visited yet.');
    }
    return this.visitedCheckpointStateNames;
  }

  setVisitedCheckpointStateNames(checkpointStateName: string): void {
    if (!this.visitedCheckpointStateNames.includes(checkpointStateName)) {
      this.visitedCheckpointStateNames.push(checkpointStateName);
    }
  }

  resetVisitedCheckpointStateNames(): void {
    this.visitedCheckpointStateNames = [];
  }

  checkIfCheckpointIsVisited(checkpointStateName: string | null): boolean {
    if (!checkpointStateName) {
      throw new Error('Checkpoint state name cannot be null.');
    }
    return this.visitedCheckpointStateNames.includes(checkpointStateName);
  }

  setIsExplorationCompleted(completed: boolean): void {
    this.isExplorationCompleted = completed;
  }

  getIsExplorationCompleted(): boolean {
    return this.isExplorationCompleted;
  }

  async getStoryNavigationUrlsAsync(): Promise<{
    nextLessonUrl: string;
    storyViewerUrl: string;
  }> {
    const urlParams = this.urlService.getUrlParams();
    if (
      !urlParams.hasOwnProperty('story_url_fragment') ||
      !urlParams.hasOwnProperty('node_id') ||
      !urlParams.hasOwnProperty('topic_url_fragment') ||
      !urlParams.hasOwnProperty('classroom_url_fragment')
    ) {
      return {nextLessonUrl: '', storyViewerUrl: ''};
    }

    const topicUrlFragment = urlParams.topic_url_fragment;
    const classroomUrlFragment = urlParams.classroom_url_fragment;
    const storyUrlFragment = urlParams.story_url_fragment;
    const nodeId = urlParams.node_id;

    const storyViewerUrl = this.urlInterpolationService.interpolateUrl(
      TopicViewerDomainConstants.STORY_VIEWER_URL_TEMPLATE,
      {
        topic_url_fragment: topicUrlFragment,
        classroom_url_fragment: classroomUrlFragment,
        story_url_fragment: storyUrlFragment,
      }
    );

    let nextLessonUrl = '';
    try {
      const storyData =
        await this.storyViewerBackendApiService.fetchStoryDataAsync(
          topicUrlFragment,
          classroomUrlFragment,
          storyUrlFragment
        );
      for (let i = 0; i < storyData.nodes.length; i++) {
        if (
          storyData.nodes[i].id === nodeId &&
          i + 1 < storyData.nodes.length
        ) {
          const nextNode = storyData.nodes[i + 1];
          const nextExpId = nextNode.explorationSummary.id;
          const isNextNodeComingSoon =
            this.platformFeatureService.status.SerialChapterLaunchLearnerView
              .isEnabled &&
            nextNode.getStatus() ===
              constants.STORY_NODE_STATUS_READY_TO_PUBLISH;
          if (nextExpId && !isNextNodeComingSoon) {
            let url = '/explore/' + nextExpId;
            url = this.urlService.addField(
              url,
              'topic_url_fragment',
              topicUrlFragment
            );
            url = this.urlService.addField(
              url,
              'classroom_url_fragment',
              classroomUrlFragment
            );
            url = this.urlService.addField(
              url,
              'story_url_fragment',
              storyUrlFragment
            );
            url = this.urlService.addField(url, 'node_id', nextNode.id);
            nextLessonUrl = url;
          }
          break;
        }
      }
    } catch (e) {
      // Fall back to storyViewerUrl only if story fetch fails.
    }

    return {nextLessonUrl, storyViewerUrl};
  }
}
