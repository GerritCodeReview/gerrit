/**
 * @license
 * Copyright 2016 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import * as sinon from 'sinon';
import '../../../test/common-test-setup';
import './gr-settings-view';
import {GrSettingsView} from './gr-settings-view';
import {
  mockPromise,
  queryAndAssert,
  stubRestApi,
  waitEventLoop,
  waitUntil,
} from '../../../test/test-utils';
import {MdOutlinedSelect} from '@material/web/select/outlined-select';
import {MdOutlinedButton} from '@material/web/button/outlined-button';
import {
  AccountDetailInfo,
  AuthInfo,
  EmailAddress,
  PreferencesInfo,
  ServerInfo,
  TopMenuItemInfo,
} from '../../../types/common';
import {
  AppTheme,
  DateFormat,
  DefaultBase,
  DiffViewMode,
  EmailFormat,
  EmailStrategy,
  TimeFormat,
} from '../../../constants/constants';
import {
  createAccountDetailWithId,
  createPreferences,
  createServerInfo,
} from '../../../test/test-data-generators';
import {assert, fixture, html} from '@open-wc/testing';
import {LitElement} from 'lit';

suite('gr-settings-view tests', () => {
  let element: GrSettingsView;
  let account: AccountDetailInfo;
  let preferences: PreferencesInfo;
  let config: ServerInfo;

  function stubAddAccountEmail(statusCode: number) {
    return stubRestApi('addAccountEmail').callsFake(() =>
      Promise.resolve({status: statusCode} as Response)
    );
  }

  setup(async () => {
    account = {
      ...createAccountDetailWithId(123),
      name: 'user name',
      email: 'user@email' as EmailAddress,
      username: 'user username',
    };
    preferences = {
      ...createPreferences(),
      changes_per_page: 25,
      theme: AppTheme.LIGHT,
      date_format: DateFormat.UK,
      time_format: TimeFormat.HHMM_12,
      diff_view: DiffViewMode.UNIFIED,
      email_strategy: EmailStrategy.ENABLED,
      email_format: EmailFormat.HTML_PLAINTEXT,
      default_base_for_merges: DefaultBase.FIRST_PARENT,
      relative_date_in_change_table: false,
      size_bar_in_change_table: true,
      my: [
        {url: '/first/url', name: 'first name', target: '_blank'},
        {url: '/second/url', name: 'second name', target: '_blank'},
      ] as TopMenuItemInfo[],
      change_table: [],
    };
    config = createServerInfo();

    stubRestApi('getAccount').returns(Promise.resolve(account));
    stubRestApi('getPreferences').returns(Promise.resolve(preferences));
    stubRestApi('getAccountEmails').returns(Promise.resolve(undefined));
    stubRestApi('getConfig').returns(Promise.resolve(config));
    element = await fixture(html`<gr-settings-view></gr-settings-view>`);

    // Allow the element to render.
    if (element._testOnly_loadingPromise) {
      await element._testOnly_loadingPromise;
    }
    await element.updateComplete;
  });

  test('watched repository changes control the notification actions', async () => {
    const editor = element.watchedProjectsEditor;
    const heading =
      element.shadowRoot!.querySelector<HTMLElement>('#Notifications')!;
    const save = element.shadowRoot!.querySelector<
      HTMLElement & {disabled: boolean}
    >('#_handleSaveWatchedProjects')!;
    const reset = element.shadowRoot!.querySelector<
      HTMLElement & {disabled: boolean}
    >('#resetWatchedProjects')!;
    editor.dispatchEvent(
      new CustomEvent('has-unsaved-changes-changed', {
        detail: {value: true},
      })
    );
    await element.updateComplete;
    assert.isTrue(heading.classList.contains('edited'));
    assert.equal(
      heading.querySelector('.unsaved-marker')?.textContent?.trim(),
      '*'
    );
    assert.isFalse(save.disabled);
    assert.isFalse(reset.disabled);
    const resetStub = sinon.stub(editor, 'reset').callsFake(() => {
      editor.dispatchEvent(
        new CustomEvent('has-unsaved-changes-changed', {
          detail: {value: false},
        })
      );
    });
    reset.click();
    await element.updateComplete;
    assert.isTrue(resetStub.calledOnce);
    assert.isFalse(heading.classList.contains('edited'));
    assert.isNull(heading.querySelector('.unsaved-marker'));
    assert.isTrue(save.disabled);
    assert.isTrue(reset.disabled);
  });

  test('keeps editor instances when a section becomes unsaved', async () => {
    const editorIds = [
      'accountInfo',
      'Preferences',
      'diffPrefs',
      'editPrefs',
      'Menu',
      'ChangeTableColumns',
      'watchedProjectsEditor',
      'emailEditor',
      'groupList',
      'identities',
    ];
    const root = element.shadowRoot!;
    const editors = editorIds.map(id => {
      const editor = root.getElementById(id);
      assert.isNotNull(editor, id);
      return editor;
    });
    const diffEditor = root.getElementById('diffPrefs')!;

    for (const changed of [true, false]) {
      diffEditor.dispatchEvent(
        new CustomEvent('has-unsaved-changes-changed', {
          detail: {value: changed},
        })
      );
      await element.updateComplete;
      assert.equal(
        root.getElementById('DiffPreferences')!.classList.contains('edited'),
        changed
      );
      editorIds.forEach((id, index) => {
        assert.strictEqual(root.getElementById(id), editors[index], id);
      });
    }
  });

  test('renders', async () => {
    await element.updateComplete;
    // prettier-ignore
    assert.shadowDom.equal(
      element,
      /* HTML */ `
        <div class="loading" hidden="">Loading...</div>
        <div class="settings-layout">
          <h1 class="heading-1">User Settings</h1>
          <nav aria-label="Settings sections" class="settings-navigation">
            <div class="navigation-heading">Settings</div>
            <span class="section-select-label" aria-hidden="true">Jump to section</span>
            <md-outlined-select id="sectionSelect" aria-label="Jump to section">
              <md-select-option
                md-menu-item=""
                tabindex="0"
                value="Profile"
                data-aria-selected="true"
              >
                <div slot="headline">Profile</div>
              </md-select-option>
              <md-select-option md-menu-item="" tabindex="-1" value="Preferences">
                <div slot="headline">Preferences</div>
              </md-select-option>
              <md-select-option md-menu-item="" tabindex="-1" value="DiffPreferences">
                <div slot="headline">Diff Preferences</div>
              </md-select-option>
              <md-select-option md-menu-item="" tabindex="-1" value="EditPreferences">
                <div slot="headline">Edit Preferences</div>
              </md-select-option>
              <md-select-option md-menu-item="" tabindex="-1" value="Menu">
                <div slot="headline">Menu</div>
              </md-select-option>
              <md-select-option
                md-menu-item=""
                tabindex="-1"
                value="ChangeTableColumns"
              >
                <div slot="headline">Change Table Columns</div>
              </md-select-option>
              <md-select-option md-menu-item="" tabindex="-1" value="Notifications">
                <div slot="headline">Notifications</div>
              </md-select-option>
              <md-select-option md-menu-item="" tabindex="-1" value="EmailAddresses">
                <div slot="headline">Email Addresses</div>
              </md-select-option>
              <md-select-option md-menu-item="" tabindex="-1" value="Groups">
                <div slot="headline">Groups</div>
              </md-select-option>
              <md-select-option md-menu-item="" tabindex="-1" value="Identities">
                <div slot="headline">Identities</div>
              </md-select-option>
            </md-outlined-select>
            <ul id="sectionLinks">
              <li>
                <a aria-current="location" href="#Profile">
                  <gr-icon aria-hidden="true" icon="person"></gr-icon>
                  <span>Profile</span>
                </a>
              </li>
              <li>
                <a href="#Preferences">
                  <gr-icon aria-hidden="true" icon="tune"></gr-icon>
                  <span>Preferences</span>
                </a>
              </li>
              <li>
                <a href="#DiffPreferences">
                  <gr-icon aria-hidden="true" icon="code"></gr-icon>
                  <span>Diff Preferences</span>
                </a>
              </li>
              <li>
                <a href="#EditPreferences">
                  <gr-icon aria-hidden="true" icon="edit_note"></gr-icon>
                  <span>Edit Preferences</span>
                </a>
              </li>
              <li>
                <a href="#Menu">
                  <gr-icon aria-hidden="true" icon="format_list_bulleted"></gr-icon>
                  <span>Menu</span>
                </a>
              </li>
              <li>
                <a href="#ChangeTableColumns">
                  <gr-icon aria-hidden="true" icon="table_chart"></gr-icon>
                  <span>Change Table Columns</span>
                </a>
              </li>
              <li>
                <a href="#Notifications">
                  <gr-icon aria-hidden="true" icon="notifications"></gr-icon>
                  <span>Notifications</span>
                </a>
              </li>
              <li>
                <a href="#EmailAddresses">
                  <gr-icon aria-hidden="true" icon="mail"></gr-icon>
                  <span>Email Addresses</span>
                </a>
              </li>
              <li>
                <a href="#Groups">
                  <gr-icon aria-hidden="true" icon="group"></gr-icon>
                  <span>Groups</span>
                </a>
              </li>
              <li>
                <a href="#Identities">
                  <gr-icon aria-hidden="true" icon="fingerprint"></gr-icon>
                  <span>Identities</span>
                </a>
              </li>
              <gr-endpoint-decorator name="settings-menu-item"></gr-endpoint-decorator>
            </ul>
          </nav>
          <div class="gr-form-styles main">
            <section class="settings-card" aria-labelledby="Profile">
              <h2 id="Profile">
                <gr-icon aria-hidden="true" icon="person"></gr-icon>
                <span>Profile</span>
              </h2>
              <p class="settings-description">
                Your public profile information shown to other users in the code review.
              </p>
              <fieldset id="profile">
                <gr-account-info id="accountInfo"></gr-account-info>
                <div class="settings-actions profile-actions">
                  <md-filled-button disabled="" value="">Save Changes</md-filled-button>
                  <md-outlined-button id="dump-account-state-button" value="">
                    Dump Account State
                  </md-outlined-button>
                  <md-outlined-button class="delete-account" value="">
                    Delete Account
                  </md-outlined-button>
                </div>
                <dialog
                  aria-describedby="delete-account-description"
                  aria-labelledby="delete-account-title"
                  class="confirmationDialog"
                  id="confirm-account-deletion"
                >
                  <header class="dialogHeader">
                    <h2 id="delete-account-title">Delete account?</h2>
                  </header>
                  <div class="dialogBody" id="delete-account-description">
                    <ul id="delete-account-warning">
                      <li>Deleting your account is not reversible.</li>
                      <li>Deleting your account will not delete your changes.</li>
                    </ul>
                  </div>
                  <footer class="dialogActions">
                    <md-outlined-button
                      autofocus=""
                      id="cancel-account-deletion"
                      value=""
                    >
                      Cancel
                    </md-outlined-button>
                    <md-outlined-button
                      class="destructiveAction"
                      id="delete-account-confirm"
                      value=""
                      has-icon=""
                    >
                      <gr-icon aria-hidden="true" icon="delete" slot="icon"></gr-icon>
                      Delete account
                    </md-outlined-button>
                  </footer>
                </dialog>
                <dialog
                  id="dump-account-state"
                  aria-labelledby="account-state-title"
                  aria-describedby="account-state-warning"
                >
                  <div class="account-state-panel">
                    <header class="account-state-header">
                      <h2 id="account-state-title">Account State</h2>
                      <p>View diagnostic information for your account.</p>
                    </header>
                    <div class="account-state-body">
                      <div class="account-state-note" id="account-state-warning">
                        <gr-icon icon="info" aria-hidden="true"></gr-icon>
                        <p>
                          Note: The account state may contain sensitive data (e.g. deadnames). Share it with others only on a need to know basis (e.g. for debugging account or permission issues).
                        </p>
                      </div>
                      <div class="account-state-viewer">
                        <div class="account-state-viewer-heading">JSON · Read-only</div>
                        <p class="account-state-error" role="alert">
                          Failed to get account state. Close this dialog and try again.
                        </p>
                      </div>
                    </div>
                    <footer class="account-state-footer">
                      <span class="account-state-copy-message" role="status"></span>
                      <md-outlined-button
                        id="copy-account-state"
                        disabled=""
                        value=""
                        has-icon=""
                      >
                        <gr-icon slot="icon" icon="content_copy"></gr-icon>
                        Copy JSON
                      </md-outlined-button>
                      <md-filled-button id="close-account-state" autofocus="" value="">
                        Close
                      </md-filled-button>
                    </footer>
                  </div>
                </dialog>
              </fieldset>
            </section>
            <gr-preferences id="Preferences"></gr-preferences>
            <section class="settings-card" aria-labelledby="DiffPreferences">
              <h2 id="DiffPreferences">
                <gr-icon aria-hidden="true" icon="code"></gr-icon>
                <span>Diff Preferences</span>
              </h2>
              <p class="settings-description">
                Choose how changes are displayed in the diff view.
              </p>
              <fieldset id="diffPreferences">
                <gr-diff-preferences id="diffPrefs" settings-page=""></gr-diff-preferences>
              </fieldset>
            </section>
            <section class="settings-card" aria-labelledby="EditPreferences">
              <h2 id="EditPreferences">
                <gr-icon aria-hidden="true" icon="edit_note"></gr-icon>
                <span>Edit Preferences</span>
              </h2>
              <p class="settings-description">Configure the integrated code editor.</p>
              <fieldset id="editPreferences">
                <gr-edit-preferences id="editPrefs" settings-page=""></gr-edit-preferences>
              </fieldset>
            </section>
            <gr-menu-editor id="Menu"></gr-menu-editor>
            <gr-change-table-editor id="ChangeTableColumns"></gr-change-table-editor>
            <section class="settings-card" aria-labelledby="Notifications">
              <h2 id="Notifications">
                <gr-icon aria-hidden="true" icon="notifications"></gr-icon>
                <span>Notifications</span>
              </h2>
              <p class="settings-description">
                Choose which repositories and events send email notifications.
              </p>
              <fieldset id="watchedProjects">
                <gr-watched-projects-editor id="watchedProjectsEditor"></gr-watched-projects-editor>
                <div class="settings-actions notification-actions">
                  <md-filled-button
                    disabled=""
                    id="_handleSaveWatchedProjects"
                    value=""
                    has-icon=""
                  >
                    <gr-icon aria-hidden="true" icon="check" slot="icon"></gr-icon>
                    Save Changes
                  </md-filled-button>
                  <md-outlined-button
                    disabled=""
                    id="resetWatchedProjects"
                    value=""
                    has-icon=""
                  >
                    <gr-icon aria-hidden="true" icon="refresh" slot="icon"></gr-icon>
                    Reset
                  </md-outlined-button>
                </div>
              </fieldset>
            </section>
            <section class="settings-card" aria-labelledby="EmailAddresses">
              <h2 id="EmailAddresses">
                <gr-icon aria-hidden="true" icon="mail"></gr-icon>
                <span>Email Addresses</span>
              </h2>
              <p class="settings-description">
                Manage the email addresses associated with your account.
              </p>
              <fieldset id="email">
                <gr-email-editor id="emailEditor"></gr-email-editor>
                <gr-button aria-disabled="true" disabled="" role="button" tabindex="-1">
                  Save Changes
                </gr-button>
              </fieldset>
              <fieldset id="newEmail">
                <section>
                  <span class="title">New email address</span>
                  <span class="value">
                    <md-outlined-text-field
                      autocomplete=""
                      class="newEmailInput showBlueFocusBorder"
                      inputmode=""
                      placeholder="email@example.com"
                      type="text"
                    ></md-outlined-text-field>
                  </span>
                </section>
                <section hidden="" id="verificationSentMessage">
                  <p>
                    A verification email was sent to <em></em>. Please check your inbox.
                  </p>
                </section>
                <gr-button aria-disabled="true" disabled="" role="button" tabindex="-1">
                  Send Verification
                </gr-button>
              </fieldset>
            </section>
            <section class="settings-card" aria-labelledby="Groups">
              <h2 id="Groups">
                <gr-icon aria-hidden="true" icon="group"></gr-icon>
                <span>Groups</span>
              </h2>
              <p class="settings-description">Groups that you are a member of.</p>
              <fieldset>
                <gr-group-list id="groupList"></gr-group-list>
              </fieldset>
            </section>
            <section class="settings-card" aria-labelledby="Identities">
              <h2 id="Identities">
                <gr-icon aria-hidden="true" icon="fingerprint"></gr-icon>
                <span>Identities</span>
              </h2>
              <p class="settings-description">
                External identities associated with your account.
              </p>
              <fieldset>
                <gr-identities id="identities"></gr-identities>
              </fieldset>
            </section>
            <gr-endpoint-decorator name="settings-screen"></gr-endpoint-decorator>
          </div>
        </div>
      `
    );
  });

  test('all built-in section headings use their navigation icons', async () => {
    element.serverConfig = {
      ...config,
      auth: {
        ...config.auth,
        git_basic_auth_policy: 'HTTP',
        use_contributor_agreements: true,
      },
      gerrit: {...config.gerrit, edit_gpg_keys: true},
      // SSH settings are enabled by the presence of this object.
      sshd: config.sshd ?? {},
    };
    await element.updateComplete;

    const expectedIcons = [
      ['Profile', 'person'],
      ['Preferences', 'tune'],
      ['DiffPreferences', 'code'],
      ['EditPreferences', 'edit_note'],
      ['Menu', 'format_list_bulleted'],
      ['ChangeTableColumns', 'table_chart'],
      ['Notifications', 'notifications'],
      ['EmailAddresses', 'mail'],
      ['HTTPCredentials', 'key'],
      ['SSHKeys', 'terminal'],
      ['GPGKeys', 'shield'],
      ['Groups', 'group'],
      ['Identities', 'fingerprint'],
      ['Agreements', 'description'],
    ];
    const links =
      element.shadowRoot!.querySelectorAll<HTMLAnchorElement>(
        '#sectionLinks li a'
      );
    assert.deepEqual(
      Array.from(links, link => link.hash.slice(1)),
      expectedIcons.map(([id]) => id)
    );

    for (const [id, icon] of expectedIcons) {
      const link = queryAndAssert(element, `#sectionLinks a[href="#${id}"]`);
      const target = section(id);
      if (target instanceof LitElement) await target.updateComplete;
      const heading = target.shadowRoot?.getElementById(id) ?? target;
      assert.equal(heading.tagName, 'H2');

      const navIcon = queryAndAssert(link, 'gr-icon');
      const headingIcon = queryAndAssert(heading, 'gr-icon');
      assert.equal(navIcon.getAttribute('icon'), icon);
      assert.equal(headingIcon.getAttribute('icon'), icon);
      assert.equal(headingIcon.getAttribute('aria-hidden'), 'true');
      assert.equal(headingIcon.parentElement, heading);
      assert.equal(
        getComputedStyle(headingIcon).getPropertyValue('--gr-icon-size').trim(),
        '24px'
      );
    }
  });

  function section(id: string) {
    return element.shadowRoot!.getElementById(id)!;
  }

  test('preference editors own their settings actions', async () => {
    const diff = element.shadowRoot!.querySelector('gr-diff-preferences')!;
    const edit = element.shadowRoot!.querySelector('gr-edit-preferences')!;
    await Promise.all([diff.updateComplete, edit.updateComplete]);
    assert.isTrue(diff.settingsPage);
    assert.isTrue(edit.settingsPage);
    for (const [editor, saveId, resetId] of [
      [diff, 'saveDiffPrefs', 'resetDiffPrefs'],
      [edit, 'saveEditPrefs', 'resetEditPrefs'],
    ] as const) {
      assert.isNotNull(editor.shadowRoot!.getElementById(saveId));
      assert.isNotNull(editor.shadowRoot!.getElementById(resetId));
      assert.isNull(element.shadowRoot!.getElementById(saveId));
      assert.isNull(element.shadowRoot!.getElementById(resetId));
      assert.isNull(
        editor
          .closest('fieldset')!
          .querySelector('gr-button, md-filled-button, md-outlined-button')
      );
    }
  });

  test('preference edits update the section heading', async () => {
    for (const [id, heading] of [
      ['diffPrefs', 'DiffPreferences'],
      ['editPrefs', 'EditPreferences'],
    ]) {
      const editor = section(id);
      for (const value of [true, false]) {
        editor.dispatchEvent(
          new CustomEvent('has-unsaved-changes-changed', {
            detail: {value},
          })
        );
        await element.updateComplete;
        assert.equal(section(heading).classList.contains('edited'), value);
        assert.equal(
          !!section(heading).querySelector('.unsaved-marker'),
          value
        );
      }
    }
  });

  function currentLink() {
    return element.shadowRoot!.querySelector('a[aria-current="location"]');
  }

  suite('account state dialog', () => {
    let dialog: HTMLDialogElement;
    let trigger: HTMLElement;
    const createState = () => {
      return {
        account,
        groups: [],
        external_ids: [],
        metadata: [],
      };
    };

    setup(() => {
      dialog = element.shadowRoot!.querySelector<HTMLDialogElement>(
        '#dump-account-state'
      )!;
      trigger = element.shadowRoot!.querySelector<HTMLElement>(
        '#dump-account-state-button'
      )!;
    });

    teardown(() => {
      if (dialog.open) dialog.close();
    });

    async function openDialog() {
      trigger.click();
      await waitUntil(() => dialog.open);
      await element.updateComplete;
    }

    test('shows the complete read-only JSON and retains the privacy warning', async () => {
      const state = createState();
      const request = stubRestApi('getAccountState').resolves(state);
      await openDialog();
      const output = dialog.querySelector<HTMLTextAreaElement>(
        '.account-state-output'
      )!;
      assert.isTrue(request.calledOnce);
      assert.isTrue(output.readOnly);
      assert.equal(output.value, JSON.stringify(state, null, 2));
      assert.include(dialog.textContent, 'may contain sensitive data');
      dialog.querySelector<HTMLElement>('#close-account-state')!.click();
      assert.isFalse(dialog.open);
      await waitUntil(() => element.accountState === undefined);
      await element.updateComplete;
      assert.isNull(dialog.querySelector('.account-state-output'));
      assert.equal(element.shadowRoot!.activeElement, trigger);
    });

    test('copies the complete JSON and confirms success', async () => {
      const state = createState();
      stubRestApi('getAccountState').resolves(state);
      const copy = sinon.stub(navigator.clipboard, 'writeText').resolves();
      await openDialog();
      dialog.querySelector<HTMLElement>('#copy-account-state')!.click();
      await waitUntil(() =>
        dialog.textContent.includes('JSON copied to clipboard.')
      );
      assert.isTrue(copy.calledOnceWithExactly(JSON.stringify(state, null, 2)));
    });

    test('selects the JSON when clipboard access fails', async () => {
      stubRestApi('getAccountState').resolves(createState());
      sinon.stub(navigator.clipboard, 'writeText').rejects();
      await openDialog();
      dialog.querySelector<HTMLElement>('#copy-account-state')!.click();
      await waitUntil(() =>
        dialog.textContent.includes('Copy the selected text manually.')
      );
      const output = dialog.querySelector<HTMLTextAreaElement>(
        '.account-state-output'
      )!;
      assert.equal(output.selectionStart, 0);
      assert.equal(output.selectionEnd, output.value.length);
    });

    for (const rejected of [false, true]) {
      test(`does not allow copying when loading fails (rejected=${rejected})`, async () => {
        const request = stubRestApi('getAccountState');
        if (rejected) request.rejects();
        else request.resolves(undefined);
        await openDialog();
        assert.include(dialog.textContent, 'Failed to get account state.');
        assert.isNull(dialog.querySelector('.account-state-output'));
        assert.isTrue(
          dialog.querySelector('#copy-account-state')!.hasAttribute('disabled')
        );
      });
    }
  });

  test('updates navigation when scrolling in either direction', async () => {
    sinon.stub(element, 'getRemainingScroll').returns(10000);
    const ids = [
      'Profile',
      'Preferences',
      'DiffPreferences',
      'EditPreferences',
      'Menu',
      'ChangeTableColumns',
      'Notifications',
      'EmailAddresses',
      'Groups',
      'Identities',
    ];
    let current = 0;
    for (const [index, id] of ids.entries()) {
      const target =
        section(id).closest<HTMLElement>('.settings-card') ?? section(id);
      sinon
        .stub(target, 'getClientRects')
        .returns([{}] as unknown as DOMRectList);
      sinon
        .stub(target, 'getBoundingClientRect')
        .callsFake(
          () => new DOMRect(0, (index - current) * 1000 - 100, 100, 100)
        );
    }
    current = 4;
    window.dispatchEvent(new Event('scroll'));
    await element.updateComplete;
    assert.equal(currentLink()?.getAttribute('href'), '#Menu');
    current = 1;
    window.dispatchEvent(new Event('scroll'));
    await element.updateComplete;
    assert.equal(currentLink()?.getAttribute('href'), '#Preferences');
    const select =
      element.shadowRoot!.querySelector<MdOutlinedSelect>('#sectionSelect')!;
    await select.updateComplete;
    assert.equal(select.value, 'Preferences');
  });

  test('tracks short sections near the page end in both directions', async () => {
    element.serverConfig = {
      ...config,
      auth: {...config.auth, use_contributor_agreements: true},
    };
    await element.updateComplete;

    const navigation = element.shadowRoot!.querySelector<HTMLElement>(
      '.settings-navigation'
    )!;
    const select =
      element.shadowRoot!.querySelector<MdOutlinedSelect>('#sectionSelect')!;
    const offset =
      (parseFloat(getComputedStyle(navigation).top) || 0) +
      (select.getClientRects().length
        ? navigation.getBoundingClientRect().height
        : 0) +
      8;
    let remaining = 300;
    sinon.stub(element, 'getRemainingScroll').callsFake(() => remaining);
    const links =
      element.shadowRoot!.querySelectorAll<HTMLAnchorElement>(
        '#sectionLinks li a'
      );
    const topsAtPageEnd = new Map([
      ['Identities', 160],
      ['Agreements', 400],
    ]);
    for (const [index, link] of Array.from(links).entries()) {
      const id = link.hash.slice(1);
      const heading = section(id);
      const target = heading.closest<HTMLElement>('.settings-card') ?? heading;
      const top = topsAtPageEnd.get(id) ?? (index - links.length + 2) * 800;
      sinon
        .stub(target, 'getClientRects')
        .returns([{}] as unknown as DOMRectList);
      sinon
        .stub(target, 'getBoundingClientRect')
        .callsFake(() => new DOMRect(0, offset + top + remaining, 400, 100));
    }

    for (const [distance, id] of [
      [300, 'Groups'],
      [100, 'Identities'],
      [0, 'Agreements'],
      [100, 'Identities'],
      [300, 'Groups'],
    ] as const) {
      remaining = distance;
      window.dispatchEvent(new Event('scroll'));
      await element.updateComplete;
      await select.updateComplete;
      assert.equal(currentLink()?.getAttribute('href'), `#${id}`);
      assert.equal(select.value, id);
    }
  });

  test('selects the final section at the bottom without a spacer', async () => {
    sinon.stub(element, 'getRemainingScroll').returns(0);
    window.dispatchEvent(new Event('scroll'));
    await element.updateComplete;
    assert.equal(currentLink()?.getAttribute('href'), '#Identities');
  });

  test('keeps an explicitly selected short section at the page end', async () => {
    element.serverConfig = {
      ...config,
      auth: {...config.auth, use_contributor_agreements: true},
    };
    await element.updateComplete;
    sinon.stub(element, 'getRemainingScroll').returns(0);
    sinon.stub(window.history, 'pushState');
    sinon.stub(window, 'scrollTo');
    for (const id of ['Groups', 'Identities']) {
      element
        .shadowRoot!.querySelector<HTMLAnchorElement>(`a[href="#${id}"]`)!
        .click();
      window.dispatchEvent(new Event('scroll'));
      await element.updateComplete;
      assert.equal(currentLink()?.getAttribute('href'), `#${id}`);
    }
  });

  test('keeps the clicked section selected after its scroll event', async () => {
    sinon.stub(element, 'getRemainingScroll').returns(10000);
    const scroll = sinon.stub(window, 'scrollTo');
    const history = sinon.stub(window.history, 'pushState');
    for (const id of ['Notifications', 'EmailAddresses', 'Groups']) {
      const heading = section(id);
      const target = heading.closest<HTMLElement>('.settings-card') ?? heading;
      const rect = sinon.spy(target, 'getBoundingClientRect');
      const link = element.shadowRoot!.querySelector<HTMLAnchorElement>(
        `a[href="#${id}"]`
      )!;
      link.click();
      window.dispatchEvent(new Event('scroll'));
      await element.updateComplete;
      assert.isTrue(rect.called);
      assert.equal(currentLink()?.getAttribute('href'), `#${id}`);
      assert.equal(history.lastCall.args[2], `#${id}`);
      assert.equal(
        history.lastCall.args[0].path,
        `${window.location.pathname}${window.location.search}#${id}`
      );
    }
    assert.equal(scroll.callCount, 3);
  });

  test('keeps desktop navigation inset and centers the content', () => {
    const nav = queryAndAssert<HTMLElement>(element, '.settings-navigation');
    const links = queryAndAssert<HTMLElement>(element, '#sectionLinks');

    if (window.matchMedia('(max-width: 53em)').matches) {
      assert.equal(getComputedStyle(links).display, 'none');
      assert.equal(getComputedStyle(nav).marginInlineEnd, '0px');
      return;
    }

    // Use a wide layout to verify the maximum width and centering.
    element.style.width = '1800px';
    const main = queryAndAssert<HTMLElement>(element, '.main');
    const link = queryAndAssert<HTMLElement>(links, 'a[href="#Profile"]');
    const gutter =
      main.getBoundingClientRect().left - nav.getBoundingClientRect().right;
    assert.isAbove(gutter, 0);
    const layout = queryAndAssert<HTMLElement>(element, '.settings-layout');
    const heading = queryAndAssert<HTMLElement>(
      element,
      '.settings-layout > h1'
    );
    const rightGutter =
      layout.getBoundingClientRect().right - main.getBoundingClientRect().right;
    assert.closeTo(gutter, rightGutter, 1);
    assert.isAtMost(main.getBoundingClientRect().width, 1280);
    assert.closeTo(
      heading.getBoundingClientRect().left,
      main.getBoundingClientRect().left,
      1
    );
    assert.isAtLeast(
      link.getBoundingClientRect().left - nav.getBoundingClientRect().left,
      12
    );
  });

  test('returns to the page heading when Profile is clicked', async () => {
    const scroll = sinon.stub(window, 'scrollTo');
    sinon.stub(window.history, 'pushState');
    element
      .shadowRoot!.querySelector<HTMLAnchorElement>('a[href="#Preferences"]')!
      .click();
    scroll.resetHistory();
    element
      .shadowRoot!.querySelector<HTMLAnchorElement>('a[href="#Profile"]')!
      .click();
    await element.updateComplete;
    assert.deepEqual<unknown>(scroll.args, [[{top: 0, behavior: 'instant'}]]);
    assert.equal(currentLink()?.getAttribute('href'), '#Profile');
    const heading = element.shadowRoot!.querySelector<HTMLElement>(
      '.settings-layout > h1'
    )!;
    assert.equal(heading.textContent, 'User Settings');
    assert.isAbove(heading.getBoundingClientRect().height, 0);
  });

  test('returns to the page heading when Profile is selected on mobile', async () => {
    const scroll = sinon.stub(window, 'scrollTo');
    sinon.stub(window.history, 'pushState');
    const select =
      element.shadowRoot!.querySelector<MdOutlinedSelect>('#sectionSelect')!;
    await select.updateComplete;
    select.value = 'Preferences';
    select.dispatchEvent(new Event('change', {bubbles: true}));
    await element.updateComplete;
    await select.updateComplete;
    scroll.resetHistory();
    select.value = 'Profile';
    select.dispatchEvent(new Event('change', {bubbles: true}));
    await element.updateComplete;
    assert.deepEqual<unknown>(scroll.args, [[{top: 0, behavior: 'instant'}]]);
    assert.equal(currentLink()?.getAttribute('href'), '#Profile');
  });

  test('opens a direct Profile link at the beginning of the page', async () => {
    const originalUrl = window.location.href;
    const scroll = sinon.stub(window, 'scrollTo');
    try {
      window.history.replaceState(window.history.state, '', '#Profile');
      const view = await fixture<GrSettingsView>(
        html`<gr-settings-view></gr-settings-view>`
      );
      await view._testOnly_loadingPromise;
      await view.updateComplete;
      assert.deepInclude<unknown>(scroll.args, [{top: 0, behavior: 'instant'}]);
      assert.equal(
        view
          .shadowRoot!.querySelector('a[aria-current="location"]')
          ?.getAttribute('href'),
        '#Profile'
      );
    } finally {
      window.history.replaceState(window.history.state, '', originalUrl);
    }
  });

  test('desktop navigation scrolls to the section start', async () => {
    const heading = section('Menu');
    const target = heading.closest<HTMLElement>('.settings-card') ?? heading;
    const scroll = sinon.stub(window, 'scrollTo');
    const pushState = sinon.stub(window.history, 'pushState');
    const top = sinon
      .stub(target, 'getBoundingClientRect')
      .returns(new DOMRect(0, 1000, 400, 300));
    element
      .shadowRoot!.querySelector<HTMLAnchorElement>('a[href="#Menu"]')!
      .click();
    await element.updateComplete;
    assert.isTrue(top.called);
    const navigation = element.shadowRoot!.querySelector<HTMLElement>(
      '.settings-navigation'
    )!;
    const select = element.shadowRoot!.getElementById('sectionSelect')!;
    const offset =
      (parseFloat(getComputedStyle(navigation).top) || 0) +
      (select.getClientRects().length
        ? navigation.getBoundingClientRect().height
        : 0) +
      8;
    assert.deepEqual<unknown>(scroll.args, [
      [{top: window.scrollY + 1000 - offset, behavior: 'instant'}],
    ]);
    assert.equal(
      pushState.firstCall.args[0].path,
      `${window.location.pathname}${window.location.search}#Menu`
    );
    assert.equal(pushState.firstCall.args[2], '#Menu');
    assert.equal(currentLink()?.getAttribute('href'), '#Menu');
  });

  test('mobile Material select navigates to a section', async () => {
    const heading = section('DiffPreferences');
    const target = heading.closest<HTMLElement>('.settings-card') ?? heading;
    const scroll = sinon.stub(window, 'scrollTo');
    const rect = sinon.spy(target, 'getBoundingClientRect');
    sinon.stub(window.history, 'pushState');
    const select =
      element.shadowRoot!.querySelector<MdOutlinedSelect>('#sectionSelect')!;
    await select.updateComplete;
    select.value = 'DiffPreferences';
    select.dispatchEvent(new Event('change', {bubbles: true}));
    await element.updateComplete;
    assert.isTrue(scroll.calledOnce);
    assert.isTrue(rect.called);
    assert.equal(currentLink()?.getAttribute('href'), '#DiffPreferences');
  });

  test('navigates to the URL fragment after rendering', async () => {
    const heading = section('Groups');
    const target = heading.closest<HTMLElement>('.settings-card') ?? heading;
    const scroll = sinon.stub(window, 'scrollTo');
    const rect = sinon.spy(target, 'getBoundingClientRect');
    const originalUrl = window.location.href;
    try {
      window.history.replaceState(window.history.state, '', '#Groups');
      window.dispatchEvent(new Event('hashchange'));
      await waitUntil(() => scroll.called);
      assert.isTrue(rect.called);
      await element.updateComplete;
      assert.equal(currentLink()?.getAttribute('href'), '#Groups');
    } finally {
      window.history.replaceState(window.history.state, '', originalUrl);
    }
  });

  test('navigates without waiting for an unrelated editor', async () => {
    const scroll = sinon.stub(window, 'scrollTo');
    const originalUrl = window.location.href;
    const pendingUpdate = mockPromise<boolean>();
    const childUpdate = sinon
      .stub(element.accountInfo, 'updateComplete')
      .get(() => pendingUpdate);
    try {
      window.history.replaceState(window.history.state, '', '#Groups');
      window.dispatchEvent(new Event('hashchange'));
      await waitUntil(() => scroll.called);
      await element.updateComplete;
      assert.equal(currentLink()?.getAttribute('href'), '#Groups');
    } finally {
      childUpdate.restore();
      window.history.replaceState(window.history.state, '', originalUrl);
      pendingUpdate.resolve(true);
    }
  });

  test('opens a direct link on initial load', async () => {
    const originalUrl = window.location.href;
    const scroll = sinon.stub(window, 'scrollTo');
    try {
      window.history.replaceState(window.history.state, '', '#Menu');
      const view = await fixture<GrSettingsView>(
        html`<gr-settings-view></gr-settings-view>`
      );
      await view._testOnly_loadingPromise;
      await view.updateComplete;
      assert.isTrue(scroll.called);
      assert.equal(
        view
          .shadowRoot!.querySelector('a[aria-current="location"]')
          ?.getAttribute('href'),
        '#Menu'
      );
    } finally {
      window.history.replaceState(window.history.state, '', originalUrl);
    }
  });

  test('calls the title-change event', async () => {
    const titleChangedStub = sinon.stub();
    const newElement = document.createElement('gr-settings-view');
    document.addEventListener('title-change', titleChangedStub);

    const div = await fixture(html`<div></div>`);
    div.appendChild(newElement);

    await waitEventLoop();

    assert.isTrue(titleChangedStub.called);
    assert.equal(titleChangedStub.getCall(0).args[0].detail.title, 'Settings');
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

  test('add email does not save invalid', () => {
    const addEmailStub = stubAddAccountEmail(201);
    assert.isFalse(element.addingEmail);
    assert.isNotOk(element.lastSentVerificationEmail);
    element.newEmail = 'invalid email';
    element.handleAddEmailButton();
    assert.isFalse(element.addingEmail);
    assert.isFalse(addEmailStub.called);
    assert.isNotOk(element.lastSentVerificationEmail);
    assert.isFalse(addEmailStub.called);
  });

  test('add email does save valid', async () => {
    const addEmailStub = stubAddAccountEmail(201);
    assert.isFalse(element.addingEmail);
    assert.isNotOk(element.lastSentVerificationEmail);
    element.newEmail = 'valid@email.com';
    element.handleAddEmailButton();
    assert.isTrue(element.addingEmail);
    assert.isTrue(addEmailStub.called);
    assert.isTrue(addEmailStub.called);
    await addEmailStub.lastCall.returnValue;
    assert.isOk(element.lastSentVerificationEmail);
  });

  test('add email does not set last-email if error', async () => {
    const addEmailStub = stubAddAccountEmail(500);
    assert.isNotOk(element.lastSentVerificationEmail);
    element.newEmail = 'valid@email.com';
    element.handleAddEmailButton();
    assert.isTrue(addEmailStub.called);
    await addEmailStub.lastCall.returnValue;
    assert.isNotOk(element.lastSentVerificationEmail);
  });

  test('showHttpAuth', async () => {
    const serverConfig: ServerInfo = {
      ...createServerInfo(),
      auth: {git_basic_auth_policy: 'HTTP'} as AuthInfo,
    };
    element.serverConfig = serverConfig;
    await element.updateComplete;
    assert.isTrue(element.showHttpAuth());
    element.serverConfig.auth.git_basic_auth_policy = 'HTTP_LDAP';
    await element.updateComplete;
    assert.isTrue(element.showHttpAuth());
    element.serverConfig.auth.git_basic_auth_policy = 'LDAP';
    await element.updateComplete;
    assert.isFalse(element.showHttpAuth());
    element.serverConfig.auth.git_basic_auth_policy = 'OAUTH';
    await element.updateComplete;
    assert.isFalse(element.showHttpAuth());
    element.serverConfig = undefined;
    await element.updateComplete;
    assert.isFalse(element.showHttpAuth());
  });

  test('delete account action depends on enable_delete', async () => {
    const deleteAccountButton = () =>
      [...element.shadowRoot!.querySelectorAll('md-outlined-button')].find(
        button => button.textContent?.trim() === 'Delete Account'
      );
    assert.isOk(deleteAccountButton());
    // Servers that don't return the field keep the old behaviour.
    const serverInfo = createServerInfo();
    delete serverInfo.accounts.enable_delete;
    element.serverConfig = serverInfo;
    await element.updateComplete;
    assert.isOk(deleteAccountButton());
    element.serverConfig = {
      ...createServerInfo(),
      accounts: {...serverInfo.accounts, enable_delete: false},
    };
    await element.updateComplete;
    assert.isNotOk(deleteAccountButton());
    assert.isNotOk(
      element.shadowRoot!.querySelector('#confirm-account-deletion')
    );
  });

  suite('when email verification token is provided', () => {
    let resolveConfirm: (
      value: string | PromiseLike<string | null> | null
    ) => void;
    let confirmEmailStub: sinon.SinonStub;

    setup(() => {
      confirmEmailStub = stubRestApi('confirmEmail').returns(
        new Promise(resolve => {
          resolveConfirm = resolve;
        })
      );
      element.emailToken = 'foo';
      element.confirmEmail();
    });

    test('it is used to confirm email via rest API', () => {
      assert.isTrue(confirmEmailStub.calledOnce);
      assert.isTrue(confirmEmailStub.calledWith('foo'));
    });

    test('show-alert is fired when email is confirmed', async () => {
      const dispatchEventSpy = sinon.spy(element, 'dispatchEvent');
      resolveConfirm('bar');
      await element._testOnly_loadingPromise;
      assert.equal(
        (dispatchEventSpy.lastCall.args[0] as CustomEvent).type,
        'show-alert'
      );
      assert.deepEqual(
        (dispatchEventSpy.lastCall.args[0] as CustomEvent).detail,
        {message: 'bar', showDismiss: true}
      );
    });
  });

  for (const {editGpgKeys, enableSignedPush, visible} of [
    {editGpgKeys: true, enableSignedPush: true, visible: true},
    {editGpgKeys: undefined, enableSignedPush: false, visible: false},
    {editGpgKeys: undefined, enableSignedPush: true, visible: false},
  ]) {
    test(`GPG keys with edit_gpg_keys=${editGpgKeys} and enable_signed_push=${enableSignedPush}`, async () => {
      if (editGpgKeys) {
        config.gerrit.edit_gpg_keys = editGpgKeys;
      } else {
        delete config.gerrit.edit_gpg_keys;
      }
      config.receive = {enable_signed_push: enableSignedPush};
      const getKeysStub = stubRestApi('getAccountGPGKeys').resolves({});
      element.remove();
      element = await fixture(html`<gr-settings-view></gr-settings-view>`);
      await element._testOnly_loadingPromise;
      await element.updateComplete;
      assert.equal(
        !!element.shadowRoot!.querySelector('a[href="#GPGKeys"]'),
        visible
      );
      assert.equal(!!element.shadowRoot!.querySelector('#GPGKeys'), visible);
      assert.equal(
        !!element.shadowRoot!.querySelector('gr-gpg-editor'),
        visible
      );
      assert.equal(getKeysStub.callCount, visible ? 1 : 0);
    });
  }

  test('account deletion dialog matches Account State and cancels safely', async () => {
    const deleteStub = sinon
      .stub(element.accountInfo, 'delete')
      .resolves(new Response(null, {status: 204}));
    element.shadowRoot!.querySelector<HTMLElement>('.delete-account')!.click();
    await element.updateComplete;
    const dialog = element.shadowRoot!.querySelector<HTMLDialogElement>(
      '#confirm-account-deletion'
    )!;
    const cancel = dialog.querySelector<HTMLElement>(
      '#cancel-account-deletion'
    )!;
    assert.isTrue(dialog.open);
    assert.isTrue(cancel.hasAttribute('autofocus'));
    assert.equal(dialog.querySelector('h2')!.textContent, 'Delete account?');
    assert.isNull(
      dialog.querySelector('.dialogHeader #delete-account-warning')
    );
    const warnings = dialog.querySelectorAll(
      '.dialogBody #delete-account-warning > li'
    );
    assert.deepEqual(
      Array.from(warnings, warning => warning.textContent?.trim()),
      [
        'Deleting your account is not reversible.',
        'Deleting your account will not delete your changes.',
      ]
    );
    // Check the original warnings are visible list items, not just DOM text.
    for (const warning of warnings) {
      const style = getComputedStyle(warning);
      assert.equal(style.display, 'list-item');
      assert.equal(style.listStyleType, 'disc');
      assert.equal(style.visibility, 'visible');
      assert.isAbove(warning.getBoundingClientRect().height, 0);
      assert.isAbove(warning.getBoundingClientRect().width, 0);
    }
    assert.equal(
      dialog.getAttribute('aria-describedby'),
      'delete-account-description'
    );
    assert.equal(
      getComputedStyle(dialog.querySelector('header')!).backgroundColor,
      getComputedStyle(
        element.shadowRoot!.querySelector('.account-state-header')!
      ).backgroundColor
    );
    cancel.click();
    assert.isFalse(dialog.open);
    assert.isFalse(deleteStub.called);
  });

  test('failed account deletion keeps the dialog open', async () => {
    const response = mockPromise<Response>();
    const deleteStub = sinon
      .stub(element.accountInfo, 'delete')
      .returns(response);
    const trigger = queryAndAssert<MdOutlinedButton>(
      element,
      '.delete-account'
    );
    const dialog = queryAndAssert<HTMLDialogElement>(
      element,
      '#confirm-account-deletion'
    );
    const confirm = dialog.querySelector<MdOutlinedButton>(
      '#delete-account-confirm'
    )!;

    try {
      await trigger.updateComplete;
      trigger.click();
      await element.updateComplete;
      await confirm.updateComplete;
      assert.isTrue(dialog.open);
      assert.isFalse(confirm.disabled);

      // Click the native button to exercise its normal activation behavior.
      queryAndAssert<HTMLButtonElement>(confirm, 'button').click();
      assert.isTrue(deleteStub.calledOnce);
      assert.isTrue(element.isDeletingAccount);
      await element.updateComplete;
      await confirm.updateComplete;
      assert.isTrue(confirm.disabled);

      response.resolve(new Response(null, {status: 403}));
      await response;
      await element.updateComplete;
      await confirm.updateComplete;
      assert.isFalse(element.isDeletingAccount);
      assert.isTrue(dialog.open);
      assert.isFalse(confirm.disabled);
      assert.isTrue(deleteStub.calledOnce);
    } finally {
      response.resolve(new Response(null, {status: 403}));
      await response;
      if (dialog.open) dialog.close();
    }
  });

  test('profile heading shows and clears the unsaved marker', async () => {
    const heading = element.shadowRoot!.querySelector<HTMLElement>('#Profile')!;
    for (const value of [true, false]) {
      element.accountInfo.dispatchEvent(
        new CustomEvent('unsaved-changes-changed', {
          detail: {value},
        })
      );
      await element.updateComplete;
      const marker = heading.querySelector<HTMLElement>('.unsaved-marker');
      assert.equal(!!marker, value);
      if (marker) {
        assert.equal(marker.textContent?.trim(), '*');
        assert.isAbove(marker.getBoundingClientRect().width, 0);
      }
    }
  });
});
