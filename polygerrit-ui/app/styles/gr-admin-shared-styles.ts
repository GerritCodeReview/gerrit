/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css} from 'lit';

export const adminPageHeadingIconStyles = css`
  :host([modern-layout]) .pageHeading > gr-icon {
    --gr-icon-size: 24px;

    color: var(--primary-text-color);
    grid-column: 1;
    grid-row: 1;
    margin-block-start: 3px;
  }
`;
