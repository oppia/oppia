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
 * @fileoverview Auto-generated granular module for one shared component.
 * Each component lives in its own module so pages import only what they use.
 */

import {NgModule} from '@angular/core';
import {ConversationDisplayComponent} from '../../pages/exploration-player-page/new-lesson-player/conversation-skin-components/conversation-display-components/conversation-display.component';
import {CommonModule} from '@angular/common';
import {TranslateModule} from '@ngx-translate/core';
import {ContentLanguageSelectorModule} from 'components/shared_parts/content-language-selector.module';
import {DynamicContentModule} from 'components/interaction-display/dynamic-content.module';
import {HintSolutionAndConceptCardDisplayModule} from 'components/shared_parts/hint-solution-and-concept-card-display.module';
import {NewEndChapterCheckMarkModule} from 'components/shared_parts/new-end-chapter-check-mark.module';
import {NewEndChapterConfettiModule} from 'components/shared_parts/new-end-chapter-confetti.module';
import {NewInputResponsePairModule} from 'components/shared_parts/new-input-response-pair.module';
import {NewRatingsAndRecommendationsModule} from 'components/shared_parts/new-ratings-and-recommendations.module';
import {RichTextComponentsModule} from 'rich_text_components/rich-text-components.module';

@NgModule({
  imports: [
    CommonModule,
    TranslateModule,
    ContentLanguageSelectorModule,
    DynamicContentModule,
    HintSolutionAndConceptCardDisplayModule,
    NewEndChapterCheckMarkModule,
    NewEndChapterConfettiModule,
    NewInputResponsePairModule,
    NewRatingsAndRecommendationsModule,
    RichTextComponentsModule,
  ],
  declarations: [ConversationDisplayComponent],
  exports: [ConversationDisplayComponent],
})
export class ConversationDisplayModule {}
