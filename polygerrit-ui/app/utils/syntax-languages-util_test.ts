/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import * as sinon from 'sinon';
import {assert} from '@open-wc/testing';
import '../test/common-test-setup';
import {HighlightJS} from '../types/types';
import {embossLanguage} from './syntax-languages/emboss';
import {configureSyntaxLanguages} from './syntax-languages-util';

suite('syntax-languages-util tests', () => {
  test('registers emboss language when missing', () => {
    const registerLanguage = sinon.spy();
    const fakeHljs: HighlightJS = {
      configure: sinon.stub(),
      getLanguage: sinon.stub().returns(undefined),
      highlight: sinon.stub().returns({value: '', top: undefined}),
      registerLanguage,
    };

    configureSyntaxLanguages(fakeHljs);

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

    configureSyntaxLanguages(fakeHljs);

    assert.isTrue(registerLanguage.notCalled);
  });

  test('does not throw when registerLanguage is unavailable', () => {
    const fakeHljs: HighlightJS = {
      configure: sinon.stub(),
      getLanguage: sinon.stub().returns(undefined),
      highlight: sinon.stub().returns({value: '', top: undefined}),
    };

    assert.doesNotThrow(() => configureSyntaxLanguages(fakeHljs));
  });
});
