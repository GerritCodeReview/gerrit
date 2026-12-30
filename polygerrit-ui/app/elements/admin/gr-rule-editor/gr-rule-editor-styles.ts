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

export const ruleEditorStyles = [
  adminPaletteStyles,
  css`
    #removeBtn,
    #undoBtn,
    #force,
    #deletedContainer,
    #mainContainer.deleted {
      display: none;
    }
    .editing #removeBtn {
      display: flex;
    }
    #mainContainer {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-start;
    }
    #deletedContainer.deleted {
      display: flex;
      justify-content: space-between;
    }
    #undoBtn.modified,
    #force.force {
      display: block;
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
    md-outlined-select[disabled] {
      --md-outlined-select-text-field-disabled-input-text-color: var(
        --deemphasized-text-color
      );
      --md-outlined-select-text-field-disabled-input-text-opacity: 1;
      --md-outlined-select-text-field-disabled-outline-color: var(
        --access-divider
      );
      --md-outlined-select-text-field-disabled-outline-opacity: 0.8;
      --md-outlined-select-text-field-disabled-trailing-icon-color: var(
        --deemphasized-text-color
      );
      --md-outlined-select-text-field-disabled-trailing-icon-opacity: 0.55;
      background-color: color-mix(
        in srgb,
        var(--access-surface) 97%,
        var(--primary-text-color)
      );
      border-radius: 8px;
      box-shadow: none;
    }
    md-outlined-text-field[disabled] {
      --md-outlined-text-field-disabled-input-text-color: var(
        --primary-text-color
      );
      --md-outlined-text-field-disabled-input-text-opacity: 1;
    }
    /* Shade enabled dropdowns to distinguish them from text inputs. */
    md-outlined-select:not([disabled]) {
      --select-background-color: var(--access-select-surface);
      background-color: var(--access-select-surface);
      border-radius: 8px;
      box-shadow: none;
    }
    md-outlined-select:not([disabled]):hover {
      box-shadow: none;
    }
    md-outlined-select:not([disabled]):focus-within {
      box-shadow: none;
    }
  `,
  adminAccessButtonStyles,
  adminAccessDeleteButtonStyles,
  adminAccessDeleteButtonPartStyles,
  css`
    :host {
      padding: 10px 14px;
    }
    #mainContainer {
      min-width: 0;
      align-items: center;
      gap: 6px 8px;
    }
    #mainContainer.editing #removeBtn {
      margin-inline-start: auto;
    }
    #mainContainer #options {
      display: contents;
    }
    #mainContainer #options > *,
    #mainContainer .ruleIdentity > *,
    #mainContainer .ruleControls > * {
      margin: 0;
    }
    .ruleIdentity,
    .ruleControls {
      display: contents;
    }
    #mainContainer .groupLinkContainer {
      display: flex;
      align-items: flex-start;
      flex: 0 1 184px;
      min-width: 0;
      max-width: 100%;
    }
    #mainContainer .groupPath {
      flex: 0 1 auto;
      width: fit-content;
      min-width: 0;
      max-width: 100%;
      color: var(--primary-text-color);
      font-weight: 500;
      text-decoration: none;
      overflow-wrap: anywhere;
    }
    #mainContainer .groupPath:hover {
      color: var(--primary-text-color);
      text-decoration: none;
    }
    #mainContainer .groupPath:any-link:hover span {
      text-decoration: underline;
    }
    #mainContainer .groupPath:focus-visible {
      outline: 2px solid var(--primary-text-color);
      outline-offset: 3px;
      border-radius: 2px;
    }
    #mainContainer md-outlined-select {
      flex: 0 1 120px;
      min-width: 0;
    }
    #mainContainer #action {
      flex: 0 0 144px;
      width: 144px;
      max-width: 100%;
    }
    #mainContainer #labelMin,
    #mainContainer #labelMax {
      flex: 0 1 76px;
    }
    #mainContainer #force.force {
      flex: 0 1 auto;
      width: max-content;
      min-width: 0;
    }
    #mainContainer md-outlined-text-field {
      --md-outlined-text-field-outline-color: var(--access-control-border);
      --md-outlined-text-field-hover-outline-color: var(
        --deemphasized-text-color
      );
      --md-outlined-text-field-focus-outline-color: var(--link-color);
      --md-outlined-text-field-focus-outline-width: 2px;
      --md-outlined-text-field-input-text-line-height: 20px;
      --md-outlined-field-leading-space: 12px;
      --md-outlined-field-trailing-space: 12px;
      border-radius: 8px;
      box-shadow: none;
      flex: 0 1 120px;
      min-width: 0;
      width: 120px;
    }

    #deletedContainer.deleted {
      align-items: center;
      gap: 12px;
      overflow-wrap: anywhere;
    }
    .deletedGroup {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      min-width: 0;
    }
    .deletedGroup gr-icon {
      --gr-icon-size: 20px;
      color: var(--access-danger);
      flex: none;
    }
    .deletedGroup span {
      min-width: 0;
      overflow-wrap: anywhere;
    }
    :host {
      container-type: inline-size;
    }
    /* Keep the group and Remove above a left-aligned row of controls. */
    #mainContainer:not(.deleted) {
      display: grid;
      grid-template-columns: max-content minmax(0, 1fr) auto;
      align-items: center;
      gap: 6px 8px;
    }
    #mainContainer .groupLinkContainer {
      grid-column: 1 / -1;
      grid-row: 1;
      min-width: 0;
    }
    #mainContainer.editing .groupLinkContainer {
      grid-column: 1 / 3;
    }
    #mainContainer.editing #removeBtn {
      grid-column: 3;
      /* The button must not determine the height of the group-name row. */
      grid-row: 1 / 3;
      align-self: start;
      justify-self: end;
      margin-inline-start: 0;
    }
    md-outlined-select {
      --md-outlined-field-top-space: 6px;
      --md-outlined-field-bottom-space: 6px;
      --md-outlined-field-leading-space: 8px;
      --md-outlined-field-content-space: 4px;
      --md-outlined-field-with-trailing-content-trailing-space: 4px;
      --md-outlined-select-text-field-trailing-icon-size: 20px;
    }
    #mainContainer #action {
      grid-column: 1;
      grid-row: 2;
      align-self: start;
      width: 132px;
    }
    #mainContainer:has(.ruleControls > :is(#labelMin, #minInput, #force.force))
      #action {
      width: 104px;
    }
    #mainContainer .ruleControls:has(#labelMin, #minInput, #force.force) {
      grid-column: 2 / -1;
      grid-row: 2;
      align-self: start;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: flex-start;
      gap: 8px;
      min-width: 0;
    }
    #mainContainer.editing
      .ruleControls:has(#labelMin, #minInput, #force.force) {
      grid-column: 2 / 3;
    }
    /* On narrow cards, keep the full width for the controls below Remove. */
    @container (max-width: 520px) {
      #mainContainer.editing:has(
          .ruleControls > :is(#labelMin, #minInput, #force.force)
        ) {
        row-gap: 2px;
      }
      #mainContainer.editing:has(
          .ruleControls > :is(#labelMin, #minInput, #force.force)
        )
        #removeBtn {
        grid-row: 1;
      }
      #mainContainer.editing
        .ruleControls:has(#labelMin, #minInput, #force.force) {
        grid-column: 2 / -1;
      }
    }
    @container (max-width: 235px) {
      #mainContainer.editing #removeBtn {
        grid-row: 1;
      }
    }
    #mainContainer #labelMin,
    #mainContainer #labelMax {
      flex: 0 0 64px;
      width: 64px;
      max-width: 100%;
    }
    #mainContainer #minInput,
    #mainContainer #maxInput {
      flex: 1 1 76px;
      width: 100px;
      max-width: 100px;
    }
    #mainContainer #force.force {
      flex: 0 1 auto;
      width: max-content;
      max-width: 100%;
    }
    /* Only move the extra controls below the action when they cannot
           fit beside it without becoming too narrow. */
    @container (max-width: 360px) {
      #mainContainer #action {
        width: 104px;
      }
    }
    @container (max-width: 275px) {
      #mainContainer:has(.ruleControls > :is(#labelMin, #minInput))
        .ruleControls,
      #mainContainer.editing .ruleControls:has(#labelMin, #minInput) {
        grid-column: 1 / -1;
        grid-row: 3;
      }
    }
    @container (max-width: 375px) {
      #mainContainer:has(.ruleControls > #force.force) .ruleControls,
      #mainContainer.editing .ruleControls:has(#force.force) {
        grid-column: 1 / -1;
        grid-row: 3;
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

    #mainContainer .groupPath {
      display: inline-flex;
      align-items: flex-start;
      gap: 8px;
    }
    #mainContainer .groupPath gr-icon {
      --gr-icon-size: 20px;
      color: var(--deemphasized-text-color);
      flex: none;
    }
    #mainContainer .groupPath span {
      min-width: 0;
      overflow-wrap: anywhere;
    }

    :host([compact]) #mainContainer .groupPath gr-icon {
      --gr-icon-size: 18px;
    }
  `,
  css`
    #mainContainer:not(.deleted) {
      border: 1px solid var(--access-divider);
      border-radius: 8px;
      padding: 8px;
      gap: 10px;
    }
    #mainContainer .groupLinkContainer {
      background: color-mix(
        in srgb,
        var(--access-surface) 94%,
        var(--primary-text-color)
      );
      border-radius: 5px;
      padding: 6px 8px;
    }
    #mainContainer.editing #removeBtn {
      grid-row: 1;
      align-self: center;
    }
    #mainContainer.editing
      .ruleControls:has(#labelMin, #minInput, #force.force) {
      grid-column: 2 / -1;
    }
    @container (max-width: 275px) {
      #mainContainer.editing .ruleControls:has(#labelMin, #minInput) {
        grid-column: 1 / -1;
        grid-row: 3;
      }
    }
    @container (max-width: 375px) {
      #mainContainer.editing .ruleControls:has(#force.force) {
        grid-column: 1 / -1;
        grid-row: 3;
      }
    }
  `,
];
