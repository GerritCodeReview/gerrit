/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../../test/common-test-setup';
import './gr-plugin-list';
import * as sinon from 'sinon';
import {GrPluginList, PluginInfoWithName} from './gr-plugin-list';
import {
  addListenerForTest,
  mockPromise,
  query,
  queryAll,
  queryAndAssert,
  stubRestApi,
} from '../../../test/test-utils';
import {PluginInfo} from '../../../types/common';
import {GerritView} from '../../../services/router/router-model';
import {PageErrorEvent} from '../../../types/events';
import {assert, fixture, html, waitUntil} from '@open-wc/testing';
import {AdminChildView, AdminViewState} from '../../../models/views/admin';

function pluginGenerator(counter: number) {
  const plugin: PluginInfo = {
    id: `test${counter}`,
    version: `version-${counter}`,
    disabled: false,
  };

  if (counter !== 2) {
    plugin.index_url = `plugins/test${counter}/`;
  }
  if (counter !== 4) {
    plugin.api_version = `api-version-${counter}`;
  }
  return plugin;
}

function createPluginList(n: number) {
  const plugins = [];
  for (let i = 0; i < n; ++i) {
    const plugin = pluginGenerator(i) as PluginInfoWithName;
    plugin.name = `test${i}`;
    plugins.push(plugin);
  }
  return plugins;
}

function createPluginObjectList(n: number) {
  const plugins: {[pluginName: string]: PluginInfo} | undefined = {};
  for (let i = 0; i < n; ++i) {
    plugins[`test${i}`] = pluginGenerator(i);
  }
  return plugins;
}

suite('gr-plugin-list tests', () => {
  let element: GrPluginList;

  const value: AdminViewState = {
    view: GerritView.ADMIN,
    adminView: AdminChildView.PLUGINS,
  };

  setup(async () => {
    element = await fixture(html`<gr-plugin-list></gr-plugin-list>`);
  });

  suite('list with plugins', () => {
    setup(async () => {
      stubRestApi('getPlugins').resolves(createPluginObjectList(26));
      element.params = {...value};
      await element.updateComplete;
      await waitUntil(() => !element.loading);
      await element.updateComplete;
    });

    test('render', async () => {
      element.plugins = [0, 2, 4, 5].map(i => {
        return {
          ...pluginGenerator(i),
          name: `test${i}`,
          disabled: i === 0,
        };
      });
      await element.updateComplete;
      assert.shadowDom.equal(
        element,
        /* HTML */ `
          <gr-list-view>
            <div class="pageHeading" slot="heading">
              <gr-icon aria-hidden="true" icon="extension"></gr-icon>
              <h1>Plugins</h1>
              <p>Browse installed plugins and their versions.</p>
            </div>
            <slot name="admin-tabs" slot="after-heading"></slot>
            <table
              aria-busy="false"
              aria-label="Plugins"
              class="genericList"
              id="list"
              role="table"
            >
              <thead role="rowgroup">
                <tr class="headerRow" role="row">
                  <th class="name topHeader" role="columnheader" scope="col">
                    Plugin name
                  </th>
                  <th class="topHeader version" role="columnheader" scope="col">
                    Version
                  </th>
                  <th
                    class="apiVersion topHeader"
                    role="columnheader"
                    scope="col"
                  >
                    API version
                  </th>
                  <th class="status topHeader" role="columnheader" scope="col">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody role="rowgroup">
                <tr class="table linked" role="row">
                  <td class="name" role="cell">
                    <gr-icon
                      aria-hidden="true"
                      class="pluginIcon"
                      icon="extension"
                    ></gr-icon>
                    <a class="pluginName" href="/plugins/test0/">
                      test0
                      <gr-icon
                        aria-hidden="true"
                        class="pluginChevron"
                        icon="chevron_right"
                      ></gr-icon>
                    </a>
                  </td>
                  <td class="version" role="cell">
                    <span aria-hidden="true" class="fieldLabel">Version</span>
                    <span class="versionValue">version-0</span>
                  </td>
                  <td class="apiVersion" role="cell">
                    <span aria-hidden="true" class="fieldLabel"
                      >API version</span
                    >
                    <span class="versionValue">api-version-0</span>
                  </td>
                  <td class="status" role="cell">
                    <span
                      class="adminStatus pluginStatus disabled"
                      data-tone="neutral"
                      ><gr-icon
                        class="adminStatusIcon"
                        icon="close"
                        aria-hidden="true"
                      ></gr-icon
                      >Disabled</span
                    >
                  </td>
                </tr>
                <tr class="table" role="row">
                  <td class="name" role="cell">
                    <gr-icon
                      aria-hidden="true"
                      class="pluginIcon"
                      icon="extension"
                    ></gr-icon>
                    <span class="pluginName">test2</span>
                  </td>
                  <td class="version" role="cell">
                    <span aria-hidden="true" class="fieldLabel">Version</span>
                    <span class="versionValue">version-2</span>
                  </td>
                  <td class="apiVersion" role="cell">
                    <span aria-hidden="true" class="fieldLabel"
                      >API version</span
                    >
                    <span class="versionValue">api-version-2</span>
                  </td>
                  <td class="status" role="cell">
                    <span
                      class="adminStatus pluginStatus enabled"
                      data-tone="positive"
                      ><gr-icon
                        class="adminStatusIcon"
                        icon="check"
                        aria-hidden="true"
                      ></gr-icon
                      >Enabled</span
                    >
                  </td>
                </tr>
                <tr class="table linked" role="row">
                  <td class="name" role="cell">
                    <gr-icon
                      aria-hidden="true"
                      class="pluginIcon"
                      icon="extension"
                    ></gr-icon>
                    <a class="pluginName" href="/plugins/test4/">
                      test4
                      <gr-icon
                        aria-hidden="true"
                        class="pluginChevron"
                        icon="chevron_right"
                      ></gr-icon>
                    </a>
                  </td>
                  <td class="version" role="cell">
                    <span aria-hidden="true" class="fieldLabel">Version</span>
                    <span class="versionValue">version-4</span>
                  </td>
                  <td class="apiVersion" role="cell">
                    <span aria-hidden="true" class="fieldLabel"
                      >API version</span
                    >
                    <span class="versionValue">
                      <span class="placeholder">—</span>
                    </span>
                  </td>
                  <td class="status" role="cell">
                    <span
                      class="adminStatus pluginStatus enabled"
                      data-tone="positive"
                      ><gr-icon
                        class="adminStatusIcon"
                        icon="check"
                        aria-hidden="true"
                      ></gr-icon
                      >Enabled</span
                    >
                  </td>
                </tr>
                <tr class="table linked" role="row">
                  <td class="name" role="cell">
                    <gr-icon
                      aria-hidden="true"
                      class="pluginIcon"
                      icon="extension"
                    ></gr-icon>
                    <a class="pluginName" href="/plugins/test5/">
                      test5
                      <gr-icon
                        aria-hidden="true"
                        class="pluginChevron"
                        icon="chevron_right"
                      ></gr-icon>
                    </a>
                  </td>
                  <td class="version" role="cell">
                    <span aria-hidden="true" class="fieldLabel">Version</span>
                    <span class="versionValue">version-5</span>
                  </td>
                  <td class="apiVersion" role="cell">
                    <span aria-hidden="true" class="fieldLabel"
                      >API version</span
                    >
                    <span class="versionValue">api-version-5</span>
                  </td>
                  <td class="status" role="cell">
                    <span
                      class="adminStatus pluginStatus enabled"
                      data-tone="positive"
                      ><gr-icon
                        class="adminStatusIcon"
                        icon="check"
                        aria-hidden="true"
                      ></gr-icon
                      >Enabled</span
                    >
                  </td>
                </tr>
              </tbody>
            </table>
          </gr-list-view>
        `,
        {
          ignoreAttributes: [
            'desktop-layout',
            'compact-desktop-layout',
            'narrow-layout',
            'very-narrow-layout',
          ],
        }
      );
    });

    test('plugin in the list is formatted correctly', async () => {
      await element.updateComplete;
      assert.equal(element.plugins![5].id, 'test5');
      assert.equal(element.plugins![5].index_url, 'plugins/test5/');
      assert.equal(element.plugins![5].version, 'version-5');
      assert.equal(element.plugins![5].api_version, 'api-version-5');
      assert.equal(element.plugins![5].disabled, false);
    });

    test('with and without urls', async () => {
      await element.updateComplete;
      const names = queryAll<HTMLTableCellElement>(element, 'td.name');
      const link = queryAndAssert<HTMLAnchorElement>(names[1], 'a.pluginName');
      assert.equal(link.textContent?.trim(), 'test1');
      assert.equal(link.getAttribute('href'), '/plugins/test1/');
      assert.isOk(link.querySelector('.pluginChevron'));
      assert.isNotOk(query(names[2], 'a'));
      assert.equal(
        queryAndAssert(names[2], 'span.pluginName').textContent?.trim(),
        'test2'
      );
      assert.isNotOk(query(names[2], '.pluginChevron'));
    });

    test('versions', async () => {
      await element.updateComplete;
      const versions = queryAll(element, 'td.version .versionValue');
      assert.equal(versions[2].textContent?.trim(), 'version-2');
    });

    test('api versions', async () => {
      await element.updateComplete;
      const apiVersions = queryAll(element, 'td.apiVersion .versionValue');
      assert.equal(apiVersions[3].textContent?.trim(), 'api-version-3');
      assert.equal(apiVersions[4].textContent?.trim(), '—');
    });

    test('plugins', () => {
      const table = queryAndAssert(element, 'table');
      const rows = table.querySelectorAll('tr.table');
      assert.equal(rows.length, element.pluginsPerPage);
    });
  });

  suite('list with less than 26 plugins', () => {
    setup(async () => {
      stubRestApi('getPlugins').resolves(createPluginObjectList(25));
      element.params = {...value};
      await element.updateComplete;
      await waitUntil(() => !element.loading);
      await element.updateComplete;
    });

    test('plugins', () => {
      const table = queryAndAssert(element, 'table');
      const rows = table.querySelectorAll('tr.table');
      assert.equal(rows.length, element.pluginsPerPage);
    });
  });

  suite('filter', () => {
    test('paramsChanged', async () => {
      const getPluginsStub = stubRestApi('getPlugins').resolves(
        createPluginObjectList(1)
      );
      element.params = {...value, filter: 'test', offset: 25};
      await element.updateComplete;
      await waitUntil(() => !element.loading);
      assert.isTrue(getPluginsStub.calledOnce);
      assert.equal(getPluginsStub.lastCall.args[0], 'test');
      assert.equal(getPluginsStub.lastCall.args[1], 25);
      assert.equal(getPluginsStub.lastCall.args[2], 25);
    });
  });

  suite('loading', () => {
    test('correct contents are displayed', async () => {
      assert.isTrue(element.loading);
      assert.equal(
        queryAndAssert(element, '#loading td').textContent?.trim(),
        'Loading...'
      );
      assert.equal(
        queryAndAssert(element, '#list').getAttribute('aria-busy'),
        'true'
      );
      assert.lengthOf(queryAll(element, 'tr.table'), 0);

      element.loading = false;
      element.plugins = createPluginList(25);

      await element.updateComplete;
      assert.isNotOk(query(element, '#loading'));
      assert.equal(
        queryAndAssert(element, '#list').getAttribute('aria-busy'),
        'false'
      );
    });
  });

  test('renders an empty state when no plugins match', async () => {
    stubRestApi('getPlugins').resolves({});
    element.params = {...value, filter: 'missing'};
    await element.updateComplete;
    await waitUntil(() => !element.loading);
    await element.updateComplete;

    assert.lengthOf(queryAll(element, 'tr.table'), 0);
    assert.equal(
      queryAndAssert(element, '.emptyRow td').textContent?.trim(),
      'No matching plugins found.'
    );
  });

  test('renders disabled plugins and falls back to the plugin name', async () => {
    element.plugins = [
      {name: 'fallback', id: '', disabled: true, version: ''},
      {...createPluginList(1)[0], disabled: false},
    ];
    element.loading = false;
    await element.updateComplete;

    const rows = queryAll(element, 'tr.table');
    assert.equal(
      queryAndAssert(rows[0], '.pluginName').textContent?.trim(),
      'fallback'
    );
    assert.equal(
      queryAndAssert(rows[0], '.pluginStatus.disabled').textContent?.trim(),
      'Disabled'
    );
    assert.equal(
      queryAndAssert(rows[0], '.pluginStatus.disabled gr-icon').getAttribute(
        'icon'
      ),
      'close'
    );
    assert.equal(
      queryAndAssert(rows[0], 'td.version .placeholder').textContent?.trim(),
      '—'
    );
    assert.equal(
      queryAndAssert(rows[1], '.pluginStatus.enabled').textContent?.trim(),
      'Enabled'
    );
    assert.equal(
      queryAndAssert(rows[1], '.pluginStatus.enabled gr-icon').getAttribute(
        'icon'
      ),
      'check'
    );
  });

  test('ignores outdated plugin responses', async () => {
    const first = mockPromise<Record<string, PluginInfo>>();
    const second = mockPromise<Record<string, PluginInfo>>();
    const getPluginsStub = stubRestApi('getPlugins');
    getPluginsStub.onFirstCall().returns(first);
    getPluginsStub.onSecondCall().returns(second);

    element.params = {...value, filter: 'old'};
    await element.updateComplete;
    element.params = {...value, filter: 'new'};
    await element.updateComplete;

    second.resolve({new: {...pluginGenerator(1), id: 'new'}});
    await waitUntil(() => !element.loading);
    await element.updateComplete;

    first.resolve({old: {...pluginGenerator(0), id: 'old'}});
    await first;
    await element.updateComplete;

    assert.equal(element.filter, 'new');
    assert.deepEqual(
      element.plugins?.map(plugin => plugin.name),
      ['new']
    );
    assert.equal(
      queryAndAssert(element, 'td.name .pluginName').textContent?.trim(),
      'new'
    );
  });

  test('ignores stale errors and responses while the latest request is pending', async () => {
    const first = mockPromise<Record<string, PluginInfo>>();
    const second = mockPromise<Record<string, PluginInfo>>();
    const getPluginsStub = stubRestApi('getPlugins');
    getPluginsStub.onFirstCall().returns(first);
    getPluginsStub.onSecondCall().returns(second);
    const pageError = sinon.spy();
    addListenerForTest(document, 'page-error', pageError);

    const oldRequest = element.paramsChanged();
    const newRequest = element.paramsChanged();
    getPluginsStub.firstCall.args[3]?.({status: 404} as Response);
    first.resolve({old: pluginGenerator(0)});
    await oldRequest;
    assert.isTrue(element.loading);
    assert.deepEqual(element.plugins, []);
    assert.isFalse(pageError.called);

    second.resolve({new: pluginGenerator(1)});
    await newRequest;
    assert.isFalse(element.loading);
    assert.deepEqual(
      element.plugins?.map(plugin => plugin.name),
      ['new']
    );
  });

  test('ignores errors and responses after disconnecting', async () => {
    const pending = mockPromise<Record<string, PluginInfo>>();
    const getPluginsStub = stubRestApi('getPlugins').returns(pending);
    const pageError = sinon.spy();
    addListenerForTest(document, 'page-error', pageError);

    const request = element.paramsChanged();
    element.remove();
    getPluginsStub.lastCall.args[3]?.({status: 404} as Response);
    pending.resolve({old: pluginGenerator(0)});
    await request;
    assert.isFalse(pageError.called);
    assert.deepEqual(element.plugins, []);
    assert.isTrue(element.loading);
  });

  suite('404', () => {
    test('fires page-error', async () => {
      const response = {status: 404} as Response;
      stubRestApi('getPlugins').callsFake(
        (_filter, _pluginsPerPage, _offset, errFn) => {
          if (errFn !== undefined) {
            errFn(response);
          }
          return Promise.resolve(undefined);
        }
      );

      const promise = mockPromise();
      addListenerForTest(document, 'page-error', e => {
        assert.deepEqual((e as PageErrorEvent).detail.response, response);
        promise.resolve();
      });

      element.params = {...value, filter: 'test', offset: 25};
      await promise;
      await waitUntil(() => !element.loading);
    });
  });
});
