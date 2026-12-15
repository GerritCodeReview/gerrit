/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '@material/web/button/filled-button';
import '@material/web/button/outlined-button';
import '@material/web/iconbutton/outlined-icon-button';
import '@material/web/textfield/outlined-text-field';
import {MdFilledButton} from '@material/web/button/filled-button';
import {MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import '../../shared/gr-icon/gr-icon';
import {GpgKeyId, GpgKeyInfo, GpgKeyInfoStatus} from '../../../api/rest-api';
import {getAppContext} from '../../../services/app-context';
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
  'Paste an ASCII-armored public key (exported with gpg --armor ' +
  '--export). Never paste your private key.';

type AccountGpgKey = GpgKeyInfo & {id: GpgKeyId};

declare global {
  interface HTMLElementTagNameMap {
    'gr-gpg-editor': GrGpgEditor;
  }
}

@customElement('gr-gpg-editor')
export class GrGpgEditor extends LitElement {
  @property({type: Boolean})
  hasUnsavedChanges = false;

  @property({type: Array})
  keys: AccountGpgKey[] = [];

  @property({type: Object})
  keyToView?: AccountGpgKey;

  @property({type: String})
  newKey = '';

  @property({type: Array})
  keysToRemove: AccountGpgKey[] = [];

  @state() private busy = false;

  @state() private errorMessage = '';

  @query('#addButton') addButton!: MdFilledButton;

  @query('#newKey') newKeyEditor!: MdOutlinedTextField;

  @query('#viewKeyModal') viewKeyModal!: HTMLDialogElement;

  private prevHasUnsavedChanges = false;

  // Keep the server order so Reset restores the original list, including
  // any keys that have been added successfully since loading the page.
  private savedKeys: AccountGpgKey[] = [];

  private readonly restApiService = getAppContext().restApiService;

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
        @supports (color: color-mix(in srgb, black, white)) {
          :host {
            --key-table-header: color-mix(
              in srgb,
              var(
                  --settings-card-header-background,
                  var(--table-header-background-color)
                )
                85%,
              var(--background-color-primary)
            );
          }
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
          text-transform: uppercase;
          letter-spacing: 0.04em;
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
          width: 116px;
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
        .cardOpen {
          display: none;
        }
        .statusHeader {
          width: 112px;
        }
        .keyHeader {
          width: 212px;
        }
        .actionsHeader {
          width: 88px;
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
        .status.invalid {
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
        .viewButton {
          --md-outlined-button-container-height: 34px;
          --md-outlined-button-icon-size: 18px;
          --md-outlined-button-leading-space: 8px;
          --md-outlined-button-trailing-space: 8px;
          --md-outlined-button-label-text-color: var(--link-color);
          white-space: nowrap;
        }
        md-outlined-icon-button {
          --md-outlined-icon-button-container-width: 44px;
          --md-outlined-icon-button-container-height: 34px;
          --md-outlined-icon-button-container-shape: 8px;
          --md-outlined-icon-button-outline-color: var(
            --prominent-border-color,
            var(--border-color)
          );
          --md-outlined-icon-button-icon-size: 20px;
          --md-outlined-icon-button-icon-color: var(--deemphasized-text-color);
          --md-outlined-icon-button-hover-icon-color: var(--primary-text-color);
          --md-outlined-icon-button-focus-icon-color: var(--primary-text-color);
          --md-outlined-icon-button-pressed-icon-color: var(
            --primary-text-color
          );
          --md-outlined-icon-button-hover-state-layer-color: var(
            --primary-text-color
          );
          --md-outlined-icon-button-pressed-state-layer-color: var(
            --primary-text-color
          );
          flex-shrink: 0;
        }
        .removeButton {
          --md-outlined-icon-button-icon-color: var(--error-text-color);
          --md-outlined-icon-button-hover-icon-color: var(--error-text-color);
          --md-outlined-icon-button-focus-icon-color: var(--error-text-color);
          --md-outlined-icon-button-pressed-icon-color: var(--error-text-color);
          --md-outlined-icon-button-hover-state-layer-color: var(
            --error-text-color
          );
          --md-outlined-icon-button-pressed-state-layer-color: var(
            --error-text-color
          );
        }
        md-outlined-icon-button gr-icon {
          --gr-icon-size: 20px;
          color: inherit;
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
          padding: var(--spacing-xl);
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
          padding: var(--spacing-xl);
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
          padding: var(--spacing-l) var(--spacing-xl);
          border-top: 1px solid var(--border-color);
        }
        .dialogActions md-filled-button,
        .dialogActions md-outlined-button {
          max-width: 100%;
          --md-filled-button-container-height: 40px;
          --md-outlined-button-container-height: 40px;

          --md-filled-button-container-shape: 6px;
          --md-outlined-button-container-shape: 6px;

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
          width: 38rem;
        }
        .keyValue {
          display: grid;
          grid-template-columns: minmax(0, 1fr) auto;
          align-items: start;
          gap: var(--spacing-s);
          padding: var(--spacing-s);
          border: 1px solid var(--border-color);
          border-radius: 8px;
          background: var(--view-background-color);
        }
        .dialogLabel {
          font-weight: var(--font-weight-medium);
          margin: 0 0 var(--spacing-s);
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
        @container key-editor (max-width: 640px) {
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
            gap: var(--spacing-s);
          }
          tbody tr {
            display: grid;
            position: relative;
            grid-template-columns: minmax(0, 1fr) auto auto;
            grid-template-areas:
              'type type type'
              'comment comment comment'
              'status key actions';
            align-items: center;
            gap: var(--spacing-s) 8px;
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
            padding-inline-end: 28px;
          }
          tbody tr td.commentColumn {
            grid-area: comment;
            padding-inline-end: 28px;
          }
          .statusCell {
            grid-area: status;
          }
          /* A real keyboard-accessible button covers the card. Copy and Delete
             are separate controls above it, not nested interactive elements. */
          .cardOpen {
            display: flex;
            position: absolute;
            inset: 0;
            z-index: 1;
            justify-content: flex-end;
            align-items: flex-start;
            padding: 12px;
            border: 0;
            border-radius: inherit;
            background: transparent;
            color: var(--deemphasized-text-color);
            cursor: pointer;
          }
          @media (hover: hover) {
            .cardOpen:hover {
              box-shadow: inset 0 0 0 1px
                var(--prominent-border-color, var(--border-color));
            }
          }
          .cardOpen:focus-visible {
            outline: 2px solid var(--link-color);
            outline-offset: 2px;
          }
          .cardOpen gr-icon {
            --gr-icon-size: 24px;
          }
          .viewButton {
            display: none;
          }
          .keyActions .copyButton,
          .removeButton {
            position: relative;
            z-index: 2;
          }
          .keyCell {
            grid-area: key;
          }
          .actionsCell {
            grid-area: actions;
          }
          .keyActions {
            justify-content: flex-end;
          }
          .statusCell {
            min-width: 0;
          }
          md-filled-button,
          md-outlined-button {
            --md-filled-button-container-height: 44px;
            --md-outlined-button-container-height: 44px;
          }
          md-outlined-icon-button {
            --md-outlined-icon-button-container-height: 44px;
          }
        }
      `,
    ];
  }

  override render() {
    return html`
      ${this.renderKeys()} ${this.renderActions()} ${this.renderAddKey()}
      ${this.errorMessage
        ? html`<p class="errorMessage" role="alert">${this.errorMessage}</p>`
        : nothing}
      ${this.renderViewKeyDialog()}
    `;
  }

  private renderKeys() {
    if (!this.keys.length) {
      return html`
        <div class="emptyState" role="status">
          <gr-icon icon="key" aria-hidden="true"></gr-icon>
          <strong>
            ${this.keysToRemove.length
              ? 'No remaining GPG keys'
              : 'No GPG keys'}
          </strong>
          <span>
            ${this.keysToRemove.length
              ? 'Save your changes to remove the selected keys, or reset to restore them.'
              : 'Add a GPG public key below to verify signed commits.'}
          </span>
        </div>
      `;
    }
    return html`
      <div class="table-container">
        <table role="table" aria-label="GPG keys">
          <thead role="rowgroup">
            <tr role="row">
              <th class="typeHeader" scope="col" role="columnheader">Key ID</th>
              <th scope="col" role="columnheader">User IDs</th>
              <th class="keyHeader" scope="col" role="columnheader">
                Public key
              </th>
              <th class="statusHeader" scope="col" role="columnheader">
                Status
              </th>
              <th class="actionsHeader" scope="col" role="columnheader">
                Actions
              </th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            ${repeat(
              this.keys,
              key => key.id,
              key => this.renderKey(key)
            )}
          </tbody>
        </table>
      </div>
    `;
  }

  private renderKey(key: AccountGpgKey) {
    const name = key.id;
    return html`
      <tr role="row">
        <td class="typeCell" role="cell">
          <span class="keyType">${key.id}</span>
          <button
            type="button"
            class="cardOpen"
            aria-label=${`View public key: ${name}`}
            aria-haspopup="dialog"
            @click=${() => this.showKey(key)}
          >
            <gr-icon icon="chevron_right" aria-hidden="true"></gr-icon>
          </button>
        </td>
        <td class="commentColumn" role="cell">
          <div class="userIds">
            ${key.user_ids?.length
              ? key.user_ids.map(id => html`<div>${id}</div>`)
              : 'No user IDs'}
          </div>
          ${key.problems?.length
            ? html` <ul class="keyProblems">
                ${key.problems.map(problem => html`<li>${problem}</li>`)}
              </ul>`
            : nothing}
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
              Public key
            </md-outlined-button>
            ${this.renderCopyKey(key.key ?? '', 'GPG public key')}
          </div>
        </td>
        <td class="statusCell" role="cell">${this.renderStatus(key.status)}</td>
        <td class="actionsCell" role="cell">
          <md-outlined-icon-button
            class="removeButton"
            title="Delete GPG key"
            aria-label=${`Delete GPG key: ${name}`}
            ?disabled=${this.busy}
            @click=${() => this.handleDeleteKey(key)}
            ><gr-icon icon="delete" aria-hidden="true"></gr-icon
          ></md-outlined-icon-button>
        </td>
      </tr>
    `;
  }

  private renderStatus(status?: GpgKeyInfoStatus) {
    const trusted = status === GpgKeyInfoStatus.TRUSTED;
    const bad = status === GpgKeyInfoStatus.BAD;
    const icon = bad ? 'error' : status ? 'check_circle' : 'help';
    const cssClass = trusted
      ? 'status positive'
      : bad
      ? 'status invalid'
      : 'status';
    return html`
      <span class=${cssClass}>
        <gr-icon icon=${icon} filled aria-hidden="true"></gr-icon>
        ${status ?? 'Unknown'}
      </span>
    `;
  }

  private renderCopyKey(value: string, label: string) {
    return html`
      <md-outlined-icon-button
        class="copyButton"
        title=${`Copy ${label} to clipboard`}
        aria-label=${`Copy ${label} to clipboard`}
        ?disabled=${!value}
        @click=${() => this.copyKey(value, label)}
      >
        <gr-icon icon="content_copy" aria-hidden="true"></gr-icon>
      </md-outlined-icon-button>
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
            ${this.keysToRemove.length} GPG
            ${this.keysToRemove.length === 1 ? 'key' : 'keys'} marked for
            deletion. Save Changes to apply, or Reset to undo.
          </p>`
        : nothing}
    `;
  }

  private renderAddKey() {
    return html`
      <fieldset class="addKey" aria-labelledby="addKeyHeading">
        <h3 id="addKeyHeading">Add GPG key</h3>
        <div class="addFields">
          <label for="newKey">New GPG public key</label>
          <md-outlined-text-field
            id="newKey"
            type="textarea"
            rows="3"
            aria-label="New GPG public key"
            aria-describedby="newKeyHelp"
            placeholder="Paste your GPG public key"
            autocomplete="off"
            spellcheck="false"
            ?disabled=${this.busy}
            .value=${live(this.newKey)}
            @input=${(e: Event) => {
              this.newKey = (e.target as MdOutlinedTextField).value;
            }}
          ></md-outlined-text-field>
          <p id="newKeyHelp" class="help">${PUBLIC_KEY_DESCRIPTION}</p>
          <md-filled-button
            id="addButton"
            ?disabled=${this.busy || !this.newKey.trim()}
            @click=${() => this.handleAddKey()}
          >
            <gr-icon icon="add" slot="icon" aria-hidden="true"></gr-icon>
            Add GPG key
          </md-filled-button>
        </div>
      </fieldset>
    `;
  }

  private renderViewKeyDialog() {
    return html`
      <dialog id="viewKeyModal" aria-labelledby="viewKeyHeading">
        <header class="dialogHeader">
          <h2 id="viewKeyHeading">GPG public key</h2>
        </header>
        <div class="dialogBody">
          <section class="dialogField" aria-labelledby="fingerprintLabel">
            <h3 class="dialogLabel" id="fingerprintLabel">Fingerprint</h3>
            <div class="keyValue">
              <pre class="fingerprint">
${this.keyToView?.fingerprint ?? ''}</pre
              >
              ${this.renderCopyKey(
                this.keyToView?.fingerprint ?? '',
                'GPG fingerprint'
              )}
            </div>
          </section>
          <section class="dialogField" aria-labelledby="publicKeyLabel">
            <h3 class="dialogLabel" id="publicKeyLabel">Public key</h3>
            <div class="keyValue">
              <pre class="publicKey">${this.keyToView?.key ?? ''}</pre>
              ${this.renderCopyKey(this.keyToView?.key ?? '', 'GPG public key')}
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
    const keys = await this.restApiService.getAccountGPGKeys();
    if (!keys) return;
    this.savedKeys = this.withIds(keys);
    this.reset();
  }

  private withIds(keys: Record<string, GpgKeyInfo>): AccountGpgKey[] {
    // The REST API omits IDs in map values. Do not mutate cached objects.
    return Object.entries(keys).map(([id, key]) => {
      return {...key, id: id as GpgKeyId};
    });
  }

  // Deletions are staged until Save Changes is clicked.
  async save() {
    if (this.busy || !this.keysToRemove.length) return;
    this.busy = true;
    this.errorMessage = '';
    try {
      for (const key of this.keysToRemove) {
        const response = await this.restApiService.deleteAccountGPGKey(key.id);
        if (!response.ok) throw new Error('GPG key deletion failed');
        // Do not retry or restore keys that have already been deleted.
        this.savedKeys = this.savedKeys.filter(saved => saved.id !== key.id);
        this.keysToRemove = this.keysToRemove.filter(
          pending => pending.id !== key.id
        );
      }
    } catch {
      this.errorMessage =
        'Unable to delete all selected GPG keys. Please retry or reset your remaining changes.';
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

  private async showKey(key: AccountGpgKey) {
    this.keyToView = key;
    await this.updateComplete;
    if (!this.viewKeyModal.open) this.viewKeyModal.showModal();
  }

  private async copyKey(value: string, label: string) {
    try {
      await copyToClipboard(value, label);
    } catch {
      fireAlert(this, `Unable to copy ${label} to clipboard.`);
    }
  }

  private handleDeleteKey(key: AccountGpgKey) {
    if (this.busy || !this.keys.some(existing => existing.id === key.id))
      return;
    this.keysToRemove = [...this.keysToRemove, key];
    this.keys = this.keys.filter(existing => existing.id !== key.id);
    this.hasUnsavedChanges = true;
  }

  // Adding a key is independent of the staged deletion list.
  async handleAddKey() {
    const publicKey = this.newKey.trim();
    if (this.busy || !publicKey) return;
    this.busy = true;
    this.errorMessage = '';
    try {
      const result = await this.restApiService.addAccountGPGKey({
        add: [publicKey],
      });
      // Only modified keys are returned. Merge them with the saved list
      // without resurrecting keys that are still marked for deletion.
      const saved = new Map(this.savedKeys.map(key => [key.id, key]));
      for (const key of this.withIds(result)) saved.set(key.id, key);
      this.savedKeys = [...saved.values()];
      this.keys = this.savedKeys.filter(
        key => !this.keysToRemove.some(pending => pending.id === key.id)
      );
      this.newKey = '';
    } catch {
      this.errorMessage =
        'Unable to add the GPG key. Check the public key and try again.';
    } finally {
      this.busy = false;
    }
  }
}
