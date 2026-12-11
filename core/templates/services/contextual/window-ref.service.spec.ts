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
 * @fileoverview Unit tests for WindowRef.
 */

import {TestBed} from '@angular/core/testing';
import {WindowRef} from 'services/contextual/window-ref.service';

describe('Window Ref', () => {
  let wrs: WindowRef;

  beforeEach(() => {
    wrs = TestBed.inject(WindowRef);
  });

  it('should wrap the window object', () => {
    expect(wrs.nativeWindow).toEqual(window);
  });

  it('should expose the request URL through a reusable server window', () => {
    const url = 'https://example.org:444/terms?lang=es#section';
    const serverRef = new WindowRef(document, new Request(url), 'server');
    const serverWindow = serverRef.nativeWindow;

    expect(serverRef.nativeWindow).toBe(serverWindow);
    expect(serverWindow.document).toBe(document);
    expect(serverWindow.location.toString()).toBe(url);
    expect(serverWindow.location.pathname).toBe('/terms');
    expect(serverWindow.location.search).toBe('?lang=es');
    serverWindow.location.assign('/privacy');
    expect(serverWindow.location.href).toBe(url);
  });

  it('should use the document URL or localhost when there is no request', () => {
    expect(
      new WindowRef(document, null, 'server').nativeWindow.location.href
    ).toBe(window.location.href);
    expect(new WindowRef(null, null, 'server').nativeWindow.location.href).toBe(
      'http://localhost/'
    );
  });

  it('should keep local and session storage separate in the server window', () => {
    const {localStorage, sessionStorage} = new WindowRef(null, null, 'server')
      .nativeWindow;

    localStorage.setItem('language', 'es');
    expect(localStorage.length).toBe(1);
    expect(localStorage.key(0)).toBe('language');
    expect(localStorage.key(1)).toBeNull();
    expect(localStorage.getItem('language')).toBe('es');
    expect(sessionStorage.getItem('language')).toBeNull();

    localStorage.removeItem('language');
    expect(localStorage.length).toBe(0);
    sessionStorage.setItem('language', 'en');
    sessionStorage.clear();
    expect(sessionStorage.length).toBe(0);
  });

  it('should provide safe browser API defaults during rendering', () => {
    const serverWindow = new WindowRef(document, null, 'server').nativeWindow;
    const event = new Event('resize');
    const listener = jasmine.createSpy('listener');
    serverWindow.addEventListener('resize', listener);
    expect(serverWindow.dispatchEvent(event)).toBeTrue();
    serverWindow.removeEventListener('resize', listener);
    expect(listener).not.toHaveBeenCalled();
    const mediaQuery = serverWindow.matchMedia('(min-width: 1px)');
    expect(mediaQuery.matches).toBeFalse();
    expect(mediaQuery.dispatchEvent(event)).toBeFalse();
    expect(serverWindow.getComputedStyle(document.body).width).toBe('0px');
    expect(serverWindow.open()).toBeNull();
    expect(serverWindow.confirm()).toBeFalse();
    expect(serverWindow.prompt()).toBeNull();
    const timer = serverWindow.setTimeout(listener, 0);
    serverWindow.clearTimeout(timer);
  });
});
