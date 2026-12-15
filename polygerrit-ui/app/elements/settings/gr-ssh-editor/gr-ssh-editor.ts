/**
 * @license
 * Copyright 2016 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '@material/web/button/filled-button';
import '@material/web/button/outlined-button';
import '@material/web/textfield/outlined-text-field';
import {MdFilledButton} from '@material/web/button/filled-button';
import {MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import '../../shared/gr-icon/gr-icon';
import '../../shared/gr-date-formatter/gr-date-formatter';
import {SshKeyInfo} from '../../../types/common';
import {getAppContext} from '../../../services/app-context';
import {resolve} from '../../../models/dependency';
import {configModelToken} from '../../../models/config/config-model';
import {subscribe} from '../../lit/subscription-controller';
import {formatLifetime, parseDate} from '../../../utils/date-util';
import {css, html, LitElement, nothing, PropertyValues} from 'lit';
import {customElement, property, query, state} from 'lit/decorators.js';
import {live} from 'lit/directives/live.js';
import {repeat} from 'lit/directives/repeat.js';
import {sharedStyles} from '../../../styles/shared-styles';
import {materialStyles} from '../../../styles/gr-material-styles';
import {modalStyles} from '../../../styles/gr-modal-styles';
import {fire, fireAlert} from '../../../utils/event-util';
import {copyToClipboard} from '../../../utils/common-util';

const PUBLIC_KEY_DESCRIPTION =
  'Paste the contents of your public key (.pub) file. Never paste your ' +
  'private key.';

declare global {
  interface HTMLElementTagNameMap {
    'gr-ssh-editor': GrSshEditor;
  }
}

@customElement('gr-ssh-editor')
export class GrSshEditor extends LitElement {
  @property({type: Boolean})
  hasUnsavedChanges = false;

  @property({type: Array})
  keys: SshKeyInfo[] = [];

  @property({type: Object})
  keyToView?: SshKeyInfo;

  @property({type: String})
  newKey = '';

  @property({type: Array})
  keysToRemove: SshKeyInfo[] = [];

  @property({type: String})
  newLifetime = '';

  @state() maxLifetime = 'unlimited';

  @state() private showExpired = false;

  @state() private busy = false;

  @state() private errorMessage = '';

  @query('#addButton') addButton!: MdFilledButton;

  @query('#newKey') newKeyEditor!: MdOutlinedTextField;

  @query('#lifetime') lifetimeEditor!: MdOutlinedTextField;

  @query('#viewKeyModal') viewKeyModal!: HTMLDialogElement;

  private prevHasUnsavedChanges = false;

  // Keep the server order so Reset restores the original list, including
  // any keys that have been added successfully since loading the page.
  private savedKeys: SshKeyInfo[] = [];

  private readonly restApiService = getAppContext().restApiService;

  // Private but used in tests.
  readonly getConfigModel = resolve(this, configModelToken);

  constructor() {
    super();
    subscribe(
      this,
      () => this.getConfigModel().serverConfig$,
      info => {
        this.maxLifetime = info?.auth.max_ssh_key_lifetime || 'unlimited';
      }
    );
  }

  override updated(changedProperties: PropertyValues) {
    if (changedProperties.has('hasUnsavedChanges')) {
      if (this.prevHasUnsavedChanges === this.hasUnsavedChanges) return;
      this.prevHasUnsavedChanges = this.hasUnsavedChanges;
      fire(this, 'has-unsaved-changes-changed', {
        value: this.hasUnsavedChanges,
      });
    }
  }

  static override get styles() {
    return [
      sharedStyles,
      materialStyles,
      modalStyles,
      css`
        :host {
          display: block;
          min-width: 0;
          container: key-editor / inline-size;
          --md-sys-color-primary: var(--link-color);
          --md-sys-color-on-primary: var(--primary-button-text-color);
          --md-sys-color-on-surface: var(--primary-text-color);
          --md-sys-color-on-surface-variant: var(--deemphasized-text-color);
          --md-focus-ring-color: var(--link-color);
          --key-table-header: var(--table-header-background-color);
        }
        .table-container {
          border: 1px solid var(--border-color);
          border-radius: 10px;
          min-width: 0;
        }
        table {
          width: 100%;
          table-layout: fixed;
          border-collapse: separate;
          border-spacing: 0;
        }
        th,
        td {
          box-sizing: border-box;
          padding: 8px 12px;
          vertical-align: middle;
          overflow-wrap: anywhere;
        }
        th {
          background: var(--key-table-header);
          color: var(--deemphasized-text-color);
          font-size: var(--font-size-small);
          font-weight: var(--font-weight-bold);
          line-height: 18px;
          padding: 6px 12px;
          text-align: start;
          border-bottom: 1px solid var(--border-color);
        }
        th:first-child {
          border-start-start-radius: 9px;
        }
        th:last-child {
          border-start-end-radius: 9px;
        }
        .typeHeader {
          width: 96px;
        }
        .keyType {
          display: inline-block;
          max-width: 100%;
          box-sizing: border-box;
          padding: 3px 10px;
          border-radius: 12px;
          background: var(--key-table-header);
          color: var(--primary-text-color);
          font-size: var(--font-size-small);
          font-weight: var(--font-weight-bold);
          overflow-wrap: anywhere;
        }
        @supports (color: color-mix(in srgb, black, white)) {
          .keyType {
            background: color-mix(
              in srgb,
              var(--link-color) 12%,
              var(--background-color-primary)
            );
          }
        }
        .mobileDetailLabel {
          display: none;
        }
        .statusHeader {
          width: 96px;
        }
        .keyHeader {
          width: 216px;
        }
        .expirationHeader {
          width: 136px;
        }
        .expirationCell {
          color: var(--deemphasized-text-color);
          font-size: var(--font-size-small);
        }
        .expirationCell gr-date-formatter {
          display: inline-block;
          max-width: 100%;
        }
        .expiredRow .expirationCell {
          color: var(--error-text-color);
        }
        .expiredToggle {
          display: flex;
          justify-content: flex-end;
          margin-bottom: var(--spacing-m);
        }
        .actionsHeader {
          width: 110px;
          text-align: end;
        }
        tbody tr:not(:last-child) td {
          border-bottom: 1px solid var(--border-color);
        }
        .commentColumn {
          font-weight: var(--font-weight-medium);
          color: var(--primary-text-color);
        }
        .status {
          display: inline-flex;
          align-items: center;
          gap: var(--spacing-xs);
          color: var(--deemphasized-text-color);
          white-space: nowrap;
        }
        .status.invalid,
        .status.expired {
          color: var(--error-text-color);
        }
        .status.positive gr-icon {
          color: var(--positive-green-text-color);
        }
        .status gr-icon {
          flex-shrink: 0;
          --gr-icon-size: 18px;
        }
        .keyProblems {
          margin: var(--spacing-xs) 0 0;
          padding: 0;
          list-style: none;
          color: var(--deemphasized-text-color);
          font-size: var(--font-size-small);
        }
        .userIds {
          display: grid;
          gap: var(--spacing-xs);
        }
        .keyActions {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: var(--spacing-s);
        }
        .actionsCell {
          text-align: end;
        }
        md-filled-button,
        md-outlined-button {
          max-width: 100%;
          --md-filled-button-container-height: 40px;
          --md-outlined-button-container-height: 40px;
          --md-filled-button-container-shape: 6px;
          --md-outlined-button-container-shape: 6px;
          --md-filled-button-leading-space: 16px;
          --md-filled-button-trailing-space: 16px;
          --md-outlined-button-leading-space: 12px;
          --md-outlined-button-trailing-space: 12px;
          --md-filled-button-container-color: var(
            --primary-button-background-color
          );
          --md-filled-button-label-text-color: var(--primary-button-text-color);
          --md-filled-button-hover-label-text-color: var(
            --primary-button-text-color
          );
          --md-filled-button-focus-label-text-color: var(
            --primary-button-text-color
          );
          --md-filled-button-pressed-label-text-color: var(
            --primary-button-text-color
          );
          --md-filled-button-hover-state-layer-color: var(
            --primary-button-text-color
          );
          --md-filled-button-pressed-state-layer-color: var(
            --primary-button-text-color
          );
          --md-outlined-button-outline-color: var(
            --prominent-border-color,
            var(--border-color)
          );
          --md-outlined-button-label-text-color: var(--link-color);
          --md-outlined-button-hover-label-text-color: var(--link-color);
          --md-outlined-button-focus-label-text-color: var(--link-color);
          --md-outlined-button-pressed-label-text-color: var(--link-color);
          --md-outlined-button-hover-state-layer-color: var(--link-color);
          --md-outlined-button-pressed-state-layer-color: var(--link-color);
          --md-sys-typescale-label-large-font: var(--font-family);
        }
        .viewButton,
        .copyButton,
        .removeButton {
          --md-outlined-button-container-height: 38px;
          --md-outlined-button-leading-space: 10px;
          --md-outlined-button-trailing-space: 10px;
          --md-outlined-button-with-leading-icon-leading-space: 10px;
          --md-outlined-button-with-leading-icon-trailing-space: 10px;
          --md-outlined-button-icon-size: 18px;
          white-space: nowrap;
        }
        .removeButton {
          --md-sys-color-primary: var(--error-text-color);
          --md-focus-ring-color: var(--error-text-color);
          --md-outlined-button-outline-color: var(--error-text-color);
          --md-outlined-button-label-text-color: var(--error-text-color);
          --md-outlined-button-hover-label-text-color: var(--error-text-color);
          --md-outlined-button-focus-label-text-color: var(--error-text-color);
          --md-outlined-button-pressed-label-text-color: var(
            --error-text-color
          );
          --md-outlined-button-icon-color: var(--error-text-color);
          --md-outlined-button-hover-state-layer-color: var(--error-text-color);
          --md-outlined-button-pressed-state-layer-color: var(
            --error-text-color
          );
        }
        .emptyState {
          display: grid;
          justify-items: center;
          gap: var(--spacing-s);
          text-align: center;
          padding: 20px 12px;
          border: 1px dashed var(--border-color);
          border-radius: 10px;
          color: var(--deemphasized-text-color);
        }
        .emptyState strong {
          color: var(--primary-text-color);
        }
        .emptyState gr-icon {
          --gr-icon-size: 24px;
        }
        .actions {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: var(--spacing-m);
          margin-top: var(--spacing-m);
        }
        .pendingMessage,
        .help {
          color: var(--deemphasized-text-color);
          font-size: var(--font-size-small);
          line-height: 1.5;
          margin: var(--spacing-s) 0 0;
        }
        .addKey {
          border: 0;
          border-top: 1px solid var(--border-color);
          padding: var(--spacing-l) 0 0;
          margin: var(--spacing-l) 0 0;
          min-width: 0;
        }
        h3 {
          font-size: var(--font-size-normal);
          font-weight: var(--font-weight-bold);
          line-height: 1.5;
          margin: 0 0 var(--spacing-m);
        }
        .addFields {
          display: grid;
          gap: var(--spacing-s);
          max-width: 48rem;
          min-width: 0;
        }
        .addFields label {
          color: var(--deemphasized-text-color);
          font-size: var(--font-size-small);
          font-weight: var(--font-weight-medium);
        }
        #newKey {
          width: 100%;
          min-width: 0;
          --md-outlined-text-field-container-shape: 8px;
          --md-outlined-field-top-space: 10px;
          --md-outlined-field-bottom-space: 10px;
          --md-outlined-text-field-input-text-font: var(
            --monospace-font-family
          );
          --md-outlined-text-field-input-text-size: var(--font-size-mono);
          --md-outlined-text-field-focus-outline-color: var(--link-color);
        }
        #lifetime {
          width: 100%;
          max-width: 20rem;
          min-width: 0;
          --md-outlined-text-field-container-shape: 8px;
          --md-outlined-text-field-focus-outline-color: var(--link-color);
        }
        #addButton {
          justify-self: start;
          margin-top: var(--spacing-xs);
        }
        .errorMessage {
          color: var(--error-text-color);
          margin: var(--spacing-m) 0 0;
          overflow-wrap: anywhere;
        }
        #viewKeyModal {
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
        #viewKeyModal[open] {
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
        .dialogHeader p {
          color: var(--deemphasized-text-color);
          margin: var(--spacing-s) 0 0;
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
        @media (max-width: 53em) {
          #viewKeyModal {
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
        }
        #viewKeyModal {
          width: 41rem;
        }
        .dialogFieldHeader {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: var(--spacing-s);
          margin-bottom: var(--spacing-s);
        }
        .dialogLabel {
          margin: 0;
          font-weight: var(--font-weight-medium);
        }
        .keyValue {
          min-width: 0;
          padding: var(--spacing-m);
          border: 1px solid var(--border-color);
          border-radius: 8px;
          background: var(--background-color-secondary);
        }
        .dialogField + .dialogField {
          margin-top: var(--spacing-l);
        }
        .publicKey,
        .fingerprint {
          box-sizing: border-box;
          min-width: 0;
          margin: 0;
          padding: var(--spacing-xs);
          font-family: var(--monospace-font-family);
          font-size: var(--font-size-mono);
          line-height: var(--line-height-mono);
          white-space: pre-wrap;
          overflow-wrap: anywhere;
          user-select: text;
        }
        @container key-editor (max-width: 740px) {
          .table-container {
            border: 0;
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
            white-space: nowrap;
          }
          tbody {
            display: grid;
            gap: var(--spacing-m);
          }
          tbody tr {
            display: grid;
            grid-template-columns: minmax(0, 1fr) auto;
            grid-template-areas:
              'type status'
              'comment comment'
              'expiration expiration'
              'key actions';
            align-items: center;
            gap: var(--spacing-m) var(--spacing-s);
            padding: 12px;
            border: 1px solid var(--border-color);
            border-radius: 10px;
          }
          tbody td,
          tbody tr:not(:last-child) td {
            min-width: 0;
            padding: 0;
            border: 0;
          }
          tbody tr td.typeCell {
            grid-area: type;
          }
          tbody tr td.commentColumn {
            grid-area: comment;
            border-bottom: 1px solid var(--border-color);
            padding-bottom: var(--spacing-m);
          }
          .mobileDetailLabel {
            display: block;
            color: var(--deemphasized-text-color);
            font-size: var(--font-size-small);
            font-weight: var(--font-weight-normal, 400);
            margin-bottom: var(--spacing-xs);
          }
          .statusCell {
            grid-area: status;
            justify-self: end;
          }
          .expirationCell {
            grid-area: expiration;
            overflow-wrap: anywhere;
          }
          .keyCell {
            grid-area: key;
          }
          .actionsCell {
            grid-area: actions;
            justify-self: end;
          }
          .keyActions {
            justify-content: flex-start;
          }
          md-filled-button,
          md-outlined-button {
            --md-filled-button-container-height: 44px;
            --md-outlined-button-container-height: 44px;
          }
        }
        @container key-editor (max-width: 320px) {
          tbody tr {
            grid-template-areas:
              'type status'
              'comment comment'
              'expiration expiration'
              'key key'
              'actions actions';
          }
        }
      `,
    ];
  }

  override render() {
    return html`
      ${this.renderShowExpired()} ${this.renderKeys()} ${this.renderActions()}
      ${this.renderAddKey()}
      ${this.errorMessage
        ? html`<p class="errorMessage" role="alert">${this.errorMessage}</p>`
        : nothing}
      ${this.renderViewKeyDialog()}
    `;
  }

  private renderShowExpired() {
    if (!this.keys.some(key => this.isKeyExpired(key))) return nothing;
    return html`
      <div class="expiredToggle">
        <md-outlined-button
          id="showExpired"
          @click=${() => {
            this.showExpired = !this.showExpired;
          }}
        >
          ${this.showExpired ? 'Hide' : 'Show'} expired keys
        </md-outlined-button>
      </div>
    `;
  }

  private isKeyExpired(key: SshKeyInfo) {
    if (!key.expiration) return false;
    return parseDate(key.expiration) < new Date();
  }

  private renderKeys() {
    const visibleKeys = this.keys.filter(
      key => this.showExpired || !this.isKeyExpired(key)
    );
    if (this.keys.length && !visibleKeys.length) {
      return html`
        <div class="emptyState" role="status">No active SSH keys.</div>
      `;
    }
    if (!visibleKeys.length) {
      return html`
        <div class="emptyState" role="status">
          <gr-icon icon="key" aria-hidden="true"></gr-icon>
          <strong>
            ${this.keysToRemove.length
              ? 'No remaining SSH keys'
              : 'No SSH keys'}
          </strong>
          <span>
            ${this.keysToRemove.length
              ? 'Save your changes to remove the selected keys, or reset to restore them.'
              : 'Add a public SSH key below to authenticate using SSH.'}
          </span>
        </div>
      `;
    }
    return html`
      <div class="table-container">
        <table role="table" aria-label="SSH keys">
          <thead role="rowgroup">
            <tr role="row">
              <th class="typeHeader" scope="col" role="columnheader">Type</th>
              <th scope="col" role="columnheader">Comment</th>
              <th class="keyHeader" scope="col" role="columnheader">
                Public key
              </th>
              <th class="statusHeader" scope="col" role="columnheader">
                Status
              </th>
              <th class="expirationHeader" scope="col" role="columnheader">
                Expiration date
              </th>
              <th class="actionsHeader" scope="col" role="columnheader">
                Actions
              </th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            ${repeat(
              visibleKeys,
              key => key.seq,
              key => this.renderKey(key)
            )}
          </tbody>
        </table>
      </div>
    `;
  }

  private renderKey(key: SshKeyInfo) {
    const name = key.comment || `SSH key ${key.seq}`;
    const expired = this.isKeyExpired(key);
    const status = expired ? 'Expired' : key.valid ? 'Valid' : 'Invalid';
    return html`
      <tr role="row" class=${expired ? 'expiredRow' : nothing}>
        <td class="typeCell" role="cell">
          <span class="keyType">${this.keyType(key)}</span>
        </td>
        <td class="commentColumn" role="cell">
          <span class="mobileDetailLabel" aria-hidden="true">Comment</span>
          <span class="commentValue">${name}</span>
        </td>
        <td class="keyCell" role="cell">
          <div class="keyActions">
            <md-outlined-button
              class="viewButton"
              aria-label=${`View public key: ${name}`}
              aria-haspopup="dialog"
              @click=${() => this.showKey(key)}
            >
              <gr-icon
                icon="visibility"
                slot="icon"
                aria-hidden="true"
              ></gr-icon>
              View key
            </md-outlined-button>
            ${this.renderCopyKey(key.ssh_public_key)}
          </div>
        </td>
        <td class="statusCell" role="cell">
          <span
            class=${expired
              ? 'status expired'
              : key.valid
              ? 'status positive'
              : 'status invalid'}
          >
            <gr-icon
              icon=${key.valid && !expired ? 'check_circle' : 'error'}
              filled
              aria-hidden="true"
            ></gr-icon>
            ${status}
          </span>
        </td>
        <td class="expirationCell" role="cell">
          <span class="mobileDetailLabel" aria-hidden="true">
            Expiration date
          </span>
          ${key.expiration
            ? html`
                <gr-date-formatter
                  withTooltip
                  showDateAndTime
                  dateFormat="STD"
                  .dateStr=${key.expiration}
                ></gr-date-formatter>
              `
            : 'No expiration'}
        </td>
        <td class="actionsCell" role="cell">
          <md-outlined-button
            class="removeButton"
            title="Delete SSH key"
            aria-label=${`Delete SSH key: ${name}`}
            ?disabled=${this.busy}
            @click=${() => this.handleDeleteKey(key)}
          >
            <gr-icon icon="delete" slot="icon" aria-hidden="true"></gr-icon>
            Delete
          </md-outlined-button>
        </td>
      </tr>
    `;
  }

  private keyType(key: SshKeyInfo) {
    // Keep unfamiliar algorithms visible rather than mislabelling them.
    switch (key.algorithm) {
      case 'ssh-ed25519':
        return 'ED25519';
      case 'ssh-rsa':
        return 'RSA';
      case 'ssh-dss':
        return 'DSA';
      default:
        return key.algorithm || 'Unknown';
    }
  }

  private renderCopyKey(key: string) {
    return html`
      <md-outlined-button
        class="copyButton"
        title="Copy SSH public key to clipboard"
        aria-label="Copy SSH public key to clipboard"
        ?disabled=${!key}
        @click=${() => this.copyKey(key)}
      >
        <gr-icon icon="content_copy" slot="icon" aria-hidden="true"></gr-icon>
        Copy
      </md-outlined-button>
    `;
  }

  private renderActions() {
    return html`
      <div class="actions">
        <md-filled-button
          id="saveKeys"
          ?disabled=${!this.hasUnsavedChanges || this.busy}
          @click=${() => this.save()}
        >
          <gr-icon icon="check" slot="icon" aria-hidden="true"></gr-icon>
          Save Changes
        </md-filled-button>
        <md-outlined-button
          id="resetKeys"
          ?disabled=${!this.hasUnsavedChanges || this.busy}
          @click=${() => this.reset()}
        >
          <gr-icon icon="refresh" slot="icon" aria-hidden="true"></gr-icon>
          Reset
        </md-outlined-button>
      </div>
      ${this.keysToRemove.length
        ? html` <p class="pendingMessage" role="status">
            ${this.keysToRemove.length} SSH
            ${this.keysToRemove.length === 1 ? 'key' : 'keys'} marked for
            deletion. Save Changes to apply, or Reset to undo.
          </p>`
        : nothing}
    `;
  }

  private renderAddKey() {
    const lifetimeHelp =
      `Max. allowed lifetime: ${formatLifetime(this.maxLifetime).trim()}. ` +
      'Leave empty to use the maximum allowed lifetime.';
    return html`
      <fieldset class="addKey" aria-labelledby="addKeyHeading">
        <h3 id="addKeyHeading">Add SSH key</h3>
        <div class="addFields">
          <label for="newKey">New SSH public key</label>
          <md-outlined-text-field
            id="newKey"
            type="textarea"
            rows="3"
            aria-label="New SSH public key"
            aria-describedby="newKeyHelp"
            placeholder="Paste your SSH public key"
            autocomplete="off"
            spellcheck="false"
            ?disabled=${this.busy}
            .value=${live(this.newKey)}
            @input=${(e: Event) => {
              this.newKey = (e.target as MdOutlinedTextField).value;
            }}
          ></md-outlined-text-field>
          <p id="newKeyHelp" class="help">${PUBLIC_KEY_DESCRIPTION}</p>
          <label for="lifetime">Lifetime (optional)</label>
          <md-outlined-text-field
            id="lifetime"
            aria-label="Lifetime (optional)"
            aria-describedby="lifetimeHelp"
            placeholder="e.g. 30d"
            ?disabled=${this.busy}
            .value=${live(this.newLifetime)}
            @input=${() => {
              this.newLifetime = this.lifetimeEditor.value;
            }}
          ></md-outlined-text-field>
          <p id="lifetimeHelp" class="help">${lifetimeHelp}</p>
          <md-filled-button
            id="addButton"
            ?disabled=${this.busy || !this.newKey.trim()}
            @click=${() => this.handleAddKey()}
          >
            <gr-icon icon="add" slot="icon" aria-hidden="true"></gr-icon>
            Add SSH key
          </md-filled-button>
        </div>
      </fieldset>
    `;
  }

  private renderViewKeyDialog() {
    return html`
      <dialog id="viewKeyModal" aria-labelledby="viewKeyHeading">
        <header class="dialogHeader">
          <h2 id="viewKeyHeading">SSH public key</h2>
        </header>
        <div class="dialogBody">
          <section class="dialogField" aria-labelledby="publicKeyLabel">
            <div class="dialogFieldHeader">
              <h3 id="publicKeyLabel" class="dialogLabel">Public key</h3>
              ${this.renderCopyKey(this.keyToView?.ssh_public_key ?? '')}
            </div>
            <div class="keyValue">
              <pre class="publicKey">${this.keyToView?.ssh_public_key}</pre>
            </div>
          </section>
        </div>
        <footer class="dialogActions">
          <md-filled-button autofocus @click=${() => this.viewKeyModal.close()}>
            Close
          </md-filled-button>
        </footer>
      </dialog>
    `;
  }

  async loadData() {
    const keys = await this.restApiService.getAccountSSHKeys();
    if (!keys) return;
    this.savedKeys = [...keys];
    this.reset();
  }

  // Deletions are staged until Save Changes is clicked.
  async save() {
    if (this.busy || !this.keysToRemove.length) return;
    this.busy = true;
    this.errorMessage = '';
    try {
      for (const key of this.keysToRemove) {
        const response = await this.restApiService.deleteAccountSSHKey(
          `${key.seq}`
        );
        if (!response.ok) throw new Error('SSH key deletion failed');
        // Do not retry or restore keys that have already been deleted.
        this.savedKeys = this.savedKeys.filter(saved => saved.seq !== key.seq);
        this.keysToRemove = this.keysToRemove.filter(
          pending => pending.seq !== key.seq
        );
      }
    } catch {
      this.errorMessage =
        'Unable to delete all selected SSH keys. Please retry or reset your remaining changes.';
    } finally {
      this.hasUnsavedChanges = this.keysToRemove.length > 0;
      this.busy = false;
    }
  }

  // Reset only pending deletions; adding a key saves it immediately.
  reset() {
    if (this.busy) return;
    this.keys = [...this.savedKeys];
    this.keysToRemove = [];
    this.hasUnsavedChanges = false;
    this.errorMessage = '';
  }

  private async showKey(key: SshKeyInfo) {
    this.keyToView = key;
    await this.updateComplete;
    if (!this.viewKeyModal.open) this.viewKeyModal.showModal();
  }

  private async copyKey(key: string) {
    try {
      await copyToClipboard(key, 'SSH public key');
    } catch {
      fireAlert(this, 'Unable to copy SSH public key to clipboard.');
    }
  }

  private handleDeleteKey(key: SshKeyInfo) {
    if (this.busy || !this.keys.some(existing => existing.seq === key.seq))
      return;
    this.keysToRemove = [...this.keysToRemove, key];
    this.keys = this.keys.filter(existing => existing.seq !== key.seq);
    this.hasUnsavedChanges = true;
  }

  // Adding a key is independent of the staged deletion list.
  async handleAddKey() {
    const publicKey = this.newKey.trim();
    if (this.busy || !publicKey) return;
    this.busy = true;
    this.errorMessage = '';
    try {
      const key = await this.restApiService.addAccountSSHKey(
        publicKey,
        this.newLifetime.trim()
      );
      this.savedKeys = [...this.savedKeys, key];
      this.keys = [...this.keys, key];
      this.newKey = '';
      this.newLifetime = '';
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.errorMessage = `Failed to add SSH key: ${message}`;
      fireAlert(this, this.errorMessage);
    } finally {
      this.busy = false;
    }
  }
}
