/**
 * @license
 * Copyright 2022 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {define} from '../../models/dependency';
import {
  SyntaxLayerLine,
  SyntaxWorkerInit,
  SyntaxWorkerMessageType,
  SyntaxWorkerRequest,
  SyntaxWorkerResult,
} from '../../types/syntax-worker-api';
import {Finalizable} from '../../types/types';
import {interactivePromise} from '../../utils/async-util';
import {prependOrigin} from '../../utils/url-util';
import {createWorker} from '../../utils/worker-util';
import {ReportingService} from '../gr-reporting/gr-reporting';

const hljsLibUrl = `${
  window.STATIC_RESOURCE_PATH ?? ''
}/bower_components/highlightjs/highlight.min.js`;

const syntaxWorkerUrl = `${
  window.STATIC_RESOURCE_PATH ?? ''
}/workers/syntax-worker.js`;

/**
 * It is unlikely that a pool size greater than 3 will gain anything, because
 * the app also needs the resources to process the results.
 */
const WORKER_POOL_SIZE = 3;

/**
 * Safe guard for not killing the browser.
 */
export const CODE_MAX_LINES = 20 * 1000;

/**
 * Safe guard for not killing the browser. Maximum in number of chars.
 */
const CODE_MAX_LENGTH = 25 * CODE_MAX_LINES;

export const highlightServiceToken =
  define<HighlightService>('highlight-service');
/**
 * Service for syntax highlighting. Maintains some HighlightJS workers doing
 * their job in the background.
 */
export class HighlightService implements Finalizable {
  private finalized = false;

  // visible for testing
  poolIdle: Set<Worker | undefined> = new Set();

  // visible for testing
  poolBusy: Set<Worker | undefined> = new Set();

  // visible for testing
  /** Requests waiting for a worker, in arrival order. */
  readonly queueForWorker = new Set<(worker?: Worker) => void>();

  // visible for testing
  /** Queue for waiting on the results of a worker. */
  queueForResult: Map<Worker, (r: SyntaxLayerLine[]) => void> = new Map();

  constructor(readonly reporting: ReportingService) {
    for (let i = 0; i < WORKER_POOL_SIZE; i++) {
      this.addWorker();
    }
  }

  /** Allows tests to produce fake workers. */
  protected createWorker() {
    return createWorker(prependOrigin(syntaxWorkerUrl));
  }

  /** Creates, initializes and then moves a worker to the idle pool. */
  private addWorker() {
    const worker = this.createWorker();
    // Will move to the idle pool after being initialized.
    this.poolBusy.add(worker);
    worker.onmessage = (e: MessageEvent<SyntaxWorkerResult>) => {
      this.handleResult(worker, e.data);
    };
    const initMsg: SyntaxWorkerInit = {
      type: SyntaxWorkerMessageType.INIT,
      url: prependOrigin(hljsLibUrl),
    };
    worker.postMessage(initMsg);
  }

  private moveIdleToBusy() {
    const worker = this.poolIdle.values().next().value;
    this.poolIdle.delete(worker);
    this.poolBusy.add(worker);
    return worker;
  }

  private releaseWorker(worker: Worker) {
    const next = this.queueForWorker.values().next().value;
    if (next) {
      // Keep the worker busy so another caller cannot take it before the
      // oldest waiter resumes.
      next(worker);
    } else {
      this.poolBusy.delete(worker);
      this.poolIdle.add(worker);
    }
  }

  private requestWorker(signal?: AbortSignal): Promise<Worker | undefined> {
    if (this.finalized || signal?.aborted) return Promise.resolve(undefined);
    if (this.poolIdle.size) return Promise.resolve(this.moveIdleToBusy());

    return new Promise(resolve => {
      const resolveWaiter = (worker?: Worker) => {
        this.queueForWorker.delete(resolveWaiter);
        signal?.removeEventListener('abort', cancel);
        resolve(worker);
      };
      const cancel = () => resolveWaiter();
      this.queueForWorker.add(resolveWaiter);
      signal?.addEventListener('abort', cancel, {once: true});
    });
  }

  /**
   * Hand the worker to the next request and resolve the completed request.
   */
  private handleResult(worker: Worker, result: SyntaxWorkerResult) {
    if (this.finalized) return;
    this.releaseWorker(worker);
    if (result.error) {
      this.reporting.error(
        'Diff Syntax Layer',
        new Error(`syntax worker failed: ${result.error}`)
      );
    }
    const resolver = this.queueForResult.get(worker);
    this.queueForResult.delete(worker);
    if (resolver) resolver(result.ranges ?? []);
  }

  /**
   * Aborting before dispatch returns empty ranges. Once dispatched, a request
   * finishes normally even if the caller aborts. Shutting down the pool
   * returns empty ranges for outstanding and subsequent requests.
   */
  async highlight(
    language?: string,
    code?: string,
    options: Pick<SyntaxWorkerRequest, 'ignoreUnknownLanguage'> & {
      signal?: AbortSignal;
    } = {}
  ): Promise<SyntaxLayerLine[]> {
    if (!language || !code) return [];
    if (code.length > CODE_MAX_LENGTH) return [];
    const {signal, ignoreUnknownLanguage} = options;
    const worker = await this.requestWorker(signal);
    if (!worker || this.finalized) return [];
    // The last consumer can disappear between reservation and dispatch.
    if (signal?.aborted) {
      this.releaseWorker(worker);
      return [];
    }
    const message: SyntaxWorkerRequest = {
      type: SyntaxWorkerMessageType.REQUEST,
      language,
      code,
    };
    if (ignoreUnknownLanguage) message.ignoreUnknownLanguage = true;
    const result = interactivePromise<SyntaxLayerLine[]>();
    this.queueForResult.set(worker, result.resolve);
    worker.postMessage(message);
    return result;
  }

  finalize() {
    this.finalized = true;
    for (const worker of this.poolIdle) {
      worker?.terminate();
    }
    this.poolIdle.clear();
    for (const worker of this.poolBusy) {
      worker?.terminate();
    }
    this.poolBusy.clear();
    for (const resolveResult of this.queueForResult.values()) resolveResult([]);
    this.queueForResult.clear();
    for (const resolveWaiter of this.queueForWorker) resolveWaiter();
  }
}
