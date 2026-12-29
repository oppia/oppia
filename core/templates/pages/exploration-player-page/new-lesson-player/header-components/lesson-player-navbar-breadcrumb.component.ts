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
 * @fileoverview Component for the new lesson player's main navbar breadcrumb
 **/

import {Component, OnInit} from '@angular/core';
import {PlayerTopicNameService} from '../../services/player-topic-name.service';
import {UrlService} from 'services/contextual/url.service';
import {LoggerService} from 'services/contextual/logger.service';
import {CapitalizePipe} from 'filters/string-utility-filters/capitalize.pipe';
import {ClassroomBackendApiService} from 'domain/classroom/classroom-backend-api.service';
import {
  I18nLanguageCodeService,
  TranslationKeyType,
} from 'services/i18n-language-code.service';
import {ReadOnlyTopic} from 'domain/topic_viewer/read-only-topic.model';

@Component({
  selector: 'oppia-lesson-player-navbar-breadcrumb',
  templateUrl: './lesson-player-navbar-breadcrumb.component.html',
  styleUrls: ['./lesson-player-navbar-breadcrumb.component.css'],
})
export class LessonPlayerNavbarBreadcrumbComponent implements OnInit {
  topicName: string = '';
  classroomName: string = '';
  topicNameTranslationKey: string = '';
  classroomNameTranslationKey: string = '';
  classroomUrlFragment: string = '';
  topicUrlFragment: string = '';
  isLinkedToTopic: boolean = false;

  constructor(
    private urlService: UrlService,
    private loggerService: LoggerService,
    private capitalizePipe: CapitalizePipe,
    private classroomBackendApiService: ClassroomBackendApiService,
    private playerTopicNameService: PlayerTopicNameService,
    private i18nLanguageCodeService: I18nLanguageCodeService
  ) {}

  ngOnInit(): void {
    this.topicName = '';
    this.classroomName = '';

    this.isLinkedToTopic = this._computeIsLinkedToTopic();

    if (!this.isLinkedToTopic) {
      return;
    }

    // If either fetch fails (for example, a 404 for an unknown fragment),
    // the corresponding name stays empty and the breadcrumb stays hidden.
    // The topic name request is shared with the player header, so the topic
    // data is fetched from the backend only once.
    this.playerTopicNameService
      .getTopicAsync(this.topicUrlFragment, this.classroomUrlFragment)
      .then(
        (topic: ReadOnlyTopic) => {
          this.topicName = topic.getTopicName();
          this.topicNameTranslationKey =
            this.i18nLanguageCodeService.getTopicTranslationKey(
              topic.getTopicId(),
              TranslationKeyType.TITLE
            );
        },
        () => {
          this.loggerService.error(
            'Breadcrumb topic data failed to load for topic ' +
              this.topicUrlFragment
          );
        }
      );

    this.classroomBackendApiService
      .fetchClassroomDataAsync(this.classroomUrlFragment)
      .then(
        classroomData => {
          this.classroomNameTranslationKey =
            this.i18nLanguageCodeService.getClassroomTranslationKeys(
              classroomData.getName()
            ).name;
          this.classroomName = this.capitalizePipe.transform(
            classroomData.getName()
          );
        },
        () => {
          this.loggerService.error(
            'Breadcrumb classroom data failed to load for classroom ' +
              this.classroomUrlFragment
          );
        }
      );
  }

  // Returns whether the current learner URL has both classroom and topic
  // fragments, which together indicate the exploration is being played as
  // part of a curated topic (rather than e.g. standalone via the community
  // library). The URL service throws when a fragment is missing.
  private _computeIsLinkedToTopic(): boolean {
    try {
      this.topicUrlFragment =
        this.urlService.getTopicUrlFragmentFromLearnerUrl();
      this.classroomUrlFragment =
        this.urlService.getClassroomUrlFragmentFromLearnerUrl();
    } catch (e) {
      return false;
    }
    return true;
  }

  // Returns true once both names have arrived, so the template can avoid
  // flashing "> > " (or stale "Loading..." text) while fetches are
  // in flight.
  shouldShowBreadcrumb(): boolean {
    return Boolean(
      this.isLinkedToTopic && this.classroomName && this.topicName
    );
  }

  isLanguageRTL(): boolean {
    return this.i18nLanguageCodeService.isCurrentLanguageRTL();
  }

  isTranslationDisplayed(translationKey: string): boolean {
    return (
      this.i18nLanguageCodeService.isHackyTranslationAvailable(
        translationKey
      ) && !this.i18nLanguageCodeService.isCurrentLanguageEnglish()
    );
  }

  getClassroomUrl(): string {
    return `/learn/${this.classroomUrlFragment}`;
  }

  getTopicUrl(): string {
    return `/learn/${this.classroomUrlFragment}/${this.topicUrlFragment}`;
  }
}
