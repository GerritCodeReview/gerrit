/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css} from 'lit';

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

/** Top-level admin lists share one desktop table treatment. */
export const adminListTableStyles = css`
  @media screen and (width > 53em) {
    :host([modern-layout]) table#list:is(.genericList, .repoTable) {
      background-color: var(--background-color-primary);
      border: 1px solid var(--admin-design-border);
      border-collapse: separate;
      border-radius: var(--admin-table-frame-radius);
      border-spacing: 0;
      box-sizing: border-box;
      display: table;
      max-width: 100%;
      min-width: 0;
      overflow: hidden;
      table-layout: fixed;
      width: 100%;
    }

    :host([modern-layout]) table#list:is(.genericList, .repoTable) :is(th, td) {
      box-sizing: border-box;
      font-family: var(--font-family);
      line-height: var(--admin-table-line-height);
      min-width: 0;
      overflow-wrap: anywhere;
      vertical-align: middle;
    }

    :host([modern-layout]) table#list:is(.genericList, .repoTable) thead th {
      background-color: var(--admin-design-header);
      border: none;
      border-block-end: 1px solid var(--admin-design-border);
      color: var(--primary-text-color);
      font-size: var(--admin-table-header-font-size);
      font-weight: var(--font-weight-medium, 500);
      padding: 8px var(--admin-table-cell-inline-padding);
      text-align: start;
    }

    :host([modern-layout])
      table#list:is(.genericList, .repoTable)
      tbody
      tr.table {
      height: var(--admin-table-row-height);
    }

    :host([modern-layout])
      table#list:is(.genericList, .repoTable)
      tbody
      tr.table
      td {
      border: none;
      border-block-end: 1px solid var(--admin-design-border);
      color: var(--primary-text-color);
      font-size: var(--admin-table-body-font-size);
      font-weight: var(--font-weight-normal, 400);
      padding: var(
        --admin-table-body-padding,
        4px var(--admin-table-cell-inline-padding)
      );
    }

    :host([modern-layout])
      table#list:is(.genericList, .repoTable)
      tbody
      tr.table
      td.description {
      font-size: var(--admin-table-description-font-size);
    }

    :host([modern-layout])
      table#list:is(.genericList, .repoTable)
      tbody:last-child
      tr:last-child
      td {
      border-block-end: 0;
    }
  }
`;

/**
 * The dashboard table and embedded member/value tables use their own
 * wrappers. Keep their structure and column sizing, but use the same
 * desktop header, cell typography and row density as the main lists.
 */
export const adminNestedTableStyles = css`
  @media screen and (width > 53em) {
    :host([modern-layout]) :is(.desktopTable, .memberList, .valuesSurface) {
      border: 1px solid var(--admin-design-border);
      border-radius: var(--admin-table-frame-radius);
      overflow: hidden;
    }

    :host([modern-layout])
      :is(.desktopTable table, .memberTable, .valuesTable) {
      border-collapse: separate;
      border-spacing: 0;
      width: 100%;
    }

    :host([modern-layout])
      :is(.desktopTable table, .memberTable, .valuesTable)
      :is(th, td) {
      box-sizing: border-box;
      font-family: var(--font-family);
      line-height: var(--admin-table-line-height);
      overflow-wrap: anywhere;
      vertical-align: middle;
    }

    :host([modern-layout])
      :is(.desktopTable table, .memberTable, .valuesTable)
      thead
      th {
      background-color: var(--admin-design-header);
      border: none;
      border-block-end: 1px solid var(--admin-design-border);
      border-radius: 0;
      color: var(--primary-text-color);
      font-size: var(--admin-table-header-font-size);
      font-weight: var(--font-weight-medium, 500);
      padding: 8px var(--admin-table-cell-inline-padding);
      text-align: start;
    }

    :host([modern-layout])
      :is(.desktopTable table, .memberTable, .valuesTable)
      tbody
      tr:not(.referenceRow) {
      height: var(--admin-table-row-height);
    }

    :host([modern-layout])
      :is(.desktopTable table, .memberTable, .valuesTable)
      tbody
      tr
      td {
      border: none;
      border-block-end: 1px solid var(--admin-design-border);
      color: var(--primary-text-color);
      font-size: var(--admin-table-body-font-size);
      font-weight: var(--font-weight-normal, 400);
      padding: 4px var(--admin-table-cell-inline-padding);
    }

    :host([modern-layout])
      :is(.desktopTable table, .memberTable, .valuesTable)
      tbody
      tr
      td:is(.nameColumn, .tableTitle) {
      font-weight: var(--font-weight-medium, 500);
    }

    :host([modern-layout])
      :is(.desktopTable table, .memberTable, .valuesTable)
      tbody:last-child
      tr:last-child
      td {
      border-block-end: 0;
    }
  }
`;

/** Opt in only from redesigned administration list components. */
export const adminListToolbarStyles = css`
  :host([modern-layout]) gr-list-view {
    --list-create-action-height: var(--admin-toolbar-action-height);
    --list-create-action-font-size: var(--admin-toolbar-action-font-size);
    --list-create-action-padding: var(--admin-toolbar-action-padding);
    --list-create-action-icon-padding: var(--admin-toolbar-action-icon-padding);
    --list-create-action-icon-size: var(--admin-toolbar-action-icon-size);
    --list-create-action-gap: 8px;
    --md-filled-button-icon-label-space: 6px;
    --md-filled-button-label-text-line-height: 20px;
  }
`;
