/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../../test/common-test-setup';
import './gr-group-audit-log';
import {
  addListenerForTest,
  mockPromise,
  queryAll,
  queryAndAssert,
  stubFlags as stubExperimentFlags,
  stubRestApi,
} from '../../../test/test-utils';
import {GrGroupAuditLog} from './gr-group-audit-log';
import {
  GroupAuditEventInfo,
  GroupAuditEventType,
  GroupId,
  GroupInfo,
  GroupName,
  Timestamp,
} from '../../../types/common';
import {
  createAccountWithId,
  createGroupAuditEventInfo,
  createGroupInfo,
  createServerInfo,
} from '../../../test/test-data-generators';
import {PageErrorEvent} from '../../../types/events';
import {assert, fixture, html, waitUntil} from '@open-wc/testing';
import {setViewport} from '@web/test-runner-commands';
import {ErrorCallback} from '../../../api/rest';
import {GrListView} from '../../shared/gr-list-view/gr-list-view';
import {MdOutlinedButton} from '@material/web/button/outlined-button';
import {GrAccountLabel} from '../../shared/gr-account-label/gr-account-label';
import {createGroupUrl} from '../../../models/views/group';
import {KnownExperimentId} from '../../../services/flags/flags';

suite('gr-group-audit-log tests', () => {
  const groupId = 'test-group' as GroupId;

  const date = '2017-09-19 12:00:00.000000000' as Timestamp;

  function createUserEvent(index = 0): GroupAuditEventInfo {
    return {
      ...createGroupAuditEventInfo(GroupAuditEventType.ADD_USER),
      type: GroupAuditEventType.ADD_USER,
      date,
      member: {
        ...createAccountWithId(100 + index),
        name: `Member ${index}`,
        username: `member${index}`,
      },
      user: {
        ...createAccountWithId(42),
        name: 'Audit Admin',
        username: 'admin',
      },
    };
  }

  function createGroupEvent(removed = true): GroupAuditEventInfo {
    const type = removed
      ? GroupAuditEventType.REMOVE_GROUP
      : GroupAuditEventType.ADD_GROUP;
    return {
      ...createGroupAuditEventInfo(type),
      type,
      date,
      member: {
        ...createGroupInfo('reviewers-id'),
        name: 'Reviewers' as GroupName,
      },
      user: {...createAccountWithId(43), name: 'Other Admin'},
    };
  }

  let element: GrGroupAuditLog;

  suite('modern layout', () => {
    setup(async () => {
      stubExperimentFlags('isEnabled')
        .withArgs(KnownExperimentId.ADMIN_MODERN_LAYOUT)
        .returns(true);
      element = await fixture(html`<gr-group-audit-log></gr-group-audit-log>`);
    });

    function listView() {
      return queryAndAssert<GrListView>(element, 'gr-list-view');
    }

    async function settle() {
      await element.updateComplete;
      await listView().updateComplete;
    }

    async function loadEvents(events: GroupAuditEventInfo[]) {
      const stub = stubRestApi('getGroupAuditLog').resolves(events);
      element.groupId = groupId;
      await settle();
      await waitUntil(() => !listView().loading);
      await settle();
      return stub;
    }

    async function filter(value: string) {
      listView().dispatchEvent(
        new CustomEvent('local-filter-changed', {detail: value})
      );
      await settle();
    }

    async function page(offset: number) {
      listView().dispatchEvent(
        new CustomEvent('local-page-changed', {detail: offset})
      );
      await settle();
    }

    function resultCount() {
      return queryAndAssert(element, '.resultCount')
        .textContent?.trim()
        .replace(/\s+/g, ' ');
    }

    suite('loading', () => {
      let pending: ReturnType<typeof mockPromise<GroupAuditEventInfo[]>>;
      let previousViewport: {width: number; height: number};

      setup(async () => {
        previousViewport = {
          width: window.innerWidth,
          height: window.innerHeight,
        };
        await setViewport({width: 1280, height: 800});
        pending = mockPromise<GroupAuditEventInfo[]>();
        stubRestApi('getGroupAuditLog').returns(pending);
        element.groupId = groupId;
        await settle();
        await waitUntil(() => listView().hasAttribute('desktop-layout'));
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
            <gr-list-view
              modern-layout=""
              desktop-layout=""
              local-filter=""
              local-pagination=""
            >
              <header class="pageHeading" slot="heading">
                <gr-icon aria-hidden="true" icon="history"></gr-icon>
                <h1>Audit log</h1>
                <p>View the history of membership changes in this group.</p>
              </header>
              <table aria-label="Group audit log" class="genericList" id="list">
                <thead>
                  <tr class="headerRow">
                    <th class="date" scope="col">Date</th>
                    <th class="auditType" scope="col">Type</th>
                    <th class="member" scope="col">Member</th>
                    <th class="by-user" scope="col">By user</th>
                  </tr>
                </thead>
                <tbody>
                  <tr class="message">
                    <td colspan="4">
                      <div class="emptyState" role="status">
                        <gr-icon aria-hidden="true" icon="history"></gr-icon>
                        <p>Loading…</p>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </gr-list-view>
          `
        );
      });
    });

    test('renders user and group events', async () => {
      const user = createUserEvent();
      const group = createGroupEvent();
      await loadEvents([user, group]);
      const rows = queryAll<HTMLTableRowElement>(element, 'tr.table');
      assert.lengthOf(rows, 2);
      assert.equal(
        rows[0].querySelector('.eventType.added')?.textContent?.trim(),
        'Added'
      );
      assert.equal(
        queryAndAssert(rows[0], '.eventType.added gr-icon').getAttribute(
          'icon'
        ),
        'add'
      );
      assert.equal(
        rows[1].querySelector('.eventType.removed')?.textContent?.trim(),
        'Removed'
      );
      assert.equal(
        queryAndAssert(rows[1], '.eventType.removed gr-icon').getAttribute(
          'icon'
        ),
        'remove'
      );
      assert.equal(
        rows[0].querySelector('.member .accountId')?.textContent?.trim(),
        '(100)'
      );
      assert.equal(
        rows[0].querySelector('.by-user .accountId')?.textContent?.trim(),
        '(42)'
      );
      const link = rows[1].querySelector<HTMLAnchorElement>('.member a');
      assert.equal(link?.textContent?.trim(), 'Reviewers');
      assert.equal(
        link?.querySelector('.groupAvatar gr-icon')?.getAttribute('icon'),
        'groups'
      );
      assert.equal(
        link?.querySelector('.groupAvatar')?.getAttribute('aria-hidden'),
        'true'
      );
      assert.isNull(rows[0].querySelector('.member .groupAvatar'));
      assert.isNull(rows[1].querySelector('.member gr-account-label'));
      assert.isNotNull(rows[1].querySelector('.by-user gr-account-label'));
      assert.equal(
        link?.getAttribute('href'),
        createGroupUrl({groupId: 'reviewers-id' as GroupId})
      );
      assert.equal(resultCount(), 'Showing 1–2 of 2 events');
    });

    test('renders the group icon for added groups as well', async () => {
      await loadEvents([createGroupEvent(false)]);
      const link = queryAndAssert<HTMLAnchorElement>(
        element,
        '.member a.groupIdentity'
      );
      assert.equal(
        link.querySelector('gr-icon')?.getAttribute('icon'),
        'groups'
      );
      assert.equal(link.textContent?.trim(), 'Reviewers');
      assert.equal(
        link.getAttribute('href'),
        createGroupUrl({groupId: 'reviewers-id' as GroupId})
      );
      assert.equal(
        queryAndAssert(element, '.eventType.added').textContent?.trim(),
        'Added'
      );
    });

    test('aligns mobile member and actor labels and identity columns', async () => {
      const previousViewport = {
        width: window.innerWidth,
        height: window.innerHeight,
      };
      try {
        await setViewport({width: 375, height: 800});
        await loadEvents([createUserEvent(), createGroupEvent()]);
        await waitUntil(() => !element.hasAttribute('desktop-layout'));
        for (const row of queryAll<HTMLElement>(element, 'tr.table')) {
          const member = queryAndAssert<HTMLElement>(
            row,
            '.member .fieldLabel'
          );
          const actor = queryAndAssert<HTMLElement>(
            row,
            '.by-user .fieldLabel'
          );
          assert.closeTo(
            member.getBoundingClientRect().left,
            actor.getBoundingClientRect().left,
            1
          );
          const memberIdentity = queryAndAssert<HTMLElement>(
            row,
            '.member .identity, .member .groupIdentity'
          );
          const actorIdentity = queryAndAssert<HTMLElement>(
            row,
            '.by-user .identity'
          );
          assert.closeTo(
            memberIdentity.getBoundingClientRect().left,
            actorIdentity.getBoundingClientRect().left,
            1
          );
        }
      } finally {
        await setViewport(previousViewport);
      }
    });

    test('uses generated avatars for members and audit actors', async () => {
      await loadEvents([createUserEvent(), createGroupEvent()]);
      const identities = queryAll<HTMLElement>(element, '.accountIdentity');
      assert.lengthOf(identities, 3);
      const groupIcon = queryAndAssert<HTMLElement>(element, '.groupAvatar');
      const config = {
        ...createServerInfo(),
        plugin: {has_avatars: true, js_resource_paths: []},
      };
      stubRestApi('getConfig').resolves(config);
      const initials = ['M', 'A', 'O'];

      for (const [index, identity] of identities.entries()) {
        const label = queryAndAssert<GrAccountLabel>(
          identity,
          'gr-account-label'
        );
        const account = label.account!;
        label.config = config;
        label.account = {...account, avatars: []};
        await label.updateComplete;

        const generated = queryAndAssert<HTMLElement>(
          label,
          '.generated-avatar'
        );
        assert.isTrue(label.generateAvatar);
        assert.equal(generated.textContent?.trim(), initials[index]);
        assert.equal(generated.getAttribute('aria-hidden'), 'true');
        assert.isNotNull(generated.closest('a.ownerLink'));
        assert.isTrue(label.avatarShown);
        assert.isNull(label.shadowRoot!.querySelector('gr-avatar'));
        const size = generated.getBoundingClientRect();
        assert.closeTo(
          size.width,
          groupIcon.getBoundingClientRect().width,
          0.1
        );
        assert.closeTo(
          size.height,
          groupIcon.getBoundingClientRect().height,
          0.1
        );

        label.account = {
          ...account,
          avatars: [
            {
              url: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
              height: 32,
            },
          ],
        };
        await label.updateComplete;
        const avatar = queryAndAssert<HTMLElement>(label, 'gr-avatar');
        await waitUntil(() => !avatar.hidden);
        assert.isNull(label.shadowRoot!.querySelector('.generated-avatar'));
        assert.isNotNull(avatar.closest('a.ownerLink'));
        assert.closeTo(avatar.getBoundingClientRect().width, size.width, 0.1);
        assert.closeTo(avatar.getBoundingClientRect().height, size.height, 0.1);

        label.config = {
          ...config,
          plugin: {...config.plugin, has_avatars: false},
        };
        await label.updateComplete;
        assert.equal(
          queryAndAssert(label, '.generated-avatar').textContent?.trim(),
          initials[index]
        );
        assert.isNull(label.shadowRoot!.querySelector('gr-avatar'));
      }
      assert.equal(
        groupIcon.querySelector('gr-icon')?.getAttribute('icon'),
        'groups'
      );
      assert.notEqual(getComputedStyle(groupIcon).display, 'none');
    });

    test('paginates locally and clamps offsets', async () => {
      const events = Array.from({length: 63}, (_, i) => createUserEvent(i));
      const stub = await loadEvents(events);
      assert.equal(listView().itemsPerPage, 30);
      assert.lengthOf(queryAll(element, 'tr.table'), 30);
      assert.equal(resultCount(), 'Showing 1–30 of 63 events');
      assert.deepEqual(listView().items, events);

      await page(30);
      assert.equal(listView().offset, 30);
      assert.lengthOf(queryAll(element, 'tr.table'), 30);
      assert.equal(resultCount(), 'Showing 31–60 of 63 events');
      assert.equal(
        queryAndAssert(
          element,
          'tr.table .member .accountId'
        ).textContent?.trim(),
        '(130)'
      );

      await page(100);
      assert.equal(listView().offset, 60);
      assert.lengthOf(queryAll(element, 'tr.table'), 3);
      assert.equal(resultCount(), 'Showing 61–63 of 63 events');

      await page(-30);
      assert.equal(listView().offset, 0);
      assert.equal(resultCount(), 'Showing 1–30 of 63 events');
      assert.isTrue(stub.calledOnce);
    });

    test('Previous and Next paginate without refetching', async () => {
      const events = Array.from({length: 63}, (_, i) => createUserEvent(i));
      const stub = await loadEvents(events);
      const first = queryAndAssert<MdOutlinedButton>(listView(), '#prevArrow');
      const last = queryAndAssert<MdOutlinedButton>(listView(), '#nextArrow');
      await Promise.all([first.updateComplete, last.updateComplete]);
      assert.isTrue(first.disabled);
      assert.isFalse(last.disabled);
      last.click();
      await settle();
      await last.updateComplete;
      last.click();
      await settle();
      assert.equal(listView().offset, 60);
      assert.equal(resultCount(), 'Showing 61–63 of 63 events');
      await first.updateComplete;
      first.click();
      await settle();
      await first.updateComplete;
      first.click();
      await settle();
      assert.equal(listView().offset, 0);
      assert.equal(resultCount(), 'Showing 1–30 of 63 events');
      assert.isTrue(stub.calledOnce);
    });

    test('filters locally by member, actor and event type', async () => {
      const user = createUserEvent();
      const group = createGroupEvent();
      const stub = await loadEvents([user, group]);
      assert.equal(
        listView().filterPlaceholder,
        'Filter by date, member or user'
      );
      for (const [term, match] of [
        ['  MEMBER0  ', user],
        ['Audit Admin', user],
        ['100', user],
        ['ADD_USER', user],
        ['added admin', user],
        ['Reviewers', group],
        ['reviewers-id', group],
        ['Other Admin', group],
        ['removed reviewers', group],
        ['REMOVE_GROUP', group],
      ] as const) {
        await filter(term);
        assert.deepEqual(listView().items, [match], term);
        assert.lengthOf(queryAll(element, 'tr.table'), 1, term);
        assert.equal(resultCount(), 'Showing 1–1 of 1 events');
      }
      await filter('');
      assert.deepEqual(listView().items, [user, group]);
      assert.isTrue(stub.calledOnce);
    });

    test('filters by raw, ISO and formatted dates', async () => {
      const event = createUserEvent();
      const stub = await loadEvents([event]);
      const timestamp = new Date('2017-09-19T12:00:00.000Z');
      // Format the same instant in the runner's timezone to avoid assuming UTC.
      for (const term of [
        '2017-09-19',
        '2017-09-19T12:00:00.000Z',
        new Intl.DateTimeFormat('en-GB', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        }).format(timestamp),
        new Intl.DateTimeFormat('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        }).format(timestamp),
        new Intl.DateTimeFormat('en-GB', {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
        }).format(timestamp),
      ]) {
        await filter(term);
        assert.deepEqual(listView().items, [event], term);
      }
      await filter('1900-01-01');
      assert.deepEqual(listView().items, []);
      assert.isTrue(stub.calledOnce);
    });

    test('resets pagination when filtering', async () => {
      const events = Array.from({length: 42}, (_, i) => createUserEvent(i));
      const stub = await loadEvents(events);
      await page(30);
      assert.equal(listView().offset, 30);
      await filter('member41');
      assert.equal(listView().offset, 0);
      assert.deepEqual(listView().items, [events[41]]);
      assert.equal(resultCount(), 'Showing 1–1 of 1 events');
      await filter('');
      assert.equal(listView().offset, 0);
      assert.lengthOf(queryAll(element, 'tr.table'), 30);
      assert.isTrue(stub.calledOnce);
    });

    test('renders empty audit log', async () => {
      await loadEvents([]);
      assert.equal(
        queryAndAssert(element, '.emptyState p').textContent?.trim(),
        'No audit events found.'
      );
      assert.lengthOf(queryAll(element, 'tr.table'), 0);
      assert.lengthOf(queryAll(element, '.resultCount'), 0);
    });

    test('renders no matching events and recovers when filter is cleared', async () => {
      const stub = await loadEvents([createUserEvent()]);
      await filter('nonexistent');
      assert.equal(
        queryAndAssert(element, '.emptyState p').textContent?.trim(),
        'No matching audit events found.'
      );
      assert.equal(
        queryAndAssert(element, '.emptyState gr-icon').getAttribute('icon'),
        'search'
      );
      assert.lengthOf(queryAll(element, '.resultCount'), 0);
      await filter('');
      assert.lengthOf(queryAll(element, 'tr.table'), 1);
      assert.isTrue(stub.calledOnce);
    });

    test('resets filter and pagination when the group changes', async () => {
      const events = Array.from({length: 42}, (_, i) => createUserEvent(i));
      const stub = await loadEvents(events);
      await filter('admin');
      await page(30);
      assert.equal(listView().offset, 30);
      const next = createGroupEvent();
      stub.resolves([next]);
      element.groupId = 'other-group' as GroupId;
      await settle();
      await waitUntil(() => !listView().loading);
      await settle();
      assert.equal(listView().filter, '');
      assert.equal(listView().offset, 0);
      assert.deepEqual(listView().items, [next]);
      assert.isTrue(stub.calledTwice);
    });

    test('ignores stale responses when the group changes', async () => {
      const oldResponse = mockPromise<GroupAuditEventInfo[]>();
      const newResponse = mockPromise<GroupAuditEventInfo[]>();
      const stub = stubRestApi('getGroupAuditLog');
      const otherGroup = 'other-group' as GroupId;
      stub.withArgs(groupId).returns(oldResponse);
      stub.withArgs(otherGroup).returns(newResponse);
      element.groupId = groupId;
      await settle();
      element.groupId = otherGroup;
      await settle();
      const latest = createGroupEvent();
      newResponse.resolve([latest]);
      await newResponse;
      await waitUntil(() => !listView().loading);
      await settle();
      oldResponse.resolve([createUserEvent()]);
      await oldResponse;
      await settle();
      assert.deepEqual(listView().items, [latest]);
      assert.equal(resultCount(), 'Showing 1–1 of 1 events');
      assert.isTrue(stub.calledTwice);
    });

    test('renders a load error when the API rejects', async () => {
      stubRestApi('getGroupAuditLog').rejects(new Error('Request failed'));
      element.groupId = groupId;
      await settle();
      await waitUntil(() => !listView().loading);
      await settle();
      assert.equal(
        queryAndAssert(element, '.emptyState p').textContent?.trim(),
        'Unable to load audit log.'
      );
      assert.lengthOf(queryAll(element, '.resultCount'), 0);
    });

    suite('members', () => {
      test('test getNameForGroup', () => {
        let member: GroupInfo = {
          ...createGroupInfo(),
          name: 'test-name' as GroupName,
        };
        assert.equal(element.getNameForGroup(member), 'test-name');

        member = createGroupInfo('test-id');
        assert.equal(element.getNameForGroup(member), 'test-id');
        assert.equal(
          element.getNameForGroup(createGroupInfo('test%20id')),
          'test id'
        );
        assert.equal(element.getNameForGroup(createGroupInfo('bad%')), 'bad%');
      });

      test('test isGroupEvent', () => {
        assert.isTrue(
          element.isGroupEvent(
            createGroupAuditEventInfo(GroupAuditEventType.ADD_GROUP)
          )
        );
        assert.isTrue(
          element.isGroupEvent(
            createGroupAuditEventInfo(GroupAuditEventType.REMOVE_GROUP)
          )
        );

        assert.isFalse(
          element.isGroupEvent(
            createGroupAuditEventInfo(GroupAuditEventType.ADD_USER)
          )
        );
        assert.isFalse(
          element.isGroupEvent(
            createGroupAuditEventInfo(GroupAuditEventType.REMOVE_USER)
          )
        );
      });
    });

    suite('users', () => {
      test('test getIdForUser', () => {
        const user = {
          ...createAccountWithId(12),
          username: 'test-user',
        };
        assert.equal(element.getIdForUser(user), ' (12)');
      });

      test('test _account_id not present', () => {
        const account = {
          user: {
            username: 'test-user',
          },
        };
        assert.equal(element.getIdForUser(account.user), '');
      });
    });

    suite('404', () => {
      test('fires page-error', async () => {
        const response = new Response(null, {status: 404});
        stubRestApi('getGroupAuditLog').callsFake(
          (_group: string | undefined, errFn?: ErrorCallback) => {
            errFn?.(response);
            return Promise.resolve(undefined);
          }
        );

        const pageErrorCalled = mockPromise();
        addListenerForTest(document, 'page-error', e => {
          assert.deepEqual((e as PageErrorEvent).detail.response, response);
          pageErrorCalled.resolve();
        });

        element.groupId = groupId;
        await pageErrorCalled;
        await waitUntil(() => !listView().loading);
        await settle();
        assert.equal(
          queryAndAssert(element, '.emptyState p').textContent?.trim(),
          'Unable to load audit log.'
        );
      });
    });
  });

  suite('legacy layout', () => {
    let element: GrGroupAuditLog;

    setup(async () => {
      stubExperimentFlags('isEnabled')
        .withArgs(KnownExperimentId.ADMIN_MODERN_LAYOUT)
        .returns(false);
      element = await fixture(html`<gr-group-audit-log></gr-group-audit-log>`);
    });

    test('render', () => {
      assert.shadowDom.equal(
        element,
        /* HTML */ `
          <table class="genericList" id="list">
            <tbody>
              <tr class="headerRow">
                <th class="date topHeader">Date</th>
                <th class="topHeader type">Type</th>
                <th class="member topHeader">Member</th>
                <th class="by-user topHeader">By User</th>
              </tr>
              <tr class="loading loadingMsg" id="loading">
                <td>Loading...</td>
              </tr>
            </tbody>
          </table>
        `
      );
    });

    suite('members', () => {
      test('test getNameForGroup', () => {
        let member: GroupInfo = {
          ...createGroupInfo(),
          name: 'test-name' as GroupName,
        };
        assert.equal(element.getNameForGroup(member), 'test-name');

        member = createGroupInfo('test-id');
        assert.equal(element.getNameForGroup(member), 'test-id');
      });

      test('test isGroupEvent', () => {
        assert.isTrue(
          element.isGroupEvent(
            createGroupAuditEventInfo(GroupAuditEventType.ADD_GROUP)
          )
        );
        assert.isTrue(
          element.isGroupEvent(
            createGroupAuditEventInfo(GroupAuditEventType.REMOVE_GROUP)
          )
        );

        assert.isFalse(
          element.isGroupEvent(
            createGroupAuditEventInfo(GroupAuditEventType.ADD_USER)
          )
        );
        assert.isFalse(
          element.isGroupEvent(
            createGroupAuditEventInfo(GroupAuditEventType.REMOVE_USER)
          )
        );
      });
    });

    suite('users', () => {
      test('test getIdForUser', () => {
        const user = {
          ...createAccountWithId(12),
          username: 'test-user',
        };
        assert.equal(element.getIdForUser(user), ' (12)');
      });

      test('test _account_id not present', () => {
        const account = {
          user: {
            username: 'test-user',
          },
        };
        assert.equal(element.getIdForUser(account.user), '');
      });
    });

    suite('404', () => {
      test('fires page-error', async () => {
        element.groupId = '1' as GroupId;
        await element.updateComplete;

        const response = {...new Response(), status: 404};
        stubRestApi('getGroupAuditLog').callsFake((_group, errFn) => {
          if (errFn) errFn(response);
          return Promise.resolve(undefined);
        });

        const pageErrorCalled = mockPromise();
        addListenerForTest(document, 'page-error', e => {
          assert.deepEqual((e as PageErrorEvent).detail.response, response);
          pageErrorCalled.resolve();
        });

        element.legacyGetAuditLogs();
        await pageErrorCalled;
      });
    });
  });
});
