/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css} from 'lit';
import {
  adminLinkChipStyles,
  adminMobileTableStyles,
} from '../../../styles/gr-admin-shared-styles';

export const repoListStyles = [
  adminLinkChipStyles,
  css`
    :host([modern-layout]) {
      --repo-list-inline-padding: 28px;
      --repo-list-surface: var(--background-color-primary);
      --repo-list-accent: var(--link-color);
      --repo-list-divider: var(--border-color);

      --repo-card-radius: 12px;

      --repo-status-active-color: #318653;
      --repo-status-read-only-color: #b7842c;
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
      padding: 32px var(--repo-list-inline-padding) 24px;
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
      color: var(--repo-list-accent);
      display: inline-block;
      flex-shrink: 0;
      height: 18px;
      vertical-align: middle;
      width: 18px;
    }

    :host([modern-layout]) md-outlined-button[disabled] .branchIcon {
      color: var(--deemphasized-text-color);
    }

    /* Create Change buttons */

    :host([modern-layout]) #createChangeButton,
    :host([modern-layout]) .createChangeButton {
      --md-outlined-button-container-shape: 9px;
      --md-outlined-button-outline-color: var(--repo-list-divider);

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
      --md-outlined-button-icon-size: 18px;

      background-color: var(--repo-list-surface);
      border-radius: 9px;
      box-shadow: var(--repo-list-shadow);
      color: var(--repo-list-accent);
      white-space: nowrap;
    }

    :host([modern-layout]) #createChangeButton {
      --md-outlined-button-container-height: var(--list-button-height, 44px);
      --md-outlined-button-container-shape: 10px;
      --md-outlined-button-label-text-size: 14px;
      --md-outlined-button-leading-space: 18px;
      --md-outlined-button-trailing-space: 18px;
      --md-outlined-button-with-icon-leading-space: 16px;

      border-radius: 10px;
    }

    :host([modern-layout]) #createChangeButton[hidden] {
      display: none;
    }

    :host([modern-layout]) .createChangeAction {
      display: inline-flex;
      max-width: 100%;
    }

    :host([modern-layout]) .createChangeButton {
      --md-outlined-button-container-height: 32px;
      --md-outlined-button-label-text-size: 13px;
      --md-outlined-button-leading-space: 10px;
      --md-outlined-button-trailing-space: 10px;
      --md-outlined-button-with-icon-leading-space: 8px;

      max-width: 100%;
    }

    :host([modern-layout]) .createChangeButton[disabled] {
      box-shadow: none;
      color: var(--deemphasized-text-color);
      opacity: 0.65;
    }

    /* Desktop repository table */

    :host([modern-layout]) .genericList {
      background-color: var(--repo-list-surface);
      border-collapse: collapse;
      border-spacing: 0;
      box-sizing: border-box;
      min-width: 780px;
      table-layout: fixed;
      width: 100%;
    }

    :host([modern-layout]) .genericList th,
    :host([modern-layout]) .genericList td {
      box-sizing: border-box;
      min-width: 0;
      padding: var(--list-row-padding);
      text-align: start;
      vertical-align: middle;
    }

    :host([modern-layout]) .genericList th {
      background-color: var(--list-header-surface);
      color: var(--primary-text-color);
      font-size: 13px;
      font-weight: var(--font-weight-bold);
      line-height: 20px;
      overflow-wrap: anywhere;
      padding: 10px 12px;
    }

    :host([modern-layout]) .genericList td {
      border-block-end: 1px solid var(--repo-list-divider);
      color: var(--primary-text-color);
      font-size: 14px;
      line-height: 20px;
      overflow-wrap: anywhere;
    }

    :host([modern-layout][desktop-layout]) .genericList tbody tr.table:hover {
      background-color: var(--repo-list-hover-surface);
    }

    :host([modern-layout]) .genericList th.name {
      width: 35%;
    }

    :host([modern-layout]) .genericList th.status {
      width: 112px;
    }

    :host([modern-layout]) .genericList th.repositoryBrowser {
      width: 16%;
    }

    :host([modern-layout]) .genericList th.changesLink {
      width: 116px;
    }

    :host([modern-layout]) .genericList th.actions {
      width: 184px;
    }

    /* Do not let the fixed table columns truncate the action label. */
    :host([modern-layout][desktop-layout]) .createChangeAction,
    :host([modern-layout][desktop-layout]) .createChangeButton {
      max-width: none;
      min-width: max-content;
    }

    :host([modern-layout][desktop-layout]) .genericList tr.table,
    :host([modern-layout][desktop-layout]) .genericList tr.table td {
      height: auto;
      min-height: 0;
    }

    :host([modern-layout][desktop-layout]) .genericList tr.table td {
      padding-block: 4px;
    }

    :host([modern-layout]) .genericList td.actions {
      text-align: end;
    }

    :host([modern-layout]) .genericList td.description {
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

    :host([modern-layout][very-narrow-layout]) .statusFilter {
      flex: 1 1 auto;
    }

    /* Repository status filter */

    :host([modern-layout]) .statusFilter {
      --md-outlined-select-text-field-container-shape: var(
        --list-button-radius
      );
      --md-outlined-select-text-field-outline-color: var(--border-color);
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
      --md-sys-color-secondary-container: var(--list-selected-surface);
      --md-sys-color-on-secondary-container: var(--list-accent);
      background-color: var(--list-surface);
      border-radius: var(--list-button-radius);
      box-sizing: border-box;
      flex: 0 0 auto;
      height: var(--list-filter-height);
      min-width: 0;
      width: 168px;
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
      width: 130px;
    }
    :host([modern-layout][narrow-layout]) .statusFilter {
      width: 124px;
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
        var(--repo-status-color) 14%,
        var(--repo-list-surface)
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

      color: var(--repo-list-accent);
    }

    :host([modern-layout]) .repositoryChip > [slot='icon'] {
      margin-inline-end: var(--md-assist-chip-icon-label-space);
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

    :host([modern-layout]) .mobileActionRow {
      display: none;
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

    :host([modern-layout]) .genericList .loadingMsg td,
    :host([modern-layout]) .genericList .emptyRow td {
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

    :host([modern-layout]) .genericList tbody.loading,
    :host([modern-layout]) .genericList .loadingMsg:not(.loading) {
      display: none;
    }

    /*
         * Compact desktop layout.
         * Equivalent to the previous 53em < width <= 70em.
         */

    :host([modern-layout][compact-desktop-layout]) {
      --repo-list-inline-padding: 16px;
    }

    :host([modern-layout][compact-desktop-layout]) .genericList th,
    :host([modern-layout][compact-desktop-layout]) .genericList td {
      padding-inline: 10px;
    }

    :host([modern-layout][compact-desktop-layout]) .genericList th.status {
      width: 100px;
    }

    :host([modern-layout][compact-desktop-layout])
      .genericList
      th.repositoryBrowser {
      width: 14%;
    }

    :host([modern-layout][compact-desktop-layout]) .genericList th.changesLink {
      width: 106px;
    }

    :host([modern-layout][compact-desktop-layout]) .genericList th.actions {
      width: 174px;
    }

    :host([modern-layout][compact-desktop-layout]) .createChangeButton {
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

    :host([modern-layout][compact-desktop-layout]) #createChangeButton {
      --md-outlined-button-label-text-size: 12px;
      --md-outlined-button-leading-space: 12px;
      --md-outlined-button-trailing-space: 12px;
    }

    /*
         * Mobile layout.
         *
         * No viewport-width media queries are used.
         */

    :host([modern-layout]:not([desktop-layout])) {
      --repo-list-inline-padding: 12px;

      padding: 0 var(--repo-list-inline-padding) 16px;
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

    :host([modern-layout]:not([desktop-layout])) #createChangeButton {
      --md-outlined-button-label-text-size: 12px;
      --md-outlined-button-leading-space: 12px;
      --md-outlined-button-trailing-space: 12px;
      --md-outlined-button-with-icon-leading-space: 10px;

      flex: 0 0 auto;
    }

    /* Mobile repository cards */
  `,
  adminMobileTableStyles,
  css`
    :host([modern-layout]:not([desktop-layout])) .genericList tbody.loading,
    :host([modern-layout]:not([desktop-layout])) .genericList thead {
      display: none;
    }

    :host([modern-layout]:not([desktop-layout])) .genericList tr.table {
      --repo-card-radius: 12px;
      --repo-card-icon-size: 28px;
      --repo-card-padding: 6px;
      --repo-card-icon-gap: 6px;
      --repo-card-text-inset: calc(
        var(--repo-card-icon-size) + var(--repo-card-icon-gap)
      );
      --repo-card-description-row: 2;
      --repo-card-actions-row: 3;

      align-items: start;
      background-color: var(--repo-list-surface);
      border: 1px solid var(--repo-list-divider);
      border-radius: var(--repo-card-radius);
      box-shadow: var(--repo-list-shadow);
      box-sizing: border-box;
      column-gap: 8px;
      cursor: pointer;
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto 18px;
      isolation: isolate;
      margin-block-end: var(--list-card-gap);
      max-width: 100%;
      min-width: 0;
      padding: var(--repo-card-padding);
      position: relative;
      row-gap: 3px;
      transition: background-color 120ms ease, border-color 120ms ease;
      width: 100%;
    }

    :host([modern-layout]:not([desktop-layout]))
      .genericList
      tr.table:has(td.description[data-empty]) {
      --repo-card-actions-row: 2;
    }

    :host([modern-layout]:not([desktop-layout]))
      .genericList
      tr.table:last-child {
      margin-block-end: 0;
    }

    :host([modern-layout]:not([desktop-layout])) .genericList tr.table td {
      border: none;
      box-sizing: border-box;
      display: block;
      max-width: 100%;
      min-width: 0;
      padding: 0;
      text-align: start;
      white-space: normal;
      width: auto;
    }

    /* Mobile repository name */

    :host([modern-layout]:not([desktop-layout])) .genericList tr.table td.name {
      grid-column: 1;
      grid-row: 1;
      order: 0;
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
      tr.table:has(td.description[data-empty])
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
      display: block;
      width: fit-content;
      font-size: 15px;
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
      .genericList
      tr.table:has(.repoNameLink:active) {
      background-color: var(--repo-list-pressed-surface);
      border-color: var(--repo-list-accent);
    }

    /* Mobile repository status */

    :host([modern-layout]:not([desktop-layout]))
      .genericList
      tr.table
      td.status {
      align-self: start;
      grid-column: 2;
      grid-row: 1;
      justify-self: end;
      order: 1;
      padding-block-start: 0;
    }

    :host([modern-layout]:not([desktop-layout])) .repoStatus {
      font-size: 11px;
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
      inset-block-start: calc(var(--repo-card-padding) + 2px);
      inset-inline-end: var(--repo-card-padding);
      margin: 0;
      pointer-events: none;
      position: absolute;
      z-index: 2;
    }

    :host([modern-layout]:not([desktop-layout]))
      .genericList
      tr.table:has(.repoNameLink:active)
      .repoChevron {
      color: var(--repo-list-accent);
    }

    /* Mobile description */

    :host([modern-layout]:not([desktop-layout]))
      .genericList
      tr.table
      td.description {
      color: var(--deemphasized-text-color);
      font-size: 12px;
      grid-column: 1 / -1;
      grid-row: var(--repo-card-description-row);
      line-height: 18px;
      order: 2;
      overflow-wrap: anywhere;
    }

    :host([modern-layout]:not([desktop-layout]))
      .genericList
      tr.table
      td.description[data-empty] {
      display: none;
    }

    /* Mobile navigation chips */

    :host([modern-layout]:not([desktop-layout]))
      .genericList
      tr.table
      td.repositoryBrowser {
      align-self: center;
      grid-column: 1 / -1;
      grid-row: var(--repo-card-actions-row);
      order: 3;
    }

    :host([modern-layout]:not([desktop-layout])) .mobileActionRow,
    :host([modern-layout]:not([desktop-layout])) .mobileChangeActions {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: var(--list-action-gap);
      min-width: 0;
      max-width: 100%;
    }

    /* Keep the two change actions together when the browser links wrap. */
    :host([modern-layout]:not([desktop-layout])) .mobileChangeActions {
      flex: 0 1 auto;
    }

    :host([modern-layout]:not([desktop-layout]))
      .genericList
      tr.table
      td.changesLink,
    :host([modern-layout]:not([desktop-layout]))
      .genericList
      tr.table
      td.actions {
      display: none;
    }

    :host([modern-layout]:not([desktop-layout])) .desktopBrowserLinks {
      display: none;
    }

    :host([modern-layout]:not([desktop-layout])) .mobileRepositoryChips {
      display: flex;
      flex: 0 1 auto;
      position: static;
    }

    :host([modern-layout]:not([desktop-layout])) .repositoryChips {
      align-items: center;
      flex-wrap: wrap;
      gap: var(--list-action-gap) 4px;
      max-width: 100%;
      min-width: 0;
      padding-block: 0;
    }

    :host([modern-layout]:not([desktop-layout])) .repositoryChip {
      --md-assist-chip-container-height: 32px;
      --md-assist-chip-container-shape: 8px;
      --md-assist-chip-label-text-size: 11px;
      --md-assist-chip-icon-size: 14px;
      --md-assist-chip-icon-label-space: 3px;
      --md-assist-chip-leading-space: 4px;
      --md-assist-chip-trailing-space: 4px;
      --md-assist-chip-with-leading-icon-leading-space: 4px;

      box-shadow: var(--repo-list-shadow);
      cursor: pointer;
      flex: 0 0 auto;
      max-width: 100%;
      min-width: 0;
      position: relative;
      z-index: 2;
    }

    :host([modern-layout]:not([desktop-layout])) .repositoryChip gr-icon {
      --gr-icon-size: 14px;
    }

    :host([modern-layout]:not([desktop-layout])) .repositoryChip img,
    :host([modern-layout]:not([desktop-layout])) .repositoryChip .branchIcon {
      height: 14px;
      width: 14px;
    }

    /* Mobile Create Change button */

    /*
         * The wrapper prevents disabled button taps from
         * falling through to the stretched repository link.
         */
    :host([modern-layout]:not([desktop-layout])) .createChangeAction {
      cursor: default;
      display: inline-flex;
      flex: 0 0 auto;
      max-width: 100%;
      pointer-events: auto;
      position: relative;
      z-index: 2;
    }

    :host([modern-layout]:not([desktop-layout])) .createChangeButton {
      --md-outlined-button-container-height: 32px;
      --md-outlined-button-label-text-size: 11px;
      --md-outlined-button-container-shape: 8px;
      --md-outlined-button-icon-size: 14px;
      --md-outlined-button-leading-space: 6px;
      --md-outlined-button-trailing-space: 6px;
      --md-outlined-button-with-icon-leading-space: 6px;

      cursor: pointer;
      display: inline-flex;
      max-width: 100%;
      min-width: max-content;
    }

    :host([modern-layout]:not([desktop-layout]))
      .createChangeButton
      .branchIcon {
      height: 14px;
      width: 14px;
    }

    :host([modern-layout]:not([desktop-layout]))
      .createChangeButton:not([disabled]) {
      --repo-action-text: var(--primary-button-text-color, white);
      --md-outlined-button-outline-color: transparent;
      --md-outlined-button-hover-outline-color: transparent;
      --md-outlined-button-focus-outline-color: var(--repo-action-text);
      --md-outlined-button-pressed-outline-color: transparent;
      --md-outlined-button-label-text-color: var(--repo-action-text);
      --md-outlined-button-hover-label-text-color: var(--repo-action-text);
      --md-outlined-button-focus-label-text-color: var(--repo-action-text);
      --md-outlined-button-pressed-label-text-color: var(--repo-action-text);
      --md-outlined-button-icon-color: var(--repo-action-text);
      --md-outlined-button-hover-icon-color: var(--repo-action-text);
      --md-outlined-button-focus-icon-color: var(--repo-action-text);
      --md-outlined-button-pressed-icon-color: var(--repo-action-text);
      --md-outlined-button-hover-state-layer-color: var(--repo-action-text);
      --md-outlined-button-pressed-state-layer-color: var(--repo-action-text);

      background-color: var(--primary-button-background-color);
      box-shadow: none;
      color: var(--repo-action-text);
    }

    :host([modern-layout]:not([desktop-layout]))
      .createChangeButton:not([disabled])
      .branchIcon {
      color: var(--repo-action-text);
    }

    :host([modern-layout]:not([desktop-layout])) .createChangeButton[disabled] {
      cursor: default;
    }

    /* Mobile loading and empty states */

    :host([modern-layout]:not([desktop-layout]))
      .genericList
      .loadingMsg.loading,
    :host([modern-layout]:not([desktop-layout])) .genericList .emptyRow,
    :host([modern-layout]:not([desktop-layout])) .genericList .loadingMsg td,
    :host([modern-layout]:not([desktop-layout])) .genericList .emptyRow td {
      display: block;
    }

    :host([modern-layout]:not([desktop-layout])) #repoBranchPicker {
      height: 90vh;
    }

    /* Narrow mobile layout */

    :host([modern-layout]:not([desktop-layout])[narrow-layout]) {
      --repo-list-inline-padding: 8px;
    }

    :host([modern-layout]:not([desktop-layout])[narrow-layout])
      #createChangeButton {
      --md-outlined-button-label-text-size: 11px;
      --md-outlined-button-leading-space: 8px;
      --md-outlined-button-trailing-space: 8px;
      --md-outlined-button-with-icon-leading-space: 8px;
    }

    :host([modern-layout]:not([desktop-layout])[narrow-layout])
      .genericList
      tr.table {
      --repo-card-icon-size: 28px;
      --repo-card-icon-gap: 6px;
      --repo-card-padding: 6px;
      column-gap: 6px;
    }

    /* Exceptionally narrow mobile layout */

    :host([modern-layout]:not([desktop-layout])[very-narrow-layout])
      .genericList
      tr.table {
      --repo-card-actions-row: 4;
    }

    :host([modern-layout]:not([desktop-layout])[very-narrow-layout])
      .genericList
      tr.table:has(td.description[data-empty]) {
      --repo-card-actions-row: 3;
    }

    :host([modern-layout]:not([desktop-layout])[very-narrow-layout])
      .genericList
      tr.table
      td.name {
      grid-column: 1 / 3;
      grid-row: 1;
    }

    :host([modern-layout]:not([desktop-layout])[very-narrow-layout])
      .genericList
      tr.table
      td.status {
      grid-column: 1 / 3;
      grid-row: 3;
      justify-self: start;
      padding-inline-start: var(--repo-card-text-inset);
    }

    :host([modern-layout]:not([desktop-layout])[very-narrow-layout])
      .genericList
      tr.table:has(td.description[data-empty])
      td.status {
      grid-row: 2;
    }

    /*
         * Input capability and accessibility media queries
         * remain safe to use for non-width-related styling.
         */
    @media (hover: hover) and (pointer: fine) {
      :host([modern-layout]:not([desktop-layout]))
        .genericList
        tr.table:has(.repoNameLink:hover) {
        background-color: var(--repo-list-hover-surface);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      :host([modern-layout]) .genericList tr.table {
        transition: none;
      }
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
