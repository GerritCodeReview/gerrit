/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import * as sinon from 'sinon';
import '../../../test/common-test-setup';
import './gr-repo-list';
import {GrRepoList, validateRepoListQuery} from './gr-repo-list';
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
import {ErrorCallback} from '../../../api/rest';
import {GerritView} from '../../../services/router/router-model';
import {GrDialog} from '../../shared/gr-dialog/gr-dialog';
import {GrListView} from '../../shared/gr-list-view/gr-list-view';
import {assert, fixture, html, waitUntil} from '@open-wc/testing';
import {setViewport} from '@web/test-runner-commands';
import type {MdAssistChip} from '@material/web/chips/assist-chip';
import type {MdOutlinedButton} from '@material/web/button/outlined-button';
import {AdminChildView, AdminViewState} from '../../../models/views/admin';
import {testResolver} from '../../../test/common-test-setup';
import {navigationToken} from '../../core/gr-navigation/gr-navigation';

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
    sinon.stub(testResolver(navigationToken), 'setUrl');
    element = await fixture(html`<gr-repo-list></gr-repo-list>`);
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

      const listView = queryAndAssert<GrListView>(element, 'gr-list-view');
      const buttons = queryAll<MdOutlinedButton>(element, 'md-outlined-button');
      const chips = queryAll<MdAssistChip>(element, 'md-assist-chip');
      await Promise.all([
        listView.updateComplete,
        ...Array.from(buttons, button => button.updateComplete),
        ...Array.from(chips, chip => chip.updateComplete),
      ]);
      await waitUntil(
        () =>
          listView.hasAttribute('desktop-layout') &&
          !listView.hasAttribute('compact-desktop-layout') &&
          Array.from(buttons).every(button =>
            button.hasAttribute('has-icon')
          ) &&
          Array.from(chips).every(
            chip => chip.hasAttribute('has-icon') && chip.tabIndex === 0
          )
      );
    });

    teardown(async () => {
      await setViewport(previousViewport);
    });

    test('render', () => {
      assert.shadowDom.equal(
        element,
        /* HTML */ `
          <gr-list-view desktop-layout="">
            <div class="pageHeading" slot="heading">
              <gr-icon aria-hidden="true" icon="folder"></gr-icon>
              <h1>Repositories</h1>
              <p>Browse and manage repositories.</p>
            </div>
            <md-outlined-button
              has-icon=""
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
                    <md-chip-set
                      aria-label="Repository browsers for test"
                      class="repositoryChips"
                    >
                      <md-assist-chip
                        class="repositoryChip"
                        data-aria-label="diffusion (opens in a new tab)"
                        has-icon=""
                        rel="noopener noreferrer"
                        tabindex="0"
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
                  </td>
                  <td class="changesLink" role="cell">
                    <md-chip-set
                      aria-label="Changes for test"
                      class="repositoryChips"
                    >
                      <md-assist-chip
                        class="repositoryChip"
                        data-aria-label="View all changes for test"
                        has-icon=""
                        label="View All"
                        tabindex="0"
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
                        class="createChangeButton"
                        data-aria-label="Create change for test"
                        has-icon=""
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
                  <td class="repositoryBrowser" data-empty="" role="cell">
                    <span class="emptyValue">—</span>
                  </td>
                  <td class="changesLink" role="cell">
                    <md-chip-set
                      aria-label="Changes for readonly"
                      class="repositoryChips"
                    >
                      <md-assist-chip
                        class="repositoryChip"
                        data-aria-label="View all changes for readonly"
                        has-icon=""
                        label="View All"
                        tabindex="0"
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
                        class="createChangeButton"
                        data-aria-label="Create change for readonly"
                        disabled=""
                        has-icon=""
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
        `
      );
    });

    test('renders repository browser and change links', () => {
      const chip = queryAndAssert<MdAssistChip>(
        element,
        'td.repositoryBrowser md-assist-chip'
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
      const buttons = queryAll<MdOutlinedButton>(
        element,
        '.createChangeButton'
      );
      assert.lengthOf(buttons, 3);
      assert.isFalse(buttons[0].disabled);
      assert.isTrue(buttons[1].disabled);
      assert.isTrue(buttons[2].disabled);
      assert.lengthOf(queryAll(element, '.repoStatus.active'), 1);
      assert.lengthOf(queryAll(element, '.repoStatus.readOnly'), 1);
      assert.lengthOf(queryAll(element, '.repoStatus.hidden'), 1);
    });

    test('keeps repository actions when switching to mobile', async () => {
      const button = queryAndAssert<MdOutlinedButton>(
        element,
        '.createChangeButton'
      );
      const chip = queryAndAssert<MdAssistChip>(
        element,
        'td.repositoryBrowser md-assist-chip'
      );
      const changes = queryAndAssert<MdAssistChip>(
        element,
        'td.changesLink md-assist-chip'
      );
      await setViewport({width: 360, height: 740});
      await waitUntil(() => !element.hasAttribute('desktop-layout'));
      await element.updateComplete;

      assert.strictEqual(
        queryAndAssert(element, '.createChangeButton'),
        button
      );
      assert.strictEqual(
        queryAndAssert(element, 'td.repositoryBrowser md-assist-chip'),
        chip
      );
      assert.strictEqual(
        queryAndAssert(element, 'td.changesLink md-assist-chip'),
        changes
      );
      assert.lengthOf(queryAll(element, '.createChangeButton'), 2);
      assert.lengthOf(queryAll(element, 'td.changesLink md-assist-chip'), 2);
      assert.equal(
        getComputedStyle(queryAndAssert(element, 'tr.table')).display,
        'flex'
      );
      assert.notEqual(getComputedStyle(button).display, 'none');
      assert.equal(
        getComputedStyle(
          queryAndAssert(element, 'td.repositoryBrowser[data-empty]')
        ).display,
        'none'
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

    test('latest repos requested are always set', async () => {
      const repoStub = stubRestApi('getRepos');
      const first = mockPromise<ProjectInfoWithName[]>();
      const second = mockPromise<ProjectInfoWithName[]>();
      repoStub.onFirstCall().returns(first);
      repoStub.onSecondCall().returns(second);

      element.filter = 'test';
      const oldRequest = element.getRepos();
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
