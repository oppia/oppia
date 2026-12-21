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

  afterEach(() => {
    // The service adds listeners to the window and the document, which are
    // shared by all the tests, so they are removed after each test.
    guppyInitializationService.ngOnDestroy();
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
});
