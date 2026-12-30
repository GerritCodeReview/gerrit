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
    :host([modern-layout]) {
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

      background-color: var(--admin-design-page);
      box-sizing: border-box;
      display: block;
      max-width: 100%;
      min-width: 0;
      padding: 0 var(--label-list-inline-padding) 16px;
    }

    :host([modern-layout]) gr-list-view[data-no-actions] {
      --list-create-container-display: none;
    }

    /* Page heading */

    :host([modern-layout]) dialog#deleteDialog .footer {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      justify-content: flex-end;
    }
    :host([modern-layout]) dialog#deleteDialog .action {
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
    /* Configuration list */

    :host([modern-layout]) .configList {
      display: flex;
      flex-direction: column;
      gap: var(--list-card-gap);
      min-width: 0;
    }

    :host([modern-layout]) .configCard {
      background-color: var(--label-surface);
      border: 1px solid var(--label-divider);
      border-radius: 12px;
      box-shadow: var(--label-shadow);
      box-sizing: border-box;
      min-width: 0;
    }

    /* Card heading */

    :host([modern-layout]) .cardHeading {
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

    :host([modern-layout]) .cardTitle {
      align-items: start;
      display: flex;
      flex: 1 1 120px;
      gap: 8px;
      min-width: 0;
    }

    :host([modern-layout]) .cardTitle > gr-icon {
      --gr-icon-size: 20px;

      color: var(--label-accent);
      flex: none;
      margin-block-start: 2px;
    }

    :host([modern-layout]) .cardName {
      min-width: 0;
    }

    :host([modern-layout]) .cardHeading h2 {
      color: var(--primary-text-color);
      font-size: 16px;
      font-weight: var(--font-weight-bold, 700);
      line-height: 24px;
      margin: 0;
      overflow-wrap: anywhere;
    }

    :host([modern-layout]) .cardDescription {
      color: var(--deemphasized-text-color);
      font-size: 13px;
      line-height: 20px;
      margin: 4px 0 0;
      overflow-wrap: anywhere;
      white-space: pre-wrap;
    }

    /* Card content */

    :host([modern-layout]) .cardBody {
      min-width: 0;
      padding: var(--list-card-body-padding);
    }

    :host([modern-layout]) .cardBody h3 {
      color: var(--primary-text-color);
      font-size: 14px;
      font-weight: var(--font-weight-medium);
      line-height: 20px;
      margin: 0;
    }

    :host([modern-layout]) .labelDetails {
      display: grid;
      gap: 16px;
      grid-template-columns: minmax(0, 1fr);
      min-width: 0;
    }

    :host([modern-layout]) .labelConfiguration,
    :host([modern-layout]) .labelValues {
      min-width: 0;
    }

    :host([modern-layout]) .sectionHeading {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      justify-content: space-between;
      margin-block-end: 12px;
      min-width: 0;
    }

    /* Edit and Delete buttons */

    :host([modern-layout]) .cardActions {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: var(--list-action-gap);
      justify-content: flex-end;
      margin-inline-start: auto;
      min-width: 0;
    }

    :host([modern-layout]) .cardActions gr-button {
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

    :host([modern-layout]) .cardActions .deleteBtn {
      --gr-button-text-color: var(--label-error-color);

      min-width: 64px;
    }

    :host([modern-layout]) .cardActionContent {
      align-items: center;
      display: inline-flex;
      gap: 4px;
      white-space: nowrap;
    }

    :host([modern-layout]) .cardActionContent gr-icon {
      --gr-icon-size: 16px;

      flex: none;
    }

    /* Configuration fields */

    :host([modern-layout]) .configFields {
      align-items: stretch;
      display: grid;
      grid-template-columns:
        minmax(0, 1fr)
        minmax(0, 1fr);
      margin: 0;
      min-width: 0;
    }

    :host([modern-layout]) .configFields dt,
    :host([modern-layout]) .configFields dd {
      border-block-end: 1px solid var(--label-divider);
      padding-block: 4px;
    }

    :host([modern-layout]) .configFields dt {
      padding-inline-end: 8px;
      color: var(--deemphasized-text-color);
      font-size: 12px;
      line-height: 20px;
      margin: 0;
      min-width: 0;
      overflow-wrap: anywhere;
    }

    :host([modern-layout]) .configFields dd {
      padding-inline-start: 8px;
      color: var(--primary-text-color);
      font-size: 13px;
      line-height: 20px;
      margin: 0;
      min-width: 0;
      overflow-wrap: anywhere;
    }

    :host([modern-layout]) .copyCondition {
      align-items: center;
      display: flex;
      gap: 4px;
    }

    :host([modern-layout]) .copyCondition .expressionValue {
      flex: 1 1 auto;
    }

    :host([modern-layout]) .copyCondition gr-copy-clipboard {
      flex: none;
    }

    :host([modern-layout]) .expressionValue {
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

    :host([modern-layout]) .placeholder {
      color: var(--deemphasized-text-color);
    }

    /* Branch restrictions */

    :host([modern-layout]) .branchList {
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 0;
    }

    :host([modern-layout]) .branchValue {
      font-family: var(--monospace-font-family, monospace);
      font-size: 12px;
      overflow-wrap: anywhere;
    }

    /* Formatted / JSON controls */

    :host([modern-layout]) .valuesHeader {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      justify-content: space-between;
      margin-block-end: 12px;
      min-width: 0;
    }

    :host([modern-layout]) .valuesControls {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      min-width: 0;
    }

    :host([modern-layout]) .viewSwitcher {
      align-items: stretch;
      background-color: var(--label-subtle-surface);
      border: 1px solid var(--label-divider);
      border-radius: 7px;
      box-sizing: border-box;
      display: inline-flex;
      gap: 2px;
      padding: 2px;
    }

    :host([modern-layout]) .viewSwitcher md-filter-chip {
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

    :host([modern-layout]) .copyValues {
      align-items: center;
      display: inline-flex;
      flex: 0 0 auto;
      justify-content: center;
    }

    /* Dynamic voting values table */

    :host([modern-layout]) .valuesSurface {
      border: 1px solid var(--label-divider);
      border-radius: 8px;
      box-sizing: border-box;
      max-width: 100%;
      min-width: 0;
      overflow: hidden;
    }

    :host([modern-layout]) .valuesTable {
      border-collapse: collapse;
      border-spacing: 0;
      box-sizing: border-box;
      table-layout: fixed;
      width: 100%;
    }

    :host([modern-layout]) .valuesTable th,
    :host([modern-layout]) .valuesTable td {
      box-sizing: border-box;
      min-width: 0;
      padding: 8px 12px;
      text-align: start;
      vertical-align: middle;
    }

    :host([modern-layout]) .valuesTable th {
      background-color: var(--label-subtle-surface);
      color: var(--deemphasized-text-color);
      font-size: 11px;
      font-weight: var(--font-weight-medium);
      line-height: 18px;
    }

    :host([modern-layout]) .valuesTable td {
      border-block-start: 1px solid var(--label-divider);
      color: var(--primary-text-color);
      font-size: 13px;
      line-height: 20px;
      overflow-wrap: anywhere;
    }

    :host([modern-layout]) .valuesTable th.scoreColumn {
      width: 76px;
    }

    :host([modern-layout]) .valuesTable tbody tr:hover {
      background-color: var(--label-hover-surface);
    }

    /*
         * Scores use neutral colours because their meaning
         * is defined by the repository configuration.
         */

    :host([modern-layout]) .voteScore {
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

    :host([modern-layout]) .voteDescription {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: 4px 8px;
      min-width: 0;
    }

    :host([modern-layout]) .voteDescription > span:first-child {
      min-width: 0;
      overflow-wrap: anywhere;
      white-space: pre-wrap;
    }

    :host([modern-layout]) .defaultVote {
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

    :host([modern-layout]) .valuesEmpty {
      color: var(--deemphasized-text-color);
      font-size: 13px;
      padding: 16px;
    }

    /* JSON view */

    :host([modern-layout]) .valuesJson {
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

    :host([modern-layout]) .valuesJson code {
      background-color: transparent;
      color: inherit;
      font: inherit;
      padding: 0;
      white-space: inherit;
    }

    /* Loading and empty states */

    :host([modern-layout]) .listMessage {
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

    :host([modern-layout]) .listMessage gr-icon {
      --gr-icon-size: 28px;
    }

    :host([modern-layout]) .listMessage p {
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

    :host([modern-layout]) gr-dialog .main {
      max-height: none;
      overflow: visible;
    }

    :host([modern-layout]) gr-dialog .footer {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: var(--spacing-s);
      justify-content: flex-end;
      width: 100%;
    }

    /* The shared gr-dialog scrolls its main slot independently of
         * the header and footer. Avoid a second scrollbar in that slot. */
    :host([modern-layout]) #createDialog .main {
      max-height: none;
      overflow: visible;
    }

    :host([modern-layout]) .labelDialogHeader {
      align-items: flex-start;
      display: flex;
      flex-wrap: wrap;
      gap: 8px 12px;
    }

    :host([modern-layout]) .labelDialogHeader gr-icon {
      color: var(--label-accent);
      --gr-icon-size: 28px;

      flex: none;
    }

    :host([modern-layout]) .labelDialogHeading {
      flex: 1;
      min-width: 0;
    }

    :host([modern-layout]) .labelDialogTitle {
      font-size: 20px;
      font-weight: var(--font-weight-bold);
      line-height: 28px;
      margin: 0;
    }

    :host([modern-layout]) .labelDialogDescription,
    :host([modern-layout]) .requiredFields {
      color: var(--deemphasized-text-color);
      font-size: 12px;
      font-weight: normal;
      line-height: 18px;
      margin: 0;
    }

    :host([modern-layout]) .requiredFields {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }

    :host([modern-layout]) .requiredMarker {
      color: var(--label-error-color);
    }

    :host([modern-layout]) .labelForm {
      display: grid;
      gap: 16px;
      min-width: 0;
    }

    :host([modern-layout]) .dialogSection {
      min-width: 0;
    }

    :host([modern-layout]) .dialogSection + .dialogSection {
      border-block-start: 1px solid var(--label-divider);
      padding-block-start: 12px;
    }

    :host([modern-layout]) .dialogSectionHeading {
      background-color: var(--label-subtle-surface);
      border-radius: 6px;
      font-size: 14px;
      font-weight: var(--font-weight-bold);
      line-height: 20px;
      margin: 0 0 12px;
      padding: 6px 10px;
    }

    :host([modern-layout]) .dialogColumns {
      align-items: start;
      display: grid;
      gap: 16px 24px;
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    :host([modern-layout]) .dialogColumn {
      display: grid;
      gap: 12px;
      min-width: 0;
    }

    :host([modern-layout]) .dialogField {
      display: grid;
      gap: 4px;
      min-width: 0;
    }

    :host([modern-layout]) .dialogField > label {
      font-weight: var(--font-weight-medium);
    }

    :host([modern-layout])
      #createDialog
      :is(md-outlined-text-field, md-outlined-select) {
      box-sizing: border-box;
      min-width: 0;
      width: 100%;
    }

    :host([modern-layout]) #createDialog md-outlined-select {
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

    :host([modern-layout])
      #createDialog
      md-outlined-select:not([disabled])::part(field) {
      background-color: var(--label-subtle-surface);
      border-radius: var(--border-radius);
    }

    :host([modern-layout]) .dialogCheck {
      align-items: center;
      cursor: pointer;
      display: flex;
      gap: 8px;
      min-height: 32px;
    }

    :host([modern-layout]) .dialogCheck md-checkbox {
      flex: none;
    }

    :host([modern-layout]) #createDialog .footer {
      box-sizing: border-box;
      min-width: 0;
    }

    @media (max-width: 53em) {
      :host([modern-layout]) .dialogColumns {
        grid-template-columns: minmax(0, 1fr);
      }

      :host([modern-layout]) .requiredFields {
        flex-basis: 100%;
      }
    }

    :host([modern-layout]) md-checkbox {
      --md-checkbox-container-size: 15px;
      --md-checkbox-icon-size: 15px;
    }

    :host([modern-layout]) textarea {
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

    :host([modern-layout]) textarea:focus {
      border-color: var(--input-focus-border-color);
      outline: 1px solid var(--input-focus-border-color);
    }

    :host([modern-layout]) textarea::placeholder {
      color: var(--deemphasized-text-color);
    }

    :host([modern-layout]) #values {
      font-family: var(--monospace-font-family, monospace);
      font-size: 12px;
      line-height: 20px;
      min-height: 12em;
      tab-size: 2;
    }

    :host([modern-layout]) .warning {
      align-items: center;
      color: var(--warning-foreground);
      display: flex;
      gap: var(--spacing-s);
      margin-top: var(--spacing-s);
    }

    :host([modern-layout]) .warning gr-icon {
      color: var(--warning-icon-color);
      flex-shrink: 0;
    }

    /* Field help and validation */

    :host([modern-layout]) .fieldHelp {
      color: var(--deemphasized-text-color);
      font-size: 12px;
      line-height: 18px;
      margin-block-start: 6px;
      overflow-wrap: anywhere;
    }

    :host([modern-layout]) .validationError {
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

    :host([modern-layout]) .validationError[hidden] {
      display: none;
    }

    :host([modern-layout]) .validationError gr-icon {
      --gr-icon-size: 16px;

      color: var(--label-error-color);
      flex-shrink: 0;
      margin-block-start: 1px;
    }

    :host([modern-layout]) .validationError span {
      min-width: 0;
      overflow-wrap: anywhere;
    }

    :host([modern-layout]) textarea[aria-invalid='true'] {
      border-color: var(--label-error-color);
    }

    :host([modern-layout]) textarea[aria-invalid='true']:focus {
      border-color: var(--label-error-color);
      outline: 1px solid var(--label-error-color);
    }

    :host([modern-layout]) md-outlined-text-field[error] {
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

    :host([modern-layout]:not([desktop-layout])) .labelValues {
      border-block-start: 1px solid var(--label-divider);
      padding-block-start: 8px;
    }

    :host([modern-layout]:not([desktop-layout])) .valuesTable td {
      font-size: 12px;
    }

    :host([modern-layout]:not([desktop-layout])) .valuesTable th,
    :host([modern-layout]:not([desktop-layout])) .valuesTable td {
      padding: 4px 8px;
    }

    :host([modern-layout]:not([desktop-layout])) .valuesTable th.scoreColumn {
      width: 60px;
    }

    :host([modern-layout]:not([desktop-layout])) .viewSwitcher md-filter-chip {
      --md-filter-chip-container-height: 32px;
    }

    :host([modern-layout]:not([desktop-layout])) .labelValues {
      border-block-start: 1px solid var(--label-divider);
      padding-block-start: 12px;
    }

    /* Narrow mobile layout */

    :host([modern-layout][narrow-layout]) {
      --label-list-inline-padding: var(--admin-mobile-inset);
    }

    :host([modern-layout][narrow-layout]) .cardHeading,
    :host([modern-layout][narrow-layout]) .cardBody {
      padding-inline: 10px;
    }

    :host([modern-layout][narrow-layout]) .valuesTable th,
    :host([modern-layout][narrow-layout]) .valuesTable td {
      padding-inline: 8px;
    }

    :host([modern-layout][narrow-layout]) .valuesJson {
      padding: 10px;
    }

    /* Desktop layout */

    :host([modern-layout][desktop-layout]) {
      --label-list-inline-padding: 28px;

      padding: var(--admin-desktop-page-top) var(--label-list-inline-padding)
        24px;
    }

    :host([modern-layout][desktop-layout]) .pageHeading {
      column-gap: var(--spacing-m);
    }

    :host([modern-layout][desktop-layout]) .pageHeading > gr-icon {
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

    :host([modern-layout][desktop-layout]) .labelDetails {
      gap: 16px;
      grid-template-columns:
        minmax(0, 1fr)
        minmax(0, 1.15fr);
    }

    :host([modern-layout][desktop-layout]) .labelValues {
      border-inline-start: 1px solid var(--label-divider);
      padding-inline-start: 24px;
    }

    /* Compact desktop layout */

    :host([modern-layout][compact-desktop-layout]) {
      --label-list-inline-padding: 16px;
    }

    :host([modern-layout][compact-desktop-layout]) .pageHeading h1 {
      font-size: var(--admin-page-title-font-size);
    }

    :host([modern-layout][compact-desktop-layout]) .cardHeading,
    :host([modern-layout][compact-desktop-layout]) .cardBody {
      padding-inline: 16px;
    }

    :host([modern-layout][compact-desktop-layout]) .labelDetails {
      gap: 16px;
      grid-template-columns: minmax(0, 1fr);
    }

    :host([modern-layout][compact-desktop-layout]) .labelValues {
      border-block-start: 1px solid var(--label-divider);
      border-inline-start: none;
      padding-block-start: 16px;
      padding-inline-start: 0;
    }
  `,
  adminNestedTableStyles,
  adminListToolbarStyles,
];

export const repoLabelsLegacyStyles = css`
  :host(:not([modern-layout])) {
    display: block;
    margin-bottom: var(--spacing-xxl);
  }
  :host(:not([modern-layout])) .actions {
    display: flex;
    justify-content: flex-end;
    margin-bottom: var(--spacing-m);
    padding: var(--spacing-l);
  }
  :host(:not([modern-layout])) .createButton {
    margin-left: var(--spacing-m);
  }
  :host(:not([modern-layout])) .deleteBtn {
    --gr-button-padding: var(--spacing-s) var(--spacing-m);
  }
  :host(:not([modern-layout])) div.title-flex,
  :host(:not([modern-layout])) div.value-flex {
    display: flex;
    flex-direction: column;
    justify-content: center;
  }
  :host(:not([modern-layout])) input {
    width: 20em;
    box-sizing: border-box;
  }
  :host(:not([modern-layout])) div.gr-form-styles section {
    margin: var(--spacing-m) 0;
  }
  :host(:not([modern-layout])) div.gr-form-styles span.title {
    width: 13em;
  }
  :host(:not([modern-layout])) section .title gr-icon {
    vertical-align: top;
  }
  :host(:not([modern-layout])) textarea {
    width: 20em;
    min-height: 4em;
    resize: vertical;
    box-sizing: border-box;
    background-color: var(--view-background-color);
    color: var(--primary-text-color);
  }
  :host(:not([modern-layout])) textarea:focus {
    outline: none;
    box-shadow: none;
    border: 2px solid var(--input-focus-border-color);
    margin: -1px;
  }
  :host(:not([modern-layout])) textarea::placeholder {
    color: var(--deemphasized-text-color);
  }
  :host(:not([modern-layout])) gr-dialog .main {
    max-height: 70vh;
    overflow-y: auto;
  }
  :host(:not([modern-layout])) gr-dialog .footer {
    width: 100%;
    display: flex;
    justify-content: flex-end;
  }
  :host(:not([modern-layout])) gr-dialog {
    width: 36em;
  }
  :host(:not([modern-layout])) .warning {
    color: var(--warning-foreground);
    margin-top: var(--spacing-s);
  }
  :host(:not([modern-layout])) .warning gr-icon {
    color: var(--warning-icon-color);
    vertical-align: bottom;
    margin-right: var(--spacing-s);
  }
  :host(:not([modern-layout])) td gr-icon {
    vertical-align: bottom;
    margin-left: var(--spacing-s);
  }
  :host(:not([modern-layout])) md-outlined-text-field {
    max-width: 25em;
  }
  :host(:not([modern-layout])) md-checkbox {
    --md-checkbox-container-size: 15px;
    --md-checkbox-icon-size: 15px;
  }
`;
