/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import * as sinon from 'sinon';
import '../../../test/common-test-setup';
import './gr-repo-dashboards';
import {GrRepoDashboards} from './gr-repo-dashboards';
import {
  addListenerForTest,
  mockPromise,
  query,
  queryAll,
  queryAndAssert,
  stubFlags as stubExperimentFlags,
  stubRestApi,
  waitEventLoop,
} from '../../../test/test-utils';
import {DashboardInfo, RepoName} from '../../../types/common';
import {PageErrorEvent} from '../../../types/events';
import {assert, fixture, html, waitUntil} from '@open-wc/testing';
import {setViewport} from '@web/test-runner-commands';
import {GrListView} from '../../shared/gr-list-view/gr-list-view';
import {GrButton} from '../../shared/gr-button/gr-button';
import {navigationToken} from '../../core/gr-navigation/gr-navigation';
import {testResolver} from '../../../test/common-test-setup';
import {GerritView} from '../../../services/router/router-model';
import {createRepoUrl, RepoDetailView} from '../../../models/views/repo';
import {
  createDashboardUrl,
  DashboardType,
} from '../../../models/views/dashboard';
import {KnownExperimentId} from '../../../services/flags/flags';

suite('gr-repo-dashboards tests', () => {
  const repo = 'test' as RepoName;

  const dashboardResponse = [
    {
      id: 'default:contributor',
      project: 'gerrit',
      defining_project: 'gerrit',
      ref: 'default',
      path: 'contributor',
      description: 'Own contributions.',
      foreach: 'owner:self',
      url: '/dashboard/?params',
      title: 'Contributor Dashboard',
      sections: [
        {
          name: 'Mine To Rebase',
          query: 'is:open -is:mergeable',
        },
        {
          name: 'My Recently Merged',
          query: 'is:merged limit:10',
        },
      ],
    },
    {
      id: 'custom:custom2',
      project: 'gerrit',
      defining_project: 'Public-Projects',
      ref: 'custom',
      path: 'open',
      description: 'Recent open changes.',
      url: '/dashboard/?params',
      title: 'Open Changes',
      is_default: true,
      sections: [
        {
          name: 'Open Changes',
          query: 'status:open project:${project} -age:7w',
        },
      ],
    },
    {
      id: 'default:abc',
      project: 'gerrit',
      ref: 'default',
    },
    {
      id: 'custom:custom1',
      project: 'gerrit',
      ref: 'custom',
    },
  ] as DashboardInfo[];

  let element: GrRepoDashboards;

  suite('modern layout', () => {
    setup(async () => {
      stubExperimentFlags('isEnabled')
        .withArgs(KnownExperimentId.ADMIN_MODERN_LAYOUT)
        .returns(true);
      element = await fixture<GrRepoDashboards>(html`
        <gr-repo-dashboards></gr-repo-dashboards>
      `);
    });

    function listView() {
      return queryAndAssert<GrListView>(element, 'gr-list-view');
    }

    async function settle() {
      await element.updateComplete;
      await listView().updateComplete;
    }

    async function loadDashboards() {
      element.repo = repo;
      await settle();
      await waitUntil(() => !element.loading);
      await settle();
    }

    async function setParams(filter = '', offset = 0) {
      element.params = {
        view: GerritView.REPO,
        repo: element.repo ?? repo,
        detail: RepoDetailView.DASHBOARDS,
        filter,
        offset,
      };
      await settle();
    }

    function rows() {
      return Array.from(queryAll<HTMLElement>(element, '.dashboardRow'));
    }

    function text(el: Element) {
      return (el.textContent ?? '').replace(/\s+/g, ' ').trim();
    }

    function visibleIds(): string[] {
      return element.dashboards.flatMap(group =>
        group.dashboards.map(info => info.id)
      );
    }

    suite('loading', () => {
      let pending: ReturnType<typeof mockPromise<DashboardInfo[]>>;
      let previousViewport: {width: number; height: number};

      setup(async () => {
        previousViewport = {
          width: window.innerWidth,
          height: window.innerHeight,
        };
        await setViewport({width: 1280, height: 800});
        pending = mockPromise<DashboardInfo[]>();
        stubRestApi('getRepoDashboards').returns(pending);
        element.repo = repo;
        await settle();
        await waitUntil(() => listView().hasAttribute('desktop-layout'));
        await settle();
      });

      teardown(async () => {
        pending.resolve([]);
        await pending;
        await settle();
        await setViewport(previousViewport);
      });

      test('render', () => {
        assert.shadowDom.equal(
          element,
          /* HTML */ `
            <gr-list-view modern-layout="" desktop-layout="" separate-cards="">
              <slot name="admin-heading" slot="mobile-heading"></slot>
              <slot name="admin-tabs" slot="after-heading"></slot>
              <div class="pageHeading" slot="heading">
                <gr-icon aria-hidden="true" icon="dashboard"></gr-icon>
                <h1>Dashboards</h1>
                <p>Browse repository dashboards.</p>
              </div>
              <div
                aria-busy="true"
                aria-label="Repository dashboards"
                id="list"
              >
                <div class="message" id="loadingContainer" role="status">
                  Loading dashboards…
                </div>
              </div>
            </gr-list-view>
          `
        );
      });
    });

    suite('dashboard cards', () => {
      let dashboardStub: sinon.SinonStub;

      setup(() => {
        dashboardStub = stubRestApi('getRepoDashboards').resolves(
          structuredClone(dashboardResponse)
        );
      });

      test('loading, sections, and ordering', async () => {
        const pending = mockPromise<DashboardInfo[]>();
        dashboardStub.returns(pending);
        element.repo = repo;
        await settle();
        assert.isTrue(element.loading);
        assert.isOk(query(element, '#loadingContainer'));
        assert.equal(
          queryAndAssert(element, '#list').getAttribute('aria-busy'),
          'true'
        );
        pending.resolve(structuredClone(dashboardResponse));
        await pending;
        await waitUntil(() => !element.loading);
        await settle();
        assert.isNotOk(query(element, '#loadingContainer'));
        assert.equal(
          queryAndAssert(element, '#list').getAttribute('aria-busy'),
          'false'
        );

        const groups = element.dashboards;
        assert.lengthOf(groups, 2);
        assert.equal(groups[0].section, 'custom');
        assert.equal(groups[1].section, 'default');
        assert.lengthOf(groups[0].dashboards, 2);
        assert.deepEqual(visibleIds(), [
          'custom:custom1',
          'custom:custom2',
          'default:abc',
          'default:contributor',
        ]);
        assert.lengthOf(rows(), 4);
        assert.deepEqual(Array.from(queryAll(element, '.groupName h2'), text), [
          'custom',
          'default',
        ]);
        assert.deepEqual(
          Array.from(queryAll(element, '.referencePath'), text),
          ['refs/meta/dashboards/custom', 'refs/meta/dashboards/default']
        );
        assert.equal(
          text(queryAndAssert(element, '.resultsSummary')),
          '4 dashboards across 2 references'
        );
      });

      test('renders titles, fallback names, descriptions and inherited/default status', async () => {
        await loadDashboards();
        const [fallback, inherited, , own] = rows();
        assert.equal(
          text(queryAndAssert(fallback, '.dashboardTitle')),
          'custom:custom1'
        );
        assert.equal(
          text(queryAndAssert(fallback, '.dashboardPath span')),
          'custom:custom1'
        );
        assert.notOk(query(fallback, '.dashboardDescription'));
        assert.equal(
          text(queryAndAssert(inherited, '.dashboardTitle')),
          'Open Changes'
        );
        assert.equal(
          text(queryAndAssert(inherited, '.dashboardPath span')),
          'open'
        );
        assert.equal(
          text(queryAndAssert(inherited, '.dashboardDescription')),
          'Recent open changes.'
        );
        const parent = queryAndAssert<HTMLAnchorElement>(
          inherited,
          '.repoLink'
        );
        assert.equal(text(queryAndAssert(parent, 'span')), 'Public-Projects');
        assert.equal(
          parent.getAttribute('href'),
          createRepoUrl({repo: 'Public-Projects' as RepoName})
        );
        assert.include(
          text(queryAndAssert(inherited, '.defaultStatus')),
          'Default dashboard'
        );
        assert.equal(
          text(queryAndAssert(own, '.dashboardTitle')),
          'Contributor Dashboard'
        );
        assert.notOk(query(own, '.inheritedFrom'));
        assert.notOk(query(own, '.defaultStatus'));
      });

      test('title and View dashboard navigate to the same dashboard', async () => {
        await loadDashboards();
        const setUrl = sinon.stub(testResolver(navigationToken), 'setUrl');
        const info = dashboardResponse[1];
        const href = createDashboardUrl({
          project: info.project,
          type: DashboardType.REPO,
          dashboard: info.id,
        });
        const row = rows()[1];
        const link = queryAndAssert<HTMLAnchorElement>(
          row,
          '.dashboardTitleLink'
        );
        const button = queryAndAssert<GrButton>(row, '.viewDashboard');
        assert.equal(link.getAttribute('href'), href);
        assert.equal(
          button.getAttribute('aria-label'),
          'View dashboard Open Changes (custom:open)'
        );
        await button.updateComplete;
        button.click();
        assert.isTrue(setUrl.calledOnceWithExactly(href));
      });

      test('filters locally by path, title, description, reference, project and id', async () => {
        await loadDashboards();
        for (const filter of [
          '  OPEN  ',
          'OPEN CHANGES',
          'recent open changes.',
          'public-projects',
          'custom:custom2',
        ]) {
          await setParams(filter);
          assert.deepEqual(visibleIds(), ['custom:custom2']);
          assert.lengthOf(rows(), 1);
          assert.equal(
            text(queryAndAssert(element, '.resultsSummary')),
            '1 dashboard across 1 reference'
          );
        }
        await setParams('refs/meta/dashboards/default');
        assert.deepEqual(visibleIds(), ['default:abc', 'default:contributor']);
        await setParams('  ');
        assert.lengthOf(rows(), 4);
        assert.isTrue(dashboardStub.calledOnce);
      });

      test('shows a no-results message and restores results when clearing the filter', async () => {
        await loadDashboards();
        await setParams('not found');
        assert.lengthOf(rows(), 0);
        assert.equal(
          text(queryAndAssert(element, '.emptyTitle')),
          'No matching dashboards'
        );
        assert.include(
          text(queryAndAssert(element, '.message')),
          'Try a different search term or clear the filter.'
        );
        assert.notOk(query(element, '.resultsSummary'));
        await setParams();
        assert.lengthOf(rows(), 4);
        assert.isTrue(dashboardStub.calledOnce);
      });

      test('paginates individual dashboards before grouping and supplies a lookahead item', async () => {
        const dashboards = Array.from({length: 27}, (_, index) => {
          const number = String(index).padStart(2, '0');
          return {
            ...dashboardResponse[0],
            id: `default:${number}` as DashboardInfo['id'],
            path: number,
            title: `Dashboard ${number}`,
          };
        });
        dashboardStub.resolves([...dashboards].reverse());
        await loadDashboards();
        assert.equal(element.itemsPerPage, 25);
        assert.lengthOf(rows(), 25);
        assert.lengthOf(listView().items!, 26);
        assert.equal(
          text(queryAndAssert(element, '.groupCount')),
          '25 of 27 dashboards'
        );
        assert.equal(
          text(queryAndAssert(element, '.resultsSummary')),
          '27 dashboards across 1 reference'
        );
        await setParams('', 25);
        assert.deepEqual(visibleIds(), ['default:25', 'default:26']);
        assert.lengthOf(rows(), 2);
        assert.lengthOf(listView().items!, 2);
        assert.equal(listView().offset, 25);
        assert.equal(
          text(queryAndAssert(element, '.groupCount')),
          '2 of 27 dashboards'
        );
        await setParams('', 250);
        assert.equal(listView().offset, 25);
        await setParams('Dashboard 00', 25);
        assert.equal(listView().offset, 0);
        assert.deepEqual(visibleIds(), ['default:00']);
        assert.isTrue(dashboardStub.calledOnce);
      });

      test('normalizes offsets and resets parameters when removed', async () => {
        await loadDashboards();
        await setParams('', -10);
        assert.equal(element.offset, 0);
        await setParams('', 1.9);
        assert.equal(element.offset, 1);
        await setParams('', Number.NaN);
        assert.equal(element.offset, 0);
        await setParams('open', 25);
        element.params = undefined;
        await settle();
        assert.equal(element.filter, '');
        assert.equal(element.offset, 0);
        assert.lengthOf(rows(), 4);
        assert.isTrue(dashboardStub.calledOnce);
      });

      test('preserves parameters supplied together with a new repository', async () => {
        element.repo = repo;
        await setParams('open', 25);
        await waitUntil(() => !element.loading);
        await settle();
        assert.equal(element.filter, 'open');
        assert.equal(element.offset, 25);
        assert.equal(listView().offset, 0);
        assert.deepEqual(visibleIds(), ['custom:custom2']);
        assert.isTrue(dashboardStub.calledOnce);
      });

      test('resets filter and offset when switching repositories', async () => {
        await loadDashboards();
        await setParams('open', 25);
        dashboardStub.resolves([dashboardResponse[0]]);
        element.repo = 'another-repo' as RepoName;
        await settle();
        await waitUntil(() => !element.loading);
        await settle();
        assert.equal(element.filter, '');
        assert.equal(element.offset, 0);
        assert.deepEqual(visibleIds(), ['default:contributor']);
        assert.isTrue(dashboardStub.calledTwice);
      });
    });

    test('shows an empty state when the repository has no dashboards', async () => {
      stubRestApi('getRepoDashboards').resolves([]);
      await loadDashboards();
      assert.equal(
        text(queryAndAssert(element, '.emptyTitle')),
        'No dashboards'
      );
      assert.include(
        text(queryAndAssert(element, '.message')),
        'This repository has no dashboards.'
      );
      assert.lengthOf(rows(), 0);
      assert.notOk(query(element, '.resultsSummary'));
    });

    test('ignores a response from a previously selected repository', async () => {
      const oldResponse = mockPromise<DashboardInfo[]>();
      const newResponse = mockPromise<DashboardInfo[]>();
      const stub = stubRestApi('getRepoDashboards');
      stub.withArgs(repo).returns(oldResponse);
      stub.withArgs('new-repo').returns(newResponse);
      element.repo = repo;
      await settle();
      element.repo = 'new-repo' as RepoName;
      await settle();
      newResponse.resolve([dashboardResponse[0]]);
      await newResponse;
      await waitUntil(() => !element.loading);
      await settle();
      oldResponse.resolve([dashboardResponse[1]]);
      await oldResponse;
      await settle();
      assert.deepEqual(visibleIds(), ['default:contributor']);
      assert.isFalse(element.loading);
      assert.isTrue(stub.calledTwice);
    });

    test('clearing the repository clears results and invalidates pending requests', async () => {
      const pending = mockPromise<DashboardInfo[]>();
      const stub = stubRestApi('getRepoDashboards').returns(pending);
      element.repo = repo;
      await settle();
      element.repo = undefined;
      await settle();
      pending.resolve(dashboardResponse);
      await pending;
      await settle();
      assert.isFalse(element.loading);
      assert.lengthOf(rows(), 0);
      assert.lengthOf(element.dashboards, 0);
      assert.isTrue(stub.calledOnce);
    });

    test('shows a load error when the API rejects', async () => {
      stubRestApi('getRepoDashboards').rejects(new Error('Request failed'));
      await loadDashboards();
      assert.equal(
        text(queryAndAssert(element, '.emptyTitle')),
        'Unable to load dashboards'
      );
      assert.include(
        text(queryAndAssert(element, '.message')),
        'Reload the page to try again.'
      );
      assert.notOk(query(element, '#loadingContainer'));
      assert.lengthOf(rows(), 0);
    });

    test('shows a load error when the API returns undefined', async () => {
      stubRestApi('getRepoDashboards').resolves(undefined);
      await loadDashboards();
      assert.equal(
        text(queryAndAssert(element, '.emptyTitle')),
        'Unable to load dashboards'
      );
      assert.isFalse(element.loading);
    });

    suite('404', () => {
      test('fires page-error', async () => {
        const response = {status: 404} as Response;
        stubRestApi('getRepoDashboards').callsFake((_repo, errFn) => {
          errFn!(response);
          return Promise.resolve([]);
        });

        const promise = mockPromise();
        addListenerForTest(document, 'page-error', e => {
          assert.deepEqual((e as PageErrorEvent).detail.response, response);
          promise.resolve();
        });

        element.repo = repo;
        await promise;
        await waitUntil(() => !element.loading);
        await settle();
        assert.equal(
          text(queryAndAssert(element, '.emptyTitle')),
          'Unable to load dashboards'
        );
        assert.notOk(query(element, '#loadingContainer'));
      });
    });
  });

  suite('legacy layout', () => {
    let element: GrRepoDashboards;

    setup(async () => {
      stubExperimentFlags('isEnabled')
        .withArgs(KnownExperimentId.ADMIN_MODERN_LAYOUT)
        .returns(false);
      element = await fixture(html`<gr-repo-dashboards></gr-repo-dashboards>`);
    });

    suite('dashboard table', () => {
      setup(() => {
        stubRestApi('getRepoDashboards').returns(
          Promise.resolve([
            {
              id: 'default:contributor',
              project: 'gerrit',
              defining_project: 'gerrit',
              ref: 'default',
              path: 'contributor',
              description: 'Own contributions.',
              foreach: 'owner:self',
              url: '/dashboard/?params',
              title: 'Contributor Dashboard',
              sections: [
                {
                  name: 'Mine To Rebase',
                  query: 'is:open -is:mergeable',
                },
                {
                  name: 'My Recently Merged',
                  query: 'is:merged limit:10',
                },
              ],
            },
            {
              id: 'custom:custom2',
              project: 'gerrit',
              defining_project: 'Public-Projects',
              ref: 'custom',
              path: 'open',
              description: 'Recent open changes.',
              url: '/dashboard/?params',
              title: 'Open Changes',
              sections: [
                {
                  name: 'Open Changes',
                  query: 'status:open project:${project} -age:7w',
                },
              ],
            },
            {
              id: 'default:abc',
              project: 'gerrit',
              ref: 'default',
            },
            {
              id: 'custom:custom1',
              project: 'gerrit',
              ref: 'custom',
            },
          ] as DashboardInfo[])
        );
      });

      test('render', () => {
        assert.shadowDom.equal(
          element,
          /* HTML */ `
            <gr-list-view>
              <table class="genericList" id="list">
                <tbody id="dashboards">
                  <tr class="headerRow">
                    <th class="topHeader">Dashboard name</th>
                    <th class="topHeader">Dashboard title</th>
                    <th class="topHeader">Dashboard description</th>
                    <th class="topHeader">Inherited from</th>
                    <th class="topHeader">Default</th>
                  </tr>
                  <tr id="loadingContainer">
                    <td>Loading...</td>
                  </tr>
                </tbody>
              </table>
            </gr-list-view>
          `
        );
      });

      test('loading, sections, and ordering', async () => {
        assert.isTrue(element.loading);
        assert.isOk(query(element, '#loadingContainer'));

        element.repo = 'test' as RepoName;
        await waitEventLoop();
        assert.isNotOk(query(element, '#loadingContainer'));

        const dashboard = element.legacyDashboards!;
        assert.equal(dashboard.length, 2);
        assert.equal(dashboard[0].section, 'custom');
        assert.equal(dashboard[1].section, 'default');

        const dashboards = dashboard[0].dashboards;
        assert.equal(dashboards.length, 2);
        assert.equal(dashboards[0].id, 'custom:custom1');
        assert.equal(dashboards[1].id, 'custom:custom2');
      });
    });

    suite('404', () => {
      test('fires page-error', async () => {
        const response = {status: 404} as Response;
        stubRestApi('getRepoDashboards').callsFake((_repo, errFn) => {
          errFn!(response);
          return Promise.resolve([]);
        });

        const promise = mockPromise();
        addListenerForTest(document, 'page-error', e => {
          assert.deepEqual((e as PageErrorEvent).detail.response, response);
          promise.resolve();
        });

        element.repo = 'test' as RepoName;
        await promise;
      });
    });
  });
});
