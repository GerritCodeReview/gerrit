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
    :host([modern-layout]) #removeBtn,
    :host([modern-layout]) #undoBtn,
    :host([modern-layout]) #force,
    :host([modern-layout]) #deletedContainer,
    :host([modern-layout]) #mainContainer.deleted {
      display: none;
    }
    :host([modern-layout]) .editing #removeBtn {
      display: flex;
    }
    :host([modern-layout]) #mainContainer {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-start;
    }
    :host([modern-layout]) #deletedContainer.deleted {
      display: flex;
      justify-content: space-between;
    }
    :host([modern-layout]) #undoBtn.modified,
    :host([modern-layout]) #force.force {
      display: block;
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
    :host([modern-layout]) md-outlined-select[disabled] {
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
    :host([modern-layout]) md-outlined-text-field[disabled] {
      --md-outlined-text-field-disabled-input-text-color: var(
        --primary-text-color
      );
      --md-outlined-text-field-disabled-input-text-opacity: 1;
    }
    /* Shade enabled dropdowns to distinguish them from text inputs. */
    :host([modern-layout]) md-outlined-select:not([disabled]) {
      --select-background-color: var(--access-select-surface);
      background-color: var(--access-select-surface);
      border-radius: 8px;
      box-shadow: none;
    }
    :host([modern-layout]) md-outlined-select:not([disabled]):hover {
      box-shadow: none;
    }
    :host([modern-layout]) md-outlined-select:not([disabled]):focus-within {
      box-shadow: none;
    }
  `,
  adminAccessButtonStyles,
  adminAccessDeleteButtonStyles,
  adminAccessDeleteButtonPartStyles,
  css`
    :host([modern-layout]) {
      padding: 10px 14px;
    }
    :host([modern-layout]) #mainContainer {
      min-width: 0;
      align-items: center;
      gap: 6px 8px;
    }
    :host([modern-layout]) #mainContainer.editing #removeBtn {
      margin-inline-start: auto;
    }
    :host([modern-layout]) #mainContainer #options {
      display: contents;
    }
    :host([modern-layout]) #mainContainer #options > *,
    :host([modern-layout]) #mainContainer .ruleIdentity > *,
    :host([modern-layout]) #mainContainer .ruleControls > * {
      margin: 0;
    }
    :host([modern-layout]) .ruleIdentity,
    :host([modern-layout]) .ruleControls {
      display: contents;
    }
    :host([modern-layout]) #mainContainer .groupLinkContainer {
      display: flex;
      align-items: flex-start;
      flex: 0 1 184px;
      min-width: 0;
      max-width: 100%;
    }
    :host([modern-layout]) #mainContainer .groupPath {
      flex: 0 1 auto;
      width: fit-content;
      min-width: 0;
      max-width: 100%;
      color: var(--primary-text-color);
      font-weight: 500;
      text-decoration: none;
      overflow-wrap: anywhere;
    }
    :host([modern-layout]) #mainContainer .groupPath:hover {
      color: var(--primary-text-color);
      text-decoration: none;
    }
    :host([modern-layout]) #mainContainer .groupPath:any-link:hover span {
      text-decoration: underline;
    }
    :host([modern-layout]) #mainContainer .groupPath:focus-visible {
      outline: 2px solid var(--primary-text-color);
      outline-offset: 3px;
      border-radius: 2px;
    }
    :host([modern-layout]) #mainContainer md-outlined-select {
      flex: 0 1 120px;
      min-width: 0;
    }
    :host([modern-layout]) #mainContainer #action {
      flex: 0 0 144px;
      width: 144px;
      max-width: 100%;
    }
    :host([modern-layout]) #mainContainer #labelMin,
    :host([modern-layout]) #mainContainer #labelMax {
      flex: 0 1 76px;
    }
    :host([modern-layout]) #mainContainer #force.force {
      flex: 0 1 auto;
      width: max-content;
      min-width: 0;
    }
    :host([modern-layout]) #mainContainer md-outlined-text-field {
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

    :host([modern-layout]) #deletedContainer.deleted {
      align-items: center;
      gap: 12px;
      overflow-wrap: anywhere;
    }
    :host([modern-layout]) .deletedGroup {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      min-width: 0;
    }
    :host([modern-layout]) .deletedGroup gr-icon {
      --gr-icon-size: 20px;
      color: var(--access-danger);
      flex: none;
    }
    :host([modern-layout]) .deletedGroup span {
      min-width: 0;
      overflow-wrap: anywhere;
    }
    :host([modern-layout]) {
      container-type: inline-size;
    }
    /* Keep the group and Remove above a left-aligned row of controls. */
    :host([modern-layout]) #mainContainer:not(.deleted) {
      display: grid;
      grid-template-columns: max-content minmax(0, 1fr) auto;
      align-items: center;
      gap: 6px 8px;
    }
    :host([modern-layout]) #mainContainer .groupLinkContainer {
      grid-column: 1 / -1;
      grid-row: 1;
      min-width: 0;
    }
    :host([modern-layout]) #mainContainer.editing .groupLinkContainer {
      grid-column: 1 / 3;
    }
    :host([modern-layout]) #mainContainer.editing #removeBtn {
      grid-column: 3;
      /* The button must not determine the height of the group-name row. */
      grid-row: 1 / 3;
      align-self: start;
      justify-self: end;
      margin-inline-start: 0;
    }
    :host([modern-layout]) md-outlined-select {
      --md-outlined-field-top-space: 6px;
      --md-outlined-field-bottom-space: 6px;
      --md-outlined-field-leading-space: 8px;
      --md-outlined-field-content-space: 4px;
      --md-outlined-field-with-trailing-content-trailing-space: 4px;
      --md-outlined-select-text-field-trailing-icon-size: 20px;
    }
    :host([modern-layout]) #mainContainer #action {
      grid-column: 1;
      grid-row: 2;
      align-self: start;
      width: 132px;
    }
    :host([modern-layout])
      #mainContainer:has(
        .ruleControls > :is(#labelMin, #minInput, #force.force)
      )
      #action {
      width: 104px;
    }
    :host([modern-layout])
      #mainContainer
      .ruleControls:has(#labelMin, #minInput, #force.force) {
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
    :host([modern-layout])
      #mainContainer.editing
      .ruleControls:has(#labelMin, #minInput, #force.force) {
      grid-column: 2 / 3;
    }
    /* On narrow cards, keep the full width for the controls below Remove. */
    @container (max-width: 520px) {
      :host([modern-layout])
        #mainContainer.editing:has(
          .ruleControls > :is(#labelMin, #minInput, #force.force)
        ) {
        row-gap: 2px;
      }
      :host([modern-layout])
        #mainContainer.editing:has(
          .ruleControls > :is(#labelMin, #minInput, #force.force)
        )
        #removeBtn {
        grid-row: 1;
      }
      :host([modern-layout])
        #mainContainer.editing
        .ruleControls:has(#labelMin, #minInput, #force.force) {
        grid-column: 2 / -1;
      }
    }
    @container (max-width: 235px) {
      :host([modern-layout]) #mainContainer.editing #removeBtn {
        grid-row: 1;
      }
    }
    :host([modern-layout]) #mainContainer #labelMin,
    :host([modern-layout]) #mainContainer #labelMax {
      flex: 0 0 64px;
      width: 64px;
      max-width: 100%;
    }
    :host([modern-layout]) #mainContainer #minInput,
    :host([modern-layout]) #mainContainer #maxInput {
      flex: 1 1 76px;
      width: 100px;
      max-width: 100px;
    }
    :host([modern-layout]) #mainContainer #force.force {
      flex: 0 1 auto;
      width: max-content;
      max-width: 100%;
    }
    /* Only move the extra controls below the action when they cannot
           fit beside it without becoming too narrow. */
    @container (max-width: 360px) {
      :host([modern-layout]) #mainContainer #action {
        width: 104px;
      }
    }
    @container (max-width: 275px) {
      :host([modern-layout])
        #mainContainer:has(.ruleControls > :is(#labelMin, #minInput))
        .ruleControls,
      :host([modern-layout])
        #mainContainer.editing
        .ruleControls:has(#labelMin, #minInput) {
        grid-column: 1 / -1;
        grid-row: 3;
      }
    }
    @container (max-width: 375px) {
      :host([modern-layout])
        #mainContainer:has(.ruleControls > #force.force)
        .ruleControls,
      :host([modern-layout])
        #mainContainer.editing
        .ruleControls:has(#force.force) {
        grid-column: 1 / -1;
        grid-row: 3;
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

    :host([modern-layout]) #mainContainer .groupPath {
      display: inline-flex;
      align-items: flex-start;
      gap: 8px;
    }
    :host([modern-layout]) #mainContainer .groupPath gr-icon {
      --gr-icon-size: 20px;
      color: var(--deemphasized-text-color);
      flex: none;
    }
    :host([modern-layout]) #mainContainer .groupPath span {
      min-width: 0;
      overflow-wrap: anywhere;
    }

    :host([modern-layout][compact]) #mainContainer .groupPath gr-icon {
      --gr-icon-size: 18px;
    }
  `,
  css`
    :host([modern-layout]) #mainContainer:not(.deleted) {
      border: 1px solid var(--access-divider);
      border-radius: 8px;
      padding: 8px;
      gap: 10px;
    }
    :host([modern-layout]) #mainContainer .groupLinkContainer {
      background: color-mix(
        in srgb,
        var(--access-surface) 94%,
        var(--primary-text-color)
      );
      border-radius: 5px;
      padding: 6px 8px;
    }
    :host([modern-layout]) #mainContainer.editing #removeBtn {
      grid-row: 1;
      align-self: center;
    }
    :host([modern-layout])
      #mainContainer.editing
      .ruleControls:has(#labelMin, #minInput, #force.force) {
      grid-column: 2 / -1;
    }
    @container (max-width: 275px) {
      :host([modern-layout])
        #mainContainer.editing
        .ruleControls:has(#labelMin, #minInput) {
        grid-column: 1 / -1;
        grid-row: 3;
      }
    }
    @container (max-width: 375px) {
      :host([modern-layout])
        #mainContainer.editing
        .ruleControls:has(#force.force) {
        grid-column: 1 / -1;
        grid-row: 3;
      }
    }
  `,
];

export const ruleEditorLegacyStyles = css`
  :host(:not([modern-layout])) {
    border-bottom: 1px solid var(--border-color);
    padding: var(--spacing-m);
    display: block;
  }
  :host(:not([modern-layout])) #removeBtn {
    display: none;
  }
  :host(:not([modern-layout])) .editing #removeBtn {
    display: flex;
  }
  :host(:not([modern-layout])) #options {
    align-items: baseline;
    display: flex;
  }
  :host(:not([modern-layout])) #options > * {
    margin-right: var(--spacing-m);
  }
  :host(:not([modern-layout])) #mainContainer {
    align-items: baseline;
    display: flex;
    flex-wrap: nowrap;
    justify-content: space-between;
  }
  :host(:not([modern-layout])) #deletedContainer.deleted {
    align-items: baseline;
    display: flex;
    justify-content: space-between;
  }
  :host(:not([modern-layout])) #undoBtn,
  :host(:not([modern-layout])) #force,
  :host(:not([modern-layout])) #deletedContainer,
  :host(:not([modern-layout])) #mainContainer.deleted {
    display: none;
  }
  :host(:not([modern-layout])) #undoBtn.modified,
  :host(:not([modern-layout])) #force.force {
    display: block;
  }
  :host(:not([modern-layout])) .groupPath {
    color: var(--deemphasized-text-color);
  }
  :host(:not([modern-layout])) gr-autogrow-textarea {
    width: 14em;
  }
`;
