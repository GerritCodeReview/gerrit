/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css} from 'lit';

/** Consistent field geometry for the opt-in admin create flows. */
export const adminCreateFormStyles = css`
  :host([admin-layout]) {
    --admin-create-field-height: 40px;
    --admin-create-field-radius: 7px;
    --admin-create-field-inline-space: 8px;
    --admin-create-field-block-space: 10px;
    --admin-create-field-border: var(
      --admin-design-field-border,
      var(--border-color)
    );
  }

  :host([admin-layout]) gr-autocomplete,
  :host([admin-layout]) md-outlined-text-field {
    box-sizing: border-box;
    display: block;
    min-width: 0;
    width: 100%;
    --md-outlined-text-field-top-space: var(--admin-create-field-block-space);
    --md-outlined-text-field-bottom-space: var(
      --admin-create-field-block-space
    );
    --md-outlined-text-field-input-text-line-height: 20px;
    --md-outlined-text-field-input-text-size: var(--font-size-normal, 14px);
    --md-outlined-text-field-leading-space: var(
      --admin-create-field-inline-space
    );
    --md-outlined-text-field-trailing-space: var(
      --admin-create-field-inline-space
    );
    --md-outlined-text-field-container-shape: var(--admin-create-field-radius);
    --view-background-color: var(--background-color-primary);
    --prominent-border-color: var(--admin-create-field-border);
    --input-focus-border-color: var(--link-color);
  }

  /* gr-autocomplete's Material styles use the inherited spacing token. */
  :host([admin-layout]) gr-autocomplete {
    --spacing-s: var(--admin-create-field-block-space);
    --gr-autocomplete-height: var(--admin-create-field-height);
    --gr-autocomplete-text-field-border-radius: var(
      --admin-create-field-radius
    );
  }

  :host([admin-layout]) md-outlined-text-field {
    border-radius: var(--admin-create-field-radius);
    --md-outlined-field-top-space: var(--admin-create-field-block-space);
    --md-outlined-field-bottom-space: var(--admin-create-field-block-space);
    --md-outlined-field-leading-space: var(--admin-create-field-inline-space);
    --md-outlined-field-trailing-space: var(--admin-create-field-inline-space);
    --md-outlined-text-field-outline-color: var(--admin-create-field-border);
    --md-outlined-text-field-hover-outline-color: var(
      --admin-create-field-border
    );
    --md-outlined-text-field-focus-outline-color: var(--link-color);
  }

  @media (max-width: 600px) {
    :host([admin-layout]) {
      --admin-create-field-height: 42px;
      --admin-create-field-block-space: 11px;
    }
  }
`;
