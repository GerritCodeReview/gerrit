/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css} from 'lit';
import {
  adminPaletteStyles,
  adminStatusStyles,
} from '../../../styles/gr-admin-shared-styles';
import {adminNestedTableStyles} from '../../../styles/gr-admin-list-styles';

export const repoDashboardsStyles = [
  adminPaletteStyles,
  adminStatusStyles,
  css`
    :host {
      --dashboard-inline-padding: var(--admin-mobile-inset);
      --repo-list-inline-padding: var(--dashboard-inline-padding);
      --list-create-container-display: none;
      --dashboard-surface: var(--background-color-primary);
      --dashboard-divider: var(--admin-design-border);
      --dashboard-header: var(--admin-design-header);
      --dashboard-shadow: 0 1px 3px
        color-mix(in srgb, var(--primary-text-color) 12%, transparent);
      box-sizing: border-box;
      display: block;
      min-width: 0;
      max-width: 100%;
      padding: 0 var(--dashboard-inline-padding) 16px;
    }
    .pageHeading {
      display: var(--admin-detail-heading-display, grid);
      grid-template-columns: auto minmax(0, 1fr);
      align-items: start;
      gap: 4px 12px;
      min-width: 0;
    }
    .pageHeading gr-icon {
      --gr-icon-size: 28px;
      grid-column: 1;
      grid-row: 1;
      margin-block-start: 3px;
      color: var(--primary-text-color);
    }
    .pageHeading h1,
    .pageHeading p {
      grid-column: 2;
      margin: 0;
      min-width: 0;
    }
    .pageHeading h1 {
      grid-row: 1;
      font-size: var(--admin-page-title-font-size);
      line-height: var(--admin-page-title-line-height);
      font-weight: var(--font-weight-bold, 700);
    }
    .pageHeading p {
      grid-row: 2;
      font-size: var(--admin-page-subtitle-font-size);
      line-height: var(--admin-page-subtitle-line-height);
      color: var(--deemphasized-text-color);
    }
    .resultsBar {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 4px 12px;
      margin-block-end: 12px;
      color: var(--deemphasized-text-color);
    }
    .resultsRange {
      font-size: 13px;
      white-space: nowrap;
    }
    .resultsSummary {
      color: var(--deemphasized-text-color);
      font-size: 14px;
      line-height: 20px;
      margin: 0;
    }
    #list {
      display: grid;
      gap: var(--list-card-gap);
      min-width: 0;
    }
    .dashboardGroup,
    .message {
      background: var(--dashboard-surface);
      border: 1px solid var(--dashboard-divider);
      border-radius: var(--admin-card-radius);
      box-shadow: var(--dashboard-shadow);
      min-width: 0;
    }
    .groupHeader {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: var(--list-card-header-padding);
      background: var(--dashboard-header);
      border-radius: calc(var(--admin-card-radius) - 1px)
        calc(var(--admin-card-radius) - 1px) 0 0;
      border-block-end: 1px solid var(--dashboard-divider);
      min-width: 0;
    }
    .groupHeader > gr-icon {
      --gr-icon-size: 24px;
      --gr-icon-color: var(--link-color);
      flex: 0 0 auto;
    }
    .groupName {
      flex: 1 1 0;
      min-width: 0;
    }
    .groupName h2 {
      font-size: 16px;
      line-height: 24px;
      font-weight: var(--font-weight-bold, 700);
      margin: 0;
      overflow-wrap: anywhere;
    }
    .referencePath {
      color: var(--deemphasized-text-color);
      font-size: 12px;
      line-height: 18px;
      overflow-wrap: anywhere;
    }
    .groupCount {
      color: var(--deemphasized-text-color);
      font-size: 13px;
      flex: 0 0 auto;
      white-space: nowrap;
    }
    .dashboardRow {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr);
      align-items: center;
      gap: 12px;
      padding: var(--list-card-body-padding);
      min-width: 0;
    }
    .dashboardRow + .dashboardRow {
      border-block-start: 1px solid var(--dashboard-divider);
    }
    .dashboardTitleLink gr-icon {
      --gr-icon-size: 16px;
      color: var(--deemphasized-text-color);
      margin-inline-start: 4px;
      vertical-align: middle;
    }
    .dashboardPath a {
      color: var(--link-color);
      font-weight: var(--font-weight-medium);
      overflow-wrap: anywhere;
    }
    .dashboardIcon {
      --gr-icon-size: 24px;
      --gr-icon-color: var(--link-color);
      align-self: start;
      margin-block-start: 2px;
      background: color-mix(
        in srgb,
        var(--background-color-primary) 88%,
        var(--link-color)
      );
      border-radius: 8px;
      padding: 7px;
    }
    .dashboardDetails {
      display: grid;
      gap: 5px;
      min-width: 0;
    }
    .dashboardTitle {
      font-size: 16px;
      line-height: 22px;
      font-weight: var(--font-weight-bold, 700);
      margin: 0;
      overflow-wrap: anywhere;
    }
    .dashboardTitleLink,
    .dashboardTitleLink:visited {
      color: var(--primary-text-color);
      text-decoration: none;
      overflow-wrap: anywhere;
    }
    .dashboardTitleLink:hover {
      color: var(--primary-text-color);
      text-decoration: underline;
    }
    .dashboardTitleLink:focus-visible {
      outline: 2px solid var(--link-color);
      outline-offset: 3px;
      border-radius: 2px;
      text-decoration: underline;
    }
    .dashboardPath,
    .inheritedFrom {
      display: flex;
      align-items: flex-start;
      flex-wrap: wrap;
      gap: 6px;
      color: var(--deemphasized-text-color);
      font-size: 13px;
      line-height: 20px;
      min-width: 0;
    }
    .dashboardPath gr-icon,
    .repoLink gr-icon {
      --gr-icon-size: 16px;
      --gr-icon-color: currentColor;
      flex: 0 0 auto;
      margin-block-start: 2px;
    }
    .dashboardPath span,
    .repoLink span {
      min-width: 0;
      overflow-wrap: anywhere;
    }
    .dashboardDescription {
      font-size: 14px;
      line-height: 21px;
      color: var(--deemphasized-text-color);
      margin: 0;
      overflow-wrap: anywhere;
      white-space: pre-wrap;
    }
    .repoLink {
      display: inline-flex;
      flex: 0 1 auto;
      align-items: flex-start;
      gap: 6px;
      width: fit-content;
      min-width: 0;
      max-width: 100%;
      color: var(--primary-text-color);
      text-decoration: none;
    }
    .repoLink:hover span {
      text-decoration: underline;
    }
    .defaultStatus {
      justify-self: start;
    }
    .repoLink:focus-visible {
      outline: 2px solid var(--link-color);
      outline-offset: 3px;
    }
    .message {
      padding: 40px 16px;
      text-align: center;
      color: var(--deemphasized-text-color);
      font-size: 14px;
    }
    .emptyTitle {
      color: var(--primary-text-color);
      font-weight: var(--font-weight-medium, 500);
      margin-block-end: 4px;
    }
    .desktopTable {
      display: none;
    }

    @media screen and (width > 53em) {
      #list.hasRows {
        display: none;
      }
      .desktopTable {
        display: block;
        border: 1px solid var(--dashboard-divider);
        border-radius: var(--admin-card-radius);
        overflow: hidden;
        background: var(--dashboard-surface);
      }
      .desktopTable table {
        table-layout: fixed;
      }
      .nameColumn {
        width: 18%;
      }
      .titleColumn {
        width: 24%;
      }
      .descriptionColumn {
        width: 36%;
      }
      .projectColumn {
        width: 15%;
      }
      .defaultColumn {
        width: 7%;
      }
      .desktopTable th,
      .desktopTable td {
        text-align: start;
      }
      .desktopTable thead {
        background: var(--dashboard-header);
      }
      .desktopTable tbody:last-child tr:last-child td {
        border-block-end: 0;
      }
      .desktopTable .referenceRow th {
        padding: 0;
      }
      .referenceRow .groupHeader {
        border: 0;
        border-radius: 0;
      }
      .tableReferencePath,
      .tableGroupCount {
        color: var(--deemphasized-text-color);
        font-size: 12px;
        font-weight: var(--font-weight-normal, 400);
      }
      .tableDashboardName {
        display: flex;
        align-items: center;
        gap: 8px;
        color: var(--link-color);
        font-weight: var(--font-weight-medium);
      }
      .tableDashboardName gr-icon {
        --gr-icon-size: 20px;
        flex: none;
      }
      .tableTitle {
        font-weight: var(--font-weight-medium);
      }
      .desktopTable td.tableDefault {
        text-align: center;
      }
    }

    @media screen and (width > 53em) {
      :host {
        --dashboard-inline-padding: var(--admin-desktop-list-inset);
        padding: var(--admin-desktop-page-top) var(--dashboard-inline-padding)
          24px;
      }
    }
    :host(:not([desktop-layout])) .resultsSummary {
      font-size: 13px;
    }
    :host(:not([desktop-layout])) .groupHeader {
      padding: var(--list-card-padding);
      gap: 8px;
      flex-wrap: wrap;
    }
    :host(:not([desktop-layout])) .groupHeader > gr-icon {
      --gr-icon-size: 20px;
    }
    :host(:not([desktop-layout])) .groupName {
      flex: 1 1 120px;
    }
    :host(:not([desktop-layout])) .groupCount {
      font-size: 12px;
    }
    :host(:not([desktop-layout])) .dashboardRow {
      grid-template-columns: auto minmax(0, 1fr);
      padding: var(--list-card-padding);
      gap: 6px 8px;
    }
    :host(:not([desktop-layout])) .dashboardDetails {
      gap: 3px;
    }
    :host(:not([desktop-layout])) .dashboardGroup {
      border-color: var(--admin-mobile-card-border);
      box-shadow: var(--admin-mobile-card-shadow);
    }

    :host(:not([desktop-layout])) .dashboardIcon {
      --gr-icon-size: 22px;
    }
  `,
  adminNestedTableStyles,
];
