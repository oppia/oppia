// Copyright 2022 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Unit tests for interaction display component.
 */

import {
  Component,
  ComponentFactoryResolver,
  ComponentRef,
  ElementRef,
  SimpleChange,
  ViewContainerRef,
} from '@angular/core';
import {ComponentFixture, TestBed, waitForAsync} from '@angular/core/testing';
import {InteractionDisplayComponent} from './interaction-display.component';

interface MockInteractionComponent {
  placeholderWithValue: string;
  lastAnswer?: string;
}

@Component({
  selector: 'oppia-test-interaction-display-parent',
  template: `
    <oppia-interaction-display
      [htmlData]="htmlData"
      [interactionMayTakeFocus]="interactionMayTakeFocus"
    >
    </oppia-interaction-display>
  `,
})
class MockParentComponent {
  htmlData: string = '';
  interactionMayTakeFocus: boolean = true;
}

describe('Interaction display', () => {
  let fixture: ComponentFixture<InteractionDisplayComponent>;
  let componentInstance: InteractionDisplayComponent;
  let componentFactoryResolver: ComponentFactoryResolver;

  const htmlDataWithFocusLabel =
    '<oppia-interactive-numeric-input ' +
    'require-nonnegative-input-with-value="false" ' +
    'label-for-focus-target="label"></oppia-interactive-numeric-input>';

  const getInteractionElement = (): HTMLElement =>
    fixture.nativeElement.querySelector(
      '[require-nonnegative-input-with-value]'
    );

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [InteractionDisplayComponent, MockParentComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(InteractionDisplayComponent);
    componentInstance = fixture.componentInstance;
    componentFactoryResolver = TestBed.inject(ComponentFactoryResolver);
  }));

  it('should create', () => {
    expect(componentInstance).toBeDefined();
  });

  it('should build interaction using htmlData', () => {
    componentInstance.htmlData =
      '<oppia-interactive-text-input rows-with-value="1" ' +
      'placeholder-with-value="{&amp;quot;unicode_str&amp;quot;:&amp;quot;}"' +
      '[last-answer]="null"></oppia-interactive-text-input>';

    let setAttributeSpy = jasmine.createSpy('setAttribute');
    let mockComponentRef = {
      instance: {
        placeholderWithValue: '',
      },
      location: new ElementRef({
        setAttribute: setAttributeSpy,
      }),
      changeDetectorRef: jasmine.createSpyObj('ChangeDetectorRef', [
        'detectChanges',
      ]),
    } as jasmine.SpyObj<ComponentRef<MockInteractionComponent>>;

    componentInstance.viewContainerRef = jasmine.createSpyObj<ViewContainerRef>(
      'ViewContainerRef',
      ['createComponent', 'clear']
    );
    spyOn(componentFactoryResolver, 'resolveComponentFactory');

    // The type of the component is not known because it is
    // dynamically created based on the interaction type.
    (
      componentInstance.viewContainerRef.createComponent as jasmine.Spy
    ).and.returnValue(mockComponentRef);

    componentInstance.buildInteraction();

    expect(setAttributeSpy).toHaveBeenCalled();
    expect(
      mockComponentRef.instance.placeholderWithValue.length
    ).toBeGreaterThan(0);
  });

  it('should build interaction using htmlData and parentScope', () => {
    let lastAnswer = 'last-answer';
    componentInstance.htmlData =
      '<oppia-interactive-text-input rows-with-value="1" ' +
      'placeholder-with-value="{&amp;quot;unicode_str&amp;quot;:&amp;quot;}"' +
      '[last-answer]="lastAnswer"></oppia-interactive-text-input>';

    let setAttributeSpy = jasmine.createSpy('setAttribute');
    let mockComponentRef = {
      instance: {
        placeholderWithValue: '',
        lastAnswer: '',
      },
      location: new ElementRef({
        setAttribute: setAttributeSpy,
      }),
      changeDetectorRef: jasmine.createSpyObj('ChangeDetectorRef', [
        'detectChanges',
      ]),
    } as jasmine.SpyObj<ComponentRef<MockInteractionComponent>>;

    componentInstance.viewContainerRef = jasmine.createSpyObj<ViewContainerRef>(
      'ViewContainerRef',
      ['createComponent', 'clear']
    );
    componentInstance.parentScope = {
      lastAnswer,
    };

    spyOn(componentFactoryResolver, 'resolveComponentFactory');

    // The type of the component is not known because it is
    // dynamically created based on the interaction type.
    (
      componentInstance.viewContainerRef.createComponent as jasmine.Spy
    ).and.returnValue(mockComponentRef);

    componentInstance.buildInteraction();

    expect(setAttributeSpy).toHaveBeenCalled();
    expect(
      mockComponentRef.instance.placeholderWithValue.length
    ).toBeGreaterThan(0);
    expect(mockComponentRef.instance.lastAnswer).toEqual(lastAnswer);
  });

  it('should pass on the focus label if the interaction may take focus', () => {
    componentInstance.htmlData = htmlDataWithFocusLabel;
    componentInstance.interactionMayTakeFocus = true;

    fixture.detectChanges();

    expect(
      getInteractionElement().hasAttribute('label-for-focus-target')
    ).toBeTrue();
  });

  it('should not pass on the focus label if the interaction may not take focus', () => {
    componentInstance.htmlData = htmlDataWithFocusLabel;
    componentInstance.interactionMayTakeFocus = false;

    fixture.detectChanges();

    expect(
      getInteractionElement().hasAttribute('label-for-focus-target')
    ).toBeFalse();
  });

  it('should keep the interaction if only its permission to take focus changes', () => {
    const parentFixture = TestBed.createComponent(MockParentComponent);
    const getInteraction = (): HTMLElement =>
      parentFixture.nativeElement.querySelector(
        '[require-nonnegative-input-with-value]'
      );
    parentFixture.componentInstance.htmlData = htmlDataWithFocusLabel;
    parentFixture.detectChanges();
    const interaction = getInteraction();
    expect(interaction).not.toBeNull();

    parentFixture.componentInstance.interactionMayTakeFocus = false;
    parentFixture.detectChanges();

    expect(getInteraction()).toBe(interaction);
  });

  it('should invoke interactioni after view is initialized', () => {
    spyOn(componentInstance, 'buildInteraction');

    componentInstance.ngAfterViewInit();

    expect(componentInstance.buildInteraction).toHaveBeenCalled();
  });

  it('should rebuild interaction if htmlData is updated', () => {
    componentInstance.viewContainerRef = jasmine.createSpyObj<ViewContainerRef>(
      'ViewContainerRef',
      ['clear']
    );
    spyOn(componentInstance, 'buildInteraction');

    componentInstance.ngOnChanges({
      htmlData: new SimpleChange('previousValue', 'newValue', true),
    });

    expect(componentInstance.buildInteraction).toHaveBeenCalled();
  });
});
