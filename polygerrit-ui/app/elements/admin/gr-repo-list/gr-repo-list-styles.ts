/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css} from 'lit';
import {adminDialogStyles} from '../../../styles/gr-admin-dialog-styles';
import {adminPaletteStyles} from '../../../styles/gr-admin-palette-styles';
import {adminLinkChipStyles} from '../../../styles/gr-admin-shared-styles';

export const repoListStyles = [
  adminPaletteStyles,
  adminDialogStyles,
  adminLinkChipStyles,
  css`
    :host([modern-layout]) {
      --repo-list-inline-padding: 24px;
      --repo-toolbar-action-height: 40px;
      --repo-toolbar-action-font-size: 13px;
      --repo-toolbar-action-padding: 12px;
      --repo-toolbar-action-icon-padding: 12px;
      --repo-toolbar-action-icon-size: 18px;
      --repo-list-surface: var(--background-color-primary);
      --repo-list-accent: var(--link-color);
      --repo-list-divider: var(--admin-design-border);

      --repo-card-radius: var(--admin-card-radius);

      --repo-status-active-color: var(--success-foreground);
      --repo-status-read-only-color: var(--warning-foreground);
      --repo-status-hidden-color: var(--deemphasized-text-color);

      --repo-list-hover-surface: color-mix(
        in srgb,
        var(--repo-list-surface) 97%,
        var(--primary-text-color)
      );

      --repo-list-pressed-surface: color-mix(
        in srgb,
        var(--repo-list-surface) 92%,
        var(--repo-list-accent)
      );

      --repo-list-shadow: 0 1px 3px
        color-mix(in srgb, var(--primary-text-color) 12%, transparent);

      box-sizing: border-box;
      display: block;
      max-width: 100%;
      min-width: 0;
      padding: var(--admin-desktop-page-top) var(--repo-list-inline-padding)
        24px;
      background-color: var(--admin-design-page);
    }

    /* Page heading */

    :host([modern-layout]) .pageHeading {
      align-items: start;
      display: grid;
      gap: 4px var(--spacing-m);
      grid-template-columns: auto minmax(0, 1fr);
      min-width: 0;
    }

    :host([modern-layout]) .pageHeading > gr-icon {
      --gr-icon-size: 28px;

      color: var(--primary-text-color);
      grid-column: 1;
      grid-row: 1;
      margin-block-start: 3px;
    }

    :host([modern-layout]) .pageHeading h1,
    :host([modern-layout]) .pageHeading p {
      grid-column: 2;
      margin: 0;
      min-width: 0;
    }

    :host([modern-layout]) .pageHeading h1 {
      color: var(--primary-text-color);
      font-size: 26px;
      font-weight: var(--font-weight-bold, 700);
      grid-row: 1;
      line-height: 34px;
    }

    :host([modern-layout]) .pageHeading p {
      color: var(--deemphasized-text-color);
      font-size: 14px;
      grid-row: 2;
      line-height: 20px;
    }

    /* Git branch icon */

    :host([modern-layout]) .branchIcon {
      --gr-icon-size: 18px;

      color: var(--repo-list-accent);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      height: 18px;
      vertical-align: middle;
      width: 18px;
    }

    :host([modern-layout]) md-outlined-button[disabled] .branchIcon {
      color: var(--deemphasized-text-color);
    }

    /* Keep both header actions compact without changing other lists. */
    :host([modern-layout]) gr-list-view {
      --list-create-action-height: var(--repo-toolbar-action-height);
      --list-create-action-gap: 8px;
      --list-create-action-font-size: var(--repo-toolbar-action-font-size);
      --list-create-action-padding: var(--repo-toolbar-action-padding);
      --list-create-action-icon-padding: var(
        --repo-toolbar-action-icon-padding
      );
      --list-create-action-icon-size: var(--repo-toolbar-action-icon-size);
      --admin-list-action-gap: 8px;
    }

    /* Create Change buttons */

    :host([modern-layout]) #createChangeButton,
    :host([modern-layout]) md-outlined-button.createChangeButton {
      --md-outlined-button-container-shape: 9px;
      --md-outlined-button-outline-color: var(--admin-design-field-border);

      --md-outlined-button-label-text-color: var(--repo-list-accent);
      --md-outlined-button-hover-label-text-color: var(--repo-list-accent);
      --md-outlined-button-focus-label-text-color: var(--repo-list-accent);
      --md-outlined-button-pressed-label-text-color: var(--repo-list-accent);

      --md-outlined-button-icon-color: var(--repo-list-accent);
      --md-outlined-button-hover-icon-color: var(--repo-list-accent);
      --md-outlined-button-focus-icon-color: var(--repo-list-accent);
      --md-outlined-button-pressed-icon-color: var(--repo-list-accent);
      --md-outlined-button-disabled-icon-color: var(--deemphasized-text-color);

      --md-outlined-button-hover-state-layer-color: var(--repo-list-accent);
      --md-outlined-button-pressed-state-layer-color: var(--repo-list-accent);

      --md-outlined-button-label-text-font: var(--font-family);
      --md-outlined-button-label-text-weight: var(--font-weight-medium);
      --md-outlined-button-icon-label-space: 6px;
      --md-outlined-button-hover-outline-color: var(--repo-list-accent);
      --md-outlined-button-focus-outline-color: var(--repo-list-accent);
      --md-outlined-button-pressed-outline-color: var(--repo-list-accent);
      --md-outlined-button-icon-size: 18px;

      background-color: var(--repo-list-surface);
      border-radius: 9px;
      box-shadow: none;
      color: var(--repo-list-accent);
      white-space: nowrap;
    }

    :host([modern-layout]) #createChangeButton {
      --md-outlined-button-container-height: var(--repo-toolbar-action-height);
      --md-outlined-button-container-shape: 10px;
      --md-outlined-button-label-text-size: var(
        --repo-toolbar-action-font-size
      );
      --md-outlined-button-leading-space: var(--repo-toolbar-action-padding);
      --md-outlined-button-trailing-space: var(--repo-toolbar-action-padding);
      --md-outlined-button-with-icon-leading-space: var(
        --repo-toolbar-action-icon-padding
      );
      --md-outlined-button-icon-size: var(--repo-toolbar-action-icon-size);
      border-radius: 10px;
      flex: 0 0 auto;
      min-width: 0;
      width: max-content;
    }

    :host([modern-layout]) #createChangeButton .branchIcon {
      --gr-icon-size: var(--repo-toolbar-action-icon-size);
      height: var(--repo-toolbar-action-icon-size);
      width: var(--repo-toolbar-action-icon-size);
    }

    :host([modern-layout]) #createChangeButton[hidden] {
      display: none;
    }

    :host([modern-layout]) .createChangeAction {
      display: inline-flex;
      max-width: 100%;
    }

    :host([modern-layout]) md-outlined-button.createChangeButton {
      --md-outlined-button-container-height: 32px;
      --md-outlined-button-label-text-size: 13px;
      --md-outlined-button-leading-space: 10px;
      --md-outlined-button-trailing-space: 10px;
      --md-outlined-button-with-icon-leading-space: 8px;

      max-width: 100%;
    }

    :host([modern-layout]) md-outlined-button.createChangeButton[disabled] {
      box-shadow: none;
      color: var(--deemphasized-text-color);
      background-color: var(--admin-design-disabled);
    }

    /* Desktop repository table */

    :host([modern-layout]) .repoTable {
      background-color: var(--repo-list-surface);
      border-collapse: collapse;
      border-spacing: 0;
      box-sizing: border-box;
      min-width: 0;
      table-layout: fixed;
      width: 100%;
    }

    :host([modern-layout]) .repoTable th,
    :host([modern-layout]) .repoTable td {
      box-sizing: border-box;
      min-width: 0;
      padding: var(--list-row-padding);
      text-align: start;
      vertical-align: middle;
    }

    :host([modern-layout]) .repoTable th {
      background-color: var(--list-header-surface, var(--admin-design-header));
      color: var(--primary-text-color);
      font-size: 13px;
      font-weight: var(--font-weight-bold);
      line-height: 20px;
      overflow-wrap: anywhere;
      padding: 10px 12px;
    }

    :host([modern-layout]) .repoTable td {
      border-block-end: 1px solid var(--repo-list-divider);
      color: var(--primary-text-color);
      font-size: 14px;
      line-height: 20px;
      overflow-wrap: anywhere;
    }

    :host([modern-layout][desktop-layout]) .repoTable tbody tr.table:hover {
      background-color: var(--repo-list-hover-surface);
    }

    :host([modern-layout]) .repoTable th.name {
      width: 25%;
    }

    :host([modern-layout]) .repoTable th.status {
      width: 112px;
    }

    :host([modern-layout]) .repoTable th.repositoryBrowser {
      width: 10.5%;
    }

    :host([modern-layout][desktop-layout])
      .repoTable:has(.repositoryBrowserGroup[data-multiple])
      th.repositoryBrowser {
      width: clamp(180px, 15%, 230px);
    }

    :host([modern-layout]) .repoTable th.changesLink {
      width: 10%;
    }

    :host([modern-layout]) .repoTable th.actions {
      width: 180px;
    }

    /* Do not let the fixed table columns truncate the action label. */
    :host([modern-layout][desktop-layout]) .createChangeAction,
    :host([modern-layout][desktop-layout])
      md-outlined-button.createChangeButton {
      max-width: none;
      min-width: max-content;
    }

    :host([modern-layout][desktop-layout]) .repoTable tr.table,
    :host([modern-layout][desktop-layout]) .repoTable tr.table td {
      height: auto;
      min-height: 0;
    }

    :host([modern-layout][desktop-layout]) .repoTable tr.table td {
      padding-block: 4px;
    }

    :host([modern-layout]) .repoTable td.actions {
      text-align: end;
    }

    :host([modern-layout]) .repoTable td.description {
      font-size: 13px;
      line-height: 20px;
    }

    /* Repository name */

    :host([modern-layout]) .repoNameContent {
      align-items: flex-start;
      display: flex;
      gap: var(--spacing-m);
      min-width: 0;
    }

    :host([modern-layout]) .repoNameContent > gr-icon {
      --gr-icon-size: 22px;

      color: var(--primary-text-color);
      flex-shrink: 0;
    }

    :host([modern-layout]) .repoNameDetails {
      flex: 1 1 auto;
      min-width: 0;
    }

    :host([modern-layout]) .repoNameLink {
      color: var(--primary-text-color);
      font-size: 14px;
      font-weight: var(--font-weight-medium);
      line-height: 22px;
      max-width: 100%;
      min-width: 0;
      overflow-wrap: anywhere;
      text-decoration: none;
    }

    :host([modern-layout]) .repoNameLink:hover {
      text-decoration: underline;
    }

    :host([modern-layout]) .repoChevron {
      display: none;
    }

    /* Repository search controls */

    /* Repository status filter */

    :host([modern-layout]) .statusFilter {
      --md-outlined-select-text-field-container-shape: var(
        --list-button-radius
      );
      --md-outlined-select-text-field-outline-color: var(
        --admin-design-field-border
      );
      --md-outlined-select-text-field-hover-outline-color: var(
        --deemphasized-text-color
      );
      --md-outlined-select-text-field-focus-outline-color: var(--list-accent);
      --md-outlined-select-text-field-focus-outline-width: 2px;
      --md-outlined-select-text-field-input-text-color: var(
        --primary-text-color
      );
      --md-outlined-select-text-field-hover-input-text-color: var(
        --primary-text-color
      );
      --md-outlined-select-text-field-focus-input-text-color: var(
        --primary-text-color
      );
      --md-outlined-select-text-field-input-text-font: var(--font-family);
      --md-outlined-select-text-field-input-text-size: 14px;
      --md-outlined-select-text-field-input-text-line-height: 20px;
      --md-outlined-select-text-field-input-text-weight: var(
        --font-weight-normal,
        400
      );
      --md-outlined-select-text-field-trailing-icon-color: var(
        --primary-text-color
      );
      --md-outlined-select-text-field-hover-trailing-icon-color: var(
        --primary-text-color
      );
      --md-outlined-select-text-field-focus-trailing-icon-color: var(
        --list-accent
      );
      --md-outlined-select-text-field-trailing-icon-size: 20px;
      --md-outlined-field-top-space: calc(
        (var(--list-filter-height) - 20px) / 2
      );
      --md-outlined-field-bottom-space: calc(
        (var(--list-filter-height) - 20px) / 2
      );
      --md-outlined-field-leading-space: 12px;
      --md-outlined-field-content-space: 8px;
      --md-outlined-field-with-trailing-content-trailing-space: 10px;
      --md-sys-color-primary: var(--list-accent);
      --md-sys-color-on-surface: var(--primary-text-color);
      --md-sys-color-on-surface-variant: var(--deemphasized-text-color);
      --md-sys-color-surface: var(--list-surface);
      --md-sys-color-surface-container: var(--list-surface);
      --md-sys-color-secondary-container: var(--select-secondary-container);
      --md-sys-color-on-secondary-container: var(--list-accent);
      background-color: var(--list-surface);
      border-radius: var(--list-button-radius);
      box-sizing: border-box;
      flex: 0 0 auto;
      height: var(--list-filter-height);
      min-width: 0;
      width: 200px;
    }
    :host([modern-layout]) .statusFilter::part(field) {
      height: 100%;
    }
    :host([modern-layout]) .statusFilter[data-filtered] {
      --md-outlined-select-text-field-outline-color: var(--list-accent);
      --md-outlined-select-text-field-hover-outline-color: var(--list-accent);
      --md-outlined-select-text-field-input-text-color: var(--list-accent);
      --md-outlined-select-text-field-hover-input-text-color: var(
        --list-accent
      );
      --md-outlined-select-text-field-focus-input-text-color: var(
        --list-accent
      );
      --md-outlined-select-text-field-trailing-icon-color: var(--list-accent);
      --md-outlined-select-text-field-hover-trailing-icon-color: var(
        --list-accent
      );
      --md-outlined-select-text-field-input-text-weight: var(
        --font-weight-medium
      );
    }
    :host([modern-layout]) .statusFilter::part(menu) {
      --md-menu-container-color: var(--list-surface);
      --md-menu-container-shape: 10px;
    }
    :host([modern-layout]) .statusFilter md-select-option {
      --md-menu-item-label-text-color: var(--primary-text-color);
      --md-menu-item-label-text-font: var(--font-family);
      --md-menu-item-label-text-size: 13px;
      --md-menu-item-label-text-line-height: 20px;
      --md-menu-item-one-line-container-height: 44px;
    }
    :host([modern-layout]) .statusOption {
      align-items: center;
      display: flex;
      gap: 10px;
      white-space: nowrap;
    }
    :host([modern-layout]) .statusDot {
      background-color: var(--repo-status-hidden-color);
      border-radius: 50%;
      flex: 0 0 auto;
      height: 8px;
      width: 8px;
    }
    :host([modern-layout]) .statusDot.nonHidden {
      visibility: hidden;
    }
    :host([modern-layout]) .statusDot.active {
      background-color: var(--repo-status-active-color);
    }
    :host([modern-layout]) .statusDot.readOnly {
      background-color: var(--repo-status-read-only-color);
    }
    :host([modern-layout]) .statusDot.hidden {
      background-color: var(--repo-status-hidden-color);
    }
    :host([modern-layout]:not([desktop-layout])) .statusFilter {
      --md-outlined-select-text-field-input-text-size: 12px;
      --md-outlined-select-text-field-trailing-icon-size: 18px;
      --md-outlined-field-leading-space: 10px;
      --md-outlined-field-content-space: 6px;
      --md-outlined-field-with-trailing-content-trailing-space: 8px;
      width: clamp(116px, 32%, 160px);
    }
    :host([modern-layout][very-narrow-layout]) .statusFilter {
      width: 100%;
    }

    /* Repository status */

    :host([modern-layout]) .repoStatus {
      --repo-status-color: var(--deemphasized-text-color);

      align-items: center;
      background-color: color-mix(
        in srgb,
        var(--repo-status-color) 18%,
        var(--repo-list-surface)
      );
      border-radius: 999px;
      color: color-mix(
        in srgb,
        var(--repo-status-color) 62%,
        var(--primary-text-color)
      );
      display: inline-flex;
      font-size: 12px;
      font-weight: var(--font-weight-medium);
      gap: 5px;
      line-height: 20px;
      padding: 2px 7px;
      white-space: nowrap;
    }

    :host([modern-layout]) .repoStatus::before {
      background-color: var(--repo-status-color);
      border-radius: 50%;
      content: '';
      flex: 0 0 auto;
      height: 8px;
      width: 8px;
    }

    :host([modern-layout]) .repoStatus.active {
      --repo-status-color: var(--repo-status-active-color);
    }

    :host([modern-layout]) .repoStatus.readOnly {
      --repo-status-color: var(--repo-status-read-only-color);
    }

    :host([modern-layout]) .repoStatus.hidden {
      --repo-status-color: var(--repo-status-hidden-color);
    }

    :host([modern-layout]) .repoStatus.unknown {
      --repo-status-color: var(--deemphasized-text-color);
    }

    /* Repository navigation chips */

    :host([modern-layout]) .desktopBrowserLinks {
      max-width: 100%;
      min-width: 0;
    }

    :host([modern-layout]) .repositoryChips {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: var(--list-action-gap);
      max-width: 100%;
      min-width: 0;
    }

    :host([modern-layout]) .repositoryChip {
      --md-assist-chip-container-height: 32px;
      --md-assist-chip-outline-color: var(--admin-design-field-border);

      color: var(--repo-list-accent);
    }

    :host([modern-layout]) .repositoryChip gr-icon {
      --gr-icon-size: 16px;

      color: var(--repo-list-accent);
      flex-shrink: 0;
    }

    :host([modern-layout]) .repositoryChip img,
    :host([modern-layout]) .repositoryChip .branchIcon {
      flex-shrink: 0;
      height: 16px;
      object-fit: contain;
      width: 16px;
    }

    /* Browser names are server-supplied and may span multiple lines.
     Use actual links so their labels can wrap without clipping. */
    :host([modern-layout]) .repositoryBrowserGroup {
      min-width: 0;
      max-width: 100%;
    }

    :host([modern-layout]) .browserLinkRow {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px 6px;
      min-width: 0;
      max-width: 100%;
    }

    :host([modern-layout])
      .repositoryBrowserGroup[data-multiple]
      .repositoryChips {
      flex-direction: column;
      align-items: flex-start;
      gap: 4px;
    }

    :host([modern-layout]) .repositoryBrowserLink {
      align-items: center;
      background-color: var(--repo-list-surface);
      border: 1px solid var(--admin-design-field-border);
      border-radius: 7px;
      box-sizing: border-box;
      color: var(--repo-list-accent);
      display: inline-flex;
      flex: 0 1 auto;
      font-size: 12px;
      font-weight: var(--font-weight-medium);
      gap: 6px;
      line-height: 18px;
      max-width: 100%;
      min-height: 32px;
      min-width: 0;
      padding: 5px 8px;
      text-decoration: none;
    }

    :host([modern-layout]) .browserLinkLabel {
      min-width: 0;
      overflow-wrap: anywhere;
      white-space: normal;
    }

    :host([modern-layout]) .repositoryBrowserLink img,
    :host([modern-layout]) .repositoryBrowserLink gr-icon {
      --gr-icon-size: 16px;
      display: block;
      flex: none;
      height: 16px;
      object-fit: contain;
      width: 16px;
    }

    :host([modern-layout]) .repositoryBrowserLink gr-icon {
      overflow: hidden;
    }

    :host([modern-layout]) .repositoryBrowserLink:hover {
      background-color: var(--repo-list-hover-surface);
      border-color: var(--repo-list-accent);
    }

    :host([modern-layout]:not([desktop-layout]))
      .repositoryBrowserGroup[data-multiple] {
      flex-basis: 100%;
      width: 100%;
    }

    :host([modern-layout]:not([desktop-layout])) .browserGroupLabel {
      color: var(--deemphasized-text-color);
      font-size: 12px;
      line-height: 18px;
      margin-block-end: 4px;
    }

    :host([modern-layout]:not([desktop-layout])) .repositoryBrowserLink {
      min-height: var(--admin-mobile-row-action-height);
      padding-block: 4px;
      position: relative;
      z-index: 2;
    }

    :host([modern-layout]) .emptyValue {
      color: var(--deemphasized-text-color);
    }

    /* Keyboard navigation */

    :host([modern-layout]) a:focus-visible {
      border-radius: 4px;
      outline: 2px solid var(--repo-list-accent);
      outline-offset: 2px;
    }

    /* Loading and empty states */

    :host([modern-layout]) .repoTable .loadingMsg td,
    :host([modern-layout]) .repoTable .emptyRow td,
    :host([modern-layout]) .repoCards .loadingMsg,
    :host([modern-layout]) .repoCards .emptyRow {
      color: var(--deemphasized-text-color);
      padding: 32px 16px;
      text-align: center;
    }

    :host([modern-layout]) .queryError {
      display: flex;
      flex-direction: column;
      gap: 4px;
      color: var(--deemphasized-text-color);
      overflow-wrap: anywhere;
    }

    :host([modern-layout]) .queryError > span {
      color: inherit;
      font: inherit;
      white-space: normal;
    }

    :host([modern-layout]) .repoTable tbody.loading,
    :host([modern-layout]) .repoTable .loadingMsg:not(.loading) {
      display: none;
    }

    /*
         * Compact desktop layout.
         * Equivalent to the previous 53em < width <= 70em.
         */

    :host([modern-layout][compact-desktop-layout]) {
      --repo-list-inline-padding: 16px;
      --repo-toolbar-action-font-size: 12px;
      --repo-toolbar-action-padding: 10px;
      --repo-toolbar-action-icon-padding: 10px;
    }

    :host([modern-layout][compact-desktop-layout]) .repoTable th,
    :host([modern-layout][compact-desktop-layout]) .repoTable td {
      padding-inline: 10px;
    }

    :host([modern-layout][compact-desktop-layout]) .repoTable th.status {
      width: 84px;
    }

    :host([modern-layout][compact-desktop-layout])
      .repoTable
      th.repositoryBrowser {
      width: 13%;
    }

    :host([modern-layout][compact-desktop-layout])
      .repoTable:has(.repositoryBrowserGroup[data-multiple])
      th.repositoryBrowser {
      width: 168px;
    }

    :host([modern-layout][compact-desktop-layout]) .repoTable th.changesLink {
      width: 96px;
    }

    :host([modern-layout][compact-desktop-layout]) .repoTable th.actions {
      width: 168px;
    }

    :host([modern-layout][compact-desktop-layout])
      md-outlined-button.createChangeButton {
      --md-outlined-button-label-text-size: 12px;
      --md-outlined-button-leading-space: 8px;
      --md-outlined-button-trailing-space: 8px;
      --md-outlined-button-with-icon-leading-space: 8px;
    }

    :host([modern-layout][compact-desktop-layout]) .repositoryChip {
      --md-assist-chip-label-text-size: 11px;
      --md-assist-chip-leading-space: 8px;
      --md-assist-chip-trailing-space: 8px;
      --md-assist-chip-with-leading-icon-leading-space: 6px;
    }

    :host([modern-layout][compact-desktop-layout]) .repoNameContent {
      gap: var(--spacing-s);
    }

    :host([modern-layout][compact-desktop-layout]) .pageHeading h1 {
      font-size: 24px;
    }

    /*
         * Mobile layout.
         *
         * No viewport-width media queries are used.
         */

    :host([modern-layout]:not([desktop-layout])) {
      --repo-list-inline-padding: var(--admin-mobile-inset);
      --repo-toolbar-action-height: 34px;
      --repo-toolbar-action-font-size: 12px;
      --repo-toolbar-action-padding: 10px;
      --repo-toolbar-action-icon-padding: 10px;
      --repo-toolbar-action-icon-size: 16px;

      padding: 0 var(--repo-list-inline-padding) 16px;
    }

    /* Match the filter band above the cards, including when no state
     filter is available. Keep these overrides local to the repository list. */
    :host([modern-layout]:not([desktop-layout])) gr-list-view {
      --admin-list-tabs-bottom-spacing: 0px;
      --admin-list-filter-top-spacing: 12px;
      --admin-list-filter-bottom-spacing: 12px;
      --list-mobile-filter-gap: 6px;
    }

    :host([modern-layout]:not([desktop-layout])) .pageHeading {
      column-gap: 10px;
    }

    :host([modern-layout]:not([desktop-layout])) .pageHeading > gr-icon {
      --gr-icon-size: 24px;
    }

    :host([modern-layout]:not([desktop-layout])) .pageHeading h1 {
      font-size: 24px;
      line-height: 32px;
    }

    :host([modern-layout]:not([desktop-layout])) .pageHeading p {
      font-size: 13px;
      line-height: 18px;
    }

    /* Mobile repository cards */

    :host([modern-layout]:not([desktop-layout])) .repoCards {
      list-style: none;
      margin: 0;
      min-width: 0;
      padding: 0;
      width: 100%;
    }

    :host([modern-layout]:not([desktop-layout])) .repoCard {
      --repo-card-radius: var(--admin-card-radius);
      --repo-card-icon-size: 30px;
      --repo-card-padding: var(--admin-mobile-card-padding);
      --repo-card-icon-gap: 8px;
      --repo-card-text-inset: calc(
        var(--repo-card-icon-size) + var(--repo-card-icon-gap)
      );
      --repo-card-description-row: 2;
      --repo-card-actions-row: 3;

      align-items: start;
      background-color: var(--repo-list-surface);
      border: 1px solid var(--repo-list-divider);
      border-radius: var(--repo-card-radius);
      box-shadow: none;
      box-sizing: border-box;
      column-gap: 8px;
      cursor: pointer;
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      isolation: isolate;
      margin-block-end: var(--list-card-gap);
      max-width: 100%;
      min-width: 0;
      padding: var(--repo-card-padding);
      position: relative;
      row-gap: 4px;
      transition: background-color 120ms ease, border-color 120ms ease;
      width: 100%;
    }

    :host([modern-layout]:not([desktop-layout]))
      .repoCard:not(:has(.description)) {
      --repo-card-actions-row: 2;
    }

    :host([modern-layout]:not([desktop-layout])) .repoCard:last-child {
      margin-block-end: 0;
    }

    :host([modern-layout]:not([desktop-layout])) .repoCard > div {
      box-sizing: border-box;
      max-width: 100%;
      min-width: 0;
      text-align: start;
      white-space: normal;
    }

    /* Mobile repository name */

    :host([modern-layout]:not([desktop-layout])) .repoCard .name {
      grid-column: 1;
      grid-row: 1;
      position: static;
    }

    :host([modern-layout]:not([desktop-layout])) .repoNameContent {
      align-items: center;
      gap: var(--repo-card-icon-gap);
      min-width: 0;
      position: static;
    }

    /* Without a description the action row must clear the folder icon. */
    :host([modern-layout]:not([desktop-layout]))
      .repoCard:not(:has(.description))
      .repoNameContent {
      min-height: var(--repo-card-icon-size);
    }

    :host([modern-layout]:not([desktop-layout])) .repoNameContent > gr-icon {
      --gr-icon-size: 22px;

      align-items: center;
      background-color: color-mix(
        in srgb,
        var(--repo-list-accent) 12%,
        var(--repo-list-surface)
      );
      border-radius: 10px;
      color: var(--repo-list-accent);
      display: inline-flex;
      font-size: 22px;
      height: var(--repo-card-icon-size);
      justify-content: center;
      pointer-events: none;
      width: var(--repo-card-icon-size);
    }

    :host([modern-layout]:not([desktop-layout])) .repoNameDetails {
      flex: 1 1 0;
      min-width: 0;
      position: static;
    }

    :host([modern-layout]:not([desktop-layout])) .repoNameLink {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      width: fit-content;
      max-width: 100%;
      font-size: 14px;
      font-weight: var(--font-weight-bold, 700);
      line-height: 22px;
      min-width: 0;
      overflow-wrap: anywhere;
      position: static;
      white-space: normal;
      word-break: normal;
    }

    :host([modern-layout]:not([desktop-layout])) .repoNameLink span {
      display: block;
      max-width: 100%;
      min-width: 0;
      overflow-wrap: anywhere;
      white-space: normal;
      word-break: normal;
    }

    /* Stretch the native repository link over the entire mobile card.
         * Individual navigation chips and buttons sit above this link.
         */
    :host([modern-layout]:not([desktop-layout])) .repoNameLink::after {
      border-radius: var(--repo-card-radius);
      content: '';
      cursor: pointer;
      inset: 0;
      position: absolute;
      z-index: 1;
      -webkit-tap-highlight-color: transparent;
    }

    :host([modern-layout]:not([desktop-layout])) .repoNameLink:hover {
      text-decoration: none;
    }

    :host([modern-layout]:not([desktop-layout])) .repoNameLink:focus-visible {
      outline: none;
    }

    :host([modern-layout]:not([desktop-layout]))
      .repoNameLink:focus-visible::after {
      outline: 2px solid var(--repo-list-accent);
      outline-offset: -2px;
    }

    :host([modern-layout]:not([desktop-layout]))
      .repoCard:has(.repoNameLink:active) {
      background-color: var(--repo-list-pressed-surface);
      border-color: var(--repo-list-accent);
    }

    /* Mobile repository status */

    :host([modern-layout]:not([desktop-layout])) .repoCard .status {
      align-self: start;
      grid-column: 2;
      grid-row: 1;
      justify-self: end;
      padding-block-start: 0;
    }

    :host([modern-layout]:not([desktop-layout])) .repoStatus {
      font-size: 12px;
      gap: 6px;
      line-height: 20px;
    }

    :host([modern-layout]:not([desktop-layout])) .repoStatus::before {
      height: 7px;
      width: 7px;
    }

    /* Mobile repository chevron */

    :host([modern-layout]:not([desktop-layout])) .repoChevron {
      --gr-icon-size: 20px;

      color: var(--primary-text-color);
      display: block;
      flex: none;
      margin: 0;
      pointer-events: none;
      position: static;
    }

    :host([modern-layout]:not([desktop-layout]))
      .repoCard:has(.repoNameLink:active)
      .repoChevron {
      color: var(--repo-list-accent);
    }

    /* Mobile description */

    :host([modern-layout]:not([desktop-layout])) .repoCard .description {
      color: var(--deemphasized-text-color);
      font-size: 12px;
      grid-column: 1 / -1;
      grid-row: var(--repo-card-description-row);
      line-height: 18px;
      overflow-wrap: anywhere;
    }

    /* Separate the description from the actions without adding space to
   * cards that have no description. */
    :host([modern-layout]:not([desktop-layout]))
      .repoCard:has(.description)
      .repositoryBrowser {
      margin-block-start: 4px;
    }

    /* Mobile navigation chips */

    :host([modern-layout]:not([desktop-layout])) .repoCard .repositoryBrowser {
      align-self: center;
      grid-column: 1 / -1;
      grid-row: var(--repo-card-actions-row);
    }

    :host([modern-layout]:not([desktop-layout])) .mobileActionRow,
    :host([modern-layout]:not([desktop-layout])) .mobileChangeActions {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: var(--list-action-gap) 8px;
      min-width: 0;
      max-width: 100%;
    }

    /* Keep the two change actions together when the browser links wrap. */
    :host([modern-layout]:not([desktop-layout])) .mobileChangeActions {
      flex: 0 1 auto;
    }

    :host([modern-layout]:not([desktop-layout])) .mobileRepositoryChips {
      display: flex;
      flex: 0 1 auto;
      position: static;
    }

    :host([modern-layout]:not([desktop-layout])) .repositoryChips {
      align-items: center;
      flex-wrap: wrap;
      gap: var(--list-action-gap) 8px;
      max-width: 100%;
      min-width: 0;
      padding-block: 0;
    }

    :host([modern-layout]:not([desktop-layout])) .repositoryChip {
      --md-assist-chip-container-height: var(--admin-mobile-row-action-height);
      --md-assist-chip-container-shape: 7px;
      --md-assist-chip-label-text-size: 12px;
      --md-assist-chip-icon-size: 16px;
      --md-assist-chip-icon-label-space: 5px;
      --md-assist-chip-leading-space: 8px;
      --md-assist-chip-trailing-space: 8px;
      --md-assist-chip-with-leading-icon-leading-space: 8px;

      box-shadow: none;
      cursor: pointer;
      flex: 0 0 auto;
      max-width: 100%;
      min-width: 0;
      position: relative;
      z-index: 2;
    }

    /* The mobile row uses a real filled Material button. */
    :host([modern-layout]:not([desktop-layout])) .createChangeAction {
      cursor: default;
      display: inline-flex;
      flex: 0 1 auto;
      max-width: 100%;
      pointer-events: auto;
      position: relative;
      z-index: 2;
    }

    :host([modern-layout]:not([desktop-layout]))
      md-filled-button.createChangeButton {
      --md-filled-button-container-color: var(
        --primary-button-background-color
      );
      --md-filled-button-container-height: var(
        --admin-mobile-row-action-height
      );
      --md-filled-button-container-shape: 7px;
      --md-filled-button-label-text-color: var(
        --primary-button-text-color,
        white
      );
      --md-filled-button-hover-label-text-color: var(
        --primary-button-text-color,
        white
      );
      --md-filled-button-focus-label-text-color: var(
        --primary-button-text-color,
        white
      );
      --md-filled-button-pressed-label-text-color: var(
        --primary-button-text-color,
        white
      );
      --md-filled-button-icon-color: var(--primary-button-text-color, white);
      --md-filled-button-hover-icon-color: var(
        --primary-button-text-color,
        white
      );
      --md-filled-button-focus-icon-color: var(
        --primary-button-text-color,
        white
      );
      --md-filled-button-pressed-icon-color: var(
        --primary-button-text-color,
        white
      );
      --md-filled-button-hover-state-layer-color: var(
        --primary-button-text-color,
        white
      );
      --md-filled-button-pressed-state-layer-color: var(
        --primary-button-text-color,
        white
      );
      --md-filled-button-label-text-font: var(--font-family);
      --md-filled-button-label-text-weight: var(--font-weight-medium);
      --md-filled-button-label-text-size: 12px;
      --md-filled-button-icon-size: 16px;
      --md-filled-button-icon-label-space: 6px;
      --md-filled-button-leading-space: 10px;
      --md-filled-button-trailing-space: 10px;
      --md-filled-button-with-icon-leading-space: 8px;
      background: transparent;
      max-width: 100%;
    }

    :host([modern-layout]:not([desktop-layout]))
      md-filled-button.createChangeButton
      .branchIcon {
      --gr-icon-size: 16px;
      color: var(--primary-button-text-color, white);
      height: 16px;
      width: 16px;
    }

    :host([modern-layout]:not([desktop-layout]))
      md-filled-button.createChangeButton[disabled]
      .branchIcon {
      color: var(--deemphasized-text-color);
    }

    :host([modern-layout]:not([desktop-layout])) .repositoryChip gr-icon {
      --gr-icon-size: 16px;
    }

    :host([modern-layout]:not([desktop-layout])) .repositoryChip img,
    :host([modern-layout]:not([desktop-layout])) .repositoryChip .branchIcon {
      height: 16px;
      width: 16px;
    }

    /* Narrow mobile layout */

    :host([modern-layout]:not([desktop-layout])[narrow-layout]) {
      --repo-list-inline-padding: var(--admin-mobile-inset);
    }

    :host([modern-layout]:not([desktop-layout])[narrow-layout]) .repoCard {
      --repo-card-icon-size: 30px;
      --repo-card-icon-gap: 8px;
      --repo-card-padding: var(--admin-mobile-card-padding);
      column-gap: 6px;
    }

    /* Exceptionally narrow mobile layout */

    :host([modern-layout]:not([desktop-layout])[very-narrow-layout]) .repoCard {
      --repo-card-actions-row: 4;
    }

    :host([modern-layout]:not([desktop-layout])[very-narrow-layout])
      .repoCard:not(:has(.description)) {
      --repo-card-actions-row: 3;
    }

    :host([modern-layout]:not([desktop-layout])[very-narrow-layout])
      .repoCard
      .name {
      grid-column: 1 / 3;
      grid-row: 1;
    }

    :host([modern-layout]:not([desktop-layout])[very-narrow-layout])
      .repoCard
      .status {
      grid-column: 1 / 3;
      grid-row: 3;
      justify-self: start;
      padding-inline-start: var(--repo-card-text-inset);
    }

    :host([modern-layout]:not([desktop-layout])[very-narrow-layout])
      .repoCard:not(:has(.description))
      .status {
      grid-row: 2;
    }

    /*
         * Input capability and accessibility media queries
         * remain safe to use for non-width-related styling.
         */
    @media (hover: hover) and (pointer: fine) {
      :host([modern-layout]:not([desktop-layout]))
        .repoCard:has(.repoNameLink:hover) {
        background-color: var(--repo-list-hover-surface);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      :host([modern-layout]:not([desktop-layout])) .repoCard {
        transition: none;
      }
    }

    .pickerBackAction {
      --gr-button-text-color: var(--link-color);
    }

    .pickerBackAction span {
      display: inline-flex;
      align-items: center;
      gap: var(--spacing-s);
    }

    .pickerBackAction gr-icon {
      --gr-icon-size: 16px;
      color: inherit;
    }

    dialog:has(.adminCreateDialogHeader) {
      --admin-dialog-width: 580px;
      --admin-dialog-header-inset: 17px 48px 18px 20px;
      --admin-dialog-body-padding: 0 22px;
      --admin-dialog-footer-padding: 12px 22px;
      --admin-dialog-action-height: 38px;
      --admin-dialog-action-padding: 0 16px;
      --admin-dialog-action-min-width: 80px;
      --admin-dialog-icon-action-min-width: 96px;
      --admin-dialog-action-inline-padding: 16px;
      --disabled-button-background-color: var(
        --admin-dialog-disabled-background
      );
      --admin-dialog-action-radius: 7px;
      --admin-dialog-action-elevation: 0;
    }

    @media (max-width: 600px) {
      dialog:has(.adminCreateDialogHeader) {
        --admin-dialog-header-inset: 16px 48px 17px 16px;
        --admin-dialog-body-padding: 0 18px;
        --admin-dialog-footer-padding: 12px 18px;
        --admin-dialog-action-height: 40px;
      }
    }

    .adminCreateDialogHeader {
      align-items: flex-start;
      display: flex;
      gap: 9px;
      min-width: 0;
    }

    .adminCreateDialogHeader > gr-icon {
      --gr-icon-size: 24px;
      color: var(--link-color);
      flex: none;
      /* Align the icon to the heading's first line, not the subtitle. */
      margin-block-start: 2px;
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

    :host([modern-layout][desktop-layout]) gr-list-view {
      --list-filter-max-width: 68%;
    }

    :host([modern-layout][desktop-layout]) gr-list-view:has(> .statusFilter) {
      --list-filter-max-width: 83%;
    }

    :host([modern-layout][compact-desktop-layout]) gr-list-view,
    :host([modern-layout][compact-desktop-layout])
      gr-list-view:has(> .statusFilter) {
      --list-filter-max-width: 100%;
    }
  `,
];

export const repoListLegacyStyles = css`
  :host(:not([modern-layout])) .genericList tr td:last-of-type {
    text-align: left;
  }
  :host(:not([modern-layout])) .genericList tr th:last-of-type {
    text-align: left;
  }
  :host(:not([modern-layout])) .readOnly {
    text-align: center;
  }
  :host(:not([modern-layout])) .changesLink,
  :host(:not([modern-layout])) .name,
  :host(:not([modern-layout])) .repositoryBrowser,
  :host(:not([modern-layout])) .readOnly {
    white-space: nowrap;
  }
  @media screen and (max-width: 50em) {
    :host(:not([modern-layout])) #repoBranchPicker {
      height: 90vh;
    }
  }
`;
