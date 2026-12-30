/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css} from 'lit';

export const autocompleteDropdownStyles = css`
  :host {
    z-index: 100;
    box-shadow: var(--elevation-level-2);
    overflow: auto;
    background: var(--dropdown-background-color);
    border-radius: var(--border-radius);
    max-height: 50vh;
  }
  :host([is-hidden]) {
    display: none;
  }
  ul {
    list-style: none;
  }
  li {
    border-bottom: 1px solid var(--border-color);
    cursor: pointer;
    display: flex;
    justify-content: space-between;
    padding: var(--spacing-m) var(--spacing-l);
  }
  li:last-of-type {
    border: none;
  }
  li:focus {
    outline: none;
  }
  li:hover {
    background-color: var(--hover-background-color);
  }
  li.selected {
    background-color: var(--hover-background-color);
  }
  li.query-status {
    background-color: var(--disabled-background);
    cursor: default;
  }
  li.query-status.error {
    color: var(--error-foreground);
    white-space: pre-wrap;
  }
  @media only screen and (max-height: 35em) {
    .dropdown-content {
      max-height: 80vh;
    }
  }
  .label {
    color: var(--deemphasized-text-color);
    padding-left: var(--spacing-l);
  }
  .hide {
    display: none;
  }
  :host([floating-layout]:not([is-hidden])) {
    display: block;
    box-sizing: border-box;
    position: fixed;
    /* The popup is outside normal flow, even inside a scrollable dialog. */
    top: var(--floating-suggestions-top, 0px);
    left: var(--floating-suggestions-left, 0px);
    width: var(--floating-suggestions-width, 0px);
    min-width: 0;
    --floating-suggestions-max-height: 396px;
    max-height: min(
      var(--floating-suggestions-max-height),
      var(--floating-suggestions-available-height, 100dvh)
    );
    margin: 0;
    visibility: var(--floating-suggestions-visibility, visible);
    padding: 4px;
    border: 1px solid var(--admin-design-field-border, var(--border-color));
    border-radius: 8px;
    background: var(--background-color-primary);
    box-shadow: var(--elevation-level-2);
    overflow-x: hidden;
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-width: thin;
  }
  :host([floating-layout]) .dropdown-content {
    max-height: none;
  }
  :host([floating-layout]) li {
    box-sizing: border-box;
    min-height: 38px;
    min-width: 0;
    padding: 8px 10px;
    gap: 8px;
    border: 0;
    border-radius: 5px;
    align-items: center;
    overflow-wrap: anywhere;
  }
  :host([floating-layout]) .suggestionName {
    min-width: 0;
    flex: 1;
  }
  :host([floating-layout]) li:has(.accountSuggestion) {
    min-height: 48px;
    padding-block: 6px;
  }
  :host([floating-layout]) .accountSuggestion {
    display: flex;
    flex-direction: column;
    gap: 2px;
    line-height: 18px;
  }
  :host([floating-layout]) .suggestionDetail {
    color: var(--deemphasized-text-color);
    font-size: var(--font-size-small, 12px);
    line-height: 16px;
  }
  :host([floating-layout]) gr-avatar {
    height: 30px;
    width: 30px;
    flex: none;
  }
  :host([floating-layout]) gr-icon {
    --gr-icon-size: 18px;
    flex: none;
    color: var(--deemphasized-text-color);
  }
  :host([floating-layout]) gr-icon[data-group-icon] {
    align-items: center;
    background: color-mix(
      in srgb,
      var(--link-color) 12%,
      var(--background-color-primary)
    );
    border-radius: 50%;
    color: var(--link-color);
    display: inline-flex;
    height: 30px;
    justify-content: center;
    width: 30px;
  }
  :host([floating-layout]) li.selected,
  :host([floating-layout]) li:hover:not(.query-status) {
    background: color-mix(
      in srgb,
      var(--link-color) 12%,
      var(--background-color-primary)
    );
    color: var(--link-color);
  }
  :host([floating-layout]) li.selected gr-icon,
  :host([floating-layout]) li:hover:not(.query-status) gr-icon {
    color: inherit;
  }
  :host([floating-layout]) li.query-status {
    background: transparent;
    color: var(--deemphasized-text-color);
  }
  :host([floating-layout]) li.query-status.error {
    color: var(--error-foreground);
  }
  :host([floating-layout]) .label {
    min-width: 0;
    padding-left: 0;
  }
  :host([floating-layout]) mark {
    background: transparent;
    color: inherit;
    font-weight: var(--font-weight-bold, 700);
  }
  @media (max-width: 600px) {
    :host([floating-layout]:not([is-hidden])) {
      --floating-suggestions-max-height: 306px;
    }
    :host([floating-layout]) li {
      min-height: 40px;
    }
    :host([floating-layout]) li:has(.accountSuggestion) {
      min-height: 49px;
    }
  }
`;
