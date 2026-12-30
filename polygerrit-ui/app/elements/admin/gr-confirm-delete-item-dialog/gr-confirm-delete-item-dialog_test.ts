/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import * as sinon from 'sinon';
import '../../../test/common-test-setup';
import './gr-confirm-delete-item-dialog';
import {GrConfirmDeleteItemDialog} from './gr-confirm-delete-item-dialog';
import {queryAndAssert} from '../../../test/test-utils';
import {GrDialog} from '../../shared/gr-dialog/gr-dialog';
import {assert, fixture, html} from '@open-wc/testing';

suite('gr-confirm-delete-item-dialog tests', () => {
  let element: GrConfirmDeleteItemDialog;

  setup(async () => {
    element = await fixture(
      html`<gr-confirm-delete-item-dialog></gr-confirm-delete-item-dialog>`
    );
  });

  test('admin layout tokens do not affect default callers', async () => {
    const control = queryAndAssert<HTMLElement>(element, '.main > div');
    const original = getComputedStyle(control).paddingTop;
    element.style.setProperty('--admin-dialog-delete-item-padding', '12px');
    assert.equal(getComputedStyle(control).paddingTop, original);
    const dialog = queryAndAssert<GrDialog>(element, 'gr-dialog');
    assert.isFalse(dialog.hasAttribute('admin-layout'));
    element.setAttribute('admin-layout', '');
    await element.updateComplete;
    assert.isTrue(dialog.hasAttribute('admin-layout'));
    assert.equal(
      getComputedStyle(queryAndAssert<HTMLElement>(element, '.main > div'))
        .paddingTop,
      '12px'
    );
    element.removeAttribute('admin-layout');
    await element.updateComplete;
    assert.isFalse(dialog.hasAttribute('admin-layout'));
    assert.equal(
      getComputedStyle(queryAndAssert<HTMLElement>(element, '.main > div'))
        .paddingTop,
      original
    );
  });

  test('admin layout shows the long reference and its repository', async () => {
    element.adminLayout = true;
    element.itemTypeName = 'Branch';
    element.item = 'stable-2.14-2020.11.notedb-refs-tags';
    element.repository = 'gerrit';
    await element.updateComplete;
    assert.equal(
      queryAndAssert(element, '.main strong').textContent,
      element.item
    );
    assert.include(queryAndAssert(element, '.main').textContent, 'gerrit');
    assert.include(
      queryAndAssert(element, '.warning').textContent,
      'reference will be removed'
    );
    assert.equal(
      queryAndAssert<GrDialog>(element, 'gr-dialog').confirmLabel,
      'Delete branch'
    );
  });

  test('render', () => {
    assert.shadowDom.equal(
      element,
      /* HTML */ `
        <gr-dialog
          confirm-label="Delete UNKNOWN ITEM TYPE"
          confirm-on-enter=""
          role="dialog"
        >
          <div class="header" slot="header">UNKNOWN ITEM TYPE Deletion</div>
          <div class="main" slot="main">
            <label for="branchInput">
              Do you really want to delete the following UNKNOWN ITEM TYPE?
            </label>
            <div>UNKNOWN ITEM</div>
          </div>
        </gr-dialog>
      `
    );
  });

  test('_handleConfirmTap', () => {
    const confirmHandler = sinon.stub();
    element.addEventListener('confirm', confirmHandler);
    queryAndAssert<GrDialog>(element, 'gr-dialog').dispatchEvent(
      new CustomEvent('confirm', {
        composed: true,
        bubbles: false,
      })
    );
    assert.equal(confirmHandler.callCount, 1);
  });

  test('_handleCancelTap', () => {
    const cancelHandler = sinon.stub();
    element.addEventListener('cancel', cancelHandler);
    queryAndAssert<GrDialog>(element, 'gr-dialog').dispatchEvent(
      new CustomEvent('cancel', {
        composed: true,
        bubbles: false,
      })
    );
    assert.equal(cancelHandler.callCount, 1);
  });
});
