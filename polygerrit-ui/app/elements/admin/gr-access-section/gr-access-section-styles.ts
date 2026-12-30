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
    .name {
      display: flex;
      align-items: center;
    }
    .header,
    #deletedContainer {
      display: flex;
      justify-content: space-between;
    }
    #editBtn,
    #cancelEditBtn,
    .editing #editBtn.global,
    #deletedContainer,
    .deleted #mainContainer,
    #addPermission,
    #deleteBtn,
    .editingRef .name,
    .editRefInput {
      display: none;
    }
    .editing #editBtn,
    .editingRef .editRefInput,
    .deleted #deletedContainer {
      display: flex;
    }
    .editingRef #cancelEditBtn,
    .editing #deleteBtn {
      display: block;
    }
    #mainContainer {
      display: block;
    }
    .deleted #mainContainer {
      display: none;
    }
    #editBtn.global {
      display: none;
    }
    .editingRef .name {
      display: none;
    }
    #undoRemoveBtn {
      flex-shrink: 0;
    }
    #section:not(.editing) #addPermission {
      display: none;
    }
    #section #addBtn[disabled] {
      opacity: 0.55;
    }

    :host {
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
    md-outlined-select {
      --access-menu-outline-width: 2px;
      --access-menu-outline-color: color-mix(
        in srgb,
        var(--primary-text-color, #202124) 65%,
        var(--access-surface, #ffffff)
      );
    }
    @media (forced-colors: active) {
      md-outlined-select {
        --access-menu-outline-color: CanvasText;
      }
    }
    /* Shade enabled dropdowns to distinguish them from text inputs. */
    md-outlined-select:not([disabled]) {
      --select-background-color: var(--access-select-surface);
      background-color: var(--access-select-surface);
      border-radius: 8px;
      box-shadow: 0 1px 2px rgb(0 0 0 / 12%), 0 2px 4px rgb(0 0 0 / 6%);
    }
    md-outlined-select:not([disabled]):hover {
      box-shadow: 0 1px 2px rgb(0 0 0 / 14%), 0 3px 6px rgb(0 0 0 / 8%);
    }
    md-outlined-select:not([disabled]):focus-within {
      box-shadow: none;
    }
    /* Text inputs use a flat surface and a more visible outline. */
    md-outlined-text-field {
      --md-outlined-text-field-outline-color: var(--access-control-border);
      border-radius: 8px;
      box-shadow: none;
    }
    md-outlined-text-field[disabled] {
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
    :host {
      margin: 0;
    }
    #section {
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
    #section #mainContainer {
      min-width: 0;
    }
    #section .header,
    #section #deletedContainer {
      background: var(--access-subtle);
      border-radius: 11px 11px 0 0;
      border-bottom: 1px solid var(--access-divider);
      min-width: 0;
      gap: 8px;
      padding: 10px 16px;
      align-items: center;
      flex-wrap: wrap;
    }
    #section #deletedContainer {
      border: none;
      border-radius: 11px;
    }
    #section .name {
      flex: 1;
      gap: 8px;
      min-width: 0;
    }
    #section .name .referenceName {
      font-size: 18px;
      line-height: 26px;
      font-weight: 600;
      margin: 0;
      overflow-wrap: anywhere;
    }
    #section .editRefInput {
      flex: 1 1 240px;
      width: 100%;
    }
    #section .sectionContent {
      display: block;
      padding: 0 16px;
      min-width: 0;
    }
    #section gr-permission + gr-permission {
      border-top: 2px solid var(--access-control-border);
    }
    #section.editing #addPermission {
      display: grid;
      grid-template-columns: minmax(0, 420px) max-content;
      align-items: center;
      gap: 8px;
      padding: 10px 0;
      border-top: 1px solid var(--access-divider);
    }
    #section #addPermission .addPermissionLabel {
      grid-column: 1 / -1;
      font-weight: 500;
    }
    #section #permissionSelect {
      width: 100%;
    }
    #permissionSelect::part(menu) {
      /* Keep the compact spacing of the permission menu. */
      --md-menu-top-space: 0px;
      --md-menu-bottom-space: 0px;
      max-height: min(360px, 50dvh);
    }
    #section #addBtn {
      border: 1px solid var(--access-divider);
      border-radius: 8px;
    }
    #section #cancelEditBtn {
      --gr-button-text-color: var(--primary-text-color);
      border: 1px solid var(--access-divider);
      border-radius: 8px;
      background: var(--access-surface);
      margin: 0;
      padding: 0;
    }
    #section #cancelEditBtn::part(md-text-button) {
      --md-text-button-container-shape: 7px;
      --md-text-button-label-text-color: var(--primary-text-color);
      --md-text-button-hover-label-text-color: var(--primary-text-color);
      --md-text-button-pressed-label-text-color: var(--primary-text-color);
      --md-text-button-focus-label-text-color: var(--primary-text-color);
    }
    #section.editingRef #cancelEditBtn::part(md-text-button),
    #section.editingRef #deleteBtn::part(md-text-button) {
      --md-text-button-container-height: calc(var(--access-field-height) - 2px);
      min-height: calc(var(--access-field-height) - 2px);
    }
    @media screen and (width <= 53em) {
      #section .header,
      #section #deletedContainer {
        padding: 10px;
      }
      #section .sectionContent {
        padding: 0 10px;
      }
      #section .name .referenceName {
        font-size: 16px;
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

    #section .name .referenceName {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }
    #section .name .referenceName gr-icon {
      --gr-icon-size: 22px;
      color: var(--deemphasized-text-color);
      flex: none;
    }
    #section .name .referenceName span {
      min-width: 0;
      overflow-wrap: anywhere;
    }
    #section .name #editBtn {
      flex: none;
      align-self: flex-start;
      margin-block-start: -3px;
    }

    :host([hidden]),
    #section .sectionContent[hidden] {
      display: none !important;
    }
    #section .referenceToggle {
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
    #section.editing:not(.editingRef)
      .referenceToggle:has(+ #editBtn:not(.global)) {
      flex: 0 1 auto;
    }
    #section .referenceToggleContent {
      display: flex;
      align-items: center;
      gap: 8px;
      width: 100%;
      min-width: 0;
      text-align: start;
      padding-block: 4px;
      white-space: normal;
    }
    #section .referenceToggleContent > gr-icon {
      --gr-icon-size: 20px;
      flex: none;
    }
    #section .referenceTitle {
      min-width: 0;
    }
    #section .referenceSummary {
      display: block;
      margin-top: 2px;
      color: var(--deemphasized-text-color);
      font-size: 12px;
      font-weight: 400;
      line-height: 18px;
    }
    #section.editingRef .name {
      display: flex;
      flex: 1 1 100%;
    }
    #section.editingRef #editBtn {
      display: none;
    }
    @media screen and (width <= 30em) {
      #section.editingRef .header {
        justify-content: flex-end;
      }
      #section.editingRef .editRefInput {
        flex-basis: 100%;
      }
    }
    #section.collapsed .header {
      border-bottom: none;
      border-radius: 11px;
    }
    #section.compact .header {
      padding: 9px 14px;
      gap: 8px;
    }
    #section.compact .name .referenceName {
      font-size: 16px;
      line-height: 22px;
    }
    #section.compact .sectionContent {
      padding: 0 14px;
    }
    @media screen and (width <= 53em) {
      #section .referenceToggleContent {
        min-height: 44px;
      }
      #section.compact .header {
        padding: 6px 10px;
      }
      #section.compact .sectionContent {
        padding: 0 10px;
      }
    }
  `,
  css`
    #section .header {
      background: var(--admin-design-header);
    }
    #section .sectionContent {
      padding: 10px;
    }
    #section .sectionContent gr-permission + gr-permission {
      border-top: 0;
      margin-block-start: 8px;
    }
  `,
];
