/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css} from 'lit';

export const adminLinkChipStyles = css`
  :host([modern-layout]) md-assist-chip {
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

export const adminDesktopTableHeaderStyles = css`
  :host([modern-layout][desktop-layout]) .genericList th {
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
  :host([modern-layout]) .pageHeading {
    align-items: start;
    display: var(--admin-detail-heading-display, grid);
    gap: 4px 10px;
    grid-template-columns: auto minmax(0, 1fr);
    min-width: 0;
  }
`;

export const adminMobileTableStyles = css`
  :host([modern-layout]:not([desktop-layout])) .genericList,
  :host([modern-layout]:not([desktop-layout])) .genericList tbody {
    background-color: transparent;
    display: block;
    max-width: 100%;
    min-width: 0;
    width: 100%;
  }
`;

export const adminPageHeadingDescriptionStyles = css`
  :host([modern-layout]) .pageHeading p {
    color: var(--deemphasized-text-color);
    font-size: 13px;
    grid-row: 2;
    line-height: 18px;
  }
`;

export const adminPageHeadingIconStyles = css`
  :host([modern-layout]) .pageHeading > gr-icon {
    --gr-icon-size: 24px;

    color: var(--primary-text-color);
    grid-column: 1;
    grid-row: 1;
    margin-block-start: 3px;
  }
`;

export const adminPageHeadingStyles = css`
  :host([modern-layout]) .pageHeading {
    align-items: start;
    display: grid;
    gap: 4px 10px;
    grid-template-columns: auto minmax(0, 1fr);
    min-width: 0;
  }
`;

export const adminPageHeadingTitleStyles = css`
  :host([modern-layout]) .pageHeading h1 {
    color: var(--primary-text-color);
    font-size: 24px;
    font-weight: var(--font-weight-bold, 700);
    grid-row: 1;
    line-height: 32px;
  }
`;

export const adminTableCellStyles = css`
  :host([modern-layout]) .genericList th,
  :host([modern-layout]) .genericList td {
    box-sizing: border-box;
    min-width: 0;
    text-align: start;
    vertical-align: middle;
  }
`;

export const adminTableEmptyStyles = css`
  :host([modern-layout]) .genericList .loadingMsg td,
  :host([modern-layout]) .genericList .emptyRow td {
    color: var(--deemphasized-text-color);
    font-size: 14px;
    padding: 32px 16px;
    text-align: center;
  }
`;

export const adminTableStyles = css`
  :host([modern-layout]) .genericList {
    border-collapse: collapse;
    border-spacing: 0;
    box-sizing: border-box;
    max-width: 100%;
    min-width: 0;
    width: 100%;
  }
`;
