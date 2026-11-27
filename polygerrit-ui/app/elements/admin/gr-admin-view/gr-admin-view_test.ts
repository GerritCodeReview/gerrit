/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import * as sinon from 'sinon';
import '../../../test/common-test-setup';
import './gr-admin-view';
import {AdminSubsectionLink, GrAdminView} from './gr-admin-view';
import {GerritView} from '../../../services/router/router-model';
import {
  query,
  queryAll,
  queryAndAssert,
  stubElement,
  stubRestApi,
} from '../../../test/test-utils';
import {GrRepoList} from '../gr-repo-list/gr-repo-list';
import {GroupId, GroupName, RepoName, Timestamp} from '../../../types/common';
import {MdTabs} from '@material/web/tabs/tabs';
import {MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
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

  setup(async () => {
    stubRestApi('getProjectConfig').returns(Promise.resolve(undefined));
    stubElement('gr-repo-access', '_repoChanged').callsFake(() =>
      Promise.resolve()
    );
    pluginLoader = testResolver(pluginLoaderToken);
    sinon.stub(pluginLoader, 'awaitPluginsLoaded').resolves();
    element = await fixture(html`<gr-admin-view></gr-admin-view>`);
    await waitUntil(() => element.filteredLinks !== undefined);
    await element.updateComplete;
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
        view: AdminChildView.REPOS,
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

  test('filteredLinks non admin unauthenticated', async () => {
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
    element.repoViewState = {
      view: GerritView.REPO,
      repo: element.repoName!,
    };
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
      queryAndAssert(element, '.breadcrumbName').textContent.trim(),
      'Test Repo'
    );
    assert.equal(element.subsectionLinks!.length, 9);
    const tabs = queryAndAssert<MdTabs>(element, 'md-tabs.mobileTabs');
    await tabs.updateComplete;
    assert.lengthOf(tabs.querySelectorAll('md-primary-tab'), 8);
    assert.equal(tabs.activeTabIndex, 0);
    assert.equal(
      tabs.querySelector('.currentTab')!.textContent!.trim(),
      'General'
    );
    assert.isOk(query(element, 'gr-repo[admin-heading]'));
    assert.isNotOk(query(element, 'gr-page-nav .sectionTitle.selected'));
  });

  test('Group shows up in nav', async () => {
    sinon.stub(element, 'computeGroupName').resolves();
    element.view = GerritView.GROUP;
    element.groupId = 'a15262' as GroupId;
    element.groupViewState = {
      view: GerritView.GROUP,
      groupId: element.groupId,
    };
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
    assert.equal(
      queryAndAssert(element, '.breadcrumbName').textContent.trim(),
      'my-group'
    );
    const tabs = queryAndAssert<MdTabs>(element, 'md-tabs.mobileTabs');
    await tabs.updateComplete;
    assert.lengthOf(tabs.querySelectorAll('md-primary-tab'), 3);
    assert.equal(
      tabs.querySelector('.currentTab')!.textContent!.trim(),
      'General'
    );
    assert.deepEqual(
      element.subsectionLinks!.map(link => link.detailType),
      [undefined, GroupDetailView.MEMBERS, GroupDetailView.LOG]
    );
    assert.equal(tabs.activeTabIndex, 0);
    assert.isNotOk(query(element, 'gr-page-nav .sectionTitle.selected'));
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
    sinon.stub(element, 'computeGroupName');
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
    element.groupId = 'old-group' as GroupId;
    element.groupName = 'old name' as GroupName;
    element.groupIsInternal = true;
    element.groupViewState = {groupId: '1' as GroupId, view: GerritView.GROUP};
    assert.isTrue(element.needsReload());
    assert.isUndefined(element.groupName);
    assert.isUndefined(element.groupIsInternal);
    await element.updateComplete;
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

    sinon.stub(element, 'computeGroupName');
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
    sinon.stub(element, 'computeGroupName');
    element.view = GerritView.GROUP;
    element.groupViewState = {groupId: '1' as GroupId, view: GerritView.GROUP};
    assert.isTrue(element.needsReload());
    element.groupName = 'oldName' as GroupName;
    await element.reload();
    await element.updateComplete;

    const reloadSpy = sinon.spy(element, 'reload');
    queryAndAssert<GrGroup>(element, 'gr-group').dispatchEvent(
      new CustomEvent('name-changed', {
        detail: {name: newName},
        composed: true,
        bubbles: true,
      })
    );
    assert.equal(element.groupName, newName);
    assert.isTrue(reloadSpy.calledOnce);
    await reloadSpy.firstCall.returnValue;
    await element.updateComplete;
  });

  test('breadcrumb and tabs require a subsection', async () => {
    element.view = GerritView.REPO;
    element.repoName = 'my-repo' as RepoName;
    element.repoViewState = {
      view: GerritView.REPO,
      repo: element.repoName!,
    };
    element.subsectionLinks = undefined;
    await element.updateComplete;
    assert.isNotOk(query(element, '.mainHeader'));
    assert.isNotOk(query(element, 'md-tabs.mobileTabs'));

    await element.reload();
    await element.updateComplete;
    assert.isOk(query(element, '.mainHeader'));
    assert.isOk(query(element, 'md-tabs.mobileTabs'));

    element.subsectionLinks = undefined;
    await element.updateComplete;
    assert.isNotOk(query(element, '.mainHeader'));
    assert.isNotOk(query(element, 'md-tabs.mobileTabs'));
  });

  test('tabs only trigger navigation on explicit selection', async () => {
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
        view: AdminChildView.REPOS,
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
        view: AdminChildView.GROUPS,
      },
      {
        name: 'Plugins',
        capability: 'viewPlugins',
        section: 'Plugins',
        url: '/admin/plugins',
        view: AdminChildView.PLUGINS,
      },
      {
        name: 'Server Info',
        section: 'Server Info',
        url: '/admin/server-info',
        view: AdminChildView.SERVER_INFO,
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
    await element.updateComplete;
    assert.deepEqual(element.filteredLinks, expectedFilteredLinks);
    assert.deepEqual(element.subsectionLinks, expectedSubsectionLinks);

    const tabs = queryAndAssert<MdTabs>(
      element,
      'gr-repo-access [slot="admin-tabs"] md-tabs'
    );
    await tabs.updateComplete;
    assert.equal(tabs.activeTabIndex, 1);
    assert.equal(
      tabs.querySelector('.currentTab')!.textContent!.trim(),
      'Access'
    );
    assert.isFalse(setUrlStub.called);

    // Selecting the current tab does not navigate.
    tabs.dispatchEvent(new Event('change'));
    assert.isFalse(setUrlStub.called);

    // Home has no URL and unknown values must be ignored.
    element.handleSubsectionChange('repo');
    element.handleSubsectionChange('unknown');
    assert.isFalse(setUrlStub.called);

    // The Material tabs report a user selection through a change event.
    tabs.activeTabIndex = 0;
    tabs.dispatchEvent(new Event('change'));
    assert.isTrue(
      setUrlStub.calledOnceWithExactly('/admin/repos/my-repo,general')
    );

    // A route update changes the active tab without navigating again.
    element.repoViewState = {
      view: GerritView.REPO,
      repo: element.repoName!,
      detail: RepoDetailView.GENERAL,
    };
    await element.updateComplete;
    const generalTabs = queryAndAssert<MdTabs>(element, 'md-tabs.mobileTabs');
    await generalTabs.updateComplete;
    assert.notStrictEqual(generalTabs, tabs);
    assert.equal(generalTabs.activeTabIndex, 0);
    assert.lengthOf(queryAll(element, 'md-tabs.mobileTabs'), 1);
    assert.isTrue(setUrlStub.calledOnce);
    assert.isOk(query(element, 'gr-repo[admin-heading]'));
    assert.isNotOk(query(element, 'gr-repo-access'));
  });

  test('breadcrumb menu uses the available administration links', async () => {
    element.view = GerritView.REPO;
    element.repoName = 'my-repo' as RepoName;
    element.repoViewState = {
      view: GerritView.REPO,
      repo: element.repoName!,
    };
    stubRestApi('getAccount').resolves({
      name: 'test-user',
      registered_on: '2015-03-12 18:32:08.000000000' as Timestamp,
    });
    stubRestApi('getAccountCapabilities').resolves(createAdminCapabilities());
    sinon.stub(pluginLoader.jsApiService, 'getAdminMenuLinks').returns([
      {
        capability: null,
        text: 'External plugin',
        url: 'https://example.com/plugin',
      },
    ]);

    await element.reload();
    await element.updateComplete;
    const trigger = queryAndAssert(element, '#adminMenuTrigger');
    const menu = queryAndAssert(element, '#adminMenu');

    assert.equal(trigger.querySelector('span')!.textContent, 'Repositories');
    assert.equal(trigger.getAttribute('aria-expanded'), 'false');
    assert.equal(
      menu.querySelector('[selected] [slot="headline"]')!.textContent,
      'Repositories'
    );
    assert.deepEqual(
      Array.from(menu.querySelectorAll('md-menu-item'), item =>
        item.getAttribute('href')
      ),
      element.filteredLinks!.map(link => link.url).filter(Boolean)
    );
    const external = menu.querySelector(
      'md-menu-item[href="https://example.com/plugin"]'
    )!;
    assert.equal(external.getAttribute('target'), '_blank');
    assert.isOk(external.querySelector('gr-icon.externalLink[slot="end"]'));
  });

  test('access reference index filters and navigates to references', async () => {
    const repo = 'my-repo' as RepoName;
    element.view = GerritView.REPO;
    element.repoName = repo;
    element.repoViewState = {
      view: GerritView.REPO,
      repo,
      detail: RepoDetailView.ACCESS,
    };
    await element.reload();
    await element.updateComplete;

    const access = queryAndAssert<GrRepoAccess>(element, 'gr-repo-access');
    const jumpStub = sinon.stub(access, 'jumpFromReferenceIndex').resolves();
    const focusStub = sinon.stub(access, 'focusReferenceIndexToggle');
    const entries = [
      {id: 'GLOBAL_CAPABILITIES', permissions: 1},
      {id: 'refs/heads/main', permissions: 2},
      {id: 'refs/tags/*', permissions: 3},
    ];
    const publishIndex = (indexRepo: RepoName) => {
      access.dispatchEvent(
        new CustomEvent('access-reference-index-changed', {
          detail: {repo: indexRepo, entries, loading: false},
        })
      );
    };

    const pane = queryAndAssert(element, '.referenceIndexPane');
    assert.isTrue(pane.hidden);
    assert.isTrue(access.sidebarReferenceIndex);

    // Events from a previous repository must not populate the current index.
    publishIndex('old-repo' as RepoName);
    await element.updateComplete;
    assert.lengthOf(queryAll(element, '.referenceIndexButton'), 0);

    publishIndex(repo);
    access.dispatchEvent(new CustomEvent('access-reference-index-toggle'));
    await element.updateComplete;
    assert.isFalse(pane.hidden);
    assert.isTrue(access.referenceIndexOpen);
    assert.isTrue(
      queryAndAssert(element, '#adminDetailPanel').hasAttribute(
        'data-reference-index-open'
      )
    );
    assert.lengthOf(queryAll(element, '.referenceIndexButton'), 3);

    const filter = queryAndAssert<MdOutlinedTextField>(
      element,
      '#referenceIndexFilter'
    );
    filter.value = 'HEADS MAIN';
    filter.dispatchEvent(new Event('input'));
    await element.updateComplete;
    assert.lengthOf(queryAll(element, '.referenceIndexButton'), 1);
    assert.equal(
      queryAndAssert(element, '.referenceIndexTotal').textContent.trim(),
      '1 / 3'
    );
    queryAndAssert(element, '.referenceIndexButton').click();
    assert.isTrue(jumpStub.calledOnce);
    assert.strictEqual(jumpStub.firstCall.args[0], entries[1]);

    queryAndAssert(element, '[aria-label="Clear reference filter"]').click();
    await element.updateComplete;
    assert.lengthOf(queryAll(element, '.referenceIndexButton'), 3);

    pane.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape'}));
    await element.updateComplete;
    assert.isTrue(pane.hidden);
    assert.isFalse(access.referenceIndexOpen);
    assert.isTrue(focusStub.calledOnce);
  });

  test('access reference index resets on repository change', async () => {
    element.view = GerritView.REPO;
    element.repoName = 'first-repo' as RepoName;
    element.repoViewState = {
      view: GerritView.REPO,
      repo: element.repoName!,
      detail: RepoDetailView.ACCESS,
    };
    await element.reload();
    await element.updateComplete;

    const access = queryAndAssert<GrRepoAccess>(element, 'gr-repo-access');
    access.dispatchEvent(
      new CustomEvent('access-reference-index-changed', {
        detail: {
          repo: element.repoName!,
          entries: [{id: 'refs/heads/main', permissions: 1}],
          loading: false,
        },
      })
    );
    access.dispatchEvent(new CustomEvent('access-reference-index-toggle'));
    await element.updateComplete;
    const filter = queryAndAssert<MdOutlinedTextField>(
      element,
      '#referenceIndexFilter'
    );
    filter.value = 'main';
    filter.dispatchEvent(new Event('input'));
    await element.updateComplete;
    assert.lengthOf(queryAll(element, '.referenceIndexButton'), 1);

    element.repoViewState = {
      view: GerritView.REPO,
      repo: 'second-repo' as RepoName,
      detail: RepoDetailView.ACCESS,
    };
    assert.isTrue(element.needsReload());
    await element.reload();
    await element.updateComplete;
    assert.isTrue(queryAndAssert(element, '.referenceIndexPane').hidden);
    assert.equal(
      queryAndAssert<MdOutlinedTextField>(element, '#referenceIndexFilter')
        .value,
      ''
    );
    assert.lengthOf(queryAll(element, '.referenceIndexButton'), 0);
  });

  test('selectedIsCurrentPage', () => {
    element.repoName = 'my-repo' as RepoName;
    element.view = GerritView.REPO;
    element.repoViewState = {
      view: GerritView.REPO,
      repo: element.repoName!,
    };
    const selected: AdminSubsectionLink = {
      view: GerritView.REPO,
      parent: element.repoName,
      value: 'repogeneral',
      text: 'General',
      detailType: RepoDetailView.GENERAL,
    };
    assert.isTrue(element.selectedIsCurrentPage(selected));
    assert.isFalse(
      element.selectedIsCurrentPage({
        ...selected,
        parent: 'my-second-repo' as RepoName,
      })
    );
    assert.isFalse(
      element.selectedIsCurrentPage({
        ...selected,
        detailType: undefined,
      })
    );
    assert.isFalse(
      element.selectedIsCurrentPage({
        ...selected,
        detailType: RepoDetailView.ACCESS,
      })
    );
    element.repoViewState = {
      view: GerritView.REPO,
      repo: element.repoName!,
      detail: RepoDetailView.ACCESS,
    };
    assert.isTrue(
      element.selectedIsCurrentPage({
        ...selected,
        detailType: RepoDetailView.ACCESS,
      })
    );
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
      await element.updateComplete;
      const links = queryAll<HTMLAnchorElement>(
        element,
        'gr-page-nav .sectionTitle a'
      );
      assert.deepEqual(
        Array.from(links, link => link.textContent!.trim()),
        ['Repositories', 'Groups', 'Plugins', 'Server Info']
      );
      assert.deepEqual(
        Array.from(links, link => link.getAttribute('href')),
        ['/admin/repos', '/admin/groups', '/admin/plugins', '/admin/server-info']
      );
      assert.equal(links[0].getAttribute('aria-current'), 'page');
      assert.lengthOf(queryAll(element, 'gr-page-nav .selected'), 1);
      assert.equal(
        queryAndAssert(element, '.adminTabs .active').textContent.trim(),
        'Repositories'
      );
      assert.equal(
        queryAndAssert(element, '.adminTabs .active').getAttribute(
          'aria-current'
        ),
        'page'
      );
      assert.isOk(query(element, '.main.table[data-admin-list] gr-repo-list'));
      assert.isNotOk(query(element, '.mainHeader'));
    });

    suite('repos', () => {
      test('repo list', async () => {
        element.view = GerritView.ADMIN;
        element.adminViewState = {
          view: GerritView.ADMIN,
          adminView: AdminChildView.REPOS,
          openCreateModal: false,
        };
        await element.updateComplete;
        const selected = queryAndAssert(element, 'gr-page-nav .selected');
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
        const selected = queryAndAssert(element, 'gr-page-nav .selected');
        assert.isOk(selected);
        assert.equal(selected.textContent.trim(), 'General');
        assert.isNotOk(query(element, 'gr-page-nav .sectionTitle.selected'));
        assert.equal(
          queryAndAssert(element, '.subsectionTitle').textContent.trim(),
          'foo'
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
        const selected = queryAndAssert(element, 'gr-page-nav .selected');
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
        const selected = queryAndAssert(element, 'gr-page-nav .selected');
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
        const selected = queryAndAssert(element, 'gr-page-nav .selected');
        assert.isOk(selected);
        assert.equal(selected.textContent.trim(), 'Groups');
      });

      test('internal group', async () => {
        element.view = GerritView.GROUP;
        element.groupViewState = {
          view: GerritView.GROUP,
          groupId: '1234' as GroupId,
        };
        assert.isTrue(element.needsReload());
        await element.updateComplete;
        await waitUntil(
          () => element.subsectionLinks?.[0]?.parent === element.groupId
        );
        await element.updateComplete;
        const subsectionItems = queryAll<HTMLLIElement>(
          element,
          '.subsectionItem'
        );
        assert.equal(subsectionItems.length, 2);
        assert.isTrue(element.groupIsInternal);
        const selected = queryAndAssert(element, 'gr-page-nav .selected');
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
        assert.isTrue(element.needsReload());
        await element.updateComplete;
        await waitUntil(
          () => element.subsectionLinks?.[0]?.parent === element.groupId
        );
        await element.updateComplete;
        const subsectionItems = queryAll<HTMLLIElement>(
          element,
          '.subsectionItem'
        );
        assert.equal(subsectionItems.length, 0);
        assert.isFalse(element.groupIsInternal);
        const selected = queryAndAssert(element, 'gr-page-nav .selected');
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
        assert.isTrue(element.needsReload());
        await element.updateComplete;
        await waitUntil(
          () => element.subsectionLinks?.[0]?.parent === element.groupId
        );
        await element.updateComplete;
        const selected = queryAndAssert(element, 'gr-page-nav .selected');
        assert.isOk(selected);
        assert.equal(selected.textContent.trim(), 'Members');
      });
    });
  });
});