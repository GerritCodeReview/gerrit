/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css} from 'lit';
import {adminDialogStyles} from '../../../styles/gr-admin-dialog-styles';
import {
  adminPageHeadingDescriptionStyles,
  adminPageHeadingIconStyles,
  adminPageHeadingStyles,
  adminPageHeadingTitleStyles,
  adminPaletteStyles,
  adminStatusStyles,
} from '../../../styles/gr-admin-shared-styles';
import {
  adminListTableStyles,
  adminListToolbarStyles,
  adminTableCellStyles,
} from '../../../styles/gr-admin-list-styles';

export const adminGroupListStyles = [
  adminPaletteStyles,
  adminStatusStyles,
  adminDialogStyles,
  css`
    :host {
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
    .pageHeading h1,
    .pageHeading p {
      grid-column: 2;
      margin: 0;
      min-width: 0;
    }
  `,
  adminPageHeadingTitleStyles,
  adminPageHeadingDescriptionStyles,
  css`
    /* Group listing */

    .genericList {
      background-color: transparent;
      border-collapse: collapse;
      border-spacing: 0;
      box-sizing: border-box;
      display: block;
      max-width: 100%;
      min-width: 0;
      width: 100%;
    }

    .genericList tbody {
      display: block;
      max-width: 100%;
      min-width: 0;
      width: 100%;
    }

    .genericList thead {
      display: none;
    }
  `,
  adminTableCellStyles,
  css`
    /* Mobile group cards */

    .genericList tr.table {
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

    .genericList tr.table:last-child {
      margin-block-end: 0;
    }

    .genericList tr.table td {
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

    .genericList tr.table td.name {
      grid-column: 1;
      grid-row: 1;
      position: static;
    }

    .groupNameContent {
      align-items: flex-start;
      display: flex;
      gap: 10px;
      min-width: 0;
      position: static;
    }

    .groupIcon {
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
      height: var(--admin-mobile-card-icon-size);
      justify-content: center;
      width: var(--admin-mobile-card-icon-size);
    }

    .groupNameLink {
      color: var(--primary-text-color);
      align-items: center;
      display: flex;
      flex: 1 1 auto;
      gap: 8px;
      font-size: var(--admin-mobile-card-title-font-size);
      font-weight: var(--font-weight-bold, 700);
      line-height: var(--admin-mobile-card-title-line-height);
      max-width: 100%;
      min-width: 0;
      overflow-wrap: anywhere;
      position: static;
      text-decoration: none;
      white-space: normal;
      word-break: normal;
    }

    /* Clickable mobile cards */

    :host(:not([desktop-layout])) .groupNameLink::after {
      border-radius: var(--group-card-radius);
      content: '';
      cursor: pointer;
      inset: 0;
      position: absolute;
      z-index: 1;
      -webkit-tap-highlight-color: transparent;
    }

    :host(:not([desktop-layout])) .groupNameLink:hover {
      text-decoration: none;
    }

    :host(:not([desktop-layout])) .groupNameLink:focus-visible {
      outline: none;
    }

    :host(:not([desktop-layout])) .groupNameLink:focus-visible::after {
      outline: 2px solid var(--group-list-accent);
      outline-offset: -2px;
    }

    :host(:not([desktop-layout]))
      .genericList
      tr.table:has(.groupNameLink:active) {
      background-color: var(--group-list-pressed-surface);
      border-color: var(--group-list-accent);
    }

    /* Inline navigation chevron */

    .groupChevron {
      --gr-icon-size: 16px;

      color: var(--deemphasized-text-color);
      display: block;
      flex: none;
      pointer-events: none;
    }

    :host(:not([desktop-layout]))
      .genericList
      tr.table:has(.groupNameLink:active)
      .groupChevron {
      color: var(--group-list-accent);
    }

    /* Group description */

    .genericList tr.table td.description {
      color: var(--deemphasized-text-color);
      font-size: var(--admin-mobile-card-description-font-size);
      grid-column: 1 / -1;
      grid-row: 2;
      line-height: var(--admin-mobile-card-description-line-height);
      overflow-wrap: anywhere;
    }

    /* Group visibility */

    .genericList tr.table td.visibleToAll {
      align-self: center;
      grid-column: 2;
      grid-row: 1;
      justify-self: end;
      padding-block-start: 1px;
    }

    .emptyValue {
      color: var(--deemphasized-text-color);
    }

    /* Loading and empty states */

    .genericList .loadingMsg,
    .genericList .emptyRow {
      display: block;
    }

    .genericList .loadingMsg td,
    .genericList .emptyRow td {
      color: var(--deemphasized-text-color);
      display: block;
      font-size: 14px;
      padding: 32px 16px;
      text-align: center;
    }

    .genericList tbody.loading,
    .genericList .loadingMsg:not(.loading) {
      display: none;
    }

    :host(:not([desktop-layout])) .genericList tr.table {
      border-color: var(--admin-mobile-card-border);
      box-shadow: var(--admin-mobile-card-shadow);
      margin-block-end: var(--list-card-gap);
      min-height: 64px;
      padding: var(--list-card-padding);
      row-gap: 6px;
    }

    :host(:not([desktop-layout])) .genericList tr.table:last-child {
      margin-block-end: 0;
    }

    :host(:not([desktop-layout])) .groupNameContent {
      gap: 8px;
    }

    :host(:not([desktop-layout])) .groupNameLink {
      line-height: var(--admin-mobile-card-title-line-height);
    }

    :host(:not([desktop-layout])) .genericList tr.table td.description {
      line-height: var(--admin-mobile-card-description-line-height);
    }

    /* Narrow mobile layout */

    :host([narrow-layout]) {
      --group-list-inline-padding: var(--admin-mobile-inset);
    }

    :host([narrow-layout]) .genericList tr.table {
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
    :host([very-narrow-layout]) .genericList tr.table td.name {
      grid-column: 1 / 3;
      grid-row: 1;
    }

    :host([very-narrow-layout]) .genericList tr.table td.visibleToAll {
      grid-column: 1 / 3;
      grid-row: 2;
      justify-self: start;
    }

    :host([very-narrow-layout]) .genericList tr.table td.description {
      grid-row: 3;
    }

    /*
         * Desktop layout.
         *
         * Applied using ViewportLayoutController rather
         * than a shadow-root media query.
         */

    :host([desktop-layout]) {
      --group-list-inline-padding: var(--admin-desktop-list-inset);

      padding: var(--admin-desktop-page-top) var(--group-list-inline-padding)
        24px;
    }

    /* Desktop heading */

    :host([desktop-layout]) .pageHeading {
      column-gap: var(--spacing-m);
    }

    :host([desktop-layout]) .pageHeading > gr-icon {
      --gr-icon-size: 28px;
    }

    /* Desktop group table */

    :host([desktop-layout]) .genericList thead {
      display: table-header-group;
    }

    :host([desktop-layout]) .genericList tbody {
      display: table-row-group;
    }
  `,
  css`
    :host([desktop-layout]) .genericList th.name {
      width: var(--admin-table-name-column-width);
    }

    :host([desktop-layout]) .genericList th.description {
      width: auto;
    }

    :host([desktop-layout]) .genericList th.visibleToAll {
      width: 150px;
    }

    /* Reset mobile card layout */

    :host([desktop-layout]) .genericList tr.table {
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

    :host([desktop-layout]) .genericList tr.table:hover {
      background-color: var(--group-list-hover-surface);
    }

    :host([desktop-layout]) .genericList tr.table td {
      display: table-cell;
    }

    .groupNameText {
      min-width: 0;
      overflow-wrap: anywhere;
    }

    /* Desktop group name */

    :host([desktop-layout]) .groupNameContent {
      gap: var(--spacing-m);
    }

    :host([desktop-layout]) .groupIcon {
      --gr-icon-size: 22px;

      background: transparent;
      border-radius: 0;
      color: var(--primary-text-color);
      height: auto;
      width: auto;
    }

    :host([desktop-layout]) .groupNameLink {
      display: inline-flex;
      flex: 0 1 auto;
      font-size: var(--admin-table-body-font-size);
      font-weight: var(--font-weight-medium);
      line-height: var(--admin-table-line-height);
    }

    :host([desktop-layout]) .groupNameLink:hover {
      text-decoration: underline;
    }

    :host([desktop-layout]) .groupNameLink:focus-visible {
      border-radius: 4px;
      outline: 2px solid var(--group-list-accent);
      outline-offset: 2px;
    }

    :host([desktop-layout]) .groupChevron {
      display: none;
    }

    /* Desktop description */

    :host([desktop-layout]) .genericList tr.table td.description[data-empty] {
      display: table-cell;
    }

    /* Desktop loading and empty states */

    :host([desktop-layout]) .genericList .loadingMsg,
    :host([desktop-layout]) .genericList .emptyRow {
      display: table-row;
    }

    :host([desktop-layout]) .genericList .loadingMsg td,
    :host([desktop-layout]) .genericList .emptyRow td {
      display: table-cell;
      padding: 32px 16px;
      text-align: center;
    }

    :host([desktop-layout]) .genericList tbody.loading,
    :host([desktop-layout]) .genericList .loadingMsg:not(.loading) {
      display: none;
    }

    /* Compact desktop layout */

    :host([compact-desktop-layout]) {
      --group-list-inline-padding: var(--admin-desktop-list-inset);
    }

    :host([compact-desktop-layout]) .genericList th.visibleToAll {
      width: 140px;
    }

    /*
         * Hover capability is independent of the
         * desktop/mobile width layout.
         */
    @media (hover: hover) and (pointer: fine) {
      :host(:not([desktop-layout]))
        .genericList
        tr.table:has(.groupNameLink:hover) {
        background-color: var(--group-list-hover-surface);
      }

      :host(:not([desktop-layout]))
        .genericList
        tr.table:has(.groupNameLink:active) {
        background-color: var(--group-list-pressed-surface);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .genericList tr.table {
        transition: none;
      }
    }
  `,
  adminListTableStyles,
  adminListToolbarStyles,
];
