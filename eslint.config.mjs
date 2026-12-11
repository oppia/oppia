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

import {readFileSync} from 'node:fs';
import js from '@eslint/js';
import angular from '@angular-eslint/eslint-plugin';
import angularTemplate from '@angular-eslint/eslint-plugin-template';
import templateParser from '@angular-eslint/template-parser';
import stylistic from '@stylistic/eslint-plugin';
import typescript from '@typescript-eslint/eslint-plugin';
import parser from '@typescript-eslint/parser';
import prettier from 'eslint-config-prettier';
import unusedImports from 'eslint-plugin-unused-imports';
import oppia from './scripts/linters/custom_eslint_checks/index.js';

const ignores = readFileSync(new URL('./.lintignore', import.meta.url), 'utf8')
  .trim()
  .split(/\r?\n/)
  .map(pattern => (pattern.includes('/') ? pattern : '**/' + pattern));

export default [
  {ignores: [...ignores, '**/.*']},
  {
    files: ['**/*.{js,cjs,mjs,ts}'],
    languageOptions: {parser, sourceType: 'module'},
    linterOptions: {reportUnusedDisableDirectives: 'off'},
    plugins: {
      '@angular-eslint': angular,
      '@stylistic': stylistic,
      '@typescript-eslint': typescript,
      'unused-imports': unusedImports,
      oppia,
    },
    rules: {
      ...js.configs.recommended.rules,
      ...prettier.rules,
      'oppia/constant-declaration': 'error',
      'oppia/comment-style': 'error',
      'oppia/disallow-flags': 'error',
      'oppia/disallow-httpclient': 'error',
      'oppia/import-lodash': 'error',
      'oppia/no-multiple-component': 'error',
      'oppia/no-multiline-disable': 'error',
      'oppia/no-testonly': 'error',
      'oppia/test-message-style': 'error',
      'oppia/no-test-blockers': 'error',
      'oppia/no-bypass-security-phrase': 'error',
      'oppia/no-view-encapsulation-none': 'error',
      'array-bracket-spacing': ['error', 'never'],
      camelcase: [
        'error',
        {
          properties: 'never',
        },
      ],
      'capitalized-comments': [
        'error',
        'always',
        {
          ignorePattern: 'disable-bad-pattern-check|fall-through',
          ignoreConsecutiveComments: true,
        },
      ],
      curly: ['error', 'all'],
      'dot-notation': [
        'error',
        {
          allowKeywords: true,
        },
      ],
      'eol-last': ['error', 'always'],
      eqeqeq: ['error', 'always'],
      'func-style': ['error', 'expression'],
      'key-spacing': 'error',
      'no-compare-neg': 'off',
      'no-console': [
        'error',
        {
          allow: ['error', 'warn'],
        },
      ],
      'no-constant-condition': ['off'],
      'no-empty': [
        'error',
        {
          allowEmptyCatch: true,
        },
      ],
      'no-multi-spaces': ['error'],
      'no-multi-str': ['error'],
      'no-prototype-builtins': 'off',
      'no-redeclare': ['off'],
      'no-restricted-globals': [
        'error',
        'addEventListener',
        'blur',
        'close',
        'closed',
        'confirm',
        'defaultStatus',
        'event',
        'external',
        'defaultstatus',
        'find',
        'focus',
        'frameElement',
        'frames',
        'history',
        'innerHeight',
        'innerWidth',
        'length',
        'location',
        'locationbar',
        'menubar',
        'moveBy',
        'moveTo',
        'name',
        'onblur',
        'onerror',
        'onfocus',
        'onload',
        'onresize',
        'onunload',
        'open',
        'opener',
        'opera',
        'outerHeight',
        'outerWidth',
        'pageXOffset',
        'pageYOffset',
        'parent',
        'print',
        'removeEventListener',
        'resizeBy',
        'resizeTo',
        'screen',
        'screenLeft',
        'screenTop',
        'screenX',
        'screenY',
        'scroll',
        'scrollbars',
        'scrollBy',
        'scrollTo',
        'scrollX',
        'scrollY',
        'self',
        'sessionStorage',
        'status',
        'statusbar',
        'stop',
        'toolbar',
        'top',
      ],
      'no-tabs': 'error',
      'no-useless-escape': 'off',
      'no-whitespace-before-property': 'error',
      'no-trailing-spaces': ['error'],
      'no-undef': ['off'],
      'no-throw-literal': 'error',
      'no-unused-vars': ['off'],
      'one-var': ['off'],
      'padded-blocks': ['error', 'never'],
      quotes: ['off'],
      // The following must be off so that we can enable
      // "@stylistic/semi", which checks semicolons in TS files.
      semi: 'off',
      // The following must be off so that we can enable
      // "@stylistic/no-extra-semi".
      'no-extra-semi': 'off',
      'lines-between-class-members': 'off',
      'semi-spacing': 'error',
      'space-before-blocks': ['error', 'always'],
      'spaced-comment': ['error', 'always'],
      'space-in-parens': ['error', 'never'],
      'space-infix-ops': ['error'],
      'space-unary-ops': [
        'error',
        {
          words: true,
          nonwords: false,
        },
      ],
      'switch-colon-spacing': [
        'error',
        {
          after: true,
          before: false,
        },
      ],
      'unused-imports/no-unused-imports': 'error',
      '@typescript-eslint/no-explicit-any': ['error'],
      '@stylistic/semi': ['error'],
      '@typescript-eslint/no-restricted-types': [
        'error',
        {
          types: {
            String: {message: 'Use string instead.', fixWith: 'string'},
            Number: {message: 'Use number instead.', fixWith: 'number'},
            Boolean: {message: 'Use boolean instead.', fixWith: 'boolean'},
          },
        },
      ],
      '@typescript-eslint/array-type': [
        'error',
        {
          default: 'array',
        },
      ],
      '@typescript-eslint/consistent-type-assertions': ['error'],
      '@typescript-eslint/consistent-type-definitions': ['error', 'interface'],
      '@typescript-eslint/no-non-null-assertion': ['error'],
      '@typescript-eslint/no-non-null-asserted-optional-chain': ['error'],
      '@typescript-eslint/prefer-namespace-keyword': ['error'],
      '@typescript-eslint/triple-slash-reference': ['error'],
      '@typescript-eslint/adjacent-overload-signatures': ['error'],
      '@typescript-eslint/no-extra-non-null-assertion': ['error'],
      '@typescript-eslint/no-misused-new': ['error'],
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          args: 'none',
          caughtErrors: 'none',
          varsIgnorePattern: '^_$',
        },
      ],
      '@typescript-eslint/explicit-module-boundary-types': ['error'],
      '@typescript-eslint/prefer-as-const': ['error'],
      '@typescript-eslint/no-array-constructor': ['error'],
      '@stylistic/no-extra-semi': ['error'],
      '@stylistic/type-annotation-spacing': ['error'],
      'wrap-iife': ['error', 'any'],
      '@stylistic/member-delimiter-style': ['error'],
      '@typescript-eslint/method-signature-style': ['error'],
      '@stylistic/keyword-spacing': [
        'error',
        {
          before: true,
          after: true,
        },
      ],
      '@stylistic/comma-spacing': [
        'error',
        {
          before: false,
          after: true,
        },
      ],
      '@stylistic/quotes': [
        'error',
        'single',
        {
          avoidEscape: true,
        },
      ],
      'no-dupe-class-members': 'off',
      '@typescript-eslint/no-dupe-class-members': ['error'],
      '@typescript-eslint/no-namespace': ['error'],
    },
  },
  {
    // We exclude test files from dependency injection format checks because
    // they are never minified. Also, we exclude no-loss-of-precision check as
    // it is only relevant for non-test files, since when running
    // frontend tests there is no loss of precision.
    files: ['**/*Spec.js', '**/*.spec.ts'],
    rules: {
      'no-loss-of-precision': 'off',
    },
  },
  {
    files: ['**/*.js', '**/*.ts'],
    ignores: [
      '**/complete.spec.ts',
      '**/student.spec.ts',
      '**/teacher.spec.ts',
    ],
    rules: {
      'oppia/no-to-throw': 'error',
    },
  },
  {
    // We exclude spec files from the no-testonly check.
    files: ['**/*spec.js', '**/*spec.ts'],
    rules: {
      'oppia/no-testonly': 'off',
    },
  },
  {
    files: ['**/*.js', '**/*.ts'],
    ignores: [
      '**/Polyfills.ts',
      '**/ck-editor-copy-content.service.spec.ts',
      '**/mathjax.directive.ts',
      '**/math-expression-content-editor.component.ts',
      'core/tests/*',
    ],
    rules: {
      'oppia/no-inner-html': 'error',
    },
  },
  {
    files: ['**/*.js', '**/*.ts'],
    ignores: ['core/tests/**'],
    rules: {
      'oppia/no-relative-import': 'error',
    },
  },
  {
    files: ['**/*.ts'],
    rules: {
      '@angular-eslint/component-class-suffix': 'warn',
      '@angular-eslint/contextual-lifecycle': 'error',
      '@angular-eslint/directive-class-suffix': 'error',
      '@angular-eslint/no-empty-lifecycle-method': 'warn',
      '@angular-eslint/no-input-rename': 'error',
      '@angular-eslint/no-inputs-metadata-property': 'error',
      '@angular-eslint/no-output-native': 'warn',
      '@angular-eslint/no-output-on-prefix': 'warn',
      '@angular-eslint/no-output-rename': 'error',
      '@angular-eslint/no-outputs-metadata-property': 'error',
      '@angular-eslint/use-lifecycle-interface': 'warn',
      '@angular-eslint/use-pipe-transform-interface': 'error',
      '@angular-eslint/component-selector': [
        'warn',
        {
          type: 'element',
          prefix: 'oppia',
          style: 'kebab-case',
        },
      ],
      '@angular-eslint/directive-selector': [
        'warn',
        {
          type: 'attribute',
          prefix: 'oppia',
          style: 'camelCase',
        },
      ],
    },
  },
  {
    languageOptions: {parser: templateParser},
    plugins: {'@angular-eslint/template': angularTemplate},
    rules: {'@angular-eslint/template/banana-in-box': 'error'},
    files: ['**/*.component.html', '**/*.directive.html'],
  },
];
