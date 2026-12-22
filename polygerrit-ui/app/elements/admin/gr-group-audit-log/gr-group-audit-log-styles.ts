/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css} from 'lit';

export const groupAuditLogStyles = css`
  :host {
    --repo-list-inline-padding: 12px;
    --list-create-container-display: none;
    --audit-surface: var(--background-color-primary);
    --audit-divider: var(--border-color);
    --audit-avatar-size: calc(var(--line-height-normal) - 2px);
    --audit-hover: color-mix(
      in srgb,
      var(--audit-surface) 97%,
      var(--primary-text-color)
    );
    --audit-shadow: 0 1px 3px
      color-mix(in srgb, var(--primary-text-color) 12%, transparent);
    --audit-added: var(--positive-green-text-color, #318653);
    --audit-removed: var(--negative-red-text-color, #b3261e);
    box-sizing: border-box;
    display: block;
    max-width: 100%;
    min-width: 0;
    padding: 0 var(--repo-list-inline-padding) 16px;
    width: 100%;
  }
  .pageHeading {
    align-items: center;
    display: var(--admin-detail-heading-display, grid);
    column-gap: 10px;
    row-gap: 4px;
    grid-template-columns: auto minmax(0, 1fr);
    min-width: 0;
  }
  .pageHeading > gr-icon {
    --gr-icon-size: 24px;
    color: var(--primary-text-color);
    grid-column: 1;
    grid-row: 1;
  }
  .pageHeading h1,
  .pageHeading p {
    grid-column: 2;
    margin: 0;
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .pageHeading h1 {
    color: var(--primary-text-color);
    font-size: 24px;
    font-weight: var(--font-weight-bold, 700);
    line-height: 32px;
    grid-row: 1;
  }
  .pageHeading p {
    color: var(--deemphasized-text-color);
    font-size: 13px;
    line-height: 20px;
    grid-row: 2;
  }
  .genericList {
    border-collapse: collapse;
    border-spacing: 0;
    box-sizing: border-box;
    width: 100%;
  }
  th,
  td {
    box-sizing: border-box;
    min-width: 0;
    text-align: start;
    vertical-align: middle;
    overflow-wrap: anywhere;
  }
  .fieldLabel {
    display: none;
  }
  .identity {
    align-items: center;
    display: flex;
    flex-wrap: wrap;
    gap: 2px 4px;
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .accountIdentity {
    align-items: center;
    display: inline-flex;
    max-width: 100%;
    min-width: 0;
    position: relative;
  }
  .accountIdentity gr-account-label {
    min-width: 0;
    max-width: 100%;
  }
  .groupIdentity {
    align-items: center;
    display: inline-flex;
    gap: 4px;
    justify-self: start;
    max-width: 100%;
    min-width: 0;
  }
  .accountAvatar,
  .groupAvatar {
    align-items: center;
    background-color: color-mix(
      in srgb,
      var(--audit-surface) 90%,
      var(--primary-text-color)
    );
    border-radius: 50%;
    color: var(--deemphasized-text-color);
    display: inline-flex;
    flex: none;
    height: var(--audit-avatar-size);
    justify-content: center;
    width: var(--audit-avatar-size);
  }
  .accountAvatar gr-icon,
  .groupAvatar gr-icon {
    --gr-icon-size: 14px;
    color: inherit;
  }
  /* Keep the fallback within the account name's link and hovercard
           target without introducing another link. */
  .accountAvatar {
    inset-inline-start: 0;
    pointer-events: none;
    position: absolute;
    z-index: 1;
  }
  .accountIdentity:has(> gr-account-label[avatarshown]) > .accountAvatar {
    display: none;
  }
  .accountIdentity
    gr-account-label:not([avatarshown])::part(gr-account-label-text) {
    padding-inline-start: calc(var(--audit-avatar-size) + 3px);
    min-height: var(--audit-avatar-size);
  }
  .groupName {
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .accountId {
    color: var(--deemphasized-text-color);
    font-size: 12px;
  }
  a {
    color: var(--primary-text-color);
    text-decoration: none;
    overflow-wrap: anywhere;
  }
  .groupIdentity:hover .groupName {
    text-decoration: underline;
  }
  .auditType,
  .eventType {
    overflow-wrap: normal;
    white-space: nowrap;
    word-break: normal;
  }
  .eventType {
    align-items: center;
    display: inline-flex;
    font-size: 13px;
    font-weight: var(--font-weight-medium, 500);
    gap: 8px;
    width: max-content;
    max-width: none;
  }
  .eventTypeLabel {
    flex: 0 0 auto;
    white-space: nowrap;
  }
  .eventType::before {
    background: currentColor;
    border-radius: 50%;
    content: '';
    flex: 0 0 8px;
    height: 8px;
    width: 8px;
  }
  .eventType.added {
    color: var(--audit-added);
  }
  .eventType.removed {
    color: var(--audit-removed);
  }
  .resultCount {
    color: var(--deemphasized-text-color);
    font-size: 12px;
    padding: var(--list-row-padding);
    border-block-start: 1px solid var(--audit-divider);
  }
  .message td {
    color: var(--deemphasized-text-color);
    padding: 32px 16px;
    text-align: center;
  }
  .emptyState {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
  }
  .emptyState gr-icon {
    --gr-icon-size: 28px;
  }
  .emptyState p {
    margin: 0;
  }

  /* Desktop table, matching the modern plugin list. */
  :host([desktop-layout]) {
    --repo-list-inline-padding: 28px;
    padding-block: 32px 24px;
  }
  :host([desktop-layout]) .pageHeading {
    column-gap: var(--spacing-m);
  }
  :host([desktop-layout]) .pageHeading > gr-icon {
    --gr-icon-size: 28px;
  }
  :host([desktop-layout]) .pageHeading h1 {
    font-size: 26px;
    line-height: 34px;
  }
  :host([desktop-layout]) .pageHeading p {
    font-size: 14px;
  }
  :host([desktop-layout]) .genericList {
    table-layout: fixed;
    background: var(--audit-surface);
  }
  :host([desktop-layout]) th {
    background: var(--list-header-surface);
    font-size: 13px;
    font-weight: var(--font-weight-medium, 500);
    padding: var(--list-header-padding);
  }
  :host([desktop-layout]) th.date {
    width: 20%;
  }
  :host([desktop-layout]) th.auditType {
    width: 15%;
  }
  :host([desktop-layout]) td {
    padding: var(--list-row-padding);
    border-block-end: 1px solid var(--audit-divider);
    font-size: 14px;
    line-height: 22px;
  }
  :host([desktop-layout]) tr:last-child td {
    border-block-end: none;
  }
  :host([desktop-layout]) tr.table:hover {
    background: var(--audit-hover);
  }
  :host([desktop-layout]) .message td {
    padding: 32px 16px;
  }
  :host([compact-desktop-layout]) {
    --repo-list-inline-padding: 16px;
  }

  /* Mobile cards: no horizontal scrolling or squeezed columns. */
  :host(:not([desktop-layout])) {
    padding-block-start: 12px;
  }
  :host(:not([desktop-layout])) gr-list-view {
    --admin-list-filter-bottom-spacing: 12px;
  }
  :host(:not([desktop-layout])) .genericList,
  :host(:not([desktop-layout])) tbody {
    display: block;
    width: 100%;
  }
  :host(:not([desktop-layout])) thead {
    display: none;
  }
  :host(:not([desktop-layout])) tr.table {
    background: var(--audit-surface);
    border: 1px solid var(--audit-divider);
    border-radius: 12px;
    box-shadow: var(--audit-shadow);
    box-sizing: border-box;
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 8px;
    padding: var(--list-card-padding);
    margin-block-end: var(--list-card-gap);
  }
  :host(:not([desktop-layout])) tr.table:last-child {
    margin-block-end: 0;
  }
  :host(:not([desktop-layout])) td {
    display: block;
    border: 0;
    padding: 0;
    font-size: 14px;
    line-height: 20px;
  }
  :host(:not([desktop-layout])) td.date {
    grid-column: 1;
    grid-row: 1;
    font-weight: var(--font-weight-medium, 500);
  }
  :host(:not([desktop-layout])) td.auditType {
    grid-column: 2;
    grid-row: 1;
    justify-self: end;
  }
  :host(:not([desktop-layout])) td.member,
  :host(:not([desktop-layout])) td.by-user {
    align-items: start;
    display: grid;
    grid-column: 1 / -1;
    grid-template-columns: 64px minmax(0, 1fr);
    gap: 8px;
  }
  :host(:not([desktop-layout])) td.member {
    border-block-start: 1px solid var(--audit-divider);
    padding-block-start: 12px;
  }
  :host(:not([desktop-layout])) .fieldLabel {
    display: block;
    color: var(--deemphasized-text-color);
    font-size: 12px;
  }
  :host(:not([desktop-layout])) .message {
    display: block;
    border: 1px solid var(--audit-divider);
    background: var(--audit-surface);
    border-radius: 12px;
  }
  :host(:not([desktop-layout])) .message td {
    padding: 32px 16px;
  }
  :host(:not([desktop-layout])) .resultCount {
    border: 0;
    padding: 12px 0 0;
    text-align: center;
  }
  :host([narrow-layout]) {
    --repo-list-inline-padding: 8px;
  }
  :host([narrow-layout]) tr.table {
    padding: var(--list-card-padding);
  }
`;
