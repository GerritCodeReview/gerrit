/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css} from 'lit';

export const createPointerDialogStyles = css`
  :host {
    display: inline-block;
  }
  input {
    width: 20em;
  }
  md-outlined-text-field {
    width: 20em;
  }

  :host([admin-layout]) {
    display: var(--admin-dialog-form-display, block);
    max-width: 100%;
    min-width: 0;
  }
  :host([admin-layout]) .gr-form-styles {
    min-width: 0;
    max-width: 100%;
  }
  :host([admin-layout]) .gr-form-styles section {
    box-sizing: border-box;
    min-width: 0;
    margin: 0 0 12px;
  }
  :host([admin-layout]) .gr-form-styles section:last-child {
    margin-bottom: 0;
  }
  :host([admin-layout]) .title-flex,
  :host([admin-layout]) .value-flex,
  :host([admin-layout]) .value {
    box-sizing: border-box;
    min-width: 0;
    max-width: 100%;
  }
  :host([admin-layout]) .gr-form-styles .title {
    font-weight: var(--font-weight-medium, 500);
    line-height: 20px;
  }
  :host([admin-layout]) .gr-form-styles section[hidden] {
    display: none;
  }
  :host([admin-layout]) md-outlined-text-field,
  :host([admin-layout]) md-outlined-select {
    --md-outlined-text-field-container-shape: 8px;
    --md-outlined-select-text-field-container-shape: 8px;
    min-width: 0;
  }
  :host([admin-layout]) .gr-form-styles section {
    align-items: var(--admin-dialog-section-align, stretch);
    flex-direction: var(--admin-dialog-section-direction, column);
    gap: var(--admin-dialog-section-gap, 6px);
  }
  :host([admin-layout]) .gr-form-styles section:has(md-checkbox) {
    align-items: center;
    flex-direction: row-reverse;
    justify-content: flex-end;
  }
  :host([admin-layout]) .gr-form-styles .title {
    width: var(--admin-dialog-label-width, auto);
    color: var(--admin-dialog-label-color, var(--primary-text-color));
  }
  :host([admin-layout]) .gr-form-styles .value,
  :host([admin-layout]) .value-flex {
    min-width: 0;
    width: var(--admin-dialog-value-width, 100%);
  }
  :host([admin-layout]) .gr-form-styles section:has(md-checkbox) .value,
  :host([admin-layout]) .gr-form-styles section:has(md-checkbox) .value-flex {
    width: auto;
  }
  :host([admin-layout]) md-outlined-text-field,
  :host([admin-layout]) gr-autocomplete,
  :host([admin-layout]) md-outlined-select {
    width: var(--admin-dialog-field-width, 100%);
    max-width: 100%;
    box-sizing: border-box;
  }

  :host([admin-layout]) .gr-form-styles section[hidden] {
    display: none;
  }
  :host([admin-layout]) #createEmptyCommitSection > div,
  :host([admin-layout]) input {
    width: var(--admin-dialog-field-width, 100%);
    max-width: 100%;
  }

  :host([admin-layout]) md-outlined-text-field,
  :host([admin-layout]) md-outlined-select,
  :host([admin-layout]) gr-autocomplete {
    --md-outlined-field-top-space: var(--admin-dialog-field-space, 9px);
    --md-outlined-field-bottom-space: var(--admin-dialog-field-space, 9px);
    --md-outlined-text-field-container-height: var(
      --admin-dialog-field-height,
      38px
    );
    --md-outlined-select-text-field-container-height: var(
      --admin-dialog-field-height,
      38px
    );
  }
  :host([admin-layout]) .gr-form-styles section:has(md-checkbox) .title {
    font-weight: normal;
  }
  :host([admin-layout]) .gr-form-styles section:has(md-checkbox) {
    align-items: center;
    gap: 8px;
  }
  :host([admin-layout]) md-checkbox {
    --md-checkbox-container-shape: 3px;
    --md-checkbox-selected-container-color: var(--link-color);
  }
`;
