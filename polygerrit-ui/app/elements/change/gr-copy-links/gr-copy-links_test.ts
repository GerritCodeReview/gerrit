/**
 * @license
 * Copyright 2022 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import * as sinon from 'sinon';
import '../../../test/common-test-setup';
import {assert, fixture, html} from '@open-wc/testing';
import './gr-copy-links';
import {GrCopyLinks} from './gr-copy-links';
import {pressKey, queryAndAssert, waitUntil} from '../../../test/test-utils';
import {GrButton} from '../../shared/gr-button/gr-button';
import {GrCopyClipboard} from '../../shared/gr-copy-clipboard/gr-copy-clipboard';
import {MdMenu} from '@material/web/menu/menu';

suite('gr-copy-links tests', () => {
  let element: GrCopyLinks;
  setup(async () => {
    const links = [
      {
        label: 'Change ID',
        shortcut: 'd',
        value: '123456',
      },
    ];
    element = await fixture<GrCopyLinks>(
      html`<gr-copy-links .copyLinks=${links}></gr-copy-links>`
    );
    await element.updateComplete;
    // md-menu requires anchor to be set
    // so we create a dummy element to allow
    // us to open it.
    const button = document.createElement('button');
    const mdMenu = element.shadowRoot?.querySelector('md-menu');
    mdMenu!.anchorElement = button;
    element.openDropdown();
    await waitUntil(() => element.isDropdownOpen);
    await element.updateComplete;
  });

  test('renders', () => {
    assert.shadowDom.equal(
      element,
      /* HTML */ `<md-menu default-focus="none" open="" quick="" tabindex="-1">
        <div class="dropdown-content">
          <div class="copy-link-row">
            <gr-copy-clipboard
              buttontitle="Copy Change ID to clipboard"
              copytargetname="Change ID"
              id="Change_ID-field-copy-clipboard"
              label="Change ID"
              nowrap=""
              shortcut="l - d"
              text="123456"
            >
            </gr-copy-clipboard>
          </div>
        </div>
      </md-menu>`
    );
  });

  test('click writes to clipboard', () => {
    const clipboardStub = sinon.stub(navigator.clipboard, 'writeText');
    const copyClipboard = queryAndAssert<GrCopyClipboard>(
      element,
      'gr-copy-clipboard'
    );
    const copyBtn = queryAndAssert<GrButton>(copyClipboard, '.copyToClipboard');
    copyBtn.click();
    assert.isTrue(clipboardStub.called);
    assert.isTrue(clipboardStub.calledWith('123456'));
  });

  test('shorcuts writes to clipboard', () => {
    const clipboardStub = sinon.stub(window.navigator.clipboard, 'writeText');
    const mdMenu = queryAndAssert<MdMenu>(element, 'md-menu');
    pressKey(mdMenu, 'd');
    assert.isTrue(clipboardStub.called);
    assert.isTrue(clipboardStub.calledWith('123456'));
  });

  test('horizontalAlign left sets corners correctly', async () => {
    element.horizontalAlign = 'left';
    await element.updateComplete;
    const mdMenu = queryAndAssert<MdMenu>(element, 'md-menu');
    assert.equal(mdMenu.menuCorner, 'start-start');
    assert.equal(mdMenu.anchorCorner, 'end-start');
  });

  test('horizontalAlign right sets corners correctly', async () => {
    element.horizontalAlign = 'right';
    await element.updateComplete;
    const mdMenu = queryAndAssert<MdMenu>(element, 'md-menu');
    assert.equal(mdMenu.menuCorner, 'start-end');
    assert.equal(mdMenu.anchorCorner, 'end-end');
  });

  test('openDropdown selects textarea when first link is multiline', async () => {
    const multilineElement = await fixture<GrCopyLinks>(
      html`<gr-copy-links
        .copyLinks=${[
          {
            label: 'Multiline',
            shortcut: 'm',
            value: 'line 1\nline 2',
            multiline: true,
          },
        ]}
      ></gr-copy-links>`
    );
    await multilineElement.updateComplete;

    const copyClipboard = queryAndAssert<GrCopyClipboard>(
      multilineElement,
      'gr-copy-clipboard'
    );
    const textarea = queryAndAssert<HTMLTextAreaElement>(
      copyClipboard,
      'textarea#input'
    );
    const selectStub = sinon.stub(textarea, 'select');

    const button = document.createElement('button');
    multilineElement.openDropdown(button);
    await waitUntil(() => multilineElement.isDropdownOpen);
    await waitUntil(() => selectStub.called);
    assert.isTrue(selectStub.calledOnce);
  });
});
