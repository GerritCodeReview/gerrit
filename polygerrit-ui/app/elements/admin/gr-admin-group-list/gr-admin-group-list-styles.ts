/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css} from 'lit';
import {adminDialogStyles} from '../../../styles/gr-admin-dialog-styles';
import {adminPaletteStyles} from '../../../styles/gr-admin-palette-styles';
import {
  adminDesktopTableHeaderStyles,
  adminPageHeadingDescriptionStyles,
  adminPageHeadingIconStyles,
  adminPageHeadingStyles,
  adminPageHeadingTitleStyles,
  adminTableCellStyles,
} from '../../../styles/gr-admin-shared-styles';

export const adminGroupListStyles = [
  adminPaletteStyles,
  adminDialogStyles,
  css`
    :host([modern-layout]) {
      --group-list-inline-padding: var(--admin-mobile-inset);

      /*
           * Keep the shared gr-list-view heading and
           * administration tabs aligned with the list.
           */
      --repo-list-inline-padding: var(--group-list-inline-padding);

      --group-list-surface: var(--background-color-primary);
      --group-list-accent: var(--link-color);
      --group-list-divider: var(--admin-design-border);
      --group-card-radius: var(--admin-card-radius);

      --group-visible-color: #318653;
      --group-restricted-color: var(--deemphasized-text-color);

      --group-list-hover-surface: color-mix(
        in srgb,
        var(--group-list-surface) 97%,
        var(--primary-text-color)
      );

      --group-list-pressed-surface: color-mix(
        in srgb,
        var(--group-list-surface) 92%,
        var(--group-list-accent)
      );

      --group-list-shadow: 0 1px 3px
        color-mix(in srgb, var(--primary-text-color) 12%, transparent);

      box-sizing: border-box;
      display: block;
      max-width: 100%;
      min-width: 0;
      padding: 0 var(--group-list-inline-padding) 16px;
    }

    /* Page heading */

    .adminCreateDialogHeader {
      align-items: flex-start;
      display: flex;
      gap: 10px;
      min-width: 0;
    }

    .adminCreateDialogHeader > gr-icon {
      --gr-icon-size: 24px;
      color: var(--link-color);
      flex: none;
    }

    .adminCreateDialogHeading {
      min-width: 0;
    }

    .adminCreateDialogHeading h2 {
      color: var(--primary-text-color);
      font-size: 20px;
      font-weight: var(--font-weight-bold, 700);
      line-height: 28px;
      margin: 0;
    }

    .adminCreateDialogHeading p {
      color: var(--deemphasized-text-color);
      font-size: 13px;
      line-height: 20px;
      margin: 0;
    }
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
    /* Group listing */

    :host([modern-layout]) .genericList {
      background-color: transparent;
      border-collapse: collapse;
      border-spacing: 0;
      box-sizing: border-box;
      display: block;
      max-width: 100%;
      min-width: 0;
      width: 100%;
    }

    :host([modern-layout]) .genericList tbody {
      display: block;
      max-width: 100%;
      min-width: 0;
      width: 100%;
    }

    :host([modern-layout]) .genericList thead {
      display: none;
    }
  `,
  adminTableCellStyles,
  css`
    /* Mobile group cards */

    :host([modern-layout]) .genericList tr.table {
      align-items: center;
      background-color: var(--group-list-surface);
      border: 1px solid var(--group-list-divider);
      border-radius: var(--group-card-radius);
      box-shadow: var(--group-list-shadow);
      box-sizing: border-box;
      column-gap: 8px;
      cursor: pointer;
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      isolation: isolate;
      margin-block-end: var(--spacing-s);
      max-width: 100%;
      min-height: 54px;
      min-width: 0;
      padding: 12px;
      position: relative;
      row-gap: 6px;
      transition: background-color 120ms ease, border-color 120ms ease;
      width: 100%;
    }

    :host([modern-layout]) .genericList tr.table:last-child {
      margin-block-end: 0;
    }

    :host([modern-layout]) .genericList tr.table td {
      border: none;
      box-sizing: border-box;
      display: block;
      max-width: 100%;
      min-width: 0;
      padding: 0;
      white-space: normal;
      width: auto;
    }

    /* Group name */

    :host([modern-layout]) .genericList tr.table td.name {
      grid-column: 1;
      grid-row: 1;
      position: static;
    }

    :host([modern-layout]) .groupNameContent {
      align-items: flex-start;
      display: flex;
      gap: 10px;
      min-width: 0;
      position: static;
    }

    :host([modern-layout]) .groupIcon {
      --gr-icon-size: 20px;

      align-items: center;
      background-color: color-mix(
        in srgb,
        var(--group-list-accent) 12%,
        var(--group-list-surface)
      );
      border-radius: 8px;
      color: var(--group-list-accent);
      display: inline-flex;
      flex-shrink: 0;
      height: 32px;
      justify-content: center;
      width: 32px;
    }

    :host([modern-layout]) .groupNameLink {
      color: var(--primary-text-color);
      align-items: center;
      display: flex;
      flex: 1 1 auto;
      gap: 8px;
      font-size: 15px;
      font-weight: var(--font-weight-medium);
      line-height: 22px;
      max-width: 100%;
      min-width: 0;
      overflow-wrap: anywhere;
      position: static;
      text-decoration: none;
      white-space: normal;
      word-break: normal;
    }

    /* Clickable mobile cards */

    :host([modern-layout]:not([desktop-layout])) .groupNameLink::after {
      border-radius: var(--group-card-radius);
      content: '';
      cursor: pointer;
      inset: 0;
      position: absolute;
      z-index: 1;
      -webkit-tap-highlight-color: transparent;
    }

    :host([modern-layout]:not([desktop-layout])) .groupNameLink:hover {
      text-decoration: none;
    }

    :host([modern-layout]:not([desktop-layout])) .groupNameLink:focus-visible {
      outline: none;
    }

    :host([modern-layout]:not([desktop-layout]))
      .groupNameLink:focus-visible::after {
      outline: 2px solid var(--group-list-accent);
      outline-offset: -2px;
    }

    :host([modern-layout]:not([desktop-layout]))
      .genericList
      tr.table:has(.groupNameLink:active) {
      background-color: var(--group-list-pressed-surface);
      border-color: var(--group-list-accent);
    }

    /* Inline navigation chevron */

    :host([modern-layout]) .groupChevron {
      --gr-icon-size: 16px;

      color: var(--deemphasized-text-color);
      display: block;
      flex: none;
      pointer-events: none;
    }

    :host([modern-layout]:not([desktop-layout]))
      .genericList
      tr.table:has(.groupNameLink:active)
      .groupChevron {
      color: var(--group-list-accent);
    }

    /* Group description */

    :host([modern-layout]) .genericList tr.table td.description {
      color: var(--deemphasized-text-color);
      font-size: 12px;
      grid-column: 1 / -1;
      grid-row: 2;
      line-height: 18px;
      overflow-wrap: anywhere;
    }

    /* Group visibility */

    :host([modern-layout]) .genericList tr.table td.visibleToAll {
      align-self: center;
      grid-column: 2;
      grid-row: 1;
      justify-self: end;
      padding-block-start: 1px;
    }

    :host([modern-layout]) .groupVisibility {
      --group-visibility-color: var(--group-restricted-color);

      align-items: center;
      background-color: color-mix(
        in srgb,
        var(--group-visibility-color) 14%,
        var(--group-list-surface)
      );
      border-radius: 999px;
      color: color-mix(
        in srgb,
        var(--group-visibility-color) 70%,
        var(--primary-text-color)
      );
      display: inline-flex;
      font-size: 11px;
      font-weight: var(--font-weight-medium);
      gap: 6px;
      line-height: 20px;
      padding: 2px 7px;
      white-space: nowrap;
    }

    :host([modern-layout]) .groupVisibility::before {
      background-color: var(--group-visibility-color);
      border-radius: 50%;
      content: '';
      flex: 0 0 auto;
      height: 7px;
      width: 7px;
    }

    :host([modern-layout]) .groupVisibility.visible {
      --group-visibility-color: var(--group-visible-color);
    }

    :host([modern-layout]) .groupVisibility.restricted {
      --group-visibility-color: var(--group-restricted-color);
    }

    :host([modern-layout]) .emptyValue {
      color: var(--deemphasized-text-color);
    }

    /* Loading and empty states */

    :host([modern-layout]) .genericList .loadingMsg,
    :host([modern-layout]) .genericList .emptyRow {
      display: block;
    }

    :host([modern-layout]) .genericList .loadingMsg td,
    :host([modern-layout]) .genericList .emptyRow td {
      color: var(--deemphasized-text-color);
      display: block;
      font-size: 14px;
      padding: 32px 16px;
      text-align: center;
    }

    :host([modern-layout]) .genericList tbody.loading,
    :host([modern-layout]) .genericList .loadingMsg:not(.loading) {
      display: none;
    }

    :host([modern-layout]:not([desktop-layout])) .genericList tr.table {
      box-shadow: none;
      margin-block-end: var(--list-card-gap);
      min-height: 64px;
      padding: var(--list-card-padding);
      row-gap: 6px;
    }

    :host([modern-layout]:not([desktop-layout]))
      .genericList
      tr.table:last-child {
      margin-block-end: 0;
    }

    :host([modern-layout]:not([desktop-layout])) .groupNameContent {
      gap: 8px;
    }

    :host([modern-layout]:not([desktop-layout])) .groupNameLink {
      line-height: 20px;
    }

    :host([modern-layout]:not([desktop-layout]))
      .genericList
      tr.table
      td.description {
      line-height: 16px;
    }

    :host([modern-layout]:not([desktop-layout])) .groupVisibility {
      gap: 5px;
      line-height: 18px;
    }

    /* Narrow mobile layout */

    :host([modern-layout][narrow-layout]) {
      --group-list-inline-padding: var(--admin-mobile-inset);
    }

    :host([modern-layout][narrow-layout]) .genericList tr.table {
      column-gap: 6px;
      padding: var(--list-card-padding);
    }

    /*
         * Exceptionally narrow screens.
         *
         * Place visibility underneath the group name
         * rather than squeezing the name into a small
         * column.
         */
    :host([modern-layout][very-narrow-layout]) .genericList tr.table td.name {
      grid-column: 1 / 3;
      grid-row: 1;
    }

    :host([modern-layout][very-narrow-layout])
      .genericList
      tr.table
      td.visibleToAll {
      grid-column: 1 / 3;
      grid-row: 2;
      justify-self: start;
    }

    :host([modern-layout][very-narrow-layout])
      .genericList
      tr.table
      td.description {
      grid-row: 3;
    }

    /*
         * Desktop layout.
         *
         * Applied using ViewportLayoutController rather
         * than a shadow-root media query.
         */

    :host([modern-layout][desktop-layout]) {
      --group-list-inline-padding: 28px;

      padding: var(--admin-desktop-page-top) var(--group-list-inline-padding)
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

    /* Desktop group table */

    :host([modern-layout][desktop-layout]) .genericList {
      background-color: var(--group-list-surface);
      border: 1px solid var(--group-list-divider);
      border-collapse: separate;
      border-radius: 10px;
      display: table;
      overflow: hidden;
      table-layout: fixed;
    }

    :host([modern-layout][desktop-layout]) .genericList thead {
      display: table-header-group;
    }

    :host([modern-layout][desktop-layout]) .genericList tbody {
      display: table-row-group;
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
      border-block-end: 1px solid var(--group-list-divider);
      color: var(--primary-text-color);
      font-size: 14px;
      line-height: 20px;
      overflow-wrap: anywhere;
    }

    :host([modern-layout][desktop-layout]) .genericList th.name {
      width: 25%;
    }

    :host([modern-layout][desktop-layout]) .genericList th.visibleToAll {
      width: 150px;
    }

    /* Reset mobile card layout */

    :host([modern-layout][desktop-layout]) .genericList tr.table {
      background-color: transparent;
      border: none;
      border-radius: 0;
      box-shadow: none;
      cursor: default;
      display: table-row;
      isolation: auto;
      margin: 0;
      min-height: 0;
      padding: 0;
      position: static;
      transition: none;
    }

    :host([modern-layout][desktop-layout]) .genericList tr.table:hover {
      background-color: var(--group-list-hover-surface);
    }

    :host([modern-layout][desktop-layout]) .genericList tr.table td {
      border-block-end: 1px solid var(--group-list-divider);
      display: table-cell;
      padding: var(--list-row-padding);
      vertical-align: middle;
    }

    :host([modern-layout][desktop-layout])
      .genericList
      tbody:last-child
      tr:last-child
      td {
      border-block-end: 0;
    }

    :host([modern-layout]) .groupNameText {
      min-width: 0;
      overflow-wrap: anywhere;
    }

    /* Desktop group name */

    :host([modern-layout][desktop-layout]) .groupNameContent {
      gap: var(--spacing-m);
    }

    :host([modern-layout][desktop-layout]) .groupIcon {
      --gr-icon-size: 22px;

      background: transparent;
      border-radius: 0;
      color: var(--primary-text-color);
      height: auto;
      width: auto;
    }

    :host([modern-layout][desktop-layout]) .groupNameLink {
      display: inline-flex;
      flex: 0 1 auto;
      font-size: 14px;
      line-height: 22px;
    }

    :host([modern-layout][desktop-layout]) .groupNameLink:hover {
      text-decoration: underline;
    }

    :host([modern-layout][desktop-layout]) .groupNameLink:focus-visible {
      border-radius: 4px;
      outline: 2px solid var(--group-list-accent);
      outline-offset: 2px;
    }

    :host([modern-layout][desktop-layout]) .groupChevron {
      display: none;
    }

    /* Desktop description */

    :host([modern-layout][desktop-layout])
      .genericList
      tr.table
      td.description {
      color: var(--primary-text-color);
      font-size: 13px;
      line-height: 20px;
      padding-inline-start: 16px;
    }

    :host([modern-layout][desktop-layout])
      .genericList
      tr.table
      td.description[data-empty] {
      display: table-cell;
    }

    /* Desktop visibility */

    :host([modern-layout][desktop-layout]) .groupVisibility {
      font-size: 12px;
      gap: 5px;
    }

    :host([modern-layout][desktop-layout]) .groupVisibility::before {
      height: 8px;
      width: 8px;
    }

    /* Desktop loading and empty states */

    :host([modern-layout][desktop-layout]) .genericList .loadingMsg,
    :host([modern-layout][desktop-layout]) .genericList .emptyRow {
      display: table-row;
    }

    :host([modern-layout][desktop-layout]) .genericList .loadingMsg td,
    :host([modern-layout][desktop-layout]) .genericList .emptyRow td {
      display: table-cell;
      padding: 32px 16px;
      text-align: center;
    }

    :host([modern-layout][desktop-layout]) .genericList tbody.loading,
    :host([modern-layout][desktop-layout])
      .genericList
      .loadingMsg:not(.loading) {
      display: none;
    }

    /* Compact desktop layout */

    :host([modern-layout][compact-desktop-layout]) {
      --group-list-inline-padding: 16px;
    }

    :host([modern-layout][compact-desktop-layout]) .pageHeading h1 {
      font-size: 24px;
    }

    :host([modern-layout][compact-desktop-layout]) .genericList th,
    :host([modern-layout][compact-desktop-layout]) .genericList tr.table td {
      padding-inline: 10px;
    }

    :host([modern-layout][compact-desktop-layout])
      .genericList
      th.visibleToAll {
      width: 140px;
    }

    /*
         * Hover capability is independent of the
         * desktop/mobile width layout.
         */
    @media (hover: hover) and (pointer: fine) {
      :host([modern-layout]:not([desktop-layout]))
        .genericList
        tr.table:has(.groupNameLink:hover) {
        background-color: var(--group-list-hover-surface);
      }

      :host([modern-layout]:not([desktop-layout]))
        .genericList
        tr.table:has(.groupNameLink:active) {
        background-color: var(--group-list-pressed-surface);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      :host([modern-layout]) .genericList tr.table {
        transition: none;
      }
    }
  `,
];

export const adminGroupListLegacyStyles = css`
  :host(:not([modern-layout])) gr-list-view {
    --generic-list-description-width: 70%;
  }
`;
