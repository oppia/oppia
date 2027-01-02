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
  // The latest Guppy instance created for each div, so that re-initializing
  // a div doesn't add another focus listener to it.
  private guppyInstanceForDiv = new WeakMap<HTMLElement, Guppy>();
  private onScreenKeyboardShown = false;
  static interactionType: string;
  private static allowedVariables: string[] = [];
  private static tabKeyListenerIsAdded = false;

  constructor(private lazyCssLoaderService: LazyCssLoaderService) {}

  /**
   * Creates a Guppy editor in each div with the given class name.
   *
   * @param guppyDivClassName - Class name of the divs to render Guppy into.
   * @param placeholderText - Text shown while the editor is empty. It is
   *   rendered by KaTeX, so it may contain LaTeX escaping.
   * @param initialValue - Expression to prefill the editor with.
   * @param ariaLabel - Plain-text accessible name read out by screen
   *   readers. Defaults to placeholderText. Callers whose placeholder may
   *   contain LaTeX escaping should pass the unescaped text here.
   */
  init(
    guppyDivClassName: string,
    placeholderText: string,
    initialValue = '',
    ariaLabel = placeholderText
  ): void {
    this.onScreenKeyboardShown = false;
    let guppyDivs = document.querySelectorAll('.' + guppyDivClassName);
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
      // Guppy renders into a plain div, so screen readers like NVDA stay in
      // browse mode and swallow letter and top-row digit keys. A named
      // textbox makes them switch to focus mode and pass keys through. We
      // avoid contenteditable since Guppy's Mousetrap ignores keys there.
      guppyDivs[i].setAttribute('role', 'textbox');
      // An empty aria-label gives the textbox no accessible name, so the
      // attribute is left off in that case instead of being set to ''.
      if (ariaLabel.trim().length > 0) {
        guppyDivs[i].setAttribute('aria-label', ariaLabel);
      } else {
        guppyDivs[i].removeAttribute('aria-label');
      }
      // Create a new guppy instance for that div.
      guppyInstance = new Guppy(divId, {});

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
      const guppyDiv = guppyDivs[i];
      if (guppyDiv instanceof HTMLElement) {
        this.makeEditorKeyboardAccessible(guppyDiv, guppyInstance);
      }
      this.guppyInstances.push(new GuppyObject(divId, guppyInstance));
    }
  }

  // Guppy uses a positive tabindex, which skips the normal tab order. Also
  // re-activate the editor when it is tabbed back into (#27768).
  private makeEditorKeyboardAccessible(
    guppyDiv: HTMLElement,
    guppyInstance: Guppy
  ): void {
    const divIsInitialized = this.guppyInstanceForDiv.has(guppyDiv);
    this.guppyInstanceForDiv.set(guppyDiv, guppyInstance);
    if (divIsInitialized) {
      return;
    }
    guppyDiv.tabIndex = 0;
    guppyDiv.addEventListener('focus', () => {
      const focusedGuppy = this.guppyInstanceForDiv.get(guppyDiv);
      if (!focusedGuppy || Guppy.active_guppy === focusedGuppy) {
        return;
      }
      // Guppy's activate() doesn't deactivate the previous editor.
      if (Guppy.active_guppy) {
        Guppy.active_guppy.deactivate();
      }
      focusedGuppy.activate();
    });
    GuppyInitializationService.letTabKeyLeaveGuppy();
  }

  // Guppy cancels Tab while an editor is active, trapping focus (#27768).
  // Deactivate the editor first so Tab moves focus as usual.
  private static letTabKeyLeaveGuppy(): void {
    if (GuppyInitializationService.tabKeyListenerIsAdded) {
      return;
    }
    document.addEventListener(
      'keydown',
      (event: KeyboardEvent) => {
        // Ignore shortcuts like Ctrl+Tab that switch browser tabs, and guard
        // against Guppy being undefined (for example, in unit tests where
        // another spec removes window.Guppy).
        if (
          event.key !== 'Tab' ||
          event.ctrlKey ||
          event.altKey ||
          event.metaKey ||
          typeof Guppy === 'undefined' ||
          !Guppy.active_guppy
        ) {
          return;
        }
        Guppy.active_guppy.deactivate();
        Guppy.active_guppy = null;
      },
      true
    );
    GuppyInitializationService.tabKeyListenerIsAdded = true;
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
