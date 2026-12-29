/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css} from 'lit';
import {
  adminPageHeadingIconStyles,
  adminPaletteStyles,
} from '../../../styles/gr-admin-shared-styles';
import {adminListTableStyles} from '../../../styles/gr-admin-list-styles';

export const documentationSearchStyles = [
  adminPaletteStyles,
  css`
    :host([modern-layout]) {
      --documentation-surface: var(--background-color-primary);
      --documentation-divider: var(--admin-design-border);
      --documentation-accent: var(--link-color);
      --documentation-inline-padding: var(--admin-desktop-list-inset);
      --admin-table-body-padding: 0;
      --list-create-container-display: none;
      --documentation-hover-surface: color-mix(
        in srgb,
        var(--documentation-surface) 97%,
        var(--primary-text-color)
      );

      background-color: var(--admin-design-page);
      box-sizing: border-box;
      display: block;
      min-width: 0;
      padding: 0 var(--documentation-inline-padding) 24px;
    }

    :host([modern-layout]) gr-list-view {
      margin-inline: auto;
      max-width: 1120px;
    }

    :host([modern-layout]) .pageHeading {
      align-items: start;
      display: grid;
      gap: 4px 10px;
      grid-template-columns: auto minmax(0, 1fr) auto;
      min-width: 0;
    }
  `,
  adminPageHeadingIconStyles,
  css`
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
    }

    :host([modern-layout]) .pageHeading p {
      color: var(--deemphasized-text-color);
      font-size: var(--admin-page-subtitle-font-size);
      line-height: var(--admin-page-subtitle-line-height);
    }

    :host([modern-layout]) .genericList {
      border-collapse: collapse;
      border-spacing: 0;
      box-sizing: border-box;
      table-layout: fixed;
      width: 100%;
    }

    :host([modern-layout]) .genericList td {
      border-block-end: 1px solid var(--documentation-divider);
      padding: 0;
    }

    :host([modern-layout]) .documentationLink {
      align-items: center;
      box-sizing: border-box;
      color: var(--primary-text-color);
      display: flex;
      font-size: 14px;
      font-weight: var(--font-weight-medium);
      gap: 12px;
      line-height: 22px;
      min-width: 0;
      padding: var(--list-row-padding);
      text-decoration: none;
    }

    :host([modern-layout]) .documentationLink span {
      flex: 1;
      min-width: 0;
      overflow-wrap: anywhere;
    }

    :host([modern-layout]) .documentationLink gr-icon {
      --gr-icon-size: 20px;

      color: var(--deemphasized-text-color);
      flex: none;
    }

    :host([modern-layout]) .documentationLink:focus-visible {
      border-radius: 6px;
      outline: 2px solid var(--documentation-accent);
      outline-offset: -2px;
    }

    @media (hover: hover) and (pointer: fine) {
      :host([modern-layout]) .documentationLink:hover {
        background-color: var(--documentation-hover-surface);
      }

      :host([modern-layout]) .documentationLink:hover span {
        text-decoration: underline;
      }
    }

    :host([modern-layout]) .message td {
      padding: 40px 16px;
      text-align: center;
    }

    :host([modern-layout]) .emptyState {
      align-items: center;
      color: var(--deemphasized-text-color);
      display: flex;
      flex-direction: column;
      font-size: 14px;
      gap: 12px;
    }

    :host([modern-layout]) .emptyState gr-icon {
      --gr-icon-size: 32px;
    }

    :host([modern-layout]) .visuallyHidden {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }

    :host([modern-layout]) .resultCount {
      color: var(--deemphasized-text-color);
      font-size: 12px;
      padding: 12px 16px 0;
      text-align: center;
    }

    @media screen and (width > 53em) {
      :host([modern-layout]) {
        padding-block-start: 24px;
      }

      :host([modern-layout]) .pageHeading h1 {
        font-size: var(--admin-page-title-font-size);
        line-height: var(--admin-page-title-line-height);
      }
    }

    @media screen and (width <= 53em) {
      :host([modern-layout]) {
        --list-after-heading-display: none;
        --documentation-inline-padding: var(--admin-mobile-inset);
        --list-inline-padding: var(--documentation-inline-padding);
      }

      :host([modern-layout]) .pageHeading {
        gap: 4px 10px;
      }

      :host([modern-layout]) .pageHeading > gr-icon {
        --gr-icon-size: 24px;
      }

      :host([modern-layout]) .pageHeading p {
        font-size: var(--admin-page-subtitle-font-size);
        line-height: var(--admin-page-subtitle-line-height);
      }

      :host([modern-layout]) #list.genericList,
      :host([modern-layout]) #list.genericList > tbody,
      :host([modern-layout]) #list.genericList > tbody > tr,
      :host([modern-layout]) #list.genericList > tbody > tr > td {
        box-sizing: border-box;
        display: block;
        width: 100%;
      }

      :host([modern-layout]) #list.genericList > thead {
        display: none;
      }

      :host([modern-layout]) #list.genericList {
        background-color: var(--documentation-surface);
        border: 1px solid var(--documentation-divider);
        border-radius: 12px;
        overflow: hidden;
      }

      :host([modern-layout]) #list.genericList > tbody > tr.table {
        background: none;
        border: 0;
        border-radius: 0;
        box-shadow: none;
        margin: 0;
        padding: 0;
      }

      :host([modern-layout]) #list.genericList > tbody > tr.table + tr.table {
        border-block-start: 1px solid var(--documentation-divider);
      }

      :host([modern-layout]) #list.genericList > tbody > tr > td {
        border-block-end: 0;
      }

      :host([modern-layout]) #list.genericList > tbody > tr.table > td.name {
        border: 0;
        margin: 0;
        padding: 0;
      }

      :host([modern-layout]) #list.genericList .documentationLink {
        display: grid;
        grid-template-columns: 22px minmax(0, 1fr) 18px;
        align-items: center;
        min-height: 44px;
        padding: var(--list-card-padding);
        gap: 12px;
        font-size: 16px;
        font-weight: 600;
        line-height: 22px;
      }

      :host([modern-layout]) #list.genericList .documentationLink gr-icon {
        --gr-icon-size: 22px;
        margin: 0;
      }

      :host([modern-layout])
        #list.genericList
        .documentationLink
        gr-icon:last-child {
        --gr-icon-size: 18px;
        justify-self: end;
      }

      :host([modern-layout]) #list.genericList .documentationLink span {
        white-space: normal;
      }

      @media (width <= 380px) {
        :host([modern-layout]) #list.genericList .documentationLink {
          padding-inline: 14px;
        }
      }
    }
  `,
  css`
    :host([modern-layout]) .pageHeading {
      grid-template-columns: auto minmax(0, 1fr);
    }
    :host([modern-layout]) .documentationIndexLink {
      --md-outlined-button-container-height: 40px;
      --md-outlined-button-container-shape: 8px;
      --md-outlined-button-outline-color: var(--documentation-divider);
      --md-outlined-button-label-text-color: var(--primary-text-color);
      --md-outlined-button-hover-label-text-color: var(--primary-text-color);
      --md-outlined-button-focus-label-text-color: var(--primary-text-color);
      --md-outlined-button-pressed-label-text-color: var(--primary-text-color);
      --md-outlined-button-icon-color: var(--primary-text-color);
      --md-outlined-button-hover-icon-color: var(--primary-text-color);
      --md-outlined-button-focus-icon-color: var(--primary-text-color);
      --md-outlined-button-pressed-icon-color: var(--primary-text-color);
      --md-outlined-button-label-text-font: var(--font-family);
      --md-outlined-button-label-text-size: 13px;
      --md-outlined-button-label-text-weight: var(--font-weight-medium);
      --md-outlined-button-icon-size: 18px;
      --md-outlined-button-with-icon-leading-space: 10px;
      --md-outlined-button-trailing-space: 10px;

      flex-shrink: 0;
      white-space: nowrap;
    }

    :host([modern-layout]) .documentationIndexLink gr-icon {
      --gr-icon-size: 18px;
    }
    :host([modern-layout]) .resultCount {
      padding: 0 0 10px;
      text-align: end;
    }
    @media screen and (width > 53em) {
      :host([modern-layout]) .genericList {
        border: 1px solid var(--documentation-divider);
        border-collapse: separate;
        border-radius: 10px;
        overflow: hidden;
      }
      :host([modern-layout]) .genericList tr:last-child td {
        border-block-end: 0;
      }
      :host([modern-layout]) .documentationLink {
        color: var(--documentation-accent);
      }
      :host([modern-layout]) .documentationLink gr-icon:last-child {
        display: none;
      }
    }
    @media screen and (width <= 53em) {
      :host([modern-layout]) #list.genericList .documentationLink {
        display: flex;
        font-size: 14px;
        gap: 8px;
      }
      :host([modern-layout]) #list.genericList .documentationLink span {
        flex: 0 1 auto;
      }
      :host([modern-layout])
        #list.genericList
        .documentationLink
        gr-icon:first-child {
        --gr-icon-size: 18px;
        align-items: center;
        background-color: color-mix(
          in srgb,
          var(--documentation-accent) 12%,
          var(--documentation-surface)
        );
        border-radius: 6px;
        color: var(--documentation-accent);
        display: inline-flex;
        height: 30px;
        justify-content: center;
        width: 30px;
      }
    }
  `,
  adminListTableStyles,
  css`
    @media screen and (width > 53em) {
      :host([modern-layout]) .documentationLink {
        min-height: var(--admin-table-row-height);
        padding: 4px var(--admin-table-cell-inline-padding);
      }
    }
  `,
];
