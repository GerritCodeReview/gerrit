/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import * as sinon from 'sinon';
import '../../../test/common-test-setup';
import './gr-admin-view';
import {AdminSubsectionLink, GrAdminView} from './gr-admin-view';
import {stubElement, stubRestApi} from '../../../test/test-utils';
import {GerritView} from '../../../services/router/router-model';
import {query, queryAll, queryAndAssert} from '../../../test/test-utils';
import {GrRepoList} from '../gr-repo-list/gr-repo-list';
import {
  GroupId,
  GroupName,
  RepoName,
  Timestamp,
  UrlEncodedRepoName,
} from '../../../types/common';
import {GrButton} from '../../shared/gr-button/gr-button';
import {MdTabs} from '@material/web/tabs/tabs';
import {MdMenu} from '@material/web/menu/menu';
import {setViewport} from '@web/test-runner-commands';
import {createSearchUrl} from '../../../models/views/search';
import {GrRepoAccess} from '../gr-repo-access/gr-repo-access';
import {GrGroup} from '../gr-group/gr-group';
import {assert, fixture, html, waitUntil} from '@open-wc/testing';
import {AdminChildView} from '../../../models/views/admin';
import {GroupDetailView} from '../../../models/views/group';
import {RepoDetailView} from '../../../models/views/repo';
import {testResolver} from '../../../test/common-test-setup';
import {navigationToken} from '../../core/gr-navigation/gr-navigation';
import {
  PluginLoader,
  pluginLoaderToken,
} from '../../shared/gr-js-api-interface/gr-plugin-loader';

function createAdminCapabilities() {
  return {
    createGroup: true,
    createProject: true,
    viewPlugins: true,
  };
}

suite('gr-admin-view tests', () => {
  let element: GrAdminView;
  let pluginLoader: PluginLoader;

  let previousViewport: {width: number; height: number};

  async function settle() {
    await element.updateComplete;
    const tabs = query<MdTabs>(element, 'md-tabs.mobileTabs');
    if (tabs) {
      await tabs.updateComplete;
      await Promise.all(tabs.tabs.map(tab => tab.updateComplete));
    }
    await Promise.all(
      Array.from(
        queryAll<GrButton>(element, 'gr-button'),
        button => button.updateComplete
      )
    );
    await element.updateComplete;
  }

  setup(async () => {
    previousViewport = {width: window.innerWidth, height: window.innerHeight};
    await setViewport({width: 1280, height: 800});
    stubRestApi('getProjectConfig').returns(Promise.resolve(undefined));
    pluginLoader = testResolver(pluginLoaderToken);
    sinon.stub(pluginLoader, 'awaitPluginsLoaded').resolves();
    // Match the application's existing flow: a positioned, flexible main
    // with bottom padding, and no flex layout on main itself.
    const shell = await fixture<HTMLElement>(html`
      <div style="display: flex; flex-direction: column; min-height: 100dvh">
        <main
          style="flex: 1; position: relative; padding-bottom: var(--spacing-xxl)"
        >
          <gr-admin-view></gr-admin-view>
        </main>
      </div>
    `);
    element = shell.querySelector('gr-admin-view')!;
    await waitUntil(() => element.filteredLinks !== undefined);
    await settle();
  });

  teardown(async () => {
    await setViewport(previousViewport);
  });

  test('link URLs', () => {
    assert.equal(element.computeLinkURL({name: '', url: '/test'}), '/test');
    assert.equal(element.computeLinkURL({name: '', url: ''}), '');
    assert.equal(element.computeLinkURL(undefined), '');
  });

  test('current page gets selected and is displayed', async () => {
    element.filteredLinks = [
      {
        name: 'Repositories',
        url: '/admin/repos',
        view: 'gr-repo-list' as GerritView,
      },
    ];

    element.view = GerritView.ADMIN;
    element.adminViewState = {
      view: GerritView.ADMIN,
      adminView: AdminChildView.REPOS,
    };

    await element.updateComplete;
    assert.equal(queryAll<HTMLLIElement>(element, '.selected').length, 1);
    assert.ok(queryAndAssert<GrRepoList>(element, 'gr-repo-list'));
    assert.isNotOk(query(element, 'gr-admin-create-repo'));
  });

  test('filteredLinks admin', async () => {
    stubRestApi('getAccount').returns(
      Promise.resolve({
        name: 'test-user',
        registered_on: '2015-03-12 18:32:08.000000000' as Timestamp,
      })
    );
    stubRestApi('getAccountCapabilities').returns(
      Promise.resolve(createAdminCapabilities())
    );
    await element.reload();
    assert.equal(element.filteredLinks!.length, 4);

    // Repos
    assert.isNotOk(element.filteredLinks![0].subsection);

    // Groups
    assert.isNotOk(element.filteredLinks![1].subsection);

    // Plugins
    assert.isNotOk(element.filteredLinks![2].subsection);
  });

  test('filteredLinks non admin authenticated', async () => {
    await element.reload();
    assert.equal(element.filteredLinks!.length, 3);
    // Repos
    assert.isNotOk(element.filteredLinks![0].subsection);
    // Groups
    assert.isNotOk(element.filteredLinks![1].subsection);
  });

  test('filteredLinks non admin unathenticated', async () => {
    stubRestApi('getAccount').returns(Promise.resolve(undefined));
    await element.reload();
    assert.equal(element.filteredLinks!.length, 1);
    // Repos
    assert.isNotOk(element.filteredLinks![0].subsection);
  });

  test('filteredLinks from plugin', () => {
    stubRestApi('getAccount').returns(Promise.resolve(undefined));
    sinon.stub(pluginLoader.jsApiService, 'getAdminMenuLinks').returns([
      {
        capability: null,
        text: 'internal link text',
        url: '/internal/link/url',
      },
      {
        capability: null,
        text: 'external link text',
        url: 'http://external/link/url',
      },
    ]);
    return element.reload().then(() => {
      assert.equal(element.filteredLinks!.length, 3);
      assert.deepEqual(element.filteredLinks![1], {
        capability: undefined,
        url: '/internal/link/url',
        name: 'internal link text',
        view: undefined,
        viewableToAll: true,
        target: null,
      });
      assert.deepEqual(element.filteredLinks![2], {
        capability: undefined,
        url: 'http://external/link/url',
        name: 'external link text',
        view: undefined,
        viewableToAll: true,
        target: '_blank',
      });
    });
  });

  test('Repo shows up in nav', async () => {
    element.view = GerritView.REPO;
    element.repoName = 'Test Repo' as RepoName;
    element.repoViewState = {view: GerritView.REPO, repo: element.repoName};
    stubRestApi('getAccount').returns(
      Promise.resolve({
        name: 'test-user',
        registered_on: '2015-03-12 18:32:08.000000000' as Timestamp,
      })
    );
    stubRestApi('getAccountCapabilities').returns(
      Promise.resolve(createAdminCapabilities())
    );
    await element.reload();
    await element.updateComplete;
    assert.equal(queryAll<HTMLLIElement>(element, '.sectionTitle').length, 4);
    assert.equal(
      queryAndAssert<HTMLSpanElement>(
        element,
        '.breadcrumbName'
      ).textContent?.trim(),
      'Test Repo'
    );
    assert.equal(
      queryAll(element, 'md-tabs.mobileTabs md-primary-tab').length,
      8
    );
  });

  test('Group shows up in nav', async () => {
    sinon.stub(element, 'computeGroupName').resolves();
    element.groupId = 'a15262' as GroupId;
    element.groupName = 'my-group' as GroupName;
    element.groupIsInternal = true;
    stubRestApi('getIsAdmin').returns(Promise.resolve(true));
    stubRestApi('getAccount').returns(
      Promise.resolve({
        name: 'test-user',
        registered_on: '2015-03-12 18:32:08.000000000' as Timestamp,
      })
    );
    stubRestApi('getAccountCapabilities').returns(
      Promise.resolve(createAdminCapabilities())
    );
    await element.reload();
    await element.updateComplete;
    assert.equal(element.filteredLinks!.length, 4);
    // Repos
    assert.isNotOk(element.filteredLinks![0].subsection);
    // Groups
    assert.equal(element.filteredLinks![1].subsection!.children!.length, 2);
    assert.equal(element.filteredLinks![1].subsection!.name, 'my-group');
    // Plugins
    assert.isNotOk(element.filteredLinks![2].subsection);
  });

  test('Needs reload when repo changes', async () => {
    stubRestApi('getAccountCapabilities').returns(
      Promise.resolve(createAdminCapabilities())
    );
    stubRestApi('getAccount').returns(
      Promise.resolve({
        _id: 1,
        registered_on: '2015-03-12 18:32:08.000000000' as Timestamp,
      })
    );

    element.view = GerritView.REPO;
    element.repoViewState = {repo: 'Repo 1' as RepoName, view: GerritView.REPO};
    assert.isTrue(element.needsReload());
    await element.reload();
    await element.updateComplete;

    element.repoViewState = {repo: 'Repo 2' as RepoName, view: GerritView.REPO};
    assert.isTrue(element.needsReload());
    await element.updateComplete;
  });

  test('Needs reload when group changes', async () => {
    sinon.stub(element, 'computeGroupName').resolves();
    stubRestApi('getAccountCapabilities').returns(
      Promise.resolve(createAdminCapabilities())
    );
    stubRestApi('getAccount').returns(
      Promise.resolve({
        _id: 1,
        registered_on: '2015-03-12 18:32:08.000000000' as Timestamp,
      })
    );
    element.view = GerritView.GROUP;
    element.groupViewState = {groupId: '1' as GroupId, view: GerritView.GROUP};
    assert.isTrue(element.needsReload());
  });

  test('Needs reload when changing from repo to group', async () => {
    element.repoName = 'Test Repo' as RepoName;
    element.view = GerritView.REPO;
    stubRestApi('getAccount').returns(
      Promise.resolve({
        name: 'test-user',
        registered_on: '2015-03-12 18:32:08.000000000' as Timestamp,
      })
    );
    stubRestApi('getAccountCapabilities').returns(
      Promise.resolve(createAdminCapabilities())
    );
    await element.reload();
    await element.updateComplete;

    sinon.stub(element, 'computeGroupName').resolves();
    const groupId = '1' as GroupId;
    element.view = GerritView.GROUP;
    element.groupViewState = {groupId, view: GerritView.GROUP};
    // Check for reload before update. This would normally be done as part of
    // subscribe method that updates the view/viewState.
    assert.isTrue(element.needsReload());
    await element.reload();
    await element.updateComplete;

    assert.equal(element.groupId, groupId);
    assert.isUndefined(element.repoName);
  });

  test('Needs reload when group name changes', async () => {
    const newName = 'newName' as GroupName;
    sinon.stub(element, 'computeGroupName').resolves();
    element.view = GerritView.GROUP;
    element.groupViewState = {groupId: '1' as GroupId, view: GerritView.GROUP};
    assert.isTrue(element.needsReload());
    element.groupName = 'oldName' as GroupName;
    await element.reload();
    await element.updateComplete;

    queryAndAssert<GrGroup>(element, 'gr-group').dispatchEvent(
      new CustomEvent('name-changed', {
        detail: {name: newName},
        composed: true,
        bubbles: true,
      })
    );
    assert.equal(element.groupName, newName);
  });

  test('breadcrumb displays if there is a subsection', async () => {
    element.view = GerritView.REPO;
    element.repoName = 'my-repo' as RepoName;
    element.repoViewState = {view: GerritView.REPO, repo: element.repoName};
    element.filteredLinks = [
      {
        name: 'Repositories',
        url: '/admin/repos',
        subsection: {name: 'my-repo', view: GerritView.REPO},
      },
    ];
    element.subsectionLinks = undefined;
    await element.updateComplete;
    assert.isNotOk(query(element, '.mainHeader'));
    element.subsectionLinks = [
      {
        text: 'General',
        value: 'repogeneral',
        view: GerritView.REPO,
        parent: element.repoName,
        detailType: RepoDetailView.GENERAL,
        url: '/admin/repos/my-repo,general',
      },
    ];
    await element.updateComplete;
    assert.isOk(query(element, '.mainHeader'));
    assert.equal(
      queryAndAssert(element, '#adminMenuTrigger span').textContent?.trim(),
      'Repositories'
    );
    element.subsectionLinks = undefined;
    await element.updateComplete;
    assert.isNotOk(query(element, '.mainHeader'));
  });

  test('Tabs only trigger navigation on explicit selection', async () => {
    await setViewport({width: 390, height: 844});
    element.repoName = 'my-repo' as RepoName;
    element.view = GerritView.REPO;
    element.repoViewState = {
      repo: 'my-repo' as RepoName,
      view: GerritView.REPO,
      detail: RepoDetailView.ACCESS,
    };
    stubRestApi('getAccountCapabilities').returns(
      Promise.resolve(createAdminCapabilities())
    );
    stubRestApi('getAccount').returns(
      Promise.resolve({
        _id: 1,
        registered_on: '2015-03-12 18:32:08.000000000' as Timestamp,
      })
    );
    await element.updateComplete;

    const expectedFilteredLinks = [
      {
        name: 'Repositories',
        url: '/admin/repos',
        view: 'gr-repo-list' as GerritView,
        viewableToAll: true,
        subsection: {
          name: 'my-repo',
          view: GerritView.REPO,
          children: [
            {
              name: 'General',
              view: GerritView.REPO,
              url: '/admin/repos/my-repo,general',
              detailType: RepoDetailView.GENERAL,
            },
            {
              name: 'Access',
              view: GerritView.REPO,
              detailType: RepoDetailView.ACCESS,
              url: '/admin/repos/my-repo,access',
            },
            {
              name: 'Commands',
              view: GerritView.REPO,
              detailType: RepoDetailView.COMMANDS,
              url: '/admin/repos/my-repo,commands',
            },
            {
              name: 'Branches',
              view: GerritView.REPO,
              detailType: RepoDetailView.BRANCHES,
              url: '/admin/repos/my-repo,branches',
            },
            {
              name: 'Tags',
              view: GerritView.REPO,
              detailType: RepoDetailView.TAGS,
              url: '/admin/repos/my-repo,tags',
            },
            {
              name: 'Dashboards',
              view: GerritView.REPO,
              detailType: RepoDetailView.DASHBOARDS,
              url: '/admin/repos/my-repo,dashboards',
            },
            {
              name: 'Submit Requirements',
              view: GerritView.REPO,
              detailType: RepoDetailView.SUBMIT_REQUIREMENTS,
              url: '/admin/repos/my-repo,submit-requirements',
            },
            {
              name: 'Labels',
              view: GerritView.REPO,
              detailType: RepoDetailView.LABELS,
              url: '/admin/repos/my-repo,labels',
            },
          ],
        },
      },
      {
        name: 'Groups',
        section: 'Groups',
        url: '/admin/groups',
        view: 'gr-admin-group-list' as GerritView,
      },
      {
        name: 'Plugins',
        capability: 'viewPlugins',
        section: 'Plugins',
        url: '/admin/plugins',
        view: 'gr-plugin-list' as GerritView,
      },
      {
        name: 'Server Info',
        section: 'Server Info',
        url: '/admin/server-info',
        view: 'gr-server-info' as GerritView,
      },
    ];
    const expectedSubsectionLinks = [
      {
        text: 'Home',
        value: 'repo',
        view: GerritView.REPO,
        url: undefined,
        parent: 'my-repo' as RepoName,
        detailType: undefined,
      },
      {
        text: 'General',
        value: 'repogeneral',
        view: GerritView.REPO,
        url: '/admin/repos/my-repo,general',
        detailType: RepoDetailView.GENERAL,
        parent: 'my-repo' as RepoName,
      },
      {
        text: 'Access',
        value: 'repoaccess',
        view: GerritView.REPO,
        url: '/admin/repos/my-repo,access',
        detailType: RepoDetailView.ACCESS,
        parent: 'my-repo' as RepoName,
      },
      {
        text: 'Commands',
        value: 'repocommands',
        view: GerritView.REPO,
        url: '/admin/repos/my-repo,commands',
        detailType: RepoDetailView.COMMANDS,
        parent: 'my-repo' as RepoName,
      },
      {
        text: 'Branches',
        value: 'repobranches',
        view: GerritView.REPO,
        url: '/admin/repos/my-repo,branches',
        detailType: RepoDetailView.BRANCHES,
        parent: 'my-repo' as RepoName,
      },
      {
        text: 'Tags',
        value: 'repotags',
        view: GerritView.REPO,
        url: '/admin/repos/my-repo,tags',
        detailType: RepoDetailView.TAGS,
        parent: 'my-repo' as RepoName,
      },
      {
        text: 'Dashboards',
        value: 'repodashboards',
        view: GerritView.REPO,
        url: '/admin/repos/my-repo,dashboards',
        detailType: RepoDetailView.DASHBOARDS,
        parent: 'my-repo' as RepoName,
      },
      {
        text: 'Submit Requirements',
        value: 'reposubmit-requirements',
        view: GerritView.REPO,
        url: '/admin/repos/my-repo,submit-requirements',
        detailType: RepoDetailView.SUBMIT_REQUIREMENTS,
        parent: 'my-repo' as RepoName,
      },
      {
        text: 'Labels',
        value: 'repolabels',
        view: GerritView.REPO,
        url: '/admin/repos/my-repo,labels',
        detailType: RepoDetailView.LABELS,
        parent: 'my-repo' as RepoName,
      },
    ];
    const setUrlStub = sinon.stub(testResolver(navigationToken), 'setUrl');
    await element.reload();
    await settle();
    assert.deepEqual(element.filteredLinks, expectedFilteredLinks);
    assert.deepEqual(element.subsectionLinks, expectedSubsectionLinks);
    const tabs = queryAndAssert<MdTabs>(element, 'md-tabs.mobileTabs');
    assert.lengthOf(tabs.tabs, 8);
    assert.equal(tabs.activeTabIndex, 1);
    assert.equal(
      queryAndAssert(element, 'md-primary-tab.currentTab').textContent?.trim(),
      'Access'
    );
    assert.isFalse(setUrlStub.called);

    // Clicking the already active tab must not navigate.
    tabs.tabs[1].click();
    await settle();
    assert.isFalse(setUrlStub.called);

    // Let Material handle selection and emit its own change event. Setting
    // activeTabIndex and dispatching another change can notify twice.
    tabs.tabs[0].click();
    await waitUntil(() => setUrlStub.called);
    await settle();
    assert.equal(tabs.activeTabIndex, 0);
    assert.deepEqual(setUrlStub.args, [['/admin/repos/my-repo,general']]);
  });

  test('selectedIsCurrentPage', () => {
    element.repoName = 'my-repo' as RepoName;
    element.view = GerritView.REPO;
    element.repoViewState = {
      view: GerritView.REPO,
      repo: 'my-repo' as RepoName,
    };
    const selected = {
      view: GerritView.REPO,
      parent: 'my-repo' as RepoName,
      value: 'repogeneral',
      text: 'General',
      detailType: RepoDetailView.GENERAL,
    } as AdminSubsectionLink;
    assert.isTrue(element.selectedIsCurrentPage(selected));
    selected.parent = 'my-second-repo' as RepoName;
    assert.isFalse(element.selectedIsCurrentPage(selected));
    selected.parent = 'my-repo' as RepoName;
    selected.detailType = RepoDetailView.ACCESS;
    assert.isFalse(element.selectedIsCurrentPage(selected));
  });

  suite('computeSelectedClass', () => {
    setup(async () => {
      stubRestApi('getAccountCapabilities').returns(
        Promise.resolve(createAdminCapabilities())
      );
      stubRestApi('getAccount').returns(
        Promise.resolve({
          _id: 1,
          registered_on: '2015-03-12 18:32:08.000000000' as Timestamp,
        })
      );
      await element.reload();
    });

    test('render', async () => {
      element.view = GerritView.ADMIN;
      element.adminViewState = {
        view: GerritView.ADMIN,
        adminView: AdminChildView.REPOS,
        openCreateModal: false,
      };
      await settle();
      const repoList = queryAndAssert<GrRepoList>(element, 'gr-repo-list');
      await repoList.updateComplete;
      await waitUntil(() => repoList.hasAttribute('desktop-layout'));
      // prettier-ignore
      assert.shadowDom.equal(
        element,
        /* HTML */ `
          <div class="adminLayout">
            <div class="adminSidebar">
              <nav class="navStyles" aria-label="Administration">
                <ul class="sectionContent">
                  <li class="sectionTitle selected">
                    <a class="title" href="/admin/repos" rel="noopener" aria-current="page">
                      <span class="navLabel">Repositories</span>
                    </a>
                  </li>
                  <li class="sectionTitle">
                    <a class="title" href="/admin/groups" rel="noopener">
                      <span class="navLabel">Groups</span>
                    </a>
                  </li>
                  <li class="sectionTitle">
                    <a class="title" href="/admin/plugins" rel="noopener">
                      <span class="navLabel">Plugins</span>
                    </a>
                  </li>
                  <li class="sectionTitle">
                    <a class="title" href="/admin/server-info" rel="noopener">
                      <span class="navLabel">Server Info</span>
                    </a>
                  </li>
                </ul>
              </nav>
            </div>
            <div class="adminContent">
              <div id="adminTabHome">
                <div id="adminTabBar">
                  <div class="mobileTabBar">
                    <gr-button class="tabScrollButton" flatten="" touch-target="none" aria-label="Scroll tabs left" aria-controls="adminTabViewport" disabled="" aria-disabled="true" role="button" tabindex="-1">
                      <gr-icon icon="chevron_left" aria-hidden="true"></gr-icon>
                    </gr-button>
                    <div id="adminTabViewport" class="tabViewport">
                      <nav class="mobileTabs adminTabs" aria-label="Administration">
                        <a class="active" href="/admin/repos" rel="noopener" aria-current="page">Repositories</a>
                        <a class="" href="/admin/groups" rel="noopener">Groups</a>
                        <a class="" href="/admin/plugins" rel="noopener">Plugins</a>
                        <a class="" href="/admin/server-info" rel="noopener">Server Info</a>
                      </nav>
                    </div>
                    <gr-button class="tabScrollButton" flatten="" touch-target="none" aria-label="Scroll tabs right" aria-controls="adminTabViewport" disabled="" aria-disabled="true" role="button" tabindex="-1">
                      <gr-icon icon="chevron_right" aria-hidden="true"></gr-icon>
                    </gr-button>
                  </div>
                </div>
              </div>
              <div class="main table" data-admin-list="">
                <gr-repo-list class="table" desktop-layout=""></gr-repo-list>
              </div>
            </div>
          </div>
        `
      );
    });

    suite('repos', () => {
      setup(() => {
        stubElement('gr-repo-access', '_repoChanged').callsFake(() =>
          Promise.resolve()
        );
      });

      test('repo list', async () => {
        element.view = GerritView.ADMIN;
        element.adminViewState = {
          view: GerritView.ADMIN,
          adminView: AdminChildView.REPOS,
          openCreateModal: false,
        };
        await element.updateComplete;
        const selected = queryAndAssert(element, '.navStyles .selected');
        assert.isOk(selected);
        assert.equal(selected.textContent.trim(), 'Repositories');
      });

      test('repo', async () => {
        element.view = GerritView.REPO;
        element.repoViewState = {
          view: GerritView.REPO,
          repo: 'foo' as RepoName,
        };
        element.repoName = 'foo' as RepoName;
        await element.reload();
        await element.updateComplete;
        const selected = queryAndAssert(element, '.navStyles .selected');
        assert.isOk(selected);
        assert.equal(selected.textContent.trim(), 'General');
        assert.isNotOk(query(element, '.sectionTitle.selected'));
        assert.equal(queryAll(element, '.navStyles .selected').length, 1);
        assert.equal(
          selected.querySelector('a')?.getAttribute('aria-current'),
          'page'
        );
      });

      test('repo access', async () => {
        element.view = GerritView.REPO;
        element.repoViewState = {
          view: GerritView.REPO,
          detail: RepoDetailView.ACCESS,
          repo: 'foo' as RepoName,
        };
        element.repoName = 'foo' as RepoName;
        await element.reload();
        await element.updateComplete;
        const selected = queryAndAssert(element, '.navStyles .selected');
        assert.isOk(selected);
        assert.equal(selected.textContent.trim(), 'Access');
      });

      test('repo dashboards', async () => {
        element.view = GerritView.REPO;
        element.repoViewState = {
          view: GerritView.REPO,
          detail: RepoDetailView.DASHBOARDS,
          repo: 'foo' as RepoName,
        };
        element.repoName = 'foo' as RepoName;
        await element.reload();
        await element.updateComplete;
        const selected = queryAndAssert(element, '.navStyles .selected');
        assert.isOk(selected);
        assert.equal(selected.textContent.trim(), 'Dashboards');
      });
    });

    suite('groups', () => {
      let getGroupConfigStub: sinon.SinonStub;

      setup(async () => {
        stubElement('gr-group', 'loadGroup').callsFake(() => Promise.resolve());
        stubElement('gr-group-members', 'loadGroupDetails').callsFake(() =>
          Promise.resolve()
        );

        getGroupConfigStub = stubRestApi('getGroupConfig');
        getGroupConfigStub.returns(
          Promise.resolve({
            name: 'foo',
            id: 'c0f83e941ce90caea30e6ad88f0d4ea0e841a7a9',
          })
        );
        stubRestApi('getIsGroupOwner').returns(Promise.resolve(true));
        await element.reload();
      });

      test('group list', async () => {
        element.view = GerritView.ADMIN;
        element.adminViewState = {
          view: GerritView.ADMIN,
          adminView: AdminChildView.GROUPS,
          openCreateModal: false,
        };
        await element.updateComplete;
        const selected = queryAndAssert(element, '.navStyles .selected');
        assert.isOk(selected);
        assert.equal(selected.textContent.trim(), 'Groups');
      });

      test('internal group', async () => {
        element.view = GerritView.GROUP;
        element.groupViewState = {
          view: GerritView.GROUP,
          groupId: '1234' as GroupId,
        };
        const nameLookup = sinon.spy(element, 'computeGroupName');
        element.needsReload();
        await element.updateComplete;
        await nameLookup.firstCall.returnValue;
        await settle();
        const subsectionItems = queryAll<HTMLLIElement>(
          element,
          '.subsectionItem'
        );
        assert.equal(subsectionItems.length, 2);
        assert.isTrue(element.groupIsInternal);
        const selected = queryAndAssert(element, '.navStyles .selected');
        assert.isOk(selected);
        assert.equal(selected.textContent.trim(), 'foo');
      });

      test('external group', async () => {
        getGroupConfigStub.returns(
          Promise.resolve({
            name: 'foo',
            id: 'external-id',
          })
        );
        element.view = GerritView.GROUP;
        element.groupViewState = {
          view: GerritView.GROUP,
          groupId: '1234' as GroupId,
        };
        const nameLookup = sinon.spy(element, 'computeGroupName');
        element.needsReload();
        await element.updateComplete;
        await nameLookup.firstCall.returnValue;
        await settle();
        const subsectionItems = queryAll<HTMLLIElement>(
          element,
          '.subsectionItem'
        );
        assert.equal(subsectionItems.length, 0);
        assert.isFalse(element.groupIsInternal);
        const selected = queryAndAssert(element, '.navStyles .selected');
        assert.isOk(selected);
        assert.equal(selected.textContent.trim(), 'foo');
      });

      test('group members', async () => {
        element.view = GerritView.GROUP;
        element.groupViewState = {
          view: GerritView.GROUP,
          detail: GroupDetailView.MEMBERS,
          groupId: '1234' as GroupId,
        };
        const nameLookup = sinon.spy(element, 'computeGroupName');
        element.needsReload();
        await element.updateComplete;
        await nameLookup.firstCall.returnValue;
        await settle();
        const selected = queryAndAssert(element, '.navStyles .selected');
        assert.isOk(selected);
        assert.equal(selected.textContent.trim(), 'Members');
      });
    });
  });

  suite('responsive navigation', () => {
    const repo = 'my-repo' as RepoName;
    let repoInfoStub: sinon.SinonStub;

    setup(async () => {
      stubRestApi('getLoggedIn').resolves(false);
      repoInfoStub = stubRestApi('getRepo').resolves(undefined);
      stubRestApi('getAccountCapabilities').resolves(createAdminCapabilities());
      stubRestApi('getAccount').resolves({
        name: 'test-user',
        registered_on: '2015-03-12 18:32:08.000000000' as Timestamp,
      });
      stubElement('gr-repo-access', '_repoChanged').callsFake(() =>
        Promise.resolve()
      );
      element.view = GerritView.REPO;
      element.repoViewState = {view: GerritView.REPO, repo};
      element.needsReload();
      await element.reload();
      await settle();
    });

    test('desktop layout reserves a separate column for the sidebar', () => {
      const layout = queryAndAssert<HTMLElement>(element, '.adminLayout');
      const sidebar = queryAndAssert<HTMLElement>(element, 'nav.navStyles');
      const content = queryAndAssert<HTMLElement>(element, '.adminContent');
      assert.equal(getComputedStyle(layout).display, 'grid');
      assert.equal(getComputedStyle(sidebar).position, 'sticky');
      assert.equal(getComputedStyle(sidebar).overflowY, 'auto');
      const sidebarBounds = queryAndAssert<HTMLElement>(
        element,
        '.adminSidebar'
      ).getBoundingClientRect();
      const contentBounds = content.getBoundingClientRect();
      assert.closeTo(sidebarBounds.width, 248, 0.5);
      assert.closeTo(sidebarBounds.right, contentBounds.left, 0.5);
    });

    test('short desktop pages adapt to a growing footer', async () => {
      const content = queryAndAssert<HTMLElement>(element, '.adminContent');
      const column = queryAndAssert<HTMLElement>(element, '.adminSidebar');
      const nav = queryAndAssert<HTMLElement>(element, 'nav.navStyles');
      const list = queryAndAssert<HTMLElement>(element, 'nav.navStyles ul');
      const main = element.parentElement!;
      const shell = main.parentElement!;
      const originalContentStyle = content.style.cssText;
      const originalListStyle = list.style.cssText;
      const footer = document.createElement('footer');
      const pluginContent = document.createElement('div');
      footer.appendChild(pluginContent);
      shell.appendChild(footer);
      try {
        // Keep the existing main layout and simulate a short content page.
        content.style.contain = 'size';
        list.style.minHeight = '200vh';
        for (const height of [40, 130, 250]) {
          pluginContent.style.height = `${height}px`;
          const footerTop = footer.getBoundingClientRect().top;
          await waitUntil(
            () => nav.getBoundingClientRect().bottom <= footerTop + 1
          );
          assert.closeTo(main.getBoundingClientRect().bottom, footerTop, 1);
          assert.closeTo(column.getBoundingClientRect().bottom, footerTop, 1);
          assert.isAtMost(nav.getBoundingClientRect().bottom, footerTop + 1);
          assert.isAbove(nav.scrollHeight, nav.clientHeight);
          assert.closeTo(
            shell.getBoundingClientRect().height,
            window.innerHeight,
            1
          );
        }
      } finally {
        footer.remove();
        content.style.cssText = originalContentStyle;
        list.style.cssText = originalListStyle;
      }
    });

    test('desktop sidebar does not overlap a footer on long pages', async () => {
      const sidebar = queryAndAssert<HTMLElement>(element, 'nav.navStyles');
      const column = queryAndAssert<HTMLElement>(element, '.adminSidebar');
      const content = queryAndAssert<HTMLElement>(element, '.adminContent');
      const originalScroll = window.scrollY;
      const originalMinHeight = content.style.minHeight;
      const list = queryAndAssert<HTMLElement>(element, 'nav.navStyles ul');
      const originalListMinHeight = list.style.minHeight;
      const footer = document.createElement('footer');
      const pluginContent = document.createElement('div');
      footer.appendChild(pluginContent);
      content.style.minHeight = '200vh';
      list.style.minHeight = '200vh';
      element.parentElement!.after(footer);
      try {
        for (const height of [40, 130, 250]) {
          pluginContent.style.height = `${height}px`;
          window.scrollTo({top: 0, behavior: 'instant'});
          assert.isAbove(
            footer.getBoundingClientRect().top,
            window.innerHeight
          );
          footer.scrollIntoView({block: 'end', behavior: 'instant'});
          const footerTop = footer.getBoundingClientRect().top;
          const inset = parseFloat(getComputedStyle(sidebar).insetBlockStart);
          await waitUntil(
            () => sidebar.getBoundingClientRect().bottom <= footerTop + 1
          );
          assert.isBelow(footerTop, window.innerHeight);
          if (
            CSS.supports('animation-timeline', '--admin-sidebar-end') &&
            CSS.supports('view-timeline-name', '--admin-sidebar-end') &&
            CSS.supports('view-timeline-inset', '0px') &&
            CSS.supports('animation-range', 'exit')
          ) {
            await waitUntil(
              () => Math.abs(sidebar.getBoundingClientRect().top - inset) <= 1
            );
            assert.closeTo(
              sidebar.getBoundingClientRect().bottom,
              footerTop,
              1
            );
            assert.isAbove(sidebar.scrollHeight, sidebar.clientHeight);
          }
          assert.closeTo(column.getBoundingClientRect().bottom, footerTop, 1);
          assert.isAtMost(
            sidebar.getBoundingClientRect().bottom,
            footerTop + 1
          );
        }
      } finally {
        footer.remove();
        content.style.minHeight = originalMinHeight;
        list.style.minHeight = originalListMinHeight;
        window.scrollTo({top: originalScroll, behavior: 'instant'});
      }
    });

    test('sticky sidebar fallback does not overlap a growing footer', async () => {
      const sidebar = queryAndAssert<HTMLElement>(element, 'nav.navStyles');
      const column = queryAndAssert<HTMLElement>(element, '.adminSidebar');
      const content = queryAndAssert<HTMLElement>(element, '.adminContent');
      const originalScroll = window.scrollY;
      const originalAnimation = sidebar.style.animation;
      sidebar.style.animation = 'none';
      const originalMinHeight = content.style.minHeight;
      const list = queryAndAssert<HTMLElement>(element, 'nav.navStyles ul');
      const originalListMinHeight = list.style.minHeight;
      const footer = document.createElement('footer');
      const pluginContent = document.createElement('div');
      footer.appendChild(pluginContent);
      content.style.minHeight = '200vh';
      list.style.minHeight = '200vh';
      element.parentElement!.after(footer);
      try {
        for (const height of [40, 130, 250]) {
          pluginContent.style.height = `${height}px`;
          window.scrollTo({top: 0, behavior: 'instant'});
          assert.isAbove(
            footer.getBoundingClientRect().top,
            window.innerHeight
          );
          footer.scrollIntoView({block: 'end', behavior: 'instant'});
          const footerTop = footer.getBoundingClientRect().top;
          await waitUntil(
            () => sidebar.getBoundingClientRect().bottom <= footerTop + 1
          );
          assert.isBelow(footerTop, window.innerHeight);
          assert.isAbove(sidebar.scrollHeight, sidebar.clientHeight);
          assert.closeTo(column.getBoundingClientRect().bottom, footerTop, 1);
          assert.isAtMost(
            sidebar.getBoundingClientRect().bottom,
            footerTop + 1
          );
        }
      } finally {
        sidebar.style.animation = originalAnimation;
        footer.remove();
        content.style.minHeight = originalMinHeight;
        list.style.minHeight = originalListMinHeight;
        window.scrollTo({top: originalScroll, behavior: 'instant'});
      }
    });

    test('desktop sidebar and mobile navigation use the same selected page', async () => {
      const sidebar = queryAndAssert(element, '.adminSidebar');
      const bar = queryAndAssert(element, '.mobileTabBar');
      assert.notEqual(getComputedStyle(sidebar).display, 'none');
      assert.equal(getComputedStyle(bar).display, 'none');
      await setViewport({width: 360, height: 740});
      await waitUntil(() => getComputedStyle(bar).display !== 'none');
      assert.equal(getComputedStyle(sidebar).display, 'none');
      assert.equal(
        queryAndAssert(
          element,
          'md-primary-tab.currentTab'
        ).textContent?.trim(),
        'General'
      );
      assert.equal(
        queryAndAssert(element, '#adminDetailPanel').getAttribute('aria-label'),
        'General'
      );
    });

    test('breadcrumb menu lists administration links and closes', async () => {
      const navigation = sinon.stub(testResolver(navigationToken), 'setUrl');
      await setViewport({width: 360, height: 740});
      const trigger = queryAndAssert<GrButton>(element, '#adminMenuTrigger');
      const menu = queryAndAssert<MdMenu>(element, '#adminMenu');
      await trigger.updateComplete;
      assert.equal(menu.positioning, 'absolute');
      assert.isFalse(menu.open);
      trigger.click();
      await settle();
      await menu.updateComplete;
      assert.isTrue(menu.open);
      assert.equal(trigger.getAttribute('aria-expanded'), 'true');
      assert.deepEqual(
        Array.from(menu.querySelectorAll('md-menu-item'), item =>
          item.getAttribute('href')
        ),
        [
          '/admin/repos',
          '/admin/groups',
          '/admin/plugins',
          '/admin/server-info',
        ]
      );
      assert.equal(
        menu.querySelector('[selected]')?.getAttribute('href'),
        '/admin/repos'
      );
      menu.dispatchEvent(new Event('closing'));
      await settle();
      assert.isFalse(menu.open);
      assert.equal(trigger.getAttribute('aria-expanded'), 'false');
      assert.isFalse(navigation.called);
    });

    test('keeps the same tabs mounted across repository detail pages', async () => {
      await setViewport({width: 360, height: 740});
      await settle();
      const bar = queryAndAssert(element, '#adminTabBar');
      const viewport = queryAndAssert(element, '#adminTabViewport');
      const tabs = queryAndAssert<MdTabs>(element, 'md-tabs.mobileTabs');
      const originalTabs = [...tabs.tabs];
      assert.equal(bar.parentElement?.id, 'adminTabHome');

      for (const [detail, label] of [
        [RepoDetailView.ACCESS, 'Access'],
        [RepoDetailView.COMMANDS, 'Commands'],
        [RepoDetailView.BRANCHES, 'Branches'],
        [RepoDetailView.TAGS, 'Tags'],
        [RepoDetailView.DASHBOARDS, 'Dashboards'],
        [RepoDetailView.SUBMIT_REQUIREMENTS, 'Submit Requirements'],
        [RepoDetailView.LABELS, 'Labels'],
        [RepoDetailView.GENERAL, 'General'],
      ] as const) {
        element.repoViewState = {view: GerritView.REPO, repo, detail};
        assert.isFalse(element.needsReload());
        await settle();
        assert.strictEqual(queryAndAssert(element, '#adminTabBar'), bar);
        assert.strictEqual(
          queryAndAssert(element, '#adminTabViewport'),
          viewport
        );
        assert.strictEqual(queryAndAssert(element, 'md-tabs.mobileTabs'), tabs);
        assert.lengthOf(queryAll(element, '#adminTabBar'), 1);
        assert.equal(bar.parentElement?.id, 'adminTabHome');
        assert.isTrue(bar.isConnected);
        assert.lengthOf(tabs.tabs, originalTabs.length);
        tabs.tabs.forEach((tab, index) =>
          assert.strictEqual(tab, originalTabs[index])
        );
        assert.equal(tabs.activeTab?.textContent?.trim(), label);
        assert.equal(
          queryAndAssert(
            element,
            'md-primary-tab.currentTab'
          ).textContent?.trim(),
          label
        );
        if (
          detail === RepoDetailView.COMMANDS ||
          detail === RepoDetailView.GENERAL
        ) {
          const heading = queryAndAssert(element, '.mobileRepoHeading');
          const tabBar = queryAndAssert(element, '.mobileTabBar');
          assert.isAtLeast(
            tabBar.getBoundingClientRect().top,
            heading.getBoundingClientRect().bottom - 1
          );
          assert.isFalse(bar.parentElement!.hasAttribute('data-positioned'));
        }
        if (detail === RepoDetailView.ACCESS) {
          const access = queryAndAssert<GrRepoAccess>(
            element,
            'gr-repo-access'
          );
          assert.isTrue(access.sidebarReferenceIndex);
          const placeholder = queryAndAssert(element, '.repoTabPlaceholder');
          const tabBar = queryAndAssert(element, '.mobileTabBar');
          await waitUntil(
            () =>
              placeholder.getBoundingClientRect().height > 0 &&
              Math.abs(
                placeholder.getBoundingClientRect().top -
                  tabBar.getBoundingClientRect().top
              ) <= 1
          );
          assert.closeTo(
            tabBar.getBoundingClientRect().height,
            placeholder.getBoundingClientRect().height,
            1
          );
          assert.equal(
            queryAndAssert(element, '[slot="admin-heading"] h1').textContent,
            'Repository Access'
          );
          assert.isTrue(
            queryAndAssert(element, '#adminDetailPanel').hasAttribute(
              'data-repo-list-heading'
            )
          );
        }
      }
      assert.isNotOk(query(element, 'gr-repo-access'));
    });

    test('keeps tabs positioned while a new header slot is unavailable', async () => {
      await setViewport({width: 360, height: 740});
      await settle();
      const home = queryAndAssert<HTMLElement>(element, '#adminTabHome');
      const bar = queryAndAssert<HTMLElement>(element, '.mobileTabBar');
      const tabs = queryAndAssert<MdTabs>(element, 'md-tabs.mobileTabs');
      const style = document.createElement('style');
      style.textContent = '.repoTabPlaceholder { display: none !important; }';
      element.shadowRoot!.appendChild(style);
      try {
        for (const detail of [RepoDetailView.ACCESS, RepoDetailView.BRANCHES]) {
          element.repoViewState = {view: GerritView.REPO, repo, detail};
          await settle();
          const placeholder = queryAndAssert(element, '.repoTabPlaceholder');
          assert.equal(placeholder.getBoundingClientRect().width, 0);
          assert.isTrue(home.hasAttribute('data-positioned'));
          assert.equal(getComputedStyle(home).position, 'absolute');
          const breadcrumb = queryAndAssert(element, '.mainHeader');
          assert.isAbove(
            bar.getBoundingClientRect().top,
            breadcrumb.getBoundingClientRect().bottom
          );
          assert.strictEqual(
            queryAndAssert(element, 'md-tabs.mobileTabs'),
            tabs
          );
        }
      } finally {
        style.remove();
      }
      const placeholder = queryAndAssert(element, '.repoTabPlaceholder');
      await waitUntil(
        () =>
          placeholder.getBoundingClientRect().width > 0 &&
          Math.abs(
            placeholder.getBoundingClientRect().top -
              bar.getBoundingClientRect().top
          ) <= 1
      );
    });

    test('keeps the mobile tabs aligned when the page heading resizes', async () => {
      await setViewport({width: 360, height: 740});
      element.repoViewState = {
        view: GerritView.REPO,
        repo,
        detail: RepoDetailView.ACCESS,
      };
      await settle();
      const access = queryAndAssert<GrRepoAccess>(element, 'gr-repo-access');
      await access.updateComplete;
      // The slotted heading uses display: contents. Resize the actual header.
      const heading = queryAndAssert<HTMLElement>(access, '.accessHeader');
      const placeholder = queryAndAssert<HTMLElement>(
        element,
        '.repoTabPlaceholder'
      );
      const bar = queryAndAssert<HTMLElement>(element, '.mobileTabBar');
      const tabs = queryAndAssert<MdTabs>(element, 'md-tabs.mobileTabs');
      const aligned = () =>
        placeholder.getBoundingClientRect().height > 0 &&
        Math.abs(
          placeholder.getBoundingClientRect().top -
            bar.getBoundingClientRect().top
        ) <= 1;
      await waitUntil(aligned);
      const originalTop = placeholder.getBoundingClientRect().top;
      const originalMinHeight = heading.style.minHeight;
      const originalHeight = heading.getBoundingClientRect().height;
      try {
        heading.style.minHeight = `${originalHeight + 80}px`;
        assert.isAbove(placeholder.getBoundingClientRect().top, originalTop);
        await waitUntil(aligned);
        heading.style.minHeight = originalMinHeight;
        await waitUntil(
          () =>
            Math.abs(placeholder.getBoundingClientRect().top - originalTop) <=
              1 && aligned()
        );
        assert.strictEqual(queryAndAssert(element, 'md-tabs.mobileTabs'), tabs);
      } finally {
        heading.style.minHeight = originalMinHeight;
      }
    });

    test('reserves reference index space only on desktop', async () => {
      element.repoViewState = {
        view: GerritView.REPO,
        repo,
        detail: RepoDetailView.ACCESS,
      };
      await settle();
      const access = queryAndAssert<GrRepoAccess>(element, 'gr-repo-access');
      const content = queryAndAssert<HTMLElement>(element, '.adminContent');
      assert.equal(getComputedStyle(content).paddingInlineStart, '0px');
      access.setAttribute('reference-index-open', '');
      assert.isAbove(
        parseFloat(getComputedStyle(content).paddingInlineStart),
        0
      );
      await setViewport({width: 360, height: 740});
      assert.equal(getComputedStyle(content).paddingInlineStart, '0px');
      await setViewport({width: 1280, height: 800});
      access.removeAttribute('reference-index-open');
      assert.equal(getComputedStyle(content).paddingInlineStart, '0px');
    });

    test('ignores invalid and current subsection selections', () => {
      const navigation = sinon.stub(testResolver(navigationToken), 'setUrl');
      element.handleSubsectionChange('missing');
      element.handleSubsectionChange('repo');
      element.handleSubsectionChange('repogeneral');
      assert.isFalse(navigation.called);
      element.handleSubsectionChange('repobranches');
      assert.isTrue(
        navigation.calledOnceWithExactly('/admin/repos/my-repo,branches')
      );
    });

    test('repository browsing is available when not logged in', async () => {
      const nextRepo = 'public-repo' as RepoName;
      const url = 'https://example.com/gitiles/public-repo';
      repoInfoStub.resolves({
        id: 'public-repo' as UrlEncodedRepoName,
        web_links: [{name: 'gitiles', url}],
      });
      element.repoViewState = {view: GerritView.REPO, repo: nextRepo};
      element.needsReload();
      await element.reload();
      await settle();
      const browse = queryAndAssert<GrButton>(
        element,
        '.repoActions gr-button[title="Browse repository"]'
      );
      await waitUntil(() => !browse.disabled);
      const open = sinon.stub(window, 'open');
      await browse.updateComplete;
      browse.click();
      assert.isTrue(
        open.calledOnceWithExactly(url, '_blank', 'noopener,noreferrer')
      );
    });

    test('repository actions navigate to changes and disable unavailable browsing', async () => {
      const navigation = sinon.stub(testResolver(navigationToken), 'setUrl');
      const browse = queryAndAssert<GrButton>(
        element,
        '.repoActions gr-button[title="Browse repository"]'
      );
      const viewChanges = queryAndAssert<GrButton>(
        element,
        '.repoActions gr-button[primary]'
      );
      assert.isTrue(browse.disabled);
      await viewChanges.updateComplete;
      viewChanges.click();
      assert.isTrue(navigation.calledOnceWithExactly(createSearchUrl({repo})));
    });
  });
});
