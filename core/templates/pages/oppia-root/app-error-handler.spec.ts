// Copyright 2026 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Tests for AppErrorHandler.
 */

// The error handler provider requires HttpClient, so its spec injects it too.
// eslint-disable-next-line oppia/disallow-httpclient
import {HttpClient} from '@angular/common/http';
import {
  HttpTestingController,
  HttpClientTestingModule,
} from '@angular/common/http/testing';
import {ErrorHandler} from '@angular/core';
import {fakeAsync, TestBed, tick} from '@angular/core/testing';
import {LoggerService} from 'services/contextual/logger.service';
import {AppErrorHandler} from './app-error-handler';

describe('AppErrorHandler', () => {
  let handler: AppErrorHandler;
  let httpTestingController: HttpTestingController;
  let loggerService: LoggerService;
  let superHandleErrorSpy: jasmine.Spy;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [LoggerService],
    });
    httpTestingController = TestBed.inject(HttpTestingController);
    loggerService = TestBed.inject(LoggerService);
    handler = new AppErrorHandler(TestBed.inject(HttpClient), loggerService);
    handler.MIN_TIME_BETWEEN_ERRORS_MSEC = 0;
    spyOn(loggerService, 'error');
    superHandleErrorSpy = spyOn(ErrorHandler.prototype, 'handleError');
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('should ignore expected Firebase error codes', () => {
    const firebaseError = Object.assign(new Error('User disabled'), {
      code: 'auth/user-disabled',
    });

    handler.handleError(firebaseError);

    httpTestingController.expectNone('/frontend_errors');
    expect(loggerService.error).not.toHaveBeenCalled();
    expect(superHandleErrorSpy).not.toHaveBeenCalled();
  });

  it('should suppress unhandled rejection status code -1', () => {
    handler.handleError(
      new Error('Possibly unhandled rejection: {"status":-1}')
    );

    httpTestingController.expectNone('/frontend_errors');
    expect(loggerService.error).not.toHaveBeenCalled();
    expect(superHandleErrorSpy).not.toHaveBeenCalled();
  });

  it('should warn when the server rejects an error report', fakeAsync(() => {
    spyOn(loggerService, 'warn');
    const error = new Error('Original error');

    handler.handleError(error);
    httpTestingController.expectOne('/frontend_errors').flush('Unavailable', {
      status: 503,
      statusText: 'Service Unavailable',
    });
    tick();

    expect(loggerService.warn).toHaveBeenCalledWith('Error logging failed.');
    expect(superHandleErrorSpy).toHaveBeenCalledOnceWith(error);
  }));

  it('should normalize null throws before logging and posting', fakeAsync(() => {
    Reflect.apply(handler.handleError, handler, [null]);

    const request = httpTestingController.expectOne('/frontend_errors');
    expect(request.request.body.error).toContain('null');
    request.flush({});
    tick();

    expect(loggerService.error).toHaveBeenCalledWith('null');
    expect(superHandleErrorSpy).toHaveBeenCalled();
    const forwardedError = superHandleErrorSpy.calls.mostRecent().args[0];
    expect(forwardedError instanceof Error).toBe(true);
    expect(Reflect.get(forwardedError, 'message')).toBe('null');
  }));

  it('should normalize throws without a message', fakeAsync(() => {
    Reflect.apply(handler.handleError, handler, [{}]);

    const request = httpTestingController.expectOne('/frontend_errors');
    expect(request.request.body.error).toContain('[object Object]');
    request.flush({});
    tick();

    expect(loggerService.error).toHaveBeenCalledWith('[object Object]');
    expect(superHandleErrorSpy).toHaveBeenCalled();
  }));

  it('should normalize string throws before applying the rejection regex', () => {
    Reflect.apply(handler.handleError, handler, [
      'Possibly unhandled rejection: {"status":-1}',
    ]);

    httpTestingController.expectNone('/frontend_errors');
    expect(loggerService.error).not.toHaveBeenCalled();
    expect(superHandleErrorSpy).not.toHaveBeenCalled();
  });

  it('should preserve DOMException identity', fakeAsync(() => {
    const domException = new DOMException(
      'The operation was aborted.',
      'AbortError'
    );

    handler.handleError(domException);

    const request = httpTestingController.expectOne('/frontend_errors');
    expect(request.request.body.error).toContain('The operation was aborted.');
    request.flush({});
    tick();

    expect(loggerService.error).toHaveBeenCalledWith(
      'The operation was aborted.'
    );
    expect(superHandleErrorSpy).toHaveBeenCalled();
    expect(superHandleErrorSpy.calls.mostRecent().args[0]).toBe(domException);

    tick(1);
    const nextError = new Error('Follow-up failure');
    handler.handleError(nextError);

    const nextRequest = httpTestingController.expectOne('/frontend_errors');
    expect(nextRequest.request.body.error).toContain('Follow-up failure');
    nextRequest.flush({});
    tick();

    expect(loggerService.error).toHaveBeenCalledWith('Follow-up failure');
    expect(superHandleErrorSpy.calls.mostRecent().args[0]).toBe(nextError);
  }));

  it('should preserve identity and stack of an Error from another realm', fakeAsync(() => {
    const iframe = document.createElement('iframe');
    document.body.appendChild(iframe);
    const iframeWindow = iframe.contentWindow;
    if (!iframeWindow) {
      throw new Error('Failed to create iframe window');
    }
    const iframeGlobal = iframeWindow as Window & typeof globalThis;
    const crossRealmError = new iframeGlobal.Error('Cross-realm failure');
    const originalStack = crossRealmError.stack;

    expect(crossRealmError instanceof Error).toBe(false);
    expect(Object.prototype.toString.call(crossRealmError)).toBe(
      '[object Error]'
    );

    try {
      handler.handleError(crossRealmError);

      const request = httpTestingController.expectOne('/frontend_errors');
      expect(request.request.body.error).toContain('Cross-realm failure');
      request.flush({});
      tick();

      expect(loggerService.error).toHaveBeenCalledWith('Cross-realm failure');
      expect(superHandleErrorSpy).toHaveBeenCalled();
      const forwardedError = superHandleErrorSpy.calls.mostRecent().args[0];
      expect(forwardedError).toBe(crossRealmError);
      expect(forwardedError.stack).toBe(originalStack);
    } finally {
      iframe.remove();
    }
  }));

  it('should suppress aborted rejection messages on object-shaped errors', fakeAsync(() => {
    handler.handleError({
      message: 'Possibly unhandled rejection: {"status":-1}',
    });

    httpTestingController.expectNone('/frontend_errors');
    expect(loggerService.error).not.toHaveBeenCalled();
    expect(superHandleErrorSpy).not.toHaveBeenCalled();

    const nextError = new Error('Follow-up failure');
    handler.handleError(nextError);

    const request = httpTestingController.expectOne('/frontend_errors');
    expect(request.request.body.error).toContain('Follow-up failure');
    request.flush({});
    tick();

    expect(loggerService.error).toHaveBeenCalledWith('Follow-up failure');
    expect(superHandleErrorSpy.calls.mostRecent().args[0]).toBe(nextError);
  }));

  it('should log and post a string message from an object-shaped error', fakeAsync(() => {
    handler.handleError({message: 'boom'});

    const request = httpTestingController.expectOne('/frontend_errors');
    expect(request.request.body.error).toContain('boom');
    request.flush({});
    tick();

    expect(loggerService.error).toHaveBeenCalledWith('boom');
  }));

  it('should report failures from null-prototype objects', fakeAsync(() => {
    const nullProtoError = Object.create(null);

    handler.handleError(nullProtoError);

    const request = httpTestingController.expectOne('/frontend_errors');
    expect(request.request.body.error).toContain(
      'Cannot convert object to primitive value'
    );
    request.flush({});
    tick();

    expect(loggerService.error).toHaveBeenCalled();
    expect(superHandleErrorSpy).toHaveBeenCalled();

    tick(1);
    const nextError = new Error('Follow-up failure');
    handler.handleError(nextError);

    const nextRequest = httpTestingController.expectOne('/frontend_errors');
    expect(nextRequest.request.body.error).toContain('Follow-up failure');
    nextRequest.flush({});
    tick();

    expect(loggerService.error).toHaveBeenCalledWith('Follow-up failure');
    expect(superHandleErrorSpy.calls.mostRecent().args[0]).toBe(nextError);
  }));

  it('should report objects whose toString throws', fakeAsync(() => {
    const throwingToStringError = {
      toString(): string {
        throw new Error('toString failed');
      },
    };

    handler.handleError(throwingToStringError);

    const request = httpTestingController.expectOne('/frontend_errors');
    expect(request.request.body.error).toContain('toString failed');
    request.flush({});
    tick();

    expect(loggerService.error).toHaveBeenCalledWith('toString failed');
    expect(superHandleErrorSpy).toHaveBeenCalled();

    tick(1);
    const nextError = new Error('Follow-up failure');
    handler.handleError(nextError);

    const nextRequest = httpTestingController.expectOne('/frontend_errors');
    expect(nextRequest.request.body.error).toContain('Follow-up failure');
    nextRequest.flush({});
    tick();

    expect(loggerService.error).toHaveBeenCalledWith('Follow-up failure');
    expect(superHandleErrorSpy.calls.mostRecent().args[0]).toBe(nextError);
  }));

  it('should report objects whose toString throws a primitive', fakeAsync(() => {
    const getPrimitiveFailure = (): string => 'toString primitive failure';
    const primitiveThrowingError = {
      toString(): string {
        throw getPrimitiveFailure();
      },
    };

    handler.handleError(primitiveThrowingError);

    const request = httpTestingController.expectOne('/frontend_errors');
    expect(request.request.body.error).toContain('toString primitive failure');
    request.flush({});
    tick();

    expect(loggerService.error).toHaveBeenCalledWith(
      'toString primitive failure'
    );
    expect(superHandleErrorSpy).toHaveBeenCalled();

    tick(1);
    const nextError = new Error('Follow-up failure');
    handler.handleError(nextError);

    const nextRequest = httpTestingController.expectOne('/frontend_errors');
    expect(nextRequest.request.body.error).toContain('Follow-up failure');
    nextRequest.flush({});
    tick();

    expect(loggerService.error).toHaveBeenCalledWith('Follow-up failure');
    expect(superHandleErrorSpy.calls.mostRecent().args[0]).toBe(nextError);
  }));

  it('should use the conversion fallback when toString throws a non-stringifiable object', fakeAsync(() => {
    const getNonStringifiableFailure = (): object => Object.create(null);
    const fallbackThrowingError = {
      toString(): string {
        throw getNonStringifiableFailure();
      },
    };

    handler.handleError(fallbackThrowingError);

    const request = httpTestingController.expectOne('/frontend_errors');
    expect(request.request.body.error).toContain(
      'Failed to convert error to a string'
    );
    request.flush({});
    tick();

    expect(loggerService.error).toHaveBeenCalledWith(
      'Failed to convert error to a string'
    );
    expect(superHandleErrorSpy).toHaveBeenCalled();
    const forwardedError = superHandleErrorSpy.calls.mostRecent().args[0];
    expect(forwardedError.message).toBe('Failed to convert error to a string');

    tick(1);
    const nextError = new Error('Follow-up failure');
    handler.handleError(nextError);

    const nextRequest = httpTestingController.expectOne('/frontend_errors');
    expect(nextRequest.request.body.error).toContain('Follow-up failure');
    nextRequest.flush({});
    tick();

    expect(loggerService.error).toHaveBeenCalledWith('Follow-up failure');
    expect(superHandleErrorSpy.calls.mostRecent().args[0]).toBe(nextError);
  }));
});
