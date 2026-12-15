/**
 * @license
 * Copyright 2016 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import * as sinon from 'sinon';
import '../../../test/common-test-setup';
import './gr-ssh-editor';
import {GrSshEditor} from './gr-ssh-editor';
import {SshKeyInfo, Timestamp} from '../../../types/common';
import {createServerInfo} from '../../../test/test-data-generators';
import {
  mockPromise,
  stubRestApi,
  waitEventLoop,
} from '../../../test/test-utils';
import {assert, fixture, html, waitUntil} from '@open-wc/testing';
import {MdFilledButton} from '@material/web/button/filled-button';
import {MdOutlinedButton} from '@material/web/button/outlined-button';

suite('gr-ssh-editor tests', () => {
  let element: GrSshEditor;
  let keys: SshKeyInfo[];

  setup(async () => {
    keys = [
      {
        seq: 1,
        ssh_public_key: 'ssh-rsa <key 1> comment-one@machine-one',
        encoded_key: '<key 1>',
        algorithm: 'ssh-rsa',
        comment: 'comment-one@machine-one',
        valid: true,
      },
      {
        seq: 2,
        ssh_public_key: 'ssh-rsa <key 2> comment-two@machine-two',
        encoded_key: '<key 2>',
        algorithm: 'ssh-rsa',
        comment: 'comment-two@machine-two',
        valid: true,
      },
    ];
    stubRestApi('getAccountSSHKeys').resolves(keys);
    const config = createServerInfo();
    stubRestApi('getConfig').resolves(config);
    element = await fixture<GrSshEditor>(html`<gr-ssh-editor></gr-ssh-editor>`);
    await waitUntil(
      () => element.getConfigModel().getState().serverConfig === config
    );
    await element.loadData();
    await waitEventLoop();
  });

  function removeButton(index: number) {
    return element.shadowRoot!.querySelectorAll<MdOutlinedButton>(
      '.removeButton'
    )[index];
  }

  function saveButton() {
    return element.shadowRoot!.querySelector<MdFilledButton>('#saveKeys')!;
  }

  function resetButton() {
    return element.shadowRoot!.querySelector<MdOutlinedButton>('#resetKeys')!;
  }

  test('renders', () => {
    // prettier-ignore
    assert.shadowDom.equal(
      element,
      /* HTML */ `
        <div class="table-container">
          <table aria-label="SSH keys" role="table">
            <thead role="rowgroup">
              <tr role="row">
                <th class="typeHeader" role="columnheader" scope="col">Type</th>
                <th role="columnheader" scope="col">Comment</th>
                <th class="keyHeader" role="columnheader" scope="col">Public key</th>
                <th class="statusHeader" role="columnheader" scope="col">Status</th>
                <th class="expirationHeader" role="columnheader" scope="col">Expiration date</th>
                <th class="actionsHeader" role="columnheader" scope="col">Actions</th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              <tr role="row">
                <td class="typeCell" role="cell">
                  <span class="keyType">RSA</span>
                </td>
                <td class="commentColumn" role="cell"><span class="mobileDetailLabel" aria-hidden="true">Comment</span><span class="commentValue">comment-one@machine-one</span></td>
                <td class="keyCell" role="cell">
                  <div class="keyActions">
                    <md-outlined-button
                      aria-haspopup="dialog"
                      aria-label="View public key: comment-one@machine-one"
                      class="viewButton"
                      value=""
                      has-icon=""
                    >
                      <gr-icon aria-hidden="true" icon="visibility" slot="icon"></gr-icon>
                      View key
                    </md-outlined-button>
                    <md-outlined-button
                      aria-label="Copy SSH public key to clipboard"
                      class="copyButton"
                      title="Copy SSH public key to clipboard"
                      value=""
                      has-icon=""
                    >
                      <gr-icon aria-hidden="true" icon="content_copy" slot="icon"></gr-icon>
                      Copy
                    </md-outlined-button>
                  </div>
                </td>
                <td class="statusCell" role="cell">
                  <span class="status positive">
                    <gr-icon aria-hidden="true" filled="" icon="check_circle"></gr-icon>
                    Valid
                  </span>
                </td>
                <td class="expirationCell" role="cell">
                  <span class="mobileDetailLabel" aria-hidden="true">Expiration date</span>
                  No expiration
                </td>
                <td class="actionsCell" role="cell">
                  <md-outlined-button
                    aria-label="Delete SSH key: comment-one@machine-one"
                    class="removeButton"
                    title="Delete SSH key"
                    value=""
                      has-icon=""
                    >
                    <gr-icon aria-hidden="true" icon="delete" slot="icon"></gr-icon>
                    Delete
                  </md-outlined-button>
                </td>
              </tr>
              <tr role="row">
                <td class="typeCell" role="cell">
                  <span class="keyType">RSA</span>
                </td>
                <td class="commentColumn" role="cell"><span class="mobileDetailLabel" aria-hidden="true">Comment</span><span class="commentValue">comment-two@machine-two</span></td>
                <td class="keyCell" role="cell">
                  <div class="keyActions">
                    <md-outlined-button
                      aria-haspopup="dialog"
                      aria-label="View public key: comment-two@machine-two"
                      class="viewButton"
                      value=""
                      has-icon=""
                    >
                      <gr-icon aria-hidden="true" icon="visibility" slot="icon"></gr-icon>
                      View key
                    </md-outlined-button>
                    <md-outlined-button
                      aria-label="Copy SSH public key to clipboard"
                      class="copyButton"
                      title="Copy SSH public key to clipboard"
                      value=""
                      has-icon=""
                    >
                      <gr-icon aria-hidden="true" icon="content_copy" slot="icon"></gr-icon>
                      Copy
                    </md-outlined-button>
                  </div>
                </td>
                <td class="statusCell" role="cell">
                  <span class="status positive">
                    <gr-icon aria-hidden="true" filled="" icon="check_circle"></gr-icon>
                    Valid
                  </span>
                </td>
                <td class="expirationCell" role="cell">
                  <span class="mobileDetailLabel" aria-hidden="true">Expiration date</span>
                  No expiration
                </td>
                <td class="actionsCell" role="cell">
                  <md-outlined-button
                    aria-label="Delete SSH key: comment-two@machine-two"
                    class="removeButton"
                    title="Delete SSH key"
                    value=""
                      has-icon=""
                    >
                    <gr-icon aria-hidden="true" icon="delete" slot="icon"></gr-icon>
                    Delete
                  </md-outlined-button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="actions">
          <md-filled-button disabled="" id="saveKeys" value=""
                      has-icon="">
            <gr-icon aria-hidden="true" icon="check" slot="icon"></gr-icon>
            Save Changes
          </md-filled-button>
          <md-outlined-button disabled="" id="resetKeys" value=""
                      has-icon="">
            <gr-icon aria-hidden="true" icon="refresh" slot="icon"></gr-icon>
            Reset
          </md-outlined-button>
        </div>
        <fieldset aria-labelledby="addKeyHeading" class="addKey">
          <h3 id="addKeyHeading">Add SSH key</h3>
          <div class="addFields">
            <label for="newKey">New SSH public key</label>
            <md-outlined-text-field
              aria-describedby="newKeyHelp"
              aria-label="New SSH public key"
              autocomplete="off"
              id="newKey"
              inputmode=""
              placeholder="Paste your SSH public key"
              rows="3"
              spellcheck="false"
              type="textarea"
            ></md-outlined-text-field>
            <p class="help" id="newKeyHelp">
              Paste the contents of your public key (.pub) file. Never paste your private key.
            </p>
            <label for="lifetime">Lifetime (optional)</label>
            <md-outlined-text-field
              aria-describedby="lifetimeHelp"
              aria-label="Lifetime (optional)"
              autocomplete=""
              id="lifetime"
              inputmode=""
              placeholder="e.g. 30d"
              type="text"
            ></md-outlined-text-field>
            <p class="help" id="lifetimeHelp">
              Max. allowed lifetime: unlimited. Leave empty to use the maximum allowed lifetime.
            </p>
            <md-filled-button disabled="" id="addButton" value=""
                      has-icon="">
              <gr-icon aria-hidden="true" icon="add" slot="icon"></gr-icon>
              Add SSH key
            </md-filled-button>
          </div>
        </fieldset>
        <dialog aria-labelledby="viewKeyHeading" id="viewKeyModal">
          <header class="dialogHeader">
            <h2 id="viewKeyHeading">SSH public key</h2>
          </header>
          <div class="dialogBody">
            <section class="dialogField" aria-labelledby="publicKeyLabel">
              <div class="dialogFieldHeader">
                <h3 id="publicKeyLabel" class="dialogLabel">Public key</h3>
                <md-outlined-button
                aria-label="Copy SSH public key to clipboard"
                class="copyButton"
                disabled=""
                title="Copy SSH public key to clipboard"
                value=""
                      has-icon=""
                    >
                <gr-icon aria-hidden="true" icon="content_copy" slot="icon"></gr-icon>
                Copy
              </md-outlined-button>
              </div>
              <div class="keyValue">
                <pre class="publicKey"></pre>
              </div>
            </section>
          </div>
          <footer class="dialogActions">
            <md-filled-button autofocus="" value="">Close</md-filled-button>
          </footer>
        </dialog>
      `
    );
  });

  test('renders invalid keys and keys without comments', async () => {
    element.keys = [{...keys[0], comment: '', valid: false}];
    await element.updateComplete;
    assert.equal(
      element.shadowRoot!.querySelector('.commentValue')!.textContent,
      'SSH key 1'
    );
    assert.equal(
      element.shadowRoot!.querySelector('.status.invalid')!.textContent.trim(),
      'Invalid'
    );
  });

  test('renders the empty state', async () => {
    element.keys = [];
    await element.updateComplete;
    assert.include(
      element.shadowRoot!.querySelector('.emptyState')!.textContent,
      'No SSH keys'
    );
    assert.isNull(element.shadowRoot!.querySelector('table'));
    assert.isTrue(saveButton().disabled);
    assert.isTrue(resetButton().disabled);
  });

  test('remove key', async () => {
    const lastKey = keys[1];
    const saveStub = stubRestApi('deleteAccountSSHKey').resolves(
      new Response(null, {status: 204})
    );
    const changed = sinon.spy();
    element.addEventListener('has-unsaved-changes-changed', changed);

    removeButton(1).click();
    await element.updateComplete;
    assert.deepEqual(element.keys, [keys[0]]);
    assert.deepEqual(element.keysToRemove, [lastKey]);
    assert.isTrue(element.hasUnsavedChanges);
    assert.isFalse(saveButton().disabled);
    assert.isFalse(resetButton().disabled);
    assert.isFalse(saveStub.called);
    assert.isTrue(changed.lastCall.args[0].detail.value);
    // Do not mutate the array returned by the REST API cache.
    assert.lengthOf(keys, 2);

    await element.save();
    await element.updateComplete;
    assert.isTrue(saveStub.calledOnceWithExactly(`${lastKey.seq}`));
    assert.isEmpty(element.keysToRemove);
    assert.isFalse(element.hasUnsavedChanges);
    assert.isTrue(saveButton().disabled);
    assert.isTrue(resetButton().disabled);
    assert.isFalse(changed.lastCall.args[0].detail.value);
  });

  test('reset restores staged deletions without calling the server', async () => {
    const saveStub = stubRestApi('deleteAccountSSHKey');
    removeButton(0).click();
    await element.updateComplete;
    resetButton().click();
    await element.updateComplete;
    assert.deepEqual(element.keys, keys);
    assert.isEmpty(element.keysToRemove);
    assert.isFalse(element.hasUnsavedChanges);
    assert.isTrue(saveButton().disabled);
    assert.isFalse(saveStub.called);
  });

  test('failed deletion retains unsaved changes', async () => {
    stubRestApi('deleteAccountSSHKey').resolves(
      new Response(null, {status: 403})
    );
    removeButton(0).click();
    await element.updateComplete;
    await element.save();
    await element.updateComplete;
    assert.deepEqual(element.keysToRemove, [keys[0]]);
    assert.isTrue(element.hasUnsavedChanges);
    assert.isFalse(saveButton().disabled);
    assert.isNotNull(element.shadowRoot!.querySelector('[role="alert"]'));
  });

  test('reset does not restore a key already deleted during a partial save', async () => {
    const saveStub = stubRestApi('deleteAccountSSHKey');
    saveStub.onFirstCall().resolves(new Response(null, {status: 204}));
    saveStub.onSecondCall().resolves(new Response(null, {status: 403}));
    removeButton(0).click();
    await element.updateComplete;
    removeButton(0).click();
    await element.updateComplete;
    await element.save();
    await element.updateComplete;
    assert.deepEqual(element.keysToRemove, [keys[1]]);
    resetButton().click();
    await element.updateComplete;
    assert.deepEqual(element.keys, [keys[1]]);
    assert.isFalse(element.hasUnsavedChanges);
  });

  test('show key', async () => {
    const buttons =
      element.shadowRoot!.querySelectorAll<MdOutlinedButton>('.viewButton');
    buttons[1].click();
    await waitEventLoop();
    assert.deepEqual(element.keyToView, keys[1]);
    assert.isTrue(element.viewKeyModal.open);
    const header = element.viewKeyModal.querySelector<HTMLElement>(
      'header.dialogHeader'
    )!;
    const close = element.viewKeyModal.querySelector<HTMLElement>(
      'footer md-filled-button'
    )!;
    assert.equal(header.querySelector('h2')?.textContent, 'SSH public key');
    assert.isTrue(close.hasAttribute('autofocus'));
    assert.equal(getComputedStyle(header).borderBottomStyle, 'solid');
    assert.equal(
      element.viewKeyModal.querySelector('.publicKey')!.textContent,
      keys[1].ssh_public_key
    );
    const writeText = sinon.stub(navigator.clipboard, 'writeText').resolves();
    element.viewKeyModal
      .querySelector<MdOutlinedButton>('.dialogFieldHeader .copyButton')!
      .click();
    assert.isTrue(writeText.calledOnceWithExactly(keys[1].ssh_public_key));
    // Material Web suppresses successive synthetic clicks in the same microtask.
    await waitEventLoop();
    element.viewKeyModal
      .querySelector<HTMLElement>('.dialogActions md-filled-button')!
      .click();
    assert.isFalse(element.viewKeyModal.open);
  });

  test('shows key types without displaying public key material in the table', async () => {
    element.keys = [
      {...keys[0], algorithm: 'ssh-ed25519'},
      {...keys[1], algorithm: 'ecdsa-sha2-nistp256'},
    ];
    await element.updateComplete;
    const types = element.shadowRoot!.querySelectorAll('.keyType');
    assert.equal(types[0].textContent, 'ED25519');
    assert.equal(types[1].textContent, 'ecdsa-sha2-nistp256');
    const table = element.shadowRoot!.querySelector('table')!;
    assert.notInclude(table.textContent, keys[0].encoded_key);
    assert.notInclude(table.textContent, keys[1].encoded_key);
  });

  test('mobile card opens the complete long public key', async () => {
    const key = {
      ...keys[0],
      ssh_public_key: `ssh-rsa ${'A'.repeat(3500)} long comment`,
      comment: 'long comment',
    };
    element.style.width = '320px';
    element.keys = [key];
    await element.updateComplete;
    element.shadowRoot!.querySelector<MdOutlinedButton>('.viewButton')!.click();
    await waitEventLoop();
    assert.isTrue(element.viewKeyModal.open);
    assert.equal(
      element.viewKeyModal.querySelector('.publicKey')!.textContent,
      key.ssh_public_key
    );
    const writeText = sinon.stub(navigator.clipboard, 'writeText').resolves();
    element.viewKeyModal
      .querySelector<MdOutlinedButton>('.dialogFieldHeader .copyButton')!
      .click();
    assert.isTrue(writeText.calledOnceWithExactly(key.ssh_public_key));
    await waitEventLoop();
    element.viewKeyModal.close();
    removeButton(0).click();
    await element.updateComplete;
    assert.isFalse(element.viewKeyModal.open);
    assert.deepEqual(element.keysToRemove, [key]);
  });

  test('row copy controls contain the full public key', async () => {
    const viewButtons = element.shadowRoot!.querySelectorAll<MdOutlinedButton>(
      'tbody md-outlined-button.viewButton'
    );
    assert.lengthOf(viewButtons, keys.length);
    for (const button of viewButtons) {
      assert.isTrue(
        button.nextElementSibling?.matches('md-outlined-button.copyButton')
      );
    }
    const writeText = sinon.stub(navigator.clipboard, 'writeText').resolves();
    const copies = element.shadowRoot!.querySelectorAll<MdOutlinedButton>(
      'tbody .keyCell .copyButton'
    );
    copies[0].click();
    await waitEventLoop();
    copies[1].click();
    assert.deepEqual(writeText.args, [
      [keys[0].ssh_public_key],
      [keys[1].ssh_public_key],
    ]);
    assert.isFalse(element.viewKeyModal.open);
  });

  test('add key', async () => {
    const newKeyObject: SshKeyInfo = {...keys[0], seq: 3, comment: 'third key'};
    const addStub = stubRestApi('addAccountSSHKey').resolves(newKeyObject);
    element.newKey = `  ${newKeyObject.ssh_public_key}  `;
    await element.updateComplete;
    assert.isFalse(element.addButton.disabled);
    assert.isFalse(element.newKeyEditor.disabled);
    await element.handleAddKey();
    await element.updateComplete;
    assert.isTrue(
      addStub.calledOnceWithExactly(newKeyObject.ssh_public_key, '')
    );
    assert.deepEqual(element.keys, [...keys, newKeyObject]);
    assert.equal(element.newKey, '');
    assert.equal(element.newKeyEditor.value, '');
    assert.isTrue(element.addButton.disabled);
    assert.isFalse(element.newKeyEditor.disabled);
    assert.isFalse(element.hasUnsavedChanges);
  });

  test('adds a key with the requested lifetime and clears both fields', async () => {
    const key: SshKeyInfo = {
      ...keys[0],
      seq: 3,
      expiration: '2099-01-01 00:00:00.000000000' as Timestamp,
    };
    const addStub = stubRestApi('addAccountSSHKey').resolves(key);
    element.newKey = key.ssh_public_key;
    element.newLifetime = ' 30d ';
    await element.updateComplete;
    await element.handleAddKey();
    await element.updateComplete;

    assert.isTrue(addStub.calledOnceWithExactly(key.ssh_public_key, '30d'));
    assert.equal(element.newKey, '');
    assert.equal(element.newLifetime, '');
    assert.equal(element.lifetimeEditor.value, '');
    assert.deepEqual(element.keys, [...keys, key]);
  });

  test('shows the maximum SSH key lifetime from server config', async () => {
    const config = createServerInfo();
    config.auth.max_ssh_key_lifetime = '43200';
    element.getConfigModel().updateServerConfig(config);
    await element.updateComplete;
    assert.include(
      element.shadowRoot!.querySelector('#lifetimeHelp')!.textContent,
      '30d'
    );
  });

  test('expired keys are hidden by default and can be shown or hidden again', async () => {
    const expired = {
      ...keys[0],
      expiration: '2000-01-01 00:00:00.000000000' as Timestamp,
    };
    const active = {
      ...keys[1],
      expiration: '2099-01-01 00:00:00.000000000' as Timestamp,
    };
    element.keys = [expired, active];
    await element.updateComplete;
    assert.lengthOf(element.shadowRoot!.querySelectorAll('tbody tr'), 1);
    const button =
      element.shadowRoot!.querySelector<MdOutlinedButton>('#showExpired')!;
    assert.equal(button.textContent?.trim(), 'Show expired keys');
    button.click();
    await element.updateComplete;
    assert.lengthOf(element.shadowRoot!.querySelectorAll('tbody tr'), 2);
    assert.equal(
      element.shadowRoot!.querySelector('.status.expired')!.textContent?.trim(),
      'Expired'
    );
    assert.lengthOf(
      element.shadowRoot!.querySelectorAll('.expirationCell gr-date-formatter'),
      2
    );
    assert.equal(button.textContent?.trim(), 'Hide expired keys');
    button.click();
    await element.updateComplete;
    assert.lengthOf(element.shadowRoot!.querySelectorAll('tbody tr'), 1);
    assert.deepEqual(element.keys, [expired, active]);
    assert.isFalse(element.hasUnsavedChanges);
  });

  test('stages the correct deletion when expired keys are hidden', async () => {
    const expired = {
      ...keys[0],
      expiration: '2000-01-01 00:00:00.000000000' as Timestamp,
    };
    element.keys = [expired, keys[1]];
    await element.updateComplete;

    removeButton(0).click();
    await element.updateComplete;
    assert.deepEqual(element.keysToRemove, [keys[1]]);
    assert.deepEqual(element.keys, [expired]);
    assert.isTrue(element.hasUnsavedChanges);
  });

  test('can reveal expired keys when there are no active keys', async () => {
    element.keys = [
      {
        ...keys[0],
        expiration: '2000-01-01 00:00:00.000000000' as Timestamp,
      },
    ];
    await element.updateComplete;
    assert.isNull(element.shadowRoot!.querySelector('table'));
    assert.equal(
      element.shadowRoot!.querySelector('.emptyState')!.textContent?.trim(),
      'No active SSH keys.'
    );
    element
      .shadowRoot!.querySelector<MdOutlinedButton>('#showExpired')!
      .click();
    await element.updateComplete;
    assert.lengthOf(element.shadowRoot!.querySelectorAll('tbody tr'), 1);
  });

  test('add invalid key', async () => {
    stubRestApi('addAccountSSHKey').rejects(new Error('error'));
    const alertStub = sinon.stub();
    element.addEventListener('show-alert', alertStub);
    element.newKey = 'not even close to valid';
    element.newLifetime = '30d';
    await element.updateComplete;
    await element.handleAddKey();
    await element.updateComplete;
    assert.equal(element.newKey, 'not even close to valid');
    assert.equal(element.newLifetime, '30d');
    assert.deepEqual(element.keys, keys);
    assert.isFalse(element.addButton.disabled);
    assert.isFalse(element.newKeyEditor.disabled);
    assert.equal(
      element.shadowRoot!.querySelector('[role="alert"]')!.textContent,
      'Failed to add SSH key: error'
    );
    assert.isTrue(alertStub.calledOnce);
    assert.equal(
      alertStub.lastCall.args[0].detail.message,
      'Failed to add SSH key: error'
    );
  });

  test('uses an algorithm-independent placeholder', () => {
    assert.equal(element.newKeyEditor.placeholder, 'Paste your SSH public key');
  });

  test('rejects whitespace-only input', async () => {
    const addStub = stubRestApi('addAccountSSHKey');
    element.newKey = '  \n  ';
    await element.updateComplete;
    assert.isTrue(element.addButton.disabled);
    await element.handleAddKey();
    assert.isFalse(addStub.called);
  });

  test('disables mutations while adding a key', async () => {
    const pending = mockPromise<SshKeyInfo>();
    const newKeyObject: SshKeyInfo = {...keys[0], seq: 3};
    const addStub = stubRestApi('addAccountSSHKey').returns(pending);
    element.newKey = newKeyObject.ssh_public_key;
    await element.updateComplete;
    const adding = element.handleAddKey();
    await element.updateComplete;
    assert.isTrue(element.newKeyEditor.disabled);
    assert.isTrue(element.lifetimeEditor.disabled);
    assert.isTrue(element.addButton.disabled);
    assert.isTrue(removeButton(0).disabled);
    assert.isTrue(saveButton().disabled);
    assert.isTrue(resetButton().disabled);
    await element.handleAddKey();
    assert.isTrue(addStub.calledOnce);
    pending.resolve(newKeyObject);
    await adding;
    await element.updateComplete;
    assert.isFalse(element.newKeyEditor.disabled);
    assert.isFalse(element.lifetimeEditor.disabled);
    assert.isFalse(removeButton(0).disabled);
  });

  test('reset preserves keys that were already added', async () => {
    const newKeyObject: SshKeyInfo = {...keys[0], seq: 3};
    stubRestApi('addAccountSSHKey').resolves(newKeyObject);
    removeButton(0).click();
    await element.updateComplete;
    element.newKey = newKeyObject.ssh_public_key;
    await element.handleAddKey();
    await element.updateComplete;
    resetButton().click();
    await element.updateComplete;
    assert.deepEqual(element.keys, [...keys, newKeyObject]);
    assert.isFalse(element.hasUnsavedChanges);
  });

  test('switches from a compact table to cards without duplicating controls', async () => {
    element.style.width = '900px';
    await element.updateComplete;
    const row = element.shadowRoot!.querySelector('tbody tr')!;
    assert.equal(getComputedStyle(row).display, 'table-row');
    assert.notEqual(
      getComputedStyle(row.querySelector('.viewButton')!).display,
      'none'
    );
    element.style.width = '280px';
    element.keys = [{...keys[0], comment: 'long-comment-'.repeat(30)}, keys[1]];
    await element.updateComplete;
    await waitEventLoop();
    const mobileRow = element.shadowRoot!.querySelector('tbody tr')!;
    assert.equal(getComputedStyle(mobileRow).display, 'grid');
    assert.notEqual(
      getComputedStyle(mobileRow.querySelector('.viewButton')!).display,
      'none'
    );
    for (const selector of ['.viewButton', '.copyButton', '.removeButton']) {
      const button = mobileRow.querySelector<MdOutlinedButton>(selector)!;
      assert.notEqual(getComputedStyle(button).display, 'none');
      const rect = button.getBoundingClientRect();
      const card = mobileRow.getBoundingClientRect();
      assert.isAtLeast(rect.left, card.left - 1);
      assert.isAtMost(rect.right, card.right + 1);
    }
    assert.equal(
      mobileRow.querySelector('.viewButton')!.textContent?.trim(),
      'View key'
    );
    assert.equal(
      mobileRow.querySelector('.copyButton')!.textContent?.trim(),
      'Copy'
    );
    assert.equal(
      mobileRow.querySelector('.removeButton')!.textContent?.trim(),
      'Delete'
    );
    assert.isNull(mobileRow.querySelector('.cardOpen'));
    assert.lengthOf(element.shadowRoot!.querySelectorAll('.removeButton'), 2);
  });
});
