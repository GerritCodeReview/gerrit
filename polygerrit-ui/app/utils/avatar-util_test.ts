/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {assert} from '@open-wc/testing';
import {getGeneratedAvatar} from './avatar-util';

suite('avatar-util', () => {
  test('preserves the colours used by the account dropdown', () => {
    assert.deepEqual(getGeneratedAvatar('John Doe'), {
      initial: 'J',
      color: '#37474f',
    });
    assert.deepEqual(getGeneratedAvatar('Paladox'), {
      initial: 'P',
      color: '#00838f',
    });
  });

  test('is insensitive to surrounding whitespace and case', () => {
    assert.deepEqual(
      getGeneratedAvatar('  PALADOX  '),
      getGeneratedAvatar('paladox')
    );
  });

  test('uses a question mark for an empty name', () => {
    assert.deepEqual(getGeneratedAvatar('   '), getGeneratedAvatar(''));
    assert.equal(getGeneratedAvatar('').initial, '?');
  });

  test('preserves a complete Unicode code point', () => {
    assert.equal(getGeneratedAvatar('Élodie').initial, 'É');
    assert.equal(getGeneratedAvatar('😀 User').initial, '😀');
  });
});
