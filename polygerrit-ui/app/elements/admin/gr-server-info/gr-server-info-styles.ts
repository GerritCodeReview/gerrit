/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css} from 'lit';
import {adminPaletteStyles} from '../../../styles/gr-admin-palette-styles';
import {
  adminLinkChipStyles,
  adminPageHeadingDescriptionStyles,
  adminPageHeadingIconStyles,
  adminPageHeadingStyles,
  adminPageHeadingTitleStyles,
  adminTableCellStyles,
  adminTableEmptyStyles,
  adminTableStyles,
} from '../../../styles/gr-admin-shared-styles';

export const serverInfoStyles = [
  adminPaletteStyles,
  css`
    :host([modern-layout]) {
      --list-inline-padding: var(--admin-mobile-inset);
      --list-after-heading-display: none;
      --list-create-container-display: none;

      --server-list-surface: var(--background-color-primary);
      --server-list-accent: var(--link-color);
      --server-list-divider: var(--admin-design-border);
      --server-card-radius: var(--admin-card-radius);

      --server-list-hover-surface: color-mix(
        in srgb,
        var(--server-list-surface) 97%,
        var(--primary-text-color)
      );

      --server-list-shadow: 0 1px 3px
        color-mix(in srgb, var(--primary-text-color) 12%, transparent);

      background-color: var(--admin-design-page);
      box-sizing: border-box;
      display: block;
      max-width: 100%;
      min-width: 0;
      padding: 0 var(--list-inline-padding) 16px;
    }

    /* Page heading */
  `,
  adminPageHeadingStyles,
  adminPageHeadingIconStyles,
  css`
    :host([modern-layout]) .pageHeading h1,
    :host([modern-layout]) .pageHeading p {
      grid-column: 2;
      margin: 0;
      min-width: 0;
    }
  `,
  adminPageHeadingTitleStyles,
  adminPageHeadingDescriptionStyles,
  // Shared table styles
  adminTableStyles,
  adminTableCellStyles,
  adminLinkChipStyles,
  css`
    /* Configuration name */

    :host([modern-layout]) .settingName {
      color: var(--primary-text-color);
      font-size: 14px;
      font-weight: var(--font-weight-medium);
      line-height: 22px;
      overflow-wrap: anywhere;
      white-space: normal;
    }

    :host([modern-layout]) .settingIcon {
      display: none;
    }

    /* Configuration value */

    :host([modern-layout]) .settingValue {
      box-sizing: border-box;
      color: var(--primary-text-color);
      display: inline-block;
      font-family: var(--monospace-font-family, monospace);
      font-size: 12px;
      line-height: 20px;
      margin: 0;
      max-width: 100%;
      min-width: 0;
      overflow-wrap: anywhere;
      padding: 0;
      text-align: start;
      white-space: normal;
      width: fit-content;
    }

    /* Configuration description */

    :host([modern-layout]) .descriptionText {
      color: var(--primary-text-color);
      font-size: 13px;
      line-height: 20px;
      margin: 0;
      overflow-wrap: anywhere;
      text-align: start;
      white-space: normal;
    }

    :host([modern-layout]) .fieldLabel {
      color: var(--deemphasized-text-color);
      display: none;
      font-size: 12px;
      line-height: 20px;
    }

    :host([modern-layout]) .placeholder {
      color: var(--deemphasized-text-color);
    }

    /* Documentation and metadata links */

    :host([modern-layout]) .metadataChips {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      max-width: 100%;
      min-width: 0;
    }

    :host([modern-layout]) .metadataChip {
      --md-assist-chip-container-height: 30px;
    }

    :host([modern-layout]) .metadataChip gr-icon {
      --gr-icon-size: 16px;

      color: var(--server-list-accent);
      flex-shrink: 0;
    }

    :host([modern-layout]) .metadataChip img {
      flex-shrink: 0;
      height: 16px;
      object-fit: contain;
      width: 16px;
    }

    /* Loading and empty states */

    :host([modern-layout]) .visuallyHidden {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
  `,
  adminTableEmptyStyles,
  css`
    :host([modern-layout]) .emptyState {
      align-items: center;
      display: flex;
      flex-direction: column;
      gap: var(--spacing-m);
      justify-content: center;
      min-width: 0;
    }

    :host([modern-layout]) .emptyState > gr-icon {
      --gr-icon-size: 28px;

      color: var(--deemphasized-text-color);
    }

    :host([modern-layout]) .emptyState p {
      margin: 0;
      overflow-wrap: anywhere;
    }

    /*
     * Mobile layout.
     *
     * Responsive styling is handled by CSS media queries.
     */

    @media screen and (width <= 53em) {
      :host([modern-layout]) .genericList,
      :host([modern-layout]) .genericList tbody {
        background-color: transparent;
        display: block;
        max-width: 100%;
        min-width: 0;
        width: 100%;
      }

      /* Mobile configuration cards */

      :host([modern-layout]) .genericList tr.table {
        background-color: var(--server-list-surface);
        border: 1px solid var(--admin-mobile-card-border);
        border-radius: var(--server-card-radius);
        box-shadow: var(--admin-mobile-card-shadow);
        box-sizing: border-box;
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        margin-block-end: var(--spacing-s);
        max-width: 100%;
        min-width: 0;
        padding: var(--list-card-padding);
        position: relative;
        row-gap: 6px;
        width: 100%;
      }

      :host([modern-layout]) .genericList tr.table:last-child {
        margin-block-end: 0;
      }

      :host([modern-layout]) .genericList tr.table td {
        border: none;
        display: block;
        max-width: 100%;
        min-width: 0;
        padding: 0;
        text-align: start;
        white-space: normal;
        width: auto;
      }

      /* Mobile setting name and value */
      :host([modern-layout]) .genericList tr.table td.metadataName {
        align-items: center;
        border-block-end: 1px solid var(--server-list-divider);
        display: flex;
        gap: 10px;
        padding-block-end: 10px;
      }

      :host([modern-layout]) .settingIcon {
        --gr-icon-size: 20px;
        background: color-mix(
          in srgb,
          var(--server-list-surface) 88%,
          var(--server-list-accent)
        );
        border-radius: 8px;
        color: var(--server-list-accent);
        box-sizing: content-box;
        display: inline-flex;
        flex: none;
        padding: 8px;
      }

      :host([modern-layout]) .settingName {
        font-size: 15px;
      }

      :host([modern-layout]) .genericList tr.table td.metadataValue {
        display: grid;
        gap: 4px;
        grid-template-columns: minmax(0, 1fr);
      }

      :host([modern-layout]) .metadataValue .fieldLabel {
        display: block;
      }

      :host([modern-layout]) .metadataValue .settingValue {
        justify-self: start;
      }

      :host([modern-layout]) .genericList tr.table td.metadataDescription {
        order: 3;
      }

      :host([modern-layout]) .descriptionText {
        color: var(--deemphasized-text-color);
      }

      /* Mobile documentation links */

      :host([modern-layout]) .genericList tr.table td.metadataWebLinks {
        order: 4;
      }

      :host([modern-layout]) .metadataChips {
        gap: var(--list-action-gap);
        padding-block: 4px;
      }

      :host([modern-layout]) .metadataChip {
        --md-assist-chip-container-height: 36px;
        --md-assist-chip-trailing-space: 8px;
      }

      /* Keep column headers and empty cells in the accessibility tree. */
      :host([modern-layout]) .genericList thead,
      :host([modern-layout]) .genericList tr.table td[data-empty] {
        position: absolute;
        width: 1px;
        height: 1px;
        padding: 0;
        border: 0;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }

      /* Mobile loading and empty states */

      :host([modern-layout]) .genericList .loadingMsg,
      :host([modern-layout]) .genericList .emptyRow,
      :host([modern-layout]) .genericList .loadingMsg td,
      :host([modern-layout]) .genericList .emptyRow td {
        display: block;
      }

      :host([modern-layout]) .genericList .emptyRow {
        background-color: var(--server-list-surface);
        border: 1px solid var(--server-list-divider);
        border-radius: var(--server-card-radius);
        box-shadow: var(--server-list-shadow);
      }
    }

    /* Narrow mobile layout */

    @media screen and (width <= 24em) {
      :host([modern-layout]) {
        --list-inline-padding: var(--admin-mobile-inset);
      }
    }

    /* Desktop layout */

    @media screen and (width > 53em) {
      :host([modern-layout]) {
        --list-inline-padding: 28px;

        padding: var(--admin-desktop-page-top) var(--list-inline-padding) 24px;
      }

      /* Desktop page heading */

      :host([modern-layout]) .pageHeading {
        column-gap: var(--spacing-m);
      }

      :host([modern-layout]) .pageHeading > gr-icon {
        --gr-icon-size: 28px;
      }

      :host([modern-layout]) .pageHeading h1 {
        font-size: var(--admin-page-title-font-size);
        line-height: var(--admin-page-title-line-height);
      }

      :host([modern-layout]) .pageHeading p {
        font-size: var(--admin-page-subtitle-font-size);
        line-height: var(--admin-page-subtitle-line-height);
      }

      /* Desktop configuration table */

      :host([modern-layout]) .genericList {
        background-color: var(--server-list-surface);
        display: table;
        table-layout: fixed;
      }

      :host([modern-layout]) .genericList th,
      :host([modern-layout]) .genericList td {
        padding: var(--list-row-padding);
      }

      :host([modern-layout]) .genericList th {
        background-color: var(
          --list-header-surface,
          var(--admin-design-header)
        );
        color: var(--primary-text-color);
        font-size: 13px;
        font-weight: var(--font-weight-medium);
        line-height: 20px;
        overflow-wrap: anywhere;
        padding: var(--list-header-padding);
      }

      :host([modern-layout]) .genericList td {
        border-block-end: 1px solid var(--server-list-divider);
        color: var(--primary-text-color);
        font-size: 14px;
        line-height: 20px;
        overflow-wrap: anywhere;
      }

      :host([modern-layout]) .genericList th.metadataName {
        width: 20%;
      }

      :host([modern-layout]) .genericList th.metadataValue {
        width: 17%;
      }

      :host([modern-layout]) .genericList th.metadataWebLinks {
        width: 16%;
      }

      :host([modern-layout]) .genericList tbody tr:last-child td {
        border-block-end: none;
      }

      :host([modern-layout]) .genericList tr.table:hover {
        background-color: var(--server-list-hover-surface);
      }
    }

    /* Compact desktop layout */

    @media screen and (53em < width <= 70em) {
      :host([modern-layout]) {
        --list-inline-padding: 16px;
      }

      :host([modern-layout]) .pageHeading h1 {
        font-size: var(--admin-page-title-font-size);
      }

      :host([modern-layout]) .genericList th,
      :host([modern-layout]) .genericList td {
        padding-inline: 10px;
      }
    }
  `,
];

export const serverInfoLegacyStyles = css`
  :host(:not([modern-layout])) .genericList tr td:last-of-type {
    text-align: left;
  }
  :host(:not([modern-layout])) .genericList tr th:last-of-type {
    text-align: left;
  }
  :host(:not([modern-layout])) .placeholder {
    color: var(--deemphasized-text-color);
  }
`;
