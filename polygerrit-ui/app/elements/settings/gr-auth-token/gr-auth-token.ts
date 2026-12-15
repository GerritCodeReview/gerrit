/**
 * @license
 * Copyright 2016 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '@material/web/button/filled-button';
import '@material/web/button/outlined-button';
import '../../shared/gr-icon/gr-icon';
import '../../shared/gr-date-formatter/gr-date-formatter';
import {getAppContext} from '../../../services/app-context';
import {sharedStyles} from '../../../styles/shared-styles';
import {css, html, LitElement, nothing} from 'lit';
import {customElement, property, query, state} from 'lit/decorators.js';
import {modalStyles} from '../../../styles/gr-modal-styles';
import {resolve} from '../../../models/dependency';
import {configModelToken} from '../../../models/config/config-model';
import {userModelToken} from '../../../models/user/user-model';
import {subscribe} from '../../lit/subscription-controller';
import {AuthTokenInfo} from '../../../types/common';
import {MdFilledButton} from '@material/web/button/filled-button';
import {fireAlert} from '../../../utils/event-util';
import {copyToClipboard} from '../../../utils/common-util';
import {parseDate} from '../../../utils/date-util';
import {MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import '@material/web/textfield/outlined-text-field';
import {materialStyles} from '../../../styles/gr-material-styles';

const DELETE_TOKEN_DESCRIPTION =
  'Applications using this token will no longer be able to authenticate ' +
  'with it.';

declare global {
  interface HTMLElementTagNameMap {
    'gr-auth-token': GrAuthToken;
  }
}

@customElement('gr-auth-token')
export class GrAuthToken extends LitElement {
  @query('#generatedAuthTokenModal')
  generatedAuthTokenModal?: HTMLDialogElement;

  @query('#deleteAuthTokenModal') deleteAuthTokenModal?: HTMLDialogElement;

  @state() loading = false;

  @state() private deleting = false;

  @state() private deleteTokenId?: string;

  @state() username?: string;

  @state() generatedAuthToken?: AuthTokenInfo;

  @state() status?: string;

  @state() passwordUrl: string | null = null;

  @state() maxLifetime = 'unlimited';

  @property({type: Array}) tokens: AuthTokenInfo[] = [];

  @property({type: String}) newTokenId = '';

  @property({type: String}) newLifetime = '';

  @query('#generateButton') generateButton!: MdFilledButton;

  @query('#newToken') tokenInput!: MdOutlinedTextField;

  @query('#lifetime') tokenLifetime!: MdOutlinedTextField;

  private readonly restApiService = getAppContext().restApiService;

  // Private but used in test
  readonly getConfigModel = resolve(this, configModelToken);

  // Private but used in test
  readonly getUserModel = resolve(this, userModelToken);

  constructor() {
    super();
    subscribe(
      this,
      () => this.getConfigModel().serverConfig$,
      info => {
        if (info) {
          this.passwordUrl = info.auth.http_password_url || null;
          this.maxLifetime = info.auth.max_token_lifetime || 'unlimited';
        } else {
          this.passwordUrl = null;
          this.maxLifetime = 'unlimited';
        }
      }
    );
    subscribe(
      this,
      () => this.getUserModel().account$,
      account => {
        this.username = account?.username;
      }
    );
  }

  static override get styles() {
    return [
      materialStyles,
      sharedStyles,
      modalStyles,
      css`
        :host {
          display: block;
          min-width: 0;
          container: auth-tokens / inline-size;
          --md-sys-color-primary: var(--link-color);
          --md-sys-color-on-surface: var(--primary-text-color);
          --md-sys-color-on-surface-variant: var(--deemphasized-text-color);
        }
        .username {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          column-gap: 12px;
          row-gap: 4px;
          margin-bottom: var(--spacing-m);
        }
        .username span:last-child {
          font-weight: var(--font-weight-medium);
          overflow-wrap: anywhere;
        }
        .label,
        .expiration {
          color: var(--deemphasized-text-color);
        }
        .notice {
          display: flex;
          align-items: flex-start;
          gap: var(--spacing-m);
          padding: var(--spacing-m);
          border: 1px solid var(--border-color);
          border-radius: 8px;
          background: var(--background-color-secondary);
        }
        .notice gr-icon {
          flex: none;
          color: var(--link-color);
        }
        .notice.warning {
          background: var(
            --warning-background,
            var(--background-color-secondary)
          );
        }
        .notice.warning gr-icon {
          color: var(--warning-foreground, var(--deemphasized-text-color));
        }
        .notice strong {
          display: block;
          margin-bottom: var(--spacing-xs);
        }
        #legacyPasswordNote {
          margin-bottom: var(--spacing-l);
        }
        h3 {
          font-size: var(--font-size-normal);
          font-weight: var(--font-weight-medium);
          margin: 0 0 var(--spacing-m);
        }
        .tableContainer {
          border: 1px solid var(--border-color);
          border-radius: 8px;
          overflow: hidden;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          table-layout: auto;
        }
        th,
        td {
          padding: 8px 12px;
          text-align: start;
          vertical-align: middle;
          overflow-wrap: anywhere;
        }
        th {
          background: var(--table-header-background-color);
          color: var(--deemphasized-text-color);
          font-size: var(--font-size-small);
          font-weight: var(--font-weight-medium);
        }
        tbody tr {
          border-top: 1px solid var(--border-color);
        }
        .deleteColumn {
          width: 1%;
          white-space: nowrap;
          text-align: end;
        }
        .tokenIdentity {
          display: flex;
          align-items: center;
          gap: var(--spacing-m);
          min-width: 0;
          font-weight: var(--font-weight-medium);
        }
        .tokenIdentity span:last-child {
          min-width: 0;
          overflow-wrap: anywhere;
        }
        .tokenIcon {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 32px;
          height: 32px;
          flex: none;
          border-radius: 8px;
          background: var(--background-color-secondary);
          background: color-mix(
            in srgb,
            var(--link-color) 12%,
            var(--background-color-primary)
          );
          color: var(--link-color);
        }
        .tokenIcon gr-icon {
          color: inherit;
          --gr-icon-size: 20px;
        }
        .expiration {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 4px 8px;
          min-width: 0;
          font-size: var(--font-size-small);
        }
        .expirationDate {
          display: inline-flex;
          align-items: baseline;
          flex-wrap: wrap;
          gap: 0 4px;
          min-width: 0;
          max-width: 100%;
        }
        .expirationDate gr-date-formatter {
          min-width: 0;
          max-width: 100%;
        }
        .expired {
          color: var(--negative-red-text-color);
        }
        .expiredLabel {
          display: inline-flex;
          flex: none;
          align-items: center;
          padding: 2px 8px;
          border-radius: 999px;
          background: var(--background-color-secondary);
          background: color-mix(
            in srgb,
            var(--negative-red-text-color) 12%,
            var(--background-color-primary)
          );
          font-weight: var(--font-weight-medium);
          line-height: 1.4;
          white-space: nowrap;
        }
        .mobileLabel {
          display: none;
        }
        .emptyState {
          padding: var(--spacing-l);
          border: 1px dashed var(--border-color);
          border-radius: 8px;
          text-align: center;
          color: var(--deemphasized-text-color);
        }
        .generateSection {
          margin-top: var(--spacing-l);
          padding-top: var(--spacing-m);
          border-top: 1px solid var(--border-color);
        }
        .generateForm {
          display: grid;
          grid-template-columns: minmax(0, 3fr) minmax(0, 2fr) auto;
          grid-template-rows: auto auto auto;
          max-width: 820px;
          align-items: start;
          column-gap: 12px;
          row-gap: 6px;
        }
        .fieldLabel {
          color: var(--deemphasized-text-color);
          font-size: var(--font-size-small);
          font-weight: var(--font-weight-medium);
          line-height: 20px;
        }
        #tokenIdLabel {
          grid-column: 1;
          grid-row: 1;
        }
        #lifetimeLabel {
          grid-column: 2;
          grid-row: 1;
        }
        #newToken {
          grid-column: 1;
          grid-row: 2;
        }
        #lifetime {
          grid-column: 2;
          grid-row: 2;
        }
        #lifetimeHelp {
          grid-column: 2 / -1;
          grid-row: 3;
          margin: 0;
          color: var(--deemphasized-text-color);
          font-size: var(--font-size-small);
          line-height: 1.5;
          overflow-wrap: anywhere;
        }
        md-outlined-text-field {
          display: block;
          box-sizing: border-box;
          width: 100%;
          min-width: 0;
          height: 40px;
          --md-outlined-text-field-container-shape: 8px;
          --md-outlined-field-top-space: 8px;
          --md-outlined-field-bottom-space: 8px;
          --md-outlined-field-leading-space: 12px;
          --md-outlined-field-trailing-space: 12px;
          --md-outlined-text-field-outline-color: var(--border-color);
          --md-outlined-text-field-focus-outline-color: var(--link-color);
        }
        md-filled-button,
        md-outlined-button {
          --md-filled-button-container-height: 40px;
          --md-filled-button-container-color: var(
            --primary-button-background-color
          );
          --md-filled-button-label-text-color: var(--primary-button-text-color);
          --md-outlined-button-container-height: 36px;
          --md-filled-button-container-shape: 8px;
          --md-outlined-button-container-shape: 8px;
        }
        #generateButton {
          grid-column: 3;
          grid-row: 2;
        }
        .deleteButton {
          --md-sys-color-primary: var(--error-text-color);
          --md-focus-ring-color: var(--error-text-color);
          --md-outlined-button-outline-color: var(--error-text-color);
          --md-outlined-button-label-text-color: var(--error-text-color);
          --md-outlined-button-hover-label-text-color: var(--error-text-color);
          --md-outlined-button-focus-label-text-color: var(--error-text-color);
          --md-outlined-button-pressed-label-text-color: var(
            --error-text-color
          );
          --md-outlined-button-hover-state-layer-color: var(--error-text-color);
          --md-outlined-button-pressed-state-layer-color: var(
            --error-text-color
          );
          --md-outlined-button-leading-space: 10px;
          --md-outlined-button-trailing-space: 10px;
          --md-outlined-button-icon-size: 18px;
        }
        .deleteButton gr-icon {
          color: inherit;
          --gr-icon-size: 18px;
        }
        dialog {
          box-sizing: border-box;
          max-width: calc(100vw - 32px);
          max-height: calc(100vh - 32px);
          max-height: calc(100dvh - 32px);
          padding: 0;
          border: 1px solid var(--border-color);
          border-radius: 16px;
          overflow: hidden;
          background: var(--background-color-primary);
          color: var(--primary-text-color);
          --md-sys-color-primary: var(--link-color);
          --md-focus-ring-color: var(--link-color);
        }
        dialog[open] {
          display: flex;
          flex-direction: column;
        }
        .dialogHeader {
          flex: none;
          padding: 20px 24px;
          background: var(
            --settings-card-header-background,
            var(--background-color-tertiary)
          );
          border-bottom: 1px solid var(--border-color);
        }
        .dialogHeader h2 {
          font-family: var(--header-font-family);
          font-size: var(--font-size-h2);
          font-weight: var(--font-weight-bold);
          line-height: 1.3;
          margin: 0;
          overflow-wrap: anywhere;
        }
        .dialogBody {
          flex: 1 1 auto;
          min-height: 0;
          min-width: 0;
          padding: 20px 24px;
          overflow: auto;
          overflow-wrap: anywhere;
        }
        .dialogActions {
          flex: none;
          display: flex;
          flex-wrap: wrap;
          justify-content: flex-end;
          align-items: center;
          gap: var(--spacing-m);
          padding: 16px 24px;
          border-top: 1px solid var(--border-color);
        }
        .dialogActions md-filled-button,
        .dialogActions md-outlined-button {
          max-width: 100%;
          --md-filled-button-container-height: 40px;
          --md-outlined-button-container-height: 40px;

          --md-filled-button-container-shape: 8px;
          --md-outlined-button-container-shape: 8px;

          --md-filled-button-container-color: var(
            --primary-button-background-color
          );
          --md-filled-button-label-text-color: var(--primary-button-text-color);
          --md-outlined-button-outline-color: var(--border-color);
          --md-outlined-button-label-text-color: var(--link-color);

          --md-sys-typescale-label-large-font: var(--font-family);
        }
        .dialogActions .destructiveAction {
          --md-sys-color-primary: var(--error-text-color);
          --md-focus-ring-color: var(--error-text-color);
          --md-outlined-button-outline-color: var(--error-text-color);
          --md-outlined-button-label-text-color: var(--error-text-color);
          --md-outlined-button-hover-label-text-color: var(--error-text-color);
          --md-outlined-button-focus-label-text-color: var(--error-text-color);
          --md-outlined-button-pressed-label-text-color: var(
            --error-text-color
          );
          --md-outlined-button-hover-state-layer-color: var(--error-text-color);
          --md-outlined-button-pressed-state-layer-color: var(
            --error-text-color
          );
        }
        @media (max-width: 53em) {
          dialog {
            max-width: calc(100vw - 24px);
            max-height: calc(100vh - 24px);
            max-height: calc(100dvh - 24px);
            border-radius: 12px;
          }
          .dialogHeader,
          .dialogBody,
          .dialogActions {
            padding: max(16px, var(--spacing-l));
          }
          .dialogActions md-filled-button,
          .dialogActions md-outlined-button {
            --md-filled-button-container-height: 44px;
            --md-outlined-button-container-height: 44px;
          }
          .confirmationDialog .dialogActions > * {
            flex: 0 1 auto;
          }
        }
        #generatedAuthTokenModal {
          width: 38rem;
        }
        #deleteAuthTokenModal {
          width: 28rem;
        }
        .dialogBody p {
          margin: 0 0 var(--spacing-m);
        }
        #deleteDescription {
          color: var(--deemphasized-text-color);
          margin: 0 0 12px;
        }
        .deleteTokenSummary {
          display: flex;
          align-items: center;
          gap: var(--spacing-m);
          min-width: 0;
          padding: 10px 12px;
          border: 1px solid var(--border-color);
          border-radius: 8px;
          background: var(--background-color-secondary);
        }
        .deleteTokenDetails {
          display: grid;
          gap: 2px;
          min-width: 0;
        }
        .deleteTokenDetails .label {
          font-size: var(--font-size-small);
        }
        #deleteTokenName {
          font-weight: var(--font-weight-medium);
          overflow-wrap: anywhere;
        }
        .tokenFieldHeader {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: var(--spacing-s);
          margin-bottom: var(--spacing-s);
        }
        .tokenFieldHeader h3 {
          margin: 0;
          font-size: var(--font-size-normal);
          font-weight: var(--font-weight-medium);
        }
        #generatedAuthTokenDisplay {
          display: block;
          padding: var(--spacing-m);
          border: 1px solid var(--border-color);
          border-radius: 8px;
          margin-bottom: var(--spacing-m);
          background: var(--view-background-color);
        }
        #generatedAuthTokenDisplay .value {
          min-width: 0;
          font-family: var(--monospace-font-family);
          font-size: var(--font-size-mono);
          line-height: var(--line-height-mono);
          overflow-wrap: anywhere;
          user-select: text;
        }
        @container auth-tokens (max-width: 640px) {
          .tableContainer {
            border: 0;
            border-radius: 0;
            overflow: visible;
          }
          table,
          tbody {
            display: block;
          }
          thead {
            position: absolute;
            width: 1px;
            height: 1px;
            overflow: hidden;
            clip-path: inset(50%);
          }
          tbody {
            display: grid;
            gap: 8px;
          }
          tbody tr {
            display: grid;
            grid-template-columns: minmax(0, 1fr) auto;
            column-gap: 12px;
            row-gap: 2px;
            align-items: center;
            align-content: center;
            position: relative;
            padding: 10px 12px;
            padding-inline-start: 56px;
            border: 1px solid var(--border-color);
            border-radius: 8px;
            background: var(--background-color-primary);
          }
          tbody td {
            min-width: 0;
            padding: 0;
          }
          .idColumn {
            grid-column: 1;
            grid-row: 1;
            align-self: end;
          }
          .tokenIdentity {
            gap: 12px;
          }
          /* Centre the key icon against the whole card, so the token ID
             and expiry share the same left edge without extra vertical space. */
          tbody .tokenIcon {
            position: absolute;
            inset-inline-start: 12px;
            top: 50%;
            transform: translateY(-50%);
          }
          tbody td.expirationColumn {
            grid-column: 1;
            grid-row: 2;
            align-self: start;
          }
          tbody td.deleteColumn {
            grid-column: 2;
            grid-row: 1 / span 2;
            width: auto;
            justify-self: end;
          }
          .mobileLabel {
            display: inline;
          }
          .generateSection {
            margin-top: 12px;
            padding-top: 12px;
          }
          .generateForm {
            grid-template-columns: minmax(0, 1fr);
            grid-template-rows: none;
            max-width: none;
            gap: 6px;
          }
          #tokenIdLabel,
          #newToken,
          #lifetimeLabel,
          #lifetime,
          #lifetimeHelp,
          #generateButton {
            grid-column: 1;
            grid-row: auto;
          }
          #lifetimeLabel {
            margin-top: 6px;
          }
          md-outlined-text-field {
            height: 44px;
            --md-outlined-field-top-space: 10px;
            --md-outlined-field-bottom-space: 10px;
          }
          #generateButton {
            margin-top: 6px;
            justify-self: stretch;
            width: 100%;
          }
          md-filled-button,
          md-outlined-button {
            --md-filled-button-container-height: 44px;
            --md-outlined-button-container-height: 44px;
          }
        }
        @container auth-tokens (max-width: 300px) {
          .idColumn,
          tbody td.expirationColumn {
            grid-column: 1 / -1;
          }
          tbody td.deleteColumn {
            grid-column: 1 / -1;
            grid-row: 3;
            margin-top: var(--spacing-s);
          }
          tbody .tokenIcon {
            top: 12px;
            transform: none;
          }
        }
        @container auth-tokens (width > 640px) {
          tbody tr:nth-child(even) > td {
            background: var(--settings-row-background, transparent);
          }
        }
      `,
    ];
  }

  override render() {
    return html`
      ${this.passwordUrl
        ? html`<a
              href=${this.passwordUrl}
              target="_blank"
              rel="noopener noreferrer"
              >Obtain password</a
            >
            (opens in a new tab)`
        : html`
            <div class="username">
              <span class="label">Username</span>
              <span>${this.username || 'Not set'}</span>
            </div>
            ${this.tokens.length === 1 && this.tokens[0].id === 'legacy'
              ? this.renderLegacyPasswordNote()
              : nothing}
            <section id="existing" aria-labelledby="existingHeading">
              <h3 id="existingHeading">Authentication tokens</h3>
              ${this.tokens.length
                ? html` <div class="tableContainer">
                    <table aria-label="Authentication tokens" role="table">
                      <thead role="rowgroup">
                        <tr role="row">
                          <th scope="col" role="columnheader" class="idColumn">
                            ID
                          </th>
                          <th
                            scope="col"
                            role="columnheader"
                            class="expirationColumn"
                          >
                            Expiration date
                          </th>
                          <th
                            scope="col"
                            role="columnheader"
                            class="deleteColumn"
                          >
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody role="rowgroup">
                        ${this.tokens.map(token => this.renderToken(token))}
                      </tbody>
                    </table>
                  </div>`
                : html`<div class="emptyState" role="status">
                    No authentication tokens.
                  </div>`}
            </section>
            ${this.renderGenerateForm()}
          `}
      ${this.renderGenerateDialog()} ${this.renderDeleteDialog()}
    `;
  }

  private renderLegacyPasswordNote() {
    return html` <div id="legacyPasswordNote" class="notice warning">
      <gr-icon icon="warning" aria-hidden="true"></gr-icon>
      <div>
        <strong>Legacy HTTP password</strong>
        This account only has a legacy HTTP password configured. The legacy HTTP
        password will be accepted until the first authentication token has been
        created. At that point the HTTP password will be removed from the
        account.
      </div>
    </div>`;
  }

  private renderToken(tokenInfo: AuthTokenInfo) {
    const expired = this.isTokenExpired(tokenInfo);
    return html` <tr role="row">
      <td class="idColumn" role="cell">
        <div class="tokenIdentity">
          <span class="tokenIcon"
            ><gr-icon icon="key" aria-hidden="true"></gr-icon
          ></span>
          <span>${tokenInfo.id}</span>
        </div>
      </td>
      <td class="expirationColumn" role="cell">
        <div class=${expired ? 'expiration expired' : 'expiration'}>
          ${tokenInfo.expiration
            ? html` <span class="expirationDate">
                ${expired
                  ? nothing
                  : html`<span class="mobileLabel" aria-hidden="true"
                      >Expires</span
                    >`}
                <gr-date-formatter
                  withTooltip
                  showDateAndTime
                  dateFormat="STD"
                  .dateStr=${tokenInfo.expiration}
                ></gr-date-formatter>
              </span>`
            : 'No expiration'}
          ${expired ? html`<span class="expiredLabel">Expired</span>` : nothing}
        </div>
      </td>
      <td class="deleteColumn" role="cell">
        <md-outlined-button
          class="deleteButton"
          aria-label=${`Delete token ${tokenInfo.id}`}
          @click=${() => this.handleDeleteTap(tokenInfo.id)}
        >
          <gr-icon icon="delete" slot="icon" aria-hidden="true"></gr-icon>Delete
        </md-outlined-button>
      </td>
    </tr>`;
  }

  private renderGenerateForm() {
    const lifetimeHelp =
      `Max. allowed lifetime: ${this.formatDuration(this.maxLifetime)}. ` +
      'Leave empty to use the maximum allowed lifetime.';
    return html` <section
      class="generateSection"
      aria-labelledby="generateHeading"
    >
      <h3 id="generateHeading">Generate authentication token</h3>
      <div class="generateForm">
        <label id="tokenIdLabel" class="fieldLabel" for="newToken"
          >Token ID *</label
        >
        <md-outlined-text-field
          id="newToken"
          aria-label="Token ID"
          required
          placeholder="e.g. development"
          .value=${this.newTokenId}
          @input=${() => {
            this.newTokenId = this.tokenInput.value;
          }}
          @keydown=${this.handleInputKeydown}
        ></md-outlined-text-field>
        <label id="lifetimeLabel" class="fieldLabel" for="lifetime"
          >Lifetime (optional)</label
        >
        <md-outlined-text-field
          id="lifetime"
          aria-label="Lifetime (optional)"
          aria-describedby="lifetimeHelp"
          placeholder="e.g. 30d"
          .value=${this.newLifetime}
          @input=${() => {
            this.newLifetime = this.tokenLifetime.value;
          }}
          @keydown=${this.handleInputKeydown}
        ></md-outlined-text-field>
        <p id="lifetimeHelp">${lifetimeHelp}</p>
        <md-filled-button
          id="generateButton"
          ?disabled=${this.loading || !this.newTokenId.trim()}
          @click=${this.handleGenerateTap}
        >
          <gr-icon icon="add" slot="icon" aria-hidden="true"></gr-icon>Generate
        </md-filled-button>
      </div>
    </section>`;
  }

  private renderGenerateDialog() {
    return html` <dialog
      id="generatedAuthTokenModal"
      aria-labelledby="generatedHeading"
      @close=${this.generatedAuthTokenModalClosed}
      @cancel=${(event: Event) => {
        if (this.loading) event.preventDefault();
      }}
    >
      <header class="dialogHeader">
        <h2 id="generatedHeading">Authentication token</h2>
      </header>
      <div class="dialogBody">
        ${this.status
          ? html`<p role="status">${this.status}</p>`
          : this.generatedAuthToken
          ? html` <p>Copy your new authentication token.</p>
              <div id="authTokenWarning" class="notice warning">
                <gr-icon icon="warning" aria-hidden="true"></gr-icon>
                <div>
                  <strong>Save your token now</strong>
                  This token will not be displayed again. If you lose it, you
                  will need to generate a new one.
                </div>
              </div>
              <div class="tokenFieldHeader">
                <h3>Authentication token</h3>
                <md-outlined-button
                  class="copyTokenButton"
                  aria-label="Copy token to clipboard"
                  ?disabled=${!this.generatedAuthToken.token}
                  @click=${this.copyGeneratedToken}
                >
                  <gr-icon
                    icon="content_copy"
                    slot="icon"
                    aria-hidden="true"
                  ></gr-icon>
                  Copy
                </md-outlined-button>
              </div>
              <div id="generatedAuthTokenDisplay">
                <span class="value">${this.generatedAuthToken.token}</span>
              </div>
              <p>
                Expires:
                ${this.generatedAuthToken.expiration
                  ? html`<gr-date-formatter
                      showDateAndTime
                      withTooltip
                      .dateStr=${this.generatedAuthToken.expiration}
                    ></gr-date-formatter>`
                  : 'No expiration'}
              </p>`
          : nothing}
      </div>
      <footer class="dialogActions">
        <md-filled-button
          class="closeButton"
          autofocus
          ?disabled=${this.loading}
          @click=${this.closeGenerateModal}
          >Close</md-filled-button
        >
      </footer>
    </dialog>`;
  }

  private async copyGeneratedToken() {
    const token = this.generatedAuthToken?.token;
    if (!token) return;
    try {
      await copyToClipboard(token, 'Authentication token');
    } catch {
      fireAlert(this, 'Unable to copy authentication token to clipboard.');
    }
  }

  private renderDeleteDialog() {
    return html`
      <dialog
        id="deleteAuthTokenModal"
        class="confirmationDialog"
        aria-labelledby="deleteHeading"
        aria-describedby="delete-token-warning deleteDescription deleteTokenName"
        @cancel=${(event: Event) => {
          if (this.deleting) event.preventDefault();
        }}
        @close=${() => {
          this.deleteTokenId = undefined;
        }}
      >
        <header class="dialogHeader">
          <h2 id="deleteHeading">Delete authentication token?</h2>
        </header>
        <div class="dialogBody">
          <p id="delete-token-warning">This action cannot be undone.</p>
          <p id="deleteDescription">${DELETE_TOKEN_DESCRIPTION}</p>
          <div class="deleteTokenSummary">
            <span class="tokenIcon">
              <gr-icon icon="key" aria-hidden="true"></gr-icon>
            </span>
            <div class="deleteTokenDetails">
              <span class="label">Token ID</span>
              <span id="deleteTokenName">${this.deleteTokenId}</span>
            </div>
          </div>
        </div>
        <footer class="dialogActions">
          <md-outlined-button
            id="cancelDeleteDialog"
            autofocus
            ?disabled=${this.deleting}
            @click=${this.closeDeleteModal}
            >Cancel</md-outlined-button
          >
          <md-outlined-button
            id="deleteDialog"
            class="deleteButton destructiveAction"
            ?disabled=${this.deleting || !this.deleteTokenId}
            @click=${this.handleDeleteAuthTokenConfirmed}
          >
            <gr-icon icon="delete" slot="icon" aria-hidden="true"></gr-icon>
            ${this.deleting ? 'Deleting…' : 'Delete'}
          </md-outlined-button>
        </footer>
      </dialog>
    `;
  }

  loadData() {
    return this.restApiService.getAccountAuthTokens().then(tokens => {
      if (!tokens) return;
      this.tokens = tokens;
    });
  }

  private formatDuration(durationMinutes: string) {
    if (!durationMinutes) return '';
    if (durationMinutes === 'unlimited') return 'unlimited';
    let minutes = parseInt(durationMinutes, 10);
    let hours = Math.floor(minutes / 60);
    minutes = minutes % 60;
    let days = Math.floor(hours / 24);
    hours = hours % 24;
    const years = Math.floor(days / 365);
    days = days % 365;
    let formatted = '';
    if (years) formatted += `${years}y `;
    if (days) formatted += `${days}d `;
    if (hours) formatted += `${hours}h `;
    if (minutes) formatted += `${minutes}m`;
    return formatted.trim();
  }

  private isTokenExpired(tokenInfo: AuthTokenInfo) {
    if (!tokenInfo.expiration) return false;
    return parseDate(tokenInfo.expiration) < new Date();
  }

  private handleInputKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault();
      e.stopPropagation();
      this.handleGenerateTap();
    }
  }

  private async handleGenerateTap() {
    if (this.loading || !this.newTokenId.trim()) return;
    this.loading = true;
    this.generatedAuthToken = undefined;
    this.status = 'Generating...';
    this.generatedAuthTokenModal?.showModal();
    try {
      const newToken = await this.restApiService.generateAccountAuthToken(
        this.newTokenId,
        this.newLifetime
      );
      if (!newToken?.token) {
        this.status = 'Failed to generate';
        return;
      }
      this.generatedAuthToken = newToken;
      this.status = undefined;
      this.newTokenId = '';
      this.newLifetime = '';
      // A failed list refresh must not hide the newly generated secret.
      this.loadData().catch(() =>
        fireAlert(this, 'Unable to refresh authentication tokens.')
      );
    } catch {
      this.status = 'Failed to generate';
    } finally {
      this.loading = false;
    }
  }

  private closeGenerateModal() {
    if (!this.loading) this.generatedAuthTokenModal?.close();
  }

  private generatedAuthTokenModalClosed() {
    if (this.generatedAuthTokenModal?.open) return;
    this.status = undefined;
    this.generatedAuthToken = undefined;
  }

  private handleDeleteTap(id: string) {
    this.deleteTokenId = id;
    this.deleteAuthTokenModal?.showModal();
  }

  private async handleDeleteAuthTokenConfirmed() {
    const id = this.deleteTokenId;
    if (id === undefined || this.deleting) return;
    this.deleting = true;
    try {
      const response = await this.restApiService.deleteAccountAuthToken(id);
      if (!response.ok) throw new Error('Request failed');
      this.tokens = this.tokens.filter(token => token.id !== id);
      this.deleteAuthTokenModal?.close();
      this.loadData().catch(() =>
        fireAlert(this, 'Unable to refresh authentication tokens.')
      );
    } catch {
      fireAlert(this, 'Failed to delete token.');
    } finally {
      this.deleting = false;
    }
  }

  private closeDeleteModal() {
    if (!this.deleting) this.deleteAuthTokenModal?.close();
  }
}
