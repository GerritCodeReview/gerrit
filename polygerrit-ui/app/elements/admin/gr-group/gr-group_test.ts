/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import * as sinon from 'sinon';
import '../../../test/common-test-setup';
import './gr-group';
import {GrGroup} from './gr-group';
import {
  addListenerForTest,
  mockPromise,
  queryAndAssert,
  stubFlags as stubExperimentFlags,
  stubRestApi,
  waitUntil,
} from '../../../test/test-utils';
import {createGroupInfo} from '../../../test/test-data-generators';
import {GroupId, GroupInfo, GroupName} from '../../../types/common';
import {GrAutocomplete} from '../../shared/gr-autocomplete/gr-autocomplete';
import {GrButton} from '../../shared/gr-button/gr-button';
import {GrCopyClipboard} from '../../shared/gr-copy-clipboard/gr-copy-clipboard';
import {assert, fixture, html} from '@open-wc/testing';
import {MdCheckbox} from '@material/web/checkbox/checkbox';
import {MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import {ErrorCallback} from '../../../api/rest';
import {testResolver} from '../../../test/common-test-setup';
import {navigationToken} from '../../core/gr-navigation/gr-navigation';
import {AdminChildView, createAdminUrl} from '../../../models/views/admin';
import {KnownExperimentId} from '../../../services/flags/flags';

suite('gr-group tests', () => {
  let element: GrGroup;
  let groupStub: sinon.SinonStub;

  const groupId = '1' as GroupId;
  const group: GroupInfo = {
    ...createGroupInfo('6a1e70e1a88782771a91808c8af9bbb7a9871389'),
    url: '#/admin/groups/uuid-6a1e70e1a88782771a91808c8af9bbb7a9871389',
    options: {visible_to_all: false},
    description: 'Gerrit Site Administrators',
    group_id: 1,
    owner: 'Administrators',
    owner_id: '6a1e70e1a88782771a91808c8af9bbb7a9871389',
    name: 'Administrators' as GroupName,
  };

  suite('modern layout', () => {
    setup(async () => {
      stubExperimentFlags('isEnabled')
        .withArgs(KnownExperimentId.ADMIN_MODERN_LAYOUT)
        .returns(true);
      groupStub = stubRestApi('getGroupConfig').resolves({
        ...group,
        options: {visible_to_all: group.options?.visible_to_all ?? false},
      });
      element = await fixture(html`<gr-group></gr-group>`);
    });

    async function loadGroup(id = groupId) {
      element.groupId = id;
      await element.updateComplete;
      await waitUntil(() => !element.loading);
      await element.updateComplete;
    }

    async function setText(selector: string, value: string) {
      const field = queryAndAssert<MdOutlinedTextField>(element, selector);
      field.value = value;
      field.dispatchEvent(new Event('input', {bubbles: true, composed: true}));
      await element.updateComplete;
    }

    async function setOwner(text: string, value?: string) {
      const field = queryAndAssert<GrAutocomplete>(element, '#groupOwnerInput');
      field.text = text;
      await field.updateComplete;
      await element.updateComplete;
      if (value !== undefined) {
        field.dispatchEvent(
          new CustomEvent('value-changed', {detail: {value}})
        );
        await element.updateComplete;
      }
    }

    function button(selector: string) {
      return queryAndAssert<GrButton>(element, selector);
    }

    function edited(selector: string) {
      return queryAndAssert<HTMLElement>(element, selector).classList.contains(
        'edited'
      );
    }

    suite('loading', () => {
      setup(async () => {
        groupStub.returns(mockPromise<GroupInfo>());
        element.groupId = groupId;
        await element.updateComplete;
        await button('#loadedContent gr-button').updateComplete;
      });

      test('render loading', () => {
        assert.shadowDom.equal(
          element,
          /* HTML */ `
            <div class="main groupPage">
              <div id="loading" class="listMessage loading" role="status">
                Loading...
              </div>
              <div id="loadedContent" class="loading" hidden="">
                <div class="listMessage" role="status">
                  <p>Unable to load group configuration.</p>
                  <gr-button
                    aria-disabled="false"
                    link=""
                    role="button"
                    tabindex="0"
                  >
                    <span class="buttonContent">
                      <gr-icon icon="refresh" aria-hidden="true"></gr-icon>
                      <span>Retry</span>
                    </span>
                  </gr-button>
                </div>
              </div>
            </div>
          `
        );
      });

      test('loading displays before group config is loaded', () => {
        const loading = queryAndAssert<HTMLDivElement>(element, '#loading');
        const content = queryAndAssert<HTMLDivElement>(
          element,
          '#loadedContent'
        );
        assert.isTrue(loading.classList.contains('loading'));
        assert.isFalse(loading.hidden);
        assert.isTrue(content.classList.contains('loading'));
        assert.isTrue(content.hidden);
      });
    });

    suite('internal group', () => {
      setup(async () => {
        stubRestApi('getIsAdmin').resolves(false);
        stubRestApi('getIsGroupOwner').resolves(true);
        await loadGroup();
      });

      suite('rendering', () => {
        setup(async () => {
          // Wait for reflected attributes of the child controls before comparing.
          await Promise.all(
            Array.from(
              element.shadowRoot!.querySelectorAll<
                | GrButton
                | GrAutocomplete
                | GrCopyClipboard
                | MdOutlinedTextField
                | MdCheckbox
              >(
                'gr-button, gr-autocomplete, gr-copy-clipboard, ' +
                  'md-outlined-text-field, md-checkbox'
              ),
              child => child.updateComplete
            )
          );
        });

        test('render', () => {
          // prettier-ignore
          assert.shadowDom.equal(
            element,
            /* HTML */ `
            <div class="main groupPage">
              <div id="loading" class="listMessage" role="status" hidden="">
                Loading...
              </div>
              <div id="loadedContent" class="">
                <header class="pageHeading">
                  <gr-icon icon="group" aria-hidden="true"></gr-icon>
                  <h1 id="Title">Administrators</h1>
                  <p>
                    Manage group details, ownership and visibility settings.
                  </p>
                </header>
                <div id="form">
                  <section
                    class="groupCard detailsCard"
                    aria-labelledby="configurations"
                  >
                    <header class="cardHeading">
                      <span class="cardIcon" aria-hidden="true">
                        <gr-icon icon="group"></gr-icon>
                      </span>
                      <h2 id="configurations" class="">Group details</h2>
                    </header>
                    <div class="field">
                      <h3 id="groupUUID" class="fieldLabel">Group UUID</h3>
                      <div class="uuidContainer">
                        <code class="uuidValue" aria-labelledby="groupUUID"
                          >6a1e70e1a88782771a91808c8af9bbb7a9871389</code
                        >
                        <gr-copy-clipboard
                          id="uuid"
                          hideinput=""
                          buttontitle="Copy Group UUID to clipboard"
                          copytargetname="Group UUID"
                        ></gr-copy-clipboard>
                      </div>
                    </div>
                    <div class="field">
                      <h3 id="groupName" class="fieldLabel">Group name</h3>
                      <div class="fieldRow">
                        <div class="fieldControl">
                          <md-outlined-text-field
                            id="groupNameInput"
                            aria-labelledby="groupName"
                            autocomplete=""
                            inputmode=""
                            type="text"
                          ></md-outlined-text-field>
                        </div>
                        <div class="fieldActions">
                          <gr-button
                            id="inputUpdateNameBtn"
                            class="saveButton"
                            primary=""
                            disabled=""
                            aria-disabled="true"
                            role="button"
                            tabindex="-1"
                          >
                            <span class="buttonContent">
                              <gr-icon icon="edit" aria-hidden="true"></gr-icon>
                              <span>Rename Group</span>
                            </span>
                          </gr-button>
                        </div>
                      </div>
                    </div>
                    <div class="field">
                      <h3 id="groupOwner" class="fieldLabel">Owners</h3>
                      <div class="fieldRow">
                        <div class="fieldControl">
                          <gr-autocomplete
                            id="groupOwnerInput"
                            aria-labelledby="groupOwner"
                          ></gr-autocomplete>
                        </div>
                        <div class="fieldActions">
                          <gr-button
                            id="inputUpdateOwnerBtn"
                            class="saveButton"
                            primary=""
                            disabled=""
                            aria-disabled="true"
                            role="button"
                            tabindex="-1"
                          >
                            <span class="buttonContent">
                              <gr-icon
                                icon="group"
                                aria-hidden="true"
                              ></gr-icon>
                              <span>Change Owners</span>
                            </span>
                          </gr-button>
                        </div>
                      </div>
                      <p class="fieldHelp">
                        The group responsible for managing this group and its membership.
                      </p>
                    </div>
                    <div class="field">
                      <h3 id="descriptionHeading" class="fieldLabel">
                        Description
                      </h3>
                      <md-outlined-text-field
                        id="descriptionInput"
                        class="description"
                        type="textarea"
                        rows="4"
                        aria-labelledby="descriptionHeading"
                        placeholder="Enter a group description"
                        autocomplete=""
                        inputmode=""
                      ></md-outlined-text-field>
                      <div class="fieldActions">
                        <gr-button
                          id="saveDescription"
                          class="saveButton"
                          primary=""
                          disabled=""
                          aria-disabled="true"
                          role="button"
                          tabindex="-1"
                        >
                          <span class="buttonContent">
                            <gr-icon icon="save" aria-hidden="true"></gr-icon>
                            <span>Save Description</span>
                          </span>
                        </gr-button>
                      </div>
                    </div>
                  </section>
                  <section class="groupCard" aria-labelledby="options">
                    <header class="cardHeading">
                      <span class="cardIcon" aria-hidden="true">
                        <gr-icon icon="settings"></gr-icon>
                      </span>
                      <h2 id="options" class="">Group options</h2>
                    </header>
                    <div class="optionRow">
                      <div class="optionContent">
                        <label for="visibleToAll"
                          >Make group visible to all registered users</label
                        >
                        <p class="fieldHelp" id="visibilityHelp">
                          Allow registered users to see this group and its members.
                        </p>
                      </div>
                      <md-checkbox
                        id="visibleToAll"
                        data-aria-label="Make group visible to all registered users"
                        aria-describedby="visibilityHelp"
                      ></md-checkbox>
                    </div>
                    <div class="cardActions">
                      <gr-button
                        id="saveGroupOptions"
                        class="saveButton"
                        primary=""
                        disabled=""
                        aria-disabled="true"
                        role="button"
                        tabindex="-1"
                      >
                        <span class="buttonContent">
                          <gr-icon icon="save" aria-hidden="true"></gr-icon>
                          <span>Save Group Options</span>
                        </span>
                      </gr-button>
                    </div>
                  </section>
                </div>
              </div>
            </div>
          `
          );
        });
      });

      test('default values are populated with internal group', () => {
        assert.isTrue(element.groupIsInternal);
        assert.isFalse(element.computeGroupDisabled());
        assert.equal(
          queryAndAssert<MdOutlinedTextField>(element, '#groupNameInput').value,
          group.name
        );
        assert.equal(
          queryAndAssert<MdOutlinedTextField>(element, '#descriptionInput')
            .value,
          group.description
        );
        assert.equal(
          queryAndAssert<GrAutocomplete>(element, '#groupOwnerInput').text,
          group.owner
        );
        assert.isFalse(
          queryAndAssert<MdCheckbox>(element, '#visibleToAll').checked
        );
      });

      test('rename group', async () => {
        const saveStub = stubRestApi('saveGroupName').resolves(
          new Response(null, {status: 200})
        );
        const save = button('#inputUpdateNameBtn');
        assert.isTrue(save.disabled);
        assert.isFalse(edited('#groupName'));
        await setText('#groupNameInput', 'test-group2');
        assert.isFalse(save.disabled);
        assert.isTrue(edited('#groupName'));
        assert.isTrue(edited('#configurations'));
        await element.handleSaveName();
        await element.updateComplete;
        assert.isTrue(
          saveStub.calledOnceWithExactly(groupId, 'test-group2' as GroupName)
        );
        assert.isTrue(save.disabled);
        assert.isFalse(edited('#groupName'));
        assert.isFalse(edited('#configurations'));
        assert.equal(element.originalName, 'test-group2');
        assert.equal(
          queryAndAssert(element, '#Title').textContent,
          'test-group2'
        );
      });

      test('test fire event', async () => {
        stubRestApi('saveGroupName').resolves(
          new Response(null, {status: 200})
        );
        await setText('#groupNameInput', 'renamed');
        const listener = sinon.spy();
        element.addEventListener('name-changed', listener);
        await element.handleSaveName();
        assert.isTrue(listener.calledOnce);
        assert.deepEqual(listener.firstCall.args[0].detail, {
          name: 'renamed',
          external: false,
        });
      });

      test('empty name and unchanged name cannot be saved', async () => {
        const saveStub = stubRestApi('saveGroupName');
        await element.handleSaveName();
        await setText('#groupNameInput', '   ');
        const field = queryAndAssert<MdOutlinedTextField>(
          element,
          '#groupNameInput'
        );
        assert.isTrue(field.error);
        assert.isTrue(button('#inputUpdateNameBtn').disabled);
        await element.handleSaveName();
        await setText('#groupNameInput', group.name!);
        assert.isFalse(field.error);
        assert.isTrue(button('#inputUpdateNameBtn').disabled);
        assert.isFalse(edited('#configurations'));
        assert.isFalse(saveStub.called);
      });

      test('failed rename retains unsaved changes', async () => {
        stubRestApi('saveGroupName').resolves(
          new Response(null, {status: 409})
        );
        await setText('#groupNameInput', 'renamed');
        await element.handleSaveName();
        await element.updateComplete;
        assert.equal(element.originalName, group.name);
        assert.isTrue(edited('#groupName'));
        assert.isFalse(button('#inputUpdateNameBtn').disabled);
      });

      test('rename group owner', async () => {
        const saveStub = stubRestApi('saveGroupOwner').resolves(new Response());
        const save = button('#inputUpdateOwnerBtn');
        assert.isTrue(save.disabled);
        await setOwner('New owners', 'external%2Fowners');
        assert.isFalse(save.disabled);
        assert.isTrue(edited('#groupOwner'));
        await element.handleSaveOwner();
        await element.updateComplete;
        assert.isTrue(
          saveStub.calledOnceWithExactly(groupId, 'external/owners')
        );
        assert.isTrue(save.disabled);
        assert.isFalse(edited('#groupOwner'));
        assert.equal(element.groupConfigOwner, '');
      });

      test('typing a new owner clears a previous suggestion', async () => {
        const saveStub = stubRestApi('saveGroupOwner').resolves(new Response());
        await setOwner('Suggested owners', 'old-id');
        await setOwner('Other owners');
        assert.equal(element.groupConfigOwner, '');
        await element.handleSaveOwner();
        assert.isTrue(saveStub.calledOnceWithExactly(groupId, 'Other owners'));
      });

      test('failed description save keeps the edited value', async () => {
        stubRestApi('saveGroupDescription').resolves(
          new Response(null, {status: 422})
        );
        await setText('#descriptionInput', 'Updated description');
        await element.handleSaveDescription();
        await element.updateComplete;
        assert.isTrue(edited('#descriptionHeading'));
        assert.isFalse(button('#saveDescription').disabled);
      });

      test('save description and clear edited indicator', async () => {
        const saveStub = stubRestApi('saveGroupDescription').resolves(
          new Response()
        );
        assert.isTrue(button('#saveDescription').disabled);
        await setText('#descriptionInput', 'Updated description');
        assert.isTrue(edited('#descriptionHeading'));
        assert.isTrue(edited('#configurations'));
        assert.isFalse(button('#saveDescription').disabled);
        await element.handleSaveDescription();
        await element.updateComplete;
        assert.isTrue(
          saveStub.calledOnceWithExactly(groupId, 'Updated description')
        );
        assert.isTrue(button('#saveDescription').disabled);
        assert.isFalse(edited('#configurations'));
      });

      test('undo description changes', async () => {
        await setText('#descriptionInput', 'Updated description');
        await setText('#descriptionInput', group.description ?? '');
        assert.isTrue(button('#saveDescription').disabled);
        assert.isFalse(edited('#descriptionHeading'));
        assert.isFalse(edited('#configurations'));
      });

      test('save group options', async () => {
        const saveStub = stubRestApi('saveGroupOptions').resolves(
          new Response()
        );
        const checkbox = queryAndAssert<MdCheckbox>(element, '#visibleToAll');
        checkbox.checked = true;
        checkbox.dispatchEvent(new Event('change', {bubbles: true}));
        await element.updateComplete;
        assert.isTrue(edited('#options'));
        assert.isFalse(button('#saveGroupOptions').disabled);
        await element.handleSaveOptions();
        await element.updateComplete;
        assert.isTrue(
          saveStub.calledOnceWithExactly(groupId, {visible_to_all: true})
        );
        assert.isTrue(button('#saveGroupOptions').disabled);
        assert.isFalse(edited('#options'));
      });

      test('prevents duplicate rename requests while saving', async () => {
        const response = mockPromise<Response>();
        const saveStub = stubRestApi('saveGroupName').returns(response);
        await setText('#groupNameInput', 'renamed');
        const saving = element.handleSaveName();
        await element.updateComplete;
        assert.isTrue(button('#inputUpdateNameBtn').disabled);
        assert.isTrue(
          queryAndAssert<MdOutlinedTextField>(element, '#groupNameInput')
            .disabled
        );
        await element.handleSaveName();
        assert.isTrue(saveStub.calledOnce);
        response.resolve(new Response(null, {status: 200}));
        await saving;
        await element.updateComplete;
        assert.isTrue(button('#inputUpdateNameBtn').disabled);
        assert.isFalse(
          queryAndAssert<MdOutlinedTextField>(element, '#groupNameInput')
            .disabled
        );
      });

      test('delete group requires server and group permissions', async () => {
        const deleteStub = stubRestApi('deleteGroup').resolves(new Response());
        element.canDelete = true;
        element.enableDeleteGroup = false;
        await element.updateComplete;
        assert.isNull(
          element.shadowRoot!.querySelector('#deleteGroupContainer')
        );
        await element.handleDeleteGroup();
        element.enableDeleteGroup = true;
        element.canDelete = false;
        await element.updateComplete;
        assert.isNull(
          element.shadowRoot!.querySelector('#deleteGroupContainer')
        );
        await element.handleDeleteGroup();
        assert.isFalse(deleteStub.called);
        element.canDelete = true;
        await element.updateComplete;
        assert.isDefined(button('#deleteGroupButton'));
      });

      test('failed deletion leaves the dialog open and does not navigate', async () => {
        stubRestApi('deleteGroup').resolves(new Response(null, {status: 409}));
        const invalidateStub = stubRestApi('invalidateGroupsCache');
        const navigateStub = sinon.stub(
          testResolver(navigationToken),
          'setUrl'
        );
        element.canDelete = true;
        element.enableDeleteGroup = true;
        await element.updateComplete;
        button('#deleteGroupButton').click();
        const dialog = queryAndAssert<HTMLDialogElement>(
          element,
          '#deleteGroupModal'
        );
        await element.handleDeleteGroup();
        await element.updateComplete;
        assert.isTrue(dialog.open);
        assert.isFalse(invalidateStub.called);
        assert.isFalse(navigateStub.called);
      });

      test('delete group confirmation and navigation', async () => {
        const deleteStub = stubRestApi('deleteGroup').resolves(new Response());
        const invalidateStub = stubRestApi('invalidateGroupsCache');
        const navigateStub = sinon.stub(
          testResolver(navigationToken),
          'setUrl'
        );
        element.canDelete = true;
        element.enableDeleteGroup = true;
        await element.updateComplete;
        button('#deleteGroupButton').click();
        const dialog = queryAndAssert<HTMLDialogElement>(
          element,
          '#deleteGroupModal'
        );
        assert.isTrue(dialog.open);
        await element.handleDeleteGroup();
        assert.isTrue(deleteStub.calledOnceWithExactly(group.name!));
        assert.isTrue(invalidateStub.calledOnce);
        assert.isFalse(dialog.open);
        assert.isTrue(
          navigateStub.calledOnceWithExactly(
            createAdminUrl({adminView: AdminChildView.GROUPS})
          )
        );
      });
    });

    test('default values with external group', async () => {
      groupStub.resolves({...group, id: 'external-group-id' as GroupId});
      stubRestApi('getIsAdmin').resolves(false);
      stubRestApi('getIsGroupOwner').resolves(true);
      await loadGroup();
      assert.isFalse(element.groupIsInternal);
      assert.isTrue(element.computeGroupDisabled());
      assert.isTrue(
        queryAndAssert<MdOutlinedTextField>(element, '#groupNameInput').disabled
      );
      assert.isTrue(
        queryAndAssert<GrAutocomplete>(element, '#groupOwnerInput').disabled
      );
      assert.isTrue(
        queryAndAssert<MdOutlinedTextField>(element, '#descriptionInput')
          .disabled
      );
      const checkbox = queryAndAssert<MdCheckbox>(element, '#visibleToAll');
      assert.isFalse(checkbox.checked);
      assert.isTrue(checkbox.disabled);
    });

    test('test for undefined group name', async () => {
      groupStub.resolves(undefined);
      await loadGroup();
      assert.isFalse(element.loading);
      assert.isTrue(queryAndAssert<HTMLDivElement>(element, '#loading').hidden);
      assert.include(
        queryAndAssert(element, '#loadedContent').textContent ?? '',
        'Unable to load group configuration.'
      );
    });

    test('retry after load failure', async () => {
      groupStub.onFirstCall().rejects(new Error('Network error'));
      stubRestApi('getIsAdmin').resolves(false);
      stubRestApi('getIsGroupOwner').resolves(true);
      await loadGroup();
      button('#loadedContent gr-button').click();
      await waitUntil(() => !element.loading && !!element.groupConfig);
      await element.updateComplete;
      assert.equal(element.originalName, group.name);
      assert.isTrue(groupStub.calledTwice);
    });

    test('ignores stale responses when switching groups', async () => {
      const old = mockPromise<GroupInfo>();
      const next = mockPromise<GroupInfo>();
      groupStub.withArgs(groupId).returns(old);
      groupStub.withArgs('2').returns(next);
      stubRestApi('getIsAdmin').resolves(false);
      stubRestApi('getIsGroupOwner').resolves(true);
      element.groupId = groupId;
      await element.updateComplete;
      element.groupId = '2' as GroupId;
      await element.updateComplete;
      next.resolve({...group, name: 'New group' as GroupName});
      await waitUntil(() => !element.loading);
      old.resolve(group);
      await old;
      await element.updateComplete;
      assert.equal(element.originalName, 'New group');
      assert.isFalse(element.loading);
    });

    test('computeGroupDisabled', () => {
      element.isAdmin = true;
      element.groupOwner = false;
      element.groupIsInternal = true;
      assert.isFalse(element.computeGroupDisabled());
      element.isAdmin = false;
      assert.isTrue(element.computeGroupDisabled());
      element.groupOwner = true;
      assert.isFalse(element.computeGroupDisabled());
      element.groupOwner = false;
      assert.isTrue(element.computeGroupDisabled());
      element.groupIsInternal = false;
      assert.isTrue(element.computeGroupDisabled());
      element.isAdmin = true;
      assert.isTrue(element.computeGroupDisabled());
    });

    test('computeLoadingClass', () => {
      element.loading = true;
      assert.equal(element.computeLoadingClass(), 'loading');
      element.loading = false;
      assert.equal(element.computeLoadingClass(), '');
    });

    test('fires page-error', async () => {
      const response = new Response(null, {status: 404});
      groupStub.callsFake((_group: GroupId, errFn?: ErrorCallback) => {
        errFn?.(response);
        return Promise.resolve(undefined);
      });
      const promise = mockPromise();
      addListenerForTest(document, 'page-error', e => {
        assert.deepEqual((e as CustomEvent).detail.response, response);
        promise.resolve();
      });
      await loadGroup();
      await promise;
      assert.isFalse(element.loading);
    });

    test('uuid', async () => {
      element.groupConfig = {...group};
      element.loading = false;
      await element.updateComplete;
      assert.equal(
        queryAndAssert<GrCopyClipboard>(element, '#uuid').text,
        group.id
      );
      element.groupConfig = {...group, id: 'user%2Fgroup' as GroupId};
      await element.updateComplete;
      assert.equal(
        queryAndAssert<GrCopyClipboard>(element, '#uuid').text,
        'user/group'
      );
      assert.equal(
        queryAndAssert(element, '.uuidValue').textContent,
        'user/group'
      );
    });
  });

  suite('legacy layout', () => {
    let element: GrGroup;
    let groupStub: sinon.SinonStub;

    const group: GroupInfo = {
      ...createGroupInfo('6a1e70e1a88782771a91808c8af9bbb7a9871389'),
      url: '#/admin/groups/uuid-6a1e70e1a88782771a91808c8af9bbb7a9871389',
      options: {
        visible_to_all: false,
      },
      description: 'Gerrit Site Administrators',
      group_id: 1,
      owner: 'Administrators',
      owner_id: '6a1e70e1a88782771a91808c8af9bbb7a9871389',
      name: 'Administrators' as GroupName,
    };

    setup(async () => {
      stubExperimentFlags('isEnabled')
        .withArgs(KnownExperimentId.ADMIN_MODERN_LAYOUT)
        .returns(false);
      element = await fixture(html`<gr-group></gr-group>`);
      groupStub = stubRestApi('getGroupConfig').returns(Promise.resolve(group));
    });

    test('render', () => {
      assert.shadowDom.equal(
        element,
        /* HTML */ `
          <div class="gr-form-styles main read-only">
            <div class="loading" id="loading">Loading...</div>
            <div class="loading" id="loadedContent">
              <h1 class="heading-1" id="Title"></h1>
              <h2 class="heading-2" id="configurations">General</h2>
              <div id="form">
                <fieldset>
                  <h3 class="heading-3" id="groupUUID">Group UUID</h3>
                  <fieldset>
                    <gr-copy-clipboard
                      buttontitle="Copy Group UUID to clipboard"
                      copytargetname="Group UUID"
                      id="uuid"
                    >
                    </gr-copy-clipboard>
                  </fieldset>
                  <h3 class="heading-3" id="groupName">Group Name</h3>
                  <fieldset>
                    <span class="value">
                      <gr-autocomplete disabled="" id="groupNameInput">
                      </gr-autocomplete>
                    </span>
                    <span class="value">
                      <gr-button
                        aria-disabled="true"
                        disabled=""
                        id="inputUpdateNameBtn"
                        role="button"
                        tabindex="-1"
                      >
                        Rename Group
                      </gr-button>
                    </span>
                  </fieldset>
                  <h3 class="heading-3" id="groupOwner">Owners</h3>
                  <fieldset>
                    <span class="value">
                      <gr-autocomplete disabled="" id="groupOwnerInput">
                      </gr-autocomplete>
                    </span>
                    <span class="value">
                      <gr-button
                        aria-disabled="true"
                        disabled=""
                        id="inputUpdateOwnerBtn"
                        role="button"
                        tabindex="-1"
                      >
                        Change Owners
                      </gr-button>
                    </span>
                  </fieldset>
                  <h3 class="heading-3">Description</h3>
                  <fieldset>
                    <div>
                      <gr-autogrow-textarea
                        autocomplete="on"
                        class="description"
                        disabled=""
                        id="descriptionInput"
                        placeholder="<Insert group description here>"
                      >
                      </gr-autogrow-textarea>
                    </div>
                    <span class="value">
                      <gr-button
                        aria-disabled="true"
                        disabled=""
                        role="button"
                        tabindex="-1"
                      >
                        Save Description
                      </gr-button>
                    </span>
                  </fieldset>
                  <h3 class="heading-3" id="options">Group Options</h3>
                  <fieldset>
                    <section>
                      <span class="title">
                        Make group visible to all registered users
                      </span>
                      <span class="value">
                        <md-checkbox disabled="" id="visibleToAll">
                        </md-checkbox>
                      </span>
                    </section>
                    <span class="value">
                      <gr-button
                        aria-disabled="true"
                        disabled=""
                        role="button"
                        tabindex="-1"
                      >
                        Save Group Options
                      </gr-button>
                    </span>
                  </fieldset>
                </fieldset>
              </div>
            </div>
          </div>
        `
      );
    });

    test('loading displays before group config is loaded', () => {
      assert.isTrue(
        queryAndAssert<HTMLDivElement>(element, '#loading').classList.contains(
          'loading'
        )
      );
      assert.isFalse(
        getComputedStyle(queryAndAssert<HTMLDivElement>(element, '#loading'))
          .display === 'none'
      );
      assert.isTrue(
        queryAndAssert<HTMLDivElement>(
          element,
          '#loadedContent'
        ).classList.contains('loading')
      );
      assert.isTrue(
        getComputedStyle(
          queryAndAssert<HTMLDivElement>(element, '#loadedContent')
        ).display === 'none'
      );
    });

    test('default values are populated with internal group', async () => {
      stubRestApi('getIsGroupOwner').returns(Promise.resolve(true));
      element.groupId = '1' as GroupId;
      await element.legacyLoadGroup();
      assert.isTrue(element.groupIsInternal);
      assert.isFalse(
        queryAndAssert<MdCheckbox>(element, '#visibleToAll').checked
      );
    });

    test('default values with external group', async () => {
      const groupExternal = {...group};
      groupExternal.id = 'external-group-id' as GroupId;
      groupStub.restore();
      groupStub = stubRestApi('getGroupConfig').returns(
        Promise.resolve(groupExternal)
      );
      stubRestApi('getIsGroupOwner').returns(Promise.resolve(true));
      element.groupId = '1' as GroupId;
      await element.legacyLoadGroup();
      assert.isFalse(element.groupIsInternal);
      assert.isFalse(
        queryAndAssert<MdCheckbox>(element, '#visibleToAll').checked
      );
    });

    test('rename group', async () => {
      const groupName = 'test-group';
      const groupName2 = 'test-group2';
      element.groupId = '1' as GroupId;
      element.groupConfig = {
        name: groupName as GroupName,
        id: '1' as GroupId,
      };
      element.originalName = groupName as GroupName;

      stubRestApi('getIsGroupOwner').returns(Promise.resolve(true));
      stubRestApi('saveGroupName').returns(
        Promise.resolve({...new Response(), status: 200})
      );

      const button = queryAndAssert<GrButton>(element, '#inputUpdateNameBtn');

      await element.legacyLoadGroup();
      assert.isTrue(button.hasAttribute('disabled'));
      assert.isFalse(
        queryAndAssert<HTMLHeadingElement>(
          element,
          '#Title'
        ).classList.contains('edited')
      );

      queryAndAssert<GrAutocomplete>(element, '#groupNameInput').text =
        groupName2;

      await waitUntil(() => button.hasAttribute('disabled') === false);

      assert.isTrue(
        queryAndAssert<HTMLHeadingElement>(
          element,
          '#groupName'
        ).classList.contains('edited')
      );

      await element.legacyHandleSaveName();
      assert.isTrue(button.disabled);
      assert.isFalse(
        queryAndAssert<HTMLHeadingElement>(
          element,
          '#Title'
        ).classList.contains('edited')
      );
      assert.equal(element.originalName, groupName2);
    });

    test('rename group owner', async () => {
      const groupName = 'test-group';
      element.groupId = '1' as GroupId;
      element.groupConfig = {
        name: groupName as GroupName,
        id: '1' as GroupId,
      };
      element.groupConfigOwner = 'testId';
      element.groupOwner = true;

      stubRestApi('getIsGroupOwner').returns(Promise.resolve(true));

      const button = queryAndAssert<GrButton>(element, '#inputUpdateOwnerBtn');

      await element.legacyLoadGroup();
      assert.isTrue(button.disabled);
      assert.isFalse(
        queryAndAssert<HTMLHeadingElement>(
          element,
          '#Title'
        ).classList.contains('edited')
      );

      queryAndAssert<GrAutocomplete>(element, '#groupOwnerInput').text =
        'testId2';

      await waitUntil(() => button.disabled === false);
      assert.isTrue(
        queryAndAssert<HTMLHeadingElement>(
          element,
          '#groupOwner'
        ).classList.contains('edited')
      );

      await element.legacyHandleSaveOwner();
      assert.isTrue(button.disabled);
      assert.isFalse(
        queryAndAssert<HTMLHeadingElement>(
          element,
          '#Title'
        ).classList.contains('edited')
      );
    });

    test('test for undefined group name', async () => {
      groupStub.restore();

      stubRestApi('getGroupConfig').returns(Promise.resolve(undefined));

      assert.isUndefined(element.groupId);

      element.groupId = '1' as GroupId;

      assert.isDefined(element.groupId);

      // Test that loading is set to false to avoid infinite spinner.
      await element.legacyLoadGroup();
      await element.updateComplete;
      assert.isFalse(
        queryAndAssert<HTMLDivElement>(element, '#loading').classList.contains(
          'loading'
        )
      );

      assert.isFalse(element.loading);
    });

    test('test fire event', async () => {
      element.groupConfig = {
        name: 'test-group' as GroupName,
        id: '1' as GroupId,
      };
      element.groupId = 'gg' as GroupId;
      stubRestApi('saveGroupName').returns(
        Promise.resolve({...new Response(), status: 200})
      );

      const showStub = sinon.stub(element, 'dispatchEvent');
      await element.legacyHandleSaveName();
      assert.isTrue(showStub.called);
    });

    test('computeGroupDisabled', () => {
      element.isAdmin = true;
      element.groupOwner = false;
      element.groupIsInternal = true;
      assert.equal(element.computeGroupDisabled(), false);

      element.isAdmin = false;
      assert.equal(element.computeGroupDisabled(), true);

      element.groupOwner = true;
      assert.equal(element.computeGroupDisabled(), false);

      element.groupOwner = false;
      assert.equal(element.computeGroupDisabled(), true);

      element.groupIsInternal = false;
      assert.equal(element.computeGroupDisabled(), true);

      element.isAdmin = true;
      assert.equal(element.computeGroupDisabled(), true);
    });

    test('computeLoadingClass', () => {
      element.loading = true;
      assert.equal(element.computeLoadingClass(), 'loading');
      element.loading = false;
      assert.equal(element.computeLoadingClass(), '');
    });

    test('fires page-error', async () => {
      groupStub.restore();

      element.groupId = '1' as GroupId;

      const response = {...new Response(), status: 404};
      stubRestApi('getGroupConfig').callsFake((_, errFn) => {
        if (errFn !== undefined) {
          errFn(response);
        } else {
          assert.fail('errFn is undefined');
        }
        return Promise.resolve(undefined);
      });

      const promise = mockPromise();
      addListenerForTest(document, 'page-error', e => {
        assert.deepEqual((e as CustomEvent).detail.response, response);
        promise.resolve();
      });

      await element.legacyLoadGroup();
      await promise;
    });

    test('uuid', async () => {
      element.groupConfig = {
        id: '6a1e70e1a88782771a91808c8af9bbb7a9871389' as GroupId,
      };

      await element.updateComplete;

      assert.equal(
        element.groupConfig.id,
        queryAndAssert<GrCopyClipboard>(element, '#uuid').text
      );

      element.groupConfig = {
        id: 'user%2Fgroup' as GroupId,
      };

      await element.updateComplete;

      assert.equal(
        'user/group',
        queryAndAssert<GrCopyClipboard>(element, '#uuid').text
      );
    });
  });
});
