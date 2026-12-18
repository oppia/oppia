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
      code: `class FactoryComponent {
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
      code: `const renderer = rendererFactory.createRenderer(null, null);
        renderer.setAttribute(element, 'class', 'oppia-class');`,
      filename: 'core/templates/services/demo.service.ts',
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
      code: "element.getAttribute('class');",
    },
    {
      code: 'element.setAttribute;',
    },
    {
      code: "setAttribute(element, 'class', 'oppia-class');",
    },
    {
      code: "element['setAttribute']('class', 'oppia-class');",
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
      // Reassigning a variable after its initializer must invalidate the
      // exemption inferred from the initializer.
      code: `let target = rendererFactory.createRenderer(null, null);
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
      code: `class ReassignedPropertyComponent {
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
  ],
});
