/**
 * @license
 * Copyright 2016 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {materialStyles} from '../../../styles/gr-material-styles';
import '@material/web/iconbutton/icon-button';
import '../gr-button/gr-button';
import '../gr-icon/gr-icon';
import {customElement, property, query} from 'lit/decorators.js';
import {GrButton} from '../gr-button/gr-button';
import {html, LitElement, PropertyValues} from 'lit';
import {sharedStyles} from '../../../styles/shared-styles';
import {fontStyles} from '../../../styles/gr-font-styles';
import {when} from 'lit/directives/when.js';
import {fireNoBubble} from '../../../utils/event-util';
import {dialogStyles} from './gr-dialog-styles';

declare global {
  interface HTMLElementTagNameMap {
    'gr-dialog': GrDialog;
  }
}

@customElement('gr-dialog')
export class GrDialog extends LitElement {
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

  @query('#cancel')
  cancelButton?: GrButton;

  @query('#confirm')
  confirmButton?: GrButton;

  // Supplying an empty confirm label will hide the button completely.
  @property({type: String, attribute: 'confirm-label'})
  confirmLabel = 'Confirm';

  @property({type: String, attribute: 'confirm-icon'})
  confirmIcon = '';

  // Supplying an empty cancel label will hide the button completely.
  @property({type: String, attribute: 'cancel-label'})
  cancelLabel = 'Cancel';

  @property({type: Boolean, attribute: 'admin-layout', reflect: true})
  adminLayout = false;

  @property({type: Boolean, reflect: true})
  destructive = false;

  @property({type: Boolean, attribute: 'loading'})
  loading = false;

  @property({type: String, attribute: 'loading-label'})
  loadingLabel = 'Loading...';

  // TODO: Add consistent naming after Lit conversion of the codebase
  @property({type: Boolean})
  disabled = false;

  @property({type: Boolean})
  disableCancel = false;

  @property({type: Boolean, attribute: 'confirm-on-enter'})
  confirmOnEnter = false;

  @property({type: String, attribute: 'confirm-tooltip'})
  confirmTooltip?: string;

  override firstUpdated(changedProperties: PropertyValues) {
    super.firstUpdated(changedProperties);
    if (!this.getAttribute('role')) this.setAttribute('role', 'dialog');
  }

  static override get styles() {
    return [sharedStyles, fontStyles, materialStyles, dialogStyles];
  }

  override render() {
    // Note that we are using (e: Event) => this._handleKeyDown because the
    // tests mock out _handleKeydown so the lookup needs to be dynamic, not
    // bound statically here.
    return html`
      <div
        class="container"
        @keydown=${(e: KeyboardEvent) => this._handleKeydown(e)}
      >
        <header class="heading-3">
          <slot name="header"></slot>
          ${when(
            this.adminLayout,
            () => html`<md-icon-button
              class="adminClose"
              aria-label="Close dialog"
              ?disabled=${this.disableCancel}
              @click=${(e: Event) => this.handleCancelTap(e)}
            >
              <gr-icon icon="close" aria-hidden="true"></gr-icon>
            </md-icon-button>`
          )}
        </header>
        <main>
          <div class="overflow-container">
            <slot name="main"></slot>
          </div>
        </main>
        <footer>
          ${when(
            this.loading,
            () => html`
              <span
                class="loadingSpin"
                role="progressbar"
                aria-label=${this.loadingLabel}
              ></span>
              <span class="loadingLabel"> ${this.loadingLabel} </span>
            `
          )}
          <slot name="footer"></slot>
          ${when(
            this.confirmLabel || this.cancelLabel,
            () => html`
              <div class="flex-space"></div>
              ${when(
                this.cancelLabel,
                () => html`<gr-button
                  id="cancel"
                  link
                  ?disabled=${this.disableCancel}
                  @click=${(e: Event) => this.handleCancelTap(e)}
                >
                  ${this.cancelLabel}
                </gr-button>`
              )}
              ${when(
                this.confirmLabel,
                () =>
                  html`<gr-button
                    id="confirm"
                    ?link=${!this.adminLayout}
                    primary
                    @click=${this._handleConfirm}
                    ?disabled=${this.disabled}
                    title=${this.confirmTooltip ?? ''}
                  >
                    ${this.confirmIcon
                      ? html`<span class="confirmContent">
                          ${this.confirmLabel}
                          <gr-icon
                            icon=${this.confirmIcon}
                            aria-hidden="true"
                          ></gr-icon>
                        </span>`
                      : this.confirmLabel}
                  </gr-button>`
              )}
            `
          )}
        </footer>
      </div>
    `;
  }

  override updated(changedProperties: PropertyValues) {
    if (changedProperties.has('confirmTooltip')) {
      this.updateTooltip();
    }
  }

  private updateTooltip() {
    const confirmButton = this.confirmButton;
    if (!confirmButton) return;
    if (this.confirmTooltip) {
      confirmButton.setAttribute('has-tooltip', 'true');
    } else {
      confirmButton.removeAttribute('has-tooltip');
    }
  }

  _handleConfirm(e: Event) {
    if (this.disabled) {
      return;
    }

    e.preventDefault();
    e.stopPropagation();
    fireNoBubble(this, 'confirm', {});
  }

  private handleCancelTap(e: Event) {
    e.preventDefault();
    e.stopPropagation();
    fireNoBubble(this, 'cancel', {});
  }

  _handleKeydown(e: KeyboardEvent) {
    if (this.confirmOnEnter && e.key === 'Enter') {
      this._handleConfirm(e);
    }
  }

  resetFocus() {
    if (this.disabled && this.cancelLabel) {
      this.cancelButton!.focus();
    } else {
      this.confirmButton!.focus();
    }
  }
}
