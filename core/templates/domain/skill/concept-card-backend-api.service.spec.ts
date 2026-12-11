// Copyright 2018 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Unit tests for ConceptCardBackendApiService.
 */

import {TestBed, fakeAsync, flushMicrotasks} from '@angular/core/testing';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';

import {ConceptCardBackendApiService} from 'domain/skill/concept-card-backend-api.service';
import {
  ConceptCard,
  ConceptCardBackendDict,
} from 'domain/skill/concept-card.model';
import {
  provideHttpClient,
  withInterceptorsFromDi,
  withXhr,
} from '@angular/common/http';

describe('Concept card backend API service', () => {
  let conceptCardBackendApiService: ConceptCardBackendApiService;
  let httpTestingController: HttpTestingController;
  let sampleResponse1: Record<string, ConceptCardBackendDict[]>;
  let sampleResponse2: Record<string, ConceptCardBackendDict[]>;
  let sampleResponse3: Record<string, ConceptCardBackendDict[]>;
  let conceptCardSampleResponse1: ConceptCard[];
  let conceptCardSampleResponse2: ConceptCard[];
  let conceptCardSampleResponse3: ConceptCard[];

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [],
      providers: [
        ConceptCardBackendApiService,
        provideHttpClient(withXhr(), withInterceptorsFromDi()),
        provideHttpClientTesting(),
      ],
    });

    conceptCardBackendApiService = TestBed.inject(ConceptCardBackendApiService);
    httpTestingController = TestBed.inject(HttpTestingController);

    var conceptCardDict1 = {
      explanation: {
        html: 'test explanation 1',
        content_id: 'explanation_1',
      },
      recorded_voiceovers: {
        voiceovers_mapping: {
          explanation: {},
        },
      },
    };

    var conceptCardDict2 = {
      explanation: {
        html: 'test explanation 2',
        content_id: 'explanation_2',
      },
      recorded_voiceovers: {
        voiceovers_mapping: {
          explanation: {},
        },
      },
    };

    sampleResponse1 = {
      concept_card_dicts: [conceptCardDict1],
    };

    sampleResponse2 = {
      concept_card_dicts: [conceptCardDict2],
    };

    sampleResponse3 = {
      concept_card_dicts: [conceptCardDict1, conceptCardDict2],
    };

    conceptCardSampleResponse1 = [];
    sampleResponse1.concept_card_dicts.forEach(conceptCardDict => {
      conceptCardSampleResponse1.push(
        ConceptCard.createFromBackendDict(conceptCardDict)
      );
    });

    conceptCardSampleResponse2 = [];
    sampleResponse2.concept_card_dicts.forEach(conceptCardDict => {
      conceptCardSampleResponse2.push(
        ConceptCard.createFromBackendDict(conceptCardDict)
      );
    });

    conceptCardSampleResponse3 = [];
    sampleResponse3.concept_card_dicts.forEach(conceptCardDict => {
      conceptCardSampleResponse3.push(
        ConceptCard.createFromBackendDict(conceptCardDict)
      );
    });
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('should successfully fetch a concept card from the backend', fakeAsync(() => {
    let successHandler = jasmine.createSpy('success');
    let failHandler = jasmine.createSpy('fail');

    conceptCardBackendApiService
      .loadConceptCardsAsync(['1'])
      .then(successHandler, failHandler);
    var req = httpTestingController.expectOne(
      '/concept_card_handler/' + encodeURIComponent('["1"]')
    );
    expect(req.request.method).toEqual('GET');
    req.flush(sampleResponse1);

    flushMicrotasks();

    expect(successHandler).toHaveBeenCalledWith(conceptCardSampleResponse1);
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it('should send the language code when a non-English language is requested', fakeAsync(() => {
    let successHandler = jasmine.createSpy('success');
    let failHandler = jasmine.createSpy('fail');

    conceptCardBackendApiService
      .loadConceptCardsAsync(['1'], 'es')
      .then(successHandler, failHandler);
    var req = httpTestingController.expectOne(
      '/concept_card_handler/' +
        encodeURIComponent('["1"]') +
        '?language_code=es'
    );
    expect(req.request.method).toEqual('GET');
    expect(req.request.params.get('language_code')).toEqual('es');
    req.flush(sampleResponse1);

    flushMicrotasks();

    expect(successHandler).toHaveBeenCalledWith(conceptCardSampleResponse1);
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it('should not send a language code when English is requested', fakeAsync(() => {
    let successHandler = jasmine.createSpy('success');
    let failHandler = jasmine.createSpy('fail');

    conceptCardBackendApiService
      .loadConceptCardsAsync(['1'], 'en')
      .then(successHandler, failHandler);
    var req = httpTestingController.expectOne(
      '/concept_card_handler/' + encodeURIComponent('["1"]')
    );
    expect(req.request.params.has('language_code')).toBeFalse();
    req.flush(sampleResponse1);

    flushMicrotasks();

    expect(successHandler).toHaveBeenCalledWith(conceptCardSampleResponse1);
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it('should not reuse a cached concept card across languages', fakeAsync(() => {
    let successHandler = jasmine.createSpy('success');
    let failHandler = jasmine.createSpy('fail');

    conceptCardBackendApiService
      .loadConceptCardsAsync(['1'])
      .then(successHandler, failHandler);
    var englishReq = httpTestingController.expectOne(
      '/concept_card_handler/' + encodeURIComponent('["1"]')
    );
    englishReq.flush(sampleResponse1);
    flushMicrotasks();

    // The same skill in a different language must be fetched again rather
    // than served from the English cache.
    conceptCardBackendApiService
      .loadConceptCardsAsync(['1'], 'es')
      .then(successHandler, failHandler);
    var spanishReq = httpTestingController.expectOne(
      '/concept_card_handler/' +
        encodeURIComponent('["1"]') +
        '?language_code=es'
    );
    expect(spanishReq.request.method).toEqual('GET');
    spanishReq.flush(sampleResponse1);
    flushMicrotasks();

    expect(failHandler).not.toHaveBeenCalled();
  }));

  it('should succesfully fetch multiple concept cards from the backend', fakeAsync(() => {
    let successHandler = jasmine.createSpy('success');
    let failHandler = jasmine.createSpy('fail');

    let conceptCardDataUrl =
      '/concept_card_handler/' + encodeURIComponent('["1","2"]');

    conceptCardBackendApiService
      .loadConceptCardsAsync(['1', '2'])
      .then(successHandler, failHandler);
    var req = httpTestingController.expectOne(conceptCardDataUrl);
    expect(req.request.method).toEqual('GET');
    req.flush(sampleResponse3);

    flushMicrotasks();

    expect(successHandler).toHaveBeenCalledWith(conceptCardSampleResponse3);
    expect(failHandler).not.toHaveBeenCalled();
  }));

  it('should get all concept cards even the one which was fetched before', fakeAsync(() => {
    conceptCardBackendApiService
      .loadConceptCardsAsync(['1'])
      .then(conceptCards => {
        conceptCardBackendApiService
          .loadConceptCardsAsync(['1', '2'])
          .then(conceptCards2 => {
            expect(conceptCards).toEqual(conceptCardSampleResponse1);
            expect(conceptCards2).toEqual(conceptCardSampleResponse3);
          });

        var req1 = httpTestingController.expectOne(
          '/concept_card_handler/' + encodeURIComponent('["2"]')
        );
        expect(req1.request.method).toEqual('GET');
        req1.flush(sampleResponse2);
      });

    var req2 = httpTestingController.expectOne(
      '/concept_card_handler/' + encodeURIComponent('["1"]')
    );
    expect(req2.request.method).toEqual('GET');
    req2.flush(sampleResponse1);

    flushMicrotasks();
  }));

  it('should use the rejection handler if backend request failed', fakeAsync(() => {
    let successHandler = jasmine.createSpy('success');
    let failHandler = jasmine.createSpy('fail');

    conceptCardBackendApiService
      .loadConceptCardsAsync(['1'])
      .then(successHandler, failHandler);
    var req = httpTestingController.expectOne(
      '/concept_card_handler/' + encodeURIComponent('["1"]')
    );
    expect(req.request.method).toEqual('GET');
    req.flush(
      {
        error: 'Error loading skill 1.',
      },
      {
        status: 500,
        statusText: 'Error loading skill 1.',
      }
    );

    flushMicrotasks();

    expect(successHandler).not.toHaveBeenCalled();
    expect(failHandler).toHaveBeenCalledWith('Error loading skill 1.');
  }));

  it('should not fetch the same concept card', fakeAsync(() => {
    conceptCardBackendApiService
      .loadConceptCardsAsync(['1'])
      .then(conceptCards => {
        conceptCardBackendApiService
          .loadConceptCardsAsync(['1'])
          .then(conceptCards2 => {
            expect(conceptCards).toEqual(conceptCards2);
            expect(conceptCards2).toEqual(conceptCardSampleResponse1);
          });
      });

    var req = httpTestingController.expectOne(
      '/concept_card_handler/' + encodeURIComponent('["1"]')
    );
    expect(req.request.method).toEqual('GET');
    req.flush(sampleResponse1);

    flushMicrotasks();
  }));
});
