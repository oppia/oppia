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
var RENDERER_TYPE_NAME = 'Renderer2';
var RENDERER_FACTORY_TYPE_NAME = 'RendererFactory2';
var RENDERER_FACTORY_METHOD_NAME = 'createRenderer';
var INJECT_FUNCTION_NAME = 'inject';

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

var isNamespaceImport = function (identifier, sourceCode) {
  var variable = findVariable(
    getScopeForNode(identifier, sourceCode),
    identifier.name
  );
  if (!variable || variable.defs.length === 0) {
    return false;
  }
  var def = variable.defs[0];
  return (
    def.type === 'ImportBinding' && def.node.type === 'ImportNamespaceSpecifier'
  );
};

// Returns true only when the type is exactly the named type. Unions and other
// composite types are not accepted because a branch could store a non-matching
// value. A qualified name is accepted only when its left side is an imported
// namespace, so unrelated types such as Foo.Renderer2 are not misclassified.
var isPlainNamedType = function (typeNode, typeName, sourceCode) {
  if (typeNode.type !== 'TSTypeReference') {
    return false;
  }
  var typeNameNode = typeNode.typeName;
  if (typeNameNode.type === 'Identifier') {
    return typeNameNode.name === typeName;
  }
  return (
    typeNameNode.type === 'TSQualifiedName' &&
    typeNameNode.right.name === typeName &&
    typeNameNode.left.type === 'Identifier' &&
    isNamespaceImport(typeNameNode.left, sourceCode)
  );
};

var getTypeAnnotation = function (node) {
  if (node.typeAnnotation) {
    return node.typeAnnotation.typeAnnotation;
  }
  return null;
};

// Returns null when there is no type annotation, true when the annotation is
// the given type, and false for any other annotation.
var getTypeStatusForName = function (node, typeName, sourceCode) {
  var annotation = getTypeAnnotation(node);
  if (!annotation) {
    return null;
  }
  return isPlainNamedType(annotation, typeName, sourceCode);
};

var getTypeStatus = function (node, sourceCode) {
  return getTypeStatusForName(node, RENDERER_TYPE_NAME, sourceCode);
};

var getFactoryTypeStatus = function (node, sourceCode) {
  return getTypeStatusForName(node, RENDERER_FACTORY_TYPE_NAME, sourceCode);
};
// Finds the variable defined in the current scope or any of its nearest parent
// scopes.
// It returns the variable object if found, or null if not found.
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
  var innermostScope = scopeManager.globalScope;
  // Scopes are ordered from outer to inner, so the last scope whose range
  // contains the node is the innermost one.
  scopeManager.scopes.forEach(function (scope) {
    var block = scope.block;
    if (block.range[0] <= node.range[0] && node.range[1] <= block.range[1]) {
      innermostScope = scope;
    }
  });
  return innermostScope;
};

// A variable whose initializer is used for inference must not be reassigned,
// since subsequent writes could store a non-Renderer2 value.
var isVariableReassigned = function (variable) {
  return variable.references.some(function (reference) {
    return reference.isWrite() && !reference.init;
  });
};

// Resolves a computed key expression to a static string when it is a literal
// or a non-reassigned variable initialized with one. Unknown dynamic keys
// return null.
var resolveConstantString = function (node, sourceCode, visited) {
  if (!node || visited.indexOf(node) !== -1) {
    return null;
  }
  visited.push(node);
  if (node.type === 'Literal') {
    if (typeof node.value === 'string' || typeof node.value === 'number') {
      return String(node.value);
    }
    return null;
  }
  if (node.type === 'TemplateLiteral') {
    if (node.expressions.length === 0 && node.quasis.length === 1) {
      return node.quasis[0].value.cooked;
    }
    return null;
  }
  if (
    node.type === 'TSAsExpression' ||
    node.type === 'TSTypeAssertion' ||
    node.type === 'TSNonNullExpression'
  ) {
    return resolveConstantString(node.expression, sourceCode, visited);
  }
  if (node.type === 'Identifier') {
    var variable = findVariable(getScopeForNode(node, sourceCode), node.name);
    if (!variable) {
      return null;
    }
    var def = variable.defs[0];
    if (
      !def ||
      def.type !== 'Variable' ||
      def.node.id.type !== 'Identifier' ||
      isVariableReassigned(variable)
    ) {
      return null;
    }
    return resolveConstantString(def.node.init, sourceCode, visited);
  }
  return null;
};

var getMemberPropertyName = function (memberNode, sourceCode) {
  if (!memberNode.computed) {
    return memberNode.property.type === 'Identifier'
      ? memberNode.property.name
      : null;
  }
  return resolveConstantString(memberNode.property, sourceCode, []);
};

var getMemberKey = function (member, sourceCode) {
  if (!member.computed) {
    if (member.key.type === 'Identifier') {
      return member.key.name;
    }
    if (member.key.type === 'Literal' && typeof member.key.value === 'string') {
      return member.key.value;
    }
    return null;
  }
  return resolveConstantString(member.key, sourceCode, []);
};

var isThisPropertyMember = function (node, propertyName, sourceCode) {
  if (node.type !== 'MemberExpression') {
    return false;
  }
  if (node.object.type !== 'ThisExpression') {
    return false;
  }
  // Private fields cannot alias a public class property, and they use a
  // non-computed member node that getMemberPropertyName does not resolve.
  if (
    !node.computed &&
    node.property &&
    node.property.type === 'PrivateIdentifier'
  ) {
    return false;
  }
  var resolvedName = getMemberPropertyName(node, sourceCode);
  if (resolvedName === null) {
    // An unresolved dynamic key could refer to this property, so invalidate
    // the initializer-based exemption conservatively.
    return true;
  }
  return resolvedName === propertyName;
};

var containsThisPropertyWrite = function (target, propertyName, sourceCode) {
  if (!target) {
    return false;
  }
  if (
    target.type === 'TSAsExpression' ||
    target.type === 'TSTypeAssertion' ||
    target.type === 'TSNonNullExpression'
  ) {
    return containsThisPropertyWrite(
      target.expression,
      propertyName,
      sourceCode
    );
  }
  if (target.type === 'MemberExpression') {
    return isThisPropertyMember(target, propertyName, sourceCode);
  }
  if (target.type === 'ArrayPattern') {
    return target.elements.some(function (element) {
      return containsThisPropertyWrite(element, propertyName, sourceCode);
    });
  }
  if (target.type === 'ObjectPattern') {
    return target.properties.some(function (property) {
      return containsThisPropertyWrite(
        property.type === 'RestElement' ? property.argument : property.value,
        propertyName,
        sourceCode
      );
    });
  }
  if (target.type === 'RestElement') {
    return containsThisPropertyWrite(target.argument, propertyName, sourceCode);
  }
  if (target.type === 'AssignmentPattern') {
    return containsThisPropertyWrite(target.left, propertyName, sourceCode);
  }
  return false;
};

// Returns true when the class assigns to this.<propertyName> anywhere, which
// invalidates inferring the property type from its initializer.
var hasThisPropertyWrite = function (classNode, propertyName, sourceCode) {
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
    // Regular functions have their own `this`, so writes inside them do not
    // affect the class property. Methods and function-valued class fields can
    // run with the instance as `this`, so they are still traversed.
    if (
      node.type === 'FunctionDeclaration' ||
      (node.type === 'FunctionExpression' &&
        node.parent.type !== 'MethodDefinition' &&
        node.parent.type !== 'PropertyDefinition')
    ) {
      return;
    }
    if (
      node.type === 'AssignmentExpression' &&
      containsThisPropertyWrite(node.left, propertyName, sourceCode)
    ) {
      found = true;
      return;
    }
    if (
      (node.type === 'ForInStatement' || node.type === 'ForOfStatement') &&
      containsThisPropertyWrite(node.left, propertyName, sourceCode)
    ) {
      found = true;
      return;
    }
    if (
      node.type === 'UpdateExpression' &&
      isThisPropertyMember(node.argument, propertyName, sourceCode)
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

var findClassMember = function (classNode, propertyName, sourceCode) {
  var members = classNode.body.body;
  for (var i = 0; i < members.length; i++) {
    var member = members[i];
    if (
      member.type === 'PropertyDefinition' &&
      getMemberKey(member, sourceCode) === propertyName
    ) {
      return member;
    }
    if (member.type === 'MethodDefinition' && member.kind === 'constructor') {
      var params = member.value.params;
      for (var j = 0; j < params.length; j++) {
        var param = params[j];
        if (param.type !== 'TSParameterProperty') {
          continue;
        }
        var parameter = param.parameter;
        // A defaulted parameter property is an AssignmentPattern; its name
        // and type annotation live on the left identifier.
        if (
          parameter.type === 'AssignmentPattern' &&
          parameter.left.type === 'Identifier'
        ) {
          parameter = parameter.left;
        }
        if (
          parameter.type === 'Identifier' &&
          parameter.name === propertyName
        ) {
          return parameter;
        }
      }
    }
  }
  return null;
};

var findEnclosingParameter = function (functionNode, identifier) {
  return functionNode.params.find(function (param) {
    return (
      param.range[0] <= identifier.range[0] &&
      identifier.range[1] <= param.range[1]
    );
  });
};

// Finds the top-level object property key or tuple index that binds the given
// identifier. Returns null for nested, rest, computed, or unsupported
// patterns.
var getPatternBindingAccess = function (pattern, bindingNode) {
  if (pattern.type === 'ObjectPattern') {
    for (var i = 0; i < pattern.properties.length; i++) {
      var property = pattern.properties[i];
      if (property.type !== 'Property') {
        continue;
      }
      var value = property.value;
      if (value.type === 'AssignmentPattern') {
        value = value.left;
      }
      if (value === bindingNode) {
        if (property.computed || property.key.type !== 'Identifier') {
          return null;
        }
        return {key: property.key.name};
      }
    }
    return null;
  }
  if (pattern.type === 'ArrayPattern') {
    for (var j = 0; j < pattern.elements.length; j++) {
      var element = pattern.elements[j];
      if (!element) {
        continue;
      }
      if (element.type === 'AssignmentPattern') {
        element = element.left;
      }
      if (element === bindingNode) {
        return {index: j};
      }
    }
    return null;
  }
  return null;
};

// Determines whether a destructured parameter binding is typed as the given
// type. Only simple object type literals and tuple types are handled; other
// annotations are treated as unknown.
var getPatternBindingTypeStatus = function (
  parameter,
  bindingNode,
  typeName,
  sourceCode
) {
  var pattern = parameter;
  if (pattern.type === 'AssignmentPattern') {
    pattern = pattern.left;
  }
  var access = getPatternBindingAccess(pattern, bindingNode);
  if (!access) {
    return null;
  }
  var annotation = getTypeAnnotation(pattern);
  if (pattern.type === 'ObjectPattern') {
    if (!annotation || annotation.type !== 'TSTypeLiteral') {
      return null;
    }
    for (var i = 0; i < annotation.members.length; i++) {
      var member = annotation.members[i];
      if (
        member.type === 'TSPropertySignature' &&
        getMemberKey(member, sourceCode) === access.key
      ) {
        return getTypeStatusForName(member, typeName, sourceCode);
      }
    }
    return null;
  }
  if (!annotation || annotation.type !== 'TSTupleType') {
    return null;
  }
  var elementType = annotation.elementTypes[access.index];
  if (!elementType) {
    return null;
  }
  return isPlainNamedType(elementType, typeName, sourceCode);
};

var getParameterTypeStatus = function (def, typeName, sourceCode) {
  var directStatus = getTypeStatusForName(def.name, typeName, sourceCode);
  if (directStatus !== null) {
    return directStatus;
  }
  var parameter = findEnclosingParameter(def.node, def.name);
  return (
    parameter !== undefined &&
    getPatternBindingTypeStatus(parameter, def.name, typeName, sourceCode) ===
      true
  );
};

var isAngularImportBinding = function (
  identifierNode,
  importedName,
  sourceCode
) {
  if (identifierNode.type !== 'Identifier') {
    return false;
  }
  var variable = findVariable(
    getScopeForNode(identifierNode, sourceCode),
    identifierNode.name
  );
  if (!variable || variable.defs.length === 0) {
    return false;
  }
  var def = variable.defs[0];
  return (
    def.type === 'ImportBinding' &&
    def.node.type === 'ImportSpecifier' &&
    def.node.imported.name === importedName &&
    def.parent.source.value === '@angular/core'
  );
};

var isInjectOfType = function (callNode, typeName, sourceCode) {
  if (
    !isAngularImportBinding(callNode.callee, INJECT_FUNCTION_NAME, sourceCode)
  ) {
    return false;
  }
  if (callNode.arguments.length !== 1) {
    return false;
  }
  return isAngularImportBinding(callNode.arguments[0], typeName, sourceCode);
};

var isRendererFactoryExpression = function (node, sourceCode, visited) {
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
      var variableTypeStatus = getFactoryTypeStatus(def.node.id, sourceCode);
      if (variableTypeStatus !== null) {
        return variableTypeStatus;
      }
      if (isVariableReassigned(variable)) {
        return false;
      }
      return isRendererFactoryExpression(def.node.init, sourceCode, visited);
    }
    if (def.type === 'Parameter') {
      return getParameterTypeStatus(
        def,
        RENDERER_FACTORY_TYPE_NAME,
        sourceCode
      );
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
    var propertyName = getMemberPropertyName(node, sourceCode);
    if (propertyName === null) {
      return false;
    }
    var member = findClassMember(classNode, propertyName, sourceCode);
    if (!member) {
      return false;
    }
    var memberTypeStatus = getFactoryTypeStatus(member, sourceCode);
    if (memberTypeStatus !== null) {
      return memberTypeStatus;
    }
    if (member.type !== 'PropertyDefinition' || !member.value) {
      return false;
    }
    if (hasThisPropertyWrite(classNode, propertyName, sourceCode)) {
      return false;
    }
    return isRendererFactoryExpression(member.value, sourceCode, visited);
  }

  if (node.type === 'CallExpression') {
    return isInjectOfType(node, RENDERER_FACTORY_TYPE_NAME, sourceCode);
  }

  return false;
};

var isRenderer2Expression = function (node, sourceCode, visited) {
  // Checks if the node is null or has already been visited to avoid infinite
  // recursion.
  // If so, it returns false. Otherwise, it adds the node to the visited list and continues checking the type of the node.
  if (!node || visited.indexOf(node) !== -1) {
    return false;
  }
  visited.push(node);
  // If the node is an identifier, it looks up the variable in the current scope and checks its definition.
  // If the definition is a variable, it checks its type status and whether it has been reassigned.
  // If the definition is a parameter, it checks its type status as well.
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
      return isRenderer2Expression(def.node.init, sourceCode, visited);
    }
    if (def.type === 'Parameter') {
      return getParameterTypeStatus(def, RENDERER_TYPE_NAME, sourceCode);
    }
    return false;
  }
  // If the node is a member expression, it checks if the object is a "this" expression and finds the enclosing class.
  // It then retrieves the property name and finds the corresponding class member. If the member has a type status, it returns that status.
  // If the member is a property definition with a value, it checks if there are any writes to "this.<propertyName>" in the class.
  // If not, it recursively checks if the member's value is a Renderer2 expression.
  if (node.type === 'MemberExpression') {
    if (node.object.type !== 'ThisExpression') {
      return false;
    }
    var classNode = findEnclosingClass(node);
    if (!classNode) {
      return false;
    }
    var propertyName = getMemberPropertyName(node, sourceCode);
    if (propertyName === null) {
      return false;
    }
    var member = findClassMember(classNode, propertyName, sourceCode);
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
    if (hasThisPropertyWrite(classNode, propertyName, sourceCode)) {
      return false;
    }
    return isRenderer2Expression(member.value, sourceCode, visited);
  }
  // If the node is a call expression, it checks if it is an inject call of type Renderer2.
  // If not, it checks if the callee is a member expression with the property name "createRenderer" and
  // Recursively checks if the object is a RendererFactory expression.
  if (node.type === 'CallExpression') {
    if (isInjectOfType(node, RENDERER_TYPE_NAME, sourceCode)) {
      return true;
    }
    var callee = node.callee;
    if (
      callee.type !== 'MemberExpression' ||
      callee.computed ||
      callee.property.type !== 'Identifier' ||
      callee.property.name !== RENDERER_FACTORY_METHOD_NAME
    ) {
      return false;
    }
    return isRendererFactoryExpression(callee.object, sourceCode, []);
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
        // Only report calls to methods on objects, not free functions.
        if (callee.type !== 'MemberExpression') {
          return;
        }

        var sourceCode = context.getSourceCode();
        var methodName;
        // Resolve the method name, even if it is a computed property with a constant string key.
        // If the key is dynamic, methodName will be null and the call will not be reported.
        if (callee.computed) {
          methodName = resolveConstantString(callee.property, sourceCode, []);
        } else {
          methodName =
            callee.property.type === 'Identifier' ? callee.property.name : null;
        }
        // Checks if the method name is one of the forbidden DOM manipulation
        // methods. If not, return without reporting an error.
        if (!FORBIDDEN_DOM_MANIPULATION_METHODS.includes(methodName)) {
          return;
        }
        // Checks if it is a Renderer2 expression. If yes, return without
        // reporting an error.
        if (isRenderer2Expression(callee.object, sourceCode, [])) {
          return;
        }

        var normalizedPath = normalizePathSeparators(context.getFilename());
        // Checks if the file path is in the allowlist. If yes, return without
        // reporting an error.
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
        // If the method is forbidden, the receiver is not a Renderer2, and the file is not allowlisted,
        // Report an error with the appropriate message.
        context.report({
          node: callee.property,
          messageId: 'noDirectDomManipulation',
          data: {
            method: methodName,
          },
        });
      },
    };
  },
};
