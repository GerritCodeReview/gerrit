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
import {
  pluginConfigArrayEditorLegacyStyles,
  pluginConfigArrayEditorStyles,
} from '../../../styles/gr-plugin-config-array-editor-styles';
import {sharedStyles} from '../../../styles/shared-styles';
import {materialStyles} from '../../../styles/gr-material-styles';
import {html, LitElement} from 'lit';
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
      pluginConfigArrayEditorLegacyStyles,
      pluginConfigArrayEditorStyles,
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
