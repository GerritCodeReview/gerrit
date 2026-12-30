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
    .header {
      display: flex;
      justify-content: space-between;
    }
    .title a {
      display: inline-block;
      vertical-align: middle;
      text-decoration: none;
    }
    #addRule,
    #removeBtn,
    #deletedContainer,
    .deleted #mainContainer {
      display: none;
    }
    .right {
      display: flex;
      align-items: center;
    }
    .editing #removeBtn,
    .editing #addRule {
      display: block;
    }
    .deleted #deletedContainer {
      display: flex;
      justify-content: space-between;
      padding: var(--spacing-m);
      border: 1px solid var(--border-color);
    }
    #mainContainer {
      display: block;
    }
    .deleted #mainContainer {
      display: none;
    }

    :host {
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
    :host {
      margin: 0;
      padding: 10px 0;
    }
    #permission {
      display: block;
      min-width: 0;
    }
    #permission .header {
      align-items: center;
      flex-wrap: wrap;
      min-height: 34px;
      gap: 6px 8px;
      margin: 0 0 8px;
    }
    #permission .title {
      font-size: 15px;
      font-weight: 600;
      margin: 0;
      flex: 1 1 160px;
      min-width: 0;
      overflow-wrap: anywhere;
    }
    #permission .title a {
      color: var(--deemphasized-text-color);
      margin-inline-start: 6px;
    }
    #permission .right {
      flex: 0 1 auto;
      flex-wrap: wrap;
      gap: 8px;
      font-size: 13px;
      color: var(--deemphasized-text-color);
    }
    .exclusiveControl {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }
    .exclusiveControl md-switch {
      flex: none;
    }
    #permission .rules {
      min-width: 0;
      background: var(--access-surface);
      border: 1px solid var(--access-divider);
      border-radius: 8px;
    }
    #permission .rules > gr-rule-editor + gr-rule-editor {
      border-top: 1px solid var(--access-divider);
    }
    #permission.editing #removeBtn {
      margin: 0;
    }
    #permission.editing #addRule {
      padding: 4px 8px;
    }
    #permission.editing .rules > gr-rule-editor + #addRule {
      border-top: 1px solid var(--access-divider);
    }
    #groupAutocomplete {
      display: block;
      width: 100%;
      max-width: 360px;
    }
    #permission #deletedContainer {
      border-radius: 8px;
      background: var(--access-subtle);
      align-items: center;
      gap: 12px;
    }
    .deletedPermission {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      min-width: 0;
    }
    .deletedPermission gr-icon {
      --gr-icon-size: 20px;
      color: var(--access-danger);
      flex: none;
    }
    .deletedPermission span {
      min-width: 0;
      overflow-wrap: anywhere;
    }
    @media screen and (width <= 53em) {
      #permission .title {
        flex-basis: auto;
      }
      #permission .right {
        justify-content: flex-end;
        margin-inline-start: auto;
      }
      #permission.editing .title {
        width: auto;
      }
      #permission.editing .right {
        flex: 1 1 max-content;
        width: auto;
        min-width: 0;
        justify-content: space-between;
        margin-inline-start: 0;
      }
      #permission.editing #removeBtn {
        margin-inline-start: auto;
      }
      #groupAutocomplete {
        max-width: none;
      }
    }
  `,
  adminActionButtonContentStyles,
  css`
    .buttonContent gr-icon {
      --gr-icon-size: 18px;
      flex: none;
      color: inherit;
    }

    .addGroupField {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }
    .addGroupField > gr-icon {
      --gr-icon-size: 22px;
      color: var(--deemphasized-text-color);
      flex: none;
    }
    .addGroupField #groupAutocomplete {
      flex: 1;
      min-width: 0;
    }

    :host([compact]) #permission .title {
      font-size: 14px;
    }
    :host([compact]) #permission .right {
      flex-basis: auto;
    }
    @media screen and (width <= 53em) {
      :host([compact]) #permission .title {
        flex-basis: 120px;
      }
    }
  `,
  css`
    #permission {
      border: 1px solid var(--access-divider);
      background: var(--access-surface);
      border-radius: var(--admin-card-radius);
      padding: var(--admin-section-body-padding);
    }
    #permission .rules {
      display: flex;
      flex-direction: column;
      gap: 8px;
      border: 0;
    }
    #permission .rules > gr-rule-editor + gr-rule-editor {
      border-top: 0;
    }
  `,
];
