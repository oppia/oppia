// Copyright 2023 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview test for insert script service
 */

import {RendererFactory2} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {
  InsertScriptService,
  KNOWN_SCRIPTS,
} from 'services/insert-script.service';

class MockRenderer {
  createElement(tag: string) {
    return document.createElement(tag);
  }
  appendChild(parent: HTMLElement, newChild: HTMLElement) {
    parent.appendChild(newChild);
  }
}

class MockRendererFactory {
  createRenderer() {
    return new MockRenderer();
  }
}

describe('InsertScriptService', () => {
  let insertScriptService: InsertScriptService;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        InsertScriptService,
        {provide: RendererFactory2, useClass: MockRendererFactory},
      ],
    });
    insertScriptService = TestBed.inject(InsertScriptService);
  });

  it('should not reload script if already loaded', (done: DoneFn) => {
    const mockScriptElement = document.createElement('script');
    spyOn(document, 'createElement').and.returnValue(mockScriptElement);
    spyOn(document.body, 'appendChild').and.callFake(node => {
      setTimeout(() => {
        mockScriptElement.onload?.(new Event('load'));
      }, 10);
      return node;
    });

    insertScriptService.loadScript(KNOWN_SCRIPTS.DONORBOX, () => {
      const result = insertScriptService.loadScript(
        KNOWN_SCRIPTS.DONORBOX,
        () => {
          expect(result).toBe(false);
          done();
        }
      );
    });
  });

  it('should not create new script element if script is still loading', (done: DoneFn) => {
    const mockScriptElement = document.createElement('script');
    spyOn(document, 'createElement').and.returnValue(mockScriptElement);
    const appendChildSpy = spyOn(document.body, 'appendChild').and.callFake(
      node => {
        setTimeout(() => {
          mockScriptElement.onload?.(new Event('load'));
        }, 10);
        return node;
      }
    );

    insertScriptService.loadScript(KNOWN_SCRIPTS.DONORBOX, () => {
      expect(insertScriptService.loadScript(KNOWN_SCRIPTS.DONORBOX)).toBe(
        false
      );
      expect(appendChildSpy).toHaveBeenCalledTimes(1);
      done();
    });

    const result = insertScriptService.loadScript(KNOWN_SCRIPTS.DONORBOX);
    expect(result).toBe(true);
    expect(appendChildSpy).toHaveBeenCalledTimes(1);
  });

  it('should handle script load error correctly', (done: DoneFn) => {
    const mockScriptElement = document.createElement('script');

    spyOn(document, 'createElement').and.returnValue(mockScriptElement);

    spyOn(document.body, 'appendChild').and.callFake(node => {
      setTimeout(() => {
        mockScriptElement.onerror?.(new ErrorEvent('error'));
      }, 10);
      return node;
    });

    const result = insertScriptService.loadScript(
      KNOWN_SCRIPTS.DONORBOX,
      () => {
        fail('onLoadCb should not be called when the script fails to load.');
      }
    );

    expect(result).toBe(true);

    setTimeout(() => {
      expect(
        // eslint-disable-next-line dot-notation
        insertScriptService['partiallyLoadedScripts'].has(
          KNOWN_SCRIPTS.DONORBOX
        )
      ).toBe(false);
      done();
    }, 20);
  });

  it('should return false for unknown scripts', () => {
    const mockScriptElement = document.createElement('script');
    spyOn(document, 'createElement').and.returnValue(mockScriptElement);
    spyOn(document.body, 'appendChild').and.callFake(node => node);
    const result = insertScriptService.loadScript(KNOWN_SCRIPTS.UNKNOWN);
    expect(result).toBe(false);
  });

  it('should load TURNSTILE script correctly', (done: DoneFn) => {
    const mockScriptElement = document.createElement('script');

    spyOn(document, 'createElement').and.returnValue(mockScriptElement);
    spyOn(document.body, 'appendChild').and.callFake(node => {
      setTimeout(() => {
        mockScriptElement.onload?.(new Event('load'));
      }, 10);
      return node;
    });

    const result = insertScriptService.loadScript(
      KNOWN_SCRIPTS.TURNSTILE,
      () => {
        expect(mockScriptElement.src).toContain(
          'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
        );
        done();
      }
    );

    expect(result).toBe(true);
  });

  it('should load MATHJAX script correctly', (done: DoneFn) => {
    const mockScriptElement = document.createElement('script');

    spyOn(document, 'createElement').and.returnValue(mockScriptElement);
    spyOn(document.body, 'appendChild').and.callFake(node => {
      setTimeout(() => {
        mockScriptElement.onload?.(new Event('load'));
      }, 10);
      return node;
    });

    const result = insertScriptService.loadScript(KNOWN_SCRIPTS.MATHJAX, () => {
      expect(mockScriptElement.src).toContain(
        '/assets/mathjax/MathJax.js?config=TeX-AMS_SVG'
      );
      done();
    });

    expect(result).toBe(true);
  });

  it('should load PENCILCODE script correctly', (done: DoneFn) => {
    const mockScriptElement = document.createElement('script');

    spyOn(document, 'createElement').and.returnValue(mockScriptElement);
    spyOn(document.body, 'appendChild').and.callFake(node => {
      setTimeout(() => {
        mockScriptElement.onload?.(new Event('load'));
      }, 10);
      return node;
    });

    const result = insertScriptService.loadScript(
      KNOWN_SCRIPTS.PENCILCODE,
      () => {
        expect(mockScriptElement.src).toContain(
          'https://pencilcode.net/lib/pencilcodeembed.js'
        );
        done();
      }
    );

    expect(result).toBe(true);
  });

  it('should insert script into html', (done: DoneFn) => {
    const mockScriptElement = document.createElement('script');
    spyOn(document, 'createElement').and.returnValue(mockScriptElement);
    spyOn(document.body, 'appendChild').and.callFake(node => {
      setTimeout(() => {
        mockScriptElement.onload?.(new Event('load'));
      }, 10);
      return node;
    });
    const result = insertScriptService.loadScript(KNOWN_SCRIPTS.DONORBOX);
    expect(result).toBe(true);
    insertScriptService.loadScript(KNOWN_SCRIPTS.DONORBOX, () => {
      expect(insertScriptService.loadScript(KNOWN_SCRIPTS.DONORBOX)).toBe(
        false
      );
      expect(insertScriptService.loadScript(KNOWN_SCRIPTS.UNKNOWN)).toBe(false);
      done();
    });
  });

  it(
    'should invoke onLoadCb only once when loading a script for the first time',
    (done: DoneFn) => {
      const mockScriptElement = document.createElement('script');
      spyOn(document, 'createElement').and.returnValue(mockScriptElement);
      spyOn(document.body, 'appendChild').and.callFake(node => {
        setTimeout(() => {
          mockScriptElement.onload?.(new Event('load'));
        }, 10);
        return node;
      });
      const onLoadCb = jasmine.createSpy('onLoadCb');

      const result = insertScriptService.loadScript(
        KNOWN_SCRIPTS.DONORBOX,
        onLoadCb
      );
      expect(result).toBe(true);

      setTimeout(() => {
        expect(onLoadCb).toHaveBeenCalledTimes(1);
        done();
      }, 25);
    }
  );
});
