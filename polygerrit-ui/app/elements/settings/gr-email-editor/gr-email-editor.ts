/**
 * @license
 * Copyright 2016 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '@material/web/button/filled-button';
import '@material/web/button/outlined-button';
import '@material/web/textfield/outlined-text-field';
import {MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import '../../shared/gr-icon/gr-icon';
import {EmailInfo} from '../../../types/common';
import {getAppContext} from '../../../services/app-context';
import {css, html, LitElement} from 'lit';
import {repeat} from 'lit/directives/repeat.js';
import {live} from 'lit/directives/live.js';
import {customElement, state} from 'lit/decorators.js';
import {sharedStyles} from '../../../styles/shared-styles';
import {grFormStyles} from '../../../styles/gr-form-styles';
import {ValueChangedEvent} from '../../../types/events';
import {fire} from '../../../utils/event-util';
import {deepClone} from '../../../utils/deep-util';
import {userModelToken} from '../../../models/user/user-model';
import {resolve} from '../../../models/dependency';
import {subscribe} from '../../lit/subscription-controller';
import '@material/web/radio/radio';
import {MdRadio} from '@material/web/radio/radio';
import {materialStyles} from '../../../styles/gr-material-styles';

const NEW_EMAIL_HELP =
  'Verify your new email address before using it with your account.';

const VERIFICATION_EMAIL_INSTRUCTIONS = '. Please check your inbox.';

@customElement('gr-email-editor')
export class GrEmailEditor extends LitElement {
  @state() private originalEmails: EmailInfo[] = [];

  /* private but used in test */
  @state() emails: EmailInfo[] = [];

  /* private but used in test */
  @state() emailsToRemove: EmailInfo[] = [];

  /* private but used in test */
  @state() newPreferred = '';

  /* private but used in test */
  @state() newAvatar = '';

  // private but used in test
  @state() newEmail?: string;

  // private but used in test
  @state() addingEmail = false;

  // private but used in test
  @state() lastSentVerificationEmail?: string | null = null;

  readonly restApiService = getAppContext().restApiService;

  private readonly getUserModel = resolve(this, userModelToken);

  constructor() {
    super();
    subscribe(
      this,
      () => this.getUserModel().emails$,
      x => {
        if (!x) return;
        this.originalEmails = deepClone<EmailInfo[]>(x);
        this.emails = deepClone<EmailInfo[]>(x);
      }
    );
  }

  static override get styles() {
    return [
      sharedStyles,
      grFormStyles,
      materialStyles,
      css`
        :host {
          display: block;
          min-width: 0;
          container: email-editor / inline-size;
          --md-sys-color-primary: var(--link-color);
          --md-sys-color-on-primary: var(--primary-button-text-color);
          --md-sys-color-on-surface: var(--primary-text-color);
          --md-sys-color-on-surface-variant: var(--deemphasized-text-color);
          --md-focus-ring-color: var(--link-color);
          --email-table-header: var(--table-header-background-color);
        }
        .table-container {
          border: 1px solid var(--border-color);
          border-radius: 10px;
          min-width: 0;
        }
        #emailTable {
          width: 100%;
          table-layout: fixed;
          border-collapse: separate;
          border-spacing: 0;
        }
        #emailTable th,
        #emailTable td {
          box-sizing: border-box;
          padding: 8px 12px;
          vertical-align: middle;
          overflow-wrap: anywhere;
        }
        #emailTable thead th {
          background: var(--email-table-header);
          color: var(--deemphasized-text-color);
          font-size: var(--font-size-small);
          font-weight: var(--font-weight-bold);
          line-height: 18px;
          padding: 6px 12px;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          text-align: center;
          white-space: nowrap;
          border-bottom: 1px solid var(--border-color);
        }
        #emailTable th.emailColumn {
          text-align: start;
          border-start-start-radius: 9px;
        }
        #emailTable th.preferredHeader,
        #emailTable th.avatarHeader {
          width: 100px;
        }
        #emailTable th.actionsHeader {
          width: 88px;
          text-align: end;
          border-start-end-radius: 9px;
        }
        #emailTable tbody tr:not(:last-child) td {
          border-bottom: 1px solid var(--border-color);
        }
        .emailColumn {
          font-weight: var(--font-weight-medium);
          color: var(--primary-text-color);
        }
        .radioOption {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: var(--spacing-xs);
          cursor: pointer;
        }
        md-radio {
          flex: none;
        }
        .mobileLabel {
          display: none;
        }
        .actionsCell {
          text-align: end;
        }
        md-outlined-button {
          --md-outlined-button-container-width: 44px;
          --md-outlined-button-container-height: 34px;
          --md-outlined-button-container-shape: 8px;
          --md-outlined-button-outline-color: var(
            --prominent-border-color,
            var(--border-color)
          );
          --md-outlined-button-icon-size: 20px;
          --md-outlined-button-icon-color: var(--error-text-color);
          --md-outlined-button-hover-icon-color: var(--error-text-color);
          --md-outlined-button-focus-icon-color: var(--error-text-color);
          --md-outlined-button-pressed-icon-color: var(--error-text-color);
          --md-outlined-button-hover-state-layer-color: var(--error-text-color);
          --md-outlined-button-pressed-state-layer-color: var(
            --error-text-color
          );
        }
        md-outlined-button gr-icon {
          --gr-icon-size: 20px;
          color: inherit;
        }
        .emptyState {
          padding: 20px 12px;
          text-align: center;
          color: var(--deemphasized-text-color);
          border: 1px dashed var(--border-color);
          border-radius: 10px;
        }
        /* The email table already has its own bottom border. */
        .email-actions {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: var(--spacing-m);
          margin-top: var(--spacing-m);
        }
        #newEmail {
          min-inline-size: 0;
          border: 0;
          padding: var(--spacing-l) 0 0;
          margin: var(--spacing-l) 0 0;
          border-top: 1px solid var(--border-color);
        }
        .email-add-title {
          color: var(--primary-text-color);
          font-size: var(--font-size-normal);
          font-weight: var(--font-weight-bold);
          line-height: 1.5;
          margin: 0 0 var(--spacing-m);
        }
        .email-add-fields {
          display: grid;
          grid-template-columns: minmax(0, 1fr) auto;
          align-items: end;
          gap: var(--spacing-m);
          /* A single email field does not need the entire desktop card. */
          max-width: 48rem;
        }
        .email-add-field {
          display: grid;
          min-width: 0;
          gap: 6px;
        }
        .email-add-label {
          display: block;
          color: var(--deemphasized-text-color);
          font-size: var(--font-size-small);
          font-weight: var(--font-weight-medium);
          line-height: 1.5;
        }
        #newEmailInput {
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
          --md-outlined-text-field-focus-outline-color: var(--link-color);
        }
        .email-add-help {
          margin: var(--spacing-s) 0 0;
          max-width: 48rem;
          color: var(--deemphasized-text-color);
          font-size: var(--font-size-small);
          line-height: 1.5;
          overflow-wrap: anywhere;
        }
        #verificationSentMessage:not([hidden]) {
          display: flex;
          align-items: flex-start;
          gap: 8px;
          margin-top: 12px;
          padding: 12px;
          border: 1px solid var(--border-color);
          border-radius: 8px;
          background: var(--background-color-secondary);
          overflow-wrap: anywhere;
        }
        #verificationSentMessage p {
          margin: 0;
          min-width: 0;
        }
        .email-actions md-filled-button,
        #sendVerification,
        .email-actions md-outlined-button {
          flex: 0 0 auto;
          max-width: 100%;
          --md-filled-button-leading-space: 16px;
          --md-filled-button-trailing-space: 16px;
          --md-outlined-button-leading-space: 12px;
          --md-outlined-button-trailing-space: 12px;
          --md-filled-button-container-shape: 6px;
          --md-outlined-button-container-shape: 6px;
          --md-filled-button-container-color: var(
            --primary-button-background-color
          );
          --md-filled-button-label-text-color: var(--primary-button-text-color);
          --md-outlined-button-outline-color: var(--link-color);
          --md-outlined-button-label-text-color: var(--link-color);
          --md-sys-color-primary: var(--link-color);
          --md-sys-typescale-label-large-font: var(--font-family);
        }
        .email-actions md-filled-button,
        #sendVerification {
          --md-filled-button-container-height: 40px;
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
        }
        .email-actions md-outlined-button {
          --md-outlined-button-container-height: 40px;
          --md-outlined-button-outline-color: var(
            --prominent-border-color,
            var(--border-color)
          );
          --md-outlined-button-hover-label-text-color: var(--link-color);
          --md-outlined-button-focus-label-text-color: var(--link-color);
          --md-outlined-button-pressed-label-text-color: var(--link-color);
          --md-outlined-button-hover-state-layer-color: var(--link-color);
          --md-outlined-button-pressed-state-layer-color: var(--link-color);
        }
        @container email-editor (max-width: 480px) {
          .email-add-fields {
            grid-template-columns: minmax(0, 1fr);
          }
          #newEmailInput {
            height: 44px;
            --md-outlined-field-top-space: 10px;
            --md-outlined-field-bottom-space: 10px;
          }
          #sendVerification {
            justify-self: start;
            --md-filled-button-container-height: 44px;
          }
        }
        @container email-editor (max-width: 520px) {
          .table-container {
            border: 0;
          }
          #emailTable,
          #emailTable tbody {
            display: block;
          }
          #emailTable thead {
            position: absolute;
            width: 1px;
            height: 1px;
            overflow: hidden;
            clip-path: inset(50%);
          }
          #emailTable tbody {
            display: grid;
            gap: 8px;
          }
          #emailTable tbody tr {
            display: grid;
            grid-template-columns: repeat(4, minmax(0, 1fr));
            align-items: center;
            gap: 4px 8px;
            padding: 12px;
            border: 1px solid var(--border-color);
            border-radius: 12px;
          }
          #emailTable tbody tr td,
          #emailTable tbody tr:not(:last-child) td {
            border: 0;
            padding: 0;
            min-width: 0;
          }
          #emailTable td.emailColumn {
            grid-column: 1 / 4;
            grid-row: 1;
          }
          #emailTable .actionsCell {
            grid-column: 4;
            grid-row: 1;
            align-self: start;
          }
          #emailTable .preferredControl {
            grid-column: 1 / 3;
            grid-row: 2;
          }
          #emailTable .avatarControl {
            grid-column: 3 / -1;
            grid-row: 2;
          }
          .radioOption {
            justify-content: flex-start;
            min-height: 44px;
            gap: 6px;
          }
          .mobileLabel {
            display: inline;
            color: var(--primary-text-color);
            font-size: var(--font-size-normal);
          }
          md-outlined-button {
            --md-outlined-button-container-width: 44px;
            --md-outlined-button-container-height: 44px;
          }
        }
        @container email-editor (max-width: 300px) {
          #emailTable tbody tr {
            grid-template-columns: minmax(0, 1fr) auto;
          }
          #emailTable td.emailColumn {
            grid-column: 1;
          }
          #emailTable .actionsCell {
            grid-column: 2;
          }
          #emailTable .preferredControl,
          #emailTable .avatarControl {
            grid-column: 1 / -1;
          }
          #emailTable .avatarControl {
            grid-row: 3;
          }
        }

        .actionsHeader {
          width: 108px;
        }
        #emailTable .remove-button {
          --md-outlined-button-outline-color: var(--error-text-color);
          --md-outlined-button-label-text-color: var(--error-text-color);
          --md-outlined-button-hover-label-text-color: var(--error-text-color);
          --md-outlined-button-focus-label-text-color: var(--error-text-color);
          --md-outlined-button-pressed-label-text-color: var(
            --error-text-color
          );
        }
        @container email-editor (max-width: 640px) {
          #emailTable tbody tr {
            grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
          }
          #emailTable td.emailColumn {
            grid-column: 1 / -1;
            grid-row: 1;
          }
          #emailTable .preferredControl {
            grid-column: 1;
            grid-row: 2;
          }
          #emailTable .avatarControl {
            grid-column: 2;
            grid-row: 2;
          }
          #emailTable .actionsCell {
            grid-column: 1 / -1;
            grid-row: 3;
            padding-top: var(--spacing-s);
            border-top: 1px solid var(--border-color);
            text-align: end;
          }
        }
        @container email-editor (max-width: 300px) {
          #emailTable .preferredControl,
          #emailTable .avatarControl {
            grid-column: 1 / -1;
          }
          #emailTable .avatarControl {
            grid-row: 3;
          }
          #emailTable .actionsCell {
            grid-row: 4;
          }
        }
        @container email-editor (width > 640px) {
          #emailTable tbody tr:nth-child(even) > td {
            background: var(--settings-row-background, transparent);
          }
        }
      `,
    ];
  }

  override render() {
    return html`
      ${this.renderEmails()} ${this.renderActions()} ${this.renderAddEmail()}
    `;
  }

  private renderEmails() {
    if (!this.emails.length) {
      return html`<div class="emptyState" role="status">
        No email addresses.
      </div>`;
    }
    return html`
      <div class="table-container">
        <table id="emailTable" role="table" aria-label="Email addresses">
          <thead role="rowgroup">
            <tr role="row">
              <th class="emailColumn" role="columnheader" scope="col">Email</th>
              <th class="preferredHeader" role="columnheader" scope="col">
                Preferred
              </th>
              <th class="avatarHeader" role="columnheader" scope="col">
                Avatar
              </th>
              <th class="actionsHeader" role="columnheader" scope="col">
                Actions
              </th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            ${repeat(
              this.emails,
              email => email.email,
              email => this.renderEmail(email)
            )}
          </tbody>
        </table>
      </div>
    `;
  }

  private renderActions() {
    return html`
      <div class="email-actions">
        <md-filled-button
          id="saveEmails"
          ?disabled=${!this.hasUnsavedChanges() || this.addingEmail}
          @click=${() => this.save()}
        >
          <gr-icon icon="check" slot="icon" aria-hidden="true"></gr-icon>
          Save Changes
        </md-filled-button>
        <md-outlined-button
          id="resetEmails"
          ?disabled=${!this.hasUnsavedChanges() || this.addingEmail}
          @click=${() => this.reset()}
        >
          <gr-icon icon="refresh" slot="icon" aria-hidden="true"></gr-icon>
          Reset
        </md-outlined-button>
      </div>
    `;
  }

  private renderAddEmail() {
    const help =
      NEW_EMAIL_HELP +
      (this.hasUnsavedChanges()
        ? ' Save or reset your email changes before sending verification.'
        : '');
    return html`
      <fieldset id="newEmail" aria-labelledby="newEmailHeading">
        <h3 id="newEmailHeading" class="email-add-title">Add email address</h3>
        <div class="email-add-fields">
          <div class="email-add-field">
            <label class="email-add-label" for="newEmailInput"
              >New email address</label
            >
            <md-outlined-text-field
              id="newEmailInput"
              type="email"
              autocomplete="email"
              aria-label="New email address"
              aria-describedby="newEmailHelp"
              placeholder="email@example.com"
              ?disabled=${this.addingEmail}
              .value=${this.newEmail ?? ''}
              @input=${(e: Event) => {
                this.newEmail = (e.target as MdOutlinedTextField).value;
              }}
              @keydown=${this.handleNewEmailKeydown}
            ></md-outlined-text-field>
          </div>
          <md-filled-button
            id="sendVerification"
            ?disabled=${!this.computeAddEmailButtonEnabled()}
            @click=${this.handleAddEmailButton}
          >
            <gr-icon icon="mail" slot="icon" aria-hidden="true"></gr-icon>
            Send Verification
          </md-filled-button>
        </div>
        <p id="newEmailHelp" class="email-add-help">${help}</p>
        <div
          id="verificationSentMessage"
          role="status"
          ?hidden=${!this.lastSentVerificationEmail}
        >
          <gr-icon icon="check_circle" aria-hidden="true"></gr-icon>
          <p>
            A verification email was sent to
            <em>${this.lastSentVerificationEmail}</em
            >${VERIFICATION_EMAIL_INSTRUCTIONS}
          </p>
        </div>
      </fieldset>
    `;
  }

  private renderEmail(email: EmailInfo) {
    return html`
      <tr role="row">
        <td class="emailColumn" role="cell">${email.email}</td>
        <td class="preferredControl" role="cell">
          <label class="radioOption">
            <md-radio
              class="preferredRadio"
              name="preferred"
              aria-label=${`Preferred email: ${email.email}`}
              .value=${email.email}
              .checked=${live(!!email.preferred)}
              ?disabled=${this.addingEmail}
              @change=${this.handlePreferredChange}
            ></md-radio>
            <span class="mobileLabel">Preferred</span>
          </label>
        </td>
        <td class="avatarControl" role="cell">
          <label class="radioOption">
            <md-radio
              class="avatarRadio"
              name="avatar"
              aria-label=${`Avatar email: ${email.email}`}
              .value=${email.email}
              .checked=${live(!!email.avatar)}
              ?disabled=${this.addingEmail}
              @change=${this.handleAvatarChange}
            ></md-radio>
            <span class="mobileLabel">Avatar</span>
          </label>
        </td>
        <td class="actionsCell" role="cell">
          <md-outlined-button
            class="remove-button"
            aria-label=${`Delete ${email.email}`}
            title=${email.preferred
              ? 'Cannot delete the preferred email address'
              : 'Delete email address'}
            ?disabled=${!!email.preferred || this.addingEmail}
            @click=${() => this.handleDeleteButton(email)}
          >
            <gr-icon icon="delete" slot="icon" aria-hidden="true"></gr-icon>
            Delete
          </md-outlined-button>
        </td>
      </tr>
    `;
  }

  private hasUnsavedChanges() {
    return !!(
      this.newPreferred ||
      this.newAvatar ||
      this.emailsToRemove.length
    );
  }

  private updatePendingChanges() {
    this.emailsToRemove = this.originalEmails.filter(
      original => !this.emails.some(email => email.email === original.email)
    );
    const preferred = this.emails.find(email => email.preferred)?.email;
    const originalPreferred = this.originalEmails.find(
      email => email.preferred
    )?.email;
    this.newPreferred = preferred !== originalPreferred ? preferred ?? '' : '';
    const avatar = this.emails.find(email => email.avatar)?.email;
    const originalAvatar = this.originalEmails.find(
      email => email.avatar
    )?.email;
    this.newAvatar = avatar !== originalAvatar ? avatar ?? '' : '';
    this.setHasUnsavedChanges();
  }

  private setHasUnsavedChanges() {
    fire(this, 'has-unsaved-changes-changed', {
      value: this.hasUnsavedChanges(),
    });
  }

  async save() {
    // Change the preferred address before deleting the previous one.
    if (this.newPreferred) {
      await this.restApiService.setPreferredAccountEmail(this.newPreferred);
    }
    if (this.newAvatar) {
      await this.restApiService.setAvatarAccountEmail(this.newAvatar);
    }
    await Promise.all(
      this.emailsToRemove.map(email =>
        this.restApiService.deleteAccountEmail(email.email)
      )
    );
    await this.getUserModel().loadEmails(true);
    this.reset();
  }

  reset() {
    this.emails = deepClone(this.originalEmails);
    this.emailsToRemove = [];
    this.newPreferred = '';
    this.newAvatar = '';
    this.setHasUnsavedChanges();
  }

  private handleDeleteButton(email: EmailInfo) {
    if (email.preferred || this.addingEmail) return;
    this.emails = this.emails.filter(item => item.email !== email.email);
    this.updatePendingChanges();
  }

  private handlePreferredChange(e: Event) {
    if (
      this.addingEmail ||
      !(e.target instanceof MdRadio) ||
      !e.target.checked
    ) {
      return;
    }
    const preferred = e.target.value;
    this.emails = this.emails.map(email => {
      return {
        ...email,
        preferred: email.email === preferred,
      };
    });
    this.updatePendingChanges();
  }

  private handleAvatarChange(e: Event) {
    if (
      this.addingEmail ||
      !(e.target instanceof MdRadio) ||
      !e.target.checked
    ) {
      return;
    }
    const avatar = e.target.value;
    this.emails = this.emails.map(email => {
      return {
        ...email,
        avatar: email.email === avatar,
      };
    });
    this.updatePendingChanges();
  }

  // private but used in test
  handleNewEmailKeydown(e: KeyboardEvent) {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    e.stopPropagation();
    void this.handleAddEmailButton();
  }

  // private but used in test
  isNewEmailValid(newEmail?: string): newEmail is string {
    return !!newEmail && newEmail.includes('@');
  }

  // private but used in test
  computeAddEmailButtonEnabled() {
    return (
      this.isNewEmailValid(this.newEmail) &&
      !this.addingEmail &&
      !this.hasUnsavedChanges()
    );
  }

  // private but used in test
  async handleAddEmailButton() {
    const email = this.newEmail;
    if (!this.computeAddEmailButtonEnabled() || !this.isNewEmailValid(email)) {
      return;
    }
    this.addingEmail = true;
    try {
      const response = await this.restApiService.addAccountEmail(email);
      if (response.status < 200 || response.status >= 300) return;
      this.lastSentVerificationEmail = email;
      this.newEmail = '';
      await this.getUserModel().loadEmails(true);
    } finally {
      this.addingEmail = false;
    }
  }
}

declare global {
  interface HTMLElementEventMap {
    'has-unsaved-changes-changed': ValueChangedEvent<boolean>;
  }
  interface HTMLElementTagNameMap {
    'gr-email-editor': GrEmailEditor;
  }
}
