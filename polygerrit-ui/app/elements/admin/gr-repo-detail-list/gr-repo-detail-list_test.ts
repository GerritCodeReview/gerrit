/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import * as sinon from 'sinon';
import '../../../test/common-test-setup';
import './gr-repo-detail-list';
import {GrRepoDetailList} from './gr-repo-detail-list';
import {
  addListenerForTest,
  mockPromise,
  query,
  queryAll,
  queryAndAssert,
  stubFlags as stubExperimentFlags,
  stubRestApi,
} from '../../../test/test-utils';
import {
  BranchInfo,
  EmailAddress,
  GitRef,
  GroupId,
  GroupName,
  RepoAccessInfoMap,
  RepoName,
  TagInfo,
  Timestamp,
} from '../../../types/common';
import {GerritView} from '../../../services/router/router-model';
import {GrButton} from '../../shared/gr-button/gr-button';
import {PageErrorEvent} from '../../../types/events';
import {GrDialog} from '../../shared/gr-dialog/gr-dialog';
import {GrListView} from '../../shared/gr-list-view/gr-list-view';
import {assert, fixture, html, waitUntil} from '@open-wc/testing';
import {setViewport} from '@web/test-runner-commands';
import {type MdAssistChip} from '@material/web/chips/assist-chip';
import {type MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import {type LitElement} from 'lit';
import {ErrorCallback} from '../../../api/rest';
import {RepoDetailView} from '../../../models/views/repo';
import {testResolver} from '../../../test/common-test-setup';
import {navigationToken} from '../../core/gr-navigation/gr-navigation';
import {KnownExperimentId} from '../../../services/flags/flags';

function branchGenerator(counter: number) {
  return {
    ref: `refs/heads/test${counter}` as GitRef,
    revision: '9c9d08a438e55e52f33b608415e6dddd9b18550d',
    web_links: [
      {
        name: 'browse',
        url: `https://git.example.org/branch/test;refs/heads/test${counter}`,
      },
    ],
  };
}

function createBranchesList(n: number) {
  const branches = [];
  for (let i = 0; i < n; ++i) {
    branches.push(branchGenerator(i));
  }
  return branches;
}

function tagGenerator(counter: number) {
  return {
    ref: `refs/tags/test${counter}` as GitRef,
    revision: '9c9d08a438e55e52f33b608415e6dddd9b18550d',
    can_delete: false,
    web_links: [
      {
        name: 'browse',
        url: `https://git.example.org/tag/test;refs/tags/test${counter}`,
      },
    ],
    message: 'Annotated tag',
    tagger: {
      name: 'Test User',
      email: 'test.user@gmail.com' as EmailAddress,
      date: '2017-09-19 14:54:00.000000000' as Timestamp,
    },
  };
}

function createTagsList(n: number) {
  const tags = [];
  for (let i = 0; i < n; ++i) {
    tags.push(tagGenerator(i));
  }
  return tags;
}

suite('gr-repo-detail-list', () => {
  async function assertTableUsesPageScrolling(element: GrRepoDetailList) {
    const previousViewport = {
      width: window.innerWidth,
      height: window.innerHeight,
    };
    const previousWidth = element.style.width;
    try {
      // Leave room for the admin sidebar, including on compact desktops.
      element.style.width = 'calc(100% - 248px)';
      for (const width of [1280, 900]) {
        await setViewport({width, height: 600});
        const list = queryAndAssert<GrListView>(element, 'gr-list-view');
        await waitUntil(
          () =>
            element.hasAttribute('desktop-layout') &&
            list.hasAttribute('desktop-layout') &&
            element.hasAttribute('compact-desktop-layout') ===
              (width === 900) &&
            list.hasAttribute('compact-desktop-layout') === (width === 900)
        );
        await element.updateComplete;
        await list.updateComplete;
        await new Promise<void>(resolve =>
          requestAnimationFrame(() => resolve())
        );
        const surface = queryAndAssert<HTMLElement>(list, '.listSurface');
        const content = queryAndAssert<HTMLElement>(list, '.listContent');
        const table = queryAndAssert<HTMLTableElement>(element, '.genericList');
        assert.equal(getComputedStyle(surface).overflowY, 'clip');
        assert.equal(getComputedStyle(content).overflowY, 'visible');
        assert.equal(getComputedStyle(content).overflowX, 'visible');
        assert.isAtMost(
          table.getBoundingClientRect().width,
          content.clientWidth + 1
        );
        assert.isAtLeast(content.clientHeight, table.offsetHeight - 1);
        assert.isAbove(table.offsetHeight, 600);
      }
    } finally {
      element.style.width = previousWidth;
      await setViewport(previousViewport);
    }
  }

  async function assertCompactRowControls(element: GrRepoDetailList) {
    const previousViewport = {
      width: window.innerWidth,
      height: window.innerHeight,
    };
    try {
      for (const width of [1280, 360]) {
        await setViewport({width, height: 800});
        await waitUntil(
          () => element.hasAttribute('desktop-layout') === (width === 1280)
        );
        await element.updateComplete;
        const list = queryAndAssert<GrListView>(element, 'gr-list-view');
        await list.updateComplete;
        const chips = queryAll<MdAssistChip>(element, '.repositoryChip');
        assert.lengthOf(chips, 2);
        for (const chip of chips) await chip.updateComplete;
        const image = queryAndAssert<HTMLImageElement>(
          element,
          '.repositoryChip img'
        );
        const icon = queryAndAssert<HTMLElement>(
          element,
          '.repositoryChip gr-icon'
        );
        const imageBounds = image.getBoundingClientRect();
        const iconBounds = icon.getBoundingClientRect();
        assert.isAbove(imageBounds.width, 0);
        assert.closeTo(imageBounds.width, iconBounds.width, 1);
        assert.closeTo(imageBounds.height, iconBounds.height, 1);
        assert.equal(getComputedStyle(image).objectFit, 'contain');
        const buttons = queryAll<GrButton>(
          element,
          '.editBtn, .deleteButton:not([hidden])'
        );
        assert.lengthOf(
          buttons,
          element.detailType === RepoDetailView.BRANCHES ? 2 : 1
        );
        const heights = [];
        for (const button of buttons) {
          await button.updateComplete;
          const height = button.getBoundingClientRect().height;
          assert.isAbove(height, 0);
          heights.push(height);
        }
        for (const height of heights) {
          assert.closeTo(height, heights[0], 1);
        }
      }
    } finally {
      await setViewport(previousViewport);
    }
  }

  let layoutFlag: sinon.SinonStub<[string], boolean>;

  setup(() => {
    layoutFlag = stubExperimentFlags('isEnabled')
      .withArgs(KnownExperimentId.ADMIN_MODERN_LAYOUT)
      .returns(true);
  });

  suite('creation button visibility', () => {
    for (const {detail, loggedIn, canAdd, visible} of [
      {
        detail: RepoDetailView.BRANCHES,
        loggedIn: true,
        canAdd: true,
        visible: true,
      },
      {
        detail: RepoDetailView.BRANCHES,
        loggedIn: true,
        canAdd: false,
        visible: false,
      },
      {
        detail: RepoDetailView.BRANCHES,
        loggedIn: true,
        canAdd: undefined,
        visible: false,
      },
      {
        detail: RepoDetailView.BRANCHES,
        loggedIn: false,
        canAdd: true,
        visible: false,
      },
      {
        detail: RepoDetailView.TAGS,
        loggedIn: true,
        canAdd: undefined,
        visible: true,
      },
      {
        detail: RepoDetailView.TAGS,
        loggedIn: false,
        canAdd: undefined,
        visible: false,
      },
    ] as const) {
      test(`${detail}, logged in: ${loggedIn}, can_add: ${canAdd}`, async () => {
        stubRestApi('getRepoAccess').resolves({
          test: {
            revision: 'xxxx',
            local: {},
            owner_of: [],
            groups: {},
            config_web_links: [],
            can_add: canAdd,
          },
        });
        const element = await fixture<GrRepoDetailList>(
          html`<gr-repo-detail-list></gr-repo-detail-list>`
        );
        element.repo = 'test' as RepoName;
        element.detailType = detail;
        element.loggedIn = loggedIn;
        await element.determineRepoAccess(element.repo);
        await element.updateComplete;
        const list = queryAndAssert<GrListView>(element, 'gr-list-view');
        await list.updateComplete;
        assert.equal(
          queryAndAssert<HTMLElement>(list, '#createNew').hidden,
          !visible
        );
      });
    }
  });

  suite('Branches', () => {
    let element: GrRepoDetailList;
    let branches: BranchInfo[];

    setup(async () => {
      element = await fixture(
        html`<gr-repo-detail-list></gr-repo-detail-list>`
      );
      element.detailType = RepoDetailView.BRANCHES;
      sinon.stub(element, 'getLoggedIn').resolves(false);
      sinon.stub(testResolver(navigationToken), 'setUrl');
    });

    suite('list of repo branches', () => {
      setup(async () => {
        branches = [
          {
            ref: 'HEAD' as GitRef,
            revision: 'master',
          },
        ].concat(createBranchesList(25));
        stubRestApi('getRepoBranches').returns(Promise.resolve(branches));

        element.params = {
          view: GerritView.REPO,
          repo: 'test' as RepoName,
          detail: RepoDetailView.BRANCHES,
        };
        await element.updateComplete;
        await waitUntil(() => !element.loading);
        await element.updateComplete;
      });

      suite('rendering', () => {
        let previousViewport: {width: number; height: number};

        setup(async () => {
          previousViewport = {
            width: window.innerWidth,
            height: window.innerHeight,
          };
          await setViewport({width: 1280, height: 800});
          element.items = branches.slice(0, 2);
          await element.updateComplete;
          const list = queryAndAssert<GrListView>(element, 'gr-list-view');
          await waitUntil(
            () =>
              list.hasAttribute('desktop-layout') &&
              !list.hasAttribute('compact-desktop-layout') &&
              !list.hasAttribute('narrow-layout') &&
              !list.hasAttribute('very-narrow-layout')
          );
          await Promise.all(
            Array.from(
              queryAll<LitElement>(
                element,
                [
                  'gr-list-view',
                  'gr-button',
                  'gr-tooltip-content',
                  'gr-copy-clipboard',
                  'md-assist-chip',
                  'gr-dialog',
                  'gr-confirm-delete-item-dialog',
                  'gr-create-pointer-dialog',
                ].join(', ')
              ),
              child => child.updateComplete
            )
          );
          await new Promise<void>(resolve =>
            requestAnimationFrame(() => resolve())
          );
          await Promise.all(
            Array.from(
              queryAll<MdAssistChip>(element, 'md-assist-chip'),
              chip => chip.updateComplete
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
              <gr-list-view modern-layout="" desktop-layout="">
                <slot name="admin-heading" slot="mobile-heading"></slot>
                <slot name="admin-tabs" slot="after-heading"></slot>
                <div class="pageHeading" slot="heading">
                  <gr-icon
                    aria-hidden="true"
                    class="headingIcon"
                    icon="alt_route"
                  ></gr-icon>
                  <h1>Branches</h1>
                  <p>Browse and manage repository branches.</p>
                </div>
                <table
                  aria-busy="false"
                  aria-label="Branches"
                  class="branches genericList"
                  id="list"
                  role="table"
                >
                  <thead role="rowgroup">
                    <tr class="headerRow" role="row">
                      <th
                        class="name topHeader"
                        role="columnheader"
                        scope="col"
                      >
                        Name
                      </th>
                      <th
                        class="revision topHeader"
                        role="columnheader"
                        scope="col"
                      >
                        Revision
                      </th>
                      <th
                        class="repositoryBrowser topHeader"
                        role="columnheader"
                        scope="col"
                      >
                        Repository browser
                      </th>
                      <th
                        aria-label="Actions"
                        class="delete topHeader"
                        role="columnheader"
                        scope="col"
                      ></th>
                    </tr>
                  </thead>
                  <tbody role="rowgroup">
                    <tr class="table" role="row">
                      <td class="branches name" role="cell">
                        <div class="nameContent">
                          <gr-icon
                            aria-hidden="true"
                            class="referenceIcon"
                            icon="alt_route"
                          ></gr-icon>
                          <span class="refName">HEAD</span>
                          <gr-tooltip-content
                            class="defaultBranchTooltip"
                            has-tooltip=""
                            title="HEAD determines the default branch checked out when cloning this repository without specifying a branch."
                          >
                            <span
                              class="adminStatus defaultBranchLabel"
                              data-tone="positive"
                              ><gr-icon
                                class="adminStatusIcon"
                                icon="check"
                                aria-hidden="true"
                              ></gr-icon
                              >Default branch</span
                            >
                          </gr-tooltip-content>
                        </div>
                      </td>
                      <td
                        class="branches revision symbolicRevision"
                        role="cell"
                      >
                        <span class="fieldLabel">Branch</span>
                        <div class="revisionContent symbolic">
                          <code class="revisionValue revisionNoEditing"
                            >master</code
                          >
                        </div>
                      </td>
                      <td class="repositoryBrowser" data-empty="" role="cell">
                        <span class="placeholder">—</span>
                      </td>
                      <td class="delete" data-empty="" role="cell">
                        <gr-button
                          aria-disabled="false"
                          aria-label="Delete HEAD"
                          class="deleteButton rowAction"
                          data-index="0"
                          hidden=""
                          link=""
                          role="button"
                          tabindex="0"
                          touch-target="none"
                        >
                          <span class="rowActionContent">
                            <gr-icon aria-hidden="true" icon="delete"></gr-icon>
                            <span>Delete</span>
                          </span>
                        </gr-button>
                      </td>
                    </tr>
                    <tr class="table" data-actions="" role="row">
                      <td class="branches name" role="cell">
                        <div class="nameContent">
                          <gr-icon
                            aria-hidden="true"
                            class="referenceIcon"
                            icon="alt_route"
                          ></gr-icon>
                          <a
                            class="refName"
                            href="https://git.example.org/branch/test;refs/heads/test0"
                            >test0</a
                          >
                        </div>
                      </td>
                      <td class="branches revision" role="cell">
                        <span class="fieldLabel">Revision</span>
                        <div class="revisionContent">
                          <code class="revisionValue revisionNoEditing"
                            >9c9d08a438e55e52f33b608415e6dddd9b18550d</code
                          >
                          <gr-copy-clipboard
                            class="revisionCopy"
                            copytargetname="Revision"
                            hideinput=""
                          ></gr-copy-clipboard>
                        </div>
                      </td>
                      <td class="repositoryBrowser" role="cell">
                        <div
                          aria-label="Repository browsers for test0"
                          class="repositoryChips"
                          role="group"
                        >
                          <gr-tooltip-content title="">
                            <md-assist-chip
                              class="repositoryChip"
                              data-aria-label="browse (opens in a new tab)"
                              has-icon=""
                              rel="noopener noreferrer"
                              target="_blank"
                              touch-target="none"
                            >
                              <gr-icon
                                aria-hidden="true"
                                icon="open_in_new"
                                slot="icon"
                              ></gr-icon>
                            </md-assist-chip>
                          </gr-tooltip-content>
                        </div>
                      </td>
                      <td class="delete" data-empty="" role="cell">
                        <gr-button
                          aria-disabled="false"
                          aria-label="Delete test0"
                          class="deleteButton rowAction"
                          data-index="1"
                          hidden=""
                          link=""
                          role="button"
                          tabindex="0"
                          touch-target="none"
                        >
                          <span class="rowActionContent">
                            <gr-icon aria-hidden="true" icon="delete"></gr-icon>
                            <span>Delete</span>
                          </span>
                        </gr-button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </gr-list-view>
              <dialog id="modal" tabindex="-1">
                <gr-confirm-delete-item-dialog
                  admin-layout
                  class="confirmDialog"
                ></gr-confirm-delete-item-dialog>
              </dialog>
              <dialog id="createModal" tabindex="-1">
                <gr-dialog
                  admin-layout
                  confirm-label="Create"
                  disabled=""
                  id="createDialog"
                  role="dialog"
                >
                  <div class="header adminCreateDialogHeader" slot="header">
                    <gr-icon icon="add" aria-hidden="true"></gr-icon>
                    <div class="adminCreateDialogHeading">
                      <h2>Create Branch</h2>
                      <p>Create a branch in the repository.</p>
                    </div>
                  </div>
                  <div class="main" slot="main">
                    <gr-create-pointer-dialog
                      admin-layout
                      id="createNewModal"
                    ></gr-create-pointer-dialog>
                  </div>
                </gr-dialog>
              </dialog>
            `
          );
        });
      });

      test('uses page scrolling instead of a nested table scrollbar', async () => {
        await assertTableUsesPageScrolling(element);
      });

      test('test for branch in the list', () => {
        assert.equal(element.items![3].ref, 'refs/heads/test2');
      });

      test('test for web links in the branches list', () => {
        assert.equal(
          element.items![3].web_links![0].url,
          'https://git.example.org/branch/test;refs/heads/test2'
        );
      });

      test('keeps branch browser icons and row actions compact', async () => {
        element.isOwner = true;
        element.items = [
          {ref: 'HEAD' as GitRef, revision: 'master'},
          {
            ...branchGenerator(0),
            can_delete: true,
            web_links: [
              {
                name: 'Gitiles',
                url: 'https://example.com/ref',
                image_url: '/plugins/browser/icon.svg',
              },
              {name: 'Browse', url: 'https://example.com/other'},
            ],
          },
        ];
        await element.updateComplete;
        await assertCompactRowControls(element);
      });

      test('validates branch browser links and icons', async () => {
        element.items = [
          {
            ...branchGenerator(0),
            web_links: [
              {name: 'browse', url: 'javascript:void(0)'},
              {name: 'Blank', url: '   '},
            ],
          },
          {
            ...branchGenerator(1),
            web_links: [
              {
                name: 'browse',
                url: '  /plugins/browser/ref  ',
                image_url: 'javascript:void(0)',
              },
              {
                name: 'Other',
                url: 'https://example.com/ref',
                image_url: '  /plugins/browser/icon.svg  ',
              },
            ],
          },
        ];
        await element.updateComplete;
        const rows = queryAll<HTMLTableRowElement>(element, 'tr.table');
        assert.notExists(query(rows[0], 'a.refName'));
        assert.lengthOf(queryAll(rows[0], 'md-assist-chip'), 0);
        const browser = queryAndAssert(rows[0], 'td.repositoryBrowser');
        assert.isTrue(browser.hasAttribute('data-empty'));
        assert.isNull(browser.querySelector('.repositoryChips'));
        assert.equal(browser.querySelector('.placeholder')?.textContent, '—');
        assert.equal(
          queryAndAssert(rows[1], 'a.refName').getAttribute('href'),
          '/plugins/browser/ref'
        );
        const chips = queryAll<MdAssistChip>(rows[1], 'md-assist-chip');
        assert.lengthOf(chips, 2);
        assert.equal(chips[0].href, '/plugins/browser/ref');
        assert.isNull(chips[0].querySelector('img'));
        assert.equal(
          chips[0].querySelector('gr-icon')?.getAttribute('icon'),
          'open_in_new'
        );
        assert.equal(
          chips[1].querySelector('img')?.getAttribute('src'),
          '/plugins/browser/icon.svg'
        );
      });

      test('test for refs/heads/ being striped from ref', () => {
        assert.equal(
          element.stripRefs(element.items![3].ref, element.detailType),
          'test2'
        );
      });

      test('items', () => {
        assert.equal(queryAll<HTMLTableElement>(element, '.table').length, 25);
      });

      test('Edit HEAD button not admin', async () => {
        stubRestApi('getRepoAccess').resolves({
          test: {
            revision: 'xxxx',
            local: {},
            owner_of: [],
            groups: {},
            config_web_links: [],
            is_owner: false,
          },
        });
        await element.determineRepoAccess('test' as RepoName);
        await element.updateComplete;
        assert.isFalse(element.isOwner);
        assert.equal(
          queryAndAssert(element, '.symbolicRevision .revisionValue')
            .textContent,
          'master'
        );
        assert.notExists(query(element, '.editBtn'));
        assert.notExists(query(element, '.revisionEdit'));
      });

      test('Edit HEAD button admin', async () => {
        stubRestApi('getRepoAccess').resolves({
          test: {
            revision: 'xxxx',
            local: {},
            owner_of: [],
            groups: {},
            config_web_links: [],
            is_owner: true,
          },
        });
        const handleSaveRevisionStub = sinon.stub(
          element,
          'handleSaveRevision'
        );
        await element.determineRepoAccess('test' as RepoName);
        await element.updateComplete;
        assert.isTrue(element.isOwner);
        assert.lengthOf(queryAll(element, '.editBtn'), 1);
        assert.notExists(query(element, '.revisionEdit'));

        queryAndAssert<GrButton>(element, '.editBtn').click();
        await element.updateComplete;
        assert.isTrue(element.isEditing);
        assert.equal(element.revisedRef, 'master' as GitRef);
        assert.notExists(query(element, '.editBtn'));
        assert.exists(query(element, '.symbolicRevision .revisionValue'));
        assert.isTrue(
          queryAndAssert<HTMLDialogElement>(element, '#defaultBranchDialog')
            .open
        );
        const input = queryAndAssert<MdOutlinedTextField>(
          element,
          '.revisionEdit md-outlined-text-field'
        );
        const saveBtn = queryAndAssert<GrButton>(element, '.saveBtn');
        await input.updateComplete;
        assert.equal(input.value, 'master');
        assert.isTrue(saveBtn.disabled);

        input.value = '   ';
        input.dispatchEvent(
          new Event('input', {bubbles: true, composed: true})
        );
        await element.updateComplete;
        assert.isTrue(saveBtn.disabled);

        input.value = 'newRef';
        input.dispatchEvent(
          new Event('input', {bubbles: true, composed: true})
        );
        await element.updateComplete;
        assert.isFalse(saveBtn.disabled);
        assert.equal(element.revisedRef, 'newRef' as GitRef);
        saveBtn.click();
        assert.isTrue(handleSaveRevisionStub.calledOnceWithExactly(0));

        queryAndAssert<GrButton>(element, '.cancelBtn').click();
        await element.updateComplete;
        assert.isFalse(element.isEditing);
        assert.isUndefined(element.revisedRef);
        assert.notExists(query(element, '.revisionEdit'));
        assert.exists(query(element, '.editBtn'));
        assert.equal(
          queryAndAssert(element, '.symbolicRevision .revisionValue')
            .textContent,
          'master'
        );
      });

      test('only the symbolic HEAD reference is editable', async () => {
        element.isOwner = true;
        element.items = [
          {ref: 'HEAD' as GitRef, revision: 'master'},
          {ref: 'refs/heads/HEAD' as GitRef, revision: 'abc'},
        ];
        await element.updateComplete;
        const buttons = queryAll<GrButton>(element, '.editBtn');
        assert.lengthOf(buttons, 1);
        assert.equal(buttons[0].dataset['index'], '0');
      });

      test('renders revision copy and repository browser links', () => {
        const row = queryAll<HTMLTableRowElement>(element, 'tr.table')[1];
        assert.exists(query(row, 'gr-copy-clipboard.revisionCopy'));
        const chip = queryAndAssert<MdAssistChip>(row, 'md-assist-chip');
        assert.equal(chip.label, 'browse');
        assert.equal(chip.href, branches[1].web_links![0].url);
        assert.notExists(query(element, '.symbolicRevision gr-copy-clipboard'));
      });

      test('only deletable branches open the delete dialog', async () => {
        element.items = [
          {...branchGenerator(0), can_delete: false},
          {...branchGenerator(1), can_delete: true},
        ];
        await element.updateComplete;
        const modal = queryAndAssert<HTMLDialogElement>(element, '#modal');
        const open = sinon.stub(modal, 'showModal');
        const buttons = queryAll<GrButton>(element, '.deleteButton');
        assert.isTrue(buttons[0].hidden);
        assert.isFalse(buttons[1].hidden);
        buttons[0].click();
        assert.isFalse(open.called);
        buttons[1].click();
        assert.isTrue(open.calledOnce);
        assert.equal(element.refName, 'test1' as GitRef);
      });

      test('handleSaveRevision with invalid rev', async () => {
        element.isOwner = true;
        element.isEditing = true;
        element.revisedRef = 'newRef' as GitRef;
        const saveStub = stubRestApi('setRepoHead').returns(
          Promise.resolve({
            status: 400,
          } as Response)
        );

        await element.handleSaveRevision(0);
        assert.isTrue(
          saveStub.calledOnceWithExactly('test' as RepoName, 'newRef' as GitRef)
        );
        assert.isTrue(element.isEditing);
        assert.equal(element.revisedRef, 'newRef' as GitRef);
      });

      test('handleSaveRevision with valid rev', async () => {
        element.isOwner = true;
        element.isEditing = true;
        element.revisedRef = 'newRef' as GitRef;
        const saveStub = stubRestApi('setRepoHead').returns(
          Promise.resolve({
            status: 200,
          } as Response)
        );

        await element.handleSaveRevision(0);
        assert.isTrue(
          saveStub.calledOnceWithExactly('test' as RepoName, 'newRef' as GitRef)
        );
        assert.isFalse(element.isEditing);
        assert.isUndefined(element.revisedRef);
        assert.equal(element.items![0].revision, 'newRef');
      });

      test('test computeItemName', () => {
        assert.deepEqual(
          element.computeItemName(RepoDetailView.BRANCHES),
          'Branch'
        );
        assert.deepEqual(element.computeItemName(RepoDetailView.TAGS), 'Tag');
      });
    });

    suite('list with 25 branches', () => {
      setup(async () => {
        branches = createBranchesList(25);
        stubRestApi('getRepoBranches').returns(Promise.resolve(branches));

        element.params = {
          view: GerritView.REPO,
          repo: 'test' as RepoName,
          detail: RepoDetailView.BRANCHES,
        };

        await element.updateComplete;
        await waitUntil(() => !element.loading);
        await element.updateComplete;
      });

      test('items', () => {
        assert.equal(queryAll<HTMLTableElement>(element, '.table').length, 25);
      });
    });

    suite('filter', () => {
      test('paramsChanged', async () => {
        const stub = stubRestApi('getRepoBranches').returns(
          Promise.resolve(createBranchesList(1))
        );
        element.params = {
          view: GerritView.REPO,
          repo: 'test' as RepoName,
          detail: RepoDetailView.BRANCHES,
          filter: 'test',
          offset: 25,
        };
        await element.updateComplete;
        await waitUntil(() => !element.loading);
        assert.equal(stub.lastCall.args[0], 'test');
        assert.equal(stub.lastCall.args[1], 'test');
        assert.equal(stub.lastCall.args[2], 25);
        assert.equal(stub.lastCall.args[3], 25);
      });
    });

    suite('request states', () => {
      test('shows loading and empty results', async () => {
        const pending = mockPromise<BranchInfo[]>();
        stubRestApi('getRepoBranches').returns(pending);
        element.params = {
          view: GerritView.REPO,
          repo: 'test' as RepoName,
          detail: RepoDetailView.BRANCHES,
          filter: 'missing',
        };
        await element.updateComplete;
        assert.exists(query(element, '#loading'));
        assert.equal(
          queryAndAssert(element, '#list').getAttribute('aria-busy'),
          'true'
        );
        pending.resolve([]);
        await waitUntil(() => !element.loading);
        await element.updateComplete;
        assert.notExists(query(element, '#loading'));
        assert.equal(
          queryAndAssert(element, '.emptyRow td').textContent?.trim(),
          'No matching branches found.'
        );
      });

      test('ignores outdated branch requests', async () => {
        const first = mockPromise<BranchInfo[]>();
        const second = mockPromise<BranchInfo[]>();
        const stub = stubRestApi('getRepoBranches');
        stub.onFirstCall().returns(first);
        stub.onSecondCall().returns(second);
        element.params = {
          view: GerritView.REPO,
          repo: 'test' as RepoName,
          detail: RepoDetailView.BRANCHES,
          offset: 0,
        };
        await element.updateComplete;
        element.params = {
          view: GerritView.REPO,
          repo: 'test' as RepoName,
          detail: RepoDetailView.BRANCHES,
          offset: 25,
        };
        await element.updateComplete;
        assert.isTrue(stub.calledTwice);
        first.resolve(createBranchesList(2));
        await first;
        await element.updateComplete;
        assert.isTrue(element.loading);
        assert.deepEqual(element.items, []);
        const latest = [branchGenerator(25)];
        second.resolve(latest);
        await waitUntil(() => !element.loading);
        await element.updateComplete;
        assert.deepEqual(element.items, latest);
      });
    });

    suite('404', () => {
      test('fires page-error', async () => {
        const response = {status: 404} as Response;
        stubRestApi('getRepoBranches').callsFake(
          (
            _filter: string | undefined,
            _repo: RepoName | undefined,
            _itemsPerPage: number,
            _offset?: number,
            errFn?: ErrorCallback
          ) => {
            if (errFn !== undefined) {
              errFn(response);
            }
            return Promise.resolve([]);
          }
        );

        const promise = mockPromise();
        addListenerForTest(document, 'page-error', e => {
          assert.deepEqual((e as PageErrorEvent).detail.response, response);
          promise.resolve();
        });

        element.params = {
          view: GerritView.REPO,
          repo: 'test' as RepoName,
          detail: RepoDetailView.BRANCHES,
          filter: 'test',
          offset: 25,
        };
        await element.updateComplete;
        await promise;
        await waitUntil(() => !element.loading);
      });
    });
  });

  suite('Tags', () => {
    let element: GrRepoDetailList;
    let tags: TagInfo[];

    setup(async () => {
      element = await fixture(
        html`<gr-repo-detail-list></gr-repo-detail-list>`
      );
      element.detailType = RepoDetailView.TAGS;
      sinon.stub(element, 'getLoggedIn').resolves(false);
      sinon.stub(testResolver(navigationToken), 'setUrl');
    });

    suite('list of repo tags', () => {
      setup(async () => {
        tags = createTagsList(26);
        stubRestApi('getRepoTags').returns(Promise.resolve(tags));

        element.params = {
          view: GerritView.REPO,
          repo: 'test' as RepoName,
          detail: RepoDetailView.TAGS,
        };

        await element.updateComplete;
        await waitUntil(() => !element.loading);
        await element.updateComplete;
      });

      test('uses page scrolling instead of a nested table scrollbar', async () => {
        await assertTableUsesPageScrolling(element);
      });

      test('test for tag in the list', async () => {
        assert.equal(element.items![2].ref, 'refs/tags/test2');
      });

      test('test for tag message in the list', async () => {
        assert.equal((element.items as TagInfo[])[2].message, 'Annotated tag');
      });

      test('test for tagger in the tag list', async () => {
        const tagger = {
          name: 'Test User',
          email: 'test.user@gmail.com' as EmailAddress,
          date: '2017-09-19 14:54:00.000000000' as Timestamp,
        };

        assert.deepEqual((element.items as TagInfo[])[2].tagger, tagger);
      });

      test('test for web links in the tags list', async () => {
        assert.equal(
          element.items![2].web_links![0].url,
          'https://git.example.org/tag/test;refs/tags/test2'
        );
      });

      test('keeps tag browser icons and row actions compact', async () => {
        queryAndAssert(element, 'gr-icon.headingIcon[icon="sell"]');
        element.items = [
          {
            ...tagGenerator(0),
            can_delete: true,
            web_links: [
              {
                name: 'Gitiles',
                url: 'https://example.com/ref',
                image_url: '/plugins/browser/icon.svg',
              },
              {name: 'Browse', url: 'https://example.com/other'},
            ],
          },
        ];
        await element.updateComplete;
        await assertCompactRowControls(element);
      });

      test('validates tag browser links and icons', async () => {
        element.items = [
          {
            ...tagGenerator(0),
            web_links: [
              {name: 'browse', url: 'javascript:void(0)'},
              {name: 'Blank', url: '   '},
            ],
          },
          {
            ...tagGenerator(1),
            web_links: [
              {
                name: 'browse',
                url: '  /plugins/browser/ref  ',
                image_url: 'javascript:void(0)',
              },
              {
                name: 'Other',
                url: 'https://example.com/ref',
                image_url: '  /plugins/browser/icon.svg  ',
              },
            ],
          },
        ];
        await element.updateComplete;
        const rows = queryAll<HTMLTableRowElement>(element, 'tr.table');
        assert.notExists(query(rows[0], 'a.refName'));
        assert.lengthOf(queryAll(rows[0], 'md-assist-chip'), 0);
        const browser = queryAndAssert(rows[0], 'td.repositoryBrowser');
        assert.isTrue(browser.hasAttribute('data-empty'));
        assert.isNull(browser.querySelector('.repositoryChips'));
        assert.equal(browser.querySelector('.placeholder')?.textContent, '—');
        assert.equal(
          queryAndAssert(rows[1], 'a.refName').getAttribute('href'),
          '/plugins/browser/ref'
        );
        const chips = queryAll<MdAssistChip>(rows[1], 'md-assist-chip');
        assert.lengthOf(chips, 2);
        assert.equal(chips[0].href, '/plugins/browser/ref');
        assert.isNull(chips[0].querySelector('img'));
        assert.equal(
          chips[0].querySelector('gr-icon')?.getAttribute('icon'),
          'open_in_new'
        );
        assert.equal(
          chips[1].querySelector('img')?.getAttribute('src'),
          '/plugins/browser/icon.svg'
        );
      });

      test('test for refs/tags/ being striped from ref', async () => {
        assert.equal(
          element.stripRefs(element.items![2].ref, element.detailType),
          'test2'
        );
      });

      test('renders tag messages without PGP signatures', async () => {
        element.items = [
          {
            ...tagGenerator(0),
            message: 'Annotated tag\n-----BEGIN PGP SIGNATURE-----\nsignature',
          },
          {
            ref: 'refs/tags/lightweight' as GitRef,
            revision: 'abc',
            can_delete: false,
          },
        ];
        await element.updateComplete;
        const rows = queryAll<HTMLTableRowElement>(element, 'tr.table');
        assert.equal(
          queryAndAssert(rows[0], '.messageText').textContent,
          'Annotated tag'
        );
        assert.exists(query(rows[0], '.taggerDetails gr-account-label'));
        assert.exists(query(rows[0], '.taggerDate gr-date-formatter'));
        assert.equal(
          queryAndAssert(rows[1], '.message .placeholder').textContent,
          '—'
        );
        assert.equal(
          queryAndAssert(rows[1], '.tagger .placeholder').textContent,
          '—'
        );
        assert.notExists(query(element, '.editBtn'));
      });

      test('items', () => {
        const table = queryAndAssert(element, 'table');
        const rows = table.querySelectorAll('tr.table');
        assert.equal(rows.length, element.itemsPerPage);
      });
    });

    suite('list with 25 tags', () => {
      setup(async () => {
        tags = createTagsList(25);
        stubRestApi('getRepoTags').returns(Promise.resolve(tags));

        element.params = {
          view: GerritView.REPO,
          repo: 'test' as RepoName,
          detail: RepoDetailView.TAGS,
        };

        await element.updateComplete;
        await waitUntil(() => !element.loading);
        await element.updateComplete;
      });

      test('items', () => {
        const table = queryAndAssert(element, 'table');
        const rows = table.querySelectorAll('tr.table');
        assert.equal(rows.length, element.itemsPerPage);
      });
    });

    suite('filter', () => {
      test('paramsChanged', async () => {
        const stub = stubRestApi('getRepoTags').resolves(createTagsList(1));
        element.params = {
          view: GerritView.REPO,
          repo: 'test' as RepoName,
          detail: RepoDetailView.TAGS,
          filter: 'test',
          offset: 25,
        };
        await element.updateComplete;
        await waitUntil(() => !element.loading);
        assert.equal(stub.lastCall.args[0], 'test');
        assert.equal(stub.lastCall.args[1], 'test');
        assert.equal(stub.lastCall.args[2], 25);
        assert.equal(stub.lastCall.args[3], 25);
      });
    });

    suite('create new', () => {
      setup(async () => {
        stubRestApi('getRepoTags').resolves(createTagsList(3));

        element.params = {
          view: GerritView.REPO,
          repo: 'test' as RepoName,
          detail: RepoDetailView.TAGS,
        };
        await element.updateComplete;
        await waitUntil(() => !element.loading);
        await element.updateComplete;
      });

      test('handleCreateClicked called when create-click fired', () => {
        const handleCreateClickedStub = sinon.stub(
          element,
          'handleCreateClicked'
        );
        queryAndAssert<GrListView>(element, 'gr-list-view').dispatchEvent(
          new CustomEvent('create-clicked', {
            composed: true,
            bubbles: true,
          })
        );
        assert.isTrue(handleCreateClickedStub.called);
      });

      test('handleCreateClicked opens modal', () => {
        queryAndAssert<HTMLDialogElement>(element, '#createModal');
        const openStub = sinon.stub(
          queryAndAssert<HTMLDialogElement>(element, '#createModal'),
          'showModal'
        );
        element.handleCreateClicked();
        assert.isTrue(openStub.called);
      });

      test('handleCreateItem called when confirm fired', () => {
        const handleCreateItemStub = sinon.stub(element, 'handleCreateItem');
        queryAndAssert<GrDialog>(element, '#createDialog').dispatchEvent(
          new CustomEvent('confirm', {
            composed: true,
            bubbles: true,
          })
        );
        assert.isTrue(handleCreateItemStub.called);
      });

      test('handleCloseCreate called when cancel fired', () => {
        const handleCloseCreateStub = sinon.stub(element, 'handleCloseCreate');
        queryAndAssert<GrDialog>(element, '#createDialog').dispatchEvent(
          new CustomEvent('cancel', {
            composed: true,
            bubbles: true,
          })
        );
        assert.isTrue(handleCloseCreateStub.called);
      });
    });

    suite('404', () => {
      test('fires page-error', async () => {
        const response = {status: 404} as Response;
        stubRestApi('getRepoTags').callsFake(
          (
            _filter: string | undefined,
            _repo: RepoName | undefined,
            _itemsPerPage: number,
            _offset?: number,
            errFn?: ErrorCallback
          ) => {
            if (errFn !== undefined) {
              errFn(response);
            }
            return Promise.resolve([]);
          }
        );

        const promise = mockPromise();
        addListenerForTest(document, 'page-error', e => {
          assert.deepEqual((e as PageErrorEvent).detail.response, response);
          promise.resolve();
        });

        element.params = {
          view: GerritView.REPO,
          repo: 'test' as RepoName,
          detail: RepoDetailView.TAGS,
          filter: 'test',
          offset: 25,
        };
        await element.updateComplete;
        await promise;
        await waitUntil(() => !element.loading);
      });
    });

    test('computeItemName', () => {
      assert.equal(element.computeItemName(RepoDetailView.BRANCHES), 'Branch');
      assert.equal(element.computeItemName(RepoDetailView.TAGS), 'Tag');
    });
  });

  suite('legacy layout', () => {
    setup(() => {
      layoutFlag.returns(false);
    });

    function branchGenerator(counter: number) {
      return {
        ref: `refs/heads/test${counter}` as GitRef,
        revision: '9c9d08a438e55e52f33b608415e6dddd9b18550d',
        web_links: [
          {
            name: 'browse',
            url: `https://git.example.org/branch/test;refs/heads/test${counter}`,
          },
        ],
      };
    }

    function createBranchesList(n: number) {
      const branches = [];
      for (let i = 0; i < n; ++i) {
        branches.push(branchGenerator(i));
      }
      return branches;
    }

    function tagGenerator(counter: number) {
      return {
        ref: `refs/tags/test${counter}` as GitRef,
        revision: '9c9d08a438e55e52f33b608415e6dddd9b18550d',
        can_delete: false,
        web_links: [
          {
            name: 'browse',
            url: `https://git.example.org/tag/test;refs/tags/test${counter}`,
          },
        ],
        message: 'Annotated tag',
        tagger: {
          name: 'Test User',
          email: 'test.user@gmail.com' as EmailAddress,
          date: '2017-09-19 14:54:00.000000000' as Timestamp,
        },
      };
    }

    function createTagsList(n: number) {
      const tags = [];
      for (let i = 0; i < n; ++i) {
        tags.push(tagGenerator(i));
      }
      return tags;
    }

    suite('creation button visibility', () => {
      for (const {detail, loggedIn, canAdd, visible} of [
        {
          detail: RepoDetailView.BRANCHES,
          loggedIn: true,
          canAdd: true,
          visible: true,
        },
        {
          detail: RepoDetailView.BRANCHES,
          loggedIn: true,
          canAdd: false,
          visible: false,
        },
        {
          detail: RepoDetailView.BRANCHES,
          loggedIn: true,
          canAdd: undefined,
          visible: false,
        },
        {
          detail: RepoDetailView.BRANCHES,
          loggedIn: false,
          canAdd: true,
          visible: false,
        },
        {
          detail: RepoDetailView.TAGS,
          loggedIn: true,
          canAdd: undefined,
          visible: true,
        },
        {
          detail: RepoDetailView.TAGS,
          loggedIn: false,
          canAdd: undefined,
          visible: false,
        },
      ] as const) {
        test(`${detail}, logged in: ${loggedIn}, can_add: ${canAdd}`, async () => {
          stubRestApi('getRepoAccess').resolves({
            test: {
              revision: 'xxxx',
              local: {},
              owner_of: [],
              groups: {},
              config_web_links: [],
              can_add: canAdd,
            },
          });
          const element = await fixture<GrRepoDetailList>(
            html`<gr-repo-detail-list></gr-repo-detail-list>`
          );
          element.repo = 'test' as RepoName;
          element.detailType = detail;
          element.loggedIn = loggedIn;
          await element.determineRepoAccess(element.repo);
          await element.updateComplete;
          const list = queryAndAssert<GrListView>(element, 'gr-list-view');
          await list.updateComplete;
          assert.equal(
            queryAndAssert<GrButton>(list, '#createNew').hidden,
            !visible
          );
        });
      }
    });

    suite('Branches', () => {
      let element: GrRepoDetailList;
      let branches: BranchInfo[];

      setup(async () => {
        element = await fixture(
          html`<gr-repo-detail-list></gr-repo-detail-list>`
        );
        element.detailType = RepoDetailView.BRANCHES;
        sinon.stub(testResolver(navigationToken), 'setUrl');
      });

      suite('list of repo branches', () => {
        setup(async () => {
          branches = [
            {
              ref: 'HEAD' as GitRef,
              revision: 'master',
            },
          ].concat(createBranchesList(25));
          stubRestApi('getRepoBranches').returns(Promise.resolve(branches));

          element.params = {
            view: GerritView.REPO,
            repo: 'test' as RepoName,
            detail: RepoDetailView.BRANCHES,
          };
          await element.legacyParamsChanged();
          await element.updateComplete;
        });

        test('render', () => {
          assert.shadowDom.equal(
            element,
            /* HTML */ `
              <gr-list-view>
                <table class="genericList gr-form-styles" id="list">
                  <tbody>
                    <tr class="headerRow">
                      <th class="name topHeader">Name</th>
                      <th class="revision topHeader">Revision</th>
                      <th class="hideItem message topHeader">Message</th>
                      <th class="hideItem tagger topHeader">Tagger</th>
                      <th class="repositoryBrowser topHeader">
                        Repository Browser
                      </th>
                      <th class="delete topHeader"></th>
                    </tr>
                    <tr class="loadingMsg" id="loading">
                      <td>Loading...</td>
                    </tr>
                  </tbody>
                  <tbody>
                    <tr class="table">
                      <td class="branches name">
                        <a> HEAD </a>
                      </td>
                      <td class="branches revision">
                        <span class="revisionNoEditing"> master </span>
                        <span class="revisionEdit">
                          <span class="revisionWithEditing"> master </span>
                          <gr-button
                            aria-disabled="false"
                            class="editBtn"
                            data-index="0"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Edit
                          </gr-button>
                          <md-outlined-text-field
                            autocomplete=""
                            class="editItem showBlueFocusBorder"
                            inputmode=""
                            type="text"
                          >
                          </md-outlined-text-field>
                          <gr-button
                            aria-disabled="false"
                            class="cancelBtn editItem"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Cancel
                          </gr-button>
                          <gr-button
                            aria-disabled="true"
                            class="editItem saveBtn"
                            data-index="0"
                            disabled=""
                            link=""
                            role="button"
                            tabindex="-1"
                          >
                            Save
                          </gr-button>
                        </span>
                      </td>
                      <td class="hideItem message"></td>
                      <td class="hideItem tagger"></td>
                      <td class="repositoryBrowser"></td>
                      <td class="delete">
                        <gr-button
                          aria-disabled="false"
                          class="deleteButton"
                          data-index="0"
                          link=""
                          role="button"
                          tabindex="0"
                        >
                          Delete
                        </gr-button>
                      </td>
                    </tr>
                    <tr class="table">
                      <td class="branches name">
                        <a
                          href="https://git.example.org/branch/test;refs/heads/test0"
                        >
                          test0
                        </a>
                      </td>
                      <td class="branches revision">
                        <span class="revisionNoEditing">
                          9c9d08a438e55e52f33b608415e6dddd9b18550d
                        </span>
                        <span class="revisionEdit">
                          <span class="revisionWithEditing">
                            9c9d08a438e55e52f33b608415e6dddd9b18550d
                          </span>
                          <gr-button
                            aria-disabled="false"
                            class="editBtn"
                            data-index="1"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Edit
                          </gr-button>
                          <md-outlined-text-field
                            autocomplete=""
                            class="editItem showBlueFocusBorder"
                            inputmode=""
                            type="text"
                          >
                          </md-outlined-text-field>
                          <gr-button
                            aria-disabled="false"
                            class="cancelBtn editItem"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Cancel
                          </gr-button>
                          <gr-button
                            aria-disabled="true"
                            class="editItem saveBtn"
                            data-index="1"
                            disabled=""
                            link=""
                            role="button"
                            tabindex="-1"
                          >
                            Save
                          </gr-button>
                        </span>
                      </td>
                      <td class="hideItem message"></td>
                      <td class="hideItem tagger"></td>
                      <td class="repositoryBrowser">
                        <gr-weblink imageandtext=""> </gr-weblink>
                      </td>
                      <td class="delete">
                        <gr-button
                          aria-disabled="false"
                          class="deleteButton"
                          data-index="1"
                          link=""
                          role="button"
                          tabindex="0"
                        >
                          Delete
                        </gr-button>
                      </td>
                    </tr>
                    <tr class="table">
                      <td class="branches name">
                        <a
                          href="https://git.example.org/branch/test;refs/heads/test1"
                        >
                          test1
                        </a>
                      </td>
                      <td class="branches revision">
                        <span class="revisionNoEditing">
                          9c9d08a438e55e52f33b608415e6dddd9b18550d
                        </span>
                        <span class="revisionEdit">
                          <span class="revisionWithEditing">
                            9c9d08a438e55e52f33b608415e6dddd9b18550d
                          </span>
                          <gr-button
                            aria-disabled="false"
                            class="editBtn"
                            data-index="2"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Edit
                          </gr-button>
                          <md-outlined-text-field
                            autocomplete=""
                            class="editItem showBlueFocusBorder"
                            inputmode=""
                            type="text"
                          >
                          </md-outlined-text-field>
                          <gr-button
                            aria-disabled="false"
                            class="cancelBtn editItem"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Cancel
                          </gr-button>
                          <gr-button
                            aria-disabled="true"
                            class="editItem saveBtn"
                            data-index="2"
                            disabled=""
                            link=""
                            role="button"
                            tabindex="-1"
                          >
                            Save
                          </gr-button>
                        </span>
                      </td>
                      <td class="hideItem message"></td>
                      <td class="hideItem tagger"></td>
                      <td class="repositoryBrowser">
                        <gr-weblink imageandtext=""> </gr-weblink>
                      </td>
                      <td class="delete">
                        <gr-button
                          aria-disabled="false"
                          class="deleteButton"
                          data-index="2"
                          link=""
                          role="button"
                          tabindex="0"
                        >
                          Delete
                        </gr-button>
                      </td>
                    </tr>
                    <tr class="table">
                      <td class="branches name">
                        <a
                          href="https://git.example.org/branch/test;refs/heads/test2"
                        >
                          test2
                        </a>
                      </td>
                      <td class="branches revision">
                        <span class="revisionNoEditing">
                          9c9d08a438e55e52f33b608415e6dddd9b18550d
                        </span>
                        <span class="revisionEdit">
                          <span class="revisionWithEditing">
                            9c9d08a438e55e52f33b608415e6dddd9b18550d
                          </span>
                          <gr-button
                            aria-disabled="false"
                            class="editBtn"
                            data-index="3"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Edit
                          </gr-button>
                          <md-outlined-text-field
                            autocomplete=""
                            class="editItem showBlueFocusBorder"
                            inputmode=""
                            type="text"
                          >
                          </md-outlined-text-field>
                          <gr-button
                            aria-disabled="false"
                            class="cancelBtn editItem"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Cancel
                          </gr-button>
                          <gr-button
                            aria-disabled="true"
                            class="editItem saveBtn"
                            data-index="3"
                            disabled=""
                            link=""
                            role="button"
                            tabindex="-1"
                          >
                            Save
                          </gr-button>
                        </span>
                      </td>
                      <td class="hideItem message"></td>
                      <td class="hideItem tagger"></td>
                      <td class="repositoryBrowser">
                        <gr-weblink imageandtext=""> </gr-weblink>
                      </td>
                      <td class="delete">
                        <gr-button
                          aria-disabled="false"
                          class="deleteButton"
                          data-index="3"
                          link=""
                          role="button"
                          tabindex="0"
                        >
                          Delete
                        </gr-button>
                      </td>
                    </tr>
                    <tr class="table">
                      <td class="branches name">
                        <a
                          href="https://git.example.org/branch/test;refs/heads/test3"
                        >
                          test3
                        </a>
                      </td>
                      <td class="branches revision">
                        <span class="revisionNoEditing">
                          9c9d08a438e55e52f33b608415e6dddd9b18550d
                        </span>
                        <span class="revisionEdit">
                          <span class="revisionWithEditing">
                            9c9d08a438e55e52f33b608415e6dddd9b18550d
                          </span>
                          <gr-button
                            aria-disabled="false"
                            class="editBtn"
                            data-index="4"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Edit
                          </gr-button>
                          <md-outlined-text-field
                            autocomplete=""
                            class="editItem showBlueFocusBorder"
                            inputmode=""
                            type="text"
                          >
                          </md-outlined-text-field>
                          <gr-button
                            aria-disabled="false"
                            class="cancelBtn editItem"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Cancel
                          </gr-button>
                          <gr-button
                            aria-disabled="true"
                            class="editItem saveBtn"
                            data-index="4"
                            disabled=""
                            link=""
                            role="button"
                            tabindex="-1"
                          >
                            Save
                          </gr-button>
                        </span>
                      </td>
                      <td class="hideItem message"></td>
                      <td class="hideItem tagger"></td>
                      <td class="repositoryBrowser">
                        <gr-weblink imageandtext=""> </gr-weblink>
                      </td>
                      <td class="delete">
                        <gr-button
                          aria-disabled="false"
                          class="deleteButton"
                          data-index="4"
                          link=""
                          role="button"
                          tabindex="0"
                        >
                          Delete
                        </gr-button>
                      </td>
                    </tr>
                    <tr class="table">
                      <td class="branches name">
                        <a
                          href="https://git.example.org/branch/test;refs/heads/test4"
                        >
                          test4
                        </a>
                      </td>
                      <td class="branches revision">
                        <span class="revisionNoEditing">
                          9c9d08a438e55e52f33b608415e6dddd9b18550d
                        </span>
                        <span class="revisionEdit">
                          <span class="revisionWithEditing">
                            9c9d08a438e55e52f33b608415e6dddd9b18550d
                          </span>
                          <gr-button
                            aria-disabled="false"
                            class="editBtn"
                            data-index="5"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Edit
                          </gr-button>
                          <md-outlined-text-field
                            autocomplete=""
                            class="editItem showBlueFocusBorder"
                            inputmode=""
                            type="text"
                          >
                          </md-outlined-text-field>
                          <gr-button
                            aria-disabled="false"
                            class="cancelBtn editItem"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Cancel
                          </gr-button>
                          <gr-button
                            aria-disabled="true"
                            class="editItem saveBtn"
                            data-index="5"
                            disabled=""
                            link=""
                            role="button"
                            tabindex="-1"
                          >
                            Save
                          </gr-button>
                        </span>
                      </td>
                      <td class="hideItem message"></td>
                      <td class="hideItem tagger"></td>
                      <td class="repositoryBrowser">
                        <gr-weblink imageandtext=""> </gr-weblink>
                      </td>
                      <td class="delete">
                        <gr-button
                          aria-disabled="false"
                          class="deleteButton"
                          data-index="5"
                          link=""
                          role="button"
                          tabindex="0"
                        >
                          Delete
                        </gr-button>
                      </td>
                    </tr>
                    <tr class="table">
                      <td class="branches name">
                        <a
                          href="https://git.example.org/branch/test;refs/heads/test5"
                        >
                          test5
                        </a>
                      </td>
                      <td class="branches revision">
                        <span class="revisionNoEditing">
                          9c9d08a438e55e52f33b608415e6dddd9b18550d
                        </span>
                        <span class="revisionEdit">
                          <span class="revisionWithEditing">
                            9c9d08a438e55e52f33b608415e6dddd9b18550d
                          </span>
                          <gr-button
                            aria-disabled="false"
                            class="editBtn"
                            data-index="6"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Edit
                          </gr-button>
                          <md-outlined-text-field
                            autocomplete=""
                            class="editItem showBlueFocusBorder"
                            inputmode=""
                            type="text"
                          >
                          </md-outlined-text-field>
                          <gr-button
                            aria-disabled="false"
                            class="cancelBtn editItem"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Cancel
                          </gr-button>
                          <gr-button
                            aria-disabled="true"
                            class="editItem saveBtn"
                            data-index="6"
                            disabled=""
                            link=""
                            role="button"
                            tabindex="-1"
                          >
                            Save
                          </gr-button>
                        </span>
                      </td>
                      <td class="hideItem message"></td>
                      <td class="hideItem tagger"></td>
                      <td class="repositoryBrowser">
                        <gr-weblink imageandtext=""> </gr-weblink>
                      </td>
                      <td class="delete">
                        <gr-button
                          aria-disabled="false"
                          class="deleteButton"
                          data-index="6"
                          link=""
                          role="button"
                          tabindex="0"
                        >
                          Delete
                        </gr-button>
                      </td>
                    </tr>
                    <tr class="table">
                      <td class="branches name">
                        <a
                          href="https://git.example.org/branch/test;refs/heads/test6"
                        >
                          test6
                        </a>
                      </td>
                      <td class="branches revision">
                        <span class="revisionNoEditing">
                          9c9d08a438e55e52f33b608415e6dddd9b18550d
                        </span>
                        <span class="revisionEdit">
                          <span class="revisionWithEditing">
                            9c9d08a438e55e52f33b608415e6dddd9b18550d
                          </span>
                          <gr-button
                            aria-disabled="false"
                            class="editBtn"
                            data-index="7"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Edit
                          </gr-button>
                          <md-outlined-text-field
                            autocomplete=""
                            class="editItem showBlueFocusBorder"
                            inputmode=""
                            type="text"
                          >
                          </md-outlined-text-field>
                          <gr-button
                            aria-disabled="false"
                            class="cancelBtn editItem"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Cancel
                          </gr-button>
                          <gr-button
                            aria-disabled="true"
                            class="editItem saveBtn"
                            data-index="7"
                            disabled=""
                            link=""
                            role="button"
                            tabindex="-1"
                          >
                            Save
                          </gr-button>
                        </span>
                      </td>
                      <td class="hideItem message"></td>
                      <td class="hideItem tagger"></td>
                      <td class="repositoryBrowser">
                        <gr-weblink imageandtext=""> </gr-weblink>
                      </td>
                      <td class="delete">
                        <gr-button
                          aria-disabled="false"
                          class="deleteButton"
                          data-index="7"
                          link=""
                          role="button"
                          tabindex="0"
                        >
                          Delete
                        </gr-button>
                      </td>
                    </tr>
                    <tr class="table">
                      <td class="branches name">
                        <a
                          href="https://git.example.org/branch/test;refs/heads/test7"
                        >
                          test7
                        </a>
                      </td>
                      <td class="branches revision">
                        <span class="revisionNoEditing">
                          9c9d08a438e55e52f33b608415e6dddd9b18550d
                        </span>
                        <span class="revisionEdit">
                          <span class="revisionWithEditing">
                            9c9d08a438e55e52f33b608415e6dddd9b18550d
                          </span>
                          <gr-button
                            aria-disabled="false"
                            class="editBtn"
                            data-index="8"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Edit
                          </gr-button>
                          <md-outlined-text-field
                            autocomplete=""
                            class="editItem showBlueFocusBorder"
                            inputmode=""
                            type="text"
                          >
                          </md-outlined-text-field>
                          <gr-button
                            aria-disabled="false"
                            class="cancelBtn editItem"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Cancel
                          </gr-button>
                          <gr-button
                            aria-disabled="true"
                            class="editItem saveBtn"
                            data-index="8"
                            disabled=""
                            link=""
                            role="button"
                            tabindex="-1"
                          >
                            Save
                          </gr-button>
                        </span>
                      </td>
                      <td class="hideItem message"></td>
                      <td class="hideItem tagger"></td>
                      <td class="repositoryBrowser">
                        <gr-weblink imageandtext=""> </gr-weblink>
                      </td>
                      <td class="delete">
                        <gr-button
                          aria-disabled="false"
                          class="deleteButton"
                          data-index="8"
                          link=""
                          role="button"
                          tabindex="0"
                        >
                          Delete
                        </gr-button>
                      </td>
                    </tr>
                    <tr class="table">
                      <td class="branches name">
                        <a
                          href="https://git.example.org/branch/test;refs/heads/test8"
                        >
                          test8
                        </a>
                      </td>
                      <td class="branches revision">
                        <span class="revisionNoEditing">
                          9c9d08a438e55e52f33b608415e6dddd9b18550d
                        </span>
                        <span class="revisionEdit">
                          <span class="revisionWithEditing">
                            9c9d08a438e55e52f33b608415e6dddd9b18550d
                          </span>
                          <gr-button
                            aria-disabled="false"
                            class="editBtn"
                            data-index="9"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Edit
                          </gr-button>
                          <md-outlined-text-field
                            autocomplete=""
                            class="editItem showBlueFocusBorder"
                            inputmode=""
                            type="text"
                          >
                          </md-outlined-text-field>
                          <gr-button
                            aria-disabled="false"
                            class="cancelBtn editItem"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Cancel
                          </gr-button>
                          <gr-button
                            aria-disabled="true"
                            class="editItem saveBtn"
                            data-index="9"
                            disabled=""
                            link=""
                            role="button"
                            tabindex="-1"
                          >
                            Save
                          </gr-button>
                        </span>
                      </td>
                      <td class="hideItem message"></td>
                      <td class="hideItem tagger"></td>
                      <td class="repositoryBrowser">
                        <gr-weblink imageandtext=""> </gr-weblink>
                      </td>
                      <td class="delete">
                        <gr-button
                          aria-disabled="false"
                          class="deleteButton"
                          data-index="9"
                          link=""
                          role="button"
                          tabindex="0"
                        >
                          Delete
                        </gr-button>
                      </td>
                    </tr>
                    <tr class="table">
                      <td class="branches name">
                        <a
                          href="https://git.example.org/branch/test;refs/heads/test9"
                        >
                          test9
                        </a>
                      </td>
                      <td class="branches revision">
                        <span class="revisionNoEditing">
                          9c9d08a438e55e52f33b608415e6dddd9b18550d
                        </span>
                        <span class="revisionEdit">
                          <span class="revisionWithEditing">
                            9c9d08a438e55e52f33b608415e6dddd9b18550d
                          </span>
                          <gr-button
                            aria-disabled="false"
                            class="editBtn"
                            data-index="10"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Edit
                          </gr-button>
                          <md-outlined-text-field
                            autocomplete=""
                            class="editItem showBlueFocusBorder"
                            inputmode=""
                            type="text"
                          >
                          </md-outlined-text-field>
                          <gr-button
                            aria-disabled="false"
                            class="cancelBtn editItem"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Cancel
                          </gr-button>
                          <gr-button
                            aria-disabled="true"
                            class="editItem saveBtn"
                            data-index="10"
                            disabled=""
                            link=""
                            role="button"
                            tabindex="-1"
                          >
                            Save
                          </gr-button>
                        </span>
                      </td>
                      <td class="hideItem message"></td>
                      <td class="hideItem tagger"></td>
                      <td class="repositoryBrowser">
                        <gr-weblink imageandtext=""> </gr-weblink>
                      </td>
                      <td class="delete">
                        <gr-button
                          aria-disabled="false"
                          class="deleteButton"
                          data-index="10"
                          link=""
                          role="button"
                          tabindex="0"
                        >
                          Delete
                        </gr-button>
                      </td>
                    </tr>
                    <tr class="table">
                      <td class="branches name">
                        <a
                          href="https://git.example.org/branch/test;refs/heads/test10"
                        >
                          test10
                        </a>
                      </td>
                      <td class="branches revision">
                        <span class="revisionNoEditing">
                          9c9d08a438e55e52f33b608415e6dddd9b18550d
                        </span>
                        <span class="revisionEdit">
                          <span class="revisionWithEditing">
                            9c9d08a438e55e52f33b608415e6dddd9b18550d
                          </span>
                          <gr-button
                            aria-disabled="false"
                            class="editBtn"
                            data-index="11"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Edit
                          </gr-button>
                          <md-outlined-text-field
                            autocomplete=""
                            class="editItem showBlueFocusBorder"
                            inputmode=""
                            type="text"
                          >
                          </md-outlined-text-field>
                          <gr-button
                            aria-disabled="false"
                            class="cancelBtn editItem"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Cancel
                          </gr-button>
                          <gr-button
                            aria-disabled="true"
                            class="editItem saveBtn"
                            data-index="11"
                            disabled=""
                            link=""
                            role="button"
                            tabindex="-1"
                          >
                            Save
                          </gr-button>
                        </span>
                      </td>
                      <td class="hideItem message"></td>
                      <td class="hideItem tagger"></td>
                      <td class="repositoryBrowser">
                        <gr-weblink imageandtext=""> </gr-weblink>
                      </td>
                      <td class="delete">
                        <gr-button
                          aria-disabled="false"
                          class="deleteButton"
                          data-index="11"
                          link=""
                          role="button"
                          tabindex="0"
                        >
                          Delete
                        </gr-button>
                      </td>
                    </tr>
                    <tr class="table">
                      <td class="branches name">
                        <a
                          href="https://git.example.org/branch/test;refs/heads/test11"
                        >
                          test11
                        </a>
                      </td>
                      <td class="branches revision">
                        <span class="revisionNoEditing">
                          9c9d08a438e55e52f33b608415e6dddd9b18550d
                        </span>
                        <span class="revisionEdit">
                          <span class="revisionWithEditing">
                            9c9d08a438e55e52f33b608415e6dddd9b18550d
                          </span>
                          <gr-button
                            aria-disabled="false"
                            class="editBtn"
                            data-index="12"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Edit
                          </gr-button>
                          <md-outlined-text-field
                            autocomplete=""
                            class="editItem showBlueFocusBorder"
                            inputmode=""
                            type="text"
                          >
                          </md-outlined-text-field>
                          <gr-button
                            aria-disabled="false"
                            class="cancelBtn editItem"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Cancel
                          </gr-button>
                          <gr-button
                            aria-disabled="true"
                            class="editItem saveBtn"
                            data-index="12"
                            disabled=""
                            link=""
                            role="button"
                            tabindex="-1"
                          >
                            Save
                          </gr-button>
                        </span>
                      </td>
                      <td class="hideItem message"></td>
                      <td class="hideItem tagger"></td>
                      <td class="repositoryBrowser">
                        <gr-weblink imageandtext=""> </gr-weblink>
                      </td>
                      <td class="delete">
                        <gr-button
                          aria-disabled="false"
                          class="deleteButton"
                          data-index="12"
                          link=""
                          role="button"
                          tabindex="0"
                        >
                          Delete
                        </gr-button>
                      </td>
                    </tr>
                    <tr class="table">
                      <td class="branches name">
                        <a
                          href="https://git.example.org/branch/test;refs/heads/test12"
                        >
                          test12
                        </a>
                      </td>
                      <td class="branches revision">
                        <span class="revisionNoEditing">
                          9c9d08a438e55e52f33b608415e6dddd9b18550d
                        </span>
                        <span class="revisionEdit">
                          <span class="revisionWithEditing">
                            9c9d08a438e55e52f33b608415e6dddd9b18550d
                          </span>
                          <gr-button
                            aria-disabled="false"
                            class="editBtn"
                            data-index="13"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Edit
                          </gr-button>
                          <md-outlined-text-field
                            autocomplete=""
                            class="editItem showBlueFocusBorder"
                            inputmode=""
                            type="text"
                          >
                          </md-outlined-text-field>
                          <gr-button
                            aria-disabled="false"
                            class="cancelBtn editItem"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Cancel
                          </gr-button>
                          <gr-button
                            aria-disabled="true"
                            class="editItem saveBtn"
                            data-index="13"
                            disabled=""
                            link=""
                            role="button"
                            tabindex="-1"
                          >
                            Save
                          </gr-button>
                        </span>
                      </td>
                      <td class="hideItem message"></td>
                      <td class="hideItem tagger"></td>
                      <td class="repositoryBrowser">
                        <gr-weblink imageandtext=""> </gr-weblink>
                      </td>
                      <td class="delete">
                        <gr-button
                          aria-disabled="false"
                          class="deleteButton"
                          data-index="13"
                          link=""
                          role="button"
                          tabindex="0"
                        >
                          Delete
                        </gr-button>
                      </td>
                    </tr>
                    <tr class="table">
                      <td class="branches name">
                        <a
                          href="https://git.example.org/branch/test;refs/heads/test13"
                        >
                          test13
                        </a>
                      </td>
                      <td class="branches revision">
                        <span class="revisionNoEditing">
                          9c9d08a438e55e52f33b608415e6dddd9b18550d
                        </span>
                        <span class="revisionEdit">
                          <span class="revisionWithEditing">
                            9c9d08a438e55e52f33b608415e6dddd9b18550d
                          </span>
                          <gr-button
                            aria-disabled="false"
                            class="editBtn"
                            data-index="14"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Edit
                          </gr-button>
                          <md-outlined-text-field
                            autocomplete=""
                            class="editItem showBlueFocusBorder"
                            inputmode=""
                            type="text"
                          >
                          </md-outlined-text-field>
                          <gr-button
                            aria-disabled="false"
                            class="cancelBtn editItem"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Cancel
                          </gr-button>
                          <gr-button
                            aria-disabled="true"
                            class="editItem saveBtn"
                            data-index="14"
                            disabled=""
                            link=""
                            role="button"
                            tabindex="-1"
                          >
                            Save
                          </gr-button>
                        </span>
                      </td>
                      <td class="hideItem message"></td>
                      <td class="hideItem tagger"></td>
                      <td class="repositoryBrowser">
                        <gr-weblink imageandtext=""> </gr-weblink>
                      </td>
                      <td class="delete">
                        <gr-button
                          aria-disabled="false"
                          class="deleteButton"
                          data-index="14"
                          link=""
                          role="button"
                          tabindex="0"
                        >
                          Delete
                        </gr-button>
                      </td>
                    </tr>
                    <tr class="table">
                      <td class="branches name">
                        <a
                          href="https://git.example.org/branch/test;refs/heads/test14"
                        >
                          test14
                        </a>
                      </td>
                      <td class="branches revision">
                        <span class="revisionNoEditing">
                          9c9d08a438e55e52f33b608415e6dddd9b18550d
                        </span>
                        <span class="revisionEdit">
                          <span class="revisionWithEditing">
                            9c9d08a438e55e52f33b608415e6dddd9b18550d
                          </span>
                          <gr-button
                            aria-disabled="false"
                            class="editBtn"
                            data-index="15"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Edit
                          </gr-button>
                          <md-outlined-text-field
                            autocomplete=""
                            class="editItem showBlueFocusBorder"
                            inputmode=""
                            type="text"
                          >
                          </md-outlined-text-field>
                          <gr-button
                            aria-disabled="false"
                            class="cancelBtn editItem"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Cancel
                          </gr-button>
                          <gr-button
                            aria-disabled="true"
                            class="editItem saveBtn"
                            data-index="15"
                            disabled=""
                            link=""
                            role="button"
                            tabindex="-1"
                          >
                            Save
                          </gr-button>
                        </span>
                      </td>
                      <td class="hideItem message"></td>
                      <td class="hideItem tagger"></td>
                      <td class="repositoryBrowser">
                        <gr-weblink imageandtext=""> </gr-weblink>
                      </td>
                      <td class="delete">
                        <gr-button
                          aria-disabled="false"
                          class="deleteButton"
                          data-index="15"
                          link=""
                          role="button"
                          tabindex="0"
                        >
                          Delete
                        </gr-button>
                      </td>
                    </tr>
                    <tr class="table">
                      <td class="branches name">
                        <a
                          href="https://git.example.org/branch/test;refs/heads/test15"
                        >
                          test15
                        </a>
                      </td>
                      <td class="branches revision">
                        <span class="revisionNoEditing">
                          9c9d08a438e55e52f33b608415e6dddd9b18550d
                        </span>
                        <span class="revisionEdit">
                          <span class="revisionWithEditing">
                            9c9d08a438e55e52f33b608415e6dddd9b18550d
                          </span>
                          <gr-button
                            aria-disabled="false"
                            class="editBtn"
                            data-index="16"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Edit
                          </gr-button>
                          <md-outlined-text-field
                            autocomplete=""
                            class="editItem showBlueFocusBorder"
                            inputmode=""
                            type="text"
                          >
                          </md-outlined-text-field>
                          <gr-button
                            aria-disabled="false"
                            class="cancelBtn editItem"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Cancel
                          </gr-button>
                          <gr-button
                            aria-disabled="true"
                            class="editItem saveBtn"
                            data-index="16"
                            disabled=""
                            link=""
                            role="button"
                            tabindex="-1"
                          >
                            Save
                          </gr-button>
                        </span>
                      </td>
                      <td class="hideItem message"></td>
                      <td class="hideItem tagger"></td>
                      <td class="repositoryBrowser">
                        <gr-weblink imageandtext=""> </gr-weblink>
                      </td>
                      <td class="delete">
                        <gr-button
                          aria-disabled="false"
                          class="deleteButton"
                          data-index="16"
                          link=""
                          role="button"
                          tabindex="0"
                        >
                          Delete
                        </gr-button>
                      </td>
                    </tr>
                    <tr class="table">
                      <td class="branches name">
                        <a
                          href="https://git.example.org/branch/test;refs/heads/test16"
                        >
                          test16
                        </a>
                      </td>
                      <td class="branches revision">
                        <span class="revisionNoEditing">
                          9c9d08a438e55e52f33b608415e6dddd9b18550d
                        </span>
                        <span class="revisionEdit">
                          <span class="revisionWithEditing">
                            9c9d08a438e55e52f33b608415e6dddd9b18550d
                          </span>
                          <gr-button
                            aria-disabled="false"
                            class="editBtn"
                            data-index="17"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Edit
                          </gr-button>
                          <md-outlined-text-field
                            autocomplete=""
                            class="editItem showBlueFocusBorder"
                            inputmode=""
                            type="text"
                          >
                          </md-outlined-text-field>
                          <gr-button
                            aria-disabled="false"
                            class="cancelBtn editItem"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Cancel
                          </gr-button>
                          <gr-button
                            aria-disabled="true"
                            class="editItem saveBtn"
                            data-index="17"
                            disabled=""
                            link=""
                            role="button"
                            tabindex="-1"
                          >
                            Save
                          </gr-button>
                        </span>
                      </td>
                      <td class="hideItem message"></td>
                      <td class="hideItem tagger"></td>
                      <td class="repositoryBrowser">
                        <gr-weblink imageandtext=""> </gr-weblink>
                      </td>
                      <td class="delete">
                        <gr-button
                          aria-disabled="false"
                          class="deleteButton"
                          data-index="17"
                          link=""
                          role="button"
                          tabindex="0"
                        >
                          Delete
                        </gr-button>
                      </td>
                    </tr>
                    <tr class="table">
                      <td class="branches name">
                        <a
                          href="https://git.example.org/branch/test;refs/heads/test17"
                        >
                          test17
                        </a>
                      </td>
                      <td class="branches revision">
                        <span class="revisionNoEditing">
                          9c9d08a438e55e52f33b608415e6dddd9b18550d
                        </span>
                        <span class="revisionEdit">
                          <span class="revisionWithEditing">
                            9c9d08a438e55e52f33b608415e6dddd9b18550d
                          </span>
                          <gr-button
                            aria-disabled="false"
                            class="editBtn"
                            data-index="18"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Edit
                          </gr-button>
                          <md-outlined-text-field
                            autocomplete=""
                            class="editItem showBlueFocusBorder"
                            inputmode=""
                            type="text"
                          >
                          </md-outlined-text-field>
                          <gr-button
                            aria-disabled="false"
                            class="cancelBtn editItem"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Cancel
                          </gr-button>
                          <gr-button
                            aria-disabled="true"
                            class="editItem saveBtn"
                            data-index="18"
                            disabled=""
                            link=""
                            role="button"
                            tabindex="-1"
                          >
                            Save
                          </gr-button>
                        </span>
                      </td>
                      <td class="hideItem message"></td>
                      <td class="hideItem tagger"></td>
                      <td class="repositoryBrowser">
                        <gr-weblink imageandtext=""> </gr-weblink>
                      </td>
                      <td class="delete">
                        <gr-button
                          aria-disabled="false"
                          class="deleteButton"
                          data-index="18"
                          link=""
                          role="button"
                          tabindex="0"
                        >
                          Delete
                        </gr-button>
                      </td>
                    </tr>
                    <tr class="table">
                      <td class="branches name">
                        <a
                          href="https://git.example.org/branch/test;refs/heads/test18"
                        >
                          test18
                        </a>
                      </td>
                      <td class="branches revision">
                        <span class="revisionNoEditing">
                          9c9d08a438e55e52f33b608415e6dddd9b18550d
                        </span>
                        <span class="revisionEdit">
                          <span class="revisionWithEditing">
                            9c9d08a438e55e52f33b608415e6dddd9b18550d
                          </span>
                          <gr-button
                            aria-disabled="false"
                            class="editBtn"
                            data-index="19"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Edit
                          </gr-button>
                          <md-outlined-text-field
                            autocomplete=""
                            class="editItem showBlueFocusBorder"
                            inputmode=""
                            type="text"
                          >
                          </md-outlined-text-field>
                          <gr-button
                            aria-disabled="false"
                            class="cancelBtn editItem"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Cancel
                          </gr-button>
                          <gr-button
                            aria-disabled="true"
                            class="editItem saveBtn"
                            data-index="19"
                            disabled=""
                            link=""
                            role="button"
                            tabindex="-1"
                          >
                            Save
                          </gr-button>
                        </span>
                      </td>
                      <td class="hideItem message"></td>
                      <td class="hideItem tagger"></td>
                      <td class="repositoryBrowser">
                        <gr-weblink imageandtext=""> </gr-weblink>
                      </td>
                      <td class="delete">
                        <gr-button
                          aria-disabled="false"
                          class="deleteButton"
                          data-index="19"
                          link=""
                          role="button"
                          tabindex="0"
                        >
                          Delete
                        </gr-button>
                      </td>
                    </tr>
                    <tr class="table">
                      <td class="branches name">
                        <a
                          href="https://git.example.org/branch/test;refs/heads/test19"
                        >
                          test19
                        </a>
                      </td>
                      <td class="branches revision">
                        <span class="revisionNoEditing">
                          9c9d08a438e55e52f33b608415e6dddd9b18550d
                        </span>
                        <span class="revisionEdit">
                          <span class="revisionWithEditing">
                            9c9d08a438e55e52f33b608415e6dddd9b18550d
                          </span>
                          <gr-button
                            aria-disabled="false"
                            class="editBtn"
                            data-index="20"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Edit
                          </gr-button>
                          <md-outlined-text-field
                            autocomplete=""
                            class="editItem showBlueFocusBorder"
                            inputmode=""
                            type="text"
                          >
                          </md-outlined-text-field>
                          <gr-button
                            aria-disabled="false"
                            class="cancelBtn editItem"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Cancel
                          </gr-button>
                          <gr-button
                            aria-disabled="true"
                            class="editItem saveBtn"
                            data-index="20"
                            disabled=""
                            link=""
                            role="button"
                            tabindex="-1"
                          >
                            Save
                          </gr-button>
                        </span>
                      </td>
                      <td class="hideItem message"></td>
                      <td class="hideItem tagger"></td>
                      <td class="repositoryBrowser">
                        <gr-weblink imageandtext=""> </gr-weblink>
                      </td>
                      <td class="delete">
                        <gr-button
                          aria-disabled="false"
                          class="deleteButton"
                          data-index="20"
                          link=""
                          role="button"
                          tabindex="0"
                        >
                          Delete
                        </gr-button>
                      </td>
                    </tr>
                    <tr class="table">
                      <td class="branches name">
                        <a
                          href="https://git.example.org/branch/test;refs/heads/test20"
                        >
                          test20
                        </a>
                      </td>
                      <td class="branches revision">
                        <span class="revisionNoEditing">
                          9c9d08a438e55e52f33b608415e6dddd9b18550d
                        </span>
                        <span class="revisionEdit">
                          <span class="revisionWithEditing">
                            9c9d08a438e55e52f33b608415e6dddd9b18550d
                          </span>
                          <gr-button
                            aria-disabled="false"
                            class="editBtn"
                            data-index="21"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Edit
                          </gr-button>
                          <md-outlined-text-field
                            autocomplete=""
                            class="editItem showBlueFocusBorder"
                            inputmode=""
                            type="text"
                          >
                          </md-outlined-text-field>
                          <gr-button
                            aria-disabled="false"
                            class="cancelBtn editItem"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Cancel
                          </gr-button>
                          <gr-button
                            aria-disabled="true"
                            class="editItem saveBtn"
                            data-index="21"
                            disabled=""
                            link=""
                            role="button"
                            tabindex="-1"
                          >
                            Save
                          </gr-button>
                        </span>
                      </td>
                      <td class="hideItem message"></td>
                      <td class="hideItem tagger"></td>
                      <td class="repositoryBrowser">
                        <gr-weblink imageandtext=""> </gr-weblink>
                      </td>
                      <td class="delete">
                        <gr-button
                          aria-disabled="false"
                          class="deleteButton"
                          data-index="21"
                          link=""
                          role="button"
                          tabindex="0"
                        >
                          Delete
                        </gr-button>
                      </td>
                    </tr>
                    <tr class="table">
                      <td class="branches name">
                        <a
                          href="https://git.example.org/branch/test;refs/heads/test21"
                        >
                          test21
                        </a>
                      </td>
                      <td class="branches revision">
                        <span class="revisionNoEditing">
                          9c9d08a438e55e52f33b608415e6dddd9b18550d
                        </span>
                        <span class="revisionEdit">
                          <span class="revisionWithEditing">
                            9c9d08a438e55e52f33b608415e6dddd9b18550d
                          </span>
                          <gr-button
                            aria-disabled="false"
                            class="editBtn"
                            data-index="22"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Edit
                          </gr-button>
                          <md-outlined-text-field
                            autocomplete=""
                            class="editItem showBlueFocusBorder"
                            inputmode=""
                            type="text"
                          >
                          </md-outlined-text-field>
                          <gr-button
                            aria-disabled="false"
                            class="cancelBtn editItem"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Cancel
                          </gr-button>
                          <gr-button
                            aria-disabled="true"
                            class="editItem saveBtn"
                            data-index="22"
                            disabled=""
                            link=""
                            role="button"
                            tabindex="-1"
                          >
                            Save
                          </gr-button>
                        </span>
                      </td>
                      <td class="hideItem message"></td>
                      <td class="hideItem tagger"></td>
                      <td class="repositoryBrowser">
                        <gr-weblink imageandtext=""> </gr-weblink>
                      </td>
                      <td class="delete">
                        <gr-button
                          aria-disabled="false"
                          class="deleteButton"
                          data-index="22"
                          link=""
                          role="button"
                          tabindex="0"
                        >
                          Delete
                        </gr-button>
                      </td>
                    </tr>
                    <tr class="table">
                      <td class="branches name">
                        <a
                          href="https://git.example.org/branch/test;refs/heads/test22"
                        >
                          test22
                        </a>
                      </td>
                      <td class="branches revision">
                        <span class="revisionNoEditing">
                          9c9d08a438e55e52f33b608415e6dddd9b18550d
                        </span>
                        <span class="revisionEdit">
                          <span class="revisionWithEditing">
                            9c9d08a438e55e52f33b608415e6dddd9b18550d
                          </span>
                          <gr-button
                            aria-disabled="false"
                            class="editBtn"
                            data-index="23"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Edit
                          </gr-button>
                          <md-outlined-text-field
                            autocomplete=""
                            class="editItem showBlueFocusBorder"
                            inputmode=""
                            type="text"
                          >
                          </md-outlined-text-field>
                          <gr-button
                            aria-disabled="false"
                            class="cancelBtn editItem"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Cancel
                          </gr-button>
                          <gr-button
                            aria-disabled="true"
                            class="editItem saveBtn"
                            data-index="23"
                            disabled=""
                            link=""
                            role="button"
                            tabindex="-1"
                          >
                            Save
                          </gr-button>
                        </span>
                      </td>
                      <td class="hideItem message"></td>
                      <td class="hideItem tagger"></td>
                      <td class="repositoryBrowser">
                        <gr-weblink imageandtext=""> </gr-weblink>
                      </td>
                      <td class="delete">
                        <gr-button
                          aria-disabled="false"
                          class="deleteButton"
                          data-index="23"
                          link=""
                          role="button"
                          tabindex="0"
                        >
                          Delete
                        </gr-button>
                      </td>
                    </tr>
                    <tr class="table">
                      <td class="branches name">
                        <a
                          href="https://git.example.org/branch/test;refs/heads/test23"
                        >
                          test23
                        </a>
                      </td>
                      <td class="branches revision">
                        <span class="revisionNoEditing">
                          9c9d08a438e55e52f33b608415e6dddd9b18550d
                        </span>
                        <span class="revisionEdit">
                          <span class="revisionWithEditing">
                            9c9d08a438e55e52f33b608415e6dddd9b18550d
                          </span>
                          <gr-button
                            aria-disabled="false"
                            class="editBtn"
                            data-index="24"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Edit
                          </gr-button>
                          <md-outlined-text-field
                            autocomplete=""
                            class="editItem showBlueFocusBorder"
                            inputmode=""
                            type="text"
                          >
                          </md-outlined-text-field>
                          <gr-button
                            aria-disabled="false"
                            class="cancelBtn editItem"
                            link=""
                            role="button"
                            tabindex="0"
                          >
                            Cancel
                          </gr-button>
                          <gr-button
                            aria-disabled="true"
                            class="editItem saveBtn"
                            data-index="24"
                            disabled=""
                            link=""
                            role="button"
                            tabindex="-1"
                          >
                            Save
                          </gr-button>
                        </span>
                      </td>
                      <td class="hideItem message"></td>
                      <td class="hideItem tagger"></td>
                      <td class="repositoryBrowser">
                        <gr-weblink imageandtext=""> </gr-weblink>
                      </td>
                      <td class="delete">
                        <gr-button
                          aria-disabled="false"
                          class="deleteButton"
                          data-index="24"
                          link=""
                          role="button"
                          tabindex="0"
                        >
                          Delete
                        </gr-button>
                      </td>
                    </tr>
                  </tbody>
                </table>
                <dialog id="modal" tabindex="-1">
                  <gr-confirm-delete-item-dialog class="confirmDialog">
                  </gr-confirm-delete-item-dialog>
                </dialog>
              </gr-list-view>
              <dialog id="createModal" tabindex="-1">
                <gr-dialog
                  confirm-label="Create"
                  disabled=""
                  id="createDialog"
                  role="dialog"
                >
                  <div class="header" slot="header">Create Branch</div>
                  <div class="main" slot="main">
                    <gr-create-pointer-dialog id="createNewModal">
                    </gr-create-pointer-dialog>
                  </div>
                </gr-dialog>
              </dialog>
            `
          );
        });

        test('test for branch in the list', () => {
          assert.equal(element.items![3].ref, 'refs/heads/test2');
        });

        test('test for web links in the branches list', () => {
          assert.equal(
            element.items![3].web_links![0].url,
            'https://git.example.org/branch/test;refs/heads/test2'
          );
        });

        test('test for refs/heads/ being striped from ref', () => {
          assert.equal(
            element.stripRefs(element.items![3].ref, element.detailType),
            'test2'
          );
        });

        test('items', () => {
          assert.equal(
            queryAll<HTMLTableElement>(element, '.table').length,
            25
          );
        });

        test('Edit HEAD button not admin', async () => {
          sinon.stub(element, 'getLoggedIn').returns(Promise.resolve(true));
          stubRestApi('getRepoAccess').returns(
            Promise.resolve({
              test: {
                revision: 'xxxx',
                local: {
                  'refs/*': {
                    permissions: {
                      owner: {rules: {xxx: {action: 'ALLOW', force: false}}},
                    },
                  },
                },
                owner_of: ['refs/*'] as GitRef[],
                groups: {
                  xxxx: {
                    id: 'xxxx' as GroupId,
                    url: 'test',
                    name: 'test' as GroupName,
                  },
                },
                config_web_links: [{name: 'gitiles', url: 'test'}],
              },
            } as RepoAccessInfoMap)
          );
          await element.determineRepoAccess('test' as RepoName);
          assert.equal(element.isOwner, false);
          assert.equal(
            getComputedStyle(
              queryAndAssert<HTMLSpanElement>(element, '.revisionNoEditing')
            ).display,
            'inline'
          );
          assert.equal(
            getComputedStyle(
              queryAndAssert<HTMLSpanElement>(element, '.revisionEdit')
            ).display,
            'none'
          );
        });

        test('Edit HEAD button admin', async () => {
          const saveBtn = queryAndAssert<GrButton>(element, '.saveBtn');
          const cancelBtn = queryAndAssert<GrButton>(element, '.cancelBtn');
          const editBtn = queryAndAssert<GrButton>(element, '.editBtn');
          const revisionNoEditing = queryAndAssert<HTMLSpanElement>(
            element,
            '.revisionNoEditing'
          );
          const revisionWithEditing = queryAndAssert<HTMLSpanElement>(
            element,
            '.revisionWithEditing'
          );

          sinon.stub(element, 'getLoggedIn').returns(Promise.resolve(true));
          stubRestApi('getRepoAccess').returns(
            Promise.resolve({
              test: {
                revision: 'xxxx',
                local: {
                  'refs/*': {
                    permissions: {
                      owner: {rules: {xxx: {action: 'ALLOW', force: false}}},
                    },
                  },
                },
                is_owner: true,
                owner_of: ['refs/*'] as GitRef[],
                groups: {
                  xxxx: {
                    id: 'xxxx' as GroupId,
                    url: 'test',
                    name: 'test' as GroupName,
                  },
                },
                config_web_links: [{name: 'gitiles', url: 'test'}],
              },
            } as RepoAccessInfoMap)
          );
          const handleSaveRevisionStub = sinon.stub(
            element,
            'legacyHandleSaveRevision'
          );
          await element.determineRepoAccess('test' as RepoName);
          assert.equal(element.isOwner, true);
          // The revision container for non-editing enabled row is not visible.
          assert.equal(getComputedStyle(revisionNoEditing).display, 'none');

          // The revision container for editing enabled row is visible.
          assert.notEqual(
            getComputedStyle(
              queryAndAssert<HTMLSpanElement>(element, '.revisionEdit')
            ).display,
            'none'
          );

          // The revision and Edit button are visible.
          assert.notEqual(
            getComputedStyle(revisionWithEditing).display,
            'none'
          );
          assert.notEqual(getComputedStyle(editBtn).display, 'none');

          // The input, cancel, and save buttons are not visible.
          const hiddenElements = queryAll<HTMLTableElement>(
            element,
            '.canEdit .editItem'
          );

          for (const item of hiddenElements) {
            assert.equal(getComputedStyle(item).display, 'none');
          }

          editBtn.click();
          await element.updateComplete;
          // The revision and Edit button are not visible.
          assert.equal(getComputedStyle(revisionWithEditing).display, 'none');
          assert.equal(getComputedStyle(editBtn).display, 'none');

          // The input, cancel, and save buttons are not visible.
          for (const item of hiddenElements) {
            assert.notEqual(getComputedStyle(item).display, 'none');
          }

          // The revised ref was set correctly
          assert.equal(element.revisedRef, 'master' as GitRef);

          assert.isFalse(saveBtn.disabled);

          // Delete the ref.
          element.revisedRef = '' as GitRef;
          await element.updateComplete;
          assert.isTrue(saveBtn.disabled);

          // Change the ref to something else
          element.revisedRef = 'newRef' as GitRef;
          element.repo = 'test' as RepoName;
          await element.updateComplete;
          assert.isFalse(saveBtn.disabled);

          // Save button calls handleSave. since this is stubbed, the edit
          // section remains open.
          saveBtn.click();
          assert.isTrue(handleSaveRevisionStub.called);

          // When cancel is tapped, the edit section closes.
          cancelBtn.click();
          await element.updateComplete;

          // The revision and edit button are visible.
          assert.notEqual(
            getComputedStyle(revisionWithEditing).display,
            'none'
          );
          assert.notEqual(getComputedStyle(editBtn).display, 'none');

          // The input, cancel, and save buttons are not visible.
          for (const item of hiddenElements) {
            assert.equal(getComputedStyle(item).display, 'none');
          }
        });

        test('handleSaveRevision with invalid rev', async () => {
          element.isEditing = true;
          stubRestApi('setRepoHead').returns(
            Promise.resolve({
              status: 400,
            } as Response)
          );

          await element.legacySetRepoHead(
            'test' as RepoName,
            'newRef' as GitRef,
            1
          );
          assert.isTrue(element.isEditing);
        });

        test('handleSaveRevision with valid rev', async () => {
          element.isEditing = true;
          stubRestApi('setRepoHead').returns(
            Promise.resolve({
              status: 200,
            } as Response)
          );

          await element.legacySetRepoHead(
            'test' as RepoName,
            'newRef' as GitRef,
            1
          );
          assert.isFalse(element.isEditing);
        });

        test('test computeItemName', () => {
          assert.deepEqual(
            element.computeItemName(RepoDetailView.BRANCHES),
            'Branch'
          );
          assert.deepEqual(element.computeItemName(RepoDetailView.TAGS), 'Tag');
        });
      });

      suite('list with less than 25 branches', () => {
        setup(async () => {
          branches = createBranchesList(25);
          stubRestApi('getRepoBranches').returns(Promise.resolve(branches));

          element.params = {
            view: GerritView.REPO,
            repo: 'test' as RepoName,
            detail: RepoDetailView.BRANCHES,
          };

          await element.legacyParamsChanged();
          await element.updateComplete;
        });

        test('items', () => {
          assert.equal(
            queryAll<HTMLTableElement>(element, '.table').length,
            25
          );
        });
      });

      suite('filter', () => {
        test('legacyParamsChanged', async () => {
          const stub = stubRestApi('getRepoBranches').returns(
            Promise.resolve(branches)
          );
          element.params = {
            view: GerritView.REPO,
            repo: 'test' as RepoName,
            detail: RepoDetailView.BRANCHES,
            filter: 'test',
            offset: 25,
          };
          await element.legacyParamsChanged();
          assert.equal(stub.lastCall.args[0], 'test');
          assert.equal(stub.lastCall.args[1], 'test');
          assert.equal(stub.lastCall.args[2], 25);
          assert.equal(stub.lastCall.args[3], 25);
        });
      });

      suite('404', () => {
        test('fires page-error', async () => {
          const response = {status: 404} as Response;
          stubRestApi('getRepoBranches').callsFake(
            (
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              _filter: any,
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              _repo: any,
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              _reposBranchesPerPage: any,
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              _offset: any,
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              errFn: any
            ) => {
              if (errFn !== undefined) {
                errFn(response);
              }
              return Promise.resolve([]);
            }
          );

          const promise = mockPromise();
          addListenerForTest(document, 'page-error', e => {
            assert.deepEqual((e as PageErrorEvent).detail.response, response);
            promise.resolve();
          });

          element.params = {
            view: GerritView.REPO,
            repo: 'test' as RepoName,
            detail: RepoDetailView.BRANCHES,
            filter: 'test',
            offset: 25,
          };
          element.legacyParamsChanged();
          await promise;
        });
      });
    });

    suite('Tags', () => {
      let element: GrRepoDetailList;
      let tags: TagInfo[];

      setup(async () => {
        element = await fixture(
          html`<gr-repo-detail-list></gr-repo-detail-list>`
        );
        element.detailType = RepoDetailView.TAGS;
        sinon.stub(testResolver(navigationToken), 'setUrl');
      });

      suite('list of repo tags', () => {
        setup(async () => {
          tags = createTagsList(26);
          stubRestApi('getRepoTags').returns(Promise.resolve(tags));

          element.params = {
            view: GerritView.REPO,
            repo: 'test' as RepoName,
            detail: RepoDetailView.TAGS,
          };

          await element.legacyParamsChanged();
          await element.updateComplete;
        });

        test('test for tag in the list', async () => {
          assert.equal(element.items![2].ref, 'refs/tags/test2');
        });

        test('test for tag message in the list', async () => {
          assert.equal(
            (element.items as TagInfo[])[2].message,
            'Annotated tag'
          );
        });

        test('test for tagger in the tag list', async () => {
          const tagger = {
            name: 'Test User',
            email: 'test.user@gmail.com' as EmailAddress,
            date: '2017-09-19 14:54:00.000000000' as Timestamp,
          };

          assert.deepEqual((element.items as TagInfo[])[2].tagger, tagger);
        });

        test('test for web links in the tags list', async () => {
          assert.equal(
            element.items![2].web_links![0].url,
            'https://git.example.org/tag/test;refs/tags/test2'
          );
        });

        test('test for refs/tags/ being striped from ref', async () => {
          assert.equal(
            element.stripRefs(element.items![2].ref, element.detailType),
            'test2'
          );
        });

        test('items', () => {
          const table = queryAndAssert(element, 'table');
          const rows = table.querySelectorAll('tr.table');
          assert.equal(rows.length, element.itemsPerPage);
        });
      });

      suite('list with less than 25 tags', () => {
        setup(async () => {
          tags = createTagsList(25);
          stubRestApi('getRepoTags').returns(Promise.resolve(tags));

          element.params = {
            view: GerritView.REPO,
            repo: 'test' as RepoName,
            detail: RepoDetailView.TAGS,
          };

          await element.legacyParamsChanged();
          await element.updateComplete;
        });

        test('items', () => {
          const table = queryAndAssert(element, 'table');
          const rows = table.querySelectorAll('tr.table');
          assert.equal(rows.length, element.itemsPerPage);
        });
      });

      suite('filter', () => {
        test('legacyParamsChanged', async () => {
          const stub = stubRestApi('getRepoTags').returns(
            Promise.resolve(tags)
          );
          element.params = {
            view: GerritView.REPO,
            repo: 'test' as RepoName,
            detail: RepoDetailView.TAGS,
            filter: 'test',
            offset: 25,
          };
          await element.legacyParamsChanged();
          assert.equal(stub.lastCall.args[0], 'test');
          assert.equal(stub.lastCall.args[1], 'test');
          assert.equal(stub.lastCall.args[2], 25);
          assert.equal(stub.lastCall.args[3], 25);
        });
      });

      suite('create new', () => {
        setup(async () => {
          stubRestApi('getRepoBranches').resolves(createBranchesList(3));

          element.params = {
            view: GerritView.REPO,
            repo: 'test' as RepoName,
            detail: RepoDetailView.BRANCHES,
          };
          await element.legacyParamsChanged();
          await element.updateComplete;
        });

        test('handleCreateClicked called when create-click fired', () => {
          const handleCreateClickedStub = sinon.stub(
            element,
            'handleCreateClicked'
          );
          queryAndAssert<GrListView>(element, 'gr-list-view').dispatchEvent(
            new CustomEvent('create-clicked', {
              composed: true,
              bubbles: true,
            })
          );
          assert.isTrue(handleCreateClickedStub.called);
        });

        test('handleCreateClicked opens modal', () => {
          queryAndAssert<HTMLDialogElement>(element, '#createModal');
          const openStub = sinon.stub(
            queryAndAssert<HTMLDialogElement>(element, '#createModal'),
            'showModal'
          );
          element.handleCreateClicked();
          assert.isTrue(openStub.called);
        });

        test('handleCreateItem called when confirm fired', () => {
          const handleCreateItemStub = sinon.stub(element, 'handleCreateItem');
          queryAndAssert<GrDialog>(element, '#createDialog').dispatchEvent(
            new CustomEvent('confirm', {
              composed: true,
              bubbles: true,
            })
          );
          assert.isTrue(handleCreateItemStub.called);
        });

        test('handleCloseCreate called when cancel fired', () => {
          const handleCloseCreateStub = sinon.stub(
            element,
            'handleCloseCreate'
          );
          queryAndAssert<GrDialog>(element, '#createDialog').dispatchEvent(
            new CustomEvent('cancel', {
              composed: true,
              bubbles: true,
            })
          );
          assert.isTrue(handleCloseCreateStub.called);
        });
      });

      suite('404', () => {
        test('fires page-error', async () => {
          const response = {status: 404} as Response;
          stubRestApi('getRepoTags').callsFake(
            (
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              _filter: any,
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              _repo: any,
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              _reposTagsPerPage: any,
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              _offset: any,
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              errFn: any
            ) => {
              if (errFn !== undefined) {
                errFn(response);
              }
              return Promise.resolve([]);
            }
          );

          const promise = mockPromise();
          addListenerForTest(document, 'page-error', e => {
            assert.deepEqual((e as PageErrorEvent).detail.response, response);
            promise.resolve();
          });

          element.params = {
            view: GerritView.REPO,
            repo: 'test' as RepoName,
            detail: RepoDetailView.TAGS,
            filter: 'test',
            offset: 25,
          };
          element.legacyParamsChanged();
          await promise;
        });
      });

      test('computeItemName', () => {
        assert.equal(
          element.computeItemName(RepoDetailView.BRANCHES),
          'Branch'
        );
        assert.equal(element.computeItemName(RepoDetailView.TAGS), 'Tag');
      });
    });
  });
});
