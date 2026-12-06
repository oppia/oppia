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
 * @fileoverview Unit tests for the OppiaAngularRootComponent.
 */

import {ComponentFixture, TestBed, waitForAsync} from '@angular/core/testing';
import {Direction} from '@angular/cdk/bidi';
import {provideHttpClientTesting} from '@angular/common/http/testing';
import {AngularFireAuth} from '@angular/fire/compat/auth';
import {CookieModule} from 'ngx-cookie';
import {
  OppiaAngularRootComponent,
  registerCustomElements,
} from './oppia-angular-root.component';
import {I18nLanguageCodeService} from 'services/i18n-language-code.service';
import {Injector, NO_ERRORS_SCHEMA} from '@angular/core';
import {PageContextService} from 'services/page-context.service';
import {RichTextComponentsModule} from '../../../extensions/rich_text_components/rich-text-components.module';
import {CkEditorInitializerService} from './ck-editor-helpers/ck-editor-4-widgets.initializer';
import {MetaTagCustomizationService} from 'services/contextual/meta-tag-customization.service';
import {DocumentAttributeCustomizationService} from 'services/contextual/document-attribute-customization.service';
import {WindowRef} from 'services/contextual/window-ref.service';
import {I18nService} from 'i18n/i18n.service';
import {MockI18nService} from 'tests/unit-test-utils';
import {
  provideHttpClient,
  withInterceptorsFromDi,
  withXhr,
} from '@angular/common/http';

let component: OppiaAngularRootComponent;
let fixture: ComponentFixture<OppiaAngularRootComponent>;

class MockWindowRef {
  nativeWindow = {
    location: {
      reload: () => {},
      toString: () => {
        return 'http://localhost:8181/?lang=es';
      },
    },
    history: {
      pushState(data: unknown, title: string, url?: string | null) {},
    },
  };
}

class WordCount extends HTMLParagraphElement {
  constructor() {
    super();
  }
}

describe('OppiaAngularRootComponent', function () {
  let i18nService: I18nService;
  let emitSpy: jasmine.Spy;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [OppiaAngularRootComponent],
      schemas: [NO_ERRORS_SCHEMA],
      imports: [RichTextComponentsModule, CookieModule.forRoot()],
      providers: [
        {
          provide: AngularFireAuth,
          useValue: null,
        },
        {
          provide: WindowRef,
          useClass: MockWindowRef,
        },
        MetaTagCustomizationService,
        {
          provide: DocumentAttributeCustomizationService,
          useValue: {
            addAttribute: (attr: string, code: string) => {},
          },
        },
        {
          provide: I18nService,
          useClass: MockI18nService,
        },
        provideHttpClient(withXhr(), withInterceptorsFromDi()),
        provideHttpClientTesting(),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(OppiaAngularRootComponent);
    component = fixture.componentInstance;
    let metaTagCustomizationService = TestBed.inject(
      MetaTagCustomizationService
    );
    emitSpy = spyOn(component.initialized, 'emit');
    spyOn(metaTagCustomizationService, 'addOrReplaceMetaTags').and.returnValue(
      undefined
    );
    i18nService = TestBed.inject(I18nService);
  }));

  it('should only intialize rteElements once', () => {
    expect(OppiaAngularRootComponent.rteElementsAreInitialized).toBe(true);
    const componentInstance = TestBed.createComponent(
      OppiaAngularRootComponent
    ).componentInstance;
    expect(componentInstance).toBeDefined();
    spyOn(customElements, 'get').and.callFake(() => WordCount);
    registerCustomElements(TestBed.inject(Injector));
  });

  it('should emit once ngAfterViewInit is called', () => {
    spyOn(CkEditorInitializerService, 'ckEditorInitializer').and.callFake(() =>
      Promise.resolve()
    );
    component.ngOnInit();
    component.ngAfterViewInit();
    TestBed.inject(I18nLanguageCodeService).setI18nLanguageCode('en');

    expect(emitSpy).toHaveBeenCalled();
  });

  it('should initialize CKEditor when an RTE is present', () => {
    const ckEditorInitializerSpy = spyOn(
      CkEditorInitializerService,
      'ckEditorInitializer'
    ).and.callFake(() => Promise.resolve());
    spyOn(document, 'querySelector').and.returnValue(
      document.createElement('div')
    );

    component.ngAfterViewInit();

    expect(ckEditorInitializerSpy).toHaveBeenCalled();
  });

  it('should detect change in direction', () => {
    const newDirection: Direction = 'rtl';

    component.ngOnInit();
    i18nService.directionChangeEventEmitter.emit(newDirection);
    // Calling detectChanges() here would trigger a second ngOnInit, which
    // re-seeds the direction from the (unchanged) language code and masks the
    // direction-change subscription under test.
    expect(component.direction).toEqual(newDirection);
  });

  it('should set OppiaAngularRootComponent.pageContextService if not set', () => {
    OppiaAngularRootComponent.pageContextService =
      undefined as unknown as PageContextService;
    expect(OppiaAngularRootComponent.pageContextService).toBeUndefined();

    component.ngAfterViewInit();

    expect(OppiaAngularRootComponent.pageContextService).toBe(
      // Disabled dot-notation as pageContextService is a private property
      // and hence cannot be accessed without this syntax.
      // eslint-disable-next-line dot-notation
      component['pageContextService'] // Accessing the private property directly for testing.
    );

    const previousContextService = OppiaAngularRootComponent.pageContextService;

    component.ngAfterViewInit();
    expect(OppiaAngularRootComponent.pageContextService).toBe(
      previousContextService
    );
  });
});
