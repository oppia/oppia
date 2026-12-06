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
 * @fileoverview Unit tests for TrainingModalService.
 */

import {fakeAsync, TestBed, tick} from '@angular/core/testing';
import {HttpClientTestingModule} from '@angular/common/http/testing';
import {AlertsService} from 'services/alerts.service';
import {TrainingModalService} from './training-modal.service';
import {ExternalSaveService} from 'services/external-save.service';
import {GenerateContentIdService} from 'services/generate-content-id.service';
import {NgbModal, NgbModalRef} from '@ng-bootstrap/ng-bootstrap';
import {EventEmitter} from '@angular/core';

describe('Training Modal Service', () => {
  let trainingModalService: TrainingModalService;
  let alertsService: AlertsService;
  let ngbModal: NgbModal;
  let generateContentIdService: GenerateContentIdService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        TrainingModalService,
        AlertsService,
        ExternalSaveService,
        GenerateContentIdService,
        NgbModal,
      ],
    });

    trainingModalService = TestBed.inject(TrainingModalService);
    alertsService = TestBed.inject(AlertsService);
    ngbModal = TestBed.inject(NgbModal);
    generateContentIdService = TestBed.inject(GenerateContentIdService);
  });

  it('should open NgbModal', fakeAsync(() => {
    let emitter = new EventEmitter<void>();
    let MockComponentInstance = {
      unhandledAnswer: 'unhandledAnswer',
      finishTrainingCallback: emitter,
    };

    spyOn(trainingModalService.onFinishTrainingCallback, 'emit');
    spyOn(alertsService, 'clearWarnings').and.stub();
    spyOn(generateContentIdService, 'revertUnusedContentIdIndex');
    spyOn(ngbModal, 'open').and.callFake(() => {
      return {
        componentInstance: MockComponentInstance,
        result: Promise.resolve(),
      } as NgbModalRef;
    });

    trainingModalService.openTrainUnresolvedAnswerModal('Test', 'TextInput', 2);

    emitter.emit();
    tick();

    expect(alertsService.clearWarnings).toHaveBeenCalled();
    expect(
      trainingModalService.onFinishTrainingCallback.emit
    ).toHaveBeenCalled();
    expect(ngbModal.open).toHaveBeenCalled();
    expect(
      generateContentIdService.revertUnusedContentIdIndex
    ).not.toHaveBeenCalled();
  }));

  it('should revert unused content id index when modal is dismissed', fakeAsync(() => {
    let emitter = new EventEmitter<void>();
    let MockComponentInstance = {
      unhandledAnswer: 'unhandledAnswer',
      finishTrainingCallback: emitter,
    };

    spyOn(alertsService, 'clearWarnings').and.stub();
    spyOn(generateContentIdService, 'revertUnusedContentIdIndex');
    spyOn(ngbModal, 'open').and.callFake(() => {
      return {
        componentInstance: MockComponentInstance,
        result: Promise.reject(),
      } as NgbModalRef;
    });

    trainingModalService.openTrainUnresolvedAnswerModal('Test', 'TextInput', 2);
    tick();

    expect(
      generateContentIdService.revertUnusedContentIdIndex
    ).toHaveBeenCalled();
  }));
});
