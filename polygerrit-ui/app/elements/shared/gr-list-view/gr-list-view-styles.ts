/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css} from 'lit';
import {adminPaletteStyles} from '../../../styles/gr-admin-palette-styles';

export const listViewStyles = [
  adminPaletteStyles,
  css`
    :host(:not([modern-layout])) #topContainer {
      align-items: center;
      display: flex;
      height: 3rem;
      justify-content: space-between;
      margin: 0 var(--spacing-l);
    }
    :host(:not([modern-layout])) .filterContainer {
      display: flex;
      align-items: center;
      gap: 4px;
    }
    :host(:not([modern-layout])) .filterContainer label {
      margin-bottom: 3px;
    }
    :host(:not([modern-layout])) a {
      color: var(--primary-text-color);
      text-decoration: none;
    }
    :host(:not([modern-layout])) a:hover {
      text-decoration: underline;
    }
    :host(:not([modern-layout])) nav {
      align-items: center;
      display: flex;
      height: 3rem;
      justify-content: flex-end;
      margin-right: 20px;
      color: var(--deemphasized-text-color);
    }
    :host(:not([modern-layout])) gr-icon {
      font-size: 1.85rem;
      margin-left: 16px;
    }
    :host(:not([modern-layout])) md-outlined-text-field {
      max-width: 25em;
    }
    :host(:not([modern-layout])) #createNew[hidden] {
      display: none;
    }

    :host([modern-layout]) {
      --list-surface: var(--background-color-primary);
      --list-header-surface: var(--admin-design-header);
      --list-accent: var(--link-color);
      --list-button-radius: 10px;
      --list-button-height: 44px;
      --list-filter-height: 48px;
      --list-filter-text-line-height: 20px;
      /* Shared density for the rows and cards rendered by list consumers. */
      --list-row-padding: 6px 12px;
      --list-header-padding: 8px 12px;
      --list-card-padding: var(--admin-mobile-card-padding);
      --list-card-gap: var(--admin-card-gap);
      --list-card-header-padding: var(--admin-section-header-padding);
      --list-card-body-padding: var(--admin-section-body-padding);
      --list-action-gap: 6px;
      /* Preserve the existing layout hooks for current callers. */
      --list-resolved-inline-padding: var(
        --list-inline-padding,
        var(--repo-list-inline-padding, 0px)
      );
      --list-resolved-title-height: var(
        --list-header-title-height,
        var(--repo-mobile-title-height, 44px)
      );
      --list-shadow: 0 1px 3px
        color-mix(in srgb, var(--primary-text-color) 12%, transparent);
      box-sizing: border-box;
      display: block;
      max-width: 100%;
      min-width: 0;
    }
    :host([modern-layout]) gr-icon {
      --gr-icon-size: 20px;
      color: inherit;
      font-size: 20px;
      margin: 0;
    }
    :host([modern-layout]) #topContainer {
      align-items: center;
      display: flex;
      justify-content: space-between;
      gap: var(--spacing-xl);
      height: auto;
      margin: 0 0 20px;
      min-width: 0;
    }
    :host([modern-layout]) .listHeading {
      flex: 1 1 0;
      min-width: 0;
    }
    :host([modern-layout]) .sharedListHeading {
      display: none;
    }
    :host([modern-layout]) #createNewContainer {
      align-items: center;
      display: var(--list-create-container-display, flex);
      flex: 0 0 auto;
      gap: var(--list-create-action-gap, var(--spacing-m));
      min-width: 0;
    }
    :host([modern-layout]) #createNew {
      --md-filled-button-container-color: var(
        --primary-button-background-color
      );
      --md-filled-button-container-shape: var(--list-button-radius);
      --md-filled-button-container-height: var(
        --list-create-action-height,
        var(--list-button-height)
      );
      --md-filled-button-label-text-color: var(
        --primary-button-text-color,
        white
      );
      --md-filled-button-hover-label-text-color: var(
        --primary-button-text-color,
        white
      );
      --md-filled-button-focus-label-text-color: var(
        --primary-button-text-color,
        white
      );
      --md-filled-button-pressed-label-text-color: var(
        --primary-button-text-color,
        white
      );
      --md-filled-button-icon-color: var(--primary-button-text-color, white);
      --md-filled-button-hover-icon-color: var(
        --primary-button-text-color,
        white
      );
      --md-filled-button-focus-icon-color: var(
        --primary-button-text-color,
        white
      );
      --md-filled-button-pressed-icon-color: var(
        --primary-button-text-color,
        white
      );
      --md-filled-button-hover-state-layer-color: var(
        --primary-button-text-color,
        white
      );
      --md-filled-button-pressed-state-layer-color: var(
        --primary-button-text-color,
        white
      );
      --md-filled-button-label-text-font: var(--font-family);
      --md-filled-button-label-text-size: var(
        --list-create-action-font-size,
        14px
      );
      --md-filled-button-label-text-weight: var(--font-weight-medium);
      --md-filled-button-leading-space: var(--list-create-action-padding, 18px);
      --md-filled-button-trailing-space: var(
        --list-create-action-padding,
        18px
      );
      --md-filled-button-with-icon-leading-space: var(
        --list-create-action-icon-padding,
        16px
      );
      --md-filled-button-icon-size: var(--list-create-action-icon-size, 20px);
      border-radius: var(--list-button-radius);
      box-shadow: none;
      white-space: nowrap;
    }
    :host([modern-layout]) #createNew gr-icon {
      --gr-icon-size: var(--list-create-action-icon-size, 20px);
      align-items: center;
      color: var(--primary-button-text-color, white);
      display: inline-flex;
      /* Match the glyph to the Material button's icon slot. */
      font-size: var(--gr-icon-size);
      justify-content: center;
      line-height: 1;
    }
    :host([modern-layout]) #createNew[hidden],
    :host([modern-layout]) .afterHeading {
      display: none;
    }
    :host([modern-layout]) .filterContainer {
      align-items: center;
      display: flex;
      gap: 12px;
      margin-block-end: 16px;
      max-width: var(--list-filter-max-width, 960px);
      min-width: 0;
      width: 100%;
    }
    :host([modern-layout]) slot[name='filter-controls'] {
      display: contents;
    }
    :host([modern-layout]) md-outlined-text-field {
      --md-outlined-text-field-container-shape: var(--list-button-radius);
      --md-outlined-text-field-outline-color: var(--admin-design-field-border);
      --md-outlined-text-field-hover-outline-color: var(
        --deemphasized-text-color
      );
      --md-outlined-text-field-focus-outline-color: var(--list-accent);
      --md-outlined-text-field-focus-outline-width: 2px;
      --md-outlined-text-field-input-text-color: var(--primary-text-color);
      --md-outlined-text-field-hover-input-text-color: var(
        --primary-text-color
      );
      --md-outlined-text-field-focus-input-text-color: var(
        --primary-text-color
      );
      --md-outlined-text-field-input-text-font: var(--font-family);
      --md-outlined-text-field-input-text-size: 14px;
      --md-outlined-text-field-input-text-line-height: var(
        --list-filter-text-line-height
      );
      --md-outlined-text-field-leading-icon-color: var(--primary-text-color);
      --md-outlined-text-field-leading-icon-size: 22px;
      --md-outlined-field-top-space: calc(
        (var(--list-filter-height) - var(--list-filter-text-line-height)) / 2
      );
      --md-outlined-field-bottom-space: calc(
        (var(--list-filter-height) - var(--list-filter-text-line-height)) / 2
      );
      background-color: var(--list-surface);
      border-radius: var(--list-button-radius);
      box-sizing: border-box;
      flex: 1 1 0;
      height: var(--list-filter-height);
      max-width: none;
      min-width: 0;
      width: 100%;
    }
    :host([modern-layout])
      md-outlined-text-field
      > gr-icon[slot='leading-icon'] {
      --gr-icon-size: 22px;
      color: var(--primary-text-color);
    }
    :host([modern-layout]) .clearFilterButton,
    :host([modern-layout]) .filterHelpLink {
      --md-icon-button-icon-size: 20px;
      flex-shrink: 0;
    }
    :host([modern-layout]) .clearFilterButton gr-icon,
    :host([modern-layout]) .filterHelpLink gr-icon {
      --gr-icon-size: 20px;
      color: inherit;
    }
    :host([modern-layout]) .listSurface {
      background-color: var(--list-surface);
      border: 1px solid var(--admin-design-border);
      border-radius: 14px;
      box-shadow: none;
      box-sizing: border-box;
      max-width: 100%;
      min-width: 0;
      /* Round the surface without creating another scrolling container. */
      overflow: var(--list-surface-overflow, clip);
    }
    :host([modern-layout]) .listContent {
      max-width: 100%;
      min-width: 0;
      overflow: var(--list-content-overflow, visible);
    }
    /* Let wide tables overflow to the page rather than clipping columns. */
    :host([modern-layout][compact-desktop-layout]) .listSurface {
      overflow: var(--list-surface-overflow, visible);
    }
    /* Opt-in for lists which render their own separate card surfaces. */
    :host([modern-layout][separate-cards]) .listSurface {
      background: transparent;
      border: none;
      border-radius: 0;
      box-shadow: none;
      overflow: visible;
    }
    :host([modern-layout][separate-cards]) .listContent {
      overflow: visible;
    }

    :host([modern-layout]) nav.pagination {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      height: auto;
      justify-content: center;
      margin: 0;
      padding: 8px var(--spacing-m);
    }
    :host([modern-layout]) .paginationButton {
      --md-outlined-button-container-height: 36px;
      --md-outlined-button-container-shape: 6px;
      --md-outlined-button-outline-color: var(--admin-design-field-border);
      --md-outlined-button-label-text-color: var(--link-color);
      --md-outlined-button-icon-color: var(--link-color);
      --md-outlined-button-hover-label-text-color: var(--link-color);
      --md-outlined-button-hover-icon-color: var(--link-color);
      --md-outlined-button-hover-outline-color: var(--link-color);
      --md-outlined-button-focus-label-text-color: var(--link-color);
      --md-outlined-button-focus-icon-color: var(--link-color);
      --md-outlined-button-focus-outline-color: var(--link-color);
      --md-outlined-button-pressed-label-text-color: var(--link-color);
      --md-outlined-button-pressed-icon-color: var(--link-color);
      --md-outlined-button-pressed-outline-color: var(--link-color);
      --md-outlined-button-hover-state-layer-color: var(--link-color);
      --md-outlined-button-pressed-state-layer-color: var(--link-color);
      --md-outlined-button-disabled-label-text-color: var(
        --deemphasized-text-color
      );
      --md-outlined-button-disabled-icon-color: var(--deemphasized-text-color);
      --md-outlined-button-label-text-size: 13px;
      --md-outlined-button-icon-size: 18px;
      --md-outlined-button-leading-space: 12px;
      --md-outlined-button-trailing-space: 12px;
      --md-outlined-button-with-icon-leading-space: 10px;
      --md-outlined-button-with-icon-trailing-space: 12px;
      background: var(--list-surface);
      border-radius: 6px;
      flex: none;
    }
    :host([modern-layout]) .paginationButton[disabled] {
      --md-outlined-button-disabled-outline-color: transparent;
      background: var(--admin-design-disabled);
    }
    :host([modern-layout]) .paginationButton gr-icon {
      --gr-icon-size: 18px;
    }
    :host([modern-layout]) .currentPage {
      align-items: center;
      background-color: var(--primary-button-background-color);
      border-radius: 6px;
      box-sizing: border-box;
      color: var(--primary-button-text-color, white);
      display: inline-flex;
      font-size: 13px;
      font-weight: var(--font-weight-bold);
      justify-content: center;
      min-height: 36px;
      min-width: 36px;
      padding-inline: var(--spacing-s);
    }
    :host([modern-layout][local-filter]:not([local-pagination])) nav {
      display: none;
    }

    :host([modern-layout][desktop-layout]) {
      --list-button-height: 44px;
      --list-filter-height: 46px;
      --list-card-gap: 12px;
      --list-card-header-padding: 8px 16px;
      --list-card-body-padding: 12px 16px;
    }
    :host([modern-layout][desktop-layout]) #topContainer {
      margin-block-end: 16px;
    }
    :host([modern-layout][desktop-layout]) .filterContainer {
      margin-block-end: 14px;
    }
    :host([modern-layout][desktop-layout]) nav.pagination {
      padding-block: 8px;
    }

    :host([modern-layout]:not([desktop-layout])) {
      --list-button-height: var(--admin-mobile-action-height);
      --list-filter-height: var(--admin-mobile-filter-height);
      --list-filter-text-line-height: var(--admin-mobile-filter-line-height);

      /* The admin page shares rows through the repository and list hosts. */
      display: var(--admin-page-display, block);
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: var(--admin-page-rows, none);
      grid-row: var(--admin-page-row, auto);
      align-self: var(--admin-page-align, auto);

      /* Optional spacing below shared mobile tabs. */
      padding-block-start: var(--admin-list-content-top-spacing, 0px);
    }
    /* A secondary action can be present without create permission. */
    :host(
        [modern-layout]:not([desktop-layout]):not(
            :has(
                > [slot='createNewContainerTop']:not([hidden]),
                > [slot='createNewContainerBottom']:not([hidden])
              )
          )
      )
      #createNewContainer:has(#createNew[hidden]) {
      display: none;
    }
    :host([modern-layout]:not([desktop-layout])) #createNewContainer {
      max-width: 100%;
    }

    /* Shared mobile headings: retain actions and filters. */
    :host([modern-layout]:not([desktop-layout])) .listHeading {
      display: var(--admin-detail-heading-display, block);
      flex: var(--admin-list-heading-flex, 1 1 0);
    }
    :host([modern-layout]:not([desktop-layout])) #topContainer {
      grid-row: 1;
      align-items: var(--admin-list-header-align, stretch);
      align-content: var(--admin-list-header-align-content, normal);
      min-height: var(--admin-list-header-min-height, 0);
      box-sizing: border-box;
      background-color: var(
        --list-toolbar-background,
        var(--admin-list-header-background, var(--list-surface))
      );
      display: var(--admin-list-header-display, flex);
      flex-direction: column;
      grid-template-columns: auto minmax(0, 1fr) auto;
      grid-template-rows:
        minmax(var(--list-resolved-title-height), auto)
        auto;
      column-gap: var(--admin-list-header-column-gap, var(--spacing-m));
      row-gap: var(--admin-list-header-row-gap, 8px);
      margin: var(
        --list-toolbar-margin,
        var(
          --admin-list-header-margin,
          0 calc(-1 * var(--list-resolved-inline-padding))
        )
      );
      padding: var(
        --list-toolbar-padding,
        var(
          --admin-list-header-padding,
          var(--admin-list-header-top-padding, 8px)
            var(--list-resolved-inline-padding)
            var(--admin-list-header-bottom-padding, 10px)
        )
      );
    }
    /* Do not leave an empty action row for users without create permission. */

    :host([modern-layout]:not([desktop-layout])) .sharedListHeading {
      display: var(--admin-list-shared-heading-display, none);
    }
    :host([modern-layout]:not([desktop-layout])) #createNewContainer {
      grid-column: 3;
      grid-row: 1;
      justify-self: end;
      align-items: var(--admin-list-action-align, center);
      flex-direction: var(--admin-list-action-direction, row);
      flex-wrap: var(--admin-list-action-wrap, wrap);
      gap: var(--admin-list-action-gap, 8px);
      row-gap: var(
        --admin-list-action-row-gap,
        var(--admin-list-action-gap, 8px)
      );
      justify-content: var(--admin-list-action-justify, flex-start);
    }
    :host([modern-layout]:not([desktop-layout])) #createNewContainer {
      margin: var(--admin-list-action-margin, 0);
    }
    :host([modern-layout]:not([desktop-layout])) #createNew {
      --md-filled-button-label-text-size: var(
        --list-create-action-font-size,
        12px
      );
      --md-filled-button-leading-space: var(--list-create-action-padding, 12px);
      --md-filled-button-trailing-space: var(
        --list-create-action-padding,
        12px
      );
      --md-filled-button-with-icon-leading-space: var(
        --list-create-action-icon-padding,
        10px
      );
      --md-filled-button-icon-size: var(--list-create-action-icon-size, 18px);
      flex: 0 0 auto;
    }
    :host([modern-layout]:not([desktop-layout])) #createNew gr-icon {
      --gr-icon-size: var(--list-create-action-icon-size, 18px);
    }
    :host([modern-layout]:not([desktop-layout]))
      ::slotted([slot='createNewContainerTop']),
    :host([modern-layout]:not([desktop-layout]))
      ::slotted([slot='createNewContainerBottom']) {
      flex: 0 0 auto;
    }
    /* Add spacing only to actual actions, not to an empty action row. */
    :host([modern-layout]:not([desktop-layout])) #createNew,
    :host([modern-layout]:not([desktop-layout]))
      ::slotted([slot='createNewContainerTop']),
    :host([modern-layout]:not([desktop-layout]))
      ::slotted([slot='createNewContainerBottom']) {
      margin-block-start: var(--admin-list-action-top-spacing, 0px);
    }
    :host([modern-layout]:not([desktop-layout])) .afterHeading {
      display: var(
        --list-after-heading-display,
        var(
          --admin-list-tabs-display,
          var(--admin-detail-heading-display, block)
        )
      );
      margin-inline: calc(-1 * var(--list-resolved-inline-padding));
      margin-block-end: var(--admin-list-tabs-bottom-spacing, 0px);
    }
    :host([modern-layout]:not([desktop-layout])) .filterContainer {
      grid-row: 3;
      gap: var(--list-mobile-filter-gap, 8px);
      margin-block-start: var(
        --admin-list-filter-top-spacing,
        var(--admin-mobile-filter-gap)
      );
      margin-block-end: var(
        --admin-list-filter-bottom-spacing,
        var(--admin-mobile-filter-gap)
      );
      max-width: none;
    }
    :host([modern-layout]:not([desktop-layout])) md-outlined-text-field {
      --md-outlined-text-field-input-text-size: var(
        --admin-mobile-filter-font-size
      );
      --md-outlined-text-field-leading-icon-size: var(
        --admin-mobile-filter-icon-size
      );
      --md-outlined-field-content-space: 6px;
      --md-outlined-field-with-leading-content-leading-space: 10px;
    }
    :host([modern-layout]:not([desktop-layout]))
      md-outlined-text-field
      > gr-icon[slot='leading-icon'] {
      --gr-icon-size: var(--admin-mobile-filter-icon-size);
      font-size: var(--admin-mobile-filter-icon-size);
      color: var(--deemphasized-text-color);
    }
    :host([modern-layout]:not([desktop-layout])) .listSurface {
      grid-row: 4;
      background-color: transparent;
      border: none;
      border-radius: 0;
      box-shadow: none;
      overflow: visible;
    }
    :host([modern-layout]:not([desktop-layout])) .listContent {
      overflow: visible;
    }
    :host([modern-layout]:not([desktop-layout])) nav.pagination {
      gap: var(--spacing-s);
      padding: var(--spacing-m) 0;
    }
    :host([modern-layout]:not([desktop-layout])) .paginationButton {
      --md-outlined-button-container-height: 36px;
    }
    :host([modern-layout]:not([desktop-layout])) .currentPage {
      min-height: 36px;
      min-width: 36px;
    }
    :host([modern-layout][narrow-layout]) #createNew {
      --md-filled-button-label-text-size: var(
        --list-create-action-font-size,
        12px
      );
      --md-filled-button-leading-space: var(--list-create-action-padding, 8px);
      --md-filled-button-trailing-space: var(--list-create-action-padding, 8px);
      --md-filled-button-with-icon-leading-space: var(
        --list-create-action-icon-padding,
        8px
      );
    }
    :host([modern-layout][very-narrow-layout]) .filterContainer {
      align-items: stretch;
      flex-direction: column;
    }
    :host([modern-layout][very-narrow-layout]) md-outlined-text-field {
      flex: 0 0 auto;
    }
  `,
];
