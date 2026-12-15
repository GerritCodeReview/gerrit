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
  waitEventLoop,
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
                <th id="external-id" scope="col" role="columnheader">External ID</th>
                <th id="identity-email" class="emailColumn" scope="col" role="columnheader">Email address</th>
                <th id="identity-status" class="statusColumn" scope="col" role="columnheader">Status</th>
                <th id="identity-actions" class="deleteColumn" scope="col" role="columnheader">Actions</th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              <tr role="row">
                <td class="identityColumn" headers="external-id" role="cell">
                  <div class="identity">
                    <span class="identityIcon">
                      <gr-icon aria-hidden="true" icon="fingerprint"></gr-icon>
                    </span>
                    <span class="identityValue">custom-provider:123456</span>
                  </div>
                </td>
                <td class="emailColumn" headers="identity-email" role="cell">
                  <span class="mobileLabel" aria-hidden="true">Email address</span>
                  <span class="emailAddress">user@example.com</span>
                </td>
                <td class="statusColumn" headers="identity-status" role="cell">
                  <span class="trustStatus">
                    <gr-icon aria-hidden="true" icon="block"></gr-icon>
                    Not trusted
                  </span>
                </td>
                <td class="deleteColumn noAction" headers="identity-actions" role="cell">
                  <span class="missingValue" title="Cannot delete">—</span>
                </td>
              </tr>
              <tr role="row">
                <td class="identityColumn" headers="external-id" role="cell">
                  <div class="identity">
                    <span class="identityIcon">
                      <gr-icon aria-hidden="true" icon="mail"></gr-icon>
                    </span>
                    <span class="identityValue">mailto:gerrit2@example.com</span>
                  </div>
                </td>
                <td class="emailColumn noMobileEmail" headers="identity-email" role="cell">
                  <span class="mobileLabel" aria-hidden="true">Email address</span>
                  <span class="emailAddress">gerrit2@example.com</span>
                </td>
                <td class="statusColumn" headers="identity-status" role="cell">
                  <span class="trustStatus trusted">
                    <gr-icon aria-hidden="true" icon="check"></gr-icon>
                    Trusted
                  </span>
                </td>
                <td class="deleteColumn" headers="identity-actions" role="cell">
                  <md-outlined-button
                    class="deleteButton"
                    aria-label="Delete identity mailto:gerrit2@example.com"
                    value=""
                  >
                    <gr-icon aria-hidden="true" icon="delete" slot="icon"></gr-icon>
                    Delete
                  </md-outlined-button>
                </td>
              </tr>
              <tr role="row">
                <td class="identityColumn" headers="external-id" role="cell">
                  <div class="identity">
                    <span class="identityIcon">
                      <gr-icon aria-hidden="true" icon="key"></gr-icon>
                    </span>
                    <span class="identityValue">gpgkey:792F4D0CA5F7D1F0DBC254FFA78C7C57F5D636ED</span>
                  </div>
                </td>
                <td class="emailColumn noMobileEmail" headers="identity-email" role="cell">
                  <span class="missingValue" title="No associated email">—</span>
                </td>
                <td class="statusColumn" headers="identity-status" role="cell">
                  <span class="trustStatus trusted">
                    <gr-icon aria-hidden="true" icon="check"></gr-icon>
                    Trusted
                  </span>
                </td>
                <td class="deleteColumn" headers="identity-actions" role="cell">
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

  test('renders the original external IDs including mailto', () => {
    const values = Array.from(queryAll(element, '.identityValue')).map(value =>
      value.textContent?.trim()
    );
    assert.deepEqual(
      values,
      ids.slice(1).map(account => account.identity)
    );
  });

  test('renders the email address after the external ID', () => {
    const rows = Array.from(queryAll(element, 'tbody tr'));
    for (const row of rows) {
      assert.isTrue(
        queryAndAssert(
          row,
          '.identityColumn'
        ).nextElementSibling!.classList.contains('emailColumn')
      );
      assert.equal(
        queryAndAssert(row, '.emailColumn').nextElementSibling?.className,
        'statusColumn'
      );
      assert.equal(
        queryAndAssert(row, '.identity').firstElementChild?.className,
        'identityIcon'
      );
    }
    assert.equal(
      queryAndAssert(rows[0], '.emailAddress').textContent?.trim(),
      'user@example.com'
    );
    assert.equal(
      queryAndAssert(rows[1], '.emailAddress').textContent?.trim(),
      'gerrit2@example.com'
    );
    assert.equal(
      queryAndAssert(rows[2], '.emailColumn .missingValue').textContent?.trim(),
      '—'
    );
  });

  test('uses icons based on the external ID rather than the email address', async () => {
    getExternalIdsStub.resolves([
      {
        identity: 'https://example.com/account/123',
        email_address: 'user@example.com',
      },
      {identity: 'http://example.com/account/456'},
      {identity: 'gerrit:alex', email_address: 'user@example.com'},
      {identity: 'mailto:fallback@example.com'},
      ids[3],
      ids[1],
      {identity: 'https:custom-provider'},
      {identity: 'unknown'},
    ]);
    await element.loadData();
    await element.updateComplete;
    assert.deepEqual(
      Array.from(queryAll(element, '.identityIcon gr-icon')).map(icon =>
        icon.getAttribute('icon')
      ),
      [
        'language',
        'language',
        'person',
        'mail',
        'key',
        'fingerprint',
        'fingerprint',
        'fingerprint',
      ]
    );
    const row = queryAll(element, 'tbody tr')[3];
    assert.equal(
      queryAndAssert(row, '.identityValue').textContent?.trim(),
      'mailto:fallback@example.com'
    );
    assert.equal(
      queryAndAssert(row, '.emailColumn .missingValue').textContent?.trim(),
      '—'
    );
  });

  test('hides the actions column when no visible identity is deletable', async () => {
    getExternalIdsStub.resolves([{...ids[0], can_delete: true}, ids[1]]);
    await element.loadData();
    await element.updateComplete;
    assert.lengthOf(queryAll(element, '.deleteColumn'), 0);
    assert.deepEqual(
      Array.from(queryAll(element, 'thead th')).map(th =>
        th.textContent?.trim()
      ),
      ['External ID', 'Email address', 'Status']
    );
  });

  test('mobile cards omit only duplicate or missing email addresses', async () => {
    getExternalIdsStub.resolves([
      ids[1],
      ids[2],
      ids[3],
      {
        identity: 'mailto:other@example.com',
        email_address: 'different@example.com',
      },
    ]);
    await element.loadData();
    await element.updateComplete;
    const rows = Array.from(queryAll(element, 'tbody tr'));
    const emailCells = rows.map(row => queryAndAssert(row, '.emailColumn'));

    element.style.width = '900px';
    await waitEventLoop();
    for (const cell of emailCells) {
      assert.equal(getComputedStyle(cell).display, 'table-cell');
    }

    element.style.width = '360px';
    await waitEventLoop();
    assert.notEqual(getComputedStyle(emailCells[0]).display, 'none');
    assert.equal(getComputedStyle(emailCells[1]).display, 'none');
    assert.equal(getComputedStyle(emailCells[2]).display, 'none');
    assert.notEqual(getComputedStyle(emailCells[3]).display, 'none');
    assert.equal(
      queryAndAssert(rows[3], '.emailAddress').textContent?.trim(),
      'different@example.com'
    );
    assert.equal(
      getComputedStyle(queryAndAssert(rows[0], '.deleteColumn')).display,
      'none'
    );
    assert.notEqual(
      getComputedStyle(queryAndAssert(rows[1], '.deleteColumn')).display,
      'none'
    );
  });

  test('long identities fit desktop tables and mobile cards', async () => {
    const longIdentity = 'https://example.com/' + 'x'.repeat(512);
    getExternalIdsStub.resolves([
      {
        identity: longIdentity,
        email_address: 'long-' + 'x'.repeat(100) + '@example.com',
        can_delete: true,
      },
    ]);
    await element.loadData();
    await element.updateComplete;
    const row = queryAndAssert(element, 'tbody tr');
    for (const width of [900, 700, 641, 640, 360, 280, 240]) {
      element.style.width = `${width}px`;
      await waitEventLoop();
      const bounds = row.getBoundingClientRect();
      const hostBounds = element.getBoundingClientRect();
      assert.isAtLeast(bounds.left, hostBounds.left - 1);
      assert.isAtMost(bounds.right, hostBounds.right + 1);
      assert.equal(
        getComputedStyle(row).display,
        width > 640 ? 'table-row' : 'grid'
      );
      for (const selector of [
        '.identityIcon',
        '.identityValue',
        '.emailAddress',
        '.trustStatus',
        '.deleteButton',
      ]) {
        const control = queryAndAssert(row, selector);
        const rect = control.getBoundingClientRect();
        assert.isAtLeast(rect.left, bounds.left - 1, selector);
        assert.isAtMost(rect.right, bounds.right + 1, selector);
      }
      for (const selector of ['.identityValue', '.emailAddress']) {
        const content = queryAndAssert(row, selector);
        assert.isAtMost(content.scrollWidth, content.clientWidth + 1, selector);
      }
      if (width <= 640) {
        const identity = queryAndAssert(
          row,
          '.identity'
        ).getBoundingClientRect();
        const email = queryAndAssert(
          row,
          '.emailColumn'
        ).getBoundingClientRect();
        assert.isAtLeast(email.top, identity.bottom);
        const status = queryAndAssert(
          row,
          '.trustStatus'
        ).getBoundingClientRect();
        const button = queryAndAssert(
          row,
          '.deleteButton'
        ).getBoundingClientRect();
        if (width > 260) {
          assert.isAtMost(
            Math.abs(
              status.top + status.height / 2 - button.top - button.height / 2
            ),
            1
          );
          assert.isAtMost(status.right, button.left);
        } else {
          assert.isAtLeast(button.top, status.bottom);
        }
      }
    }
    assert.equal(
      queryAndAssert(row, '.identityValue').textContent?.trim(),
      longIdentity
    );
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
