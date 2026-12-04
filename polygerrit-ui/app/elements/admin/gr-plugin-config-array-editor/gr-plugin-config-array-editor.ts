/**
 * @license
 * Copyright 2018 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../shared/gr-button/gr-button';
import '@material/web/textfield/outlined-text-field';
import {
  ArrayPluginOption,
  PluginConfigOptionsChangedEventDetail,
} from '../gr-repo-plugin-config/gr-repo-plugin-config-types';
import {grFormStyles} from '../../../styles/gr-form-styles';
import {sharedStyles} from '../../../styles/shared-styles';
import {materialStyles} from '../../../styles/gr-material-styles';
import {css, html, LitElement} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {fireNoBubbleNoCompose} from '../../../utils/event-util';

declare global {
  interface HTMLElementTagNameMap {
    'gr-plugin-config-array-editor': GrPluginConfigArrayEditor;
  }

  interface HTMLElementEventMap {
    'plugin-config-option-changed': CustomEvent<PluginConfigOptionsChangedEventDetail>;
  }
}

@customElement('gr-plugin-config-array-editor')
export class GrPluginConfigArrayEditor extends LitElement {
  // private but used in test
  @state() newValue = '';

  // This component operates on an existing plugin option.
  @property({type: Object})
  pluginOption!: ArrayPluginOption;

  @property({type: Boolean, reflect: true})
  disabled = false;

  static override get styles() {
    return [
      materialStyles,
      sharedStyles,
      grFormStyles,
      css`
        :host {
          display: block;
          min-width: 0;
          width: 100%;
        }

        /* Array editor */

        .wrapper {
          box-sizing: border-box;
          max-width: 100%;
          min-width: 0;
          width: 100%;
        }

        .row {
          align-items: center;
          box-sizing: border-box;
          display: flex;
          gap: var(--spacing-m);
          justify-content: space-between;
          min-width: 0;
          padding: var(--spacing-m) 0;
          width: 100%;
        }

        /* Existing values */

        .existingItems {
          background-color: var(--table-header-background-color);
          border: 1px solid var(--border-color);
          border-radius: var(--border-radius);
        }

        .existingItems .row {
          padding: var(--spacing-m);
        }

        .existingItems .row + .row {
          border-top: 1px solid var(--border-color);
        }

        .row > span {
          min-width: 0;
          overflow-wrap: anywhere;
        }

        .placeholder {
          color: var(--deemphasized-text-color);
        }

        /* Form controls */

        gr-button {
          flex: 0 0 4.5em;
          width: 4.5em;
        }

        md-outlined-text-field {
          --md-outlined-field-top-space: 8px;
          --md-outlined-field-bottom-space: 8px;
          --md-outlined-field-leading-space: 12px;
          --md-outlined-text-field-container-shape: 6px;
          --md-outlined-text-field-outline-color: var(--border-color);

          flex: 1 1 0;
          min-width: 0;
        }

        input {
          min-width: 0;
        }

        .row.hide {
          display: none;
        }

        /* Mobile */

        @media only screen and (max-width: 53em) {
          md-outlined-text-field {
            --md-outlined-field-top-space: 12px;
            --md-outlined-field-bottom-space: 12px;

            min-height: 44px;
          }
        }
      `,
    ];
  }

  override render() {
    return html`
      <div class="wrapper gr-form-styles">
        ${this.renderPluginOptions()}

        <div class="row ${this.disabled ? 'hide' : ''}">
          <md-outlined-text-field
            id="input"
            class="showBlueFocusBorder"
            .value=${this.newValue}
            ?disabled=${this.disabled}
            @input=${this.handleInput}
            @keydown=${this.handleInputKeydown}
          ></md-outlined-text-field>

          <gr-button
            id="addButton"
            ?disabled=${!this.newValue.length}
            link
            @click=${this.handleAddTap}
          >
            Add
          </gr-button>
        </div>
      </div>
    `;
  }

  private renderPluginOptions() {
    const values = this.pluginOption?.info?.values;

    if (!values?.length) {
      return html` <div class="row placeholder">None configured.</div> `;
    }

    return html`
      <div class="existingItems">
        ${values.map(value => this.renderPluginOptionValue(value))}
      </div>
    `;
  }

  private renderPluginOptionValue(item: string) {
    return html`
      <div class="row">
        <span>${item}</span>

        <gr-button
          link
          ?disabled=${this.disabled}
          @click=${() => this.handleDelete(item)}
        >
          Delete
        </gr-button>
      </div>
    `;
  }

  private handleInput(e: InputEvent) {
    this.newValue = (e.target as HTMLInputElement).value;
  }

  private handleAddTap(e: MouseEvent) {
    e.preventDefault();
    this.handleAdd();
  }

  private handleInputKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter') {
      e.preventDefault();
      this.handleAdd();
    }
  }

  private handleAdd() {
    if (this.disabled || !this.newValue.length) return;

    this.dispatchChanged([...this.pluginOption.info.values, this.newValue]);

    this.newValue = '';
  }

  private handleDelete(value: string) {
    if (this.disabled) return;

    this.dispatchChanged(
      this.pluginOption.info.values.filter(item => item !== value)
    );
  }

  // private but used in test
  dispatchChanged(values: string[]) {
    const {_key, info} = this.pluginOption;

    const detail: PluginConfigOptionsChangedEventDetail = {
      _key,
      info: {...info, values},
      notifyPath: `${_key}.values`,
    };

    fireNoBubbleNoCompose(this, 'plugin-config-option-changed', detail);
  }
}
