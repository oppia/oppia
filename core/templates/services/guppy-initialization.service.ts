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
  private helpPanelListenersAdded = false;
  static interactionType: string;
  private static allowedVariables: string[] = [];
  // The space left between a help panel and the on-screen keyboard.
  private static readonly HELP_PANEL_MARGIN_PX = 8;
  // A help panel is never made shorter than this, so that it stays readable
  // even when there is very little room above the on-screen keyboard.
  private static readonly HELP_PANEL_MIN_HEIGHT_PX = 80;

  constructor(private lazyCssLoaderService: LazyCssLoaderService) {}

  private hideHelpPanels(): void {
    document
      .querySelectorAll<HTMLElement>('.guppy_help')
      .forEach((helpPanel: HTMLElement) => {
        helpPanel.style.display = 'none';
        // Guppy keeps the panel element when it is closed, so this makes the
        // panel start from the top again the next time it is opened.
        helpPanel.scrollTop = 0;
      });
  }

  // On phones, the on-screen keyboard is drawn on top of everything else, at
  // the bottom of the screen. The help panel opens just below the editor, so
  // the keyboard can cover the lower part of it, and the lines of text that are
  // there can never be scrolled into view. To avoid this, the height of the
  // panel is limited to the space between its top and the keyboard.
  private fitHelpPanelsAboveKeyboard(): void {
    const keyboard = document.querySelector('.oppia-osk-container');
    document
      .querySelectorAll<HTMLElement>('.guppy_help')
      .forEach((helpPanel: HTMLElement) => {
        if (helpPanel.style.display === 'none') {
          return;
        }
        // Remove the limit that was set the last time the panel was opened.
        helpPanel.style.maxHeight = '';
        if (keyboard === null) {
          return;
        }
        const panelRect = helpPanel.getBoundingClientRect();
        const availableHeight =
          keyboard.getBoundingClientRect().top -
          panelRect.top -
          GuppyInitializationService.HELP_PANEL_MARGIN_PX;
        if (availableHeight < panelRect.height) {
          helpPanel.style.maxHeight =
            Math.max(
              availableHeight,
              GuppyInitializationService.HELP_PANEL_MIN_HEIGHT_PX
            ) + 'px';
        }
      });
  }

  // Guppy shows its help panels (opened with the "?" button) at a fixed spot
  // in document.body, just below the editor, and does not update that spot
  // afterwards. If the editor then moves, the panel stays where it was and
  // ends up covering other content. The editor moves when an element that
  // contains it is scrolled (for example, a modal or the exploration editor's
  // preview tab), or when the window is resized and the page layout changes.
  // So the panels are hidden in both cases. Scrolling the page itself is
  // ignored, since the panels move together with the page, and so is
  // scrolling inside a panel.
  private hideHelpPanelsWhenEditorMoves(): void {
    if (this.helpPanelListenersAdded) {
      return;
    }
    window.addEventListener('resize', () => this.hideHelpPanels());
    document.addEventListener(
      'mouseup',
      (event: Event) => {
        const releasedElement = event.target;
        if (
          !(releasedElement instanceof Element) ||
          releasedElement.closest('.guppy-button') === null
        ) {
          return;
        }
        // Guppy opens a panel when the mouse is released over one of its
        // buttons, using a listener on the button itself. The panel is only
        // visible after that listener has run, so its height is adjusted just
        // afterwards.
        setTimeout(() => this.fitHelpPanelsAboveKeyboard());
      },
      // Guppy stops the event from reaching the document, so the listener uses
      // the capture phase in order to see it first.
      true
    );
    document.addEventListener(
      'scroll',
      (event: Event) => {
        const scrolledElement = event.target;
        if (
          !(scrolledElement instanceof Element) ||
          scrolledElement.querySelector('.guppy_active, .guppy_inactive') ===
            null
        ) {
          return;
        }
        this.hideHelpPanels();
      },
      // Scroll events do not bubble, so the listener uses the capture phase in
      // order to receive the scroll events of every element on the page.
      true
    );
    this.helpPanelListenersAdded = true;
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
      this.guppyInstances.push(new GuppyObject(divId, guppyInstance));
    }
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
