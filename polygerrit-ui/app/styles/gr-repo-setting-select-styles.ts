/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css} from 'lit';

export const repoSettingSelectStyles = css`
  :host([modern-layout]) :is(.settingRow, .section) md-outlined-select {
    --md-outlined-select-text-field-container-shape: 10px;
    --md-outlined-select-text-field-outline-color: var(
      --repo-control-border,
      var(--border-color)
    );
    --md-outlined-select-text-field-hover-outline-color: var(
      --deemphasized-text-color
    );
    --md-outlined-select-text-field-focus-outline-color: var(
      --repo-accent,
      var(--link-color)
    );
    --md-outlined-select-text-field-focus-outline-width: 2px;
    --md-outlined-select-text-field-input-text-color: var(--primary-text-color);
    --md-outlined-select-text-field-hover-input-text-color: var(
      --primary-text-color
    );
    --md-outlined-select-text-field-focus-input-text-color: var(
      --primary-text-color
    );
    --md-outlined-select-text-field-input-text-font: var(--font-family);
    --md-outlined-select-text-field-input-text-size: 14px;
    --md-outlined-select-text-field-input-text-line-height: 20px;
    --md-outlined-select-text-field-input-text-weight: var(
      --font-weight-medium,
      500
    );
    --md-outlined-select-text-field-trailing-icon-size: 20px;
    --md-outlined-select-text-field-trailing-icon-color: var(
      --deemphasized-text-color
    );
    --md-outlined-select-text-field-hover-trailing-icon-color: var(
      --primary-text-color
    );
    --md-outlined-select-text-field-focus-trailing-icon-color: var(
      --repo-accent,
      var(--link-color)
    );
    --md-outlined-field-top-space: 12px;
    --md-outlined-field-bottom-space: 12px;
    --md-outlined-field-leading-space: 14px;
    --md-outlined-field-content-space: 8px;
    --md-outlined-field-with-trailing-content-trailing-space: 12px;
    --md-sys-color-primary: var(--repo-accent, var(--link-color));
    --md-sys-color-on-surface: var(--primary-text-color);
    --md-sys-color-on-surface-variant: var(--deemphasized-text-color);
    --md-sys-color-surface: var(
      --repo-card-surface,
      var(--background-color-primary)
    );
    --md-sys-color-surface-container: var(
      --repo-card-surface,
      var(--background-color-primary)
    );
    --md-sys-color-secondary-container: var(
      --repo-highlight,
      color-mix(in srgb, var(--background-color-primary) 88%, var(--link-color))
    );
    --md-sys-color-on-secondary-container: var(--primary-text-color);

    background-color: var(--repo-card-surface, var(--background-color-primary));
    border-radius: 10px;
    box-sizing: border-box;
    max-width: 100%;
    min-height: 44px;
    min-width: 0;
    width: 100%;
  }

  /* Shade enabled dropdowns so they are distinct from text fields. */
  :host([modern-layout])
    :is(.settingRow, .section)
    md-outlined-select:not([disabled]) {
    --select-background-color: var(
      --repo-select-surface,
      color-mix(
        in srgb,
        var(--background-color-primary) 94%,
        var(--primary-text-color)
      )
    );
    --md-outlined-select-text-field-outline-color: var(
      --repo-card-border,
      var(--border-color)
    );

    background-color: var(
      --repo-select-surface,
      color-mix(
        in srgb,
        var(--background-color-primary) 94%,
        var(--primary-text-color)
      )
    );
    box-shadow: 0 1px 2px rgb(0 0 0 / 12%), 0 2px 4px rgb(0 0 0 / 6%);
  }

  :host([modern-layout])
    :is(.settingRow, .section)
    md-outlined-select:not([disabled]):hover {
    box-shadow: 0 1px 2px rgb(0 0 0 / 14%), 0 3px 6px rgb(0 0 0 / 8%);
  }

  :host([modern-layout])
    :is(.settingRow, .section)
    md-outlined-select:not([disabled]):focus-within {
    box-shadow: none;
  }
  :host([modern-layout])
    :is(.settingRow, .section)
    md-outlined-select::part(menu) {
    --md-menu-container-color: var(
      --repo-card-surface,
      var(--background-color-primary)
    );
    --md-menu-container-shape: 10px;
  }

  :host([modern-layout]) :is(.settingRow, .section) md-select-option {
    --md-menu-item-label-text-color: var(--primary-text-color);
    --md-menu-item-label-text-font: var(--font-family);
    --md-menu-item-label-text-size: 14px;
    --md-menu-item-label-text-line-height: 20px;
    --md-menu-item-one-line-container-height: 44px;
  }
`;
