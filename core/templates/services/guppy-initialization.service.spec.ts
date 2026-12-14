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

  configure(name: string, val: Object): void {}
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

  describe('when the editor may have moved', () => {
    let editorContainer: HTMLElement;
    let helpPanel: HTMLElement;

    beforeEach(() => {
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

    it('should hide the help panels if the window is resized', () => {
      window.dispatchEvent(new Event('resize'));

      expect(helpPanel.style.display).toBe('none');
    });

    it('should scroll a hidden help panel back to its top', () => {
      helpPanel.style.height = '20px';
      helpPanel.style.overflowY = 'auto';
      const tallContent = document.createElement('div');
      tallContent.style.height = '100px';
      helpPanel.appendChild(tallContent);
      helpPanel.scrollTop = 50;
      expect(helpPanel.scrollTop).toBe(50);

      window.dispatchEvent(new Event('resize'));

      expect(helpPanel.scrollTop).toBe(0);
    });
  });

  describe('when a help panel is opened', () => {
    let keyboard: HTMLElement;
    let helpPanel: HTMLElement;
    let helpButton: HTMLElement;

    const releaseMouseOnHelpButton = async (): Promise<void> => {
      helpButton.dispatchEvent(new Event('mouseup', {bubbles: true}));
      // The panel height is adjusted just after the event has been handled.
      await new Promise(resolve => setTimeout(resolve));
    };

    beforeEach(() => {
      keyboard = document.createElement('div');
      keyboard.classList.add('oppia-osk-container');
      keyboard.style.position = 'fixed';
      keyboard.style.top = '300px';
      keyboard.style.height = '100px';
      document.body.appendChild(keyboard);

      helpPanel = document.createElement('div');
      helpPanel.classList.add('guppy_help');
      helpPanel.style.position = 'absolute';
      helpPanel.style.top = '50px';
      helpPanel.style.height = '500px';
      helpPanel.style.display = 'block';
      document.body.appendChild(helpPanel);

      helpButton = document.createElement('div');
      helpButton.classList.add('guppy-button', 'help');
      document.body.appendChild(helpButton);

      guppyInitializationService.init('guppy-div-learner', 'placeholder');
    });

    afterEach(() => {
      keyboard.remove();
      helpPanel.remove();
      helpButton.remove();
    });

    it('should limit its height to the space above the keyboard', async () => {
      await releaseMouseOnHelpButton();

      // The keyboard starts at 300px, the panel at 50px, and 8px are left
      // between them.
      expect(helpPanel.style.maxHeight).toBe('242px');
    });

    it('should not shorten the panel if it fits above the keyboard', async () => {
      helpPanel.style.height = '100px';

      await releaseMouseOnHelpButton();

      expect(helpPanel.style.maxHeight).toBe('');
    });

    it('should not shorten the panel if there is no keyboard', async () => {
      keyboard.remove();

      await releaseMouseOnHelpButton();

      expect(helpPanel.style.maxHeight).toBe('');
    });

    it('should remove an earlier limit when the keyboard is gone', async () => {
      await releaseMouseOnHelpButton();
      expect(helpPanel.style.maxHeight).toBe('242px');

      keyboard.remove();
      await releaseMouseOnHelpButton();

      expect(helpPanel.style.maxHeight).toBe('');
    });

    it('should keep the panel readable when there is little room', async () => {
      helpPanel.style.top = '290px';

      await releaseMouseOnHelpButton();

      expect(helpPanel.style.maxHeight).toBe('80px');
    });

    it('should not change closed panels', async () => {
      helpPanel.style.display = 'none';

      await releaseMouseOnHelpButton();

      expect(helpPanel.style.maxHeight).toBe('');
    });

    it('should ignore mouse events outside of the Guppy buttons', async () => {
      document.body.dispatchEvent(new Event('mouseup', {bubbles: true}));
      await new Promise(resolve => setTimeout(resolve));

      expect(helpPanel.style.maxHeight).toBe('');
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
});
