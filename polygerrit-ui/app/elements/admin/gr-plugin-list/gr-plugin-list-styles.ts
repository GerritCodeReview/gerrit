/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css} from 'lit';
import {adminPaletteStyles} from '../../../styles/gr-admin-palette-styles';
import {
  adminDesktopTableHeaderStyles,
  adminMobileTableStyles,
  adminPageHeadingDescriptionStyles,
  adminPageHeadingIconStyles,
  adminPageHeadingStyles,
  adminPageHeadingTitleStyles,
  adminTableCellStyles,
  adminTableEmptyStyles,
  adminTableStyles,
} from '../../../styles/gr-admin-shared-styles';

export const pluginListStyles = [
  adminPaletteStyles,
  css`
    :host([modern-layout]) {
      --plugin-list-inline-padding: var(--admin-mobile-inset);

      /*
           * Shared with gr-list-view to keep the mobile
           * heading and administration tabs aligned.
           */
      --list-inline-padding: var(--plugin-list-inline-padding);

      /*
           * Plugins do not have a global Create button.
           */
      --list-create-container-display: none;

      --plugin-list-surface: var(--background-color-primary);
      --plugin-list-accent: var(--link-color);
      --plugin-list-divider: var(--admin-design-border);
      --plugin-card-radius: var(--admin-card-radius);

      --plugin-enabled-color: var(--positive-green-text-color);
      --plugin-disabled-color: var(--deemphasized-text-color);

      --plugin-list-hover-surface: color-mix(
        in srgb,
        var(--plugin-list-surface) 97%,
        var(--primary-text-color)
      );

      --plugin-list-pressed-surface: color-mix(
        in srgb,
        var(--plugin-list-surface) 92%,
        var(--plugin-list-accent)
      );

      box-sizing: border-box;
      display: block;
      max-width: 100%;
      min-width: 0;
      padding: 0 var(--plugin-list-inline-padding) 16px;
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
  css`
    /* Shared listing styles */
  `,
  adminTableStyles,
  adminTableCellStyles,
  css`
    /* Plugin name */

    :host([modern-layout]) .pluginName {
      color: var(--primary-text-color);
      font-size: 14px;
      font-weight: var(--font-weight-medium);
      line-height: 22px;
      min-width: 0;
      overflow-wrap: anywhere;
      white-space: normal;
      word-break: normal;
    }

    :host([modern-layout]) a.pluginName {
      text-decoration: none;
    }

    :host([modern-layout]) a.pluginName:hover {
      text-decoration: underline;
    }

    :host([modern-layout]) a.pluginName:focus-visible {
      border-radius: 4px;
      outline: 2px solid var(--plugin-list-accent);
      outline-offset: 2px;
    }

    :host([modern-layout]) .pluginChevron {
      display: none;
    }

    /* Version information */

    :host([modern-layout]) .versionValue {
      color: var(--primary-text-color);
      font-size: 13px;
      line-height: 20px;
      min-width: 0;
      overflow-wrap: anywhere;
      white-space: normal;
      word-break: normal;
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

    /* Plugin status */

    :host([modern-layout]) .pluginStatus {
      --plugin-status-color: var(--plugin-disabled-color);

      align-items: center;
      background-color: color-mix(
        in srgb,
        var(--plugin-status-color) 14%,
        var(--plugin-list-surface)
      );
      border-radius: 999px;
      color: var(--primary-text-color);
      display: inline-flex;
      font-size: 12px;
      font-weight: var(--font-weight-medium);
      gap: 5px;
      line-height: 20px;
      padding: 2px 7px;
      white-space: nowrap;
    }

    :host([modern-layout]) .pluginStatus::before {
      background-color: var(--plugin-status-color);
      border-radius: 50%;
      content: '';
      flex: 0 0 auto;
      height: 8px;
      width: 8px;
    }

    :host([modern-layout]) .pluginStatus.enabled {
      --plugin-status-color: var(--plugin-enabled-color);
    }

    :host([modern-layout]) .pluginStatus.disabled {
      --plugin-status-color: var(--plugin-disabled-color);
    }

    /* Loading and empty states */
  `,
  adminTableEmptyStyles,
  css`
    /*
         * Mobile layout.
         *
         * Use the responsive controller's attributes instead
         * of width-based media queries inside the shadow root.
         */
  `,
  adminMobileTableStyles,
  css`
    :host([modern-layout]:not([desktop-layout])) .genericList thead {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      clip-path: inset(50%);
      white-space: nowrap;
      border: 0;
    }

    /* Mobile plugin cards */

    :host([modern-layout]:not([desktop-layout])) .genericList tr.table {
      background-color: var(--plugin-list-surface);
      border: 1px solid var(--plugin-list-divider);
      border-radius: var(--plugin-card-radius);
      box-shadow: none;
      box-sizing: border-box;
      column-gap: 8px;
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      isolation: isolate;
      margin-block-end: var(--list-card-gap);
      max-width: 100%;
      min-width: 0;
      padding: var(--list-card-padding);
      position: relative;
      row-gap: 2px;
      width: 100%;
    }

    :host([modern-layout]:not([desktop-layout]))
      .genericList
      tr.table:last-child {
      margin-block-end: 0;
    }

    /*
         * Reserve space for a navigation chevron only
         * when the plugin has an index URL.
         */
    :host([modern-layout]:not([desktop-layout])) .genericList tr.table.linked {
      cursor: pointer;
      padding-inline-end: 32px;
      transition: background-color 120ms ease, border-color 120ms ease;
    }

    :host([modern-layout]:not([desktop-layout])) .genericList tr.table td {
      border: none;
      display: block;
      max-width: 100%;
      min-width: 0;
      padding: 0;
      text-align: start;
      white-space: normal;
      width: auto;
    }

    /* Mobile plugin name */

    :host([modern-layout]:not([desktop-layout])) .genericList tr.table td.name {
      grid-column: 1;
      grid-row: 1;
      position: static;
    }

    :host([modern-layout]:not([desktop-layout])) .pluginName {
      display: block;
      font-size: 15px;
      line-height: 20px;
      min-width: 0;
      overflow-wrap: anywhere;
      position: static;
    }

    /*
         * Stretch the native plugin link across the card.
         *
         * Plugins without an index URL use a span instead,
         * so they never receive a clickable overlay.
         */
    :host([modern-layout]:not([desktop-layout])) a.pluginName::after {
      border-radius: var(--plugin-card-radius);
      content: '';
      cursor: pointer;
      inset: 0;
      position: absolute;
      z-index: 1;
      -webkit-tap-highlight-color: transparent;
    }

    :host([modern-layout]:not([desktop-layout])) a.pluginName:hover {
      text-decoration: none;
    }

    :host([modern-layout]:not([desktop-layout])) a.pluginName:focus-visible {
      outline: none;
    }

    :host([modern-layout]:not([desktop-layout]))
      a.pluginName:focus-visible::after {
      outline: 2px solid var(--plugin-list-accent);
      outline-offset: -2px;
    }

    /* Mobile card pressed state */

    :host([modern-layout]:not([desktop-layout]))
      .genericList
      tr.table:has(a.pluginName:active) {
      background-color: var(--plugin-list-pressed-surface);
      border-color: var(--plugin-list-accent);
    }

    /* Mobile status */

    :host([modern-layout]:not([desktop-layout]))
      .genericList
      tr.table
      td.status {
      align-self: start;
      grid-column: 2;
      grid-row: 1;
      justify-self: end;
      padding-block-start: 1px;
    }

    :host([modern-layout]:not([desktop-layout])) .pluginStatus {
      font-size: 11px;
      gap: 5px;
      line-height: 18px;
    }

    :host([modern-layout]:not([desktop-layout])) .pluginStatus::before {
      height: 7px;
      width: 7px;
    }

    /* Mobile version information */

    :host([modern-layout]:not([desktop-layout]))
      .genericList
      tr.table
      td.version,
    :host([modern-layout]:not([desktop-layout]))
      .genericList
      tr.table
      td.apiVersion {
      align-items: start;
      column-gap: 12px;
      display: grid;
      grid-column: 1 / -1;
      grid-template-columns: 84px minmax(0, 1fr);
    }

    :host([modern-layout]:not([desktop-layout]))
      .genericList
      tr.table
      td.version {
      border-block-start: 1px solid var(--plugin-list-divider);
      grid-row: 2;
      margin-block-start: 2px;
      padding-block-start: 4px;
    }

    :host([modern-layout]:not([desktop-layout]))
      .genericList
      tr.table
      td.apiVersion {
      grid-row: 3;
    }

    :host([modern-layout]:not([desktop-layout])) .fieldLabel {
      display: block;
    }

    :host([modern-layout]:not([desktop-layout])) .versionValue {
      font-size: 12px;
      line-height: 18px;
    }

    /* Mobile navigation chevron */

    :host([modern-layout]:not([desktop-layout])) .pluginChevron {
      --gr-icon-size: 20px;

      color: var(--primary-text-color);
      display: block;
      inset-block-start: 50%;
      inset-inline-end: 8px;
      margin: 0;
      pointer-events: none;
      position: absolute;
      transform: translateY(-50%);
      z-index: 2;
    }

    :host([modern-layout]:not([desktop-layout]))
      .genericList
      tr.table:has(a.pluginName:active)
      .pluginChevron {
      color: var(--plugin-list-accent);
    }

    /* Mobile loading and empty states */

    :host([modern-layout]:not([desktop-layout])) .genericList .loadingMsg,
    :host([modern-layout]:not([desktop-layout])) .genericList .emptyRow,
    :host([modern-layout]:not([desktop-layout])) .genericList .loadingMsg td,
    :host([modern-layout]:not([desktop-layout])) .genericList .emptyRow td {
      display: block;
    }

    /* Narrow mobile layout */

    :host([modern-layout][narrow-layout]) {
      --plugin-list-inline-padding: var(--admin-mobile-inset);
    }

    :host([modern-layout][narrow-layout]) .genericList tr.table td.version,
    :host([modern-layout][narrow-layout]) .genericList tr.table td.apiVersion {
      column-gap: 8px;
      grid-template-columns: 76px minmax(0, 1fr);
    }

    /*
         * Exceptionally narrow screens.
         *
         * Give long plugin names the full card width and
         * move the status below the name.
         */
    :host([modern-layout][very-narrow-layout]) .genericList tr.table td.name {
      grid-column: 1 / -1;
      grid-row: 1;
    }

    :host([modern-layout][very-narrow-layout]) .genericList tr.table td.status {
      grid-column: 1 / -1;
      grid-row: 2;
      justify-self: start;
    }

    :host([modern-layout][very-narrow-layout])
      .genericList
      tr.table
      td.version {
      grid-row: 3;
    }

    :host([modern-layout][very-narrow-layout])
      .genericList
      tr.table
      td.apiVersion {
      grid-row: 4;
    }

    /* Desktop layout */

    :host([modern-layout][desktop-layout]) {
      --plugin-list-inline-padding: 28px;

      padding: var(--admin-desktop-page-top) var(--plugin-list-inline-padding)
        24px;
    }

    /* Desktop heading */

    :host([modern-layout][desktop-layout]) .pageHeading {
      column-gap: var(--spacing-m);
    }

    :host([modern-layout][desktop-layout]) .pageHeading > gr-icon {
      --gr-icon-size: 28px;
    }

    :host([modern-layout][desktop-layout]) .pageHeading h1 {
      font-size: 26px;
      line-height: 34px;
    }

    :host([modern-layout][desktop-layout]) .pageHeading p {
      font-size: 14px;
      line-height: 20px;
    }

    /* Desktop plugin table */

    :host([modern-layout][desktop-layout]) .genericList {
      background-color: var(--plugin-list-surface);
      display: table;
      table-layout: fixed;
    }

    :host([modern-layout][desktop-layout]) .genericList th,
    :host([modern-layout][desktop-layout]) .genericList td {
      padding: var(--list-row-padding);
      text-align: start;
      vertical-align: middle;
    }
  `,
  adminDesktopTableHeaderStyles,
  css`
    :host([modern-layout][desktop-layout]) .genericList td {
      border-block-end: 1px solid var(--plugin-list-divider);
      color: var(--primary-text-color);
      font-size: 14px;
      line-height: 20px;
      overflow-wrap: anywhere;
    }

    :host([modern-layout][desktop-layout]) .genericList th.name {
      width: 36%;
    }

    :host([modern-layout][desktop-layout]) .genericList th.status {
      width: 120px;
    }

    :host([modern-layout][desktop-layout]) .genericList tr.table:hover {
      background-color: var(--plugin-list-hover-surface);
    }

    /* Compact desktop layout */

    :host([modern-layout][compact-desktop-layout]) {
      --plugin-list-inline-padding: 16px;
    }

    :host([modern-layout][compact-desktop-layout]) .pageHeading h1 {
      font-size: 24px;
    }

    :host([modern-layout][compact-desktop-layout]) .genericList th,
    :host([modern-layout][compact-desktop-layout]) .genericList td {
      padding-inline: 10px;
    }

    :host([modern-layout][compact-desktop-layout]) .genericList th.status {
      width: 100px;
    }

    /*
         * Only apply mobile hover feedback on devices
         * with a mouse or trackpad.
         */
    @media (hover: hover) and (pointer: fine) {
      :host([modern-layout]:not([desktop-layout]))
        .genericList
        tr.table:has(a.pluginName:hover) {
        background-color: var(--plugin-list-hover-surface);
      }

      :host([modern-layout]:not([desktop-layout]))
        .genericList
        tr.table:has(a.pluginName:active) {
        background-color: var(--plugin-list-pressed-surface);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      :host([modern-layout]:not([desktop-layout]))
        .genericList
        tr.table.linked {
        transition: none;
      }
    }
  `,
  css`
    :host([modern-layout]) .pluginIcon {
      --gr-icon-size: 20px;
      color: var(--deemphasized-text-color);
      vertical-align: middle;
      margin-inline-end: 8px;
      flex: none;
    }
    :host([modern-layout]) .genericList td.name .pluginName {
      vertical-align: middle;
    }
    :host([modern-layout]:not([desktop-layout])) .pluginIcon {
      color: var(--plugin-list-accent);
    }
    :host([modern-layout][desktop-layout]) .genericList {
      border: 1px solid var(--plugin-list-divider);
      border-collapse: separate;
      border-radius: 10px;
      overflow: hidden;
    }
    :host([modern-layout][desktop-layout])
      .genericList
      tbody:last-child
      tr:last-child
      td {
      border-block-end: 0;
    }
    :host([modern-layout]:not([desktop-layout])) .genericList tr.table {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    }
    :host([modern-layout]:not([desktop-layout])) .genericList tr.table td.name {
      display: flex;
      align-items: center;
    }
    :host([modern-layout]:not([desktop-layout]))
      .genericList
      tr.table
      td.status {
      justify-self: end;
    }
    :host([modern-layout]:not([desktop-layout]))
      .genericList
      tr.table
      td.version {
      grid-column: 1;
      grid-row: 2;
    }
    :host([modern-layout]:not([desktop-layout]))
      .genericList
      tr.table
      td.apiVersion {
      grid-column: 2;
      grid-row: 2;
    }
    :host([modern-layout]:not([desktop-layout]))
      .genericList
      tr.table
      td.version {
      grid-template-columns: minmax(0, 1fr);
      border: 0;
      padding: 0;
      margin: 0;
    }
    :host([modern-layout]:not([desktop-layout]))
      .genericList
      tr.table
      td.apiVersion {
      grid-template-columns: minmax(0, 1fr);
      border: 0;
      padding: 0;
      margin: 0;
    }
    :host([modern-layout][very-narrow-layout])
      .genericList
      tr.table
      td.version {
      grid-row: 3;
    }
    :host([modern-layout][very-narrow-layout])
      .genericList
      tr.table
      td.apiVersion {
      grid-row: 3;
    }
    :host([modern-layout][very-narrow-layout]) .genericList tr.table td.status {
      justify-self: start;
    }
  `,
];

export const pluginListLegacyStyles = css`
  :host(:not([modern-layout])) .placeholder {
    color: var(--deemphasized-text-color);
  }
`;
