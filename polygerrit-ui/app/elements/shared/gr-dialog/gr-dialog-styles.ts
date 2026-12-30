/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css} from 'lit';

export const dialogStyles = css`
  :host {
    color: var(--primary-text-color);
    display: block;
    max-height: 90vh;
    overflow: auto;
  }
  .container {
    display: flex;
    flex-direction: column;
    max-height: 90vh;
  }
  header {
    flex-shrink: 0;
    padding: var(--spacing-xl);
  }
  main {
    display: flex;
    flex-shrink: 1;
    width: 100%;
    flex: 1;
    /* IMPORTANT: required for firefox */
    min-height: 0px;
  }
  main .overflow-container {
    flex: 1;
    overflow: auto;
    padding: 0 var(--spacing-xl);
  }
  footer {
    display: flex;
    flex-shrink: 0;
    padding: var(--spacing-xl);
    align-items: center;
  }
  .flex-space {
    flex-grow: 1;
  }
  gr-button {
    margin-left: var(--spacing-l);
  }
  .confirmContent {
    display: inline-flex;
    align-items: center;
    gap: var(--spacing-s);
  }
  .confirmContent gr-icon {
    --gr-icon-size: 16px;
  }
  .loadingSpin {
    width: 18px;
    height: 18px;
  }

  :host([admin-layout]) {
    max-height: var(--admin-dialog-max-height, calc(100dvh - 26px));
    overflow: hidden;
    min-width: 0;
  }
  :host([admin-layout]) .container {
    max-height: var(--admin-dialog-max-height, calc(100dvh - 26px));
    min-height: 0;
  }
  :host([admin-layout]) main {
    min-width: 0;
  }
  :host([admin-layout]) .overflow-container {
    min-width: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
  }
  :host([admin-layout]) header {
    position: relative;
    padding: var(--admin-dialog-header-padding, 0);
  }
  :host([admin-layout]) main .overflow-container {
    padding: var(--admin-dialog-body-padding, 0 var(--spacing-xl));
  }
  :host([admin-layout]) footer {
    padding: var(--admin-dialog-footer-padding, var(--spacing-xl));
    border-top: var(--admin-dialog-footer-border, 0);
    background: var(--admin-dialog-footer-background, transparent);
    gap: var(--admin-dialog-footer-gap, 0);
    flex-wrap: var(--admin-dialog-footer-wrap, wrap);
  }
  .adminClose {
    position: absolute;
    inset-block-start: 10px;
    inset-inline-end: 12px;
    --md-icon-button-state-layer-width: 36px;
    --md-icon-button-state-layer-height: 36px;
    --md-icon-button-icon-size: 20px;
    --md-icon-button-icon-color: var(--deemphasized-text-color);
    --md-icon-button-hover-icon-color: var(--deemphasized-text-color);
    --md-icon-button-focus-icon-color: var(--deemphasized-text-color);
    --md-icon-button-pressed-icon-color: var(--deemphasized-text-color);
    --md-icon-button-hover-state-layer-color: var(--deemphasized-text-color);
    --md-icon-button-pressed-state-layer-color: var(--deemphasized-text-color);
    --md-icon-button-state-layer-shape: 50%;
  }
  :host([admin-layout]) .confirmContent {
    line-height: 20px;
  }
  :host([admin-layout]) .confirmContent gr-icon {
    color: inherit;
    flex: none;
  }
  :host([admin-layout]) #confirm::part(md-elevated-button),
  :host([admin-layout]) #cancel::part(md-text-button) {
    height: var(--admin-dialog-action-height, auto);
    min-height: var(--admin-dialog-action-height, 0px);
    box-sizing: border-box;
    min-width: var(--admin-dialog-action-min-width, 0px);
  }
  :host([admin-layout])
    #confirm:has(.confirmContent)::part(md-elevated-button) {
    min-width: var(--admin-dialog-icon-action-min-width, 0px);
  }
  :host([admin-layout]) #confirm::part(md-elevated-button) {
    padding: var(--admin-dialog-action-padding, var(--gr-button-padding));
    --md-elevated-button-container-height: var(
      --admin-dialog-action-height,
      none
    );
    --md-elevated-button-leading-space: var(
      --admin-dialog-action-inline-padding,
      24px
    );
    --md-elevated-button-trailing-space: var(
      --admin-dialog-action-inline-padding,
      24px
    );
    --md-elevated-button-container-shape: var(
      --admin-dialog-action-radius,
      4px
    );
    --md-elevated-button-container-elevation: var(
      --admin-dialog-action-elevation
    );
    --md-elevated-button-hover-container-elevation: var(
      --admin-dialog-action-elevation
    );
    --md-elevated-button-focus-container-elevation: var(
      --admin-dialog-action-elevation
    );
    --md-elevated-button-pressed-container-elevation: var(
      --admin-dialog-action-elevation
    );
  }
  :host([admin-layout]) #cancel::part(md-text-button) {
    padding: var(--admin-dialog-action-padding, var(--gr-button-padding));
    --md-text-button-container-height: var(--admin-dialog-action-height, none);
    --md-text-button-leading-space: var(
      --admin-dialog-action-inline-padding,
      0
    );
    --md-text-button-trailing-space: var(
      --admin-dialog-action-inline-padding,
      0
    );
    --md-text-button-container-shape: var(--admin-dialog-action-radius, 4px);
    --md-text-button-hover-state-layer-color: var(--link-color);
    --md-text-button-pressed-state-layer-color: var(--link-color);
    background: var(--admin-dialog-cancel-background, transparent);
  }
  :host([admin-layout]) #cancel {
    --gr-button-text-color: var(--link-color);
    --md-text-button-label-text-color: var(--link-color);
    --md-text-button-hover-label-text-color: var(--link-color);
    --md-text-button-focus-label-text-color: var(--link-color);
    --md-text-button-pressed-label-text-color: var(--link-color);
  }
  :host([admin-layout][destructive]) #confirm {
    --primary-button-background-color: var(--error-text-color);
    --primary-button-text-color: var(--background-color-primary);
    --md-filled-button-container-color: var(--error-text-color);
    --md-filled-button-label-text-color: var(--background-color-primary);
  }
  :host([admin-layout]) gr-button,
  :host([admin-layout]) ::slotted(gr-button) {
    margin-left: var(--admin-dialog-action-margin, 0);
    --gr-button-padding: 8px 12px;
    --md-filled-button-container-height: 36px;
    --md-filled-button-container-shape: 7px;
    --md-filled-button-disabled-container-color: var(
      --admin-dialog-disabled-background,
      var(--border-color)
    );
    --md-filled-button-disabled-container-opacity: 1;
    --md-filled-button-disabled-label-text-color: var(
      --admin-dialog-disabled-text,
      var(--deemphasized-text-color)
    );
    --md-filled-button-disabled-label-text-opacity: 1;
  }
`;
