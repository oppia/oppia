// Copyright 2014 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Service to wrap the window object.
 *
 * In the browser this simply returns the global `window`. On the server there
 * is no global `window`, so the service builds a small, read-only shim from the
 * document and the incoming request instead. The shim lets the shared Angular
 * components (navigation bars, base content, etc.) run during server-side
 * rendering without any component needing to special-case the server.
 */

import {
  DOCUMENT,
  Inject,
  Injectable,
  Optional,
  PLATFORM_ID,
  REQUEST,
} from '@angular/core';
import {isPlatformBrowser} from '@angular/common';

/**
 * An in-memory implementation of the Web Storage API. Server renders cannot
 * persist anything, and none of the reads that happen during the initial
 * render depend on previously stored values, so a throwaway store is enough.
 */
class InMemoryStorage implements Storage {
  private readonly store = new Map<string, string>();

  get length(): number {
    return this.store.size;
  }

  clear(): void {
    this.store.clear();
  }

  getItem(key: string): string | null {
    return this.store.has(key) ? (this.store.get(key) as string) : null;
  }

  key(index: number): string | null {
    return Array.from(this.store.keys())[index] ?? null;
  }

  removeItem(key: string): void {
    this.store.delete(key);
  }

  setItem(key: string, value: string): void {
    this.store.set(key, value);
  }
}

@Injectable({
  providedIn: 'root',
})
export class WindowRef {
  private readonly isBrowser: boolean;
  private serverWindow: Window | null = null;

  constructor(
    @Inject(DOCUMENT) private readonly document: Document | null = null,
    @Optional()
    @Inject(REQUEST)
    private readonly request: Request | null = null,
    @Inject(PLATFORM_ID) private readonly platformId: string = 'browser'
  ) {
    // The PLATFORM_ID is used (rather than `typeof window`) so that the
    // decision stays correct even if a future runtime exposes a global window
    // on the server. It also keeps `new WindowRef()` usable in unit tests,
    // where the default argument resolves to the browser platform.
    this.isBrowser = isPlatformBrowser(platformId);
  }

  /**
   * @returns The global native browser window object, or a server shim.
   */
  _window(): Window {
    return this.isBrowser ? window : this.getServerWindow();
  }

  /**
   * @returns The global native browser window object, or a server shim.
   */
  get nativeWindow(): Window {
    return this._window();
  }

  private getServerWindow(): Window {
    if (this.serverWindow === null) {
      this.serverWindow = this.createServerWindow();
    }
    return this.serverWindow;
  }

  private createServerWindow(): Window {
    const noop = (): void => {};
    const location = this.createServerLocation();
    // The document is only used for read-only DOM queries during the render,
    // and Angular always provides it through DOCUMENT on the server.
    const document = this.document;

    const shim: Partial<Window> = {
      ...(document ? {document} : {}),
      location,
      history: {
        state: null,
        length: 0,
        scrollRestoration: 'auto',
        pushState: noop,
        replaceState: noop,
        back: noop,
        forward: noop,
        go: noop,
      } as History,
      // 'en' is the default site language; the request language is applied to
      // the document separately by the server i18n initializer.
      navigator: {language: 'en', userAgent: ''} as Navigator,
      innerWidth: 1024,
      innerHeight: 768,
      localStorage: new InMemoryStorage(),
      sessionStorage: new InMemoryStorage(),
      scrollTo: noop,
      scroll: noop,
      addEventListener: noop,
      removeEventListener: noop,
      dispatchEvent: () => true,
      getComputedStyle: () =>
        ({minWidth: '0px', width: '0px'}) as CSSStyleDeclaration,
      matchMedia: () =>
        ({
          matches: false,
          media: '',
          onchange: null,
          addListener: noop,
          removeListener: noop,
          addEventListener: noop,
          removeEventListener: noop,
          dispatchEvent: () => false,
        }) as MediaQueryList,
      open: () => null,
      alert: noop,
      confirm: () => false,
      prompt: () => null,
      setTimeout: (handler: TimerHandler, timeout?: number) =>
        setTimeout(handler, timeout),
      clearTimeout: (handle?: number) => clearTimeout(handle),
    };

    return shim as Window;
  }

  /**
   * Builds a Location-like object whose values reflect the URL being rendered.
   * Mutating it is a no-op because navigation is meaningless while rendering.
   */
  private createServerLocation(): Location {
    const noop = (): void => {};
    const url = this.getRequestUrl();
    return {
      href: url.href,
      protocol: url.protocol,
      host: url.host,
      hostname: url.hostname,
      port: url.port,
      pathname: url.pathname,
      search: url.search,
      hash: url.hash,
      origin: url.origin,
      reload: noop,
      replace: noop,
      assign: noop,
      toString: () => url.href,
    } as unknown as Location;
  }

  private getRequestUrl(): URL {
    if (this.request && this.request.url) {
      return new URL(this.request.url);
    }
    const domWindow = this.document?.defaultView;
    if (domWindow) {
      return new URL(domWindow.location.href);
    }
    return new URL('http://localhost/');
  }
}
