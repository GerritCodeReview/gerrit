/**
 * @license
 * Copyright 2022 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import {ServiceWorker} from './service-worker-class';

/**
 * `self` is for a worker what `window` is for the web app. It is called
 * the `ServiceWorkerGlobalScope`, see
 * https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerGlobalScope
 */
const ctx = self as {} as ServiceWorkerGlobalScope;

// Take control of existing clients immediately so that the application
// can send notification messages without requiring a page reload.
ctx.addEventListener('activate', event => {
  event.waitUntil(ctx.clients.claim());
});

/** Singleton instance */
const serviceWorker = new ServiceWorker(ctx);
serviceWorker.init();
