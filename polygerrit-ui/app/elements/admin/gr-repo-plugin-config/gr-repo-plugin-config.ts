/**
 * @license
 * Copyright 2018 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '@material/web/switch/switch';
import '@material/web/textfield/outlined-text-field';
import '../../shared/gr-tooltip-content/gr-tooltip-content';
import '../gr-plugin-config-array-editor/gr-plugin-config-array-editor';
import {grFormStyles} from '../../../styles/gr-form-styles';
import {sharedStyles} from '../../../styles/shared-styles';
import {subpageStyles} from '../../../styles/gr-subpage-styles';
import {materialStyles} from '../../../styles/gr-material-styles';
import {css, html, LitElement, nothing} from 'lit';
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
import {fire} from '../../../utils/event-util';
import {MdSwitch} from '@material/web/switch/switch';

export interface ConfigChangeInfo {
  _key: string;
  info: ConfigParameterInfo;
}

export interface PluginData {
  name: string;
  config: PluginParameterToConfigParameterInfoMap;
}

export interface PluginConfigChangeDetail {
  name: string;
  config: PluginParameterToConfigParameterInfoMap;
}

/**
 * Fired when the plugin config changes.
 *
 * @event plugin-config-changed
 */
@customElement('gr-repo-plugin-config')
export class GrRepoPluginConfig extends LitElement {
  @property({type: Object})
  pluginData?: PluginData;

  @property({type: Boolean, reflect: true})
  disabled = false;

  static override get styles() {
    return [
      materialStyles,
      sharedStyles,
      grFormStyles,
      subpageStyles,
      css`
        :host {
          --plugin-surface: var(
            --repo-card-surface,
            var(--background-color-primary)
          );
          --plugin-border: var(--repo-card-border, var(--border-color));

          display: block;
          min-width: 0;
        }

        :host([admin-card]) {
          --view-background-color: var(--plugin-surface);
          --select-background-color: var(--plugin-surface);
        }

        /* Plugin section */

        .gr-form-styles fieldset {
          border: none;
          margin: 0;
          min-width: 0;
          padding: 0;
        }

        /* The surrounding repository card supplies the plugin name. */

        :host([admin-card]) h4 {
          display: none;
        }

        /* Setting rows */

        .gr-form-styles section.section {
          align-items: center;
          border-top: 1px solid var(--plugin-border);
          box-sizing: border-box;
          display: grid;
          gap: var(--repo-field-gap, 24px);
          grid-template-columns:
            minmax(0, 1fr)
            var(--repo-control-column, minmax(0, 36%));
          margin: 0;
          min-height: 64px;
          min-width: 0;
          padding: 12px;
        }

        .gr-form-styles section.ARRAY {
          align-items: start;
        }

        .gr-form-styles section.section .title {
          color: var(--primary-text-color);
          font-size: 14px;
          font-weight: 600;
          line-height: 20px;
          margin: 0;
          min-width: 0;
          overflow-wrap: anywhere;
          padding: 0;
          width: auto;
        }

        section.section:not(.ARRAY) .title {
          align-items: center;
          display: flex;
        }

        .gr-form-styles section.section .value {
          display: flex;
          flex-direction: column;
          gap: 6px;
          margin: 0;
          min-width: 0;
          width: 100%;
        }

        .inherited {
          color: var(--deemphasized-text-color);
          font-size: 12px;
          line-height: 18px;
          overflow-wrap: anywhere;
        }

        /* Form controls */

        select,
        md-outlined-text-field {
          background-color: var(--plugin-surface);
          border-radius: 6px;
          box-sizing: border-box;
          max-width: 100%;
          min-width: 0;
          width: 100%;
        }

        select {
          border: 1px solid var(--border-color);
          color: var(--primary-text-color);
          font: inherit;
          min-height: 36px;
          padding: 6px 12px;
        }

        select:focus-visible {
          outline: 2px solid var(--repo-accent, var(--link-color));
          outline-offset: -2px;
        }

        md-outlined-text-field {
          --md-outlined-field-top-space: 8px;
          --md-outlined-field-bottom-space: 8px;
          --md-outlined-field-leading-space: 12px;
          --md-outlined-text-field-container-shape: 6px;
          --md-outlined-text-field-outline-color: var(--border-color);
        }

        md-switch {
          align-self: flex-start;
        }

        /* Mobile */

        @media only screen and (max-width: 53em) {
          .gr-form-styles section.section {
            align-items: stretch;
            gap: 8px;
            grid-template-columns: minmax(0, 1fr);
            min-height: 0;
            padding: 16px 0;
          }

          select,
          md-outlined-text-field {
            min-height: 44px;
          }

          md-outlined-text-field {
            --md-outlined-field-top-space: 12px;
            --md-outlined-field-bottom-space: 12px;
          }
        }
      `,
    ];
  }

  override render() {
    // Render can be called before pluginData has been set.
    const options = this.pluginData
      ? this.computePluginConfigOptions(this.pluginData)
      : [];

    return html`
      <div class="gr-form-styles">
        <fieldset>
          <h4>${this.pluginData?.name ?? ''}</h4>
          ${options.map(option => this.renderOption(option))}
        </fieldset>
      </div>
    `;
  }

  private renderInherited(option: PluginOption) {
    if (!option.info.inherited_value) return nothing;

    return html`
      <span class="inherited">
        (Inherited: ${option.info.inherited_value})
      </span>
    `;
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
    const title = html`<span>${option.info.display_name}</span>`;

    if (!option.info.description) return title;

    return html`
      <gr-tooltip-content
        has-tooltip
        show-icon
        title=${option.info.description}
      >
        ${title}
      </gr-tooltip-content>
    `;
  }

  private renderOptionDetail(option: PluginOption) {
    const disabled = this.disabled || !option.info.editable;

    switch (option.info.type) {
      case ConfigParameterInfoType.ARRAY:
        return html`
          <gr-plugin-config-array-editor
            .pluginOption=${option}
            ?disabled=${disabled}
            @plugin-config-option-changed=${this.handleArrayChange}
          ></gr-plugin-config-array-editor>
        `;

      case ConfigParameterInfoType.BOOLEAN:
        return html`
          <md-switch
            ?selected=${this.computeChecked(option.info.value)}
            data-option-key=${option._key}
            ?disabled=${disabled}
            @change=${this.handleBooleanChange}
          ></md-switch>
        `;

      case ConfigParameterInfoType.LIST:
        return html`
          <select
            data-option-key=${option._key}
            ?disabled=${disabled}
            @change=${this.handleValueChange}
          >
            ${(option.info.permitted_values ?? []).map(
              value => html`
                <option
                  value=${value}
                  ?selected=${value === (option.info.value ?? '')}
                >
                  ${value}
                </option>
              `
            )}
          </select>
        `;

      case ConfigParameterInfoType.STRING:
      case ConfigParameterInfoType.INT:
      case ConfigParameterInfoType.LONG:
        return html`
          <md-outlined-text-field
            class="showBlueFocusBorder"
            .value=${option.info.value ?? ''}
            data-option-key=${option._key}
            ?disabled=${disabled}
            @input=${this.handleValueChange}
          ></md-outlined-text-field>
        `;

      default:
        return nothing;
    }
  }

  // private but used in test
  computePluginConfigOptions(pluginData: PluginData) {
    return Object.entries(pluginData.config).map(([_key, info]) => {
      return {
        _key,
        info,
      };
    });
  }

  private computeChecked(value = 'false') {
    return JSON.parse(value) as boolean;
  }

  private handleValueChange(e: Event) {
    const el = e.target as HTMLInputElement | HTMLSelectElement;
    const key = el.getAttribute('data-option-key')!;

    this.handleChange(this.buildConfigChangeInfo(el.value, key));
  }

  private handleBooleanChange(e: Event) {
    const el = e.target as MdSwitch;
    const key = el.getAttribute('data-option-key')!;

    this.handleChange(
      this.buildConfigChangeInfo(JSON.stringify(el.selected), key)
    );
  }

  // private but used in test
  buildConfigChangeInfo(
    value: string | null | undefined,
    _key: string
  ): ConfigChangeInfo {
    // Editors are only rendered when pluginData is available.
    const info = this.pluginData!.config[_key];

    info.value = value !== null ? value : undefined;

    return {_key, info};
  }

  // private but used in test
  handleArrayChange(e: CustomEvent<PluginConfigOptionsChangedEventDetail>) {
    this.handleChange(e.detail);
  }

  // private but used in test
  handleChange({_key, info}: ConfigChangeInfo) {
    const {name, config} = this.pluginData!;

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
