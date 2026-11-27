/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import * as sinon from 'sinon';
import '../../../test/common-test-setup';
import './gr-list-view';
import {GrListView} from './gr-list-view';
import {queryAndAssert, stubBaseUrl} from '../../../test/test-utils';
import {MdFilledButton} from '@material/web/button/filled-button';
import {MdOutlinedButton} from '@material/web/button/outlined-button';
import {MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import {assert, fixture, html, waitUntil} from '@open-wc/testing';
import {testResolver} from '../../../test/common-test-setup';
import {navigationToken} from '../../core/gr-navigation/gr-navigation';

suite('gr-list-view tests', () => {
  let element: GrListView;

  setup(async () => {
    element = await fixture(html`<gr-list-view></gr-list-view>`);
    await element.updateComplete;

    await Promise.all([
      queryAndAssert<MdFilledButton>(element, '#createNew').updateComplete,
      queryAndAssert<MdOutlinedTextField>(element, '#filterInput')
        .updateComplete,
      queryAndAssert<MdOutlinedButton>(element, '#prevArrow').updateComplete,
      queryAndAssert<MdOutlinedButton>(element, '#nextArrow').updateComplete,
    ]);
  });

  test('render', async () => {
    await waitUntil(() =>
      ['#createNew', '#prevArrow', '#nextArrow'].every(id =>
        queryAndAssert(element, id).hasAttribute('has-icon')
      )
    );

    assert.shadowDom.equal(
      element,
      /* HTML */ `
        <div id="topContainer">
          <div class="listHeading">
            <slot name="heading"> </slot>
          </div>
          <div class="sharedListHeading">
            <slot name="mobile-heading"> </slot>
          </div>
          <div id="createNewContainer">
            <slot name="createNewContainerTop"> </slot>
            <md-filled-button has-icon="" hidden="" id="createNew" value="">
              <gr-icon aria-hidden="true" icon="add" slot="icon"> </gr-icon>
              Create New
            </md-filled-button>
            <slot name="createNewContainerBottom"> </slot>
          </div>
        </div>
        <div class="afterHeading">
          <slot name="after-heading"> </slot>
        </div>
        <div class="filterContainer">
          <md-outlined-text-field
            autocomplete=""
            data-aria-label="Filter"
            has-leading-icon=""
            id="filterInput"
            inputmode=""
            placeholder="Filter"
            type="text"
          >
            <gr-icon aria-hidden="true" icon="search" slot="leading-icon">
            </gr-icon>
          </md-outlined-text-field>
        </div>
        <div class="listSurface">
          <div class="listContent">
            <slot> </slot>
          </div>
          <nav aria-label="Pagination" class="pagination">
            <md-outlined-button
              class="paginationButton"
              data-aria-label="Previous page"
              disabled=""
              has-icon=""
              id="prevArrow"
              value=""
            >
              <gr-icon aria-hidden="true" icon="chevron_left" slot="icon">
              </gr-icon>
              Previous
            </md-outlined-button>
            <span aria-current="page" aria-label="Page 1" class="currentPage">
              1
            </span>
            <md-outlined-button
              class="paginationButton"
              data-aria-label="Next page"
              disabled=""
              has-icon=""
              id="nextArrow"
              trailing-icon=""
              value=""
            >
              Next
              <gr-icon aria-hidden="true" icon="chevron_right" slot="icon">
              </gr-icon>
            </md-outlined-button>
          </nav>
        </div>
      `
    );
  });

  test('computeNavLink', () => {
    element.offset = 25;
    element.itemsPerPage = 25;
    element.filter = 'test';
    element.path = '/base/admin/projects';

    stubBaseUrl('/base');

    assert.equal(
      element.computeNavLink(1),
      '/base/admin/projects/q/filter:test,50'
    );

    assert.equal(
      element.computeNavLink(-1),
      '/base/admin/projects/q/filter:test'
    );

    element.filter = undefined;

    assert.equal(element.computeNavLink(1), '/base/admin/projects,50');

    assert.equal(element.computeNavLink(-1), '/base/admin/projects');

    element.filter = 'plugins/';

    assert.equal(
      element.computeNavLink(1),
      '/base/admin/projects/q/filter:plugins/,50'
    );
  });

  test('user input triggers debounced navigation', async () => {
    const setUrlStub = sinon.stub(testResolver(navigationToken), 'setUrl');

    element.path = '/admin/projects';
    await element.updateComplete;

    const input = queryAndAssert<MdOutlinedTextField>(element, '#filterInput');

    input.value = 'test';
    input.dispatchEvent(
      new Event('input', {
        bubbles: true,
        composed: true,
      })
    );

    assert.equal(element.filter, 'test');
    assert.isFalse(setUrlStub.called);

    await waitUntil(() => setUrlStub.called);

    assert.deepEqual(setUrlStub.args, [['/admin/projects/q/filter:test']]);
  });

  test('programmatic filter changes do not trigger navigation', async () => {
    const debounceReloadStub = sinon.stub(element, 'debounceReload');

    const setUrlStub = sinon.stub(testResolver(navigationToken), 'setUrl');

    element.path = '/admin/projects';

    const input = queryAndAssert<MdOutlinedTextField>(element, '#filterInput');

    element.filter = 'test';
    await element.updateComplete;
    await input.updateComplete;

    assert.equal(input.value, 'test');

    element.filter = undefined;
    await element.updateComplete;
    await input.updateComplete;

    assert.equal(input.value, '');

    element.filter = '';
    await element.updateComplete;
    await input.updateComplete;

    assert.equal(input.value, '');
    assert.isFalse(debounceReloadStub.called);
    assert.isFalse(setUrlStub.called);
  });

  test('next button', async () => {
    element.itemsPerPage = 25;
    element.items = Array.from({length: 26});
    element.loading = false;
    await element.updateComplete;

    const nextButton = queryAndAssert<MdOutlinedButton>(element, '#nextArrow');

    assert.isFalse(element.hideNextArrow());
    assert.isFalse(nextButton.disabled);

    element.loading = true;
    await element.updateComplete;

    assert.isTrue(element.hideNextArrow());
    assert.isTrue(nextButton.disabled);

    element.loading = false;
    await element.updateComplete;

    assert.isFalse(element.hideNextArrow());
    assert.isFalse(nextButton.disabled);

    element.items = [];
    await element.updateComplete;

    assert.isTrue(element.hideNextArrow());
    assert.isTrue(nextButton.disabled);

    element.items = Array.from({length: 4});
    await element.updateComplete;

    assert.isTrue(element.hideNextArrow());
    assert.isTrue(nextButton.disabled);

    element.items = Array.from({length: 25});
    await element.updateComplete;

    assert.isTrue(element.hideNextArrow());
    assert.isTrue(nextButton.disabled);
  });

  test('prev button', async () => {
    const previousButton = queryAndAssert<MdOutlinedButton>(
      element,
      '#prevArrow'
    );

    element.loading = true;
    element.offset = 25;
    await element.updateComplete;

    assert.isTrue(previousButton.disabled);

    element.loading = false;
    element.offset = 0;
    await element.updateComplete;

    assert.isTrue(previousButton.disabled);

    element.offset = 25;
    await element.updateComplete;

    assert.isFalse(previousButton.disabled);
  });

  test('createNew button appears correctly', async () => {
    const createButton = queryAndAssert<MdFilledButton>(element, '#createNew');

    assert.isTrue(createButton.hidden);

    element.createNew = true;
    await element.updateComplete;

    assert.isFalse(createButton.hidden);
  });

  test('fires create clicked event when button tapped', async () => {
    const clickHandler = sinon.stub();

    element.addEventListener('create-clicked', clickHandler);
    element.createNew = true;
    await element.updateComplete;

    const createButton = queryAndAssert<MdFilledButton>(element, '#createNew');

    await createButton.updateComplete;

    createButton.click();

    assert.isTrue(clickHandler.calledOnce);
  });

  test('next/prev links change when path changes', async () => {
    const BRANCHES_PATH = '/path/to/branches';
    const TAGS_PATH = '/path/to/tags';

    element.offset = 25;
    element.itemsPerPage = 25;
    element.items = Array.from({length: 26});
    element.filter = '';
    element.loading = false;
    element.path = BRANCHES_PATH;
    await element.updateComplete;

    const previousButton = queryAndAssert<MdOutlinedButton>(
      element,
      '#prevArrow'
    );

    const nextButton = queryAndAssert<MdOutlinedButton>(element, '#nextArrow');

    await Promise.all([
      previousButton.updateComplete,
      nextButton.updateComplete,
    ]);

    assert.isFalse(previousButton.disabled);
    assert.isFalse(nextButton.disabled);

    assert.equal(previousButton.href, BRANCHES_PATH);
    assert.equal(nextButton.href, `${BRANCHES_PATH},50`);

    element.path = TAGS_PATH;
    await element.updateComplete;

    await Promise.all([
      previousButton.updateComplete,
      nextButton.updateComplete,
    ]);

    assert.equal(previousButton.href, TAGS_PATH);
    assert.equal(nextButton.href, `${TAGS_PATH},50`);

    element.offset = 0;
    await element.updateComplete;

    await Promise.all([
      previousButton.updateComplete,
      nextButton.updateComplete,
    ]);

    assert.isTrue(previousButton.disabled);
    assert.equal(previousButton.href, '');
    assert.isFalse(nextButton.disabled);
    assert.equal(nextButton.href, `${TAGS_PATH},25`);
  });

  test('computePage', () => {
    element.offset = 0;
    element.itemsPerPage = 25;

    assert.equal(element.computePage(), 1);

    element.offset = 50;
    element.itemsPerPage = 25;

    assert.equal(element.computePage(), 3);
  });
});
