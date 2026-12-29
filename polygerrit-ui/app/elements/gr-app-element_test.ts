/**
 * @license
 * Copyright 2023 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../test/common-test-setup';
import './gr-app';
import {assert, fixture, html} from '@open-wc/testing';
import {GrAppElement} from './gr-app-element';
import {GerritView} from '../services/router/router-model';
import {queryAndAssert} from '../test/test-utils';

suite('gr-app-element tests', () => {
  let element: GrAppElement;

  setup(async () => {
    element = await fixture<GrAppElement>(
      html`<gr-app-element></gr-app-element>`
    );
    await element.updateComplete;
  });

  test('renders', () => {
    assert.shadowDom.equal(
      element,
      /* HTML */ `
        <gr-endpoint-decorator name="banner"> </gr-endpoint-decorator>
        <gr-main-header loggedin id="mainHeader" role="banner">
        </gr-main-header>
        <main>
          <div class="errorView" id="errorView">
            <div class="errorEmoji"></div>
            <div class="errorText"></div>
            <div class="errorMoreInfo"></div>
          </div>
        </main>
        <footer>
          <div>
            Powered by
            <a
              href="https://www.gerritcodereview.com/"
              rel="noopener noreferrer"
              target="_blank"
            >
              Gerrit Code Review
            </a>
            ()
            <gr-endpoint-decorator name="footer-left"> </gr-endpoint-decorator>
          </div>
          <div>
            Press “?” for keyboard shortcuts
            <gr-endpoint-decorator name="footer-right"> </gr-endpoint-decorator>
          </div>
        </footer>
        <gr-endpoint-decorator name="plugin-overlay"> </gr-endpoint-decorator>
        <gr-error-manager id="errorManager"> </gr-error-manager>
        <gr-plugin-host id="plugins"> </gr-plugin-host>
      `
    );
  });

  test('exposes the shared responsive layout on the app root', () => {
    assert.equal(
      element.hasAttribute('desktop-layout'),
      window.matchMedia('screen and (width > 53em)').matches
    );
    assert.equal(
      element.hasAttribute('narrow-layout'),
      window.matchMedia('screen and (max-width: 24em)').matches
    );
  });

  test('keeps the configured app and footer backgrounds on navigation', async () => {
    element.style.setProperty('--background-color-secondary', '#123456');
    element.style.setProperty('--footer-background', '#654321');
    const main = queryAndAssert<HTMLElement>(element, 'main');
    const footer = queryAndAssert<HTMLElement>(element, 'footer');
    const mainBackground = getComputedStyle(main).backgroundColor;
    const mainPadding = getComputedStyle(main).paddingBottom;
    const footerPadding = getComputedStyle(footer).padding;
    for (const view of [
      GerritView.ADMIN,
      GerritView.REPO,
      GerritView.GROUP,
      GerritView.DOCUMENTATION_SEARCH,
      GerritView.SEARCH,
      undefined,
    ]) {
      element.view = view;
      await element.updateComplete;
      assert.equal(
        getComputedStyle(element).backgroundColor,
        'rgb(18, 52, 86)'
      );
      assert.equal(getComputedStyle(main).backgroundColor, mainBackground);
      assert.equal(
        getComputedStyle(footer).backgroundColor,
        'rgb(101, 67, 33)'
      );
      assert.equal(getComputedStyle(main).paddingBottom, mainPadding);
      assert.equal(getComputedStyle(footer).padding, footerPadding);
    }
  });
});
