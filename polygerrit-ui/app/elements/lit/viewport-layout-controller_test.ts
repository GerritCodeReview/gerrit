/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../test/common-test-setup';
import {assert} from '@open-wc/testing';
import {LitElement} from 'lit';
import {customElement} from 'lit/decorators.js';
import * as sinon from 'sinon';
import {
  observeViewportLayout,
  ViewportLayoutController,
} from './viewport-layout-controller';

@customElement('viewport-layout-test-host')
class TestHost extends LitElement {}

suite('viewport layout', () => {
  test('shares queries, updates only the matching attribute and cleans up', () => {
    const matchMedia = sinon.spy(window, 'matchMedia');
    const first = new TestHost();
    const second = new TestHost();
    const stopFirst = observeViewportLayout(first);
    const stopSecond = observeViewportLayout(second);
    try {
      assert.equal(matchMedia.callCount, 4);
      const desktopQuery = matchMedia.firstCall.returnValue;
      const matches = !desktopQuery.matches;
      const narrow = first.hasAttribute('narrow-layout');
      desktopQuery.dispatchEvent(new MediaQueryListEvent('change', {matches}));
      assert.equal(first.hasAttribute('desktop-layout'), matches);
      assert.equal(second.hasAttribute('desktop-layout'), matches);
      assert.equal(first.hasAttribute('narrow-layout'), narrow);
      stopFirst();
      assert.isFalse(first.hasAttribute('desktop-layout'));
      desktopQuery.dispatchEvent(
        new MediaQueryListEvent('change', {matches: true})
      );
      assert.isFalse(first.hasAttribute('desktop-layout'));
      assert.isTrue(second.hasAttribute('desktop-layout'));
    } finally {
      stopFirst();
      stopSecond();
    }
    assert.isFalse(second.hasAttribute('desktop-layout'));
    const third = new TestHost();
    const stopThird = observeViewportLayout(third);
    try {
      assert.equal(matchMedia.callCount, 8);
      const oldQuery = matchMedia.firstCall.returnValue;
      oldQuery.dispatchEvent(
        new MediaQueryListEvent('change', {matches: !oldQuery.matches})
      );
      assert.equal(
        third.hasAttribute('desktop-layout'),
        matchMedia.getCall(4).returnValue.matches
      );
    } finally {
      stopThird();
    }
  });

  test('notifies reactive consumers only when desktop layout changes', () => {
    const matchMedia = sinon.spy(window, 'matchMedia');
    const host = new TestHost();
    const onDesktopChange = sinon.spy();
    const controller = new ViewportLayoutController(host, onDesktopChange);
    controller.hostConnected();
    try {
      const desktopQuery = matchMedia.firstCall.returnValue;
      const narrowQuery = matchMedia.getCall(2).returnValue;
      const desktop = controller.isDesktop;
      assert.isTrue(onDesktopChange.calledOnce);
      narrowQuery.dispatchEvent(
        new MediaQueryListEvent('change', {matches: !narrowQuery.matches})
      );
      assert.isTrue(onDesktopChange.calledOnce);
      desktopQuery.dispatchEvent(
        new MediaQueryListEvent('change', {matches: !desktop})
      );
      assert.equal(controller.isDesktop, !desktop);
      assert.isTrue(onDesktopChange.calledTwice);
      desktopQuery.dispatchEvent(
        new MediaQueryListEvent('change', {matches: !desktop})
      );
      assert.isTrue(onDesktopChange.calledTwice);
      controller.hostDisconnected();
      desktopQuery.dispatchEvent(
        new MediaQueryListEvent('change', {matches: desktop})
      );
      assert.isTrue(onDesktopChange.calledTwice);
    } finally {
      controller.hostDisconnected();
    }
  });
});
