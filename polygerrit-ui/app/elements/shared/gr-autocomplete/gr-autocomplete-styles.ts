/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css} from 'lit';

export const autocompleteStyles = css`
  md-outlined-text-field {
    height: var(--gr-autocomplete-height);
    width: 100%;
    border-radius: var(
      --gr-autocomplete-text-field-border-radius,
      var(--border-radius)
    );
    --md-outlined-text-field-container-shape: var(
      --gr-autocomplete-text-field-border-radius,
      var(--border-radius)
    );
    padding: var(--gr-autocomplete-text-field-padding, 0);
  }
  :host([floating-suggestions]) {
    display: block;
    min-width: 0;
    width: 100%;
  }
  :host([floating-suggestions]) md-outlined-text-field {
    box-sizing: border-box;
    display: block;
    height: auto;
    min-width: 0;
    /* Size the actual Material field, not just its outer host. */
    --md-outlined-text-field-input-text-size: 14px;
    --md-outlined-text-field-input-text-line-height: 20px;
    --md-outlined-field-top-space: max(
      0px,
      calc((var(--gr-autocomplete-height, 44px) - 20px) / 2)
    );
    --md-outlined-field-bottom-space: var(--md-outlined-field-top-space);
    --md-outlined-field-leading-space: 12px;
    --md-outlined-field-trailing-space: 12px;
    --md-outlined-text-field-leading-icon-size: 18px;
    --md-outlined-text-field-trailing-icon-size: 24px;
    --md-outlined-text-field-disabled-outline-color: var(--border-color);
    --md-outlined-text-field-disabled-outline-opacity: 1;
  }
  :host([floating-suggestions]) md-outlined-text-field > div[slot] {
    display: flex;
    align-items: center;
  }
  :host([floating-suggestions]) md-outlined-text-field[disabled] {
    background-color: var(--disabled-background);
  }
  :host([floating-suggestions]) .suggestionIcon {
    --gr-icon-size: 18px;
    color: var(--deemphasized-text-color);
  }
  .suggestionsTrigger {
    --md-icon-button-state-layer-width: 28px;
    --md-icon-button-state-layer-height: 28px;
    --md-icon-button-icon-size: 20px;
    --md-icon-button-icon-color: var(--deemphasized-text-color);
    --md-icon-button-hover-icon-color: var(--deemphasized-text-color);
    --md-icon-button-focus-icon-color: var(--deemphasized-text-color);
    --md-icon-button-pressed-icon-color: var(--deemphasized-text-color);
    --md-icon-button-hover-state-layer-color: var(--deemphasized-text-color);
    --md-icon-button-pressed-state-layer-color: var(--deemphasized-text-color);
    --md-icon-button-state-layer-shape: 50%;
  }
  .suggestionsTrigger gr-icon {
    --gr-icon-size: 20px;
    color: inherit;
  }
  md-outlined-text-field.borderless {
    --md-outlined-text-field-outline-width: 0;
    --md-outlined-text-field-hover-outline-width: 0;
    --md-outlined-text-field-focus-outline-width: 0;
    border: none;
    padding: 0;
  }
  md-outlined-text-field.warnUncommitted {
    --md-outlined-text-field-input-text-size: 16px;
    --md-sys-color-primary: var(--error-text-color);
    --md-sys-color-on-surface: var(--error-text-color);
  }
`;
