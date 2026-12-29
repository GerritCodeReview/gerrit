/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css} from 'lit';

export const createChangeDialogStyles = css`
  input:not([type='checkbox']),
  md-outlined-text-field,
  gr-autocomplete,
  gr-autogrow-textarea {
    width: 100%;
  }
  .value {
    width: 32em;
  }
  .hide {
    display: none;
  }
  #messageInput {
    min-width: calc(72ch + 2px + 2 * var(--spacing-m) + 0.4px);
  }
  :host(:not([admin-layout])) gr-autogrow-textarea:focus {
    border: 2px solid var(--input-focus-border-color);
  }
  @media only screen and (max-width: 40em) {
    .value {
      width: 29em;
    }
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

  :host([admin-layout]) .gr-form-styles section.hide {
    display: none;
  }
  :host([admin-layout]) .gr-form-styles {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px;
  }
  :host([admin-layout]) .gr-form-styles section,
  :host([admin-layout]) .repositoryContext {
    grid-column: 1 / -1;
    margin: 0;
  }
  :host([admin-layout]) .gr-form-styles section:has(#baseCommitInput),
  :host([admin-layout]) .gr-form-styles section:has(#tagNameInput) {
    grid-column: auto;
  }
  :host([admin-layout]) .repositoryContext {
    border: 1px solid var(--admin-design-border);
    border-inline-start: 4px solid var(--link-color);
    border-radius: 8px;
    background: var(
      --admin-dialog-context-background,
      color-mix(in srgb, var(--background-color-primary) 92%, #205080)
    );
    min-height: 64px;
    box-sizing: border-box;
    color: var(--deemphasized-text-color);
    font-size: 12px;
    padding: 12px;
    overflow-wrap: anywhere;
  }
  .repositoryContext gr-icon {
    --gr-icon-size: 16px;
    color: var(--link-color);
    flex: none;
  }
  .repositoryContext strong span {
    min-width: 0;
  }
  .repositoryContext strong {
    display: flex;
    align-items: center;
    gap: 6px;
    color: var(--primary-text-color);
    font-size: 20px;
    line-height: 26px;
  }
  @media (max-width: 600px) {
    :host([admin-layout]) .gr-form-styles {
      grid-template-columns: minmax(0, 1fr);
    }
  }
  :host([admin-layout]) #messageInput {
    min-height: 84px;
    border: 1px solid var(--admin-create-field-border);
    border-radius: var(--admin-create-field-radius);
    padding: 0;
    background: var(--background-color-primary);
    --gr-autogrow-textarea-padding: 10px var(--admin-create-field-inline-space);
    --gr-autogrow-textarea-box-sizing: border-box;
    min-width: var(--admin-dialog-message-min-width, 0);
    width: 100%;
    max-width: 100%;
    box-sizing: border-box;
  }

  :host([admin-layout]) #messageInput:focus-within {
    border-color: var(--link-color);
    box-shadow: inset 0 0 0 1px var(--link-color);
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
