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
 * @fileoverview Component for dynamically building and showing interactions.
 */

import {
  ChangeDetectorRef,
  Component,
  ComponentFactoryResolver,
  Input,
  SimpleChange,
  Type,
  ViewChild,
  ViewContainerRef,
} from '@angular/core';
import camelCaseFromHyphen from 'utility/string-utility';

import {TAG_TO_INTERACTION_MAPPING} from 'interactions/tag-to-interaction-mapping';
type ScopedValue =
  | string
  | number
  | boolean
  // The 'unknown' type is used here because 'ScopedValue' can represent various
  // data types passed to interaction components (e.g., placeholder, lastAnswer,
  // etc.). Since these properties can be complex objects whose internal
  // structure is specific to the interaction being rendered (and thus only
  // known at runtime), a more specific type cannot be defined here.
  | Record<string, unknown>
  | null
  | undefined;

@Component({
  selector: 'oppia-interaction-display',
  templateUrl: './interaction-display.component.html',
  styleUrls: ['./interaction-display.component.css'],
})
export class InteractionDisplayComponent {
  // These properties are initialized using Angular lifecycle hooks
  // and we need to do non-null assertion. For more information, see
  // https://github.com/oppia/oppia/wiki/Guide-on-defining-types#ts-7-1
  @Input() htmlData!: string;
  // This property contains the list of classes that needs to be applied to
  // parent container of the created interaction.
  @Input() classStr!: string;
  @Input() parentScope?: Object;
  // Some interactions focus their own input as soon as they are created. This
  // can be set to false when something else on the page should be focused.
  @Input() interactionMayTakeFocus: boolean = true;

  @ViewChild('interactionContainer', {
    read: ViewContainerRef,
  })
  viewContainerRef!: ViewContainerRef;

  constructor(
    private componentFactoryResolver: ComponentFactoryResolver,
    private changeDetectorRef: ChangeDetectorRef
  ) {}

  ngAfterViewInit(): void {
    this.buildInteraction();
  }

  buildInteraction(): void {
    if (this.htmlData) {
      let domparser = new DOMParser();
      let dom = domparser.parseFromString(this.htmlData, 'text/html');

      // The 'unknown' type is used here because the Record represents a
      // generic interaction component's properties. Since this mapping
      // includes all possible interactions, each with its own unique set
      // of properties and types, we use 'unknown' for the property values
      // to allow generic assignment at runtime.
      const interactionMapping =
        TAG_TO_INTERACTION_MAPPING as unknown as Record<
          string,
          Type<Record<string, unknown>>
        >;
      const firstChild = dom.body.firstElementChild;
      if (firstChild && interactionMapping[firstChild.tagName]) {
        let interaction = interactionMapping[firstChild.tagName];

        const componentFactory =
          this.componentFactoryResolver.resolveComponentFactory(interaction);
        const componentRef =
          this.viewContainerRef.createComponent(componentFactory);

        let attributes = firstChild.attributes;

        Array.from(attributes).forEach(attribute => {
          // An interaction without this label has nothing to focus.
          if (
            attribute.name === 'label-for-focus-target' &&
            !this.interactionMayTakeFocus
          ) {
            return;
          }

          let attributeNameInCamelCase = camelCaseFromHyphen(attribute.name);

          let attributeValue: ScopedValue = attribute.value;

          // Properties enclosed with [] needs to be resolved from parent scope.
          // NOTE TO DEVELOPERS: The variables in this case are keyed by the
          // attribute name and not the attribute value, so when passing down
          // scoped variables (eg in codebase: lastAnswer, savedSolution) make
          // sure the name of the attribute is the same as the local variable
          // that it should be bound to and not the value (seems like the value
          // is irrelevant for this usecase).
          if (/[\])}[{(]/g.test(attribute.name)) {
            if (this.parentScope) {
              attributeValue = (
                this.parentScope as Record<string, ScopedValue>
              )[attributeNameInCamelCase];
            } else {
              attributeValue = null;
            }
          } else {
            componentRef.location.nativeElement.setAttribute(
              attribute.name,
              attributeValue
            );
          }

          (componentRef.instance as Record<string, ScopedValue>)[
            attributeNameInCamelCase
          ] = attributeValue;
        });

        componentRef.changeDetectorRef.detectChanges();
        this.changeDetectorRef.detectChanges();
      }
    }
  }

  // Angular only passes the inputs that have changed, so htmlData can be
  // missing. The interaction is only rebuilt when htmlData changes, because
  // rebuilding it would clear an answer that the learner has started to enter.
  ngOnChanges(changes: {htmlData?: SimpleChange}): void {
    if (
      changes.htmlData &&
      changes.htmlData.currentValue !== changes.htmlData.previousValue &&
      this.viewContainerRef
    ) {
      this.viewContainerRef.clear();
      this.buildInteraction();
    }
  }
}
