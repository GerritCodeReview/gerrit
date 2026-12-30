/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css} from 'lit';
import {
  adminActionButtonContentStyles,
  adminPaletteStyles,
} from '../../../styles/gr-admin-shared-styles';

export const repoAccessStyles = [
  adminPaletteStyles,
  css`
    :host([modern-layout]) {
      --access-surface: var(--background-color-primary);
      --access-divider: var(--admin-design-border);
      --access-control-border: color-mix(
        in srgb,
        var(--access-divider) 72%,
        var(--deemphasized-text-color)
      );
      --access-select-surface: color-mix(
        in srgb,
        var(--access-surface) 94%,
        var(--primary-text-color)
      );
      --access-subtle: color-mix(
        in srgb,
        var(--access-surface) 95%,
        var(--primary-text-color)
      );
      --access-danger: var(--error-text-color, #b3261e);
      --access-radius: var(--admin-card-radius);
      --access-field-height: 36px;
      --access-shadow: 0 1px 3px
        color-mix(in srgb, var(--primary-text-color) 8%, transparent);
      background-color: var(--admin-design-page);
      display: block;
      min-width: 0;
      width: 100%;
    }
    :host([modern-layout]) .main {
      box-sizing: border-box;
      max-width: 1120px;
      margin: 0 auto;
      min-width: 0;
    }
    :host([modern-layout]) .accessHeader {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: center;
      gap: 12px;
      margin-bottom: 24px;
    }
    :host([modern-layout]) .pageHeading {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr);
      align-items: center;
      gap: 4px 10px;
      min-width: 0;
    }
    :host([modern-layout]) .pageHeading gr-icon {
      --gr-icon-size: 26px;
      grid-column: 1;
      grid-row: 1;
      color: var(--primary-text-color);
    }
    :host([modern-layout]) .pageHeading h1 {
      grid-column: 2;
      grid-row: 1;
      font-size: var(--admin-page-title-font-size);
      line-height: var(--admin-page-title-line-height);
      font-weight: var(--font-weight-bold, 700);
      margin: 0;
      overflow-wrap: anywhere;
    }
    :host([modern-layout]) .pageHeading p {
      grid-column: 2;
      grid-row: 2;
      color: var(--deemphasized-text-color);
      font-size: var(--admin-page-subtitle-font-size);
      line-height: var(--admin-page-subtitle-line-height);
      margin: 0;
    }
    :host([modern-layout]) .sharedHeading,
    :host([modern-layout]) .adminTabs {
      display: none;
    }
    /* Keep size containment on the content, not the fixed reference pane. */
    :host([modern-layout][desktop-layout]) .main {
      container-type: inline-size;
    }
    @container (max-width: 580px) {
      :host([modern-layout][desktop-layout]) .accessHeader {
        grid-template-columns: minmax(0, 1fr);
      }
      :host([modern-layout][desktop-layout]) .accessHeader .topLevelButtons {
        justify-content: flex-start;
      }
      :host([modern-layout][desktop-layout]) .filterRow {
        grid-template-columns: minmax(0, 1fr);
      }
    }
    :host([modern-layout]) #referenceIndexToggle[aria-expanded='true'] {
      background: var(--access-subtle);
    }
    :host([modern-layout]) .topLevelButtons {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: flex-end;
      gap: 8px;
      min-width: 0;
    }
    :host([modern-layout]) gr-button {
      --gr-button-padding: 5px 12px;
      flex-shrink: 0;
      font-size: 13px;
      white-space: nowrap;
    }
    :host([modern-layout]) gr-button::part(md-elevated-button) {
      --md-elevated-button-container-shape: 8px;
      --md-elevated-button-container-height: 36px;
      --md-elevated-button-container-elevation: 0;
      --md-elevated-button-hover-container-elevation: 0;
    }
    :host([modern-layout]) gr-button[hidden],
    :host([modern-layout]) [hidden] {
      display: none !important;
    }
    :host([modern-layout]) .secondary {
      border: 1px solid var(--access-divider);
      background: var(--access-surface);
      border-radius: 8px;
      --gr-button-text-color: var(--primary-text-color);
    }
    :host([modern-layout]) .secondary::part(md-text-button) {
      --md-text-button-label-text-color: var(--primary-text-color);
      --md-text-button-container-shape: 7px;
      --md-text-button-container-height: 34px;
      min-height: 34px;
    }
    :host([modern-layout]) #loading {
      padding: 24px;
      color: var(--deemphasized-text-color);
      text-align: center;
    }
    :host([modern-layout]) #loadedContent {
      display: flex;
      flex-direction: column;
      gap: 12px;
      min-width: 0;
    }
    :host([modern-layout]) .inheritanceCard,
    :host([modern-layout]) .emptyState {
      border: 1px solid var(--access-divider);
      border-radius: var(--access-radius);
      background: var(--access-surface);
      box-shadow: var(--access-shadow);
      padding: 12px 16px;
      min-width: 0;
    }
    :host([modern-layout]) .inheritanceCard h2 {
      font-size: 18px;
      line-height: 26px;
      font-weight: var(--font-weight-bold, 700);
      margin: 0 0 8px;
      border-bottom: 1px solid var(--access-divider);
      padding-bottom: 8px;
    }
    :host([modern-layout]) #inheritsFrom {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 6px;
      min-width: 0;
    }
    :host([modern-layout]) .rightsText {
      font-size: 13px;
      font-weight: var(--font-weight-medium, 500);
    }
    :host([modern-layout]) .fieldHelp {
      color: var(--deemphasized-text-color);
      font-size: 13px;
      line-height: 20px;
      margin: 0;
    }
    :host([modern-layout]) .parentRepoLink {
      display: flex;
      align-items: flex-start;
      min-width: 0;
    }
    :host([modern-layout]) #inheritFromName {
      display: inline-flex;
      flex: 0 1 auto;
      align-items: flex-start;
      gap: 8px;
      width: fit-content;
      min-width: 0;
      max-width: 100%;
      color: var(--primary-text-color);
      font-weight: var(--font-weight-medium, 500);
      line-height: 20px;
      text-decoration: none;
    }
    :host([modern-layout]) #inheritFromName gr-icon {
      --gr-icon-size: 18px;
      flex-shrink: 0;
      margin-top: 1px;
      color: var(--deemphasized-text-color);
    }
    :host([modern-layout]) #inheritFromName span {
      min-width: 0;
      overflow-wrap: anywhere;
    }
    :host([modern-layout]) #inheritFromName:focus-visible {
      outline: 2px solid var(--primary-text-color);
      outline-offset: 3px;
      border-radius: 2px;
    }
    :host([modern-layout]) #inheritFromName:hover {
      color: var(--primary-text-color);
      text-decoration: none;
    }
    :host([modern-layout]) #inheritFromName:hover span {
      text-decoration: underline;
    }
    :host([modern-layout]) #editInheritFromInput {
      display: block;
      width: 100%;
      max-width: 480px;
      min-width: 0;
      --gr-autocomplete-height: var(--access-field-height);
      --gr-autocomplete-text-field-border-radius: 8px;
      --gr-autocomplete-text-field-padding: 0;
      --view-background-color: var(--access-surface);
      --prominent-border-color: var(--access-control-border);
      --md-outlined-text-field-container-shape: 8px;
      --md-outlined-field-top-space: 8px;
      --md-outlined-field-bottom-space: 8px;
    }
    :host([modern-layout]) .weblinks {
      display: grid;
      gap: 6px;
      margin-top: 10px;
      padding-top: 8px;
      border-top: 1px solid var(--access-divider);
      min-width: 0;
    }
    :host([modern-layout]) .historyLinks {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }
    :host([modern-layout]) .historyChip {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      box-sizing: border-box;
      min-height: 32px;
      min-width: 0;
      max-width: 100%;
      padding: 0 12px;
      border: 1px solid var(--access-divider);
      border-radius: 999px;
      color: var(--primary-text-color);
      font-size: 13px;
      font-weight: var(--font-weight-medium, 500);
      text-decoration: none;
    }
    :host([modern-layout]) .historyChip:hover {
      border-color: var(--deemphasized-text-color);
    }
    :host([modern-layout]) .historyChip:focus-visible {
      outline: 2px solid var(--link-color);
      outline-offset: 2px;
    }
    :host([modern-layout]) .historyChip gr-icon {
      --gr-icon-size: 16px;
      color: var(--deemphasized-text-color);
      flex-shrink: 0;
    }
    :host([modern-layout]) .historyChip span {
      min-width: 0;
      overflow-wrap: anywhere;
    }
    :host([modern-layout]:not([desktop-layout])) .historyChip {
      min-height: 36px;
    }
    :host([modern-layout]) gr-access-section {
      display: block;
      min-width: 0;
    }
    :host([modern-layout]) .referenceContainer {
      display: flex;
      justify-content: flex-start;
    }
    :host([modern-layout]) .emptyState {
      color: var(--deemphasized-text-color);
      text-align: center;
    }
    :host([modern-layout]:not([desktop-layout])) .main {
      display: var(--admin-page-display, block);
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: var(--admin-page-rows, none);
      grid-row: var(--admin-page-row, auto);
      align-self: var(--admin-page-align, auto);
      max-width: none;
      width: 100%;
    }
    :host([modern-layout]:not([desktop-layout])) .accessHeader {
      grid-row: 1;
      margin: 0;
    }
    :host([modern-layout]:not([desktop-layout]))
      .accessHeader[data-shared-heading] {
      background: var(--access-surface);
      grid-template-columns: auto minmax(0, 1fr) auto;
      grid-template-rows:
        minmax(var(--repo-mobile-title-height, 44px), auto)
        auto;
      align-content: start;
      min-height: var(--repo-mobile-header-min-height, 110px);
      padding: var(--repo-mobile-header-padding, 8px 16px 16px);
      box-sizing: border-box;
      column-gap: var(--repo-mobile-header-gap, 10px);
      row-gap: var(--repo-mobile-header-row-gap, 2px);
    }
    :host([modern-layout]:not([desktop-layout]))
      .accessHeader[data-shared-heading]
      .pageHeading {
      display: none;
    }
    :host([modern-layout]:not([desktop-layout]))
      .accessHeader[data-shared-heading]
      .sharedHeading {
      display: contents;
    }
    :host([modern-layout]:not([desktop-layout]))
      .accessHeader[data-shared-heading]
      .topLevelButtons {
      grid-column: 3;
      grid-row: 1;
    }
    :host([modern-layout]:not([desktop-layout]))
      .adminTabs[data-shared-heading] {
      display: var(--admin-list-tabs-display, block);
    }
    :host([modern-layout]:not([desktop-layout])) #loadedContent,
    :host([modern-layout]:not([desktop-layout])) #loading {
      grid-row: 4;
      margin: 12px;
    }
    :host([modern-layout]:not([desktop-layout])) .inheritanceCard {
      padding: 12px;
    }
    :host([modern-layout]:not([desktop-layout]))
      .accessHeader[data-editing]
      .topLevelButtons {
      grid-column: 1 / -1;
      grid-row: 3;
      margin-top: 8px;
    }
    :host([modern-layout]:not([desktop-layout]))
      .accessHeader:not([data-shared-heading]) {
      padding: 12px;
    }
    :host([modern-layout]:not([desktop-layout])) .pageHeading h1 {
      font-size: var(--admin-page-title-font-size);
      line-height: var(--admin-page-title-line-height);
    }
    :host([modern-layout][narrow-layout]) gr-button {
      --gr-button-padding: 5px 10px;
      font-size: 12px;
    }
  `,
  adminActionButtonContentStyles,
  css`
    :host([modern-layout]) .buttonContent gr-icon {
      --gr-icon-size: 18px;
      flex: none;
      color: inherit;
    }

    :host([modern-layout]) .inheritanceCard h2,
    :host([modern-layout]) .historyLabel {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    :host([modern-layout]) .inheritanceCard h2 gr-icon {
      --gr-icon-size: 22px;
      flex: none;
      color: var(--link-color);
    }
    :host([modern-layout]) .historyLabel gr-icon {
      --gr-icon-size: 18px;
      flex: none;
      color: var(--deemphasized-text-color);
    }
    :host([modern-layout][narrow-layout]) .topLevelButtons .buttonContent {
      gap: 4px;
    }
    :host([modern-layout][narrow-layout])
      .topLevelButtons
      .buttonContent
      gr-icon {
      --gr-icon-size: 16px;
    }

    /* Keep editing actions reachable without pinning the entire header. */
    :host([modern-layout]) .editToolbar {
      position: sticky;
      top: var(--main-header-height, 0px);
      z-index: 2;
      background: var(--access-surface);
      border: 1px solid var(--access-divider);
      border-radius: 8px;
      padding: 6px 10px;
      margin-bottom: 10px;
      box-shadow: var(--access-shadow);
    }
    :host([modern-layout]) .accessControls {
      display: grid;
      gap: 10px;
      min-width: 0;
    }
    :host([modern-layout]) .filterRow {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 240px);
      align-items: center;
      gap: 12px;
      min-width: 0;
    }
    :host([modern-layout]) .referenceTools,
    :host([modern-layout]) .expandActions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }
    :host([modern-layout]) #accessFilter,
    :host([modern-layout]) #jumpReference {
      box-sizing: border-box;
      width: 100%;
      min-width: 0;
      background: var(--access-surface);
      border-radius: 8px;
      height: var(--access-field-height);
      --md-outlined-field-top-space: 8px;
      --md-outlined-field-bottom-space: 8px;
    }
    :host([modern-layout]) #accessFilter {
      --md-outlined-text-field-container-shape: 8px;
      --md-outlined-text-field-outline-color: var(--access-control-border);
      --md-outlined-text-field-hover-outline-color: var(
        --deemphasized-text-color
      );
      --md-outlined-text-field-focus-outline-color: var(--link-color);
      --md-outlined-text-field-focus-outline-width: 2px;
      --md-outlined-text-field-input-text-size: 14px;
      --md-outlined-text-field-input-text-line-height: 20px;
    }
    :host([modern-layout]) .jumpReferenceControl {
      position: relative;
      min-width: 0;
    }
    :host([modern-layout]) #jumpReference {
      --md-outlined-button-container-height: var(--access-field-height);
      --md-outlined-button-container-shape: 8px;
      --md-outlined-button-label-text-font: var(--font-family);
      --md-outlined-button-label-text-size: 14px;
      --md-outlined-button-label-text-weight: var(--font-weight-medium);
      --md-outlined-button-label-text-color: var(--deemphasized-text-color);
      --md-outlined-button-hover-label-text-color: var(
        --deemphasized-text-color
      );
      --md-outlined-button-focus-label-text-color: var(
        --deemphasized-text-color
      );
      --md-outlined-button-pressed-label-text-color: var(
        --deemphasized-text-color
      );
      --md-outlined-button-hover-state-layer-color: var(--link-color);
      --md-outlined-button-pressed-state-layer-color: var(--link-color);
      --md-outlined-button-leading-space: 12px;
      --md-outlined-button-trailing-space: 12px;
      --md-outlined-button-outline-color: var(--access-divider);
      --md-outlined-button-hover-outline-color: var(--deemphasized-text-color);
      --md-outlined-button-focus-outline-color: var(--link-color);
      display: flex;
    }
    :host([modern-layout]) #jumpReference .jumpReferenceContent {
      display: flex;
      align-items: center;
      gap: 8px;
      width: 100%;
      min-width: 0;
    }
    :host([modern-layout]) #jumpReference .jumpReferenceContent > span {
      flex: 1 1 auto;
      min-width: 0;
    }
    :host([modern-layout]) #jumpReference gr-icon {
      --gr-icon-size: 20px;
      flex: 0 0 auto;
    }
    /* The jump control opens a menu, rather than accepting text. */
    :host([modern-layout]) #jumpReference:not([disabled]) {
      background-color: var(--access-select-surface);
      box-shadow: 0 1px 2px rgb(0 0 0 / 12%), 0 2px 4px rgb(0 0 0 / 6%);
    }
    :host([modern-layout]) #jumpReference:not([disabled]):hover {
      box-shadow: 0 1px 2px rgb(0 0 0 / 14%), 0 3px 6px rgb(0 0 0 / 8%);
    }
    :host([modern-layout]) #jumpReference:focus-within,
    :host([modern-layout])
      #jumpReference:is([aria-expanded='true'], [data-aria-expanded='true']) {
      --md-outlined-button-outline-color: var(--link-color);
      --md-outlined-button-outline-width: 2px;
      box-shadow: none;
    }
    :host([modern-layout]) #jumpReferenceMenu {
      --md-menu-container-color: var(--access-surface);
      --md-menu-container-shape: 8px;
      --md-menu-item-label-text-color: var(--primary-text-color);
      --md-menu-item-one-line-container-height: 40px;
      min-width: min(120px, calc(100vw - 24px));
      max-width: min(360px, calc(100vw - 24px));
      max-height: min(400px, 60vh);
    }
    /* Size the desktop menu from its actual trigger column, not the
         * viewport. The menu can still grow for longer reference names. */
    :host([modern-layout][desktop-layout]) .jumpReferenceControl {
      container-type: inline-size;
    }
    :host([modern-layout][desktop-layout]) #jumpReferenceMenu {
      min-width: 100cqw;
      max-width: max(100cqw, min(360px, calc(100vw - 24px)));
    }
    :host([modern-layout]) #jumpReferenceMenu [slot='headline'] {
      overflow-wrap: anywhere;
      white-space: normal;
    }
    :host([modern-layout]) #accessFilter gr-icon {
      --gr-icon-size: 20px;
    }
    :host([modern-layout]) .referenceTools {
      justify-content: space-between;
    }
    :host([modern-layout]) .accessCount {
      font-size: 13px;
      color: var(--deemphasized-text-color);
    }
    :host([modern-layout]) .expandActions {
      justify-content: flex-end;
    }
    :host([modern-layout]) .referenceList {
      display: flex;
      flex-direction: column;
      gap: 10px;
      min-width: 0;
    }
    :host([modern-layout]) gr-access-section {
      scroll-margin-top: calc(var(--main-header-height, 0px) + 16px);
      border-radius: var(--access-radius);
      outline: 2px solid transparent;
      outline-offset: 2px;
    }
    :host([modern-layout]) gr-access-section:focus,
    :host([modern-layout]) gr-access-section[data-index-highlight] {
      outline-color: var(--link-color, #1967d2);
    }
    :host([modern-layout]) .editing gr-access-section {
      scroll-margin-top: calc(var(--main-header-height, 0px) + 128px);
    }
    :host([modern-layout]) .main:not(.editing) #loadedContent {
      gap: 12px;
    }
    /* Align inheritance labels and values when the content is wide enough. */
    :host([modern-layout][desktop-layout]) #inheritsFrom,
    :host([modern-layout][desktop-layout]) .weblinks {
      grid-template-columns: 160px minmax(0, 1fr);
      align-items: center;
      column-gap: 12px;
    }
    :host([modern-layout][desktop-layout]) #inheritsFrom .fieldHelp:last-child {
      grid-column: 2;
    }
    @container (max-width: 580px) {
      :host([modern-layout][desktop-layout]) #inheritsFrom,
      :host([modern-layout][desktop-layout]) .weblinks {
        grid-template-columns: minmax(0, 1fr);
      }
      :host([modern-layout][desktop-layout])
        #inheritsFrom
        .fieldHelp:last-child {
        grid-column: auto;
      }
    }
    :host([modern-layout]:not([desktop-layout])) .editToolbar {
      grid-row: 3;
      margin: 8px 12px 0;
    }
    :host([modern-layout]:not([desktop-layout])) .editToolbar .topLevelButtons {
      margin: 0;
      justify-content: flex-end;
    }
    :host([modern-layout]:not([desktop-layout])) .filterRow {
      grid-template-columns: minmax(0, 1fr) minmax(0, min(120px, 44%));
      gap: 8px;
    }
    :host([modern-layout]:not([desktop-layout])) #accessFilter {
      --md-outlined-text-field-input-text-size: 13px;
      --md-outlined-field-leading-space: 10px;
      --md-outlined-field-content-space: 6px;
      --md-outlined-field-with-trailing-content-trailing-space: 8px;
    }
    :host([modern-layout]:not([desktop-layout])) #jumpReference {
      --md-outlined-button-label-text-size: 12px;
      --md-outlined-button-leading-space: 10px;
      --md-outlined-button-trailing-space: 8px;
    }
    :host([modern-layout]:not([desktop-layout])) #jumpReference gr-icon {
      --gr-icon-size: 18px;
    }
    :host([modern-layout]:not([desktop-layout])) .referenceTools {
      align-items: flex-start;
    }
    :host([modern-layout]:not([desktop-layout])) .expandActions {
      justify-content: flex-start;
    }

    /* The additional reference pane is never displayed on mobile. */
    :host([modern-layout]) .referenceIndexPane {
      display: none;
    }

    @media screen and (width > 53em) {
      /* Optional desktop-only pane, beside the existing administration nav. */
      :host([modern-layout]) .referenceIndexPane:not([hidden]) {
        display: flex;
        flex-direction: column;
        gap: 12px;
        position: fixed;
        inset-block-start: var(--main-header-height, 48px);
        inset-block-end: 0;
        inset-inline-start: var(--admin-sidebar-width);
        width: var(--admin-access-index-width);
        box-sizing: border-box;
        padding: 20px 12px 12px;
        background: var(--admin-nav-background);
        border-inline-end: 1px solid var(--admin-sidebar-divider);
        min-width: 0;
        z-index: 1;
      }

      :host([modern-layout]) .referenceIndexHeader {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        min-width: 0;
      }

      :host([modern-layout]) .referenceIndexClose {
        --md-icon-button-state-layer-width: 32px;
        --md-icon-button-state-layer-height: 32px;
        --md-icon-button-icon-size: 18px;
        flex: none;
      }

      :host([modern-layout]) .referenceIndexHeading {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 13px;
        font-weight: var(--font-weight-medium, 500);
        margin: 0;
      }

      :host([modern-layout]) .referenceIndexTotal,
      :host([modern-layout]) .referenceIndexCount {
        color: var(--deemphasized-text-color);
        font-size: 11px;
        font-variant-numeric: tabular-nums;
        font-weight: 500;
        flex: none;
        border-radius: 999px;
        background: var(--admin-nav-hover);
        min-width: 20px;
        padding: 1px 6px;
        box-sizing: border-box;
        text-align: center;
      }

      :host([modern-layout]) #referenceIndexFilter {
        flex: none;
        width: 100%;
        min-width: 0;
        height: 36px;
        background: var(--background-color-primary);
        border-radius: 8px;
        --md-outlined-text-field-container-shape: 8px;
        --md-outlined-text-field-outline-color: var(--border-color);
        --md-outlined-text-field-focus-outline-color: var(--link-color);
        --md-outlined-text-field-focus-outline-width: 2px;
        --md-outlined-text-field-input-text-size: 12px;
        --md-outlined-text-field-input-text-line-height: 16px;
        --md-outlined-field-top-space: 10px;
        --md-outlined-field-bottom-space: 10px;
        --md-outlined-field-leading-space: 8px;
        --md-outlined-field-content-space: 6px;
        --md-outlined-field-with-trailing-content-trailing-space: 4px;
      }

      :host([modern-layout]) #referenceIndexFilter gr-icon {
        --gr-icon-size: 18px;
      }

      :host([modern-layout]) #referenceIndexFilter md-icon-button {
        --md-icon-button-state-layer-width: 28px;
        --md-icon-button-state-layer-height: 28px;
        --md-icon-button-icon-size: 16px;
      }

      :host([modern-layout]) .referenceIndexList {
        list-style: none;
        padding: 0 2px;
        margin: 0;
        flex: 1 1 auto;
        min-height: 0;
        overflow-y: auto;
        overscroll-behavior-y: contain;
        scrollbar-width: thin;
        scrollbar-gutter: stable;
        min-width: 0;
      }

      :host([modern-layout]) .referenceIndexList li {
        margin: 2px 0;
      }

      :host([modern-layout]) .referenceIndexButton {
        width: 100%;
        display: flex;
        min-width: 0;
        --md-text-button-container-height: auto;
        --md-text-button-container-shape: 6px;
        --md-text-button-label-text-font: var(--font-family);
        --md-text-button-label-text-size: 12px;
        --md-text-button-label-text-weight: 400;
        --md-text-button-label-text-color: var(--primary-text-color);
        --md-text-button-hover-label-text-color: var(--primary-text-color);
        --md-text-button-focus-label-text-color: var(--primary-text-color);
        --md-text-button-pressed-label-text-color: var(--primary-text-color);
        --md-text-button-hover-state-layer-color: var(--link-color);
        --md-text-button-pressed-state-layer-color: var(--link-color);
        --md-text-button-leading-space: 8px;
        --md-text-button-trailing-space: 8px;
      }

      :host([modern-layout]) .referenceIndexContent {
        display: flex;
        align-items: flex-start;
        gap: 8px;
        width: 100%;
        min-width: 0;
        min-height: 30px;
        box-sizing: border-box;
        padding-block: 4px;
        text-align: start;
        white-space: normal;
      }

      :host([modern-layout]) .referenceIndexButton gr-icon {
        --gr-icon-size: 16px;

        color: var(--deemphasized-text-color);
        flex: none;
      }

      :host([modern-layout]) .referenceIndexName {
        flex: 1 1 auto;
        min-width: 0;
        overflow-wrap: anywhere;
      }
      :host([modern-layout]) .referenceIndexEmpty {
        color: var(--deemphasized-text-color);
        font-size: 12px;
        padding: 8px 4px;
      }
    }
  `,
  css`
    :host([modern-layout]) .editToolbar {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      justify-content: space-between;
      top: auto;
      bottom: calc(
        var(--admin-bottom-nav-height, 0px) + env(safe-area-inset-bottom, 0px) +
          8px
      );
      margin: 0;
    }
    :host([modern-layout]) .editStatus {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      color: var(--deemphasized-text-color);
    }
    :host([modern-layout]) .editStatus gr-icon {
      --gr-icon-size: 18px;
    }
    :host([modern-layout]:not([desktop-layout])) .editToolbar {
      grid-row: auto;
      margin: 0;
    }
    :host([modern-layout]) .inheritanceCard h2 {
      background: var(--admin-design-header);
      border-start-start-radius: calc(var(--access-radius) - 1px);
      border-start-end-radius: calc(var(--access-radius) - 1px);
      margin-block-start: -12px;
      margin-inline: -16px;
      padding: 10px 16px;
    }
    :host(:not([desktop-layout])) .inheritanceCard h2 {
      margin-inline: -12px;
      padding-inline: 12px;
    }
    :host([modern-layout]) .main.editing gr-access-section {
      scroll-margin-top: calc(var(--main-header-height, 0px) + 16px);
    }
  `,
];

export const repoAccessLegacyStyles = css`
  :host(:not([modern-layout])) {
    display: block;
  }
  :host(:not([modern-layout])) .main {
    margin: var(--spacing-xxl) auto;
    max-width: 50em;
  }
  :host(:not([modern-layout])) .mainHeader {
    margin-left: 14em;
    padding: var(--spacing-l) 0 var(--spacing-l) var(--spacing-xxl);
  }
  :host(:not([modern-layout])) .main.table,
  :host(:not([modern-layout])) .mainHeader {
    margin-top: 0;
    margin-right: 0;
    margin-left: 14em;
    max-width: none;
  }
  :host(:not([modern-layout])) h2.edited:after {
    color: var(--deemphasized-text-color);
    content: ' *';
  }
  :host(:not([modern-layout])) .loading {
    color: var(--deemphasized-text-color);
    padding: var(--spacing-l);
  }
  @media only screen and (max-width: 70em) {
    :host(:not([modern-layout])) .main {
      margin: var(--spacing-xxl) 0 var(--spacing-xxl) 15em;
    }
    :host(:not([modern-layout])) .main.table {
      margin-left: 14em;
    }
  }
  @media only screen and (max-width: 53em) {
    :host(:not([modern-layout])) .loading {
      padding: 0 var(--spacing-l);
    }
    :host(:not([modern-layout])) .main {
      margin: var(--spacing-xxl) var(--spacing-l);
    }
    :host(:not([modern-layout])) .main.table {
      margin: 0;
    }
    :host(:not([modern-layout])) .mainHeader {
      margin-left: 0;
      padding: var(--spacing-m) 0 var(--spacing-m) var(--spacing-l);
    }
  }

  :host(:not([modern-layout])) gr-button,
  :host(:not([modern-layout])) #inheritsFrom,
  :host(:not([modern-layout])) #editInheritFromInput,
  :host(:not([modern-layout])) .editing #inheritFromName,
  :host(:not([modern-layout])) .weblinks,
  :host(:not([modern-layout])) .editing .invisible {
    display: none;
  }
  :host(:not([modern-layout])) #inheritsFrom.show {
    display: flex;
    min-height: 2em;
    align-items: center;
  }
  :host(:not([modern-layout])) gr-weblink {
    margin-right: var(--spacing-xs);
  }
  :host(:not([modern-layout])) gr-access-section {
    margin-top: var(--spacing-l);
  }
  :host(:not([modern-layout])) .weblinks.show,
  :host(:not([modern-layout])) .referenceContainer {
    display: block;
    align-content: center;
  }
  :host(:not([modern-layout])) .rightsText {
    margin-right: var(--spacing-s);
  }

  :host(:not([modern-layout])) .editing gr-button,
  :host(:not([modern-layout])) .admin #editBtn {
    display: inline-block;
    margin: var(--spacing-l);
  }
  :host(:not([modern-layout])) .editing #editInheritFromInput {
    display: inline-block;
  }

  :host(:not([modern-layout])) .topLevelButtons {
    display: flex;
  }
`;
