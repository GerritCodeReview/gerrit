/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import * as sinon from 'sinon';
import {assert} from '@open-wc/testing';
import '../../test/common-test-setup';
import {HighlightJS} from '../../types/types';
import {gnLanguage} from './gn';

suite('gn syntax language tests', () => {
  test('builds grammar using hljs helpers', () => {
    const backslashEscape = {begin: '\\\\.', relevance: 0};
    const hashComment = {className: 'comment', begin: '#'};
    const fakeHljs: HighlightJS = {
      BACKSLASH_ESCAPE: backslashEscape,
      HASH_COMMENT_MODE: hashComment,
      NUMBER_RE: 'custom_number_re',
      UNDERSCORE_IDENT_RE: 'custom_ident_re',
      configure: sinon.stub(),
      getLanguage: sinon.stub().returns(undefined),
      highlight: sinon.stub().returns({value: '', top: undefined}),
    };

    const grammar = gnLanguage(fakeHljs);

    assert.deepEqual(grammar.aliases, ['gn', 'gni']);
    assert.equal(grammar.keywords?.['keyword'], 'if else');
    const contains = grammar.contains ?? [];
    assert.include(contains, hashComment);
    const numberMode = contains.find(mode => mode.className === 'number');
    assert.equal(numberMode?.begin, 'custom_number_re');
    const stringMode = contains.find(mode => mode.className === 'string');
    assert.include(stringMode?.contains ?? [], backslashEscape);
    const substMode = stringMode?.contains?.find(
      mode => mode.className === 'subst'
    );
    assert.equal(
      substMode?.variants?.[1]?.contains?.[0]?.begin,
      'custom_ident_re'
    );
  });

  test('falls back when optional hljs helpers are absent', () => {
    const fakeHljs: HighlightJS = {
      configure: sinon.stub(),
      getLanguage: sinon.stub().returns(undefined),
      highlight: sinon.stub().returns({value: '', top: undefined}),
    };

    const grammar = gnLanguage(fakeHljs);

    assert.deepEqual(grammar.aliases, ['gn', 'gni']);
    const contains = grammar.contains ?? [];
    const numberMode = contains.find(mode => mode.className === 'number');
    assert.equal(numberMode?.begin, '\\b\\d+(\\.\\d+)?');
    const commentMode = contains.find(mode => mode.className === 'comment');
    assert.equal(commentMode?.begin, '#');
    const stringMode = contains.find(mode => mode.className === 'string');
    assert.equal(stringMode?.contains?.[0]?.begin, '\\\\[\\s\\S]');
    const substMode = stringMode?.contains?.find(
      mode => mode.className === 'subst'
    );
    assert.equal(
      substMode?.variants?.[1]?.contains?.[0]?.begin,
      '[a-zA-Z_]\\w*'
    );
  });
});
