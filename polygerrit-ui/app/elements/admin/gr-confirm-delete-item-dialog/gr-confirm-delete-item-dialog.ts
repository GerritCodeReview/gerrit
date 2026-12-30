/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../shared/gr-dialog/gr-dialog';
import '../../shared/gr-icon/gr-icon';
import {sharedStyles} from '../../../styles/shared-styles';
import {html, LitElement, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {fireNoBubble} from '../../../utils/event-util';
import {confirmDeleteItemDialogStyles} from './gr-confirm-delete-item-dialog-styles';

declare global {
  interface HTMLElementTagNameMap {
    'gr-confirm-delete-item-dialog': GrConfirmDeleteItemDialog;
  }
}

@customElement('gr-confirm-delete-item-dialog')
export class GrConfirmDeleteItemDialog extends LitElement {
  /**
   * Fired when the confirm button is pressed.
   *
   * @event confirm
   */

  /**
   * Fired when the cancel button is pressed.
   *
   * @event cancel
   */

  @property({type: String})
  item?: string;

  @property({type: String})
  repository?: string;

  @property({type: String})
  itemTypeName?: string;

  @property({type: Boolean, attribute: 'admin-layout', reflect: true})
  adminLayout = false;

  static override get styles() {
    return [sharedStyles, confirmDeleteItemDialogStyles];
  }

  override render() {
    const item = this.item ?? 'UNKNOWN ITEM';
    const itemTypeName = this.itemTypeName ?? 'UNKNOWN ITEM TYPE';
    return html` <gr-dialog
      ?admin-layout=${this.adminLayout}
      ?destructive=${this.adminLayout}
      confirm-label="Delete ${this.adminLayout
        ? itemTypeName.toLowerCase()
        : itemTypeName}"
      confirm-on-enter=""
      @confirm=${this._handleConfirmTap}
      @cancel=${this._handleCancelTap}
    >
      ${this.adminLayout
        ? html`<div class="header" slot="header">
            <gr-icon icon="delete" aria-hidden="true"></gr-icon>
            <div>
              <h2>Delete ${itemTypeName}</h2>
              <p>Confirm deletion</p>
            </div>
          </div>`
        : html`<div class="header" slot="header">
            ${itemTypeName} Deletion
          </div>`}
      <div class="main" slot="main">
        ${this.adminLayout
          ? html`<div>
                <span class="contextLabel">${itemTypeName} to delete</span>
                <strong>${item}</strong>
                ${this.repository
                  ? html`<span class="contextLabel">Repository</span>${this
                        .repository}`
                  : nothing}
              </div>
              <p class="warning">
                <gr-icon icon="warning" aria-hidden="true"></gr-icon>
                The ${itemTypeName.toLowerCase()} reference will be removed from
                this repository. This action cannot be undone.
              </p>`
          : html`<label for="branchInput">
                Do you really want to delete the following ${itemTypeName}?
              </label>
              <div>${item}</div>`}
      </div>
    </gr-dialog>`;
  }

  _handleConfirmTap(e: Event) {
    e.preventDefault();
    e.stopPropagation();
    fireNoBubble(this, 'confirm', {});
  }

  _handleCancelTap(e: Event) {
    e.preventDefault();
    e.stopPropagation();
    fireNoBubble(this, 'cancel', {});
  }
}
