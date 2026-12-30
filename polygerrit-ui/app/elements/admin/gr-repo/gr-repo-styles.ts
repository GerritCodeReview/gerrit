/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css} from 'lit';
import {adminPaletteStyles} from '../../../styles/gr-admin-shared-styles';

export const repoStyles = [
  adminPaletteStyles,
  css`
    :host([modern-layout]) {
      --repo-card-surface: var(
        --admin-header-surface,
        var(--background-color-primary)
      );

      --repo-card-border: var(--admin-design-border);

      --repo-accent: var(--link-color);
      --repo-control-border: color-mix(
        in srgb,
        var(--repo-card-border) 72%,
        var(--deemphasized-text-color)
      );
      --repo-select-surface: color-mix(
        in srgb,
        var(--repo-card-surface) 94%,
        var(--primary-text-color)
      );
      --select-background-color: var(--repo-card-surface);

      --repo-card-header-surface: var(--admin-design-header);
      --repo-card-radius: var(--admin-card-radius);
      --repo-card-padding: 24px;
      --repo-card-gap: 16px;
      --repo-field-gap: 24px;
      --repo-control-column: minmax(0, 36%);

      --repo-highlight: color-mix(
        in srgb,
        var(--repo-card-surface) 88%,
        var(--repo-accent)
      );

      background-color: var(--admin-design-page);
      display: block;
      min-width: 0;
    }

    /*
         * gr-admin-view supplies its own repository heading and
         * Browse/View Changes buttons.
         */
    :host([modern-layout][admin-heading]) .info {
      display: none;
    }

    :host([modern-layout]) .info {
      margin-bottom: var(--spacing-xl);
    }

    /*
         * Main repository content.
         */
    :host([modern-layout]) .main.gr-form-styles {
      background: transparent;
      box-sizing: border-box;
      margin: 0 auto;
      max-width: var(--admin-repo-max-width, 1120px);
      min-width: 0;
      padding: 0;
      width: 100%;
    }

    :host([modern-layout]) #loadedContent,
    :host([modern-layout]) #form {
      box-sizing: border-box;
      min-width: 0;
      width: 100%;
    }

    :host([modern-layout]) #form {
      display: flex;
      flex-direction: column;
      gap: var(--repo-card-gap);
    }

    /*
         * Configuration cards.
         *
         * Each configuration section remains permanently expanded.
         */
    :host([modern-layout]) .repoCard {
      background-color: var(--repo-card-surface);
      border: 1px solid var(--repo-card-border);
      border-radius: var(--repo-card-radius);
      box-sizing: border-box;

      box-shadow: 0 1px 2px
        color-mix(in srgb, var(--primary-text-color) 6%, transparent);

      min-width: 0;
      padding: var(--repo-card-padding);
    }

    :host([modern-layout]) .repoCard fieldset {
      border: none;
      box-sizing: border-box;
      margin: 0;
      min-width: 0;
      padding: 0;
    }

    /*
         * Download commands.
         */
    :host([modern-layout]) #downloadContent {
      margin-bottom: var(--repo-card-gap);
    }

    :host([modern-layout]) #downloadCommands {
      display: block;
      min-width: 0;
      width: 100%;
    }

    /*
         * Shared card headings.
         */
    :host([modern-layout]) .cardHeader {
      align-items: center;
      background-color: var(--repo-card-header-surface);
      border-bottom: 1px solid var(--repo-card-border);
      border-start-start-radius: calc(var(--repo-card-radius) - 1px);
      border-start-end-radius: calc(var(--repo-card-radius) - 1px);
      display: flex;
      gap: 8px;
      margin-block-start: calc(-1 * var(--repo-card-padding));
      margin-block-end: 20px;
      margin-inline: calc(-1 * var(--repo-card-padding));
      min-width: 0;
      padding: 6px var(--repo-card-padding);
    }

    :host([modern-layout]) .cardIcon {
      align-items: center;
      color: var(--repo-accent);
      display: flex;
      flex: 0 0 24px;
      justify-content: center;
    }

    :host([modern-layout]) .cardIcon gr-icon {
      --gr-icon-size: 24px;

      color: inherit;
    }

    :host([modern-layout]) .cardHeading {
      flex: 1 1 auto;
      min-width: 0;
    }

    :host([modern-layout]) .cardHeading h2 {
      color: var(--primary-text-color);
      font-size: 20px;
      font-weight: 700;
      line-height: 24px;
      margin: 0;
      overflow-wrap: anywhere;
    }

    :host([modern-layout]) .cardHeading p {
      color: var(--deemphasized-text-color);
      font-size: 14px;
      line-height: 18px;
      margin: 0;
    }

    /*
         * Section-level unsaved-change indicator.
         */
    :host([modern-layout]) .dirtyMarker {
      color: var(--repo-accent);
      font-weight: 700;
      margin-inline-start: 4px;
    }

    /*
         * Repository information.
         */
    :host([modern-layout]) .informationFields {
      align-items: center;
      display: grid;
      gap: 20px var(--repo-field-gap);
      grid-template-columns:
        minmax(0, 38%)
        minmax(0, 1fr);
      padding: 0 12px;
    }

    :host([modern-layout]) .informationFields > * {
      min-width: 0;
    }

    :host([modern-layout]) .informationFields > .descriptionLabel {
      align-self: start;
      padding-block-start: 12px;
    }

    :host([modern-layout]) .informationFields h3 {
      color: var(--primary-text-color);
      font-size: 14px;
      font-weight: 600;
      line-height: 20px;
      margin: 0;
    }

    /*
         * Explanatory text for individual settings.
         */
    :host([modern-layout]) .settingHelp {
      color: var(--deemphasized-text-color);
      display: block;
      font-size: 13px;
      font-weight: var(--font-weight-normal, 400);
      line-height: 19px;
      margin-top: 2px;
      overflow-wrap: anywhere;
    }

    /*
         * Repository description.
         */
    :host([modern-layout]) #descriptionInput {
      --gr-autogrow-textarea-padding: 12px 14px;
      --gr-autogrow-textarea-border-width: 1px;
      --gr-textarea-border-color: var(--repo-control-border);
      --view-background-color: var(--repo-card-surface);

      appearance: none;
      background-color: var(--repo-card-surface);
      border: 1px solid var(--repo-control-border);
      border-radius: 10px;
      box-sizing: border-box;
      display: block;
      font-size: 14px;
      line-height: 20px;
      width: 100%;
    }

    :host([modern-layout]) #descriptionInput:not([disabled]):hover {
      border-color: var(--deemphasized-text-color);
    }

    :host([modern-layout]) #descriptionInput:not([disabled]):focus-within {
      border-color: var(--repo-accent);
      outline: 1px solid var(--repo-accent);
      outline-offset: 0;
    }

    :host([modern-layout]) #descriptionInput[disabled] {
      border-color: var(--repo-card-border);
      background-color: var(
        --gr-autogrow-textarea-disabled-color,
        var(--background-color-secondary, var(--repo-card-surface))
      );
    }

    /*
         * Ref storage.
         */
    :host([modern-layout]) .refStorageFields section {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      margin: 0;
      min-height: 40px;
    }

    :host([modern-layout]) .refStorageFields .title,
    :host([modern-layout]) .refStorageFields .value {
      color: var(--primary-text-color);
      font-size: 14px;
      margin: 0;
      padding: 0;
      width: auto;
    }

    :host([modern-layout]) .refStorageFields .title {
      color: var(--deemphasized-text-color);
    }

    :host([modern-layout]) #convertRefStorageBtn {
      --gr-button-padding: 8px 12px;

      margin: 0;
    }

    /*
         * Repository options and contributor agreements.
         */
    :host([modern-layout]) .repoCard fieldset .settingRow {
      align-items: center;
      border-top: 1px solid var(--repo-card-border);
      box-sizing: border-box;
      display: grid;
      gap: var(--repo-field-gap);
      grid-template-columns:
        minmax(0, 1fr)
        var(--repo-control-column);
      margin: 0;
      min-height: 64px;
      min-width: 0;
      padding: 12px;
    }

    /*
         * Highlight an individual setting while editing it,
         * or when its configured value has changed.
         */
    :host([modern-layout]) .settingRow.edited,
    :host([modern-layout]) .settingRow:focus-within {
      background-color: var(--repo-highlight);
      border-radius: 6px;
    }

    /*
         * Preserve server-dependent visibility of options such
         * as signed push support.
         */
    :host([modern-layout])
      .repoCard
      fieldset
      .settingRow.repositorySettings:not(.showConfig) {
      display: none;
    }

    :host([modern-layout]) .repoCard .settingRow .title {
      color: var(--primary-text-color);
      display: block;
      font-size: 14px;
      font-weight: 600;
      line-height: 20px;
      margin: 0;
      min-width: 0;
      overflow-wrap: anywhere;
      padding: 0;
      width: auto;
    }

    :host([modern-layout]) .repoCard .settingRow .value {
      display: flex;
      flex-direction: column;
      gap: 4px;
      margin: 0;
      min-width: 0;
      width: 100%;
    }

    /*
         * Material Web form controls.
         */
    :host([modern-layout]) .repoCard md-outlined-text-field {
      --md-outlined-field-top-space: 8px;
      --md-outlined-field-bottom-space: 8px;
      --md-outlined-field-leading-space: 12px;

      --md-outlined-text-field-container-shape: 6px;

      --md-outlined-text-field-outline-color: var(--border-color);

      background-color: var(--repo-card-surface);
      border-radius: 6px;
      box-sizing: border-box;
      max-width: 100%;
      min-width: 0;
      width: 100%;
    }

    :host([modern-layout]) .repoCard .settingRow md-outlined-text-field {
      --md-outlined-text-field-container-shape: 10px;
      --md-outlined-text-field-outline-color: var(--repo-control-border);
      --md-outlined-text-field-hover-outline-color: var(
        --deemphasized-text-color
      );
      --md-outlined-text-field-focus-outline-color: var(--repo-accent);
      --md-outlined-text-field-focus-outline-width: 2px;
      --md-outlined-text-field-input-text-color: var(--primary-text-color);
      --md-outlined-text-field-input-text-font: var(--font-family);
      --md-outlined-text-field-input-text-size: 14px;
      --md-outlined-text-field-input-text-line-height: 20px;
      --md-outlined-text-field-input-text-weight: var(
        --font-weight-medium,
        500
      );
      --md-outlined-field-top-space: 12px;
      --md-outlined-field-bottom-space: 12px;
      --md-outlined-field-leading-space: 14px;
      --md-outlined-field-trailing-space: 14px;

      background-color: var(--repo-card-surface);
      border-radius: 10px;
      box-shadow: none;
      min-height: 44px;
    }

    :host([modern-layout])
      .repoCard
      .settingRow
      md-outlined-text-field[disabled] {
      background-color: var(
        --background-color-secondary,
        var(--repo-card-surface)
      );
    }

    /* Match the elevation of the enabled repository form controls. */
    :host([modern-layout]) #descriptionInput:not([disabled]) {
      box-shadow: 0 1px 2px rgb(0 0 0 / 12%), 0 2px 4px rgb(0 0 0 / 6%);
    }

    :host([modern-layout]) #descriptionInput:not([disabled]):hover {
      box-shadow: 0 1px 2px rgb(0 0 0 / 14%), 0 3px 6px rgb(0 0 0 / 8%);
    }

    :host([modern-layout]) #descriptionInput:not([disabled]):focus-within {
      box-shadow: none;
    }

    /*
         * Plugin configuration.
         */
    /* Keep plugin groups vertical instead of inheriting the form row layout. */
    :host([modern-layout]) .pluginConfig > .pluginSection {
      border: 1px solid var(--repo-card-border);
      border-radius: 8px;
      display: block;
      margin: 0;
      min-height: 0;
      min-width: 0;
    }

    :host([modern-layout]) .pluginSection + .pluginSection {
      margin-top: 16px;
    }

    :host([modern-layout]) .pluginSection h3 {
      align-items: center;
      background-color: var(--repo-card-header-surface);
      border-bottom: 1px solid var(--repo-card-border);
      border-start-start-radius: 7px;
      border-start-end-radius: 7px;
      color: var(--primary-text-color);
      display: flex;
      font-size: 16px;
      font-weight: 600;
      gap: 8px;
      line-height: 24px;
      margin: 0;
      overflow-wrap: anywhere;
      padding: 12px;
    }

    :host([modern-layout]) .pluginSection h3 gr-icon {
      --gr-icon-size: 20px;

      flex-shrink: 0;
    }

    :host([modern-layout]) .pluginSection h3 > span {
      min-width: 0;
    }

    /*
         * Save actions.
         *
         * These appear at the bottom of the configuration page,
         * after all repository and plugin settings.
         */
    :host([modern-layout]) .saveActions {
      align-items: center;
      border-top: 1px solid var(--repo-card-border);
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      justify-content: flex-end;
      padding: 16px 0 24px;
    }

    :host([modern-layout]) .saveStatus {
      align-items: center;
      color: var(--deemphasized-text-color);
      display: flex;
      flex: 1 1 200px;
      font-size: 13px;
      gap: 8px;
      line-height: 20px;
    }

    :host([modern-layout]) .saveStatus gr-icon {
      --gr-icon-size: 20px;

      flex-shrink: 0;
    }

    :host([modern-layout]) .saveButtons {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      justify-content: flex-end;
    }

    :host([modern-layout]) .saveButtons gr-button {
      --gr-button-padding: 10px 16px;
    }

    :host([modern-layout]) .saveButtons #discardBtn {
      --button-background-color: transparent;
    }

    /*
         * Ref storage conversion dialog.
         */
    :host([modern-layout]) .warning {
      color: var(--warning-foreground);
    }

    :host([modern-layout]) .warning gr-icon {
      color: var(--warning-icon-color);
      margin-inline-end: var(--spacing-s);
      vertical-align: bottom;
    }

    /*
         * Pin a stable width so toggling the backup option does
         * not resize the dialog.
         */
    :host([modern-layout]) #convertRefStorageModal gr-dialog {
      width: calc(min(36em, 90vw));
    }

    :host([modern-layout]) #keepBackupOption {
      align-items: center;
      display: flex;
      gap: var(--spacing-s);
    }

    :host([modern-layout]) #keepBackupOption label {
      cursor: pointer;
    }

    /*
         * Mobile layout.
         *
         * Labels and explanatory text appear above the controls,
         * rather than squeezing everything into two columns.
         */
    @media only screen and (max-width: 53em) {
      :host([modern-layout]) {
        --repo-card-radius: 10px;
        --repo-card-padding: 16px;
        --repo-card-gap: 14px;
      }

      :host([modern-layout]) .cardHeader {
        margin-block-end: 12px;
      }

      :host([modern-layout]) .pluginSection > gr-repo-plugin-config {
        padding-inline: 12px;
      }

      :host([modern-layout]) .cardHeading h2 {
        font-size: 18px;
        line-height: 24px;
      }

      :host([modern-layout]) .informationFields {
        align-items: start;
        gap: 8px;
        grid-template-columns: minmax(0, 1fr);
        padding: 0;
      }

      :host([modern-layout]) .informationFields > .descriptionLabel {
        padding-block-start: 0;
      }

      :host([modern-layout]) .informationFields > fieldset:not(:last-child) {
        margin-bottom: 12px;
      }

      :host([modern-layout]) .refStorageFields section {
        gap: 8px;
      }

      :host([modern-layout]) #convertRefStorageBtn {
        margin-inline-start: auto;
      }

      :host([modern-layout]) .repoCard fieldset .settingRow {
        align-items: stretch;
        gap: 8px;
        grid-template-columns: minmax(0, 1fr);
        min-height: 0;
        padding: 16px 0;
      }

      :host([modern-layout]) .repoCard fieldset .settingRow.edited,
      :host([modern-layout]) .repoCard fieldset .settingRow:focus-within {
        box-shadow: 0 0 0 6px var(--repo-highlight);
      }

      :host([modern-layout]) .repoCard md-outlined-text-field {
        --md-outlined-field-top-space: 12px;
        --md-outlined-field-bottom-space: 12px;

        min-height: 44px;
      }

      :host([modern-layout]) .saveActions {
        align-items: stretch;
        flex-direction: column;
        gap: 10px;
      }

      :host([modern-layout]) .saveStatus {
        flex: 0 1 auto;
      }

      :host([modern-layout]) .saveButtons {
        justify-content: flex-end;
      }

      :host([modern-layout]) .saveButtons gr-button {
        --gr-button-padding: 12px 12px;
      }
    }

    @media only screen and (max-width: 30em) {
      :host([modern-layout]) .saveButtons {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
      }

      :host([modern-layout]) .saveButtons gr-button {
        width: 100%;
      }
    }

    .saveButtonContent {
      align-items: center;
      display: inline-flex;
      gap: var(--spacing-s);
      justify-content: center;
    }

    .saveButtonContent gr-icon {
      --gr-icon-size: 18px;

      color: inherit;
      flex-shrink: 0;
    }

    :host([modern-layout]) .saveActions[data-dirty] {
      position: sticky;
      bottom: calc(
        var(--admin-bottom-nav-height, 0px) + env(safe-area-inset-bottom, 0px) +
          8px
      );
      z-index: 2;
      background-color: var(--background-color-primary);
      border: 1px solid
        color-mix(
          in srgb,
          var(--deemphasized-text-color) 45%,
          var(--repo-card-border)
        );
      border-radius: 12px;
      box-shadow: 0 4px 16px rgb(0 0 0 / 22%), 0 1px 4px rgb(0 0 0 / 12%);
      padding: 12px 14px;
    }

    .saveActions[data-dirty] .saveStatus {
      color: var(--primary-text-color);
      font-size: 14px;
      font-weight: var(--font-weight-medium);
    }

    .saveActions[data-dirty] .unsavedIcon {
      color: var(--warning-foreground);
    }

    .saveActions[data-dirty] gr-button {
      --md-elevated-button-container-elevation: 0;
      --md-elevated-button-hover-container-elevation: 0;
      --md-elevated-button-focus-container-elevation: 0;
      --md-elevated-button-pressed-container-elevation: 0;
      font-weight: var(--font-weight-medium);
    }

    .saveActions[data-dirty] gr-button::part(md-text-button),
    .saveActions[data-dirty] gr-button::part(md-elevated-button) {
      border: 1px solid var(--repo-control-border);
      border-radius: 8px;
    }

    .saveActions[data-dirty] gr-button[primary]::part(md-elevated-button) {
      border-color: transparent;
    }

    @media screen and (width <= 53em) {
      :host([modern-layout]) .saveActions[data-dirty] .saveButtons {
        display: flex;
        flex-wrap: wrap;
      }

      .saveActions[data-dirty] .saveButtons gr-button {
        width: auto;
      }
    }

    @media screen and (width <= 30em) {
      .saveActions[data-dirty] {
        padding: 10px 12px;
      }

      .saveActions[data-dirty] .saveButtons {
        justify-content: flex-start;
      }

      .saveActions[data-dirty] .saveButtons gr-button {
        --gr-button-padding: 10px 12px;
        flex: 1 1 auto;
        min-width: 0;
      }
    }
  `,
];

export const repoLegacyStyles = css`
  :host(:not([modern-layout])) .info {
    margin-bottom: var(--spacing-xl);
  }
  :host(:not([modern-layout])) #convertRefStorageBtn {
    margin-left: var(--spacing-m);
  }
  :host(:not([modern-layout])) #keepBackupOption {
    align-items: center;
    display: flex;
    gap: var(--spacing-s);
  }
  :host(:not([modern-layout])) #keepBackupOption label {
    cursor: pointer;
  }
  /* Pin a stable width so toggling the backup option, which changes the
           amount of body text, does not resize the dialog. */
  :host(:not([modern-layout])) #convertRefStorageModal gr-dialog {
    width: calc(min(36em, 90vw));
  }
  :host(:not([modern-layout])) .warning {
    color: var(--warning-foreground);
  }
  :host(:not([modern-layout])) .warning gr-icon {
    color: var(--warning-icon-color);
    vertical-align: bottom;
    margin-right: var(--spacing-s);
  }
  :host(:not([modern-layout])) h2.edited:after {
    color: var(--deemphasized-text-color);
    content: ' *';
  }
  :host(:not([modern-layout])) #options .repositorySettings {
    display: none;
  }
  :host(:not([modern-layout])) #options .repositorySettings.showConfig {
    display: block;
  }
  :host(:not([modern-layout])) gr-autogrow-textarea {
    background-color: var(--view-background-color);
    width: 100%;
  }
  :host(:not([modern-layout])) gr-autogrow-textarea:focus {
    border: 2px solid var(--input-focus-border-color);
  }
`;
