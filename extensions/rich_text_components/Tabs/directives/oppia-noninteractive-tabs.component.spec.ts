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
 * @fileoverview Unit test for the Tabs rich-text component.
 */

import {SimpleChanges} from '@angular/core';
import {NO_ERRORS_SCHEMA} from '@angular/core';
import {waitForAsync, ComponentFixture, TestBed} from '@angular/core/testing';
import {HtmlEscaperService} from 'services/html-escaper.service';
import {NoninteractiveTabs} from './oppia-noninteractive-tabs.component';
import {NgbNavConfig, NgbNavModule} from '@ng-bootstrap/ng-bootstrap';
import {By} from '@angular/platform-browser';

describe('NoninteractiveTabs', () => {
  let component: NoninteractiveTabs;
  let fixture: ComponentFixture<NoninteractiveTabs>;

  let mockHtmlEscaperService = {
    escapedJsonToObj: function (answer: string) {
      return JSON.parse(answer);
    },
  };

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [NgbNavModule],
      declarations: [NoninteractiveTabs],
      providers: [
        {
          provide: HtmlEscaperService,
          useValue: mockHtmlEscaperService,
        },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  }));

  beforeEach(() => {
    TestBed.inject(NgbNavConfig).animation = false;
    fixture = TestBed.createComponent(NoninteractiveTabs);
    component = fixture.componentInstance;

    component.tabContentsWithValue =
      '[' +
      '{' +
      '"title": "Hint introduction",' +
      '"content": "This set of tabs shows some hints."' +
      '},' +
      '{' +
      '"title": "Hint 1",' +
      '"content": "This is a first hint."' +
      '}' +
      ']';
  });

  it(
    'should should initialise component when user creates tabs in the' +
      ' rich text editor',
    () => {
      component.ngOnInit();

      expect(component.tabContents).toEqual([
        {
          title: 'Hint introduction',
          content: 'This set of tabs shows some hints.',
        },
        {
          title: 'Hint 1',
          content: 'This is a first hint.',
        },
      ]);
    }
  );

  it("should not update value when 'tabContentsWithValue' is not defined", () => {
    component.tabContentsWithValue = '';

    component.ngOnInit();

    expect(component.tabContents).toEqual([]);
  });

  it('should update values when user changes values', () => {
    let changes: SimpleChanges = {
      tabContentsWithValue: {
        currentValue: {
          title: 'New Hint introduction',
          content: 'This set of tabs shows some hints.',
        },
        previousValue: {
          title: 'Hint introduction',
          content: 'This set of tabs shows some hints.',
        },
        firstChange: false,
        isFirstChange: () => false,
      },
    };

    component.tabContentsWithValue =
      '[{' +
      '"title": "New Hint introduction",' +
      '"content": "This set of tabs shows some hints."' +
      '}]';

    component.ngOnChanges(changes);

    expect(component.tabContents).toEqual([
      {
        title: 'New Hint introduction',
        content: 'This set of tabs shows some hints.',
      },
    ]);
  });

  it('should allow selecting and reading each of the four hint panels', () => {
    component.tabContentsWithValue = JSON.stringify([
      {title: 'Hints', content: 'Introduction'},
      {title: 'Hint 1', content: 'First hint'},
      {title: 'Hint 2', content: 'Second hint'},
      {title: 'Hint 3', content: 'Third hint'},
    ]);
    fixture.detectChanges();

    const tabs = fixture.debugElement.queryAll(By.css('a[role="tab"]'));
    expect(tabs.length).toBe(4);

    ['Introduction', 'First hint', 'Second hint', 'Third hint'].forEach(
      (hint, index) => {
        tabs[index].nativeElement.click();
        fixture.detectChanges();

        tabs.forEach((tab, tabIndex) => {
          const selected = tabIndex === index;
          expect(tab.nativeElement.getAttribute('aria-selected')).toBe(
            String(selected)
          );
          expect(tab.nativeElement.tabIndex).toBe(selected ? 0 : -1);
        });
        const panels = fixture.debugElement.queryAll(
          By.css('[role="tabpanel"] [tabindex="0"]')
        );
        expect(panels.length).toBe(1);
        expect(
          panels[0].query(By.css('oppia-rte-output-display')).properties
            .rteString
        ).toBe(hint);
        panels[0].nativeElement.focus();
        expect(document.activeElement).toBe(panels[0].nativeElement);
      }
    );
  });

  it('should select the next hint with the right arrow and Space', () => {
    fixture.detectChanges();
    const tabs = fixture.debugElement.queryAll(By.css('a[role="tab"]'));
    tabs[0].nativeElement.focus();

    const rightArrow = new KeyboardEvent('keydown', {
      key: 'ArrowRight',
      bubbles: true,
      cancelable: true,
    });
    // Ng-bootstrap 10 checks the legacy which property.
    Object.defineProperty(rightArrow, 'which', {value: 39});
    tabs[0].nativeElement.dispatchEvent(rightArrow);
    fixture.detectChanges();

    expect(document.activeElement).toBe(tabs[1].nativeElement);
    expect(tabs[1].nativeElement.getAttribute('aria-selected')).toBe('true');

    const space = new KeyboardEvent('keydown', {
      key: ' ',
      bubbles: true,
      cancelable: true,
    });
    tabs[0].nativeElement.focus();
    tabs[0].nativeElement.dispatchEvent(space);
    fixture.detectChanges();

    expect(space.defaultPrevented).toBeTrue();
    expect(tabs[0].nativeElement.getAttribute('aria-selected')).toBe('true');
  });

  it('should not update tab contents or tabindex when inputs or views are missing', () => {
    component.ngOnChanges({});
    expect(component.tabContents).toEqual([]);

    component.nav = undefined;
    component.tabLinks = undefined;
    expect(() => component.ngAfterViewChecked()).not.toThrowError();
  });
});
