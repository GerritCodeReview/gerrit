/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '@material/web/button/outlined-button';
import '../../shared/gr-button/gr-button';
import '../../shared/gr-icon/gr-icon';
import {getBaseUrl} from '../../../utils/url-util';
import {AccountExternalIdInfo, ServerInfo} from '../../../types/common';
import {getAppContext} from '../../../services/app-context';
import {AuthType} from '../../../constants/constants';
import {css, html, LitElement, nothing, PropertyValues} from 'lit';
import {customElement, property, query, state} from 'lit/decorators.js';
import {sharedStyles} from '../../../styles/shared-styles';
import {materialStyles} from '../../../styles/gr-material-styles';
import {assertIsDefined} from '../../../utils/common-util';
import {modalStyles} from '../../../styles/gr-modal-styles';

const DELETE_IDENTITY_DESCRIPTION =
  'This external identity will be removed from your account.';

const AUTH = [AuthType.OPENID, AuthType.OAUTH];

@customElement('gr-identities')
export class GrIdentities extends LitElement {
  @query('#modal') modal?: HTMLDialogElement;

  @state() private identities: AccountExternalIdInfo[] = [];

  @state() private loaded = false;

  // temporary var for communicating with the confirmation dialog
  // private but used in test
  @state() idName?: string;

  @property({type: Object}) serverConfig?: ServerInfo;

  @state() showLinkAnotherIdentity = false;

  private readonly restApiService = getAppContext().restApiService;

  override willUpdate(changedProperties: PropertyValues) {
    if (changedProperties.has('serverConfig')) {
      this.showLinkAnotherIdentity = this.computeShowLinkAnotherIdentity();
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
          container: identities / inline-size;
          --md-sys-color-primary: var(--link-color);
          --md-sys-color-on-surface: var(--primary-text-color);
          --md-sys-color-on-surface-variant: var(--deemphasized-text-color);
        }
        .tableContainer {
          border: 1px solid var(--border-color);
          border-radius: 8px;
          overflow: hidden;
        }
        table {
          width: 100%;
          table-layout: auto;
          border-collapse: collapse;
        }
        th,
        td {
          padding: 10px 12px;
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
        /* Let the status and action columns take their intrinsic width.
           The identity column uses the remaining space. */
        .emailColumn {
          width: 28%;
        }
        .statusColumn,
        .deleteColumn {
          width: 1%;
          white-space: nowrap;
          overflow-wrap: normal;
        }
        .deleteColumn {
          text-align: end;
        }
        .identity {
          display: flex;
          align-items: center;
          gap: var(--spacing-m);
          min-width: 0;
        }
        .identityIcon {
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
        .identityIcon gr-icon {
          color: inherit;
          --gr-icon-size: 20px;
        }
        .identityValue {
          min-width: 0;
          font-weight: var(--font-weight-medium);
          overflow-wrap: anywhere;
        }
        .emailAddress {
          display: block;
          overflow-wrap: anywhere;
        }
        .missingValue {
          color: var(--deemphasized-text-color);
        }
        .mobileLabel {
          display: none;
        }
        .trustStatus {
          display: inline-flex;
          align-items: center;
          gap: var(--spacing-xs);
          padding: 4px 8px;
          border-radius: 999px;
          background: var(--background-color-secondary);
          color: var(--deemphasized-text-color);
          font-size: var(--font-size-small);
          line-height: 1.4;
          white-space: nowrap;
          overflow-wrap: normal;
        }
        .trustStatus gr-icon {
          color: inherit;
          --gr-icon-size: 16px;
          flex: none;
        }
        .trustStatus.trusted {
          color: var(--positive-green-text-color);
          background: color-mix(
            in srgb,
            var(--positive-green-text-color) 12%,
            var(--background-color-primary)
          );
        }
        .deleteButton {
          white-space: nowrap;
          overflow-wrap: normal;
          --md-sys-color-primary: var(--error-text-color);
          --md-focus-ring-color: var(--error-text-color);
          --md-outlined-button-container-height: 36px;
          --md-outlined-button-container-shape: 8px;
          --md-outlined-button-leading-space: 10px;
          --md-outlined-button-trailing-space: 10px;
          --md-outlined-button-icon-size: 18px;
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
        .deleteButton gr-icon {
          color: var(--error-text-color);
          --gr-icon-size: 18px;
        }
        .emptyState {
          padding: var(--spacing-l);
          border: 1px dashed var(--border-color);
          border-radius: 8px;
          color: var(--deemphasized-text-color);
          text-align: center;
        }
        .linkAnotherIdentity {
          margin-top: var(--spacing-m);
        }
        #modal {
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
        #modal[open] {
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
          #modal {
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
        #modal {
          width: 28rem;
        }
        .identityToDelete .summaryLabel {
          display: block;
          color: var(--deemphasized-text-color);
          font-size: var(--font-size-small);
          margin-bottom: 4px;
        }
        #identity-to-delete {
          font-weight: var(--font-weight-medium);
        }
        .identityToDelete {
          padding: var(--spacing-m);
          border: 1px solid var(--border-color);
          border-radius: 8px;
          background: var(--background-color-secondary);
          overflow-wrap: anywhere;
        }
        #delete-identity-warning,
        #delete-identity-description {
          margin: 0 0 var(--spacing-m);
        }
        @container identities (max-width: 640px) {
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
            align-items: center;
            gap: var(--spacing-m);
            padding: 12px;
            border: 1px solid var(--border-color);
            border-radius: 12px;
            background: var(--background-color-primary);
          }
          tbody td {
            min-width: 0;
            padding: 0;
          }
          .identityColumn,
          .emailColumn {
            grid-column: 1 / -1;
          }
          .identity {
            align-items: flex-start;
          }
          .identityValue {
            align-self: center;
          }
          .emailColumn,
          .statusColumn,
          .deleteColumn {
            width: auto;
          }
          .emailColumn {
            padding-inline-start: calc(32px + var(--spacing-m));
          }
          .mobileLabel {
            display: block;
            margin-bottom: var(--spacing-xs);
            color: var(--deemphasized-text-color);
            font-size: var(--font-size-small);
          }
          .emailColumn.noMobileEmail,
          .deleteColumn.noAction {
            display: none;
          }
          .statusColumn {
            display: flex;
            align-items: center;
            grid-column: 1;
          }
          .deleteColumn {
            display: flex;
            align-items: center;
            grid-column: 2;
            justify-self: end;
          }
          .deleteButton {
            --md-outlined-button-container-height: 44px;
          }
        }
        @container identities (max-width: 260px) {
          /* Stack the controls when they cannot fit on the same row. */
          tbody tr {
            grid-template-columns: minmax(0, 1fr);
          }
          .deleteColumn {
            grid-column: 1;
          }
        }
        @container identities (width > 640px) {
          tbody tr:nth-child(even) > td {
            background: var(--settings-row-background, transparent);
          }
        }
      `,
    ];
  }

  override render() {
    const identities = this.getIdentities();
    const showActions = identities.some(account => account.can_delete);
    return html`
      ${identities.length
        ? html`
            <div class="tableContainer">
              <table role="table" aria-label="Identities">
                <thead role="rowgroup">
                  <tr role="row">
                    <th id="external-id" scope="col" role="columnheader">
                      External ID
                    </th>
                    <th
                      id="identity-email"
                      class="emailColumn"
                      scope="col"
                      role="columnheader"
                    >
                      Email address
                    </th>
                    <th
                      id="identity-status"
                      class="statusColumn"
                      scope="col"
                      role="columnheader"
                    >
                      Status
                    </th>
                    ${showActions
                      ? html`
                          <th
                            id="identity-actions"
                            class="deleteColumn"
                            scope="col"
                            role="columnheader"
                          >
                            Actions
                          </th>
                        `
                      : nothing}
                  </tr>
                </thead>
                <tbody role="rowgroup">
                  ${identities.map(account =>
                    this.renderIdentity(account, showActions)
                  )}
                </tbody>
              </table>
            </div>
          `
        : this.loaded
        ? html` <div class="emptyState" role="status">
            No external identities.
          </div>`
        : nothing}
      ${this.showLinkAnotherIdentity
        ? html`
            <div class="linkAnotherIdentity">
              <a href=${this.computeLinkAnotherIdentity()}>
                <gr-button id="linkAnotherIdentity" link="">
                  Link Another Identity
                </gr-button>
              </a>
            </div>
          `
        : nothing}
      <dialog
        id="modal"
        class="confirmationDialog"
        aria-labelledby="delete-identity-title"
        aria-describedby="delete-identity-warning delete-identity-description identity-to-delete"
      >
        <header class="dialogHeader">
          <h2 id="delete-identity-title">Delete identity?</h2>
        </header>
        <div class="dialogBody">
          <p id="delete-identity-warning">This action cannot be undone.</p>
          <p id="delete-identity-description">${DELETE_IDENTITY_DESCRIPTION}</p>
          <div class="identityToDelete">
            <span class="summaryLabel">Identity</span>
            <div id="identity-to-delete">${this.idName}</div>
          </div>
        </div>
        <footer class="dialogActions">
          <md-outlined-button
            id="cancel-identity-deletion"
            autofocus
            @click=${this.handleConfirmDialogCancel}
            >Cancel</md-outlined-button
          >
          <md-outlined-button
            id="confirm-identity-deletion"
            class="destructiveAction"
            ?disabled=${!this.idName}
            @click=${this.handleDeleteItemConfirm}
          >
            <gr-icon icon="delete" slot="icon" aria-hidden="true"></gr-icon>
            Delete
          </md-outlined-button>
        </footer>
      </dialog>
    `;
  }

  private getIdentityIcon(identity: string) {
    // Use the actual external ID scheme, not the associated email address.
    // Unknown schemes can be supplied by authentication plugins.
    if (identity.startsWith('http://') || identity.startsWith('https://')) {
      return 'language';
    }
    if (identity.startsWith('mailto:')) return 'mail';
    if (identity.startsWith('gerrit:')) return 'person';
    if (identity.startsWith('gpgkey:')) return 'key';
    return 'fingerprint';
  }

  private renderIdentity(account: AccountExternalIdInfo, showActions: boolean) {
    const {identity, email_address: email} = account;
    // Keep distinct API fields on desktop, but avoid repeating an email
    // already visible in a mailto identity on mobile.
    const showMobileEmail = !!email && identity !== `mailto:${email}`;
    return html`
      <tr role="row">
        <td class="identityColumn" headers="external-id" role="cell">
          <div class="identity">
            <span class="identityIcon">
              <gr-icon
                icon=${this.getIdentityIcon(identity)}
                aria-hidden="true"
              ></gr-icon>
            </span>
            <span class="identityValue">${identity}</span>
          </div>
        </td>
        <td
          class=${showMobileEmail ? 'emailColumn' : 'emailColumn noMobileEmail'}
          headers="identity-email"
          role="cell"
        >
          ${email
            ? html`
                <span class="mobileLabel" aria-hidden="true"
                  >Email address</span
                >
                <span class="emailAddress">${email}</span>
              `
            : html`
                <span class="missingValue" title="No associated email">—</span>
              `}
        </td>
        <td class="statusColumn" headers="identity-status" role="cell">
          <span
            class=${account.trusted ? 'trustStatus trusted' : 'trustStatus'}
          >
            <gr-icon
              icon=${account.trusted ? 'check' : 'block'}
              aria-hidden="true"
            ></gr-icon>
            ${account.trusted ? 'Trusted' : 'Not trusted'}
          </span>
        </td>
        ${showActions
          ? html`
              <td
                class=${account.can_delete
                  ? 'deleteColumn'
                  : 'deleteColumn noAction'}
                headers="identity-actions"
                role="cell"
              >
                ${account.can_delete
                  ? html`
                      <md-outlined-button
                        class="deleteButton"
                        aria-label=${`Delete identity ${identity}`}
                        @click=${() => this.handleDeleteItem(identity)}
                      >
                        <gr-icon
                          icon="delete"
                          slot="icon"
                          aria-hidden="true"
                        ></gr-icon>
                        Delete
                      </md-outlined-button>
                    `
                  : html`
                      <span class="missingValue" title="Cannot delete">—</span>
                    `}
              </td>
            `
          : nothing}
      </tr>
    `;
  }

  // private but used in test
  getIdentities() {
    return this.identities.filter(
      account => !account.identity.startsWith('username:')
    );
  }

  loadData() {
    return this.restApiService.getExternalIds().then(ids => {
      this.identities = ids ?? [];
      this.loaded = true;
    });
  }

  private handleDeleteItem(name: string) {
    this.idName = name;
    this.modal?.showModal();
  }

  private handleConfirmDialogCancel() {
    this.modal?.close();
  }

  handleDeleteItemConfirm() {
    this.modal?.close();
    assertIsDefined(this.idName);
    return this.restApiService.deleteAccountIdentity([this.idName]).then(() => {
      this.loadData();
    });
  }

  // private but used in test
  computeShowLinkAnotherIdentity() {
    if (this.serverConfig?.auth?.auth_type) {
      return AUTH.includes(this.serverConfig.auth.auth_type);
    }
    return false;
  }

  private computeLinkAnotherIdentity() {
    const baseUrl = getBaseUrl() || '';
    let pathname = window.location.pathname;
    if (baseUrl) {
      pathname = '/' + pathname.substring(baseUrl.length);
    }
    return baseUrl + '/login/' + encodeURIComponent(pathname) + '?link';
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gr-identities': GrIdentities;
  }
}
