/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../test/common-test-setup';
import {assert} from '@open-wc/testing';
import {RepoState} from '../constants/constants';
import {
  getRepoSearchParams,
  hasStatePredicate,
  RepoSearchError,
  RepoSearchErrorCode,
} from './repo-search-util';

suite('repo-search-util', () => {
  const statuses = [
    null,
    RepoState.ACTIVE,
    RepoState.READ_ONLY,
    RepoState.HIDDEN,
  ];

  function assertError(
    filter: string,
    status: RepoState | null,
    code: RepoSearchErrorCode
  ) {
    assert.throws(
      () => getRepoSearchParams(filter, status),
      RepoSearchError,
      code
    );
  }

  test('explicit indexed states override every dropdown state', () => {
    for (const query of [
      'state:active',
      'state:read_only',
      'state:READ-ONLY',
      'prefix:g state:read-only',
      'state:read_only prefix:g',
      '-state:active',
      'NOT state:active',
      'state:active OR state:read-only',
      'prefix:g AND (state:active OR state:read_only)',
      'state : "read-only"',
    ]) {
      assert.isTrue(hasStatePredicate(query));
      for (const status of statuses) {
        assert.deepEqual(getRepoSearchParams(query, status), [
          true,
          `&query=${encodeURIComponent(query)}`,
        ]);
      }
    }
  });

  test('does not identify uppercase field names or literal state text as predicates', () => {
    for (const query of [
      'STATE:ACTIVE',
      'STATE:HIDDEN',
      'description:"contains state:hidden"',
      'description:{escaped \\} state:hidden}',
      'description:"escaped \\" state:hidden"',
      'description:state:hidden',
      'prefix:g:state:hidden',
      '^state:active.*',
    ]) {
      assert.isFalse(hasStatePredicate(query));
    }
    for (const query of [
      'STATE:ACTIVE',
      'STATE:HIDDEN',
      'description:{escaped \\} state:hidden}',
    ]) {
      assert.deepEqual(getRepoSearchParams(query, RepoState.ACTIVE), [
        true,
        `&query=${encodeURIComponent(`(${query}) state:active`)}`,
      ]);
    }
    assertError(
      'STATE:HIDDEN',
      RepoState.HIDDEN,
      RepoSearchErrorCode.UNSUPPORTED_HIDDEN_FILTER
    );
  });

  test('routes native plain and indexed filters, trimming surrounding whitespace', () => {
    for (const status of statuses) {
      assert.deepEqual(getRepoSearchParams(' test ', status), [
        false,
        '&d=&m=test' + (status ? `&state=${status}` : ''),
      ]);
    }
    for (const query of [
      'description:t',
      'prefix:g OR prefix:t',
      'custom:value',
      'prefix:',
    ]) {
      for (const [status, expected] of [
        [null, query],
        [RepoState.ACTIVE, `(${query}) state:active`],
        [RepoState.READ_ONLY, `(${query}) state:read-only`],
      ] as const) {
        assert.deepEqual(getRepoSearchParams(query, status), [
          true,
          `&query=${encodeURIComponent(expected)}`,
        ]);
      }
    }
  });

  test('uses caret regex syntax with the selected state', () => {
    for (const status of statuses) {
      for (const query of [
        '^test.*',
        '^(foo|bar)/.*',
        '^a:b',
        '^a b',
        '^state:active.*',
      ]) {
        assert.deepEqual(getRepoSearchParams(` ${query} `, status), [
          false,
          `&d=&r=${encodeURIComponent(query)}` +
            (status ? `&state=${status}` : ''),
        ]);
      }
      assertError('^ ', status, RepoSearchErrorCode.MISSING_REGEX);
      for (const query of [
        '^test.* state:active',
        '^test.* prefix:g',
        'state:hidden ^test.*',
      ]) {
        assertError(query, status, RepoSearchErrorCode.MIXED_REGEX_QUERY);
      }
    }
    // regex: is not a frontend pseudo-operator.
    assert.deepEqual(getRepoSearchParams('regex:test.*', null), [
      true,
      '&query=regex%3Atest.*',
    ]);
  });

  test('uses native prefix and substring values for Hidden without introducing regexes', () => {
    for (const [query, param, value] of [
      ['prefix:g', 'p', 'g'],
      ['prefix:"a:b"', 'p', 'a:b'],
      ['prefix:a:b', 'p', 'a:b'],
      ['substring:{gerrit tools}', 'm', 'gerrit tools'],
      ['prefix:{a\\}b}', 'p', 'a}b'],
      ['substring:"a\\"b"', 'm', 'a"b'],
      ['substring:a&~#@<>', 'm', 'a&~#@<>'],
    ]) {
      assert.deepEqual(getRepoSearchParams(query, RepoState.HIDDEN), [
        false,
        `&d=&${param}=${encodeURIComponent(value)}&state=HIDDEN`,
      ]);
    }
    for (const query of [
      'name:gerrit.core',
      'name:a&~#@<>',
      'description:',
      'description:test',
      'prefix:g OR prefix:t',
      'parent:All-Projects',
    ]) {
      assertError(
        query,
        RepoState.HIDDEN,
        RepoSearchErrorCode.UNSUPPORTED_HIDDEN_FILTER
      );
    }
    for (const query of ['prefix:', 'substring:""']) {
      assertError(
        query,
        RepoState.HIDDEN,
        RepoSearchErrorCode.MISSING_FILTER_VALUE
      );
    }
  });

  test('supports a standalone or simple conjunctive explicit Hidden state', () => {
    for (const status of statuses) {
      for (const [query, expected] of [
        ['state:hidden', '&m='],
        ['state:HIDDEN', '&m='],
        ['state:"hidden"', '&m='],
        ['state:hidden foo', '&m=foo'],
        ['foo state:hidden', '&m=foo'],
        ['state:hidden AND prefix:g', '&p=g'],
        ['prefix:g and state:hidden', '&p=g'],
        ['state:hidden substring:"a:b"', '&m=a%3Ab'],
        ['state:hidden prefix:a:b', '&p=a%3Ab'],
        ['state:hidden "a:b"', '&m=a%3Ab'],
      ]) {
        assert.deepEqual(getRepoSearchParams(query, status), [
          false,
          `&d=${expected}&state=HIDDEN`,
        ]);
      }
    }
    for (const query of [
      '-state:hidden',
      'NOT state:hidden',
      'state:hidden OR prefix:g',
      'prefix:g OR state:hidden',
      'state:hidden state:active',
      'prefix:g state:hidden description:t',
      'state:hidden description:',
      'state:hidden name:foo',
    ]) {
      assertError(query, null, RepoSearchErrorCode.UNSUPPORTED_HIDDEN_FILTER);
    }
  });
});
