/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../test/common-test-setup';
import {assert} from '@open-wc/testing';
import {getSafeAdminWebLinkUrl} from './admin-web-link-util';

suite('admin-web-link-util', () => {
  test('accepts HTTP(S) and relative URLs', () => {
    for (const url of [
      'https://example.com/repo',
      'http://example.com/repo',
      '/plugins/gitiles/repo',
      '../repo',
      '//example.com/repo',
    ]) {
      assert.equal(getSafeAdminWebLinkUrl(url), url);
    }
  });

  test('rejects executable and unsupported URLs', () => {
    for (const url of [
      'javascript:alert(1)',
      '  JaVaScRiPt:alert(1)',
      'java\nscript:alert(1)',
      'data:image/svg+xml,<svg/>',
      'vbscript:msgbox(1)',
      'file:///tmp/file',
      'https://[',
      '',
      '   ',
      undefined,
    ]) {
      assert.isUndefined(getSafeAdminWebLinkUrl(url));
    }
  });
});
