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
    :host {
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
    .headingIcon {
      color: var(--primary-text-color);
      display: block;
      flex-shrink: 0;
      grid-column: 1;
      grid-row: 1;
      --gr-icon-size: 24px;
      margin-block-start: 3px;
    }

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
    /* Shared table styles */
  `,
  adminTableStyles,
  adminTableCellStyles,
  css`
    /* Branch and tag names */

    .nameContent {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: 4px 8px;
      min-width: 0;
    }

    .refName {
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

    a.refName {
      text-decoration: none;
    }

    a.refName:hover {
      text-decoration: underline;
    }

    a.refName:focus-visible {
      border-radius: 4px;
      outline: 2px solid var(--ref-list-accent);
      outline-offset: 2px;
    }

    /* Default branch indicator */

    .defaultBranchTooltip {
      display: inline-flex;
      flex: 0 0 auto;
      max-width: 100%;
    }

    /* Revision and copy button */

    .revisionContent {
      align-items: center;
      display: flex;
      gap: 8px;
      min-width: 0;
      width: 100%;
    }

    .revisionContent.symbolic {
      flex-wrap: wrap;
    }

    .revisionValue {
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

    .revisionCopy {
      --gr-copy-clipboard-icon-color: var(--deemphasized-text-color);

      align-items: center;
      display: inline-flex;
      flex: 0 0 auto;
      justify-content: center;
      margin: 0;
      min-height: 28px;
      min-width: 28px;
    }

    .revisionCopy:hover,
    .revisionCopy:focus-within {
      --gr-copy-clipboard-icon-color: var(--primary-text-color);
    }

    .fieldLabel {
      color: var(--deemphasized-text-color);
      display: none;
      font-size: 12px;
      font-weight: var(--font-weight-normal, 400);
      line-height: 18px;
    }

    .placeholder {
      color: var(--deemphasized-text-color);
    }

    /* Row action buttons */

    .rowAction {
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

    .rowAction::part(md-text-button) {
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

    .rowAction:not([disabled]):hover::part(md-text-button) {
      background: color-mix(in srgb, var(--row-action-color) 9%, transparent);
    }

    .rowAction:focus-visible {
      outline: 2px solid var(--link-color);
      outline-offset: 2px;
    }

    .rowAction[disabled] {
      --row-action-color: var(--disabled-foreground);
    }

    .rowAction[disabled]::part(md-text-button) {
      background: transparent;
      cursor: default;
    }

    .rowAction[hidden] {
      display: none;
    }

    .rowActionContent {
      align-items: center;
      display: inline-flex;
      gap: 6px;
      justify-content: center;
    }

    .rowActionContent gr-icon {
      --gr-icon-size: 16px;
      flex: none;
      height: 16px;
      width: 16px;
    }

    .editBtn,
    .deleteButton {
      --gr-button-padding: 0 8px;
      --md-text-button-label-text-size: 12px;

      font-size: 12px;
    }

    .editBtn .rowActionContent,
    .deleteButton .rowActionContent {
      gap: 4px;
    }

    .editBtn {
      min-width: 56px;
    }

    .deleteButton {
      --row-action-color: var(--error-text-color, #b3261e);
    }

    .deleteButton gr-icon {
      --gr-icon-color: var(--row-action-color);
      color: var(--row-action-color);
    }

    .deleteButton:not([disabled]):hover {
      border-color: color-mix(
        in srgb,
        var(--row-action-color) 40%,
        var(--ref-list-divider)
      );
    }

    .deleteButton:not(.show) {
      display: none;
    }

    .saveBtn {
      --row-action-color: var(--ref-list-accent);
    }

    /* HEAD revision editor */

    .revisionEdit {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: var(--spacing-s);
      min-width: 0;
      width: 100%;
    }

    .revisionEdit md-outlined-text-field {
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

    .revisionEditorActions {
      align-items: center;
      display: flex;
      flex: 0 0 auto;
      flex-wrap: wrap;
      gap: var(--spacing-s);
      min-width: 0;
    }

    /* Tag messages and tagger information */

    .messageText {
      color: var(--primary-text-color);
      font-size: 13px;
      line-height: 20px;
      margin: 0;
      min-width: 0;
      overflow-wrap: anywhere;
      white-space: pre-wrap;
    }

    .taggerDetails {
      align-items: flex-start;
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 0;
      overflow-wrap: anywhere;
    }

    .taggerDetails gr-account-label {
      max-width: 100%;
      min-width: 0;
    }

    .taggerDate {
      color: var(--deemphasized-text-color);
      font-size: 12px;
      line-height: 18px;
      max-width: 100%;
      overflow-wrap: anywhere;
    }

    /* Repository browser chips */

    .repositoryChips {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      max-width: 100%;
      min-width: 0;
    }

    .repositoryChips gr-tooltip-content {
      align-items: center;
      display: inline-flex;
      flex: 0 1 auto;
      max-width: 100%;
      min-width: 0;
    }

    .repositoryChip {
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

    .repositoryChip gr-icon,
    .repositoryChip img {
      display: block;
      flex: none;
      height: var(--md-assist-chip-icon-size);
      /* Keep the gap even when local styles override the slot margin. */
      margin-inline-end: var(--md-assist-chip-icon-label-space);
      width: var(--md-assist-chip-icon-size);
    }

    .repositoryChip gr-icon {
      --gr-icon-size: var(--md-assist-chip-icon-size);

      color: var(--primary-text-color);
    }

    .repositoryChip img {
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
    :host(:not([desktop-layout])) .genericList thead {
      display: none;
    }

    /* Mobile branch and tag cards */

    :host(:not([desktop-layout])) .genericList tr.table {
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

    :host(:not([desktop-layout])) .genericList tr.table:last-child {
      margin-block-end: 0;
    }

    :host(:not([desktop-layout])) .genericList tr.table td {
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

    :host(:not([desktop-layout])) .genericList tr.table td.name {
      grid-column: 1 / -1;
    }

    :host(:not([desktop-layout])) .refName {
      font-size: var(--admin-mobile-card-title-font-size);
      line-height: var(--admin-mobile-card-title-line-height);
    }

    :host(:not([desktop-layout])) .nameContent {
      gap: 4px 8px;
    }

    /* Mobile revision information */

    :host(:not([desktop-layout])) .genericList tr.table td.revision {
      display: grid;
      gap: 4px;
      grid-column: 1 / -1;
      grid-template-columns: minmax(0, 1fr);
    }

    :host(:not([desktop-layout])) .fieldLabel {
      display: block;
    }

    :host(:not([desktop-layout])) .revisionContent {
      gap: 6px;
    }

    :host(:not([desktop-layout])) .revisionValue {
      font-size: 12px;
      line-height: 18px;
      overflow-wrap: anywhere;
    }

    :host(:not([desktop-layout])) .revisionCopy {
      min-height: 32px;
      min-width: 32px;
    }

    /*
         * HEAD uses a compact revision row because it
         * contains a branch name rather than a commit hash.
         */

    :host(:not([desktop-layout]))
      .genericList
      tr.table
      td.symbolicRevision:not(.editing) {
      align-items: center;
      column-gap: 10px;
      grid-template-columns: 64px minmax(0, 1fr);
    }

    /* Mobile HEAD editor */

    :host(:not([desktop-layout])) .revisionEdit {
      align-items: stretch;
      flex-direction: column;
    }

    :host(:not([desktop-layout])) .revisionEdit md-outlined-text-field {
      flex: 0 0 auto;
      max-width: none;
      width: 100%;
    }

    :host(:not([desktop-layout])) .revisionEditorActions {
      justify-content: flex-end;
    }

    /* Mobile tag fields */

    :host(:not([desktop-layout])) .genericList tr.table td.message,
    :host(:not([desktop-layout])) .genericList tr.table td.tagger {
      display: grid;
      gap: 4px;
      grid-column: 1 / -1;
      grid-template-columns: minmax(0, 1fr);
    }

    :host(:not([desktop-layout])) .genericList tr.table td.message[data-empty],
    :host(:not([desktop-layout])) .genericList tr.table td.tagger[data-empty] {
      display: none;
    }

    :host(:not([desktop-layout])) .messageText {
      color: var(--deemphasized-text-color);
      font-size: 12px;
      line-height: 18px;
    }

    :host(:not([desktop-layout])) .taggerDetails {
      align-items: center;
      flex-direction: row;
      flex-wrap: wrap;
      gap: 4px 8px;
    }

    /* Mobile repository browser */

    :host(:not([desktop-layout])) .genericList tr.table td.repositoryBrowser {
      align-self: center;
      grid-column: 1;
    }

    :host(:not([desktop-layout]))
      .genericList
      tr.table
      td.repositoryBrowser[data-empty] {
      display: none;
    }

    :host(:not([desktop-layout]))
      .genericList
      tr.table:not([data-deletable])
      td.repositoryBrowser {
      grid-column: 1 / -1;
    }

    :host(:not([desktop-layout])) .repositoryChips {
      gap: 8px 6px;
      padding-block: 4px;
    }

    :host(:not([desktop-layout])) .repositoryChip {
      --md-assist-chip-container-height: 36px;
      --md-assist-chip-label-text-size: 12px;
      --md-assist-chip-leading-space: 8px;
      --md-assist-chip-trailing-space: 8px;
    }

    /* Mobile Delete button */

    :host(:not([desktop-layout])) .genericList tr.table td.delete {
      align-self: center;
      grid-column: 2;
      justify-self: end;
    }

    :host(:not([desktop-layout])) .genericList tr.table td.delete[data-empty] {
      display: none;
    }

    :host(:not([desktop-layout])) .rowAction {
      --row-action-height: 44px;
    }

    :host(:not([desktop-layout])) .editBtn,
    :host(:not([desktop-layout])) .deleteButton {
      --row-action-height: 36px;
    }

    /*
         * Place the divider above the actions, rather
         * than between revision and tag metadata.
         */

    :host(:not([desktop-layout])) .cardDivider {
      background-color: var(--ref-list-divider);
      display: block;
      grid-column: 1 / -1;
      height: 1px;
      margin-block-start: 2px;
      width: 100%;
    }

    /* Mobile loading and empty states */

    :host(:not([desktop-layout])) .genericList .loadingMsg,
    :host(:not([desktop-layout])) .genericList .emptyRow,
    :host(:not([desktop-layout])) .genericList .loadingMsg td,
    :host(:not([desktop-layout])) .genericList .emptyRow td {
      display: block;
    }

    :host(:not([desktop-layout])) .genericList .emptyRow {
      background-color: var(--ref-list-surface);
      border: 1px solid var(--ref-list-divider);
      border-radius: var(--ref-card-radius);
      box-shadow: var(--ref-list-shadow);
    }

    /* Narrow mobile layout */

    :host([narrow-layout]) {
      --ref-list-inline-padding: var(--admin-mobile-inset);
    }

    :host([narrow-layout]) .genericList tr.table {
      column-gap: 8px;
      padding: var(--list-card-padding);
      row-gap: 6px;
    }

    :host([narrow-layout]) .repositoryChip {
      --md-assist-chip-label-text-size: 11px;
      --md-assist-chip-leading-space: 7px;
      --md-assist-chip-trailing-space: 7px;
    }

    /* Exceptionally narrow mobile layout */

    :host([very-narrow-layout]) .genericList tr.table td.repositoryBrowser {
      grid-column: 1 / -1;
    }

    :host([very-narrow-layout]) .genericList tr.table td.delete {
      grid-column: 1 / -1;
    }

    :host([very-narrow-layout])
      .genericList
      tr.table
      td.symbolicRevision:not(.editing) {
      grid-template-columns: minmax(0, 1fr);
    }

    /* Desktop layout */

    :host([desktop-layout]) .rowAction {
      --row-action-height: 32px;
    }

    :host([desktop-layout]) .editBtn,
    :host([desktop-layout]) .deleteButton {
      --row-action-height: 28px;
    }

    :host([desktop-layout]) {
      --ref-list-inline-padding: var(--admin-desktop-list-inset);

      padding: var(--admin-desktop-page-top) var(--ref-list-inline-padding) 24px;
    }

    /* Desktop heading */

    :host([desktop-layout]) .pageHeading {
      column-gap: var(--spacing-m);
    }

    :host([desktop-layout]) .headingIcon {
      --gr-icon-size: 28px;
    }

    /* Desktop table */
  `,
  css`
    :host([desktop-layout]) .genericList tr.table:hover {
      background-color: var(--ref-list-hover-surface);
    }

    /* Desktop branch column widths */

    :host([desktop-layout]) .genericList.branches th.name {
      width: 23%;
    }

    :host([desktop-layout]) .genericList.branches th.revision {
      width: 42%;
    }

    /*
         * Repository browser receives the remaining width.
         *
         * This allows multiple browser chips to appear
         * side by side instead of creating oversized rows.
         */

    :host([desktop-layout]) .genericList.branches th.repositoryBrowser {
      width: auto;
    }

    /* Desktop tag column widths */

    :host([desktop-layout]) .genericList.tags th.name {
      width: 11%;
    }

    :host([desktop-layout]) .genericList.tags th.revision {
      width: 29%;
    }

    :host([desktop-layout]) .genericList.tags th.message {
      width: 13%;
    }

    :host([desktop-layout]) .genericList.tags th.tagger {
      width: 12%;
    }

    /*
         * Leave the remaining width available to the
         * repository browser column.
         */

    :host([desktop-layout]) .genericList.tags th.repositoryBrowser {
      width: auto;
    }

    :host([desktop-layout]) .genericList th.delete {
      width: 108px;
    }

    /* Desktop repository browser */

    :host([desktop-layout]) .repositoryChips {
      align-items: center;
      flex-direction: row;
      flex-wrap: wrap;
      gap: 6px;
      padding: 0;
    }

    /* Desktop Delete button */

    :host([desktop-layout]) .genericList td.delete {
      padding-inline-end: 16px;
      text-align: end;
      vertical-align: middle;
    }

    :host([desktop-layout]) .deleteButton {
      display: inline-flex;
      margin: 0;
      vertical-align: middle;
    }

    :host([desktop-layout]) .deleteButton[hidden] {
      display: none;
    }

    :host([desktop-layout]) .cardDivider {
      display: none;
    }

    /* Desktop loading and empty states */

    :host([desktop-layout]) .genericList .loadingMsg td,
    :host([desktop-layout]) .genericList .emptyRow td {
      padding: 32px 16px;
      text-align: center;
    }

    /* Compact desktop layout */

    :host([compact-desktop-layout]) {
      --ref-list-inline-padding: var(--admin-desktop-list-inset);
    }

    :host([compact-desktop-layout]) .genericList th.delete {
      width: 92px;
    }

    :host([compact-desktop-layout]) .repositoryChip {
      --md-assist-chip-label-text-size: 11px;
      --md-assist-chip-leading-space: 8px;
      --md-assist-chip-trailing-space: 8px;
    }

    :host([compact-desktop-layout]) .repositoryChips {
      gap: 4px;
    }
  `,
  css`
    .referenceIcon {
      --gr-icon-size: 18px;
      color: var(--ref-list-accent);
      flex: none;
    }
    :host([desktop-layout]) .referenceIcon {
      display: none;
    }
  `,
  adminListTableStyles,
  adminListToolbarStyles,
];
