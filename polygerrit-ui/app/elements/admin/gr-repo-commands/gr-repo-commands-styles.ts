/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css} from 'lit';
import {adminDialogStyles} from '../../../styles/gr-admin-dialog-styles';
import {adminPaletteStyles} from '../../../styles/gr-admin-shared-styles';

export const repoCommandsStyles = [
  adminPaletteStyles,
  adminDialogStyles,
  css`
    :host {
      --commands-surface: var(
        --admin-header-surface,
        var(--background-color-primary)
      );
      --commands-divider: var(--admin-design-border);
      --commands-header-surface: var(--admin-design-header);
      --commands-card-radius: var(--admin-card-radius);
      --commands-card-padding: 16px;
      --commands-card-gap: 16px;
      --commands-row-gap: 16px;
      --commands-button-height: 36px;
      --commands-button-radius: 8px;
      --commands-code-surface: color-mix(
        in srgb,
        var(--commands-surface) 94%,
        var(--primary-text-color)
      );
      --commands-shadow: 0 1px 3px
        color-mix(in srgb, var(--primary-text-color) 8%, transparent);
      box-sizing: border-box;
      display: block;
      max-width: 100%;
      min-width: 0;
      width: 100%;
    }
    .main.commandsPage {
      background-color: transparent;
      box-sizing: border-box;
      display: block;
      margin: 0 auto;
      max-width: 1120px;
      min-width: 0;
      padding: 0;
      width: 100%;
    }
    #loadedContent,
    #form {
      box-sizing: border-box;
      max-width: 100%;
      min-width: 0;
      width: 100%;
    }
    #form {
      display: flex;
      flex-direction: column;
      gap: var(--commands-card-gap);
    }
    #loading[hidden],
    #loadedContent[hidden] {
      display: none;
    }
    .pageHeading {
      align-items: center;
      display: var(--admin-detail-heading-display, grid);
      column-gap: 10px;
      row-gap: 4px;
      grid-template-columns: auto minmax(0, 1fr);
      margin: 0 0 24px;
      min-width: 0;
    }
    .pageHeading > gr-icon {
      --gr-icon-size: 22px;
      color: var(--primary-text-color);
      grid-column: 1;
      grid-row: 1;
    }
    .pageHeading h1 {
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
    .pageHeading p {
      color: var(--deemphasized-text-color);
      font-size: var(--admin-page-subtitle-font-size);
      font-weight: var(--font-weight-normal, 400);
      grid-column: 2;
      grid-row: 2;
      line-height: var(--admin-page-subtitle-line-height);
      margin: 0;
      min-width: 0;
      overflow-wrap: anywhere;
    }
    .commandCard {
      background-color: var(--commands-surface);
      border: 1px solid var(--commands-divider);
      border-radius: var(--commands-card-radius);
      box-shadow: var(--commands-shadow);
      box-sizing: border-box;
      display: block;
      margin: 0;
      max-width: 100%;
      min-width: 0;
      padding: var(--commands-card-padding);
      width: 100%;
    }
    .cardHeading {
      align-items: center;
      border-block-end: 1px solid var(--commands-divider);
      display: flex;
      background-color: var(--commands-header-surface);
      border-start-start-radius: calc(var(--commands-card-radius) - 1px);
      border-start-end-radius: calc(var(--commands-card-radius) - 1px);
      gap: 8px;
      margin-block-start: calc(-1 * var(--commands-card-padding));
      margin-inline: calc(-1 * var(--commands-card-padding));
      min-width: 0;
      padding: 12px var(--commands-card-padding);
    }
    .cardIcon {
      align-items: center;
      color: var(--link-color);
      display: flex;
      flex: 0 0 24px;
      justify-content: center;
    }
    .cardIcon gr-icon {
      --gr-icon-size: 24px;
      color: inherit;
    }
    .cardHeading h2 {
      color: var(--primary-text-color);
      font-size: 17px;
      font-weight: var(--font-weight-bold, 700);
      line-height: 24px;
      margin: 0;
      min-width: 0;
      overflow-wrap: anywhere;
    }
    .commandRow {
      align-items: start;
      box-sizing: border-box;
      display: grid;
      gap: var(--commands-row-gap);
      grid-template-columns: minmax(0, 1fr);
      min-width: 0;
      padding-block: 18px;
    }
    .commandRow + .commandRow {
      border-block-start: 1px solid var(--commands-divider);
    }
    .commandRow:last-child {
      padding-block-end: 0;
    }
    .commandContent {
      display: flex;
      flex-direction: column;
      gap: 6px;
      min-width: 0;
    }
    .commandContent h3 {
      color: var(--primary-text-color);
      font-size: 14px;
      font-weight: var(--font-weight-medium, 500);
      line-height: 22px;
      margin: 0;
      min-width: 0;
      overflow-wrap: anywhere;
    }
    .commandContent p {
      color: var(--deemphasized-text-color);
      font-size: 13px;
      line-height: 20px;
      margin: 0;
      min-width: 0;
      overflow-wrap: anywhere;
      white-space: normal;
    }
    .commandContent code {
      background-color: var(--commands-code-surface);
      border-radius: 4px;
      box-decoration-break: clone;
      color: var(--primary-text-color);
      font-family: var(--monospace-font-family, monospace);
      font-size: 12px;
      overflow-wrap: anywhere;
      padding: 2px 4px;
      white-space: normal;
    }
    .commandActions {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: var(--spacing-s);
      justify-content: flex-start;
      min-width: 0;
    }
    .commandButton {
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
    .buttonContent {
      align-items: center;
      display: inline-flex;
      gap: 6px;
      justify-content: center;
      min-width: 0;
      white-space: nowrap;
    }
    .buttonContent gr-icon {
      --gr-icon-size: 18px;
      color: inherit;
      flex: none;
    }
    @media screen and (width <= 53em) {
      .commandActions .commandButton {
        max-width: 100%;
      }
    }
    .commandButton::part(md-elevated-button) {
      --md-elevated-button-container-shape: var(--commands-button-radius);
      --md-elevated-button-container-height: var(--commands-button-height);
      --md-elevated-button-container-elevation: 0;
      --md-elevated-button-hover-container-elevation: 0;
      --md-elevated-button-focus-container-elevation: 0;
      --md-elevated-button-pressed-container-elevation: 0;
      border-radius: var(--commands-button-radius);
      box-shadow: none;
      box-sizing: border-box;
      min-height: var(--commands-button-height);
      width: 100%;
    }
    .commandButton[primary] {
      border-radius: var(--commands-button-radius);
    }
    .secondaryButton {
      --button-background-color: var(--commands-surface);
      --gr-button-text-color: var(--primary-text-color);
      background-color: var(--commands-surface);
      border: 1px solid var(--commands-divider);
      border-radius: var(--commands-button-radius);
    }
    .secondaryButton::part(md-elevated-button),
    .secondaryButton::part(md-text-button) {
      border-radius: calc(var(--commands-button-radius) - 1px);
      box-shadow: none;
      box-sizing: border-box;
      min-height: calc(var(--commands-button-height) - 2px);
      width: 100%;
    }
    .secondaryButton::part(md-text-button) {
      --md-text-button-container-shape: calc(
        var(--commands-button-radius) - 1px
      );
      --md-text-button-container-height: calc(
        var(--commands-button-height) - 2px
      );
      --md-text-button-label-text-color: var(--primary-text-color);
      --md-text-button-hover-label-text-color: var(--primary-text-color);
      --md-text-button-focus-label-text-color: var(--primary-text-color);
      --md-text-button-pressed-label-text-color: var(--primary-text-color);
      --md-text-button-hover-state-layer-color: var(--primary-text-color);
      --md-text-button-pressed-state-layer-color: var(--primary-text-color);
    }
    .pluginCard {
      display: block;
    }
    .pluginContent {
      box-sizing: border-box;
      display: block;
      max-width: 100%;
      min-width: 0;
      padding-block-start: 16px;
      width: 100%;
    }
    .pluginContent > gr-endpoint-decorator {
      box-sizing: border-box;
      display: block;
      max-width: 100%;
      min-width: 0;
      width: 100%;
    }
    .pluginCard:not(:has(gr-endpoint-decorator > :not(gr-endpoint-param))) {
      display: none;
    }
    .loadingMessage {
      align-items: center;
      background-color: var(--commands-surface);
      border: 1px solid var(--commands-divider);
      border-radius: var(--commands-card-radius);
      color: var(--deemphasized-text-color);
      display: flex;
      font-size: 14px;
      justify-content: center;
      min-height: 64px;
      padding: 24px 16px;
      text-align: center;
    }
    #createChangeDialog {
      box-sizing: border-box;
      max-width: calc(100vw - 32px);
    }
    @media screen and (max-width: 24em) {
      :host {
        --commands-card-padding: var(--admin-section-body-padding);
        --commands-card-gap: 12px;
        --commands-row-gap: 12px;
      }
      :host .pageHeading {
        column-gap: 8px;
        margin-block-end: 20px;
      }
      :host .pageHeading h1 {
        font-size: var(--admin-page-title-font-size);
        line-height: var(--admin-page-title-line-height);
      }
      :host .commandButton {
        --gr-button-padding: 8px 12px;
        font-size: 12px;
      }
    }
    @media screen and (width > 53em) {
      :host {
        --commands-card-padding: 24px;
        --commands-card-gap: 24px;
        --commands-row-gap: 24px;
      }
      :host .pageHeading {
        column-gap: var(--spacing-m);
        margin-block-end: 28px;
      }
      :host .pageHeading > gr-icon {
        --gr-icon-size: 26px;
      }
      :host .pageHeading h1 {
        font-size: var(--admin-page-title-font-size);
        line-height: var(--admin-page-title-line-height);
      }
      :host .pageHeading p {
        font-size: var(--admin-page-subtitle-font-size);
      }
      :host .cardHeading h2 {
        font-size: 18px;
        line-height: 26px;
      }
      :host .commandRow {
        align-items: center;
        grid-template-columns: minmax(0, 1fr) auto;
        padding-block: 20px;
      }
      :host .commandRow:last-child {
        padding-block-end: 0;
      }
      :host .commandContent h3 {
        font-size: 15px;
      }
      :host .commandContent p {
        font-size: 13px;
        line-height: 22px;
      }
      :host .commandActions {
        justify-content: flex-end;
      }
      :host .commandButton {
        min-width: 164px;
      }
    }
    @media screen and (53em < width <= 70em) {
      :host {
        --commands-card-padding: 20px;
        --commands-card-gap: 20px;
        --commands-row-gap: 16px;
      }
      :host .commandButton {
        min-width: 152px;
      }
    }
    @media screen and (max-width: 24em) {
      :host .buttonContent {
        gap: 4px;
      }
      :host .buttonContent gr-icon {
        --gr-icon-size: 16px;
      }
    }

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
  `,
];
