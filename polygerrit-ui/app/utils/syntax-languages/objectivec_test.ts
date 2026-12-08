/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import * as sinon from 'sinon';
import {assert} from '@open-wc/testing';
import '../../test/common-test-setup';
import {
  HighlightJS,
  HighlightJSLanguage,
  HighlightJSMode,
} from '../../types/types';
import {patchObjectiveCLanguage} from './objectivec';

function createFakeHljs(
  languages: Record<string, HighlightJSLanguage | undefined>
): HighlightJS {
  return {
    configure: sinon.stub(),
    getLanguage: sinon
      .stub()
      .callsFake((name: string) => languages[name] ?? undefined),
    highlight: sinon.stub().returns({value: '', top: undefined}),
  };
}

suite('objectivec syntax language patch tests', () => {
  test('replaces objectivec className number mode with cpp number mode', () => {
    const commentMode: HighlightJSMode = {className: 'comment', begin: '//'};
    const objcNumberMode: HighlightJSMode = {className: 'number', begin: 'old'};
    const cppNumberMode: HighlightJSMode = {className: 'number', begin: 'cpp'};
    const objc: HighlightJSLanguage = {
      contains: [commentMode, objcNumberMode],
    };
    const cpp: HighlightJSLanguage = {
      contains: [{className: 'string'}, cppNumberMode],
    };

    patchObjectiveCLanguage(createFakeHljs({objectivec: objc, cpp}));

    assert.deepEqual(objc.contains, [commentMode, cppNumberMode]);
  });

  test('replaces objectivec scope number mode with cpp scope number mode', () => {
    const objcNumberMode: HighlightJSMode = {scope: 'number', begin: 'old'};
    const cppNumberMode: HighlightJSMode = {scope: 'number', begin: 'cpp'};
    const objc: HighlightJSLanguage = {contains: [objcNumberMode]};
    const cpp: HighlightJSLanguage = {contains: [cppNumberMode]};

    patchObjectiveCLanguage(createFakeHljs({objectivec: objc, cpp}));

    assert.equal(objc.contains?.[0], cppNumberMode);
  });

  test('is idempotent when called repeatedly', () => {
    const objcNumberMode: HighlightJSMode = {scope: 'number', begin: 'old'};
    const cppNumberMode: HighlightJSMode = {className: 'number', begin: 'cpp'};
    const objc: HighlightJSLanguage = {contains: [objcNumberMode]};
    const cpp: HighlightJSLanguage = {contains: [cppNumberMode]};
    const fakeHljs = createFakeHljs({objectivec: objc, cpp});

    patchObjectiveCLanguage(fakeHljs);
    patchObjectiveCLanguage(fakeHljs);

    assert.equal(objc.contains?.[0], cppNumberMode);
  });

  test('does not throw or mutate when languages or modes are missing', () => {
    const stringMode: HighlightJSMode = {className: 'string'};
    const objcWithoutNumber: HighlightJSLanguage = {contains: [stringMode]};
    const objcWithoutContains: HighlightJSLanguage = {};
    const cppWithoutNumber: HighlightJSLanguage = {contains: [stringMode]};
    const cppWithNumber: HighlightJSLanguage = {
      contains: [{className: 'number'}],
    };

    assert.doesNotThrow(() => patchObjectiveCLanguage(createFakeHljs({})));
    assert.doesNotThrow(() =>
      patchObjectiveCLanguage(
        createFakeHljs({objectivec: objcWithoutContains, cpp: cppWithNumber})
      )
    );
    assert.doesNotThrow(() =>
      patchObjectiveCLanguage(
        createFakeHljs({objectivec: objcWithoutNumber, cpp: cppWithNumber})
      )
    );
    assert.deepEqual(objcWithoutNumber.contains, [stringMode]);

    const objcWithNumber: HighlightJSLanguage = {
      contains: [{className: 'number', begin: 'old'}],
    };
    assert.doesNotThrow(() =>
      patchObjectiveCLanguage(
        createFakeHljs({objectivec: objcWithNumber, cpp: cppWithoutNumber})
      )
    );
    assert.equal(objcWithNumber.contains?.[0].begin, 'old');
  });
});
