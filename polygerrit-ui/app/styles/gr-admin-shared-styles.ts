/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css} from 'lit';

/**
 * Theme-aware admin surfaces. Mix against the current background so dark
 * themes retain dark cards; leave configured text and action colors intact.
 * These tokens are local to the modern admin components.
 */
export const adminPaletteStyles = css`
  :host {
    --admin-desktop-page-top: 24px;
    --admin-mobile-inset: 10px;
    --admin-card-radius: 10px;
    --admin-card-gap: 8px;
    --admin-mobile-card-padding: 10px 12px;
    --admin-mobile-action-height: 34px;
    --admin-mobile-row-action-height: 30px;
    --admin-mobile-filter-height: 38px;
    --admin-mobile-filter-gap: 12px;
    --admin-mobile-filter-font-size: 12px;
    --admin-mobile-filter-line-height: 18px;
    --admin-mobile-filter-icon-size: 18px;

    /* Shared page and mobile card typography. Keep the configured font. */
    --admin-page-title-font-size: 22px;
    --admin-page-title-line-height: 28px;
    --admin-page-subtitle-font-size: 12px;
    --admin-page-subtitle-line-height: 18px;
    --admin-mobile-card-title-font-size: 14px;
    --admin-mobile-card-title-line-height: 20px;
    --admin-mobile-card-description-font-size: 12px;
    --admin-mobile-card-description-line-height: 18px;
    --admin-mobile-badge-font-size: 11px;
    --admin-mobile-badge-line-height: 20px;
    --admin-mobile-card-icon-size: 30px;
    --admin-section-header-padding: 10px 14px;
    --admin-section-body-padding: 12px;

    /* Desktop table density and typography. */
    --admin-desktop-list-inset: 24px;
    --admin-table-frame-radius: 10px;
    --admin-table-name-column-width: 25%;
    --admin-table-header-font-size: 13px;
    --admin-table-body-font-size: 14px;
    --admin-table-description-font-size: 13px;
    --admin-table-line-height: 20px;
    --admin-table-row-height: 40px;
    --admin-table-cell-inline-padding: 12px;

    /* Shared create actions, including the repository toolbar. */
    --admin-toolbar-action-height: var(--admin-mobile-action-height);
    --admin-toolbar-action-font-size: 12px;
    --admin-toolbar-action-padding: 10px;
    --admin-toolbar-action-icon-padding: 10px;
    --admin-toolbar-action-icon-size: 16px;

    --admin-design-page: var(--background-color-secondary);
    --admin-design-header: color-mix(
      in srgb,
      var(--background-color-primary) 86%,
      #304d85
    );
    --admin-design-border: color-mix(
      in srgb,
      var(--background-color-primary) 82%,
      #526b8c
    );
    /* Mobile list cards need more definition than table dividers. */
    --admin-mobile-card-border: color-mix(
      in srgb,
      var(--background-color-primary) 68%,
      var(--primary-text-color)
    );
    --admin-mobile-card-shadow: 0 1px 2px rgb(0 0 0 / 16%);
    --admin-design-selected: color-mix(
      in srgb,
      var(--background-color-primary) 77%,
      #1654a4
    );
    --admin-design-field-border: color-mix(
      in srgb,
      var(--background-color-primary) 68%,
      #526b8c
    );
    --admin-design-disabled: color-mix(
      in srgb,
      var(--background-color-primary) 88%,
      var(--primary-text-color)
    );
  }

  @media screen and (width > 53em) {
    :host {
      --admin-toolbar-action-height: 44px;
      --admin-toolbar-action-font-size: 14px;
      --admin-toolbar-action-padding: 18px;
      --admin-toolbar-action-icon-padding: 16px;
      --admin-toolbar-action-icon-size: 20px;
      --admin-page-title-font-size: 26px;
      --admin-page-title-line-height: 34px;
      --admin-page-subtitle-font-size: 14px;
      --admin-page-subtitle-line-height: 20px;
    }
  }

  @media screen and (53em < width <= 70em) {
    :host {
      --admin-desktop-list-inset: 16px;
      --admin-table-cell-inline-padding: 10px;
      --admin-toolbar-action-height: 40px;
      --admin-toolbar-action-font-size: 13px;
      --admin-toolbar-action-padding: 12px;
      --admin-toolbar-action-icon-padding: 10px;
      --admin-toolbar-action-icon-size: 18px;
      --admin-page-title-font-size: 24px;
      --admin-page-title-line-height: 32px;
    }
  }

  @media screen and (width <= 24em) {
    :host {
      --admin-toolbar-action-padding: 8px;
      --admin-toolbar-action-icon-padding: 8px;
    }
  }
`;

export const adminLinkChipStyles = css`
  :host([modern-layout]) md-assist-chip {
    --md-assist-chip-container-shape: 7px;
    --md-assist-chip-outline-color: var(
      --admin-design-field-border,
      var(--border-color)
    );
    --md-assist-chip-focus-outline-color: var(--link-color);
    --md-assist-chip-label-text-color: var(--link-color);
    --md-assist-chip-hover-label-text-color: var(--link-color);
    --md-assist-chip-focus-label-text-color: var(--link-color);
    --md-assist-chip-pressed-label-text-color: var(--link-color);
    --md-assist-chip-leading-icon-color: var(--link-color);
    --md-assist-chip-hover-leading-icon-color: var(--link-color);
    --md-assist-chip-focus-leading-icon-color: var(--link-color);
    --md-assist-chip-pressed-leading-icon-color: var(--link-color);
    --md-assist-chip-hover-state-layer-color: var(--link-color);
    --md-assist-chip-pressed-state-layer-color: var(--link-color);
    --md-assist-chip-label-text-font: var(--font-family);
    --md-assist-chip-label-text-size: 12px;
    --md-assist-chip-label-text-weight: var(--font-weight-medium);
    --md-assist-chip-label-text-line-height: 18px;
    --md-assist-chip-icon-size: 16px;
    --md-assist-chip-icon-label-space: 5px;
    --md-assist-chip-leading-space: 10px;
    --md-assist-chip-trailing-space: 10px;
    --md-assist-chip-with-leading-icon-leading-space: 8px;
    --md-sys-color-secondary: var(--link-color);

    background-color: var(--background-color-primary);
    box-sizing: border-box;
    flex: 0 0 auto;
    max-width: 100%;
    min-width: 0;
  }
`;

export const adminAccessButtonStyles = css`
  :host([modern-layout]) gr-button {
    flex-shrink: 0;
    --gr-button-padding: 4px 10px;
    --md-text-button-container-height: 32px;
    --md-elevated-button-container-height: 32px;
    font-size: 13px;
  }
`;

export const adminAccessDeleteButtonPartStyles = css`
  :host([modern-layout]) #deleteBtn::part(md-text-button),
  :host([modern-layout]) #removeBtn::part(md-text-button) {
    --md-text-button-container-shape: 7px;
    --md-text-button-label-text-color: var(--access-danger);
    --md-text-button-hover-label-text-color: var(--access-danger);
    --md-text-button-pressed-label-text-color: var(--access-danger);
    --md-text-button-focus-label-text-color: var(--access-danger);
    min-height: 32px;
  }
`;

export const adminAccessDeleteButtonStyles = css`
  :host([modern-layout]) #deleteBtn,
  :host([modern-layout]) #removeBtn {
    --gr-button-text-color: var(--access-danger);
    --md-text-button-label-text-color: var(--access-danger);
    --md-text-button-hover-label-text-color: var(--access-danger);
    --md-text-button-focus-label-text-color: var(--access-danger);
    border: 1px solid var(--access-divider);
    border-radius: 8px;
    background: var(--access-surface);
    margin: 0;
    padding: 0;
  }
`;

export const adminAccessFieldStyles = css`
  :host([modern-layout]) md-outlined-select,
  :host([modern-layout]) md-outlined-text-field,
  :host([modern-layout]) gr-autocomplete {
    --md-outlined-select-text-field-container-shape: 8px;
    --md-outlined-text-field-container-shape: 8px;
    --md-outlined-select-text-field-outline-color: var(--access-divider);
    --md-outlined-text-field-outline-color: var(--access-divider);
    --md-outlined-select-text-field-input-text-size: 13px;
    --md-outlined-select-text-field-input-text-line-height: 20px;
    --md-outlined-text-field-input-text-size: 13px;
    --md-outlined-text-field-input-text-line-height: 20px;
    --md-outlined-field-top-space: 8px;
    --md-outlined-field-bottom-space: 8px;
    --gr-autocomplete-height: var(--access-field-height);
    --gr-autocomplete-text-field-border-radius: 8px;
    --gr-autocomplete-text-field-padding: 0;
    --view-background-color: var(--access-surface);
    --prominent-border-color: var(--access-control-border);
    box-sizing: border-box;
    background: var(--access-surface);
    max-width: 100%;
    min-width: 0;
  }
`;

export const adminActionButtonContentStyles = css`
  :host([modern-layout]) .buttonContent {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    white-space: nowrap;
  }
`;

export const adminDetailPageHeadingStyles = css`
  :host([modern-layout]) .pageHeading {
    align-items: start;
    display: var(--admin-detail-heading-display, grid);
    gap: 4px 10px;
    grid-template-columns: auto minmax(0, 1fr);
    min-width: 0;
  }
`;

export const adminPageHeadingDescriptionStyles = css`
  :host([modern-layout]) .pageHeading p {
    color: var(--deemphasized-text-color);
    font-size: var(--admin-page-subtitle-font-size);
    grid-row: 2;
    line-height: var(--admin-page-subtitle-line-height);
  }
`;

export const adminPageHeadingIconStyles = css`
  :host([modern-layout]) .pageHeading > gr-icon {
    --gr-icon-size: 24px;

    color: var(--primary-text-color);
    grid-column: 1;
    grid-row: 1;
    margin-block-start: 3px;
  }
`;

export const adminPageHeadingStyles = css`
  :host([modern-layout]) .pageHeading {
    align-items: start;
    display: grid;
    gap: 4px 10px;
    grid-template-columns: auto minmax(0, 1fr);
    min-width: 0;
  }
`;

export const adminPageHeadingTitleStyles = css`
  :host([modern-layout]) .pageHeading h1 {
    color: var(--primary-text-color);
    font-size: var(--admin-page-title-font-size);
    font-weight: var(--font-weight-bold, 700);
    grid-row: 1;
    line-height: var(--admin-page-title-line-height);
  }
`;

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
