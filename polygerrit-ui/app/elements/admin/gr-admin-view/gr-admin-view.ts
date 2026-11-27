/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../shared/gr-button/gr-button';
import '../../shared/gr-icon/gr-icon';
import '../../shared/gr-page-nav/gr-page-nav';
import '@material/web/menu/menu';
import '@material/web/menu/menu-item';
import '@material/web/tabs/primary-tab';
import {MdTabs} from '@material/web/tabs/tabs';
import '../gr-admin-group-list/gr-admin-group-list';
import '../gr-group/gr-group';
import '../gr-group-audit-log/gr-group-audit-log';
import '../gr-group-members/gr-group-members';
import '../gr-plugin-list/gr-plugin-list';
import '../gr-repo/gr-repo';
import '../gr-repo-access/gr-repo-access';
import type {
  AccessReferenceIndexDetail,
  AccessReferenceIndexEntry,
  GrRepoAccess,
} from '../gr-repo-access/gr-repo-access';
import '@material/web/textfield/outlined-text-field';
import '@material/web/iconbutton/icon-button';
import type {MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import '../gr-repo-commands/gr-repo-commands';
import '../gr-repo-dashboards/gr-repo-dashboards';
import '../gr-repo-detail-list/gr-repo-detail-list';
import '../gr-repo-submit-requirements/gr-repo-submit-requirements';
import '../gr-repo-labels/gr-repo-labels';
import '../gr-repo-list/gr-repo-list';
import '../gr-server-info/gr-server-info';
import {navigationToken} from '../../core/gr-navigation/gr-navigation';
import {GroupId, GroupName, RepoName} from '../../../types/common';
import {GroupNameChangedDetail} from '../gr-group/gr-group';
import {getAppContext} from '../../../services/app-context';
import {
  GerritView,
  routerModelToken,
} from '../../../services/router/router-model';
import {materialStyles} from '../../../styles/gr-material-styles';
import {menuPageStyles} from '../../../styles/gr-menu-page-styles';
import {pageNavStyles} from '../../../styles/gr-page-nav-styles';
import {sharedStyles} from '../../../styles/shared-styles';
import {
  css,
  html,
  LitElement,
  nothing,
  PropertyValues,
  TemplateResult,
} from 'lit';
import {customElement, state} from 'lit/decorators.js';
import {ifDefined} from 'lit/directives/if-defined.js';
import {live} from 'lit/directives/live.js';
import {ValueChangedEvent} from '../../../types/events';
import {
  AdminChildView,
  AdminNavLinksOption,
  adminViewModelToken,
  AdminViewState,
  getAdminLinks,
  NavLink,
  SubsectionInterface,
} from '../../../models/views/admin';
import {
  GroupDetailView,
  groupViewModelToken,
  GroupViewState,
} from '../../../models/views/group';
import {
  RepoDetailView,
  repoViewModelToken,
  RepoViewState,
} from '../../../models/views/repo';
import {createSearchUrl} from '../../../models/views/search';
import {computeMainCodeBrowserWeblink} from '../../../utils/weblink-util';
import {resolve} from '../../../models/dependency';
import {subscribe} from '../../lit/subscription-controller';
import {pluginLoaderToken} from '../../shared/gr-js-api-interface/gr-plugin-loader';

const INTERNAL_GROUP_REGEX = /^[\da-f]{40}$/;

interface PageHeading {
  title: string;
  icon: string;
  description: string;
}

const REPO_PAGE_HEADINGS: Partial<Record<RepoDetailView, PageHeading>> = {
  [RepoDetailView.ACCESS]: {
    title: 'Repository Access',
    icon: 'security',
    description: 'Manage repository permissions and access rules.',
  },
  [RepoDetailView.COMMANDS]: {
    title: 'Repository Commands',
    icon: 'terminal',
    description:
      'Create changes, manage configuration and maintain this repository.',
  },
  [RepoDetailView.BRANCHES]: {
    title: 'Branches',
    icon: 'account_tree',
    description: 'Browse and manage repository branches.',
  },
  [RepoDetailView.TAGS]: {
    title: 'Tags',
    icon: 'sell',
    description: 'Browse and manage repository tags.',
  },
  [RepoDetailView.DASHBOARDS]: {
    title: 'Dashboards',
    icon: 'dashboard',
    description: 'Browse repository dashboards.',
  },
  [RepoDetailView.SUBMIT_REQUIREMENTS]: {
    title: 'Submit Requirements',
    icon: 'rule',
    description:
      'Manage the requirements that changes must satisfy before submission.',
  },
  [RepoDetailView.LABELS]: {
    title: 'Labels',
    icon: 'label',
    description: 'Manage review labels, voting values and copy conditions.',
  },
};

export interface AdminSubsectionLink {
  text: string;
  value: string;
  view: GerritView;
  url?: string;
  detailType?: GroupDetailView | RepoDetailView;
  parent?: GroupId | RepoName;
}

@customElement('gr-admin-view')
export class GrAdminView extends LitElement {
  private static adminLayoutStyles?: CSSStyleSheet;

  @state() view?: GerritView;

  @state() adminViewState?: AdminViewState;

  @state() groupViewState?: GroupViewState;

  @state() repoViewState?: RepoViewState;

  @state() canDeleteCapability = false;

  @state() private breadcrumbParentName?: string;

  @state() private adminMenuOpen = false;

  @state() private canScrollLeft = false;

  @state() private canScrollRight = false;

  @state() private repoBrowseUrl?: string;

  // private but used in test
  @state() repoName?: RepoName;

  // private but used in test
  @state() groupId?: GroupId;

  // private but used in test
  @state() groupIsInternal?: boolean;

  // private but used in test
  @state() groupName?: GroupName;

  // private but used in test
  @state() subsectionLinks?: AdminSubsectionLink[];

  // private but used in test
  @state() filteredLinks?: NavLink[];

  @state() private accessReferenceIndex?: AccessReferenceIndexDetail;

  @state() private referenceIndexFilter = '';

  @state() private referenceIndexOpen = false;

  private referenceIndexRepo?: RepoName;

  private reloading = false;

  private tabViewport?: HTMLElement;

  private tabStrip?: HTMLElement;

  private tabViewportWidth = 0;

  // The tab bar is recreated when navigation moves between a slotted
  // list header and a regular detail page. Preserve its logical context
  // and physical scrollLeft independently of that DOM element.
  private tabScrollContext?: string;

  private tabScrollLeft = 0;

  private tabScrollRestorePending = false;

  private tabSelection?: string;

  private readonly tabResizeObserver = new ResizeObserver(() => {
    const width = this.tabViewport?.clientWidth ?? 0;
    const widthChanged = width !== this.tabViewportWidth;

    if (!width && this.tabViewportWidth) {
      this.tabScrollRestorePending = true;
    }

    this.tabViewportWidth = width;

    if (width && (widthChanged || this.tabScrollRestorePending)) {
      void this.scrollActiveTabIntoView();
    }

    this.updateTabScrollState();
  });

  private readonly restApiService = getAppContext().restApiService;

  private readonly getPluginLoader = resolve(this, pluginLoaderToken);

  private readonly getAdminViewModel = resolve(this, adminViewModelToken);

  private readonly getGroupViewModel = resolve(this, groupViewModelToken);

  private readonly getRepoViewModel = resolve(this, repoViewModelToken);

  private readonly getRouterModel = resolve(this, routerModelToken);

  private readonly getNavigation = resolve(this, navigationToken);

  constructor() {
    super();

    this.addEventListener('reload', () => window.location.reload());

    subscribe(
      this,
      () => this.getAdminViewModel().state$,
      state => {
        this.adminViewState = state;
        if (this.needsReload()) this.reload();
      }
    );

    subscribe(
      this,
      () => this.getGroupViewModel().state$,
      state => {
        this.groupViewState = state;
        if (this.needsReload()) this.reload();
      }
    );

    subscribe(
      this,
      () => this.getRepoViewModel().state$,
      state => {
        this.repoViewState = state;
        if (this.needsReload()) this.reload();
      }
    );

    subscribe(
      this,
      () => this.getRouterModel().routerView$,
      view => {
        this.view = view;
        if (this.needsReload()) this.reload();
      }
    );
  }

  override connectedCallback() {
    super.connectedCallback();
    this.reload();
    this.requestUpdate();
  }

  override disconnectedCallback() {
    this.tabResizeObserver.disconnect();
    this.tabViewport = undefined;
    this.tabStrip = undefined;
    this.tabViewportWidth = 0;
    this.tabScrollContext = undefined;
    this.tabScrollLeft = 0;
    this.tabScrollRestorePending = false;
    this.tabSelection = undefined;

    super.disconnectedCallback();
  }

  static override get styles() {
    return [
      materialStyles,
      sharedStyles,
      menuPageStyles,
      pageNavStyles,
      css`
        /* Theme */

        :host {
          --admin-sidebar-width: 248px;
          --admin-access-index-width: clamp(180px, 18vw, 248px);
          --admin-nav-accent: var(--link-color);
          --admin-header-surface: var(--background-color-primary);

          --admin-content-surface: color-mix(
            in srgb,
            var(--admin-header-surface) 97%,
            var(--primary-text-color)
          );

          --admin-nav-selected: color-mix(
            in srgb,
            var(--admin-header-surface) 83%,
            var(--admin-nav-accent)
          );

          --admin-nav-divider: color-mix(
            in srgb,
            var(--border-color) 85%,
            var(--admin-header-surface)
          );

          background-color: var(--admin-content-surface);
        }

        /* Breadcrumb */

        .mainHeader {
          align-items: center;
          box-sizing: border-box;
          display: flex;
          min-width: 0;
        }

        .breadcrumbSeparator {
          color: var(--deemphasized-text-color);
          flex-shrink: 0;
        }

        .breadcrumbName {
          color: var(--primary-text-color);
          font-weight: var(--font-weight-normal, 400);
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        /* Administration menu */

        .adminMenuWrapper {
          display: inline-flex;
          flex: 0 0 auto;
          position: relative;
        }

        .adminMenuTrigger {
          --button-background-color: transparent;
          --gr-button-text-color: var(--admin-nav-accent);
        }

        .adminMenuTrigger[aria-expanded='true'] {
          --button-background-color: var(--admin-nav-selected);
        }

        .adminMenuTrigger span {
          font-weight: var(--font-weight-medium);
          white-space: nowrap;
        }

        .adminMenuTrigger gr-icon {
          --gr-icon-size: 16px;

          color: inherit;
          margin-inline-start: var(--spacing-xs);
        }

        .adminMenu {
          --md-menu-container-color: var(--admin-header-surface);
          --md-menu-container-shape: 10px;
          --md-menu-item-label-text-color: var(--primary-text-color);
          --md-menu-item-selected-container-color: var(--admin-nav-selected);
          --md-menu-item-selected-label-text-color: var(--admin-nav-accent);
          --md-menu-item-one-line-container-height: 40px;
          --md-menu-item-leading-space: 12px;
          --md-menu-item-trailing-space: 12px;

          min-width: 180px;
        }

        .adminMenu md-menu-item {
          border-radius: 6px;
          margin-inline: var(--spacing-xs);
          overflow: hidden;
        }

        .adminMenu md-menu-item[selected] {
          --md-menu-item-label-text-weight: var(--font-weight-medium);
        }

        .adminMenu .externalLink {
          --gr-icon-size: 16px;

          color: var(--deemphasized-text-color);
        }

        /* Keyboard focus */

        .navStyles a:focus-visible,
        .mobileTabs a:focus-visible,
        gr-button:focus-visible {
          outline: 2px solid var(--admin-nav-accent);
          outline-offset: -2px;
        }

        /* Repository heading */

        .mobileRepoHeading,
        .repoListHeading,
        .mobileTabBar,
        .repoDescription {
          display: none;
        }

        .mobileRepoHeading {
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
        .repoTitle {
          align-items: center;
          display: grid;
          flex: 1 1 auto;
          grid-template-columns: auto minmax(0, 1fr);
          min-width: 0;
          row-gap: 4px;
        }

        .repoTitle > gr-icon {
          color: var(--primary-text-color);
          grid-column: 1;
          grid-row: 1;
        }

        .repoTitle h1,
        .repoDescription {
          grid-column: 2;
          margin: 0;
          min-width: 0;
          overflow-wrap: anywhere;
        }

        .repoTitle h1 {
          color: var(--primary-text-color);
          font-weight: var(--font-weight-bold, 700);
          grid-row: 1;
          white-space: normal;
        }

        .repoDescription {
          color: var(--deemphasized-text-color);
          font-size: 14px;
          font-weight: var(--font-weight-normal, 400);
          grid-row: 2;
          line-height: 20px;
        }

        .repoDetailHeading .repoTitle,
        .mobileGroupHeading .repoTitle {
          flex: 1 1 100%;
          min-width: 0;
        }

        /* Repository actions */

        .repoActions {
          align-items: center;
          display: flex;
          flex: 0 0 auto;
        }

        .repoAction {
          --button-background-color: var(--admin-header-surface);
          --gr-button-text-color: var(--admin-nav-accent);

          border: 1px solid var(--border-color);
          border-radius: 6px;
          box-sizing: border-box;
          font-weight: var(--font-weight-medium);
          line-height: 20px;
          white-space: nowrap;
        }

        .repoAction[primary] {
          border-color: var(--primary-button-background-color);
        }

        .repoAction gr-icon {
          --gr-icon-size: 16px;

          color: inherit;
          flex-shrink: 0;
        }

        .viewChangesContent {
          align-items: center;
          display: inline-flex;
          gap: 6px;
        }

        .viewChangesIcon {
          color: inherit;
          display: block;
          flex-shrink: 0;
          height: 16px;
          width: 16px;
        }

        .browseLabel {
          margin-inline-end: var(--spacing-s);
        }

        /* External navigation links */

        .navStyles .externalLink,
        .adminTabs .externalLink {
          --gr-icon-size: 14px;

          color: inherit;
          flex-shrink: 0;
        }

        /* Main content */

        .main.detailMain {
          box-sizing: border-box;
          min-width: 0;
        }

        gr-repo {
          display: block;
          min-width: 0;
        }

        /* The additional reference pane is never displayed on mobile. */
        .referenceIndexPane {
          display: none;
        }

        /* Desktop */

        @media screen and (width > 53em) {
          :host {
            --admin-repo-max-width: 1120px;
            --admin-desktop-inset: 24px;

            --admin-content-offset: max(
              var(--admin-desktop-inset),
              calc(
                (
                    100% - var(--admin-sidebar-width) -
                      var(--admin-repo-max-width)
                  ) / 2
              )
            );

            --admin-nav-background: color-mix(
              in srgb,
              var(--admin-header-surface) 95%,
              var(--primary-text-color)
            );

            --admin-nav-selected: color-mix(
              in srgb,
              var(--admin-header-surface) 81%,
              var(--admin-nav-accent)
            );

            --admin-nav-hover: color-mix(
              in srgb,
              var(--admin-nav-background) 94%,
              var(--primary-text-color)
            );

            --admin-nav-divider: color-mix(
              in srgb,
              var(--border-color) 94%,
              var(--primary-text-color)
            );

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

            box-sizing: border-box;
            display: flow-root;
            flex: 1 1 auto;
            min-width: 0;
            padding-block-end: var(--spacing-xxl);
          }

          /*
           * Administration-only layout overrides.
           * getAdminLayoutStyles() extracts these rules for the
           * application and sidebar shadow roots.
           */
          :host(gr-app-element) main:has(> gr-admin-view) {
            display: flex;
            flex-direction: column;
            padding-bottom: 0;
          }

          :host(gr-page-nav.navStyles) nav {
            background-color: var(--admin-nav-background);
            border: none;
            border-inline-end: 1px solid var(--admin-sidebar-divider);
            box-sizing: border-box;
            width: var(--admin-sidebar-width);
          }

          :host(gr-page-nav.navStyles) nav.pinned {
            height: calc(100vh - var(--main-header-height));
            overflow-y: auto;
          }

          /* Sidebar */

          gr-page-nav.navStyles {
            --table-header-background-color: var(--admin-nav-background);

            background-color: var(--admin-nav-background);
            border-inline-end: none;
          }

          .navStyles ul {
            list-style: none;
            padding: var(--spacing-l) var(--spacing-m);
          }

          /*
           * Preserve specificity when overriding pageNavStyles.
           */
          .navStyles li,
          .navStyles li.sectionTitle,
          .navStyles li.sectionTitle:not(:first-child),
          .navStyles li.subsectionTitle,
          .navStyles li.subsectionItem,
          .navStyles li.selected {
            background-color: transparent;
            border: none;
            border-radius: 8px;
            box-sizing: border-box;
            margin: 2px 0;
            padding: 0;
            white-space: normal;
          }

          .navStyles li a,
          .navStyles li a.title,
          .navStyles li.subsectionTitle > span {
            align-items: center;
            background-color: transparent;
            border-radius: 8px;
            box-sizing: border-box;
            color: var(--primary-text-color);
            display: flex;
            gap: var(--spacing-s);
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

          .navStyles li.sectionTitle > a {
            font-weight: var(--font-weight-medium, 500);
            min-height: 44px;
            padding-inline: 16px 12px;
          }

          .navLabel {
            flex: 1 1 auto;
            min-width: 0;
          }

          /* Repository and group names */

          .navStyles li.subsectionTitle {
            margin-inline-start: 8px;
          }

          .navStyles li.subsectionTitle a,
          .navStyles li.subsectionTitle > span {
            font-weight: var(--font-weight-medium, 500);
            padding-inline-start: 24px;
          }

          .navStyles li.subsectionTitle > span {
            font-size: 14px;
          }

          /* Nested navigation destinations */

          .navStyles li.subsectionItem {
            margin-inline-start: 24px;
          }

          .navStyles li.subsectionItem > a {
            min-height: 38px;
            padding-inline: 20px 12px;
          }

          /* Navigation interaction states */

          .navStyles li a:hover {
            background-color: var(--admin-nav-hover);
            color: var(--primary-text-color);
            text-decoration: none;
          }

          .navStyles li.selected > a {
            background-color: var(--admin-nav-selected);
            color: var(--admin-nav-accent);
            font-weight: var(--font-weight-medium);
            position: relative;
          }

          .navStyles li.selected > a::before {
            background-color: var(--admin-nav-accent);
            border-radius: 4px 0 0 4px;
            content: '';
            inset-block: 0;
            inset-inline-start: 0;
            position: absolute;
            width: 3px;
          }

          .navStyles li.selected > a:hover {
            background-color: color-mix(
              in srgb,
              var(--admin-nav-selected) 94%,
              var(--admin-nav-accent)
            );
          }

          /* Optional desktop-only pane, beside the existing administration nav. */
          .referenceIndexPane:not([hidden]) {
            display: flex;
            flex-direction: column;
            gap: 12px;
            position: fixed;
            inset-block-start: var(--main-header-height, 48px);
            inset-block-end: 0;
            inset-inline-start: var(--admin-sidebar-width);
            width: var(--admin-access-index-width);
            box-sizing: border-box;
            padding: 20px 12px 12px;
            background: var(--admin-nav-background);
            border-inline-end: 1px solid var(--admin-sidebar-divider);
            min-width: 0;
            z-index: 1;
          }

          .main.detailMain.breadcrumbs[data-reference-index-open] {
            --admin-access-content-offset: max(
              var(--admin-desktop-inset),
              calc(
                (
                    100% - var(--admin-sidebar-width) -
                      var(--admin-access-index-width) -
                      var(--admin-repo-max-width)
                  ) / 2
              )
            );
            margin-inline-start: calc(
              var(--admin-sidebar-width) + var(--admin-access-index-width) +
                var(--admin-access-content-offset)
            );
            margin-inline-end: var(--admin-access-content-offset);
          }

          .referenceIndexHeader {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            min-width: 0;
          }

          .referenceIndexClose {
            --md-icon-button-state-layer-width: 32px;
            --md-icon-button-state-layer-height: 32px;
            --md-icon-button-icon-size: 18px;
            flex: none;
          }

          .referenceIndexHeading {
            display: flex;
            align-items: center;
            gap: 8px;
            font-size: 13px;
            font-weight: var(--font-weight-medium, 500);
            margin: 0;
          }

          .referenceIndexTotal,
          .referenceIndexCount {
            font-size: 11px;
            font-variant-numeric: tabular-nums;
            color: var(--deemphasized-text-color);
            font-weight: 500;
          }

          .referenceIndexTotal,
          .referenceIndexCount {
            flex: none;
            border-radius: 999px;
            background: var(--admin-nav-hover);
            min-width: 20px;
            padding: 1px 6px;
            box-sizing: border-box;
            text-align: center;
          }

          #referenceIndexFilter {
            flex: none;
            width: 100%;
            min-width: 0;
            height: 36px;
            background: var(--background-color-primary);
            border-radius: 8px;
            --md-outlined-text-field-container-shape: 8px;
            --md-outlined-text-field-outline-color: var(--border-color);
            --md-outlined-text-field-focus-outline-color: var(--link-color);
            --md-outlined-text-field-focus-outline-width: 2px;
            --md-outlined-text-field-input-text-size: 12px;
            --md-outlined-text-field-input-text-line-height: 16px;
            --md-outlined-field-top-space: 10px;
            --md-outlined-field-bottom-space: 10px;
            --md-outlined-field-leading-space: 8px;
            --md-outlined-field-content-space: 6px;
            --md-outlined-field-with-trailing-content-trailing-space: 4px;
          }

          #referenceIndexFilter gr-icon {
            --gr-icon-size: 18px;
          }
          #referenceIndexFilter md-icon-button {
            --md-icon-button-state-layer-width: 28px;
            --md-icon-button-state-layer-height: 28px;
            --md-icon-button-icon-size: 16px;
          }

          .referenceIndexList {
            list-style: none;
            padding: 0 2px;
            margin: 0;
            flex: 1 1 auto;
            min-height: 0;
            overflow-y: auto;
            overscroll-behavior-y: contain;
            scrollbar-width: thin;
            scrollbar-gutter: stable;
            min-width: 0;
          }

          .referenceIndexList li {
            margin: 2px 0;
          }

          .referenceIndexButton {
            appearance: none;
            width: 100%;
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 8px;
            border: 0;
            border-radius: 6px;
            padding: 6px 8px;
            min-height: 30px;
            box-sizing: border-box;
            background: transparent;
            color: var(--primary-text-color);
            text-align: start;
            font: inherit;
            font-size: 12px;
            line-height: 18px;
            cursor: pointer;
          }

          .referenceIndexButton gr-icon {
            --gr-icon-size: 16px;
            color: var(--deemphasized-text-color);
            flex: none;
          }
          .referenceIndexName {
            flex: 1 1 auto;
            min-width: 0;
            overflow-wrap: anywhere;
          }
          .referenceIndexCount {
            flex: none;
          }
          .referenceIndexButton:hover {
            background: var(--admin-nav-hover);
          }
          .referenceIndexButton:focus-visible {
            outline: 2px solid var(--link-color);
            outline-offset: -2px;
          }
          .referenceIndexEmpty {
            color: var(--deemphasized-text-color);
            font-size: 12px;
            padding: 8px 4px;
          }

          /* Sidebar dividers and external links */

          .navStyles li.sectionDivider {
            border-top: 1px solid var(--admin-sidebar-divider);
            border-radius: 0;
            margin: 12px var(--spacing-s);
          }

          .navStyles li.sectionDivider:last-child {
            display: none;
          }

          .navStyles .externalLink {
            margin-inline-start: var(--spacing-xs);
            vertical-align: middle;
          }

          .navStyles li.sectionTitle .externalLink {
            margin-inline-start: auto;
          }

          /* Main content */

          .mainHeader,
          .repoDetailHeading,
          .mobileGroupHeading {
            display: none;
          }

          .repoGeneralHeading,
          .main.detailMain.breadcrumbs {
            margin-inline-start: calc(
              var(--admin-sidebar-width) + var(--admin-content-offset)
            );
            margin-inline-end: var(--admin-content-offset);
            max-width: var(--admin-repo-max-width);
          }

          .main.detailMain.breadcrumbs {
            background-color: transparent;
            margin-block: 0;
            padding: 0;
            width: auto;
          }

          .main.detailMain.breadcrumbs:not(:has(> gr-repo)) {
            padding-block-start: var(--admin-desktop-inset);
          }

          .main.table {
            margin-left: 0;
            margin-inline-start: var(--admin-sidebar-width);
          }

          gr-repo {
            --view-background-color: var(--admin-header-surface);
            --shell-command-background-color: var(--admin-command-surface);
          }

          /* Repository heading and actions */

          .repoGeneralHeading {
            display: flex;
            gap: var(--spacing-l);
            padding: 28px 0 24px;
          }

          .repoTitle,
          .repoActions {
            column-gap: var(--spacing-m);
          }

          .repoTitle {
            row-gap: 4px;
          }

          .repoTitle > gr-icon {
            --gr-icon-size: 26px;
          }

          .repoTitle h1 {
            font-size: 26px;
            line-height: 34px;
          }

          .repoDescription {
            display: block;
          }

          .repoAction {
            --gr-button-padding: 7px 15px;

            font-size: 14px;
          }
        }

        /* Mobile */

        @media only screen and (max-width: 53em) {
          gr-page-nav.navStyles {
            display: none;
          }

          /* Breadcrumb */

          .mainHeader {
            background-color: var(--admin-header-surface);
            gap: 6px;
            margin: 0;
            min-height: 32px;
            padding: 8px 16px 0;
            width: 100%;
          }

          .breadcrumbName,
          .breadcrumbSeparator,
          .adminMenuTrigger {
            font-size: 12px;
          }

          .breadcrumbName,
          .adminMenuTrigger {
            line-height: 20px;
          }

          .adminMenuTrigger {
            --gr-button-padding: 4px 0;
          }

          /* Repository heading and actions */

          .mobileRepoHeading {
            background-color: var(--admin-header-surface);
            display: flex;
            gap: 12px;
            padding: 8px 16px 16px;
            width: 100%;
          }

          .repoTitle {
            column-gap: 10px;
          }

          .repoTitle > gr-icon {
            --gr-icon-size: 22px;
          }

          .repoTitle h1 {
            font-size: 24px;
            line-height: 32px;
          }

          .repoDescription {
            display: block;
            font-size: 13px;
            line-height: 20px;
          }

          .repoActions {
            gap: 8px;
          }

          .repoAction {
            --gr-button-padding: 7px 11px;

            font-size: 12px;
          }

          /* Main content */

          .main.detailMain,
          .main.table {
            background-color: var(--admin-content-surface);
          }

          .main.detailMain.breadcrumbs {
            margin: 0;
            max-width: none;
            padding: 12px;
          }

          /* Top-level tabs live above the page, outside the list header.
           * Let the heading and visible actions determine its natural height. */
          .main.table[data-admin-list] {
            --admin-list-tabs-display: none;
            --admin-list-header-row-gap: 0px;
            --admin-list-action-row-gap: 0px;
            --admin-list-action-top-spacing: 8px;
            --admin-list-heading-flex: 0 0 auto;
            --admin-list-filter-top-spacing: 12px;
          }

          gr-repo {
            --view-background-color: var(--admin-content-surface);
            --shell-command-background-color: var(--admin-content-surface);
          }

          /* Keep group headings compact and consistent across the three tabs. */
          .mobileGroupHeading {
            align-items: start;
            min-height: 96px;
          }

          .main[data-group-detail-heading] {
            --admin-detail-heading-display: none;
            --admin-list-tabs-display: none;
            --admin-list-header-display: none;
            --admin-list-empty-header-display: none;
          }

          /* Scrollable tab bar */

          .mobileTabBar {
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

          .mobileTabBar:dir(rtl) {
            direction: ltr;
          }

          .mobileTabBar:dir(rtl) .tabViewport {
            direction: rtl;
          }

          .tabViewport {
            min-width: 0;
            overflow-x: auto;
            overflow-y: hidden;
            overscroll-behavior-x: contain;
            scroll-behavior: auto;
            scrollbar-width: none;
          }

          .tabViewport::-webkit-scrollbar {
            display: none;
          }

          .tabScrollButton {
            --button-background-color: transparent;
            --gr-button-text-color: var(--admin-nav-accent);
            --gr-button-padding: 12px 2px;

            align-items: center;
            display: flex;
            justify-content: center;
            line-height: 20px;
            min-width: 0;
          }

          .tabScrollButton gr-icon {
            --gr-icon-size: 20px;

            color: inherit;
          }

          .mobileTabs {
            box-sizing: border-box;
            max-width: none;
            min-width: max-content;
            width: max-content;
          }

          /* Material Web tabs */

          md-tabs.mobileTabs {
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
            --md-primary-tab-pressed-label-text-color: var(
              --primary-text-color
            );

            --md-primary-tab-active-label-text-color: var(--admin-nav-accent);
            --md-primary-tab-active-hover-label-text-color: var(
              --admin-nav-accent
            );
            --md-primary-tab-active-focus-label-text-color: var(
              --admin-nav-accent
            );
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

          md-tabs.mobileTabs md-primary-tab {
            box-sizing: border-box;
            flex: 0 0 auto;
            margin: 0;
            min-width: max-content;
            white-space: nowrap;
            width: max-content;
          }

          .tabLabel {
            display: inline-block;
            flex-shrink: 0;
            padding-inline: 12px;
            white-space: nowrap;
          }

          /* Administration links */

          .adminTabs {
            align-items: stretch;
            display: flex;
          }

          .adminTabs a {
            align-items: center;
            box-sizing: border-box;
            color: var(--primary-text-color);
            display: flex;
            flex: 0 0 auto;
            font-size: 13px;
            font-weight: var(--font-weight-medium);
            gap: 6px;
            justify-content: center;
            min-height: 44px;
            padding: 0 12px;
            position: relative;
            text-decoration: none;
            white-space: nowrap;
          }

          .adminTabs a:hover {
            background-color: var(--hover-background-color);
          }

          .adminTabs a.active {
            color: var(--admin-nav-accent);
          }

          .adminTabs a.active::after {
            background-color: var(--admin-nav-accent);
            border-radius: 3px 3px 0 0;
            bottom: 0;
            content: '';
            height: 3px;
            inset-inline: 12px;
            position: absolute;
          }
        }

        /* Narrow mobile screens */

        @media only screen and (max-width: 30em) {
          .browseLabel {
            display: none;
          }

          .repoAction {
            --gr-button-padding: 7px 9px;
          }
        }

        /* Shared repository heading dimensions on mobile. */
        @media screen and (max-width: 53em) {
          :host {
            --repo-mobile-title-height: 44px;
            --repo-mobile-header-min-height: 110px;
            --repo-mobile-title-line-height: 32px;
            --repo-mobile-header-gap: 10px;
            --repo-mobile-header-row-gap: 2px;
            --repo-mobile-header-padding: 8px 16px 16px;
          }

          .repoGeneralHeading,
          .repoDetailHeading {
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

          .repoGeneralHeading .repoTitle,
          .repoDetailHeading .repoTitle,
          .repoListHeading {
            display: contents;
          }

          .repoGeneralHeading .repoTitle > gr-icon,
          .repoDetailHeading .repoTitle > gr-icon,
          .repoListHeading > gr-icon {
            align-self: end;
            margin-block-end: calc(
              (var(--repo-mobile-title-line-height) - 22px) / 2 + 2px
            );
            grid-column: 1;
            grid-row: 1;
          }

          .repoGeneralHeading .repoTitle h1,
          .repoDetailHeading .repoTitle h1,
          .repoListHeading h1 {
            align-self: end;
            margin-block-end: 2px;
            grid-column: 2;
            grid-row: 1;
            min-width: 0;
            overflow-wrap: anywhere;
            white-space: normal;
          }

          .repoGeneralHeading .repoDescription,
          .repoDetailHeading .repoDescription,
          .repoListHeading .repoDescription {
            align-self: start;
            display: block;
            grid-column: 2 / -1;
            grid-row: 2;
            min-width: 0;
            margin: 0;
          }

          .repoGeneralHeading .repoActions {
            align-items: center;
            grid-column: 3;
            grid-row: 1;
            justify-self: end;
            margin: 0;
          }

          .main[data-repo-detail-heading] {
            --admin-detail-heading-display: none;
            --admin-list-header-margin: 0;
            --admin-list-header-padding: 0;
            --admin-list-content-top-spacing: 12px;
            --admin-list-filter-bottom-spacing: 12px;
            --admin-list-action-margin: 0 0 12px;
            --admin-list-header-background: transparent;
          }

          /*
           * List pages render the shared title and their own creation
           * controls together, before the tabs. Keep the heading even
           * if the user cannot create a branch, tag, label or requirement.
           */
          .main.detailMain.breadcrumbs:has(> gr-repo-access) {
            padding: 0;
          }

          .main[data-repo-list-tabs] {
            --admin-list-shared-heading-display: contents;
            --admin-list-header-display: grid;
            --admin-list-header-align: center;
            --admin-list-header-align-content: start;
            --admin-list-header-min-height: var(
              --repo-mobile-header-min-height
            );
            --admin-list-empty-header-display: grid;
            --admin-list-tabs-display: block;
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
            --admin-list-tabs-bottom-spacing: 12px;
          }
        }

        /* Only reserve additional height where long titles need to wrap. */
        @media screen and (max-width: 30em) {
          :host {
            --repo-mobile-header-min-height: 132px;
          }

          .main[data-repo-list-tabs] {
            --admin-list-action-direction: column;
            --admin-list-action-align: flex-end;
            --admin-list-action-gap: 4px;
          }
        }

        @media screen and (max-width: 22.5em) {
          :host {
            --repo-mobile-header-min-height: 152px;
          }
        }

        @media screen and (max-width: 30em) {
          :host {
            --repo-mobile-title-line-height: 28px;
          }

          .repoGeneralHeading .browseLabel {
            display: none;
          }

          .repoGeneralHeading h1,
          .repoDetailHeading h1,
          .repoListHeading h1 {
            font-size: 22px;
            line-height: 28px;
          }
        }
      `,
    ];
  }

  /**
   * Extract the administration-specific cross-component rules from
   * the main stylesheet, preserving their media query.
   *
   * Cache the result so extraction only occurs once.
   */
  private static getAdminLayoutStyles() {
    if (this.adminLayoutStyles) {
      return this.adminLayoutStyles;
    }

    const style = this.elementStyles[this.elementStyles.length - 1];
    const source = style instanceof CSSStyleSheet ? style : style?.styleSheet;

    if (!source) return undefined;

    const rules = Array.from(source.cssRules).flatMap(rule => {
      if (!(rule instanceof CSSMediaRule)) return [];

      const layoutRules = Array.from(rule.cssRules).filter(
        rule =>
          rule instanceof CSSStyleRule &&
          (rule.selectorText.startsWith(':host(gr-app-element)') ||
            rule.selectorText.startsWith(':host(gr-page-nav.navStyles)'))
      );

      if (!layoutRules.length) return [];

      return [
        `@media ${rule.conditionText} {
          ${layoutRules.map(rule => rule.cssText).join('\n')}
        }`,
      ];
    });

    if (!rules.length) return undefined;

    const stylesheet = new CSSStyleSheet();
    stylesheet.replaceSync(rules.join('\n'));

    this.adminLayoutStyles = stylesheet;
    return stylesheet;
  }

  override render() {
    if (!this.isAdminView()) return nothing;

    return html`
      ${this.renderSidebar()} ${this.renderAccessReferenceIndex()}
      ${this.renderSubsectionLinks()} ${this.renderMobileRepoHeading()}
      ${this.renderMobileGroupHeading()}
      ${this.repoListOwnsMobileTabs() ? nothing : this.renderMobileTabs()}
      ${this.renderRepoList()} ${this.renderGroupList()}
      ${this.renderPluginList()} ${this.renderRepoMain()} ${this.renderGroup()}
      ${this.renderGroupMembers()} ${this.renderGroupAuditLog()}
      ${this.renderRepoDetailList()} ${this.renderRepoCommands()}
      ${this.renderRepoAccess()} ${this.renderRepoDashboards()}
      ${this.renderRepoSubmitRequirements()} ${this.renderRepoLabels()}
      ${this.renderServerInfo()}
    `;
  }

  /* Desktop navigation */

  private renderSidebar() {
    return html`
      <gr-page-nav class="navStyles">
        <ul class="sectionContent">
          ${this.filteredLinks?.map(item => this.renderAdminNav(item))}
        </ul>
      </gr-page-nav>
    `;
  }

  private renderAdminNav(item: NavLink) {
    const url = this.computeLinkURL(item);
    const selected =
      this.view === GerritView.ADMIN && !!this.computeSelectedClass(item.view);

    return html`
      <li class="sectionTitle ${selected ? 'selected' : ''}">
        <a
          class="title"
          href=${url}
          target=${ifDefined(item.target ?? undefined)}
          rel="noopener"
          aria-current=${ifDefined(selected ? 'page' : undefined)}
        >
          <span class="navLabel">${item.name}</span>
          ${this.renderExternalLinkIcon(url, item.target ?? undefined)}
        </a>
      </li>

      ${item.children?.map(child => this.renderAdminNavChild(child))}
      ${this.renderAdminNavSubsection(item)}
    `;
  }

  private renderAdminNavChild(child: SubsectionInterface) {
    const url = this.computeLinkURL(child);

    return html`
      <li class=${this.computeSelectedClass(child.view)}>
        <a href=${url} rel="noopener">
          ${child.name} ${this.renderExternalLinkIcon(url)}
        </a>
      </li>
    `;
  }

  private renderAdminNavSubsection(item: NavLink) {
    const subsection = item.subsection;
    if (!subsection) return nothing;

    const childSelected = subsection.children?.some(child =>
      this.computeSelectedClass(child.view, child.detailType)
    );

    const selected =
      !!subsection.url &&
      !childSelected &&
      !!this.computeSelectedClass(subsection.view, subsection.detailType);

    return html`
      <li class="subsectionTitle ${selected ? 'selected' : ''}">
        ${this.renderAdminNavSubsectionUrl(subsection, selected)}
      </li>

      ${subsection.children?.map(child =>
        this.renderAdminNavSubsectionChild(child)
      )}

      <li class="sectionDivider" role="presentation"></li>
    `;
  }

  private get accessIndexRepo(): RepoName | undefined {
    return this.view === GerritView.REPO &&
      this.repoViewState?.detail === RepoDetailView.ACCESS
      ? this.repoViewState.repo
      : undefined;
  }

  private handleAccessReferenceIndex(
    e: CustomEvent<AccessReferenceIndexDetail>
  ) {
    if (!this.accessIndexRepo || e.detail.repo !== this.accessIndexRepo) return;
    this.accessReferenceIndex = e.detail;
  }

  private referenceIndexName(entry: AccessReferenceIndexEntry) {
    return entry.id === 'GLOBAL_CAPABILITIES'
      ? 'Global Capabilities'
      : entry.id || 'Unnamed reference';
  }

  private async jumpFromAccessIndex(entry: AccessReferenceIndexEntry) {
    const repo = this.accessIndexRepo;
    const access =
      this.renderRoot.querySelector<GrRepoAccess>('gr-repo-access');
    if (!repo || !access || access.repo !== repo) return;
    // A reference index entry is a navigation action, not a selection.
    await access.jumpFromReferenceIndex(entry);
  }

  private async toggleAccessReferenceIndex() {
    if (!this.accessIndexRepo) return;
    if (this.referenceIndexOpen) {
      this.closeAccessReferenceIndex();
      return;
    }
    this.referenceIndexOpen = true;
    await this.updateComplete;
    if (this.referenceIndexOpen) {
      const filter = this.renderRoot.querySelector<MdOutlinedTextField>(
        '#referenceIndexFilter'
      );
      if (filter?.getClientRects().length) filter.focus();
    }
  }

  private closeAccessReferenceIndex() {
    this.referenceIndexOpen = false;
    this.renderRoot
      .querySelector<GrRepoAccess>('gr-repo-access')
      ?.focusReferenceIndexToggle();
  }

  private renderAccessReferenceIndex() {
    const repo = this.accessIndexRepo;
    if (!repo) return nothing;
    const data =
      this.accessReferenceIndex?.repo === repo
        ? this.accessReferenceIndex
        : undefined;
    const entries = data?.entries ?? [];
    const terms = this.referenceIndexFilter
      .toLowerCase()
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    const visible = entries.filter(entry => {
      const text = `${entry.id} ${this.referenceIndexName(
        entry
      )}`.toLowerCase();
      return terms.every(term => text.includes(term));
    });
    return html`
      <aside
        class="referenceIndexPane"
        ?hidden=${!this.referenceIndexOpen}
        aria-labelledby="referenceIndexHeading"
        @keydown=${(e: KeyboardEvent) => {
          if (e.key !== 'Escape' || e.defaultPrevented) return;
          e.preventDefault();
          this.closeAccessReferenceIndex();
        }}
      >
        <div class="referenceIndexHeader">
          <h2 class="referenceIndexHeading" id="referenceIndexHeading">
            References
            <span class="referenceIndexTotal" aria-live="polite">
              ${terms.length
                ? `${visible.length} / ${entries.length}`
                : entries.length}
            </span>
          </h2>
          <md-icon-button
            class="referenceIndexClose"
            aria-label="Hide references"
            title="Hide references"
            @click=${this.closeAccessReferenceIndex}
          >
            <gr-icon icon="close" aria-hidden="true"></gr-icon>
          </md-icon-button>
        </div>
        <md-outlined-text-field
          id="referenceIndexFilter"
          aria-label="Filter reference index"
          placeholder="Filter references"
          .value=${this.referenceIndexFilter}
          @input=${(e: Event) => {
            this.referenceIndexFilter = (e.target as MdOutlinedTextField).value;
          }}
        >
          <gr-icon
            icon="search"
            slot="leading-icon"
            aria-hidden="true"
          ></gr-icon>
          ${this.referenceIndexFilter
            ? html` <md-icon-button
                slot="trailing-icon"
                aria-label="Clear reference filter"
                @click=${() => {
                  this.referenceIndexFilter = '';
                  this.renderRoot
                    .querySelector<MdOutlinedTextField>('#referenceIndexFilter')
                    ?.focus();
                }}
              >
                <gr-icon icon="close" aria-hidden="true"></gr-icon>
              </md-icon-button>`
            : nothing}
        </md-outlined-text-field>
        ${!data || data.loading
          ? html`<p class="referenceIndexEmpty" role="status">
              Loading references…
            </p>`
          : !visible.length
          ? html`<p class="referenceIndexEmpty" role="status">
              ${entries.length
                ? 'No matching references.'
                : 'No local references.'}
            </p>`
          : html`<ul
              class="referenceIndexList"
              aria-label="Access reference definitions"
            >
              ${visible.map(
                entry => html`<li>
                  <button
                    type="button"
                    class="referenceIndexButton"
                    title=${`${this.referenceIndexName(entry)} · ${
                      entry.permissions
                    } ${
                      entry.permissions === 1 ? 'permission' : 'permissions'
                    }`}
                    @click=${() => {
                      void this.jumpFromAccessIndex(entry);
                    }}
                  >
                    <gr-icon icon="alt_route" aria-hidden="true"></gr-icon>
                    <span class="referenceIndexName"
                      >${this.referenceIndexName(entry)}${entry.deleted
                        ? ' (removed)'
                        : ''}</span
                    >
                    <span
                      class="referenceIndexCount"
                      aria-label=${`${entry.permissions} permissions`}
                      >${entry.permissions}</span
                    >
                  </button>
                </li>`
              )}
            </ul>`}
      </aside>
    `;
  }

  private renderAdminNavSubsectionUrl(
    subsection: SubsectionInterface,
    selected: boolean
  ) {
    if (!subsection.url) {
      return html`<span>${subsection.name}</span>`;
    }

    return html`
      <a
        class="title"
        href=${this.computeLinkURL(subsection)}
        rel="noopener"
        aria-current=${ifDefined(selected ? 'page' : undefined)}
      >
        ${subsection.name}
      </a>
    `;
  }

  private renderAdminNavSubsectionChild(child: SubsectionInterface) {
    const url = this.computeLinkURL(child);
    const selected = !!this.computeSelectedClass(child.view, child.detailType);

    return html`
      <li class="subsectionItem ${selected ? 'selected' : ''}">
        <a href=${url} aria-current=${ifDefined(selected ? 'page' : undefined)}>
          ${child.name} ${this.renderExternalLinkIcon(url)}
        </a>
      </li>
    `;
  }

  /* Mobile breadcrumb */

  private renderSubsectionLinks() {
    if (!this.subsectionLinks?.length) return nothing;

    const parent = this.filteredLinks?.find(item => item.subsection);
    if (!parent) return nothing;

    return html`
      <nav class="mainHeader" aria-label="Breadcrumb">
        ${this.renderAdminMenu(parent)}

        <span class="breadcrumbSeparator" aria-hidden="true">/</span>

        <span class="breadcrumbName" title=${this.breadcrumbParentName ?? ''}>
          ${this.breadcrumbParentName}
        </span>
      </nav>
    `;
  }

  private renderAdminMenu(parent: NavLink) {
    return html`
      <div class="adminMenuWrapper">
        <gr-button
          id="adminMenuTrigger"
          class="adminMenuTrigger"
          flatten
          touch-target="none"
          aria-haspopup="menu"
          aria-controls="adminMenu"
          aria-expanded=${this.adminMenuOpen ? 'true' : 'false'}
          @click=${() => {
            this.adminMenuOpen = !this.adminMenuOpen;
          }}
        >
          <span>${parent.name}</span>
          <gr-icon icon="expand_more" aria-hidden="true"></gr-icon>
        </gr-button>

        <md-menu
          id="adminMenu"
          class="adminMenu"
          anchor="adminMenuTrigger"
          positioning="popover"
          aria-label="Administration"
          ?open=${this.adminMenuOpen}
          @closing=${() => {
            this.adminMenuOpen = false;
          }}
        >
          ${this.filteredLinks?.map(item => {
            const url = this.computeLinkURL(item);
            if (!url) return nothing;

            return html`
              <md-menu-item
                type="link"
                href=${url}
                target=${ifDefined(item.target ?? undefined)}
                ?selected=${item === parent}
              >
                <div slot="headline">${item.name}</div>

                ${this.renderExternalLinkIcon(
                  url,
                  item.target ?? undefined,
                  'end'
                )}
              </md-menu-item>
            `;
          })}
        </md-menu>
      </div>
    `;
  }

  /* Repository heading */

  private getRepoPageHeading(): PageHeading | undefined {
    if (this.view !== GerritView.REPO) return undefined;
    const repo = this.repoViewState?.repo;
    if (!repo) return undefined;
    const detail = this.repoViewState?.detail ?? RepoDetailView.GENERAL;
    if (detail === RepoDetailView.GENERAL) {
      return {
        title: repo,
        icon: 'folder',
        description:
          'Basic repository settings, description and general options.',
      };
    }
    return REPO_PAGE_HEADINGS[detail];
  }

  /** These lists render their own actions before the shared mobile tabs. */
  private repoListOwnsMobileTabs(): boolean {
    if (this.view !== GerritView.REPO || !this.repoViewState?.repo) {
      return false;
    }
    const detail = this.repoViewState.detail;
    return (
      detail === RepoDetailView.ACCESS ||
      detail === RepoDetailView.BRANCHES ||
      detail === RepoDetailView.TAGS ||
      detail === RepoDetailView.DASHBOARDS ||
      detail === RepoDetailView.SUBMIT_REQUIREMENTS ||
      detail === RepoDetailView.LABELS
    );
  }

  private hasRepoDetailHeading(): boolean {
    return (
      this.view === GerritView.REPO &&
      !this.isRepoGeneralView() &&
      !!this.getRepoPageHeading()
    );
  }

  private renderMobileRepoHeading() {
    const heading = this.getRepoPageHeading();
    const repo = this.repoViewState?.repo;
    if (!heading || !repo) return nothing;
    const general = this.isRepoGeneralView();
    if (this.repoListOwnsMobileTabs()) return nothing;
    return html`
      <div
        class="mobileRepoHeading ${general
          ? 'repoGeneralHeading'
          : 'repoDetailHeading'}"
      >
        <div class="repoTitle">
          <gr-icon icon=${heading.icon} aria-hidden="true"></gr-icon>
          <h1>${heading.title}</h1>
          <p class="repoDescription">${heading.description}</p>
        </div>
        ${general ? this.renderRepoActions(repo) : nothing}
      </div>
    `;
  }

  /** Forward the same heading into the list's header grid on mobile. */
  private renderRepoListHeading() {
    const heading = this.getRepoPageHeading();
    if (!heading) return nothing;

    return html`
      <div class="repoListHeading repoTitle" slot="admin-heading">
        <gr-icon icon=${heading.icon} aria-hidden="true"></gr-icon>
        <h1>${heading.title}</h1>
        <p class="repoDescription">${heading.description}</p>
      </div>
    `;
  }

  private renderRepoActions(repo: RepoName) {
    return html`
      <div class="repoActions">
        <gr-button
          class="repoAction"
          flatten
          touch-target="none"
          ?disabled=${!this.repoBrowseUrl}
          aria-label="Browse repository (opens in a new tab)"
          title="Browse repository"
          @click=${this.handleBrowseRepo}
        >
          <span class="browseLabel">Browse</span>
          <gr-icon icon="open_in_new" aria-hidden="true"></gr-icon>
        </gr-button>
        <gr-button
          class="repoAction"
          primary
          flatten
          touch-target="none"
          @click=${() => this.getNavigation().setUrl(createSearchUrl({repo}))}
        >
          <span class="viewChangesContent">
            <svg
              class="viewChangesIcon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
              focusable="false"
            >
              <circle cx="6" cy="5" r="3"></circle>
              <circle cx="18" cy="6" r="3"></circle>
              <circle cx="6" cy="19" r="3"></circle>
              <path d="M6 8v8"></path>
              <path d="M18 9c0 5-5 7-9 7H6"></path>
            </svg>
            View Changes
          </span>
        </gr-button>
      </div>
    `;
  }

  private hasGroupHeading(): boolean {
    return (
      this.view === GerritView.GROUP &&
      !!this.groupName &&
      !!this.groupId &&
      this.groupId === this.groupViewState?.groupId
    );
  }

  private isGroupGeneralView(): boolean {
    return (
      this.view === GerritView.GROUP &&
      this.groupViewState?.detail === undefined
    );
  }

  private renderMobileGroupHeading() {
    if (!this.hasGroupHeading()) return nothing;

    const detail = this.groupViewState?.detail;
    const heading =
      detail === GroupDetailView.MEMBERS
        ? {
            title: 'Members',
            icon: 'person',
            description: 'Manage group members and included groups.',
          }
        : detail === GroupDetailView.LOG
        ? {
            title: 'Audit log',
            icon: 'history',
            description:
              'View the history of membership changes in this group.',
          }
        : {
            title: this.groupName,
            icon: 'group',
            description:
              'Manage group details, ownership and visibility settings.',
          };

    return html`
      <div class="mobileRepoHeading mobileGroupHeading">
        <div class="repoTitle">
          <gr-icon icon=${heading.icon} aria-hidden="true"></gr-icon>
          <h1>${heading.title}</h1>
          <p class="repoDescription">${heading.description}</p>
        </div>
      </div>
    `;
  }

  private handleBrowseRepo() {
    if (!this.repoBrowseUrl) return;

    window.open(this.repoBrowseUrl, '_blank', 'noopener,noreferrer');
  }

  private async loadRepoBrowseUrl(repo?: RepoName) {
    this.repoBrowseUrl = undefined;
    if (!repo) return;

    try {
      const loggedIn = await this.restApiService.getLoggedIn();
      if (!loggedIn || this.repoName !== repo) return;

      const [repoInfo, config] = await Promise.all([
        this.restApiService.getRepo(repo),
        this.restApiService.getConfig(),
      ]);

      if (this.repoName !== repo) return;

      this.repoBrowseUrl = computeMainCodeBrowserWeblink(
        repoInfo?.web_links ?? [],
        config
      )?.url;
    } catch {
      if (this.repoName === repo) {
        this.repoBrowseUrl = undefined;
      }
    }
  }

  /* Mobile navigation */

  private renderMobileTabs() {
    if (this.view === GerritView.ADMIN) {
      if (!this.filteredLinks?.length) return nothing;

      return this.renderTabBar(html`
        <nav class="mobileTabs adminTabs" aria-label="Administration">
          ${this.filteredLinks.map(item =>
            this.renderMobileTab(
              item.name,
              this.computeLinkURL(item),
              !!this.computeSelectedClass(item.view),
              item.target ?? undefined
            )
          )}
        </nav>
      `);
    }

    const links = this.subsectionLinks?.filter(link => link.url);
    if (!links?.length) return nothing;

    const activeIndex = links.findIndex(link =>
      this.selectedIsCurrentPage(link)
    );

    return this.renderTabBar(html`
      <md-tabs
        class="mobileTabs"
        aria-label="${this.breadcrumbParentName} sections"
        .activeTabIndex=${live(activeIndex)}
        @change=${(e: Event) => this.handleMobileTabChange(e, links)}
      >
        ${links.map(
          (link, index) => html`
            <md-primary-tab
              class=${index === activeIndex ? 'currentTab' : ''}
              aria-controls="adminDetailPanel"
            >
              <span class="tabLabel">${link.text}</span>
            </md-primary-tab>
          `
        )}
      </md-tabs>
    `);
  }

  private renderTabBar(tabs: TemplateResult) {
    return html`
      <div class="mobileTabBar">
        <gr-button
          class="tabScrollButton"
          flatten
          touch-target="none"
          aria-label="Scroll tabs left"
          aria-controls="adminTabViewport"
          ?disabled=${!this.canScrollLeft}
          @click=${() => this.scrollTabs(-1)}
        >
          <gr-icon icon="chevron_left" aria-hidden="true"></gr-icon>
        </gr-button>

        <div
          id="adminTabViewport"
          class="tabViewport"
          @scroll=${this.handleTabScroll}
          @focusin=${this.handleTabFocus}
        >
          ${tabs}
        </div>

        <gr-button
          class="tabScrollButton"
          flatten
          touch-target="none"
          aria-label="Scroll tabs right"
          aria-controls="adminTabViewport"
          ?disabled=${!this.canScrollRight}
          @click=${() => this.scrollTabs(1)}
        >
          <gr-icon icon="chevron_right" aria-hidden="true"></gr-icon>
        </gr-button>
      </div>
    `;
  }

  private handleMobileTabChange(e: Event, links: AdminSubsectionLink[]) {
    const tabs = e.currentTarget;
    if (!(tabs instanceof MdTabs)) return;

    const selected = links[tabs.activeTabIndex];

    if (!selected?.url || this.reloading) {
      tabs.activeTabIndex = links.findIndex(link =>
        this.selectedIsCurrentPage(link)
      );
      return;
    }

    if (!this.selectedIsCurrentPage(selected)) {
      this.handleSubsectionChange(selected.value);
    }
  }

  private renderMobileTab(
    name: string,
    url: string,
    selected: boolean,
    target?: string
  ) {
    if (!url) return nothing;

    return html`
      <a
        class=${selected ? 'active' : ''}
        href=${url}
        target=${ifDefined(target)}
        rel="noopener"
        aria-current=${ifDefined(selected ? 'page' : undefined)}
        aria-label=${ifDefined(
          target === '_blank' ? `${name} (opens in a new tab)` : undefined
        )}
      >
        ${name} ${this.renderExternalLinkIcon(url, target)}
      </a>
    `;
  }

  /* External links */

  private renderExternalLinkIcon(url: string, target?: string, slot?: string) {
    if (!this.isExternalLink(url, target)) return nothing;

    return html`
      <gr-icon
        class="externalLink"
        icon="open_in_new"
        slot=${ifDefined(slot)}
        aria-hidden="true"
      ></gr-icon>
    `;
  }

  private isExternalLink(url: string, target?: string) {
    if (!url) return false;
    if (target === '_blank') return true;

    try {
      return (
        new URL(url, window.location.href).origin !== window.location.origin
      );
    } catch {
      return false;
    }
  }

  /* Page selection */

  private isAdminPage(page: AdminChildView) {
    return (
      this.view === GerritView.ADMIN && this.adminViewState?.adminView === page
    );
  }

  private isRepoGeneralView() {
    return (
      this.view === GerritView.REPO &&
      this.getDetailView() === RepoDetailView.GENERAL
    );
  }

  private getDetailPanelLabel() {
    return (
      this.subsectionLinks?.find(link => this.selectedIsCurrentPage(link))
        ?.text ??
      this.breadcrumbParentName ??
      'Details'
    );
  }

  /* Page containers */

  private renderTablePage(content: TemplateResult) {
    return html`<div class="main table" data-admin-list>${content}</div>`;
  }

  private renderDetailPanel(content: TemplateResult, table = false) {
    return html`
      <div
        class=${table
          ? 'main table breadcrumbs'
          : 'main breadcrumbs detailMain'}
        id="adminDetailPanel"
        role="tabpanel"
        aria-label=${this.getDetailPanelLabel()}
        ?data-reference-index-open=${!!this.accessIndexRepo &&
        this.referenceIndexOpen}
        ?data-repo-detail-heading=${this.hasRepoDetailHeading()}
        ?data-repo-list-tabs=${this.repoListOwnsMobileTabs()}
        ?data-group-detail-heading=${this.hasGroupHeading() &&
        !this.isGroupGeneralView()}
      >
        ${content}
      </div>
    `;
  }

  /* Administration pages */

  private renderRepoList() {
    if (!this.isAdminPage(AdminChildView.REPOS)) return nothing;

    return this.renderTablePage(html`
      <gr-repo-list class="table" .params=${this.adminViewState}>
      </gr-repo-list>
    `);
  }

  private renderGroupList() {
    if (!this.isAdminPage(AdminChildView.GROUPS)) return nothing;

    return this.renderTablePage(html`
      <gr-admin-group-list class="table" .params=${this.adminViewState}>
      </gr-admin-group-list>
    `);
  }

  private renderPluginList() {
    if (!this.isAdminPage(AdminChildView.PLUGINS)) return nothing;

    return this.renderTablePage(html`
      <gr-plugin-list class="table" .params=${this.adminViewState}>
      </gr-plugin-list>
    `);
  }

  private renderServerInfo() {
    if (!this.isAdminPage(AdminChildView.SERVER_INFO)) return nothing;

    return this.renderTablePage(html`
      <gr-server-info class="table"> </gr-server-info>
    `);
  }

  /* Repository pages */

  private renderRepoMain() {
    if (!this.isRepoGeneralView()) return nothing;

    return this.renderDetailPanel(html`
      <gr-repo
        .repo=${this.repoViewState?.repo}
        ?admin-heading=${!!this.repoViewState?.repo}
      ></gr-repo>
    `);
  }

  private renderRepoDetailList() {
    if (this.view !== GerritView.REPO) return nothing;

    const detail = this.repoViewState?.detail;

    if (detail !== RepoDetailView.BRANCHES && detail !== RepoDetailView.TAGS) {
      return nothing;
    }

    return this.renderDetailPanel(
      html`
        <gr-repo-detail-list class="table" .params=${this.repoViewState}>
          ${this.renderRepoListHeading()}
          <div slot="admin-tabs">${this.renderMobileTabs()}</div>
        </gr-repo-detail-list>
      `,
      true
    );
  }

  private renderRepoCommands() {
    if (
      this.view !== GerritView.REPO ||
      this.repoViewState?.detail !== RepoDetailView.COMMANDS
    ) {
      return nothing;
    }

    return this.renderDetailPanel(html`
      <gr-repo-commands
        .repo=${this.repoViewState.repo}
        .createEdit=${this.repoViewState.createEdit}
      ></gr-repo-commands>
    `);
  }

  private renderRepoAccess() {
    if (
      this.view !== GerritView.REPO ||
      this.repoViewState?.detail !== RepoDetailView.ACCESS
    ) {
      return nothing;
    }

    return this.renderDetailPanel(html`
      <gr-repo-access
        .repo=${this.repoViewState.repo}
        .sidebarReferenceIndex=${true}
        .referenceIndexOpen=${this.referenceIndexOpen}
        @access-reference-index-toggle=${this.toggleAccessReferenceIndex}
        @access-reference-index-changed=${this.handleAccessReferenceIndex}
      >
        ${this.renderRepoListHeading()}
        <div slot="admin-tabs">${this.renderMobileTabs()}</div>
      </gr-repo-access>
    `);
  }

  private renderRepoDashboards() {
    if (
      this.view !== GerritView.REPO ||
      this.repoViewState?.detail !== RepoDetailView.DASHBOARDS
    ) {
      return nothing;
    }

    return this.renderDetailPanel(
      html`
        <gr-repo-dashboards
          .repo=${this.repoViewState.repo}
          .params=${this.repoViewState}
        >
          ${this.renderRepoListHeading()}
          <div slot="admin-tabs">${this.renderMobileTabs()}</div>
        </gr-repo-dashboards>
      `,
      true
    );
  }

  private renderRepoSubmitRequirements() {
    if (
      this.view !== GerritView.REPO ||
      this.repoViewState?.detail !== RepoDetailView.SUBMIT_REQUIREMENTS
    ) {
      return nothing;
    }

    return this.renderDetailPanel(
      html`
        <gr-repo-submit-requirements
          .repo=${this.repoViewState.repo}
          .params=${this.repoViewState}
        >
          ${this.renderRepoListHeading()}
          <div slot="admin-tabs">${this.renderMobileTabs()}</div>
        </gr-repo-submit-requirements>
      `,
      true
    );
  }

  private renderRepoLabels() {
    if (
      this.view !== GerritView.REPO ||
      this.repoViewState?.detail !== RepoDetailView.LABELS
    ) {
      return nothing;
    }

    return this.renderDetailPanel(
      html`
        <gr-repo-labels
          .repo=${this.repoViewState.repo}
          .params=${this.repoViewState}
        >
          ${this.renderRepoListHeading()}
          <div slot="admin-tabs">${this.renderMobileTabs()}</div>
        </gr-repo-labels>
      `,
      true
    );
  }

  /* Group pages */

  private renderGroup() {
    if (
      this.view !== GerritView.GROUP ||
      this.groupViewState?.detail !== undefined
    ) {
      return nothing;
    }

    return this.renderDetailPanel(html`
      <gr-group
        .groupId=${this.groupViewState?.groupId}
        .canDelete=${this.canDeleteCapability}
        ?admin-heading=${this.hasGroupHeading()}
        @name-changed=${this.updateGroupName}
      ></gr-group>
    `);
  }

  private renderGroupMembers() {
    if (
      this.view !== GerritView.GROUP ||
      this.groupViewState?.detail !== GroupDetailView.MEMBERS
    ) {
      return nothing;
    }

    return this.renderDetailPanel(html`
      <gr-group-members
        .groupId=${this.groupViewState.groupId}
      ></gr-group-members>
    `);
  }

  private renderGroupAuditLog() {
    if (
      this.view !== GerritView.GROUP ||
      this.groupViewState?.detail !== GroupDetailView.LOG
    ) {
      return nothing;
    }

    return this.renderDetailPanel(
      html`
        <gr-group-audit-log
          class="table"
          .groupId=${this.groupViewState.groupId}
        ></gr-group-audit-log>
      `,
      true
    );
  }

  /* Lifecycle */

  override willUpdate(changedProperties: PropertyValues) {
    if (this.referenceIndexRepo !== this.accessIndexRepo) {
      this.referenceIndexRepo = this.accessIndexRepo;
      this.accessReferenceIndex = undefined;
      this.referenceIndexFilter = '';
      this.referenceIndexOpen = false;
    }
    // Capture the outgoing viewport before Lit replaces the slotted tabs.
    this.rememberTabScrollPosition();

    if (changedProperties.has('groupId')) {
      void this.computeGroupName();
    }

    if (changedProperties.has('repoName')) {
      void this.loadRepoBrowseUrl(this.repoName);
    }
  }

  override updated() {
    this.applyAdminStyles();

    const viewport =
      this.shadowRoot?.querySelector<HTMLElement>('.tabViewport') ?? undefined;

    const strip =
      viewport?.querySelector<HTMLElement>('.mobileTabs') ?? undefined;

    const context = this.getTabScrollContext();
    const contextChanged = context !== this.tabScrollContext;
    if (contextChanged) {
      this.tabScrollContext = context;
      this.tabScrollLeft = 0;
    }

    const selection = this.getTabSelection();
    const selectionChanged = selection !== this.tabSelection;
    this.tabSelection = selection;

    const viewportChanged =
      viewport !== this.tabViewport || strip !== this.tabStrip;

    if (viewportChanged) {
      this.tabResizeObserver.disconnect();

      this.tabViewport = viewport;
      this.tabStrip = strip;
      this.tabViewportWidth = 0;

      if (viewport) this.tabResizeObserver.observe(viewport);
      if (strip) this.tabResizeObserver.observe(strip);
    }

    if (viewportChanged || contextChanged) {
      this.tabScrollRestorePending = true;
    }

    // Do not scroll on unrelated updates (e.g. filtering or button state).
    if (viewportChanged || contextChanged || selectionChanged) {
      void this.scrollActiveTabIntoView();
    }

    this.updateTabScrollState();
  }

  /**
   * Apply only the extracted administration layout rules to the
   * application and this administration view's sidebar.
   */
  private applyAdminStyles() {
    if (!this.isConnected) return;

    const stylesheet = GrAdminView.getAdminLayoutStyles();
    if (!stylesheet) return;

    const appRoot = this.getRootNode();

    const roots = [
      appRoot instanceof ShadowRoot &&
      appRoot.host.localName === 'gr-app-element'
        ? appRoot
        : undefined,
      this.shadowRoot?.querySelector('gr-page-nav.navStyles')?.shadowRoot,
    ];

    for (const root of roots) {
      if (root && !root.adoptedStyleSheets.includes(stylesheet)) {
        root.adoptedStyleSheets = [...root.adoptedStyleSheets, stylesheet];
      }
    }
  }

  /* Mobile tab scrolling */

  private getTabScrollContext(): string {
    if (this.view === GerritView.REPO) {
      return `${this.view}:${this.repoViewState?.repo ?? ''}`;
    }
    if (this.view === GerritView.GROUP) {
      return `${this.view}:${this.groupViewState?.groupId ?? ''}`;
    }
    return this.view ?? '';
  }

  private getTabSelection(): string {
    const detail =
      this.view === GerritView.ADMIN
        ? this.adminViewState?.adminView
        : this.getDetailView();
    return `${this.getTabScrollContext()}:${detail ?? ''}`;
  }

  private rememberTabScrollPosition() {
    if (!this.tabScrollRestorePending && this.tabViewport?.clientWidth) {
      this.tabScrollLeft = this.tabViewport.scrollLeft;
    }
  }

  private handleTabScroll(e: Event) {
    if (e.currentTarget !== this.tabViewport) return;
    this.rememberTabScrollPosition();
    this.updateTabScrollState();
  }

  private updateTabScrollState() {
    const viewport = this.tabViewport;

    if (!viewport?.clientWidth) {
      this.canScrollLeft = false;
      this.canScrollRight = false;
      return;
    }

    const maxScroll = Math.max(0, viewport.scrollWidth - viewport.clientWidth);

    const rtl = getComputedStyle(viewport).direction === 'rtl';
    const position = rtl
      ? maxScroll + viewport.scrollLeft
      : viewport.scrollLeft;

    this.canScrollLeft = maxScroll > 1 && position > 1;
    this.canScrollRight = maxScroll > 1 && position < maxScroll - 1;
  }

  private scrollTabs(direction: -1 | 1) {
    const viewport = this.tabViewport;
    const strip = this.tabStrip;

    if (!viewport || !strip) return;

    const bounds = viewport.getBoundingClientRect();

    const tabs = Array.from(
      strip.querySelectorAll<HTMLElement>('md-primary-tab, a')
    )
      .map(tab => tab.getBoundingClientRect())
      .sort((a, b) => a.left - b.left);

    const next =
      direction === 1
        ? tabs.find(tab => tab.right > bounds.right + 1)
        : tabs.reverse().find(tab => tab.left < bounds.left - 1);

    const offset = next
      ? direction === 1
        ? next.right - bounds.right
        : next.left - bounds.left
      : direction * viewport.clientWidth;

    viewport.scrollBy({
      left: offset,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'auto'
        : 'smooth',
    });
  }

  private async scrollActiveTabIntoView() {
    const viewport = this.tabViewport;
    const strip = this.tabStrip;

    if (!viewport || !strip) return;

    if (strip instanceof MdTabs) {
      await strip.updateComplete;
      await Promise.all(strip.tabs.map(tab => tab.updateComplete));
    }

    if (
      !this.isConnected ||
      viewport !== this.tabViewport ||
      strip !== this.tabStrip
    ) {
      return;
    }

    if (!viewport.clientWidth) return;

    // Wait until the forwarded slots and Material tabs have rendered.
    // Restore the outgoing scroll position before making the new active
    // tab visible. A tab that is already visible must not move the strip.
    if (this.tabScrollRestorePending) {
      viewport.scrollLeft = this.tabScrollLeft;
      this.tabScrollRestorePending = false;
    }

    const selected = strip.querySelector<HTMLElement>('.currentTab, .active');

    if (selected) {
      this.scrollTabIntoView(selected);
    }

    this.rememberTabScrollPosition();
    this.updateTabScrollState();
  }

  private handleTabFocus(e: FocusEvent) {
    if (!(e.target instanceof HTMLElement)) return;

    const tab = e.target.closest<HTMLElement>('md-primary-tab, a');

    if (tab && !this.tabScrollRestorePending && this.tabStrip?.contains(tab)) {
      this.scrollTabIntoView(tab);
      this.rememberTabScrollPosition();
    }
  }

  private scrollTabIntoView(tab: HTMLElement) {
    const viewport = this.tabViewport;

    if (!viewport?.clientWidth) return;

    const bounds = viewport.getBoundingClientRect();
    const tabBounds = tab.getBoundingClientRect();

    if (tabBounds.width > bounds.width) {
      // A very long tab cannot be fully visible. Keep its visible portion
      // rather than repeatedly trying to align both edges.
      if (tabBounds.right <= bounds.left || tabBounds.left >= bounds.right) {
        viewport.scrollLeft += tabBounds.left - bounds.left;
      }
      return;
    }

    if (tabBounds.left < bounds.left - 1) {
      viewport.scrollLeft += tabBounds.left - bounds.left;
    } else if (tabBounds.right > bounds.right + 1) {
      viewport.scrollLeft += tabBounds.right - bounds.right;
    }
  }

  /* Navigation loading */

  async reload() {
    try {
      this.reloading = true;
      this.adminMenuOpen = false;
      this.subsectionLinks = [];

      const [account] = await Promise.all([
        this.restApiService.getAccount(),
        this.getPluginLoader().awaitPluginsLoaded(),
      ]);

      if (account) {
        const capabilities = await this.restApiService.getAccountCapabilities([
          'deleteGroup',
        ]);

        this.canDeleteCapability = !!capabilities?.deleteGroup;
      }

      let options: AdminNavLinksOption | undefined;

      if (this.repoName) {
        options = {
          repoName: this.repoName,
        };
      } else if (this.groupId) {
        const isAdmin = await this.restApiService.getIsAdmin();

        const groupOwner = await this.restApiService.getIsGroupOwner(
          this.groupName
        );

        options = {
          groupId: this.groupId,
          groupName: this.groupName,
          groupIsInternal: this.groupIsInternal,
          isAdmin,
          groupOwner,
        };
      }

      const {links, expandedSection} = await getAdminLinks(
        account,
        async () => {
          const capabilities =
            await this.restApiService.getAccountCapabilities();

          if (!capabilities) {
            throw new Error('getAccountCapabilities returns undefined');
          }

          return capabilities;
        },
        () => this.getPluginLoader().jsApiService.getAdminMenuLinks(),
        options
      );

      this.filteredLinks = links;
      this.breadcrumbParentName = expandedSection?.name ?? '';

      if (!expandedSection) return;

      this.subsectionLinks = [
        expandedSection,
        ...(expandedSection.children ?? []),
      ].map(section => {
        return {
          text: section.detailType
            ? section.name
            : section.view === GerritView.GROUP
            ? 'General'
            : 'Home',
          value: section.view + (section.detailType ?? ''),
          view: section.view,
          url: section.url,
          detailType: section.detailType,
          parent: this.groupId ?? this.repoName,
        };
      });
    } finally {
      this.reloading = false;
    }
  }

  private getDetailView() {
    if (this.view === GerritView.REPO) {
      return this.repoViewState?.detail ?? RepoDetailView.GENERAL;
    }

    if (this.view === GerritView.GROUP) {
      return this.groupViewState?.detail;
    }

    return undefined;
  }

  // private but used in test
  selectedIsCurrentPage(selected: AdminSubsectionLink) {
    return (
      !!this.view &&
      selected.parent === (this.repoName ?? this.groupId) &&
      selected.view === this.view &&
      selected.detailType === this.getDetailView()
    );
  }

  // private but used in test
  handleSubsectionChange(e: ValueChangedEvent<string> | string) {
    if (this.reloading) return;

    const value = typeof e === 'string' ? e : e.detail.value;

    const selected = this.subsectionLinks?.find(
      section => section.value === value
    );

    if (
      !selected ||
      selected.url === undefined ||
      this.selectedIsCurrentPage(selected)
    ) {
      return;
    }

    this.getNavigation().setUrl(selected.url);
  }

  isAdminView(): boolean {
    return (
      this.view === GerritView.ADMIN ||
      this.view === GerritView.GROUP ||
      this.view === GerritView.REPO
    );
  }

  needsReload(): boolean {
    if (!this.isAdminView()) return false;

    let needsReload = false;

    const newRepoName =
      this.view === GerritView.REPO ? this.repoViewState?.repo : undefined;

    const newGroupId =
      this.view === GerritView.GROUP ? this.groupViewState?.groupId : undefined;

    if (newRepoName !== this.repoName) {
      this.repoName = newRepoName;
      needsReload = true;
    }

    if (newGroupId !== this.groupId) {
      this.groupName = undefined;
      this.groupIsInternal = undefined;
      this.groupId = newGroupId;
      needsReload = true;
    }

    return (
      needsReload ||
      (!!this.breadcrumbParentName && !newRepoName && !newGroupId)
    );
  }

  // private but used in test
  computeLinkURL(link?: NavLink | SubsectionInterface) {
    return link?.url || '';
  }

  private computeSelectedClass(
    itemView?: GerritView | AdminChildView,
    detailType?: GroupDetailView | RepoDetailView
  ) {
    if (!this.view || itemView === undefined) return '';

    if (this.view === GerritView.ADMIN) {
      return itemView === this.adminViewState?.adminView ? 'selected' : '';
    }

    return this.isAdminView() &&
      itemView === this.view &&
      detailType === this.getDetailView()
      ? 'selected'
      : '';
  }

  /* Group information */

  // private but used in test
  async computeGroupName() {
    const groupId = this.groupId;
    if (!groupId) return;

    const group = await this.restApiService.getGroupConfig(groupId);
    if (!group?.name || this.groupId !== groupId) return;

    this.groupName = group.name;
    this.groupIsInternal = INTERNAL_GROUP_REGEX.test(group.id);

    await this.reload();
  }

  private async updateGroupName(e: CustomEvent<GroupNameChangedDetail>) {
    this.groupName = e.detail.name;

    await this.reload();
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gr-admin-view': GrAdminView;
  }
}
