/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import * as sinon from 'sinon';
import '../../../test/common-test-setup';
import './gr-identities';
import {GrIdentities} from './gr-identities';
import {AuthType} from '../../../constants/constants';
import {
  queryAll,
  queryAndAssert,
  stubRestApi,
  waitUntilVisible,
} from '../../../test/test-utils';
import {AccountExternalIdInfo, ServerInfo} from '../../../types/common';
import {createServerInfo} from '../../../test/test-data-generators';
import {MdOutlinedButton} from '@material/web/button/outlined-button';
import {assert, fixture, html} from '@open-wc/testing';

suite('gr-identities tests', () => {
  let element: GrIdentities;
  let getExternalIdsStub: sinon.SinonStub;

  const ids: AccountExternalIdInfo[] = [
    {
      identity: 'username:john',
      email_address: 'john.doe@example.com',
      trusted: true,
    },
    {
      identity: 'custom-provider:123456',
      email_address: 'user@example.com',
    },
    {
      identity: 'mailto:gerrit2@example.com',
      email_address: 'gerrit2@example.com',
      trusted: true,
      can_delete: true,
    },
    {
      identity: 'gpgkey:792F4D0CA5F7D1F0DBC254FFA78C7C57F5D636ED',
      trusted: true,
      can_delete: true,
    },
  ];

  setup(async () => {
    getExternalIdsStub = stubRestApi('getExternalIds').resolves(ids);
    element = await fixture<GrIdentities>(
      html`<gr-identities></gr-identities>`
    );
    await element.loadData();
    await element.updateComplete;
  });

  test('renders', () => {
    // prettier-ignore
    assert.shadowDom.equal(
      element,
      /* HTML */ `
        <div class="tableContainer">
          <table role="table" aria-label="Identities">
            <thead role="rowgroup">
              <tr role="row">
                <th scope="col" role="columnheader">Identity</th>
                <th class="statusColumn" scope="col" role="columnheader">Status</th>
                <th class="deleteColumn" scope="col" role="columnheader">Actions</th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              <tr role="row">
                <td class="identityColumn" role="cell">
                  <div class="identity">
                    <span class="identityIcon">
                      <gr-icon aria-hidden="true" icon="fingerprint"></gr-icon>
                    </span>
                    <div class="identityDetails">
                      <div class="identityValue">custom-provider:123456</div>
                      <div class="emailAddress">user@example.com</div>
                    </div>
                  </div>
                </td>
                <td class="statusColumn" role="cell">
                  <span class="trustStatus">
                    <gr-icon aria-hidden="true" icon="block"></gr-icon>
                    Not trusted
                  </span>
                </td>
                <td class="deleteColumn" role="cell"></td>
              </tr>
              <tr role="row">
                <td class="identityColumn" role="cell">
                  <div class="identity">
                    <span class="identityIcon">
                      <gr-icon aria-hidden="true" icon="mail"></gr-icon>
                    </span>
                    <div class="identityDetails">
                      <div class="identityValue">gerrit2@example.com</div>
                    </div>
                  </div>
                </td>
                <td class="statusColumn" role="cell">
                  <span class="trustStatus trusted">
                    <gr-icon aria-hidden="true" icon="check"></gr-icon>
                    Trusted
                  </span>
                </td>
                <td class="deleteColumn" role="cell">
                  <md-outlined-button
                    class="deleteButton"
                    aria-label="Delete identity gerrit2@example.com"
                    value=""
                  >
                    <gr-icon aria-hidden="true" icon="delete" slot="icon"></gr-icon>
                    Delete
                  </md-outlined-button>
                </td>
              </tr>
              <tr role="row">
                <td class="identityColumn" role="cell">
                  <div class="identity">
                    <span class="identityIcon">
                      <gr-icon aria-hidden="true" icon="fingerprint"></gr-icon>
                    </span>
                    <div class="identityDetails">
                      <div class="identityValue">
                        gpgkey:792F4D0CA5F7D1F0DBC254FFA78C7C57F5D636ED
                      </div>
                    </div>
                  </div>
                </td>
                <td class="statusColumn" role="cell">
                  <span class="trustStatus trusted">
                    <gr-icon aria-hidden="true" icon="check"></gr-icon>
                    Trusted
                  </span>
                </td>
                <td class="deleteColumn" role="cell">
                  <md-outlined-button
                    class="deleteButton"
                    aria-label="Delete identity gpgkey:792F4D0CA5F7D1F0DBC254FFA78C7C57F5D636ED"
                    value=""
                  >
                    <gr-icon aria-hidden="true" icon="delete" slot="icon"></gr-icon>
                    Delete
                  </md-outlined-button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <dialog
          aria-describedby="delete-identity-warning delete-identity-description identity-to-delete"
          aria-labelledby="delete-identity-title"
          class="confirmationDialog"
          id="modal"
        >
          <header class="dialogHeader">
            <h2 id="delete-identity-title">Delete identity?</h2>
          </header>
          <div class="dialogBody">
            <p id="delete-identity-warning">This action cannot be undone.</p>
            <p id="delete-identity-description">
              This external identity will be removed from your account.
            </p>
            <div class="identityToDelete">
              <span class="summaryLabel">Identity</span>
              <div id="identity-to-delete"></div>
            </div>
          </div>
          <footer class="dialogActions">
            <md-outlined-button autofocus="" id="cancel-identity-deletion" value="">
              Cancel
            </md-outlined-button>
            <md-outlined-button
              class="destructiveAction"
              disabled=""
              id="confirm-identity-deletion"
              value=""
              has-icon=""
            >
              <gr-icon aria-hidden="true" icon="delete" slot="icon"></gr-icon>
              Delete
            </md-outlined-button>
          </footer>
        </dialog>
      `
    );
  });

  test('renders the full identity for unknown schemes', () => {
    const values = Array.from(queryAll(element, '.identityValue')).map(value =>
      value.textContent?.trim()
    );
    assert.deepEqual(values, [
      'custom-provider:123456',
      'gerrit2@example.com',
      ids[3].identity,
    ]);
  });

  test('renders associated email addresses without duplication', () => {
    const rows = Array.from(queryAll(element, 'tbody tr'));
    assert.equal(
      queryAndAssert(rows[0], '.emailAddress').textContent?.trim(),
      'user@example.com'
    );
    assert.isNull(rows[1].querySelector('.emailAddress'));
    assert.isNull(rows[2].querySelector('.emailAddress'));
  });

  test('renders mailto identity without a separate email address', async () => {
    getExternalIdsStub.resolves([
      {identity: 'mailto:fallback@example.com', trusted: true},
    ]);
    await element.loadData();
    await element.updateComplete;
    assert.equal(
      queryAndAssert(element, '.identityValue').textContent?.trim(),
      'fallback@example.com'
    );
    assert.lengthOf(queryAll(element, '.emailAddress'), 0);
  });

  test('filterIdentities', () => {
    assert.notInclude(element.getIdentities(), ids[0]);
    assert.include(element.getIdentities(), ids[1]);
  });

  test('only deletable identities have delete buttons', () => {
    const buttons = queryAll(element, '.deleteButton');
    assert.lengthOf(buttons, 2);
    assert.isNull(
      queryAndAssert(element, 'tbody tr').querySelector('.deleteButton')
    );
  });

  test('shows an empty state when there are only username identities', async () => {
    getExternalIdsStub.resolves([ids[0]]);
    await element.loadData();
    await element.updateComplete;
    assert.equal(
      queryAndAssert(element, '.emptyState').textContent?.trim(),
      'No external identities.'
    );
  });

  test('delete id uses the original identity', async () => {
    const deleteStub = stubRestApi('deleteAccountIdentity').resolves(
      new Response(null, {status: 204})
    );
    element.idName = ids[2].identity;
    const loadDataStub = sinon.stub(element, 'loadData').resolves();
    await element.handleDeleteItemConfirm();
    assert.isTrue(deleteStub.calledOnceWithExactly([ids[2].identity]));
    assert.isTrue(loadDataStub.calledOnce);
  });

  test('handleDeleteItem opens modal', async () => {
    const deleteBtn = queryAndAssert<MdOutlinedButton>(
      element,
      '.deleteButton'
    );
    deleteBtn.click();
    await element.updateComplete;
    await waitUntilVisible(element.modal!);
    assert.equal(element.idName, ids[2].identity);
  });

  test('computeShowLinkAnotherIdentity', () => {
    const config: ServerInfo = {...createServerInfo()};
    config.auth.auth_type = AuthType.OAUTH;
    element.serverConfig = config;
    assert.isTrue(element.computeShowLinkAnotherIdentity());
    config.auth.auth_type = AuthType.OPENID;
    element.serverConfig = config;
    assert.isTrue(element.computeShowLinkAnotherIdentity());
    config.auth.auth_type = AuthType.HTTP_LDAP;
    element.serverConfig = config;
    assert.isFalse(element.computeShowLinkAnotherIdentity());
    config.auth.auth_type = AuthType.LDAP;
    element.serverConfig = config;
    assert.isFalse(element.computeShowLinkAnotherIdentity());
    config.auth.auth_type = AuthType.HTTP;
    element.serverConfig = config;
    assert.isFalse(element.computeShowLinkAnotherIdentity());
    element.serverConfig = undefined;
    assert.isFalse(element.computeShowLinkAnotherIdentity());
  });

  test('showLinkAnotherIdentity', async () => {
    let config: ServerInfo = {...createServerInfo()};
    config.auth.auth_type = AuthType.OAUTH;
    element.serverConfig = config;
    await element.updateComplete;
    assert.isTrue(element.showLinkAnotherIdentity);
    config = {...createServerInfo()};
    config.auth.auth_type = AuthType.LDAP;
    element.serverConfig = config;
    await element.updateComplete;
    assert.isFalse(element.showLinkAnotherIdentity);
  });

  test('identity confirmation displays the original ID and cancels safely', async () => {
    const deleteStub = stubRestApi('deleteAccountIdentity').resolves(
      new Response(null, {status: 204})
    );
    queryAndAssert<MdOutlinedButton>(element, '.deleteButton').click();
    await element.updateComplete;
    const dialog = element.modal!;
    assert.isTrue(dialog.open);
    assert.equal(
      dialog.querySelector('#identity-to-delete')!.textContent?.trim(),
      ids[2].identity
    );
    assert.isNull(
      dialog.querySelector('.dialogHeader #delete-identity-warning')
    );
    assert.equal(
      dialog
        .querySelector('.dialogBody #delete-identity-warning')
        ?.textContent?.trim(),
      'This action cannot be undone.'
    );
    const cancel = dialog.querySelector<MdOutlinedButton>(
      '#cancel-identity-deletion'
    )!;
    assert.isTrue(cancel.hasAttribute('autofocus'));
    cancel.click();
    assert.isFalse(dialog.open);
    assert.isFalse(deleteStub.called);
  });
});
