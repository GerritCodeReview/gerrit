/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css} from 'lit';
import {adminDialogStyles} from '../../../styles/gr-admin-dialog-styles';
import {
  adminDetailPageHeadingStyles,
  adminPageHeadingDescriptionStyles,
  adminPageHeadingTitleStyles,
  adminPaletteStyles,
  adminStatusStyles,
} from '../../../styles/gr-admin-shared-styles';
import {
  adminListTableStyles,
  adminListToolbarStyles,
  adminMobileTableStyles,
  adminTableCellStyles,
  adminTableEmptyStyles,
  adminTableStyles,
} from '../../../styles/gr-admin-list-styles';

export const repoDetailListStyles = [
  adminPaletteStyles,
  adminStatusStyles,
  adminDialogStyles,
  css`
    :host([modern-layout]) {
      --ref-list-inline-padding: var(--admin-mobile-inset);
      --repo-list-inline-padding: var(--ref-list-inline-padding);
      /* Let the page scroll; clip only the rounded outer list surface. */
      --list-surface-overflow: clip;
      --list-content-overflow: visible;

      --ref-list-surface: var(--background-color-primary);
      --ref-list-divider: var(--admin-design-border);
      --ref-list-accent: var(--link-color);
      --ref-card-radius: var(--admin-card-radius);

      --ref-list-hover-surface: color-mix(
        in srgb,
        var(--ref-list-surface) 97%,
        var(--primary-text-color)
      );

      --ref-list-shadow: 0 1px 3px
        color-mix(in srgb, var(--primary-text-color) 12%, transparent);

      background-color: var(--admin-design-page);
      box-sizing: border-box;
      display: block;
      max-width: 100%;
      min-width: 0;
      padding: 0 var(--ref-list-inline-padding) 16px;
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

    #defaultBranchDialog .revisionEdit {
      display: grid;
      gap: 12px;
      min-width: 0;
      width: 100%;
    }
    #defaultBranchDialog md-outlined-text-field {
      --md-outlined-field-top-space: var(--admin-dialog-field-space);
      --md-outlined-field-bottom-space: var(--admin-dialog-field-space);
      --md-outlined-text-field-container-height: var(
        --admin-dialog-field-height
      );
      max-width: none;
      width: 100%;
      min-width: 0;
    }
    #defaultBranchDialog .revisionEditorActions {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      width: 100%;
    }
  `,
  adminDetailPageHeadingStyles,
  css`
    :host([modern-layout]) .headingIcon {
      color: var(--primary-text-color);
      display: block;
      flex-shrink: 0;
      grid-column: 1;
      grid-row: 1;
      --gr-icon-size: 24px;
      margin-block-start: 3px;
    }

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
    /* Shared table styles */
  `,
  adminTableStyles,
  adminTableCellStyles,
  css`
    /* Branch and tag names */

    :host([modern-layout]) .nameContent {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: 4px 8px;
      min-width: 0;
    }

    :host([modern-layout]) .refName {
      color: var(--primary-text-color);
      font-size: 14px;
      font-weight: var(--font-weight-medium);
      line-height: 22px;
      max-width: 100%;
      min-width: 0;
      overflow-wrap: anywhere;
      white-space: normal;
      word-break: normal;
    }

    :host([modern-layout]) a.refName {
      text-decoration: none;
    }

    :host([modern-layout]) a.refName:hover {
      text-decoration: underline;
    }

    :host([modern-layout]) a.refName:focus-visible {
      border-radius: 4px;
      outline: 2px solid var(--ref-list-accent);
      outline-offset: 2px;
    }

    /* Default branch indicator */

    :host([modern-layout]) .defaultBranchTooltip {
      display: inline-flex;
      flex: 0 0 auto;
      max-width: 100%;
    }

    /* Revision and copy button */

    :host([modern-layout]) .revisionContent {
      align-items: center;
      display: flex;
      gap: 8px;
      min-width: 0;
      width: 100%;
    }

    :host([modern-layout]) .revisionContent.symbolic {
      flex-wrap: wrap;
    }

    :host([modern-layout]) .revisionValue {
      color: var(--primary-text-color);
      display: block;
      flex: 0 1 auto;
      font-family: var(--monospace-font-family, monospace);
      font-size: 12px;
      font-weight: var(--font-weight-normal, 400);
      line-height: 20px;
      margin: 0;
      max-width: 100%;
      min-width: 0;
      overflow-wrap: anywhere;
      text-align: start;
      white-space: normal;
      word-break: normal;
    }

    :host([modern-layout]) .revisionCopy {
      --gr-copy-clipboard-icon-color: var(--deemphasized-text-color);

      align-items: center;
      display: inline-flex;
      flex: 0 0 auto;
      justify-content: center;
      margin: 0;
      min-height: 28px;
      min-width: 28px;
    }

    :host([modern-layout]) .revisionCopy:hover,
    :host([modern-layout]) .revisionCopy:focus-within {
      --gr-copy-clipboard-icon-color: var(--primary-text-color);
    }

    :host([modern-layout]) .fieldLabel {
      color: var(--deemphasized-text-color);
      display: none;
      font-size: 12px;
      font-weight: var(--font-weight-normal, 400);
      line-height: 18px;
    }

    :host([modern-layout]) .placeholder {
      color: var(--deemphasized-text-color);
    }

    /* Row action buttons */

    :host([modern-layout]) .rowAction {
      --row-action-color: var(--primary-text-color);
      --row-action-height: 36px;
      --gr-button-text-color: var(--row-action-color);
      --gr-button-padding: 0 10px;

      align-items: stretch;
      background-color: var(--ref-list-surface);
      border: 1px solid var(--ref-list-divider);
      border-radius: 8px;
      box-sizing: border-box;
      display: inline-flex;
      flex: 0 0 auto;
      font-size: 13px;
      justify-content: center;
      line-height: 20px;
      margin: 0;
      min-height: var(--row-action-height);
      vertical-align: middle;
      white-space: nowrap;
    }

    :host([modern-layout]) .rowAction::part(md-text-button) {
      --md-text-button-container-shape: 7px;
      --md-text-button-label-text-color: var(--row-action-color);
      --md-text-button-hover-label-text-color: var(--row-action-color);
      --md-text-button-focus-label-text-color: var(--row-action-color);
      --md-text-button-pressed-label-text-color: var(--row-action-color);
      --md-text-button-disabled-label-text-color: var(--disabled-foreground);
      --md-text-button-hover-state-layer-opacity: 0;

      background: transparent;
      border-radius: 7px;
      box-sizing: border-box;
      flex: 1 1 auto;
      min-height: calc(var(--row-action-height) - 2px);
      width: 100%;
    }

    :host([modern-layout])
      .rowAction:not([disabled]):hover::part(md-text-button) {
      background: color-mix(in srgb, var(--row-action-color) 9%, transparent);
    }

    :host([modern-layout]) .rowAction:focus-visible {
      outline: 2px solid var(--link-color);
      outline-offset: 2px;
    }

    :host([modern-layout]) .rowAction[disabled] {
      --row-action-color: var(--disabled-foreground);
    }

    :host([modern-layout]) .rowAction[disabled]::part(md-text-button) {
      background: transparent;
      cursor: default;
    }

    :host([modern-layout]) .rowAction[hidden] {
      display: none;
    }

    :host([modern-layout]) .rowActionContent {
      align-items: center;
      display: inline-flex;
      gap: 6px;
      justify-content: center;
    }

    :host([modern-layout]) .rowActionContent gr-icon {
      --gr-icon-size: 16px;
      flex: none;
      height: 16px;
      width: 16px;
    }

    :host([modern-layout]) .editBtn,
    :host([modern-layout]) .deleteButton {
      --gr-button-padding: 0 8px;
      --md-text-button-label-text-size: 12px;

      font-size: 12px;
    }

    :host([modern-layout]) .editBtn .rowActionContent,
    :host([modern-layout]) .deleteButton .rowActionContent {
      gap: 4px;
    }

    :host([modern-layout]) .editBtn {
      min-width: 56px;
    }

    :host([modern-layout]) .deleteButton {
      --row-action-color: var(--error-text-color, #b3261e);
    }

    :host([modern-layout]) .deleteButton gr-icon {
      --gr-icon-color: var(--row-action-color);
      color: var(--row-action-color);
    }

    :host([modern-layout]) .deleteButton:not([disabled]):hover {
      border-color: color-mix(
        in srgb,
        var(--row-action-color) 40%,
        var(--ref-list-divider)
      );
    }

    :host([modern-layout]) .deleteButton:not(.show) {
      display: none;
    }

    :host([modern-layout]) .saveBtn {
      --row-action-color: var(--ref-list-accent);
    }

    /* HEAD revision editor */

    :host([modern-layout]) .revisionEdit {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: var(--spacing-s);
      min-width: 0;
      width: 100%;
    }

    :host([modern-layout]) .revisionEdit md-outlined-text-field {
      --md-outlined-text-field-container-shape: 8px;

      --md-outlined-text-field-outline-color: var(--ref-list-divider);

      --md-outlined-text-field-focus-outline-color: var(--ref-list-accent);

      --md-outlined-text-field-input-text-color: var(--primary-text-color);

      --md-outlined-text-field-input-text-font: var(--font-family);

      --md-outlined-text-field-input-text-size: 13px;
      --md-outlined-text-field-input-text-line-height: 20px;

      --md-outlined-field-top-space: 10px;
      --md-outlined-field-bottom-space: 10px;

      background-color: var(--ref-list-surface);
      border-radius: 8px;
      box-sizing: border-box;
      flex: 1 1 140px;
      max-width: 260px;
      min-width: 0;
      width: 100%;
    }

    :host([modern-layout]) .revisionEditorActions {
      align-items: center;
      display: flex;
      flex: 0 0 auto;
      flex-wrap: wrap;
      gap: var(--spacing-s);
      min-width: 0;
    }

    /* Tag messages and tagger information */

    :host([modern-layout]) .messageText {
      color: var(--primary-text-color);
      font-size: 13px;
      line-height: 20px;
      margin: 0;
      min-width: 0;
      overflow-wrap: anywhere;
      white-space: pre-wrap;
    }

    :host([modern-layout]) .taggerDetails {
      align-items: flex-start;
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 0;
      overflow-wrap: anywhere;
    }

    :host([modern-layout]) .taggerDetails gr-account-label {
      max-width: 100%;
      min-width: 0;
    }

    :host([modern-layout]) .taggerDate {
      color: var(--deemphasized-text-color);
      font-size: 12px;
      line-height: 18px;
      max-width: 100%;
      overflow-wrap: anywhere;
    }

    /* Repository browser chips */

    :host([modern-layout]) .repositoryChips {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      max-width: 100%;
      min-width: 0;
    }

    :host([modern-layout]) .repositoryChips gr-tooltip-content {
      align-items: center;
      display: inline-flex;
      flex: 0 1 auto;
      max-width: 100%;
      min-width: 0;
    }

    :host([modern-layout]) .repositoryChip {
      --md-assist-chip-container-height: 30px;
      --md-assist-chip-container-shape: 7px;

      --md-assist-chip-outline-color: var(--ref-list-divider);

      --md-assist-chip-focus-outline-color: var(--ref-list-accent);

      --md-assist-chip-label-text-color: var(--primary-text-color);

      --md-assist-chip-hover-label-text-color: var(--primary-text-color);

      --md-assist-chip-focus-label-text-color: var(--primary-text-color);

      --md-assist-chip-pressed-label-text-color: var(--primary-text-color);

      --md-assist-chip-leading-icon-color: var(--primary-text-color);

      --md-assist-chip-hover-leading-icon-color: var(--primary-text-color);

      --md-assist-chip-focus-leading-icon-color: var(--primary-text-color);

      --md-assist-chip-pressed-leading-icon-color: var(--primary-text-color);

      --md-assist-chip-hover-state-layer-color: var(--primary-text-color);

      --md-assist-chip-pressed-state-layer-color: var(--primary-text-color);

      --md-assist-chip-label-text-font: var(--font-family);
      --md-assist-chip-label-text-size: 12px;

      --md-assist-chip-label-text-weight: var(--font-weight-medium);

      --md-assist-chip-label-text-line-height: 18px;

      --md-assist-chip-icon-size: 18px;
      --md-assist-chip-icon-label-space: 6px;
      --md-assist-chip-leading-space: 10px;
      --md-assist-chip-trailing-space: 10px;
      --md-assist-chip-with-leading-icon-leading-space: 8px;

      --md-sys-color-secondary: var(--primary-text-color);

      background-color: var(--ref-list-surface);
      border-radius: 7px;
      box-sizing: border-box;
      flex: 0 1 auto;
      max-width: 100%;
      min-width: 0;
    }

    :host([modern-layout]) .repositoryChip gr-icon,
    :host([modern-layout]) .repositoryChip img {
      display: block;
      flex: none;
      height: var(--md-assist-chip-icon-size);
      /* Keep the gap even when local styles override the slot margin. */
      margin-inline-end: var(--md-assist-chip-icon-label-space);
      width: var(--md-assist-chip-icon-size);
    }

    :host([modern-layout]) .repositoryChip gr-icon {
      --gr-icon-size: var(--md-assist-chip-icon-size);

      color: var(--primary-text-color);
    }

    :host([modern-layout]) .repositoryChip img {
      object-fit: contain;
    }

    /* Loading and empty states */
  `,
  adminTableEmptyStyles,
  css`
    /*
         * Mobile layout.
         *
         * Width-dependent styling uses the attributes
         * supplied by ViewportLayoutController.
         */
  `,
  adminMobileTableStyles,
  css`
    :host([modern-layout]:not([desktop-layout])) .genericList thead {
      display: none;
    }

    /* Mobile branch and tag cards */

    :host([modern-layout]:not([desktop-layout])) .genericList tr.table {
      background-color: var(--ref-list-surface);
      border: 1px solid var(--admin-mobile-card-border);
      border-radius: var(--ref-card-radius);
      box-shadow: var(--admin-mobile-card-shadow);
      box-sizing: border-box;
      column-gap: 10px;
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      margin-block-end: var(--list-card-gap);
      max-width: 100%;
      min-width: 0;
      padding: var(--list-card-padding);
      row-gap: 6px;
      width: 100%;
    }

    :host([modern-layout]:not([desktop-layout]))
      .genericList
      tr.table:last-child {
      margin-block-end: 0;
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

    /* Mobile card name */

    :host([modern-layout]:not([desktop-layout])) .genericList tr.table td.name {
      grid-column: 1 / -1;
    }

    :host([modern-layout]:not([desktop-layout])) .refName {
      font-size: 15px;
      line-height: 22px;
    }

    :host([modern-layout]:not([desktop-layout])) .nameContent {
      gap: 4px 8px;
    }

    /* Mobile revision information */

    :host([modern-layout]:not([desktop-layout]))
      .genericList
      tr.table
      td.revision {
      display: grid;
      gap: 4px;
      grid-column: 1 / -1;
      grid-template-columns: minmax(0, 1fr);
    }

    :host([modern-layout]:not([desktop-layout])) .fieldLabel {
      display: block;
    }

    :host([modern-layout]:not([desktop-layout])) .revisionContent {
      gap: 6px;
    }

    :host([modern-layout]:not([desktop-layout])) .revisionValue {
      font-size: 12px;
      line-height: 18px;
      overflow-wrap: anywhere;
    }

    :host([modern-layout]:not([desktop-layout])) .revisionCopy {
      min-height: 32px;
      min-width: 32px;
    }

    /*
         * HEAD uses a compact revision row because it
         * contains a branch name rather than a commit hash.
         */

    :host([modern-layout]:not([desktop-layout]))
      .genericList
      tr.table
      td.symbolicRevision:not(.editing) {
      align-items: center;
      column-gap: 10px;
      grid-template-columns: 64px minmax(0, 1fr);
    }

    /* Mobile HEAD editor */

    :host([modern-layout]:not([desktop-layout])) .revisionEdit {
      align-items: stretch;
      flex-direction: column;
    }

    :host([modern-layout]:not([desktop-layout]))
      .revisionEdit
      md-outlined-text-field {
      flex: 0 0 auto;
      max-width: none;
      width: 100%;
    }

    :host([modern-layout]:not([desktop-layout])) .revisionEditorActions {
      justify-content: flex-end;
    }

    /* Mobile tag fields */

    :host([modern-layout]:not([desktop-layout]))
      .genericList
      tr.table
      td.message,
    :host([modern-layout]:not([desktop-layout]))
      .genericList
      tr.table
      td.tagger {
      display: grid;
      gap: 4px;
      grid-column: 1 / -1;
      grid-template-columns: minmax(0, 1fr);
    }

    :host([modern-layout]:not([desktop-layout]))
      .genericList
      tr.table
      td.message[data-empty],
    :host([modern-layout]:not([desktop-layout]))
      .genericList
      tr.table
      td.tagger[data-empty] {
      display: none;
    }

    :host([modern-layout]:not([desktop-layout])) .messageText {
      color: var(--deemphasized-text-color);
      font-size: 12px;
      line-height: 18px;
    }

    :host([modern-layout]:not([desktop-layout])) .taggerDetails {
      align-items: center;
      flex-direction: row;
      flex-wrap: wrap;
      gap: 4px 8px;
    }

    /* Mobile repository browser */

    :host([modern-layout]:not([desktop-layout]))
      .genericList
      tr.table
      td.repositoryBrowser {
      align-self: center;
      grid-column: 1;
    }

    :host([modern-layout]:not([desktop-layout]))
      .genericList
      tr.table
      td.repositoryBrowser[data-empty] {
      display: none;
    }

    :host([modern-layout]:not([desktop-layout]))
      .genericList
      tr.table:not([data-deletable])
      td.repositoryBrowser {
      grid-column: 1 / -1;
    }

    :host([modern-layout]:not([desktop-layout])) .repositoryChips {
      gap: 8px 6px;
      padding-block: 4px;
    }

    :host([modern-layout]:not([desktop-layout])) .repositoryChip {
      --md-assist-chip-container-height: 36px;
      --md-assist-chip-label-text-size: 12px;
      --md-assist-chip-leading-space: 8px;
      --md-assist-chip-trailing-space: 8px;
    }

    /* Mobile Delete button */

    :host([modern-layout]:not([desktop-layout]))
      .genericList
      tr.table
      td.delete {
      align-self: center;
      grid-column: 2;
      justify-self: end;
    }

    :host([modern-layout]:not([desktop-layout]))
      .genericList
      tr.table
      td.delete[data-empty] {
      display: none;
    }

    :host([modern-layout]:not([desktop-layout])) .rowAction {
      --row-action-height: 44px;
    }

    :host([modern-layout]:not([desktop-layout])) .editBtn,
    :host([modern-layout]:not([desktop-layout])) .deleteButton {
      --row-action-height: 36px;
    }

    /*
         * Place the divider above the actions, rather
         * than between revision and tag metadata.
         */

    :host([modern-layout]:not([desktop-layout])) .cardDivider {
      background-color: var(--ref-list-divider);
      display: block;
      grid-column: 1 / -1;
      height: 1px;
      margin-block-start: 2px;
      width: 100%;
    }

    /* Mobile loading and empty states */

    :host([modern-layout]:not([desktop-layout])) .genericList .loadingMsg,
    :host([modern-layout]:not([desktop-layout])) .genericList .emptyRow,
    :host([modern-layout]:not([desktop-layout])) .genericList .loadingMsg td,
    :host([modern-layout]:not([desktop-layout])) .genericList .emptyRow td {
      display: block;
    }

    :host([modern-layout]:not([desktop-layout])) .genericList .emptyRow {
      background-color: var(--ref-list-surface);
      border: 1px solid var(--ref-list-divider);
      border-radius: var(--ref-card-radius);
      box-shadow: var(--ref-list-shadow);
    }

    /* Narrow mobile layout */

    :host([modern-layout][narrow-layout]) {
      --ref-list-inline-padding: var(--admin-mobile-inset);
    }

    :host([modern-layout][narrow-layout]) .genericList tr.table {
      column-gap: 8px;
      padding: var(--list-card-padding);
      row-gap: 6px;
    }

    :host([modern-layout][narrow-layout]) .repositoryChip {
      --md-assist-chip-label-text-size: 11px;
      --md-assist-chip-leading-space: 7px;
      --md-assist-chip-trailing-space: 7px;
    }

    /* Exceptionally narrow mobile layout */

    :host([modern-layout][very-narrow-layout])
      .genericList
      tr.table
      td.repositoryBrowser {
      grid-column: 1 / -1;
    }

    :host([modern-layout][very-narrow-layout]) .genericList tr.table td.delete {
      grid-column: 1 / -1;
    }

    :host([modern-layout][very-narrow-layout])
      .genericList
      tr.table
      td.symbolicRevision:not(.editing) {
      grid-template-columns: minmax(0, 1fr);
    }

    /* Desktop layout */

    :host([modern-layout][desktop-layout]) .rowAction {
      --row-action-height: 32px;
    }

    :host([modern-layout][desktop-layout]) .editBtn,
    :host([modern-layout][desktop-layout]) .deleteButton {
      --row-action-height: 28px;
    }

    :host([modern-layout][desktop-layout]) {
      --ref-list-inline-padding: var(--admin-desktop-list-inset);

      padding: var(--admin-desktop-page-top) var(--ref-list-inline-padding) 24px;
    }

    /* Desktop heading */

    :host([modern-layout][desktop-layout]) .pageHeading {
      column-gap: var(--spacing-m);
    }

    :host([modern-layout][desktop-layout]) .headingIcon {
      --gr-icon-size: 28px;
    }

    :host([modern-layout][desktop-layout]) .pageHeading h1 {
      font-size: var(--admin-page-title-font-size);
      line-height: var(--admin-page-title-line-height);
    }

    :host([modern-layout][desktop-layout]) .pageHeading p {
      font-size: var(--admin-page-subtitle-font-size);
      line-height: var(--admin-page-subtitle-line-height);
    }

    /* Desktop table */
  `,
  css`
    :host([modern-layout][desktop-layout]) .genericList tr.table:hover {
      background-color: var(--ref-list-hover-surface);
    }

    /* Desktop branch column widths */

    :host([modern-layout][desktop-layout]) .genericList.branches th.name {
      width: 23%;
    }

    :host([modern-layout][desktop-layout]) .genericList.branches th.revision {
      width: 42%;
    }

    /*
         * Repository browser receives the remaining width.
         *
         * This allows multiple browser chips to appear
         * side by side instead of creating oversized rows.
         */

    :host([modern-layout][desktop-layout])
      .genericList.branches
      th.repositoryBrowser {
      width: auto;
    }

    /* Desktop tag column widths */

    :host([modern-layout][desktop-layout]) .genericList.tags th.name {
      width: 11%;
    }

    :host([modern-layout][desktop-layout]) .genericList.tags th.revision {
      width: 29%;
    }

    :host([modern-layout][desktop-layout]) .genericList.tags th.message {
      width: 13%;
    }

    :host([modern-layout][desktop-layout]) .genericList.tags th.tagger {
      width: 12%;
    }

    /*
         * Leave the remaining width available to the
         * repository browser column.
         */

    :host([modern-layout][desktop-layout])
      .genericList.tags
      th.repositoryBrowser {
      width: auto;
    }

    :host([modern-layout][desktop-layout]) .genericList th.delete {
      width: 108px;
    }

    /* Desktop repository browser */

    :host([modern-layout][desktop-layout]) .repositoryChips {
      align-items: center;
      flex-direction: row;
      flex-wrap: wrap;
      gap: 6px;
      padding: 0;
    }

    /* Desktop Delete button */

    :host([modern-layout][desktop-layout]) .genericList td.delete {
      padding-inline-end: 16px;
      text-align: end;
      vertical-align: middle;
    }

    :host([modern-layout][desktop-layout]) .deleteButton {
      display: inline-flex;
      margin: 0;
      vertical-align: middle;
    }

    :host([modern-layout][desktop-layout]) .deleteButton[hidden] {
      display: none;
    }

    :host([modern-layout][desktop-layout]) .cardDivider {
      display: none;
    }

    /* Desktop loading and empty states */

    :host([modern-layout][desktop-layout]) .genericList .loadingMsg td,
    :host([modern-layout][desktop-layout]) .genericList .emptyRow td {
      padding: 32px 16px;
      text-align: center;
    }

    /* Compact desktop layout */

    :host([modern-layout][compact-desktop-layout]) {
      --ref-list-inline-padding: var(--admin-desktop-list-inset);
    }

    :host([modern-layout][compact-desktop-layout]) .pageHeading h1 {
      font-size: var(--admin-page-title-font-size);
    }

    :host([modern-layout][compact-desktop-layout]) .genericList th.delete {
      width: 92px;
    }

    :host([modern-layout][compact-desktop-layout]) .repositoryChip {
      --md-assist-chip-label-text-size: 11px;
      --md-assist-chip-leading-space: 8px;
      --md-assist-chip-trailing-space: 8px;
    }

    :host([modern-layout][compact-desktop-layout]) .repositoryChips {
      gap: 4px;
    }
  `,
  css`
    :host([modern-layout]) .referenceIcon {
      --gr-icon-size: 18px;
      color: var(--ref-list-accent);
      flex: none;
    }
    :host([modern-layout][desktop-layout]) .referenceIcon {
      display: none;
    }
  `,
  adminListTableStyles,
  adminListToolbarStyles,
];

export const repoDetailListLegacyStyles = css`
  :host(:not([modern-layout])) .tags td.name {
    min-width: 25em;
  }
  :host(:not([modern-layout])) td.name,
  :host(:not([modern-layout])) td.revision,
  :host(:not([modern-layout])) td.message {
    overflow-wrap: anywhere;
  }
  :host(:not([modern-layout])) td.revision.tags {
    width: 27em;
  }
  :host(:not([modern-layout])) td.message,
  :host(:not([modern-layout])) td.tagger {
    max-width: 15em;
  }
  :host(:not([modern-layout])) .editing .editItem {
    display: inherit;
  }
  :host(:not([modern-layout])) .editItem,
  :host(:not([modern-layout])) .editing .editBtn,
  :host(:not([modern-layout])) .canEdit .revisionNoEditing,
  :host(:not([modern-layout])) .editing .revisionWithEditing,
  :host(:not([modern-layout])) .revisionEdit,
  :host(:not([modern-layout])) .hideItem {
    display: none;
  }
  :host(:not([modern-layout])) .revisionEdit gr-button {
    margin-left: var(--spacing-m);
  }
  :host(:not([modern-layout])) .editBtn {
    margin-left: var(--spacing-l);
  }
  :host(:not([modern-layout])) .canEdit .revisionEdit {
    align-items: center;
    display: flex;
  }
  :host(:not([modern-layout])) .deleteButton:not(.show) {
    display: none;
  }
  :host(:not([modern-layout])) .tagger.hide {
    display: none;
  }
`;
