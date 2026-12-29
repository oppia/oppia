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

import {Injectable, OnDestroy} from '@angular/core';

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
export class GuppyInitializationService implements OnDestroy {
  private guppyInstances: GuppyObject[] = [];
  // The latest Guppy instance created for each div, so that re-initializing
  // a div doesn't add another focus listener to it.
  private guppyInstanceForDiv = new WeakMap<HTMLElement, Guppy>();
  private onScreenKeyboardShown = false;
  private helpPanelListenersAdded = false;
  static interactionType: string;
  private static allowedVariables: string[] = [];
  private static tabKeyListenerIsAdded = false;

  constructor(private lazyCssLoaderService: LazyCssLoaderService) {}

  private hideHelpPanels(): void {
    document
      .querySelectorAll<HTMLElement>('.guppy_help')
      .forEach((helpPanel: HTMLElement) => {
        // The scroll position can't be changed once the panel is hidden.
        helpPanel.scrollTop = 0;
        helpPanel.style.display = 'none';
      });
  }

  // The listeners are kept in fields so that ngOnDestroy can remove them.
  private readonly hideHelpPanelsOnResize = (): void => {
    this.hideHelpPanels();
  };

  private readonly hideHelpPanelsOnScroll = (event: Event): void => {
    const scrolledElement = event.target;
    if (scrolledElement === document) {
      // A panel moves with the page, so it stays under its editor when the
      // page is scrolled. A modal does not move with the page, though, so the
      // panel is hidden if a modal is open.
      if (document.body.classList.contains('modal-open')) {
        this.hideHelpPanels();
      }
      return;
    }
    if (
      !(scrolledElement instanceof Element) ||
      scrolledElement.querySelector('.guppy_active, .guppy_inactive') === null
    ) {
      return;
    }
    this.hideHelpPanels();
  };

  // Guppy positions a help panel only once, when it is opened, so the panel is
  // hidden if its editor moves afterwards.
  private hideHelpPanelsWhenEditorMoves(): void {
    if (this.helpPanelListenersAdded) {
      return;
    }
    window.addEventListener('resize', this.hideHelpPanelsOnResize);
    // Scroll events do not bubble, so they are caught in the capture phase.
    document.addEventListener('scroll', this.hideHelpPanelsOnScroll, true);
    this.helpPanelListenersAdded = true;
  }

  ngOnDestroy(): void {
    window.removeEventListener('resize', this.hideHelpPanelsOnResize);
    document.removeEventListener('scroll', this.hideHelpPanelsOnScroll, true);
    this.helpPanelListenersAdded = false;
  }

  init(
    guppyDivClassName: string,
    placeholderText: string,
    initialValue = ''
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
    this.hideHelpPanelsWhenEditorMoves();
    for (let i = 0; i < guppyDivs.length; i++) {
      divId = 'guppy_' + Math.floor(Math.random() * 100000000);
      // Dynamically assigns a unique id to the guppy div.
      guppyDivs[i].setAttribute('id', divId);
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
