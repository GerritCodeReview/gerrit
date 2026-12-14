/**
 * @license
 * Copyright 2016 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import * as sinon from 'sinon';
import '../../../test/common-test-setup';
import './gr-email-editor';
import {GrEmailEditor} from './gr-email-editor';
import {
  queryAndAssert,
  spyRestApi,
  stubRestApi,
  waitEventLoop,
  waitUntil,
} from '../../../test/test-utils';
import {assert, fixture, html} from '@open-wc/testing';
import {EmailAddress} from '../../../api/rest-api';
import {MdRadio} from '@material/web/radio/radio';
import {MdOutlinedSelect} from '@material/web/select/outlined-select';
import {MdSelectOption} from '@material/web/select/select-option';
import {MdOutlinedButton} from '@material/web/button/outlined-button';

suite('gr-email-editor tests', () => {
  let element: GrEmailEditor;
  let accountEmailStub: sinon.SinonStub;
  let changed: sinon.SinonSpy;
  const first = 'email@one.com' as EmailAddress;
  const second = 'email@two.com' as EmailAddress;
  const third = 'email@three.com' as EmailAddress;

  setup(async () => {
    accountEmailStub = stubRestApi('getAccountEmails').returns(
      Promise.resolve([
        {email: first},
        {email: second, preferred: true, avatar: true},
        {email: third},
      ])
    );
    element = await fixture<GrEmailEditor>(
      html`<gr-email-editor></gr-email-editor>`
    );
    element.style.width = '800px';
    await element.updateComplete;
    changed = sinon.spy();
    element.addEventListener('has-unsaved-changes-changed', changed);
  });

  function radio(name: 'preferred' | 'avatar', email: EmailAddress) {
    const controls = element.shadowRoot!.querySelectorAll<MdRadio>(
      `md-radio[name="${name}"]`
    );
    const control = Array.from(controls).find(
      control => control.value === email
    );
    assert.isDefined(control);
    return control;
  }

  function remove(email: EmailAddress) {
    const row = radio('preferred', email).closest('tr');
    assert.isNotNull(row);
    const control = row.querySelector<MdOutlinedButton>(
      'md-outlined-button.remove-button'
    );
    assert.isNotNull(control);
    return control;
  }

  function removeMobile(email: EmailAddress) {
    const rows = element.shadowRoot!.querySelectorAll(
      '.mobileEmails .registered-email'
    );
    const row = Array.from(rows).find(
      row => row.querySelector('.emailColumn')?.textContent === email
    );
    assert.isDefined(row, `No registered email row for ${email}`);
    return queryAndAssert<MdOutlinedButton>(
      row,
      'md-outlined-button.remove-button'
    );
  }

  function stubAddAccountEmail(statusCode: number) {
    return stubRestApi('addAccountEmail').callsFake(() =>
      Promise.resolve({status: statusCode} as Response)
    );
  }

  test('renders empty state', async () => {
    element.emails = [];
    await element.updateComplete;
    // prettier-ignore
    assert.shadowDom.equal(
      element,
      /* HTML */ `
        <div class="emptyState" role="status">No email addresses.</div>
        <div class="email-actions">
          <md-filled-button disabled="" id="saveEmails" value="" has-icon="">
            <gr-icon aria-hidden="true" icon="check" slot="icon"></gr-icon>
            Save Changes
          </md-filled-button>
          <md-outlined-button disabled="" id="resetEmails" value="" has-icon="">
            <gr-icon aria-hidden="true" icon="refresh" slot="icon"></gr-icon>
            Reset
          </md-outlined-button>
        </div>
        <fieldset aria-labelledby="newEmailHeading" id="newEmail">
          <h3 class="email-add-title" id="newEmailHeading">Add email address</h3>
          <div class="email-add-fields">
            <div class="email-add-field">
              <label class="email-add-label" for="newEmailInput">
                New email address
              </label>
              <md-outlined-text-field
                aria-describedby="newEmailHelp"
                aria-label="New email address"
                autocomplete="email"
                id="newEmailInput"
                inputmode=""
                placeholder="email@example.com"
                type="email"
              ></md-outlined-text-field>
            </div>
            <md-filled-button disabled="" id="sendVerification" value="" has-icon="">
              <gr-icon aria-hidden="true" icon="mail" slot="icon"></gr-icon>
              Send Verification
            </md-filled-button>
          </div>
          <p class="email-add-help" id="newEmailHelp">
            Verify your new email address before using it with your account.
          </p>
          <div hidden="" id="verificationSentMessage" role="status">
            <gr-icon aria-hidden="true" icon="check_circle"></gr-icon>
            <p>A verification email was sent to <em></em>. Please check your inbox.</p>
          </div>
        </fieldset>
      `
    );
  });

  test('renders', async () => {
    // prettier-ignore
    assert.dom.equal(
      queryAndAssert(element, '.table-container'),
      /* HTML */ `
        <div class="table-container">
          <table aria-label="Email addresses" id="emailTable" role="table">
            <thead role="rowgroup">
              <tr role="row">
                <th class="emailColumn" role="columnheader" scope="col">Email</th>
                <th class="preferredHeader" role="columnheader" scope="col">
                  Preferred
                </th>
                <th class="avatarHeader" role="columnheader" scope="col">Avatar</th>
                <th class="actionsHeader" role="columnheader" scope="col">Actions</th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              <tr role="row">
                <td class="emailColumn" role="cell">email@one.com</td>
                <td class="preferredControl" role="cell">
                  <label class="radioOption">
                    <md-radio
                      aria-label="Preferred email: email@one.com"
                      class="preferredRadio"
                      name="preferred"
                      tabindex="-1"
                    ></md-radio>
                  </label>
                </td>
                <td class="avatarControl" role="cell">
                  <label class="radioOption">
                    <md-radio
                      aria-label="Avatar email: email@one.com"
                      class="avatarRadio"
                      name="avatar"
                      tabindex="-1"
                    ></md-radio>
                  </label>
                </td>
                <td class="actionsCell" role="cell">
                  <md-outlined-button
                    aria-label="Delete email@one.com"
                    class="remove-button"
                    title="Delete email address"
                    value="" has-icon=""
                    >
                    <gr-icon aria-hidden="true" icon="delete" slot="icon"></gr-icon>
                    Delete
                  </md-outlined-button>
                </td>
              </tr>
              <tr role="row">
                <td class="emailColumn" role="cell">email@two.com</td>
                <td class="preferredControl" role="cell">
                  <label class="radioOption">
                    <md-radio
                      aria-label="Preferred email: email@two.com"
                      class="preferredRadio"
                      name="preferred"
                      tabindex="0"
                    ></md-radio>
                  </label>
                </td>
                <td class="avatarControl" role="cell">
                  <label class="radioOption">
                    <md-radio
                      aria-label="Avatar email: email@two.com"
                      class="avatarRadio"
                      name="avatar"
                      tabindex="0"
                    ></md-radio>
                  </label>
                </td>
                <td class="actionsCell" role="cell">
                  <md-outlined-button
                    aria-label="Delete email@two.com"
                    class="remove-button"
                    title="Cannot delete the preferred email address"
                    value=""
                    disabled="" has-icon=""
                    >
                    <gr-icon aria-hidden="true" icon="delete" slot="icon"></gr-icon>
                    Delete
                  </md-outlined-button>
                </td>
              </tr>
              <tr role="row">
                <td class="emailColumn" role="cell">email@three.com</td>
                <td class="preferredControl" role="cell">
                  <label class="radioOption">
                    <md-radio
                      aria-label="Preferred email: email@three.com"
                      class="preferredRadio"
                      name="preferred"
                      tabindex="-1"
                    ></md-radio>
                  </label>
                </td>
                <td class="avatarControl" role="cell">
                  <label class="radioOption">
                    <md-radio
                      aria-label="Avatar email: email@three.com"
                      class="avatarRadio"
                      name="avatar"
                      tabindex="-1"
                    ></md-radio>
                  </label>
                </td>
                <td class="actionsCell" role="cell">
                  <md-outlined-button
                    aria-label="Delete email@three.com"
                    class="remove-button"
                    title="Delete email address"
                    value="" has-icon=""
                    >
                    <gr-icon aria-hidden="true" icon="delete" slot="icon"></gr-icon>
                    Delete
                  </md-outlined-button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      `
    );
    assert.isTrue(radio('preferred', second).checked);
    assert.isTrue(radio('avatar', second).checked);
    assert.isTrue(remove(second).disabled);
    assert.isFalse(remove(first).disabled);
    assert.isFalse(changed.called);
  });

  function emailSelect(kind: 'preferred' | 'avatar') {
    return queryAndAssert<MdOutlinedSelect>(element, `#${kind}EmailSelect`);
  }

  async function chooseEmail(
    kind: 'preferred' | 'avatar',
    email: EmailAddress
  ) {
    const select = emailSelect(kind);
    await select.updateComplete;
    select.value = email;
    select.dispatchEvent(new Event('change', {bubbles: true}));
    await element.updateComplete;
    await Promise.all([
      emailSelect('preferred').updateComplete,
      emailSelect('avatar').updateComplete,
    ]);
  }

  test('mobile selections are independent and share the desktop state', async () => {
    element.style.width = '360px';
    await element.updateComplete;
    const mobile = queryAndAssert<HTMLElement>(element, '.mobileEmails');
    await waitUntil(() => getComputedStyle(mobile).display === 'grid');
    assert.equal(
      getComputedStyle(queryAndAssert(element, '.table-container')).display,
      'none'
    );
    await waitUntil(() => emailSelect('preferred').value === second);
    await waitUntil(() => emailSelect('avatar').value === second);
    await chooseEmail('preferred', first);
    await chooseEmail('avatar', third);
    assert.equal(element.newPreferred, first);
    assert.equal(element.newAvatar, third);
    assert.equal(emailSelect('preferred').value, first);
    assert.equal(emailSelect('avatar').value, third);
    assert.isTrue(radio('preferred', first).checked);
    assert.isTrue(radio('avatar', third).checked);
    assert.isTrue(changed.lastCall.args[0].detail.value);
    assert.isTrue(removeMobile(first).disabled);

    element.style.width = '800px';
    await waitUntil(() => getComputedStyle(mobile).display === 'none');
    assert.isTrue(radio('preferred', first).checked);
    assert.isTrue(radio('avatar', third).checked);
    element.reset();
    await element.updateComplete;
    await waitUntil(() => emailSelect('preferred').value === second);
    await waitUntil(() => emailSelect('avatar').value === second);
    assert.isFalse(changed.lastCall.args[0].detail.value);
  });

  test('mobile address removal updates both selectors and reset restores them', async () => {
    element.style.width = '360px';
    await element.updateComplete;
    const mobile = queryAndAssert<HTMLElement>(element, '.mobileEmails');
    await waitUntil(() => getComputedStyle(mobile).display === 'grid');
    removeMobile(third).click();
    await element.updateComplete;
    assert.deepEqual(
      element.emailsToRemove.map(email => email.email),
      [third]
    );
    for (const kind of ['preferred', 'avatar'] as const) {
      const options =
        emailSelect(kind).querySelectorAll<MdSelectOption>('md-select-option');
      assert.notInclude(
        Array.from(options, option => option.value),
        third
      );
    }
    element.reset();
    await element.updateComplete;
    assert.lengthOf(mobile.querySelectorAll('.registered-email'), 3);
    assert.lengthOf(element.emailsToRemove, 0);
    for (const kind of ['preferred', 'avatar'] as const) {
      const options =
        emailSelect(kind).querySelectorAll<MdSelectOption>('md-select-option');
      assert.include(
        Array.from(options, option => option.value),
        third
      );
    }
  });

  test('reset restores an avatar address removed on mobile', async () => {
    element.style.width = '360px';
    await waitUntil(() => emailSelect('avatar').value === second);
    await chooseEmail('preferred', first);
    removeMobile(second).click();
    await element.updateComplete;
    await waitUntil(() => emailSelect('avatar').value === '');
    assert.equal(emailSelect('preferred').value, first);
    element.reset();
    await element.updateComplete;
    await waitUntil(() => emailSelect('avatar').value === second);
    await waitUntil(() => emailSelect('preferred').value === second);
  });

  test('save different preferred and avatar addresses selected on mobile', async () => {
    const setPreferredSpy = spyRestApi('setPreferredAccountEmail');
    const setAvatarSpy = spyRestApi('setAvatarAccountEmail');
    const deleteEmailSpy = spyRestApi('deleteAccountEmail');
    element.style.width = '360px';
    await waitUntil(() => emailSelect('preferred').value === second);
    await chooseEmail('preferred', first);
    await chooseEmail('avatar', third);
    accountEmailStub.restore();
    accountEmailStub = stubRestApi('getAccountEmails').returns(
      Promise.resolve(element.emails)
    );
    await element.save();
    await element.updateComplete;
    assert.isTrue(setPreferredSpy.calledOnceWith(first));
    assert.isTrue(setAvatarSpy.calledOnceWith(third));
    assert.isFalse(deleteEmailSpy.called);
    assert.isFalse(changed.lastCall.args[0].detail.value);
    await waitUntil(() => emailSelect('preferred').value === first);
    await waitUntil(() => emailSelect('avatar').value === third);
  });

  test('email actions fit inside the desktop table and narrow mobile layouts', async () => {
    const table = queryAndAssert<HTMLElement>(element, '.table-container');
    const mobile = queryAndAssert<HTMLElement>(element, '.mobileEmails');
    const bounds = () => element.getBoundingClientRect();
    const assertFits = (control: HTMLElement, parent: DOMRect) => {
      const rect = control.getBoundingClientRect();
      assert.isAbove(rect.width, 0);
      assert.isAtLeast(rect.left, parent.left - 1);
      assert.isAtMost(rect.right, parent.right + 1);
    };
    for (const width of [800, 660]) {
      element.style.width = `${width}px`;
      await waitUntil(() => getComputedStyle(table).display !== 'none');
      for (const button of table.querySelectorAll<HTMLElement>(
        '.remove-button'
      )) {
        const cell = button.closest('td')!;
        assertFits(button, cell.getBoundingClientRect());
        assertFits(button, table.getBoundingClientRect());
      }
    }
    for (const width of [600, 360, 280]) {
      element.style.width = `${width}px`;
      await waitUntil(() => getComputedStyle(mobile).display === 'grid');
      for (const kind of ['preferred', 'avatar'] as const) {
        const select = emailSelect(kind);
        await select.updateComplete;
        assertFits(select, bounds());
      }
      for (const button of mobile.querySelectorAll<HTMLElement>(
        '.remove-button'
      )) {
        const row = button.closest('li')!;
        assertFits(button, row.getBoundingClientRect());
        assertFits(button, bounds());
      }
      const input = queryAndAssert<HTMLElement>(element, '#newEmailInput');
      const send = queryAndAssert<HTMLElement>(element, '#sendVerification');
      assertFits(input, bounds());
      assertFits(send, bounds());
    }
  });

  test('verification form keeps a compact button beside the email input when space allows', async () => {
    const fields = queryAndAssert<HTMLElement>(element, '.email-add-fields');
    const input = queryAndAssert<HTMLElement>(element, '#newEmailInput');
    const send = queryAndAssert<HTMLElement>(element, '#sendVerification');

    for (const width of [800, 600, 360, 280]) {
      element.style.width = `${width}px`;
      await element.updateComplete;

      const fieldsBounds = fields.getBoundingClientRect();
      const inputBounds = input.getBoundingClientRect();
      const sendBounds = send.getBoundingClientRect();
      assert.isAbove(inputBounds.width, 0);
      assert.isAbove(sendBounds.width, 0);
      assert.isBelow(sendBounds.width, fieldsBounds.width);
      assert.closeTo(sendBounds.right, fieldsBounds.right, 1);
      assert.isAtLeast(inputBounds.left, fieldsBounds.left - 1);
      assert.isAtMost(inputBounds.right, fieldsBounds.right + 1);

      if (width === 280) {
        assert.isAtLeast(sendBounds.top, inputBounds.bottom);
        assert.closeTo(inputBounds.width, fieldsBounds.width, 1);
      } else {
        assert.isAtLeast(sendBounds.left, inputBounds.right);
        assert.closeTo(sendBounds.bottom, inputBounds.bottom, 1);
      }
    }
  });

  test('edit preferred and restore original choice', async () => {
    radio('preferred', first).click();
    await waitEventLoop();
    await element.updateComplete;
    assert.equal(element.newPreferred, first);
    assert.isTrue(radio('preferred', first).checked);
    assert.isFalse(radio('preferred', second).checked);
    assert.isTrue(changed.lastCall.args[0].detail.value);
    radio('preferred', second).click();
    await waitEventLoop();
    await element.updateComplete;
    assert.equal(element.newPreferred, '');
    assert.isFalse(changed.lastCall.args[0].detail.value);
  });

  test('edit avatar and restore original choice', async () => {
    radio('avatar', third).click();
    await waitEventLoop();
    await element.updateComplete;
    assert.equal(element.newAvatar, third);
    assert.isTrue(changed.lastCall.args[0].detail.value);
    radio('avatar', second).click();
    await waitEventLoop();
    await element.updateComplete;
    assert.equal(element.newAvatar, '');
    assert.isFalse(changed.lastCall.args[0].detail.value);
  });

  test('delete email and reset', async () => {
    remove(third).click();
    await element.updateComplete;
    assert.lengthOf(element.emails, 2);
    assert.deepEqual(
      element.emailsToRemove.map(email => email.email),
      [third]
    );
    assert.isTrue(changed.lastCall.args[0].detail.value);
    element.reset();
    await element.updateComplete;
    assert.lengthOf(element.emails, 3);
    assert.lengthOf(element.emailsToRemove, 0);
    assert.isFalse(changed.lastCall.args[0].detail.value);
  });

  test('preferred email cannot be deleted', async () => {
    remove(second).click();
    await element.updateComplete;
    assert.lengthOf(element.emails, 3);
    assert.lengthOf(element.emailsToRemove, 0);
  });

  test('save changes', async () => {
    const deleteEmailSpy = spyRestApi('deleteAccountEmail');
    const setPreferredSpy = spyRestApi('setPreferredAccountEmail');
    const setAvatarSpy = spyRestApi('setAvatarAccountEmail');
    radio('preferred', third).click();
    await waitEventLoop();
    await element.updateComplete;
    radio('avatar', third).click();
    await waitEventLoop();
    await element.updateComplete;
    remove(second).click();
    await element.updateComplete;
    accountEmailStub.restore();
    accountEmailStub = stubRestApi('getAccountEmails').returns(
      Promise.resolve(element.emails)
    );
    await element.save();
    assert.isTrue(deleteEmailSpy.calledOnceWith(second));
    assert.isTrue(setPreferredSpy.calledOnceWith(third));
    assert.isTrue(setAvatarSpy.calledOnceWith(third));
    sinon.assert.callOrder(setPreferredSpy, setAvatarSpy, deleteEmailSpy);
    assert.isFalse(changed.lastCall.args[0].detail.value);
  });

  test('email edits control save, reset and verification actions', async () => {
    element.newEmail = 'new@example.com';
    radio('preferred', first).click();
    await waitEventLoop();
    await element.updateComplete;
    const action = (id: string) =>
      element.shadowRoot!.querySelector<HTMLElement & {disabled: boolean}>(id)!;
    assert.isFalse(action('#saveEmails').disabled);
    assert.isFalse(action('#resetEmails').disabled);
    assert.isTrue(action('#sendVerification').disabled);
    action('#resetEmails').click();
    await element.updateComplete;
    assert.isTrue(action('#saveEmails').disabled);
    assert.isTrue(action('#resetEmails').disabled);
    assert.isFalse(action('#sendVerification').disabled);
  });

  test('prevents editing while a verification request is pending', async () => {
    let finish!: (response: Response) => void;
    const pending = new Promise<Response>(resolve => {
      finish = resolve;
    });
    stubRestApi('addAccountEmail').returns(pending);
    element.newEmail = 'new@example.com';
    const request = element.handleAddEmailButton();
    try {
      await element.updateComplete;
      assert.isTrue(element.addingEmail);
      assert.isTrue(radio('preferred', first).disabled);
      assert.isTrue(radio('avatar', first).disabled);
      assert.isTrue(emailSelect('preferred').disabled);
      assert.isTrue(emailSelect('avatar').disabled);
      assert.isTrue(remove(first).disabled);
      assert.isFalse(element.computeAddEmailButtonEnabled());
    } finally {
      finish({status: 201} as Response);
      await request;
    }
    await element.updateComplete;
    assert.isFalse(element.addingEmail);
    assert.isFalse(radio('preferred', first).disabled);
  });

  test('clears pending verification state after a rejected request', async () => {
    stubRestApi('addAccountEmail').rejects(new Error('Network error'));
    element.newEmail = 'new@example.com';
    try {
      await element.handleAddEmailButton();
      assert.fail('Expected verification request to reject');
    } catch (error) {
      assert.instanceOf(error, Error);
      assert.equal(error.message, 'Network error');
    }
    assert.isFalse(element.addingEmail);
    assert.equal(element.newEmail, 'new@example.com');
    assert.isNotOk(element.lastSentVerificationEmail);
  });

  test('add email validation', async () => {
    assert.isFalse(element.isNewEmailValid('invalid email'));
    assert.isTrue(element.isNewEmailValid('vaguely@valid.email'));

    element.newEmail = 'invalid email';
    element.addingEmail = true;
    await element.updateComplete;
    assert.isFalse(element.computeAddEmailButtonEnabled());
    element.newEmail = 'vaguely@valid.email';
    element.addingEmail = true;
    await element.updateComplete;
    assert.isFalse(element.computeAddEmailButtonEnabled());
    element.newEmail = 'vaguely@valid.email';
    element.addingEmail = false;
    await element.updateComplete;
    assert.isTrue(element.computeAddEmailButtonEnabled());
  });

  test('add email does not save invalid', async () => {
    const addEmailStub = stubAddAccountEmail(201);
    assert.isFalse(element.addingEmail);
    assert.isNotOk(element.lastSentVerificationEmail);
    element.newEmail = 'invalid email';
    await element.handleAddEmailButton();
    assert.isFalse(element.addingEmail);
    assert.isFalse(addEmailStub.called);
    assert.isNotOk(element.lastSentVerificationEmail);
  });

  test('add email does save valid', async () => {
    const addEmailStub = stubAddAccountEmail(201);
    assert.isFalse(element.addingEmail);
    assert.isNotOk(element.lastSentVerificationEmail);
    element.newEmail = 'valid@email.com';
    const request = element.handleAddEmailButton();
    assert.isTrue(element.addingEmail);
    assert.isTrue(addEmailStub.calledOnce);
    await request;
    assert.isFalse(element.addingEmail);
    assert.isOk(element.lastSentVerificationEmail);
  });

  test('add email does not set last-email if error', async () => {
    const addEmailStub = stubAddAccountEmail(500);
    assert.isNotOk(element.lastSentVerificationEmail);
    element.newEmail = 'valid@email.com';
    await element.handleAddEmailButton();
    assert.isTrue(addEmailStub.called);
    assert.isFalse(element.addingEmail);
    assert.isNotOk(element.lastSentVerificationEmail);
  });
});
