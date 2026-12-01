/**
 * @license
 * Copyright 2022 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {assert} from '@open-wc/testing';
import '../../test/common-test-setup';
import {
  isRequest,
  SyntaxWorkerMessageType,
} from '../../types/syntax-worker-api';
import {waitUntil} from '../../test/test-utils';
import {grReportingMock} from '../gr-reporting/gr-reporting_mock';
import {MockHighlightServiceManual} from './highlight-service-mock';

suite('highlight-service tests', () => {
  let service: MockHighlightServiceManual;

  setup(() => {
    service = new MockHighlightServiceManual(grReportingMock);
  });

  test('initial state', () => {
    assert.equal(service.poolBusy.size, 3);
    assert.equal(service.poolIdle.size, 0);
    assert.equal(service.queueForResult.size, 0);
    assert.equal(service.queueForWorker.size, 0);
  });

  test('initialized workers move to idle pool', () => {
    service.sendToAll({});
    assert.equal(service.countAllMessages(), 3);

    assert.equal(service.poolBusy.size, 0);
    assert.equal(service.poolIdle.size, 3);
  });

  test('highlight 1', async () => {
    service.sendToAll({});
    assert.equal(service.countAllMessages(), 3);

    const p = service.highlight('asdf', 'qwer');
    assert.equal(service.poolBusy.size, 1);
    assert.equal(service.poolIdle.size, 2);
    await waitUntil(() => service.queueForResult.size > 0);
    assert.equal(service.queueForResult.size, 1);
    assert.equal(service.queueForWorker.size, 0);

    service.sendToAll({ranges: []});
    assert.equal(service.countAllMessages(), 4);
    const ranges = await p;
    assert.equal(ranges.length, 0);

    await waitUntil(() => service.queueForResult.size === 0);
    assert.equal(service.poolBusy.size, 0);
    assert.equal(service.poolIdle.size, 3);
    assert.equal(service.queueForResult.size, 0);
    assert.equal(service.queueForWorker.size, 0);
  });

  test('only forwards worker options and keeps diffs strict', async () => {
    service.sendToAll({});
    const options = {
      signal: new AbortController().signal,
      ignoreUnknownLanguage: true,
      // A caller can pass a wider object. Functions cannot be cloned.
      onComplete: () => {},
    };
    const strict = service.highlight('unknown', 'diff');
    const fallback = service.highlight('unknown', 'comment', options);
    const requests = () =>
      Array.from(service.busy).flatMap(w => w.messages.filter(isRequest));
    await waitUntil(() => requests().length === 2);
    const type = SyntaxWorkerMessageType.REQUEST;
    assert.sameDeepMembers(requests(), [
      {type, language: 'unknown', code: 'diff'},
      {type, language: 'unknown', code: 'comment', ignoreUnknownLanguage: true},
    ]);
    service.sendToAll({ranges: []});
    await Promise.all([strict, fallback]);
  });

  test('removes an aborted request from the worker queue', async () => {
    const controller = new AbortController();
    const canceled = service.highlight('js', 'old', {
      signal: controller.signal,
    });
    const pending = service.highlight('js', 'next');
    assert.equal(service.queueForWorker.size, 2);
    controller.abort();
    assert.deepEqual(await canceled, []);
    assert.equal(service.queueForWorker.size, 1);
    service.sendToAll({});
    await waitUntil(() => service.queueForResult.size === 1);
    const [worker] = service.busy;
    const requests = worker.messages.filter(isRequest);
    assert.deepEqual(
      requests.map(request => request.code),
      ['next']
    );
    worker.sendResult({ranges: []});
    await pending;
  });

  test('skips an already aborted request while workers initialize', async () => {
    const controller = new AbortController();
    controller.abort();

    const result = service.highlight('js', 'old', {signal: controller.signal});
    assert.equal(service.queueForWorker.size, 0);
    assert.deepEqual(await result, []);
  });

  test('releases a reserved worker if the request is aborted before dispatch', async () => {
    service.sendToAll({});
    const idleWorkers = service.idle.size;
    const messages = service.countAllMessages();
    const controller = new AbortController();
    const canceled = service.highlight('js', 'old', {
      signal: controller.signal,
    });
    controller.abort();
    assert.deepEqual(await canceled, []);
    assert.equal(service.idle.size, idleWorkers);
    assert.equal(service.countAllMessages(), messages);
  });

  test('passes a handed-off worker to the next waiter on abort', async () => {
    const [worker] = service.busy;
    const controller = new AbortController();
    const first = service.highlight('js', 'first');
    const canceled = service.highlight('js', 'obsolete', {
      signal: controller.signal,
    });
    const next = service.highlight('js', 'next');

    worker.sendResult({});
    await waitUntil(() => worker.messages.some(isRequest));
    assert.equal(worker.messages.find(isRequest)?.code, 'first');

    const firstResult = [{ranges: [{start: 0, length: 1, className: 'title'}]}];
    // Abort after handoff but before the waiting caller resumes.
    worker.sendResult({ranges: firstResult});
    controller.abort();
    assert.deepEqual(await first, firstResult);
    assert.deepEqual(await canceled, []);

    await waitUntil(
      () => worker.messages.filter(isRequest).length >= 2,
      'The next request was never dispatched after cancellation'
    );
    assert.deepEqual(
      worker.messages.filter(isRequest).map(message => message.code),
      ['first', 'next']
    );
    const nextResult = [{ranges: [{start: 1, length: 2, className: 'number'}]}];
    worker.sendResult({ranges: nextResult});
    assert.deepEqual(await next, nextResult);
  });

  test('aborting after dispatch preserves the worker result', async () => {
    const [worker] = service.busy;
    const controller = new AbortController();
    const result = service.highlight('js', '1', {signal: controller.signal});

    worker.sendResult({});
    await waitUntil(() => worker.messages.some(isRequest));
    controller.abort();

    const ranges = [{ranges: [{start: 0, length: 1, className: 'number'}]}];
    worker.sendResult({ranges});
    assert.deepEqual(await result, ranges);
  });

  test('finalize resolves waiting and dispatched requests', async () => {
    service.sendToAll({});
    const capacity = service.idle.size;
    const pending = Array.from({length: capacity + 1}, (_, i) =>
      service.highlight('js', String(i))
    );
    await waitUntil(() => service.queueForResult.size === capacity);
    assert.equal(service.queueForWorker.size, 1);

    service.finalize();
    for (const result of await Promise.all(pending)) {
      assert.deepEqual(result, []);
    }
    assert.equal(service.queueForWorker.size, 0);
  });

  test('a finalized pool stays closed after a late reply', async () => {
    const [worker] = service.busy;
    service.finalize();

    worker.sendResult({});
    assert.equal(service.idle.size, 0);
    const result = service.highlight('js', 'late');
    assert.equal(service.queueForWorker.size, 0);
    assert.deepEqual(await result, []);
  });

  test('highlight 5', async () => {
    service.sendToAll({});
    assert.equal(service.countAllMessages(), 3);

    const p1 = service.highlight('asdf1', 'qwer1');
    const p2 = service.highlight('asdf2', 'qwer2');
    const p3 = service.highlight('asdf3', 'qwer3');
    const p4 = service.highlight('asdf4', 'qwer4');
    const p5 = service.highlight('asdf5', 'qwer5');

    assert.equal(service.poolBusy.size, 3);
    assert.equal(service.poolIdle.size, 0);
    await waitUntil(() => service.queueForResult.size > 0);
    assert.equal(service.queueForResult.size, 3);
    assert.equal(service.queueForWorker.size, 2);

    service.sendToAll({ranges: []});
    assert.equal(service.countAllMessages(), 6);
    const ranges1 = await p1;
    const ranges2 = await p2;
    const ranges3 = await p3;
    assert.equal(ranges1.length, 0);
    assert.equal(ranges2.length, 0);
    assert.equal(ranges3.length, 0);

    await waitUntil(() => service.queueForResult.size === 2);
    assert.equal(service.poolBusy.size, 2);
    assert.equal(service.poolIdle.size, 1);
    assert.equal(service.queueForResult.size, 2);
    assert.equal(service.queueForWorker.size, 0);

    service.sendToAll({ranges: []});
    assert.equal(service.countAllMessages(), 8);
    const ranges4 = await p4;
    const ranges5 = await p5;
    assert.equal(ranges4.length, 0);
    assert.equal(ranges5.length, 0);

    await waitUntil(() => service.queueForResult.size === 0);
    assert.equal(service.poolBusy.size, 0);
    assert.equal(service.poolIdle.size, 3);
    assert.equal(service.queueForResult.size, 0);
    assert.equal(service.queueForWorker.size, 0);
  });
});
