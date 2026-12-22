/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css} from 'lit';

export const adminLinkChipStyles = css`
  md-assist-chip {
    --md-assist-chip-container-shape: 7px;
    --md-assist-chip-outline-color: var(--border-color);
    --md-assist-chip-focus-outline-color: var(--link-color);
    --md-assist-chip-label-text-color: var(--link-color);
    --md-assist-chip-hover-label-text-color: var(--link-color);
    --md-assist-chip-focus-label-text-color: var(--link-color);
    --md-assist-chip-pressed-label-text-color: var(--link-color);
    --md-assist-chip-leading-icon-color: var(--link-color);
    --md-assist-chip-hover-leading-icon-color: var(--link-color);
    --md-assist-chip-focus-leading-icon-color: var(--link-color);
    --md-assist-chip-pressed-leading-icon-color: var(--link-color);
    --md-assist-chip-hover-state-layer-color: var(--link-color);
    --md-assist-chip-pressed-state-layer-color: var(--link-color);
    --md-assist-chip-label-text-font: var(--font-family);
    --md-assist-chip-label-text-size: 12px;
    --md-assist-chip-label-text-weight: var(--font-weight-medium);
    --md-assist-chip-label-text-line-height: 18px;
    --md-assist-chip-icon-size: 16px;
    --md-assist-chip-icon-label-space: 5px;
    --md-assist-chip-leading-space: 10px;
    --md-assist-chip-trailing-space: 10px;
    --md-assist-chip-with-leading-icon-leading-space: 8px;
    --md-sys-color-secondary: var(--link-color);

    background-color: var(--background-color-primary);
    box-sizing: border-box;
    flex: 0 0 auto;
    max-width: 100%;
    min-width: 0;
  }
`;

export const adminAccessButtonStyles = css`
  gr-button {
    flex-shrink: 0;
    --gr-button-padding: 4px 10px;
    --md-text-button-container-height: 32px;
    --md-elevated-button-container-height: 32px;
    font-size: 13px;
  }
`;

export const adminAccessDeleteButtonPartStyles = css`
  #deleteBtn::part(md-text-button),
  #removeBtn::part(md-text-button) {
    --md-text-button-container-shape: 7px;
    --md-text-button-label-text-color: var(--access-danger);
    --md-text-button-hover-label-text-color: var(--access-danger);
    --md-text-button-pressed-label-text-color: var(--access-danger);
    --md-text-button-focus-label-text-color: var(--access-danger);
    min-height: 32px;
  }
`;

export const adminAccessDeleteButtonStyles = css`
  #deleteBtn,
  #removeBtn {
    --gr-button-text-color: var(--access-danger);
    --md-text-button-label-text-color: var(--access-danger);
    --md-text-button-hover-label-text-color: var(--access-danger);
    --md-text-button-focus-label-text-color: var(--access-danger);
    border: 1px solid var(--access-divider);
    border-radius: 8px;
    background: var(--access-surface);
    margin: 0;
    padding: 0;
  }
`;

export const adminAccessFieldStyles = css`
  md-outlined-select,
  md-outlined-text-field,
  gr-autocomplete {
    --md-outlined-select-text-field-container-shape: 8px;
    --md-outlined-text-field-container-shape: 8px;
    --md-outlined-select-text-field-outline-color: var(--access-divider);
    --md-outlined-text-field-outline-color: var(--access-divider);
    --md-outlined-select-text-field-input-text-size: 13px;
    --md-outlined-select-text-field-input-text-line-height: 20px;
    --md-outlined-text-field-input-text-size: 13px;
    --md-outlined-text-field-input-text-line-height: 20px;
    --md-outlined-field-top-space: 8px;
    --md-outlined-field-bottom-space: 8px;
    --gr-autocomplete-height: var(--access-field-height);
    --gr-autocomplete-text-field-border-radius: 8px;
    --gr-autocomplete-text-field-padding: 0;
    --view-background-color: var(--access-surface);
    --prominent-border-color: var(--access-control-border);
    box-sizing: border-box;
    background: var(--access-surface);
    max-width: 100%;
    min-width: 0;
  }
`;

export const adminActionButtonContentStyles = css`
  .buttonContent {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    white-space: nowrap;
  }
`;

export const adminDesktopTableHeaderStyles = css`
  :host([desktop-layout]) .genericList th {
    background-color: var(--list-header-surface);
    color: var(--primary-text-color);
    font-size: 13px;
    font-weight: var(--font-weight-medium);
    line-height: 20px;
    overflow-wrap: anywhere;
    padding: var(--list-header-padding);
  }
`;

export const adminDetailPageHeadingStyles = css`
  .pageHeading {
    align-items: start;
    display: var(--admin-detail-heading-display, grid);
    gap: 4px 10px;
    grid-template-columns: auto minmax(0, 1fr);
    min-width: 0;
  }
`;

export const adminMobileTableStyles = css`
  :host(:not([desktop-layout])) .genericList,
  :host(:not([desktop-layout])) .genericList tbody {
    background-color: transparent;
    display: block;
    max-width: 100%;
    min-width: 0;
    width: 100%;
  }
`;

export const adminPageHeadingDescriptionStyles = css`
  .pageHeading p {
    color: var(--deemphasized-text-color);
    font-size: 13px;
    grid-row: 2;
    line-height: 18px;
  }
`;

export const adminPageHeadingIconStyles = css`
  .pageHeading > gr-icon {
    --gr-icon-size: 24px;

    color: var(--primary-text-color);
    grid-column: 1;
    grid-row: 1;
    margin-block-start: 3px;
  }
`;

export const adminPageHeadingStyles = css`
  .pageHeading {
    align-items: start;
    display: grid;
    gap: 4px 10px;
    grid-template-columns: auto minmax(0, 1fr);
    min-width: 0;
  }
`;

export const adminPageHeadingTitleStyles = css`
  .pageHeading h1 {
    color: var(--primary-text-color);
    font-size: 24px;
    font-weight: var(--font-weight-bold, 700);
    grid-row: 1;
    line-height: 32px;
  }
`;

export const adminTableCellStyles = css`
  .genericList th,
  .genericList td {
    box-sizing: border-box;
    min-width: 0;
    text-align: start;
    vertical-align: middle;
  }
`;

export const adminTableEmptyStyles = css`
  .genericList .loadingMsg td,
  .genericList .emptyRow td {
    color: var(--deemphasized-text-color);
    font-size: 14px;
    padding: 32px 16px;
    text-align: center;
  }
`;

export const adminTableStyles = css`
  .genericList {
    border-collapse: collapse;
    border-spacing: 0;
    box-sizing: border-box;
    max-width: 100%;
    min-width: 0;
    width: 100%;
  }
`;
