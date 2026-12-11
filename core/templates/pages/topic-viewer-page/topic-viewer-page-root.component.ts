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
 * @fileoverview Topic Viewer page root component.
 */

import {
  Component,
  ViewEncapsulation,
  ChangeDetectionStrategy,
} from '@angular/core';
import {AppConstants} from 'app.constants';
import {BaseRootComponent, MetaTagData} from 'pages/base-root.component';

@Component({
  selector: 'topic-viewer-page-root',
  templateUrl: './topic-viewer-page-root.component.html',
  styleUrls: ['./topic-viewer-page.component.css'],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class TopicViewerPageRootComponent extends BaseRootComponent {
  title: string =
    AppConstants.PAGES_REGISTERED_WITH_FRONTEND.TOPIC_VIEWER.TITLE;

  meta: MetaTagData[] = AppConstants.PAGES_REGISTERED_WITH_FRONTEND.TOPIC_VIEWER
    .META as unknown as Readonly<MetaTagData>[];
}
