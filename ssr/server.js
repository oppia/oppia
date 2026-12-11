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
 * @fileoverview Standalone Node renderer for the lite Angular routes.
 *
 * This is intentionally a small, dependency-free HTTP service. It is the
 * seed for the Node SSR/BFF front door described in the migration plan: the
 * Python backend keeps ownership of routing and APIs, while this service
 * renders the Angular shell for the routes that benefit from SSR.
 */

'use strict';

const http = require('http');

const PORT = Number(process.env.PORT || 4000);
const SUPPORTED_PATHS = new Set(['/terms', '/maintenance']);

const normalizePath = pathname => {
  const withoutTrailingSlash = pathname.replace(/\/+$/, '');
  return withoutTrailingSlash || '/';
};

const readJsonBody = request => {
  return new Promise((resolve, reject) => {
    let body = '';
    request.on('data', chunk => {
      body += chunk;
    });
    request.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (error) {
        error.statusCode = 400;
        reject(error);
      }
    });
    request.on('error', reject);
  });
};

const render = async (angularAppEngine, {pathname, lang, dir}) => {
  const normalizedPath = normalizePath(pathname || '/');
  if (!SUPPORTED_PATHS.has(normalizedPath)) {
    const error = new Error(`Unsupported SSR path: ${normalizedPath}`);
    error.statusCode = 404;
    throw error;
  }

  const angularResponse = await angularAppEngine.handle(
    new Request(`http://localhost${normalizedPath}`)
  );
  if (!angularResponse) {
    const error = new Error(
      `Angular did not handle SSR path: ${normalizedPath}`
    );
    error.statusCode = 404;
    throw error;
  }
  const html = await angularResponse.text();

  // `renderModule` does not apply the requested language/direction to the
  // document element, so set them on the serialized output.
  return html.replace(
    /<html[^>]*>/,
    `<html lang="${lang || 'en'}" dir="${dir || 'ltr'}">`
  );
};

const startServer = async () => {
  // Angular 22's application builder emits an AngularAppEngine instead of the
  // deprecated CommonEngine/renderModule entry point used by the old server.
  const {AngularAppEngine} = await import('../build/server/server.mjs');
  const angularAppEngine = new AngularAppEngine({allowedHosts: ['localhost']});

  const server = http.createServer(async (request, response) => {
    if (request.method === 'GET' && request.url === '/healthz') {
      response.writeHead(200, {'Content-Type': 'application/json'});
      response.end(JSON.stringify({status: 'ok'}));
      return;
    }

    if (request.method !== 'POST' || request.url !== '/render') {
      response.writeHead(404, {'Content-Type': 'application/json'});
      response.end(JSON.stringify({error: 'Not found'}));
      return;
    }

    try {
      const body = await readJsonBody(request);
      const html = await render(angularAppEngine, body);
      response.writeHead(200, {'Content-Type': 'application/json'});
      response.end(JSON.stringify({html}));
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('[ssr] render failed:', error);
      response.writeHead(error.statusCode || 500, {
        'Content-Type': 'application/json',
      });
      response.end(JSON.stringify({error: String(error)}));
    }
  });

  server.listen(PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`Angular SSR renderer listening on port ${PORT}`);
  });
};

startServer().catch(error => {
  // eslint-disable-next-line no-console
  console.error('[ssr] failed to start:', error);
  process.exitCode = 1;
});
