/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css} from 'lit';

/** Shared surfaces for admin create and edit dialogs. */
export const adminDialogStyles = css`
  dialog:has(
      .adminCreateDialogHeader,
      .labelDialogHeader,
      .requirementDialogHeader,
      .adminDeleteDialogHeader,
      > gr-confirm-delete-item-dialog[admin-layout]
    ) {
    background: var(--background-color-primary);
    border: 1px solid var(--admin-design-border);
    border-radius: 14px;
    box-sizing: border-box;
    color: var(--primary-text-color);
    max-width: calc(100vw - 24px);
    max-height: calc(100dvh - 24px);
    padding: 0;
    overflow: hidden;
    --admin-dialog-max-height: calc(100dvh - 26px);
    width: var(--admin-dialog-width, 560px);
    --admin-dialog-field-height: 38px;
    --admin-dialog-field-space: 9px;
    --admin-dialog-context-background: color-mix(
      in srgb,
      var(--background-color-primary) 94%,
      #526b8c
    );
    --admin-dialog-footer-background: color-mix(
      in srgb,
      var(--background-color-primary) 96%,
      #526b8c
    );
    --admin-dialog-disabled-background: color-mix(
      in srgb,
      var(--background-color-primary) 82%,
      #526b8c
    );
    --admin-dialog-disabled-text: color-mix(
      in srgb,
      var(--primary-text-color) 48%,
      var(--background-color-primary)
    );
    --admin-dialog-header-inset: 16px 48px 18px 20px;
    --admin-dialog-delete-header-background: var(--admin-design-header);
    --admin-dialog-delete-item-background: var(
      --admin-dialog-context-background
    );
    --admin-dialog-delete-item-border: 1px solid var(--admin-design-border);
    --admin-dialog-delete-item-radius: 8px;
    --admin-dialog-delete-item-padding: 12px;
    --admin-dialog-delete-item-margin: 0;
    --md-outlined-field-top-space: var(--admin-dialog-field-space);
    --md-outlined-field-bottom-space: var(--admin-dialog-field-space);
    --md-outlined-text-field-container-height: var(--admin-dialog-field-height);
    --md-outlined-select-text-field-container-height: var(
      --admin-dialog-field-height
    );
    --md-checkbox-container-shape: 3px;
    --md-checkbox-selected-container-color: var(--link-color);
    --md-checkbox-selected-hover-container-color: var(--link-color);
    --md-checkbox-selected-focus-container-color: var(--link-color);
    --md-checkbox-selected-pressed-container-color: var(--link-color);
    --md-checkbox-selected-icon-color: var(--primary-button-text-color);
    --md-filled-button-container-height: 36px;
    --md-filled-button-container-shape: 7px;
    --md-filled-button-disabled-container-color: var(
      --admin-dialog-disabled-background
    );
    --md-filled-button-disabled-container-opacity: 1;
    --md-filled-button-disabled-label-text-color: var(
      --admin-dialog-disabled-text
    );
    --md-filled-button-disabled-label-text-opacity: 1;
    --md-text-button-container-height: 36px;
    --md-text-button-label-text-color: var(--link-color);
    --md-text-button-hover-label-text-color: var(--link-color);
    --md-text-button-focus-label-text-color: var(--link-color);
    --md-text-button-pressed-label-text-color: var(--link-color);
    --md-text-button-hover-state-layer-color: var(--link-color);
    --md-text-button-pressed-state-layer-color: var(--link-color);
    --admin-dialog-form-display: block;
    --admin-dialog-field-width: 100%;
    --admin-dialog-value-width: 100%;
    --admin-dialog-label-width: auto;
    --admin-dialog-label-color: var(--primary-text-color);
    --admin-dialog-section-direction: column;
    --admin-dialog-section-align: stretch;
    --admin-dialog-section-gap: 6px;
    --admin-dialog-message-min-width: 0;
    --admin-dialog-header-padding: 0;
    --admin-dialog-body-padding: 0 20px;
    --admin-dialog-footer-padding: 14px 20px;
    --admin-dialog-footer-border: 1px solid var(--admin-design-border);
    --admin-dialog-footer-gap: 8px;
    --admin-dialog-footer-wrap: wrap;
    --admin-dialog-action-margin: 0;
    --md-sys-color-primary: var(--link-color);
    --md-sys-color-on-surface: var(--primary-text-color);
    --md-sys-color-on-surface-variant: var(--deemphasized-text-color);
    --md-outlined-text-field-container-shape: 8px;
    --md-outlined-select-text-field-container-shape: 8px;
    --md-outlined-text-field-outline-color: var(--admin-design-field-border);
    --md-outlined-text-field-focus-outline-color: var(--link-color);
    --md-outlined-text-field-focus-label-text-color: var(--link-color);
    --md-outlined-select-text-field-outline-color: var(
      --admin-design-field-border
    );
    --md-outlined-select-text-field-focus-outline-color: var(--link-color);
    --md-outlined-select-text-field-focus-label-text-color: var(--link-color);
    --md-filled-button-container-color: var(--primary-button-background-color);
    --md-filled-button-label-text-color: var(--primary-button-text-color);
    --md-outlined-button-label-text-color: var(--link-color);
    --md-outlined-button-hover-label-text-color: var(--link-color);
    --md-outlined-button-focus-label-text-color: var(--link-color);
    --md-outlined-button-pressed-label-text-color: var(--link-color);
    --md-outlined-button-hover-state-layer-color: var(--link-color);
    --md-outlined-button-pressed-state-layer-color: var(--link-color);
  }

  dialog:has(
      .adminCreateDialogHeader,
      .labelDialogHeader,
      .requirementDialogHeader,
      .adminDeleteDialogHeader,
      > gr-confirm-delete-item-dialog[admin-layout]
    )::backdrop {
    background: rgb(28 45 70 / 48%);
  }

  dialog:has(
      .adminCreateDialogHeader,
      .labelDialogHeader,
      .requirementDialogHeader,
      .adminDeleteDialogHeader,
      > gr-confirm-delete-item-dialog[admin-layout]
    )
    > gr-dialog {
    box-sizing: border-box;
    max-width: 100%;
    min-width: 0;
    width: 100%;
  }

  .header:is(
      .adminCreateDialogHeader,
      .labelDialogHeader,
      .requirementDialogHeader,
      .adminDeleteDialogHeader
    ) {
    background: var(--admin-design-header);
    border-block-end: 1px solid var(--admin-design-border);
    border-radius: 0;
    box-sizing: border-box;
    padding: var(--admin-dialog-header-inset);
  }

  dialog:has(
      .adminCreateDialogHeader,
      .labelDialogHeader,
      .requirementDialogHeader,
      .adminDeleteDialogHeader
    )
    .main {
    box-sizing: border-box;
    min-width: 0;
    padding-block: 20px;
    overflow-wrap: anywhere;
  }

  .adminDeleteDialogHeader {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    color: var(--error-text-color);
  }

  .adminDeleteDialogHeader h2 {
    color: var(--primary-text-color);
    font-size: 20px;
    line-height: 28px;
    margin: 0;
  }

  .adminDeleteDialogHeader p {
    color: var(--deemphasized-text-color);
    font-size: 13px;
    font-weight: normal;
    margin: 0;
  }

  .adminDeleteContext {
    background: var(--admin-dialog-context-background);
    border: 1px solid var(--admin-design-border);
    border-inline-start: 4px solid var(--error-text-color);
    border-radius: 8px;
    margin: 0 0 12px;
    padding: 12px;
    overflow-wrap: anywhere;
  }

  dialog:has(.adminDeleteDialogHeader) .deleteAction {
    --primary-button-background-color: var(--error-text-color);
    --primary-button-text-color: var(--background-color-primary);
    --md-filled-button-container-color: var(--error-text-color);
    --md-filled-button-label-text-color: var(--background-color-primary);
  }

  dialog:has(
      .adminCreateDialogHeader,
      .labelDialogHeader,
      .requirementDialogHeader,
      .adminDeleteDialogHeader,
      > gr-confirm-delete-item-dialog[admin-layout]
    ):focus {
    outline: none;
  }

  dialog:has(.labelDialogHeader, .requirementDialogHeader) {
    --admin-dialog-width: 700px;
  }

  dialog:has(
      .adminDeleteDialogHeader,
      > gr-confirm-delete-item-dialog[admin-layout]
    ),
  dialog:has(gr-create-group-dialog, gr-create-pointer-dialog),
  dialog#defaultBranchDialog:has(.adminCreateDialogHeader) {
    --admin-dialog-width: 480px;
  }

  .adminDeleteContext strong {
    display: block;
    font-size: 18px;
    line-height: 24px;
    overflow-wrap: anywhere;
  }

  .adminDeleteWarning {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    color: var(--error-text-color);
    background: color-mix(
      in srgb,
      var(--background-color-primary) 94%,
      var(--error-text-color)
    );
    border: 1px solid
      color-mix(
        in srgb,
        var(--background-color-primary) 80%,
        var(--error-text-color)
      );
    border-radius: 8px;
    padding: 12px;
  }

  .adminDeleteWarning gr-icon {
    flex: none;
  }

  dialog:has(
      .labelDialogHeader,
      .requirementDialogHeader,
      .adminDeleteDialogHeader
    )
    .footer
    gr-button,
  dialog#defaultBranchDialog:has(.adminCreateDialogHeader)
    .revisionEditorActions
    gr-button {
    --md-filled-button-container-shape: 7px;
    --md-filled-button-container-height: 36px;
    --md-filled-button-disabled-container-color: var(
      --admin-dialog-disabled-background
    );
    --md-filled-button-disabled-container-opacity: 1;
    --md-filled-button-disabled-label-text-color: var(
      --admin-dialog-disabled-text
    );
    --md-filled-button-disabled-label-text-opacity: 1;
    --gr-button-padding: 8px 12px;
  }

  dialog:has(
      .labelDialogHeader,
      .requirementDialogHeader,
      .adminDeleteDialogHeader
    )
    .footer
    gr-button[link],
  dialog#defaultBranchDialog:has(.adminCreateDialogHeader)
    .revisionEditorActions
    gr-button[link] {
    --gr-button-text-color: var(--link-color);
  }

  @media (max-width: 480px) {
    dialog:has(
        .adminCreateDialogHeader,
        .labelDialogHeader,
        .requirementDialogHeader,
        .adminDeleteDialogHeader,
        > gr-confirm-delete-item-dialog[admin-layout]
      ) {
      max-width: calc(100vw - 24px);
      --admin-dialog-field-height: 40px;
      --admin-dialog-field-space: 10px;
      --admin-dialog-header-inset: 16px 48px 18px 16px;
      --admin-dialog-body-padding: 0 14px;
      --admin-dialog-footer-padding: 12px 14px;
    }

    .header:is(
        .adminCreateDialogHeader,
        .labelDialogHeader,
        .requirementDialogHeader,
        .adminDeleteDialogHeader
      ) {
      padding: var(--admin-dialog-header-inset);
    }
  }
`;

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
