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
    // The service adds listeners to the window and the document, which are
    // shared by all the tests, so they are removed after each test.
    guppyInitializationService.ngOnDestroy();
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

  describe('when the editor may have moved', () => {
    let editorContainer: HTMLElement;
    let helpPanel: HTMLElement;

    beforeEach(() => {
      // Tests in other files can leave a modal open, which leaves this class on
      // the shared page body.
      document.body.classList.remove('modal-open');

      editorContainer = document.createElement('div');
      const editor = document.createElement('div');
      editor.classList.add('guppy-div-learner', 'guppy_inactive');
      editorContainer.appendChild(editor);
      document.body.appendChild(editorContainer);

      helpPanel = document.createElement('div');
      helpPanel.classList.add('guppy_help');
      helpPanel.style.display = 'block';
      document.body.appendChild(helpPanel);

      guppyInitializationService.init('guppy-div-learner', 'placeholder');
    });

    afterEach(() => {
      editorContainer.remove();
      helpPanel.remove();
      document.body.classList.remove('modal-open');
    });

    it('should hide the help panels if the element contains an editor', () => {
      editorContainer.dispatchEvent(new Event('scroll'));

      expect(helpPanel.style.display).toBe('none');
    });

    it('should keep the help panels open if the element has no editor', () => {
      helpPanel.dispatchEvent(new Event('scroll'));

      expect(helpPanel.style.display).toBe('block');
    });

    it('should keep the help panels open if the page itself is scrolled', () => {
      document.dispatchEvent(new Event('scroll'));

      expect(helpPanel.style.display).toBe('block');
    });

    it('should hide the help panels if the page is scrolled behind a modal', () => {
      document.body.classList.add('modal-open');

      document.dispatchEvent(new Event('scroll'));

      expect(helpPanel.style.display).toBe('none');
    });

    it('should hide the help panels if the window is resized', () => {
      window.dispatchEvent(new Event('resize'));

      expect(helpPanel.style.display).toBe('none');
    });

    it('should reopen a hidden help panel at its top', () => {
      helpPanel.style.height = '20px';
      helpPanel.style.overflowY = 'auto';
      const tallContent = document.createElement('div');
      tallContent.style.height = '100px';
      helpPanel.appendChild(tallContent);
      helpPanel.scrollTop = 50;
      expect(helpPanel.scrollTop).toBe(50);

      window.dispatchEvent(new Event('resize'));
      expect(helpPanel.style.display).toBe('none');
      // The scrollTop of a hidden element is always 0, so the panel is shown
      // again before its scroll position is checked.
      helpPanel.style.display = 'block';

      expect(helpPanel.scrollTop).toBe(0);
    });
  });

  it('should add the scroll and resize listeners only once', () => {
    const documentListenerSpy = spyOn(
      document,
      'addEventListener'
    ).and.callThrough();
    const windowListenerSpy = spyOn(
      window,
      'addEventListener'
    ).and.callThrough();

    guppyInitializationService.init('guppy-div-creator', 'placeholder');
    guppyInitializationService.init('guppy-div-creator', 'placeholder');

    expect(
      documentListenerSpy.calls.allArgs().filter(args => args[0] === 'scroll')
        .length
    ).toBe(1);
    expect(
      windowListenerSpy.calls
        .allArgs()
        .filter(args => String(args[0]) === 'resize').length
    ).toBe(1);
  });

  it('should remove the scroll and resize listeners when destroyed', () => {
    const documentAddSpy = spyOn(
      document,
      'addEventListener'
    ).and.callThrough();
    const windowAddSpy = spyOn(window, 'addEventListener').and.callThrough();
    const documentRemoveSpy = spyOn(
      document,
      'removeEventListener'
    ).and.callThrough();
    const windowRemoveSpy = spyOn(
      window,
      'removeEventListener'
    ).and.callThrough();

    guppyInitializationService.init('guppy-div-creator', 'placeholder');
    guppyInitializationService.ngOnDestroy();

    expect(documentRemoveSpy.calls.allArgs()).toContain(
      documentAddSpy.calls.allArgs().find(args => args[0] === 'scroll')
    );
    expect(windowRemoveSpy.calls.allArgs()).toContain(
      windowAddSpy.calls.allArgs().find(args => String(args[0]) === 'resize')
    );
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
