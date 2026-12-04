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
import {KnownExperimentId} from '../../../services/flags/flags';
import {getAppContext} from '../../../services/app-context';

@customElement('gr-plugin-config-array-editor')
export class GrPluginConfigArrayEditor extends LitElement {
  // private but used in test
  @state() newValue = '';

  // This property is never null, since this component in only about operations
  // on pluginOption.
  @property({type: Object})
  pluginOption!: ArrayPluginOption;

  @property({type: Boolean, reflect: true})
  disabled = false;

  private get modernLayout() {
    return getAppContext().flagsService.isEnabled(
      KnownExperimentId.ADMIN_MODERN_LAYOUT
    );
  }

  static override get styles() {
    return [
      materialStyles,
      sharedStyles,
      grFormStyles,
      css`
        :host(:not([modern-layout])) .wrapper {
          width: 30em;
        }
        :host(:not([modern-layout])) .existingItems {
          background: var(--table-header-background-color);
          border: 1px solid var(--border-color);
          border-radius: var(--border-radius);
        }
        :host(:not([modern-layout])) gr-button {
          float: right;
          margin-left: var(--spacing-m);
          width: 4.5em;
        }
        :host(:not([modern-layout])) .row {
          align-items: center;
          display: flex;
          justify-content: space-between;
          padding: var(--spacing-m) 0;
          width: 100%;
        }
        :host(:not([modern-layout])) .existingItems .row {
          padding: var(--spacing-m);
        }
        :host(:not([modern-layout])) .existingItems .row:not(:first-of-type) {
          border-top: 1px solid var(--border-color);
        }
        :host(:not([modern-layout])) input {
          flex-grow: 1;
        }
        :host(:not([modern-layout])) .hide {
          display: none;
        }
        :host(:not([modern-layout])) .placeholder {
          color: var(--deemphasized-text-color);
          padding-top: var(--spacing-m);
        }
        :host(:not([modern-layout])) md-outlined-text-field {
          flex-grow: 1;
        }
      `,
      css`
        :host([modern-layout]) {
          display: block;
          min-width: 0;
          width: 100%;
        }

        /* Array editor */

        :host([modern-layout]) .wrapper {
          box-sizing: border-box;
          max-width: 100%;
          min-width: 0;
          width: 100%;
        }

        :host([modern-layout]) .row {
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

        :host([modern-layout]) .existingItems {
          background-color: var(--table-header-background-color);
          border: 1px solid var(--border-color);
          border-radius: var(--border-radius);
        }

        :host([modern-layout]) .existingItems .row {
          padding: var(--spacing-m);
        }

        :host([modern-layout]) .existingItems .row + .row {
          border-top: 1px solid var(--border-color);
        }

        :host([modern-layout]) .row > span {
          min-width: 0;
          overflow-wrap: anywhere;
        }

        :host([modern-layout]) .placeholder {
          color: var(--deemphasized-text-color);
        }

        /* Form controls */

        :host([modern-layout]) gr-button {
          flex: 0 0 4.5em;
          width: 4.5em;
        }

        :host([modern-layout]) md-outlined-text-field {
          --md-outlined-field-top-space: 8px;
          --md-outlined-field-bottom-space: 8px;
          --md-outlined-field-leading-space: 12px;
          --md-outlined-text-field-container-shape: 6px;
          --md-outlined-text-field-outline-color: var(--border-color);

          flex: 1 1 0;
          min-width: 0;
        }

        :host([modern-layout]) input {
          min-width: 0;
        }

        :host([modern-layout]) .row.hide {
          display: none;
        }

        /* Mobile */

        @media only screen and (max-width: 53em) {
          :host([modern-layout]) md-outlined-text-field {
            --md-outlined-field-top-space: 12px;
            --md-outlined-field-bottom-space: 12px;

            min-height: 44px;
          }
        }
      `,
    ];
  }

  override connectedCallback() {
    this.toggleAttribute('modern-layout', this.modernLayout);
    super.connectedCallback();
  }

  override render() {
    return this.modernLayout
      ? this.renderModernLayout()
      : this.renderLegacyLayout();
  }

  private renderModernLayout() {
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

  private renderLegacyLayout() {
    return html`
      <div class="wrapper gr-form-styles">
        ${this.legacyRenderPluginOptions()}
        <div class="row ${this.disabled ? 'hide' : ''}">
          <md-outlined-text-field
            id="input"
            class="showBlueFocusBorder"
            .value=${this.newValue ?? ''}
            ?disabled=${this.disabled}
            @input=${(e: InputEvent) => {
              const target = e.target as HTMLInputElement;
              this.newValue = target.value;
            }}
            @keydown=${this.handleInputKeydown}
          >
          </md-outlined-text-field>
          <gr-button
            id="addButton"
            ?disabled=${!this.newValue.length}
            link
            @click=${this.handleAddTap}
            >Add</gr-button
          >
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

  private legacyRenderPluginOptions() {
    if (!this.pluginOption?.info?.values?.length) {
      return html`<div class="row placeholder">None configured.</div>`;
    }

    return html`
      <div class="existingItems">
        ${this.pluginOption.info.values.map(item =>
          this.legacyRenderPluginOptionValue(item)
        )}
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

  private legacyRenderPluginOptionValue(item: string) {
    return html`
      <div class="row">
        <span>${item}</span>
        <gr-button
          link
          ?disabled=${this.disabled}
          @click=${() => this.handleDelete(item)}
          >Delete</gr-button
        >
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
    if (this.modernLayout) {
      if (this.disabled || !this.newValue.length) return;
      this.dispatchChanged([...this.pluginOption.info.values, this.newValue]);
    } else {
      if (!this.newValue.length) {
        return;
      }
      this.dispatchChanged(
        this.pluginOption.info.values.concat([this.newValue])
      );
    }
    this.newValue = '';
  }

  private handleDelete(value: string) {
    if (this.modernLayout) {
      if (this.disabled) return;
      this.dispatchChanged(
        this.pluginOption.info.values.filter(item => item !== value)
      );
    } else {
      this.dispatchChanged(
        this.pluginOption.info.values.filter(str => str !== value)
      );
    }
  }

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

declare global {
  interface HTMLElementTagNameMap {
    'gr-plugin-config-array-editor': GrPluginConfigArrayEditor;
  }
  interface HTMLElementEventMap {
    'plugin-config-option-changed': CustomEvent<PluginConfigOptionsChangedEventDetail>;
  }
}
