/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css} from 'lit';
import {
  adminLinkChipStyles,
  adminPageHeadingDescriptionStyles,
  adminPageHeadingIconStyles,
  adminPageHeadingStyles,
  adminPageHeadingTitleStyles,
  adminPaletteStyles,
} from '../../../styles/gr-admin-shared-styles';
import {
  adminListTableStyles,
  adminTableCellStyles,
  adminTableEmptyStyles,
  adminTableStyles,
} from '../../../styles/gr-admin-list-styles';

export const serverInfoStyles = [
  adminPaletteStyles,
  css`
    :host {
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
    .pageHeading h1,
    .pageHeading p {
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

    .settingName {
      color: var(--primary-text-color);
      font-size: 14px;
      font-weight: var(--font-weight-medium);
      line-height: 22px;
      overflow-wrap: anywhere;
      white-space: normal;
    }

    .settingIcon {
      display: none;
    }

    /* Configuration value */

    .settingValue {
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

    .descriptionText {
      color: var(--primary-text-color);
      font-size: 13px;
      line-height: 20px;
      margin: 0;
      overflow-wrap: anywhere;
      text-align: start;
      white-space: normal;
    }

    .fieldLabel {
      color: var(--deemphasized-text-color);
      display: none;
      font-size: 12px;
      line-height: 20px;
    }

    .placeholder {
      color: var(--deemphasized-text-color);
    }

    /* Documentation and metadata links */

    .metadataChips {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      max-width: 100%;
      min-width: 0;
    }

    .metadataChip {
      --md-assist-chip-container-height: 30px;
    }

    .metadataChip gr-icon {
      --gr-icon-size: 16px;

      color: var(--server-list-accent);
      flex-shrink: 0;
    }

    .metadataChip img {
      flex-shrink: 0;
      height: 16px;
      object-fit: contain;
      width: 16px;
    }

    /* Loading and empty states */

    .visuallyHidden {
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
    .emptyState {
      align-items: center;
      display: flex;
      flex-direction: column;
      gap: var(--spacing-m);
      justify-content: center;
      min-width: 0;
    }

    .emptyState > gr-icon {
      --gr-icon-size: 28px;

      color: var(--deemphasized-text-color);
    }

    .emptyState p {
      margin: 0;
      overflow-wrap: anywhere;
    }

    /*
     * Mobile layout.
     *
     * Responsive styling is handled by CSS media queries.
     */

    @media screen and (width <= 53em) {
      .genericList,
      .genericList tbody {
        background-color: transparent;
        display: block;
        max-width: 100%;
        min-width: 0;
        width: 100%;
      }

      /* Mobile configuration cards */

      .genericList tr.table {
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

      .genericList tr.table:last-child {
        margin-block-end: 0;
      }

      .genericList tr.table td {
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
      .genericList tr.table td.metadataName {
        align-items: center;
        border-block-end: 1px solid var(--server-list-divider);
        display: flex;
        gap: 10px;
        padding-block-end: 10px;
      }

      .settingIcon {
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

      .settingName {
        font-size: 15px;
      }

      .genericList tr.table td.metadataValue {
        display: grid;
        gap: 4px;
        grid-template-columns: minmax(0, 1fr);
      }

      .metadataValue .fieldLabel {
        display: block;
      }

      .metadataValue .settingValue {
        justify-self: start;
      }

      .genericList tr.table td.metadataDescription {
        order: 3;
      }

      .descriptionText {
        color: var(--deemphasized-text-color);
      }

      /* Mobile documentation links */

      .genericList tr.table td.metadataWebLinks {
        order: 4;
      }

      .metadataChips {
        gap: var(--list-action-gap);
        padding-block: 4px;
      }

      .metadataChip {
        --md-assist-chip-container-height: 36px;
        --md-assist-chip-trailing-space: 8px;
      }

      /* Keep column headers and empty cells in the accessibility tree. */
      .genericList thead,
      .genericList tr.table td[data-empty] {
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

      .genericList .loadingMsg,
      .genericList .emptyRow,
      .genericList .loadingMsg td,
      .genericList .emptyRow td {
        display: block;
      }

      .genericList .emptyRow {
        background-color: var(--server-list-surface);
        border: 1px solid var(--server-list-divider);
        border-radius: var(--server-card-radius);
        box-shadow: var(--server-list-shadow);
      }
    }

    /* Narrow mobile layout */

    @media screen and (width <= 24em) {
      :host {
        --list-inline-padding: var(--admin-mobile-inset);
      }
    }

    /* Desktop layout */

    @media screen and (width > 53em) {
      :host {
        --list-inline-padding: var(--admin-desktop-list-inset);

        padding: var(--admin-desktop-page-top) var(--list-inline-padding) 24px;
      }

      /* Desktop page heading */

      .pageHeading {
        column-gap: var(--spacing-m);
      }

      .pageHeading > gr-icon {
        --gr-icon-size: 28px;
      }

      .pageHeading h1 {
        font-size: var(--admin-page-title-font-size);
        line-height: var(--admin-page-title-line-height);
      }

      .pageHeading p {
        font-size: var(--admin-page-subtitle-font-size);
        line-height: var(--admin-page-subtitle-line-height);
      }

      /* Desktop configuration table */

      .genericList {
        background-color: var(--server-list-surface);
        display: table;
        table-layout: fixed;
      }

      .genericList th.metadataName {
        width: 20%;
      }

      .genericList th.metadataValue {
        width: 17%;
      }

      .genericList th.metadataWebLinks {
        width: 16%;
      }

      .genericList tr.table:hover {
        background-color: var(--server-list-hover-surface);
      }
    }

    /* Compact desktop layout */

    @media screen and (53em < width <= 70em) {
      :host {
        --list-inline-padding: var(--admin-desktop-list-inset);
      }

      .pageHeading h1 {
        font-size: var(--admin-page-title-font-size);
      }
    }
  `,
  adminListTableStyles,
];
