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
      code: "renderer.setAttribute(element, 'class', 'oppia-class');",
    },
    {
      code: 'this.renderer.appendChild(element, childElement);',
    },
    {
      code: "this.renderer2.setAttribute(element, 'class', 'oppia-class');",
    },
    {
      code: 'this.renderer2.appendChild(element, childElement);',
    },
    {
      code: "this._renderer.setAttribute(element, 'class', 'oppia-class');",
    },
    {
      code:
        'this.renderer.setAttribute(' +
        "element, 'xlink:href', 'icon.svg', " +
        "'http://www.w3.org/1999/xlink');",
    },
    {
      code: 'this._renderer.appendChild(element, childElement);',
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
      // The receiver name matches a renderer, but the argument count is that of
      // Element.setAttribute(), so this is a direct DOM call.
      code: "renderer.setAttribute('class', 'oppia-class');",
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      // The receiver name matches a renderer2, but the argument count is that
      // of Element.setAttribute(), so this is a direct DOM call.
      code: "this.renderer2.setAttribute('class', 'oppia-class');",
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: SET_ATTRIBUTE_ERROR_MESSAGE,
        },
      ],
    },
    {
      // The receiver name matches a renderer, but the argument count is that of
      // Node.appendChild(), so this is a direct DOM call.
      code: 'this.renderer.appendChild(childElement);',
      filename: 'core/templates/services/demo.service.ts',
      errors: [
        {
          message: APPEND_CHILD_ERROR_MESSAGE,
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
      // An identifier ending in "renderer" is not a Renderer2 receiver.
      code: "fakeRenderer.setAttribute(element, 'class', 'oppia-class');",
      filename: 'core/templates/services/demo.service.ts',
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
