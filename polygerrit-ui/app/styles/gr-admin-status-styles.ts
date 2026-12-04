/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css} from 'lit';

/**
 * Non-interactive status indicators used by the modern admin layouts.
 * Colors follow the current theme. The icon is decorative; the visible label
 * (or an accessible label for an icon-only indicator) describes the state.
 */
export const adminStatusStyles = css`
  .adminStatus,
  gr-icon.adminStatusIcon[data-tone] {
    --admin-status-accent: var(--deemphasized-text-color);
  }

  .adminStatus[data-tone='positive'],
  gr-icon.adminStatusIcon[data-tone='positive'] {
    --admin-status-accent: var(--success-foreground);
  }

  .adminStatus[data-tone='warning'],
  gr-icon.adminStatusIcon[data-tone='warning'] {
    --admin-status-accent: var(--warning-foreground);
  }

  .adminStatus[data-tone='negative'],
  gr-icon.adminStatusIcon[data-tone='negative'] {
    --admin-status-accent: var(--error-text-color);
  }

  .adminStatus {
    --admin-status-icon-size: 16px;
    align-items: center;
    background-color: color-mix(
      in srgb,
      var(--background-color-primary) 88%,
      var(--admin-status-accent)
    );
    border-radius: 8px;
    box-sizing: border-box;
    color: color-mix(
      in srgb,
      var(--admin-status-accent) 65%,
      var(--primary-text-color)
    );
    display: inline-flex;
    flex: 0 0 auto;
    font-size: 13px;
    font-weight: var(--font-weight-medium, 500);
    gap: 7px;
    line-height: 20px;
    min-height: 28px;
    padding: 2px 10px;
    vertical-align: middle;
    white-space: nowrap;
    width: fit-content;
  }

  gr-icon.adminStatusIcon {
    --gr-icon-size: calc(var(--admin-status-icon-size, 16px) - 4px);
    --gr-icon-color: var(--background-color-primary);
    align-items: center;
    background-color: var(--admin-status-accent);
    border-radius: 50%;
    box-sizing: border-box;
    color: var(--background-color-primary);
    display: inline-flex;
    flex: 0 0 var(--admin-status-icon-size, 16px);
    height: var(--admin-status-icon-size, 16px);
    justify-content: center;
    margin: 0;
    width: var(--admin-status-icon-size, 16px);
  }

  :host(:not([desktop-layout])) .adminStatus {
    --admin-status-icon-size: 14px;
    border-radius: 7px;
    font-size: 12px;
    gap: 6px;
    line-height: 19px;
    min-height: 25px;
    padding: 2px 9px;
  }

  /* The dashboard table already uses an accessible icon-only default state. */
  .adminStatus.adminStatusIconOnly {
    min-height: 24px;
    padding: 4px;
  }

  @media (forced-colors: active) {
    .adminStatus {
      border: 1px solid CanvasText;
    }
    gr-icon.adminStatusIcon {
      --gr-icon-color: Canvas;
      background-color: CanvasText;
      color: Canvas;
      forced-color-adjust: none;
    }
  }
`;
