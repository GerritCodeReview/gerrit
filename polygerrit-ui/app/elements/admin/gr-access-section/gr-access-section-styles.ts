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

export const accessSectionStyles = [
  adminPaletteStyles,
  css`
    :host([modern-layout]) .name {
      display: flex;
      align-items: center;
    }
    :host([modern-layout]) .header,
    :host([modern-layout]) #deletedContainer {
      display: flex;
      justify-content: space-between;
    }
    :host([modern-layout]) #editBtn,
    :host([modern-layout]) #cancelEditBtn,
    :host([modern-layout]) .editing #editBtn.global,
    :host([modern-layout]) #deletedContainer,
    :host([modern-layout]) .deleted #mainContainer,
    :host([modern-layout]) #addPermission,
    :host([modern-layout]) #deleteBtn,
    :host([modern-layout]) .editingRef .name,
    :host([modern-layout]) .editRefInput {
      display: none;
    }
    :host([modern-layout]) .editing #editBtn,
    :host([modern-layout]) .editingRef .editRefInput,
    :host([modern-layout]) .deleted #deletedContainer {
      display: flex;
    }
    :host([modern-layout]) .editingRef #cancelEditBtn,
    :host([modern-layout]) .editing #deleteBtn {
      display: block;
    }
    :host([modern-layout]) #mainContainer {
      display: block;
    }
    :host([modern-layout]) .deleted #mainContainer {
      display: none;
    }
    :host([modern-layout]) #editBtn.global {
      display: none;
    }
    :host([modern-layout]) .editingRef .name {
      display: none;
    }
    :host([modern-layout]) #undoRemoveBtn {
      flex-shrink: 0;
    }
    :host([modern-layout]) #section:not(.editing) #addPermission {
      display: none;
    }
    :host([modern-layout]) #section #addBtn[disabled] {
      opacity: 0.55;
    }

    :host([modern-layout]) {
      --access-surface: var(--background-color-primary);
      --access-divider: var(--admin-design-border);
      --access-control-border: color-mix(
        in srgb,
        var(--access-divider) 72%,
        var(--deemphasized-text-color)
      );
      --access-select-surface: color-mix(
        in srgb,
        var(--access-surface) 94%,
        var(--primary-text-color)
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
  css`
    :host([modern-layout]) md-outlined-select {
      --access-menu-outline-width: 2px;
      --access-menu-outline-color: color-mix(
        in srgb,
        var(--primary-text-color, #202124) 65%,
        var(--access-surface, #ffffff)
      );
    }
    @media (forced-colors: active) {
      :host([modern-layout]) md-outlined-select {
        --access-menu-outline-color: CanvasText;
      }
    }
    /* Shade enabled dropdowns to distinguish them from text inputs. */
    :host([modern-layout]) md-outlined-select:not([disabled]) {
      --select-background-color: var(--access-select-surface);
      background-color: var(--access-select-surface);
      border-radius: 8px;
      box-shadow: 0 1px 2px rgb(0 0 0 / 12%), 0 2px 4px rgb(0 0 0 / 6%);
    }
    :host([modern-layout]) md-outlined-select:not([disabled]):hover {
      box-shadow: 0 1px 2px rgb(0 0 0 / 14%), 0 3px 6px rgb(0 0 0 / 8%);
    }
    :host([modern-layout]) md-outlined-select:not([disabled]):focus-within {
      box-shadow: none;
    }
    /* Text inputs use a flat surface and a more visible outline. */
    :host([modern-layout]) md-outlined-text-field {
      --md-outlined-text-field-outline-color: var(--access-control-border);
      border-radius: 8px;
      box-shadow: none;
    }
    :host([modern-layout]) md-outlined-text-field[disabled] {
      background-color: var(
        --background-color-secondary,
        var(--access-surface)
      );
    }
  `,
  adminAccessButtonStyles,
  adminAccessDeleteButtonStyles,
  adminAccessDeleteButtonPartStyles,
  css`
    :host([modern-layout]) {
      margin: 0;
    }
    :host([modern-layout]) #section {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      min-width: 0;
      width: 100%;
      background: var(--access-surface);
      border: 1px solid
        color-mix(in srgb, var(--access-divider) 75%, var(--primary-text-color));
      border-radius: var(--access-radius, var(--admin-card-radius));
      box-shadow: var(--access-shadow, none);
    }
    :host([modern-layout]) #section #mainContainer {
      min-width: 0;
    }
    :host([modern-layout]) #section .header,
    :host([modern-layout]) #section #deletedContainer {
      background: var(--access-subtle);
      border-radius: 11px 11px 0 0;
      border-bottom: 1px solid var(--access-divider);
      min-width: 0;
      gap: 8px;
      padding: 10px 16px;
      align-items: center;
      flex-wrap: wrap;
    }
    :host([modern-layout]) #section #deletedContainer {
      border: none;
      border-radius: 11px;
    }
    :host([modern-layout]) #section .name {
      flex: 1;
      gap: 8px;
      min-width: 0;
    }
    :host([modern-layout]) #section .name .referenceName {
      font-size: 18px;
      line-height: 26px;
      font-weight: 600;
      margin: 0;
      overflow-wrap: anywhere;
    }
    :host([modern-layout]) #section .editRefInput {
      flex: 1 1 240px;
      width: 100%;
    }
    :host([modern-layout]) #section .sectionContent {
      display: block;
      padding: 0 16px;
      min-width: 0;
    }
    :host([modern-layout]) #section gr-permission + gr-permission {
      border-top: 2px solid var(--access-control-border);
    }
    :host([modern-layout]) #section.editing #addPermission {
      display: grid;
      grid-template-columns: minmax(0, 420px) max-content;
      align-items: center;
      gap: 8px;
      padding: 10px 0;
      border-top: 1px solid var(--access-divider);
    }
    :host([modern-layout]) #section #addPermission .addPermissionLabel {
      grid-column: 1 / -1;
      font-weight: 500;
    }
    :host([modern-layout]) #section #permissionSelect {
      width: 100%;
    }
    :host([modern-layout]) #permissionSelect::part(menu) {
      /* Keep the compact spacing of the permission menu. */
      --md-menu-top-space: 0px;
      --md-menu-bottom-space: 0px;
      max-height: min(360px, 50dvh);
    }
    :host([modern-layout]) #section #addBtn {
      border: 1px solid var(--access-divider);
      border-radius: 8px;
    }
    :host([modern-layout]) #section #cancelEditBtn {
      --gr-button-text-color: var(--primary-text-color);
      border: 1px solid var(--access-divider);
      border-radius: 8px;
      background: var(--access-surface);
      margin: 0;
      padding: 0;
    }
    :host([modern-layout]) #section #cancelEditBtn::part(md-text-button) {
      --md-text-button-container-shape: 7px;
      --md-text-button-label-text-color: var(--primary-text-color);
      --md-text-button-hover-label-text-color: var(--primary-text-color);
      --md-text-button-pressed-label-text-color: var(--primary-text-color);
      --md-text-button-focus-label-text-color: var(--primary-text-color);
    }
    :host([modern-layout])
      #section.editingRef
      #cancelEditBtn::part(md-text-button),
    :host([modern-layout])
      #section.editingRef
      #deleteBtn::part(md-text-button) {
      --md-text-button-container-height: calc(var(--access-field-height) - 2px);
      min-height: calc(var(--access-field-height) - 2px);
    }
    @media screen and (width <= 53em) {
      :host([modern-layout]) #section .header,
      :host([modern-layout]) #section #deletedContainer {
        padding: 10px;
      }
      :host([modern-layout]) #section .sectionContent {
        padding: 0 10px;
      }
      :host([modern-layout]) #section .name .referenceName {
        font-size: 16px;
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

    :host([modern-layout]) #section .name .referenceName {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }
    :host([modern-layout]) #section .name .referenceName gr-icon {
      --gr-icon-size: 22px;
      color: var(--deemphasized-text-color);
      flex: none;
    }
    :host([modern-layout]) #section .name .referenceName span {
      min-width: 0;
      overflow-wrap: anywhere;
    }
    :host([modern-layout]) #section .name #editBtn {
      flex: none;
      align-self: flex-start;
      margin-block-start: -3px;
    }

    :host([modern-layout][hidden]),
    :host([modern-layout]) #section .sectionContent[hidden] {
      display: none !important;
    }
    :host([modern-layout]) #section .referenceToggle {
      display: flex;
      flex: 1 1 0;
      min-width: 0;
      --md-text-button-container-height: auto;
      --md-text-button-container-shape: 4px;
      --md-text-button-label-text-font: var(--font-family);
      --md-text-button-label-text-size: inherit;
      --md-text-button-label-text-weight: inherit;
      --md-text-button-label-text-color: var(--primary-text-color);
      --md-text-button-hover-label-text-color: var(--primary-text-color);
      --md-text-button-focus-label-text-color: var(--primary-text-color);
      --md-text-button-pressed-label-text-color: var(--primary-text-color);
      --md-text-button-hover-state-layer-color: var(--link-color);
      --md-text-button-pressed-state-layer-color: var(--link-color);
      --md-text-button-leading-space: 0px;
      --md-text-button-trailing-space: 0px;
    }
    :host([modern-layout])
      #section.editing:not(.editingRef)
      .referenceToggle:has(+ #editBtn:not(.global)) {
      flex: 0 1 auto;
    }
    :host([modern-layout]) #section .referenceToggleContent {
      display: flex;
      align-items: center;
      gap: 8px;
      width: 100%;
      min-width: 0;
      text-align: start;
      padding-block: 4px;
      white-space: normal;
    }
    :host([modern-layout]) #section .referenceToggleContent > gr-icon {
      --gr-icon-size: 20px;
      flex: none;
    }
    :host([modern-layout]) #section .referenceTitle {
      min-width: 0;
    }
    :host([modern-layout]) #section .referenceSummary {
      display: block;
      margin-top: 2px;
      color: var(--deemphasized-text-color);
      font-size: 12px;
      font-weight: 400;
      line-height: 18px;
    }
    :host([modern-layout]) #section.editingRef .name {
      display: flex;
      flex: 1 1 100%;
    }
    :host([modern-layout]) #section.editingRef #editBtn {
      display: none;
    }
    @media screen and (width <= 30em) {
      :host([modern-layout]) #section.editingRef .header {
        justify-content: flex-end;
      }
      :host([modern-layout]) #section.editingRef .editRefInput {
        flex-basis: 100%;
      }
    }
    :host([modern-layout]) #section.collapsed .header {
      border-bottom: none;
      border-radius: 11px;
    }
    :host([modern-layout]) #section.compact .header {
      padding: 9px 14px;
      gap: 8px;
    }
    :host([modern-layout]) #section.compact .name .referenceName {
      font-size: 16px;
      line-height: 22px;
    }
    :host([modern-layout]) #section.compact .sectionContent {
      padding: 0 14px;
    }
    @media screen and (width <= 53em) {
      :host([modern-layout]) #section .referenceToggleContent {
        min-height: 44px;
      }
      :host([modern-layout]) #section.compact .header {
        padding: 6px 10px;
      }
      :host([modern-layout]) #section.compact .sectionContent {
        padding: 0 10px;
      }
    }
  `,
  css`
    :host([modern-layout]) #section .header {
      background: var(--admin-design-header);
    }
    :host([modern-layout]) #section .sectionContent {
      padding: 10px;
    }
    :host([modern-layout])
      #section
      .sectionContent
      gr-permission
      + gr-permission {
      border-top: 0;
      margin-block-start: 8px;
    }
  `,
];

export const accessSectionLegacyStyles = css`
  :host(:not([modern-layout])) {
    display: block;
    margin-bottom: var(--spacing-l);
  }
  :host(:not([modern-layout])) fieldset {
    border: 1px solid var(--border-color);
  }
  :host(:not([modern-layout])) .name {
    align-items: center;
    display: flex;
  }
  :host(:not([modern-layout])) .header,
  :host(:not([modern-layout])) #deletedContainer {
    align-items: center;
    background: var(--table-header-background-color);
    border-bottom: 1px dotted var(--border-color);
    display: flex;
    justify-content: space-between;
    min-height: 3em;
    padding: 0 var(--spacing-m);
  }
  :host(:not([modern-layout])) #deletedContainer {
    border-bottom: 0;
  }
  :host(:not([modern-layout])) .sectionContent {
    padding: var(--spacing-m);
  }
  :host(:not([modern-layout])) #editBtn,
  :host(:not([modern-layout])) .editing #editBtn.global,
  :host(:not([modern-layout])) #deletedContainer,
  :host(:not([modern-layout])) .deleted #mainContainer,
  :host(:not([modern-layout])) #addPermission,
  :host(:not([modern-layout])) #deleteBtn,
  :host(:not([modern-layout])) .editingRef .name,
  :host(:not([modern-layout])) .editRefInput {
    display: none;
  }
  :host(:not([modern-layout])) .editing #editBtn,
  :host(:not([modern-layout])) .editingRef .editRefInput {
    display: flex;
  }
  :host(:not([modern-layout])) .deleted #deletedContainer {
    display: flex;
  }
  :host(:not([modern-layout])) .editing #addPermission,
  :host(:not([modern-layout])) #mainContainer,
  :host(:not([modern-layout])) .editing #deleteBtn {
    display: block;
  }
  :host(:not([modern-layout])) .editing #deleteBtn,
  :host(:not([modern-layout])) #undoRemoveBtn {
    padding-right: var(--spacing-m);
  }
`;
