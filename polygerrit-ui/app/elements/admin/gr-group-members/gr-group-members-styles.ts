/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css} from 'lit';
import {adminPaletteStyles} from '../../../styles/gr-admin-shared-styles';
import {adminNestedTableStyles} from '../../../styles/gr-admin-list-styles';

export const groupMembersStyles = [
  adminPaletteStyles,
  css`
    :host {
      --members-surface: var(--background-color-primary);
      --members-divider: var(--admin-design-border);
      --members-accent: var(--link-color);
      --members-error: var(--error-text-color, #b3261e);
      --members-field-height: 44px;
      --members-radius: 8px;
      --members-card-padding: 16px;
      --members-card-gap: 16px;
      --members-subtle-surface: color-mix(
        in srgb,
        var(--members-surface) 94%,
        var(--primary-text-color)
      );
      display: block;
      min-width: 0;
      width: 100%;
    }
    .main.membersPage {
      background-color: transparent;
      box-sizing: border-box;
      margin: 0 auto;
      max-width: 704px;
      min-width: 0;
      width: 100%;
    }
    #loadedContent,
    #form {
      min-width: 0;
      width: 100%;
    }
    #form {
      display: flex;
      flex-direction: column;
      gap: var(--members-card-gap);
    }
    [hidden] {
      display: none !important;
    }
    .pageHeading {
      align-items: center;
      display: var(--admin-detail-heading-display, grid);
      grid-template-columns: auto minmax(0, 1fr);
      column-gap: 10px;
      row-gap: 4px;
      margin: 0 0 16px;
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
      line-height: var(--admin-page-title-line-height);
      grid-column: 2;
      grid-row: 1;
      margin: 0;
      overflow-wrap: anywhere;
    }
    .pageHeading p {
      grid-column: 2;
      grid-row: 2;
      color: var(--deemphasized-text-color);
      font-size: var(--admin-page-subtitle-font-size);
      line-height: var(--admin-page-subtitle-line-height);
      margin: 0;
    }
    .memberCard {
      background-color: var(--members-surface);
      border: 1px solid var(--members-divider);
      border-radius: 12px;
      box-shadow: 0 1px 3px
        color-mix(in srgb, var(--primary-text-color) 8%, transparent);
      box-sizing: border-box;
      display: flex;
      flex-direction: column;
      gap: 16px;
      min-width: 0;
      padding: var(--members-card-padding);
    }
    .cardHeading {
      align-items: center;
      display: grid;
      grid-template-columns: auto minmax(0, 1fr) auto;
      gap: 8px;
      min-width: 0;
      background-color: var(--admin-design-header);
      border-block-end: 1px solid var(--members-divider);
      border-start-start-radius: 11px;
      border-start-end-radius: 11px;
      margin-block-start: calc(-1 * var(--members-card-padding));
      margin-inline: calc(-1 * var(--members-card-padding));
      padding: 10px var(--members-card-padding);
    }
    .cardIcon {
      align-items: center;
      background-color: color-mix(
        in srgb,
        var(--members-surface) 88%,
        var(--members-accent)
      );
      border-radius: 10px;
      color: var(--members-accent);
      display: flex;
      height: 40px;
      justify-content: center;
      width: 40px;
    }
    .cardIcon gr-icon {
      --gr-icon-size: 24px;
      color: inherit;
    }
    .cardHeadingContent {
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 0;
    }
    .cardHeadingTitle {
      align-items: baseline;
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-start;
      gap: 0 8px;
      min-width: 0;
    }
    .cardHeading h2 {
      color: var(--primary-text-color);
      font-size: 17px;
      font-weight: var(--font-weight-bold, 700);
      line-height: 24px;
      margin: 0;
      overflow-wrap: anywhere;
    }
    .cardHeading p {
      color: var(--deemphasized-text-color);
      font-size: 13px;
      line-height: 20px;
      margin: 0;
    }
    .itemCount {
      color: var(--deemphasized-text-color);
      font-size: 12px;
      white-space: nowrap;
    }
    .addRow {
      align-items: center;
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 8px;
      min-width: 0;
    }
    gr-autocomplete {
      --gr-autocomplete-height: var(--members-field-height);
      --gr-autocomplete-text-field-border-radius: var(--members-radius);
      --gr-autocomplete-text-field-padding: 0;
      --view-background-color: var(--members-surface);
      --prominent-border-color: var(--members-divider);
      --input-focus-border-color: var(--members-accent);
      --md-outlined-text-field-container-shape: var(--members-radius);
      --md-outlined-text-field-outline-color: var(--members-divider);
      --md-outlined-text-field-hover-outline-color: var(
        --deemphasized-text-color
      );
      --md-outlined-text-field-focus-outline-color: var(--members-accent);
      --md-outlined-text-field-input-text-font: var(--font-family);
      --md-outlined-text-field-input-text-size: 14px;
      --md-outlined-text-field-input-text-line-height: 20px;
      --md-outlined-field-leading-space: 12px;
      --md-outlined-field-trailing-space: 12px;
      box-sizing: border-box;
      display: block;
      min-height: var(--members-field-height);
      min-width: 0;
      width: 100%;
    }
    /* Local filtering and add controls */
    .listToolbar {
      min-width: 0;
    }
    .listFilter {
      --md-outlined-text-field-container-shape: var(--members-radius);
      --md-outlined-text-field-outline-color: var(--members-divider);
      --md-outlined-text-field-hover-outline-color: var(
        --deemphasized-text-color
      );
      --md-outlined-text-field-focus-outline-color: var(--members-accent);
      --md-outlined-text-field-input-text-color: var(--primary-text-color);
      --md-outlined-text-field-input-text-font: var(--font-family);
      --md-outlined-text-field-input-text-size: 14px;
      --md-outlined-text-field-input-text-line-height: 20px;
      --md-outlined-field-top-space: 12px;
      --md-outlined-field-bottom-space: 12px;
      background-color: var(--members-surface);
      border-radius: var(--members-radius);
      box-sizing: border-box;
      min-width: 0;
      width: 100%;
    }
    .listFilter gr-icon {
      --gr-icon-size: 20px;
      color: var(--deemphasized-text-color);
    }
    .clearFilterButton {
      --md-icon-button-icon-size: 20px;
      --md-icon-button-icon-color: var(--deemphasized-text-color);
    }
    .pageButton {
      --md-outlined-button-container-shape: var(--members-radius);
      --md-outlined-button-container-height: 36px;
      --md-outlined-button-outline-color: var(--members-divider);
      --md-outlined-button-label-text-color: var(--members-accent);
      --md-outlined-button-hover-label-text-color: var(--members-accent);
      --md-outlined-button-focus-label-text-color: var(--members-accent);
      --md-outlined-button-pressed-label-text-color: var(--members-accent);
      --md-outlined-button-icon-color: var(--members-accent);
      --md-outlined-button-hover-icon-color: var(--members-accent);
      --md-outlined-button-focus-icon-color: var(--members-accent);
      --md-outlined-button-pressed-icon-color: var(--members-accent);
      --md-outlined-button-hover-state-layer-color: var(--members-accent);
      --md-outlined-button-pressed-state-layer-color: var(--members-accent);
      --md-outlined-button-label-text-font: var(--font-family);
      --md-outlined-button-label-text-size: 13px;
      --md-outlined-button-icon-size: 18px;
      --md-outlined-button-leading-space: 10px;
      --md-outlined-button-trailing-space: 10px;
      white-space: nowrap;
    }
    md-filled-button.toggleAddButton {
      --md-filled-button-container-color: var(
        --primary-button-background-color
      );
      --md-filled-button-container-height: 36px;
      --md-filled-button-container-shape: var(--members-radius);
      --md-filled-button-label-text-color: var(--primary-button-text-color);
      --md-filled-button-hover-label-text-color: var(
        --primary-button-text-color
      );
      --md-filled-button-focus-label-text-color: var(
        --primary-button-text-color
      );
      --md-filled-button-pressed-label-text-color: var(
        --primary-button-text-color
      );
      --md-filled-button-icon-color: var(--primary-button-text-color);
      --md-filled-button-hover-icon-color: var(--primary-button-text-color);
      --md-filled-button-focus-icon-color: var(--primary-button-text-color);
      --md-filled-button-pressed-icon-color: var(--primary-button-text-color);
      --md-filled-button-hover-state-layer-color: var(
        --primary-button-text-color
      );
      --md-filled-button-pressed-state-layer-color: var(
        --primary-button-text-color
      );
      --md-filled-button-label-text-font: var(--font-family);
      --md-filled-button-label-text-size: 13px;
      --md-filled-button-label-text-weight: var(--font-weight-medium);
      --md-filled-button-icon-size: 18px;
      --md-filled-button-icon-label-space: 6px;
      --md-filled-button-leading-space: 12px;
      --md-filled-button-with-icon-leading-space: 10px;
      --md-filled-button-trailing-space: 12px;
      white-space: nowrap;
    }
    .closeAddButton,
    .cancelAddButton {
      --md-text-button-container-height: 36px;
      --md-text-button-container-shape: var(--members-radius);
      --md-text-button-label-text-font: var(--font-family);
      --md-text-button-label-text-size: 13px;
      --md-text-button-label-text-color: var(--members-accent);
      --md-text-button-hover-label-text-color: var(--members-accent);
      --md-text-button-focus-label-text-color: var(--members-accent);
      --md-text-button-pressed-label-text-color: var(--members-accent);
      --md-text-button-icon-color: var(--members-accent);
      --md-text-button-hover-icon-color: var(--members-accent);
      --md-text-button-focus-icon-color: var(--members-accent);
      --md-text-button-pressed-icon-color: var(--members-accent);
      --md-text-button-hover-state-layer-color: var(--members-accent);
      --md-text-button-pressed-state-layer-color: var(--members-accent);
      --md-text-button-icon-size: 18px;
      --md-text-button-icon-label-space: 6px;
      white-space: nowrap;
    }
    .addActions {
      display: flex;
      justify-content: flex-end;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }
    .toggleAddButton gr-icon,
    .pageButton gr-icon {
      --gr-icon-size: 18px;
      color: inherit;
    }
    .addRow:not([hidden]) {
      background-color: color-mix(
        in srgb,
        var(--members-surface) 96%,
        var(--members-accent)
      );
      border: 1px solid var(--members-divider);
      border-radius: var(--members-radius);
      padding: 12px;
    }
    .addSearchLabel {
      grid-column: 1 / -1;
      font-weight: var(--font-weight-bold, 700);
      color: var(--primary-text-color);
    }
    .addRow gr-autocomplete {
      background-color: var(--members-surface);
      border-radius: var(--members-radius);
    }
    .addRow gr-icon[slot='leading-icon'],
    .clearAddSearch gr-icon {
      --gr-icon-size: 18px;
      color: var(--deemphasized-text-color);
    }
    .clearAddSearch {
      --md-icon-button-state-layer-width: 32px;
      --md-icon-button-state-layer-height: 32px;
      --md-icon-button-icon-size: 18px;
    }
    /* Each list has independent pagination. */
    .listFooter {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: 10px 12px;
      justify-content: space-between;
      min-width: 0;
    }
    .resultCount {
      color: var(--deemphasized-text-color);
      font-size: 12px;
      line-height: 20px;
    }
    .pagination {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      justify-content: center;
      margin: 0;
    }
    .pageNumber {
      align-items: center;
      background-color: var(--primary-button-background-color);
      border-radius: 6px;
      box-sizing: border-box;
      color: var(--primary-button-text-color);
      display: inline-flex;
      font-size: 13px;
      font-weight: var(--font-weight-medium);
      justify-content: center;
      min-height: 36px;
      min-width: 36px;
      padding-inline: 8px;
    }
    .pageNumber .visuallyHidden {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
    :host(:not([desktop-layout])) .listFooter {
      justify-content: center;
    }
    :host(:not([desktop-layout])) .resultCount {
      flex-basis: 100%;
      text-align: center;
    }
    :host([narrow-layout]) .pageButton {
      --md-outlined-button-leading-space: 8px;
      --md-outlined-button-trailing-space: 8px;
      --md-outlined-button-label-text-size: 12px;
    }
    :host([narrow-layout]) md-filled-button.toggleAddButton {
      --md-filled-button-leading-space: 10px;
      --md-filled-button-with-icon-leading-space: 8px;
      --md-filled-button-trailing-space: 10px;
      --md-filled-button-label-text-size: 12px;
    }
    :host([narrow-layout]) .closeAddButton,
    :host([narrow-layout]) .cancelAddButton {
      --md-text-button-label-text-size: 12px;
    }
    :host([narrow-layout]) .addRow {
      padding: 10px;
    }
    :host([very-narrow-layout]) .cardHeading {
      grid-template-columns: auto minmax(0, 1fr);
    }
    :host([very-narrow-layout]) .toggleAddButton {
      grid-column: 2;
      justify-self: start;
    }
    .buttonContent {
      align-items: center;
      display: inline-flex;
      gap: 6px;
      justify-content: center;
      white-space: nowrap;
    }
    .buttonContent gr-icon {
      --gr-icon-size: 18px;
      color: inherit;
      flex: none;
    }
    .addButton {
      --gr-button-padding: 8px 14px;
      --md-elevated-button-container-shape: var(--members-radius);
      --md-elevated-button-container-height: 40px;
      --md-elevated-button-container-elevation: 0;
      --md-elevated-button-hover-container-elevation: 0;
      --md-elevated-button-focus-container-elevation: 0;
      --md-elevated-button-pressed-container-elevation: 0;
      font-size: 13px;
      white-space: nowrap;
    }
    .addButton::part(md-elevated-button) {
      width: 100%;
      min-height: 40px;
      box-shadow: none;
    }
    .memberList {
      border: 1px solid var(--members-divider);
      border-radius: var(--members-radius);
      min-width: 0;
    }
    .memberTable {
      border-collapse: separate;
      border-spacing: 0;
      table-layout: fixed;
      width: 100%;
    }
    .memberTable th,
    .memberTable td {
      box-sizing: border-box;
      color: var(--primary-text-color);
      font-size: 13px;
      line-height: 20px;
      min-width: 0;
      overflow-wrap: anywhere;
      padding: 12px;
      text-align: start;
      vertical-align: middle;
    }

    .memberTable th {
      /* Match the shared list header in these independent tables. */
      background: var(--admin-design-header);
      border-block-end: 1px solid var(--members-divider);
      font-weight: var(--font-weight-medium, 500);
    }
    .memberTable th:first-child {
      border-start-start-radius: 7px;
    }
    .memberTable th:last-child {
      border-start-end-radius: 7px;
    }
    .memberTable tr + tr td {
      border-block-start: 1px solid var(--members-divider);
    }
    .nameHeader,
    .groupNameHeader {
      width: 37%;
    }
    .deleteHeader,
    .deleteIncludedHeader {
      width: 136px;
    }
    .memberTable .deleteColumn {
      text-align: end;
    }
    .nameColumn {
      font-weight: var(--font-weight-medium, 500);
    }
    .memberIdentity {
      align-items: center;
      display: flex;
      gap: 10px;
      min-width: 0;
    }
    .memberAvatar {
      align-items: center;
      background-color: var(--admin-design-header);
      border-radius: 50%;
      color: var(--members-accent);
      display: inline-flex;
      flex: 0 0 32px;
      height: 32px;
      justify-content: center;
      width: 32px;
    }
    #includedGroups a.memberIdentity {
      max-width: 100%;
      width: fit-content;
    }
    .includedGroupName {
      min-width: 0;
    }
    .memberAvatar gr-icon {
      --gr-icon-size: 18px;
      color: inherit;
    }
    gr-account-label {
      /* gr-account-label sizes its avatar to line-height-normal minus 2px. */
      --line-height-normal: 34px;

      line-height: 20px;
      max-width: 100%;
      min-width: 0;
    }
    gr-account-label[avatarshown]::part(gr-account-label-text) {
      margin-inline-start: 7px;
    }
    a {
      color: var(--primary-text-color);
      text-decoration: none;
    }
    a.memberIdentity:hover .includedGroupName {
      text-decoration: underline;
    }
    .memberTable .secondaryValue {
      color: var(--deemphasized-text-color);
    }
    .removeButton {
      --gr-button-padding: 6px 12px;
      --gr-button-text-color: var(--members-error);
      --md-text-button-container-shape: 7px;
      --md-text-button-label-text-color: var(--members-error);
      --md-text-button-hover-label-text-color: var(--members-error);
      --md-text-button-focus-label-text-color: var(--members-error);
      --md-text-button-pressed-label-text-color: var(--members-error);
      --md-text-button-hover-state-layer-color: var(--members-error);
      --md-text-button-pressed-state-layer-color: var(--members-error);
      border: 1px solid var(--members-divider);
      border-radius: var(--members-radius);
      display: inline-block;
      font-size: 13px;
      white-space: nowrap;
    }
    :host([desktop-layout]) .removeButton {
      --gr-button-padding: 4px 10px;
    }

    .removeButton::part(md-text-button) {
      min-height: 32px;
    }
    .emptyState,
    .loadingState {
      color: var(--deemphasized-text-color);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 6px;
      padding: 24px 12px;
      text-align: center;
      font-size: 13px;
      line-height: 20px;
    }
    .emptyState {
      background: var(--members-subtle-surface);
      border-radius: 7px;
    }
    .emptyState strong {
      color: var(--primary-text-color);
    }
    .emptyState p {
      margin: 0;
    }
    .emptyState gr-icon {
      --gr-icon-size: 24px;
    }
    .confirmDialog {
      max-width: calc(100vw - 32px);
    }
    /* Compact rows on mobile; no horizontally scrolling table. */
    :host(:not([desktop-layout])) .memberCard {
      gap: 10px;
    }

    :host(:not([desktop-layout])) .memberTable,
    :host(:not([desktop-layout])) .memberTable tbody {
      display: block;
      width: 100%;
    }
    :host(:not([desktop-layout])) .memberTable thead {
      display: none;
    }
    :host(:not([desktop-layout])) .memberTable tr {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 2px 8px;
      align-items: center;
      padding: 8px;
    }
    :host(:not([desktop-layout])) .memberTable tr.memberRow {
      min-height: 48px;
      box-sizing: border-box;
      padding-inline-start: 50px;
      position: relative;
    }
    :host(:not([desktop-layout])) .memberAvatar {
      inset-block-start: 50%;
      inset-inline-start: 8px;
      position: absolute;
      transform: translateY(-50%);
    }
    /* Align account avatars with the included-group icons on mobile. */
    :host(:not([desktop-layout])) #groupMembers .memberIdentity {
      margin-inline-start: -42px;
    }
    :host(:not([desktop-layout])) .memberTable tr + tr {
      border-block-start: 1px solid var(--members-divider);
    }
    :host(:not([desktop-layout])) .memberTable td {
      border: none;
      display: block;
      padding: 0;
      width: auto;
    }
    :host(:not([desktop-layout])) .nameColumn {
      grid-column: 1;
      grid-row: 1;
    }
    :host(:not([desktop-layout])) .detailColumn {
      grid-column: 1;
      grid-row: 2;
    }
    :host(:not([desktop-layout])) .detailColumn[data-empty] {
      display: none;
    }
    :host(:not([desktop-layout])) .deleteColumn {
      grid-column: 2;
      grid-row: 1 / span 2;
    }
    :host([narrow-layout]) {
      --members-card-padding: var(--admin-section-body-padding);
    }
    :host([narrow-layout]) .buttonContent {
      gap: 4px;
    }
    :host([narrow-layout]) .buttonContent gr-icon {
      --gr-icon-size: 16px;
    }
    :host([narrow-layout]) .addButton {
      --gr-button-padding: 8px 10px;
    }
    :host([narrow-layout]) .removeButton {
      --gr-button-padding: 6px 8px;
    }
    :host([desktop-layout]) {
      --members-card-padding: 18px;
      --members-card-gap: 16px;
    }
    :host([desktop-layout]) .pageHeading {
      column-gap: 12px;
      margin-block-end: 24px;
    }
    :host([desktop-layout]) .pageHeading > gr-icon {
      --gr-icon-size: 26px;
    }
    :host([desktop-layout]) .pageHeading h1 {
      font-size: var(--admin-page-title-font-size);
      line-height: var(--admin-page-title-line-height);
    }
    :host([desktop-layout]) .pageHeading p {
      font-size: var(--admin-page-subtitle-font-size);
    }
    :host([desktop-layout]) .cardIcon {
      height: 44px;
      width: 44px;
    }
    :host([desktop-layout]) .cardHeading h2 {
      font-size: 18px;
      line-height: 26px;
    }
    :host([desktop-layout]) .addButton {
      min-width: 116px;
    }

    :host .cardHeading .cardIcon {
      background-color: transparent;
      border-radius: 0;
      color: var(--members-accent);
      flex: 0 0 24px;
      height: 24px;
      width: 24px;
    }
    :host .cardHeading h2 {
      line-height: 24px;
    }
    :host .cardHeadingContent {
      gap: 0;
    }
    :host .cardHeading p {
      line-height: 18px;
    }
  `,
  adminNestedTableStyles,
];
