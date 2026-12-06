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
 * @fileoverview Unit tests for the terms page root component.
 */

import {NO_ERRORS_SCHEMA} from '@angular/core';
import {
  ComponentFixture,
  DeferBlockBehavior,
  TestBed,
} from '@angular/core/testing';
import {EventEmitter} from '@angular/core';
import {LangChangeEvent, TranslateService} from '@ngx-translate/core';
import {PageHeadService} from 'services/page-head.service';

import {
  TERMS_PAGE_META,
  TERMS_PAGE_TITLE,
  TermsPageRootComponent,
} from './terms-page-root.component';

class MockTranslateService {
  onLangChange: EventEmitter<LangChangeEvent> =
    new EventEmitter<LangChangeEvent>();

  instant(key: string): string {
    return key;
  }
}

describe('Terms Page Root', () => {
  let fixture: ComponentFixture<TermsPageRootComponent>;
  let component: TermsPageRootComponent;
  let pageHeadService: PageHeadService;
  let translateService: TranslateService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [TermsPageRootComponent],
      deferBlockBehavior: DeferBlockBehavior.Manual,
      providers: [
        PageHeadService,
        {
          provide: TranslateService,
          useClass: MockTranslateService,
        },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(TermsPageRootComponent);
    component = fixture.componentInstance;
    pageHeadService = TestBed.inject(PageHeadService);
    translateService = TestBed.inject(TranslateService);
  });

  it('should successfully instantiate the component', () => {
    expect(component).toBeDefined();
  });

  it('should defer the interactive shell', async () => {
    fixture.detectChanges();

    expect((await fixture.getDeferBlocks()).length).toBe(1);
    expect(
      fixture.nativeElement.querySelector('oppia-terms-page-shell')
    ).toBeNull();
  });

  it('should set the translated title and meta tags', () => {
    spyOn(pageHeadService, 'updateTitleAndMetaTags');
    spyOn(translateService, 'instant').and.returnValue('Terms of Use | Oppia');

    component.ngOnInit();

    expect(translateService.instant).toHaveBeenCalledWith(TERMS_PAGE_TITLE);
    expect(pageHeadService.updateTitleAndMetaTags).toHaveBeenCalledWith(
      'Terms of Use | Oppia',
      TERMS_PAGE_META
    );
  });

  it('should refresh the metadata when the language changes', () => {
    spyOn(pageHeadService, 'updateTitleAndMetaTags');
    const instantSpy = spyOn(translateService, 'instant').and.returnValue(
      'Terms of Use | Oppia'
    );

    component.ngOnInit();

    instantSpy.and.returnValue('Conditions d’utilisation | Oppia');
    translateService.onLangChange.emit({
      lang: 'fr',
      translations: {},
    });

    expect(pageHeadService.updateTitleAndMetaTags).toHaveBeenCalledWith(
      'Conditions d’utilisation | Oppia',
      TERMS_PAGE_META
    );
  });

  it('should stop listening for language changes on destroy', () => {
    spyOn(pageHeadService, 'updateTitleAndMetaTags');

    component.ngOnInit();
    component.ngOnDestroy();
    translateService.onLangChange.emit({
      lang: 'fr',
      translations: {},
    });

    expect(pageHeadService.updateTitleAndMetaTags).toHaveBeenCalledTimes(1);
  });
});
