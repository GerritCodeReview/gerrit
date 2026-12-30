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
    :host([modern-layout]) {
      --dashboard-inline-padding: var(--admin-mobile-inset);
      --repo-list-inline-padding: var(--dashboard-inline-padding);
      --list-create-container-display: none;
      --dashboard-surface: var(--background-color-primary);
      --dashboard-divider: var(--admin-design-border);
      --dashboard-header: var(--admin-design-header);
      --dashboard-shadow: 0 1px 3px
        color-mix(in srgb, var(--primary-text-color) 12%, transparent);
      background-color: var(--admin-design-page);
      box-sizing: border-box;
      display: block;
      min-width: 0;
      max-width: 100%;
      padding: 0 var(--dashboard-inline-padding) 16px;
    }
    :host([modern-layout]) .pageHeading {
      display: var(--admin-detail-heading-display, grid);
      grid-template-columns: auto minmax(0, 1fr);
      align-items: start;
      gap: 4px 12px;
      min-width: 0;
    }
    :host([modern-layout]) .pageHeading gr-icon {
      --gr-icon-size: 28px;
      grid-column: 1;
      grid-row: 1;
      margin-block-start: 3px;
      color: var(--primary-text-color);
    }
    :host([modern-layout]) .pageHeading h1,
    :host([modern-layout]) .pageHeading p {
      grid-column: 2;
      margin: 0;
      min-width: 0;
    }
    :host([modern-layout]) .pageHeading h1 {
      grid-row: 1;
      font-size: var(--admin-page-title-font-size);
      line-height: var(--admin-page-title-line-height);
      font-weight: var(--font-weight-bold, 700);
    }
    :host([modern-layout]) .pageHeading p {
      grid-row: 2;
      font-size: var(--admin-page-subtitle-font-size);
      line-height: var(--admin-page-subtitle-line-height);
      color: var(--deemphasized-text-color);
    }
    :host([modern-layout]) .resultsBar {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 4px 12px;
      margin-block-end: 12px;
      color: var(--deemphasized-text-color);
    }
    :host([modern-layout]) .resultsRange {
      font-size: 13px;
      white-space: nowrap;
    }
    :host([modern-layout]) .resultsSummary {
      color: var(--deemphasized-text-color);
      font-size: 14px;
      line-height: 20px;
      margin: 0;
    }
    :host([modern-layout]) #list {
      display: grid;
      gap: var(--list-card-gap);
      min-width: 0;
    }
    :host([modern-layout]) .dashboardGroup,
    :host([modern-layout]) .message {
      background: var(--dashboard-surface);
      border: 1px solid var(--dashboard-divider);
      border-radius: var(--admin-card-radius);
      box-shadow: var(--dashboard-shadow);
      min-width: 0;
    }
    :host([modern-layout]) .groupHeader {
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
    :host([modern-layout]) .groupHeader > gr-icon {
      --gr-icon-size: 24px;
      --gr-icon-color: var(--link-color);
      flex: 0 0 auto;
    }
    :host([modern-layout]) .groupName {
      flex: 1 1 0;
      min-width: 0;
    }
    :host([modern-layout]) .groupName h2 {
      font-size: 16px;
      line-height: 24px;
      font-weight: var(--font-weight-bold, 700);
      margin: 0;
      overflow-wrap: anywhere;
    }
    :host([modern-layout]) .referencePath {
      color: var(--deemphasized-text-color);
      font-size: 12px;
      line-height: 18px;
      overflow-wrap: anywhere;
    }
    :host([modern-layout]) .groupCount {
      color: var(--deemphasized-text-color);
      font-size: 13px;
      flex: 0 0 auto;
      white-space: nowrap;
    }
    :host([modern-layout]) .dashboardRow {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr);
      align-items: center;
      gap: 12px;
      padding: var(--list-card-body-padding);
      min-width: 0;
    }
    :host([modern-layout]) .dashboardRow + .dashboardRow {
      border-block-start: 1px solid var(--dashboard-divider);
    }
    :host([modern-layout]) .dashboardTitleLink gr-icon {
      --gr-icon-size: 16px;
      color: var(--deemphasized-text-color);
      margin-inline-start: 4px;
      vertical-align: middle;
    }
    :host([modern-layout]) .dashboardPath a {
      color: var(--link-color);
      font-weight: var(--font-weight-medium);
      overflow-wrap: anywhere;
    }
    :host([modern-layout]) .dashboardIcon {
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
    :host([modern-layout]) .dashboardDetails {
      display: grid;
      gap: 5px;
      min-width: 0;
    }
    :host([modern-layout]) .dashboardTitle {
      font-size: 16px;
      line-height: 22px;
      font-weight: var(--font-weight-bold, 700);
      margin: 0;
      overflow-wrap: anywhere;
    }
    :host([modern-layout]) .dashboardTitleLink,
    :host([modern-layout]) .dashboardTitleLink:visited {
      color: var(--primary-text-color);
      text-decoration: none;
      overflow-wrap: anywhere;
    }
    :host([modern-layout]) .dashboardTitleLink:hover {
      color: var(--primary-text-color);
      text-decoration: underline;
    }
    :host([modern-layout]) .dashboardTitleLink:focus-visible {
      outline: 2px solid var(--link-color);
      outline-offset: 3px;
      border-radius: 2px;
      text-decoration: underline;
    }
    :host([modern-layout]) .dashboardPath,
    :host([modern-layout]) .inheritedFrom {
      display: flex;
      align-items: flex-start;
      flex-wrap: wrap;
      gap: 6px;
      color: var(--deemphasized-text-color);
      font-size: 13px;
      line-height: 20px;
      min-width: 0;
    }
    :host([modern-layout]) .dashboardPath gr-icon,
    :host([modern-layout]) .repoLink gr-icon {
      --gr-icon-size: 16px;
      --gr-icon-color: currentColor;
      flex: 0 0 auto;
      margin-block-start: 2px;
    }
    :host([modern-layout]) .dashboardPath span,
    :host([modern-layout]) .repoLink span {
      min-width: 0;
      overflow-wrap: anywhere;
    }
    :host([modern-layout]) .dashboardDescription {
      font-size: 14px;
      line-height: 21px;
      color: var(--deemphasized-text-color);
      margin: 0;
      overflow-wrap: anywhere;
      white-space: pre-wrap;
    }
    :host([modern-layout]) .repoLink {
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
    :host([modern-layout]) .repoLink:hover span {
      text-decoration: underline;
    }
    :host([modern-layout]) .defaultStatus {
      justify-self: start;
    }
    :host([modern-layout]) .repoLink:focus-visible {
      outline: 2px solid var(--link-color);
      outline-offset: 3px;
    }
    :host([modern-layout]) .message {
      padding: 40px 16px;
      text-align: center;
      color: var(--deemphasized-text-color);
      font-size: 14px;
    }
    :host([modern-layout]) .emptyTitle {
      color: var(--primary-text-color);
      font-weight: var(--font-weight-medium, 500);
      margin-block-end: 4px;
    }
    :host([modern-layout]) .desktopTable {
      display: none;
    }

    @media screen and (width > 53em) {
      :host([modern-layout]) #list.hasRows {
        display: none;
      }
      :host([modern-layout]) .desktopTable {
        display: block;
        border: 1px solid var(--dashboard-divider);
        border-radius: var(--admin-card-radius);
        overflow: hidden;
        background: var(--dashboard-surface);
      }
      :host([modern-layout]) .desktopTable table {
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
      :host([modern-layout]) .desktopTable th,
      :host([modern-layout]) .desktopTable td {
        text-align: start;
      }
      :host([modern-layout]) .desktopTable thead {
        background: var(--dashboard-header);
      }
      :host([modern-layout]) .desktopTable tbody:last-child tr:last-child td {
        border-block-end: 0;
      }
      :host([modern-layout]) .desktopTable .referenceRow th {
        padding: 0;
      }
      :host([modern-layout]) .referenceRow .groupHeader {
        border: 0;
        border-radius: 0;
      }
      :host([modern-layout]) .tableReferencePath,
      :host([modern-layout]) .tableGroupCount {
        color: var(--deemphasized-text-color);
        font-size: 12px;
        font-weight: var(--font-weight-normal, 400);
      }
      :host([modern-layout]) .tableDashboardName {
        display: flex;
        align-items: center;
        gap: 8px;
        color: var(--link-color);
        font-weight: var(--font-weight-medium);
      }
      :host([modern-layout]) .tableDashboardName gr-icon {
        --gr-icon-size: 20px;
        flex: none;
      }
      :host([modern-layout]) .tableTitle {
        font-weight: var(--font-weight-medium);
      }
      :host([modern-layout]) .desktopTable td.tableDefault {
        text-align: center;
      }
    }

    @media screen and (width > 53em) {
      :host([modern-layout]) {
        --dashboard-inline-padding: var(--admin-desktop-list-inset);
        padding: var(--admin-desktop-page-top) var(--dashboard-inline-padding)
          24px;
      }
    }
    :host([modern-layout]:not([desktop-layout])) .resultsSummary {
      font-size: 13px;
    }
    :host([modern-layout]:not([desktop-layout])) .groupHeader {
      padding: var(--list-card-padding);
      gap: 8px;
      flex-wrap: wrap;
    }
    :host([modern-layout]:not([desktop-layout])) .groupHeader > gr-icon {
      --gr-icon-size: 20px;
    }
    :host([modern-layout]:not([desktop-layout])) .groupName {
      flex: 1 1 120px;
    }
    :host([modern-layout]:not([desktop-layout])) .groupCount {
      font-size: 12px;
    }
    :host([modern-layout]:not([desktop-layout])) .dashboardRow {
      grid-template-columns: auto minmax(0, 1fr);
      padding: var(--list-card-padding);
      gap: 6px 8px;
    }
    :host([modern-layout]:not([desktop-layout])) .dashboardDetails {
      gap: 3px;
    }
    :host([modern-layout]:not([desktop-layout])) .dashboardGroup {
      border-color: var(--admin-mobile-card-border);
      box-shadow: var(--admin-mobile-card-shadow);
    }

    :host([modern-layout]:not([desktop-layout])) .dashboardIcon {
      --gr-icon-size: 22px;
    }
  `,
  adminNestedTableStyles,
];

export const repoDashboardsLegacyStyles = css`
  :host(:not([modern-layout])) {
    display: block;
    margin-bottom: var(--spacing-xxl);
  }
`;
