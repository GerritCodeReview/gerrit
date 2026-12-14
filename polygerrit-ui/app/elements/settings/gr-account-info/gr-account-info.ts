/**
 * @license
 * Copyright 2016 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../shared/gr-date-formatter/gr-date-formatter';
import '../../../styles/gr-form-styles';
import '../../../styles/shared-styles';
import '../../shared/gr-hovercard-account/gr-hovercard-account-contents';
import '../../shared/gr-avatar/gr-avatar';
import '../../shared/gr-icon/gr-icon';
import '../../plugins/gr-endpoint-decorator/gr-endpoint-decorator';
import '../../shared/gr-tooltip-content/gr-tooltip-content';
import {AccountDetailInfo, ServerInfo} from '../../../types/common';
import {EditableAccountField} from '../../../constants/constants';
import {getAppContext} from '../../../services/app-context';
import {fire} from '../../../utils/event-util';
import {css, html, LitElement, nothing, PropertyValues} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {sharedStyles} from '../../../styles/shared-styles';
import {when} from 'lit/directives/when.js';
import {ValueChangedEvent} from '../../../types/events';
import {formStyles} from '../../../styles/form-styles';
import {getDocUrl} from '../../../utils/url-util';
import {subscribe} from '../../lit/subscription-controller';
import {resolve} from '../../../models/dependency';
import {configModelToken} from '../../../models/config/config-model';
import '@material/web/button/outlined-button';
import '@material/web/textfield/outlined-text-field';
import {MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import {materialStyles} from '../../../styles/gr-material-styles';
import {getUserName} from '../../../utils/display-name-util';

const PROFILE_PRIVACY_NOTICE =
  'All profile fields above may be publicly displayed to others, including ' +
  'on changes you are associated with, as well as in search and ' +
  'autocompletion.';

// Keep the fallback avatar consistent with gr-account-dropdown.
const AVATAR_COLORS = [
  '#283593',
  '#00695c',
  '#c62828',
  '#6a1b9a',
  '#1565c0',
  '#2e7d32',
  '#d84315',
  '#37474f',
  '#00838f',
  '#4e342e',
  '#4527a0',
];

@customElement('gr-account-info')
export class GrAccountInfo extends LitElement {
  // private but used in test
  @state() nameMutable?: boolean;

  @property({type: Boolean}) hasUnsavedChanges = false;

  // private but used in test
  @property({type: Boolean}) hasNameChange = false;

  // private but used in test
  @property({type: Boolean}) hasUsernameChange = false;

  // private but used in test
  @property({type: Boolean}) hasDisplayNameChange = false;

  // private but used in test
  @property({type: Boolean}) hasStatusChange = false;

  // private but used in test
  @state() loading = false;

  @state() private saving = false;

  // private but used in test
  @state() account?: AccountDetailInfo;

  // Keep the saved values separate from the editable account preview.
  private savedAccount?: AccountDetailInfo;

  // private but used in test
  @state() serverConfig?: ServerInfo;

  // private but used in test
  @state() username?: string;

  @state() private avatarChangeUrl = '';

  @state() private docsBaseUrl = '';

  private readonly restApiService = getAppContext().restApiService;

  private readonly getConfigModel = resolve(this, configModelToken);

  constructor() {
    super();
    subscribe(
      this,
      () => this.getConfigModel().docsBaseUrl$,
      docsBaseUrl => (this.docsBaseUrl = docsBaseUrl)
    );
  }

  override willUpdate(changedProperties: PropertyValues) {
    if (changedProperties.has('serverConfig')) {
      this.nameMutable = this.computeNameMutable();
    }

    if (
      changedProperties.has('hasNameChange') ||
      changedProperties.has('hasUsernameChange') ||
      changedProperties.has('hasStatusChange') ||
      changedProperties.has('hasDisplayNameChange')
    ) {
      this.hasUnsavedChanges = this.computeHasUnsavedChanges();
    }
    if (changedProperties.has('hasUnsavedChanges')) {
      fire(this, 'unsaved-changes-changed', {
        value: this.hasUnsavedChanges,
      });
    }
  }

  static override get styles() {
    return [
      materialStyles,
      sharedStyles,
      formStyles,
      css`
        :host {
          display: block;
          min-width: 0;
          container-type: inline-size;
        }
        .profile-grid,
        .profile-fields {
          display: grid;
          gap: 22px;
          min-width: 0;
        }
        .profile-summary {
          min-width: 0;
        }
        .account-details {
          border: 1px solid var(--border-color);
          border-radius: 10px;
          overflow: hidden;
          min-width: 0;
        }
        .profile-banner {
          display: grid;
          grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
          align-items: center;
          gap: 24px;
          padding: 14px 20px 20px;
          background: var(
            --settings-profile-background,
            var(--selected-background)
          );
          min-width: 0;
        }
        .profile-person {
          display: flex;
          align-items: flex-start;
          gap: 18px;
          min-width: 0;
        }
        .profile-avatar {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
          flex: none;
          max-width: 100%;
          min-width: 0;
        }
        .profile-avatar gr-avatar,
        .profile-avatar .generated-avatar {
          width: 64px;
          height: 64px;
        }
        .generated-avatar {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          color: white;
          font-size: 30px;
          font-weight: var(--font-weight-medium);
          line-height: 1;
        }
        .profile-identity {
          display: grid;
          gap: 4px;
          min-width: 0;
          padding-top: 12px;
          overflow-wrap: anywhere;
        }
        .profile-identity strong {
          font-size: 20px;
          line-height: 1.3;
        }
        .profile-identity span {
          color: var(--deemphasized-text-color);
        }
        .account-metadata {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 16px;
          padding-inline-start: 24px;
          border-inline-start: 1px solid var(--border-color);
          min-width: 0;
        }
        .profile-fields section {
          display: grid;
          gap: 4px;
          margin: 0;
          min-width: 0;
        }
        .profile-fields .title,
        .profile-fields .value {
          width: auto;
          min-width: 0;
          padding: 0;
          overflow-wrap: anywhere;
        }
        .metadata .title {
          color: var(--deemphasized-text-color);
          font-size: var(--font-size-small);
        }
        .metadata .value {
          font-weight: var(--font-weight-medium);
        }
        #usernameSection {
          padding: 12px 14px;
          border-top: 1px solid var(--border-color);
          background: var(--background-color-primary);
        }
        #usernameSection md-outlined-text-field {
          max-width: 21rem;
          margin-block: 6px;
        }
        .read-only-heading,
        .read-only-value {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: var(--spacing-s);
          min-width: 0;
        }
        .read-only-heading gr-icon {
          color: var(--deemphasized-text-color);
          --gr-icon-size: 18px;
          flex: none;
        }
        .username-help,
        .read-only-help {
          color: var(--deemphasized-text-color);
          font-size: var(--font-size-small);
          margin: 0;
        }
        .username-help {
          display: flex;
          align-items: flex-start;
          gap: 6px;
        }
        .username-help gr-icon {
          color: var(--link-color);
          --gr-icon-size: 16px;
          flex: none;
        }
        .unset-value {
          color: var(--deemphasized-text-color);
        }
        .public-fields {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          align-items: start;
          gap: 16px;
        }
        .public-fields h3,
        .public-fields section:last-child {
          grid-column: 1 / -1;
        }
        h3 {
          font-size: var(--font-size-normal);
          margin: 0;
        }
        #nameSection.metadata {
          box-sizing: border-box;
          min-height: 62px;
          padding: 10px 12px;
          background: var(
            --settings-card-header-background,
            var(--background-color-secondary)
          );
          border: 1px solid var(--border-color);
          border-radius: 6px;
        }
        .public-fields md-outlined-text-field,
        #usernameSection md-outlined-text-field {
          width: 100%;
          min-width: 0;
          box-sizing: border-box;
          --md-outlined-text-field-container-shape: 6px;
          --md-outlined-field-top-space: 12px;
          --md-outlined-field-bottom-space: 12px;
          --md-outlined-field-leading-space: 12px;
          --md-outlined-field-trailing-space: 12px;
          --md-outlined-text-field-input-text-font: var(--font-family);
          --md-outlined-text-field-input-text-size: var(--font-size-normal);
          --md-outlined-text-field-input-text-line-height: var(
            --line-height-normal
          );
        }
        .profile-avatar-action {
          background: var(--background-color-primary);
          border-radius: 6px;
          --md-outlined-button-container-shape: 6px;
          --md-outlined-button-container-height: 36px;
          --md-outlined-button-leading-space: 12px;
          --md-outlined-button-trailing-space: 12px;
          --md-outlined-button-with-leading-icon-leading-space: 12px;
          --md-outlined-button-with-leading-icon-trailing-space: 12px;
          --md-outlined-button-icon-size: 18px;
          --md-sys-typescale-label-large-font: var(--font-family);
        }
        .profile-avatar-action gr-icon {
          --gr-icon-size: 18px;
        }
        .privacy-note {
          color: var(--deemphasized-text-color);
          display: flex;
          align-items: flex-start;
          gap: var(--spacing-s);
          padding: var(--spacing-m);
          margin: 0;
          border-radius: 8px;
          background: var(
            --settings-note-background,
            var(--background-color-secondary)
          );
          overflow-wrap: anywhere;
        }
        .privacy-note gr-icon {
          color: var(--link-color);
          flex: none;
          --gr-icon-size: 18px;
        }
        .privacy-note a {
          display: inline-block;
          margin-top: var(--spacing-xs);
        }
        .account-preview {
          display: flex;
          flex-direction: column;
          gap: 12px;
          min-width: 0;
        }
        .preview-heading {
          font-weight: var(--font-weight-bold);
        }
        .preview-card {
          display: flex;
          flex-direction: column;
          width: 24rem;
          max-width: 100%;
          box-sizing: border-box;
          min-width: 0;
          border: 1px solid var(--border-color);
          border-radius: var(--border-radius);
          background: var(--dialog-background-color);
          box-shadow: var(--elevation-level-5);
          overflow-x: auto;
          overflow-wrap: anywhere;
        }
        @container (max-width: 38rem) {
          .profile-banner {
            grid-template-columns: minmax(0, 1fr);
            gap: 12px;
            padding: 12px 14px;
          }
          .account-metadata {
            padding: 12px 0 0;
            border-inline-start: 0;
            border-top: 1px solid var(--border-color);
          }
          .public-fields {
            grid-template-columns: minmax(0, 1fr);
          }
          #usernameSection md-outlined-text-field {
            max-width: none;
          }
        }
        @container (max-width: 18rem) {
          .profile-person {
            flex-wrap: wrap;
          }
        }
        @media (max-width: 53em) {
          .profile-avatar-action {
            --md-outlined-button-container-height: 44px;
          }
        }
      `,
    ];
  }

  override render() {
    if (!this.account || this.loading) return nothing;
    const profileName =
      this.account.name?.trim() ||
      this.account.display_name?.trim() ||
      getUserName(this.serverConfig, this.account);
    return html`
      <div class="gr-form-styles">
        <gr-endpoint-decorator name="profile"></gr-endpoint-decorator>
        <div class="profile-grid">
          <div class="profile-fields">
            <div class="account-details">
              <div class="profile-banner">
                <div class="profile-person">
                  ${this.renderProfileAvatar(this.account)}
                  <div class="profile-identity">
                    <strong>${profileName}</strong>
                    <span>${this.account.email || 'No email address'}</span>
                  </div>
                </div>
                <div class="account-metadata">
                  ${this.renderAccountDetails(this.account)}
                </div>
              </div>
              ${this.renderUsername()}
            </div>
            <div class="public-fields">
              <h3>Public profile</h3>
              ${this.renderName()} ${this.renderDisplayName()}
              ${this.renderAboutMe()}
            </div>
          </div>
          <div class="privacy-note">
            <gr-icon icon="info" aria-hidden="true"></gr-icon>
            <div>
              ${PROFILE_PRIVACY_NOTICE}
              <div>
                <a href=${getDocUrl(this.docsBaseUrl, 'user-privacy.html')}>
                  Learn more
                </a>
              </div>
            </div>
          </div>
          <div class="profile-summary">
            ${this.renderAccountPreview(this.account)}
          </div>
        </div>
      </div>
    `;
  }

  private renderProfileAvatar(account: AccountDetailInfo) {
    return html`
      <div class="profile-avatar">
        ${this.renderAvatar(account)}
        ${when(
          this.avatarChangeUrl,
          () => html`
            <md-outlined-button
              class="profile-avatar-action"
              href=${this.avatarChangeUrl}
              has-icon
            >
              <gr-icon
                slot="icon"
                icon="photo_camera"
                aria-hidden="true"
              ></gr-icon>
              Change avatar
            </md-outlined-button>
          `
        )}
      </div>
    `;
  }

  private renderAccountDetails(account: AccountDetailInfo) {
    return html`
      <section class="metadata">
        <span class="title">Account ID</span>
        <span class="value">${account._account_id}</span>
      </section>
      <section class="metadata">
        <span class="title">Registered</span>
        <span class="value">
          <gr-date-formatter
            withTooltip
            .dateStr=${account.registered_on}
          ></gr-date-formatter>
        </span>
      </section>
    `;
  }

  private renderUsername() {
    const editable = this.computeUsernameEditable();
    const username = this.username?.trim() ? this.username : undefined;
    return html`
      <section id="usernameSection" class=${editable ? nothing : 'metadata'}>
        ${editable
          ? html`
              <span class="value">
                <md-outlined-text-field
                  id="usernameInput"
                  class="showBlueFocusBorder"
                  label="Username"
                  aria-label="Username"
                  placeholder="Enter username"
                  ?disabled=${this.saving}
                  @keydown=${this.handleKeydown}
                  .value=${this.username ?? ''}
                  @input=${(e: InputEvent) => {
                    const target = e.target as MdOutlinedTextField;
                    if (this.username === target.value) return;
                    this.username = target.value;
                    this.updateChangeFlags();
                  }}
                ></md-outlined-text-field>
              </span>
              <p class="username-help">
                <gr-icon icon="info" aria-hidden="true"></gr-icon>
                You can only set your username once.
              </p>
            `
          : html`
              <div class="read-only-heading">
                <span class="title">Username</span>
                <gr-icon icon="lock" aria-hidden="true"></gr-icon>
              </div>
              <span class=${username ? 'value' : 'value unset-value'}
                >${username || 'Not set'}</span
              >
              <p class="username-help">
                ${username
                  ? 'Your username is permanent.'
                  : 'This account cannot set a username.'}
              </p>
            `}
      </section>
    `;
  }

  private renderName() {
    const fullName = this.account?.name;
    const name = fullName?.trim() ? fullName : undefined;
    return html`
      <section
        id="nameSection"
        class=${this.nameMutable ? nothing : 'metadata'}
      >
        ${this.nameMutable
          ? html`
              <span class="value">
                <md-outlined-text-field
                  id="nameInput"
                  label="Full name"
                  aria-label="Full name"
                  placeholder="Enter full name"
                  class="showBlueFocusBorder"
                  ?disabled=${this.saving}
                  @keydown=${this.handleKeydown}
                  .value=${this.account?.name ?? ''}
                  @input=${(e: InputEvent) => {
                    const target = e.target as MdOutlinedTextField;
                    const oldAccount = this.account;
                    if (!oldAccount || oldAccount.name === target.value) return;
                    this.account = {...oldAccount, name: target.value};
                    this.updateChangeFlags();
                  }}
                ></md-outlined-text-field>
              </span>
            `
          : html`
              <div class="read-only-heading">
                <span class="title">Full name</span>
                <gr-icon icon="lock" aria-hidden="true"></gr-icon>
              </div>
              <div class="read-only-value">
                <span class=${name ? 'value' : 'value unset-value'}
                  >${name || 'Not provided'}</span
                >
                <span class="read-only-help">Not editable</span>
              </div>
            `}
      </section>
    `;
  }

  private renderDisplayName() {
    return html`
      <section>
        <span class="value">
          <md-outlined-text-field
            id="displayNameInput"
            label="Display name"
            aria-label="Display name"
            class="showBlueFocusBorder"
            ?disabled=${this.saving}
            @keydown=${this.handleKeydown}
            .value=${this.account?.display_name ?? ''}
            @input=${(e: InputEvent) => {
              const target = e.target as HTMLInputElement;
              const oldAccount = this.account;
              if (!oldAccount || oldAccount.display_name === target.value) {
                return;
              }
              this.account = {...oldAccount, display_name: target.value};
              this.updateChangeFlags();
            }}
          ></md-outlined-text-field>
        </span>
      </section>
    `;
  }

  private renderAboutMe() {
    return html`
      <section>
        <span class="value">
          <md-outlined-text-field
            id="statusInput"
            class="showBlueFocusBorder"
            type="textarea"
            rows="2"
            label="About me (e.g. employer)"
            aria-label="About me (e.g. employer)"
            ?disabled=${this.saving}
            maxlength="140"
            .value=${this.account?.status ?? ''}
            @input=${(e: InputEvent) => {
              const oldAccount = this.account;
              const value = (e.target as MdOutlinedTextField).value;
              if (!oldAccount || oldAccount.status === value) return;
              this.account = {...oldAccount, status: value};
              this.updateChangeFlags();
            }}
          ></md-outlined-text-field>
        </span>
      </section>
    `;
  }

  private renderAccountPreview(account: AccountDetailInfo) {
    return html`
      <aside class="account-preview" aria-label="Account preview">
        <div class="preview-heading">
          <gr-tooltip-content
            title="This is how you appear to others"
            has-tooltip
            show-icon
          >
            Account preview
          </gr-tooltip-content>
        </div>
        <div class="preview-card">
          <gr-hovercard-account-contents
            .account=${account}
          ></gr-hovercard-account-contents>
        </div>
      </aside>
    `;
  }

  private renderAvatar(account: AccountDetailInfo) {
    if (this.serverConfig?.plugin?.has_avatars && account.avatars?.length) {
      return html` <gr-avatar
        .account=${account}
        .imageSize=${128}
        aria-hidden="true"
      ></gr-avatar>`;
    }
    const name = getUserName(this.serverConfig, account);
    const initial = Array.from(name.trim())[0]?.toLocaleUpperCase() || '?';
    const normalizedName = name.trim().toLowerCase();
    let hash = 0;
    for (let i = 0; i < normalizedName.length; i++) {
      hash = (hash * 31 + normalizedName.charCodeAt(i)) | 0;
    }
    const color = AVATAR_COLORS[(hash >>> 0) % AVATAR_COLORS.length];
    return html` <span
      class="generated-avatar"
      style="background-color: ${color}"
      aria-hidden="true"
      >${initial}</span
    >`;
  }

  loadData() {
    const promises = [];

    this.loading = true;

    promises.push(
      this.restApiService.getConfig().then(config => {
        this.serverConfig = config;
      })
    );

    this.restApiService.invalidateAccountsDetailCache();

    promises.push(
      this.restApiService.getAccount().then(account => {
        if (!account) return;
        this.savedAccount = {...account};
        // Provide a predefined value for username without modifying the cache.
        this.account = {...account, username: account.username ?? ''};
        this.username = this.account.username;
        this.updateChangeFlags();
      })
    );

    promises.push(
      this.restApiService.getAvatarChangeUrl().then(url => {
        this.avatarChangeUrl = url || '';
      })
    );

    return Promise.all(promises).then(() => {
      this.loading = false;
    });
  }

  async save() {
    if (!this.computeHasUnsavedChanges() || this.saving) return;

    this.saving = true;
    try {
      // Set only the fields that have changed.
      // Must be done in sequence to avoid race conditions (@see Issue 5721)
      await this.maybeSetName();
      await this.maybeSetUsername();
      await this.maybeSetDisplayName();
      await this.maybeSetStatus();

      // The REST service updates its account cache after successful writes.
      // Read it back instead of assuming all attempted changes were saved.
      const savedAccount = await this.restApiService.getAccount();
      if (!savedAccount || !this.account) return;
      this.savedAccount = {...savedAccount};
      // Once a username has been set it is no longer editable.
      if (savedAccount.username) {
        this.username = savedAccount.username;
        this.account = {...this.account, username: savedAccount.username};
      }
      this.updateChangeFlags();
      fire(this, 'account-detail-update', {});
    } finally {
      this.saving = false;
    }
  }

  delete() {
    return this.restApiService.deleteAccount();
  }

  private maybeSetName() {
    // Note that we are intentionally not acting on this._account.name being the
    // empty string (which is falsy).
    return this.hasNameChange && this.nameMutable && this.account?.name
      ? this.restApiService.setAccountName(this.account.name)
      : Promise.resolve();
  }

  private maybeSetUsername() {
    // Note that we are intentionally not acting on this._username being the
    // empty string (which is falsy).
    return this.hasUsernameChange &&
      this.computeUsernameEditable() &&
      this.username
      ? this.restApiService.setAccountUsername(this.username)
      : Promise.resolve();
  }

  private maybeSetDisplayName() {
    return this.hasDisplayNameChange && this.account?.display_name !== undefined
      ? this.restApiService.setAccountDisplayName(this.account.display_name)
      : Promise.resolve();
  }

  private maybeSetStatus() {
    return this.hasStatusChange && this.account?.status !== undefined
      ? this.restApiService.setAccountStatus(this.account.status)
      : Promise.resolve();
  }

  private updateChangeFlags() {
    if (!this.account || !this.savedAccount) return;
    this.hasNameChange =
      (this.account.name ?? '') !== (this.savedAccount.name ?? '');
    this.hasUsernameChange =
      (this.username ?? '') !== (this.savedAccount.username ?? '');
    this.hasDisplayNameChange =
      (this.account.display_name ?? '') !==
      (this.savedAccount.display_name ?? '');
    this.hasStatusChange =
      (this.account.status ?? '') !== (this.savedAccount.status ?? '');
  }

  private computeHasUnsavedChanges() {
    return (
      this.hasNameChange ||
      this.hasUsernameChange ||
      this.hasStatusChange ||
      this.hasDisplayNameChange
    );
  }

  // private but used in test
  computeUsernameEditable() {
    return (
      !!this.serverConfig?.auth.editable_account_fields.includes(
        EditableAccountField.USER_NAME
      ) && !this.account?.username
    );
  }

  private computeNameMutable() {
    return !!this.serverConfig?.auth.editable_account_fields.includes(
      EditableAccountField.FULL_NAME
    );
  }

  private handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter') {
      e.stopPropagation();
      this.save();
    }
  }
}

declare global {
  interface HTMLElementEventMap {
    'unsaved-changes-changed': ValueChangedEvent<boolean>;
    /** Fired when account details are changed. */
    'account-detail-update': CustomEvent<{}>;
  }
  interface HTMLElementTagNameMap {
    'gr-account-info': GrAccountInfo;
  }
}
