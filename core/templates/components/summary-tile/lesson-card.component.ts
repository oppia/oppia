// Copyright 2024 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Component for a lesson
 */

import {
  Component,
  EventEmitter,
  Input,
  OnInit,
  Output,
  ChangeDetectionStrategy,
} from '@angular/core';
import {AppConstants} from 'app.constants';
import {AssetsBackendApiService} from 'services/assets-backend-api.service';
import {UrlService} from 'services/contextual/url.service';
import {UrlInterpolationService} from 'domain/utilities/url-interpolation.service';
import {CollectionSummary} from 'domain/collection/collection-summary.model';
import {LearnerExplorationSummary} from 'domain/summary/learner-exploration-summary.model';
import {StorySummary} from 'domain/story/story-summary.model';
import {StoryNode} from 'domain/story/story-node.model';
import {PlatformFeatureService} from 'services/platform-feature.service';
import {ChapterLabelVisibilityService} from 'services/chapter-label-visibility.service';
import {ChapterProgressLoaderService} from 'services/chapter-progress-loader.service';

@Component({
  selector: 'lesson-card',
  templateUrl: './lesson-card.component.html',
  styleUrls: ['./lesson-card.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class LessonCardComponent implements OnInit {
  @Input() story!: StorySummary | LearnerExplorationSummary | CollectionSummary;
  @Input() topic!: string;
  @Input() isCommunityLessonComplete?: boolean;
  @Input() isGoal?: boolean;
  @Input() isRecommendation?: boolean;
  @Input() isSavedSection?: boolean;
  @Output() lessonLoaded = new EventEmitter<void>();

  desc!: string;
  imgColor!: string;
  imgUrl!: string;
  isCommunityLesson?: boolean;
  lessonUrl!: string;
  progress!: number;
  title!: string;
  lessonTopic!: string;
  statusIsPublished!: boolean;
  storyNode!: StoryNode;
  allNodes!: StoryNode[];

  constructor(
    private urlInterpolationService: UrlInterpolationService,
    private assetsBackendApiService: AssetsBackendApiService,
    private chapterLabelVisibilityService: ChapterLabelVisibilityService,
    private urlService: UrlService,
    private platformFeatureService: PlatformFeatureService,
    private chapterProgressLoaderService: ChapterProgressLoaderService
  ) {}

  async ngOnInit(): Promise<void> {
    try {
      if (this.story instanceof StorySummary) {
        await this.setStorySummary(this.story);
      } else if (this.story instanceof CollectionSummary) {
        this.setCollectionSummary(this.story);
        this.statusIsPublished = true;
        this.isCommunityLesson = true;
      } else {
        this.setExplorationSummary(this.story);
        this.statusIsPublished = true;
        this.isCommunityLesson = true;
      }
    } catch (error) {
      console.error('Error initializing lesson card:', error);
    } finally {
      this.lessonLoaded.emit();
    }
  }

  async setStorySummary(storyModel: StorySummary): Promise<void> {
    const completedStories = storyModel.getCompletedNodeTitles().length;
    this.desc = storyModel.getTitle();
    this.imgColor = storyModel.getThumbnailBgColor();
    this.imgUrl = this.getStorySummaryThumbnailUrl(
      storyModel.getThumbnailFilename(),
      storyModel.getId()
    );

    let nextStory = 0;
    const completedNodeIndices: {[title: string]: number} = {};
    for (let j = 0; j < storyModel.getAllNodes().length; j++) {
      if (storyModel.isNodeCompleted(storyModel.getAllNodes()[j].getTitle())) {
        completedNodeIndices[storyModel.getAllNodes()[j].getTitle()] = j;
      }
    }

    for (let i = completedStories - 1; i >= 0; i--) {
      let currentIndex =
        completedNodeIndices[storyModel.getCompletedNodeTitles()[i]];
      if (
        currentIndex === storyModel.getAllNodes().length - 1 &&
        !storyModel.isNodeCompleted(storyModel.getAllNodes()[0].getTitle())
      ) {
        nextStory = 0;
        break;
      } else if (
        currentIndex + 1 < storyModel.getAllNodes().length &&
        !storyModel.isNodeCompleted(
          storyModel.getAllNodes()[currentIndex + 1].getTitle()
        )
      ) {
        nextStory = currentIndex + 1;
        break;
      }
    }
    if (this.isRecommendation) {
      if (completedStories === 0) {
        nextStory = 1;
      } else {
        let nextRecommendation = nextStory;
        let recommend = -1;
        while (nextRecommendation < storyModel.getAllNodes().length - 1) {
          nextRecommendation += 1;
          if (
            !storyModel.isNodeCompleted(
              storyModel.getAllNodes()[nextRecommendation].getTitle()
            )
          ) {
            recommend = nextRecommendation;
            break;
          }
        }

        if (recommend === -1) {
          nextRecommendation = 0;
          while (nextRecommendation < nextStory) {
            if (
              !storyModel.isNodeCompleted(
                storyModel.getAllNodes()[nextRecommendation].getTitle()
              )
            ) {
              recommend = nextRecommendation;
              break;
            }
            nextRecommendation += 1;
          }
        }
        nextStory = recommend;
      }
    }
    // TODO(#18384): Returns next unplayed node from the earliest completed node. Does not account for if played out of order.
    this.allNodes = storyModel.getAllNodes();
    const currentStoryNode = storyModel.getAllNodes()[nextStory];
    this.storyNode = currentStoryNode;
    this.lessonUrl = this.getStorySummaryLessonUrl(
      storyModel.getClassroomUrlFragment(),
      storyModel.getTopicUrlFragment(),
      storyModel.getUrlFragment(),
      currentStoryNode
    );

    this.title = `Chapter ${nextStory + 1}: ${storyModel.getNodeTitles()[nextStory]}`;
    this.statusIsPublished = storyModel
      .getAllNodes()
      [nextStory]?.getPublishedStatus();
    this.progress = 0;
    if (this.storyNode) {
      const explorationId = this.storyNode?.getExplorationId();
      if (explorationId) {
        this.progress =
          this.chapterProgressLoaderService.getLessonProgress(explorationId);

        if (this.progress === 0) {
          const explorationIds = storyModel
            .getAllNodes()
            .map(node => node?.getExplorationId())
            .filter(id => id !== null) as string[];

          await this.chapterProgressLoaderService.loadChapterProgressForStory(
            storyModel.getId(),
            explorationIds
          );

          this.progress =
            this.chapterProgressLoaderService.computeLessonProgress(
              explorationId
            );
        }
      }
    }
    this.lessonTopic = this.topic;
  }

  setCollectionSummary(collectionModel: CollectionSummary): void {
    this.desc = collectionModel.objective;
    this.imgColor = collectionModel.thumbnailBgColor;
    this.imgUrl = this.urlInterpolationService.getStaticImageUrl(
      collectionModel.thumbnailIconUrl
    );

    // Calculate progress from completed node counts.
    let progress = 0;
    if (this.isCommunityLessonComplete) {
      progress = 100;
    } else if (collectionModel.nodeCount > 0) {
      progress = Math.floor(
        (collectionModel.completedNodeCount / collectionModel.nodeCount) * 100
      );
    }
    this.progress = progress;
    this.title = collectionModel.title;
    this.lessonUrl = `/collection/${collectionModel.id}`;
    this.lessonTopic = 'Collections';
  }

  setExplorationSummary(explorationModel: LearnerExplorationSummary): void {
    this.desc = explorationModel.objective;
    this.imgColor = explorationModel.thumbnailBgColor;
    this.imgUrl = this.urlInterpolationService.getStaticImageUrl(
      explorationModel.thumbnailIconUrl
    );

    // Calculate progress from checkpoint counts.
    let progress = 0;
    if (this.isCommunityLessonComplete) {
      progress = 100;
    } else if (explorationModel.totalCheckpointsCount > 0) {
      const visitedCheckpoints = Math.max(
        explorationModel.visitedCheckpointsCount - 1,
        0
      );
      progress = Math.floor(
        (visitedCheckpoints / explorationModel.totalCheckpointsCount) * 100
      );
    }
    this.progress = progress;
    this.title = explorationModel.title;
    this.lessonUrl = `/explore/${explorationModel.id}`;
    this.lessonTopic = 'Community Lesson';
  }

  getStorySummaryThumbnailUrl(filename: string, id: string): string {
    return this.assetsBackendApiService.getThumbnailUrlForPreview(
      AppConstants.ENTITY_TYPE.STORY,
      id,
      filename
    );
  }

  isSerialChapterFeatureLearnerFlagEnabled(): boolean {
    return this.platformFeatureService.status.SerialChapterLaunchLearnerView
      .isEnabled;
  }

  getStorySummaryLessonUrl(
    classroomUrl: string | undefined,
    topicUrl: string | undefined,
    storyUrl: string,
    currentStory: StoryNode
  ): string {
    const explorationId = currentStory?.getExplorationId();
    if (!classroomUrl || !topicUrl || !explorationId) {
      console.error('Missing required URL parameters:', {
        classroomUrl,
        topicUrl,
        explorationId,
      });
      return '#';
    }
    let resultUrl = this.urlInterpolationService.interpolateUrl(
      '/explore/<exp_id>',
      {exp_id: explorationId}
    );
    resultUrl = this.urlService.addField(
      resultUrl,
      'topic_url_fragment',
      topicUrl
    );
    resultUrl = this.urlService.addField(
      resultUrl,
      'classroom_url_fragment',
      classroomUrl
    );
    resultUrl = this.urlService.addField(
      resultUrl,
      'story_url_fragment',
      storyUrl
    );
    resultUrl = this.urlService.addField(
      resultUrl,
      'node_id',
      currentStory.getId()
    );
    return resultUrl;
  }

  isNewChapterLabelVisible(): boolean {
    if (!this.storyNode || !(this.story instanceof StorySummary)) {
      return false;
    }
    return this.chapterLabelVisibilityService.isNewChapterLabelVisible(
      this.storyNode,
      this.story
    );
  }

  getButtonTranslationKey(): string {
    switch (this.progress) {
      case 100:
        return 'I18N_LEARNER_DASHBOARD_CARD_BUTTON_REDO';
      case 0:
        return 'I18N_LEARNER_DASHBOARD_CARD_BUTTON_START';
      default:
        return 'I18N_LEARNER_DASHBOARD_CARD_BUTTON_RESUME';
    }
  }
}
