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
 * @fileoverview Lint check to disallow direct DOM manipulation using
 * Element.setAttribute() and Node.appendChild().
 */

'use strict';

var path = require('path');

// These methods mutate the DOM in ways that Angular cannot track. Prefer
// Angular's Renderer2, which schedules changes through the framework.
var FORBIDDEN_DOM_MANIPULATION_METHODS = ['appendChild', 'setAttribute'];

// Renderer2 methods accept one more argument than their native DOM
// counterparts: setAttribute() takes 3-4 arguments on Renderer2 (element,
// name, value and an optional namespace) but only 2 on Element, while
// appendChild() takes 2 on Renderer2 (parent and new child) but only 1 on
// Node. ESLint does not have type information here, so the argument count is
// used alongside the receiver name to tell the two apart.
var RENDERER_METHOD_ARGUMENT_COUNTS = {
  appendChild: [2],
  setAttribute: [3, 4],
};

// Files that legitimately need to manipulate the DOM directly. Most of these
// interact with third-party libraries (such as CKEditor) or build DOM
// fragments that Angular does not render. New files should not be added here
// without a thorough review.
var DIRECT_DOM_MANIPULATION_ALLOWLIST = [
  'core/templates/Polyfills.ts',
  'core/templates/components/ck-editor-helpers/ck-editor-4-rte.component.ts',
  'core/templates/components/ck-editor-helpers/ck-editor-4-widgets.initializer.ts',
  'core/templates/components/interaction-display/interaction-display.component.ts',
  'core/templates/google-analytics.initializer.ts',
  'core/templates/pages/about-page/charts/bar-chart.component.ts',
  'core/templates/pages/contributor-dashboard-page/modal-templates/certificate-download-modal.component.ts',
  'core/templates/pages/contributor-dashboard-page/modal-templates/translation-modal.component.ts',
  'core/templates/pages/exploration-player-page/services/learner-answer-info.service.ts',
  'core/templates/services/contextual/document-attribute-customization.service.ts',
  'core/templates/services/contextual/meta-tag-customization.service.ts',
  'core/templates/services/exploration-html-formatter.service.ts',
  'core/templates/services/extension-tag-assembler.service.ts',
  'core/templates/services/favicon.service.ts',
  'core/templates/services/guppy-initialization.service.ts',
  'core/templates/services/insert-script.service.ts',
  'core/templates/services/svg-sanitizer.service.ts',
  'extensions/objects/templates/math-expression-content-editor.component.ts',
  'extensions/objects/templates/svg-editor.component.ts',
  'extensions/rich_text_components/Video/directives/oppia-noninteractive-video.component.ts',
  'extensions/rich_text_components/rte-output-display.component.ts',
];

var normalizePathSeparators = function (filePath) {
  return filePath.split(path.sep).join('/');
};

var isRendererMethodCall = function (callee, node, sourceCode) {
  // Renderer2 is Angular's supported way of manipulating the DOM, so its
  // setAttribute() and appendChild() methods are allowed.
  if (!/(?:^|\.)_?renderer2?$/i.test(sourceCode.getText(callee.object))) {
    return false;
  }
  return RENDERER_METHOD_ARGUMENT_COUNTS[callee.property.name].includes(
    node.arguments.length
  );
};

module.exports = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Lint check to disallow direct DOM manipulation using' +
        ' Element.setAttribute() and Node.appendChild().',
      category: 'Best Practices',
      recommended: true,
    },
    fixable: null,
    schema: [],
    messages: {
      noDirectDomManipulation:
        'Please do not use {{method}}() to manipulate the DOM directly.' +
        " Use Angular's Renderer2 instead, since direct DOM changes cannot" +
        ' be tracked by Angular.',
    },
  },

  create: function (context) {
    return {
      CallExpression: function (node) {
        var callee = node.callee;
        if (
          callee.type !== 'MemberExpression' ||
          callee.computed ||
          callee.property.type !== 'Identifier' ||
          !FORBIDDEN_DOM_MANIPULATION_METHODS.includes(callee.property.name)
        ) {
          return;
        }

        var sourceCode = context.getSourceCode();
        if (isRendererMethodCall(callee, node, sourceCode)) {
          return;
        }

        var normalizedPath = normalizePathSeparators(context.getFilename());
        if (
          DIRECT_DOM_MANIPULATION_ALLOWLIST.some(function (allowedPath) {
            return (
              normalizedPath === allowedPath ||
              normalizedPath.endsWith('/' + allowedPath)
            );
          })
        ) {
          return;
        }

        context.report({
          node: callee.property,
          messageId: 'noDirectDomManipulation',
          data: {
            method: callee.property.name,
          },
        });
      },
    };
  },
};
