/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css} from 'lit';
import {adminPaletteStyles} from '../../../styles/gr-admin-shared-styles';

export const pluginConfigArrayEditorLegacyStyles = [
  adminPaletteStyles,
  css`
    :host(:not([modern-layout])) .wrapper {
      width: 30em;
    }
    :host(:not([modern-layout])) .existingItems {
      background: var(--table-header-background-color);
      border: 1px solid var(--border-color);
      border-radius: var(--border-radius);
    }
    :host(:not([modern-layout])) gr-button {
      float: right;
      margin-left: var(--spacing-m);
      width: 4.5em;
    }
    :host(:not([modern-layout])) .row {
      align-items: center;
      display: flex;
      justify-content: space-between;
      padding: var(--spacing-m) 0;
      width: 100%;
    }
    :host(:not([modern-layout])) .existingItems .row {
      padding: var(--spacing-m);
    }
    :host(:not([modern-layout])) .existingItems .row:not(:first-of-type) {
      border-top: 1px solid var(--border-color);
    }
    :host(:not([modern-layout])) input {
      flex-grow: 1;
    }
    :host(:not([modern-layout])) .hide {
      display: none;
    }
    :host(:not([modern-layout])) .placeholder {
      color: var(--deemphasized-text-color);
      padding-top: var(--spacing-m);
    }
    :host(:not([modern-layout])) md-outlined-text-field {
      flex-grow: 1;
    }
  `,
];

export const pluginConfigArrayEditorStyles = css`
  :host([modern-layout]) {
    display: block;
    min-width: 0;
    width: 100%;
  }

  /* Array editor */

  :host([modern-layout]) .wrapper {
    box-sizing: border-box;
    max-width: 100%;
    min-width: 0;
    width: 100%;
  }

  :host([modern-layout]) .row {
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

  :host([modern-layout]) .existingItems {
    background-color: var(--admin-design-header);
    border: 1px solid var(--admin-design-border);
    border-radius: var(--admin-card-radius);
  }

  :host([modern-layout]) .existingItems .row {
    padding: var(--spacing-m);
  }

  :host([modern-layout]) .existingItems .row + .row {
    border-top: 1px solid var(--admin-design-border);
  }

  :host([modern-layout]) .row > span {
    min-width: 0;
    overflow-wrap: anywhere;
  }

  :host([modern-layout]) .placeholder {
    color: var(--deemphasized-text-color);
  }

  /* Form controls */

  :host([modern-layout]) gr-button {
    flex: 0 0 4.5em;
    width: 4.5em;
  }

  :host([modern-layout]) md-outlined-text-field {
    --md-outlined-field-top-space: 8px;
    --md-outlined-field-bottom-space: 8px;
    --md-outlined-field-leading-space: 12px;
    --md-outlined-text-field-container-shape: 8px;
    --md-outlined-text-field-outline-color: var(--admin-design-field-border);

    flex: 1 1 0;
    min-width: 0;
  }

  :host([modern-layout]) input {
    min-width: 0;
  }

  :host([modern-layout]) .row.hide {
    display: none;
  }

  /* Mobile */

  @media only screen and (max-width: 53em) {
    :host([modern-layout]) md-outlined-text-field {
      --md-outlined-field-top-space: 12px;
      --md-outlined-field-bottom-space: 12px;

      min-height: 44px;
    }
  }
`;
