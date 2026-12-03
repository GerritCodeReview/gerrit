/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css} from 'lit';

/**
 * Theme-aware admin surfaces. Mix against the current background so dark
 * themes retain dark cards; leave the configured link and button colors intact.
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
    --admin-mobile-filter-height: 40px;
    --admin-section-header-padding: 10px 14px;
    --admin-section-body-padding: 12px;

    --admin-design-page: color-mix(
      in srgb,
      var(--background-color-primary) 92%,
      #205080
    );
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
`;
