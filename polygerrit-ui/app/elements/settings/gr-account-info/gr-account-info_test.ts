/**
 * @license
 * Copyright 2016 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../../test/common-test-setup';
import './gr-account-info';
import {
  query,
  queryAll,
  queryAndAssert,
  stubRestApi,
} from '../../../test/test-utils';
import {GrAccountInfo} from './gr-account-info';
import {AccountDetailInfo, ServerInfo} from '../../../types/common';
import {
  createAccountDetailWithId,
  createAccountWithIdNameAndEmail,
  createAuth,
  createPreferences,
  createServerInfo,
} from '../../../test/test-data-generators';
import {SinonStubbedMember} from 'sinon';
import {RestApiService} from '../../../services/gr-rest-api/gr-rest-api';
import {EditableAccountField} from '../../../api/rest-api';
import {assert, fixture, html} from '@open-wc/testing';
import {GrAccountLabel} from '../../shared/gr-account-label/gr-account-label';
import {GrCopyClipboard} from '../../shared/gr-copy-clipboard/gr-copy-clipboard';
import {createSearchUrl} from '../../../models/views/search';
import {
  createDashboardUrl,
  DashboardType,
} from '../../../models/views/dashboard';
import {MdOutlinedButton} from '@material/web/button/outlined-button';
import {MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';

suite('gr-account-info tests', () => {
  let element!: GrAccountInfo;
  let account: AccountDetailInfo;
  let config: ServerInfo;
  let getAccountStub: SinonStubbedMember<RestApiService['getAccount']>;

  function queryInput(selector: string): MdOutlinedTextField {
    const input = query<MdOutlinedTextField>(element, selector);
    if (!input)
      assert.fail(`<md-outlined-text-field> with id ${selector} not found.`);
    return input;
  }

  async function editInput(selector: string, value: string) {
    const input = queryInput(selector);
    input.value = value;
    input.dispatchEvent(new Event('input', {bubbles: true, composed: true}));
    await element.updateComplete;
  }

  function valueOf(title: string): Element {
    const sections = queryAll<HTMLElement>(element, 'section') ?? [];
    let titleEl;
    for (let i = 0; i < sections.length; i++) {
      titleEl = sections[i].querySelector('.title');
      if (titleEl?.textContent === title) {
        const el = sections[i].querySelector('.value');
        if (el) return el;
      }
    }
    assert.fail(`element with title ${title} not found`);
  }

  setup(async () => {
    account = createAccountWithIdNameAndEmail(123) as AccountDetailInfo;
    config = createServerInfo();

    getAccountStub = stubRestApi('getAccount').resolves(account);
    stubRestApi('getConfig').resolves(config);
    stubRestApi('getPreferences').resolves(createPreferences());

    element = await fixture(html`<gr-account-info></gr-account-info>`);
    await element.loadData();
    await element.updateComplete;
  });

  test('renders', () => {
    assert.shadowDom.equal(
      element,
      /* HTML */ `
        <div class="gr-form-styles">
          <gr-endpoint-decorator name="profile"></gr-endpoint-decorator>
          <div class="profile-grid">
            <div class="profile-fields">
              <div class="account-metadata">
                <section class="metadata">
                  <span class="title">ID</span>
                  <span class="value">123</span>
                </section>
                <section class="metadata">
                  <span class="title">Email</span>
                  <span class="value">user-123@</span>
                </section>
                <section class="metadata">
                  <span class="title">Registered</span>
                  <span class="value">
                    <gr-date-formatter withtooltip=""></gr-date-formatter>
                  </span>
                </section>
                <section id="usernameSection" class="metadata">
                  <span class="title">Username</span>
                  <span class="value"></span>
                </section>
              </div>
              <section id="nameSection" class="metadata">
                <label class="title" for="nameInput">Full name</label>
                <span class="value">User-123</span>
              </section>
              <section>
                <label class="title" for="displayNameInput">Display name</label>
                <span class="value">
                  <md-outlined-text-field
                    autocomplete=""
                    class="showBlueFocusBorder"
                    id="displayNameInput"
                    aria-label="Display name"
                    inputmode=""
                    type="text"
                  ></md-outlined-text-field>
                </span>
              </section>
              <section>
                <span class="title">
                  <label for="statusInput">About me (e.g. employer)</label>
                </span>
                <span class="value">
                  <md-outlined-text-field
                    aria-label="About me (e.g. employer)"
                    autocomplete=""
                    class="showBlueFocusBorder"
                    id="statusInput"
                    inputmode=""
                    maxlength="140"
                    rows="3"
                    type="textarea"
                  ></md-outlined-text-field>
                </span>
              </section>
            </div>
            <div class="profile-summary">
              <aside class="account-preview" aria-label="Account preview">
                <div class="preview-heading">
                  <gr-tooltip-content
                    has-tooltip=""
                    show-icon=""
                    title="This is how you appear to others"
                    >Account preview</gr-tooltip-content
                  >
                </div>
                <div class="preview-card">
                  <div class="preview-identity">
                    <span
                      class="generated-avatar"
                      aria-hidden="true"
                      style="background-color: #c62828"
                      >U</span
                    >
                    <div class="preview-name">
                      <gr-account-label deselected=""></gr-account-label>
                      <div class="preview-email">
                        <span>user-123@</span>
                        <gr-copy-clipboard
                          hideinput=""
                          copytargetname="Email"
                          hastooltip=""
                          buttontitle="Copy email to clipboard"
                        ></gr-copy-clipboard>
                      </div>
                    </div>
                  </div>
                  <gr-endpoint-decorator name="hovercard-status">
                    <gr-endpoint-param name="account"></gr-endpoint-param>
                  </gr-endpoint-decorator>
                  <div class="preview-links">
                    <div class="preview-actions">
                      <md-outlined-button
                        href="${createSearchUrl({owner: account.email!})}"
                        has-icon=""
                        value=""
                      >
                        <gr-icon
                          slot="icon"
                          icon="list"
                          aria-hidden="true"
                        ></gr-icon>
                        Changes
                      </md-outlined-button>
                      <md-outlined-button
                        href="${createDashboardUrl({
                          type: DashboardType.USER,
                          user: account._account_id!,
                        })}"
                        has-icon=""
                        value=""
                      >
                        <gr-icon
                          slot="icon"
                          icon="dashboard"
                          aria-hidden="true"
                        ></gr-icon>
                        Dashboard
                      </md-outlined-button>
                    </div>
                    <gr-endpoint-decorator name="hovercard-links">
                      <gr-endpoint-param name="account"></gr-endpoint-param>
                    </gr-endpoint-decorator>
                  </div>
                </div>
              </aside>
            </div>
          </div>
          <p class="privacy-note">
            All profile fields above may be publicly displayed to others,
            including on changes you are associated with, as well as in search
            and autocompletion.
            <a
              href="https://gerrit-review.googlesource.com/Documentation/user-privacy.html"
              >Learn more</a
            >
          </p>
        </div>
      `,
      {ignoreChildren: ['p']}
    );
  });

  test('places account metadata above the full name on the left', () => {
    const fields = queryAndAssert<HTMLElement>(element, '.profile-fields');
    const metadata = fields.querySelector('.account-metadata')!;
    assert.equal(fields.firstElementChild, metadata);
    assert.equal(metadata.nextElementSibling?.id, 'nameSection');
    assert.deepEqual(
      Array.from(metadata.querySelectorAll('.title'), title =>
        title.textContent?.trim()
      ),
      ['ID', 'Email', 'Registered', 'Username']
    );
    const summary = queryAndAssert<HTMLElement>(element, '.profile-summary');
    assert.lengthOf(summary.children, 1);
    assert.isTrue(summary.firstElementChild!.matches('.account-preview'));
    assert.isOk(summary.querySelector('.preview-card .generated-avatar'));
  });

  test('retains the privacy notice and documentation link', () => {
    const notice = queryAndAssert<HTMLElement>(element, '.privacy-note');
    assert.include(
      notice.textContent.replace(/\s+/g, ' ').trim(),
      'All profile fields above may be publicly displayed to others, including ' +
        'on changes you are associated with, as well as in search and autocompletion.'
    );
    const link = notice.querySelector('a')!;
    assert.equal(link.textContent?.trim(), 'Learn more');
    assert.isTrue(link.href.endsWith('/user-privacy.html'));
  });

  test('basic account info render', () => {
    assert.isFalse(element.loading);
    assert.equal(valueOf('ID').textContent, `${account._account_id}`);
    assert.equal(valueOf('Email').textContent, account.email);
    assert.equal(valueOf('Username').textContent, account.username ?? '');
  });

  test('full name render (immutable)', () => {
    const section = query<HTMLElement>(element, '#nameSection')!;
    const displaySpan = section.querySelectorAll('.value')[0];
    const inputSpan = section.querySelectorAll('.value')[1];

    assert.isFalse(element.nameMutable);
    assert.isFalse(displaySpan.hasAttribute('hidden'));
    assert.equal(displaySpan.textContent, account.name);
    assert.isUndefined(inputSpan);
  });

  test('full name render (mutable)', async () => {
    element.serverConfig = {
      ...createServerInfo(),
      auth: {
        ...createAuth(),
        editable_account_fields: [EditableAccountField.FULL_NAME],
      },
    };

    await element.updateComplete;
    const section = query<HTMLElement>(element, '#nameSection')!;
    const inputSpan = section.querySelectorAll('.value')[0];

    assert.isTrue(element.nameMutable);
    assert.equal(queryInput('#nameInput').value, account.name);
    assert.isFalse(inputSpan.hasAttribute('hidden'));
  });

  test('username render (immutable)', () => {
    const section = query<HTMLElement>(element, '#usernameSection')!;
    const displaySpan = section.querySelectorAll('.value')[0];
    const inputSpan = section.querySelectorAll('.value')[1];

    assert.isFalse(element.computeUsernameEditable());
    assert.isFalse(displaySpan.hasAttribute('hidden'));
    assert.equal(displaySpan.textContent, account.username ?? '');
    assert.isUndefined(inputSpan);
  });

  test('a set username stays read-only even when the server permits setting it', async () => {
    element.serverConfig = {
      ...createServerInfo(),
      auth: {
        ...createAuth(),
        editable_account_fields: [EditableAccountField.USER_NAME],
      },
    };
    element.account = {...account, username: 'existing-user'};
    element.username = 'existing-user';
    await element.updateComplete;
    const section = query<HTMLElement>(element, '#usernameSection')!;
    assert.isFalse(element.computeUsernameEditable());
    assert.isTrue(section.classList.contains('metadata'));
    assert.isNull(section.querySelector('md-outlined-text-field'));
    assert.equal(section.querySelector('.value')?.textContent, 'existing-user');
  });

  test('renders a single avatar and keeps the normal account hovercard', async () => {
    const preview = queryAndAssert<HTMLElement>(element, '.account-preview');
    const label = preview.querySelector<GrAccountLabel>('gr-account-label')!;
    assert.deepEqual(label.account, element.account);
    assert.isTrue(label.hideAvatar);
    assert.isFalse(label.hideHovercard);
    assert.equal(preview.querySelectorAll('.generated-avatar').length, 1);
    assert.isNull(preview.querySelector('gr-hovercard-account-contents'));
    await label.updateComplete;
    assert.isOk(query(label, 'gr-hovercard-account'));
  });

  test('uses the same fallback avatar color as the header', async () => {
    element.account = {...account, name: 'Administrator'};
    await element.updateComplete;
    const avatar = queryAndAssert<HTMLElement>(element, '.generated-avatar');
    assert.equal(avatar.textContent?.trim(), 'A');
    assert.equal(avatar.style.backgroundColor, 'rgb(216, 67, 21)');
  });

  test('preserves the full account preview', async () => {
    element.account = {
      ...account,
      display_name: 'Public display name',
      status: 'About me',
    };
    await element.updateComplete;
    const preview = queryAndAssert<HTMLElement>(element, '.account-preview');
    const label = preview.querySelector<GrAccountLabel>('gr-account-label')!;
    const copy = preview.querySelector<GrCopyClipboard>('gr-copy-clipboard')!;
    assert.equal(copy.text, account.email);
    assert.include(preview.textContent, account.email!);
    assert.isTrue(
      preview.querySelector('.preview-name .preview-email')!.contains(copy)
    );
    assert.include(preview.textContent, account.name!);
    assert.include(preview.textContent, 'About me');
    assert.include(preview.textContent, 'Changes');
    assert.include(preview.textContent, 'Dashboard');
    await label.updateComplete;
    assert.include(label.shadowRoot!.textContent, 'Public display name');
    assert.isOk(
      preview.querySelector('gr-endpoint-decorator[name="hovercard-status"]')
    );
    assert.isOk(
      preview.querySelector('gr-endpoint-decorator[name="hovercard-links"]')
    );
  });

  test('renders preview navigation as Material link buttons', async () => {
    const links = queryAndAssert<HTMLElement>(element, '.preview-actions');
    const actions =
      links.querySelectorAll<MdOutlinedButton>('md-outlined-button');
    assert.lengthOf(actions, 2);
    assert.equal(actions[0].textContent?.trim(), 'Changes');
    assert.equal(actions[1].textContent?.trim(), 'Dashboard');
    assert.equal(actions[0].href, createSearchUrl({owner: account.email!}));
    assert.equal(
      actions[1].href,
      createDashboardUrl({type: DashboardType.USER, user: account._account_id!})
    );
    assert.equal(actions[0].querySelector('gr-icon')?.icon, 'list');
    assert.equal(actions[1].querySelector('gr-icon')?.icon, 'dashboard');
    for (const action of actions) {
      await action.updateComplete;
      assert.isTrue(action.hasIcon);
      const icon = action.querySelector('gr-icon');
      assert.equal(icon?.getAttribute('slot'), 'icon');
      assert.equal(icon?.getAttribute('aria-hidden'), 'true');
      const anchor = action.shadowRoot?.querySelector('a');
      assert.isOk(anchor);
      assert.equal(anchor?.getAttribute('href'), action.href);
    }
    const style = getComputedStyle(links);
    assert.equal(style.flexWrap, 'wrap');
    assert.equal(style.justifyContent, 'flex-start');
  });

  test('username render (mutable)', async () => {
    element.serverConfig = {
      ...createServerInfo(),
      auth: {
        ...createAuth(),
        editable_account_fields: [EditableAccountField.USER_NAME],
      },
    };
    element.account!.username = '';
    element.username = '';

    await element.updateComplete;

    const section = query<HTMLElement>(element, '#usernameSection')!;
    const inputSpan = section.querySelectorAll('.value')[0];

    assert.isTrue(element.computeUsernameEditable());
    assert.isFalse(section.classList.contains('metadata'));
    assert.equal(section.parentElement?.className, 'account-metadata');
    assert.equal(section.parentElement?.nextElementSibling?.id, 'nameSection');
    assert.equal(queryInput('#usernameInput').value, account.username ?? '');
    assert.isFalse(inputSpan.hasAttribute('hidden'));
  });

  suite('account info edit', () => {
    let nameStub: SinonStubbedMember<RestApiService['setAccountName']>;
    let usernameStub: SinonStubbedMember<RestApiService['setAccountUsername']>;
    let statusStub: SinonStubbedMember<RestApiService['setAccountStatus']>;

    setup(async () => {
      element.serverConfig = {
        ...createServerInfo(),
        auth: {
          ...createAuth(),
          editable_account_fields: [
            EditableAccountField.FULL_NAME,
            EditableAccountField.USER_NAME,
          ],
        },
      };

      await element.updateComplete;
      nameStub = stubRestApi('setAccountName').resolves();
      usernameStub = stubRestApi('setAccountUsername').resolves();
      statusStub = stubRestApi('setAccountStatus').resolves();
    });

    test('reverting each profile field clears the unsaved state', async () => {
      const events: boolean[] = [];
      element.addEventListener('unsaved-changes-changed', event => {
        events.push(event.detail.value);
      });
      const fields = [
        {selector: '#nameInput', flag: 'hasNameChange'},
        {selector: '#usernameInput', flag: 'hasUsernameChange'},
        {selector: '#displayNameInput', flag: 'hasDisplayNameChange'},
        {selector: '#statusInput', flag: 'hasStatusChange'},
      ] as const;
      for (const {selector, flag} of fields) {
        const original = queryInput(selector).value;
        await editInput(selector, original + 'changed');
        assert.isTrue(element[flag]);
        assert.isTrue(element.hasUnsavedChanges);
        await editInput(selector, original);
        assert.isFalse(element[flag]);
        assert.isFalse(element.hasUnsavedChanges);
      }
      assert.deepEqual(events, [
        true,
        false,
        true,
        false,
        true,
        false,
        true,
        false,
      ]);
      const displayNameStub = stubRestApi('setAccountDisplayName').resolves();
      await element.save();
      assert.isFalse(nameStub.called);
      assert.isFalse(usernameStub.called);
      assert.isFalse(displayNameStub.called);
      assert.isFalse(statusStub.called);
    });

    test('remains edited until every changed field is restored', async () => {
      await editInput('#nameInput', 'new name');
      await editInput('#statusInput', 'new status');
      await editInput('#nameInput', account.name ?? '');
      assert.isFalse(element.hasNameChange);
      assert.isTrue(element.hasStatusChange);
      assert.isTrue(element.hasUnsavedChanges);
      await editInput('#statusInput', account.status ?? '');
      assert.isFalse(element.hasUnsavedChanges);
    });

    test('uses the latest saved name as the baseline', async () => {
      await editInput('#nameInput', 'saved name');
      getAccountStub.resolves({...account, name: 'saved name'});
      await element.save();
      await element.updateComplete;
      assert.isFalse(element.hasUnsavedChanges);
      await editInput('#nameInput', account.name ?? '');
      assert.isTrue(element.hasUnsavedChanges);
      await editInput('#nameInput', 'saved name');
      assert.isFalse(element.hasUnsavedChanges);
      assert.isTrue(nameStub.calledOnce);
    });

    test('does not clear a change that the server did not save', async () => {
      await editInput('#nameInput', 'not saved');
      // A failed write leaves the REST service's cached account unchanged.
      await element.save();
      await element.updateComplete;
      assert.isTrue(element.hasNameChange);
      assert.isTrue(element.hasUnsavedChanges);
      await editInput('#nameInput', account.name ?? '');
      assert.isFalse(element.hasUnsavedChanges);
    });

    test('clearing optional fields restores an unset saved value', async () => {
      getAccountStub.resolves({
        ...account,
        display_name: undefined,
        status: undefined,
      });
      await element.loadData();
      await element.updateComplete;
      await editInput('#displayNameInput', 'temporary display name');
      await editInput('#statusInput', 'temporary status');
      await editInput('#displayNameInput', '');
      assert.isFalse(element.hasDisplayNameChange);
      assert.isTrue(element.hasUnsavedChanges);
      await editInput('#statusInput', '');
      assert.isFalse(element.hasStatusChange);
      assert.isFalse(element.hasUnsavedChanges);
    });

    test('name', async () => {
      assert.isTrue(element.nameMutable);
      assert.isFalse(element.hasUnsavedChanges);

      const statusInputEl = queryInput('#nameInput');
      statusInputEl.value = 'new name';
      statusInputEl.dispatchEvent(
        new Event('input', {bubbles: true, composed: true})
      );
      await element.updateComplete;
      assert.isTrue(element.hasNameChange);
      assert.isFalse(element.hasStatusChange);
      assert.isTrue(element.hasUnsavedChanges);

      getAccountStub.resolves({...account, name: 'new name'});
      await element.save();
      assert.isFalse(usernameStub.called);
      assert.isTrue(nameStub.called);
      assert.isFalse(statusStub.called);
      await nameStub.lastCall.returnValue;
      assert.equal(nameStub.lastCall.args[0], 'new name');
    });

    test('username', async () => {
      element.account!.username = '';
      element.username = '';
      element.hasUsernameChange = false;
      element.serverConfig = {
        ...createServerInfo(),
        auth: {
          ...createAuth(),
          editable_account_fields: [EditableAccountField.USER_NAME],
        },
      };
      await element.updateComplete;
      assert.isTrue(element.computeUsernameEditable());

      const statusInputEl = queryInput('#usernameInput');
      statusInputEl.value = 'new username';
      statusInputEl.dispatchEvent(
        new Event('input', {bubbles: true, composed: true})
      );
      await element.updateComplete;
      assert.isTrue(element.hasUsernameChange);
      assert.isFalse(element.hasNameChange);
      assert.isFalse(element.hasStatusChange);
      assert.isTrue(element.hasUnsavedChanges);

      getAccountStub.resolves({...account, username: 'new username'});
      await element.save();
      assert.isTrue(usernameStub.called);
      assert.isFalse(nameStub.called);
      assert.isFalse(statusStub.called);
      await usernameStub.lastCall.returnValue;
      assert.equal(usernameStub.lastCall.args[0], 'new username');
      await element.updateComplete;
      assert.isFalse(element.computeUsernameEditable());
      assert.isFalse(element.hasUnsavedChanges);
    });

    test('status', async () => {
      assert.isFalse(element.hasUnsavedChanges);

      const statusTextarea = queryAndAssert<MdOutlinedTextField>(
        element,
        '#statusInput'
      );
      statusTextarea.value = 'new status';
      statusTextarea.dispatchEvent(
        new Event('input', {bubbles: true, composed: true})
      );
      await element.updateComplete;
      assert.isFalse(element.hasNameChange);
      assert.isTrue(element.hasStatusChange);
      assert.isTrue(element.hasUnsavedChanges);

      getAccountStub.resolves({...account, status: 'new status'});
      await element.save();
      assert.isFalse(usernameStub.called);
      assert.isTrue(statusStub.called);
      assert.isFalse(nameStub.called);
      await statusStub.lastCall.returnValue;
      assert.equal(statusStub.lastCall.args[0], 'new status');
    });
  });

  suite('edit name and status', () => {
    let nameStub: SinonStubbedMember<RestApiService['setAccountName']>;
    let statusStub: SinonStubbedMember<RestApiService['setAccountStatus']>;

    setup(async () => {
      element.serverConfig = {
        ...createServerInfo(),
        auth: {
          ...createAuth(),
          editable_account_fields: [EditableAccountField.FULL_NAME],
        },
      };
      await element.updateComplete;

      nameStub = stubRestApi('setAccountName').resolves();
      statusStub = stubRestApi('setAccountStatus').resolves();
      stubRestApi('setAccountUsername').resolves();
    });

    test('set name and status', async () => {
      assert.isTrue(element.nameMutable);
      assert.isFalse(element.hasUnsavedChanges);

      const inputEl = queryInput('#nameInput');
      inputEl.value = 'new name';
      inputEl.dispatchEvent(
        new Event('input', {bubbles: true, composed: true})
      );
      await element.updateComplete;
      assert.isTrue(element.hasNameChange);

      const statusTextarea = queryAndAssert<MdOutlinedTextField>(
        element,
        '#statusInput'
      );
      statusTextarea.value = 'new status';
      statusTextarea.dispatchEvent(
        new Event('input', {bubbles: true, composed: true})
      );
      await element.updateComplete;
      assert.isTrue(element.hasStatusChange);

      assert.isTrue(element.hasUnsavedChanges);

      getAccountStub.resolves({
        ...account,
        name: 'new name',
        status: 'new status',
      });
      await element.save();
      assert.isTrue(statusStub.called);
      assert.isTrue(nameStub.called);

      assert.equal(nameStub.lastCall.args[0], 'new name');
      assert.equal(statusStub.lastCall.args[0], 'new status');
    });
  });

  suite('set status but read name', () => {
    let statusStub: SinonStubbedMember<RestApiService['setAccountStatus']>;

    setup(async () => {
      element.serverConfig = {
        ...createServerInfo(),
        auth: {
          ...createAuth(),
          editable_account_fields: [],
        },
      };
      await element.updateComplete;
      statusStub = stubRestApi('setAccountStatus').resolves();
    });

    test('read full name but set status', async () => {
      const section = query<HTMLElement>(element, '#nameSection')!;
      const displaySpan = section.querySelectorAll('.value')[0];
      const inputSpan = section.querySelectorAll('.value')[1];

      assert.isFalse(element.nameMutable);
      assert.isFalse(element.hasUnsavedChanges);
      assert.isFalse(displaySpan.hasAttribute('hidden'));
      assert.equal(displaySpan.textContent, account.name);
      assert.isUndefined(inputSpan);

      const statusTextarea = queryAndAssert<MdOutlinedTextField>(
        element,
        '#statusInput'
      );
      statusTextarea.value = 'new status';
      statusTextarea.dispatchEvent(
        new Event('input', {bubbles: true, composed: true})
      );
      await element.updateComplete;
      assert.isTrue(element.hasStatusChange);
      assert.isTrue(element.hasUnsavedChanges);

      getAccountStub.resolves({...account, status: 'new status'});
      await element.save();
      assert.isTrue(statusStub.called);
      await statusStub.lastCall.returnValue;
      assert.equal(statusStub.lastCall.args[0], 'new status');
    });
  });

  test('_usernameChanged compares usernames with loose equality', async () => {
    element.serverConfig = {
      ...createServerInfo(),
      auth: {
        ...createAuth(),
        editable_account_fields: [EditableAccountField.USER_NAME],
      },
    };
    element.account = createAccountDetailWithId();
    element.username = 't';
    element.hasUsernameChange = false;
    element.loading = false;
    // usernameChanged is an observer, but call it here after setting
    // hasUsernameChange in the test to force recomputation.
    await element.updateComplete;
    assert.isFalse(element.hasUsernameChange);

    const inputEl = queryInput('#usernameInput');
    inputEl.value = 'test';
    inputEl.dispatchEvent(new Event('input', {bubbles: true, composed: true}));
    await element.updateComplete;

    assert.isTrue(element.hasUsernameChange);
  });
});
