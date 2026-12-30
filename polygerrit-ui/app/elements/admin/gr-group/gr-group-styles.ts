/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css} from 'lit';
import {adminPaletteStyles} from '../../../styles/gr-admin-shared-styles';

export const GROUP_FIELD_HEIGHT = 44;

export const groupStyles = [
  adminPaletteStyles,
  css`
    :host([modern-layout]) {
      --group-surface: var(--background-color-primary);
      --group-divider: var(--admin-design-border);
      --group-accent: var(--link-color);
      --group-error-color: var(--error-text-color, #b3261e);

      --group-card-radius: var(--admin-card-radius);
      --group-card-padding: 16px;
      --group-card-gap: 16px;
      --group-field-gap: 16px;
      --group-field-height: 44px;
      --group-field-radius: 8px;
      --group-button-height: 36px;

      --group-subtle-surface: color-mix(
        in srgb,
        var(--group-surface) 94%,
        var(--primary-text-color)
      );

      --group-shadow: 0 1px 3px
        color-mix(in srgb, var(--primary-text-color) 8%, transparent);

      --group-error-border: color-mix(
        in srgb,
        var(--group-error-color) 35%,
        var(--group-divider)
      );

      background-color: var(--admin-design-page);
      box-sizing: border-box;
      display: block;
      max-width: 100%;
      min-width: 0;
      width: 100%;
    }

    /* Page layout */

    :host([modern-layout]) .main.groupPage {
      background-color: transparent;
      box-sizing: border-box;
      display: block;
      margin: 0 auto;
      max-width: 704px;
      min-width: 0;
      padding: 0;
      width: 100%;
    }

    :host([modern-layout]) #loadedContent,
    :host([modern-layout]) #form {
      box-sizing: border-box;
      max-width: 100%;
      min-width: 0;
      width: 100%;
    }

    :host([modern-layout]) #form {
      display: flex;
      flex-direction: column;
      gap: var(--group-card-gap);
    }

    :host([modern-layout]) #loading[hidden],
    :host([modern-layout]) #loadedContent[hidden] {
      display: none;
    }

    /* Page heading */

    :host([modern-layout]) .pageHeading {
      align-items: center;
      display: grid;
      column-gap: 10px;
      row-gap: 4px;
      grid-template-columns: auto minmax(0, 1fr);
      margin: 0 0 16px;
      min-width: 0;
    }

    /*
         * Keep the icon aligned with the group name,
         * independently of the description underneath.
         */
    :host([modern-layout]) .pageHeading > gr-icon {
      --gr-icon-size: 22px;

      color: var(--primary-text-color);
      grid-column: 1;
      grid-row: 1;
      flex-shrink: 0;
    }

    :host([modern-layout]) .pageHeading h1 {
      color: var(--primary-text-color);
      font-size: var(--admin-page-title-font-size);
      font-weight: var(--font-weight-bold, 700);
      grid-column: 2;
      grid-row: 1;
      line-height: var(--admin-page-title-line-height);
      margin: 0;
      min-width: 0;
      overflow-wrap: anywhere;
      white-space: normal;
    }

    :host([modern-layout]) .pageHeading p {
      color: var(--deemphasized-text-color);
      font-size: var(--admin-page-subtitle-font-size);
      grid-column: 2;
      grid-row: 2;
      line-height: var(--admin-page-subtitle-line-height);
      margin: 0;
      min-width: 0;
      overflow-wrap: anywhere;
    }

    /*
         * On mobile, gr-admin-view provides the group icon,
         * name and description above the navigation tabs.
         *
         * Keep the local heading when gr-group is used
         * independently or on desktop.
         */
    @media screen and (max-width: 53em) {
      :host([modern-layout]) .pageHeading[data-admin-heading] {
        display: none;
      }
    }

    /* Configuration panels */

    :host([modern-layout]) .groupCard {
      background-color: var(--group-surface);
      border: 1px solid var(--group-divider);
      border-radius: var(--group-card-radius);
      box-shadow: var(--group-shadow);
      box-sizing: border-box;
      display: block;
      margin: 0;
      max-width: 100%;
      min-width: 0;
      padding: var(--group-card-padding);
      width: 100%;
    }

    :host([modern-layout]) .cardHeading {
      align-items: center;
      display: flex;
      gap: 8px;
      margin-block-end: 16px;
      min-width: 0;
      background-color: var(--admin-design-header);
      border-block-end: 1px solid var(--group-divider);
      border-start-start-radius: 11px;
      border-start-end-radius: 11px;
      margin-block-start: calc(-1 * var(--group-card-padding));
      margin-inline: calc(-1 * var(--group-card-padding));
      padding: 12px var(--group-card-padding);
    }

    :host([modern-layout]) .cardIcon {
      align-items: center;
      background-color: color-mix(
        in srgb,
        var(--group-surface) 88%,
        var(--group-accent)
      );
      border-radius: 10px;
      color: var(--group-accent);
      display: flex;
      flex: 0 0 40px;
      height: 40px;
      justify-content: center;
      width: 40px;
    }

    :host([modern-layout]) .cardIcon gr-icon {
      --gr-icon-size: 24px;

      color: inherit;
    }

    :host([modern-layout]) .cardHeading h2 {
      color: var(--primary-text-color);
      font-size: 17px;
      font-weight: var(--font-weight-bold, 700);
      line-height: 24px;
      margin: 0;
      overflow-wrap: anywhere;
    }

    :host([modern-layout]) .detailsCard > .cardHeading {
      margin-block-end: 16px;
    }

    /* Unsaved changes */

    :host([modern-layout]) h2.edited::after,
    :host([modern-layout]) h3.edited::after {
      color: var(--deemphasized-text-color);
      content: ' *';
    }

    /* Form fields */

    :host([modern-layout]) .field {
      display: flex;
      flex-direction: column;
      gap: 10px;
      min-width: 0;
    }

    :host([modern-layout]) .detailsCard > .field + .field {
      margin-block-start: var(--group-field-gap);
    }

    :host([modern-layout]) .fieldLabel {
      color: var(--primary-text-color);
      font-size: 14px;
      font-weight: var(--font-weight-bold, 700);
      line-height: 20px;
      margin: 0;
      overflow-wrap: anywhere;
    }

    :host([modern-layout]) .fieldHelp {
      color: var(--deemphasized-text-color);
      font-size: 12px;
      line-height: 18px;
      margin: 0;
      overflow-wrap: anywhere;
    }

    :host([modern-layout]) .fieldRow {
      align-items: stretch;
      display: grid;
      gap: 10px;
      grid-template-columns: minmax(0, 1fr);
      min-width: 0;
    }

    :host([modern-layout]) .fieldControl {
      box-sizing: border-box;
      min-width: 0;
      width: 100%;
    }

    /*
         * Shared Material text field tokens.
         *
         * Custom properties on gr-autocomplete are inherited
         * by its internal Material text field.
         */
    :host([modern-layout]) md-outlined-text-field,
    :host([modern-layout]) #groupOwnerInput {
      --md-outlined-text-field-container-shape: var(--group-field-radius);

      --md-outlined-text-field-outline-color: var(--group-divider);

      --md-outlined-text-field-hover-outline-color: var(
        --deemphasized-text-color
      );

      --md-outlined-text-field-focus-outline-color: var(--group-accent);

      --md-outlined-text-field-focus-outline-width: 2px;

      --md-outlined-text-field-input-text-color: var(--primary-text-color);

      --md-outlined-text-field-hover-input-text-color: var(
        --primary-text-color
      );

      --md-outlined-text-field-focus-input-text-color: var(
        --primary-text-color
      );

      --md-outlined-text-field-input-text-font: var(--font-family);

      --md-outlined-text-field-input-text-size: 14px;
      --md-outlined-text-field-input-text-line-height: 20px;

      --md-outlined-field-leading-space: 12px;
      --md-outlined-field-trailing-space: 12px;

      --md-outlined-field-top-space: 12px;
      --md-outlined-field-bottom-space: 12px;

      --md-outlined-text-field-error-outline-color: var(--group-error-color);

      --md-outlined-text-field-error-focus-outline-color: var(
        --group-error-color
      );

      --md-outlined-text-field-error-supporting-text-color: var(
        --group-error-color
      );

      box-sizing: border-box;
      display: block;
      max-width: 100%;
      min-width: 0;
      width: 100%;
    }

    :host([modern-layout]) md-outlined-text-field {
      background-color: var(--group-surface);
      border-radius: var(--group-field-radius);
    }

    /*
         * Keep the name and owner inputs at the same height.
         *
         * The name field uses min-height instead of height
         * so validation messages have space to appear.
         */
    :host([modern-layout]) #groupNameInput,
    :host([modern-layout]) #groupOwnerInput {
      --md-outlined-field-top-space: calc(
        (var(--group-field-height) - 20px) / 2
      );

      --md-outlined-field-bottom-space: calc(
        (var(--group-field-height) - 20px) / 2
      );

      min-height: var(--group-field-height);
    }

    :host([modern-layout]) md-outlined-text-field[disabled] {
      background-color: var(--group-subtle-surface);
    }

    /* Group owner autocomplete */

    /*
         * Use only the existing public styling properties.
         *
         * Do not add an outer border or padding. The
         * autocomplete already contains an outlined field
         * and manages its own suggestions dropdown.
         */
    :host([modern-layout]) #groupOwnerInput {
      --gr-autocomplete-height: var(--group-field-height);

      --gr-autocomplete-text-field-border-radius: var(--group-field-radius);

      --gr-autocomplete-text-field-padding: 0;

      --view-background-color: var(--group-surface);
      --prominent-border-color: var(--group-divider);
      --input-focus-border-color: var(--group-accent);
    }

    :host([modern-layout]) #groupOwnerInput[disabled] {
      --view-background-color: var(--group-subtle-surface);
    }

    /* UUID */

    :host([modern-layout]) .uuidContainer {
      align-items: center;
      background-color: var(--group-subtle-surface);
      border: 1px solid var(--group-divider);
      border-radius: var(--group-field-radius);
      box-sizing: border-box;
      display: grid;
      gap: 8px;
      grid-template-columns: minmax(0, 1fr) auto;
      min-height: var(--group-field-height);
      min-width: 0;
      padding: 8px 12px;
    }

    :host([modern-layout]) .uuidValue {
      color: var(--primary-text-color);
      font-family: var(--monospace-font-family, monospace);
      font-size: 12px;
      line-height: 20px;
      min-width: 0;
      overflow-wrap: anywhere;
      user-select: text;
      white-space: normal;
    }

    :host([modern-layout]) .uuidContainer gr-copy-clipboard {
      --gr-copy-clipboard-icon-color: var(--group-accent);
      align-items: center;
      display: inline-flex;
      flex-shrink: 0;
      justify-content: center;
    }

    /* Description */

    :host([modern-layout]) .description {
      min-height: 84px;
    }

    /* Action buttons */

    :host([modern-layout]) .fieldActions,
    :host([modern-layout]) .cardActions {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      justify-content: flex-end;
      min-width: 0;
    }

    :host([modern-layout]) .cardActions {
      margin-block-start: 16px;
    }

    :host([modern-layout]) .buttonContent {
      align-items: center;
      display: inline-flex;
      gap: 6px;
      justify-content: center;
      white-space: nowrap;
    }

    :host([modern-layout]) .buttonContent gr-icon {
      --gr-icon-size: 18px;

      color: inherit;
      flex: none;
    }

    :host([modern-layout]) .saveButton {
      --gr-button-padding: 8px 14px;

      box-sizing: border-box;
      display: inline-block;
      flex: 0 0 auto;
      font-size: 13px;
      font-weight: var(--font-weight-medium, 500);
      margin: 0;
      max-width: 100%;
      white-space: nowrap;
    }

    :host([modern-layout]) .saveButton::part(md-elevated-button) {
      --md-elevated-button-container-shape: 8px;
      --md-elevated-button-container-elevation: 0;
      --md-elevated-button-hover-container-elevation: 0;
      --md-elevated-button-focus-container-elevation: 0;
      --md-elevated-button-pressed-container-elevation: 0;

      --md-elevated-button-container-height: var(--group-button-height);

      border-radius: 8px;
      box-shadow: none;
      box-sizing: border-box;
      min-height: var(--group-button-height);
      width: 100%;
    }

    /* Group options */

    :host([modern-layout]) .optionRow {
      align-items: start;
      display: grid;
      gap: 12px;
      grid-template-columns: minmax(0, 1fr) auto;
      min-width: 0;
    }

    :host([modern-layout]) .optionContent {
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 0;
    }

    :host([modern-layout]) .optionContent label {
      color: var(--primary-text-color);
      cursor: pointer;
      font-size: 14px;
      font-weight: var(--font-weight-medium, 500);
      line-height: 20px;
      overflow-wrap: anywhere;
    }

    :host([modern-layout]) md-checkbox {
      --md-checkbox-container-size: 18px;
      --md-checkbox-icon-size: 18px;

      --md-checkbox-selected-container-color: var(--group-accent);

      --md-checkbox-selected-hover-container-color: var(--group-accent);

      --md-checkbox-selected-focus-container-color: var(--group-accent);

      --md-checkbox-selected-pressed-container-color: var(--group-accent);

      flex-shrink: 0;
    }

    /* Delete group */

    :host([modern-layout]) .deleteCard {
      display: grid;
      gap: 12px;
      grid-template-columns: minmax(0, 1fr);
    }

    :host([modern-layout]) .deleteContent {
      align-items: start;
      display: grid;
      gap: 12px;
      grid-template-columns: auto minmax(0, 1fr);
      min-width: 0;
    }

    :host([modern-layout]) .deleteContent .cardIcon {
      background-color: color-mix(
        in srgb,
        var(--group-surface) 88%,
        var(--group-error-color)
      );
      color: var(--group-error-color);
    }

    :host([modern-layout]) .deleteContent h2 {
      color: var(--primary-text-color);
      font-size: 16px;
      font-weight: var(--font-weight-medium, 500);
      line-height: 24px;
      margin: 0;
      overflow-wrap: anywhere;
    }

    :host([modern-layout]) .deleteContent p {
      color: var(--deemphasized-text-color);
      font-size: 13px;
      line-height: 20px;
      margin: 4px 0 0;
      overflow-wrap: anywhere;
    }

    :host([modern-layout]) .deleteButton {
      --gr-button-padding: 8px 16px;
      --gr-button-text-color: var(--group-error-color);

      background-color: var(--group-surface);
      border: 1px solid var(--group-error-border);
      border-radius: 8px;
      box-sizing: border-box;
      display: inline-block;
      font-size: 13px;
      margin: 0;
      max-width: 100%;
      white-space: nowrap;
    }

    :host([modern-layout]) .deleteButton::part(md-text-button) {
      --md-text-button-container-shape: 7px;

      --md-text-button-label-text-color: var(--group-error-color);

      --md-text-button-hover-label-text-color: var(--group-error-color);

      --md-text-button-focus-label-text-color: var(--group-error-color);

      --md-text-button-pressed-label-text-color: var(--group-error-color);

      --md-text-button-hover-state-layer-color: var(--group-error-color);

      --md-text-button-pressed-state-layer-color: var(--group-error-color);

      background-color: transparent;
      border-radius: 7px;
      box-sizing: border-box;
      min-height: calc(var(--group-button-height) - 2px);
      width: 100%;
    }

    :host([modern-layout]) .deleteButton[disabled] {
      border-color: var(--group-divider);
    }

    /* Delete confirmation dialog */

    :host([modern-layout]) gr-dialog {
      box-sizing: border-box;
      max-width: calc(100vw - 32px);
    }

    :host([modern-layout]) #deleteGroupDialog {
      width: 30em;
    }

    :host([modern-layout]) .deleteDialogContent {
      display: flex;
      flex-direction: column;
      gap: 12px;
      min-width: 0;
    }

    :host([modern-layout]) .deleteDialogContent p {
      color: var(--primary-text-color);
      font-size: 14px;
      line-height: 22px;
      margin: 0;
      overflow-wrap: anywhere;
    }

    :host([modern-layout]) .deleteDialogContent .deleteWarning {
      color: var(--group-error-color);
      font-size: 13px;
      line-height: 20px;
    }

    /* Loading and error states */

    :host([modern-layout]) .listMessage {
      align-items: center;
      background-color: var(--group-surface);
      border: 1px solid var(--group-divider);
      border-radius: var(--group-card-radius);
      color: var(--deemphasized-text-color);
      display: flex;
      flex-direction: column;
      font-size: 14px;
      gap: 12px;
      justify-content: center;
      padding: 32px 16px;
      text-align: center;
    }

    :host([modern-layout]) .listMessage p {
      margin: 0;
    }

    /* Narrow mobile */

    @media screen and (max-width: 24em) {
      :host([modern-layout]) {
        --group-card-padding: var(--admin-section-body-padding);
        --group-card-gap: 12px;
      }

      :host([modern-layout]) .pageHeading h1 {
        font-size: var(--admin-page-title-font-size);
        line-height: var(--admin-page-title-line-height);
      }

      :host([modern-layout]) .uuidValue {
        font-size: 11px;
      }

      :host([modern-layout]) .uuidContainer {
        padding-inline: 8px;
      }

      :host([modern-layout]) .saveButton,
      :host([modern-layout]) .deleteButton {
        --gr-button-padding: 8px 12px;

        font-size: 12px;
      }

      :host([modern-layout]) .buttonContent {
        gap: 4px;
      }

      :host([modern-layout]) .buttonContent gr-icon {
        --gr-icon-size: 16px;
      }
    }

    /* Desktop */

    @media screen and (width > 53em) {
      :host([modern-layout]) {
        --group-card-padding: 18px;
        --group-card-gap: 16px;
        --group-field-gap: 20px;
      }

      :host([modern-layout]) .pageHeading {
        column-gap: var(--spacing-m);
        margin-block-end: 24px;
      }

      :host([modern-layout]) .pageHeading > gr-icon {
        --gr-icon-size: 26px;
      }

      :host([modern-layout]) .pageHeading h1 {
        font-size: var(--admin-page-title-font-size);
        line-height: var(--admin-page-title-line-height);
      }

      :host([modern-layout]) .pageHeading p {
        font-size: var(--admin-page-subtitle-font-size);
      }

      :host([modern-layout]) .cardIcon {
        flex-basis: 44px;
        height: 44px;
        width: 44px;
      }

      :host([modern-layout]) .cardHeading h2 {
        font-size: 18px;
        line-height: 26px;
      }

      :host([modern-layout]) .fieldRow {
        align-items: start;
        gap: 12px;
        grid-template-columns: minmax(0, 1fr) auto;
      }

      :host([modern-layout]) .fieldRow > .fieldActions {
        min-height: var(--group-field-height);
      }

      :host([modern-layout]) .fieldActions .saveButton {
        min-width: 142px;
      }

      :host([modern-layout]) .deleteCard {
        align-items: center;
        column-gap: 24px;
        grid-template-columns: minmax(0, 1fr) auto;
      }

      :host([modern-layout]) .deleteButton {
        min-width: 142px;
      }
    }

    /* Compact desktop */

    @media screen and (53em < width <= 70em) {
      :host([modern-layout]) {
        --group-card-padding: 16px;
      }

      :host([modern-layout]) .fieldActions .saveButton,
      :host([modern-layout]) .deleteButton {
        min-width: 132px;
      }
    }
  `,
];

export const groupLegacyStyles = css`
  :host(:not([modern-layout])) h3.edited:after {
    color: var(--deemphasized-text-color);
    content: ' *';
  }
  :host(:not([modern-layout])) gr-autogrow-textarea {
    background-color: var(--view-background-color);
    width: 100%;
  }
  :host(:not([modern-layout])) gr-autogrow-textarea:focus {
    border: 2px solid var(--input-focus-border-color);
  }

  :host([modern-layout]) .cardHeading .cardIcon {
    background-color: transparent;
    border-radius: 0;
    color: var(--group-accent);
    flex: 0 0 24px;
    height: 24px;
    width: 24px;
  }
  :host([modern-layout]) .cardHeading h2 {
    line-height: 24px;
  }
`;
