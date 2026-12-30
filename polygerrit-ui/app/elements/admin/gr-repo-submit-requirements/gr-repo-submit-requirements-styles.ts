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
  adminPaletteStyles,
  adminStatusStyles,
} from '../../../styles/gr-admin-shared-styles';
import {adminListToolbarStyles} from '../../../styles/gr-admin-list-styles';

export const repoSubmitRequirementsStyles = [
  adminPaletteStyles,
  adminStatusStyles,
  adminDialogStyles,
  css`
    :host {
      --requirement-inline-padding: var(--admin-mobile-inset);
      --repo-list-inline-padding: var(--requirement-inline-padding);

      --requirement-surface: var(--background-color-primary);
      --requirement-divider: var(--admin-design-border);
      --requirement-accent: var(--link-color);
      --requirement-error-color: var(--error-text-color, #b3261e);

      --requirement-subtle-surface: color-mix(
        in srgb,
        var(--requirement-surface) 94%,
        var(--primary-text-color)
      );

      --requirement-shadow: 0 1px 3px
        color-mix(in srgb, var(--primary-text-color) 12%, transparent);

      box-sizing: border-box;
      display: block;
      max-width: 100%;
      min-width: 0;
      padding: 0 var(--requirement-inline-padding) 16px;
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

    .pageHeading h1 {
      color: var(--primary-text-color);
      font-size: var(--admin-page-title-font-size);
      font-weight: var(--font-weight-bold, 700);
      grid-row: 1;
      line-height: var(--admin-page-title-line-height);
      overflow-wrap: anywhere;
    }
  `,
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
      background-color: var(--requirement-surface);
      border: 1px solid var(--requirement-divider);
      border-radius: 12px;
      box-shadow: var(--requirement-shadow);
      box-sizing: border-box;
      min-width: 0;
    }

    /* Card heading */

    .cardHeading {
      align-items: center;
      background-color: var(--admin-design-header);
      border-block-end: 1px solid var(--requirement-divider);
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

      color: var(--requirement-accent);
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
      margin: 0 0 12px;
      overflow-wrap: anywhere;
      white-space: pre-wrap;
    }

    /* Card content */

    .cardBody {
      min-width: 0;
      padding: var(--list-card-body-padding);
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
      background-color: var(--requirement-surface);
      border: 1px solid var(--requirement-divider);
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
      --gr-button-text-color: var(--requirement-error-color);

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

    /* Submit requirement expressions */

    .requirementExpressions {
      display: grid;
      gap: 12px;
      grid-template-columns: minmax(0, 1fr);
      min-width: 0;
    }

    .expressionField {
      display: flex;
      flex-direction: column;
      gap: 6px;
      min-width: 0;
    }

    .expressionHeading {
      align-items: center;
      display: flex;
      gap: 8px;
      justify-content: space-between;
      min-height: 24px;
      min-width: 0;
    }

    .fieldLabel {
      color: var(--deemphasized-text-color);
      font-size: 12px;
      font-weight: var(--font-weight-medium);
      line-height: 18px;
      min-width: 0;
      overflow-wrap: anywhere;
    }

    .expressionCopy {
      align-items: center;
      display: inline-flex;
      flex: 0 0 auto;
      justify-content: center;
    }

    .expressionValue {
      background-color: var(--requirement-subtle-surface);
      border: 1px solid var(--requirement-divider);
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
      padding: 10px 12px;
      text-align: start;
      white-space: pre-wrap;
      width: 100%;
      word-break: normal;
    }

    .expressionValue.placeholder {
      color: var(--deemphasized-text-color);
      font-family: var(--font-family);
      white-space: normal;
    }

    /* Allow override */

    .overrideSetting {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: 8px 16px;
      margin-block-start: 12px;
      min-width: 0;
    }

    /* Loading and empty states */

    .listMessage {
      align-items: center;
      background-color: var(--requirement-surface);
      border: 1px solid var(--requirement-divider);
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

    /* Create from template */

    .templateButton {
      --gr-button-text-color: var(--primary-text-color);
      --gr-button-padding: 10px 16px;

      background-color: var(--requirement-surface);
      border: 1px solid var(--requirement-divider);
      border-radius: 9px;
      box-sizing: border-box;
      display: inline-flex;
      font-size: 13px;
      white-space: nowrap;
    }

    .template-action-row {
      display: flex;
      justify-content: flex-end;
      margin-block-end: var(--spacing-l);
    }

    .select-from-template {
      --gr-button-text-color: var(--requirement-accent);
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

    /* Create and Edit dialogs */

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

    .requirementDialogHeader {
      align-items: flex-start;
      display: flex;
      flex-wrap: wrap;
      gap: 8px 12px;
    }

    .requirementDialogHeader gr-icon {
      color: var(--requirement-accent);
      --gr-icon-size: 28px;

      flex: none;
    }

    .requirementDialogHeading {
      flex: 1;
      min-width: 0;
    }

    .requirementDialogTitle {
      font-size: 20px;
      font-weight: var(--font-weight-bold);
      line-height: 28px;
      margin: 0;
    }

    .requirementDialogDescription,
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
      color: var(--requirement-error-color);
    }

    .requirementForm {
      display: grid;
      gap: 16px;
      min-width: 0;
    }

    .dialogSection {
      min-width: 0;
    }

    .dialogSection + .dialogSection {
      border-block-start: 1px solid var(--requirement-divider);
      padding-block-start: 12px;
    }

    .dialogSectionHeading {
      background-color: var(--requirement-subtle-surface);
      border-radius: 6px;
      font-size: 14px;
      font-weight: var(--font-weight-bold);
      line-height: 20px;
      margin: 0 0 12px;
      padding: 6px 10px;
    }

    .dialogField {
      align-items: start;
      display: grid;
      gap: 6px 16px;
      grid-template-columns: minmax(0, 13em) minmax(0, 1fr);
      min-width: 0;
    }

    .dialogField + .dialogField {
      margin-block-start: 12px;
    }

    .dialogField > label {
      font-weight: var(--font-weight-medium);
      padding-block-start: 4px;
    }

    .dialogCheck {
      align-items: center;
      display: flex;
      gap: 8px;
      min-width: 0;
      font-weight: var(--font-weight-medium);
    }

    .dialogCheck md-checkbox {
      flex: none;
    }

    #createDialog .footer {
      border-block-start: 1px solid var(--requirement-divider);
      box-sizing: border-box;
      min-width: 0;
      padding-block-start: 12px;
    }

    md-outlined-text-field {
      --md-outlined-text-field-error-outline-color: var(
        --requirement-error-color
      );

      --md-outlined-text-field-error-focus-outline-color: var(
        --requirement-error-color
      );

      --md-outlined-text-field-error-hover-outline-color: var(
        --requirement-error-color
      );

      --md-outlined-text-field-error-supporting-text-color: var(
        --requirement-error-color
      );

      box-sizing: border-box;
      min-width: 0;
      width: 100%;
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
      line-height: 20px;
      max-width: 100%;
      min-height: 100px;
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

    .fieldHelp {
      color: var(--deemphasized-text-color);
      font-size: 12px;
      line-height: 18px;
      margin-block-start: 6px;
      overflow-wrap: anywhere;
    }

    /* Dialog validation status */

    .dialogStatus {
      align-items: flex-start;
      color: var(--deemphasized-text-color);
      display: flex;
      flex: 1 1 100%;
      font-size: 12px;
      gap: 6px;
      line-height: 18px;
      min-width: 0;
      overflow-wrap: anywhere;
    }

    .dialogStatus gr-icon {
      --gr-icon-size: 16px;

      color: inherit;
      flex-shrink: 0;
      margin-block-start: 1px;
    }

    .dialogStatus.invalid {
      color: var(--requirement-error-color);
    }

    .dialogStatus span {
      min-width: 0;
      overflow-wrap: anywhere;
    }

    .dialogStatus[hidden] {
      display: none;
    }

    /* Mobile layout */

    @media screen and (max-width: 53em) {
      :host .expressionField[data-empty] {
        display: none;
      }

      :host .expressionValue {
        padding: 8px 10px;
      }

      :host .requirementExpressions {
        gap: 12px;
      }

      :host .overrideSetting {
        border-block-start: 1px solid var(--requirement-divider);
        margin-block-start: 8px;
        padding-block-start: 8px;
      }

      :host .templateButton {
        --gr-button-padding: 8px 12px;

        font-size: 12px;
      }

      /* Keep the complete form visible when there is enough room.
           * The shared dialog still scrolls on shorter viewports. */
      .requirementForm {
        gap: 8px;
      }

      .dialogSection + .dialogSection {
        padding-block-start: 8px;
      }

      .dialogSectionHeading {
        margin-block-end: 8px;
        padding-block: 4px;
      }

      .dialogField {
        gap: 4px;
        grid-template-columns: minmax(0, 1fr);
      }

      .dialogField + .dialogField {
        margin-block-start: 8px;
      }

      .dialogField > label {
        padding-block-start: 0;
      }

      #description {
        min-height: 64px;
      }

      #createDialog .footer {
        padding-block-start: 8px;
      }

      .requiredFields {
        flex-basis: 100%;
      }

      :host .template-action-row {
        justify-content: flex-start;
      }
    }

    /* Narrow mobile layout */

    @media screen and (max-width: 24em) {
      :host {
        --requirement-inline-padding: var(--admin-mobile-inset);
      }

      :host .cardHeading,
      :host .cardBody {
        padding-inline: 10px;
      }

      :host .pageHeading h1 {
        font-size: var(--admin-page-title-font-size);
        line-height: var(--admin-page-title-line-height);
      }

      :host .templateButton {
        --gr-button-padding: 8px 10px;

        font-size: 11px;
      }
    }

    /* Desktop layout */

    @media screen and (width > 53em) {
      :host {
        --requirement-inline-padding: 28px;

        padding: var(--admin-desktop-page-top) var(--requirement-inline-padding)
          24px;
      }

      :host .pageHeading {
        column-gap: var(--spacing-m);
      }

      :host .pageHeading > gr-icon {
        --gr-icon-size: 28px;
      }

      :host .pageHeading h1 {
        font-size: var(--admin-page-title-font-size);
        line-height: var(--admin-page-title-line-height);
      }

      :host .pageHeading p {
        font-size: var(--admin-page-subtitle-font-size);
        line-height: var(--admin-page-subtitle-line-height);
      }

      :host .requirementExpressions {
        align-items: start;
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }
    }

    /* Compact desktop layout */

    @media screen and (53em < width <= 70em) {
      :host {
        --requirement-inline-padding: 16px;
      }

      :host .pageHeading h1 {
        font-size: var(--admin-page-title-font-size);
      }

      :host .cardHeading,
      :host .cardBody {
        padding-inline: 16px;
      }

      :host .requirementExpressions {
        grid-template-columns: minmax(0, 1fr);
      }

      :host .templateButton {
        --gr-button-padding: 8px 12px;

        font-size: 12px;
      }
    }
  `,
  adminListToolbarStyles,
];
