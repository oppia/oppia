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
 * @fileoverview Tests for the no-direct-dom-manipulation.js file.
 */

'use strict';

var rule = require('./no-direct-dom-manipulation');
var RuleTester = require('eslint').RuleTester;

var ruleTester = new RuleTester({
  parser: require.resolve('@typescript-eslint/parser'),
  parserOptions: {
    ecmaVersion: 2022,
    sourceType: 'module',
  },
});

var SET_ATTRIBUTE_ERROR_MESSAGE =
  'Please do not use setAttribute() to manipulate the DOM directly.' +
  " Use Angular's Renderer2 instead, since direct DOM changes cannot" +
  ' be tracked by Angular.';

var APPEND_CHILD_ERROR_MESSAGE =
  'Please do not use appendChild() to manipulate the DOM directly.' +
  " Use Angular's Renderer2 instead, since direct DOM changes cannot" +
  ' be tracked by Angular.';

ruleTester.run('no-direct-dom-manipulation', rule, {
  valid: [
    {
      code: `class DemoComponent {
        constructor(private renderer2: Renderer2, service: Service) {}
        private renderer: Renderer2;
        private label: string;
        normalMethod() {}
        update(element: Element, child: Node, args: Array<string | Node>) {
          this.renderer.setAttribute(element, 'class', 'oppia-class');
          this.renderer.appendChild(element, child);
          this.renderer2.setAttribute(element, 'class', 'oppia-class');
          this.renderer.setAttribute(...args);
          const alias = this.renderer;
          alias.setAttribute(element, 'class', 'oppia-class');
        }
      }`,
      filename: 'core/templates/components/demo.component.ts',
    },
    {
      code: `const ExpressionComponent = class {
        private renderer: Renderer2;
        update(element: Element) {
          this.renderer.setAttribute(element, 'class', 'oppia-class');
        }
      };`,
      filename: 'core/templates/components/demo.component.ts',
    },
    {
      code: `declare const rendererFactory: RendererFactory2;
        class FactoryComponent {
          private renderer = rendererFactory.createRenderer(null, null);
          update(element: Element, child: Node) {
            this.renderer.appendChild(element, child);
          }
        }`,
      filename: 'core/templates/components/demo.component.ts',
    },
    {
      code: `const renderer: Renderer2 =
          rendererFactory.createRenderer(null, null);
        renderer.setAttribute(element, 'class', 'oppia-class');`,
      filename: 'core/templates/services/demo.service.ts',
    },
    {
      code: `declare const rendererFactory: RendererFactory2;
        const renderer = rendererFactory.createRenderer(null, null);
        renderer.setAttribute(element, 'class', 'oppia-class');`,
      filename: 'core/templates/services/demo.service.ts',
    },
    {
      code: `function update(rendererFactory: RendererFactory2) {
        const factory = rendererFactory;
        const renderer = factory.createRenderer(null, null);
        renderer.setAttribute(element, 'class', 'oppia-class');
      }`,
      filename: 'core/templates/services/demo.service.ts',
    },
    {
      code: `class FactoryAliasComponent {
        constructor(private rendererFactory: RendererFactory2) {}
        update(element: Element) {
          const factory = this.rendererFactory;
          const renderer = factory.createRenderer(null, null);
          renderer.setAttribute(element, 'class', 'oppia-class');
        }
      }`,
      filename: 'core/templates/components/demo.component.ts',
    },
    {
      code: `class TypedFactoryPropertyComponent {
        private rendererFactory: RendererFactory2;
        private renderer = this.rendererFactory.createRenderer(null, null);
        update(element: Element) {
          this.renderer.setAttribute(element, 'class', 'oppia-class');
        }
      }`,
      filename: 'core/templates/components/demo.component.ts',
    },
    {
      code: `class ComputedRendererComponent {
        private renderer: Renderer2;
        update() {
          const key = 'renderer';
          this[key].setAttribute('class', 'oppia-class');
        }
      }`,
      filename: 'core/templates/components/demo.component.ts',
    },
    {
      code: `declare const rendererFactory: RendererFactory2;
        class OtherDestructuredComponent {
          private renderer = rendererFactory.createRenderer(null, null);
          update() {
            [this.other] = [document.body];
            this.renderer.setAttribute('class', 'oppia-class');
          }
        }`,
      filename: 'core/templates/components/demo.component.ts',
    },
    {
      code: `function update(renderer: Renderer2) {
        return () => {
          renderer.setAttribute(element, 'class', 'oppia-class');
        };
      }`,
      filename: 'core/templates/services/demo.service.ts',
    },
    {
      // The alias initializer's identifier is resolved at the initializer's
      // lexical location, not at the call site where a parameter shadows it.
      code: `function update(renderer: Renderer2, element: Element) {
        const alias = renderer;
        return (renderer: Element) => {
          alias.setAttribute(element, 'class', 'oppia-class');
        };
      }`,
      filename: 'core/templates/services/demo.service.ts',
    },
    {
      code: `declare const rendererFactory: RendererFactory2;
        class PrivateMemberComponent {
          private renderer = rendererFactory.createRenderer(null, null);
          #count = 0;
          update(element: Element) {
            this.#count++;
            this.renderer.setAttribute(element, 'class', 'oppia-class');
          }
        }`,
      filename: 'core/templates/components/demo.component.ts',
    },
    {
      code: `declare const fallbackFactory: RendererFactory2;
        class DefaultedFactoryComponent {
          constructor(
            private factory: RendererFactory2 = fallbackFactory
          ) {}
          update(element: Element) {
            const renderer = this.factory.createRenderer(null, null);
            renderer.setAttribute(element, 'class', 'oppia-class');
          }
        }`,
      filename: 'core/templates/components/demo.component.ts',
    },
    {
      code: "element.getAttribute('class');",
    },
    {
      code: 'element.setAttribute;',
    },
    {
      code: "setAttribute(element, 'class', 'oppia-class');",
    },
    {
      code: `class ElementWrapper {
        #appendChild() {}
        append(child) {
          this.#appendChild(child);
        }
      }`,
    },
    {
      code: `import * as ng from '@angular/core';
        function update(renderer: (ng.Renderer2), element: Element) {
          renderer.setAttribute(element, 'class', 'oppia-class');
        }`,
      filename: 'core/templates/services/demo.service.ts',
    },
    {
      code: `function update(
          {renderer}: {renderer: Renderer2},
          element: Element
        ) {
          renderer.setAttribute(element, 'class', 'oppia-class');
        }`,
      filename: 'core/templates/services/demo.service.ts',
    },
    {
      code: `function update(
          {label, renderer}: {label: string; renderer: Renderer2},
          element: Element
        ) {
          label.trim();
          renderer.setAttribute(element, 'class', 'oppia-class');
        }`,
      filename: 'core/templates/services/demo.service.ts',
    },
    {
      code: `function update(
          {renderer}: {foo(): void; renderer: Renderer2},
          element: Element
        ) {
          renderer.setAttribute(element, 'class', 'oppia-class');
        }`,
      filename: 'core/templates/services/demo.service.ts',
    },
    {
      code: `declare const fallback: {renderer: Renderer2};
        function update(
          {renderer}: {renderer: Renderer2} = fallback,
          element: Element
        ) {
          renderer.setAttribute(element, 'class', 'oppia-class');
        }`,
      filename: 'core/templates/services/demo.service.ts',
    },
    {
      code: `function update(
          [renderer]: [Renderer2],
          element: Element
        ) {
          renderer.setAttribute(element, 'class', 'oppia-class');
        }`,
      filename: 'core/templates/services/demo.service.ts',
    },
    {
      code: `function update(
          [, renderer]: [string, Renderer2],
          element: Element
        ) {
          renderer.setAttribute(element, 'class', 'oppia-class');
        }`,
      filename: 'core/templates/services/demo.service.ts',
    },
    {
      code: `import {inject, Renderer2} from '@angular/core';
        class InjectedRendererComponent {
          private renderer = inject(Renderer2);
          update(element: Element) {
            this.renderer.setAttribute(element, 'class', 'oppia-class');
          }
        }`,
      filename: 'core/templates/components/demo.component.ts',
    },
    {
      code: `import {inject, RendererFactory2} from '@angular/core';
        const renderer = inject(RendererFactory2).createRenderer(null, null);
        renderer.setAttribute(element, 'class', 'oppia-class');`,
      filename: 'core/templates/services/demo.service.ts',
    },
    {
      code: `import {
          inject as angularInject,
          RendererFactory2 as AngularRendererFactory2
        } from '@angular/core';
        const renderer = angularInject(AngularRendererFactory2).createRenderer(
          null, null);
        renderer.setAttribute(element, 'class', 'oppia-class');`,
      filename: 'core/templates/services/demo.service.ts',
    },
    {
      code: `function update(
          {node: renderer}: {node: Renderer2},
          element: Element
        ) {
          renderer.setAttribute(element, 'class', 'oppia-class');
        }`,
      filename: 'core/templates/services/demo.service.ts',
    },
    {
      code: `const node = 'node' as const;
        function update(
          {node: renderer}: {[node]: Renderer2},
          element: Element
        ) {
          renderer.setAttribute(element, 'class', 'oppia-class');
        }`,
      filename: 'core/templates/services/demo.service.ts',
    },
    {
      code: `declare const fallback: Renderer2;
        function update(
          {renderer = fallback}: {renderer: Renderer2},
          element: Element
        ) {
          renderer.setAttribute(element, 'class', 'oppia-class');
        }`,
      filename: 'core/templates/services/demo.service.ts',
    },
    {
      code: `declare const fallback: Renderer2;
        function update(
          [renderer = fallback]: [Renderer2],
          element: Element
        ) {
          renderer.setAttribute(element, 'class', 'oppia-class');
        }`,
      filename: 'core/templates/services/demo.service.ts',
    },
    {
      code: `function update(
          {node: rendererFactory}: {node: RendererFactory2},
          element: Element
        ) {
          const renderer = rendererFactory.createRenderer(null, null);
          renderer.setAttribute(element, 'class', 'oppia-class');
        }`,
      filename: 'core/templates/services/demo.service.ts',
    },
    {
      code: `class LiteralKeyComponent {
        private 'renderer': Renderer2;
        update(element: Element) {
          this.renderer.setAttribute(element, 'class', 'oppia-class');
        }
      }`,
      filename: 'core/templates/components/demo.component.ts',
    },
    {
      code: `const key = 'renderer';
        class ComputedKeyClassComponent {
          private [key]: Renderer2;
          update(element: Element) {
            this.renderer.setAttribute(element, 'class', 'oppia-class');
          }
        }`,
      filename: 'core/templates/components/demo.component.ts',
    },
    {
      code: `class OtherKeyComponent {
        #count = 0;
        1: number;
        private renderer: Renderer2;
        update(element: Element) {
          this.renderer.setAttribute(element, 'class', 'oppia-class');
        }
      }`,
      filename: 'core/templates/components/demo.component.ts',
    },
    {
      code: `declare const rendererFactory: RendererFactory2;
        declare const other: {element: Element};
        class IsolationComponent {
          private renderer = rendererFactory.createRenderer(null, null);
          update(element: Element, list: Array<number>) {
            function standalone() {
              (this as any).renderer = document.body;
            }
            const callback = function () {
              (this as any).renderer = document.body;
            };
            const holder = {
              method() {
                (this as any).renderer = document.body;
              }
            };
            class Nested {
              update() {
                this.renderer = document.body;
              }
            }
            other.element = element;
            for (const item of list) {
              item.toString();
            }
            [standalone, callback, holder, Nested];
            this.renderer.setAttribute(element, 'class', 'oppia-class');
          }
        }`,
      filename: 'core/templates/components/demo.component.ts',
    },
    {
      code: `declare const rendererFactory: RendererFactory2;
        class IdentifierAssignmentComponent {
          private renderer = rendererFactory.createRenderer(null, null);
          update(element: Element, other: Element) {
            [other] = [document.body];
            this.renderer.setAttribute(element, 'class', 'oppia-class');
          }
        }`,
      filename: 'core/templates/components/demo.component.ts',
    },
    {
      code: `declare const rendererFactory: RendererFactory2;
        class LocalUpdateComponent {
          private renderer = rendererFactory.createRenderer(null, null);
          update(element: Element) {
            let count = 0;
            count++;
            this.renderer.setAttribute(element, 'class', 'oppia-class');
          }
        }`,
      filename: 'core/templates/components/demo.component.ts',
    },
    {
      code: `function call(element: any, name: string) {
        element[name]();
      }`,
    },
    {
      code: `function call(element: any) {
        element[true]();
      }`,
    },
    {
      code: `function call(element: any) {
        element['set' + 'Attribute']();
      }`,
    },
    {
      code: `function call(element: any, name: string) {
        element[\`\${name}\`]();
      }`,
    },
    {
      code: `function call(element: any, name: string) {
        element[<string>name]();
      }`,
    },
    {
      code: `function call(element: any, name: string) {
        element[name!]();
      }`,
    },
    {
      code: `declare const source: {key: string};
        const {key} = source;
        export function call(element: any) {
          element[key]();
        }`,
    },
    {
      code: `export function call(element: any) {
        let key = 'setAttribute';
        key = 'other';
        element[key]();
      }`,
    },
    {
      code: `export const call = function (element: any) {
        element[Object]();
      };`,
    },
    {
      code: `export const call = function (element: any) {
        element[unknownKey]();
      };`,
    },
    {
      code: "element.setAttribute('class', 'oppia-class');",
      filename: 'core/templates/services/svg-sanitizer.service.ts',
    },
    {
      code: "element.setAttribute('class', 'oppia-class');",
      filename:
        '/home/user/oppia/core/templates/services/svg-sanitizer.service.ts',
    },
  ],

  invalid: [
    {
      code: "element.setAttribute('class', 'oppia-class');",
      filename: 'core/templates/components/demo.component.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: 'node.appendChild(childElement);',
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: APPEND_CHILD_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: "this.elementRef.nativeElement.setAttribute('class', 'oppia-class');",
      filename: 'core/templates/components/demo.component.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: 'document.body.appendChild(scriptElement);',
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: APPEND_CHILD_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: "other.renderer.setAttribute(element, 'class', 'oppia-class');",
      filename: 'core/templates/components/demo.component.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      // An object named renderer that is initialized as a DOM element must not
      // be mistaken for a Renderer2.
      code: `const renderer = document.createElement('div');
        renderer.setAttribute('class', 'oppia-class', 'value');`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      // Undefined receivers named renderer are not assumed to be Renderer2.
      code: "renderer.setAttribute('class', 'oppia-class');",
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: 'this.renderer.appendChild(childElement);',
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: APPEND_CHILD_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `class WrongRendererComponent {
        private renderer: Element;
        update() {
          this.renderer.setAttribute('class', 'oppia-class');
        }
      }`,
      filename: 'core/templates/components/demo.component.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `class ElementParamComponent {
        constructor(private renderer: Element) {}
        update() {
          this.renderer.setAttribute('class', 'oppia-class');
        }
      }`,
      filename: 'core/templates/components/demo.component.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `class NoRendererComponent {
        private label: string;
        update() {
          this.renderer.setAttribute('class', 'oppia-class');
        }
      }`,
      filename: 'core/templates/components/demo.component.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `class UntypedPropertyComponent {
        private renderer;
        update() {
          this.renderer.setAttribute('class', 'oppia-class');
        }
      }`,
      filename: 'core/templates/components/demo.component.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `class UntypedConstructorComponent {
        constructor(private renderer) {}
        update() {
          this.renderer.setAttribute('class', 'oppia-class');
        }
      }`,
      filename: 'core/templates/components/demo.component.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `const renderer: Element = document.createElement('div');
        renderer.setAttribute('class', 'oppia-class');`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `const renderer = getRenderer();
        renderer.appendChild(childElement);`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: APPEND_CHILD_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `let renderer;
        renderer.appendChild(childElement);`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: APPEND_CHILD_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `const renderer = {};
        renderer.setAttribute('class', 'oppia-class');`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `const renderer = renderer;
        renderer.setAttribute('class', 'oppia-class');`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `import renderer from './renderer';
        renderer.setAttribute('class', 'oppia-class');`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `/* global renderer */
        renderer.setAttribute('class', 'oppia-class');`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `function update(renderer) {
        renderer.setAttribute(element, 'class', 'oppia-class');
      }`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: "element.setAttribute('class', 'oppia-class', 'value');",
      filename: 'core/templates/components/demo.component.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `document.head
        .appendChild(linkElement);`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: APPEND_CHILD_ERROR_MESSAGE,
        },
      ],
    },
    {
      // Computed keys must resolve to the accessed property, not the field
      // whose name matches the key variable.
      code: `class ComputedKeyComponent {
        private renderer: Renderer2;
        private element: Element;
        update() {
          const renderer = 'element';
          this[renderer].setAttribute('class', 'oppia-class');
        }
      }`,
      filename: 'core/templates/components/demo.component.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      // Unresolved dynamic receiver keys cannot be identified as Renderer2.
      code: `class DynamicKeyComponent {
        private renderer: Renderer2;
        update(key: string) {
          this[key].setAttribute('class', 'oppia-class');
        }
      }`,
      filename: 'core/templates/components/demo.component.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      // A union annotation that includes non-Renderer2 members is not exempt.
      code: `function update(target: Renderer2 | Element) {
        target.setAttribute('class', 'oppia-class');
      }`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      // A union variable annotation that includes Element is not exempt.
      code: `const target: Renderer2 | Element = document.createElement('div');
        target.setAttribute('class', 'oppia-class');`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      // A union class member annotation that includes Element is not exempt.
      code: `class UnionPropertyComponent {
        private renderer: Renderer2 | Element;
        update() {
          this.renderer.setAttribute('class', 'oppia-class');
        }
      }`,
      filename: 'core/templates/components/demo.component.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      // Destructuring array assignment writes to the class property.
      code: `declare const rendererFactory: RendererFactory2;
        class DestructuredArrayComponent {
          private renderer = rendererFactory.createRenderer(null, null);
          update() {
            [this.renderer] = [document.body];
            this.renderer.setAttribute('class', 'oppia-class');
          }
        }`,
      filename: 'core/templates/components/demo.component.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      // Nested object destructuring assignment also writes to the property.
      code: `declare const rendererFactory: RendererFactory2;
        class DestructuredObjectComponent {
          private renderer = rendererFactory.createRenderer(null, null);
          update() {
            ({target: this.renderer} = {target: document.body});
            this.renderer.setAttribute('class', 'oppia-class');
          }
        }`,
      filename: 'core/templates/components/demo.component.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      // A method named createRenderer on an arbitrary object is not a
      // RendererFactory2.
      code: `const factory = {
          createRenderer: () => document.createElement('div')
        };
        const target = factory.createRenderer();
        target.setAttribute('class', 'oppia-class');`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      // Aliases of a fake factory must not be treated as RendererFactory2.
      code: `const factory = {
          createRenderer: () => document.createElement('div')
        };
        const alias = factory;
        const target = alias.createRenderer();
        target.setAttribute('class', 'oppia-class');`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      // An untyped factory parameter is not established as RendererFactory2.
      code: `function update(rendererFactory) {
        const target = rendererFactory.createRenderer(null, null);
        target.setAttribute('class', 'oppia-class');
      }`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      // A fake factory stored on the class is not a RendererFactory2.
      code: `class FakeFactoryComponent {
        private factory = {
          createRenderer: () => document.createElement('div')
        };
        update() {
          const target = this.factory.createRenderer();
          target.setAttribute('class', 'oppia-class');
        }
      }`,
      filename: 'core/templates/components/demo.component.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      // Reassigning a variable after its initializer must invalidate the
      // exemption inferred from the initializer.
      code: `declare const rendererFactory: RendererFactory2;
        let target = rendererFactory.createRenderer(null, null);
        target = document.createElement('div');
        target.setAttribute('class', 'oppia-class');`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      // Reassigning a class property after its initializer must invalidate the
      // exemption inferred from the initializer.
      code: `declare const rendererFactory: RendererFactory2;
        class ReassignedPropertyComponent {
        private renderer = rendererFactory.createRenderer(null, null);
        constructor() {
          this.renderer = document.createElement('div');
        }
        update(element: Element) {
          this.renderer.setAttribute(element, 'class', 'oppia-class');
        }
      }`,
      filename: 'core/templates/components/demo.component.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      // This path merely ends with an allowlisted path as a suffix and must
      // not be treated as allowlisted.
      code: "element.setAttribute('class', 'oppia-class');",
      filename:
        '/home/user/other-core/templates/services/svg-sanitizer.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: "element['setAttribute']('class', 'oppia-class');",
      filename: 'core/templates/components/demo.component.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: "element[`setAttribute`]('class', 'oppia-class');",
      filename: 'core/templates/components/demo.component.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `const method = 'setAttribute';
        element[method]('class', 'oppia-class');`,
      filename: 'core/templates/components/demo.component.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: "element[('setAttribute' as const)]('class', 'oppia-class');",
      filename: 'core/templates/components/demo.component.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `class UninitializedKeyComponent {
        private renderer: Renderer2;
        update(element: Element) {
          let key;
          this[key].setAttribute(element, 'class', 'oppia-class');
        }
      }`,
      filename: 'core/templates/components/demo.component.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `const key = key;
        class CyclicKeyComponent {
          private renderer: Renderer2;
          update(element: Element) {
            this[key].setAttribute(element, 'class', 'oppia-class');
          }
        }`,
      filename: 'core/templates/components/demo.component.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `function update(
          {nested: {renderer}}: {nested: {renderer: Renderer2}},
          element: Element
        ) {
          renderer.setAttribute(element, 'class', 'oppia-class');
        }`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `function update(
          [[renderer]]: [[Renderer2]],
          element: Element
        ) {
          renderer.setAttribute(element, 'class', 'oppia-class');
        }`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `function update({renderer}, element: Element) {
          renderer.setAttribute(element, 'class', 'oppia-class');
        }`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `type Config = {renderer: Renderer2};
        function update({renderer}: Config, element: Element) {
          renderer.setAttribute(element, 'class', 'oppia-class');
        }`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `function update([renderer]: Renderer2[], element: Element) {
          renderer.setAttribute(element, 'class', 'oppia-class');
        }`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `function update([renderer]: [], element: Element) {
          renderer.setAttribute(element, 'class', 'oppia-class');
        }`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `const target = inject(Renderer2);
        target.setAttribute('class', 'oppia-class');`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `import {inject} from '@angular/core';
        const target = inject(Other);
        target.setAttribute('class', 'oppia-class');`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `import {inject} from '@angular/core';
        const target = inject(...args);
        target.setAttribute('class', 'oppia-class');`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `import {inject} from '@angular/core';
        const target = inject(Renderer2, other);
        target.setAttribute('class', 'oppia-class');`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `import {inject} from '@angular/core';
        const target = inject(Renderer2 as any);
        target.setAttribute('class', 'oppia-class');`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `const inject = () => document.body;
        const Renderer2 = {};
        const target = inject(Renderer2);
        target.setAttribute('class', 'oppia-class');`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `import inject from '@angular/core';
        import {Renderer2} from '@angular/core';
        const target = inject(Renderer2);
        target.setAttribute('class', 'oppia-class');`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `import {createRenderer as inject} from '@angular/core';
        declare const Renderer2: any;
        const target = inject(Renderer2);
        target.setAttribute('class', 'oppia-class');`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `import {inject} from 'some-library';
        declare const Renderer2: any;
        const target = inject(Renderer2);
        target.setAttribute('class', 'oppia-class');`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `import {inject} from '@angular/core';
        const target = inject(Object);
        target.setAttribute('class', 'oppia-class');`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `import {inject, RendererFactory2} from '@angular/core';
        const target = inject(RendererFactory2);
        target.setAttribute('class', 'oppia-class');`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `import {inject} from '@angular/core';
        const Renderer2 = {};
        const target = inject(Renderer2);
        target.setAttribute('class', 'oppia-class');`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `import {inject} from '@angular/core';
        const RendererFactory2 = {};
        const target = inject(RendererFactory2).createRenderer(null, null);
        target.setAttribute('class', 'oppia-class');`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `import {inject} from '@angular/core';
        import {Renderer2} from 'some-library';
        const target = inject(Renderer2);
        target.setAttribute('class', 'oppia-class');`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `const target = isNaN(Renderer2);
        target.setAttribute('class', 'oppia-class');`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `function update(
          {node: renderer}: {node: Element; renderer: Renderer2},
          element: Element
        ) {
          renderer.setAttribute(element, 'class', 'oppia-class');
        }`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `function update(
          {renderer}: {other: string},
          element: Element
        ) {
          renderer.setAttribute(element, 'class', 'oppia-class');
        }`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `function update(
          {...renderer}: {renderer: Renderer2},
          element: Element
        ) {
          renderer.setAttribute(element, 'class', 'oppia-class');
        }`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `function update(
          {[key]: renderer}: {renderer: Renderer2},
          element: Element
        ) {
          renderer.setAttribute(element, 'class', 'oppia-class');
        }`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `function update(
          {'renderer': renderer}: {renderer: Renderer2},
          element: Element
        ) {
          renderer.setAttribute(element, 'class', 'oppia-class');
        }`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `declare const node: unique symbol;
        function update(
          {node: target}: {[node]: Renderer2; node: Element},
          element: Element
        ) {
          target.setAttribute(element, 'class', 'oppia-class');
        }`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `function update(
          [...renderer]: Renderer2[],
          element: Element
        ) {
          renderer.setAttribute(element, 'class', 'oppia-class');
        }`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `function update(
          {node: factory}: {node: Element; factory: RendererFactory2},
          element: Element
        ) {
          factory.createRenderer(null, null).setAttribute(
            element, 'class', 'oppia-class');
        }`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `declare const rendererFactory: RendererFactory2;
        class FunctionFieldWriteComponent {
          renderer = rendererFactory.createRenderer(null, null);
          reset = function (this: any) {
            this.renderer = document.body;
          };
          update(element: Element) {
            this.reset();
            this.renderer.setAttribute(element, 'class', 'oppia-class');
          }
        }`,
      filename: 'core/templates/components/demo.component.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `rendererFactory.createRenderer(null, null).setAttribute(
          'class', 'oppia-class');`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `const target = Object.createRenderer(null, null);
        target.setAttribute('class', 'oppia-class');`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `declare const fallback: RendererFactory2;
        let factory = fallback;
        factory = fallback;
        const target = factory.createRenderer(null, null);
        target.setAttribute('class', 'oppia-class');`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `import factory from './factory';
        const target = factory.createRenderer(null, null);
        target.setAttribute('class', 'oppia-class');`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `declare const holder: {factory: RendererFactory2};
        const target = holder.factory.createRenderer(null, null);
        target.setAttribute('class', 'oppia-class');`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `this.factory.createRenderer(null, null).setAttribute(
          'class', 'oppia-class');`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `class DynamicFactoryKeyComponent {
        update(key: string, element: Element) {
          this[key].createRenderer(null, null).setAttribute(
            element, 'class', 'oppia-class');
        }
      }`,
      filename: 'core/templates/components/demo.component.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `class MissingFactoryComponent {
        update(element: Element) {
          this.factory.createRenderer(null, null).setAttribute(
            element, 'class', 'oppia-class');
        }
      }`,
      filename: 'core/templates/components/demo.component.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `class UntypedFactoryParamComponent {
        constructor(private factory) {}
        update(element: Element) {
          this.factory.createRenderer(null, null).setAttribute(
            element, 'class', 'oppia-class');
        }
      }`,
      filename: 'core/templates/components/demo.component.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `class ValuelessFactoryComponent {
        private factory;
        update(element: Element) {
          this.factory.createRenderer(null, null).setAttribute(
            element, 'class', 'oppia-class');
        }
      }`,
      filename: 'core/templates/components/demo.component.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `declare const rendererFactory: RendererFactory2;
        class ReassignedFactoryComponent {
          private factory = rendererFactory;
          update(other: RendererFactory2, element: Element) {
            this.factory = other;
            this.factory.createRenderer(null, null).setAttribute(
              element, 'class', 'oppia-class');
          }
        }`,
      filename: 'core/templates/components/demo.component.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `declare function getFactory(): any;
        getFactory().createRenderer(null, null).setAttribute(
          'class', 'oppia-class');`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: "({}).createRenderer(null, null).setAttribute('class', 'oppia-class');",
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `declare const rendererFactory: RendererFactory2;
        class AssertedTargetComponent {
          private renderer = rendererFactory.createRenderer(null, null);
          update(element: Element) {
            (this.renderer as Renderer2) = document.body;
            this.renderer.setAttribute(element, 'class', 'oppia-class');
          }
        }`,
      filename: 'core/templates/components/demo.component.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `declare const rendererFactory: RendererFactory2;
        class AngleAssertedTargetComponent {
          private renderer = rendererFactory.createRenderer(null, null);
          update(element: Element) {
            (<Renderer2>this.renderer) = document.body;
            this.renderer.setAttribute(element, 'class', 'oppia-class');
          }
        }`,
      filename: 'core/templates/components/demo.component.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `declare const rendererFactory: RendererFactory2;
        class NonNullTargetComponent {
          private renderer = rendererFactory.createRenderer(null, null);
          update(element: Element) {
            this.renderer! = document.body;
            this.renderer.setAttribute(element, 'class', 'oppia-class');
          }
        }`,
      filename: 'core/templates/components/demo.component.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `declare const rendererFactory: RendererFactory2;
        class RestObjectTargetComponent {
          private renderer = rendererFactory.createRenderer(null, null);
          update(other: any, element: Element) {
            ({...this.renderer} = other);
            this.renderer.setAttribute(element, 'class', 'oppia-class');
          }
        }`,
      filename: 'core/templates/components/demo.component.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `declare const rendererFactory: RendererFactory2;
        class RestArrayTargetComponent {
          private renderer = rendererFactory.createRenderer(null, null);
          update(other: any, element: Element) {
            ([...this.renderer] = other);
            this.renderer.setAttribute(element, 'class', 'oppia-class');
          }
        }`,
      filename: 'core/templates/components/demo.component.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `declare const rendererFactory: RendererFactory2;
        class DefaultedTargetComponent {
          private renderer = rendererFactory.createRenderer(null, null);
          update(element: Element) {
            [this.renderer = document.body] = [];
            this.renderer.setAttribute(element, 'class', 'oppia-class');
          }
        }`,
      filename: 'core/templates/components/demo.component.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `declare const rendererFactory: RendererFactory2;
        class HoleTargetComponent {
          private renderer = rendererFactory.createRenderer(null, null);
          update(element: Element) {
            [, this.renderer] = [document.body, document.body];
            this.renderer.setAttribute(element, 'class', 'oppia-class');
          }
        }`,
      filename: 'core/templates/components/demo.component.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `declare const rendererFactory: RendererFactory2;
        class ForOfTargetComponent {
          private renderer = rendererFactory.createRenderer(null, null);
          update(items: Array<Element>, element: Element) {
            for (this.renderer of items) {}
            this.renderer.setAttribute(element, 'class', 'oppia-class');
          }
        }`,
      filename: 'core/templates/components/demo.component.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `declare const rendererFactory: RendererFactory2;
        class UpdatedTargetComponent {
          private renderer = rendererFactory.createRenderer(null, null);
          update(element: Element) {
            this.renderer++;
            this.renderer.setAttribute(element, 'class', 'oppia-class');
          }
        }`,
      filename: 'core/templates/components/demo.component.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `declare const rendererFactory: RendererFactory2;
        class DynamicWriteComponent {
          private renderer = rendererFactory.createRenderer(null, null);
          update(key: string, element: Element) {
            this[key] = document.body;
            this.renderer.setAttribute(element, 'class', 'oppia-class');
          }
        }`,
      filename: 'core/templates/components/demo.component.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `function update(renderer: Missing.Renderer2, element: Element) {
          renderer.setAttribute(element, 'class', 'oppia-class');
        }`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `function update(renderer: Object.Renderer2, element: Element) {
          renderer.setAttribute(element, 'class', 'oppia-class');
        }`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `declare namespace A {
          namespace B {
            type Renderer2 = unknown;
          }
        }
        function update(renderer: A.B.Renderer2, element: Element) {
          renderer.setAttribute(element, 'class', 'oppia-class');
        }`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `class PrivateRendererComponent {
          #renderer: Renderer2;
          update(element: Element) {
            this.#renderer.setAttribute(element, 'class', 'oppia-class');
          }
        }`,
      filename: 'core/templates/components/demo.component.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      code: `let factory;
        const target = factory.createRenderer(null, null);
        target.setAttribute('class', 'oppia-class');`,
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
  ],
});
