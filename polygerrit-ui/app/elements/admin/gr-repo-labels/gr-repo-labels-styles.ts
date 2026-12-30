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
  adminPageHeadingIconStyles,
  adminPageHeadingTitleStyles,
  adminPaletteStyles,
  adminStatusStyles,
} from '../../../styles/gr-admin-shared-styles';
import {
  adminListToolbarStyles,
  adminNestedTableStyles,
} from '../../../styles/gr-admin-list-styles';

export const repoLabelsStyles = [
  adminPaletteStyles,
  adminStatusStyles,
  adminDialogStyles,
  css`
    :host {
      --label-list-inline-padding: var(--admin-mobile-inset);
      --repo-list-inline-padding: var(--label-list-inline-padding);

      --label-surface: var(--background-color-primary);
      --label-divider: var(--admin-design-border);
      --label-accent: var(--link-color);
      --label-error-color: var(--error-text-color, #b3261e);

      --label-subtle-surface: color-mix(
        in srgb,
        var(--label-surface) 94%,
        var(--primary-text-color)
      );

      --label-hover-surface: color-mix(
        in srgb,
        var(--label-surface) 97%,
        var(--primary-text-color)
      );

      --label-shadow: 0 1px 3px
        color-mix(in srgb, var(--primary-text-color) 12%, transparent);

      box-sizing: border-box;
      display: block;
      max-width: 100%;
      min-width: 0;
      padding: 0 var(--label-list-inline-padding) 16px;
    }

    gr-list-view[data-no-actions] {
      --list-create-container-display: none;
    }

    /* Page heading */

    dialog#deleteDialog .footer {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      justify-content: flex-end;
      padding-block-start: 12px;
    }
    dialog#deleteDialog .action {
      --gr-button-text-color: var(--error-text-color);
      --primary-button-background-color: var(--error-text-color);
      --md-text-button-label-text-color: var(--error-text-color);
      --md-text-button-hover-label-text-color: var(--error-text-color);
      --md-text-button-focus-label-text-color: var(--error-text-color);
      --md-text-button-pressed-label-text-color: var(--error-text-color);
      --md-text-button-hover-state-layer-color: var(--error-text-color);
      --md-text-button-pressed-state-layer-color: var(--error-text-color);
    }
  `,
  adminDetailPageHeadingStyles,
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
    /* Configuration list */

    .configList {
      display: flex;
      flex-direction: column;
      gap: var(--list-card-gap);
      min-width: 0;
    }

    .configCard {
      background-color: var(--label-surface);
      border: 1px solid var(--label-divider);
      border-radius: 12px;
      box-shadow: var(--label-shadow);
      box-sizing: border-box;
      min-width: 0;
    }

    /* Card heading */

    .cardHeading {
      align-items: center;
      background-color: var(--admin-design-header);
      border-block-end: 1px solid var(--label-divider);
      border-radius: 11px 11px 0 0;
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      min-width: 0;
      padding: var(--list-card-header-padding);
    }

    .cardTitle {
      align-items: start;
      display: flex;
      flex: 1 1 120px;
      gap: 8px;
      min-width: 0;
    }

    .cardTitle > gr-icon {
      --gr-icon-size: 20px;

      color: var(--label-accent);
      flex: none;
      margin-block-start: 2px;
    }

    .cardName {
      min-width: 0;
    }

    .cardHeading h2 {
      color: var(--primary-text-color);
      font-size: 16px;
      font-weight: var(--font-weight-bold, 700);
      line-height: 24px;
      margin: 0;
      overflow-wrap: anywhere;
    }

    .cardDescription {
      color: var(--deemphasized-text-color);
      font-size: 13px;
      line-height: 20px;
      margin: 4px 0 0;
      overflow-wrap: anywhere;
      white-space: pre-wrap;
    }

    /* Card content */

    .cardBody {
      min-width: 0;
      padding: var(--list-card-body-padding);
    }

    .cardBody h3 {
      color: var(--primary-text-color);
      font-size: 14px;
      font-weight: var(--font-weight-medium);
      line-height: 20px;
      margin: 0;
    }

    .labelDetails {
      display: grid;
      gap: 16px;
      grid-template-columns: minmax(0, 1fr);
      min-width: 0;
    }

    .labelConfiguration,
    .labelValues {
      min-width: 0;
    }

    .sectionHeading {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      justify-content: space-between;
      margin-block-end: 12px;
      min-width: 0;
    }

    /* Edit and Delete buttons */

    .cardActions {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: var(--list-action-gap);
      justify-content: flex-end;
      margin-inline-start: auto;
      min-width: 0;
    }

    .cardActions gr-button {
      --gr-button-padding: 4px 8px;
      --gr-button-text-color: var(--primary-text-color);

      align-items: center;
      background-color: var(--label-surface);
      border: 1px solid var(--label-divider);
      border-radius: 7px;
      box-sizing: border-box;
      display: inline-flex;
      flex: 0 0 auto;
      font-size: 12px;
      justify-content: center;
      margin: 0;
      min-width: 52px;
    }

    .cardActions .deleteBtn {
      --gr-button-text-color: var(--label-error-color);

      min-width: 64px;
    }

    .cardActionContent {
      align-items: center;
      display: inline-flex;
      gap: 4px;
      white-space: nowrap;
    }

    .cardActionContent gr-icon {
      --gr-icon-size: 16px;

      flex: none;
    }

    /* Configuration fields */

    .configFields {
      align-items: stretch;
      display: grid;
      grid-template-columns:
        minmax(0, 1fr)
        minmax(0, 1fr);
      margin: 0;
      min-width: 0;
    }

    .configFields dt,
    .configFields dd {
      border-block-end: 1px solid var(--label-divider);
      padding-block: 4px;
    }

    .configFields dt {
      padding-inline-end: 8px;
      color: var(--deemphasized-text-color);
      font-size: 12px;
      line-height: 20px;
      margin: 0;
      min-width: 0;
      overflow-wrap: anywhere;
    }

    .configFields dd {
      padding-inline-start: 8px;
      color: var(--primary-text-color);
      font-size: 13px;
      line-height: 20px;
      margin: 0;
      min-width: 0;
      overflow-wrap: anywhere;
    }

    .copyCondition {
      align-items: center;
      display: flex;
      gap: 4px;
    }

    .copyCondition .expressionValue {
      flex: 1 1 auto;
    }

    .copyCondition gr-copy-clipboard {
      flex: none;
    }

    .expressionValue {
      background-color: var(--label-subtle-surface);
      border-radius: 6px;
      box-sizing: border-box;
      color: var(--primary-text-color);
      display: block;
      font-family: var(--monospace-font-family, monospace);
      font-size: 12px;
      line-height: 20px;
      margin: 0;
      max-width: 100%;
      min-width: 0;
      overflow-wrap: anywhere;
      padding: 6px 8px;
      text-align: start;
      white-space: pre-wrap;
    }

    .placeholder {
      color: var(--deemphasized-text-color);
    }

    /* Branch restrictions */

    .branchList {
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 0;
    }

    .branchValue {
      font-family: var(--monospace-font-family, monospace);
      font-size: 12px;
      overflow-wrap: anywhere;
    }

    /* Formatted / JSON controls */

    .valuesHeader {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      justify-content: space-between;
      margin-block-end: 12px;
      min-width: 0;
    }

    .valuesControls {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      min-width: 0;
    }

    .viewSwitcher {
      align-items: stretch;
      background-color: var(--label-subtle-surface);
      border: 1px solid var(--label-divider);
      border-radius: 7px;
      box-sizing: border-box;
      display: inline-flex;
      gap: 2px;
      padding: 2px;
    }

    .viewSwitcher md-filter-chip {
      --md-filter-chip-container-height: 28px;
      --md-filter-chip-container-shape: 5px;
      --md-filter-chip-label-text-font: var(--font-family);
      --md-filter-chip-label-text-size: 11px;
      --md-filter-chip-label-text-weight: var(--font-weight-medium);
      --md-filter-chip-label-text-color: var(--deemphasized-text-color);
      --md-filter-chip-selected-label-text-color: var(--primary-text-color);
      --md-filter-chip-selected-container-color: var(--label-surface);
      --md-filter-chip-outline-color: transparent;
      --md-filter-chip-selected-leading-icon-color: var(--label-accent);
      --md-filter-chip-hover-state-layer-color: var(--label-accent);
      --md-filter-chip-pressed-state-layer-color: var(--label-accent);
    }

    .copyValues {
      align-items: center;
      display: inline-flex;
      flex: 0 0 auto;
      justify-content: center;
    }

    /* Dynamic voting values table */

    .valuesSurface {
      border: 1px solid var(--label-divider);
      border-radius: 8px;
      box-sizing: border-box;
      max-width: 100%;
      min-width: 0;
      overflow: hidden;
    }

    .valuesTable {
      border-collapse: collapse;
      border-spacing: 0;
      box-sizing: border-box;
      table-layout: fixed;
      width: 100%;
    }

    .valuesTable th,
    .valuesTable td {
      box-sizing: border-box;
      min-width: 0;
      padding: 8px 12px;
      text-align: start;
      vertical-align: middle;
    }

    .valuesTable th {
      background-color: var(--label-subtle-surface);
      color: var(--deemphasized-text-color);
      font-size: 11px;
      font-weight: var(--font-weight-medium);
      line-height: 18px;
    }

    .valuesTable td {
      border-block-start: 1px solid var(--label-divider);
      color: var(--primary-text-color);
      font-size: 13px;
      line-height: 20px;
      overflow-wrap: anywhere;
    }

    .valuesTable th.scoreColumn {
      width: 76px;
    }

    .valuesTable tbody tr:hover {
      background-color: var(--label-hover-surface);
    }

    /*
         * Scores use neutral colours because their meaning
         * is defined by the repository configuration.
         */

    .voteScore {
      align-items: center;
      background-color: var(--label-subtle-surface);
      border-radius: 5px;
      box-sizing: border-box;
      color: var(--primary-text-color);
      display: inline-flex;
      font-family: var(--monospace-font-family, monospace);
      font-size: 12px;
      font-weight: var(--font-weight-medium);
      justify-content: center;
      line-height: 20px;
      max-width: 100%;
      min-height: 26px;
      min-width: 32px;
      overflow-wrap: anywhere;
      padding: 3px 7px;
      text-align: center;
    }

    .voteDescription {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: 4px 8px;
      min-width: 0;
    }

    .voteDescription > span:first-child {
      min-width: 0;
      overflow-wrap: anywhere;
      white-space: pre-wrap;
    }

    .defaultVote {
      background-color: var(--label-subtle-surface);
      border: 1px solid var(--label-divider);
      border-radius: 5px;
      color: var(--deemphasized-text-color);
      display: inline-flex;
      flex: 0 0 auto;
      font-size: 10px;
      font-weight: var(--font-weight-medium);
      line-height: 16px;
      padding: 1px 6px;
      white-space: nowrap;
    }

    .valuesEmpty {
      color: var(--deemphasized-text-color);
      font-size: 13px;
      padding: 16px;
    }

    /* JSON view */

    .valuesJson {
      background-color: var(--label-subtle-surface);
      border: 1px solid var(--label-divider);
      border-radius: 8px;
      box-sizing: border-box;
      color: var(--primary-text-color);
      font-family: var(--monospace-font-family, monospace);
      font-size: 12px;
      line-height: 20px;
      margin: 0;
      max-width: 100%;
      min-width: 0;
      overflow-wrap: anywhere;
      padding: 12px;
      tab-size: 2;
      white-space: pre-wrap;
      word-break: normal;
    }

    .valuesJson code {
      background-color: transparent;
      color: inherit;
      font: inherit;
      padding: 0;
      white-space: inherit;
    }

    /* Loading and empty states */

    .listMessage {
      align-items: center;
      background-color: var(--label-surface);
      border: 1px solid var(--label-divider);
      border-radius: 12px;
      color: var(--deemphasized-text-color);
      display: flex;
      flex-direction: column;
      gap: 12px;
      padding: 32px 16px;
      text-align: center;
    }

    .listMessage gr-icon {
      --gr-icon-size: 28px;
    }

    .listMessage p {
      margin: 0;
      overflow-wrap: anywhere;
    }

    dialog:has(.labelDialogHeader, .requirementDialogHeader)
      :is(md-outlined-text-field, md-outlined-select) {
      --md-outlined-field-top-space: var(--admin-dialog-field-space);
      --md-outlined-field-bottom-space: var(--admin-dialog-field-space);
      --md-outlined-text-field-container-height: var(
        --admin-dialog-field-height
      );
      --md-outlined-select-text-field-container-height: var(
        --admin-dialog-field-height
      );
      --md-outlined-text-field-container-shape: 6px;
    }

    #createDialog .footer .dialogStatus {
      flex: 1 0 100%;
      color: var(--deemphasized-text-color);
      font-size: 12px;
      line-height: 18px;
    }

    #createDialog .footer .dialogStatus:empty {
      display: none;
    }

    /* Create and edit dialogs */

    gr-dialog .main {
      max-height: none;
      overflow: visible;
    }

    gr-dialog .footer {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: var(--spacing-s);
      justify-content: flex-end;
      width: 100%;
    }

    /* The shared gr-dialog scrolls its main slot independently of
         * the header and footer. Avoid a second scrollbar in that slot. */
    #createDialog .main {
      max-height: none;
      overflow: visible;
    }

    .labelDialogHeader {
      align-items: flex-start;
      display: flex;
      flex-wrap: wrap;
      gap: 8px 12px;
    }

    .labelDialogHeader gr-icon {
      color: var(--label-accent);
      --gr-icon-size: 28px;

      flex: none;
    }

    .labelDialogHeading {
      flex: 1;
      min-width: 0;
    }

    .labelDialogTitle {
      font-size: 20px;
      font-weight: var(--font-weight-bold);
      line-height: 28px;
      margin: 0;
    }

    .labelDialogDescription,
    .requiredFields {
      color: var(--deemphasized-text-color);
      font-size: 12px;
      font-weight: normal;
      line-height: 18px;
      margin: 0;
    }

    .requiredFields {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }

    .requiredMarker {
      color: var(--label-error-color);
    }

    .labelForm {
      display: grid;
      gap: 16px;
      min-width: 0;
    }

    .dialogSection {
      min-width: 0;
    }

    .dialogSection + .dialogSection {
      border-block-start: 1px solid var(--label-divider);
      padding-block-start: 12px;
    }

    .dialogSectionHeading {
      background-color: var(--label-subtle-surface);
      border-radius: 6px;
      font-size: 14px;
      font-weight: var(--font-weight-bold);
      line-height: 20px;
      margin: 0 0 12px;
      padding: 6px 10px;
    }

    .dialogColumns {
      align-items: start;
      display: grid;
      gap: 16px 24px;
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .dialogColumn {
      display: grid;
      gap: 12px;
      min-width: 0;
    }

    .dialogField {
      display: grid;
      gap: 4px;
      min-width: 0;
    }

    .dialogField > label {
      font-weight: var(--font-weight-medium);
    }

    #createDialog :is(md-outlined-text-field, md-outlined-select) {
      box-sizing: border-box;
      min-width: 0;
      width: 100%;
    }

    #createDialog md-outlined-select {
      --md-outlined-select-text-field-container-shape: var(--border-radius);
      --md-outlined-select-text-field-outline-color: var(
        --prominent-border-color,
        var(--border-color)
      );
      --md-outlined-select-text-field-hover-outline-color: var(
        --prominent-border-color,
        var(--border-color)
      );
      --md-outlined-select-text-field-focus-outline-color: var(
        --input-focus-border-color
      );
      --md-outlined-select-text-field-focus-outline-width: 2px;
      --md-outlined-select-text-field-input-text-color: var(
        --primary-text-color
      );
      --md-outlined-select-text-field-trailing-icon-color: var(
        --deemphasized-text-color
      );
      --md-outlined-select-text-field-trailing-icon-size: 20px;
      --md-outlined-field-top-space: var(--admin-dialog-field-space);
      --md-outlined-field-bottom-space: var(--admin-dialog-field-space);
      --md-outlined-field-leading-space: 8px;
      background-color: var(--view-background-color);
      border-radius: var(--border-radius);
    }

    #createDialog md-outlined-select:not([disabled])::part(field) {
      background-color: var(--label-subtle-surface);
      border-radius: var(--border-radius);
    }

    .dialogCheck {
      align-items: center;
      cursor: pointer;
      display: flex;
      gap: 8px;
      min-height: 32px;
    }

    .dialogCheck md-checkbox {
      flex: none;
    }

    #createDialog .footer {
      border-block-start: 1px solid var(--label-divider);
      box-sizing: border-box;
      min-width: 0;
      padding-block-start: 12px;
    }

    @media (max-width: 53em) {
      .dialogColumns {
        grid-template-columns: minmax(0, 1fr);
      }

      .requiredFields {
        flex-basis: 100%;
      }
    }

    md-checkbox {
      --md-checkbox-container-size: 15px;
      --md-checkbox-icon-size: 15px;
    }

    textarea {
      background-color: var(--view-background-color);
      border: 1px solid var(--border-color);
      border-radius: 6px;
      box-sizing: border-box;
      color: var(--primary-text-color);
      font-family: var(--font-family);
      max-width: 100%;
      min-height: 4em;
      padding: 8px;
      resize: vertical;
      width: 100%;
    }

    textarea:focus {
      border-color: var(--input-focus-border-color);
      outline: 1px solid var(--input-focus-border-color);
    }

    textarea::placeholder {
      color: var(--deemphasized-text-color);
    }

    #values {
      font-family: var(--monospace-font-family, monospace);
      font-size: 12px;
      line-height: 20px;
      min-height: 12em;
      tab-size: 2;
    }

    .warning {
      align-items: center;
      color: var(--warning-foreground);
      display: flex;
      gap: var(--spacing-s);
      margin-top: var(--spacing-s);
    }

    .warning gr-icon {
      color: var(--warning-icon-color);
      flex-shrink: 0;
    }

    /* Field help and validation */

    .fieldHelp {
      color: var(--deemphasized-text-color);
      font-size: 12px;
      line-height: 18px;
      margin-block-start: 6px;
      overflow-wrap: anywhere;
    }

    .validationError {
      align-items: flex-start;
      color: var(--label-error-color);
      display: flex;
      font-size: 12px;
      gap: 6px;
      line-height: 18px;
      margin-block-start: 6px;
      min-width: 0;
      overflow-wrap: anywhere;
    }

    .validationError[hidden] {
      display: none;
    }

    .validationError gr-icon {
      --gr-icon-size: 16px;

      color: var(--label-error-color);
      flex-shrink: 0;
      margin-block-start: 1px;
    }

    .validationError span {
      min-width: 0;
      overflow-wrap: anywhere;
    }

    textarea[aria-invalid='true'] {
      border-color: var(--label-error-color);
    }

    textarea[aria-invalid='true']:focus {
      border-color: var(--label-error-color);
      outline: 1px solid var(--label-error-color);
    }

    md-outlined-text-field[error] {
      --md-outlined-text-field-error-outline-color: var(--label-error-color);

      --md-outlined-text-field-error-focus-outline-color: var(
        --label-error-color
      );

      --md-outlined-text-field-error-hover-outline-color: var(
        --label-error-color
      );

      --md-outlined-text-field-error-supporting-text-color: var(
        --label-error-color
      );
    }

    /* Mobile layout */

    :host(:not([desktop-layout])) .labelValues {
      border-block-start: 1px solid var(--label-divider);
      padding-block-start: 8px;
    }

    :host(:not([desktop-layout])) .valuesTable td {
      font-size: 12px;
    }

    :host(:not([desktop-layout])) .valuesTable th,
    :host(:not([desktop-layout])) .valuesTable td {
      padding: 4px 8px;
    }

    :host(:not([desktop-layout])) .valuesTable th.scoreColumn {
      width: 60px;
    }

    :host(:not([desktop-layout])) .viewSwitcher md-filter-chip {
      --md-filter-chip-container-height: 32px;
    }

    :host(:not([desktop-layout])) .labelValues {
      border-block-start: 1px solid var(--label-divider);
      padding-block-start: 12px;
    }

    /* Narrow mobile layout */

    :host([narrow-layout]) {
      --label-list-inline-padding: var(--admin-mobile-inset);
    }

    :host([narrow-layout]) .cardHeading,
    :host([narrow-layout]) .cardBody {
      padding-inline: 10px;
    }

    :host([narrow-layout]) .valuesTable th,
    :host([narrow-layout]) .valuesTable td {
      padding-inline: 8px;
    }

    :host([narrow-layout]) .valuesJson {
      padding: 10px;
    }

    /* Desktop layout */

    :host([desktop-layout]) {
      --label-list-inline-padding: 28px;

      padding: var(--admin-desktop-page-top) var(--label-list-inline-padding)
        24px;
    }

    :host([desktop-layout]) .pageHeading {
      column-gap: var(--spacing-m);
    }

    :host([desktop-layout]) .pageHeading > gr-icon {
      --gr-icon-size: 28px;
    }

    :host([desktop-layout]) .labelDetails {
      gap: 16px;
      grid-template-columns:
        minmax(0, 1fr)
        minmax(0, 1.15fr);
    }

    :host([desktop-layout]) .labelValues {
      border-inline-start: 1px solid var(--label-divider);
      padding-inline-start: 24px;
    }

    /* Compact desktop layout */

    :host([compact-desktop-layout]) {
      --label-list-inline-padding: 16px;
    }

    :host([compact-desktop-layout]) .cardHeading,
    :host([compact-desktop-layout]) .cardBody {
      padding-inline: 16px;
    }

    :host([compact-desktop-layout]) .labelDetails {
      gap: 16px;
      grid-template-columns: minmax(0, 1fr);
    }

    :host([compact-desktop-layout]) .labelValues {
      border-block-start: 1px solid var(--label-divider);
      border-inline-start: none;
      padding-block-start: 16px;
      padding-inline-start: 0;
    }
  `,
  adminNestedTableStyles,
  adminListToolbarStyles,
];
