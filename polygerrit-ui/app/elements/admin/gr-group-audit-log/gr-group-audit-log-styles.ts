/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css} from 'lit';
import {
  adminPaletteStyles,
  adminStatusStyles,
} from '../../../styles/gr-admin-shared-styles';
import {adminListTableStyles} from '../../../styles/gr-admin-list-styles';

export const groupAuditLogStyles = [
  adminPaletteStyles,
  adminStatusStyles,
  css`
    :host([modern-layout]) {
      --repo-list-inline-padding: var(--admin-mobile-inset);
      --list-create-container-display: none;
      --audit-surface: var(--background-color-primary);
      --audit-divider: var(--admin-design-border);
      --audit-avatar-size: calc(var(--line-height-normal) - 2px);
      --audit-hover: color-mix(
        in srgb,
        var(--audit-surface) 97%,
        var(--primary-text-color)
      );

      background-color: var(--admin-design-page);
      box-sizing: border-box;
      display: block;
      max-width: 100%;
      min-width: 0;
      padding: 0 var(--repo-list-inline-padding) 16px;
      width: 100%;
    }
    :host([modern-layout]) .pageHeading {
      align-items: center;
      display: var(--admin-detail-heading-display, grid);
      column-gap: 10px;
      row-gap: 4px;
      grid-template-columns: auto minmax(0, 1fr);
      min-width: 0;
    }
    :host([modern-layout]) .pageHeading > gr-icon {
      --gr-icon-size: 24px;
      color: var(--primary-text-color);
      grid-column: 1;
      grid-row: 1;
    }
    :host([modern-layout]) .pageHeading h1,
    :host([modern-layout]) .pageHeading p {
      grid-column: 2;
      margin: 0;
      min-width: 0;
      overflow-wrap: anywhere;
    }
    :host([modern-layout]) .pageHeading h1 {
      color: var(--primary-text-color);
      font-size: var(--admin-page-title-font-size);
      font-weight: var(--font-weight-bold, 700);
      line-height: var(--admin-page-title-line-height);
      grid-row: 1;
    }
    :host([modern-layout]) .pageHeading p {
      color: var(--deemphasized-text-color);
      font-size: var(--admin-page-subtitle-font-size);
      line-height: var(--admin-page-subtitle-line-height);
      grid-row: 2;
    }
    :host([modern-layout]) .genericList {
      border-collapse: collapse;
      border-spacing: 0;
      box-sizing: border-box;
      width: 100%;
    }
    :host([modern-layout]) th,
    :host([modern-layout]) td {
      box-sizing: border-box;
      min-width: 0;
      text-align: start;
      vertical-align: middle;
      overflow-wrap: anywhere;
    }
    :host([modern-layout]) .fieldLabel {
      display: none;
    }
    :host([modern-layout]) .identity {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: 2px 4px;
      min-width: 0;
      overflow-wrap: anywhere;
    }
    :host([modern-layout]) .accountIdentity {
      align-items: center;
      display: inline-flex;
      max-width: 100%;
      min-width: 0;
      position: relative;
    }
    :host([modern-layout]) .accountIdentity gr-account-label {
      min-width: 0;
      max-width: 100%;
    }
    :host([modern-layout]) .groupIdentity {
      align-items: center;
      display: inline-flex;
      gap: 4px;
      justify-self: start;
      max-width: 100%;
      min-width: 0;
    }
    :host([modern-layout]) .accountAvatar,
    :host([modern-layout]) .groupAvatar {
      align-items: center;
      background-color: color-mix(
        in srgb,
        var(--audit-surface) 88%,
        var(--link-color)
      );
      border-radius: 50%;
      color: var(--link-color);
      display: inline-flex;
      flex: none;
      height: var(--audit-avatar-size);
      justify-content: center;
      width: var(--audit-avatar-size);
    }
    :host([modern-layout]) .accountAvatar gr-icon,
    :host([modern-layout]) .groupAvatar gr-icon {
      --gr-icon-size: 14px;
      color: inherit;
    }
    /* Keep the fallback within the account name's link and hovercard
           target without introducing another link. */
    :host([modern-layout]) .accountAvatar {
      inset-inline-start: 0;
      pointer-events: none;
      position: absolute;
      z-index: 1;
    }
    :host([modern-layout])
      .accountIdentity:has(> gr-account-label[avatarshown])
      > .accountAvatar {
      display: none;
    }
    :host([modern-layout])
      .accountIdentity
      gr-account-label:not([avatarshown])::part(gr-account-label-text) {
      padding-inline-start: calc(var(--audit-avatar-size) + 3px);
      min-height: var(--audit-avatar-size);
    }
    :host([modern-layout]) .groupName {
      min-width: 0;
      overflow-wrap: anywhere;
    }
    :host([modern-layout]) .accountId {
      color: var(--deemphasized-text-color);
      font-size: 12px;
    }
    :host([modern-layout]) a {
      color: var(--primary-text-color);
      text-decoration: none;
      overflow-wrap: anywhere;
    }
    :host([modern-layout]) .groupIdentity:hover .groupName {
      text-decoration: underline;
    }
    :host([modern-layout]) .auditType,
    :host([modern-layout]) .eventType {
      overflow-wrap: normal;
      white-space: nowrap;
      word-break: normal;
    }
    :host([modern-layout]) .eventTypeLabel {
      flex: 0 0 auto;
      white-space: nowrap;
    }
    :host([modern-layout]) .resultCount {
      color: var(--deemphasized-text-color);
      font-size: 12px;
      padding: var(--list-row-padding);
      border-block-start: 1px solid var(--audit-divider);
    }
    :host([modern-layout]) .message td {
      color: var(--deemphasized-text-color);
      padding: 32px 16px;
      text-align: center;
    }
    :host([modern-layout]) .emptyState {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
    }
    :host([modern-layout]) .emptyState gr-icon {
      --gr-icon-size: 28px;
    }
    :host([modern-layout]) .emptyState p {
      margin: 0;
    }

    /* Desktop table, matching the modern plugin list. */
    :host([modern-layout][desktop-layout]) {
      --repo-list-inline-padding: var(--admin-desktop-list-inset);
      padding-block: var(--admin-desktop-page-top) 24px;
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
    }

    :host([modern-layout][desktop-layout]) th.date {
      width: 20%;
    }
    :host([modern-layout][desktop-layout]) th.auditType {
      width: 15%;
    }

    :host([modern-layout][desktop-layout]) tr.table:hover {
      background: var(--audit-hover);
    }
    :host([modern-layout][desktop-layout]) .message td {
      padding: 32px 16px;
    }
    :host([modern-layout][compact-desktop-layout]) {
      --repo-list-inline-padding: var(--admin-desktop-list-inset);
    }

    /* Mobile cards: no horizontal scrolling or squeezed columns. */
    :host([modern-layout]:not([desktop-layout])) {
      padding-block-start: 12px;
    }
    :host([modern-layout]:not([desktop-layout])) gr-list-view {
      --admin-list-filter-bottom-spacing: 12px;
    }
    :host([modern-layout]:not([desktop-layout])) .genericList,
    :host([modern-layout]:not([desktop-layout])) tbody {
      display: block;
      width: 100%;
    }
    :host([modern-layout]:not([desktop-layout])) thead {
      display: none;
    }
    :host([modern-layout]:not([desktop-layout])) tr.table {
      background: var(--audit-surface);
      border: 1px solid var(--admin-mobile-card-border);
      border-radius: 12px;
      box-shadow: var(--admin-mobile-card-shadow);
      box-sizing: border-box;
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 8px;
      padding: var(--list-card-padding);
      margin-block-end: var(--list-card-gap);
    }
    :host([modern-layout]:not([desktop-layout])) tr.table:last-child {
      margin-block-end: 0;
    }
    :host([modern-layout]:not([desktop-layout])) td {
      display: block;
      border: 0;
      padding: 0;
      font-size: 14px;
      line-height: 20px;
    }
    :host([modern-layout]:not([desktop-layout])) td.date {
      grid-column: 1;
      grid-row: 1;
      font-weight: var(--font-weight-medium, 500);
    }
    :host([modern-layout]:not([desktop-layout])) td.auditType {
      grid-column: 2;
      grid-row: 1;
      justify-self: end;
    }
    :host([modern-layout]:not([desktop-layout])) td.member,
    :host([modern-layout]:not([desktop-layout])) td.by-user {
      align-items: start;
      display: grid;
      grid-column: 1 / -1;
      grid-template-columns: 64px minmax(0, 1fr);
      gap: 8px;
    }
    :host([modern-layout]:not([desktop-layout])) td.member {
      border-block-start: 1px solid var(--audit-divider);
      padding-block-start: 12px;
    }
    :host([modern-layout]:not([desktop-layout])) .fieldLabel {
      display: block;
      color: var(--deemphasized-text-color);
      font-size: 12px;
    }
    :host([modern-layout]:not([desktop-layout])) .message {
      display: block;
      border: 1px solid var(--audit-divider);
      background: var(--audit-surface);
      border-radius: 12px;
    }
    :host([modern-layout]:not([desktop-layout])) .message td {
      padding: 32px 16px;
    }
    :host([modern-layout]:not([desktop-layout])) .resultCount {
      border: 0;
      padding: 12px 0 0;
      text-align: center;
    }
    :host([modern-layout][narrow-layout]) {
      --repo-list-inline-padding: var(--admin-mobile-inset);
    }
    :host([modern-layout][narrow-layout]) tr.table {
      padding: var(--list-card-padding);
    }
  `,
  adminListTableStyles,
];

export const groupAuditLogLegacyStyles = css`
  /* GenericList style centers the last column, but we don't want that here. */
  :host(:not([modern-layout])) .genericList tr th:last-of-type,
  :host(:not([modern-layout])) .genericList tr td:last-of-type {
    text-align: left;
  }
`;
