/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '@material/web/iconbutton/icon-button';
import '@material/web/button/text-button';
import {adminViewLegacyStyles, adminViewStyles} from './gr-admin-view-styles';
import '../../shared/gr-button/gr-button';
import '../../shared/gr-icon/gr-icon';
import '@material/web/tabs/primary-tab';
import '@material/web/tabs/tabs';
import {MdTabs} from '@material/web/tabs/tabs';
import '../gr-admin-group-list/gr-admin-group-list';
import '../gr-group/gr-group';
import {GroupNameChangedDetail} from '../gr-group/gr-group';
import '../gr-group-audit-log/gr-group-audit-log';
import '../gr-group-members/gr-group-members';
import '../gr-plugin-list/gr-plugin-list';
import '../gr-repo/gr-repo';
import '../gr-repo-access/gr-repo-access';
import '../gr-repo-commands/gr-repo-commands';
import '../gr-repo-dashboards/gr-repo-dashboards';
import '../gr-repo-detail-list/gr-repo-detail-list';
import '../gr-repo-submit-requirements/gr-repo-submit-requirements';
import '../gr-repo-labels/gr-repo-labels';
import '../gr-repo-list/gr-repo-list';
import '../gr-server-info/gr-server-info';
import {navigationToken} from '../../core/gr-navigation/gr-navigation';
import {
  AccountDetailInfo,
  GroupId,
  GroupName,
  RepoName,
} from '../../../types/common';
import {RepoState} from '../../../constants/constants';
import {getAppContext} from '../../../services/app-context';
import {
  GerritView,
  routerModelToken,
} from '../../../services/router/router-model';
import {materialStyles} from '../../../styles/gr-material-styles';
import {sharedStyles} from '../../../styles/shared-styles';
import {html, LitElement, nothing, PropertyValues} from 'lit';
import {customElement, state} from 'lit/decorators.js';
import {ifDefined} from 'lit/directives/if-defined.js';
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
import {getSafeAdminWebLinkUrl} from '../../../utils/admin-web-link-util';
import {computeMainCodeBrowserWeblink} from '../../../utils/weblink-util';
import {resolve} from '../../../models/dependency';
import {subscribe} from '../../lit/subscription-controller';
import {pluginLoaderToken} from '../../shared/gr-js-api-interface/gr-plugin-loader';
import '../../shared/gr-dropdown-list/gr-dropdown-list';
import '../../shared/gr-page-nav/gr-page-nav';
import {pageNavStyles} from '../../../styles/gr-page-nav-styles';
import {KnownExperimentId} from '../../../services/flags/flags';

const INTERNAL_GROUP_REGEX = /^[\da-f]{40}$/;

interface PageHeading {
  title: string;
  icon: string;
  description: string;
}

const ADMIN_NAV_ICONS: Partial<Record<AdminChildView, string>> = {
  [AdminChildView.REPOS]: 'folder',
  [AdminChildView.GROUPS]: 'group',
  [AdminChildView.PLUGINS]: 'extension',
  [AdminChildView.SERVER_INFO]: 'info',
};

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
    icon: 'alt_route',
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

const GROUP_PAGE_HEADINGS: Partial<Record<GroupDetailView, PageHeading>> = {
  [GroupDetailView.MEMBERS]: {
    title: 'Members',
    icon: 'person',
    description: 'Manage group members and included groups.',
  },
  [GroupDetailView.LOG]: {
    title: 'Audit log',
    icon: 'history',
    description: 'View the history of membership changes in this group.',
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
  @state() view?: GerritView;

  @state() adminViewState?: AdminViewState;

  @state() groupViewState?: GroupViewState;

  @state() repoViewState?: RepoViewState;

  @state() canDeleteCapability = false;

  // private but used in test
  @state() repoName?: RepoName;

  @state() groupId?: GroupId;

  @state() groupIsInternal?: boolean;

  @state() groupName?: GroupName;

  @state() subsectionLinks?: AdminSubsectionLink[];

  @state() filteredLinks?: NavLink[];

  @state() private breadcrumbParentName?: string;

  @state() private moreOpen = false;

  private readonly mobileNavigationQuery =
    window.matchMedia('(max-width: 53em)');

  private readonly handleNavigationResize = () => {
    if (!this.mobileNavigationQuery.matches) this.closeMore();
  };

  @state() private repoBrowseUrl?: string;

  @state() private repoStatus?: RepoState;

  private reloading = false;

  @state() private canScrollLeft = false;

  @state() private canScrollRight = false;

  private tabViewport?: HTMLElement;

  private tabStrip?: HTMLElement;

  private tabViewportWidth = 0;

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

  // private but used in the tests
  private readonly restApiService = getAppContext().restApiService;

  private readonly getPluginLoader = resolve(this, pluginLoaderToken);

  private readonly getAdminViewModel = resolve(this, adminViewModelToken);

  private readonly getGroupViewModel = resolve(this, groupViewModelToken);

  private readonly getRepoViewModel = resolve(this, repoViewModelToken);

  private readonly getRouterModel = resolve(this, routerModelToken);

  private readonly getNavigation = resolve(this, navigationToken);

  private get modernLayout() {
    return getAppContext().flagsService.isEnabled(
      KnownExperimentId.ADMIN_MODERN_LAYOUT
    );
  }

  constructor() {
    super();
    this.addEventListener('reload', () => window.location.reload());
    if (this.modernLayout) {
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
    } else {
      subscribe(
        this,
        () => this.getAdminViewModel().state$,
        state => {
          this.adminViewState = state;
          if (this.legacyNeedsReload()) this.legacyReload();
        }
      );
      subscribe(
        this,
        () => this.getGroupViewModel().state$,
        state => {
          this.groupViewState = state;
          if (this.legacyNeedsReload()) this.legacyReload();
        }
      );
      subscribe(
        this,
        () => this.getRepoViewModel().state$,
        state => {
          this.repoViewState = state;
          if (this.legacyNeedsReload()) this.legacyReload();
        }
      );
      subscribe(
        this,
        () => this.getRouterModel().routerView$,
        view => {
          this.view = view;
          if (this.legacyNeedsReload()) this.legacyReload();
        }
      );
    }
  }

  static override get styles() {
    return [
      sharedStyles,
      adminViewLegacyStyles,
      pageNavStyles,
      materialStyles,
      adminViewStyles,
    ];
  }

  override connectedCallback() {
    this.toggleAttribute('modern-layout', this.modernLayout);
    super.connectedCallback();
    if (this.modernLayout) {
      this.mobileNavigationQuery.addEventListener(
        'change',
        this.handleNavigationResize
      );
      this.reload();
      this.requestUpdate();
    } else {
      this.legacyReload();
    }
  }

  override disconnectedCallback() {
    if (this.modernLayout) {
      this.mobileNavigationQuery.removeEventListener(
        'change',
        this.handleNavigationResize
      );
      this.closeMore();
      this.tabResizeObserver.disconnect();
      this.tabViewport = undefined;
      this.tabStrip = undefined;
      this.tabViewportWidth = 0;
      this.tabScrollContext = undefined;
      this.tabScrollLeft = 0;
      this.tabScrollRestorePending = false;
      this.tabSelection = undefined;
    }
    super.disconnectedCallback();
  }

  override willUpdate(changedProperties: PropertyValues) {
    if (this.modernLayout) {
      // Capture the outgoing viewport before rendering the new navigation state.
      this.rememberTabScrollPosition();
      if (changedProperties.has('groupId')) {
        void this.computeGroupName();
      }
      if (changedProperties.has('repoName')) {
        this.repoStatus = undefined;
        void this.loadRepoBrowseUrl(this.repoName);
      }
    } else {
      if (changedProperties.has('groupId')) {
        this.legacyComputeGroupName();
      }
    }
  }

  override updated() {
    if (this.modernLayout) {
      // A new repository, group or administration view must start at the top.
      // Keep the scroll position when switching tabs within the same repository
      // or group, and when updating the current page.
      if (
        this.tabScrollContext &&
        this.tabScrollContext !== this.getTabScrollContext() &&
        this.isAdminView()
      ) {
        window.scrollTo({top: 0, behavior: 'instant'});
      }
      this.updateMobileTabs();
    } else {
      super.updated(new Map());
    }
  }

  override render() {
    return this.modernLayout
      ? this.renderModernLayout()
      : this.renderLegacyLayout();
  }

  private renderModernLayout() {
    if (!this.isAdminView()) return nothing;

    return html`
      <div class="adminLayout">
        ${this.renderSidebar()}
        <div class="adminContent">
          ${this.renderSubsectionLinks()} ${this.renderMobileRepoHeading()}
          ${this.renderMobileGroupHeading()}
          <div id="adminTabHome">${this.renderMobileTabBar()}</div>
          ${this.view === GerritView.ADMIN
            ? this.renderTablePage()
            : this.renderDetailPanel()}
        </div>
        ${this.renderBottomNavigation()}
      </div>
    `;
  }

  private renderLegacyLayout() {
    if (!this.isAdminView()) return nothing;
    return html`
      <gr-page-nav class="navStyles">
        <ul class="sectionContent">
          ${this.filteredLinks?.map(item => this.legacyRenderAdminNav(item))}
        </ul>
      </gr-page-nav>
      ${this.legacyRenderSubsectionLinks()} ${this.renderRepoList()}
      ${this.renderGroupList()} ${this.renderPluginList()}
      ${this.renderRepoMain()} ${this.renderGroup()}
      ${this.renderGroupMembers()} ${this.renderGroupAuditLog()}
      ${this.renderRepoDetailList()} ${this.renderRepoCommands()}
      ${this.renderRepoAccess()} ${this.renderRepoDashboards()}
      ${this.renderRepoSubmitRequirements()} ${this.renderRepoLabels()}
      ${this.renderServerInfo()}
    `;
  }

  private renderSidebar() {
    return html`
      <div class="adminSidebar">
        <nav class="navStyles" aria-label="Administration">
          <ul class="sectionContent">
            ${this.primaryAdminLinks.map(item => this.renderAdminNav(item))}
            ${this.additionalAdminLinks.length
              ? html`<li class="sectionDivider" role="presentation"></li>`
              : nothing}
            ${this.additionalAdminLinks.map(item => this.renderAdminNav(item))}
          </ul>
        </nav>
      </div>
    `;
  }

  private renderAdminNav(item: NavLink) {
    const url = this.computeLinkURL(item);
    const selected =
      this.view === GerritView.ADMIN && !!this.computeSelectedClass(item.view);

    return html`
      <li
        class="sectionTitle ${selected
          ? 'selected'
          : item.subsection
          ? 'parentSelected'
          : ''}"
      >
        <a
          class="title"
          href=${url}
          target=${ifDefined(item.target ?? undefined)}
          rel="noopener"
          aria-current=${ifDefined(selected ? 'page' : undefined)}
        >
          <gr-icon
            class="navIcon"
            icon=${this.getAdminIcon(item)}
            aria-hidden="true"
          ></gr-icon>
          <span class="navLabel">${item.name}</span>
          ${this.renderExternalLinkIcon(url, item.target ?? undefined)}
        </a>
      </li>

      ${item.children?.map(child => this.renderAdminNavChild(child))}
      ${this.renderAdminNavSubsection(item)}
    `;
  }

  private legacyRenderAdminNav(item: NavLink) {
    return html`
      <li class="sectionTitle ${this.legacyComputeSelectedClass(item.view)}">
        <a class="title" href=${this.computeLinkURL(item)} rel="noopener"
          >${item.name}</a
        >
      </li>
      ${item.children?.map(child => this.legacyRenderAdminNavChild(child))}
      ${this.legacyRenderAdminNavSubsection(item)}
    `;
  }

  private renderAdminNavChild(child: SubsectionInterface) {
    const url = this.computeLinkURL(child);

    return html`
      <li class=${this.computeSelectedClass(child.view)}>
        <a href=${url} rel="noopener">
          <gr-icon
            class="navIcon"
            icon=${this.getDetailIcon(child)}
            aria-hidden="true"
          ></gr-icon>
          <span class="navLabel">${child.name}</span>
          ${this.renderExternalLinkIcon(url)}
        </a>
      </li>
    `;
  }

  private legacyRenderAdminNavChild(child: SubsectionInterface) {
    return html`
      <li class=${this.legacyComputeSelectedClass(child.view)}>
        <a href=${this.computeLinkURL(child)} rel="noopener">${child.name}</a>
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

  private legacyRenderAdminNavSubsection(item: NavLink) {
    if (!item.subsection) return nothing;

    return html`
      <!--If a section has a subsection, render that.-->
      <li class=${this.legacyComputeSelectedClass(item.subsection.view)}>
        ${this.legacyRenderAdminNavSubsectionUrl(item.subsection)}
      </li>
      <!--Loop through the links in the sub-section.-->
      ${item.subsection?.children?.map(child =>
        this.legacyRenderAdminNavSubsectionChild(child)
      )}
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

  private legacyRenderAdminNavSubsectionUrl(subsection?: SubsectionInterface) {
    if (!subsection!.url) return html`${subsection!.name}`;

    return html`
      <a class="title" href=${this.computeLinkURL(subsection)} rel="noopener">
        ${subsection!.name}</a
      >
    `;
  }

  private renderAdminNavSubsectionChild(child: SubsectionInterface) {
    const url = this.computeLinkURL(child);
    const selected = !!this.computeSelectedClass(child.view, child.detailType);

    return html`
      <li class="subsectionItem ${selected ? 'selected' : ''}">
        <a href=${url} aria-current=${ifDefined(selected ? 'page' : undefined)}>
          <gr-icon
            class="navIcon"
            icon=${this.getDetailIcon(child)}
            aria-hidden="true"
          ></gr-icon>
          <span class="navLabel">${child.name}</span>
          ${this.renderExternalLinkIcon(url)}
        </a>
      </li>
    `;
  }

  private legacyRenderAdminNavSubsectionChild(child: SubsectionInterface) {
    return html`
      <li
        class="subsectionItem ${this.legacyComputeSelectedClass(
          child.view,
          child.detailType
        )}"
      >
        <a href=${this.computeLinkURL(child)}>${child.name}</a>
      </li>
    `;
  }

  private renderSubsectionLinks() {
    if (!this.subsectionLinks?.length) return nothing;

    const parent = this.filteredLinks?.find(item => item.subsection);
    if (!parent) return nothing;

    return html`
      <nav class="mainHeader" aria-label="Breadcrumb">
        <a class="breadcrumbLink" href=${this.computeLinkURL(parent)}
          >${parent.name}</a
        >

        <span class="breadcrumbSeparator" aria-hidden="true">/</span>

        <span class="breadcrumbName" title=${this.breadcrumbParentName ?? ''}>
          ${this.breadcrumbParentName}
        </span>
      </nav>
    `;
  }

  private legacyRenderSubsectionLinks() {
    if (!this.subsectionLinks?.length) return nothing;

    return html`
      <section class="mainHeader">
        <span class="breadcrumb">
          <span class="breadcrumbText">${this.breadcrumbParentName}</span>
          <gr-icon icon="chevron_right"></gr-icon>
        </span>
        <gr-dropdown-list
          id="pageSelect"
          value=${ifDefined(this.computeSelectValue())}
          .items=${this.subsectionLinks}
          @value-change=${this.legacyHandleSubsectionChange}
        >
        </gr-dropdown-list>
      </section>
    `;
  }

  private renderMobileRepoHeading() {
    const heading = this.getRepoPageHeading();
    const repo = this.repoViewState?.repo;
    if (!heading || !repo) return nothing;
    const general = this.isRepoGeneralView();
    if (this.hasSlottedRepoHeading()) return nothing;
    return html`
      <div
        class="mobileRepoHeading ${general
          ? 'repoGeneralHeading'
          : 'repoDetailHeading'}"
      >
        <div class="repoTitle">
          <gr-icon icon=${heading.icon} aria-hidden="true"></gr-icon>
          <h1>
            <span class="repoHeadingName">${heading.title}</span>
            ${general ? this.renderRepoStatus() : nothing}
          </h1>
          <p class="repoDescription">${heading.description}</p>
        </div>
        ${general ? this.renderRepoActions(repo) : nothing}
      </div>
    `;
  }

  private renderRepoStatus() {
    switch (this.repoStatus) {
      case RepoState.ACTIVE:
        return html`
          <span
            class="adminStatus repoHeadingStatus active"
            data-tone="positive"
          >
            <gr-icon
              class="adminStatusIcon"
              icon="check"
              aria-hidden="true"
            ></gr-icon>
            Active
          </span>
        `;
      case RepoState.READ_ONLY:
        return html`
          <span
            class="adminStatus repoHeadingStatus readOnly"
            data-tone="warning"
          >
            <gr-icon
              class="adminStatusIcon"
              icon="lock"
              aria-hidden="true"
            ></gr-icon>
            Read only
          </span>
        `;
      case RepoState.HIDDEN:
        return html`
          <span class="adminStatus repoHeadingStatus" data-tone="neutral">
            <gr-icon
              class="adminStatusIcon"
              icon="visibility_off"
              aria-hidden="true"
            ></gr-icon>
            Hidden
          </span>
        `;
      default:
        return nothing;
    }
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
            <gr-icon
              class="viewChangesIcon"
              icon="alt_route"
              aria-hidden="true"
            ></gr-icon>
            View Changes
          </span>
        </gr-button>
      </div>
    `;
  }

  private renderMobileGroupHeading() {
    if (!this.hasGroupHeading()) return nothing;

    const detail = this.groupViewState?.detail;
    const detailHeading =
      detail === undefined ? undefined : GROUP_PAGE_HEADINGS[detail];
    const heading = detailHeading ?? {
      title: this.groupName,
      icon: 'group',
      description: 'Manage group details, ownership and visibility settings.',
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

  private renderMobileTabBar() {
    return html`<div id="adminTabBar">${this.renderMobileTabs()}</div>`;
  }

  private renderMobileTabs() {
    const tabs =
      this.view === GerritView.ADMIN ? nothing : this.renderSubsectionTabs();

    if (tabs === nothing) return nothing;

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

  private getAdminIcon(item: NavLink): string {
    return ADMIN_NAV_ICONS[item.view as AdminChildView] ?? 'extension';
  }

  private getDetailIcon(item: SubsectionInterface): string {
    if (item.view === GerritView.REPO) {
      return (
        REPO_PAGE_HEADINGS[item.detailType as RepoDetailView]?.icon ??
        'settings'
      );
    }
    if (item.view === GerritView.GROUP) {
      return (
        GROUP_PAGE_HEADINGS[item.detailType as GroupDetailView]?.icon ??
        'settings'
      );
    }
    return 'extension';
  }

  private get primaryAdminLinks() {
    return (this.filteredLinks ?? []).filter(item =>
      Object.prototype.hasOwnProperty.call(ADMIN_NAV_ICONS, item.view ?? '')
    );
  }

  private get additionalAdminLinks() {
    return (this.filteredLinks ?? []).filter(
      item =>
        !Object.prototype.hasOwnProperty.call(
          ADMIN_NAV_ICONS,
          item.view ?? ''
        ) && !!this.computeLinkURL(item)
    );
  }

  private renderBottomNavigation() {
    return html`
      <nav class="bottomNavigation" aria-label="Administration navigation">
        ${this.primaryAdminLinks.map(item => {
          const selected = !!this.computeSelectedClass(item.view);
          return html`
            <a
              href=${this.computeLinkURL(item)}
              class=${selected || item.subsection ? 'navActive' : ''}
              aria-current=${ifDefined(
                selected ? 'page' : item.subsection ? 'location' : undefined
              )}
            >
              <span class="bottomIcon">
                <gr-icon
                  icon=${this.getAdminIcon(item)}
                  aria-hidden="true"
                ></gr-icon>
              </span>
              <span>${item.name}</span>
            </a>
          `;
        })}
        <md-text-button
          class="moreTrigger ${this.moreOpen ? 'navActive' : ''}"
          touch-target="none"
          aria-haspopup="dialog"
          aria-controls="adminMore"
          aria-expanded=${this.moreOpen ? 'true' : 'false'}
          @click=${this.openMore}
        >
          <span class="moreTriggerContent">
            <span class="bottomIcon">
              <gr-icon icon="more_horiz" aria-hidden="true"></gr-icon>
            </span>
            <span>More</span>
          </span>
        </md-text-button>
      </nav>
      <dialog
        id="adminMore"
        class="moreSheet"
        aria-labelledby="adminMoreTitle"
        @close=${() => {
          this.moreOpen = false;
        }}
        @click=${(e: MouseEvent) => {
          if (e.target === e.currentTarget) this.closeMore();
        }}
      >
        <div class="sheetContent">
          <header class="sheetHeading">
            <h2 id="adminMoreTitle">More</h2>
            <md-icon-button
              class="sheetClose"
              aria-label="Close More"
              @click=${this.closeMore}
            >
              <gr-icon icon="close" aria-hidden="true"></gr-icon>
            </md-icon-button>
          </header>
          ${this.additionalAdminLinks.length
            ? html`<ul>
                ${this.additionalAdminLinks.map(item => {
                  const url = this.computeLinkURL(item);
                  return html`
                    <li>
                      <a
                        href=${url}
                        target=${ifDefined(item.target ?? undefined)}
                        rel="noopener noreferrer"
                        @click=${this.closeMore}
                      >
                        <gr-icon
                          icon=${this.getAdminIcon(item)}
                          aria-hidden="true"
                        ></gr-icon>
                        <span>${item.name}</span>
                        <gr-icon
                          icon=${this.isExternalLink(
                            url,
                            item.target ?? undefined
                          )
                            ? 'open_in_new'
                            : 'chevron_right'}
                          aria-hidden="true"
                        ></gr-icon>
                      </a>
                    </li>
                  `;
                })}
              </ul>`
            : html`<p>No additional administration links.</p>`}
        </div>
      </dialog>
    `;
  }

  private openMore() {
    const dialog =
      this.shadowRoot?.querySelector<HTMLDialogElement>('#adminMore');
    if (!dialog || dialog.open) return;
    dialog.showModal();
    this.moreOpen = true;
  }

  private closeMore() {
    const dialog =
      this.shadowRoot?.querySelector<HTMLDialogElement>('#adminMore');
    if (dialog?.open) dialog.close();
    this.moreOpen = false;
  }

  private renderSubsectionTabs() {
    const links = this.subsectionLinks?.filter(link => link.url);
    if (!links?.length) return nothing;

    const activeIndex = links.findIndex(link =>
      this.selectedIsCurrentPage(link)
    );

    return html`
      <md-tabs
        class="mobileTabs"
        aria-label="${this.breadcrumbParentName} sections"
        .activeTabIndex=${activeIndex}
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

  private renderTablePage() {
    const content = this.renderAdminPage();
    if (content === nothing) return nothing;

    return html`<div class="main table" data-admin-list>${content}</div>`;
  }

  private renderDetailPanel() {
    const content =
      this.view === GerritView.REPO
        ? this.renderRepoPage()
        : this.renderGroupPage();
    if (content === nothing) return nothing;

    const detail = this.getDetailView();
    const table =
      detail === RepoDetailView.BRANCHES ||
      detail === RepoDetailView.TAGS ||
      detail === RepoDetailView.DASHBOARDS ||
      detail === RepoDetailView.SUBMIT_REQUIREMENTS ||
      detail === RepoDetailView.LABELS ||
      detail === GroupDetailView.LOG;

    return html`
      <div
        class=${table
          ? 'main table breadcrumbs'
          : 'main breadcrumbs detailMain'}
        id="adminDetailPanel"
        role="tabpanel"
        aria-label=${this.getDetailPanelLabel()}
        ?data-repo-detail-heading=${this.hasRepoDetailHeading()}
        ?data-repo-list-heading=${this.hasSlottedRepoHeading()}
        ?data-group-detail-heading=${this.hasGroupHeading() &&
        !this.isGroupGeneralView()}
      >
        ${content}
      </div>
    `;
  }

  private renderAdminPage() {
    switch (this.adminViewState?.adminView) {
      case AdminChildView.REPOS:
        return html`
          <gr-repo-list class="table" .params=${this.adminViewState}>
          </gr-repo-list>
        `;
      case AdminChildView.GROUPS:
        return html`
          <gr-admin-group-list class="table" .params=${this.adminViewState}>
          </gr-admin-group-list>
        `;
      case AdminChildView.PLUGINS:
        return html`
          <gr-plugin-list class="table" .params=${this.adminViewState}>
          </gr-plugin-list>
        `;
      case AdminChildView.SERVER_INFO:
        return html`<gr-server-info class="table"> </gr-server-info>`;
      default:
        return nothing;
    }
  }

  private renderRepoPage() {
    const params = this.repoViewState;
    const repo = params?.repo;

    switch (params?.detail ?? RepoDetailView.GENERAL) {
      case RepoDetailView.GENERAL:
        return html`
          <gr-repo
            .repo=${repo}
            ?admin-heading=${!!repo}
            @repo-state-changed=${(e: CustomEvent<RepoState | undefined>) => {
              this.repoStatus = e.detail;
            }}
          ></gr-repo>
        `;
      case RepoDetailView.BRANCHES:
      case RepoDetailView.TAGS:
        return html`
          <gr-repo-detail-list class="table" .params=${params}>
            ${this.renderRepoListHeading()}
          </gr-repo-detail-list>
        `;
      case RepoDetailView.COMMANDS:
        return html`
          <gr-repo-commands
            .repo=${repo}
            .createEdit=${params?.createEdit}
          ></gr-repo-commands>
        `;
      case RepoDetailView.ACCESS:
        return html`
          <gr-repo-access .repo=${repo} .sidebarReferenceIndex=${true}>
            ${this.renderRepoListHeading()}
          </gr-repo-access>
        `;
      case RepoDetailView.DASHBOARDS:
        return html`
          <gr-repo-dashboards .repo=${repo} .params=${params}>
            ${this.renderRepoListHeading()}
          </gr-repo-dashboards>
        `;
      case RepoDetailView.SUBMIT_REQUIREMENTS:
        return html`
          <gr-repo-submit-requirements .repo=${repo} .params=${params}>
            ${this.renderRepoListHeading()}
          </gr-repo-submit-requirements>
        `;
      case RepoDetailView.LABELS:
        return html`
          <gr-repo-labels .repo=${repo} .params=${params}>
            ${this.renderRepoListHeading()}
          </gr-repo-labels>
        `;
      default:
        return nothing;
    }
  }

  private renderGroupPage() {
    const groupId = this.groupViewState?.groupId;

    switch (this.groupViewState?.detail) {
      case undefined:
        return html`
          <gr-group
            .groupId=${groupId}
            .canDelete=${this.canDeleteCapability}
            ?admin-heading=${this.hasGroupHeading()}
            @name-changed=${this.updateGroupName}
          ></gr-group>
        `;
      case GroupDetailView.MEMBERS:
        return html`<gr-group-members .groupId=${groupId}></gr-group-members>`;
      case GroupDetailView.LOG:
        return html`
          <gr-group-audit-log class="table" .groupId=${groupId}>
          </gr-group-audit-log>
        `;
      default:
        return nothing;
    }
  }

  private renderRepoList() {
    if (this.view !== GerritView.ADMIN) return nothing;
    if (this.adminViewState?.adminView !== AdminChildView.REPOS) return nothing;

    return html`
      <div class="main table">
        <gr-repo-list
          class="table"
          .params=${this.adminViewState}
        ></gr-repo-list>
      </div>
    `;
  }

  private renderGroupList() {
    if (this.view !== GerritView.ADMIN) return nothing;
    if (this.adminViewState?.adminView !== AdminChildView.GROUPS)
      return nothing;

    return html`
      <div class="main table">
        <gr-admin-group-list class="table" .params=${this.adminViewState}>
        </gr-admin-group-list>
      </div>
    `;
  }

  private renderPluginList() {
    if (this.view !== GerritView.ADMIN) return nothing;
    if (this.adminViewState?.adminView !== AdminChildView.PLUGINS)
      return nothing;

    return html`
      <div class="main table">
        <gr-plugin-list
          class="table"
          .params=${this.adminViewState}
        ></gr-plugin-list>
      </div>
    `;
  }

  private renderRepoMain() {
    if (this.view !== GerritView.REPO) return nothing;
    const detail = this.repoViewState?.detail ?? RepoDetailView.GENERAL;
    if (detail !== RepoDetailView.GENERAL) return nothing;

    return html`
      <div class="main breadcrumbs">
        <gr-repo .repo=${this.repoViewState?.repo}></gr-repo>
      </div>
    `;
  }

  private renderGroup() {
    if (this.view !== GerritView.GROUP) return nothing;
    if (this.groupViewState?.detail !== undefined) return nothing;

    return html`
      <div class="main breadcrumbs">
        <gr-group
          .groupId=${this.groupViewState?.groupId}
          .canDelete=${this.canDeleteCapability}
          @name-changed=${(e: CustomEvent<GroupNameChangedDetail>) => {
            this.updateGroupName(e);
          }}
        ></gr-group>
      </div>
    `;
  }

  private renderGroupMembers() {
    if (this.view !== GerritView.GROUP) return nothing;
    if (this.groupViewState?.detail !== GroupDetailView.MEMBERS) return nothing;

    return html`
      <div class="main breadcrumbs">
        <gr-group-members
          .groupId=${this.groupViewState?.groupId}
        ></gr-group-members>
      </div>
    `;
  }

  private renderGroupAuditLog() {
    if (this.view !== GerritView.GROUP) return nothing;
    if (this.groupViewState?.detail !== GroupDetailView.LOG) return nothing;

    return html`
      <div class="main table breadcrumbs">
        <gr-group-audit-log
          class="table"
          .groupId=${this.groupViewState?.groupId}
        ></gr-group-audit-log>
      </div>
    `;
  }

  private renderRepoDetailList() {
    if (this.view !== GerritView.REPO) return nothing;
    const detail = this.repoViewState?.detail;
    if (detail !== RepoDetailView.BRANCHES && detail !== RepoDetailView.TAGS) {
      return nothing;
    }

    return html`
      <div class="main table breadcrumbs">
        <gr-repo-detail-list
          class="table"
          .params=${this.repoViewState}
        ></gr-repo-detail-list>
      </div>
    `;
  }

  private renderRepoCommands() {
    if (this.view !== GerritView.REPO) return nothing;
    if (this.repoViewState?.detail !== RepoDetailView.COMMANDS) return nothing;

    return html`
      <div class="main breadcrumbs">
        <gr-repo-commands
          .repo=${this.repoViewState.repo}
          .createEdit=${this.repoViewState.createEdit}
        ></gr-repo-commands>
      </div>
    `;
  }

  private renderRepoAccess() {
    if (this.view !== GerritView.REPO) return nothing;
    if (this.repoViewState?.detail !== RepoDetailView.ACCESS) return nothing;

    return html`
      <div class="main breadcrumbs">
        <gr-repo-access .repo=${this.repoViewState.repo}></gr-repo-access>
      </div>
    `;
  }

  private renderRepoDashboards() {
    if (this.view !== GerritView.REPO) return nothing;
    if (this.repoViewState?.detail !== RepoDetailView.DASHBOARDS)
      return nothing;

    return html`
      <div class="main table breadcrumbs">
        <gr-repo-dashboards
          .repo=${this.repoViewState.repo}
          .params=${this.repoViewState}
        ></gr-repo-dashboards>
      </div>
    `;
  }

  private renderRepoSubmitRequirements() {
    if (this.view !== GerritView.REPO) return nothing;
    if (this.repoViewState?.detail !== RepoDetailView.SUBMIT_REQUIREMENTS)
      return nothing;

    return html`
      <div class="main table breadcrumbs">
        <gr-repo-submit-requirements
          .repo=${this.repoViewState.repo}
          .params=${this.repoViewState}
        ></gr-repo-submit-requirements>
      </div>
    `;
  }

  private renderRepoLabels() {
    if (this.view !== GerritView.REPO) return nothing;
    if (this.repoViewState?.detail !== RepoDetailView.LABELS) return nothing;

    return html`
      <div class="main table breadcrumbs">
        <gr-repo-labels
          .repo=${this.repoViewState.repo}
          .params=${this.repoViewState}
        ></gr-repo-labels>
      </div>
    `;
  }

  private renderServerInfo() {
    if (this.view !== GerritView.ADMIN) return nothing;
    if (this.adminViewState?.adminView !== AdminChildView.SERVER_INFO)
      return nothing;

    return html`
      <div class="main table">
        <gr-server-info class="table"></gr-server-info>
      </div>
    `;
  }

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

  private hasSlottedRepoHeading(): boolean {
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

  private handleBrowseRepo() {
    if (!this.repoBrowseUrl) return;

    window.open(this.repoBrowseUrl, '_blank', 'noopener,noreferrer');
  }

  private async loadRepoBrowseUrl(repo?: RepoName) {
    this.repoBrowseUrl = undefined;
    if (!repo) return;

    try {
      const [repoInfo, config] = await Promise.all([
        this.restApiService.getRepo(repo),
        this.restApiService.getConfig(),
      ]);

      if (this.repoName !== repo) return;

      this.repoBrowseUrl = getSafeAdminWebLinkUrl(
        computeMainCodeBrowserWeblink(repoInfo?.web_links ?? [], config)?.url
      );
    } catch {
      if (this.repoName === repo) {
        this.repoBrowseUrl = undefined;
      }
    }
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

  private getDetailView() {
    if (this.view === GerritView.REPO) {
      return this.modernLayout
        ? this.repoViewState?.detail ?? RepoDetailView.GENERAL
        : this.repoViewState?.detail;
    }
    if (this.view === GerritView.GROUP) {
      return this.groupViewState?.detail;
    }
    return undefined;
  }

  selectedIsCurrentPage(selected: AdminSubsectionLink) {
    if (this.modernLayout) {
      return (
        !!this.view &&
        selected.parent === (this.repoName ?? this.groupId) &&
        selected.view === this.view &&
        selected.detailType === this.getDetailView()
      );
    } else {
      if (!this.view) return false;
      return (
        selected.parent === (this.repoName ?? this.groupId) &&
        selected.view === this.view &&
        selected.detailType === this.getDetailView()
      );
    }
  }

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

  legacyHandleSubsectionChange(e: ValueChangedEvent<string>) {
    if (!this.subsectionLinks) return;

    // The GrDropdownList items are subsectionLinks, so find(...) always return
    // an item subsectionLinks and never returns undefined
    const selected = this.subsectionLinks.find(
      section => section.value === e.detail.value
    )!;

    // This is when it gets set initially.
    if (this.selectedIsCurrentPage(selected)) return;
    if (selected.url === undefined) return;
    if (this.reloading) return;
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

  legacyNeedsReload(): boolean {
    if (!this.isAdminView()) return false;

    let needsReload = false;
    const newRepoName =
      this.view === GerritView.REPO ? this.repoViewState?.repo : undefined;
    if (newRepoName !== this.repoName) {
      this.repoName = newRepoName;
      // Reloads the admin menu.
      needsReload = true;
    }
    const newGroupId =
      this.view === GerritView.GROUP ? this.groupViewState?.groupId : undefined;
    if (newGroupId !== this.groupId) {
      this.groupId = newGroupId;
      // Reloads the admin menu.
      needsReload = true;
    }
    if (
      this.breadcrumbParentName &&
      (this.view !== GerritView.GROUP || !this.groupViewState?.groupId) &&
      (this.view !== GerritView.REPO || !this.repoViewState?.repo)
    ) {
      needsReload = true;
    }

    return needsReload;
  }

  computeLinkURL(link?: NavLink | SubsectionInterface) {
    return this.modernLayout
      ? link?.view === undefined
        ? getSafeAdminWebLinkUrl(link?.url) ?? ''
        : link.url || ''
      : link?.url || '';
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

  private legacyComputeSelectedClass(
    itemView?: GerritView | AdminChildView,
    detailType?: GroupDetailView | RepoDetailView
  ) {
    if (!this.view) return '';
    // Group view state is structured differently than admin view state. Compute
    // selected differently for groups.
    // TODO(wyatta): Simplify this when all routes work like group view state.
    if (this.view === GerritView.GROUP && itemView === GerritView.GROUP) {
      if (!this.groupViewState?.detail && !detailType) {
        return 'selected';
      }
      if (this.groupViewState?.detail === detailType) {
        return 'selected';
      }
      return '';
    }

    if (this.view === GerritView.REPO && itemView === GerritView.REPO) {
      if (!this.repoViewState?.detail && !detailType) {
        return 'selected';
      }
      if (this.repoViewState?.detail === detailType) {
        return 'selected';
      }
      return '';
    }
    return this.view === GerritView.ADMIN &&
      itemView === this.adminViewState?.adminView
      ? 'selected'
      : '';
  }

  private updateMobileTabs() {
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
    if (this.tabScrollRestorePending || selectionChanged) {
      void this.scrollActiveTabIntoView();
    }

    this.updateTabScrollState();
  }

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

    const selection = this.getTabSelection();
    if (strip instanceof MdTabs) {
      await strip.updateComplete;
      await Promise.all(strip.tabs.map(tab => tab.updateComplete));
    }

    if (
      !this.isConnected ||
      viewport !== this.tabViewport ||
      strip !== this.tabStrip ||
      selection !== this.getTabSelection()
    ) {
      return;
    }

    if (!viewport.clientWidth) return;

    // Wait until the Material tabs have rendered.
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

  async reload() {
    try {
      this.reloading = true;
      this.closeMore();
      // There is async barrier inside reload function, we need to clear
      // subsectionLinks now, because the element might render while waiting for
      // RestApi responses breaking the invariant that this.view is part of
      // subsectionLinks if non-empty.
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
        () =>
          this.getPluginLoader()
            .jsApiService.getAdminMenuLinks()
            .flatMap(link => {
              const url = getSafeAdminWebLinkUrl(link.url);
              return url ? [{...link, url}] : [];
            }),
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

  async legacyReload() {
    try {
      this.reloading = true;
      // There is async barrier inside reload function, we need to clear
      // subsectionLinks now, because the element might render while waiting for
      // RestApi responses breaking the invariant that this.view is part of
      // subsectionLinks if non-empty.
      this.subsectionLinks = [];
      const promises: [Promise<AccountDetailInfo | undefined>, Promise<void>] =
        [
          this.restApiService.getAccount(),
          this.getPluginLoader().awaitPluginsLoaded(),
        ];
      const result = await Promise.all(promises);
      const account = result[0];
      if (account) {
        const capabilities = await this.restApiService.getAccountCapabilities([
          'deleteGroup',
        ]);
        this.canDeleteCapability = !!capabilities?.deleteGroup;
      }
      let options: AdminNavLinksOption | undefined = undefined;
      if (this.repoName) {
        options = {repoName: this.repoName};
      } else if (this.groupId) {
        const isAdmin = await this.restApiService.getIsAdmin();
        const isOwner = await this.restApiService.getIsGroupOwner(
          this.groupName
        );
        options = {
          groupId: this.groupId,
          groupName: this.groupName,
          groupIsInternal: this.groupIsInternal,
          isAdmin,
          groupOwner: isOwner,
        };
      }

      const res = await getAdminLinks(
        account,
        () =>
          this.restApiService.getAccountCapabilities().then(capabilities => {
            if (!capabilities) {
              throw new Error('getAccountCapabilities returns undefined');
            }
            return capabilities;
          }),
        () => this.getPluginLoader().jsApiService.getAdminMenuLinks(),
        options
      );
      this.filteredLinks = res.links;
      this.breadcrumbParentName = res.expandedSection
        ? res.expandedSection.name
        : '';

      if (!res.expandedSection) {
        return;
      }
      this.subsectionLinks = [res.expandedSection]
        .concat(res.expandedSection.children ?? [])
        .map(section => {
          return {
            text: !section.detailType ? 'Home' : section.name,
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

  async computeGroupName() {
    const groupId = this.groupId;
    if (!groupId) return;

    const group = await this.restApiService.getGroupConfig(groupId);
    if (!group?.name || this.groupId !== groupId) return;

    this.groupName = group.name;
    this.groupIsInternal = INTERNAL_GROUP_REGEX.test(group.id);

    await this.reload();
  }

  async legacyComputeGroupName() {
    if (!this.groupId) return;

    const group = await this.restApiService.getGroupConfig(this.groupId);
    if (!group || !group.name) {
      return;
    }

    this.groupName = group.name;
    this.groupIsInternal = !!group.id.match(INTERNAL_GROUP_REGEX);
    await this.legacyReload();
  }

  private async updateGroupName(e: CustomEvent<GroupNameChangedDetail>) {
    this.groupName = e.detail.name;
    if (this.modernLayout) {
      await this.reload();
    } else {
      await this.legacyReload();
    }
  }

  private computeSelectValue() {
    return `${this.view}${this.getDetailView() ?? ''}`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gr-admin-view': GrAdminView;
  }
}
