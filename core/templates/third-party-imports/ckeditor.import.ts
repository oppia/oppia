// Copyright 2020 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview This file imports the ckeditor library.
 */

export const loadCkEditor = function (): Promise<void> {
  window.CKEDITOR_BASEPATH = '/third_party/ckeditor/';

  // CKEditor relies on classic script semantics, including the global `this`
  // in a bare function call. Importing it as a module makes that call strict.
  return new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = window.CKEDITOR_BASEPATH + 'ckeditor.js';
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      reject(new Error('Failed to load CKEditor.'));
    };
    document.head.appendChild(script);
  });
};
