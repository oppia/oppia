// Copyright 2026 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Service that fetches the name of the topic a lesson belongs to
 * and shares the result between the new lesson player's header and navbar
 * breadcrumb, so that the topic data is requested from the backend only once
 * per lesson load.
 */

import {Injectable} from '@angular/core';
import {ReadOnlyTopic} from 'domain/topic_viewer/read-only-topic.model';
import {TopicViewerBackendApiService} from 'domain/topic_viewer/topic-viewer-backend-api.service';

@Injectable({
  providedIn: 'root',
})
export class PlayerTopicNameService {
  // Maps a classroom/topic pair to the in-flight or settled topic request,
  // so that concurrent callers share a single backend request.
  private topicPromises: Map<string, Promise<ReadOnlyTopic>> = new Map();

  constructor(
    private topicViewerBackendApiService: TopicViewerBackendApiService
  ) {}

  async getTopicAsync(
    topicUrlFragment: string,
    classroomUrlFragment: string
  ): Promise<ReadOnlyTopic> {
    const cacheKey = `${classroomUrlFragment}:${topicUrlFragment}`;
    const cachedPromise = this.topicPromises.get(cacheKey);
    if (cachedPromise) {
      return cachedPromise;
    }

    const topicPromise = this.topicViewerBackendApiService
      .fetchTopicDataAsync(topicUrlFragment, classroomUrlFragment)
      .catch(error => {
        // Do not cache failures, so that a later call can retry.
        this.topicPromises.delete(cacheKey);
        throw error;
      });
    this.topicPromises.set(cacheKey, topicPromise);
    return topicPromise;
  }

  async getTopicNameAsync(
    topicUrlFragment: string,
    classroomUrlFragment: string
  ): Promise<string> {
    const topic = await this.getTopicAsync(
      topicUrlFragment,
      classroomUrlFragment
    );
    return topic.getTopicName();
  }
}
