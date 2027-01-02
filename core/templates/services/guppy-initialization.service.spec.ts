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
  static active_guppy: MockGuppy | null = null;
  static event(name: string, handler: Function): void {
    handler({focused: true});
  }

  static configure(name: string, val: Object): void {}
  static remove_global_symbol(symbol: string): void {}
  static add_global_symbol(name: string, symbol: Object): void {}
}

describe('GuppyInitializationService', () => {
  let guppyInitializationService: GuppyInitializationService;
  let lazyCssLoaderService: LazyCssLoaderService;
  let originalGuppy: Guppy | undefined;

  beforeEach(() => {
    guppyInitializationService = TestBed.inject(GuppyInitializationService);
    lazyCssLoaderService = TestBed.inject(LazyCssLoaderService);
    originalGuppy = (window as {Guppy?: Guppy}).Guppy;
    window.Guppy = MockGuppy as unknown as Guppy;
  });

  let createdGuppyDivs: HTMLElement[] = [];

  const addGuppyDiv = (className: string): HTMLElement => {
    const guppyDiv = document.createElement('div');
    guppyDiv.classList.add(className);
    document.body.appendChild(guppyDiv);
    createdGuppyDivs.push(guppyDiv);
    return guppyDiv;
  };

  afterEach(() => {
    MockGuppy.active_guppy = null;
    if (originalGuppy === undefined) {
      delete (window as {Guppy?: Guppy}).Guppy;
    } else {
      window.Guppy = originalGuppy;
    }
    createdGuppyDivs.forEach(guppyDiv => guppyDiv.remove());
    createdGuppyDivs = [];
    document
      .querySelectorAll('.guppy-div-creator')
      .forEach(guppyDiv => guppyDiv.remove());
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

  it('should mark the guppy divs as named textboxes for screen readers', function () {
    let mockDocument = document.createElement('div');
    mockDocument.classList.add('guppy-div-creator', 'guppy_active');
    document.body.insertAdjacentHTML('beforeend', mockDocument.outerHTML);

    guppyInitializationService.init('guppy-div-creator', 'placeholder', 'x');

    let guppyDivs = document.querySelectorAll('.guppy-div-creator');
    expect(guppyDivs.length).toBeGreaterThan(0);
    for (let i = 0; i < guppyDivs.length; i++) {
      expect(guppyDivs[i].getAttribute('role')).toBe('textbox');
      expect(guppyDivs[i].getAttribute('aria-label')).toBe('placeholder');
    }
  });

  it('should use the given aria label instead of the placeholder', function () {
    let mockDocument = document.createElement('div');
    mockDocument.classList.add('guppy-div-label-test');
    document.body.insertAdjacentHTML('beforeend', mockDocument.outerHTML);

    guppyInitializationService.init(
      'guppy-div-label-test',
      '\\verb|5% of 20|',
      '',
      '5% of 20'
    );

    let guppyDiv = document.querySelector('.guppy-div-label-test');
    expect(guppyDiv?.getAttribute('aria-label')).toBe('5% of 20');
    guppyDiv?.remove();
  });

  it('should not set an empty aria label', function () {
    let mockDocument = document.createElement('div');
    mockDocument.classList.add('guppy-div-empty-label-test');
    mockDocument.setAttribute('aria-label', 'stale label');
    document.body.insertAdjacentHTML('beforeend', mockDocument.outerHTML);

    guppyInitializationService.init('guppy-div-empty-label-test', '  ');

    let guppyDiv = document.querySelector('.guppy-div-empty-label-test');
    expect(guppyDiv?.getAttribute('role')).toBe('textbox');
    expect(guppyDiv?.hasAttribute('aria-label')).toBeFalse();
    guppyDiv?.remove();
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

  it('should keep the guppy divs in the normal tab order', () => {
    const guppyDiv = addGuppyDiv('guppy-div-tab-order');

    guppyInitializationService.init('guppy-div-tab-order', 'placeholder');

    expect(guppyDiv.tabIndex).toBe(0);
  });

  it('should deactivate the active guppy div when tab is pressed', () => {
    addGuppyDiv('guppy-div-tab-out');
    guppyInitializationService.init('guppy-div-tab-out', 'placeholder');
    MockGuppy.active_guppy = new MockGuppy('guppy-div-tab-out', {});
    const deactivateSpy = spyOn(MockGuppy.prototype, 'deactivate');

    document.body.dispatchEvent(
      new KeyboardEvent('keydown', {key: 'Tab', bubbles: true})
    );

    expect(deactivateSpy).toHaveBeenCalled();
    expect(MockGuppy.active_guppy).toBeNull();
  });

  it('should not deactivate the active guppy div for other keys', () => {
    addGuppyDiv('guppy-div-other-key');
    guppyInitializationService.init('guppy-div-other-key', 'placeholder');
    MockGuppy.active_guppy = new MockGuppy('guppy-div-other-key', {});
    const deactivateSpy = spyOn(MockGuppy.prototype, 'deactivate');

    document.body.dispatchEvent(
      new KeyboardEvent('keydown', {key: 'x', bubbles: true})
    );

    expect(deactivateSpy).not.toHaveBeenCalled();
    expect(MockGuppy.active_guppy).not.toBeNull();
  });

  it('should not deactivate the active guppy div for ctrl, alt or meta + tab', () => {
    addGuppyDiv('guppy-div-modifier-tab');
    guppyInitializationService.init('guppy-div-modifier-tab', 'placeholder');
    MockGuppy.active_guppy = new MockGuppy('guppy-div-modifier-tab', {});
    const deactivateSpy = spyOn(MockGuppy.prototype, 'deactivate');

    for (const modifier of ['ctrlKey', 'altKey', 'metaKey']) {
      document.body.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Tab',
          [modifier]: true,
          bubbles: true,
        })
      );
    }

    expect(deactivateSpy).not.toHaveBeenCalled();
    expect(MockGuppy.active_guppy).not.toBeNull();
  });

  it('should do nothing when tab is pressed and no guppy div is active', () => {
    addGuppyDiv('guppy-div-none-active');
    guppyInitializationService.init('guppy-div-none-active', 'placeholder');
    const deactivateSpy = spyOn(MockGuppy.prototype, 'deactivate');

    document.body.dispatchEvent(
      new KeyboardEvent('keydown', {key: 'Tab', bubbles: true})
    );

    expect(deactivateSpy).not.toHaveBeenCalled();
  });

  it('should activate the guppy div when it receives focus', () => {
    const guppyDiv = addGuppyDiv('guppy-div-focus');
    guppyInitializationService.init('guppy-div-focus', 'placeholder');
    const activateSpy = spyOn(MockGuppy.prototype, 'activate');

    guppyDiv.dispatchEvent(new FocusEvent('focus'));

    expect(activateSpy).toHaveBeenCalled();
  });

  it('should not activate the guppy div again if it is already active', () => {
    const guppyDiv = addGuppyDiv('guppy-div-already-active');
    guppyInitializationService.init('guppy-div-already-active', 'placeholder');
    const activateSpy = spyOn(MockGuppy.prototype, 'activate').and.callFake(
      function (this: MockGuppy) {
        MockGuppy.active_guppy = this;
      }
    );

    guppyDiv.dispatchEvent(new FocusEvent('focus'));
    guppyDiv.dispatchEvent(new FocusEvent('focus'));

    expect(activateSpy).toHaveBeenCalledTimes(1);
  });

  it('should deactivate the previously active guppy div when another one is focused', () => {
    const guppyDiv = addGuppyDiv('guppy-div-switch');
    guppyInitializationService.init('guppy-div-switch', 'placeholder');
    MockGuppy.active_guppy = new MockGuppy('another-guppy-div', {});
    const deactivateSpy = spyOn(MockGuppy.prototype, 'deactivate');
    const activateSpy = spyOn(MockGuppy.prototype, 'activate');

    guppyDiv.dispatchEvent(new FocusEvent('focus'));

    expect(deactivateSpy).toHaveBeenCalledBefore(activateSpy);
    expect(activateSpy).toHaveBeenCalled();
  });

  it('should not add another focus listener when a guppy div is initialized again', () => {
    const guppyDiv = addGuppyDiv('guppy-div-init-again');
    guppyInitializationService.init('guppy-div-init-again', 'placeholder');
    const configureSpy = spyOn(MockGuppy.prototype, 'configure');
    guppyInitializationService.init('guppy-div-init-again', 'placeholder');
    const latestGuppy = configureSpy.calls.mostRecent().object;
    const activateSpy = spyOn(MockGuppy.prototype, 'activate');

    guppyDiv.dispatchEvent(new FocusEvent('focus'));

    expect(activateSpy).toHaveBeenCalledTimes(1);
    expect(activateSpy.calls.mostRecent().object).toBe(latestGuppy);
  });

  it('should do nothing when activate is called with no guppy instances', function () {
    expect(() => {
      guppyInitializationService.activate();
    }).not.toThrowError();
  });

  it('should do nothing when tab is pressed and Guppy is undefined', () => {
    addGuppyDiv('guppy-div-undefined-guppy');
    guppyInitializationService.init('guppy-div-undefined-guppy', 'placeholder');
    delete (window as {Guppy?: Guppy}).Guppy;

    expect(() => {
      document.body.dispatchEvent(
        new KeyboardEvent('keydown', {key: 'Tab', bubbles: true})
      );
    }).not.toThrowError();
  });
});
