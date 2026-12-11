// Copyright 2020 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Unit tests for QuestionPlayerConceptCardModalComponent.
 */

import {NO_ERRORS_SCHEMA} from '@angular/core';
import {
  ComponentFixture,
  waitForAsync,
  TestBed,
  fakeAsync,
  tick,
} from '@angular/core/testing';
import {NgbActiveModal} from '@ng-bootstrap/ng-bootstrap';
import {UrlService} from 'services/contextual/url.service';
import {WindowRef} from 'services/contextual/window-ref.service';
import {I18nLanguageCodeService} from 'services/i18n-language-code.service';
import {QuestionPlayerConceptCardModalComponent} from './question-player-concept-card-modal.component';

class MockActiveModal {
  close(): void {
    return;
  }

  dismiss(): void {
    return;
  }
}

class MockUrlService {
  getPathname() {
    return 'pathname';
  }

  getUrlParams() {
    return 'getUrlParams';
  }
}

describe('Question Player Concept Card Modal component', () => {
  let component: QuestionPlayerConceptCardModalComponent;
  let fixture: ComponentFixture<QuestionPlayerConceptCardModalComponent>;
  let urlService: UrlService;
  let i18nLanguageCodeService: I18nLanguageCodeService;

  let mockWindow = {
    nativeWindow: {
      location: {
        replace: jasmine.createSpy('replace'),
      },
    },
  };

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [QuestionPlayerConceptCardModalComponent],
      providers: [
        UrlService,
        {
          provide: UrlService,
          useClass: MockUrlService,
        },
        {
          provide: NgbActiveModal,
          useClass: MockActiveModal,
        },
        {
          provide: WindowRef,
          useValue: mockWindow,
        },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(QuestionPlayerConceptCardModalComponent);
    component = fixture.componentInstance;

    urlService = TestBed.inject(UrlService);
    i18nLanguageCodeService = TestBed.inject(I18nLanguageCodeService);

    fixture.detectChanges();
  });

  it('should initialize component properties after controller is initialized', () => {
    component.skills = ['name1', 'name2'];
    component.ngOnInit();

    expect(component.index).toBe(0);
    expect(component.modalHeader).toEqual('name1');
  });

  it(
    'should go to next concept card, and identify when it is the last' +
      ' concept card.',
    fakeAsync(() => {
      component.index = 1;
      component.skills = ['name1', 'name2'];

      component.goToNextConceptCard();
      tick();

      expect(component.index).toEqual(2);
      expect(component.isLastConceptCard()).toBe(false);
    })
  );

  it('should show the translated skill description in the header', () => {
    component.skills = ['name1', 'name2'];
    component.ngOnInit();

    component.onSkillDescriptionLoaded('nombre1');

    expect(component.modalHeader).toEqual('nombre1');
  });

  it('should keep the original header when no description is loaded', () => {
    component.skills = ['name1', 'name2'];
    component.ngOnInit();

    component.onSkillDescriptionLoaded('');

    expect(component.modalHeader).toEqual('name1');
  });

  it('should refresh page when retrying a practice test', () => {
    spyOn(urlService, 'getUrlParams').and.returnValue({
      selected_subtopic_ids: 'selected_subtopic_ids',
    });
    spyOn(urlService, 'getPathname').and.returnValue('pathName');

    component.retryTest();

    expect(urlService.getPathname).toHaveBeenCalled();
    expect(urlService.getUrlParams).toHaveBeenCalled();
  });

  it('should render the modal in RTL if the selected language is RTL', () => {
    spyOn(i18nLanguageCodeService, 'isCurrentLanguageRTL').and.returnValue(
      true
    );

    fixture.detectChanges();

    expect(component.isLanguageRTL()).toBe(true);
    const wrapper: HTMLElement = fixture.nativeElement.querySelector('[dir]');
    expect(wrapper.getAttribute('dir')).toBe('rtl');
  });

  it('should render the modal in LTR if the selected language is not RTL', () => {
    spyOn(i18nLanguageCodeService, 'isCurrentLanguageRTL').and.returnValue(
      false
    );

    fixture.detectChanges();

    expect(component.isLanguageRTL()).toBe(false);
    const wrapper: HTMLElement = fixture.nativeElement.querySelector('[dir]');
    expect(wrapper.getAttribute('dir')).toBe('ltr');
  });
});
