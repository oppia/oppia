// Copyright 2026 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Unit tests for the rule type selector component.
 */

import {NO_ERRORS_SCHEMA} from '@angular/core';
import {ComponentFixture, TestBed, waitForAsync} from '@angular/core/testing';
import {By} from '@angular/platform-browser';
import {StateInteractionIdService} from 'components/state-editor/state-editor-properties-services/state-interaction-id.service';
import {ReplaceInputsWithEllipsesPipe} from 'filters/string-utility-filters/replace-inputs-with-ellipses.pipe';
import {RuleTypeSelector} from './rule-type-selector.directive';

class MockReplaceInputsWithEllipsesPipe {
  transform(input: string): string {
    return input;
  }
}

describe('Rule Type Selector Component', () => {
  let fixture: ComponentFixture<RuleTypeSelector>;
  let component: RuleTypeSelector;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [RuleTypeSelector],
      providers: [
        StateInteractionIdService,
        {
          provide: ReplaceInputsWithEllipsesPipe,
          useClass: MockReplaceInputsWithEllipsesPipe,
        },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(RuleTypeSelector);
    component = fixture.componentInstance;
    TestBed.inject(StateInteractionIdService).savedMemento =
      'ItemSelectionInput';
  });

  // A rule selected via the keyboard does not fire a click event on the
  // option, so the change must be propagated from the mat-select's
  // selectionChange event, which fires for both mouse and keyboard
  // selections.
  it('should emit the new rule type when the mat-select selection changes', () => {
    fixture.detectChanges();
    spyOn(component.onSelectionChange, 'emit');

    component.localValue = 'ContainsAtLeastOneOf';
    fixture.debugElement
      .query(By.css('mat-select'))
      .triggerEventHandler('selectionChange', {value: 'ContainsAtLeastOneOf'});

    expect(component.onSelectionChange.emit).toHaveBeenCalledWith(
      'ContainsAtLeastOneOf'
    );
  });
});
