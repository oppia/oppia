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
 * @fileoverview Directive for the concept card rich-text component.
 */

import {
  waitForAsync,
  ComponentFixture,
  fakeAsync,
  flush,
  TestBed,
  tick,
} from '@angular/core/testing';
import {CkEditorCopyContentService} from 'components/ck-editor-helpers/ck-editor-copy-content.service';
import {HtmlEscaperService} from 'services/html-escaper.service';
import {NoninteractiveSkillreview} from './oppia-noninteractive-skillreview.component';
import {NgbModal, NgbModalRef} from '@ng-bootstrap/ng-bootstrap';
import {PageContextService} from 'services/page-context.service';
import {UrlService} from 'services/contextual/url.service';
import {SimpleChanges} from '@angular/core';

describe('NoninteractiveSkillreview', () => {
  let component: NoninteractiveSkillreview;
  let fixture: ComponentFixture<NoninteractiveSkillreview>;
  let ckEditorCopyContentService: CkEditorCopyContentService;
  let ngbModal: NgbModal;
  let pageContextService: PageContextService;
  let urlService: UrlService;

  class mockHtmlEscaperService {
    escapedJsonToObj(answer: string): string {
      return answer;
    }
  }

  class MockNgbModalRef {
    componentInstance = {
      skillId: null,
      explorationId: null,
    };
  }

  // Returns a click event on a concept card link that is not inside a
  // CKEditor instance. The properties are spied on because the browser only
  // sets them for dispatched events and rendered elements.
  const createConceptCardLinkClickEvent = (): MouseEvent => {
    const linkElement = document.createElement('a');
    spyOnProperty(linkElement, 'offsetParent').and.returnValue(
      document.createElement('div')
    );
    const event = new MouseEvent('click');
    spyOnProperty(event, 'currentTarget').and.returnValue(linkElement);
    return event;
  };

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [NoninteractiveSkillreview],
      providers: [
        {
          provide: HtmlEscaperService,
          useClass: mockHtmlEscaperService,
        },
      ],
    }).compileComponents();
  }));

  beforeEach(() => {
    pageContextService = TestBed.inject(PageContextService);
    urlService = TestBed.inject(UrlService);
    ngbModal = TestBed.inject(NgbModal);
    ckEditorCopyContentService = TestBed.inject(CkEditorCopyContentService);
    fixture = TestBed.createComponent(NoninteractiveSkillreview);
    component = fixture.componentInstance;

    component.skillIdWithValue = 'skillId';
    component.textWithValue = 'concept card';
    // The custom entity context is static, so it is cleared here to stop
    // values set in other tests from leaking into this one.
    pageContextService.removeCustomEntityContext();
  });

  it(
    'should initialise component when user inserts a concept card in the' +
      ' rich text editor',
    () => {
      component.ngOnInit();

      expect(component.skillId).toBe('skillId');
      expect(component.linkText).toBe('concept card');
    }
  );

  it("should not initialise when 'skillIdWithValue' is empty", () => {
    component.skillIdWithValue = '';

    component.ngOnInit();

    expect(component.skillId).toBeUndefined();
    expect(component.linkText).toBeUndefined();
  });

  it("should not initialise when 'textWithValue' is empty", () => {
    component.textWithValue = '';

    component.ngOnInit();

    expect(component.skillId).toBeUndefined();
    expect(component.linkText).toBeUndefined();
  });

  it('should open concept card when user clicks the link', fakeAsync(() => {
    pageContextService.setCustomEntityContext('exploration', 'expId');
    let e = {
      currentTarget: {
        offsetParent: {
          dataset: {
            ckeWidgetId: false,
          },
        },
      },
    } as unknown as MouseEvent;

    ckEditorCopyContentService.copyModeActive = false;
    const modalSpy = spyOn(ngbModal, 'open').and.callFake((dlg, opt) => {
      return {
        componentInstance: MockNgbModalRef,
        result: Promise.resolve(),
      } as NgbModalRef;
    });

    component.openConceptCard(e);
    tick();

    expect(modalSpy).toHaveBeenCalled();
    expect(pageContextService.getEntityType()).toBe('exploration');
    expect(pageContextService.getEntityId()).toBe('expId');
  }));

  it(
    'should use the entity from the URL after closing the concept card if' +
      ' there was no custom entity context before opening it',
    fakeAsync(() => {
      spyOn(urlService, 'getPathname').and.returnValue('/skill_editor/skillId');
      const getHashSpy = spyOn(urlService, 'getHash').and.returnValue(
        '#/questions#questionA'
      );
      const e = createConceptCardLinkClickEvent();

      ckEditorCopyContentService.copyModeActive = false;
      spyOn(ngbModal, 'open').and.callFake((dlg, opt) => {
        return {
          componentInstance: MockNgbModalRef,
          result: Promise.reject('cancel'),
        } as NgbModalRef;
      });

      component.openConceptCard(e);
      tick();
      getHashSpy.and.returnValue('#/questions#questionB');

      expect(pageContextService.getEntityId()).toBe('questionB');
    })
  );

  it(
    'should restore the previous custom entity context after closing the' +
      ' concept card',
    fakeAsync(() => {
      pageContextService.setCustomEntityContext('exploration', 'expId');
      const e = createConceptCardLinkClickEvent();

      ckEditorCopyContentService.copyModeActive = false;
      spyOn(ngbModal, 'open').and.callFake((dlg, opt) => {
        return {
          componentInstance: MockNgbModalRef,
          result: Promise.reject('cancel'),
        } as NgbModalRef;
      });

      component.openConceptCard(e);
      tick();

      expect(pageContextService.getEntityType()).toBe('exploration');
      expect(pageContextService.getEntityId()).toBe('expId');
    })
  );

  it(
    'should keep the newer custom entity context if it was changed while the' +
      ' concept card was open',
    fakeAsync(() => {
      pageContextService.setCustomEntityContext('question', 'questionId');
      let closeConceptCard!: () => void;
      ckEditorCopyContentService.copyModeActive = false;
      spyOn(ngbModal, 'open').and.returnValue({
        componentInstance: MockNgbModalRef,
        result: new Promise<void>(resolve => {
          closeConceptCard = resolve;
        }),
      } as NgbModalRef);
      component.ngOnInit();

      component.openConceptCard(createConceptCardLinkClickEvent());
      pageContextService.setCustomEntityContext('subtopic', 'subtopicId');
      closeConceptCard();
      tick();

      expect(pageContextService.getEntityType()).toBe('subtopic');
      expect(pageContextService.getEntityId()).toBe('subtopicId');
    })
  );

  it(
    'should restore the previous custom entity context after closing a' +
      ' concept card that another concept card was opened from',
    fakeAsync(() => {
      pageContextService.setCustomEntityContext('question', 'questionId');
      const closeConceptCardFns: (() => void)[] = [];
      ckEditorCopyContentService.copyModeActive = false;
      spyOn(ngbModal, 'open').and.callFake((dlg, opt) => {
        return {
          componentInstance: MockNgbModalRef,
          result: new Promise<void>(resolve => {
            closeConceptCardFns.push(resolve);
          }),
        } as NgbModalRef;
      });

      component.skillId = 'outerSkillId';
      component.openConceptCard(createConceptCardLinkClickEvent());
      component.skillId = 'innerSkillId';
      component.openConceptCard(createConceptCardLinkClickEvent());
      expect(pageContextService.getEntityId()).toBe('innerSkillId');

      closeConceptCardFns[1]();
      tick();
      expect(pageContextService.getEntityId()).toBe('outerSkillId');

      closeConceptCardFns[0]();
      tick();
      expect(pageContextService.getEntityType()).toBe('question');
      expect(pageContextService.getEntityId()).toBe('questionId');
    })
  );

  it('should not throw error when modal is dismissed with numeric value 0', fakeAsync(() => {
    spyOn(pageContextService, 'removeCustomEntityContext');

    let e = {
      currentTarget: {
        offsetParent: {
          dataset: {
            ckeWidgetId: false,
          },
        },
      },
    } as unknown as MouseEvent;

    ckEditorCopyContentService.copyModeActive = false;
    spyOn(ngbModal, 'open').and.callFake((dlg, opt) => {
      return {
        componentInstance: MockNgbModalRef,
        result: Promise.reject(0),
      } as NgbModalRef;
    });

    expect(() => {
      component.openConceptCard(e);
      flush();
    }).not.toThrowError();

    expect(pageContextService.removeCustomEntityContext).toHaveBeenCalled();
  }));

  it('should not throw error when modal is dismissed with numeric value 1', fakeAsync(() => {
    spyOn(pageContextService, 'removeCustomEntityContext');

    let e = {
      currentTarget: {
        offsetParent: {
          dataset: {
            ckeWidgetId: false,
          },
        },
      },
    } as unknown as MouseEvent;

    ckEditorCopyContentService.copyModeActive = false;
    spyOn(ngbModal, 'open').and.callFake((dlg, opt) => {
      return {
        componentInstance: MockNgbModalRef,
        result: Promise.reject(1),
      } as NgbModalRef;
    });

    expect(() => {
      component.openConceptCard(e);
      flush();
    }).not.toThrowError();

    expect(pageContextService.removeCustomEntityContext).toHaveBeenCalled();
  }));

  it('should not throw error when modal is dismissed with undefined', fakeAsync(() => {
    spyOn(pageContextService, 'removeCustomEntityContext');

    let e = {
      currentTarget: {
        offsetParent: {
          dataset: {
            ckeWidgetId: false,
          },
        },
      },
    } as unknown as MouseEvent;

    ckEditorCopyContentService.copyModeActive = false;
    spyOn(ngbModal, 'open').and.callFake((dlg, opt) => {
      return {
        componentInstance: MockNgbModalRef,
        result: Promise.reject(undefined),
      } as NgbModalRef;
    });

    expect(() => {
      component.openConceptCard(e);
      flush();
    }).not.toThrowError();

    expect(pageContextService.removeCustomEntityContext).toHaveBeenCalled();
  }));

  it(
    'should throw error when modal is closed in a method other than' +
      "'cancel', 'escape key press' or 'backdrop click'",
    fakeAsync(() => {
      let e = {
        currentTarget: {
          offsetParent: {
            dataset: {
              ckeWidgetId: false,
            },
          },
        },
      } as unknown as MouseEvent;

      ckEditorCopyContentService.copyModeActive = false;
      spyOn(ngbModal, 'open').and.callFake((dlg, opt) => {
        return {
          componentInstance: MockNgbModalRef,
          result: Promise.reject('close'),
        } as NgbModalRef;
      });

      let error;
      try {
        component.openConceptCard(e);
        flush();
        // We use unknown type because we are unsure of the type of error
        // that was thrown. Since the catch block cannot identify the
        // specific type of error, we are unable to further optimise the
        // code by introducing more types of errors.
      } catch (e: unknown) {
        error = e as Error;
        expect(error.message.indexOf('Error: close') !== -1).toBeTrue();
      }
      expect(error).not.toBeUndefined();
    })
  );

  it('should not open modal when ck Editor copy mode is active', fakeAsync(() => {
    // This throws "Type object is not assignable to type
    // 'MouseEvent'." We need to suppress this error
    // because of the need to test validations. This
    // throws an error only in the test environment.
    // @ts-ignore
    let e = {
      currentTarget: {
        offsetParent: {
          dataset: {
            ckeWidgetId: false,
          },
        },
      },
    } as MouseEvent;
    const modalSpy = spyOn(ngbModal, 'open');
    ckEditorCopyContentService.copyModeActive = true;

    component.openConceptCard(e);
    tick();

    expect(modalSpy).not.toHaveBeenCalled();
  }));

  it('should update view when user edits the concept card link', () => {
    let changes: SimpleChanges = {
      skillIdWithValue: {
        currentValue: 'new skillId',
        previousValue: 'skillId',
        firstChange: false,
        isFirstChange: () => false,
      },
    };
    component.skillIdWithValue = 'new skillId';

    component.ngOnChanges(changes);

    expect(component.skillId).toBe('new skillId');
  });

  it('should update view when user edits the concept card text', () => {
    let changes: SimpleChanges = {
      textWithValue: {
        currentValue: 'new text',
        previousValue: 'text',
        firstChange: false,
        isFirstChange: () => false,
      },
    };
    component.textWithValue = 'new text';

    component.ngOnChanges(changes);

    expect(component.linkText).toBe('new text');
  });
});
