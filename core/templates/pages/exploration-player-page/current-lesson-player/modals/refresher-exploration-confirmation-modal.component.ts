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
 * @fileoverview Component for refresher exploration confirmation modal.
 */

import {Component} from '@angular/core';
import {NgbActiveModal} from '@ng-bootstrap/ng-bootstrap';
import {ConfirmOrCancelModal} from 'components/common-layout-directives/common-elements/confirm-or-cancel-modal.component';
import {UrlInterpolationService} from 'domain/utilities/url-interpolation.service';
import {UrlService} from 'services/contextual/url.service';
import {WindowRef} from 'services/contextual/window-ref.service';
import {PageContextService} from 'services/page-context.service';

// Upper bound on waiting for the event to be recorded, so that a stalled
// request cannot block the redirect indefinitely.
const REDIRECT_WAIT_TIMEOUT_MSECS = 2000;

@Component({
  selector: 'oppia-refresher-confirmation-modal',
  templateUrl: './refresher-exploration-confirmation-modal.component.html',
  styleUrls: ['./refresher-exploration-confirmation-modal.component.css'],
})
export class RefresherExplorationConfirmationModal extends ConfirmOrCancelModal {
  // These properties are initialized using Angular lifecycle hooks
  // and we need to do non-null assertion. For more information, see
  // https://github.com/oppia/oppia/wiki/Guide-on-defining-types#ts-7-1
  refresherExplorationId!: string;
  // Called when the learner confirms the redirection. The page is only
  // redirected once the returned promise settles, so that tasks started by
  // the callback (e.g. event recording) are not cancelled by the redirection.
  confirmRedirectCallback!: () => Promise<void>;
  constructor(
    private ngbActiveModal: NgbActiveModal,
    private windowRef: WindowRef,
    private pageContextService: PageContextService,
    private urlInterpolationService: UrlInterpolationService,
    private urlService: UrlService
  ) {
    super(ngbActiveModal);
  }

  async confirmRedirect(): Promise<void> {
    let collectionId: string = this.urlService.getUrlParams().collection_id;
    let parentIdList: string[] =
      this.urlService.getQueryFieldValuesAsList('parent');
    let EXPLORATION_URL_TEMPLATE: string = '/explore/<exploration_id>';
    let url = this.urlInterpolationService.interpolateUrl(
      EXPLORATION_URL_TEMPLATE,
      {
        exploration_id: this.refresherExplorationId,
      }
    );

    if (collectionId) {
      url = this.urlService.addField(url, 'collection_id', collectionId);
    }

    for (let i = 0; i < parentIdList.length; i++) {
      url = this.urlService.addField(url, 'parent', parentIdList[i]);
    }
    url = this.urlService.addField(
      url,
      'parent',
      this.pageContextService.getExplorationId()
    );

    // Close the dialog to ensure the confirmation cannot be
    // called multiple times.
    this.ngbActiveModal.close();

    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    const timeoutPromise = new Promise<void>(resolve => {
      timeoutId = setTimeout(resolve, REDIRECT_WAIT_TIMEOUT_MSECS);
    });

    try {
      await Promise.race([this.confirmRedirectCallback(), timeoutPromise]);
    } catch (error) {
      // A failure to record the event should not prevent the redirect.
    } finally {
      clearTimeout(timeoutId);
      this.windowRef.nativeWindow.open(url, '_self');
    }
  }
}
