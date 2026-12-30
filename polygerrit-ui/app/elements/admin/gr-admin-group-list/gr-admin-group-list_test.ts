/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import * as sinon from 'sinon';
import '../../../test/common-test-setup';
import './gr-admin-group-list';
import {GrAdminGroupList} from './gr-admin-group-list';
import {
  mockPromise,
  query,
  queryAndAssert,
  stubFlags as stubExperimentFlags,
  stubRestApi,
} from '../../../test/test-utils';
import {
  GroupId,
  GroupName,
  GroupNameToGroupInfoMap,
} from '../../../types/common';
import {ErrorCallback} from '../../../api/rest';
import {GerritView} from '../../../services/router/router-model';
import {GrListView} from '../../shared/gr-list-view/gr-list-view';
import {GrDialog} from '../../shared/gr-dialog/gr-dialog';
import {assert, fixture, html, waitUntil} from '@open-wc/testing';
import {setViewport} from '@web/test-runner-commands';
import {AdminChildView, AdminViewState} from '../../../models/views/admin';
import {KnownExperimentId} from '../../../services/flags/flags';

function createGroup(name: string, counter: number) {
  return {
    name: `${name}${counter}` as GroupName,
    id: '59b92f35489e62c80d1ab1bf0c2d17843038df8b' as GroupId,
    url: '#/admin/groups/uuid-59b92f35489e62c80d1ab1bf0c2d17843038df8b',
    options: {
      visible_to_all: false,
    },
    description: 'Gerrit Site Administrators',
    group_id: 1,
    owner: 'Administrators',
    owner_id: '7ca042f4d5847936fcb90ca91057673157fd06fc',
  };
}

function createGroupList(name: string, n: number) {
  const groups = [];
  for (let i = 0; i < n; ++i) {
    groups.push(createGroup(name, i));
  }
  return groups;
}

function createGroupObjectList(name: string, n: number) {
  const groups: GroupNameToGroupInfoMap = {};
  for (let i = 0; i < n; ++i) {
    groups[`${name}${i}`] = createGroup(name, i);
  }
  return groups;
}

suite('gr-admin-group-list tests', () => {
  let element: GrAdminGroupList;

  const value: AdminViewState = {
    view: GerritView.ADMIN,
    adminView: AdminChildView.GROUPS,
  };

  suite('modern layout', () => {
    setup(async () => {
      stubExperimentFlags('isEnabled')
        .withArgs(KnownExperimentId.ADMIN_MODERN_LAYOUT)
        .returns(true);
      element = await fixture(
        html`<gr-admin-group-list></gr-admin-group-list>`
      );
    });

    test('render', () => {
      assert.shadowDom.equal(
        element,
        /* HTML */ `
          <gr-list-view modern-layout="">
            <div class="pageHeading" slot="heading">
              <gr-icon icon="groups" aria-hidden="true"></gr-icon>
              <h1>Groups</h1>
              <p>Browse and manage groups.</p>
            </div>
            <slot name="admin-tabs" slot="after-heading"></slot>
            <table
              class="genericList"
              id="list"
              role="table"
              aria-label="Groups"
              aria-busy="true"
            >
              <thead role="rowgroup">
                <tr class="headerRow" role="row">
                  <th class="name topHeader" scope="col" role="columnheader">
                    Group name
                  </th>
                  <th
                    class="topHeader visibleToAll"
                    scope="col"
                    role="columnheader"
                  >
                    Visibility
                  </th>
                  <th
                    class="description topHeader"
                    scope="col"
                    role="columnheader"
                  >
                    Description
                  </th>
                </tr>
              </thead>
              <tbody role="rowgroup">
                <tr class="loading loadingMsg" id="loading" role="row">
                  <td colspan="3" role="cell">Loading...</td>
                </tr>
              </tbody>
              <tbody class="loading" role="rowgroup"></tbody>
            </table>
          </gr-list-view>
          <dialog id="createModal" tabindex="-1">
            <gr-dialog
              admin-layout
              class="confirmDialog"
              confirm-label="Create"
              confirm-on-enter=""
              disabled=""
              id="createDialog"
              role="dialog"
            >
              <div class="header adminCreateDialogHeader" slot="header">
                <gr-icon icon="add" aria-hidden="true"></gr-icon>
                <div class="adminCreateDialogHeading">
                  <h2>Create Group</h2>
                  <p>Configure a new group.</p>
                </div>
              </div>
              <div class="main" slot="main">
                <gr-create-group-dialog admin-layout id="createNewModal">
                </gr-create-group-dialog>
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
          ],
        }
      );
    });

    suite('list with groups', () => {
      setup(async () => {
        stubRestApi('getGroups').resolves(createGroupObjectList('test', 26));
        element.params = {...value};
        await element.updateComplete;
        await waitUntil(() => !element.loading);
        await element.updateComplete;
      });

      test('test for test group in the list', () => {
        assert.equal(element.groups[1].name, 'test1' as GroupName);
        assert.equal(element.groups[1].options!.visible_to_all, false);
      });

      test('groups', () => {
        const table = queryAndAssert(element, 'table');
        const rows = table.querySelectorAll('tr.table');
        assert.equal(rows.length, element.groupsPerPage);
      });

      test('maybeOpenCreateModal', async () => {
        const modalOpen = sinon.stub(
          queryAndAssert<HTMLDialogElement>(element, '#createModal'),
          'showModal'
        );
        await element.maybeOpenCreateModal();
        assert.isFalse(modalOpen.called);
        await element.maybeOpenCreateModal(undefined);
        assert.isFalse(modalOpen.called);
        await element.maybeOpenCreateModal({...value, openCreateModal: true});
        assert.isTrue(modalOpen.called);
      });
    });

    suite('test with 25 groups', () => {
      setup(async () => {
        stubRestApi('getGroups').resolves(createGroupObjectList('test', 25));
        element.params = {...value};
        await element.updateComplete;
        await waitUntil(() => !element.loading);
        await element.updateComplete;
      });

      test('groups', () => {
        const table = queryAndAssert(element, 'table');
        const rows = table.querySelectorAll('tr.table');
        assert.equal(rows.length, element.groupsPerPage);
      });
    });

    suite('filter', () => {
      test('paramsChanged', async () => {
        const getGroupsStub = stubRestApi('getGroups').resolves(
          createGroupObjectList('test', 1)
        );
        element.params = {...value, filter: 'test', offset: 25};
        await element.updateComplete;
        await waitUntil(() => !element.loading);
        assert.isTrue(getGroupsStub.calledOnceWithExactly('test', 25, 25));
      });

      test('passes advanced searches to the API', async () => {
        const getGroupsStub = stubRestApi('getGroups').resolves(
          createGroupObjectList('test', 1)
        );
        const filter = 'name:test AND is:visible';
        element.params = {...value, filter, offset: 25};
        await element.updateComplete;
        await waitUntil(() => !element.loading);
        await element.updateComplete;
        assert.isTrue(getGroupsStub.calledOnceWith(filter, 25, 25));
        assert.lengthOf(element.groups, 1);
      });

      test('passes regular expressions containing colons to the API', async () => {
        const getGroupsStub = stubRestApi('getGroups').resolves({});
        const filter = '^test:.*';
        element.params = {...value, filter};
        await element.updateComplete;
        await waitUntil(() => !element.loading);
        assert.isTrue(getGroupsStub.calledOnceWithExactly(filter, 25, 0));
      });

      test('passes colon-named external groups through unchanged', async () => {
        const getGroupsStub = stubRestApi('getGroups').resolves({});
        element.params = {...value, filter: 'ldap:reviewers'};
        await element.updateComplete;
        await waitUntil(() => !element.loading);
        assert.isTrue(getGroupsStub.calledOnceWith('ldap:reviewers', 25, 0));
        assert.isNotOk(query(element, '[role="alert"]'));
      });

      test('displays a server-side query error', async () => {
        stubRestApi('getGroups').callsFake(
          (
            _filter: string,
            _groupsPerPage: number,
            _offset?: number,
            errFn?: ErrorCallback
          ) => {
            errFn?.(new Response('Invalid group name', {status: 400}));
            return Promise.resolve(undefined);
          }
        );
        element.params = {...value, filter: 'name:test'};
        await element.updateComplete;
        await waitUntil(() => !element.loading);
        await element.updateComplete;
        assert.equal(
          queryAndAssert(element, '[role="alert"]').textContent?.trim(),
          'Invalid group name'
        );
        assert.lengthOf(element.groups, 0);
      });

      test('shows an empty state when no groups match', async () => {
        stubRestApi('getGroups').resolves({});
        element.params = {...value, filter: 'missing'};
        await element.updateComplete;
        await waitUntil(() => !element.loading);
        await element.updateComplete;
        assert.equal(
          queryAndAssert(element, '.emptyRow td').textContent?.trim(),
          'No matching groups found.'
        );
        assert.isNotOk(query(element, '[role="alert"]'));
      });

      test('ignores outdated group responses', async () => {
        const first = mockPromise<GroupNameToGroupInfoMap>();
        const second = mockPromise<GroupNameToGroupInfoMap>();
        const getGroupsStub = stubRestApi('getGroups');
        getGroupsStub.onFirstCall().returns(first);
        getGroupsStub.onSecondCall().returns(second);

        element.params = {...value, filter: 'old'};
        await element.updateComplete;
        element.params = {...value, filter: 'new'};
        await element.updateComplete;

        second.resolve(createGroupObjectList('new', 1));
        await waitUntil(() => !element.loading);
        await element.updateComplete;

        first.resolve(createGroupObjectList('old', 1));
        await first;
        // getGroups also awaits the optional server query error.
        await Promise.resolve();
        await element.updateComplete;

        assert.isTrue(getGroupsStub.calledTwice);
        assert.deepEqual(
          element.groups.map(group => group.name),
          ['new0' as GroupName]
        );
        assert.equal(element.filter, 'new');
        assert.isFalse(element.loading);
      });
    });

    test('shares desktop list typography and column spacing', async () => {
      const previousViewport = {
        width: window.innerWidth,
        height: window.innerHeight,
      };
      try {
        await setViewport({width: 1280, height: 800});
        await waitUntil(() => element.hasAttribute('desktop-layout'));
        element.groups = [createGroup('test', 0)];
        element.loading = false;
        element.createNewCapability = true;
        await element.updateComplete;
        const table = queryAndAssert<HTMLElement>(element, 'table#list');
        const name = queryAndAssert<HTMLElement>(table, 'thead th.name');
        const row = queryAndAssert<HTMLElement>(table, 'tbody tr.table');
        const description = queryAndAssert<HTMLElement>(row, 'td.description');
        assert.equal(getComputedStyle(table).borderCollapse, 'separate');
        assert.equal(getComputedStyle(table).borderTopLeftRadius, '10px');
        assert.equal(getComputedStyle(name).fontSize, '13px');
        assert.equal(getComputedStyle(description).fontSize, '13px');
        assert.closeTo(
          name.getBoundingClientRect().width,
          (table.getBoundingClientRect().width - 2) * 0.25,
          2
        );
        assert.isAtLeast(row.getBoundingClientRect().height, 40);
        element.style.setProperty('--font-weight-medium', '500');
        assert.equal(getComputedStyle(name).fontWeight, '500');
        const list = queryAndAssert<GrListView>(element, 'gr-list-view');
        await list.updateComplete;
        const create = queryAndAssert<HTMLElement>(list, '#createNew');
        assert.equal(
          getComputedStyle(create)
            .getPropertyValue('--md-filled-button-container-height')
            .trim(),
          '44px'
        );
        assert.equal(
          getComputedStyle(create)
            .getPropertyValue('--md-filled-button-label-text-size')
            .trim(),
          '14px'
        );
      } finally {
        element.style.removeProperty('--font-weight-medium');
        await setViewport(previousViewport);
      }
    });

    test('renders visibility and missing descriptions', async () => {
      element.groups = [
        createGroup('restricted', 0),
        {
          ...createGroup('visible', 1),
          description: '',
          options: {visible_to_all: true},
        },
      ];
      element.loading = false;
      await element.updateComplete;

      assert.equal(
        queryAndAssert(
          element,
          '.groupVisibility.restricted'
        ).textContent?.trim(),
        'Restricted'
      );
      assert.equal(
        queryAndAssert(
          element,
          '.groupVisibility.restricted gr-icon'
        ).getAttribute('icon'),
        'lock'
      );
      assert.equal(
        queryAndAssert(element, '.groupVisibility.visible').textContent?.trim(),
        'Visible to all'
      );
      assert.equal(
        queryAndAssert(
          element,
          '.groupVisibility.visible gr-icon'
        ).getAttribute('icon'),
        'visibility'
      );
      assert.equal(
        queryAndAssert(
          element,
          'td.description[data-empty] .emptyValue'
        ).textContent?.trim(),
        '—'
      );
      const link = queryAndAssert<HTMLAnchorElement>(element, '.groupNameLink');
      assert.equal(link.textContent?.trim(), 'restricted0');
      assert.equal(
        link.getAttribute('href'),
        element.computeGroupUrl(element.groups[0].id)
      );
      assert.isOk(query(link, '.groupIcon'));
      assert.isOk(query(link, '.groupChevron'));
      assert.deepEqual(
        Array.from(
          queryAndAssert(element, 'tr.table').children,
          cell => cell.className
        ),
        ['name', 'visibleToAll', 'description']
      );
    });

    suite('loading', () => {
      test('correct contents are displayed', async () => {
        assert.isTrue(element.loading);
        const loadingRow = queryAndAssert(element, '#loading');
        const table = queryAndAssert(element, '#list');
        assert.isTrue(loadingRow.classList.contains('loading'));
        assert.equal(table.getAttribute('aria-busy'), 'true');
        assert.equal(loadingRow.textContent?.trim(), 'Loading...');

        element.loading = false;
        element.groups = createGroupList('test', 25);
        await element.updateComplete;

        assert.isFalse(loadingRow.classList.contains('loading'));
        assert.equal(table.getAttribute('aria-busy'), 'false');
        assert.equal(getComputedStyle(loadingRow).display, 'none');
      });
    });

    suite('create new', () => {
      test('handleCreateClicked called when create-click fired', async () => {
        const handleCreateClickedStub = sinon.stub(
          element,
          'handleCreateClicked'
        );
        // The template binds the method directly, so render the stub.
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
          queryAndAssert<HTMLDialogElement>(element, '#createModal'),
          'showModal'
        );
        element.handleCreateClicked();
        assert.isTrue(openStub.called);
      });

      test('handleCreateGroup called when confirm fired', () => {
        const handleCreateGroupStub = sinon
          .stub(element, 'handleCreateGroup')
          .resolves();
        queryAndAssert<GrDialog>(element, '#createDialog').dispatchEvent(
          new CustomEvent('confirm', {
            composed: true,
            bubbles: true,
          })
        );
        assert.isTrue(handleCreateGroupStub.called);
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
  });

  suite('legacy layout', () => {
    function createGroup(name: string, counter: number) {
      return {
        name: `${name}${counter}` as GroupName,
        id: '59b92f35489e62c80d1ab1bf0c2d17843038df8b' as GroupId,
        url: '#/admin/groups/uuid-59b92f35489e62c80d1ab1bf0c2d17843038df8b',
        options: {
          visible_to_all: false,
        },
        description: 'Gerrit Site Administrators',
        group_id: 1,
        owner: 'Administrators',
        owner_id: '7ca042f4d5847936fcb90ca91057673157fd06fc',
      };
    }

    function createGroupList(name: string, n: number) {
      const groups = [];
      for (let i = 0; i < n; ++i) {
        groups.push(createGroup(name, i));
      }
      return groups;
    }

    function createGroupObjectList(name: string, n: number) {
      const groups: GroupNameToGroupInfoMap = {};
      for (let i = 0; i < n; ++i) {
        groups[`${name}${i}`] = createGroup(name, i);
      }
      return groups;
    }

    let element: GrAdminGroupList;
    let groups: GroupNameToGroupInfoMap;

    const value: AdminViewState = {
      view: GerritView.ADMIN,
      adminView: AdminChildView.GROUPS,
    };

    setup(async () => {
      stubExperimentFlags('isEnabled')
        .withArgs(KnownExperimentId.ADMIN_MODERN_LAYOUT)
        .returns(false);
      element = await fixture(
        html`<gr-admin-group-list></gr-admin-group-list>`
      );
    });

    test('render', () => {
      assert.shadowDom.equal(
        element,
        /* HTML */ `
          <gr-list-view>
            <table class="genericList" id="list">
              <tbody>
                <tr class="headerRow">
                  <th class="name topHeader">Group Name</th>
                  <th class="description topHeader">Group Description</th>
                  <th class="topHeader visibleToAll">Visible To All</th>
                </tr>
                <tr class="loading loadingMsg" id="loading">
                  <td>Loading...</td>
                </tr>
              </tbody>
              <tbody class="loading"></tbody>
            </table>
          </gr-list-view>
          <dialog id="createModal" tabindex="-1">
            <gr-dialog
              class="confirmDialog"
              confirm-label="Create"
              confirm-on-enter=""
              disabled=""
              id="createDialog"
              role="dialog"
            >
              <div class="header" slot="header">Create Group</div>
              <div class="main" slot="main">
                <gr-create-group-dialog id="createNewModal">
                </gr-create-group-dialog>
              </div>
            </gr-dialog>
          </dialog>
        `
      );
    });

    suite('list with groups', () => {
      setup(async () => {
        groups = createGroupObjectList('test', 26);
        stubRestApi('getGroups').returns(Promise.resolve(groups));
        element.params = value;
        element.paramsChanged();
        await element.updateComplete;
      });

      test('test for test group in the list', () => {
        assert.equal(element.groups[1].name, 'test1' as GroupName);
        assert.equal(element.groups[1].options!.visible_to_all, false);
      });

      test('groups', () => {
        const table = queryAndAssert(element, 'table');
        const rows = table.querySelectorAll('tr.table');
        assert.equal(rows.length, element.groupsPerPage);
      });

      test('maybeOpenCreateModal', async () => {
        const modalOpen = sinon.stub(
          queryAndAssert<HTMLDialogElement>(element, '#createModal'),
          'showModal'
        );
        await element.maybeOpenCreateModal();
        assert.isFalse(modalOpen.called);
        await element.maybeOpenCreateModal(undefined);
        assert.isFalse(modalOpen.called);
        value.openCreateModal = true;
        await element.maybeOpenCreateModal(value);
        assert.isTrue(modalOpen.called);
      });
    });

    suite('test with 25 groups', () => {
      setup(async () => {
        groups = createGroupObjectList('test', 25);
        stubRestApi('getGroups').returns(Promise.resolve(groups));
        element.params = value;
        await element.paramsChanged();
        await element.updateComplete;
      });

      test('groups', () => {
        const table = queryAndAssert(element, 'table');
        const rows = table.querySelectorAll('tr.table');
        assert.equal(rows.length, element.groupsPerPage);
      });
    });

    suite('filter', () => {
      test('paramsChanged', async () => {
        const getGroupsStub = stubRestApi('getGroups');
        getGroupsStub.returns(Promise.resolve(groups));
        value.filter = 'test';
        value.offset = 25;
        element.params = value;
        await element.paramsChanged();
        assert.isTrue(getGroupsStub.lastCall.calledWithExactly('test', 25, 25));
      });
    });

    suite('loading', async () => {
      test('correct contents are displayed', async () => {
        assert.isTrue(element.loading);
        assert.equal(
          getComputedStyle(
            queryAndAssert<HTMLTableElement>(element, '#loading')
          ).display,
          'block'
        );

        element.loading = false;
        element.groups = createGroupList('test', 25);

        await element.updateComplete;
        assert.equal(
          getComputedStyle(
            queryAndAssert<HTMLTableElement>(element, '#loading')
          ).display,
          'none'
        );
      });
    });

    suite('create new', () => {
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
        const openStub = sinon.stub(
          queryAndAssert<HTMLDialogElement>(element, '#createModal'),
          'showModal'
        );
        element.handleCreateClicked();
        assert.isTrue(openStub.called);
      });

      test('handleCreateGroup called when confirm fired', () => {
        const handleCreateGroupStub = sinon.stub(
          element,
          'legacyHandleCreateGroup'
        );
        queryAndAssert<GrDialog>(element, '#createDialog').dispatchEvent(
          new CustomEvent('confirm', {
            composed: true,
            bubbles: true,
          })
        );
        assert.isTrue(handleCreateGroupStub.called);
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
  });
});
