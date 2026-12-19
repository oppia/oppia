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
 * @fileoverview Unit test for GuppyInitializationService
 */

import {TestBed} from '@angular/core/testing';

import {
  KNOWN_CSS,
  LazyCssLoaderService,
} from 'services/lazy-css-loader.service';
import {GuppyInitializationService} from 'services/guppy-initialization.service';

class MockGuppy {
  constructor(id: string, config: Object) {}

  engine = {
    end: () => {},
  };

  render(): void {}
  import_text(): void {}
  asciimath(): string {
    return 'Dummy value';
  }
  activate(): void {}
  deactivate(): void {}

  configure(name: string, val: Object): void {}
  static event(name: string, handler: Function): void {
    handler({focused: true});
  }

  static configure(name: string, val: Object): void {}
  static remove_global_symbol(symbol: string): void {}
  static add_global_symbol(name: string, symbol: Object): void {}
  static active_guppy: Object | null = null;
}

describe('GuppyInitializationService', () => {
  let guppyInitializationService: GuppyInitializationService;
  let lazyCssLoaderService: LazyCssLoaderService;

  beforeEach(() => {
    guppyInitializationService = TestBed.inject(GuppyInitializationService);
    lazyCssLoaderService = TestBed.inject(LazyCssLoaderService);
    window.Guppy = MockGuppy as unknown as Guppy;
  });

  it('should lazy load guppy css before creating guppy instances', () => {
    const loadCssSpy = spyOn(lazyCssLoaderService, 'loadCss');
    let mockDocument = document.createElement('div');
    mockDocument.classList.add('guppy-div-creator', 'guppy_active');
    document.body.insertAdjacentHTML('beforeend', mockDocument.outerHTML);

    guppyInitializationService.init('guppy-div-creator', 'placeholder', 'x');

    expect(loadCssSpy).toHaveBeenCalledWith(KNOWN_CSS.GUPPY);
  });

  it('should assign a random id to the guppy divs', function () {
    let mockDocument = document.createElement('div');
    mockDocument.classList.add('guppy-div-creator', 'guppy_active');
    document.body.insertAdjacentHTML('beforeend', mockDocument.outerHTML);

    const guppySpy = spyOn(MockGuppy.prototype, 'configure');
    guppyInitializationService.init('guppy-div-creator', 'placeholder', 'x=y');

    expect(guppySpy).toHaveBeenCalledWith(
      'empty_content',
      '\\color{grey}{\\small \\text{placeholder}}'
    );

    let guppyDivs = document.querySelectorAll('.guppy-div-creator');
    for (let i = 0; i < guppyDivs.length; i++) {
      expect(guppyDivs[i].getAttribute('id')).toMatch(/guppy_[0-9]{1,8}/);
    }
  });

  it('should find active guppy div', function () {
    let mockDocument = document.createElement('div');
    mockDocument.classList.add('guppy-div-creator', 'guppy_active');
    document.body.insertAdjacentHTML('beforeend', mockDocument.outerHTML);

    guppyInitializationService.init('guppy-div-creator', 'placeholder', 'x');

    expect(guppyInitializationService.findActiveGuppyObject()).not.toBe(
      undefined
    );
  });

  it('should correctly change and get the value of showOSK var', function () {
    guppyInitializationService.setShowOSK(true);
    expect(guppyInitializationService.getShowOSK()).toBe(true);
    guppyInitializationService.setShowOSK(false);
    expect(guppyInitializationService.getShowOSK()).toBe(false);
  });

  it('should activate the most recent guppy instance', function () {
    let mockDocument = document.createElement('div');
    mockDocument.classList.add('guppy-div-creator', 'guppy_active');
    document.body.insertAdjacentHTML('beforeend', mockDocument.outerHTML);

    guppyInitializationService.init('guppy-div-creator', 'placeholder', 'x');

    const activateSpy = spyOn(MockGuppy.prototype, 'activate');
    guppyInitializationService.activate();

    expect(activateSpy).toHaveBeenCalled();
  });

  it('should do nothing when activate is called with no guppy instances', function () {
    expect(() => {
      guppyInitializationService.activate();
    }).not.toThrowError();
  });

  describe('keyboard accessibility', () => {
    let guppyDiv: HTMLElement;

    beforeEach(() => {
      guppyDiv = document.createElement('div');
      guppyDiv.classList.add('guppy-div-keyboard-test');
      // Simulates the positive tabIndex that Guppy sets.
      guppyDiv.tabIndex = 3;
      document.body.appendChild(guppyDiv);
    });

    afterEach(() => {
      guppyDiv.remove();
    });

    it('should put guppy editors in the normal tab order', () => {
      guppyInitializationService.init('guppy-div-keyboard-test', 'placeholder');

      expect(guppyDiv.tabIndex).toBe(0);
    });

    it('should activate the editor when it receives keyboard focus', () => {
      const activateSpy = spyOn(MockGuppy.prototype, 'activate');
      guppyInitializationService.init('guppy-div-keyboard-test', 'placeholder');

      guppyDiv.dispatchEvent(new FocusEvent('focus'));

      expect(activateSpy).toHaveBeenCalledTimes(1);
    });

    it('should not activate the editor again if it is already active', () => {
      const activateSpy = spyOn(MockGuppy.prototype, 'activate');
      guppyInitializationService.init('guppy-div-keyboard-test', 'placeholder');
      guppyDiv.classList.add('guppy_active');

      guppyDiv.dispatchEvent(new FocusEvent('focus'));

      expect(activateSpy).not.toHaveBeenCalled();
    });

    it('should let the tab key move focus out of the editor', () => {
      const deactivateSpy = spyOn(MockGuppy.prototype, 'deactivate');
      // Mimics Guppy's document-level handler, which cancels Tab while an
      // editor is active.
      const guppyTabHandler = (e: KeyboardEvent) => {
        if (Guppy.active_guppy !== null) {
          e.preventDefault();
        }
      };
      // Stands in for an ancestor that listens for Tab, such as a modal's
      // focus trap.
      const ancestorKeydownSpy = jasmine.createSpy('ancestorKeydown');
      document.addEventListener('keydown', guppyTabHandler);
      document.body.addEventListener('keydown', ancestorKeydownSpy);
      guppyInitializationService.init('guppy-div-keyboard-test', 'placeholder');
      Guppy.active_guppy = {};

      const tabEvent = new KeyboardEvent('keydown', {
        key: 'Tab',
        bubbles: true,
        cancelable: true,
      });
      guppyDiv.dispatchEvent(tabEvent);
      document.removeEventListener('keydown', guppyTabHandler);
      document.body.removeEventListener('keydown', ancestorKeydownSpy);

      expect(deactivateSpy).toHaveBeenCalledTimes(1);
      expect(Guppy.active_guppy).toBeNull();
      expect(ancestorKeydownSpy).toHaveBeenCalled();
      expect(tabEvent.defaultPrevented).toBe(false);
    });

    it('should leave keys other than tab to guppy', () => {
      const deactivateSpy = spyOn(MockGuppy.prototype, 'deactivate');
      const documentKeydownSpy = jasmine.createSpy('documentKeydown');
      document.addEventListener('keydown', documentKeydownSpy);
      guppyInitializationService.init('guppy-div-keyboard-test', 'placeholder');
      const activeGuppy = {};
      Guppy.active_guppy = activeGuppy;

      guppyDiv.dispatchEvent(
        new KeyboardEvent('keydown', {key: 'x', bubbles: true})
      );
      document.removeEventListener('keydown', documentKeydownSpy);

      expect(deactivateSpy).not.toHaveBeenCalled();
      expect(Guppy.active_guppy).toBe(activeGuppy);
      expect(documentKeydownSpy).toHaveBeenCalled();
    });

    it('should not add duplicate listeners when initialized again', () => {
      const activateSpy = spyOn(MockGuppy.prototype, 'activate');
      guppyInitializationService.init('guppy-div-keyboard-test', 'placeholder');
      guppyInitializationService.init('guppy-div-keyboard-test', 'placeholder');

      guppyDiv.dispatchEvent(new FocusEvent('focus'));

      expect(activateSpy).toHaveBeenCalledTimes(1);
    });
  });
});
