/**
 * @license
 * Copyright 2016 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {MdIconButton} from '@material/web/iconbutton/icon-button';
import * as sinon from 'sinon';
import '../../../test/common-test-setup';
import './gr-dialog';
import {GrDialog} from './gr-dialog';
import {
  pressKey,
  queryAndAssert,
  waitEventLoop,
} from '../../../test/test-utils';
import {assert, fixture, html} from '@open-wc/testing';
import {GrButton} from '../gr-button/gr-button';

suite('gr-dialog tests', () => {
  let element: GrDialog;

  setup(async () => {
    element = await fixture<GrDialog>(html` <gr-dialog></gr-dialog> `);
    await element.updateComplete;
  });

  test('renders an optional trailing confirm icon', async () => {
    element.confirmLabel = 'Next';
    element.confirmIcon = 'chevron_right';
    await element.updateComplete;
    const icon = element.shadowRoot!.querySelector('#confirm gr-icon');
    assert.equal(icon?.getAttribute('icon'), 'chevron_right');
    element.confirmIcon = '';
    await element.updateComplete;
    assert.isNull(element.shadowRoot!.querySelector('#confirm gr-icon'));
  });

  test('admin confirm chevron inherits the enabled and disabled button colour', async () => {
    element.adminLayout = true;
    element.confirmLabel = 'Next';
    element.confirmIcon = 'chevron_right';
    element.style.setProperty('--admin-dialog-action-height', '40px');
    element.style.setProperty('--admin-dialog-action-padding', '0 16px');
    element.style.setProperty('--admin-dialog-action-min-width', '80px');
    element.style.setProperty('--admin-dialog-icon-action-min-width', '96px');
    await element.updateComplete;
    const confirm = queryAndAssert<GrButton>(element, '#confirm');
    await confirm.updateComplete;
    const icon = confirm.querySelector('gr-icon')!;
    const button = queryAndAssert<HTMLElement>(confirm, 'md-elevated-button');
    assert.equal(getComputedStyle(icon).color, getComputedStyle(button).color);
    assert.isAtLeast(button.getBoundingClientRect().height, 40);
    assert.isAtLeast(button.getBoundingClientRect().width, 96);
    assert.equal(getComputedStyle(button).paddingInlineStart, '16px');
    assert.equal(getComputedStyle(button).paddingInlineEnd, '16px');
    const cancel = queryAndAssert<HTMLElement>(
      element.cancelButton,
      'md-text-button'
    );
    assert.isAtLeast(cancel.getBoundingClientRect().width, 80);
    assert.equal(getComputedStyle(cancel).paddingInlineStart, '16px');
    assert.isAtLeast(
      queryAndAssert<HTMLElement>(button, 'button').getBoundingClientRect()
        .height,
      40
    );
    element.disabled = true;
    await element.updateComplete;
    await confirm.updateComplete;
    assert.equal(getComputedStyle(icon).color, getComputedStyle(button).color);
  });

  test('admin layout tokens do not affect default callers', () => {
    const control = queryAndAssert<HTMLElement>(element, 'header');
    const original = getComputedStyle(control).paddingTop;
    element.style.setProperty('--admin-dialog-header-padding', '0px');
    assert.equal(getComputedStyle(control).paddingTop, original);
    element.setAttribute('admin-layout', '');
    assert.equal(getComputedStyle(control).paddingTop, '0px');
    element.removeAttribute('admin-layout');
    assert.equal(getComputedStyle(control).paddingTop, original);
  });

  test('admin layout keeps the footer outside the scrolling body', async () => {
    element.adminLayout = true;
    await element.updateComplete;
    const body = queryAndAssert<HTMLElement>(element, '.overflow-container');
    const footer = queryAndAssert<HTMLElement>(element, 'footer');
    assert.equal(getComputedStyle(body).overflowY, 'auto');
    assert.equal(getComputedStyle(footer).flexShrink, '0');
    assert.equal(getComputedStyle(footer).flexWrap, 'wrap');
  });

  test('renders', async () => {
    assert.shadowDom.equal(
      element,
      /* HTML */ `<div class="container">
        <header class="heading-3">
          <slot name="header"> </slot>
        </header>
        <main>
          <div class="overflow-container">
            <slot name="main"> </slot>
          </div>
        </main>
        <footer>
          <slot name="footer"></slot>
          <div class="flex-space"></div>
          <gr-button
            aria-disabled="false"
            id="cancel"
            link=""
            role="button"
            tabindex="0"
          >
            Cancel
          </gr-button>
          <gr-button
            aria-disabled="false"
            id="confirm"
            link=""
            primary=""
            role="button"
            tabindex="0"
            title=""
          >
            Confirm
          </gr-button>
        </footer>
      </div> `
    );
  });

  test('renders with loading state', async () => {
    element.loading = true;
    element.loadingLabel = 'Loading!!';
    await element.updateComplete;
    assert.shadowDom.equal(
      element,
      /* HTML */ `<div class="container">
        <header class="heading-3">
          <slot name="header"> </slot>
        </header>
        <main>
          <div class="overflow-container">
            <slot name="main"> </slot>
          </div>
        </main>
        <footer>
          <span class="loadingSpin" aria-label="Loading!!" role="progressbar">
          </span>
          <span class="loadingLabel"> Loading!! </span>
          <slot name="footer"></slot>
          <div class="flex-space"></div>
          <gr-button
            aria-disabled="false"
            id="cancel"
            link=""
            role="button"
            tabindex="0"
          >
            Cancel
          </gr-button>
          <gr-button
            aria-disabled="false"
            id="confirm"
            link=""
            primary=""
            role="button"
            tabindex="0"
            title=""
          >
            Confirm
          </gr-button>
        </footer>
      </div> `
    );
  });

  test('events', () => {
    const confirm = sinon.stub();
    const cancel = sinon.stub();
    element.addEventListener('confirm', confirm);
    element.addEventListener('cancel', cancel);

    queryAndAssert<GrButton>(element, 'gr-button[primary]').click();
    assert.equal(confirm.callCount, 1);

    queryAndAssert<GrButton>(element, 'gr-button:not([primary])').click();
    assert.equal(cancel.callCount, 1);
  });

  test('confirmOnEnter', async () => {
    element.confirmOnEnter = false;
    await element.updateComplete;
    const handleConfirmStub = sinon.stub(element, '_handleConfirm');
    const handleKeydownSpy = sinon.spy(element, '_handleKeydown');
    pressKey(queryAndAssert(element, 'main'), 'Enter');
    await waitEventLoop();

    assert.isTrue(handleKeydownSpy.called);
    assert.isFalse(handleConfirmStub.called);

    element.confirmOnEnter = true;
    await element.updateComplete;

    pressKey(queryAndAssert(element, 'main'), 'Enter');
    await waitEventLoop();

    assert.isTrue(handleConfirmStub.called);
  });

  test('resetFocus', () => {
    const focusStub = sinon.stub(element.confirmButton!, 'focus');
    element.resetFocus();
    assert.isTrue(focusStub.calledOnce);
  });

  suite('tooltip', () => {
    test('tooltip not added by default', () => {
      assert.isNull(element.confirmButton!.getAttribute('has-tooltip'));
    });

    test('tooltip added if confirm tooltip is passed', async () => {
      element.confirmTooltip = 'confirm tooltip';
      await element.updateComplete;
      assert(element.confirmButton!.getAttribute('has-tooltip'));
    });
  });

  test('empty labels hide buttons and flex-space', async () => {
    assert.isNotNull(element.shadowRoot!.querySelector('#cancel'));
    assert.isNotNull(element.shadowRoot!.querySelector('#confirm'));
    assert.isNotNull(element.shadowRoot!.querySelector('.flex-space'));

    element.cancelLabel = '';
    element.confirmLabel = '';
    await element.updateComplete;

    assert.isNull(element.shadowRoot!.querySelector('#cancel'));
    assert.isNull(element.shadowRoot!.querySelector('#confirm'));
    assert.isNull(element.shadowRoot!.querySelector('.flex-space'));
  });
  test('admin layout provides a close action and filled confirm', async () => {
    assert.isNull(element.shadowRoot!.querySelector('.adminClose'));
    element.adminLayout = true;
    await element.updateComplete;
    const close = queryAndAssert<MdIconButton>(element, '.adminClose');
    const cancel = sinon.stub();
    element.addEventListener('cancel', cancel);
    await close.updateComplete;
    close.click();
    sinon.assert.calledOnce(cancel);
    assert.isFalse(element.confirmButton!.hasAttribute('link'));
    element.disableCancel = true;
    await element.updateComplete;
    assert.isTrue(close.disabled);
    element.adminLayout = false;
    await element.updateComplete;
    assert.isNull(element.shadowRoot!.querySelector('.adminClose'));
    assert.isTrue(element.confirmButton!.hasAttribute('link'));
  });
});
