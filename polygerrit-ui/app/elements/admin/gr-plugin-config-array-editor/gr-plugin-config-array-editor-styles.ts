/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css} from 'lit';
import {adminPaletteStyles} from '../../../styles/gr-admin-shared-styles';

export const pluginConfigArrayEditorStyles = [
  adminPaletteStyles,
  css`
    :host {
      display: block;
      min-width: 0;
      width: 100%;
    }

    /* Array editor */

    .wrapper {
      box-sizing: border-box;
      max-width: 100%;
      min-width: 0;
      width: 100%;
    }

    .row {
      align-items: center;
      box-sizing: border-box;
      display: flex;
      gap: var(--spacing-m);
      justify-content: space-between;
      min-width: 0;
      padding: var(--spacing-m) 0;
      width: 100%;
    }

    /* Existing values */

    .existingItems {
      background-color: var(--admin-design-header);
      border: 1px solid var(--admin-design-border);
      border-radius: var(--admin-card-radius);
    }

    .existingItems .row {
      padding: var(--spacing-m);
    }

    .existingItems .row + .row {
      border-top: 1px solid var(--admin-design-border);
    }

    .row > span {
      min-width: 0;
      overflow-wrap: anywhere;
    }

    .placeholder {
      color: var(--deemphasized-text-color);
    }

    /* Form controls */

    gr-button {
      flex: 0 0 4.5em;
      width: 4.5em;
    }

    md-outlined-text-field {
      --md-outlined-field-top-space: 8px;
      --md-outlined-field-bottom-space: 8px;
      --md-outlined-field-leading-space: 12px;
      --md-outlined-text-field-container-shape: 8px;
      --md-outlined-text-field-outline-color: var(--admin-design-field-border);

      flex: 1 1 0;
      min-width: 0;
    }

    input {
      min-width: 0;
    }

    .row.hide {
      display: none;
    }

    /* Mobile */

    @media only screen and (max-width: 53em) {
      md-outlined-text-field {
        --md-outlined-field-top-space: 12px;
        --md-outlined-field-bottom-space: 12px;

        min-height: 44px;
      }
    }
  `,
];
