/**
 * @license
 * Copyright 2016 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../shared/gr-date-formatter/gr-date-formatter';
import '../../../styles/gr-form-styles';
import '../../../styles/shared-styles';
import '../../shared/gr-account-label/gr-account-label';
import '../../shared/gr-avatar/gr-avatar';
import '../../shared/gr-copy-clipboard/gr-copy-clipboard';
import '../../shared/gr-icon/gr-icon';
import '../../plugins/gr-endpoint-decorator/gr-endpoint-decorator';
import '../../plugins/gr-endpoint-param/gr-endpoint-param';
import '../../shared/gr-tooltip-content/gr-tooltip-content';
import {AccountDetailInfo, ServerInfo} from '../../../types/common';
import {EditableAccountField} from '../../../constants/constants';
import {getAppContext} from '../../../services/app-context';
import {fire} from '../../../utils/event-util';
import {css, html, LitElement, nothing, PropertyValues} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {sharedStyles} from '../../../styles/shared-styles';
import {grFormStyles} from '../../../styles/gr-form-styles';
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
import {getDisplayName, getUserName} from '../../../utils/display-name-util';
import {isAccountEmailOnly} from '../../../utils/account-util';
import {createSearchUrl} from '../../../models/views/search';
import {
  createDashboardUrl,
  DashboardType,
} from '../../../models/views/dashboard';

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
      grFormStyles,
      formStyles,
      css`
        :host {
          display: block;
          min-width: 0;
          container-type: inline-size;
        }
        .profile-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
          align-items: stretch;
          gap: var(--spacing-xl);
        }
        .profile-fields,
        .profile-summary {
          min-width: 0;
        }
        .profile-summary {
          border-inline-start: 1px solid var(--border-color);
          padding-inline-start: var(--spacing-xl);
          display: flex;
          flex-direction: column;
          gap: var(--spacing-l);
        }
        .account-metadata {
          margin-bottom: var(--spacing-l);
        }
        .profile-fields section {
          display: grid;
          grid-template-columns: minmax(0, 1fr);
          align-items: start;
          gap: var(--spacing-xs);
          min-height: 0;
          margin: 0 0 var(--spacing-m);
        }
        .account-metadata section.metadata {
          grid-template-columns: minmax(6em, 1fr) minmax(0, 2fr);
          align-items: baseline;
          gap: var(--spacing-m);
          margin-bottom: var(--spacing-s);
        }
        .account-metadata section:last-child,
        .profile-fields section:last-child {
          margin-bottom: 0;
        }
        .profile-fields .title {
          width: auto;
          padding: 0;
          color: var(--primary-text-color);
          font-weight: var(--font-weight-medium);
        }
        .profile-fields .value {
          display: block;
          width: 100%;
          min-width: 0;
          overflow-wrap: anywhere;
        }
        .profile-fields md-outlined-text-field {
          width: 100%;
          max-width: 100%;
          box-sizing: border-box;
          --md-outlined-text-field-container-shape: 6px;
          --md-outlined-field-top-space: 6px;
          --md-outlined-field-bottom-space: 6px;
          --md-outlined-text-field-input-text-font: var(--font-family);
          --md-outlined-text-field-input-text-size: var(--font-size-normal);
          --md-outlined-text-field-input-text-line-height: var(--line-height-normal);
        }
        .account-preview {
          display: flex;
          flex-direction: column;
          gap: var(--spacing-s);
          min-width: 0;
        }
        .preview-card {
          display: flex;
          flex-direction: column;
          gap: var(--spacing-m);
          min-width: 0;
          padding: var(--spacing-l);
          border: 1px solid var(--border-color);
          border-radius: 8px;
          background: var(--background-color-secondary);
          overflow-wrap: anywhere;
        }
        .preview-heading {
          font-weight: var(--font-weight-bold);
        }
        .preview-identity {
          display: flex;
          align-items: center;
          gap: var(--spacing-m);
        }
        .preview-identity gr-avatar,
        .generated-avatar {
          width: 48px;
          height: 48px;
          flex: none;
        }
        .generated-avatar {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          color: white;
          font-size: 20px;
          font-weight: var(--font-weight-medium);
          line-height: 1;
        }
        .preview-name {
          min-width: 0;
          flex: 1;
        }
        .preview-name gr-account-label {
          display: block;
          max-width: 100%;
          --account-max-length: 100%;
        }
        .preview-name gr-account-label::part(gr-account-label-text) {
          font-weight: var(--font-weight-bold);
          white-space: normal;
          overflow-wrap: anywhere;
        }
        .preview-secondary,
        .preview-details .detail-label {
          color: var(--deemphasized-text-color);
        }
        .preview-email {
          display: flex;
          align-items: center;
          gap: var(--spacing-xs);
          min-width: 0;
          margin-top: var(--spacing-xs);
          color: var(--deemphasized-text-color);
        }
        .preview-email span {
          min-width: 0;
          overflow-wrap: anywhere;
        }
        .preview-email gr-copy-clipboard {
          flex: none;
        }
        .preview-details {
          display: flex;
          flex-direction: column;
          gap: var(--spacing-xs);
        }
        .preview-details .preview-status {
          white-space: pre-wrap;
        }
        .preview-links {
          border-top: 1px solid var(--border-color);
          padding-top: var(--spacing-m);
        }
        .preview-actions {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: flex-start;
          gap: var(--spacing-s);
        }
        .preview-actions md-outlined-button {
          max-width: 100%;
          --md-sys-color-primary: var(--link-color);
          --md-outlined-button-label-text-color: var(--link-color);
          --md-outlined-button-icon-color: var(--link-color);
          --md-outlined-button-outline-color: var(--border-color);
          --md-outlined-button-container-shape: 6px;
          --md-outlined-button-container-height: 36px;
          --md-outlined-button-leading-space: 12px;
          --md-outlined-button-trailing-space: 12px;
          --md-outlined-button-with-leading-icon-leading-space: 12px;
          --md-outlined-button-with-leading-icon-trailing-space: 12px;
          --md-outlined-button-icon-size: 18px;
          --md-sys-typescale-label-large-font: var(--font-family);
        }
        .preview-actions gr-icon {
          --gr-icon-size: 18px;
        }
        .privacy-note {
          color: var(--deemphasized-text-color);
          margin: var(--spacing-l) 0 0;
          overflow-wrap: anywhere;
        }
        @container (max-width: 42em) {
          .profile-grid {
            grid-template-columns: minmax(0, 1fr);
            gap: var(--spacing-l);
          }
          .profile-summary {
            border-inline-start: 0;
            padding-inline-start: 0;
            border-top: 1px solid var(--border-color);
            padding-top: var(--spacing-l);
          }
        }
        @media only screen and (max-width: 53em) {
          .preview-actions md-outlined-button {
            --md-outlined-button-container-height: 44px;
          }
          .profile-grid {
            grid-template-columns: minmax(0, 1fr);
          }
          .profile-summary {
            border-inline-start: 0;
            padding-inline-start: 0;
            border-top: 1px solid var(--border-color);
            padding-top: var(--spacing-l);
          }
          .profile-fields md-outlined-text-field {
            --md-outlined-field-top-space: 10px;
            --md-outlined-field-bottom-space: 10px;
          }
        }
      `,
    ];
  }

  override render() {
    if (!this.account || this.loading) return nothing;
    return html`
      <div class="gr-form-styles">
        <gr-endpoint-decorator name="profile"></gr-endpoint-decorator>
        <div class="profile-grid">
          <div class="profile-fields">
            <div class="account-metadata">
              ${this.renderAccountDetails(this.account)}
              ${this.renderUsername()}
            </div>
            ${this.renderName()}
            ${this.renderDisplayName()}
            ${this.renderAboutMe()}
          </div>
          <div class="profile-summary">
            ${this.renderAccountPreview(this.account)}
          </div>
        </div>
        <p class="privacy-note">
          All profile fields above may be publicly displayed to others, including
          on changes you are associated with, as well as in search and
          autocompletion.
          <a href=${getDocUrl(this.docsBaseUrl, 'user-privacy.html')}
            >Learn more</a
          >
        </p>
      </div>
    `;
  }

  private renderAccountDetails(account: AccountDetailInfo) {
    return html`
      <section class="metadata">
        <span class="title">ID</span>
        <span class="value">${account._account_id}</span>
      </section>
      <section class="metadata">
        <span class="title">Email</span>
        <span class="value">${account.email}</span>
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
    return html`
      <section id="usernameSection" class=${editable ? nothing : 'metadata'}>
        <span class="title">Username</span>
        ${when(
          editable,
          () => html`            <span class="value">
              <md-outlined-text-field
                id="usernameInput"
                class="showBlueFocusBorder"
                aria-label="Username"
                ?disabled=${this.saving}
                @keydown=${this.handleKeydown}
                .value=${this.username ?? ''}
                @input=${(e: InputEvent) => {
                  const target = e.target as HTMLInputElement;
                  if (this.username === target.value) return;
                  this.username = target.value;
                  this.updateChangeFlags();
                }}
              ></md-outlined-text-field>
            </span>`,
          () => html`<span class="value">${this.username}</span>`
        )}
      </section>
    `;
  }

  private renderName() {
    return html`
      <section
        id="nameSection"
        class=${this.nameMutable ? nothing : 'metadata'}
      >
        <label class="title" for="nameInput">Full name</label>
        ${when(
          this.nameMutable,
          () => html`            <span class="value">
              <md-outlined-text-field
                id="nameInput"
                aria-label="Full name"
                class="showBlueFocusBorder"
                ?disabled=${this.saving}
                @keydown=${this.handleKeydown}
                .value=${this.account?.name ?? ''}
                @input=${(e: InputEvent) => {
                  const target = e.target as HTMLInputElement;
                  const oldAccount = this.account;
                  if (!oldAccount || oldAccount.name === target.value) return;
                  this.account = {...oldAccount, name: target.value};
                  this.updateChangeFlags();
                }}
              ></md-outlined-text-field>
            </span>`,
          () => html`<span class="value">${this.account?.name}</span>`
        )}
      </section>
    `;
  }

  private renderDisplayName() {
    return html`
      <section>
        <label class="title" for="displayNameInput">Display name</label>
        <span class="value">
          <md-outlined-text-field
            id="displayNameInput"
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
        <span class="title">
          <label for="statusInput">About me (e.g. employer)</label>
        </span>
        <span class="value">
          <md-outlined-text-field
            id="statusInput"
            class="showBlueFocusBorder"
            type="textarea"
            rows="3"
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
    const displayName = getDisplayName(this.serverConfig, account);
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
          <div class="preview-identity">
            ${this.renderPreviewAvatar(account)}
            <div class="preview-name">
              <gr-account-label
                .account=${account}
                .hideAvatar=${true}
              ></gr-account-label>
              ${account.username && account.username !== displayName
                ? html`<div class="preview-secondary">${account.username}</div>`
                : nothing}
              ${account.email
                ? html`                  <div class="preview-email">
                    <span>${account.email}</span>
                    <gr-copy-clipboard
                      hideInput
                      .text=${account.email}
                      copyTargetName="Email"
                      hasTooltip
                      buttonTitle="Copy email to clipboard"
                    ></gr-copy-clipboard>
                  </div>`
                : nothing}
            </div>
          </div>
          ${this.renderPreviewDetails(account, displayName)}
          <gr-endpoint-decorator name="hovercard-status">
            <gr-endpoint-param
              name="account"
              .value=${account}
            ></gr-endpoint-param>
          </gr-endpoint-decorator>
          ${this.renderPreviewLinks(account)}
          ${when(
            this.avatarChangeUrl,
            () => html`<a href=${this.avatarChangeUrl}>Change avatar</a>`
          )}
        </div>
      </aside>
    `;
  }

  private renderPreviewAvatar(account: AccountDetailInfo) {
    if (this.serverConfig?.plugin?.has_avatars && account.avatars?.length) {
      return html`        <gr-avatar
          .account=${account}
          .imageSize=${96}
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
    return html`      <span
        class="generated-avatar"
        style="background-color: ${color}"
        aria-hidden="true"
      >${initial}</span
    >`;
  }

  private renderPreviewDetails(account: AccountDetailInfo, displayName: string) {
    const fullName = account.name?.trim();
    const explicitDisplayName = account.display_name?.trim();
    const status = account.status?.trim();
    const showFullName = fullName && fullName !== displayName;
    const showDisplayName =
      explicitDisplayName && explicitDisplayName !== displayName;
    if (!showFullName && !showDisplayName && !status) return nothing;
    return html`
      <div class="preview-details">
        ${showFullName
          ? html`            <div>
              <span class="detail-label">Full name:</span> ${fullName}
            </div>`
          : nothing}
        ${showDisplayName
          ? html`            <div>
              <span class="detail-label">Display name:</span>
              ${explicitDisplayName}
            </div>`
          : nothing}
        ${status
          ? html`            <div class="preview-status">
              <span class="detail-label">About me:</span> ${status}
            </div>`
          : nothing}
      </div>
    `;
  }

  private renderPreviewLinks(account: AccountDetailInfo) {
    if (isAccountEmailOnly(account)) return nothing;
    const dashboardUser = account._account_id || account.email;
    if (!dashboardUser) return nothing;
    const changesUrl = createSearchUrl({
      owner:
        account.email ||
        account.username ||
        account.name ||
        `${account._account_id}`,
    });
    const dashboardUrl = createDashboardUrl({
      type: DashboardType.USER,
      user: dashboardUser,
    });
    return html`
      <div class="preview-links">
        <div class="preview-actions">
          <md-outlined-button href=${changesUrl} has-icon>
            <gr-icon slot="icon" icon="list" aria-hidden="true"></gr-icon>
            Changes
          </md-outlined-button>
          <md-outlined-button href=${dashboardUrl} has-icon>
            <gr-icon slot="icon" icon="dashboard" aria-hidden="true"></gr-icon>
            Dashboard
          </md-outlined-button>
        </div>
        <gr-endpoint-decorator name="hovercard-links">
          <gr-endpoint-param
            name="account"
            .value=${account}
          ></gr-endpoint-param>
        </gr-endpoint-decorator>
      </div>
    `;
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