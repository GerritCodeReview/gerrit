/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {MdTextButton} from '@material/web/button/text-button';
import * as sinon from 'sinon';
import '../../../test/common-test-setup';
import './gr-admin-view';
import {AdminSubsectionLink, GrAdminView} from './gr-admin-view';
import {
  query,
  queryAll,
  queryAndAssert,
  stubElement,
  stubFlags as stubExperimentFlags,
  stubRestApi,
} from '../../../test/test-utils';
import {GerritView} from '../../../services/router/router-model';
import {GrRepoList} from '../gr-repo-list/gr-repo-list';
import {
  GitRef,
  GroupId,
  GroupName,
  RepoName,
  Timestamp,
  UrlEncodedRepoName,
} from '../../../types/common';
import {GrButton} from '../../shared/gr-button/gr-button';
import {MdTabs} from '@material/web/tabs/tabs';
import {setViewport} from '@web/test-runner-commands';
import {createSearchUrl} from '../../../models/views/search';
import {GrRepoAccess} from '../gr-repo-access/gr-repo-access';
import {GrRepoDetailList} from '../gr-repo-detail-list/gr-repo-detail-list';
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
import {KnownExperimentId} from '../../../services/flags/flags';
import {GrDropdownList} from '../../shared/gr-dropdown-list/gr-dropdown-list';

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
  let repoStub: sinon.SinonStub;

  const desktopViewport = {width: 1280, height: 800};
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

  suite('modern layout', () => {
    setup(async () => {
      stubExperimentFlags('isEnabled')
        .withArgs(KnownExperimentId.ADMIN_MODERN_LAYOUT)
        .returns(true);
      previousViewport = {width: window.innerWidth, height: window.innerHeight};
      await setViewport(desktopViewport);
      stubRestApi('getProjectConfig').resolves(undefined);
      repoStub = stubRestApi('getRepo').resolves(undefined);
      pluginLoader = testResolver(pluginLoaderToken);
      sinon.stub(pluginLoader, 'awaitPluginsLoaded').resolves();
      element = await fixture(html`<gr-admin-view></gr-admin-view>`);
      await waitUntil(
        () => element.filteredLinks !== undefined,
        'Administration links did not load'
      );
      await settle();
    });

    teardown(async () => {
      await setViewport(previousViewport);
    });

    test('uses the existing application background on the host', () => {
      element.style.setProperty('--background-color-primary', '#ffffff');
      element.style.setProperty('--background-color-secondary', '#123456');
      assert.equal(
        getComputedStyle(element).backgroundColor,
        'rgb(18, 52, 86)'
      );
      element.style.setProperty('--background-color-secondary', '#202124');
      assert.equal(
        getComputedStyle(element).backgroundColor,
        'rgb(32, 33, 36)'
      );
    });

    test('link URLs', () => {
      assert.equal(element.computeLinkURL({name: '', url: '/test'}), '/test');
      assert.equal(element.computeLinkURL({name: '', url: ''}), '');
      assert.equal(element.computeLinkURL(undefined), '');
      assert.equal(
        element.computeLinkURL({name: 'Unsafe', url: 'javascript:void(0)'}),
        ''
      );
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
          url: '  http://external/link/url  ',
        },
        {capability: null, text: 'Unsafe', url: 'javascript:void(0)'},
        {capability: null, text: 'Blank', url: '   '},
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
      element.repoViewState = {
        repo: 'Repo 1' as RepoName,
        view: GerritView.REPO,
      };
      assert.isTrue(element.needsReload());
      await element.reload();
      await element.updateComplete;

      element.repoViewState = {
        repo: 'Repo 2' as RepoName,
        view: GerritView.REPO,
      };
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
      element.groupViewState = {
        groupId: '1' as GroupId,
        view: GerritView.GROUP,
      };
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
      element.groupViewState = {
        groupId: '1' as GroupId,
        view: GerritView.GROUP,
      };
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
        queryAndAssert(element, '.breadcrumbLink').textContent?.trim(),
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
        queryAndAssert(
          element,
          'md-primary-tab.currentTab'
        ).textContent?.trim(),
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
      await waitUntil(
        () => setUrlStub.called,
        'Selecting General did not navigate'
      );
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
        await waitUntil(
          () => repoList.hasAttribute('desktop-layout'),
          'Repository list did not enter desktop layout'
        );
        const sidebar = queryAndAssert(element, '.navStyles');
        assert.lengthOf(sidebar.querySelectorAll('.navIcon'), 4);
        assert.equal(
          sidebar.querySelector('[aria-current="page"]')?.textContent?.trim(),
          'Repositories'
        );
        const nav = queryAndAssert(element, '.bottomNavigation');
        assert.lengthOf(nav.querySelectorAll('a'), 4);
        assert.exists(nav.querySelector('md-text-button.moreTrigger'));
        assert.equal(getComputedStyle(nav).display, 'none');
        assert.isNull(element.shadowRoot!.querySelector('.adminTabs'));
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
          assert.equal((selected.textContent ?? '').trim(), 'Repositories');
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
          assert.equal((selected.textContent ?? '').trim(), 'General');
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
          assert.equal((selected.textContent ?? '').trim(), 'Access');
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
          assert.equal((selected.textContent ?? '').trim(), 'Dashboards');
        });
      });

      suite('groups', () => {
        let getGroupConfigStub: sinon.SinonStub;

        setup(async () => {
          stubElement('gr-group', 'loadGroup').callsFake(() =>
            Promise.resolve()
          );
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
          assert.equal((selected.textContent ?? '').trim(), 'Groups');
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
          assert.equal((selected.textContent ?? '').trim(), 'foo');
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
          assert.equal((selected.textContent ?? '').trim(), 'foo');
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
          assert.equal((selected.textContent ?? '').trim(), 'Members');
        });
      });
    });

    suite('responsive navigation', () => {
      const repo = 'my-repo' as RepoName;

      setup(async () => {
        stubRestApi('getLoggedIn').resolves(false);
        stubRestApi('getAccountCapabilities').resolves(
          createAdminCapabilities()
        );
        stubRestApi('getAccount').resolves({
          name: 'test-user',
          registered_on: '2015-03-12 18:32:08.000000000' as Timestamp,
        });
        stubElement('gr-repo-access', '_repoChanged').callsFake(() =>
          Promise.resolve()
        );
        // In the application, main is the sidebar's positioned containing block.
        element.style.position = 'relative';
        element.view = GerritView.REPO;
        element.repoViewState = {view: GerritView.REPO, repo};
        element.needsReload();
        await element.reload();
        await settle();
      });

      test('desktop layout reserves a separate column for the sidebar', () => {
        const layout = queryAndAssert<HTMLElement>(element, '.adminLayout');
        const sidebar = queryAndAssert<HTMLElement>(element, '.adminSidebar');
        const nav = queryAndAssert<HTMLElement>(element, 'nav.navStyles');
        const content = queryAndAssert<HTMLElement>(element, '.adminContent');
        assert.equal(getComputedStyle(layout).display, 'grid');
        assert.equal(getComputedStyle(sidebar).position, 'absolute');
        assert.equal(getComputedStyle(nav).position, 'sticky');
        assert.equal(getComputedStyle(nav).overflowY, 'auto');
        const sidebarBounds = sidebar.getBoundingClientRect();
        const contentBounds = content.getBoundingClientRect();
        assert.closeTo(
          sidebarBounds.width,
          Math.min(248, Math.max(200, window.innerWidth * 0.135)),
          0.5
        );
        assert.closeTo(sidebarBounds.right, contentBounds.left, 0.5);
      });

      test('desktop navigation remains sticky without covering the footer', () => {
        const sidebar = queryAndAssert<HTMLElement>(element, '.adminSidebar');
        const nav = queryAndAssert<HTMLElement>(element, 'nav.navStyles');
        const content = queryAndAssert<HTMLElement>(element, '.adminContent');
        const originalScroll = window.scrollY;
        const originalMinHeight = content.style.minHeight;
        const footer = document.createElement('div');
        footer.style.height = '100vh';
        content.style.minHeight = '200vh';
        element.after(footer);
        try {
          window.scrollTo({top: 0, behavior: 'instant'});
          const initialTop = nav.getBoundingClientRect().top;
          window.scrollTo({top: window.innerHeight / 2, behavior: 'instant'});
          assert.isAbove(window.scrollY, 0);
          assert.closeTo(nav.getBoundingClientRect().top, initialTop, 1);

          window.scrollTo({
            top: document.documentElement.scrollHeight,
            behavior: 'instant',
          });
          const footerTop = footer.getBoundingClientRect().top;
          assert.isAtMost(
            sidebar.getBoundingClientRect().bottom,
            footerTop + 1
          );
          assert.isAtMost(nav.getBoundingClientRect().bottom, footerTop + 1);
        } finally {
          footer.remove();
          content.style.minHeight = originalMinHeight;
          window.scrollTo({top: originalScroll, behavior: 'instant'});
        }
      });

      test('shows saved repository state in the General heading', async () => {
        const child = queryAndAssert(element, 'gr-repo');
        child.dispatchEvent(
          new CustomEvent('repo-state-changed', {detail: 'ACTIVE'})
        );
        await settle();
        assert.equal(
          queryAndAssert(element, '.repoHeadingStatus').textContent?.trim(),
          'Active'
        );
        child.dispatchEvent(
          new CustomEvent('repo-state-changed', {detail: 'READ_ONLY'})
        );
        await settle();
        assert.equal(
          queryAndAssert(element, '.repoHeadingStatus').textContent?.trim(),
          'Read only'
        );
        child.dispatchEvent(
          new CustomEvent('repo-state-changed', {detail: 'HIDDEN'})
        );
        await settle();
        assert.equal(
          queryAndAssert(element, '.repoHeadingStatus').textContent?.trim(),
          'Hidden'
        );
        assert.equal(
          queryAndAssert(element, '.repoHeadingStatus gr-icon').getAttribute(
            'icon'
          ),
          'visibility_off'
        );
        child.dispatchEvent(new CustomEvent('repo-state-changed'));
        await settle();
        assert.isNull(query(element, '.repoHeadingStatus') ?? null);
      });

      test('repository actions align on desktop and mobile', async () => {
        const heading = queryAndAssert(element, '.repoGeneralHeading');
        const description = queryAndAssert(heading, '.repoDescription');
        const actions = queryAndAssert(heading, '.repoActions');
        queryAndAssert(actions, 'gr-icon.viewChangesIcon[icon="alt_route"]');
        const browse = queryAndAssert(actions, '.browseLabel');
        const tabs = queryAndAssert(element, '#adminTabBar');
        const tabBar = queryAndAssert(element, '.mobileTabBar');

        for (const width of [1600, 390, 320]) {
          await setViewport({width, height: 800});
          await settle();

          const actionsBounds = actions.getBoundingClientRect();
          const headingBounds = heading.getBoundingClientRect();
          assert.isAtMost(actionsBounds.right, headingBounds.right + 1);
          assert.notEqual(getComputedStyle(browse).display, 'none');
          assert.isAbove(browse.getBoundingClientRect().width, 0);
          assert.strictEqual(queryAndAssert(element, '#adminTabBar'), tabs);
          assert.equal(tabs.parentElement?.id, 'adminTabHome');

          if (width === 1600) {
            assert.closeTo(actionsBounds.right, headingBounds.right, 1);
            assert.isAtLeast(
              actionsBounds.left,
              description.getBoundingClientRect().right
            );
            const panel = queryAndAssert(element, '#adminDetailPanel');
            assert.closeTo(headingBounds.width, 1120, 1);
            assert.closeTo(
              panel.getBoundingClientRect().width,
              headingBounds.width,
              1
            );
            assert.equal(getComputedStyle(tabBar).display, 'none');
          } else {
            assert.isAtLeast(
              actionsBounds.top,
              description.getBoundingClientRect().bottom
            );
            assert.closeTo(
              actionsBounds.left,
              headingBounds.left +
                parseFloat(getComputedStyle(heading).paddingLeft),
              1
            );
            assert.isAtLeast(
              tabBar.getBoundingClientRect().top,
              headingBounds.bottom
            );
          }
        }
      });

      test('desktop sidebar and mobile navigation use the same selected page', async () => {
        const sidebar = queryAndAssert(element, '.adminSidebar');
        const bar = queryAndAssert(element, '.mobileTabBar');
        assert.notEqual(getComputedStyle(sidebar).display, 'none');
        assert.equal(getComputedStyle(bar).display, 'none');
        await setViewport({width: 360, height: 740});
        await waitUntil(
          () => getComputedStyle(bar).display !== 'none',
          'Mobile navigation did not become visible'
        );
        assert.equal(getComputedStyle(sidebar).display, 'none');
        assert.equal(
          queryAndAssert(
            element,
            'md-primary-tab.currentTab'
          ).textContent?.trim(),
          'General'
        );
        assert.equal(
          queryAndAssert(element, '#adminDetailPanel').getAttribute(
            'aria-label'
          ),
          'General'
        );
      });

      test('mobile administration shows a bottom bar and dynamic More dialog', async () => {
        await setViewport({width: 360, height: 740});
        element.filteredLinks = [
          ...(element.filteredLinks ?? []),
          {name: 'Plugin tool', url: '/plugins/tool'},
          {
            name: 'External tool',
            url: 'https://example.com/tool',
            target: '_blank',
          },
        ];
        await settle();
        const breadcrumb = queryAndAssert<HTMLAnchorElement>(
          element,
          '.breadcrumbLink'
        );
        assert.equal(breadcrumb.getAttribute('href'), '/admin/repos');
        const nav = queryAndAssert(element, '.bottomNavigation');
        assert.equal(getComputedStyle(nav).display, 'flex');
        assert.equal(
          nav.querySelector('[aria-current="location"]')?.textContent?.trim(),
          'Repositories'
        );
        const trigger = queryAndAssert<MdTextButton>(nav, '.moreTrigger');
        const dialog = queryAndAssert<HTMLDialogElement>(element, '#adminMore');
        assert.isFalse(dialog.open);
        trigger.click();
        await settle();
        assert.isTrue(dialog.open);
        assert.equal(trigger.ariaExpanded, 'true');
        assert.deepEqual(
          Array.from(dialog.querySelectorAll('a'), item =>
            item.getAttribute('href')
          ),
          ['/plugins/tool', 'https://example.com/tool']
        );
        dialog.close();
        await settle();
        assert.isFalse(dialog.open);
      });

      for (const [detail, icon] of [
        [RepoDetailView.BRANCHES, 'alt_route'],
        [RepoDetailView.TAGS, 'sell'],
      ] as const) {
        test(`uses matching navigation, heading and card icons for ${detail}`, async () => {
          stubRestApi('getRepoBranches').resolves([
            {ref: 'refs/heads/main' as GitRef, revision: 'abc123'},
          ]);
          stubRestApi('getRepoTags').resolves([
            {
              ref: 'refs/tags/v1' as GitRef,
              revision: 'abc123',
              can_delete: false,
            },
          ]);
          element.repoViewState = {
            view: GerritView.REPO,
            repo,
            detail,
          };
          assert.isFalse(element.needsReload());
          await settle();

          const list = queryAndAssert<GrRepoDetailList>(
            element,
            'gr-repo-detail-list'
          );
          await waitUntil(() => !list.loading);
          await list.updateComplete;

          const navigationIcon = queryAndAssert(
            element,
            '.subsectionItem.selected gr-icon.navIcon'
          );
          const desktopIcon = queryAndAssert(list, 'gr-icon.headingIcon');
          const mobileIcon = queryAndAssert(
            element,
            '[slot="admin-heading"] gr-icon'
          );
          const cardIcon = queryAndAssert(list, 'gr-icon.referenceIcon');
          for (const renderedIcon of [
            navigationIcon,
            desktopIcon,
            mobileIcon,
            cardIcon,
          ]) {
            assert.equal(renderedIcon.getAttribute('icon'), icon);
          }
        });
      }

      test('keeps the same tab bar when switching detail pages', async () => {
        const bar = queryAndAssert(element, '#adminTabBar');
        assert.equal(bar.parentElement?.id, 'adminTabHome');
        element.repoViewState = {
          view: GerritView.REPO,
          repo,
          detail: RepoDetailView.ACCESS,
        };
        assert.isFalse(element.needsReload());
        await settle();
        const access = queryAndAssert<GrRepoAccess>(element, 'gr-repo-access');
        assert.isTrue(access.sidebarReferenceIndex);
        // CSS grid places the tabs in the header without moving the DOM node.
        assert.equal(bar.parentElement?.id, 'adminTabHome');
        assert.equal(
          queryAndAssert(
            element,
            '#adminTabBar md-primary-tab.currentTab'
          ).textContent?.trim(),
          'Access'
        );
        assert.strictEqual(queryAndAssert(element, '#adminTabBar'), bar);
        assert.equal(
          queryAndAssert(element, '[slot="admin-heading"] h1').textContent,
          'Repository Access'
        );
        assert.isTrue(
          queryAndAssert(element, '#adminDetailPanel').hasAttribute(
            'data-repo-list-heading'
          )
        );
        element.repoViewState = {view: GerritView.REPO, repo};
        await settle();
        assert.strictEqual(queryAndAssert(element, '#adminTabBar'), bar);
        assert.equal(bar.parentElement?.id, 'adminTabHome');
        assert.equal(
          queryAndAssert(
            element,
            '#adminTabBar md-primary-tab.currentTab'
          ).textContent?.trim(),
          'General'
        );
        assert.isNotOk(query(element, 'gr-repo-access'));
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

      test('Browse opens only a validated repository URL', async () => {
        repoStub.resolves({
          id: 'safe-repo' as UrlEncodedRepoName,
          web_links: [{name: 'gitiles', url: '  /plugins/browser/repo  '}],
        });
        const open = sinon.stub(window, 'open').returns(null);
        element.repoViewState = {
          view: GerritView.REPO,
          repo: 'safe-repo' as RepoName,
        };
        element.needsReload();
        await element.reload();
        await settle();
        const browse = () =>
          queryAndAssert<GrButton>(
            element,
            '.repoActions gr-button[title="Browse repository"]'
          );
        await waitUntil(() => !browse().disabled, 'Browse URL did not load');
        await browse().updateComplete;
        browse().click();
        sinon.assert.calledOnceWithExactly(
          open,
          '/plugins/browser/repo',
          '_blank',
          'noopener,noreferrer'
        );

        repoStub.resolves({
          id: 'unsafe-repo' as UrlEncodedRepoName,
          web_links: [{name: 'gitiles', url: 'javascript:void(0)'}],
        });
        element.repoViewState = {
          view: GerritView.REPO,
          repo: 'unsafe-repo' as RepoName,
        };
        element.needsReload();
        await element.reload();
        await settle();
        await waitUntil(
          () => browse().disabled,
          'Unsafe Browse URL was not rejected'
        );
        await browse().updateComplete;
        browse().click();
        sinon.assert.calledOnce(open);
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
        assert.isTrue(
          navigation.calledOnceWithExactly(createSearchUrl({repo}))
        );
      });
    });
  });

  suite('legacy layout', () => {
    function createAdminCapabilities() {
      return {
        createGroup: true,
        createProject: true,
        viewPlugins: true,
      };
    }

    let element: GrAdminView;
    let pluginLoader: PluginLoader;

    setup(async () => {
      stubExperimentFlags('isEnabled')
        .withArgs(KnownExperimentId.ADMIN_MODERN_LAYOUT)
        .returns(false);
      element = await fixture(html`<gr-admin-view></gr-admin-view>`);
      stubRestApi('getProjectConfig').returns(Promise.resolve(undefined));
      const pluginsLoaded = Promise.resolve();
      pluginLoader = testResolver(pluginLoaderToken);
      sinon.stub(pluginLoader, 'awaitPluginsLoaded').returns(pluginsLoaded);
      await pluginsLoaded;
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
      await element.legacyReload();
      assert.equal(element.filteredLinks!.length, 4);

      // Repos
      assert.isNotOk(element.filteredLinks![0].subsection);

      // Groups
      assert.isNotOk(element.filteredLinks![1].subsection);

      // Plugins
      assert.isNotOk(element.filteredLinks![2].subsection);
    });

    test('filteredLinks non admin authenticated', async () => {
      await element.legacyReload();
      assert.equal(element.filteredLinks!.length, 3);
      // Repos
      assert.isNotOk(element.filteredLinks![0].subsection);
      // Groups
      assert.isNotOk(element.filteredLinks![1].subsection);
    });

    test('filteredLinks non admin unathenticated', async () => {
      stubRestApi('getAccount').returns(Promise.resolve(undefined));
      await element.legacyReload();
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
      return element.legacyReload().then(() => {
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
      stubRestApi('getAccount').returns(
        Promise.resolve({
          name: 'test-user',
          registered_on: '2015-03-12 18:32:08.000000000' as Timestamp,
        })
      );
      stubRestApi('getAccountCapabilities').returns(
        Promise.resolve(createAdminCapabilities())
      );
      await element.legacyReload();
      await element.updateComplete;
      assert.equal(queryAll<HTMLLIElement>(element, '.sectionTitle').length, 4);
      assert.equal(
        queryAndAssert<HTMLSpanElement>(element, '.breadcrumbText').innerText,
        'Test Repo'
      );
      assert.equal(
        queryAndAssert<GrDropdownList>(element, '#pageSelect').items!.length,
        9
      );
    });

    test('Group shows up in nav', async () => {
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
      await element.legacyReload();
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
      element.repoViewState = {
        repo: 'Repo 1' as RepoName,
        view: GerritView.REPO,
      };
      assert.isTrue(element.legacyNeedsReload());
      await element.legacyReload();
      await element.updateComplete;

      element.repoViewState = {
        repo: 'Repo 2' as RepoName,
        view: GerritView.REPO,
      };
      assert.isTrue(element.legacyNeedsReload());
      await element.updateComplete;
    });

    test('Needs reload when group changes', async () => {
      sinon.stub(element, 'legacyComputeGroupName');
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
      element.groupViewState = {
        groupId: '1' as GroupId,
        view: GerritView.GROUP,
      };
      assert.isTrue(element.legacyNeedsReload());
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
      await element.legacyReload();
      await element.updateComplete;

      sinon.stub(element, 'legacyComputeGroupName');
      const groupId = '1' as GroupId;
      element.view = GerritView.GROUP;
      element.groupViewState = {groupId, view: GerritView.GROUP};
      // Check for reload before update. This would normally be done as part of
      // subscribe method that updates the view/viewState.
      assert.isTrue(element.legacyNeedsReload());
      element.legacyReload();
      await element.updateComplete;

      assert.equal(element.groupId, groupId);
    });

    test('Needs reload when group name changes', async () => {
      const newName = 'newName' as GroupName;
      sinon.stub(element, 'legacyComputeGroupName');
      element.view = GerritView.GROUP;
      element.groupViewState = {
        groupId: '1' as GroupId,
        view: GerritView.GROUP,
      };
      element.groupName = 'oldName' as GroupName;
      assert.isTrue(element.legacyNeedsReload());
      await element.legacyReload();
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

    test('dropdown displays if there is a subsection', async () => {
      element.view = GerritView.REPO;
      assert.isNotOk(query(element, '.mainHeader'));
      element.subsectionLinks = [
        {
          text: 'Home',
          value: 'repo',
          view: GerritView.REPO,
          parent: 'my-repo' as RepoName,
          detailType: undefined,
        },
      ];
      await element.updateComplete;
      assert.isOk(query(element, '.mainHeader'));
      element.subsectionLinks = undefined;
      await element.updateComplete;
      assert.isNotOk(query(element, '.mainHeader'));
    });

    test('Dropdown only triggers navigation on explicit select', async () => {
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
      const selectedIsCurrentPageSpy = sinon.spy(
        element,
        'selectedIsCurrentPage'
      );
      sinon.spy(element, 'legacyHandleSubsectionChange');
      await element.legacyReload();
      await element.updateComplete;
      assert.deepEqual(element.filteredLinks, expectedFilteredLinks);
      assert.deepEqual(element.subsectionLinks, expectedSubsectionLinks);
      assert.equal(
        queryAndAssert<GrDropdownList>(element, '#pageSelect').value,
        'repoaccess'
      );
      assert.equal(selectedIsCurrentPageSpy.callCount, 1);
      // Doesn't trigger navigation from the page select menu.
      assert.isFalse(setUrlStub.called);

      // When explicitly changed, navigation is called
      queryAndAssert<GrDropdownList>(element, '#pageSelect').value =
        'repogeneral';
      await queryAndAssert<GrDropdownList>(element, '#pageSelect')
        .updateComplete;
      assert.equal(selectedIsCurrentPageSpy.callCount, 2);
      assert.isTrue(setUrlStub.calledOnce);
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
        value: '',
        text: '',
      } as AdminSubsectionLink;
      assert.isTrue(element.selectedIsCurrentPage(selected));
      selected.parent = 'my-second-repo' as RepoName;
      assert.isFalse(element.selectedIsCurrentPage(selected));
      selected.detailType = RepoDetailView.GENERAL;
      assert.isFalse(element.selectedIsCurrentPage(selected));
    });

    suite('legacyComputeSelectedClass', () => {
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
        await element.legacyReload();
      });

      test('render', async () => {
        element.view = GerritView.ADMIN;
        element.adminViewState = {
          view: GerritView.ADMIN,
          adminView: AdminChildView.REPOS,
          openCreateModal: false,
        };
        await element.updateComplete;
        assert.shadowDom.equal(
          element,
          /* HTML */ `
            <gr-page-nav class="navStyles">
              <ul class="sectionContent">
                <li class="sectionTitle selected">
                  <a class="title" href="/admin/repos" rel="noopener">
                    Repositories
                  </a>
                </li>
                <li class="sectionTitle">
                  <a class="title" href="/admin/groups" rel="noopener">
                    Groups
                  </a>
                </li>
                <li class="sectionTitle">
                  <a class="title" href="/admin/plugins" rel="noopener">
                    Plugins
                  </a>
                </li>
                <li class="sectionTitle">
                  <a class="title" href="/admin/server-info" rel="noopener">
                    Server Info
                  </a>
                </li>
              </ul>
            </gr-page-nav>
            <div class="main table">
              <gr-repo-list class="table"></gr-repo-list>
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
          const selected = queryAndAssert(element, 'gr-page-nav .selected');
          assert.isOk(selected);
          assert.equal((selected.textContent ?? '').trim(), 'Repositories');
        });

        test('repo', async () => {
          element.view = GerritView.REPO;
          element.repoViewState = {
            view: GerritView.REPO,
            repo: 'foo' as RepoName,
          };
          element.repoName = 'foo' as RepoName;
          await element.legacyReload();
          await element.updateComplete;
          const selected = queryAndAssert(element, 'gr-page-nav .selected');
          assert.isOk(selected);
          assert.equal((selected.textContent ?? '').trim(), 'foo');
        });

        test('repo access', async () => {
          element.view = GerritView.REPO;
          element.repoViewState = {
            view: GerritView.REPO,
            detail: RepoDetailView.ACCESS,
            repo: 'foo' as RepoName,
          };
          element.repoName = 'foo' as RepoName;
          await element.legacyReload();
          await element.updateComplete;
          const selected = queryAndAssert(element, 'gr-page-nav .selected');
          assert.isOk(selected);
          assert.equal((selected.textContent ?? '').trim(), 'Access');
        });

        test('repo dashboards', async () => {
          element.view = GerritView.REPO;
          element.repoViewState = {
            view: GerritView.REPO,
            detail: RepoDetailView.DASHBOARDS,
            repo: 'foo' as RepoName,
          };
          element.repoName = 'foo' as RepoName;
          await element.legacyReload();
          await element.updateComplete;
          const selected = queryAndAssert(element, 'gr-page-nav .selected');
          assert.isOk(selected);
          assert.equal((selected.textContent ?? '').trim(), 'Dashboards');
        });
      });

      suite('groups', () => {
        let getGroupConfigStub: sinon.SinonStub;

        setup(async () => {
          stubElement('gr-group', 'loadGroup').callsFake(() =>
            Promise.resolve()
          );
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
          await element.legacyReload();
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
          assert.equal((selected.textContent ?? '').trim(), 'Groups');
        });

        test('internal group', async () => {
          element.view = GerritView.GROUP;
          element.groupViewState = {
            view: GerritView.GROUP,
            groupId: '1234' as GroupId,
          };
          element.groupName = 'foo' as GroupName;
          if (element.legacyNeedsReload()) await element.legacyReload();
          await element.updateComplete;
          const subsectionItems = queryAll<HTMLLIElement>(
            element,
            '.subsectionItem'
          );
          assert.equal(subsectionItems.length, 2);
          assert.isTrue(element.groupIsInternal);
          const selected = queryAndAssert(element, 'gr-page-nav .selected');
          assert.isOk(selected);
          assert.equal((selected.textContent ?? '').trim(), 'foo');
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
          element.groupName = 'foo' as GroupName;
          if (element.legacyNeedsReload()) await element.legacyReload();
          await element.updateComplete;
          const subsectionItems = queryAll<HTMLLIElement>(
            element,
            '.subsectionItem'
          );
          assert.equal(subsectionItems.length, 0);
          assert.isFalse(element.groupIsInternal);
          const selected = queryAndAssert(element, 'gr-page-nav .selected');
          assert.isOk(selected);
          assert.equal((selected.textContent ?? '').trim(), 'foo');
        });

        test('group members', async () => {
          element.view = GerritView.GROUP;
          element.groupViewState = {
            view: GerritView.GROUP,
            detail: GroupDetailView.MEMBERS,
            groupId: '1234' as GroupId,
          };
          element.groupName = 'foo' as GroupName;
          if (element.legacyNeedsReload()) await element.legacyReload();
          await element.updateComplete;
          const selected = queryAndAssert(element, 'gr-page-nav .selected');
          assert.isOk(selected);
          assert.equal((selected.textContent ?? '').trim(), 'Members');
        });
      });
    });
  });
});
