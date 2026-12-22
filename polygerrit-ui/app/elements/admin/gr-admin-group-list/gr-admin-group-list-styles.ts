/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css} from 'lit';
import {
  adminDesktopTableHeaderStyles,
  adminPageHeadingDescriptionStyles,
  adminPageHeadingIconStyles,
  adminPageHeadingStyles,
  adminPageHeadingTitleStyles,
  adminTableCellStyles,
} from '../../../styles/gr-admin-shared-styles';

export const adminGroupListStyles = [
  css`
    :host {
      --group-list-inline-padding: 12px;

      /*
           * Keep the shared gr-list-view heading and
           * administration tabs aligned with the list.
           */
      --repo-list-inline-padding: var(--group-list-inline-padding);

      --group-list-surface: var(--background-color-primary);
      --group-list-accent: var(--link-color);
      --group-list-divider: var(--border-color);
      --group-card-radius: 12px;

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
      grid-template-columns: minmax(0, 1fr) auto 18px;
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

    .groupNameContent > gr-icon {
      --gr-icon-size: 20px;

      color: var(--primary-text-color);
      flex-shrink: 0;
      margin-block-start: 1px;
    }

    .groupNameLink {
      color: var(--primary-text-color);
      display: block;
      flex: 1 1 auto;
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

    /* Vertically centred navigation chevron */

    .groupChevron {
      --gr-icon-size: 20px;

      color: var(--primary-text-color);
      display: block;
      inset-block-start: 50%;
      inset-inline-end: 12px;
      margin: 0;
      pointer-events: none;
      position: absolute;
      transform: translateY(-50%);
      z-index: 2;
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
      font-size: 12px;
      grid-column: 1 / 3;
      line-height: 18px;
      overflow-wrap: anywhere;
      padding-inline-start: 30px;
    }

    .genericList tr.table td.description[data-empty] {
      display: none;
    }

    /* Group visibility */

    .genericList tr.table td.visibleToAll {
      align-self: start;
      grid-column: 2;
      grid-row: 1;
      justify-self: end;
      padding-block-start: 1px;
    }

    .groupVisibility {
      --group-visibility-color: var(--group-restricted-color);

      align-items: center;
      background-color: color-mix(
        in srgb,
        var(--group-visibility-color) 14%,
        var(--group-list-surface)
      );
      border-radius: 999px;
      color: var(--primary-text-color);
      display: inline-flex;
      font-size: 11px;
      font-weight: var(--font-weight-medium);
      gap: 6px;
      line-height: 20px;
      padding: 2px 7px;
      white-space: nowrap;
    }

    .groupVisibility::before {
      background-color: var(--group-visibility-color);
      border-radius: 50%;
      content: '';
      flex: 0 0 auto;
      height: 7px;
      width: 7px;
    }

    .groupVisibility.visible {
      --group-visibility-color: var(--group-visible-color);
    }

    .groupVisibility.restricted {
      --group-visibility-color: var(--group-restricted-color);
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
      box-shadow: 0 2px 6px
        color-mix(in srgb, var(--primary-text-color) 8%, transparent);
      margin-block-end: var(--list-card-gap);
      min-height: 48px;
      padding: var(--list-card-padding);
      row-gap: 2px;
    }

    :host(:not([desktop-layout])) .genericList tr.table:last-child {
      margin-block-end: 0;
    }

    :host(:not([desktop-layout])) .groupNameContent {
      gap: 8px;
    }

    :host(:not([desktop-layout])) .groupNameLink {
      line-height: 20px;
    }

    :host(:not([desktop-layout])) .groupChevron {
      inset-inline-end: 8px;
    }

    :host(:not([desktop-layout])) .genericList tr.table td.description {
      line-height: 16px;
      padding-inline-start: 28px;
    }

    :host(:not([desktop-layout])) .groupVisibility {
      gap: 5px;
      line-height: 18px;
    }

    /* Narrow mobile layout */

    :host([narrow-layout]) {
      --group-list-inline-padding: 8px;
    }

    :host([narrow-layout]) .genericList tr.table {
      column-gap: 6px;
      padding: var(--list-card-padding);
    }

    :host([narrow-layout]) .groupChevron {
      inset-inline-end: 8px;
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
      padding-inline-start: 28px;
    }

    /*
         * Desktop layout.
         *
         * Applied using ViewportLayoutController rather
         * than a shadow-root media query.
         */

    :host([desktop-layout]) {
      --group-list-inline-padding: 28px;

      padding: 32px var(--group-list-inline-padding) 24px;
    }

    /* Desktop heading */

    :host([desktop-layout]) .pageHeading {
      column-gap: var(--spacing-m);
    }

    :host([desktop-layout]) .pageHeading > gr-icon {
      --gr-icon-size: 28px;
    }

    :host([desktop-layout]) .pageHeading h1 {
      font-size: 26px;
      line-height: 34px;
    }

    :host([desktop-layout]) .pageHeading p {
      font-size: 14px;
      line-height: 20px;
    }

    /* Desktop group table */

    :host([desktop-layout]) .genericList {
      background-color: var(--group-list-surface);
      display: table;
      table-layout: fixed;
    }

    :host([desktop-layout]) .genericList thead {
      display: table-header-group;
    }

    :host([desktop-layout]) .genericList tbody {
      display: table-row-group;
    }

    :host([desktop-layout]) .genericList th,
    :host([desktop-layout]) .genericList td {
      padding: var(--list-row-padding);
      text-align: start;
      vertical-align: middle;
    }
  `,
  adminDesktopTableHeaderStyles,
  css`
    :host([desktop-layout]) .genericList td {
      border-block-end: 1px solid var(--group-list-divider);
      color: var(--primary-text-color);
      font-size: 14px;
      line-height: 20px;
      overflow-wrap: anywhere;
    }

    :host([desktop-layout]) .genericList th.name {
      width: 28%;
    }

    :host([desktop-layout]) .genericList th.visibleToAll {
      width: 160px;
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
      border-block-end: 1px solid var(--group-list-divider);
      display: table-cell;
      padding: var(--list-row-padding);
      vertical-align: middle;
    }

    /* Desktop group name */

    :host([desktop-layout]) .groupNameContent {
      gap: var(--spacing-m);
    }

    :host([desktop-layout]) .groupNameContent > gr-icon {
      --gr-icon-size: 22px;

      margin-block-start: 0;
    }

    :host([desktop-layout]) .groupNameLink {
      display: inline;
      flex: 0 1 auto;
      font-size: 14px;
      line-height: 22px;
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

    :host([desktop-layout]) .genericList tr.table td.description {
      color: var(--primary-text-color);
      font-size: 13px;
      line-height: 20px;
      padding-inline-start: 16px;
    }

    :host([desktop-layout]) .genericList tr.table td.description[data-empty] {
      display: table-cell;
    }

    /* Desktop visibility */

    :host([desktop-layout]) .genericList tr.table td.visibleToAll {
      padding-block-start: 12px;
    }

    :host([desktop-layout]) .groupVisibility {
      font-size: 12px;
      gap: 5px;
    }

    :host([desktop-layout]) .groupVisibility::before {
      height: 8px;
      width: 8px;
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
      --group-list-inline-padding: 16px;
    }

    :host([compact-desktop-layout]) .pageHeading h1 {
      font-size: 24px;
    }

    :host([compact-desktop-layout]) .genericList th,
    :host([compact-desktop-layout]) .genericList tr.table td {
      padding-inline: 10px;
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
];
