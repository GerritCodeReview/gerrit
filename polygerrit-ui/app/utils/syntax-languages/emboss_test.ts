/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import * as sinon from 'sinon';
import {assert} from '@open-wc/testing';
import '../../test/common-test-setup';
import {HighlightJS} from '../../types/types';
import {embossLanguage} from './emboss';

suite('emboss syntax language tests', () => {
  test('builds grammar using hljs comment helpers', () => {
    const docCommentMode = {className: 'comment', begin: 'doc'};
    const hashCommentMode = {className: 'comment', begin: '#'};
    const commentStub = sinon.stub().returns(docCommentMode);
    const fakeHljs: HighlightJS = {
      COMMENT: commentStub,
      HASH_COMMENT_MODE: hashCommentMode,
      configure: sinon.stub(),
      getLanguage: sinon.stub().returns(undefined),
      highlight: sinon.stub().returns({value: '', top: undefined}),
    };

    const grammar = embossLanguage(fakeHljs);

    assert.equal(grammar.name, 'Emboss');
    assert.deepEqual(grammar.aliases, ['emb']);
    assert.isTrue(commentStub.calledOnce);
    assert.include(grammar.contains ?? [], hashCommentMode);
    assert.include(grammar.contains ?? [], docCommentMode);
  });

  test('falls back when optional hljs helpers are absent', () => {
    const fakeHljs: HighlightJS = {
      configure: sinon.stub(),
      getLanguage: sinon.stub().returns(undefined),
      highlight: sinon.stub().returns({value: '', top: undefined}),
    };

    const grammar = embossLanguage(fakeHljs);

    assert.equal(grammar.name, 'Emboss');
    assert.deepEqual(grammar.aliases, ['emb']);
    const commentModes = (grammar.contains ?? []).filter(
      mode => mode.className === 'comment'
    );
    assert.equal(commentModes.length, 2);
    assert.isTrue(commentModes.some(mode => mode.begin === '#'));
    assert.isTrue(
      commentModes.some(
        mode =>
          mode.begin instanceof RegExp && mode.begin.source === '--(?: |$)'
      )
    );
  });
});
