/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css} from 'lit';
import {adminPageHeadingIconStyles} from '../../../styles/gr-admin-shared-styles';

export const documentationSearchStyles = [
  css`
    :host {
      --documentation-surface: var(--background-color-primary);
      --documentation-divider: var(--border-color);
      --documentation-accent: var(--link-color);
      --documentation-inline-padding: 24px;
      --list-create-container-display: none;
      --documentation-hover-surface: color-mix(
        in srgb,
        var(--documentation-surface) 97%,
        var(--primary-text-color)
      );

      box-sizing: border-box;
      display: block;
      min-width: 0;
      padding: 0 var(--documentation-inline-padding) 24px;
    }

    gr-list-view {
      margin-inline: auto;
      max-width: 1120px;
    }

    .pageHeading {
      align-items: start;
      display: grid;
      gap: 4px 10px;
      grid-template-columns: auto minmax(0, 1fr) auto;
      min-width: 0;
    }
  `,
  adminPageHeadingIconStyles,
  css`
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
    }

    .pageHeading p {
      color: var(--deemphasized-text-color);
      font-size: 13px;
      line-height: 18px;
    }

    .documentationIndexLink {
      --md-icon-button-icon-color: var(--primary-text-color);
      --md-icon-button-state-layer-height: 48px;
      --md-icon-button-state-layer-width: 48px;

      align-self: center;
      grid-column: 3;
      grid-row: 1 / span 2;
    }

    .documentationIndexLink gr-icon {
      --gr-icon-size: 24px;
      color: inherit;
    }

    .genericList {
      border-collapse: collapse;
      border-spacing: 0;
      box-sizing: border-box;
      table-layout: fixed;
      width: 100%;
    }

    .genericList th {
      background-color: var(--list-header-surface);
      color: var(--primary-text-color);
      font-size: 13px;
      font-weight: var(--font-weight-medium);
      line-height: 20px;
      padding: var(--list-header-padding);
      text-align: start;
    }

    .genericList td {
      border-block-end: 1px solid var(--documentation-divider);
      padding: 0;
    }

    .documentationLink {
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

    .documentationLink span {
      flex: 1;
      min-width: 0;
      overflow-wrap: anywhere;
    }

    .documentationLink gr-icon {
      --gr-icon-size: 20px;

      color: var(--deemphasized-text-color);
      flex: none;
    }

    .documentationLink:focus-visible {
      border-radius: 6px;
      outline: 2px solid var(--documentation-accent);
      outline-offset: -2px;
    }

    @media (hover: hover) and (pointer: fine) {
      .documentationLink:hover {
        background-color: var(--documentation-hover-surface);
      }

      .documentationLink:hover span {
        text-decoration: underline;
      }
    }

    .message td {
      padding: 40px 16px;
      text-align: center;
    }

    .emptyState {
      align-items: center;
      color: var(--deemphasized-text-color);
      display: flex;
      flex-direction: column;
      font-size: 14px;
      gap: 12px;
    }

    .emptyState gr-icon {
      --gr-icon-size: 32px;
    }

    .visuallyHidden {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }

    .resultCount {
      color: var(--deemphasized-text-color);
      font-size: 12px;
      padding: 12px 16px 0;
      text-align: center;
    }

    @media screen and (width > 53em) {
      :host {
        padding-block-start: 24px;
      }

      .pageHeading h1 {
        font-size: 26px;
        line-height: 34px;
      }
    }

    @media screen and (width <= 53em) {
      :host {
        --list-after-heading-display: none;
        --documentation-inline-padding: 18px;
        --list-toolbar-background: transparent;
        --list-toolbar-margin: 0;
        --list-toolbar-padding: 18px 0 24px;
      }

      .pageHeading {
        padding-inline: 12px;
        gap: 4px 12px;
      }

      .pageHeading > gr-icon {
        --gr-icon-size: 28px;
      }

      .pageHeading p {
        font-size: 15px;
        line-height: 20px;
      }

      #list.genericList,
      #list.genericList > tbody,
      #list.genericList > tbody > tr,
      #list.genericList > tbody > tr > td {
        box-sizing: border-box;
        display: block;
        width: 100%;
      }

      #list.genericList > thead {
        display: none;
      }

      #list.genericList {
        background-color: var(--documentation-surface);
        border: 1px solid var(--documentation-divider);
        border-radius: 12px;
        overflow: hidden;
      }

      #list.genericList > tbody > tr.table {
        background: none;
        border: 0;
        border-radius: 0;
        box-shadow: none;
        margin: 0;
        padding: 0;
      }

      #list.genericList > tbody > tr.table + tr.table {
        border-block-start: 1px solid var(--documentation-divider);
      }

      #list.genericList > tbody > tr > td {
        border-block-end: 0;
      }

      #list.genericList > tbody > tr.table > td.name {
        border: 0;
        margin: 0;
        padding: 0;
      }

      #list.genericList .documentationLink {
        display: grid;
        grid-template-columns: 22px minmax(0, 1fr) 18px;
        align-items: center;
        min-height: 44px;
        padding: var(--list-card-padding) 16px;
        gap: 12px;
        font-size: 16px;
        font-weight: 600;
        line-height: 22px;
      }

      #list.genericList .documentationLink gr-icon {
        --gr-icon-size: 22px;
        margin: 0;
      }

      #list.genericList .documentationLink gr-icon:last-child {
        --gr-icon-size: 18px;
        justify-self: end;
      }

      #list.genericList .documentationLink span {
        white-space: normal;
      }

      @media (width <= 380px) {
        #list.genericList .documentationLink {
          padding-inline: 14px;
        }
      }
    }
  `,
];
