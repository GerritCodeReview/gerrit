/**
 * @license
 * Copyright 2016 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../../test/common-test-setup';
import './gr-auth-token';
import {GrAuthToken} from './gr-auth-token';
import {
  queryAndAssert,
  stubRestApi,
  waitEventLoop,
} from '../../../test/test-utils';
import {
  createAccountDetailWithId,
  createServerInfo,
} from '../../../test/test-data-generators';
import {
  AccountDetailInfo,
  AuthTokenInfo,
  ServerInfo,
} from '../../../types/common';
import {MdOutlinedButton} from '@material/web/button/outlined-button';
import {assert, fixture, html, waitUntil} from '@open-wc/testing';

suite('gr-auth-token tests', () => {
  let element: GrAuthToken;
  let account: AccountDetailInfo;
  let config: ServerInfo;

  setup(async () => {
    account = {...createAccountDetailWithId(), username: 'user name'};
    config = createServerInfo();
    stubRestApi('getAccount').returns(Promise.resolve(account));
    stubRestApi('getConfig').returns(Promise.resolve(config));
    stubRestApi('getAccountAuthTokens').resolves([]);
    element = await fixture<GrAuthToken>(html`<gr-auth-token></gr-auth-token>`);
    await waitUntil(
      () => element.getUserModel().getState().account === account
    );
    await waitUntil(
      () => element.getConfigModel().getState().serverConfig === config
    );
    await waitEventLoop();
  });

  function inputTokenId(value: string) {
    element.tokenInput.value = value;
    element.tokenInput.dispatchEvent(new Event('input', {bubbles: true}));
  }

  function inputLifetime(value: string) {
    element.tokenLifetime.value = value;
    element.tokenLifetime.dispatchEvent(new Event('input', {bubbles: true}));
  }

  function removeToken(id: string) {
    const rows = element.shadowRoot!.querySelectorAll('tbody tr');
    const row = Array.from(rows).find(
      row =>
        row.querySelector('.tokenIdentity > span:last-child')?.textContent ===
        id
    );
    assert.isDefined(row);
    const control = row.querySelector<MdOutlinedButton>(
      'md-outlined-button.deleteButton'
    );
    assert.isNotNull(control);
    return control;
  }

  test('shows an unset HTTP username rather than a blank value', async () => {
    element.username = undefined;
    await element.updateComplete;
    const username = element.shadowRoot!.querySelector(
      '.username span:last-child'
    );
    assert.equal(username?.textContent, 'Not set');
  });

  test('renders', () => {
    // prettier-ignore
    assert.shadowDom.equal(
      element,
      /* HTML */ `
        <div class="username">
          <span class="label">Username</span>
          <span>user name</span>
        </div>
        <section aria-labelledby="existingHeading" id="existing">
          <h3 id="existingHeading">Authentication tokens</h3>
          <div class="emptyState" role="status">No authentication tokens.</div>
        </section>
        <section aria-labelledby="generateHeading" class="generateSection">
          <h3 id="generateHeading">Generate authentication token</h3>
          <div class="generateForm">
            <label class="fieldLabel" for="newToken" id="tokenIdLabel">
              Token ID *
            </label>
            <md-outlined-text-field
              aria-label="Token ID"
              autocomplete=""
              id="newToken"
              inputmode=""
              placeholder="e.g. development"
              required=""
              type="text"
            ></md-outlined-text-field>
            <label class="fieldLabel" for="lifetime" id="lifetimeLabel">
              Lifetime (optional)
            </label>
            <md-outlined-text-field
              aria-describedby="lifetimeHelp"
              aria-label="Lifetime (optional)"
              autocomplete=""
              id="lifetime"
              inputmode=""
              placeholder="e.g. 30d"
              type="text"
            ></md-outlined-text-field>
            <p id="lifetimeHelp">
              Max. allowed lifetime: unlimited. Leave empty to use the maximum allowed lifetime.
            </p>
            <md-filled-button disabled="" id="generateButton" value="" has-icon="">
              <gr-icon aria-hidden="true" icon="add" slot="icon"></gr-icon>
              Generate
            </md-filled-button>
          </div>
        </section>
        <dialog aria-labelledby="generatedHeading" id="generatedAuthTokenModal">
          <header class="dialogHeader">
            <h2 id="generatedHeading">Authentication token</h2>
          </header>
          <div class="dialogBody"></div>
          <footer class="dialogActions">
            <md-filled-button autofocus="" class="closeButton" value="">
              Close
            </md-filled-button>
          </footer>
        </dialog>
        <dialog
          aria-describedby="delete-token-warning deleteDescription deleteTokenName"
          aria-labelledby="deleteHeading"
          class="confirmationDialog"
          id="deleteAuthTokenModal"
        >
          <header class="dialogHeader">
            <h2 id="deleteHeading">Delete authentication token?</h2>
          </header>
          <div class="dialogBody">
            <p id="delete-token-warning">This action cannot be undone.</p>
            <p id="deleteDescription">
              Applications using this token will no longer be able to authenticate with it.
            </p>
            <div class="deleteTokenSummary">
              <span class="tokenIcon">
                <gr-icon aria-hidden="true" icon="key"></gr-icon>
              </span>
              <div class="deleteTokenDetails">
                <span class="label">Token ID</span>
                <span id="deleteTokenName"></span>
              </div>
            </div>
          </div>
          <footer class="dialogActions">
            <md-outlined-button autofocus="" id="cancelDeleteDialog" value="">
              Cancel
            </md-outlined-button>
            <md-outlined-button
              class="deleteButton destructiveAction"
              disabled=""
              id="deleteDialog"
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

  test('generate token, prevent duplicate requests and clear secret on close', async () => {
    const nextToken: AuthTokenInfo = {
      id: 'next-token-id',
      token: 'test-secret',
    };
    let finish!: (token: AuthTokenInfo) => void;
    const generateStub = stubRestApi('generateAccountAuthToken').callsFake(
      () =>
        new Promise<AuthTokenInfo>(resolve => {
          finish = resolve;
        })
    );
    assert.isTrue(element.generateButton.disabled);
    inputTokenId(nextToken.id);
    inputLifetime('30d');
    await element.updateComplete;
    assert.isFalse(element.generateButton.disabled);
    element.generateButton.click();
    element.tokenInput.dispatchEvent(
      new KeyboardEvent('keydown', {key: 'Enter', bubbles: true})
    );
    assert.isTrue(generateStub.calledOnceWithExactly(nextToken.id, '30d'));
    assert.equal(element.status, 'Generating...');
    await element.updateComplete;
    assert.isTrue(element.generateButton.disabled);
    finish(nextToken);
    await waitUntil(() => !element.loading);
    await element.updateComplete;
    assert.deepEqual(element.generatedAuthToken, nextToken);
    assert.equal(element.tokenInput.value, '');
    assert.equal(element.tokenLifetime.value, '');
    assert.isTrue(element.generatedAuthTokenModal!.open);
    assert.include(
      queryAndAssert(element, '#generatedAuthTokenDisplay').textContent,
      'test-secret'
    );
    assert.equal(
      queryAndAssert<HTMLElement>(
        element,
        '.copyTokenButton'
      ).textContent?.trim(),
      'Copy'
    );
    assert.include(
      queryAndAssert(element, '#generatedAuthTokenModal .dialogBody')
        .textContent,
      'No expiration'
    );
    assert.notInclude(
      queryAndAssert(element, '#existing').textContent,
      'test-secret'
    );
    queryAndAssert<HTMLElement>(element, '.closeButton').click();
    await waitUntil(() => element.generatedAuthToken === undefined);
    await element.updateComplete;
    assert.notInclude(element.shadowRoot!.textContent, 'test-secret');
  });

  test('does not generate with a blank token ID on Enter', async () => {
    const generateStub = stubRestApi('generateAccountAuthToken').resolves(
      undefined
    );
    inputTokenId('   ');
    await element.updateComplete;
    element.tokenInput.dispatchEvent(
      new KeyboardEvent('keydown', {key: 'Enter', bubbles: true})
    );
    assert.isFalse(generateStub.called);
    assert.isTrue(element.generateButton.disabled);
  });

  test('reports generation failure and allows closing the dialog', async () => {
    stubRestApi('generateAccountAuthToken').rejects(new Error('failed'));
    inputTokenId('development');
    await element.updateComplete;
    element.generateButton.click();
    await waitUntil(() => !element.loading);
    await element.updateComplete;
    assert.equal(element.status, 'Failed to generate');
    assert.isUndefined(element.generatedAuthToken);
    assert.isNull(
      element.shadowRoot!.querySelector('#generatedAuthTokenDisplay')
    );
    queryAndAssert<HTMLElement>(element, '.closeButton').click();
    await waitUntil(() => !element.generatedAuthTokenModal!.open);
  });

  test('renders legacy warning only for the legacy-only account', async () => {
    element.tokens = [{id: 'legacy'}];
    await element.updateComplete;
    const note = queryAndAssert(element, '#legacyPasswordNote');
    assert.include(
      note.textContent.replace(/\s+/g, ' '),
      'until the first authentication token has been created. ' +
        'At that point the HTTP password will be removed from the account.'
    );
    element.tokens = [{id: 'development'}];
    await element.updateComplete;
    assert.isNull(element.shadowRoot!.querySelector('#legacyPasswordNote'));
  });

  test('shows expiration and does not display secrets in the table', async () => {
    element.tokens = [
      {id: 'development', token: 'hidden-test-secret'},
      {
        id: 'expired',
        expiration:
          '2000-01-01 00:00:00.000000000' as AuthTokenInfo['expiration'],
      },
      {
        id: 'future',
        expiration:
          '2099-01-01 00:00:00.000000000' as AuthTokenInfo['expiration'],
      },
    ];
    await element.updateComplete;
    const table = queryAndAssert(element, 'table');
    assert.include(table.textContent, 'No expiration');
    assert.lengthOf(table.querySelectorAll('.expiredLabel'), 1);
    assert.equal(table.querySelector('.expiredLabel')?.textContent, 'Expired');
    assert.isNull(table.querySelector('tbody tr:first-child .mobileLabel'));
    assert.lengthOf(table.querySelectorAll('.mobileLabel'), 1);
    assert.notInclude(table.textContent, 'hidden-test-secret');
    assert.lengthOf(table.querySelectorAll('tbody tr'), 3);
  });

  test('deletes the selected token only after confirmation', async () => {
    const deleteStub = stubRestApi('deleteAccountAuthToken').resolves(
      new Response(null, {status: 204})
    );
    element.tokens = [{id: 'development'}, {id: 'other'}];
    await element.updateComplete;
    removeToken('development').click();
    await element.updateComplete;
    assert.isTrue(element.deleteAuthTokenModal!.open);
    assert.isFalse(deleteStub.called);
    queryAndAssert<MdOutlinedButton>(element, '#deleteDialog').click();
    await waitUntil(() => !element.deleteAuthTokenModal!.open);
    assert.isTrue(deleteStub.calledOnceWithExactly('development'));
  });

  test('shows the selected token and cancels without deleting it', async () => {
    const deleteStub = stubRestApi('deleteAccountAuthToken').resolves(
      new Response(null, {status: 204})
    );
    const id = 'long-token-id-'.repeat(12);
    element.tokens = [{id}];
    await element.updateComplete;
    queryAndAssert<MdOutlinedButton>(element, 'tbody .deleteButton').click();
    await element.updateComplete;
    const dialog = element.deleteAuthTokenModal!;
    const cancel = queryAndAssert<HTMLElement>(element, '#cancelDeleteDialog');
    const name = queryAndAssert<HTMLElement>(element, '#deleteTokenName');
    assert.isTrue(dialog.open);
    assert.equal(name.textContent, id);
    assert.isTrue(cancel.hasAttribute('autofocus'));
    const header = dialog.querySelector<HTMLElement>('header.dialogHeader')!;
    const body = dialog.querySelector<HTMLElement>('.dialogBody')!;
    const warning = dialog.querySelector<HTMLElement>('#delete-token-warning')!;
    const description =
      dialog.querySelector<HTMLElement>('#deleteDescription')!;
    assert.equal(header.textContent?.trim(), 'Delete authentication token?');
    assert.lengthOf(header.children, 1);
    assert.isFalse(header.contains(warning));
    assert.strictEqual(warning.parentElement, body);
    assert.strictEqual(description.parentElement, body);
    assert.lengthOf(dialog.querySelectorAll('#delete-token-warning'), 1);
    assert.equal(warning.textContent?.trim(), 'This action cannot be undone.');
    assert.include(
      dialog.getAttribute('aria-describedby')?.split(/\s+/) ?? [],
      warning.id
    );
    const generatedHeader =
      element.generatedAuthTokenModal!.querySelector<HTMLElement>(
        'header.dialogHeader'
      )!;
    assert.equal(
      getComputedStyle(header).backgroundColor,
      getComputedStyle(generatedHeader).backgroundColor
    );
    assert.equal(getComputedStyle(header).borderBottomStyle, 'solid');
    cancel.click();
    await waitUntil(() => !dialog.open);
    assert.isFalse(deleteStub.called);
    assert.lengthOf(element.tokens, 1);
  });

  test('failed deletion preserves the token', async () => {
    const deleteStub = stubRestApi('deleteAccountAuthToken').resolves(
      new Response(null, {status: 403})
    );
    element.tokens = [{id: 'development'}];
    await element.updateComplete;
    removeToken('development').click();
    await element.updateComplete;
    const confirm = queryAndAssert<MdOutlinedButton>(element, '#deleteDialog');
    confirm.click();
    await waitUntil(() => deleteStub.called && !confirm.disabled);
    assert.lengthOf(element.tokens, 1);
    assert.isTrue(element.deleteAuthTokenModal!.open);
  });

  test('without http_password_url', () => {
    assert.isNull(element.passwordUrl);
    assert.isNotNull(element.shadowRoot!.querySelector('#existing'));
  });

  test('with http_password_url', async () => {
    config.auth.http_password_url = 'https://example.com/';
    element.passwordUrl = config.auth.http_password_url;
    await element.updateComplete;
    assert.equal(element.passwordUrl, config.auth.http_password_url);
    assert.equal(
      queryAndAssert<HTMLAnchorElement>(element, 'a').href,
      'https://example.com/'
    );
    assert.isNull(element.shadowRoot!.querySelector('#existing'));
    assert.isNull(element.shadowRoot!.querySelector('#generateButton'));
  });

  test('uses server-configured maximum lifetime', async () => {
    element.maxLifetime = '43200';
    await element.updateComplete;
    assert.include(queryAndAssert(element, '#lifetimeHelp').textContent, '30d');
  });
});
