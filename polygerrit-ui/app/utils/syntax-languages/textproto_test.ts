/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import * as sinon from 'sinon';
import {assert} from '@open-wc/testing';
import '../../test/common-test-setup';
import {HighlightJS} from '../../types/types';
import {textprotoLanguage} from './textproto';

suite('textproto syntax language tests', () => {
  test('builds grammar using hljs helpers', () => {
    const hashCommentMode = {className: 'comment', begin: '#'};
    const cNumberMode = {className: 'number', begin: 'custom_number_re'};
    const fakeHljs: HighlightJS = {
      C_NUMBER_MODE: cNumberMode,
      HASH_COMMENT_MODE: hashCommentMode,
      configure: sinon.stub(),
      getLanguage: sinon.stub().returns(undefined),
      highlight: sinon.stub().returns({value: '', top: undefined}),
    };

    const grammar = textprotoLanguage(fakeHljs);

    assert.equal(grammar.name, 'Protocol Buffer Text Format');
    assert.include(grammar.contains ?? [], hashCommentMode);
    assert.include(grammar.contains ?? [], cNumberMode);
  });

  test('falls back when optional hljs helpers are absent', () => {
    const fakeHljs: HighlightJS = {
      configure: sinon.stub(),
      getLanguage: sinon.stub().returns(undefined),
      highlight: sinon.stub().returns({value: '', top: undefined}),
    };

    const grammar = textprotoLanguage(fakeHljs);

    assert.equal(grammar.name, 'Protocol Buffer Text Format');
    const contains = grammar.contains ?? [];
    const commentMode = contains.find(mode => mode.className === 'comment');
    assert.equal(commentMode?.begin, '#');
    const numberMode = contains.find(mode => mode.className === 'number');
    assert.equal(
      numberMode?.begin,
      '(-?)(\\b0[xX][a-fA-F0-9]+|(\\b\\d+(\\.\\d*)?|\\.\\d+)([eE][-+]?\\d+)?)'
    );
    assert.equal(grammar.keywords?.['literal'], 'true false True False');
    assert.isOk(contains.find(mode => mode.className === 'attr'));
    assert.lengthOf(
      contains.filter(mode => mode.className === 'string'),
      2
    );
    // Highlight.js v10 ignores `scope`, so every mode must set `className`.
    assert.isTrue(contains.every(mode => mode.scope === undefined));
  });
});
