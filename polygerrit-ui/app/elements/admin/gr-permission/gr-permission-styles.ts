/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css} from 'lit';
import {
  adminAccessButtonStyles,
  adminAccessDeleteButtonPartStyles,
  adminAccessDeleteButtonStyles,
  adminAccessFieldStyles,
  adminActionButtonContentStyles,
  adminPaletteStyles,
} from '../../../styles/gr-admin-shared-styles';

export const permissionStyles = [
  adminPaletteStyles,
  css`
    :host([modern-layout]) .header {
      display: flex;
      justify-content: space-between;
    }
    :host([modern-layout]) .title a {
      display: inline-block;
      vertical-align: middle;
      text-decoration: none;
    }
    :host([modern-layout]) #addRule,
    :host([modern-layout]) #removeBtn,
    :host([modern-layout]) #deletedContainer,
    :host([modern-layout]) .deleted #mainContainer {
      display: none;
    }
    :host([modern-layout]) .right {
      display: flex;
      align-items: center;
    }
    :host([modern-layout]) .editing #removeBtn,
    :host([modern-layout]) .editing #addRule {
      display: block;
    }
    :host([modern-layout]) .deleted #deletedContainer {
      display: flex;
      justify-content: space-between;
      padding: var(--spacing-m);
      border: 1px solid var(--border-color);
    }
    :host([modern-layout]) #mainContainer {
      display: block;
    }
    :host([modern-layout]) .deleted #mainContainer {
      display: none;
    }

    :host([modern-layout]) {
      --access-surface: var(--background-color-primary);
      --access-divider: var(--admin-design-border);
      --access-control-border: color-mix(
        in srgb,
        var(--access-divider) 72%,
        var(--deemphasized-text-color)
      );
      --access-subtle: color-mix(
        in srgb,
        var(--access-surface) 95%,
        var(--primary-text-color)
      );
      --access-danger: var(--error-text-color, #b3261e);
      --access-field-height: 36px;
      box-sizing: border-box;
      color: var(--primary-text-color);
      display: block;
      min-width: 0;
      max-width: 100%;
    }
  `,
  adminAccessFieldStyles,
  adminAccessButtonStyles,
  adminAccessDeleteButtonStyles,
  adminAccessDeleteButtonPartStyles,
  css`
    :host([modern-layout]) {
      margin: 0;
      padding: 10px 0;
    }
    :host([modern-layout]) #permission {
      display: block;
      min-width: 0;
    }
    :host([modern-layout]) #permission .header {
      align-items: center;
      flex-wrap: wrap;
      min-height: 34px;
      gap: 6px 8px;
      margin: 0 0 8px;
    }
    :host([modern-layout]) #permission .title {
      font-size: 15px;
      font-weight: 600;
      margin: 0;
      flex: 1 1 160px;
      min-width: 0;
      overflow-wrap: anywhere;
    }
    :host([modern-layout]) #permission .title a {
      color: var(--deemphasized-text-color);
      margin-inline-start: 6px;
    }
    :host([modern-layout]) #permission .right {
      flex: 0 1 auto;
      flex-wrap: wrap;
      gap: 8px;
      font-size: 13px;
      color: var(--deemphasized-text-color);
    }
    :host([modern-layout]) .exclusiveControl {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }
    :host([modern-layout]) .exclusiveControl md-switch {
      flex: none;
    }
    :host([modern-layout]) #permission .rules {
      min-width: 0;
      background: var(--access-surface);
      border: 1px solid var(--access-divider);
      border-radius: 8px;
    }
    :host([modern-layout])
      #permission
      .rules
      > gr-rule-editor
      + gr-rule-editor {
      border-top: 1px solid var(--access-divider);
    }
    :host([modern-layout]) #permission.editing #removeBtn {
      margin: 0;
    }
    :host([modern-layout]) #permission.editing #addRule {
      padding: 4px 8px;
    }
    :host([modern-layout])
      #permission.editing
      .rules
      > gr-rule-editor
      + #addRule {
      border-top: 1px solid var(--access-divider);
    }
    :host([modern-layout]) #groupAutocomplete {
      display: block;
      width: 100%;
      max-width: 360px;
    }
    :host([modern-layout]) #permission #deletedContainer {
      border-radius: 8px;
      background: var(--access-subtle);
      align-items: center;
      gap: 12px;
    }
    :host([modern-layout]) .deletedPermission {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      min-width: 0;
    }
    :host([modern-layout]) .deletedPermission gr-icon {
      --gr-icon-size: 20px;
      color: var(--access-danger);
      flex: none;
    }
    :host([modern-layout]) .deletedPermission span {
      min-width: 0;
      overflow-wrap: anywhere;
    }
    @media screen and (width <= 53em) {
      :host([modern-layout]) #permission .title {
        flex-basis: auto;
      }
      :host([modern-layout]) #permission .right {
        justify-content: flex-end;
        margin-inline-start: auto;
      }
      :host([modern-layout]) #permission.editing .title {
        width: auto;
      }
      :host([modern-layout]) #permission.editing .right {
        flex: 1 1 max-content;
        width: auto;
        min-width: 0;
        justify-content: space-between;
        margin-inline-start: 0;
      }
      :host([modern-layout]) #permission.editing #removeBtn {
        margin-inline-start: auto;
      }
      :host([modern-layout]) #groupAutocomplete {
        max-width: none;
      }
    }
  `,
  adminActionButtonContentStyles,
  css`
    :host([modern-layout]) .buttonContent gr-icon {
      --gr-icon-size: 18px;
      flex: none;
      color: inherit;
    }

    :host([modern-layout]) .addGroupField {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }
    :host([modern-layout]) .addGroupField > gr-icon {
      --gr-icon-size: 22px;
      color: var(--deemphasized-text-color);
      flex: none;
    }
    :host([modern-layout]) .addGroupField #groupAutocomplete {
      flex: 1;
      min-width: 0;
    }

    :host([modern-layout][compact]) #permission .title {
      font-size: 14px;
    }
    :host([modern-layout][compact]) #permission .right {
      flex-basis: auto;
    }
    @media screen and (width <= 53em) {
      :host([modern-layout][compact]) #permission .title {
        flex-basis: 120px;
      }
    }
  `,
  css`
    :host([modern-layout]) #permission {
      border: 1px solid var(--access-divider);
      background: var(--access-surface);
      border-radius: var(--admin-card-radius);
      padding: var(--admin-section-body-padding);
    }
    :host([modern-layout]) #permission .rules {
      display: flex;
      flex-direction: column;
      gap: 8px;
      border: 0;
    }
    :host([modern-layout])
      #permission
      .rules
      > gr-rule-editor
      + gr-rule-editor {
      border-top: 0;
    }
  `,
];

export const permissionLegacyStyles = css`
  :host(:not([modern-layout])) {
    display: block;
    margin-bottom: var(--spacing-m);
  }
  :host(:not([modern-layout])) .header {
    align-items: baseline;
    display: flex;
    justify-content: space-between;
    margin: var(--spacing-s) var(--spacing-m);
  }
  :host(:not([modern-layout])) .rules {
    background: var(--table-header-background-color);
    border: 1px solid var(--border-color);
    border-bottom: 0;
  }
  :host(:not([modern-layout])) .editing .rules {
    border-bottom: 1px solid var(--border-color);
  }
  :host(:not([modern-layout])) .title {
    margin-bottom: var(--spacing-s);
  }
  :host(:not([modern-layout])) .title a {
    display: inline-block;
    vertical-align: middle;
    margin-left: var(--spacing-s);
    text-decoration: none;
  }
  :host(:not([modern-layout])) #addRule,
  :host(:not([modern-layout])) #removeBtn {
    display: none;
  }
  :host(:not([modern-layout])) .right {
    display: flex;
    align-items: center;
  }
  :host(:not([modern-layout])) .editing #removeBtn {
    display: block;
    margin-left: var(--spacing-xl);
  }
  :host(:not([modern-layout])) .editing #addRule {
    display: block;
    padding: var(--spacing-m);
  }
  :host(:not([modern-layout])) #deletedContainer,
  :host(:not([modern-layout])) .deleted #mainContainer {
    display: none;
  }
  :host(:not([modern-layout])) .deleted #deletedContainer {
    align-items: baseline;
    border: 1px solid var(--border-color);
    display: flex;
    justify-content: space-between;
    padding: var(--spacing-m);
  }
  :host(:not([modern-layout])) #mainContainer {
    display: block;
  }
`;
