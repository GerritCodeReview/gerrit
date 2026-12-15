/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import * as sinon from 'sinon';
import '../../../test/common-test-setup';
import './gr-gpg-editor';
import {GrGpgEditor} from './gr-gpg-editor';
import {
  GpgKeyFingerprint,
  GpgKeyId,
  GpgKeyInfo,
  GpgKeyInfoStatus,
  OpenPgpUserIds,
} from '../../../api/rest-api';
import {
  mockPromise,
  stubRestApi,
  waitEventLoop,
} from '../../../test/test-utils';
import {assert, fixture, html} from '@open-wc/testing';
import {MdFilledButton} from '@material/web/button/filled-button';
import {MdOutlinedButton} from '@material/web/button/outlined-button';

suite('gr-gpg-editor tests', () => {
  let element: GrGpgEditor;
  let keys: (GpgKeyInfo & {id: GpgKeyId})[];
  let keyMap: Record<string, GpgKeyInfo>;

  setup(async () => {
    keyMap = {
      AFC8A49B: {
        fingerprint:
          '0192 723D 42D1 0C5B 32A6 E1E0 9350 9E4B AFC8 A49B' as GpgKeyFingerprint,
        user_ids: ['John Doe john.doe@example.com' as OpenPgpUserIds],
        key: '-----BEGIN PGP PUBLIC KEY BLOCK-----\n<key 1>\n-----END PGP PUBLIC KEY BLOCK-----',
        status: GpgKeyInfoStatus.TRUSTED,
        problems: [],
      },
      AED9B59C: {
        fingerprint:
          '0196 723D 42D1 0C5B 32A6 E1E0 9350 9E4B AED9 B59C' as GpgKeyFingerprint,
        user_ids: ['Gerrit gerrit@example.com' as OpenPgpUserIds],
        key: '-----BEGIN PGP PUBLIC KEY BLOCK-----\n<key 2>\n-----END PGP PUBLIC KEY BLOCK-----',
        status: GpgKeyInfoStatus.TRUSTED,
        problems: [],
      },
    };
    keys = Object.entries(keyMap).map(([id, key]) => {
      return {...key, id: id as GpgKeyId};
    });
    stubRestApi('getAccountGPGKeys').resolves(keyMap);
    element = await fixture<GrGpgEditor>(html`<gr-gpg-editor></gr-gpg-editor>`);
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
          <table aria-label="GPG keys" role="table">
            <thead role="rowgroup">
              <tr role="row">
                <th class="typeHeader" role="columnheader" scope="col">Key ID</th>
                <th role="columnheader" scope="col">User IDs</th>
                <th class="keyHeader" role="columnheader" scope="col">Public key</th>
                <th class="statusHeader" role="columnheader" scope="col">Status</th>
                <th class="actionsHeader" role="columnheader" scope="col">Actions</th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              <tr role="row">
                <td class="typeCell" role="cell">
                  <span class="keyType">AFC8A49B</span>
                </td>
                <td class="commentColumn" role="cell">
                  <span class="mobileDetailLabel" aria-hidden="true">User IDs</span>
                  <div class="userIds">
                    <div>John Doe john.doe@example.com</div>
                  </div>
                </td>
                <td class="keyCell" role="cell">
                  <div class="keyActions">
                    <md-outlined-button
                      aria-haspopup="dialog"
                      aria-label="View public key: AFC8A49B"
                      class="viewButton"
                      value=""
                      has-icon=""
                    >
                      <gr-icon aria-hidden="true" icon="visibility" slot="icon"></gr-icon>
                      View key
                    </md-outlined-button>
                    <md-outlined-button
                      aria-label="Copy GPG public key to clipboard"
                      class="copyButton"
                      title="Copy GPG public key to clipboard"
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
                    TRUSTED
                  </span>
                </td>
                <td class="actionsCell" role="cell">
                  <md-outlined-button
                    aria-label="Delete GPG key: AFC8A49B"
                    class="removeButton"
                    title="Delete GPG key"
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
                  <span class="keyType">AED9B59C</span>
                </td>
                <td class="commentColumn" role="cell">
                  <span class="mobileDetailLabel" aria-hidden="true">User IDs</span>
                  <div class="userIds">
                    <div>Gerrit gerrit@example.com</div>
                  </div>
                </td>
                <td class="keyCell" role="cell">
                  <div class="keyActions">
                    <md-outlined-button
                      aria-haspopup="dialog"
                      aria-label="View public key: AED9B59C"
                      class="viewButton"
                      value=""
                      has-icon=""
                    >
                      <gr-icon aria-hidden="true" icon="visibility" slot="icon"></gr-icon>
                      View key
                    </md-outlined-button>
                    <md-outlined-button
                      aria-label="Copy GPG public key to clipboard"
                      class="copyButton"
                      title="Copy GPG public key to clipboard"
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
                    TRUSTED
                  </span>
                </td>
                <td class="actionsCell" role="cell">
                  <md-outlined-button
                    aria-label="Delete GPG key: AED9B59C"
                    class="removeButton"
                    title="Delete GPG key"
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
          <h3 id="addKeyHeading">Add GPG key</h3>
          <div class="addFields">
            <label for="newKey">New GPG public key</label>
            <md-outlined-text-field
              aria-describedby="newKeyHelp"
              aria-label="New GPG public key"
              autocomplete="off"
              id="newKey"
              inputmode=""
              placeholder="Paste your GPG public key"
              rows="3"
              spellcheck="false"
              type="textarea"
            ></md-outlined-text-field>
            <p class="help" id="newKeyHelp">
              Paste an ASCII-armored public key (exported with gpg --armor --export). Never paste your private key.
            </p>
            <md-filled-button disabled="" id="addButton" value=""
                      has-icon="">
              <gr-icon aria-hidden="true" icon="add" slot="icon"></gr-icon>
              Add GPG key
            </md-filled-button>
          </div>
        </fieldset>
        <dialog aria-labelledby="viewKeyHeading" id="viewKeyModal">
          <header class="dialogHeader">
            <h2 id="viewKeyHeading">GPG public key</h2>
          </header>
          <div class="dialogBody">
            <section aria-labelledby="fingerprintLabel" class="dialogField">
              <div class="dialogFieldHeader">
              <h3 class="dialogLabel" id="fingerprintLabel">Fingerprint</h3>
              <md-outlined-button
                  aria-label="Copy GPG fingerprint to clipboard"
                  class="copyButton"
                  disabled=""
                  title="Copy GPG fingerprint to clipboard"
                  value=""
                      has-icon=""
                    >
                  <gr-icon aria-hidden="true" icon="content_copy" slot="icon"></gr-icon>
                  Copy
                </md-outlined-button>
              </div>
              <div class="keyValue">
                <pre class="fingerprint"></pre>
              </div>
            </section>
            <section aria-labelledby="publicKeyLabel" class="dialogField">
              <div class="dialogFieldHeader">
              <h3 class="dialogLabel" id="publicKeyLabel">Public key</h3>
              <md-outlined-button
                  aria-label="Copy GPG public key to clipboard"
                  class="copyButton"
                  disabled=""
                  title="Copy GPG public key to clipboard"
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

  test('renders all trust states, multiple user IDs and problems', async () => {
    element.keys = [
      {...keys[0], status: GpgKeyInfoStatus.TRUSTED},
      {
        ...keys[1],
        status: GpgKeyInfoStatus.OK,
        user_ids: ['One' as OpenPgpUserIds, 'Two' as OpenPgpUserIds],
      },
      {
        ...keys[0],
        id: 'DEADBEEF' as GpgKeyId,
        status: GpgKeyInfoStatus.BAD,
        problems: ['Key is expired'],
      },
      {id: 'ABCDEF01' as GpgKeyId},
    ];
    await element.updateComplete;
    const rows = element.shadowRoot!.querySelectorAll('tbody tr');
    assert.equal(
      rows[0].querySelector('.status.positive')!.textContent.trim(),
      'TRUSTED'
    );
    assert.equal(rows[1].querySelector('.status')!.textContent.trim(), 'OK');
    assert.isNull(rows[1].querySelector('.status.positive'));
    assert.lengthOf(rows[1].querySelectorAll('.userIds div'), 2);
    assert.equal(
      rows[2].querySelector('.status.invalid')!.textContent.trim(),
      'BAD'
    );
    assert.include(
      rows[2].querySelector('.keyProblems')!.textContent,
      'Key is expired'
    );
    assert.equal(
      rows[3].querySelector('.status')!.textContent.trim(),
      'Unknown'
    );
    assert.isTrue(
      rows[3].querySelector<MdOutlinedButton>('.copyButton')!.disabled
    );
  });

  test('renders the empty state', async () => {
    element.keys = [];
    await element.updateComplete;
    assert.include(
      element.shadowRoot!.querySelector('.emptyState')!.textContent,
      'No GPG keys'
    );
    assert.isNull(element.shadowRoot!.querySelector('table'));
    assert.isTrue(saveButton().disabled);
    assert.isTrue(resetButton().disabled);
  });

  test('remove key', async () => {
    const lastKey = keys[1];
    const saveStub = stubRestApi('deleteAccountGPGKey').resolves(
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
    assert.isUndefined(keyMap.AFC8A49B.id);

    await element.save();
    await element.updateComplete;
    assert.isTrue(saveStub.calledOnceWithExactly(lastKey.id));
    assert.isEmpty(element.keysToRemove);
    assert.isFalse(element.hasUnsavedChanges);
    assert.isTrue(saveButton().disabled);
    assert.isTrue(resetButton().disabled);
    assert.isFalse(changed.lastCall.args[0].detail.value);
  });

  test('reset restores staged deletions without calling the server', async () => {
    const saveStub = stubRestApi('deleteAccountGPGKey');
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
    stubRestApi('deleteAccountGPGKey').resolves(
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
    const saveStub = stubRestApi('deleteAccountGPGKey');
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
    assert.equal(header.querySelector('h2')?.textContent, 'GPG public key');
    assert.isTrue(close.hasAttribute('autofocus'));
    assert.equal(getComputedStyle(header).borderBottomStyle, 'solid');
    assert.equal(
      element.viewKeyModal.querySelector('.publicKey')!.textContent,
      keys[1].key!
    );
    const writeText = sinon.stub(navigator.clipboard, 'writeText').resolves();
    element.viewKeyModal
      .querySelector<MdOutlinedButton>(
        '[aria-labelledby=publicKeyLabel] .copyButton'
      )!
      .click();
    assert.isTrue(writeText.calledOnceWithExactly(keys[1].key!));
    assert.equal(
      element.viewKeyModal.querySelector('.fingerprint')!.textContent,
      keys[1].fingerprint!
    );
    // Material Web suppresses successive synthetic clicks in the same microtask.
    await waitEventLoop();
    element.viewKeyModal
      .querySelector<MdOutlinedButton>(
        '[aria-labelledby=fingerprintLabel] .copyButton'
      )!
      .click();
    assert.isTrue(writeText.secondCall.calledWithExactly(keys[1].fingerprint!));
    await waitEventLoop();
    element.viewKeyModal
      .querySelector<HTMLElement>('.dialogActions md-filled-button')!
      .click();
    assert.isFalse(element.viewKeyModal.open);
  });

  test('keeps fingerprints and public key material out of the table', () => {
    const table = element.shadowRoot!.querySelector('table')!;
    assert.deepEqual(
      [...table.querySelectorAll('th')].map(th => th.textContent?.trim()),
      ['Key ID', 'User IDs', 'Public key', 'Status', 'Actions']
    );
    for (const key of keys) {
      assert.notInclude(table.textContent, key.fingerprint!);
      assert.notInclude(table.textContent, key.key!);
    }
  });

  test('mobile card opens the complete long public key', async () => {
    const key = {
      ...keys[0],
      key: `-----BEGIN PGP PUBLIC KEY BLOCK-----\n${'A'.repeat(
        3500
      )}\n-----END PGP PUBLIC KEY BLOCK-----`,
      user_ids: ['Long user ID' as OpenPgpUserIds],
    };
    element.style.width = '320px';
    element.keys = [key];
    await element.updateComplete;
    element.shadowRoot!.querySelector<MdOutlinedButton>('.viewButton')!.click();
    await waitEventLoop();
    assert.isTrue(element.viewKeyModal.open);
    assert.equal(
      element.viewKeyModal.querySelector('.publicKey')!.textContent,
      key.key
    );
    const writeText = sinon.stub(navigator.clipboard, 'writeText').resolves();
    element.viewKeyModal
      .querySelector<MdOutlinedButton>(
        '[aria-labelledby=publicKeyLabel] .copyButton'
      )!
      .click();
    assert.isTrue(writeText.calledOnceWithExactly(key.key));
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
    assert.deepEqual(writeText.args, [[keys[0].key], [keys[1].key]]);
    assert.isFalse(element.viewKeyModal.open);
  });

  test('add key', async () => {
    const newKeyObject = {...keys[0], id: 'DEADBEEF' as GpgKeyId};
    const addStub = stubRestApi('addAccountGPGKey').resolves({
      [newKeyObject.id]: newKeyObject,
    });
    element.newKey = `  ${newKeyObject.key}  `;
    await element.updateComplete;
    assert.isFalse(element.addButton.disabled);
    assert.isFalse(element.newKeyEditor.disabled);
    await element.handleAddKey();
    await element.updateComplete;
    assert.isTrue(addStub.calledOnceWithExactly({add: [newKeyObject.key!]}));
    assert.deepEqual(element.keys, [...keys, newKeyObject]);
    assert.equal(element.newKey, '');
    assert.equal(element.newKeyEditor.value, '');
    assert.isTrue(element.addButton.disabled);
    assert.isFalse(element.newKeyEditor.disabled);
    assert.isFalse(element.hasUnsavedChanges);
  });

  test('add invalid key', async () => {
    stubRestApi('addAccountGPGKey').rejects(new Error('Invalid GPG key'));
    const alertStub = sinon.stub();
    element.addEventListener('show-alert', alertStub);
    element.newKey = 'not even close to valid';
    await element.updateComplete;
    await element.handleAddKey();
    await element.updateComplete;
    assert.equal(element.newKey, 'not even close to valid');
    assert.deepEqual(element.keys, keys);
    assert.isFalse(element.addButton.disabled);
    assert.isFalse(element.newKeyEditor.disabled);
    assert.equal(
      element.shadowRoot!.querySelector('[role="alert"]')!.textContent,
      'Invalid GPG key'
    );
    assert.isTrue(alertStub.calledOnce);
    assert.equal(alertStub.lastCall.args[0].detail.message, 'Invalid GPG key');
  });

  test('uses a generic placeholder', () => {
    assert.equal(element.newKeyEditor.placeholder, 'Paste your GPG public key');
  });

  test('uses a three-row add field for public keys', () => {
    assert.equal(element.newKeyEditor.getAttribute('rows'), '3');
  });

  test('rejects whitespace-only input', async () => {
    const addStub = stubRestApi('addAccountGPGKey');
    element.newKey = '  \n  ';
    await element.updateComplete;
    assert.isTrue(element.addButton.disabled);
    await element.handleAddKey();
    assert.isFalse(addStub.called);
  });

  test('disables mutations while adding a key', async () => {
    const pending = mockPromise<Record<string, GpgKeyInfo>>();
    const newKeyObject = {...keys[0], id: 'DEADBEEF' as GpgKeyId};
    const addStub = stubRestApi('addAccountGPGKey').returns(pending);
    element.newKey = newKeyObject.key!;
    await element.updateComplete;
    const adding = element.handleAddKey();
    await element.updateComplete;
    assert.isTrue(element.newKeyEditor.disabled);
    assert.isTrue(element.addButton.disabled);
    assert.isTrue(removeButton(0).disabled);
    assert.isTrue(saveButton().disabled);
    assert.isTrue(resetButton().disabled);
    await element.handleAddKey();
    assert.isTrue(addStub.calledOnce);
    pending.resolve({[newKeyObject.id]: newKeyObject});
    await adding;
    await element.updateComplete;
    assert.isFalse(element.newKeyEditor.disabled);
    assert.isFalse(removeButton(0).disabled);
  });

  test('reset preserves keys that were already added', async () => {
    const newKeyObject = {...keys[0], id: 'DEADBEEF' as GpgKeyId};
    stubRestApi('addAccountGPGKey').resolves({[newKeyObject.id]: newKeyObject});
    removeButton(0).click();
    await element.updateComplete;
    element.newKey = newKeyObject.key!;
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
    element.keys = [
      {...keys[0], user_ids: ['long-user-id-'.repeat(30) as OpenPgpUserIds]},
      keys[1],
    ];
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
