/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css} from 'lit';

export const repoDashboardsStyles = css`
  :host([modern-layout]) {
    --dashboard-inline-padding: 12px;
    --repo-list-inline-padding: var(--dashboard-inline-padding);
    --list-create-container-display: none;
    --dashboard-surface: var(--background-color-primary);
    --dashboard-divider: var(--border-color);
    --dashboard-header: color-mix(
      in srgb,
      var(--dashboard-surface) 94%,
      var(--primary-text-color)
    );
    --dashboard-shadow: 0 1px 3px
      color-mix(in srgb, var(--primary-text-color) 12%, transparent);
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
    font-size: 26px;
    line-height: 34px;
    font-weight: var(--font-weight-bold, 700);
  }
  :host([modern-layout]) .pageHeading p {
    grid-row: 2;
    font-size: 14px;
    line-height: 20px;
    color: var(--deemphasized-text-color);
  }
  :host([modern-layout]) .resultsSummary {
    color: var(--deemphasized-text-color);
    font-size: 14px;
    line-height: 20px;
    margin: 0 0 16px;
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
    border-radius: 12px;
    box-shadow: var(--dashboard-shadow);
    min-width: 0;
  }
  :host([modern-layout]) .groupHeader {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: var(--list-card-header-padding);
    background: var(--dashboard-header);
    border-radius: 11px 11px 0 0;
    border-block-end: 1px solid var(--dashboard-divider);
    min-width: 0;
  }
  :host([modern-layout]) .groupHeader > gr-icon {
    --gr-icon-size: 24px;
    --gr-icon-color: var(--primary-text-color);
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
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    gap: 12px;
    padding: var(--list-card-body-padding);
    min-width: 0;
  }
  :host([modern-layout]) .dashboardRow + .dashboardRow {
    border-block-start: 1px solid var(--dashboard-divider);
  }
  :host([modern-layout]) .dashboardIcon {
    --gr-icon-size: 24px;
    --gr-icon-color: var(--primary-text-color);
    align-self: start;
    margin-block-start: 2px;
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
  :host([modern-layout]) .repoLink gr-icon,
  :host([modern-layout]) .defaultStatus gr-icon {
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
    display: inline-flex;
    align-items: center;
    gap: 5px;
    justify-self: start;
    color: var(--positive-green-text-color, var(--primary-text-color));
    font-size: 12px;
    font-weight: var(--font-weight-medium, 500);
  }
  :host([modern-layout]) .viewDashboard {
    --dashboard-button-height: 38px;
    --gr-button-text-color: var(--primary-text-color);
    --gr-button-padding: 0 14px;
    display: inline-flex;
    align-items: stretch;
    justify-content: center;
    box-sizing: border-box;
    min-height: var(--dashboard-button-height);
    min-width: 0;
    max-width: 100%;
    margin: 0;
    border: 1px solid var(--dashboard-divider);
    border-radius: 9px;
    background: var(--dashboard-surface);
    font-size: 13px;
    line-height: 20px;
    white-space: nowrap;
  }
  :host([modern-layout]) .viewDashboard::part(md-text-button) {
    --md-text-button-container-shape: 8px;
    --md-text-button-label-text-color: var(--primary-text-color);
    --md-text-button-hover-label-text-color: var(--primary-text-color);
    --md-text-button-focus-label-text-color: var(--primary-text-color);
    --md-text-button-pressed-label-text-color: var(--primary-text-color);
    --md-text-button-hover-state-layer-opacity: 0;
    background: transparent;
    border-radius: 8px;
    box-sizing: border-box;
    flex: 1 1 auto;
    min-height: calc(var(--dashboard-button-height) - 2px);
    width: 100%;
  }
  :host([modern-layout]) .viewDashboard:hover {
    border-color: var(--deemphasized-text-color);
  }
  :host([modern-layout]) .viewDashboard:hover::part(md-text-button) {
    background: color-mix(in srgb, var(--primary-text-color) 9%, transparent);
  }
  :host([modern-layout]) .viewDashboard:focus-visible {
    outline: 2px solid var(--link-color);
    outline-offset: 2px;
  }
  :host([modern-layout]) .viewDashboardContent {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
  }
  :host([modern-layout]) .viewDashboard gr-icon {
    --gr-icon-size: 18px;
    --gr-icon-font-size: 18px;
    --gr-icon-color: var(--primary-text-color);
    color: var(--primary-text-color);
    flex: none;
    width: 18px;
    height: 18px;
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
  @media screen and (width > 53em) {
    :host([modern-layout]) {
      --dashboard-inline-padding: 28px;
      padding: 32px var(--dashboard-inline-padding) 24px;
    }
  }
  :host([modern-layout]:not([desktop-layout])) .resultsSummary {
    font-size: 13px;
    margin-block-end: 12px;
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
    box-shadow: 0 2px 6px
      color-mix(in srgb, var(--primary-text-color) 8%, transparent);
  }

  :host([modern-layout]:not([desktop-layout])) .dashboardIcon {
    --gr-icon-size: 22px;
  }
  :host([modern-layout]:not([desktop-layout])) .viewDashboard {
    grid-column: 1 / -1;
    --dashboard-button-height: 44px;
    width: 100%;
  }
`;

export const repoDashboardsLegacyStyles = css`
  :host(:not([modern-layout])) {
    display: block;
    margin-bottom: var(--spacing-xxl);
  }
`;
