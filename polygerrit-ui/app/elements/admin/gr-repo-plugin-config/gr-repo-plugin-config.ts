/**
 * @license
 * Copyright 2018 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '@material/web/select/outlined-select';
import '@material/web/select/select-option';
import {MdOutlinedSelect} from '@material/web/select/outlined-select';
import '@material/web/switch/switch';
import {MdSwitch} from '@material/web/switch/switch';
import {repoSettingSelectStyles} from '../../../styles/gr-repo-setting-select-styles';
import {grFormStyles} from '../../../styles/gr-form-styles';
import {
  repoPluginConfigLegacyStyles,
  repoPluginConfigStyles,
} from '../../../styles/gr-repo-plugin-config-styles';
import {sharedStyles} from '../../../styles/shared-styles';
import {subpageStyles} from '../../../styles/gr-subpage-styles';
import '../../shared/gr-tooltip-content/gr-tooltip-content';
import '../gr-plugin-config-array-editor/gr-plugin-config-array-editor';
import {html, LitElement, nothing} from 'lit';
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
    return (
      this.hasAttribute('admin-card') ||
      getAppContext().flagsService.isEnabled(
        KnownExperimentId.ADMIN_MODERN_LAYOUT
      )
    );
  }

  static override get styles() {
    return [
      materialStyles,
      sharedStyles,
      grFormStyles,
      subpageStyles,
      repoPluginConfigLegacyStyles,
      repoPluginConfigStyles,
      repoSettingSelectStyles,
    ];
  }

  override connectedCallback() {
    this.toggleAttribute('modern-layout', this.modernLayout);
    super.connectedCallback();
  }

  override render() {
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
          ${this.renderOptionDetail(option)}
          ${this.modernLayout ? nothing : this.renderInherited(option)}
        </span>
        ${this.modernLayout ? this.renderInherited(option) : nothing}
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
      if (this.modernLayout) return this.renderListOption(option);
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

  private renderListOption(option: PluginOption) {
    const permittedValues = option.info.permitted_values ?? [];
    const value = option.info.value ?? '';
    const selectedValue = permittedValues.includes(value)
      ? value
      : permittedValues[0] ?? '';
    return html`
      <md-outlined-select
        aria-label=${option.info.display_name || option._key}
        data-option-key=${option._key}
        .value=${selectedValue}
        @change=${this.handleListChange}
        ?disabled=${this.disabled || !option.info.editable}
      >
        ${permittedValues.map(
          value => html`
            <md-select-option
              value=${value}
              ?selected=${value === selectedValue}
            >
              <div slot="headline">${value}</div>
            </md-select-option>
          `
        )}
      </md-outlined-select>
    `;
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
    const el = e.target as HTMLSelectElement | MdOutlinedSelect;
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
