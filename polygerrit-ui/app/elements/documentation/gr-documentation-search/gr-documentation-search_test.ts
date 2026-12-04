/**
 * @license
 * Copyright 2018 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import * as sinon from 'sinon';
import '../../../test/common-test-setup';
import './gr-documentation-search';
import {GrDocumentationSearch} from './gr-documentation-search';
import {
  mockPromise,
  query,
  queryAll,
  queryAndAssert,
  stubBaseUrl,
  stubRestApi,
} from '../../../test/test-utils';
import {DocResult} from '../../../types/common';
import {assert, fixture, html, waitUntil} from '@open-wc/testing';
import {setViewport} from '@web/test-runner-commands';
import {GrListView} from '../../shared/gr-list-view/gr-list-view';
import {MdOutlinedButton} from '@material/web/button/outlined-button';
import {MdIconButton} from '@material/web/iconbutton/icon-button';
import {MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import {testResolver} from '../../../test/common-test-setup';
import {navigationToken} from '../../core/gr-navigation/gr-navigation';
import {documentationViewModelToken} from '../../../models/views/documentation';
import {GerritView} from '../../../services/router/router-model';

function documentationGenerator(counter: number): DocResult {
  return {
    title: `Gerrit Code Review - REST API Developers Notes${counter}`,
    url: 'Documentation/dev-rest-api.html',
  };
}

function createDocumentationList(n: number): DocResult[] {
  const list: DocResult[] = [];
  for (let i = 0; i < n; ++i) {
    list.push(documentationGenerator(i));
  }
  return list;
}

suite('gr-documentation-search tests', () => {
  let element: GrDocumentationSearch;
  let documentationSearches: DocResult[];
  let previousViewport: {width: number; height: number};
  let setUrl: sinon.SinonStub;

  function listView() {
    return queryAndAssert<GrListView>(element, 'gr-list-view');
  }

  async function settle() {
    await element.updateComplete;
    await listView().updateComplete;
  }

  function links() {
    return Array.from(
      queryAll<HTMLAnchorElement>(element, '.documentationLink')
    );
  }

  function resultCount() {
    return queryAndAssert(element, '.resultCount')
      .textContent?.trim()
      .replace(/\s+/g, ' ');
  }

  function pageButton(id: '#prevArrow' | '#nextArrow') {
    return queryAndAssert<MdOutlinedButton>(listView(), id);
  }

  async function changePage(id: '#prevArrow' | '#nextArrow') {
    const button = pageButton(id);
    await button.updateComplete;
    button.click();
    await settle();
    await pageButton('#prevArrow').updateComplete;
    await pageButton('#nextArrow').updateComplete;
  }

  setup(async () => {
    previousViewport = {width: window.innerWidth, height: window.innerHeight};
    await setViewport({width: 1280, height: 800});
    setUrl = sinon.stub(testResolver(navigationToken), 'setUrl');
    element = await fixture(
      html`<gr-documentation-search></gr-documentation-search>`
    );
    await settle();
    await waitUntil(() => listView().hasAttribute('desktop-layout'));
  });

  teardown(async () => {
    await setViewport(previousViewport);
  });

  test('links to the documentation index under the base URL', async () => {
    stubBaseUrl('/base');
    element.requestUpdate();
    await settle();

    const button = queryAndAssert<MdIconButton>(
      element,
      '.documentationIndexLink'
    );
    await button.updateComplete;
    assert.equal(button.href, '/base/Documentation/');
    assert.equal(button.title, 'Open documentation index');
    const link = queryAndAssert<HTMLAnchorElement>(button, 'a');
    assert.equal(link.getAttribute('href'), '/base/Documentation/');
    assert.equal(link.getAttribute('aria-label'), 'Open documentation index');
    assert.equal(link.target, '');
    assert.equal(link.tabIndex, 0);
    assert.isAtLeast(link.getBoundingClientRect().width, 48);
    assert.isAtLeast(link.getBoundingClientRect().height, 48);

    await setViewport({width: 360, height: 740});
    await waitUntil(
      () => window.matchMedia('screen and (width <= 53em)').matches
    );
    await settle();
    const bounds = link.getBoundingClientRect();
    assert.isAtLeast(bounds.width, 48);
    assert.isAtLeast(bounds.height, 48);
    assert.isAtLeast(bounds.left, 0);
    assert.isAtMost(bounds.right, window.innerWidth);
  });

  suite('list with searches for documentation', () => {
    let searchStub: sinon.SinonStub;

    setup(async () => {
      documentationSearches = createDocumentationList(26);
      searchStub = stubRestApi('getDocumentationSearches').resolves(
        documentationSearches
      );
      element.filter = 'test';
      await element.getDocumentationSearches();
      await settle();
    });

    test('test for test repo in the list', async () => {
      assert.equal(
        element.documentationSearches![1].title,
        'Gerrit Code Review - REST API Developers Notes1'
      );
      assert.equal(
        element.documentationSearches![1].url,
        'Documentation/dev-rest-api.html'
      );
    });

    test('render', () => {
      // prettier-ignore
      assert.shadowDom.equal(
        element,
        /* HTML */ `
          <gr-list-view modern-layout="" desktop-layout="" local-pagination="">
            <header class="pageHeading" slot="heading">
              <gr-icon aria-hidden="true" icon="description"></gr-icon>
              <h1>Documentation Search</h1>
              <p>Search and browse Gerrit documentation.</p>
              <md-icon-button
                class="documentationIndexLink"
                data-aria-label="Open documentation index"
                href="/Documentation/"
                title="Open documentation index"
                value=""
              >
                <gr-icon aria-hidden="true" icon="list"></gr-icon>
              </md-icon-button>
            </header>
            <table
              aria-busy="false"
              aria-label="Documentation search results"
              class="genericList"
              id="list"
              role="table"
            >
              <thead role="rowgroup">
                <tr class="headerRow" role="row">
                  <th class="name topHeader" role="columnheader" scope="col">
                    Document name
                  </th>
                </tr>
              </thead>
              <tbody role="rowgroup">
                <tr class="table" role="row">
                  <td class="name" role="cell">
                    <a class="documentationLink" href="/Documentation/dev-rest-api.html">
                      <gr-icon aria-hidden="true" icon="description"></gr-icon>
                      <span>Gerrit Code Review - REST API Developers Notes0</span>
                      <gr-icon aria-hidden="true" icon="chevron_right"></gr-icon>
                    </a>
                  </td>
                </tr>
                <tr class="table" role="row">
                  <td class="name" role="cell">
                    <a class="documentationLink" href="/Documentation/dev-rest-api.html">
                      <gr-icon aria-hidden="true" icon="description"></gr-icon>
                      <span>Gerrit Code Review - REST API Developers Notes1</span>
                      <gr-icon aria-hidden="true" icon="chevron_right"></gr-icon>
                    </a>
                  </td>
                </tr>
                <tr class="table" role="row">
                  <td class="name" role="cell">
                    <a class="documentationLink" href="/Documentation/dev-rest-api.html">
                      <gr-icon aria-hidden="true" icon="description"></gr-icon>
                      <span>Gerrit Code Review - REST API Developers Notes2</span>
                      <gr-icon aria-hidden="true" icon="chevron_right"></gr-icon>
                    </a>
                  </td>
                </tr>
                <tr class="table" role="row">
                  <td class="name" role="cell">
                    <a class="documentationLink" href="/Documentation/dev-rest-api.html">
                      <gr-icon aria-hidden="true" icon="description"></gr-icon>
                      <span>Gerrit Code Review - REST API Developers Notes3</span>
                      <gr-icon aria-hidden="true" icon="chevron_right"></gr-icon>
                    </a>
                  </td>
                </tr>
                <tr class="table" role="row">
                  <td class="name" role="cell">
                    <a class="documentationLink" href="/Documentation/dev-rest-api.html">
                      <gr-icon aria-hidden="true" icon="description"></gr-icon>
                      <span>Gerrit Code Review - REST API Developers Notes4</span>
                      <gr-icon aria-hidden="true" icon="chevron_right"></gr-icon>
                    </a>
                  </td>
                </tr>
                <tr class="table" role="row">
                  <td class="name" role="cell">
                    <a class="documentationLink" href="/Documentation/dev-rest-api.html">
                      <gr-icon aria-hidden="true" icon="description"></gr-icon>
                      <span>Gerrit Code Review - REST API Developers Notes5</span>
                      <gr-icon aria-hidden="true" icon="chevron_right"></gr-icon>
                    </a>
                  </td>
                </tr>
                <tr class="table" role="row">
                  <td class="name" role="cell">
                    <a class="documentationLink" href="/Documentation/dev-rest-api.html">
                      <gr-icon aria-hidden="true" icon="description"></gr-icon>
                      <span>Gerrit Code Review - REST API Developers Notes6</span>
                      <gr-icon aria-hidden="true" icon="chevron_right"></gr-icon>
                    </a>
                  </td>
                </tr>
                <tr class="table" role="row">
                  <td class="name" role="cell">
                    <a class="documentationLink" href="/Documentation/dev-rest-api.html">
                      <gr-icon aria-hidden="true" icon="description"></gr-icon>
                      <span>Gerrit Code Review - REST API Developers Notes7</span>
                      <gr-icon aria-hidden="true" icon="chevron_right"></gr-icon>
                    </a>
                  </td>
                </tr>
                <tr class="table" role="row">
                  <td class="name" role="cell">
                    <a class="documentationLink" href="/Documentation/dev-rest-api.html">
                      <gr-icon aria-hidden="true" icon="description"></gr-icon>
                      <span>Gerrit Code Review - REST API Developers Notes8</span>
                      <gr-icon aria-hidden="true" icon="chevron_right"></gr-icon>
                    </a>
                  </td>
                </tr>
                <tr class="table" role="row">
                  <td class="name" role="cell">
                    <a class="documentationLink" href="/Documentation/dev-rest-api.html">
                      <gr-icon aria-hidden="true" icon="description"></gr-icon>
                      <span>Gerrit Code Review - REST API Developers Notes9</span>
                      <gr-icon aria-hidden="true" icon="chevron_right"></gr-icon>
                    </a>
                  </td>
                </tr>
                <tr class="table" role="row">
                  <td class="name" role="cell">
                    <a class="documentationLink" href="/Documentation/dev-rest-api.html">
                      <gr-icon aria-hidden="true" icon="description"></gr-icon>
                      <span>Gerrit Code Review - REST API Developers Notes10</span>
                      <gr-icon aria-hidden="true" icon="chevron_right"></gr-icon>
                    </a>
                  </td>
                </tr>
                <tr class="table" role="row">
                  <td class="name" role="cell">
                    <a class="documentationLink" href="/Documentation/dev-rest-api.html">
                      <gr-icon aria-hidden="true" icon="description"></gr-icon>
                      <span>Gerrit Code Review - REST API Developers Notes11</span>
                      <gr-icon aria-hidden="true" icon="chevron_right"></gr-icon>
                    </a>
                  </td>
                </tr>
                <tr class="table" role="row">
                  <td class="name" role="cell">
                    <a class="documentationLink" href="/Documentation/dev-rest-api.html">
                      <gr-icon aria-hidden="true" icon="description"></gr-icon>
                      <span>Gerrit Code Review - REST API Developers Notes12</span>
                      <gr-icon aria-hidden="true" icon="chevron_right"></gr-icon>
                    </a>
                  </td>
                </tr>
                <tr class="table" role="row">
                  <td class="name" role="cell">
                    <a class="documentationLink" href="/Documentation/dev-rest-api.html">
                      <gr-icon aria-hidden="true" icon="description"></gr-icon>
                      <span>Gerrit Code Review - REST API Developers Notes13</span>
                      <gr-icon aria-hidden="true" icon="chevron_right"></gr-icon>
                    </a>
                  </td>
                </tr>
                <tr class="table" role="row">
                  <td class="name" role="cell">
                    <a class="documentationLink" href="/Documentation/dev-rest-api.html">
                      <gr-icon aria-hidden="true" icon="description"></gr-icon>
                      <span>Gerrit Code Review - REST API Developers Notes14</span>
                      <gr-icon aria-hidden="true" icon="chevron_right"></gr-icon>
                    </a>
                  </td>
                </tr>
                <tr class="table" role="row">
                  <td class="name" role="cell">
                    <a class="documentationLink" href="/Documentation/dev-rest-api.html">
                      <gr-icon aria-hidden="true" icon="description"></gr-icon>
                      <span>Gerrit Code Review - REST API Developers Notes15</span>
                      <gr-icon aria-hidden="true" icon="chevron_right"></gr-icon>
                    </a>
                  </td>
                </tr>
                <tr class="table" role="row">
                  <td class="name" role="cell">
                    <a class="documentationLink" href="/Documentation/dev-rest-api.html">
                      <gr-icon aria-hidden="true" icon="description"></gr-icon>
                      <span>Gerrit Code Review - REST API Developers Notes16</span>
                      <gr-icon aria-hidden="true" icon="chevron_right"></gr-icon>
                    </a>
                  </td>
                </tr>
                <tr class="table" role="row">
                  <td class="name" role="cell">
                    <a class="documentationLink" href="/Documentation/dev-rest-api.html">
                      <gr-icon aria-hidden="true" icon="description"></gr-icon>
                      <span>Gerrit Code Review - REST API Developers Notes17</span>
                      <gr-icon aria-hidden="true" icon="chevron_right"></gr-icon>
                    </a>
                  </td>
                </tr>
                <tr class="table" role="row">
                  <td class="name" role="cell">
                    <a class="documentationLink" href="/Documentation/dev-rest-api.html">
                      <gr-icon aria-hidden="true" icon="description"></gr-icon>
                      <span>Gerrit Code Review - REST API Developers Notes18</span>
                      <gr-icon aria-hidden="true" icon="chevron_right"></gr-icon>
                    </a>
                  </td>
                </tr>
                <tr class="table" role="row">
                  <td class="name" role="cell">
                    <a class="documentationLink" href="/Documentation/dev-rest-api.html">
                      <gr-icon aria-hidden="true" icon="description"></gr-icon>
                      <span>Gerrit Code Review - REST API Developers Notes19</span>
                      <gr-icon aria-hidden="true" icon="chevron_right"></gr-icon>
                    </a>
                  </td>
                </tr>
                <tr class="table" role="row">
                  <td class="name" role="cell">
                    <a class="documentationLink" href="/Documentation/dev-rest-api.html">
                      <gr-icon aria-hidden="true" icon="description"></gr-icon>
                      <span>Gerrit Code Review - REST API Developers Notes20</span>
                      <gr-icon aria-hidden="true" icon="chevron_right"></gr-icon>
                    </a>
                  </td>
                </tr>
                <tr class="table" role="row">
                  <td class="name" role="cell">
                    <a class="documentationLink" href="/Documentation/dev-rest-api.html">
                      <gr-icon aria-hidden="true" icon="description"></gr-icon>
                      <span>Gerrit Code Review - REST API Developers Notes21</span>
                      <gr-icon aria-hidden="true" icon="chevron_right"></gr-icon>
                    </a>
                  </td>
                </tr>
                <tr class="table" role="row">
                  <td class="name" role="cell">
                    <a class="documentationLink" href="/Documentation/dev-rest-api.html">
                      <gr-icon aria-hidden="true" icon="description"></gr-icon>
                      <span>Gerrit Code Review - REST API Developers Notes22</span>
                      <gr-icon aria-hidden="true" icon="chevron_right"></gr-icon>
                    </a>
                  </td>
                </tr>
                <tr class="table" role="row">
                  <td class="name" role="cell">
                    <a class="documentationLink" href="/Documentation/dev-rest-api.html">
                      <gr-icon aria-hidden="true" icon="description"></gr-icon>
                      <span>Gerrit Code Review - REST API Developers Notes23</span>
                      <gr-icon aria-hidden="true" icon="chevron_right"></gr-icon>
                    </a>
                  </td>
                </tr>
                <tr class="table" role="row">
                  <td class="name" role="cell">
                    <a class="documentationLink" href="/Documentation/dev-rest-api.html">
                      <gr-icon aria-hidden="true" icon="description"></gr-icon>
                      <span>Gerrit Code Review - REST API Developers Notes24</span>
                      <gr-icon aria-hidden="true" icon="chevron_right"></gr-icon>
                    </a>
                  </td>
                </tr>
              </tbody>
            </table>
            <div class="resultCount" role="status">
              Showing 1–25 of
                26 results
            </div>
          </gr-list-view>
        `
      );
    });

    test('renders a single outlined results list on mobile', async () => {
      await setViewport({width: 390, height: 844});
      await waitUntil(
        () => window.matchMedia('screen and (width <= 53em)').matches
      );
      await settle();

      const table = queryAndAssert<HTMLTableElement>(element, '#list');
      const header = queryAndAssert<HTMLElement>(element, '#list thead');
      const rows = Array.from(table.tBodies[0].rows);
      const tableStyle = getComputedStyle(table);
      assert.equal(getComputedStyle(header).display, 'none');
      assert.equal(tableStyle.borderTopWidth, '1px');
      assert.equal(tableStyle.borderTopStyle, 'solid');
      assert.equal(tableStyle.borderTopLeftRadius, '12px');
      assert.equal(
        getComputedStyle(element)
          .getPropertyValue('--documentation-inline-padding')
          .trim(),
        '18px'
      );
      assert.equal(
        getComputedStyle(queryAndAssert(element, '.pageHeading p')).fontSize,
        '15px'
      );
      assert.lengthOf(rows, 25);
      assert.equal(getComputedStyle(rows[0]).borderTopWidth, '0px');
      for (const row of rows.slice(1)) {
        assert.equal(getComputedStyle(row).borderTopWidth, '1px');
        assert.equal(getComputedStyle(row).borderTopStyle, 'solid');
      }
      for (const row of rows) {
        const style = getComputedStyle(row);
        assert.equal(style.boxShadow, 'none');
        assert.equal(style.marginBlockEnd, '0px');
      }
      for (const link of links()) {
        const style = getComputedStyle(link);
        assert.equal(style.display, 'grid');
        assert.equal(style.minHeight, '44px');
        assert.equal(style.paddingBlockStart, '8px');
        assert.equal(style.paddingBlockEnd, '8px');
        assert.equal(style.paddingInlineStart, '22px');
        assert.equal(style.paddingInlineEnd, '22px');
        assert.equal(style.columnGap, '16px');
        assert.equal(style.fontSize, '16px');
        assert.equal(style.fontWeight, '600');
        assert.isAtLeast(link.getBoundingClientRect().height, 44);
      }
      const count = queryAndAssert(element, '.resultCount');
      assert.lengthOf(queryAll(element, '.resultCount'), 1);
      assert.strictEqual(table.nextElementSibling, count);
      assert.equal(resultCount(), 'Showing 1–25 of 26 results');
    });

    test('keeps short mobile document rows compact and aligned', async () => {
      await setViewport({width: 390, height: 844});
      await waitUntil(
        () => window.matchMedia('screen and (width <= 53em)').matches
      );
      element.documentationSearches = [
        {title: 'rulec', url: 'Documentation/pgm-rulec.html'},
        {title: 'Backup', url: 'Documentation/backup.html'},
      ];
      await settle();
      const [first, second] = links();
      assert.equal(first.getBoundingClientRect().height, 44);
      assert.equal(second.getBoundingClientRect().height, 44);
      assert.equal(
        first.querySelector('span')!.getBoundingClientRect().left,
        second.querySelector('span')!.getBoundingClientRect().left
      );
      assert.equal(
        first.querySelector('gr-icon:last-child')!.getBoundingClientRect()
          .right,
        second.querySelector('gr-icon:last-child')!.getBoundingClientRect()
          .right
      );
    });

    test('paginates mobile results and keeps the count below the list', async () => {
      await setViewport({width: 390, height: 844});
      await waitUntil(
        () => window.matchMedia('screen and (width <= 53em)').matches
      );
      await settle();
      assert.lengthOf(links(), 25);
      assert.isTrue(pageButton('#prevArrow').disabled);
      assert.isFalse(pageButton('#nextArrow').disabled);

      await changePage('#nextArrow');
      assert.lengthOf(links(), 1);
      assert.equal(resultCount(), 'Showing 26–26 of 26 results');
      assert.strictEqual(
        queryAndAssert(element, '#list').nextElementSibling,
        queryAndAssert(element, '.resultCount')
      );
      assert.isFalse(pageButton('#prevArrow').disabled);
      assert.isTrue(pageButton('#nextArrow').disabled);

      await changePage('#prevArrow');
      assert.lengthOf(links(), 25);
      assert.equal(resultCount(), 'Showing 1–25 of 26 results');
      assert.isTrue(searchStub.calledOnce);
    });

    test('paginates 26 results without another API request', async () => {
      assert.isTrue(listView().localPagination);
      assert.equal(listView().itemsPerPage, 25);
      assert.equal(listView().filterPlaceholder, 'Search documentation');
      assert.deepEqual(listView().items, documentationSearches);
      assert.lengthOf(links(), 25);
      assert.equal(resultCount(), 'Showing 1–25 of 26 results');
      assert.isTrue(pageButton('#prevArrow').disabled);
      assert.isFalse(pageButton('#nextArrow').disabled);

      await changePage('#nextArrow');
      assert.equal(listView().offset, 25);
      assert.lengthOf(links(), 1);
      assert.equal(
        links()[0].querySelector('span')?.textContent?.trim(),
        documentationSearches[25].title
      );
      assert.equal(resultCount(), 'Showing 26–26 of 26 results');
      assert.isTrue(pageButton('#nextArrow').disabled);
      assert.isFalse(pageButton('#prevArrow').disabled);

      await changePage('#prevArrow');
      assert.equal(listView().offset, 0);
      assert.lengthOf(links(), 25);
      assert.equal(resultCount(), 'Showing 1–25 of 26 results');
      assert.isTrue(pageButton('#prevArrow').disabled);
      assert.isFalse(pageButton('#nextArrow').disabled);
      assert.isTrue(searchStub.calledOnce);
    });

    test('a new search resets the page and removes old results', async () => {
      await changePage('#nextArrow');
      const pending = mockPromise<DocResult[]>();
      searchStub.returns(pending);
      element.filter = 'new search';
      const request = element.getDocumentationSearches();
      await settle();
      assert.equal(listView().offset, 0);
      assert.isTrue(element.loading);
      assert.lengthOf(links(), 0);
      assert.isNotOk(query(element, '.resultCount'));
      assert.isTrue(pageButton('#prevArrow').disabled);
      assert.isTrue(pageButton('#nextArrow').disabled);
      const result = documentationGenerator(99);
      pending.resolve([result]);
      await request;
      await settle();
      assert.isFalse(element.loading);
      assert.equal(listView().offset, 0);
      assert.equal(listView().filter, 'new search');
      assert.deepEqual(element.documentationSearches, [result]);
      assert.equal(resultCount(), 'Showing 1–1 of 1 results');
      assert.isTrue(searchStub.lastCall.calledWithExactly('new search'));
    });
  });

  suite('filter', () => {
    setup(() => {
      documentationSearches = createDocumentationList(25);
    });

    test('paramsChanged', async () => {
      const stub = stubRestApi('getDocumentationSearches').returns(
        Promise.resolve(documentationSearches)
      );
      element.filter = 'test';
      await element.getDocumentationSearches();
      await settle();
      assert.isTrue(stub.lastCall.calledWithExactly('test'));
      assert.equal(listView().filter, 'test');
      assert.deepEqual(element.documentationSearches, documentationSearches);
    });
  });

  suite('loading', () => {
    test('correct contents are displayed', async () => {
      element.filter = 'test';
      const pending = mockPromise<DocResult[]>();
      stubRestApi('getDocumentationSearches').returns(pending);
      const request = element.getDocumentationSearches();
      await settle();
      assert.isTrue(element.loading);
      assert.isTrue(listView().loading);
      assert.equal(
        queryAndAssert(element, '#loading').textContent?.trim(),
        'Loading...'
      );
      assert.equal(
        queryAndAssert(element, '#list').getAttribute('aria-busy'),
        'true'
      );
      assert.lengthOf(links(), 0);

      pending.resolve([documentationGenerator(0)]);
      await request;
      await settle();
      assert.isFalse(element.loading);
      assert.isFalse(listView().loading);
      assert.isNotOk(query(element, '#loading'));
      assert.equal(
        queryAndAssert(element, '#list').getAttribute('aria-busy'),
        'false'
      );
      assert.lengthOf(links(), 1);
    });

    test('render loading', () => {
      assert.shadowDom.equal(
        element,
        /* HTML */ `
          <gr-list-view modern-layout="" desktop-layout="" local-pagination="">
            <header class="pageHeading" slot="heading">
              <gr-icon aria-hidden="true" icon="description"></gr-icon>
              <h1>Documentation Search</h1>
              <p>Search and browse Gerrit documentation.</p>
              <md-icon-button
                class="documentationIndexLink"
                data-aria-label="Open documentation index"
                href="/Documentation/"
                title="Open documentation index"
                value=""
              >
                <gr-icon aria-hidden="true" icon="list"></gr-icon>
              </md-icon-button>
            </header>
            <table
              aria-busy="true"
              aria-label="Documentation search results"
              class="genericList"
              id="list"
              role="table"
            >
              <thead role="rowgroup">
                <tr class="headerRow" role="row">
                  <th class="name topHeader" role="columnheader" scope="col">
                    Document name
                  </th>
                </tr>
              </thead>
              <tbody role="rowgroup">
                <tr class="message" id="loading" role="row">
                  <td role="cell">
                    <div class="emptyState" role="status">
                      <gr-icon
                        aria-hidden="true"
                        icon="hourglass_empty"
                      ></gr-icon>
                      <span>Loading...</span>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </gr-list-view>
        `
      );
    });
  });

  test('clearing the search keeps the documentation search route', async () => {
    const searchStub = stubRestApi('getDocumentationSearches').resolves(
      createDocumentationList(26)
    );
    const model = testResolver(documentationViewModelToken);
    model.setState({view: GerritView.DOCUMENTATION_SEARCH, filter: 'test'});
    await waitUntil(() => !element.loading);
    await settle();
    await changePage('#nextArrow');
    setUrl.resetHistory();

    queryAndAssert(listView(), '.clearFilterButton').dispatchEvent(
      new MouseEvent('click', {bubbles: true, composed: true})
    );
    sinon.assert.calledOnceWithExactly(setUrl, '/Documentation/q/filter:');

    // Simulate the view state emitted by the existing documentation route.
    model.setState({view: GerritView.DOCUMENTATION_SEARCH, filter: ''});
    await settle();
    assert.equal(element.filter, '');
    assert.equal(listView().filter, '');
    assert.equal(listView().offset, 0);
    assert.isFalse(element.loading);
    assert.lengthOf(links(), 0);
    assert.isNotOk(query(element, '.resultCount'));
    assert.isTrue(pageButton('#prevArrow').disabled);
    assert.isTrue(pageButton('#nextArrow').disabled);
    assert.equal(
      queryAndAssert(element, '#empty .emptyState span').textContent,
      'Enter a search term to find documentation.'
    );
    sinon.assert.calledOnceWithExactly(searchStub, 'test');
    sinon.assert.calledOnce(setUrl);
  });

  test('deleting search text keeps the documentation search route', async () => {
    const searchStub = stubRestApi('getDocumentationSearches').resolves(
      createDocumentationList(26)
    );
    const model = testResolver(documentationViewModelToken);
    model.setState({view: GerritView.DOCUMENTATION_SEARCH, filter: 'test'});
    await waitUntil(() => !element.loading);
    await settle();
    await changePage('#nextArrow');
    setUrl.resetHistory();

    const input = queryAndAssert<MdOutlinedTextField>(
      listView(),
      '#filterInput'
    );
    await input.updateComplete;
    input.value = '';
    input.dispatchEvent(new Event('input', {bubbles: true, composed: true}));
    await waitUntil(() => setUrl.called);
    sinon.assert.calledOnceWithExactly(setUrl, '/Documentation/q/filter:');

    model.setState({view: GerritView.DOCUMENTATION_SEARCH, filter: ''});
    await settle();
    assert.equal(listView().offset, 0);
    assert.isFalse(element.loading);
    assert.lengthOf(links(), 0);
    assert.equal(
      queryAndAssert(element, '#empty .emptyState span').textContent,
      'Enter a search term to find documentation.'
    );
    sinon.assert.calledOnceWithExactly(searchStub, 'test');
  });

  test('empty and whitespace-only filters do not request results', async () => {
    const searchStub = stubRestApi('getDocumentationSearches');
    const model = testResolver(documentationViewModelToken);
    for (const filter of ['', '   ']) {
      model.setState({view: GerritView.DOCUMENTATION_SEARCH, filter});
      await settle();
      assert.isFalse(element.loading);
      assert.lengthOf(links(), 0);
      assert.equal(
        queryAndAssert(element, '#empty .emptyState span').textContent,
        'Enter a search term to find documentation.'
      );
    }
    sinon.assert.notCalled(searchStub);
    sinon.assert.notCalled(setUrl);
  });

  test('clearing a pending search ignores its late results', async () => {
    const pending = mockPromise<DocResult[]>();
    const searchStub = stubRestApi('getDocumentationSearches').returns(pending);
    element.filter = 'test';
    const request = element.getDocumentationSearches();
    await settle();
    assert.isTrue(element.loading);

    testResolver(documentationViewModelToken).setState({
      view: GerritView.DOCUMENTATION_SEARCH,
      filter: '',
    });
    await settle();
    assert.isFalse(element.loading);
    pending.resolve([documentationGenerator(0)]);
    await request;
    await settle();
    assert.isFalse(element.loading);
    assert.deepEqual(element.documentationSearches, []);
    assert.lengthOf(links(), 0);
    assert.equal(
      queryAndAssert(element, '#empty .emptyState span').textContent,
      'Enter a search term to find documentation.'
    );
    sinon.assert.calledOnceWithExactly(searchStub, 'test');
  });

  test('renders no matching documentation', async () => {
    element.filter = 'test';
    stubRestApi('getDocumentationSearches').resolves([]);
    await element.getDocumentationSearches();
    await settle();
    assert.isFalse(element.loading);
    assert.equal(
      queryAndAssert(element, '#empty .emptyState span').textContent,
      'No matching documentation found.'
    );
    assert.lengthOf(links(), 0);
    assert.isNotOk(query(element, '.resultCount'));
    assert.isTrue(pageButton('#prevArrow').disabled);
    assert.isTrue(pageButton('#nextArrow').disabled);
  });

  test('filters out empty URLs and uses a fallback for blank titles', async () => {
    element.filter = 'test';
    const results: DocResult[] = [
      {title: '  REST API  ', url: 'Documentation/rest-api.html'},
      {title: '  ', url: 'Documentation/index.html'},
      {title: 'Invalid', url: ''},
      {title: 'Invalid whitespace', url: '   '},
    ];
    stubRestApi('getDocumentationSearches').resolves(results);
    await element.getDocumentationSearches();
    await settle();
    assert.deepEqual(element.documentationSearches, results.slice(0, 2));
    assert.deepEqual(
      links().map(link => link.querySelector('span')?.textContent?.trim()),
      ['REST API', 'Documentation/index.html']
    );
    assert.deepEqual(
      links().map(link => link.getAttribute('href')),
      ['/Documentation/rest-api.html', '/Documentation/index.html']
    );
    assert.equal(resultCount(), 'Showing 1–2 of 2 results');
  });

  test('exactly 25 results do not enable the next page', async () => {
    element.filter = 'test';
    stubRestApi('getDocumentationSearches').resolves(
      createDocumentationList(25)
    );
    await element.getDocumentationSearches();
    await settle();
    assert.lengthOf(links(), 25);
    assert.equal(resultCount(), 'Showing 1–25 of 25 results');
    assert.isTrue(pageButton('#nextArrow').disabled);
    assert.isTrue(pageButton('#prevArrow').disabled);
  });

  test('renders an error for an undefined response', async () => {
    element.filter = 'test';
    stubRestApi('getDocumentationSearches').resolves(undefined);
    await element.getDocumentationSearches();
    await settle();
    assert.isFalse(element.loading);
    assert.equal(
      queryAndAssert(element, '#empty .emptyState span').textContent,
      'Unable to load documentation.'
    );
    assert.lengthOf(links(), 0);
    assert.isNotOk(query(element, '.resultCount'));
  });

  test('recovers from a rejected search', async () => {
    element.filter = 'test';
    const stub = stubRestApi('getDocumentationSearches');
    stub.onFirstCall().rejects(new Error('Search failed'));
    stub.onSecondCall().resolves([documentationGenerator(0)]);
    await element.getDocumentationSearches();
    await settle();
    assert.isFalse(element.loading);
    assert.equal(
      queryAndAssert(element, '#empty .emptyState span').textContent,
      'Unable to load documentation.'
    );
    element.filter = 'retry';
    await element.getDocumentationSearches();
    await settle();
    assert.isFalse(element.loading);
    assert.isNotOk(query(element, '#empty'));
    assert.lengthOf(links(), 1);
  });

  test('an older response does not finish a newer pending search', async () => {
    const first = mockPromise<DocResult[]>();
    const second = mockPromise<DocResult[]>();
    const stub = stubRestApi('getDocumentationSearches');
    stub.onFirstCall().returns(first);
    stub.onSecondCall().returns(second);
    element.filter = 'old';
    const oldRequest = element.getDocumentationSearches();
    element.filter = 'new';
    const newRequest = element.getDocumentationSearches();
    first.resolve([documentationGenerator(1)]);
    await oldRequest;
    await settle();
    assert.isTrue(element.loading);
    assert.isTrue(listView().loading);
    assert.deepEqual(element.documentationSearches, []);
    assert.lengthOf(links(), 0);
    const result = documentationGenerator(2);
    second.resolve([result]);
    await newRequest;
    await settle();
    assert.isFalse(element.loading);
    assert.deepEqual(element.documentationSearches, [result]);
    assert.lengthOf(links(), 1);
  });

  test('ignores stale results even when the search term is identical', async () => {
    const first = mockPromise<DocResult[]>();
    const second = mockPromise<DocResult[]>();
    const stub = stubRestApi('getDocumentationSearches');
    stub.onFirstCall().returns(first);
    stub.onSecondCall().returns(second);
    element.filter = 'same';
    const oldRequest = element.getDocumentationSearches();
    const newRequest = element.getDocumentationSearches();
    const result = documentationGenerator(2);
    second.resolve([result]);
    await newRequest;
    first.resolve([documentationGenerator(1)]);
    await oldRequest;
    await settle();
    assert.isFalse(element.loading);
    assert.deepEqual(element.documentationSearches, [result]);
    assert.lengthOf(links(), 1);
    assert.equal(
      links()[0].querySelector('span')?.textContent?.trim(),
      result.title
    );
  });

  test('ignores a stale rejected search after a successful search', async () => {
    const first = mockPromise<DocResult[]>();
    const result = documentationGenerator(2);
    const stub = stubRestApi('getDocumentationSearches');
    stub.onFirstCall().returns(first);
    stub.onSecondCall().resolves([result]);
    element.filter = 'old';
    const oldRequest = element.getDocumentationSearches();
    element.filter = 'new';
    await element.getDocumentationSearches();
    first.reject(new Error('Old search failed'));
    await oldRequest;
    await settle();
    assert.isFalse(element.loading);
    assert.isNotOk(query(element, '#empty'));
    assert.deepEqual(element.documentationSearches, [result]);
    assert.lengthOf(links(), 1);
  });
});
