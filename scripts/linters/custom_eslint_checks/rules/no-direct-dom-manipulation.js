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

// ESLint does not have full type information here, so we identify Renderer2
// receivers using their type annotations, RendererFactory2.createRenderer()
// initializers, and aliases of either. Argument counts are not used because
// spread arguments would be misclassified and a DOM element with matching
// arguments could be mistaken for a Renderer2. Any receiver that cannot be
// identified as a Renderer2 is reported.
var RENDERER_TYPE_PATTERN = /\bRenderer2\b/;
var RENDERER_FACTORY_METHOD_NAME = 'createRenderer';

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

// Returns null when there is no type annotation, true when the annotation
// mentions Renderer2, and false for any other annotation.
var getTypeStatus = function (node, sourceCode) {
  if (!node.typeAnnotation) {
    return null;
  }
  return RENDERER_TYPE_PATTERN.test(sourceCode.getText(node.typeAnnotation));
};

var findVariable = function (scope, name) {
  while (scope) {
    var variable = scope.set.get(name);
    if (variable) {
      return variable;
    }
    scope = scope.upper;
  }
  return null;
};

// Returns the innermost scope that contains the given node. Using this scope
// instead of context.getScope() ensures that identifiers are resolved at their
// own lexical location, including when recursively inspecting an initializer.
var getScopeForNode = function (node, sourceCode) {
  var scopeManager = sourceCode.scopeManager;
  var innermostScope = null;
  var innermostSize = Infinity;
  if (node && node.range) {
    scopeManager.scopes.forEach(function (scope) {
      var block = scope.block;
      if (!block || !block.range) {
        return;
      }
      if (block.range[0] <= node.range[0] && node.range[1] <= block.range[1]) {
        var size = block.range[1] - block.range[0];
        // Later scopes in the list are inner scopes when ranges are equal,
        // such as the module and global scopes that both wrap the program.
        if (size <= innermostSize) {
          innermostScope = scope;
          innermostSize = size;
        }
      }
    });
  }
  return innermostScope || scopeManager.globalScope;
};

// A variable whose initializer is used for inference must not be reassigned,
// since subsequent writes could store a non-Renderer2 value.
var isVariableReassigned = function (variable) {
  return variable.references.some(function (reference) {
    return reference.isWrite() && !reference.init;
  });
};

var isThisPropertyMember = function (node, propertyName) {
  if (!node || node.type !== 'MemberExpression') {
    return false;
  }
  if (!node.object || node.object.type !== 'ThisExpression') {
    return false;
  }
  if (!node.computed) {
    return (
      node.property.type === 'Identifier' && node.property.name === propertyName
    );
  }
  return (
    node.property.type === 'Literal' && node.property.value === propertyName
  );
};

// Returns true when the class assigns to this.<propertyName> anywhere, which
// invalidates inferring the property type from its initializer.
var hasThisPropertyWrite = function (classNode, propertyName) {
  var found = false;
  var visit = function (node) {
    if (!node || typeof node !== 'object' || found) {
      return;
    }
    if (
      node !== classNode &&
      (node.type === 'ClassDeclaration' || node.type === 'ClassExpression')
    ) {
      return;
    }
    if (
      node.type === 'AssignmentExpression' &&
      isThisPropertyMember(node.left, propertyName)
    ) {
      found = true;
      return;
    }
    if (
      node.type === 'UpdateExpression' &&
      isThisPropertyMember(node.argument, propertyName)
    ) {
      found = true;
      return;
    }
    Object.keys(node).forEach(function (key) {
      if (key === 'parent') {
        return;
      }
      var child = node[key];
      if (Array.isArray(child)) {
        child.forEach(visit);
      } else if (
        child &&
        typeof child === 'object' &&
        typeof child.type === 'string'
      ) {
        visit(child);
      }
    });
  };
  visit(classNode);
  return found;
};

var findEnclosingClass = function (node) {
  var current = node.parent;
  while (current) {
    if (
      current.type === 'ClassDeclaration' ||
      current.type === 'ClassExpression'
    ) {
      return current;
    }
    current = current.parent;
  }
  return null;
};

var findClassMember = function (classNode, propertyName) {
  var members = classNode.body.body;
  for (var i = 0; i < members.length; i++) {
    var member = members[i];
    if (
      member.type === 'PropertyDefinition' &&
      member.key.name === propertyName
    ) {
      return member;
    }
    if (member.type === 'MethodDefinition' && member.kind === 'constructor') {
      var params = member.value.params;
      for (var j = 0; j < params.length; j++) {
        var param = params[j];
        if (
          param.type === 'TSParameterProperty' &&
          param.parameter.name === propertyName
        ) {
          return param.parameter;
        }
      }
    }
  }
  return null;
};

var isRenderer2Expression = function (node, context, sourceCode, visited) {
  if (!node || visited.indexOf(node) !== -1) {
    return false;
  }
  visited.push(node);

  if (node.type === 'Identifier') {
    var variable = findVariable(getScopeForNode(node, sourceCode), node.name);
    if (!variable) {
      return false;
    }
    var def = variable.defs[0];
    if (!def) {
      return false;
    }
    if (def.type === 'Variable') {
      var variableTypeStatus = getTypeStatus(def.node.id, sourceCode);
      if (variableTypeStatus !== null) {
        return variableTypeStatus;
      }
      if (isVariableReassigned(variable)) {
        return false;
      }
      return isRenderer2Expression(def.node.init, context, sourceCode, visited);
    }
    if (def.type === 'Parameter') {
      return getTypeStatus(def.name, sourceCode) === true;
    }
    return false;
  }

  if (node.type === 'MemberExpression') {
    if (node.object.type !== 'ThisExpression') {
      return false;
    }
    var classNode = findEnclosingClass(node);
    if (!classNode) {
      return false;
    }
    var member = findClassMember(classNode, node.property.name);
    if (!member) {
      return false;
    }
    var memberTypeStatus = getTypeStatus(member, sourceCode);
    if (memberTypeStatus !== null) {
      return memberTypeStatus;
    }
    if (member.type !== 'PropertyDefinition' || !member.value) {
      return false;
    }
    if (hasThisPropertyWrite(classNode, node.property.name)) {
      return false;
    }
    return isRenderer2Expression(member.value, context, sourceCode, visited);
  }

  if (node.type === 'CallExpression') {
    var callee = node.callee;
    return (
      callee.type === 'MemberExpression' &&
      callee.property.name === RENDERER_FACTORY_METHOD_NAME
    );
  }

  return false;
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
        if (isRenderer2Expression(callee.object, context, sourceCode, [])) {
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
