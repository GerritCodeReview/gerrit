/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import * as sinon from 'sinon';
import '../../../test/common-test-setup';
import './gr-repo-list';
import {
  buildRepoListFilter,
  GrRepoList,
  parseRepoListFilter,
  validateRepoListQuery,
} from './gr-repo-list';
import {
  mockPromise,
  query,
  queryAll,
  queryAndAssert,
  stubRestApi,
} from '../../../test/test-utils';
import {
  ProjectInfoWithName,
  RepoName,
  UrlEncodedRepoName,
} from '../../../types/common';
import {RepoState} from '../../../constants/constants';
import {createServerInfo} from '../../../test/test-data-generators';
import {ErrorCallback} from '../../../api/rest';
import {GerritView} from '../../../services/router/router-model';
import {GrDialog} from '../../shared/gr-dialog/gr-dialog';
import {GrListView} from '../../shared/gr-list-view/gr-list-view';
import {assert, fixture, html, waitUntil} from '@open-wc/testing';
import {setViewport} from '@web/test-runner-commands';
import type {MdAssistChip} from '@material/web/chips/assist-chip';
import type {MdOutlinedButton} from '@material/web/button/outlined-button';
import type {MdOutlinedSelect} from '@material/web/select/outlined-select';
import type {MdSelectOption} from '@material/web/select/select-option';
import type {MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import {encodeURL} from '../../../utils/url-util';
import {AdminChildView, AdminViewState} from '../../../models/views/admin';
import {testResolver} from '../../../test/common-test-setup';
import {navigationToken} from '../../core/gr-navigation/gr-navigation';
import {configModelToken} from '../../../models/config/config-model';

function createRepo(name: string, counter: number): ProjectInfoWithName {
  return {
    id: `${name}${counter}` as UrlEncodedRepoName,
    name: `${name}` as RepoName,
    state: RepoState.ACTIVE,
    web_links: [
      {
        name: 'diffusion',
        url: `https://phabricator.example.org/r/project/${name}${counter}`,
      },
    ],
  };
}

function createRepoList(name: string, n: number) {
  const repos = [];
  for (let i = 0; i < n; ++i) {
    repos.push(createRepo(name, i));
  }
  return repos;
}

suite('gr-repo-list tests', () => {
  let element: GrRepoList;
  let repos: ProjectInfoWithName[];
  let setUrl: sinon.SinonStub;

  const params: AdminViewState = {
    view: GerritView.ADMIN,
    adminView: AdminChildView.REPOS,
  };

  async function search(filter: string, offset = 0) {
    element.params = {...params, filter, offset};
    await element.updateComplete;
    await waitUntil(() => !element.loading);
    await element.updateComplete;
  }

  setup(async () => {
    setUrl = sinon.stub(testResolver(navigationToken), 'setUrl');
    stubRestApi('getConfig').resolves(createServerInfo());
    element = await fixture(html`<gr-repo-list></gr-repo-list>`);
    testResolver(configModelToken).updateServerConfig(createServerInfo());
    await element.updateComplete;
  });

  suite('rendering', () => {
    let previousViewport: {width: number; height: number};

    setup(async () => {
      previousViewport = {width: window.innerWidth, height: window.innerHeight};
      await setViewport({width: 1280, height: 800});
      await waitUntil(() => element.hasAttribute('desktop-layout'));
      stubRestApi('getRepos').resolves([
        createRepo('test', 0),
        {
          ...createRepo('readonly', 1),
          state: RepoState.READ_ONLY,
          description: 'A read-only repository',
          web_links: [],
        },
      ]);
      await element._paramsChanged();
      await element.updateComplete;
    });

    teardown(async () => {
      await setViewport(previousViewport);
    });

    test('render', async () => {
      const select = queryAndAssert<MdOutlinedSelect>(
        element,
        '#repositoryStateFilter'
      );
      await select.updateComplete;
      await Promise.all(
        Array.from(
          select.querySelectorAll<MdSelectOption>('md-select-option')
        ).map(option => option.updateComplete)
      );
      await select.updateComplete;
      // prettier-ignore
      assert.shadowDom.equal(
        element,
        /* HTML */ `
          <gr-list-view>
            <div class="pageHeading" slot="heading">
              <gr-icon aria-hidden="true" icon="folder"></gr-icon>
              <h1>Repositories</h1>
              <p>Browse and manage repositories.</p>
            </div>
            <md-outlined-button
              id="createChangeButton"
              slot="createNewContainerTop"
              value=""
            >
              <svg
                aria-hidden="true"
                class="branchIcon"
                fill="none"
                focusable="false"
                slot="icon"
                stroke="currentColor"
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                viewBox="0 0 24 24"
              >
                <circle cx="6" cy="5" r="3"></circle>
                <circle cx="18" cy="6" r="3"></circle>
                <circle cx="6" cy="19" r="3"></circle>
                <path d="M6 8v8"></path>
                <path d="M18 9c0 5-5 7-9 7H6"></path>
              </svg>
              Create Change
            </md-outlined-button>
            <slot name="admin-tabs" slot="after-heading"></slot>
            <md-outlined-select
              class="statusFilter"
              data-aria-label="Filter by repository status"
              id="repositoryStateFilter"
              menu-align="end"
              menu-positioning="fixed"
              slot="filter-controls"
            >
              <md-select-option
                data-aria-selected="true"
                md-menu-item=""
                selected=""
                tabindex="0"
              >
                <div class="statusOption" slot="headline">
                  <span aria-hidden="true" class="statusDot all"></span>Non-hidden
                </div>
              </md-select-option>
              <md-select-option md-menu-item="" tabindex="-1">
                <div class="statusOption" slot="headline">
                  <span aria-hidden="true" class="statusDot active"></span>Active
                </div>
              </md-select-option>
              <md-select-option md-menu-item="" tabindex="-1">
                <div class="statusOption" slot="headline">
                  <span aria-hidden="true" class="statusDot readOnly"></span>Read only
                </div>
              </md-select-option>
              <md-select-option md-menu-item="" tabindex="-1">
                <div class="statusOption" slot="headline">
                  <span aria-hidden="true" class="statusDot hidden"></span>Hidden
                </div>
              </md-select-option>
            </md-outlined-select>
            <table
              aria-busy="false"
              aria-label="Repositories"
              class="genericList"
              id="list"
              role="table"
            >
              <thead role="rowgroup">
                <tr class="headerRow" role="row">
                  <th class="name topHeader" role="columnheader" scope="col">
                    Repository name
                  </th>
                  <th class="status topHeader" role="columnheader" scope="col">
                    Status
                  </th>
                  <th
                    class="repositoryBrowser topHeader"
                    role="columnheader"
                    scope="col"
                  >
                    Repository browser
                  </th>
                  <th
                    class="changesLink topHeader"
                    role="columnheader"
                    scope="col"
                  >
                    Changes
                  </th>
                  <th
                    class="description topHeader"
                    role="columnheader"
                    scope="col"
                  >
                    Description
                  </th>
                  <th
                    aria-label="Actions"
                    class="actions topHeader"
                    role="columnheader"
                    scope="col"
                  ></th>
                </tr>
              </thead>
              <tbody role="rowgroup">
                <tr class="loadingMsg" id="loading" role="row">
                  <td colspan="6" role="cell">Loading...</td>
                </tr>
              </tbody>
              <tbody class="" role="rowgroup">
                <tr class="table" role="row">
                  <td class="name" role="cell">
                    <div class="repoNameContent">
                      <gr-icon aria-hidden="true" icon="folder"></gr-icon>
                      <div class="repoNameDetails">
                        <a class="repoNameLink" href="/admin/repos/test">
                          <span>test</span>
                          <gr-icon
                            aria-hidden="true"
                            class="repoChevron"
                            icon="chevron_right"
                          ></gr-icon>
                        </a>
                      </div>
                    </div>
                  </td>
                  <td class="status" role="cell">
                    <span class="repoStatus active">Active</span>
                  </td>
                  <td class="repositoryBrowser" role="cell">
                    <div class="desktopBrowserLinks">
                      <md-chip-set
                        aria-label="Repository browsers for test"
                        class="repositoryChips"
                      >
                        <md-assist-chip
                          aria-label="diffusion (opens in a new tab)"
                          class="repositoryChip"
                          rel="noopener noreferrer"
                          target="_blank"
                          title="diffusion"
                          touch-target="wrapper"
                        >
                          <gr-icon
                            aria-hidden="true"
                            icon="open_in_new"
                            slot="icon"
                          ></gr-icon>
                        </md-assist-chip>
                      </md-chip-set>
                    </div>
                    <div class="mobileActionRow">
                      <md-chip-set
                        aria-label="Navigation for test"
                        class="mobileRepositoryChips repositoryChips"
                      >
                        <md-assist-chip
                          aria-label="diffusion (opens in a new tab)"
                          class="repositoryChip"
                          rel="noopener noreferrer"
                          target="_blank"
                          title="diffusion"
                          touch-target="wrapper"
                        >
                          <gr-icon
                            aria-hidden="true"
                            icon="open_in_new"
                            slot="icon"
                          ></gr-icon>
                        </md-assist-chip>
                        <md-assist-chip
                          aria-label="View all changes for test"
                          class="repositoryChip"
                          label="View All"
                          title="View all changes for test"
                          touch-target="wrapper"
                        >
                          <svg
                            aria-hidden="true"
                            class="branchIcon"
                            fill="none"
                            focusable="false"
                            slot="icon"
                            stroke="currentColor"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            stroke-width="2"
                            viewBox="0 0 24 24"
                          >
                            <circle cx="6" cy="5" r="3"></circle>
                            <circle cx="18" cy="6" r="3"></circle>
                            <circle cx="6" cy="19" r="3"></circle>
                            <path d="M6 8v8"></path>
                            <path d="M18 9c0 5-5 7-9 7H6"></path>
                          </svg>
                        </md-assist-chip>
                      </md-chip-set>
                      <span class="createChangeAction">
                        <md-outlined-button
                          aria-label="Create change for test"
                          class="createChangeButton"
                          value=""
                        >
                          <svg
                            aria-hidden="true"
                            class="branchIcon"
                            fill="none"
                            focusable="false"
                            slot="icon"
                            stroke="currentColor"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            stroke-width="2"
                            viewBox="0 0 24 24"
                          >
                            <circle cx="6" cy="5" r="3"></circle>
                            <circle cx="18" cy="6" r="3"></circle>
                            <circle cx="6" cy="19" r="3"></circle>
                            <path d="M6 8v8"></path>
                            <path d="M18 9c0 5-5 7-9 7H6"></path>
                          </svg>
                          Create Change
                        </md-outlined-button>
                      </span>
                    </div>
                  </td>
                  <td class="changesLink" role="cell">
                    <md-chip-set
                      aria-label="Changes for test"
                      class="repositoryChips"
                    >
                      <md-assist-chip
                        aria-label="View all changes for test"
                        class="repositoryChip"
                        label="View All"
                        title="View all changes for test"
                        touch-target="wrapper"
                      >
                        <svg
                          aria-hidden="true"
                          class="branchIcon"
                          fill="none"
                          focusable="false"
                          slot="icon"
                          stroke="currentColor"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          viewBox="0 0 24 24"
                        >
                          <circle cx="6" cy="5" r="3"></circle>
                          <circle cx="18" cy="6" r="3"></circle>
                          <circle cx="6" cy="19" r="3"></circle>
                          <path d="M6 8v8"></path>
                          <path d="M18 9c0 5-5 7-9 7H6"></path>
                        </svg>
                      </md-assist-chip>
                    </md-chip-set>
                  </td>
                  <td class="description" data-empty="" role="cell">
                    <span class="emptyValue">—</span>
                  </td>
                  <td class="actions" role="cell">
                    <span class="createChangeAction">
                      <md-outlined-button
                        aria-label="Create change for test"
                        class="createChangeButton"
                        value=""
                      >
                        <svg
                          aria-hidden="true"
                          class="branchIcon"
                          fill="none"
                          focusable="false"
                          slot="icon"
                          stroke="currentColor"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          viewBox="0 0 24 24"
                        >
                          <circle cx="6" cy="5" r="3"></circle>
                          <circle cx="18" cy="6" r="3"></circle>
                          <circle cx="6" cy="19" r="3"></circle>
                          <path d="M6 8v8"></path>
                          <path d="M18 9c0 5-5 7-9 7H6"></path>
                        </svg>
                        Create Change
                      </md-outlined-button>
                    </span>
                  </td>
                </tr>
                <tr class="table" role="row">
                  <td class="name" role="cell">
                    <div class="repoNameContent">
                      <gr-icon aria-hidden="true" icon="folder"></gr-icon>
                      <div class="repoNameDetails">
                        <a class="repoNameLink" href="/admin/repos/readonly">
                          <span>readonly</span>
                          <gr-icon
                            aria-hidden="true"
                            class="repoChevron"
                            icon="chevron_right"
                          ></gr-icon>
                        </a>
                      </div>
                    </div>
                  </td>
                  <td class="status" role="cell">
                    <span class="repoStatus readOnly">Read only</span>
                  </td>
                  <td class="repositoryBrowser" role="cell">
                    <div class="desktopBrowserLinks">
                      <span class="emptyValue">—</span>
                    </div>
                    <div class="mobileActionRow">
                      <md-chip-set
                        aria-label="Navigation for readonly"
                        class="mobileRepositoryChips repositoryChips"
                      >
                        <md-assist-chip
                          aria-label="View all changes for readonly"
                          class="repositoryChip"
                          label="View All"
                          title="View all changes for readonly"
                          touch-target="wrapper"
                        >
                          <svg
                            aria-hidden="true"
                            class="branchIcon"
                            fill="none"
                            focusable="false"
                            slot="icon"
                            stroke="currentColor"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            stroke-width="2"
                            viewBox="0 0 24 24"
                          >
                            <circle cx="6" cy="5" r="3"></circle>
                            <circle cx="18" cy="6" r="3"></circle>
                            <circle cx="6" cy="19" r="3"></circle>
                            <path d="M6 8v8"></path>
                            <path d="M18 9c0 5-5 7-9 7H6"></path>
                          </svg>
                        </md-assist-chip>
                      </md-chip-set>
                      <span
                        class="createChangeAction"
                        title="This repository is read only"
                      >
                        <md-outlined-button
                          aria-label="Create change for readonly"
                          class="createChangeButton"
                          disabled=""
                          value=""
                        >
                          <svg
                            aria-hidden="true"
                            class="branchIcon"
                            fill="none"
                            focusable="false"
                            slot="icon"
                            stroke="currentColor"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            stroke-width="2"
                            viewBox="0 0 24 24"
                          >
                            <circle cx="6" cy="5" r="3"></circle>
                            <circle cx="18" cy="6" r="3"></circle>
                            <circle cx="6" cy="19" r="3"></circle>
                            <path d="M6 8v8"></path>
                            <path d="M18 9c0 5-5 7-9 7H6"></path>
                          </svg>
                          Create Change
                        </md-outlined-button>
                      </span>
                    </div>
                  </td>
                  <td class="changesLink" role="cell">
                    <md-chip-set
                      aria-label="Changes for readonly"
                      class="repositoryChips"
                    >
                      <md-assist-chip
                        aria-label="View all changes for readonly"
                        class="repositoryChip"
                        label="View All"
                        title="View all changes for readonly"
                        touch-target="wrapper"
                      >
                        <svg
                          aria-hidden="true"
                          class="branchIcon"
                          fill="none"
                          focusable="false"
                          slot="icon"
                          stroke="currentColor"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          viewBox="0 0 24 24"
                        >
                          <circle cx="6" cy="5" r="3"></circle>
                          <circle cx="18" cy="6" r="3"></circle>
                          <circle cx="6" cy="19" r="3"></circle>
                          <path d="M6 8v8"></path>
                          <path d="M18 9c0 5-5 7-9 7H6"></path>
                        </svg>
                      </md-assist-chip>
                    </md-chip-set>
                  </td>
                  <td class="description" role="cell">
                    A read-only repository
                  </td>
                  <td class="actions" role="cell">
                    <span
                      class="createChangeAction"
                      title="This repository is read only"
                    >
                      <md-outlined-button
                        aria-label="Create change for readonly"
                        class="createChangeButton"
                        disabled=""
                        value=""
                      >
                        <svg
                          aria-hidden="true"
                          class="branchIcon"
                          fill="none"
                          focusable="false"
                          slot="icon"
                          stroke="currentColor"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          viewBox="0 0 24 24"
                        >
                          <circle cx="6" cy="5" r="3"></circle>
                          <circle cx="18" cy="6" r="3"></circle>
                          <circle cx="6" cy="19" r="3"></circle>
                          <path d="M6 8v8"></path>
                          <path d="M18 9c0 5-5 7-9 7H6"></path>
                        </svg>
                        Create Change
                      </md-outlined-button>
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </gr-list-view>
          <dialog id="createRepoModal" tabindex="-1">
            <gr-dialog
              class="confirmDialog"
              confirm-label="Create"
              disabled=""
              id="createDialog"
              role="dialog"
            >
              <div class="header" slot="header">Create Repository</div>
              <div class="main" slot="main">
                <gr-create-repo-dialog id="createNewModal">
                </gr-create-repo-dialog>
              </div>
            </gr-dialog>
          </dialog>
          <dialog id="createModal" tabindex="-1">
            <gr-dialog
              confirm-label="Next"
              disabled=""
              id="repoBranchPicker"
              role="dialog"
            >
              <div class="header" slot="header">Create Change</div>
              <div class="main" slot="main">
                <gr-repo-branch-picker> </gr-repo-branch-picker>
              </div>
            </gr-dialog>
          </dialog>
          <dialog id="createChangeModal" tabindex="-1">
            <gr-dialog
              confirm-label="Create"
              disabled=""
              id="createChangeDialog"
              role="dialog"
            >
              <div class="header" slot="header">Create Change</div>
              <div class="main" slot="main">
                <gr-create-change-dialog id="createNewChangeModal">
                </gr-create-change-dialog>
              </div>
            </gr-dialog>
          </dialog>
        `,
        {
          ignoreAttributes: [
            'desktop-layout',
            'compact-desktop-layout',
            'narrow-layout',
            'very-narrow-layout',
            // Material Web reflects internal state and manages chip focus.
            {
              tags: ['md-outlined-button', 'md-assist-chip', 'md-chip-set'],
              attributes: ['has-icon', 'tabindex', 'role', 'aria-disabled'],
            },
            // These properties are bound in Lit and checked separately below.
            {tags: ['md-assist-chip'], attributes: ['label', 'href']},
          ],
        }
      );
    });

    test('passes the local project search documentation URL to the list', async () => {
      element.docsBaseUrl = 'https://gerrit.example.com/r/Documentation/';
      await element.updateComplete;
      const list = queryAndAssert<GrListView>(element, 'gr-list-view');
      await list.updateComplete;
      assert.equal(
        list.filterHelpUrl,
        'https://gerrit.example.com/r/Documentation/user-search-projects.html#search-operators'
      );
    });

    test('omits the search help URL when documentation is unavailable', async () => {
      element.docsBaseUrl = '';
      await element.updateComplete;
      const list = queryAndAssert<GrListView>(element, 'gr-list-view');
      assert.isUndefined(list.filterHelpUrl);
    });

    test('renders repository browser and change links', () => {
      const chip = queryAndAssert<MdAssistChip>(
        element,
        '.desktopBrowserLinks md-assist-chip'
      );
      assert.equal(chip.label, 'diffusion');
      assert.equal(
        chip.href,
        'https://phabricator.example.org/r/project/test0'
      );
      const changes = queryAndAssert<MdAssistChip>(
        element,
        'td.changesLink md-assist-chip'
      );
      assert.equal(changes.label, 'View All');
      assert.equal(changes.href, '/q/project:test');
    });

    test('disables change creation for read-only and hidden repositories', async () => {
      element.repos = [
        createRepo('active', 0),
        {...createRepo('readonly', 1), state: RepoState.READ_ONLY},
        {...createRepo('hidden', 2), state: RepoState.HIDDEN},
      ];
      await element.updateComplete;
      const desktopButtons = queryAll<MdOutlinedButton>(
        element,
        'td.actions .createChangeButton'
      );
      const mobileButtons = queryAll<MdOutlinedButton>(
        element,
        '.mobileActionRow .createChangeButton'
      );
      for (const buttons of [desktopButtons, mobileButtons]) {
        assert.lengthOf(buttons, 3);
        assert.isFalse(buttons[0].disabled);
        assert.isTrue(buttons[1].disabled);
        assert.isTrue(buttons[2].disabled);
      }
      assert.lengthOf(queryAll(element, '.repoStatus.active'), 1);
      assert.lengthOf(queryAll(element, '.repoStatus.readOnly'), 1);
      assert.lengthOf(queryAll(element, '.repoStatus.hidden'), 1);
    });

    test('renders repository actions inside mobile cards', async () => {
      await setViewport({width: 360, height: 740});
      await waitUntil(() => !element.hasAttribute('desktop-layout'));
      await element.updateComplete;
      const desktopActions = queryAll<HTMLElement>(element, 'td.actions');
      const desktopLinks = queryAll<HTMLElement>(
        element,
        '.desktopBrowserLinks'
      );
      const mobileActions = queryAll<HTMLElement>(element, '.mobileActionRow');
      assert.lengthOf(desktopActions, 2);
      assert.lengthOf(desktopLinks, 2);
      assert.lengthOf(mobileActions, 2);
      for (const action of [...desktopActions, ...desktopLinks]) {
        assert.equal(getComputedStyle(action).display, 'none');
      }
      for (const action of mobileActions) {
        assert.equal(getComputedStyle(action).display, 'flex');
      }
      assert.lengthOf(
        queryAll(element, '.mobileActionRow .createChangeButton'),
        2
      );
    });
  });

  suite('list with repos', () => {
    setup(async () => {
      repos = createRepoList('test', 26);
      stubRestApi('getRepos').returns(Promise.resolve(repos));
      await element._paramsChanged();
      await element.updateComplete;
    });

    test('test for test repo in the list', async () => {
      await element.updateComplete;
      assert.equal(element.repos[0].id, 'test0');
      assert.equal(element.repos[1].id, 'test1');
      assert.equal(element.repos[2].id, 'test2');
    });

    test('shownRepos', () => {
      const table = queryAndAssert(element, 'table');
      const rows = table.querySelectorAll('tr.table');
      assert.equal(rows.length, element.reposPerPage);
    });

    test('maybeOpenCreateModal', () => {
      const modalOpen = sinon.stub(
        queryAndAssert<HTMLDialogElement>(element, '#createModal'),
        'showModal'
      );
      element.maybeOpenCreateModal();
      assert.isFalse(modalOpen.called);
      element.maybeOpenCreateModal(undefined);
      assert.isFalse(modalOpen.called);
      const params: AdminViewState = {
        view: GerritView.ADMIN,
        adminView: AdminChildView.REPOS,
        openCreateModal: true,
      };
      element.maybeOpenCreateModal(params);
      assert.isTrue(modalOpen.called);
    });
  });

  suite('list with 25 repos', () => {
    setup(async () => {
      repos = createRepoList('test', 25);
      stubRestApi('getRepos').returns(Promise.resolve(repos));
      await element._paramsChanged();
      await element.updateComplete;
    });

    test('shownRepos', () => {
      const table = queryAndAssert(element, 'table');
      const rows = table.querySelectorAll('tr.table');
      assert.equal(rows.length, element.reposPerPage);
    });
  });

  suite('filter', () => {
    let reposFiltered: ProjectInfoWithName[];

    setup(() => {
      repos = createRepoList('test', 25);
      reposFiltered = createRepoList('filter', 1);
    });

    test('_paramsChanged', async () => {
      const repoStub = stubRestApi('getRepos');
      repoStub.returns(Promise.resolve(repos));
      await search('test', 25);
      assert.isTrue(repoStub.calledOnceWith('test', 25, 25));
      const args: readonly unknown[] = repoStub.firstCall.args;
      assert.deepEqual(args, ['test', 25, 25, undefined, undefined, 'all']);
    });

    test('unfiltered repository list requests non-hidden repositories', async () => {
      const repoStub = stubRestApi('getRepos').resolves([]);
      await search('');
      assert.isTrue(repoStub.calledOnce);
      assert.deepEqual(repoStub.firstCall.args, [
        '',
        25,
        0,
        undefined,
        undefined,
        'all',
      ]);
    });

    test('latest repos requested are always set', async () => {
      const repoStub = stubRestApi('getRepos');
      const first = mockPromise<ProjectInfoWithName[]>();
      const second = mockPromise<ProjectInfoWithName[]>();
      repoStub.onFirstCall().returns(first);
      repoStub.onSecondCall().returns(second);

      element.filter = 'test';
      const oldRequest = element.getRepos();
      await waitUntil(() => repoStub.calledOnce);
      element.filter = 'filter';
      const newRequest = element.getRepos();

      second.resolve(reposFiltered);
      await newRequest;
      first.resolve(repos);
      await oldRequest;

      assert.deepEqual(element.repos, reposFiltered);
      assert.isFalse(element.loading);
    });

    test('ignores outdated responses when only the page changes', async () => {
      const repoStub = stubRestApi('getRepos');
      const first = mockPromise<ProjectInfoWithName[]>();
      const second = mockPromise<ProjectInfoWithName[]>();
      repoStub.onFirstCall().returns(first);
      repoStub.onSecondCall().returns(second);

      element.filter = 'test';
      element.offset = 0;
      const oldRequest = element.getRepos();
      await waitUntil(() => repoStub.calledOnce);
      element.offset = 25;
      const newRequest = element.getRepos();

      second.resolve(reposFiltered);
      await newRequest;
      first.resolve(repos);
      await oldRequest;

      assert.deepEqual(element.repos, reposFiltered);
      assert.equal(element.offset, 25);
      assert.isFalse(element.loading);
    });

    test('filter is case insensitive', async () => {
      const repoStub = stubRestApi('getRepos');
      const repos = [createRepo('aSDf', 0)];
      repoStub.withArgs('asdf', 25).returns(Promise.resolve(repos));

      element.filter = 'asdf';
      element.reposPerPage = 25;
      element.offset = 0;

      await element.getRepos();
      assert.equal(element.repos.length, 1);
    });

    test('display repos by query search', async () => {
      const repoStub = stubRestApi('getRepos');
      const repos = [createRepo('test', 0)];
      repoStub.withArgs('inname:test', 25).returns(Promise.resolve(repos));
      element.filter = 'inname:test';
      element.reposPerPage = 25;
      element.offset = 0;
      await element.getRepos();
      assert.equal(element.repos.length, 1);
    });
  });

  suite('repository search validation and status filters', () => {
    test('defaults to Non-hidden and offers all four status options', async () => {
      stubRestApi('getRepos').resolves([]);
      await search('');
      const select = queryAndAssert<MdOutlinedSelect>(
        element,
        '#repositoryStateFilter'
      );
      await select.updateComplete;
      assert.equal(select.value, 'all');
      assert.deepEqual(
        Array.from(
          select.querySelectorAll<MdSelectOption>('md-select-option')
        ).map(option => option.value),
        ['all', RepoState.ACTIVE, RepoState.READ_ONLY, RepoState.HIDDEN]
      );
      assert.deepEqual(parseRepoListFilter(), {
        name: '',
        status: 'all',
      });
      assert.deepEqual(parseRepoListFilter('test'), {
        name: 'test',
        status: 'all',
      });
    });

    suite('state predicate disabled', () => {
      setup(() => {
        const config = createServerInfo();
        testResolver(configModelToken).updateServerConfig({
          ...config,
          gerrit: {...config.gerrit, project_state_predicate_enabled: false},
        });
      });

      test('hides the status filter but keeps repository statuses visible', async () => {
        stubRestApi('getRepos').resolves([
          {...createRepo('readonly', 0), state: RepoState.READ_ONLY},
        ]);
        await search('');
        assert.isNotOk(query(element, '#repositoryStateFilter'));
        assert.equal(
          queryAndAssert(element, 'th.status').textContent?.trim(),
          'Status'
        );
        assert.equal(
          queryAndAssert(
            element,
            'td.status .repoStatus.readOnly'
          ).textContent?.trim(),
          'Read only'
        );
        const headerCount = queryAll(element, 'thead th').length;
        assert.equal(
          queryAndAssert(element, '#loading td').getAttribute('colspan'),
          String(headerCount)
        );
        for (const button of queryAll<MdOutlinedButton>(
          element,
          '.createChangeButton'
        )) {
          assert.isTrue(button.disabled);
        }
      });

      test('keeps status badges visible on mobile', async () => {
        const previousViewport = {
          width: window.innerWidth,
          height: window.innerHeight,
        };
        try {
          stubRestApi('getRepos').resolves([
            createRepo('active', 0),
            {...createRepo('readonly', 1), state: RepoState.READ_ONLY},
          ]);
          await search('');
          for (const width of [360, 300]) {
            await setViewport({width, height: 740});
            await waitUntil(() => !element.hasAttribute('desktop-layout'));
            await element.updateComplete;
            assert.isNotOk(query(element, '#repositoryStateFilter'));
            for (const status of ['active', 'readOnly']) {
              const badge = queryAndAssert<HTMLElement>(
                element,
                `td.status .repoStatus.${status}`
              );
              assert.isAbove(badge.getBoundingClientRect().width, 0);
              assert.isAbove(badge.getBoundingClientRect().height, 0);
            }
          }
        } finally {
          await setViewport(previousViewport);
        }
      });

      test('rejects state queries locally without calling getRepos', async () => {
        const repoStub = stubRestApi('getRepos').resolves([]);
        for (const filter of [
          'state:active',
          'state:read-only',
          'state:hidden',
          'STATE:ACTIVE',
          'name:test AND state:active',
          '-state:read-only',
          '(state:active OR state:read-only)',
          'state:',
        ]) {
          await search(filter);
          assert.isFalse(element.loading);
          assert.equal(
            queryAndAssert(element, '[role="alert"]').textContent?.trim(),
            'Filtering repositories by state is disabled on this Gerrit instance.'
          );
        }
        assert.isFalse(repoStub.called);
        await search('prefix:test');
        assert.isTrue(repoStub.calledOnce);
        assert.equal(repoStub.firstCall.args[5], 'all');
        assert.isNotOk(query(element, '[role="alert"]'));
      });

      test('ignores a saved status selection and does not send a state filter', async () => {
        const repoStub = stubRestApi('getRepos').resolves([]);
        await search('repo-status:READ_ONLY:description:test');
        assert.isTrue(repoStub.calledOnceWith('description:test', 25, 0));
        assert.equal(repoStub.firstCall.args[5], 'all');
        assert.isNotOk(query(element, '[role="alert"]'));
      });
    });

    test('waits for server config before requesting a state search', async () => {
      const configModel = testResolver(configModelToken);
      configModel.updateServerConfig(undefined);
      const repoStub = stubRestApi('getRepos').resolves([]);
      element.params = {...params, filter: 'state:active'};
      await element.updateComplete;
      assert.isFalse(repoStub.called);
      assert.isTrue(element.loading);
      const config = createServerInfo();
      configModel.updateServerConfig({
        ...config,
        gerrit: {...config.gerrit, project_state_predicate_enabled: false},
      });
      await waitUntil(() => !element.loading);
      await element.updateComplete;
      assert.isFalse(repoStub.called);
      assert.equal(
        queryAndAssert(element, '[role="alert"]').textContent?.trim(),
        'Filtering repositories by state is disabled on this Gerrit instance.'
      );
    });

    test('loads the latest route when server config becomes available', async () => {
      const configModel = testResolver(configModelToken);
      configModel.updateServerConfig(undefined);
      const repoStub = stubRestApi('getRepos').resolves([]);
      element.params = {...params, filter: 'state:active'};
      await element.updateComplete;
      element.params = {...params, filter: 'prefix:test', offset: 25};
      await element.updateComplete;
      assert.isFalse(repoStub.called);
      configModel.updateServerConfig(createServerInfo());
      await waitUntil(() => !element.loading);
      assert.isTrue(repoStub.calledOnceWith('prefix:test', 25, 25));
    });

    test('preserves support when an older server omits the flag', async () => {
      const config = createServerInfo();
      // Simulate an older server response that omits the required field.
      const gerrit = {...config.gerrit};
      Reflect.deleteProperty(gerrit, 'project_state_predicate_enabled');
      testResolver(configModelToken).updateServerConfig({...config, gerrit});
      const repoStub = stubRestApi('getRepos').resolves([]);
      await search('state:active');
      assert.isTrue(repoStub.calledOnce);
      assert.isOk(query(element, '#repositoryStateFilter'));
    });

    test('round-trips repository state filters', () => {
      for (const status of [
        'all' as const,
        RepoState.ACTIVE,
        RepoState.READ_ONLY,
        RepoState.HIDDEN,
      ]) {
        for (const name of [
          '',
          'test',
          'prefix:test',
          'repo-status:HIDDEN:test',
        ]) {
          assert.deepEqual(
            parseRepoListFilter(buildRepoListFilter(name, status)),
            {name, status}
          );
        }
      }
    });

    test('encodes explicit Active filters and restores the default filter', () => {
      assert.equal(
        buildRepoListFilter('test', RepoState.ACTIVE),
        'repo-status:ACTIVE:test'
      );
      assert.equal(buildRepoListFilter('test', 'all'), 'test');
      assert.deepEqual(parseRepoListFilter('repo-status:all:test'), {
        name: 'test',
        status: 'all',
      });
    });

    test('changing status preserves pending search text and resets pagination', async () => {
      stubRestApi('getRepos').resolves([]);
      await search('test', 25);
      const list = queryAndAssert<GrListView>(element, 'gr-list-view');
      await list.updateComplete;
      const select = queryAndAssert<MdOutlinedSelect>(
        element,
        '#repositoryStateFilter'
      );
      await select.updateComplete;
      const input = queryAndAssert<MdOutlinedTextField>(list, '#filterInput');
      await input.updateComplete;
      input.value = 'pending';
      input.dispatchEvent(new Event('input', {bubbles: true, composed: true}));
      select.value = RepoState.HIDDEN;
      select.dispatchEvent(
        new Event('change', {bubbles: true, composed: true})
      );
      const filter = buildRepoListFilter('pending', RepoState.HIDDEN);
      assert.equal(list.filter, filter);
      assert.isTrue(setUrl.calledOnce);
      assert.equal(
        setUrl.lastCall.args[0],
        `${list.path}/q/filter:${encodeURL(filter)}`
      );
      assert.equal(
        list.computeNavLink(1),
        `${list.path}/q/filter:${encodeURL(filter)},50`
      );
      await search(filter);
      await list.updateComplete;
      await select.updateComplete;
      await input.updateComplete;
      assert.equal(select.value, RepoState.HIDDEN);
      assert.equal(input.value, 'pending');
      setUrl.resetHistory();
      queryAndAssert(list, '.clearFilterButton').dispatchEvent(
        new MouseEvent('click', {bubbles: true, composed: true})
      );
      assert.equal(list.filter, 'repo-status:HIDDEN:');
      assert.isTrue(setUrl.calledOnce);
      assert.equal(
        setUrl.lastCall.args[0],
        `${list.path}/q/filter:${encodeURL('repo-status:HIDDEN:')}`
      );
    });

    test('passes the selected status and repository name separately', async () => {
      const repoStub = stubRestApi('getRepos').resolves(
        createRepoList('test', 1)
      );
      await search('repo-status:READ_ONLY:test', 25);
      assert.isTrue(repoStub.calledOnce);
      const args: readonly unknown[] = repoStub.firstCall.args;
      assert.deepEqual(args, [
        'test',
        25,
        25,
        undefined,
        undefined,
        RepoState.READ_ONLY,
      ]);
    });

    test('supports a prefix search with Hidden selected', async () => {
      const repoStub = stubRestApi('getRepos').resolves(
        createRepoList('test', 1)
      );
      await search('repo-status:HIDDEN:prefix:t');
      assert.isTrue(repoStub.calledOnceWith('prefix:t', 25, 0));
      const args: readonly unknown[] = repoStub.firstCall.args;
      assert.equal(args[5], RepoState.HIDDEN);
      assert.lengthOf(element.repos, 1);
      assert.isNotOk(query(element, '[role="alert"]'));
    });

    test('forwards state-only queries to the REST API', async () => {
      const repoStub = stubRestApi('getRepos').resolves([]);
      for (const filter of [
        'state:active',
        'state:read-only',
        'state:hidden',
      ]) {
        await search(`repo-status:HIDDEN:${filter}`);
        assert.isTrue(repoStub.lastCall.calledWith(filter, 25, 0));
        assert.isNotOk(query(element, '[role="alert"]'));
      }
      assert.equal(repoStub.callCount, 3);
      // The REST API implementation, not this component, resolves state precedence.
    });

    test('rejects invalid queries and recovers after a valid search', async () => {
      const repoStub = stubRestApi('getRepos').resolves(
        createRepoList('test', 1)
      );
      await search('unknown:test');
      assert.isFalse(repoStub.called);
      assert.isFalse(element.loading);
      assert.lengthOf(element.repos, 0);
      assert.equal(
        queryAndAssert(element, '[role="alert"]').textContent?.trim(),
        'Unsupported project search operator: unknown.'
      );

      await search('name:test');
      assert.isTrue(repoStub.calledOnceWith('name:test', 25, 0));
      assert.lengthOf(element.repos, 1);
      assert.isNotOk(query(element, '[role="alert"]'));
    });

    test('displays a server-side query error', async () => {
      stubRestApi('getRepos').callsFake(
        (
          _filter: string | undefined,
          _reposPerPage: number,
          _offset?: number,
          errFn?: ErrorCallback
        ) => {
          errFn?.(new Response('Invalid project query', {status: 400}));
          return Promise.resolve(undefined);
        }
      );
      await search('name:test');
      assert.equal(
        queryAndAssert(element, '[role="alert"]').textContent?.trim(),
        'Invalid project query'
      );
      assert.lengthOf(element.repos, 0);
    });

    test('renders an empty state when no repositories match', async () => {
      stubRestApi('getRepos').resolves([]);
      await search('missing');
      assert.equal(
        queryAndAssert(element, '.emptyRow td').textContent?.trim(),
        'No matching repositories found.'
      );
      assert.isNotOk(query(element, '[role="alert"]'));
    });
  });

  suite('validateRepoListQuery', () => {
    test('accepts plain names and supported search expressions', () => {
      for (const filter of [
        '',
        'test',
        'name:test',
        'prefix:t',
        'substring:test',
        'parent:All-Projects',
        'inname:test',
        'description:"test project"',
        'description:{test project}',
        'name:test AND (state:active OR state:read-only)',
        '-name:test',
        'is:visible',
        'limit:25',
        'state:hidden',
        'state:READ-ONLY',
      ]) {
        assert.isUndefined(validateRepoListQuery(filter), filter);
      }
    });

    test('does not confuse a literal state: value with a state operator', () => {
      for (const filter of [
        'description:"state:active"',
        'description:{state:active}',
        'description:state:active',
        'prefix:test',
      ]) {
        assert.isUndefined(validateRepoListQuery(filter, 'all', false), filter);
      }
    });

    test('rejects incomplete and unsupported search expressions', () => {
      const cases: [string, string][] = [
        [':', 'Enter a search operator before the colon, such as name:gerrit.'],
        ['unknown:test', 'Unsupported project search operator: unknown.'],
        ['name:', 'Enter a value for name:'],
        ['name:""', 'Enter a value for name:'],
        ['name:test:', 'Complete the value for name:'],
        ['(name:test', 'Complete the parentheses in the search query.'],
        ['name:test)', 'Check the parentheses in the search query.'],
        ['name:test AND', 'Complete the search expression.'],
        ['is:unknown', 'The supported is: value is visible.'],
        ['state:unknown', 'Use state:active, state:read-only or state:hidden.'],
        ['limit:abc', 'Enter a whole number for limit:.'],
      ];
      for (const [filter, error] of cases) {
        assert.equal(validateRepoListQuery(filter), error, filter);
      }
    });

    test('validates Hidden status searches', () => {
      for (const filter of [
        'name:test',
        'prefix:t',
        'substring:test',
        'state:hidden',
      ]) {
        assert.isUndefined(
          validateRepoListQuery(filter, RepoState.HIDDEN),
          filter
        );
      }
      assert.equal(
        validateRepoListQuery('description:test', RepoState.HIDDEN),
        'Hidden repositories support name:, prefix: and substring: searches only.'
      );
      assert.equal(
        validateRepoListQuery('name:test AND state:hidden'),
        'Use state:hidden on its own, or select Hidden from the status dropdown for a name search.'
      );
    });
  });

  suite('loading', () => {
    test('correct contents are displayed', async () => {
      assert.isTrue(element.loading);
      assert.equal(element.computeLoadingClass(element.loading), 'loading');
      assert.isTrue(
        queryAndAssert(element, '#loading').classList.contains('loading')
      );
      assert.equal(
        queryAndAssert(element, '#list').getAttribute('aria-busy'),
        'true'
      );

      element.loading = false;
      element.repos = createRepoList('test', 25);

      await element.updateComplete;
      assert.equal(element.computeLoadingClass(element.loading), '');
      assert.isFalse(
        queryAndAssert(element, '#loading').classList.contains('loading')
      );
      assert.equal(
        queryAndAssert(element, '#list').getAttribute('aria-busy'),
        'false'
      );
    });
  });

  suite('create new', () => {
    test('handleCreateClicked called when create-clicked fired', async () => {
      const handleCreateClickedStub = sinon.stub(
        element,
        'handleCreateClicked'
      );
      element.requestUpdate();
      await element.updateComplete;
      queryAndAssert<GrListView>(element, 'gr-list-view').dispatchEvent(
        new CustomEvent('create-clicked', {
          composed: true,
          bubbles: true,
        })
      );
      assert.isTrue(handleCreateClickedStub.called);
    });

    test('handleCreateClicked opens modal', () => {
      const openStub = sinon.stub(
        queryAndAssert<HTMLDialogElement>(element, '#createRepoModal'),
        'showModal'
      );
      element.handleCreateClicked();
      assert.isTrue(openStub.called);
    });

    test('handleCreateRepo called when confirm fired', () => {
      const handleCreateRepoStub = sinon.stub(element, 'handleCreateRepo');
      queryAndAssert<GrDialog>(element, '#createDialog').dispatchEvent(
        new CustomEvent('confirm', {
          composed: true,
          bubbles: false,
        })
      );
      assert.isTrue(handleCreateRepoStub.called);
    });

    test('handleCloseCreate called when cancel fired', () => {
      const handleCloseCreateStub = sinon.stub(element, 'handleCloseCreate');
      queryAndAssert<GrDialog>(element, '#createDialog').dispatchEvent(
        new CustomEvent('cancel', {
          composed: true,
          bubbles: false,
        })
      );
      assert.isTrue(handleCloseCreateStub.called);
    });
  });
});
