// Copyright 2016 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Component for displaying the collection's owner name and
 * permissions.
 */

import {Component, ChangeDetectionStrategy} from '@angular/core';
import {CollectionRights} from 'domain/collection/collection-rights.model';
import {CollectionEditorStateService} from '../services/collection-editor-state.service';

@Component({
  selector: 'collection-permissions-card',
  templateUrl: './collection-permissions-card.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class CollectionPermissionsCardComponent {
  // This property is initialized using Angular lifecycle hooks
  // and we need to do non-null assertion. For more information, see
  // https://github.com/oppia/oppia/wiki/Guide-on-defining-types#ts-7-1
  collectionRights!: CollectionRights;

  constructor(
    private collectionEditorStateService: CollectionEditorStateService
  ) {}

  hasPageLoaded(): boolean {
    return this.collectionEditorStateService.hasLoadedCollection();
  }

  ngOnInit(): void {
    this.collectionRights =
      this.collectionEditorStateService.getCollectionRights();
  }
}
