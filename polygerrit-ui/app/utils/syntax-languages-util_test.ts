/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import * as sinon from 'sinon';
import {assert} from '@open-wc/testing';
import '../test/common-test-setup';
import {HighlightJS} from '../types/types';
import {
  embossLanguage,
  registerExtraSyntaxLanguages,
} from './syntax-languages-util';

suite('syntax-languages-util tests', () => {
  test('registers emboss language when missing', () => {
    const registerLanguage = sinon.spy();
    const fakeHljs: HighlightJS = {
      configure: sinon.stub(),
      getLanguage: sinon.stub().returns(undefined),
      highlight: sinon.stub().returns({value: '', top: undefined}),
      registerLanguage,
    };

    registerExtraSyntaxLanguages(fakeHljs);

    assert.isTrue(
      registerLanguage.calledOnceWithExactly('emboss', embossLanguage)
    );
  });

  test('does not re-register emboss when already registered', () => {
    const registerLanguage = sinon.spy();
    const fakeHljs: HighlightJS = {
      configure: sinon.stub(),
      getLanguage: sinon
        .stub()
        .callsFake((name: string) => (name === 'emboss' ? {} : undefined)),
      highlight: sinon.stub().returns({value: '', top: undefined}),
      registerLanguage,
    };

    registerExtraSyntaxLanguages(fakeHljs);

    assert.isTrue(registerLanguage.notCalled);
  });

  test('does not throw when registerLanguage is unavailable', () => {
    const fakeHljs: HighlightJS = {
      configure: sinon.stub(),
      getLanguage: sinon.stub().returns(undefined),
      highlight: sinon.stub().returns({value: '', top: undefined}),
    };

    assert.doesNotThrow(() => registerExtraSyntaxLanguages(fakeHljs));
  });

  test('embossLanguage builds grammar using hljs comment helpers', () => {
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

    assert.equal(grammar['name'], 'Emboss');
    assert.deepEqual(grammar['aliases'], ['emb']);
    assert.isTrue(commentStub.calledOnce);
    const contains = grammar['contains'] as unknown[];
    assert.include(contains, hashCommentMode);
    assert.include(contains, docCommentMode);
  });

  test('embossLanguage falls back when optional hljs helpers are absent', () => {
    const fakeHljs: HighlightJS = {
      configure: sinon.stub(),
      getLanguage: sinon.stub().returns(undefined),
      highlight: sinon.stub().returns({value: '', top: undefined}),
    };

    const grammar = embossLanguage(fakeHljs);

    assert.equal(grammar['name'], 'Emboss');
    assert.deepEqual(grammar['aliases'], ['emb']);
    const contains = grammar['contains'] as Array<Record<string, unknown>>;
    const commentModes = contains.filter(
      mode => mode['className'] === 'comment'
    );
    assert.equal(commentModes.length, 2);
    assert.isTrue(commentModes.some(mode => mode['begin'] === '#'));
    assert.isTrue(
      commentModes.some(
        mode =>
          mode['begin'] instanceof RegExp &&
          mode['begin'].source === '--(?: |$)'
      )
    );
  });
});
