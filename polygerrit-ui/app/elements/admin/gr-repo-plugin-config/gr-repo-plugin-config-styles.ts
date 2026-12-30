/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css} from 'lit';
import {adminPaletteStyles} from '../../../styles/gr-admin-shared-styles';

export const repoPluginConfigLegacyStyles = [
  adminPaletteStyles,
  css`
    :host(:not([modern-layout])) .inherited {
      color: var(--deemphasized-text-color);
      margin-left: var(--spacing-m);
    }
    :host(:not([modern-layout])) section.section:not(.ARRAY) .title {
      align-items: center;
      display: flex;
    }
    :host(:not([modern-layout])) section.section.ARRAY .title {
      padding-top: var(--spacing-m);
    }
  `,
];

export const repoPluginConfigStyles = css`
  :host([modern-layout]) section.section:not(.ARRAY) .title {
    align-items: center;
    display: flex;
  }

  :host([modern-layout]) {
    display: block;
    min-width: 0;

    --view-background-color: var(
      --repo-card-surface,
      var(--background-color-primary)
    );
    --select-background-color: var(
      --repo-card-surface,
      var(--background-color-primary)
    );
  }

  :host([modern-layout]) .gr-form-styles fieldset {
    border: 0;
    margin: 0;
    min-width: 0;
    padding: 0;
  }

  /*
   * The surrounding repository card already supplies the
   * plugin's heading.
   */
  :host([modern-layout][admin-card]) .gr-form-styles h4 {
    display: none;
  }

  :host([modern-layout]) .gr-form-styles section.section {
    align-items: center;
    border-top: 1px solid var(--repo-card-border, var(--admin-design-border));
    box-sizing: border-box;
    display: grid;
    column-gap: var(--repo-field-gap, 24px);
    row-gap: 4px;
    grid-template-columns: minmax(0, 1fr) var(
        --repo-control-column,
        minmax(0, 36%)
      );
    margin: 0;
    min-height: 64px;
    min-width: 0;
    padding: 12px;
  }

  :host([modern-layout][admin-card])
    .gr-form-styles
    section.section:first-of-type {
    border-top: 0;
  }

  :host([modern-layout]) .gr-form-styles section.ARRAY {
    align-items: start;
  }

  :host([modern-layout]) .gr-form-styles section.section .title {
    color: var(--primary-text-color);
    font-size: 14px;
    font-weight: 600;
    line-height: 20px;
    min-width: 0;
    overflow-wrap: anywhere;
    padding: 0;
    width: auto;
  }

  :host([modern-layout]) .gr-form-styles .value {
    display: flex;
    flex-direction: column;
    margin: 0;
    min-width: 0;
    width: 100%;
  }

  :host([modern-layout]) .inherited {
    color: var(--deemphasized-text-color);
    font-size: 12px;
    grid-column: 2;
    line-height: 18px;
    margin: 0;
    overflow-wrap: anywhere;
  }

  :host([modern-layout]) md-outlined-text-field {
    box-sizing: border-box;
    max-width: 100%;
    min-width: 0;
    width: 100%;
  }

  :host([modern-layout]) md-switch {
    align-self: flex-start;
  }

  @media only screen and (max-width: 53em) {
    :host([modern-layout]) .gr-form-styles section.section {
      gap: 8px;
      grid-template-columns: minmax(0, 1fr);
      padding: var(--admin-section-body-padding) 0;
    }

    :host([modern-layout]) .inherited {
      grid-column: 1;
    }

    :host([modern-layout]) md-outlined-text-field {
      --md-outlined-field-top-space: 12px;
      --md-outlined-field-bottom-space: 12px;

      min-height: 44px;
    }
  }
`;
