/**
 * @license
 * Copyright 2018 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '@material/web/switch/switch';
import {MdSwitch} from '@material/web/switch/switch';
import {grFormStyles} from '../../../styles/gr-form-styles';
import {sharedStyles} from '../../../styles/shared-styles';
import {subpageStyles} from '../../../styles/gr-subpage-styles';
import '../../shared/gr-tooltip-content/gr-tooltip-content';
import '../gr-plugin-config-array-editor/gr-plugin-config-array-editor';
import {css, html, LitElement} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {ConfigParameterInfoType} from '../../../constants/constants';
import {
  ConfigParameterInfo,
  PluginParameterToConfigParameterInfoMap,
} from '../../../types/common';
import {
  PluginConfigOptionsChangedEventDetail,
  PluginOption,
} from './gr-repo-plugin-config-types';
import {materialStyles} from '../../../styles/gr-material-styles';
import {fire} from '../../../utils/event-util';
import '@material/web/textfield/outlined-text-field';
import {KnownExperimentId} from '../../../services/flags/flags';
import {getAppContext} from '../../../services/app-context';

export interface ConfigChangeInfo {
  _key: string; // parameterName of PluginParameterToConfigParameterInfoMap
  info: ConfigParameterInfo;
}

export interface PluginData {
  name: string; // parameterName of PluginParameterToConfigParameterInfoMap
  config: PluginParameterToConfigParameterInfoMap;
}

export interface PluginConfigChangeDetail {
  name: string; // parameterName of PluginParameterToConfigParameterInfoMap
  config: PluginParameterToConfigParameterInfoMap;
}

@customElement('gr-repo-plugin-config')
export class GrRepoPluginConfig extends LitElement {
  /**
   * Fired when the plugin config changes.
   *
   * @event plugin-config-changed
   */
  @property({type: Object})
  pluginData?: PluginData;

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
      subpageStyles,
      css`
        :host(:not([modern-layout])) .inherited {
          color: var(--deemphasized-text-color);
          margin-left: var(--spacing-m);
        }
        :host(:not([modern-layout])) section.section:not(.ARRAY) .title {
          align-items: center;
          display: flex;
        }
        :host(:not([modern-layout])) section.section.ARRAY .title {
          padding-top: var(--spacing-m);
        }
      `,
      css`
        :host([modern-layout]) .inherited {
          color: var(--deemphasized-text-color);
          margin-left: var(--spacing-m);
        }
        :host([modern-layout]) section.section:not(.ARRAY) .title {
          align-items: center;
          display: flex;
        }
        :host([modern-layout]) section.section.ARRAY .title {
          padding-top: var(--spacing-m);
        }

        :host([modern-layout]) {
          display: block;
          min-width: 0;

          --view-background-color: var(--repo-card-surface);
          --select-background-color: var(--repo-card-surface);
        }

        :host([modern-layout]) .gr-form-styles fieldset {
          border: 0;
          margin: 0;
          min-width: 0;
          padding: 0;
        }

        /*
         * The surrounding repository card already supplies the
         * plugin's heading.
         */
        :host([modern-layout][admin-card]) .gr-form-styles h4 {
          display: none;
        }

        :host([modern-layout]) .gr-form-styles section.section {
          align-items: center;
          border-top: 1px solid var(--repo-card-border);
          box-sizing: border-box;
          display: grid;
          gap: 24px;
          grid-template-columns: minmax(0, 1fr) minmax(0, 36%);
          margin: 0;
          min-height: 64px;
          min-width: 0;
          padding: 12px;
        }

        :host([modern-layout]) .gr-form-styles section.ARRAY {
          align-items: start;
        }

        :host([modern-layout]) .gr-form-styles section.section .title {
          color: var(--primary-text-color);
          font-weight: var(--font-weight-medium, 500);
          line-height: 20px;
          min-width: 0;
          overflow-wrap: anywhere;
          padding: 0;
          width: auto;
        }

        :host([modern-layout]) .gr-form-styles .value {
          display: flex;
          flex-direction: column;
          gap: 6px;
          margin: 0;
          min-width: 0;
          width: 100%;
        }

        :host([modern-layout]) .inherited {
          color: var(--deemphasized-text-color);
          font-size: 12px;
          line-height: 18px;
          margin: 0;
          overflow-wrap: anywhere;
        }

        :host([modern-layout])
          :is(select, md-outlined-select, md-outlined-text-field) {
          box-sizing: border-box;
          max-width: 100%;
          min-width: 0;
          width: 100%;
        }

        :host([modern-layout]) select {
          font: inherit;
          min-height: 36px;
          padding: 6px 12px;
        }

        :host([modern-layout]) md-switch {
          align-self: flex-start;
        }

        :host([modern-layout]) gr-plugin-config-array-editor {
          display: block;
          min-width: 0;
          width: 100%;
        }

        @media only screen and (max-width: 53em) {
          :host([modern-layout]) .gr-form-styles section.section {
            gap: 8px;
            grid-template-columns: minmax(0, 1fr);
            padding: 14px 0;
          }

          :host([modern-layout])
            :is(select, md-outlined-select, md-outlined-text-field) {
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
    // Render can be called prior to pluginData being updated.
    const pluginConfigOptions = this.pluginData
      ? this.computePluginConfigOptions(this.pluginData)
      : [];

    return html`
      <div class="gr-form-styles">
        <fieldset>
          <h4>${this.pluginData?.name || ''}</h4>
          ${pluginConfigOptions.map(option => this.renderOption(option))}
        </fieldset>
      </div>
    `;
  }

  private renderLegacyLayout() {
    // Render can be called prior to pluginData being updated.
    const pluginConfigOptions = this.pluginData
      ? this.computePluginConfigOptions(this.pluginData)
      : [];

    return html`
      <div class="gr-form-styles">
        <fieldset>
          <h4>${this.pluginData?.name || ''}</h4>
          ${pluginConfigOptions.map(option => this.renderOption(option))}
        </fieldset>
      </div>
    `;
  }

  private renderInherited(option: PluginOption) {
    if (option.info.inherited_value) {
      return html`
        <span class="inherited">
          (Inherited: ${option.info.inherited_value})
        </span>
      `;
    } else {
      return html``;
    }
  }

  private renderOption(option: PluginOption) {
    return html`
      <section class="section ${option.info.type}">
        <span class="title"> ${this.renderOptionTitle(option)} </span>
        <span class="value">
          ${this.renderOptionDetail(option)} ${this.renderInherited(option)}
        </span>
      </section>
    `;
  }

  private renderOptionTitle(option: PluginOption) {
    const titleName = html`<span>${option.info.display_name}</span>`;
    if (!option.info.description) return titleName;
    return html` <gr-tooltip-content
      has-tooltip
      show-icon
      title=${option.info.description}
    >
      ${titleName}
    </gr-tooltip-content>`;
  }

  private renderOptionDetail(option: PluginOption) {
    if (option.info.type === ConfigParameterInfoType.ARRAY) {
      return html`
        <gr-plugin-config-array-editor
          @plugin-config-option-changed=${this.handleArrayChange}
          .pluginOption=${option}
          ?disabled=${this.disabled || !option.info.editable}
        ></gr-plugin-config-array-editor>
      `;
    } else if (option.info.type === ConfigParameterInfoType.BOOLEAN) {
      return html`
        <md-switch
          ?selected=${this.computeChecked(option.info.value)}
          @change=${this.handleBooleanChange}
          data-option-key=${option._key}
          ?disabled=${this.disabled || !option.info.editable}
        ></md-switch>
      `;
    } else if (option.info.type === ConfigParameterInfoType.LIST) {
      return html`
        <select
          data-option-key=${option._key}
          @change=${this.handleListChange}
          ?disabled=${this.disabled || !option.info.editable}
        >
          ${(option.info.permitted_values || []).map(
            value => html`<option
              value=${value}
              ?selected=${value === (option.info.value ?? '')}
            >
              ${value}
            </option>`
          )}
        </select>
      `;
    } else if (
      option.info.type === ConfigParameterInfoType.STRING ||
      option.info.type === ConfigParameterInfoType.INT ||
      option.info.type === ConfigParameterInfoType.LONG
    ) {
      return html`
        <md-outlined-text-field
          class="showBlueFocusBorder"
          .value=${option.info.value ?? ''}
          data-option-key=${option._key}
          @input=${this.handleStringChange}
          ?disabled=${this.disabled || !option.info.editable}
        >
        </md-outlined-text-field>
      `;
    } else {
      return html``;
    }
  }

  // Private but used in test
  computePluginConfigOptions(pluginData: PluginData) {
    const config = pluginData.config;
    return Object.keys(config).map(_key => {
      return {_key, info: config[_key]};
    });
  }

  private computeChecked(value = 'false') {
    return JSON.parse(value) as boolean;
  }

  private handleStringChange(e: Event) {
    const el = e.target as HTMLInputElement;
    // In the template, the data-option-key is assigned to each editor
    const key = el.getAttribute('data-option-key')!;
    const configChangeInfo = this.buildConfigChangeInfo(el.value, key);
    this.handleChange(configChangeInfo);
  }

  private handleListChange(e: Event) {
    const el = e.target as HTMLSelectElement;
    // In the template, the data-option-key is assigned to each editor
    const key = el.getAttribute('data-option-key')!;
    const configChangeInfo = this.buildConfigChangeInfo(el.value, key);
    this.handleChange(configChangeInfo);
  }

  private handleBooleanChange(e: Event) {
    const el = e.target as MdSwitch;
    // In the template, the data-option-key is assigned to each editor
    const key = el.getAttribute('data-option-key')!;
    const configChangeInfo = this.buildConfigChangeInfo(
      JSON.stringify(el.selected),
      key
    );
    this.handleChange(configChangeInfo);
  }

  buildConfigChangeInfo(
    value: string | null | undefined,
    _key: string
  ): ConfigChangeInfo {
    // If pluginData is not set, editors are not created and this method
    // can't be called
    const info = this.pluginData!.config[_key];
    info.value = value !== null ? value : undefined;
    return {
      _key,
      info,
    };
  }

  handleArrayChange(e: CustomEvent<PluginConfigOptionsChangedEventDetail>) {
    this.handleChange(e.detail);
  }

  handleChange({_key, info}: ConfigChangeInfo) {
    // If pluginData is not set, editors are not created and this method
    // can't be called
    const {name, config} = this.pluginData!;

    /** @type {Object} */
    const detail: PluginConfigChangeDetail = {
      name,
      config: {...config, [_key]: info},
    };
    fire(this, 'plugin-config-changed', detail);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gr-repo-plugin-config': GrRepoPluginConfig;
  }
  interface HTMLElementEventMap {
    'plugin-config-changed': CustomEvent<PluginConfigChangeDetail>;
  }
}
