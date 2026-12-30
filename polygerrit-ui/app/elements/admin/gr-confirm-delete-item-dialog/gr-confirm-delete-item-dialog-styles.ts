/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css} from 'lit';

export const confirmDeleteItemDialogStyles = css`
  :host {
    display: block;
    width: 30em;
  }

  :host([admin-layout]) {
    width: var(--admin-dialog-field-width, 100%);
    max-width: 100%;
    box-sizing: border-box;
  }
  :host([admin-layout]) .header {
    background: var(--admin-dialog-delete-header-background, transparent);
    padding: var(--admin-dialog-header-inset, 16px 48px 18px 20px);
    border-bottom: 1px solid var(--admin-design-border);
    display: flex;
    gap: 12px;
    color: var(--error-text-color);
  }
  :host([admin-layout]) h2 {
    color: var(--primary-text-color);
    font-size: 20px;
    line-height: 28px;
    margin: 0;
  }
  :host([admin-layout]) .main p {
    margin: 12px 0 0;
  }
  :host([admin-layout]) .contextLabel {
    color: var(--deemphasized-text-color);
    display: block;
  }
  :host([admin-layout]) .warning {
    color: var(--error-text-color);
    display: flex;
    align-items: flex-start;
    gap: 8px;
    padding: 12px;
    border-radius: 8px;
    border: 1px solid
      color-mix(
        in srgb,
        var(--background-color-primary) 80%,
        var(--error-text-color)
      );
    background: color-mix(
      in srgb,
      var(--background-color-primary) 94%,
      var(--error-text-color)
    );
    margin-top: 12px;
  }
  :host([admin-layout]) .warning gr-icon {
    flex: none;
  }
  :host([admin-layout]) .header p {
    color: var(--deemphasized-text-color);
    font-size: 13px;
    font-weight: normal;
    margin: 0;
  }
  :host([admin-layout]) .main strong {
    display: block;
    font-family: var(--monospace-font-family);
    font-size: 18px;
    line-height: 24px;
    margin-bottom: 8px;
  }
  :host([admin-layout]) .main {
    padding-block: 20px;
    overflow-wrap: anywhere;
  }
  :host([admin-layout]) .main > div {
    background: var(--admin-dialog-delete-item-background, transparent);
    border: var(--admin-dialog-delete-item-border, 0);
    border-radius: var(--admin-dialog-delete-item-radius, 0);
    margin-top: var(--admin-dialog-delete-item-margin, 0);
    padding: var(--admin-dialog-delete-item-padding, 0);
    border-inline-start: 4px solid var(--error-text-color);
  }
`;
