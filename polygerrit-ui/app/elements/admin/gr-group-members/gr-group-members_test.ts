/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import * as sinon from 'sinon';
import '../../../test/common-test-setup';
import './gr-group-members';
import {GrGroupMembers, ItemType} from './gr-group-members';
import {
  addListenerForTest,
  mockPromise,
  queryAll,
  queryAndAssert,
  stubBaseUrl,
  stubFlags as stubExperimentFlags,
  stubRestApi,
  waitUntil,
} from '../../../test/test-utils';
import {
  AccountId,
  AccountInfo,
  EmailAddress,
  GroupId,
  GroupInfo,
  GroupName,
} from '../../../types/common';
import {GrButton} from '../../shared/gr-button/gr-button';
import {type GrAccountLabel} from '../../shared/gr-account-label/gr-account-label';
import {GrAutocomplete} from '../../shared/gr-autocomplete/gr-autocomplete';
import {GrAvatar} from '../../shared/gr-avatar/gr-avatar';
import {setViewport} from '@web/test-runner-commands';
import {PageErrorEvent} from '../../../types/events';
import {assert, fixture, html} from '@open-wc/testing';
import {type MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import {type MdOutlinedButton} from '@material/web/button/outlined-button';
import {LitElement} from 'lit';
import {createServerInfo} from '../../../test/test-data-generators';
import {KnownExperimentId} from '../../../services/flags/flags';

suite('gr-group-members tests', () => {
  let element: GrGroupMembers;

  let groups: GroupInfo;
  let groupMembers: AccountInfo[];
  let includedGroups: GroupInfo[];
  let groupStub: sinon.SinonStub;
  let membersStub: sinon.SinonStub;
  let includedGroupsStub: sinon.SinonStub;

  suite('modern layout', () => {
    setup(async () => {
      stubExperimentFlags('isEnabled')
        .withArgs(KnownExperimentId.ADMIN_MODERN_LAYOUT)
        .returns(true);
      groups = {
        id: 'testId1' as GroupId,
        name: 'Administrators' as GroupName,
        owner: 'Administrators',
        group_id: 1,
      };

      groupMembers = [
        {
          _account_id: 1000097 as AccountId,
          name: 'Jane Roe',
          email: 'jane.roe@example.com' as EmailAddress,
          username: 'jane',
        },
        {
          _account_id: 1000096 as AccountId,
          name: 'Test User',
          email: 'john.doe@example.com' as EmailAddress,
        },
        {
          _account_id: 1000095 as AccountId,
          name: 'Gerrit',
        },
        {
          _account_id: 1000098 as AccountId,
        },
      ];

      includedGroups = [
        {
          url: 'https://group/url',
          options: {
            visible_to_all: false,
          },
          id: 'testId' as GroupId,
          name: 'testName' as GroupName,
        },
        {
          url: '/group/url',
          options: {
            visible_to_all: false,
          },
          id: 'testId2' as GroupId,
          name: 'testName2' as GroupName,
        },
        {
          url: '#/group/url',
          options: {
            visible_to_all: false,
          },
          id: 'testId3' as GroupId,
          name: 'testName3' as GroupName,
        },
      ];

      stubRestApi('queryAccounts').callsFake((input: string) => {
        if (input.startsWith('test')) {
          return Promise.resolve([
            {
              _account_id: 1000096 as AccountId,
              name: 'test-account',
              email: 'test.account@example.com' as EmailAddress,
              username: 'test123',
              display_name: 'display-test-account',
            },
            {
              _account_id: 1001439 as AccountId,
              name: 'test-admin',
              email: 'test.admin@example.com' as EmailAddress,
              username: 'test_admin',
            },
            {
              _account_id: 1001439 as AccountId,
              name: 'test-git',
              username: 'test_git',
            },
          ]);
        } else {
          return Promise.resolve([]);
        }
      });
      stubRestApi('getSuggestedGroups').callsFake((input: string) => {
        if (input.startsWith('test')) {
          return Promise.resolve({
            'test-admin': {
              id: '1ce023d3fb4e4260776fb92cd08b52bbd21ce70a',
            },
            'test/Administrator (admin)': {
              id: 'test%3Aadmin',
            },
          });
        } else {
          return Promise.resolve({});
        }
      });
      membersStub = stubRestApi('getGroupMembers').resolves(groupMembers);
      stubRestApi('getIsAdmin').resolves(false);
      stubRestApi('getIsGroupOwner').returns(Promise.resolve(true));
      includedGroupsStub =
        stubRestApi('getIncludedGroup').resolves(includedGroups);
      element = await fixture(html`<gr-group-members></gr-group-members>`);
      stubBaseUrl('https://test/site');
      element.groupId = 'testId1' as GroupId;
      groupStub = stubRestApi('getGroupConfig').returns(
        Promise.resolve(groups)
      );
      await element.loadGroupDetails();
      await element.updateComplete;
      await Promise.all(
        Array.from(
          queryAll<LitElement>(
            element,
            'gr-button, gr-account-label, gr-autocomplete, md-outlined-button, ' +
              'md-filled-button, md-text-button, ' +
              'md-outlined-text-field, gr-confirm-delete-item-dialog'
          ),
          child => child.updateComplete
        )
      );
    });

    async function toggleAdd(type: ItemType) {
      const row = type === ItemType.MEMBER ? 'addMemberRow' : 'addGroupRow';
      queryAndAssert<HTMLElement>(
        element,
        `.toggleAddButton[aria-controls="${row}"]`
      ).click();
      await element.updateComplete;
    }

    async function filterList(type: ItemType, value: string) {
      const id =
        type === ItemType.MEMBER ? 'memberFilter' : 'includedGroupFilter';
      const input = queryAndAssert<MdOutlinedTextField>(element, `#${id}`);
      input.value = value;
      input.dispatchEvent(new Event('input', {bubbles: true, composed: true}));
      await element.updateComplete;
    }

    function pageButton(type: ItemType, direction: 'Previous' | 'Next') {
      const label =
        type === ItemType.MEMBER ? 'Group members' : 'Included groups';
      return queryAndAssert<MdOutlinedButton>(
        element,
        `nav[aria-label="${label} pagination"] .pageButton:is(` +
          `[aria-label="${direction} page"], [data-aria-label="${direction} page"])`
      );
    }

    test('ignores a stale group response after navigation', async () => {
      const previous = mockPromise<GroupInfo>();
      const nextId = 'testId2' as GroupId;
      const nextGroup = {
        ...groups,
        id: nextId,
        name: 'Other group' as GroupName,
      };
      groupStub.withArgs(element.groupId).returns(previous);
      groupStub.withArgs(nextId).resolves(nextGroup);
      const loading = element.loadGroupDetails();
      element.groupId = nextId;
      await waitUntil(() => element.groupName === nextGroup.name);
      previous.resolve(groups);
      await loading;
      await element.updateComplete;
      assert.equal(element.groupName, nextGroup.name);
      assert.isTrue(membersStub.calledWith(nextGroup.name));
      assert.isTrue(includedGroupsStub.calledWith(nextGroup.name));
    });

    test('render', () => {
      // prettier-ignore
      assert.shadowDom.equal(
        element,
        /* HTML */ `
        <div class="main membersPage">
          <div id="loading" class="loadingState" role="status" hidden="">Loading...</div>
          <div id="loadedContent">
            <header class="pageHeading">
              <gr-icon icon="person" aria-hidden="true"></gr-icon>
              <h1 id="Title">Members</h1>
              <p>Manage group members and included groups.</p>
            </header>
            <div id="form">
              <section class="memberCard" aria-labelledby="members">
                <header class="cardHeading">
                  <span class="cardIcon" aria-hidden="true">
                    <gr-icon icon="group"></gr-icon>
                  </span>
                  <div class="cardHeadingContent">
                    <div class="cardHeadingTitle">
                      <h2 id="members">Group members</h2>
                      <span class="itemCount">4 members</span>
                    </div>
                    <p>Add individual users to this group.</p>
                  </div>
                  <md-filled-button
                    class="toggleAddButton"
                    data-aria-label="Add member"
                    aria-expanded="false"
                    aria-controls="addMemberRow"
                    has-icon=""
                    value=""
                  >
                    <gr-icon slot="icon" icon="add" aria-hidden="true"></gr-icon>
                    Add member
                  </md-filled-button>
                </header>
                <div id="addMemberRow" class="addRow" role="group" aria-labelledby="addMemberRowLabel" hidden="">
                  <span class="addSearchLabel" id="addMemberRowLabel">Find an account to add</span>
                  <gr-autocomplete
                    id="groupMemberSearchInput"
                    aria-label="Search by name, email or username"
                    disabled=""
                    placeholder="Search by name, email or username"
                    floating-suggestions=""
                  >
                    <gr-icon slot="leading-icon" icon="search" aria-hidden="true"></gr-icon>
                    <md-icon-button
                      slot="trailing-icon"
                      class="clearAddSearch"
                      data-aria-label="Clear account search"
                      hidden=""
                      disabled=""
                      value=""
                    >
                      <gr-icon icon="close" aria-hidden="true"></gr-icon>
                    </md-icon-button>
                  </gr-autocomplete>
                  <div class="addActions">
                    <md-text-button class="cancelAddButton" value="">Cancel</md-text-button>
                    <gr-button
                      id="saveGroupMember"
                      class="addButton"
                      primary=""
                      aria-label="Add member"
                      disabled=""
                      aria-disabled="true"
                      role="button"
                      tabindex="-1"
                    >
                      Add member
                    </gr-button>
                  </div>
                </div>
                <div class="listToolbar">
                  <md-outlined-text-field
                    id="memberFilter"
                    class="listFilter"
                    data-aria-label="Filter current members"
                    placeholder="Filter current members"
                    autocomplete=""
                    inputmode=""
                    type="text"
                    has-leading-icon=""
                  >
                    <gr-icon slot="leading-icon" icon="search" aria-hidden="true"></gr-icon>
                  </md-outlined-text-field>
                </div>
                <div class="memberList">
                  <table id="groupMembers" class="memberTable" role="table" aria-label="Group members">
                    <thead role="rowgroup">
                      <tr class="headerRow" role="row">
                        <th class="nameHeader" scope="col">Name</th>
                        <th class="emailAddressHeader" scope="col">Email address</th>
                        <th class="deleteHeader" scope="col">Actions</th>
                      </tr>
                    </thead>
                    <tbody role="rowgroup">
                      <tr class="memberRow" role="row">
                        <td class="nameColumn" role="cell">
                          <span class="memberIdentity">
                            <gr-account-label avatarshown="" clickable="" deselected="" generate-avatar=""></gr-account-label>
                          </span>
                        </td>
                        <td class="detailColumn secondaryValue" role="cell">
                          jane.roe@example.com
                        </td>
                        <td class="deleteColumn" role="cell">
                          <gr-button
                            class="deleteMembersButton removeButton"
                            link=""
                            data-index="0"
                            aria-label="Remove member"
                            aria-disabled="false"
                            role="button"
                            tabindex="0"
                          >
                            <span class="buttonContent">
                              <gr-icon icon="delete" aria-hidden="true"></gr-icon>
                              <span>Remove</span>
                            </span>
                          </gr-button>
                        </td>
                      </tr>
                      <tr class="memberRow" role="row">
                        <td class="nameColumn" role="cell">
                          <span class="memberIdentity">
                            <gr-account-label avatarshown="" clickable="" deselected="" generate-avatar=""></gr-account-label>
                          </span>
                        </td>
                        <td class="detailColumn secondaryValue" role="cell">
                          john.doe@example.com
                        </td>
                        <td class="deleteColumn" role="cell">
                          <gr-button
                            class="deleteMembersButton removeButton"
                            link=""
                            data-index="1"
                            aria-label="Remove member"
                            aria-disabled="false"
                            role="button"
                            tabindex="0"
                          >
                            <span class="buttonContent">
                              <gr-icon icon="delete" aria-hidden="true"></gr-icon>
                              <span>Remove</span>
                            </span>
                          </gr-button>
                        </td>
                      </tr>
                      <tr class="memberRow" role="row">
                        <td class="nameColumn" role="cell">
                          <span class="memberIdentity">
                            <gr-account-label avatarshown="" clickable="" deselected="" generate-avatar=""></gr-account-label>
                          </span>
                        </td>
                        <td class="detailColumn secondaryValue" role="cell" data-empty="">
                          —
                        </td>
                        <td class="deleteColumn" role="cell">
                          <gr-button
                            class="deleteMembersButton removeButton"
                            link=""
                            data-index="2"
                            aria-label="Remove member"
                            aria-disabled="false"
                            role="button"
                            tabindex="0"
                          >
                            <span class="buttonContent">
                              <gr-icon icon="delete" aria-hidden="true"></gr-icon>
                              <span>Remove</span>
                            </span>
                          </gr-button>
                        </td>
                      </tr>
                      <tr class="memberRow" role="row">
                        <td class="nameColumn" role="cell">
                          <span class="memberIdentity">
                            <gr-account-label avatarshown="" clickable="" deselected="" generate-avatar=""></gr-account-label>
                          </span>
                        </td>
                        <td class="detailColumn secondaryValue" role="cell" data-empty="">
                          —
                        </td>
                        <td class="deleteColumn" role="cell">
                          <gr-button
                            class="deleteMembersButton removeButton"
                            link=""
                            data-index="3"
                            aria-label="Remove member"
                            aria-disabled="false"
                            role="button"
                            tabindex="0"
                          >
                            <span class="buttonContent">
                              <gr-icon icon="delete" aria-hidden="true"></gr-icon>
                              <span>Remove</span>
                            </span>
                          </gr-button>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <div class="listFooter">
                  <span class="resultCount" role="status">Showing 1 – 4 of 4</span>
                  <nav class="pagination" aria-label="Group members pagination">
                    <md-outlined-button
                      class="pageButton"
                      disabled=""
                      data-aria-label="Previous page"
                      has-icon=""
                      value=""
                    >
                      <gr-icon slot="icon" icon="chevron_left" aria-hidden="true"></gr-icon>
                      Previous
                    </md-outlined-button>
                    <span class="pageNumber" aria-current="page"><span class="visuallyHidden">Page </span>1</span>
                    <md-outlined-button
                      class="pageButton"
                      disabled=""
                      data-aria-label="Next page"
                      trailing-icon=""
                      has-icon=""
                      value=""
                    >
                      Next
                      <gr-icon slot="icon" icon="chevron_right" aria-hidden="true"></gr-icon>
                    </md-outlined-button>
                  </nav>
                </div>
              </section>
              <section class="memberCard" aria-labelledby="includedGroupsHeading">
                <header class="cardHeading">
                  <span class="cardIcon" aria-hidden="true">
                    <gr-icon icon="groups"></gr-icon>
                  </span>
                  <div class="cardHeadingContent">
                    <div class="cardHeadingTitle">
                      <h2 id="includedGroupsHeading">Included groups</h2>
                      <span class="itemCount">3 groups</span>
                    </div>
                    <p>Include members of other groups in this group.</p>
                  </div>
                  <md-filled-button
                    class="toggleAddButton"
                    data-aria-label="Add group"
                    aria-expanded="false"
                    aria-controls="addGroupRow"
                    has-icon=""
                    value=""
                  >
                    <gr-icon slot="icon" icon="add" aria-hidden="true"></gr-icon>
                    Add group
                  </md-filled-button>
                </header>
                <div id="addGroupRow" class="addRow" role="group" aria-labelledby="addGroupRowLabel" hidden="">
                  <span class="addSearchLabel" id="addGroupRowLabel">Find a group to include</span>
                  <gr-autocomplete
                    id="includedGroupSearchInput"
                    aria-label="Search by group name"
                    disabled=""
                    placeholder="Search by group name"
                    floating-suggestions=""
                    suggestion-icon="group"
                  >
                    <gr-icon slot="leading-icon" icon="search" aria-hidden="true"></gr-icon>
                    <md-icon-button
                      slot="trailing-icon"
                      class="clearAddSearch"
                      data-aria-label="Clear group search"
                      hidden=""
                      disabled=""
                      value=""
                    >
                      <gr-icon icon="close" aria-hidden="true"></gr-icon>
                    </md-icon-button>
                  </gr-autocomplete>
                  <div class="addActions">
                    <md-text-button class="cancelAddButton" value="">Cancel</md-text-button>
                    <gr-button
                      id="saveIncludedGroups"
                      class="addButton"
                      primary=""
                      aria-label="Add group"
                      disabled=""
                      aria-disabled="true"
                      role="button"
                      tabindex="-1"
                    >
                      Add group
                    </gr-button>
                  </div>
                </div>
                <div class="listToolbar">
                  <md-outlined-text-field
                    id="includedGroupFilter"
                    class="listFilter"
                    data-aria-label="Filter included groups"
                    placeholder="Filter included groups"
                    autocomplete=""
                    inputmode=""
                    type="text"
                    has-leading-icon=""
                  >
                    <gr-icon slot="leading-icon" icon="search" aria-hidden="true"></gr-icon>
                  </md-outlined-text-field>
                </div>
                <div class="memberList">
                  <table id="includedGroups" class="memberTable" role="table" aria-label="Included groups">
                    <thead role="rowgroup">
                      <tr class="headerRow" role="row">
                        <th class="groupNameHeader" scope="col">Group name</th>
                        <th class="descriptionHeader" scope="col">Description</th>
                        <th class="deleteIncludedHeader" scope="col">Actions</th>
                      </tr>
                    </thead>
                    <tbody role="rowgroup">
                      <tr class="memberRow" role="row">
                        <td class="nameColumn" role="cell">
                          <a class="memberIdentity" href="https://group/url" rel="noopener">
                            <span class="memberAvatar" aria-hidden="true">
                              <gr-icon icon="groups"></gr-icon>
                            </span>
                            <span class="includedGroupName">testName</span>
                          </a>
                        </td>
                        <td class="detailColumn secondaryValue" role="cell" data-empty="">
                          —
                        </td>
                        <td class="deleteColumn" role="cell">
                          <gr-button
                            class="deleteIncludedGroupButton removeButton"
                            link=""
                            data-index="0"
                            aria-label="Remove included group"
                            aria-disabled="false"
                            role="button"
                            tabindex="0"
                          >
                            <span class="buttonContent">
                              <gr-icon icon="delete" aria-hidden="true"></gr-icon>
                              <span>Remove</span>
                            </span>
                          </gr-button>
                        </td>
                      </tr>
                      <tr class="memberRow" role="row">
                        <td class="nameColumn" role="cell">
                          <a class="memberIdentity" href="https://test/site/group/url" rel="noopener">
                            <span class="memberAvatar" aria-hidden="true">
                              <gr-icon icon="groups"></gr-icon>
                            </span>
                            <span class="includedGroupName">testName2</span>
                          </a>
                        </td>
                        <td class="detailColumn secondaryValue" role="cell" data-empty="">
                          —
                        </td>
                        <td class="deleteColumn" role="cell">
                          <gr-button
                            class="deleteIncludedGroupButton removeButton"
                            link=""
                            data-index="1"
                            aria-label="Remove included group"
                            aria-disabled="false"
                            role="button"
                            tabindex="0"
                          >
                            <span class="buttonContent">
                              <gr-icon icon="delete" aria-hidden="true"></gr-icon>
                              <span>Remove</span>
                            </span>
                          </gr-button>
                        </td>
                      </tr>
                      <tr class="memberRow" role="row">
                        <td class="nameColumn" role="cell">
                          <a class="memberIdentity" href="https://test/site/group/url" rel="noopener">
                            <span class="memberAvatar" aria-hidden="true">
                              <gr-icon icon="groups"></gr-icon>
                            </span>
                            <span class="includedGroupName">testName3</span>
                          </a>
                        </td>
                        <td class="detailColumn secondaryValue" role="cell" data-empty="">
                          —
                        </td>
                        <td class="deleteColumn" role="cell">
                          <gr-button
                            class="deleteIncludedGroupButton removeButton"
                            link=""
                            data-index="2"
                            aria-label="Remove included group"
                            aria-disabled="false"
                            role="button"
                            tabindex="0"
                          >
                            <span class="buttonContent">
                              <gr-icon icon="delete" aria-hidden="true"></gr-icon>
                              <span>Remove</span>
                            </span>
                          </gr-button>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <div class="listFooter">
                  <span class="resultCount" role="status">Showing 1 – 3 of 3</span>
                  <nav class="pagination" aria-label="Included groups pagination">
                    <md-outlined-button
                      class="pageButton"
                      disabled=""
                      data-aria-label="Previous page"
                      has-icon=""
                      value=""
                    >
                      <gr-icon slot="icon" icon="chevron_left" aria-hidden="true"></gr-icon>
                      Previous
                    </md-outlined-button>
                    <span class="pageNumber" aria-current="page"><span class="visuallyHidden">Page </span>1</span>
                    <md-outlined-button
                      class="pageButton"
                      disabled=""
                      data-aria-label="Next page"
                      trailing-icon=""
                      has-icon=""
                      value=""
                    >
                      Next
                      <gr-icon slot="icon" icon="chevron_right" aria-hidden="true"></gr-icon>
                    </md-outlined-button>
                  </nav>
                </div>
              </section>
            </div>
          </div>
        </div>
        <dialog id="modal" tabindex="-1">
          <gr-confirm-delete-item-dialog class="confirmDialog"></gr-confirm-delete-item-dialog>
        </dialog>
      `
      );
    });

    test('uses generated account avatars without changing group icons', async () => {
      const label = queryAndAssert<GrAccountLabel>(
        element,
        '#groupMembers gr-account-label'
      );
      const groupIcon = queryAndAssert<HTMLElement>(
        element,
        '#includedGroups .memberAvatar'
      );
      const config = {
        ...createServerInfo(),
        plugin: {has_avatars: true, js_resource_paths: []},
      };
      const account = groupMembers[0];
      stubRestApi('getConfig').resolves(config);
      label.config = config;
      label.account = {...account, avatars: []};
      await label.updateComplete;

      const generated = queryAndAssert<HTMLElement>(label, '.generated-avatar');
      assert.isTrue(label.generateAvatar);
      assert.equal(generated.textContent?.trim(), 'J');
      assert.equal(generated.getAttribute('aria-hidden'), 'true');
      assert.isNotNull(generated.closest('a.ownerLink'));
      assert.isTrue(label.avatarShown);
      assert.isNull(label.shadowRoot!.querySelector('gr-avatar'));
      const generatedBounds = generated.getBoundingClientRect();
      assert.isAbove(generatedBounds.width, 0);
      assert.closeTo(generatedBounds.width, generatedBounds.height, 1);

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
      assert.closeTo(
        avatar.getBoundingClientRect().width,
        generatedBounds.width,
        1
      );
      assert.closeTo(
        avatar.getBoundingClientRect().height,
        generatedBounds.height,
        1
      );

      label.config = {
        ...config,
        plugin: {...config.plugin, has_avatars: false},
      };
      await label.updateComplete;
      assert.equal(
        queryAndAssert(label, '.generated-avatar').textContent?.trim(),
        'J'
      );
      assert.isNull(label.shadowRoot!.querySelector('gr-avatar'));
      assert.equal(
        groupIcon.querySelector('gr-icon')?.getAttribute('icon'),
        'groups'
      );
      assert.notEqual(getComputedStyle(groupIcon).display, 'none');
    });

    test('includedGroups', () => {
      assert.equal(element.includedGroups!.length, 3);
      assert.equal(
        queryAll<HTMLAnchorElement>(element, '.nameColumn a')[0].href,
        includedGroups[0].url
      );
      assert.equal(
        queryAll<HTMLAnchorElement>(element, '.nameColumn a')[1].href,
        'https://test/site/group/url'
      );
      assert.equal(
        queryAll<HTMLAnchorElement>(element, '.nameColumn a')[2].href,
        'https://test/site/group/url'
      );
    });

    test('included group icon and name share the same link', () => {
      const link = queryAndAssert<HTMLAnchorElement>(
        element,
        '#includedGroups a.memberIdentity'
      );
      const icon = link.querySelector<HTMLElement>('.memberAvatar')!;
      const name = link.querySelector<HTMLElement>('.includedGroupName')!;
      assert.isNotNull(icon);
      assert.isNotNull(name);
      assert.equal(link.href, includedGroups[0].url);
      const click = sinon.spy((event: Event) => event.preventDefault());
      link.addEventListener('click', click);
      icon.click();
      name.click();
      assert.equal(click.callCount, 2);
    });

    test('included group without a URL has an icon but no link', async () => {
      element.includedGroups = [{...includedGroups[0], url: undefined}];
      await element.updateComplete;
      const identity = queryAndAssert<HTMLElement>(
        element,
        '#includedGroups .memberIdentity'
      );
      assert.equal(identity.tagName, 'SPAN');
      assert.isNotNull(identity.querySelector('.memberAvatar gr-icon'));
      assert.equal(
        identity.querySelector('.includedGroupName')?.textContent,
        includedGroups[0].name
      );
      assert.lengthOf(queryAll(element, '#includedGroups a'), 0);
    });

    test('save members correctly', async () => {
      await toggleAdd(ItemType.MEMBER);

      const memberName = 'test-admin';

      const saveStub = stubRestApi('saveGroupMember').callsFake(() =>
        Promise.resolve({})
      );

      const button = queryAndAssert<GrButton>(element, '#saveGroupMember');

      assert.isTrue(button.hasAttribute('disabled'));

      const groupMemberSearchInput = queryAndAssert<GrAutocomplete>(
        element,
        '#groupMemberSearchInput'
      );
      groupMemberSearchInput.text = memberName;
      groupMemberSearchInput.value = '1234';

      await waitUntil(() => !button.hasAttribute('disabled'));

      await element.handleSavingGroupMember();
      await element.updateComplete;
      assert.isTrue(
        queryAndAssert<HTMLElement>(element, '#addMemberRow').hidden
      );
      assert.isTrue(button.hasAttribute('disabled'));
      assert.equal(saveStub.lastCall.args[0], 'Administrators');
      assert.equal(saveStub.lastCall.args[1], 1234);
    });

    test('save included groups correctly', async () => {
      await toggleAdd(ItemType.INCLUDED_GROUP);

      const includedGroupName = 'testName';

      const saveIncludedGroupStub = stubRestApi('saveIncludedGroup').callsFake(
        () => Promise.resolve({id: '0' as GroupId})
      );

      const button = queryAndAssert<GrButton>(element, '#saveIncludedGroups');

      await waitUntil(() => button.hasAttribute('disabled'));

      const includedGroupSearchInput = queryAndAssert<GrAutocomplete>(
        element,
        '#includedGroupSearchInput'
      );
      includedGroupSearchInput.text = includedGroupName;
      includedGroupSearchInput.value = 'testId';

      await waitUntil(() => !button.hasAttribute('disabled'));

      await element.handleSavingIncludedGroups();
      await element.updateComplete;
      assert.isTrue(
        queryAndAssert<HTMLElement>(element, '#addGroupRow').hidden
      );
      assert.isTrue(button.hasAttribute('disabled'));
      assert.equal(saveIncludedGroupStub.lastCall.args[0], 'Administrators');
      assert.equal(saveIncludedGroupStub.lastCall.args[1], 'testId');
    });

    test('add included group 404 shows helpful error text', async () => {
      await toggleAdd(ItemType.INCLUDED_GROUP);
      element.groupName = 'test' as GroupName;

      const memberName = 'bad-name';
      const alertStub = sinon.stub();
      element.addEventListener('show-alert', alertStub);
      const errorResponse = {...new Response(), status: 404, ok: false};
      stubRestApi('saveIncludedGroup').callsFake(
        (_groupId, _includedGroupId, errFn) => {
          if (errFn !== undefined) {
            errFn(errorResponse);
          } else {
            assert.fail('errFn is undefined');
          }
          return Promise.resolve(undefined);
        }
      );

      const groupMemberSearchInput = queryAndAssert<GrAutocomplete>(
        element,
        '#includedGroupSearchInput'
      );
      groupMemberSearchInput.text = memberName;
      groupMemberSearchInput.value = '1234';

      await waitUntil(
        () => !queryAndAssert<GrButton>(element, '#saveIncludedGroups').disabled
      );
      await element.handleSavingIncludedGroups().then(() => {
        assert.isTrue(alertStub.called);
      });
    });

    test('add included group network-error throws an exception', async () => {
      await toggleAdd(ItemType.INCLUDED_GROUP);
      const memberName = 'bad-name';
      const saveStub = stubRestApi('saveIncludedGroup').rejects(
        new Error('Network error')
      );

      const groupMemberSearchInput = queryAndAssert<GrAutocomplete>(
        element,
        '#includedGroupSearchInput'
      );
      groupMemberSearchInput.text = memberName;
      groupMemberSearchInput.value = '1234';

      await waitUntil(
        () => !queryAndAssert<GrButton>(element, '#saveIncludedGroups').disabled
      );

      let exceptionThrown = false;
      try {
        await element.handleSavingIncludedGroups();
      } catch (e) {
        exceptionThrown = true;
      }
      assert.isTrue(exceptionThrown);
      assert.isTrue(saveStub.calledOnce);
      assert.isFalse(
        queryAndAssert<HTMLElement>(element, '#addGroupRow').hidden
      );
    });

    test('getAccountSuggestions empty', async () => {
      const accounts = await element.getAccountSuggestions(
        'nonexistent',
        createServerInfo()
      );
      assert.equal(accounts.length, 0);
    });

    test('getAccountSuggestions non-empty', async () => {
      const accounts = await element.getAccountSuggestions(
        'test-',
        createServerInfo()
      );
      assert.equal(accounts.length, 3);
      assert.equal(
        accounts[0].name,
        'display-test-account <test.account@example.com>'
      );
      assert.equal(accounts[1].name, 'test-admin <test.admin@example.com>');
      assert.equal(accounts[2].name, 'test-git');
    });

    test('getGroupSuggestions empty', async () => {
      const groups = await element.getGroupSuggestions('nonexistent');

      assert.equal(groups.length, 0);
    });

    test('getGroupSuggestions non-empty', async () => {
      const groups = await element.getGroupSuggestions('test');

      assert.equal(groups.length, 2);
      assert.equal(groups[0].name, 'test-admin');
      assert.equal(groups[1].name, 'test/Administrator (admin)');
    });

    test('delete member', () => {
      const deleteBtns = queryAll<GrButton>(element, '.deleteMembersButton');
      deleteBtns[0].click();
      assert.equal(element.itemId, 1000097 as AccountId);
      assert.equal(element.itemName, 'jane');
      queryAndAssert<HTMLDialogElement>(element, 'dialog').close();

      deleteBtns[1].click();
      assert.equal(element.itemId, 1000096 as AccountId);
      assert.equal(element.itemName, 'Test User');
      queryAndAssert<HTMLDialogElement>(element, 'dialog').close();

      deleteBtns[2].click();
      assert.equal(element.itemId, 1000095 as AccountId);
      assert.equal(element.itemName, 'Gerrit');
      queryAndAssert<HTMLDialogElement>(element, 'dialog').close();

      deleteBtns[3].click();
      assert.equal(element.itemId, 1000098 as AccountId);
      assert.equal(element.itemName, '1000098');
    });

    test('delete included groups', () => {
      const deleteBtns = queryAll<GrButton>(
        element,
        '.deleteIncludedGroupButton'
      );
      deleteBtns[0].click();
      assert.equal(element.itemId, 'testId' as GroupId);
      assert.equal(element.itemName, 'testName');
      queryAndAssert<HTMLDialogElement>(element, 'dialog').close();

      deleteBtns[1].click();
      assert.equal(element.itemId, 'testId2' as GroupId);
      assert.equal(element.itemName, 'testName2');
      queryAndAssert<HTMLDialogElement>(element, 'dialog').close();

      deleteBtns[2].click();
      assert.equal(element.itemId, 'testId3' as GroupId);
      assert.equal(element.itemName, 'testName3');
    });

    test('computeGroupUrl', () => {
      assert.isUndefined(element.computeGroupUrl(undefined));
      assert.isUndefined(element.computeGroupUrl('javascript:void(0)'));
      assert.isUndefined(element.computeGroupUrl('ftp://example.com/group'));
      assert.isUndefined(element.computeGroupUrl('   '));
      assert.equal(
        element.computeGroupUrl('  https://example.com/group  '),
        'https://example.com/group'
      );

      let url = '#/admin/groups/uuid-529b3c2605bb1029c8146f9de4a91c776fe64498';
      assert.equal(
        element.computeGroupUrl(url),
        'https://test/site/admin/groups/' +
          'uuid-529b3c2605bb1029c8146f9de4a91c776fe64498'
      );

      url =
        'https://gerrit.local/admin/groups/' +
        'uuid-529b3c2605bb1029c8146f9de4a91c776fe64498';
      assert.equal(element.computeGroupUrl(url), url);
    });

    test('fires page-error', async () => {
      groupStub.restore();

      element.groupId = 'testId1' as GroupId;

      const response = {...new Response(), status: 404};
      stubRestApi('getGroupConfig').callsFake((_group, errFn) => {
        if (errFn !== undefined) {
          errFn(response);
        }
        return Promise.resolve(undefined);
      });
      const promise = mockPromise();
      addListenerForTest(document, 'page-error', e => {
        assert.deepEqual((e as PageErrorEvent).detail.response, response);
        promise.resolve();
      });

      element.loadGroupDetails();
      await promise;
    });

    suite('local lists', () => {
      test('filters members by name, username and email', async () => {
        for (const search of [
          'JANE',
          'jane.roe@example.com',
          'jane roe',
          '  Jane  example.com  ',
        ]) {
          await filterList(ItemType.MEMBER, search);
          const buttons = queryAll<GrButton>(
            element,
            '#groupMembers .deleteMembersButton'
          );
          assert.lengthOf(buttons, 1);
          assert.equal(buttons[0].getAttribute('data-index'), '0');
          assert.lengthOf(queryAll(element, '#includedGroups tbody tr'), 3);
        }
        assert.isTrue(membersStub.calledOnce);
        assert.isTrue(includedGroupsStub.calledOnce);
      });

      test('filters included groups by name and description independently', async () => {
        element.includedGroups = includedGroups.map((group, index) => {
          return {
            ...group,
            description: index === 1 ? 'Release engineering' : 'Other group',
          };
        });
        await element.updateComplete;
        await filterList(ItemType.MEMBER, 'Gerrit');
        await filterList(ItemType.INCLUDED_GROUP, 'testName2 RELEASE');
        assert.lengthOf(queryAll(element, '#groupMembers tbody tr'), 1);
        const buttons = queryAll<GrButton>(
          element,
          '#includedGroups .deleteIncludedGroupButton'
        );
        assert.lengthOf(buttons, 1);
        assert.equal(buttons[0].getAttribute('data-index'), '1');
        assert.isTrue(membersStub.calledOnce);
        assert.isTrue(includedGroupsStub.calledOnce);
      });

      test('clear search restores all rows', async () => {
        await filterList(ItemType.MEMBER, 'not-a-member');
        assert.lengthOf(queryAll(element, '#groupMembers'), 0);
        assert.include(
          queryAndAssert<HTMLElement>(element, '.emptyState').textContent ?? '',
          'No matching members'
        );
        queryAndAssert<HTMLElement>(
          element,
          '#memberFilter .clearFilterButton'
        ).click();
        await element.updateComplete;
        assert.equal(
          queryAndAssert<MdOutlinedTextField>(element, '#memberFilter').value,
          ''
        );
        assert.lengthOf(queryAll(element, '#groupMembers tbody tr'), 4);
      });

      test('shows empty included groups and members', async () => {
        membersStub.resolves([]);
        includedGroupsStub.resolves([]);
        await element.loadGroupDetails();
        await element.updateComplete;
        const states = queryAll<HTMLElement>(element, '.emptyState strong');
        assert.deepEqual(
          Array.from(states, state => state.textContent),
          ['No group members', 'No included groups']
        );
        assert.lengthOf(queryAll(element, '.pagination'), 0);
      });

      test('removes the original member after filtering', async () => {
        await filterList(ItemType.MEMBER, 'Gerrit');
        const button = queryAndAssert<GrButton>(
          element,
          '.deleteMembersButton'
        );
        assert.equal(button.getAttribute('data-index'), '2');
        button.click();
        assert.equal(element.itemId, 1000095 as AccountId);
        assert.equal(element.itemName, 'Gerrit');
        const removeStub = stubRestApi('deleteGroupMember').resolves(
          new Response(null, {status: 204})
        );
        membersStub.resolves(
          groupMembers.filter(member => member._account_id !== element.itemId)
        );
        await element.handleDeleteConfirm();
        await element.updateComplete;
        assert.isTrue(
          removeStub.calledOnceWithExactly(
            'Administrators' as GroupName,
            1000095 as AccountId
          )
        );
        assert.lengthOf(queryAll(element, '#groupMembers tbody tr'), 0);
      });

      test('removes the original included group after filtering', async () => {
        await filterList(ItemType.INCLUDED_GROUP, 'testName3');
        const button = queryAndAssert<GrButton>(
          element,
          '.deleteIncludedGroupButton'
        );
        assert.equal(button.getAttribute('data-index'), '2');
        button.click();
        assert.equal(element.itemId, 'testId3' as GroupId);
        assert.equal(element.itemName, 'testName3');
        const removeStub = stubRestApi('deleteIncludedGroup').resolves(
          new Response(null, {status: 204})
        );
        includedGroupsStub.resolves(includedGroups.slice(0, 2));
        await element.handleDeleteConfirm();
        await element.updateComplete;
        assert.isTrue(
          removeStub.calledOnceWithExactly(
            'Administrators' as GroupName,
            'testId3' as GroupId
          )
        );
        assert.lengthOf(queryAll(element, '#includedGroups tbody tr'), 0);
      });

      suite('pagination', () => {
        setup(async () => {
          membersStub.resolves(
            Array.from({length: 23}, (_, index) => {
              return {
                _account_id: (1000 + index) as AccountId,
                name: `Member ${index + 1}`,
                email: `member${index + 1}@example.com` as EmailAddress,
              };
            })
          );
          includedGroupsStub.resolves(
            Array.from({length: 12}, (_, index) => {
              return {
                id: `group-${index + 1}` as GroupId,
                name: `Group ${index + 1}` as GroupName,
              };
            })
          );
          await element.loadGroupDetails();
          await element.updateComplete;
          membersStub.resetHistory();
          includedGroupsStub.resetHistory();
        });

        test('paginates members and included groups independently', async () => {
          assert.lengthOf(queryAll(element, '#groupMembers tbody tr'), 10);
          assert.lengthOf(queryAll(element, '#includedGroups tbody tr'), 10);
          assert.isTrue(pageButton(ItemType.MEMBER, 'Previous').disabled);
          pageButton(ItemType.MEMBER, 'Next').click();
          await element.updateComplete;
          assert.equal(
            queryAndAssert<GrButton>(
              element,
              '#groupMembers .deleteMembersButton'
            ).getAttribute('data-index'),
            '10'
          );
          assert.equal(
            queryAndAssert<GrButton>(
              element,
              '#includedGroups .deleteIncludedGroupButton'
            ).getAttribute('data-index'),
            '0'
          );
          pageButton(ItemType.MEMBER, 'Next').click();
          await element.updateComplete;
          assert.lengthOf(queryAll(element, '#groupMembers tbody tr'), 3);
          assert.isTrue(pageButton(ItemType.MEMBER, 'Next').disabled);
          pageButton(ItemType.INCLUDED_GROUP, 'Next').click();
          await element.updateComplete;
          assert.lengthOf(queryAll(element, '#includedGroups tbody tr'), 2);
          assert.lengthOf(queryAll(element, '#groupMembers tbody tr'), 3);
          assert.isTrue(pageButton(ItemType.INCLUDED_GROUP, 'Next').disabled);
          assert.isFalse(membersStub.called);
          assert.isFalse(includedGroupsStub.called);
        });

        test('filter resets only its own page', async () => {
          const memberNext = pageButton(ItemType.MEMBER, 'Next');
          await memberNext.updateComplete;
          memberNext.click();
          await element.updateComplete;
          assert.equal(
            queryAndAssert<GrButton>(
              element,
              '#groupMembers .deleteMembersButton'
            ).getAttribute('data-index'),
            '10'
          );

          const groupNext = pageButton(ItemType.INCLUDED_GROUP, 'Next');
          await groupNext.updateComplete;
          groupNext.click();
          await element.updateComplete;
          assert.lengthOf(queryAll(element, '#includedGroups tbody tr'), 2);
          assert.equal(
            queryAndAssert<GrButton>(
              element,
              '#includedGroups .deleteIncludedGroupButton'
            ).getAttribute('data-index'),
            '10'
          );

          await filterList(ItemType.MEMBER, 'Member 1');
          assert.isTrue(pageButton(ItemType.MEMBER, 'Previous').disabled);
          assert.lengthOf(queryAll(element, '#includedGroups tbody tr'), 2);
          assert.isFalse(
            pageButton(ItemType.INCLUDED_GROUP, 'Previous').disabled
          );
          assert.lengthOf(queryAll(element, '#groupMembers tbody tr'), 10);
        });

        test('removal on the second page uses original array index', async () => {
          pageButton(ItemType.MEMBER, 'Next').click();
          await element.updateComplete;
          queryAndAssert<GrButton>(
            element,
            '#groupMembers .deleteMembersButton'
          ).click();
          assert.equal(element.itemId, 1010 as AccountId);
          assert.equal(element.itemName, 'Member 11');
        });

        test('clamps page when refreshed data shrinks', async () => {
          pageButton(ItemType.INCLUDED_GROUP, 'Next').click();
          await element.updateComplete;
          element.includedGroups = includedGroups.slice(0, 2);
          await element.updateComplete;
          assert.lengthOf(queryAll(element, '#includedGroups tbody tr'), 2);
          assert.isTrue(
            pageButton(ItemType.INCLUDED_GROUP, 'Previous').disabled
          );
          assert.isTrue(pageButton(ItemType.INCLUDED_GROUP, 'Next').disabled);
        });
      });
    });

    test('separates filtering from adding and uses floating account suggestions', async () => {
      const card = queryAndAssert<HTMLElement>(element, '.memberCard');
      const toggle = queryAndAssert<HTMLElement>(
        card,
        '.cardHeading .toggleAddButton'
      );
      assert.isNull(card.querySelector('.listToolbar .toggleAddButton'));
      assert.equal(
        queryAndAssert<MdOutlinedTextField>(element, '#memberFilter')
          .placeholder,
        'Filter current members'
      );
      assert.equal(
        queryAndAssert<MdOutlinedTextField>(element, '#includedGroupFilter')
          .placeholder,
        'Filter included groups'
      );
      await toggleAdd(ItemType.MEMBER);
      assert.equal(toggle.tagName, 'MD-FILLED-BUTTON');
      const close = queryAndAssert<HTMLElement>(card, '.closeAddButton');
      assert.equal(close.textContent?.trim(), 'Close');
      assert.equal(close.getAttribute('aria-expanded'), 'true');
      const input = queryAndAssert<GrAutocomplete>(
        element,
        '#groupMemberSearchInput'
      );
      const row = queryAndAssert<HTMLElement>(element, '#addMemberRow');
      const filter = queryAndAssert<HTMLElement>(element, '#memberFilter');
      assert.isTrue(input.floatingSuggestions);
      assert.isFalse(row.hidden);
      assert.isTrue(
        Boolean(
          row.compareDocumentPosition(filter) & Node.DOCUMENT_POSITION_FOLLOWING
        )
      );
      input.debounceWait = 0;
      const before = filter.getBoundingClientRect().top;
      input.focus();
      input.text = 'test';
      await waitUntil(() => input.suggestions.length === 3);
      const dropdown = queryAndAssert(input, 'gr-autocomplete-dropdown');
      const avatar = queryAndAssert<GrAvatar>(dropdown, 'gr-avatar');
      await avatar.updateComplete;
      assert.isTrue(avatar.generateAvatar);
      assert.equal(avatar.account?.name, 'test-account');
      assert.equal(
        queryAndAssert(avatar, '.generatedInitial').textContent?.trim(),
        'T'
      );
      assert.include(
        queryAndAssert(dropdown, '.suggestionDetail').textContent,
        'test.account@example.com'
      );
      assert.closeTo(filter.getBoundingClientRect().top, before, 1);
      const inputRect = queryAndAssert(input, '#input').getBoundingClientRect();
      assert.closeTo(
        dropdown.getBoundingClientRect().width,
        inputRect.width,
        1
      );
      avatar.click();
      const button = queryAndAssert<GrButton>(element, '#saveGroupMember');
      await waitUntil(() => !button.disabled);
      assert.equal(input.value, '1000096');
      assert.isTrue(input.suggestionsDropdown?.isHidden);
      input.dispatchEvent(new Event('input', {bubbles: true, composed: true}));
      await waitUntil(() => button.disabled);
      await toggleAdd(ItemType.MEMBER);
      await input.updateComplete;
      assert.isTrue(input.disabled);
    });

    test('uses full-width add fields and puts actions below them on both layouts', async () => {
      const previousViewport = {
        width: window.innerWidth,
        height: window.innerHeight,
      };
      try {
        for (const width of [1200, 375]) {
          await setViewport({width, height: 800});
          await waitUntil(
            () => element.hasAttribute('desktop-layout') === (width === 1200)
          );
          for (const [type, rowId, inputId] of [
            [ItemType.MEMBER, '#addMemberRow', '#groupMemberSearchInput'],
            [
              ItemType.INCLUDED_GROUP,
              '#addGroupRow',
              '#includedGroupSearchInput',
            ],
          ] as const) {
            await toggleAdd(type);
            const row = queryAndAssert<HTMLElement>(element, rowId);
            const input = queryAndAssert<GrAutocomplete>(element, inputId);
            await input.updateComplete;
            const style = getComputedStyle(row);
            assert.closeTo(
              input.getBoundingClientRect().width,
              row.clientWidth -
                parseFloat(style.paddingLeft) -
                parseFloat(style.paddingRight),
              1
            );
            assert.isTrue(input.floatingSuggestions);
            const field = queryAndAssert<MdOutlinedTextField>(input, '#input');
            await field.updateComplete;
            assert.isAbove(field.getBoundingClientRect().height, 0);
            const actions = queryAndAssert(row, '.addActions');
            assert.isAtLeast(
              actions.getBoundingClientRect().top,
              input.getBoundingClientRect().bottom
            );
            const clear = queryAndAssert<HTMLElement>(input, '.clearAddSearch');
            assert.isTrue(clear.hidden);
            if (type === ItemType.INCLUDED_GROUP)
              assert.equal(input.suggestionIcon, 'group');
            queryAndAssert<HTMLElement>(row, '.cancelAddButton').click();
            await element.updateComplete;
            assert.isTrue(row.hidden);
          }
        }
      } finally {
        await setViewport(previousViewport);
      }
    });

    test('add controls can be toggled independently and cancel clears selection', async () => {
      await toggleAdd(ItemType.MEMBER);
      assert.isFalse(
        queryAndAssert<HTMLElement>(element, '#addMemberRow').hidden
      );
      assert.isTrue(
        queryAndAssert<HTMLElement>(element, '#addGroupRow').hidden
      );
      const input = queryAndAssert<GrAutocomplete>(
        element,
        '#groupMemberSearchInput'
      );
      input.text = 'Test User';
      input.value = '1234';
      await waitUntil(
        () => !queryAndAssert<GrButton>(element, '#saveGroupMember').disabled
      );
      await toggleAdd(ItemType.INCLUDED_GROUP);
      assert.isFalse(
        queryAndAssert<HTMLElement>(element, '#addGroupRow').hidden
      );
      await toggleAdd(ItemType.MEMBER);
      assert.isTrue(
        queryAndAssert<HTMLElement>(element, '#addMemberRow').hidden
      );
      assert.isTrue(
        queryAndAssert<GrButton>(element, '#saveGroupMember').disabled
      );
      assert.equal(input.text, '');
      assert.isFalse(
        queryAndAssert<HTMLElement>(element, '#addGroupRow').hidden
      );
    });

    test('read-only users can filter but cannot see add or remove controls', async () => {
      element.groupOwner = false;
      await element.updateComplete;
      assert.lengthOf(queryAll(element, '.toggleAddButton'), 0);
      assert.isTrue(
        queryAndAssert<HTMLElement>(element, '#addMemberRow').hidden
      );
      assert.isTrue(
        queryAndAssert<HTMLElement>(element, '#addGroupRow').hidden
      );
      for (const cell of Array.from(
        queryAll<HTMLElement>(element, '.deleteColumn')
      )) {
        assert.isTrue(cell.hidden);
      }
      await filterList(ItemType.MEMBER, 'Gerrit');
      assert.lengthOf(queryAll(element, '#groupMembers tbody tr'), 1);
    });

    test('_computeItemName', () => {
      assert.equal(element.computeItemTypeName(ItemType.MEMBER), 'Member');
      assert.equal(
        element.computeItemTypeName(ItemType.INCLUDED_GROUP),
        'Included Group'
      );
    });
  });

  suite('legacy layout', () => {
    let element: GrGroupMembers;

    let groups: GroupInfo;
    let groupMembers: AccountInfo[];
    let includedGroups: GroupInfo[];
    let groupStub: sinon.SinonStub;

    setup(async () => {
      stubExperimentFlags('isEnabled')
        .withArgs(KnownExperimentId.ADMIN_MODERN_LAYOUT)
        .returns(false);
      groups = {
        id: 'testId1' as GroupId,
        name: 'Administrators' as GroupName,
        owner: 'Administrators',
        group_id: 1,
      };

      groupMembers = [
        {
          _account_id: 1000097 as AccountId,
          name: 'Jane Roe',
          email: 'jane.roe@example.com' as EmailAddress,
          username: 'jane',
        },
        {
          _account_id: 1000096 as AccountId,
          name: 'Test User',
          email: 'john.doe@example.com' as EmailAddress,
        },
        {
          _account_id: 1000095 as AccountId,
          name: 'Gerrit',
        },
        {
          _account_id: 1000098 as AccountId,
        },
      ];

      includedGroups = [
        {
          url: 'https://group/url',
          options: {
            visible_to_all: false,
          },
          id: 'testId' as GroupId,
          name: 'testName' as GroupName,
        },
        {
          url: '/group/url',
          options: {
            visible_to_all: false,
          },
          id: 'testId2' as GroupId,
          name: 'testName2' as GroupName,
        },
        {
          url: '#/group/url',
          options: {
            visible_to_all: false,
          },
          id: 'testId3' as GroupId,
          name: 'testName3' as GroupName,
        },
      ];

      stubRestApi('queryAccounts').callsFake((input: string) => {
        if (input.startsWith('test')) {
          return Promise.resolve([
            {
              _account_id: 1000096 as AccountId,
              name: 'test-account',
              email: 'test.account@example.com' as EmailAddress,
              username: 'test123',
              display_name: 'display-test-account',
            },
            {
              _account_id: 1001439 as AccountId,
              name: 'test-admin',
              email: 'test.admin@example.com' as EmailAddress,
              username: 'test_admin',
            },
            {
              _account_id: 1001439 as AccountId,
              name: 'test-git',
              username: 'test_git',
            },
          ]);
        } else {
          return Promise.resolve([]);
        }
      });
      stubRestApi('getSuggestedGroups').callsFake((input: string) => {
        if (input.startsWith('test')) {
          return Promise.resolve({
            'test-admin': {
              id: '1ce023d3fb4e4260776fb92cd08b52bbd21ce70a',
            },
            'test/Administrator (admin)': {
              id: 'test%3Aadmin',
            },
          });
        } else {
          return Promise.resolve({});
        }
      });
      stubRestApi('getGroupMembers').returns(Promise.resolve(groupMembers));
      stubRestApi('getIsGroupOwner').returns(Promise.resolve(true));
      stubRestApi('getIncludedGroup').returns(Promise.resolve(includedGroups));
      element = await fixture(html`<gr-group-members></gr-group-members>`);
      stubBaseUrl('https://test/site');
      element.groupId = 'testId1' as GroupId;
      groupStub = stubRestApi('getGroupConfig').returns(
        Promise.resolve(groups)
      );
      return element.legacyLoadGroupDetails();
    });

    test('render', () => {
      assert.shadowDom.equal(
        element,
        /* HTML */ `
          <div class="gr-form-styles main">
            <div id="loading">Loading...</div>
            <div id="loadedContent">
              <h1 class="heading-1" id="Title">Administrators</h1>
              <div id="form">
                <h3 class="heading-3" id="members">Members</h3>
                <fieldset>
                  <span class="value">
                    <gr-autocomplete
                      id="groupMemberSearchInput"
                      placeholder="Name Or Email"
                    >
                    </gr-autocomplete>
                  </span>
                  <gr-button
                    aria-disabled="true"
                    disabled=""
                    id="saveGroupMember"
                    role="button"
                    tabindex="-1"
                  >
                    Add
                  </gr-button>
                  <table id="groupMembers">
                    <tbody>
                      <tr class="headerRow">
                        <th class="nameHeader">Name</th>
                        <th class="emailAddressHeader">Email Address</th>
                        <th class="deleteHeader">Delete Member</th>
                      </tr>
                    </tbody>
                    <tbody>
                      <tr>
                        <td class="nameColumn">
                          <gr-account-label clickable="" deselected="">
                          </gr-account-label>
                        </td>
                        <td>jane.roe@example.com</td>
                        <td class="deleteColumn">
                          <gr-button
                            aria-disabled="false"
                            class="deleteMembersButton"
                            data-index="0"
                            role="button"
                            tabindex="0"
                          >
                            Delete
                          </gr-button>
                        </td>
                      </tr>
                      <tr>
                        <td class="nameColumn">
                          <gr-account-label clickable="" deselected="">
                          </gr-account-label>
                        </td>
                        <td>john.doe@example.com</td>
                        <td class="deleteColumn">
                          <gr-button
                            aria-disabled="false"
                            class="deleteMembersButton"
                            data-index="1"
                            role="button"
                            tabindex="0"
                          >
                            Delete
                          </gr-button>
                        </td>
                      </tr>
                      <tr>
                        <td class="nameColumn">
                          <gr-account-label clickable="" deselected="">
                          </gr-account-label>
                        </td>
                        <td></td>
                        <td class="deleteColumn">
                          <gr-button
                            aria-disabled="false"
                            class="deleteMembersButton"
                            data-index="2"
                            role="button"
                            tabindex="0"
                          >
                            Delete
                          </gr-button>
                        </td>
                      </tr>
                      <tr>
                        <td class="nameColumn">
                          <gr-account-label clickable="" deselected="">
                          </gr-account-label>
                        </td>
                        <td></td>
                        <td class="deleteColumn">
                          <gr-button
                            aria-disabled="false"
                            class="deleteMembersButton"
                            data-index="3"
                            role="button"
                            tabindex="0"
                          >
                            Delete
                          </gr-button>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </fieldset>
                <h3 class="heading-3" id="includedGroups">Included Groups</h3>
                <fieldset>
                  <span class="value">
                    <gr-autocomplete
                      id="includedGroupSearchInput"
                      placeholder="Group Name"
                    >
                    </gr-autocomplete>
                  </span>
                  <gr-button
                    aria-disabled="true"
                    disabled=""
                    id="saveIncludedGroups"
                    role="button"
                    tabindex="-1"
                  >
                    Add
                  </gr-button>
                  <table id="includedGroups">
                    <tbody>
                      <tr class="headerRow">
                        <th class="groupNameHeader">Group Name</th>
                        <th class="descriptionHeader">Description</th>
                        <th class="deleteIncludedHeader">Delete Group</th>
                      </tr>
                    </tbody>
                    <tbody>
                      <tr>
                        <td class="nameColumn">
                          <a href="https://group/url" rel="noopener">
                            testName
                          </a>
                        </td>
                        <td></td>
                        <td class="deleteColumn">
                          <gr-button
                            aria-disabled="false"
                            class="deleteIncludedGroupButton"
                            data-index="0"
                            role="button"
                            tabindex="0"
                          >
                            Delete
                          </gr-button>
                        </td>
                      </tr>
                      <tr>
                        <td class="nameColumn">
                          <a href="https://test/site/group/url" rel="noopener">
                            testName2
                          </a>
                        </td>
                        <td></td>
                        <td class="deleteColumn">
                          <gr-button
                            aria-disabled="false"
                            class="deleteIncludedGroupButton"
                            data-index="1"
                            role="button"
                            tabindex="0"
                          >
                            Delete
                          </gr-button>
                        </td>
                      </tr>
                      <tr>
                        <td class="nameColumn">
                          <a href="https://test/site/group/url" rel="noopener">
                            testName3
                          </a>
                        </td>
                        <td></td>
                        <td class="deleteColumn">
                          <gr-button
                            aria-disabled="false"
                            class="deleteIncludedGroupButton"
                            data-index="2"
                            role="button"
                            tabindex="0"
                          >
                            Delete
                          </gr-button>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </fieldset>
              </div>
            </div>
          </div>
          <dialog id="modal" tabindex="-1">
            <gr-confirm-delete-item-dialog class="confirmDialog">
            </gr-confirm-delete-item-dialog>
          </dialog>
        `
      );
    });

    test('includedGroups', () => {
      assert.equal(element.includedGroups!.length, 3);
      assert.equal(
        queryAll<HTMLAnchorElement>(element, '.nameColumn a')[0].href,
        includedGroups[0].url
      );
      assert.equal(
        queryAll<HTMLAnchorElement>(element, '.nameColumn a')[1].href,
        'https://test/site/group/url'
      );
      assert.equal(
        queryAll<HTMLAnchorElement>(element, '.nameColumn a')[2].href,
        'https://test/site/group/url'
      );
    });

    test('save members correctly', async () => {
      element.groupOwner = true;

      const memberName = 'test-admin';

      const saveStub = stubRestApi('saveGroupMember').callsFake(() =>
        Promise.resolve({})
      );

      const button = queryAndAssert<GrButton>(element, '#saveGroupMember');

      assert.isTrue(button.hasAttribute('disabled'));

      const groupMemberSearchInput = queryAndAssert<GrAutocomplete>(
        element,
        '#groupMemberSearchInput'
      );
      groupMemberSearchInput.text = memberName;
      groupMemberSearchInput.value = '1234';

      await waitUntil(() => !button.hasAttribute('disabled'));

      return element.legacyHandleSavingGroupMember().then(() => {
        assert.isTrue(button.hasAttribute('disabled'));
        assert.isFalse(
          queryAndAssert<HTMLHeadingElement>(
            element,
            '#Title'
          ).classList.contains('edited')
        );
        assert.equal(saveStub.lastCall.args[0], 'Administrators');
        assert.equal(saveStub.lastCall.args[1], 1234);
      });
    });

    test('save included groups correctly', async () => {
      element.groupOwner = true;

      const includedGroupName = 'testName';

      const saveIncludedGroupStub = stubRestApi('saveIncludedGroup').callsFake(
        () => Promise.resolve({id: '0' as GroupId})
      );

      const button = queryAndAssert<GrButton>(element, '#saveIncludedGroups');

      await waitUntil(() => button.hasAttribute('disabled'));

      const includedGroupSearchInput = queryAndAssert<GrAutocomplete>(
        element,
        '#includedGroupSearchInput'
      );
      includedGroupSearchInput.text = includedGroupName;
      includedGroupSearchInput.value = 'testId';

      await waitUntil(() => !button.hasAttribute('disabled'));

      return element.legacyHandleSavingIncludedGroups().then(() => {
        assert.isTrue(button.hasAttribute('disabled'));
        assert.isFalse(
          queryAndAssert<HTMLHeadingElement>(
            element,
            '#Title'
          ).classList.contains('edited')
        );
        assert.equal(saveIncludedGroupStub.lastCall.args[0], 'Administrators');
        assert.equal(saveIncludedGroupStub.lastCall.args[1], 'testId');
      });
    });

    test('add included group 404 shows helpful error text', async () => {
      element.groupOwner = true;
      element.groupName = 'test' as GroupName;

      const memberName = 'bad-name';
      const alertStub = sinon.stub();
      element.addEventListener('show-alert', alertStub);
      const errorResponse = {...new Response(), status: 404, ok: false};
      stubRestApi('saveIncludedGroup').callsFake(
        (_groupId, _includedGroupId, errFn) => {
          if (errFn !== undefined) {
            errFn(errorResponse);
          } else {
            assert.fail('errFn is undefined');
          }
          return Promise.resolve(undefined);
        }
      );

      const groupMemberSearchInput = queryAndAssert<GrAutocomplete>(
        element,
        '#includedGroupSearchInput'
      );
      groupMemberSearchInput.text = memberName;
      groupMemberSearchInput.value = '1234';

      await element.updateComplete;
      await element.legacyHandleSavingIncludedGroups().then(() => {
        assert.isTrue(alertStub.called);
      });
    });

    test('add included group network-error throws an exception', async () => {
      element.groupOwner = true;
      const memberName = 'bad-name';
      stubRestApi('saveIncludedGroup').throws(new Error());

      const groupMemberSearchInput = queryAndAssert<GrAutocomplete>(
        element,
        '#groupMemberSearchInput'
      );
      groupMemberSearchInput.text = memberName;
      groupMemberSearchInput.value = '1234';

      let exceptionThrown = false;
      try {
        await element.legacyHandleSavingIncludedGroups();
      } catch (e) {
        exceptionThrown = true;
      }
      assert.isTrue(exceptionThrown);
    });

    test('getAccountSuggestions empty', async () => {
      const accounts = await element.getAccountSuggestions(
        'nonexistent',
        createServerInfo()
      );
      assert.equal(accounts.length, 0);
    });

    test('getAccountSuggestions non-empty', async () => {
      const accounts = await element.getAccountSuggestions(
        'test-',
        createServerInfo()
      );
      assert.equal(accounts.length, 3);
      assert.equal(
        accounts[0].name,
        'display-test-account <test.account@example.com>'
      );
      assert.equal(accounts[1].name, 'test-admin <test.admin@example.com>');
      assert.equal(accounts[2].name, 'test-git');
    });

    test('getGroupSuggestions empty', async () => {
      const groups = await element.getGroupSuggestions('nonexistent');

      assert.equal(groups.length, 0);
    });

    test('getGroupSuggestions non-empty', async () => {
      const groups = await element.getGroupSuggestions('test');

      assert.equal(groups.length, 2);
      assert.equal(groups[0].name, 'test-admin');
      assert.equal(groups[1].name, 'test/Administrator (admin)');
    });

    test('delete member', () => {
      const deleteBtns = queryAll<GrButton>(element, '.deleteMembersButton');
      deleteBtns[0].click();
      assert.equal(element.itemId, 1000097 as AccountId);
      assert.equal(element.itemName, 'jane');
      queryAndAssert<HTMLDialogElement>(element, 'dialog').close();

      deleteBtns[1].click();
      assert.equal(element.itemId, 1000096 as AccountId);
      assert.equal(element.itemName, 'Test User');
      queryAndAssert<HTMLDialogElement>(element, 'dialog').close();

      deleteBtns[2].click();
      assert.equal(element.itemId, 1000095 as AccountId);
      assert.equal(element.itemName, 'Gerrit');
      queryAndAssert<HTMLDialogElement>(element, 'dialog').close();

      deleteBtns[3].click();
      assert.equal(element.itemId, 1000098 as AccountId);
      assert.equal(element.itemName, '1000098');
    });

    test('delete included groups', () => {
      const deleteBtns = queryAll<GrButton>(
        element,
        '.deleteIncludedGroupButton'
      );
      deleteBtns[0].click();
      assert.equal(element.itemId, 'testId' as GroupId);
      assert.equal(element.itemName, 'testName');
      queryAndAssert<HTMLDialogElement>(element, 'dialog').close();

      deleteBtns[1].click();
      assert.equal(element.itemId, 'testId2' as GroupId);
      assert.equal(element.itemName, 'testName2');
      queryAndAssert<HTMLDialogElement>(element, 'dialog').close();

      deleteBtns[2].click();
      assert.equal(element.itemId, 'testId3' as GroupId);
      assert.equal(element.itemName, 'testName3');
    });

    test('legacyComputeGroupUrl', () => {
      assert.isUndefined(element.legacyComputeGroupUrl(undefined));

      let url = '#/admin/groups/uuid-529b3c2605bb1029c8146f9de4a91c776fe64498';
      assert.equal(
        element.legacyComputeGroupUrl(url),
        'https://test/site/admin/groups/' +
          'uuid-529b3c2605bb1029c8146f9de4a91c776fe64498'
      );

      url =
        'https://gerrit.local/admin/groups/' +
        'uuid-529b3c2605bb1029c8146f9de4a91c776fe64498';
      assert.equal(element.legacyComputeGroupUrl(url), url);
    });

    test('fires page-error', async () => {
      groupStub.restore();

      element.groupId = 'testId1' as GroupId;

      const response = {...new Response(), status: 404};
      stubRestApi('getGroupConfig').callsFake((_group, errFn) => {
        if (errFn !== undefined) {
          errFn(response);
        }
        return Promise.resolve(undefined);
      });
      const promise = mockPromise();
      addListenerForTest(document, 'page-error', e => {
        assert.deepEqual((e as PageErrorEvent).detail.response, response);
        promise.resolve();
      });

      element.legacyLoadGroupDetails();
      await promise;
    });

    test('_computeItemName', () => {
      assert.equal(element.computeItemTypeName(ItemType.MEMBER), 'Member');
      assert.equal(
        element.computeItemTypeName(ItemType.INCLUDED_GROUP),
        'Included Group'
      );
    });
  });
});
