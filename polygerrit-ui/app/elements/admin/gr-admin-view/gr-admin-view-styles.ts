/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {css} from 'lit';
import {
  adminPaletteStyles,
  adminStatusStyles,
} from '../../../styles/gr-admin-shared-styles';

export const adminViewStyles = [
  adminPaletteStyles,
  adminStatusStyles,
  css`
    :host([modern-layout]) {
      --admin-sidebar-width: clamp(200px, 13.5vw, 248px);
      --admin-access-index-width: clamp(180px, 18vw, 248px);
      --admin-nav-accent: var(--link-color);
      --admin-header-surface: var(--background-color-primary);

      --admin-content-surface: var(--admin-design-page);

      --admin-nav-selected: var(--admin-design-selected);

      --admin-nav-divider: color-mix(
        in srgb,
        var(--border-color) 85%,
        var(--admin-header-surface)
      );

      background-color: var(--admin-content-surface);
      box-sizing: border-box;
      display: block;
      min-width: 0;
    }

    :host([modern-layout]) .adminLayout,
    :host([modern-layout]) .adminContent {
      min-width: 0;
    }

    :host([modern-layout]) .adminContent {
      box-sizing: border-box;
    }

    :host([modern-layout]) .main {
      margin: 0;
      min-width: 0;
    }

    /* Breadcrumb */

    :host([modern-layout]) .mainHeader {
      align-items: center;
      box-sizing: border-box;
      display: flex;
      min-width: 0;
    }

    :host([modern-layout]) .breadcrumbSeparator {
      color: var(--deemphasized-text-color);
      flex-shrink: 0;
    }

    :host([modern-layout]) .breadcrumbName {
      color: var(--primary-text-color);
      font-weight: var(--font-weight-normal, 400);
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    :host([modern-layout]) .breadcrumbLink {
      color: var(--admin-nav-accent);
      flex: none;
      font-size: 12px;
      line-height: 20px;
      text-decoration: none;
    }

    :host([modern-layout]) .bottomNavigation,
    :host([modern-layout]) .moreSheet {
      display: none;
    }

    :host([modern-layout]) .navIcon {
      --gr-icon-size: 20px;
      color: inherit;
      flex: none;
    }

    /* Keyboard focus */

    :host([modern-layout]) .navStyles a:focus-visible,
    :host([modern-layout]) .mobileTabs a:focus-visible,
    :host([modern-layout]) gr-button:focus-visible {
      outline: 2px solid var(--admin-nav-accent);
      outline-offset: -2px;
    }

    /* Repository heading */

    :host([modern-layout]) .mobileRepoHeading,
    :host([modern-layout]) .repoListHeading,
    :host([modern-layout]) .mobileTabBar,
    :host([modern-layout]) .repoDescription {
      display: none;
    }

    :host([modern-layout]) .mobileRepoHeading {
      align-items: center;
      box-sizing: border-box;
      flex-wrap: wrap;
      justify-content: space-between;
      min-width: 0;
    }

    /*
         * Align the folder icon with the repository name rather
         * than the combined height of the name and description.
         */
    :host([modern-layout]) .repoTitle {
      align-items: center;
      display: grid;
      flex: 1 1 auto;
      grid-template-columns: auto minmax(0, 1fr);
      min-width: 0;
      row-gap: 4px;
    }

    :host([modern-layout]) .repoTitle > gr-icon {
      color: var(--primary-text-color);
      grid-column: 1;
      grid-row: 1;
    }

    :host([modern-layout]) .repoTitle h1,
    :host([modern-layout]) .repoDescription {
      grid-column: 2;
      margin: 0;
      min-width: 0;
      overflow-wrap: anywhere;
    }

    :host([modern-layout]) .repoTitle h1 {
      color: var(--primary-text-color);
      font-weight: var(--font-weight-bold, 700);
      grid-row: 1;
      white-space: normal;
    }

    :host([modern-layout]) .repoGeneralHeading h1 {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 4px 8px;
    }

    :host([modern-layout]) .repoHeadingName {
      min-width: 0;
      overflow-wrap: anywhere;
    }

    :host([modern-layout]) .repoDescription {
      color: var(--deemphasized-text-color);
      font-size: var(--admin-page-subtitle-font-size);
      font-weight: var(--font-weight-normal, 400);
      grid-row: 2;
      line-height: var(--admin-page-subtitle-line-height);
    }

    :host([modern-layout]) .repoDetailHeading .repoTitle,
    :host([modern-layout]) .mobileGroupHeading .repoTitle {
      flex: 1 1 100%;
      min-width: 0;
    }

    /* Repository actions */

    :host([modern-layout]) .repoActions {
      align-items: center;
      display: flex;
      flex: 0 0 auto;
    }

    :host([modern-layout]) .repoGeneralHeading .repoActions {
      flex-wrap: wrap;
      grid-column: 3;
      grid-row: 1 / 3;
      justify-self: end;
      max-width: 100%;
      min-width: 0;
    }

    :host([modern-layout]) .repoAction {
      --button-background-color: var(--admin-header-surface);
      --gr-button-text-color: var(--admin-nav-accent);

      border: 1px solid var(--border-color);
      border-radius: 6px;
      box-sizing: border-box;
      font-weight: var(--font-weight-medium);
      line-height: 20px;
      white-space: nowrap;
    }

    :host([modern-layout]) .repoAction[primary] {
      border-color: var(--primary-button-background-color);
    }

    :host([modern-layout]) .repoAction gr-icon {
      --gr-icon-size: 16px;

      color: inherit;
      flex-shrink: 0;
    }

    :host([modern-layout]) .viewChangesContent {
      align-items: center;
      display: inline-flex;
      gap: 6px;
    }

    :host([modern-layout]) .browseLabel {
      margin-inline-end: var(--spacing-s);
    }

    /* External navigation links */

    :host([modern-layout]) .navStyles .externalLink {
      --gr-icon-size: 14px;

      color: inherit;
      flex-shrink: 0;
    }

    :host([modern-layout]) #adminTabHome,
    :host([modern-layout]) #adminTabBar {
      display: contents;
    }

    /* Main content */

    :host([modern-layout]) .main.detailMain {
      box-sizing: border-box;
      min-width: 0;
    }

    :host([modern-layout]) gr-repo {
      display: block;
      min-width: 0;
    }

    /* Desktop */

    @media screen and (width > 53em) {
      :host([modern-layout]) {
        --admin-repo-max-width: 1120px;
        --admin-desktop-inset: 24px;
        --admin-nav-background: var(--admin-header-surface);

        --admin-nav-selected: var(--admin-design-selected);

        --admin-nav-hover: color-mix(
          in srgb,
          var(--admin-nav-background) 94%,
          var(--primary-text-color)
        );

        --admin-nav-divider: var(--admin-design-border);

        --admin-sidebar-divider: color-mix(
          in srgb,
          var(--admin-nav-background) 60%,
          var(--border-color)
        );

        --admin-command-surface: color-mix(
          in srgb,
          var(--admin-header-surface) 96%,
          var(--primary-text-color)
        );
      }

      :host([modern-layout]) .adminLayout {
        display: grid;
        grid-template-columns: var(--admin-sidebar-width) minmax(0, 1fr);
      }

      :host([modern-layout]) .adminContent {
        grid-column: 2;
        position: relative;
      }

      /* Sidebar */

      :host([modern-layout]) .adminSidebar {
        background-color: var(--admin-nav-background);
        border-inline-end: 1px solid var(--admin-sidebar-divider);
        box-sizing: border-box;
        /* Use the existing application main as the containing block. */
        position: absolute;
        inset-block: 0;
        inset-inline-start: 0;
        inline-size: var(--admin-sidebar-width);
        min-width: 0;
      }

      :host([modern-layout]) .navStyles {
        box-sizing: border-box;
        position: sticky;
        inset-block-start: var(--main-header-height, 48px);
        max-block-size: min(
          100%,
          calc(100vh - var(--main-header-height, 48px))
        );
        max-block-size: min(
          100%,
          calc(100dvh - var(--main-header-height, 48px))
        );
        overflow-y: auto;
        overscroll-behavior-y: contain;
      }

      /* Keep navigation pinned while the sidebar column leaves the
           * viewport. Older browsers retain the sticky, scrollable sidebar. */
      @supports (animation-timeline: --admin-sidebar-end) and
        (view-timeline-name: --admin-sidebar-end) and (view-timeline-inset: 0px)
        and (animation-range: exit) {
        :host([modern-layout]) .adminSidebar {
          view-timeline-name: --admin-sidebar-end;
          view-timeline-axis: block;
          view-timeline-inset: var(--main-header-height, 48px) 0px;
        }

        :host([modern-layout]) .navStyles {
          animation: admin-sidebar-height 1ms linear both;
          animation-timeline: --admin-sidebar-end;
          animation-range: exit;
        }

        @keyframes admin-sidebar-height {
          from {
            max-block-size: min(
              100%,
              calc(100dvh - var(--main-header-height, 48px))
            );
          }
          to {
            max-block-size: 0;
          }
        }
      }

      :host([modern-layout]) .navStyles ul {
        list-style: none;
        margin: 0;
        padding: 12px 10px;
      }

      :host([modern-layout]) .navStyles li {
        background-color: transparent;
        border: none;
        border-radius: 8px;
        box-sizing: border-box;
        display: block;
        margin: 4px 0;
        overflow: hidden;
        padding: 0;
        white-space: normal;
      }

      :host([modern-layout]) .navStyles li a,
      :host([modern-layout]) .navStyles li.subsectionTitle > span {
        align-items: center;
        background-color: transparent;
        border-radius: 8px;
        box-sizing: border-box;
        color: var(--primary-text-color);
        display: flex;
        gap: 12px;
        line-height: 20px;
        margin: 0;
        min-height: 36px;
        overflow: hidden;
        overflow-wrap: anywhere;
        padding: 8px 16px;
        text-decoration: none;
        text-overflow: ellipsis;
        white-space: normal;
        width: 100%;
      }

      /* Main navigation destinations */

      :host([modern-layout]) .navStyles li.sectionTitle > a {
        font-weight: var(--font-weight-normal, 400);
        min-height: 44px;
        padding-inline: 12px;
      }

      :host([modern-layout]) .navLabel {
        flex: 1 1 auto;
        min-width: 0;
      }

      /* Repository and group names */

      :host([modern-layout]) .navStyles li.subsectionTitle {
        margin-inline-start: 8px;
      }

      :host([modern-layout]) .navStyles li.subsectionTitle a,
      :host([modern-layout]) .navStyles li.subsectionTitle > span {
        font-weight: var(--font-weight-medium, 500);
        padding-inline-start: 24px;
      }

      :host([modern-layout]) .navStyles li.subsectionTitle > span {
        font-size: 14px;
      }

      /* Nested navigation destinations */

      :host([modern-layout]) .navStyles li.subsectionItem {
        margin-inline-start: 24px;
      }

      :host([modern-layout]) .navStyles li.subsectionItem > a {
        min-height: 38px;
        padding-inline: 20px 12px;
      }

      /* Navigation interaction states */

      :host([modern-layout]) .navStyles li a:hover {
        background-color: var(--admin-nav-hover);
        color: var(--primary-text-color);
        text-decoration: none;
      }

      :host([modern-layout]) .navStyles li.parentSelected > a {
        color: var(--admin-nav-accent);
      }

      :host([modern-layout]) .navStyles li.selected > a {
        background-color: var(--admin-nav-selected);
        color: var(--admin-nav-accent);
        font-weight: var(--font-weight-medium);
        position: relative;
      }

      :host([modern-layout]) .navStyles li.selected > a::before {
        background-color: var(--admin-nav-accent);
        border-radius: 4px 0 0 4px;
        content: '';
        inset-block: 0;
        inset-inline-start: 0;
        position: absolute;
        width: 3px;
      }

      :host([modern-layout]) .navStyles li.selected > a:hover {
        background-color: color-mix(
          in srgb,
          var(--admin-nav-selected) 94%,
          var(--admin-nav-accent)
        );
      }

      /* Reserve room for the reference index owned by gr-repo-access. */
      :host([modern-layout])
        .adminContent:has(> .main > gr-repo-access[reference-index-open]) {
        padding-inline-start: var(--admin-access-index-width);
      }

      /* Sidebar dividers and external links */

      :host([modern-layout]) .navStyles li.sectionDivider {
        border-top: 1px solid var(--admin-sidebar-divider);
        border-radius: 0;
        margin: 12px var(--spacing-s);
      }

      :host([modern-layout]) .navStyles li.sectionDivider:last-child {
        display: none;
      }

      :host([modern-layout]) .navStyles .externalLink {
        margin-inline-start: var(--spacing-xs);
        vertical-align: middle;
      }

      :host([modern-layout]) .navStyles li.sectionTitle .externalLink {
        margin-inline-start: auto;
      }

      /* Main content */

      :host([modern-layout]) .mainHeader,
      :host([modern-layout]) .repoDetailHeading,
      :host([modern-layout]) .mobileGroupHeading {
        display: none;
      }

      :host([modern-layout]) .repoGeneralHeading,
      :host([modern-layout]) .main.detailMain.breadcrumbs {
        margin-inline: auto;
        max-width: var(--admin-repo-max-width);
        width: calc(100% - 2 * var(--admin-desktop-inset));
      }

      :host([modern-layout]) .main.detailMain.breadcrumbs {
        background-color: transparent;
        padding: 0;
      }

      :host([modern-layout]) .main.detailMain.breadcrumbs:not(:has(> gr-repo)) {
        padding-block-start: var(--admin-desktop-inset);
      }

      :host([modern-layout]) gr-repo {
        --view-background-color: var(--admin-header-surface);
        --shell-command-background-color: var(--admin-command-surface);
      }

      /* Repository heading and actions */

      :host([modern-layout]) .repoGeneralHeading {
        column-gap: var(--spacing-m);
        display: grid;
        grid-template-columns: auto minmax(0, 1fr) auto;
        padding: 28px 0 24px;
        row-gap: 4px;
      }

      :host([modern-layout]) .repoGeneralHeading .repoTitle {
        display: contents;
      }

      :host([modern-layout]) .repoTitle,
      :host([modern-layout]) .repoActions {
        column-gap: var(--spacing-m);
      }

      :host([modern-layout]) .repoTitle > gr-icon {
        --gr-icon-size: 26px;
      }

      :host([modern-layout]) .repoTitle h1 {
        font-size: var(--admin-page-title-font-size);
        line-height: var(--admin-page-title-line-height);
      }

      :host([modern-layout]) .repoDescription {
        display: block;
      }

      :host([modern-layout]) .repoAction {
        --gr-button-padding: 7px 15px;

        font-size: 14px;
      }
    }

    /* Mobile */

    @media only screen and (max-width: 53em) {
      :host([modern-layout]) .adminSidebar {
        display: none;
      }

      :host([modern-layout]) {
        --admin-bottom-nav-height: 64px;
        padding-block-end: calc(
          var(--admin-bottom-nav-height) + env(safe-area-inset-bottom, 0px)
        );
      }

      :host([modern-layout]) .bottomNavigation {
        position: fixed;
        inset-inline: 0;
        inset-block-end: 0;
        z-index: 10;
        display: flex;
        align-items: stretch;
        min-height: var(--admin-bottom-nav-height);
        background: var(--admin-header-surface);
        border-block-start: 1px solid var(--border-color);
        padding-block-end: env(safe-area-inset-bottom, 0px);
        box-sizing: border-box;
      }

      :host([modern-layout]) .bottomNavigation a {
        flex: 1 1 0;
        min-width: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 4px;
        padding: 6px 2px;
        border: 0;
        background: transparent;
        color: var(--deemphasized-text-color);
        font: inherit;
        font-size: 11px;
        line-height: 16px;
        text-align: center;
        text-decoration: none;
        overflow-wrap: anywhere;
        cursor: pointer;
      }

      :host([modern-layout]) .bottomNavigation .moreTrigger {
        flex: 1 1 0;
        min-width: 0;
        display: flex;
        --md-text-button-container-height: 100%;
        --md-text-button-container-shape: 0px;
        --md-text-button-label-text-font: var(--font-family);
        --md-text-button-label-text-size: 11px;
        --md-text-button-label-text-weight: 400;
        --md-text-button-label-text-color: var(--deemphasized-text-color);
        --md-text-button-hover-label-text-color: var(--deemphasized-text-color);
        --md-text-button-focus-label-text-color: var(--deemphasized-text-color);
        --md-text-button-pressed-label-text-color: var(
          --deemphasized-text-color
        );
        --md-text-button-hover-state-layer-color: var(--link-color);
        --md-text-button-pressed-state-layer-color: var(--link-color);
        --md-text-button-leading-space: 0px;
        --md-text-button-trailing-space: 0px;
      }

      .moreTriggerContent {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 4px;
        padding: 6px 2px;
        line-height: 16px;
        text-align: center;
        overflow-wrap: anywhere;
      }

      .moreTrigger.navActive {
        --md-text-button-label-text-color: var(--admin-nav-accent);
        --md-text-button-hover-label-text-color: var(--admin-nav-accent);
        --md-text-button-focus-label-text-color: var(--admin-nav-accent);
        --md-text-button-pressed-label-text-color: var(--admin-nav-accent);
        --md-text-button-label-text-weight: var(--font-weight-medium);
      }

      :host([modern-layout]) .bottomIcon {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 48px;
        height: 30px;
        border-radius: 16px;
      }

      :host([modern-layout]) .bottomIcon gr-icon {
        --gr-icon-size: 22px;
        color: inherit;
      }

      :host([modern-layout]) .bottomNavigation .navActive {
        color: var(--admin-nav-accent);
        font-weight: var(--font-weight-medium);
      }

      :host([modern-layout]) .navActive .bottomIcon {
        background: var(--admin-nav-selected);
      }

      :host([modern-layout]) .bottomNavigation :focus-visible,
      :host([modern-layout]) .moreSheet a:focus-visible {
        outline: 2px solid var(--admin-nav-accent);
        outline-offset: -2px;
      }

      :host([modern-layout]) .moreSheet[open] {
        display: block;
        position: fixed;
        inset: auto 0
          calc(
            var(--admin-bottom-nav-height) + env(safe-area-inset-bottom, 0px)
          );
        margin: 0;
        padding: 0;
        width: 100%;
        max-width: none;
        max-height: min(
          80dvh,
          calc(
            100dvh - var(--admin-bottom-nav-height) -
              env(safe-area-inset-bottom, 0px) - 16px
          )
        );
        box-sizing: border-box;
        border: none;
        border-radius: 16px 16px 0 0;
        background: var(--admin-header-surface);
        color: var(--primary-text-color);
        overflow: auto;
      }

      :host([modern-layout]) .moreSheet::backdrop {
        background: linear-gradient(
          to bottom,
          rgb(28 45 70 / 38%) 0,
          rgb(28 45 70 / 38%)
            calc(
              100% - var(--admin-bottom-nav-height) -
                env(safe-area-inset-bottom, 0px)
            ),
          transparent
            calc(
              100% - var(--admin-bottom-nav-height) -
                env(safe-area-inset-bottom, 0px)
            )
        );
      }

      :host([modern-layout]) .sheetContent {
        padding: 8px 16px 12px;
      }

      .moreSheet .sheetContent::before {
        content: '';
        display: block;
        width: 34px;
        height: 4px;
        border-radius: 4px;
        background: var(--admin-design-field-border);
        margin: 0 auto 8px;
      }

      .moreSheet .sheetClose {
        --md-icon-button-state-layer-width: 36px;
        --md-icon-button-state-layer-height: 36px;
        --md-icon-button-icon-size: 20px;
        --md-icon-button-icon-color: var(--deemphasized-text-color);
        --md-icon-button-hover-icon-color: var(--deemphasized-text-color);
        --md-icon-button-focus-icon-color: var(--deemphasized-text-color);
        --md-icon-button-pressed-icon-color: var(--deemphasized-text-color);
        --md-icon-button-hover-state-layer-color: var(
          --deemphasized-text-color
        );
        --md-icon-button-pressed-state-layer-color: var(
          --deemphasized-text-color
        );
        --md-icon-button-state-layer-shape: 50%;
      }

      :host([modern-layout]) .sheetHeading {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        padding-block-end: 8px;
      }

      :host([modern-layout]) .sheetHeading h2 {
        font-size: 20px;
        margin: 0;
      }

      :host([modern-layout]) .moreSheet ul {
        list-style: none;
        margin: 0;
        padding: 0;
      }

      :host([modern-layout]) .moreSheet a {
        display: grid;
        grid-template-columns: auto minmax(0, 1fr) auto;
        align-items: center;
        gap: 12px;
        min-height: 48px;
        color: var(--primary-text-color);
        text-decoration: none;
        overflow-wrap: anywhere;
      }

      /* Breadcrumb */

      :host([modern-layout]) .mainHeader {
        background-color: var(--admin-header-surface);
        gap: 6px;
        margin: 0;
        min-height: 32px;
        padding: 8px 16px 0;
        width: 100%;
      }

      :host([modern-layout]) .breadcrumbName,
      :host([modern-layout]) .breadcrumbSeparator {
        font-size: 12px;
      }

      :host([modern-layout]) .breadcrumbName {
        line-height: 20px;
      }

      /* Repository heading and actions */

      :host([modern-layout]) .mobileRepoHeading {
        background-color: var(--admin-header-surface);
        display: flex;
        gap: 12px;
        padding: 8px 16px 16px;
        width: 100%;
      }

      :host([modern-layout]) .repoTitle {
        column-gap: 10px;
      }

      :host([modern-layout]) .repoTitle > gr-icon {
        --gr-icon-size: 22px;
      }

      :host([modern-layout]) .repoTitle h1 {
        font-size: var(--admin-page-title-font-size);
        line-height: var(--admin-page-title-line-height);
      }

      :host([modern-layout]) .repoDescription {
        display: block;
        font-size: var(--admin-page-subtitle-font-size);
        line-height: var(--admin-page-subtitle-line-height);
      }

      :host([modern-layout]) .repoActions {
        gap: 8px;
      }

      :host([modern-layout]) .repoAction {
        --gr-button-padding: 7px 11px;

        font-size: 12px;
      }

      /* Main content */

      :host([modern-layout]) .main.detailMain,
      :host([modern-layout]) .main.table {
        background-color: var(--admin-content-surface);
      }

      :host([modern-layout]) .main.detailMain.breadcrumbs {
        margin: 0;
        max-width: none;
        padding: 12px;
      }

      /* Top-level tabs live above the page, outside the list header.
           * Let the heading and visible actions determine its natural height. */
      :host([modern-layout]) .main.table[data-admin-list] {
        --admin-list-tabs-display: none;
        --admin-list-header-row-gap: 8px;
        --admin-list-action-row-gap: 0px;
        --admin-list-action-top-spacing: 0px;
        --admin-list-heading-flex: 0 0 auto;
        --admin-list-filter-top-spacing: var(--admin-mobile-filter-gap);
      }

      :host([modern-layout]) gr-repo {
        --view-background-color: var(--admin-content-surface);
        --shell-command-background-color: var(--admin-content-surface);
      }

      /* Keep group headings compact and consistent across the three tabs. */
      :host([modern-layout]) .mobileGroupHeading {
        align-items: start;
        min-height: 96px;
      }

      :host([modern-layout]) .main[data-group-detail-heading] {
        --admin-detail-heading-display: none;
        --admin-list-tabs-display: none;
        --admin-list-header-display: none;
        --admin-list-empty-header-display: none;
        --admin-list-filter-top-spacing: 0px;
      }

      /* Scrollable tab bar */

      :host([modern-layout]) .mobileTabBar {
        align-items: stretch;
        background-color: var(--admin-header-surface);
        border-top: 1px solid var(--admin-nav-divider);
        border-bottom: 1px solid var(--border-color);
        box-shadow: 0 2px 4px
          color-mix(in srgb, var(--primary-text-color) 8%, transparent);
        box-sizing: border-box;
        display: grid;
        grid-template-columns: 24px minmax(0, 1fr) 24px;
        min-width: 0;
        position: relative;
        width: 100%;
      }

      :host([modern-layout]) .mobileTabBar:dir(rtl) {
        direction: ltr;
      }

      :host([modern-layout]) .mobileTabBar:dir(rtl) .tabViewport {
        direction: rtl;
      }

      :host([modern-layout]) .tabViewport {
        min-width: 0;
        overflow-x: auto;
        overflow-y: hidden;
        overscroll-behavior-x: contain;
        scroll-behavior: auto;
        scrollbar-width: none;
      }

      :host([modern-layout]) .tabViewport::-webkit-scrollbar {
        display: none;
      }

      :host([modern-layout]) .tabScrollButton {
        --button-background-color: transparent;
        --gr-button-text-color: var(--admin-nav-accent);
        --gr-button-padding: 12px 2px;

        align-items: center;
        display: flex;
        justify-content: center;
        line-height: 20px;
        min-width: 0;
      }

      :host([modern-layout]) .tabScrollButton gr-icon {
        --gr-icon-size: 20px;

        color: inherit;
      }

      :host([modern-layout]) .mobileTabs {
        box-sizing: border-box;
        max-width: none;
        min-width: max-content;
        width: max-content;
      }

      /* Material Web tabs */

      :host([modern-layout]) md-tabs.mobileTabs {
        --md-primary-tab-container-color: transparent;
        --md-primary-tab-container-height: 44px;
        --md-primary-tab-container-shape: 0;

        --md-primary-tab-label-text-font: var(--font-family);
        --md-primary-tab-label-text-size: 13px;
        --md-primary-tab-label-text-line-height: 20px;
        --md-primary-tab-label-text-weight: var(--font-weight-medium);

        --md-primary-tab-label-text-color: var(--primary-text-color);
        --md-primary-tab-hover-label-text-color: var(--primary-text-color);
        --md-primary-tab-focus-label-text-color: var(--primary-text-color);
        --md-primary-tab-pressed-label-text-color: var(--primary-text-color);

        --md-primary-tab-active-label-text-color: var(--admin-nav-accent);
        --md-primary-tab-active-hover-label-text-color: var(--admin-nav-accent);
        --md-primary-tab-active-focus-label-text-color: var(--admin-nav-accent);
        --md-primary-tab-active-pressed-label-text-color: var(
          --admin-nav-accent
        );

        --md-primary-tab-active-indicator-color: var(--admin-nav-accent);
        --md-primary-tab-active-indicator-height: 3px;
        --md-primary-tab-active-indicator-shape: 3px 3px 0 0;

        --md-divider-color: transparent;

        display: flex;
        overflow: visible;
      }

      :host([modern-layout]) md-tabs.mobileTabs md-primary-tab {
        box-sizing: border-box;
        flex: 0 0 auto;
        margin: 0;
        min-width: max-content;
        white-space: nowrap;
        width: max-content;
      }

      :host([modern-layout]) .tabLabel {
        display: inline-block;
        flex-shrink: 0;
        padding-inline: 12px;
        white-space: nowrap;
      }

      /* Shared repository heading dimensions on mobile. */
      :host([modern-layout]) {
        --repo-mobile-title-height: 44px;
        --repo-mobile-header-min-height: 110px;
        --repo-mobile-title-line-height: var(--admin-page-title-line-height);
        --repo-mobile-header-gap: 10px;
        --repo-mobile-header-row-gap: 2px;
        --repo-mobile-header-padding: 8px 16px 16px;
      }

      :host([modern-layout]) .repoGeneralHeading,
      :host([modern-layout]) .repoDetailHeading {
        display: grid;
        grid-template-columns: auto minmax(0, 1fr) auto;
        grid-template-rows: minmax(var(--repo-mobile-title-height), auto) auto;
        align-content: start;
        align-items: center;
        min-height: var(--repo-mobile-header-min-height);
        column-gap: var(--repo-mobile-header-gap);
        row-gap: var(--repo-mobile-header-row-gap);
        padding: var(--repo-mobile-header-padding);
      }

      :host([modern-layout]) .repoGeneralHeading .repoTitle,
      :host([modern-layout]) .repoDetailHeading .repoTitle,
      :host([modern-layout]) .repoListHeading {
        display: contents;
      }

      :host([modern-layout]) .repoGeneralHeading .repoTitle > gr-icon,
      :host([modern-layout]) .repoDetailHeading .repoTitle > gr-icon,
      :host([modern-layout]) .repoListHeading > gr-icon {
        align-self: end;
        margin-block-end: calc(
          (var(--repo-mobile-title-line-height) - 22px) / 2 + 2px
        );
        grid-column: 1;
        grid-row: 1;
      }

      :host([modern-layout]) .repoGeneralHeading .repoTitle h1,
      :host([modern-layout]) .repoDetailHeading .repoTitle h1,
      :host([modern-layout]) .repoListHeading h1 {
        align-self: end;
        margin-block-end: 2px;
        grid-column: 2;
        grid-row: 1;
        min-width: 0;
        overflow-wrap: anywhere;
        white-space: normal;
      }

      :host([modern-layout]) .repoGeneralHeading .repoDescription,
      :host([modern-layout]) .repoDetailHeading .repoDescription,
      :host([modern-layout]) .repoListHeading .repoDescription {
        align-self: start;
        display: block;
        grid-column: 2 / -1;
        grid-row: 2;
        min-width: 0;
        margin: 0;
      }

      :host([modern-layout]) .repoGeneralHeading {
        grid-template-columns: auto minmax(0, 1fr);
        grid-template-rows: minmax(var(--repo-mobile-title-height), auto) auto auto;
      }

      :host([modern-layout]) .repoGeneralHeading .repoActions {
        grid-column: 1 / -1;
        grid-row: 3;
        justify-self: start;
        margin-block-start: var(--spacing-s);
      }

      :host([modern-layout]) .main[data-repo-detail-heading] {
        --admin-detail-heading-display: none;
        --admin-list-header-margin: 0;
        --admin-list-header-padding: 0;
        --admin-list-content-top-spacing: var(--admin-mobile-filter-gap);
        /* The shared detail header already reserves the gap above controls. */
        --admin-list-filter-top-spacing: 0px;
        --admin-list-filter-bottom-spacing: var(--admin-mobile-filter-gap);
        --admin-list-action-margin: 0 0 12px;
        --admin-list-header-background: transparent;
      }

      /*
           * List pages render the shared title and their own creation
           * controls together. Share the header, tabs, controls and content rows
           * with the parent grid so the tabs never need to move in the DOM.
           */
      :host([modern-layout])
        .main.detailMain.breadcrumbs:has(> gr-repo-access) {
        padding: 0;
      }

      :host([modern-layout]) .main[data-repo-list-heading] {
        --admin-list-shared-heading-display: contents;
        --admin-list-header-display: grid;
        --admin-list-header-align: center;
        --admin-list-header-align-content: start;
        --admin-list-header-min-height: var(--repo-mobile-header-min-height);
        --admin-list-empty-header-display: grid;
        --admin-list-tabs-display: none;
        --admin-list-content-top-spacing: 0px;
        --admin-list-header-background: var(--admin-header-surface);
        --admin-list-header-margin: initial;
        --admin-list-header-padding: var(--repo-mobile-header-padding);
        --admin-list-header-column-gap: var(--repo-mobile-header-gap);
        --admin-list-header-row-gap: var(--repo-mobile-header-row-gap);
        --admin-list-action-margin: 0;
        --admin-list-action-justify: flex-end;
        --admin-list-action-gap: 8px;
        --admin-list-action-wrap: nowrap;
        --admin-list-filter-top-spacing: var(--admin-mobile-filter-gap);
      }

      @supports (grid-template-rows: subgrid) {
        :host([modern-layout])
          .adminContent:has(> .main[data-repo-list-heading]) {
          display: grid;
          grid-template-columns: minmax(0, 1fr);
          /* Breadcrumb, heading, tabs, controls and page content. */
          grid-template-rows:
            auto minmax(var(--repo-mobile-header-min-height), auto)
            auto auto auto;
        }

        :host([modern-layout])
          .adminContent:has(> .main[data-repo-list-heading])
          > .mainHeader {
          grid-column: 1;
          grid-row: 1;
        }

        :host([modern-layout])
          .adminContent:has(> .main[data-repo-list-heading])
          .mobileTabBar {
          grid-column: 1;
          grid-row: 3;
          z-index: 1;
        }

        :host([modern-layout]) .main[data-repo-list-heading] {
          --admin-page-display: grid;
          --admin-page-rows: subgrid;
          --admin-page-row: 1 / -1;
          --admin-page-align: stretch;

          display: grid;
          grid-template-columns: minmax(0, 1fr);
          grid-template-rows: subgrid;
          grid-column: 1;
          grid-row: 2 / 6;
          padding: 0;
        }

        :host([modern-layout]) .main[data-repo-list-heading] > * {
          display: grid;
          grid-template-columns: minmax(0, 1fr);
          grid-template-rows: subgrid;
          grid-column: 1;
          grid-row: 1 / -1;
          align-items: start;
        }
      }
    }

    /* Narrow mobile screens */

    @media only screen and (max-width: 30em) {
      /* Only reserve additional height where long titles need to wrap. */
      :host([modern-layout]) {
        --repo-mobile-header-min-height: 132px;
        --repo-mobile-title-line-height: var(--admin-page-title-line-height);
      }

      :host([modern-layout]) .repoAction {
        --gr-button-padding: 7px 9px;
      }

      :host([modern-layout]) .main[data-repo-list-heading] {
        --admin-list-action-direction: column;
        --admin-list-action-align: flex-end;
        --admin-list-action-gap: 4px;
      }

      :host([modern-layout]) .repoGeneralHeading h1,
      :host([modern-layout]) .repoDetailHeading h1,
      :host([modern-layout]) .repoListHeading h1 {
        font-size: var(--admin-page-title-font-size);
        line-height: var(--admin-page-title-line-height);
      }
    }

    @media screen and (max-width: 22.5em) {
      :host([modern-layout]) {
        --repo-mobile-header-min-height: 152px;
      }
    }
  `,
];

export const adminViewLegacyStyles = css`
  :host(:not([modern-layout])) {
    display: block;
  }
  :host(:not([modern-layout])) .main {
    margin: var(--spacing-xxl) auto;
    max-width: 50em;
  }
  :host(:not([modern-layout])) .mainHeader {
    margin-left: 14em;
    padding: var(--spacing-l) 0 var(--spacing-l) var(--spacing-xxl);
  }
  :host(:not([modern-layout])) .main.table,
  :host(:not([modern-layout])) .mainHeader {
    margin-top: 0;
    margin-right: 0;
    margin-left: 14em;
    max-width: none;
  }
  :host(:not([modern-layout])) h2.edited:after {
    color: var(--deemphasized-text-color);
    content: ' *';
  }
  :host(:not([modern-layout])) .loading {
    color: var(--deemphasized-text-color);
    padding: var(--spacing-l);
  }
  @media only screen and (max-width: 70em) {
    :host(:not([modern-layout])) .main {
      margin: var(--spacing-xxl) 0 var(--spacing-xxl) 15em;
    }
    :host(:not([modern-layout])) .main.table {
      margin-left: 14em;
    }
  }
  @media only screen and (max-width: 53em) {
    :host(:not([modern-layout])) .loading {
      padding: 0 var(--spacing-l);
    }
    :host(:not([modern-layout])) .main {
      margin: var(--spacing-xxl) var(--spacing-l);
    }
    :host(:not([modern-layout])) .main.table {
      margin: 0;
    }
    :host(:not([modern-layout])) .mainHeader {
      margin-left: 0;
      padding: var(--spacing-m) 0 var(--spacing-m) var(--spacing-l);
    }
  }

  :host(:not([modern-layout])) .breadcrumbText {
    /* Same as dropdown trigger so chevron spacing is consistent. */
    padding: 5px 4px;
  }
  :host(:not([modern-layout])) gr-icon {
    margin: 0 var(--spacing-xs);
  }
  :host(:not([modern-layout])) .breadcrumb {
    align-items: center;
    display: flex;
  }
  :host(:not([modern-layout])) .mainHeader {
    align-items: baseline;
    border-bottom: 1px solid var(--border-color);
    display: flex;
  }
  :host(:not([modern-layout])) .selectText {
    display: none;
  }
  :host(:not([modern-layout])) .selectText.show {
    display: inline-block;
  }
  :host(:not([modern-layout])) .main.breadcrumbs:not(.table) {
    margin-top: var(--spacing-l);
  }
`;
