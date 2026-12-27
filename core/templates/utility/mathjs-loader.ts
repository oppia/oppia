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
 * @fileoverview Utility for loading the mathjs library when it is first used.
 */

type Mathjs = typeof import('third-party-imports/mathjs.import');

/**
 * Returns the mathjs functions that Oppia uses. Starting up mathjs blocks the
 * main thread, and the modules that use it are part of nearly every page, so
 * this is done on the first call and not when the page loads.
 */
export const getMathjs = (): Mathjs =>
  require('third-party-imports/mathjs.import');
