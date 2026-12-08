/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import * as sinon from 'sinon';
import {assert} from '@open-wc/testing';
import '../test/common-test-setup';
import {HighlightJS, HighlightJSLanguage} from '../types/types';
import {embossLanguage} from './syntax-languages/emboss';
import {gnLanguage} from './syntax-languages/gn';
import {configureSyntaxLanguages} from './syntax-languages-util';

suite('syntax-languages-util tests', () => {
  test('registers emboss and gn languages when missing', () => {
    const registerLanguage = sinon.spy();
    const fakeHljs: HighlightJS = {
      configure: sinon.stub(),
      getLanguage: sinon.stub().returns(undefined),
      highlight: sinon.stub().returns({value: '', top: undefined}),
      registerLanguage,
    };

    configureSyntaxLanguages(fakeHljs);

    assert.isTrue(registerLanguage.calledTwice);
    assert.isTrue(registerLanguage.calledWithExactly('emboss', embossLanguage));
    assert.isTrue(registerLanguage.calledWithExactly('gn', gnLanguage));
  });

  test('does not re-register languages that are already registered', () => {
    const registerLanguage = sinon.spy();
    const fakeHljs: HighlightJS = {
      configure: sinon.stub(),
      getLanguage: sinon
        .stub()
        .callsFake((name: string) =>
          name === 'emboss' || name === 'gn' ? {} : undefined
        ),
      highlight: sinon.stub().returns({value: '', top: undefined}),
      registerLanguage,
    };

    configureSyntaxLanguages(fakeHljs);

    assert.isTrue(registerLanguage.notCalled);
  });

  test('registers only missing custom languages', () => {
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

    assert.isTrue(registerLanguage.calledOnceWithExactly('gn', gnLanguage));
  });

  test('does not throw when registerLanguage is unavailable', () => {
    const fakeHljs: HighlightJS = {
      configure: sinon.stub(),
      getLanguage: sinon.stub().returns(undefined),
      highlight: sinon.stub().returns({value: '', top: undefined}),
    };

    assert.doesNotThrow(() => configureSyntaxLanguages(fakeHljs));
  });

  test('patches objectivec number mode from cpp', () => {
    const objc: HighlightJSLanguage = {
      contains: [{scope: 'number', begin: 'old'}],
    };
    const cppNumberMode = {className: 'number', begin: 'cpp'};
    const cpp: HighlightJSLanguage = {contains: [cppNumberMode]};
    const fakeHljs: HighlightJS = {
      configure: sinon.stub(),
      getLanguage: sinon.stub().callsFake((name: string) => {
        if (name === 'objectivec') return objc;
        if (name === 'cpp') return cpp;
        return undefined;
      }),
      highlight: sinon.stub().returns({value: '', top: undefined}),
      registerLanguage: sinon.spy(),
    };

    configureSyntaxLanguages(fakeHljs);

    assert.equal(objc.contains?.[0], cppNumberMode);
  });
});
