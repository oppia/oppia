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
 * @fileoverview Service for initializing guppy instances.
 */

import {Injectable} from '@angular/core';

import {MathInteractionsService} from 'services/math-interactions.service';
import {
  KNOWN_CSS,
  LazyCssLoaderService,
} from 'services/lazy-css-loader.service';

export class GuppyObject {
  // These properties are initialized using constructor function
  // and we need to do non-null assertion. For more information, see
  // https://github.com/oppia/oppia/wiki/Guide-on-defining-types#ts-7-1
  divId!: string;
  guppyInstance!: Guppy;
  constructor(divId: string, guppyInstance: Guppy) {
    this.divId = divId;
    this.guppyInstance = guppyInstance;
  }
}

@Injectable({
  providedIn: 'root',
})
export class GuppyInitializationService {
  private guppyInstances: GuppyObject[] = [];
  private onScreenKeyboardShown = false;
  static interactionType: string;
  private static allowedVariables: string[] = [];

  constructor(private lazyCssLoaderService: LazyCssLoaderService) {}

  init(
    guppyDivClassName: string,
    placeholderText: string,
    initialValue = ''
  ): void {
    this.onScreenKeyboardShown = false;
    let guppyDivs = document.querySelectorAll<HTMLElement>(
      '.' + guppyDivClassName
    );
    let divId, guppyInstance;
    let mathInteractionsService = new MathInteractionsService();
    // Guppy editors can be rendered on any page that embeds a math
    // interaction or editor, such as the question-suggestion flows and the
    // certificate assessment player. Loading the stylesheet here, before the
    // Guppy instances are created, keeps those pages styled without having to
    // load the CSS on every page root. The loader deduplicates repeated calls.
    this.lazyCssLoaderService.loadCss(KNOWN_CSS.GUPPY);
    for (let i = 0; i < guppyDivs.length; i++) {
      divId = 'guppy_' + Math.floor(Math.random() * 100000000);
      // Dynamically assigns a unique id to the guppy div.
      guppyDivs[i].setAttribute('id', divId);
      // Create a new guppy instance for that div.
      guppyInstance = new Guppy(divId, {});
      this.makeEditorKeyboardAccessible(guppyDivs[i], guppyInstance);

      guppyInstance.configure(
        'empty_content',
        '\\color{grey}{\\small \\text{' + placeholderText + '}}'
      );

      // Initialize it with a value for the creator's view.
      if (initialValue.length !== 0) {
        if (initialValue.indexOf('=') !== -1) {
          let splitByEquals = initialValue.split('=');
          splitByEquals[0] = mathInteractionsService.insertMultiplicationSigns(
            splitByEquals[0]
          );
          splitByEquals[1] = mathInteractionsService.insertMultiplicationSigns(
            splitByEquals[1]
          );
          initialValue = splitByEquals.join('=');
        } else {
          initialValue =
            mathInteractionsService.insertMultiplicationSigns(initialValue);
        }
        initialValue = initialValue.replace(/abs\(/g, 'absolutevalue(');
        initialValue = initialValue.replace(/sqrt\(/g, 'squareroot(');
        guppyInstance.import_text(initialValue);
        guppyInstance.engine.end();
        guppyInstance.render(true);
      }
      this.guppyInstances.push(new GuppyObject(divId, guppyInstance));
    }
  }

  /**
   * Lets keyboard users tab into, type in, and tab out of a Guppy editor.
   * @param guppyDiv - The element that Guppy turned into an editor.
   * @param guppyInstance - The Guppy instance attached to guppyDiv.
   */
  private makeEditorKeyboardAccessible(
    guppyDiv: HTMLElement,
    guppyInstance: Guppy
  ): void {
    // Guppy sets an increasing tabIndex per editor, and any positive value
    // takes the editor out of the normal Tab order.
    guppyDiv.tabIndex = 0;

    // Avoid adding duplicate listeners if init() runs again on this div.
    if (guppyDiv.dataset.keyboardAccessible === 'true') {
      return;
    }
    guppyDiv.dataset.keyboardAccessible = 'true';

    // Guppy only activates on mouse/touch, so also activate on focus.
    guppyDiv.addEventListener('focus', () => {
      if (!guppyDiv.classList.contains('guppy_active')) {
        guppyInstance.activate();
      }
    });

    guppyDiv.addEventListener('keydown', (event: KeyboardEvent) => {
      if (event.key !== 'Tab') {
        return;
      }
      // Guppy's document-level handler swallows Tab while active_guppy is
      // set, and deactivate() does not clear it. Clearing it here, before
      // the event bubbles, lets Tab move focus out of the editor while
      // still reaching ancestors such as a modal's focus trap.
      Guppy.active_guppy = null;
      guppyInstance.deactivate();
    });
  }

  findActiveGuppyObject(): GuppyObject | undefined {
    const activeElement = document.querySelector('.guppy_active');
    const activeId = activeElement ? activeElement.id : null;

    if (activeId) {
      for (let guppyObject of this.guppyInstances) {
        if (guppyObject.divId === activeId) {
          return guppyObject;
        }
      }
    }
  }

  activate(): void {
    if (this.guppyInstances.length === 0) {
      return;
    }
    const mostRecentGuppyObject =
      this.guppyInstances[this.guppyInstances.length - 1];
    mostRecentGuppyObject.guppyInstance.activate();
  }

  getShowOSK(): boolean {
    return this.onScreenKeyboardShown;
  }

  setShowOSK(value: boolean): void {
    this.onScreenKeyboardShown = value;
  }

  getAllowedVariables(): string[] {
    return GuppyInitializationService.allowedVariables;
  }

  setAllowedVariables(allowedVariables: string[]): void {
    GuppyInitializationService.allowedVariables = allowedVariables;
  }
}
