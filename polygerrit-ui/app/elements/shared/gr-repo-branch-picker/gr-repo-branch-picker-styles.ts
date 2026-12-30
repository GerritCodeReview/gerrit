/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css} from 'lit';

export const repoBranchPickerStyles = css`
  :host {
    display: block;
  }
  gr-labeled-autocomplete {
    display: inline-block;
  }
  gr-icon {
    margin-bottom: var(--spacing-l);
  }

  .adminPicker {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: start;
    gap: 14px;
  }
  .pickerField {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
  }
  .pickerLabel {
    color: var(--primary-text-color);
    font-weight: var(--font-weight-medium);
    line-height: 20px;
  }
  .pickerField.disabled .pickerLabel {
    color: var(--deemphasized-text-color);
  }
  @media (max-width: 600px) {
    .adminPicker {
      grid-template-columns: minmax(0, 1fr);
    }
  }
`;
