/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css} from 'lit';

export const materialStyles = css`
  /* Use the Gerrit palette for direct Material buttons in either theme. */
  md-filled-button {
    --md-filled-button-container-color: var(--primary-button-background-color);
    --md-filled-button-label-text-color: var(--primary-button-text-color);
    --md-filled-button-hover-label-text-color: var(
      --md-filled-button-label-text-color
    );
    --md-filled-button-focus-label-text-color: var(
      --md-filled-button-label-text-color
    );
    --md-filled-button-pressed-label-text-color: var(
      --md-filled-button-label-text-color
    );
    --md-filled-button-icon-color: var(--md-filled-button-label-text-color);
    --md-filled-button-hover-icon-color: var(
      --md-filled-button-hover-label-text-color
    );
    --md-filled-button-focus-icon-color: var(
      --md-filled-button-focus-label-text-color
    );
    --md-filled-button-pressed-icon-color: var(
      --md-filled-button-pressed-label-text-color
    );
    --md-filled-button-hover-state-layer-color: var(
      --md-filled-button-hover-label-text-color
    );
    --md-filled-button-pressed-state-layer-color: var(
      --md-filled-button-pressed-label-text-color
    );

    /* Gerrit's disabled palette already includes the intended transparency. */
    --md-filled-button-disabled-container-color: var(
      --disabled-button-background-color
    );
    --md-filled-button-disabled-container-opacity: 1;
    --md-filled-button-disabled-label-text-color: var(--disabled-foreground);
    --md-filled-button-disabled-label-text-opacity: 1;
    --md-filled-button-disabled-icon-color: var(
      --md-filled-button-disabled-label-text-color
    );
    --md-filled-button-disabled-icon-opacity: 1;
    --md-focus-ring-color: var(--input-focus-border-color);
  }

  md-outlined-button {
    --md-sys-color-primary: var(--link-color);
    --md-outlined-button-outline-color: var(
      --prominent-border-color,
      var(--border-color)
    );
    --md-outlined-button-label-text-color: var(--md-sys-color-primary);
    --md-outlined-button-hover-label-text-color: var(
      --md-outlined-button-label-text-color
    );
    --md-outlined-button-focus-label-text-color: var(
      --md-outlined-button-label-text-color
    );
    --md-outlined-button-pressed-label-text-color: var(
      --md-outlined-button-label-text-color
    );
    --md-outlined-button-icon-color: var(--md-outlined-button-label-text-color);
    --md-outlined-button-hover-icon-color: var(
      --md-outlined-button-hover-label-text-color
    );
    --md-outlined-button-focus-icon-color: var(
      --md-outlined-button-focus-label-text-color
    );
    --md-outlined-button-pressed-icon-color: var(
      --md-outlined-button-pressed-label-text-color
    );
    --md-outlined-button-hover-state-layer-color: var(
      --md-outlined-button-hover-label-text-color
    );
    --md-outlined-button-pressed-state-layer-color: var(
      --md-outlined-button-pressed-label-text-color
    );
    --md-outlined-button-pressed-outline-color: var(
      --md-outlined-button-label-text-color
    );
    --md-outlined-button-disabled-outline-color: var(--border-color);
    --md-outlined-button-disabled-outline-opacity: 1;
    --md-outlined-button-disabled-label-text-color: var(--disabled-foreground);
    --md-outlined-button-disabled-label-text-opacity: 1;
    --md-outlined-button-disabled-icon-color: var(
      --md-outlined-button-disabled-label-text-color
    );
    --md-outlined-button-disabled-icon-opacity: 1;
    --md-focus-ring-color: var(--input-focus-border-color);
  }

  /* gr-icon has its own color, so explicitly follow the button's icon tokens. */
  md-filled-button > gr-icon[slot='icon'] {
    color: var(--md-filled-button-icon-color);
  }
  md-filled-button:hover > gr-icon[slot='icon'] {
    color: var(--md-filled-button-hover-icon-color);
  }
  md-filled-button:focus-within > gr-icon[slot='icon'] {
    color: var(--md-filled-button-focus-icon-color);
  }
  md-filled-button:active > gr-icon[slot='icon'] {
    color: var(--md-filled-button-pressed-icon-color);
  }
  md-outlined-button > gr-icon[slot='icon'] {
    color: var(--md-outlined-button-icon-color);
  }
  md-outlined-button:hover > gr-icon[slot='icon'] {
    color: var(--md-outlined-button-hover-icon-color);
  }
  md-outlined-button:focus-within > gr-icon[slot='icon'] {
    color: var(--md-outlined-button-focus-icon-color);
  }
  md-outlined-button:active > gr-icon[slot='icon'] {
    color: var(--md-outlined-button-pressed-icon-color);
  }
  md-filled-button:is([disabled], [soft-disabled]) > gr-icon[slot='icon'] {
    color: var(--md-filled-button-disabled-icon-color);
  }
  md-outlined-button:is([disabled], [soft-disabled]) > gr-icon[slot='icon'] {
    color: var(--md-outlined-button-disabled-icon-color);
  }

  /* Icon-only actions, including disabled menu move buttons. */
  md-outlined-icon-button {
    --md-outlined-icon-button-disabled-icon-color: var(--disabled-foreground);
    --md-outlined-icon-button-disabled-icon-opacity: 1;
  }
  md-outlined-icon-button > gr-icon {
    color: inherit;
  }

  md-switch {
    --md-sys-color-surface-container-highest: var(
      --switch-color-surface-container-highest
    );
    --md-sys-color-on-surface: var(--switch-color-on-surface);
    --md-sys-color-on-surface-variant: var(--switch-color-on-surface-variant);
    --md-sys-color-outline: var(--switch-color-outline);
    --md-sys-color-primary: var(--switch-color-primary);
    --md-sys-color-on-primary: var(--switch-color-on-primary);
    --md-sys-color-primary-container: var(--switch-color-primary-container);
    --md-switch-disabled-track-color: var(--switch-disabled-track-color);
    --md-focus-ring-duration: 0s;
    --md-switch-handle-height: 12px;
    --md-switch-handle-width: 12px;
    --md-switch-selected-handle-height: 12px;
    --md-switch-selected-handle-width: 12px;
    --md-switch-pressed-handle-height: 12px;
    --md-switch-pressed-handle-width: 12px;
    --md-switch-track-height: 16px;
    --md-switch-track-outline-width: 0;
    --md-switch-track-width: 32px;
    --md-switch-state-layer-size: 32px;
    padding-right: 0.5em;
  }

  md-tabs {
    font-size: var(--font-size-h3);
    font-weight: var(--font-weight-h3);
    line-height: var(--line-height-h3);
    --md-sys-typescale-title-small-font: var(--header-font-family);
    --md-sys-typescale-title-small-size: var(--font-size-h3);
    --md-sys-typescale-title-small-line-height: var(--line-height-h3);
    --md-sys-color-on-surface: var(--tabs-color-on-surface);
    --md-secondary-tab-active-hover-state-layer-color: var(
      --deemphasized-text-color
    );
    --md-sys-color-on-surface-variant: var(--deemphasized-text-color);
    --md-sys-color-primary: var(--link-color);
    --md-sys-color-surface: transparent;
  }
  md-tabs::part(divider) {
    display: none;
  }

  md-outlined-text-field {
    background-color: var(--view-background-color);
    color: var(--primary-text-color);
    --md-sys-color-primary: var(--primary-text-color);
    --md-sys-color-on-surface: var(--primary-text-color);
    --md-sys-color-on-surface-variant: var(--deemphasized-text-color);
    --md-outlined-text-field-label-text-color: var(--deemphasized-text-color);
    --md-outlined-text-field-focus-label-text-color: var(
      --deemphasized-text-color
    );
    --md-outlined-text-field-hover-label-text-color: var(
      --deemphasized-text-color
    );
    border-radius: var(--border-radius);
    --md-outlined-text-field-container-shape: var(--border-radius);
    --md-outlined-text-field-focus-outline-color: var(
      --prominent-border-color,
      var(--border-color)
    );
    --md-outlined-text-field-outline-color: var(
      --prominent-border-color,
      var(--border-color)
    );
    --md-outlined-text-field-hover-outline-color: var(
      --prominent-border-color,
      var(--border-color)
    );
    --md-sys-color-outline: var(--prominent-border-color, var(--border-color));
    --md-outlined-field-top-space: var(--spacing-s);
    --md-outlined-field-bottom-space: var(--spacing-s);
    --md-outlined-text-field-outline-width: 1px;
    --md-outlined-text-field-hover-outline-width: 1px;
    --md-outlined-text-field-focus-outline-width: 0;
    --md-outlined-field-leading-space: 8px;
  }

  /* Number steppers are native controls, not Material icons. */
  md-outlined-text-field[type='number'] {
    color-scheme: var(--gr-number-input-color-scheme, light);
  }

  md-outlined-text-field.showBlueFocusBorder {
    --md-outlined-text-field-focus-outline-width: 2px;
    --md-outlined-text-field-focus-outline-color: var(
      --input-focus-border-color
    );
  }

  md-checkbox {
    background-color: var(--background-color-primary);
    --md-sys-color-primary: var(--checkbox-primary);
    --md-sys-color-on-primary: var(--checkbox-on-primary);
    --md-sys-color-on-surface: var(--checkbox-on-surface);
    --md-sys-color-on-surface-variant: var(--checkbox-on-surface-variant);
    --md-checkbox-container-shape: 0px;
  }

  md-radio {
    --md-sys-color-primary: var(--radio-primary);
    --md-sys-color-on-primary: var(--radio-on-primary);
    --md-sys-color-on-surface: var(--radio-on-surface);
    --md-sys-color-on-surface-variant: var(--radio-on-surface-variant);
  }

  md-outlined-select {
    min-width: unset;
    --md-outlined-field-top-space: 4px;
    --md-outlined-field-bottom-space: 4px;
    --md-sys-color-surface-container: var(--select-surface-container);
    --md-sys-color-on-secondary-container: var(--select-on-secondary-container);
    --md-sys-color-secondary-container: var(--select-secondary-container);
    --md-sys-color-primary: var(--select-primary);
    --md-sys-color-on-surface: var(--select-on-surface);
  }

  /* Theme popup elevation through Material's supported menu tokens. */
  md-menu,
  md-outlined-select::part(menu),
  md-filled-select::part(menu) {
    --md-menu-container-elevation: 3;
    --md-menu-container-shadow-color: var(--deemphasized-text-color);
  }

  md-menu {
    --md-menu-container-color: var(--dialog-background-color);
    --md-menu-item-label-text-color: var(--primary-text-color);
    --md-menu-item-icon-color: var(--primary-text-color);
    --md-menu-item-hover-label-text-color: var(--primary-text-color);
    --md-menu-item-focus-label-text-color: var(--primary-text-color);
    --md-menu-item-pressed-label-text-color: var(--primary-text-color);
    --md-menu-item-hover-icon-color: var(--primary-text-color);
    --md-menu-item-focus-icon-color: var(--primary-text-color);
    --md-menu-item-pressed-icon-color: var(--primary-text-color);
  }
`;
