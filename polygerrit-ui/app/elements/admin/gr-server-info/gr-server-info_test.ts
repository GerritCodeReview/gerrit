/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../../test/common-test-setup';
import {assert, fixture, html} from '@open-wc/testing';
import {setViewport} from '@web/test-runner-commands';
import './gr-server-info';
import {GrServerInfo} from './gr-server-info';
import {type GrListView} from '../../shared/gr-list-view/gr-list-view';
import {type MdOutlinedButton} from '@material/web/button/outlined-button';
import {type MdAssistChip} from '@material/web/chips/assist-chip';
import {type MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import {createServerInfo} from '../../../test/test-data-generators';
import {
  query,
  queryAll,
  queryAndAssert,
  stubFlags as stubExperimentFlags,
} from '../../../test/test-utils';
import {KnownExperimentId} from '../../../services/flags/flags';

suite('gr-server-info tests', () => {
  let element: GrServerInfo;

  function getListView() {
    return queryAndAssert<GrListView>(element, 'gr-list-view');
  }

  function getSettingNames() {
    return Array.from(queryAll(element, '.settingName'), setting =>
      setting.textContent?.trim()
    );
  }

  async function setFilter(filter: string) {
    const listView = getListView();
    await listView.updateComplete;
    const input = queryAndAssert<MdOutlinedTextField>(
      listView,
      'md-outlined-text-field'
    );
    input.value = filter;
    input.dispatchEvent(new Event('input', {bubbles: true, composed: true}));
    await element.updateComplete;
    await listView.updateComplete;
  }

  async function createElement(modernLayout = true) {
    stubExperimentFlags('isEnabled')
      .withArgs(KnownExperimentId.ADMIN_MODERN_LAYOUT)
      .returns(modernLayout);
    element = await fixture<GrServerInfo>(html`
      <gr-server-info></gr-server-info>
    `);
    element.serverInfo = {
      ...createServerInfo(),
      metadata: [
        {
          name: 'test.name',
          value: 'test.value',
          description: 'test description',
        },
      ],
    };
    await element.updateComplete;
    if (modernLayout) await getListView().updateComplete;
  }

  test('renders', async () => {
    await createElement();
    assert.shadowDom.equal(
      element,
      `
        <gr-list-view local-filter local-pagination modern-layout>
          <div class="pageHeading" slot="heading">
            <gr-icon aria-hidden="true" icon="info"></gr-icon>
            <h1>Server Info</h1>
            <p>View the server configuration and capabilities.</p>
          </div>
          <div class="visuallyHidden" role="status"></div>
          <table
            aria-busy="false"
            aria-label="Server information"
            class="genericList"
            id="list"
            role="table"
          >
            <thead role="rowgroup">
              <tr class="headerRow" role="row">
                <th class="metadataName topHeader" role="columnheader" scope="col">
                  Name
                </th>
                <th class="metadataValue topHeader" role="columnheader" scope="col">
                  Value
                </th>
                <th class="metadataWebLinks topHeader" role="columnheader" scope="col">
                  Links
                </th>
                <th class="metadataDescription topHeader" role="columnheader" scope="col">
                  Description
                </th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              <tr class="table" role="row">
                <td class="metadataName" role="cell">
                  <gr-icon class="settingIcon" icon="description" aria-hidden="true"></gr-icon>
                  <span class="settingName">accounts.visibility</span>
                </td>
                <td class="metadataValue" role="cell">
                  <span aria-hidden="true" class="fieldLabel">Value</span>
                  <code class="settingValue">ALL</code>
                </td>
                <td class="metadataWebLinks" data-empty role="cell">
                  <span aria-hidden="true" class="fieldLabel">Links</span>
                  <span class="placeholder">—</span>
                </td>
                <td class="metadataDescription" role="cell">
                  <span aria-hidden="true" class="fieldLabel">Description</span>
                  <div class="descriptionText">
                    Controls visibility of other users' dashboard pages and completion suggestions to web users.
                  </div>
                </td>
              </tr>
              <tr class="table" role="row">
                <td class="metadataName" role="cell">
                  <gr-icon class="settingIcon" icon="description" aria-hidden="true"></gr-icon>
                  <span class="settingName">test.name</span>
                </td>
                <td class="metadataValue" role="cell">
                  <span aria-hidden="true" class="fieldLabel">Value</span>
                  <code class="settingValue">test.value</code>
                </td>
                <td class="metadataWebLinks" data-empty role="cell">
                  <span aria-hidden="true" class="fieldLabel">Links</span>
                  <span class="placeholder">—</span>
                </td>
                <td class="metadataDescription" role="cell">
                  <span aria-hidden="true" class="fieldLabel">Description</span>
                  <div class="descriptionText">test description</div>
                </td>
              </tr>
            </tbody>
          </table>
        </gr-list-view>
      `,
      {
        // These attributes depend on the test runner's viewport.
        ignoreAttributes: [
          'desktop-layout',
          'compact-desktop-layout',
          'narrow-layout',
          'very-narrow-layout',
        ],
      }
    );
    const listView = getListView();
    assert.isTrue(listView.localFilter);
    assert.isTrue(listView.localPagination);
    assert.isFalse(listView.loading);
    assert.equal(listView.filterPlaceholder, 'Filter server information');
    assert.lengthOf(listView.items!, 2);
  });

  test('paginates metadata, resets after filtering, and disables single-page controls', async () => {
    await createElement();
    element.serverInfo = {
      ...createServerInfo(),
      metadata: Array.from({length: 30}, (_, i) => {
        return {
          name: `setting-${i}`,
        };
      }),
    };
    await element.updateComplete;
    const list = getListView();
    await list.updateComplete;
    assert.lengthOf(getSettingNames(), 25);
    assert.equal(list.computePage(), 1);
    const next = queryAndAssert<MdOutlinedButton>(list, '#nextArrow');
    await next.updateComplete;
    next.click();
    await element.updateComplete;
    await list.updateComplete;
    assert.equal(list.computePage(), 2);
    assert.include(getSettingNames(), 'setting-29');
    await setFilter('setting-29');
    assert.deepEqual(getSettingNames(), ['setting-29']);
    assert.equal(list.computePage(), 1);
    for (const selector of ['#prevArrow', '#nextArrow']) {
      const button = queryAndAssert<MdOutlinedButton>(list, selector);
      await button.updateComplete;
      assert.isTrue(button.disabled);
    }
    await setFilter('');
    assert.lengthOf(getSettingNames(), 25);
  });

  test('filters settings by name, value and description', async () => {
    await createElement();
    for (const filter of ['TEST.NAME', 'test.value', 'test description']) {
      await setFilter(filter);
      assert.deepEqual(getSettingNames(), ['test.name']);
      assert.lengthOf(getListView().items!, 1);
    }
  });

  test('matches all search terms regardless of case or order', async () => {
    await createElement();
    await setFilter('  DESCRIPTION  TEST.VALUE  ');
    assert.deepEqual(getSettingNames(), ['test.name']);

    await setFilter('accounts test.value');
    assert.isEmpty(getSettingNames());
  });

  test('shows an empty state when no settings match', async () => {
    await createElement();
    const status = queryAndAssert(element, '[role="status"]');
    assert.equal(status.textContent?.trim(), '');

    await setFilter('no-matching-setting');
    assert.strictEqual(queryAndAssert(element, '[role="status"]'), status);
    assert.equal(
      status.textContent?.trim(),
      'No matching server settings found.'
    );
    assert.isEmpty(getSettingNames());
    assert.equal(
      queryAndAssert(element, '.emptyState p').textContent?.trim(),
      'No matching server settings found.'
    );
    assert.lengthOf(getListView().items!, 0);

    await setFilter('');
    assert.strictEqual(queryAndAssert(element, '[role="status"]'), status);
    assert.equal(status.textContent?.trim(), '');
  });

  test('clearing the filter restores all settings', async () => {
    await createElement();
    await setFilter('test.name');
    assert.deepEqual(getSettingNames(), ['test.name']);

    const listView = getListView();
    queryAndAssert<HTMLElement>(listView, '.clearFilterButton').click();
    await element.updateComplete;
    await listView.updateComplete;

    assert.equal(listView.filter, '');
    assert.deepEqual(getSettingNames(), ['accounts.visibility', 'test.name']);
  });

  test('shows a loading state until server information is available', async () => {
    await createElement();
    const serverInfo = element.serverInfo;
    element.serverInfo = undefined;
    await element.updateComplete;

    assert.equal(
      queryAndAssert(element, '#loading').textContent?.trim(),
      'Loading...'
    );
    assert.equal(
      queryAndAssert(element, '#list').getAttribute('aria-busy'),
      'true'
    );
    assert.isTrue(getListView().loading);
    assert.isEmpty(getSettingNames());

    element.serverInfo = serverInfo;
    await element.updateComplete;
    assert.isNotOk(query(element, '#loading'));
    assert.equal(
      queryAndAssert(element, '#list').getAttribute('aria-busy'),
      'false'
    );
    assert.isFalse(getListView().loading);
    assert.deepEqual(getSettingNames(), ['accounts.visibility', 'test.name']);
  });

  test('renders placeholders for missing metadata', async () => {
    await createElement();
    element.serverInfo = {
      ...createServerInfo(),
      metadata: [{name: 'empty.setting', value: ''}],
    };
    await setFilter('empty.setting');
    const row = queryAndAssert<HTMLTableRowElement>(element, 'tr.table');
    assert.lengthOf(row.querySelectorAll('.placeholder'), 3);
    assert.equal(
      row.querySelector('.metadataValue .placeholder')?.textContent,
      '—'
    );
    assert.equal(
      row.querySelector('.metadataWebLinks')?.hasAttribute('data-empty'),
      true
    );
    assert.equal(
      row.querySelector('.metadataDescription')?.hasAttribute('data-empty'),
      true
    );
  });

  test('renders valid metadata links and ignores invalid links', async () => {
    await createElement();
    element.serverInfo = {
      ...createServerInfo(),
      metadata: [
        {
          name: 'test.links',
          value: 'enabled',
          web_links: [
            {
              name: '  Documentation  ',
              url: 'https://example.com/docs',
              tooltip: 'Setting guide',
            },
            {name: 'Invalid', url: 'javascript:void(0)'},
            {name: 'Missing URL', url: ''},
            {name: '', url: 'https://example.com/unnamed'},
            {name: '   ', url: 'https://example.com/blank-name'},
          ],
        },
      ],
    };
    await setFilter('test.links');
    const chips = queryAll<MdAssistChip>(element, 'md-assist-chip');
    assert.lengthOf(chips, 1);
    const chip = chips[0];
    assert.equal(chip.textContent?.trim(), 'Documentation');
    assert.equal(chip.getAttribute('touch-target'), 'none');
    assert.equal(chip.href, 'https://example.com/docs');
    assert.equal(chip.getAttribute('target'), '_blank');
    assert.equal(chip.getAttribute('rel'), 'noopener noreferrer');
    assert.equal(chip.title, 'Setting guide');
    assert.equal(
      chip.querySelector('gr-icon')?.getAttribute('icon'),
      'open_in_new'
    );

    for (const filter of [
      'DOCUMENTATION',
      'example.com/docs',
      'setting guide',
    ]) {
      await setFilter(filter);
      assert.deepEqual(getSettingNames(), ['test.links']);
    }

    for (const filter of [
      'Invalid',
      'javascript',
      'Missing URL',
      'unnamed',
      'blank-name',
    ]) {
      await setFilter(filter);
      assert.isEmpty(getSettingNames());
    }
  });

  test('uses safe, trimmed metadata link and image URLs', async () => {
    await createElement();
    element.serverInfo = {
      ...createServerInfo(),
      metadata: [
        {
          name: 'test.safe.links',
          web_links: [
            {
              name: 'Relative link',
              url: '  /Documentation/index.html  ',
              image_url: '  /plugins/example/icon.svg  ',
            },
            {
              name: 'Unsafe image',
              url: 'https://example.com/docs',
              image_url: 'javascript:void(0)',
            },
            {
              name: 'Blank image',
              url: 'https://example.com/other',
              image_url: '   ',
            },
            {name: 'Blank URL', url: '   '},
            {name: 'Malformed URL', url: 'https://['},
          ],
        },
      ],
    };
    await setFilter('test.safe.links');
    const chips = queryAll<MdAssistChip>(element, 'md-assist-chip');
    assert.lengthOf(chips, 3);
    assert.equal(chips[0].textContent?.trim(), 'Relative link');
    assert.equal(chips[0].href, '/Documentation/index.html');
    assert.equal(
      chips[0].querySelector('img')?.getAttribute('src'),
      '/plugins/example/icon.svg'
    );
    for (const chip of [chips[1], chips[2]]) {
      assert.isNull(chip.querySelector('img'));
      assert.equal(
        chip.querySelector('gr-icon')?.getAttribute('icon'),
        'open_in_new'
      );
    }
  });

  test('shows a placeholder when all metadata links are invalid', async () => {
    await createElement();
    element.serverInfo = {
      ...createServerInfo(),
      metadata: [
        {
          name: 'test.invalid.links',
          web_links: [
            {name: 'Blank URL', url: '   '},
            {name: 'Unsafe URL', url: 'javascript:void(0)'},
            {name: 'Malformed URL', url: 'https://['},
            {name: '', url: 'https://example.com/unnamed'},
            {name: '   ', url: 'https://example.com/blank-name'},
          ],
        },
      ],
    };
    await setFilter('test.invalid.links');
    assert.deepEqual(getSettingNames(), ['test.invalid.links']);
    const cell = queryAndAssert(element, 'tr.table .metadataWebLinks');
    assert.lengthOf(cell.querySelectorAll('md-assist-chip'), 0);
    assert.isNull(cell.querySelector('md-chip-set'));
    assert.isTrue(cell.hasAttribute('data-empty'));
    assert.equal(cell.querySelector('.placeholder')?.textContent, '—');
  });

  test('keeps table headers and empty cells accessible on mobile', async () => {
    await createElement();
    const previousViewport = {
      width: window.innerWidth,
      height: window.innerHeight,
    };
    try {
      await setViewport({width: 390, height: 800});
      element.serverInfo = {
        ...createServerInfo(),
        metadata: [
          {
            name: 'setting.with.links',
            value: 'enabled',
            web_links: [{name: 'Guide', url: '/Documentation/index.html'}],
          },
        ],
      };
      await setFilter('setting.with.links');
      const header = queryAndAssert(element, 'thead');
      const row = queryAndAssert(element, 'tr.table');
      const description = queryAndAssert(element, 'td.metadataDescription');
      const value = queryAndAssert(element, 'td.metadataValue');
      const links = queryAndAssert(element, 'td.metadataWebLinks');
      assert.notEqual(getComputedStyle(header).display, 'none');
      assert.lengthOf(header.querySelectorAll('[role="columnheader"]'), 4);
      assert.lengthOf(row.querySelectorAll('[role="cell"]'), 4);
      assert.lengthOf(row.querySelectorAll('.fieldLabel'), 3);
      assert.lengthOf(
        row.querySelectorAll('.fieldLabel[aria-hidden="true"]'),
        3
      );
      assert.notEqual(getComputedStyle(description).display, 'none');
      assert.equal(getComputedStyle(description).position, 'absolute');
      assert.equal(
        description.querySelector('.fieldLabel')?.textContent,
        'Description'
      );
      assert.closeTo(
        links.getBoundingClientRect().top -
          value.getBoundingClientRect().bottom,
        6,
        1
      );
      assert.equal(
        getComputedStyle(queryAndAssert(getListView(), '.afterHeading'))
          .display,
        'none'
      );
    } finally {
      await setViewport(previousViewport);
    }
  });

  test('renders the legacy layout', async () => {
    await createElement(false);
    assert.shadowDom.equal(
      element,
      `
        <main class="gr-form-styles read-only">
          <table id="list" class="genericList">
            <tbody>
              <tr class="headerRow">
                <th class="metadataName topHeader">Name</th>
                <th class="metadataValue topHeader">Value</th>
                <th class="metadataWebLinks topHeader">Links</th>
                <th class="metadataDescription topHeader">Description</th>
              </tr>
            </tbody>
            <tbody>
              <tr class="table">
                <td class="metadataName">accounts.visibility</td>
                <td class="metadataValue">ALL</td>
                <td class="metadataWebLinks"></td>
                <td class="metadataDescription">
                  Controls visibility of other users' dashboard pages and completion suggestions to web users.
                </td>
              </tr>
              <tr class="table">
                <td class="metadataName">test.name</td>
                <td class="metadataValue">test.value</td>
                <td class="metadataWebLinks"></td>
                <td class="metadataDescription">test description</td>
              </tr>
            </tbody>
          </table>
        </main>
      `
    );
  });
});
