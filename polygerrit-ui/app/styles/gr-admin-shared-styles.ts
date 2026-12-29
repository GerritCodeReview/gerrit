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

export const adminPageHeadingIconStyles = css`
  :host([modern-layout]) .pageHeading > gr-icon {
    --gr-icon-size: 24px;

    color: var(--primary-text-color);
    grid-column: 1;
    grid-row: 1;
    margin-block-start: 3px;
  }
`;
