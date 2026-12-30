/**
 * @license
 * Copyright 2018 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {
  repoDashboardsLegacyStyles,
  repoDashboardsStyles,
} from './gr-repo-dashboards-styles';
import {ViewportLayoutController} from '../../lit/viewport-layout-controller';
import '../../shared/gr-icon/gr-icon';
import '../../shared/gr-list-view/gr-list-view';
import {DashboardId, DashboardInfo, RepoName} from '../../../types/common';
import {firePageError} from '../../../utils/event-util';
import {getAppContext} from '../../../services/app-context';
import {ErrorCallback} from '../../../api/rest';
import {materialStyles} from '../../../styles/gr-material-styles';
import {sharedStyles} from '../../../styles/shared-styles';
import {html, LitElement, nothing, PropertyValues} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {
  createDashboardUrl,
  DashboardType,
} from '../../../models/views/dashboard';
import {
  createRepoUrl,
  RepoDetailView,
  RepoViewState,
} from '../../../models/views/repo';
import {tableStyles} from '../../../styles/gr-table-styles';
import {when} from 'lit/directives/when.js';
import {KnownExperimentId} from '../../../services/flags/flags';

interface DashboardRef {
  section: string;
  dashboards: DashboardInfo[];
}

@customElement('gr-repo-dashboards')
export class GrRepoDashboards extends LitElement {
  @state()
  legacyDashboards?: DashboardRef[];

  @property({type: String}) repo?: RepoName;

  @property({type: Object}) params?: RepoViewState;

  @state() loading = true;

  @state() offset = 0;

  @state() filter = '';

  @state() itemsPerPage = 25;

  @state() private allDashboards: DashboardInfo[] = [];

  @state() private loadFailed = false;

  private requestId = 0;

  private readonly restApiService = getAppContext().restApiService;

  private get modernLayout() {
    return getAppContext().flagsService.isEnabled(
      KnownExperimentId.ADMIN_MODERN_LAYOUT
    );
  }

  private get filteredDashboards(): DashboardInfo[] {
    const filter = this.filter.trim().toLowerCase();
    if (!filter) return this.allDashboards;
    return this.allDashboards.filter(info =>
      [
        info.path,
        info.title,
        info.description,
        info.ref,
        `refs/meta/dashboards/${info.ref}`,
        info.defining_project,
        info.id,
      ].some(value => value?.toLowerCase().includes(filter))
    );
  }

  private get pageOffset(): number {
    const lastPage = Math.max(
      0,
      Math.ceil(this.filteredDashboards.length / this.itemsPerPage) - 1
    );
    return (
      Math.min(Math.floor(this.offset / this.itemsPerPage), lastPage) *
      this.itemsPerPage
    );
  }

  get dashboards(): DashboardRef[] {
    const groups = new Map<string, DashboardInfo[]>();
    const offset = this.pageOffset;
    for (const dashboard of this.filteredDashboards.slice(
      offset,
      offset + this.itemsPerPage
    )) {
      const ref = dashboard.ref;
      const group = groups.get(ref);
      if (group) group.push(dashboard);
      else groups.set(ref, [dashboard]);
    }
    return [...groups.entries()]
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([section, dashboards]) => {
        return {section, dashboards};
      });
  }

  constructor() {
    super();
    if (this.modernLayout) {
      new ViewportLayoutController(this);
    }
  }

  static override get styles() {
    return [
      sharedStyles,
      tableStyles,
      repoDashboardsLegacyStyles,
      materialStyles,
      repoDashboardsStyles,
    ];
  }

  override connectedCallback() {
    this.toggleAttribute('modern-layout', this.modernLayout);
    super.connectedCallback();
  }

  override willUpdate(changedProperties: PropertyValues) {
    if (changedProperties.has('params')) {
      if (this.modernLayout) {
        this.paramsChanged();
      } else {
        this.legacyParamsChanged();
      }
    }
    if (this.modernLayout) {
      if (changedProperties.has('repo')) {
        if (!changedProperties.has('params')) {
          this.filter = '';
          this.offset = 0;
        }
        void this.repoChanged();
      }
    }
  }

  override updated(changedProperties: PropertyValues) {
    if (this.modernLayout) {
      super.updated(changedProperties);
    } else {
      if (changedProperties.has('repo')) {
        this.legacyRepoChanged();
      }
    }
  }

  override render() {
    return this.modernLayout
      ? this.renderModernLayout()
      : this.renderLegacyLayout();
  }

  private renderModernLayout() {
    const pageOffset = this.pageOffset;
    return html`
      <gr-list-view
        ?modern-layout=${this.modernLayout}
        separate-cards
        .filterPlaceholder=${'Filter dashboards'}
        .filter=${this.filter}
        .itemsPerPage=${this.itemsPerPage}
        .items=${this.filteredDashboards.slice(
          pageOffset,
          pageOffset + this.itemsPerPage + 1
        )}
        .loading=${this.loading}
        .offset=${pageOffset}
        .path=${createRepoUrl({
          repo: this.repo,
          detail: RepoDetailView.DASHBOARDS,
        })}
      >
        <slot name="admin-heading" slot="mobile-heading"></slot>
        <slot name="admin-tabs" slot="after-heading"></slot>
        <div class="pageHeading" slot="heading">
          <gr-icon icon="dashboard" aria-hidden="true"></gr-icon>
          <h1>Dashboards</h1>
          <p>Browse repository dashboards.</p>
        </div>
        ${this.renderCards()}
      </gr-list-view>
    `;
  }

  private renderLegacyLayout() {
    return html` <gr-list-view
      .filter=${this.filter}
      .itemsPerPage=${this.itemsPerPage}
      .items=${this.legacyDashboards}
      .loading=${this.loading}
      .offset=${this.offset}
      .path=${createRepoUrl({
        repo: this.repo,
        detail: RepoDetailView.DASHBOARDS,
      })}
    >
      <table id="list" class="genericList">
        <tbody id="dashboards">
          <tr class="headerRow">
            <th class="topHeader">Dashboard name</th>
            <th class="topHeader">Dashboard title</th>
            <th class="topHeader">Dashboard description</th>
            <th class="topHeader">Inherited from</th>
            <th class="topHeader">Default</th>
          </tr>
          ${when(
            this.loading,
            () => html`<tr id="loadingContainer">
              <td>Loading...</td>
            </tr>`,
            () => html`
              ${(this.legacyDashboards ?? []).map(
                item => html`
                  <tr class="groupHeader">
                    <td colspan="5">${item.section}</td>
                  </tr>
                  ${(item.dashboards ?? []).map(
                    info => html`
                      <tr class="table">
                        <td class="name">
                          <a href=${this.getUrl(info.project, info.id)}
                            >${info.path}</a
                          >
                        </td>
                        <td class="title">${info.title}</td>
                        <td class="desc">${info.description}</td>
                        <td class="inherited">
                          ${this.legacyComputeInheritedFrom(
                            info.project,
                            info.defining_project
                          )}
                        </td>
                        <td class="default">
                          ${this.computeIsDefault(info.is_default)}
                        </td>
                      </tr>
                    `
                  )}
                `
              )}
            `
          )}
        </tbody>
      </table>
    </gr-list-view>`;
  }

  private renderCards() {
    const groups = this.dashboards;
    const total = this.filteredDashboards.length;
    const refCount = new Set(this.filteredDashboards.map(info => info.ref))
      .size;
    return html`
      ${!this.loading && !this.loadFailed && total
        ? html`<div class="resultsBar" role="status">
            <p class="resultsSummary">
              ${total} ${total === 1 ? 'dashboard' : 'dashboards'} across
              ${refCount} ${refCount === 1 ? 'reference' : 'references'}
            </p>
            <span class="resultsRange">
              ${this.pageOffset + 1}–${Math.min(
                this.pageOffset + this.itemsPerPage,
                total
              )}
              of ${total}
            </span>
          </div>`
        : nothing}
      ${!this.loading && !this.loadFailed && groups.length
        ? this.renderDesktopTable(groups)
        : nothing}
      <div
        id="list"
        class=${!this.loading && !this.loadFailed && groups.length
          ? 'hasRows'
          : ''}
        aria-label="Repository dashboards"
        aria-busy=${this.loading}
      >
        ${this.loading || this.loadFailed || !groups.length
          ? this.renderMessage()
          : groups.map((group, index) => this.renderGroup(group, index))}
      </div>
    `;
  }

  private renderDesktopTable(groups: DashboardRef[]) {
    return html`
      <div class="desktopTable">
        <table aria-label="Repository dashboards">
          <colgroup>
            <col class="nameColumn" />
            <col class="titleColumn" />
            <col class="descriptionColumn" />
            <col class="projectColumn" />
            <col class="defaultColumn" />
          </colgroup>
          <thead>
            <tr>
              <th scope="col">Dashboard name</th>
              <th scope="col">Dashboard title</th>
              <th scope="col">Dashboard description</th>
              <th scope="col">Inherited from</th>
              <th scope="col">Default</th>
            </tr>
          </thead>
          ${groups.map(group => {
            const count = group.dashboards.length;
            const total = this.filteredDashboards.filter(
              info => info.ref === group.section
            ).length;
            return html`
              <tbody>
                <tr class="referenceRow">
                  <th colspan="5" scope="rowgroup">
                    <div class="groupHeader">
                      <gr-icon icon="account_tree" aria-hidden="true"></gr-icon>
                      <div class="groupName">
                        <strong>${group.section}</strong>
                        <div class="tableReferencePath">
                          refs/meta/dashboards/${group.section}
                        </div>
                      </div>
                      <span class="tableGroupCount">
                        ${count === total ? count : `${count} of ${total}`}
                        ${total === 1 ? 'dashboard' : 'dashboards'}
                      </span>
                    </div>
                  </th>
                </tr>
                ${group.dashboards.map(info => this.renderDesktopRow(info))}
              </tbody>
            `;
          })}
        </table>
      </div>
    `;
  }

  private renderDesktopRow(info: DashboardInfo) {
    const name = info.path || info.id;
    const href = this.getUrl(info.project, info.id);
    const inheritedFrom = this.computeInheritedFrom(
      info.project,
      info.defining_project
    );
    return html`
      <tr class="tableDashboard">
        <td>
          <div class="tableDashboardName">
            <gr-icon icon="dashboard" aria-hidden="true"></gr-icon>
            ${href ? html`<a href=${href}>${name}</a>` : name}
          </div>
        </td>
        <td class="tableTitle">${info.title || name}</td>
        <td>${info.description || '—'}</td>
        <td>
          ${inheritedFrom
            ? html`<a href=${createRepoUrl({repo: inheritedFrom})}
                >${inheritedFrom}</a
              >`
            : '—'}
        </td>
        <td class="tableDefault">
          ${info.is_default
            ? html`<span
                class="adminStatus adminStatusIconOnly tableDefaultStatus"
                data-tone="positive"
                role="img"
                aria-label="Default dashboard"
              >
                <gr-icon
                  class="adminStatusIcon"
                  icon="check"
                  aria-hidden="true"
                ></gr-icon>
              </span>`
            : '—'}
        </td>
      </tr>
    `;
  }

  private renderGroup(group: DashboardRef, index: number) {
    const count = group.dashboards.length;
    const total = this.filteredDashboards.filter(
      info => info.ref === group.section
    ).length;
    const headingId = `dashboard-ref-${index}`;
    return html`
      <section class="dashboardGroup" aria-labelledby=${headingId}>
        <header class="groupHeader">
          <gr-icon icon="account_tree" aria-hidden="true"></gr-icon>
          <div class="groupName">
            <h2 id=${headingId}>${group.section}</h2>
            <div class="referencePath">
              refs/meta/dashboards/${group.section}
            </div>
          </div>
          <span class="groupCount">
            ${count === total ? count : `${count} of ${total}`}
            ${total === 1 ? 'dashboard' : 'dashboards'}
          </span>
        </header>
        ${group.dashboards.map(info => this.renderDashboard(info))}
      </section>
    `;
  }

  private renderDashboard(info: DashboardInfo) {
    const name = info.path || info.id;
    const title = info.title || name;
    const inheritedFrom = this.computeInheritedFrom(
      info.project,
      info.defining_project
    );
    const href = this.getUrl(info.project, info.id);
    return html`
      <article class="dashboardRow">
        <gr-icon
          class="dashboardIcon"
          icon="dashboard"
          aria-hidden="true"
        ></gr-icon>
        <div class="dashboardDetails">
          <h3 class="dashboardTitle">
            ${href
              ? html`<a class="dashboardTitleLink" href=${href}
                  >${title}<gr-icon
                    icon="chevron_right"
                    aria-hidden="true"
                  ></gr-icon
                ></a>`
              : title}
          </h3>
          <div class="dashboardPath">
            ${href
              ? html`<a href=${href}><span>${name}</span></a>`
              : html`<span>${name}</span>`}
          </div>
          ${info.description
            ? html`<p class="dashboardDescription">${info.description}</p>`
            : nothing}
          ${inheritedFrom
            ? html`<div class="inheritedFrom">
                <span>Inherited from</span>
                <a
                  class="repoLink"
                  href=${createRepoUrl({repo: inheritedFrom})}
                >
                  <gr-icon icon="folder" aria-hidden="true"></gr-icon>
                  <span>${inheritedFrom}</span>
                </a>
              </div>`
            : nothing}
          ${info.is_default
            ? html`<span class="adminStatus defaultStatus" data-tone="positive">
                <gr-icon
                  class="adminStatusIcon"
                  icon="check"
                  aria-hidden="true"
                ></gr-icon>
                Default dashboard
              </span>`
            : nothing}
        </div>
      </article>
    `;
  }

  private renderMessage() {
    if (this.loading) {
      return html`<div id="loadingContainer" class="message" role="status">
        Loading dashboards…
      </div>`;
    }
    return html`<div class="message" role="status">
      <div class="emptyTitle">
        ${this.loadFailed
          ? 'Unable to load dashboards'
          : this.filter.trim()
          ? 'No matching dashboards'
          : 'No dashboards'}
      </div>
      ${this.loadFailed
        ? 'Reload the page to try again.'
        : this.filter.trim()
        ? 'Try a different search term or clear the filter.'
        : 'This repository has no dashboards.'}
    </div>`;
  }

  paramsChanged() {
    this.filter = this.params?.filter ?? '';
    const offset = Number(this.params?.offset ?? 0);
    this.offset = Number.isFinite(offset) ? Math.max(0, Math.floor(offset)) : 0;
  }

  async legacyParamsChanged() {
    const params = this.params;
    this.loading = true;
    this.filter = params?.filter ?? '';
    this.offset = Number(params?.offset ?? 0);

    await this.legacyRepoChanged(this.filter, this.offset);
  }

  private async repoChanged() {
    const repo = this.repo;
    const requestId = ++this.requestId;
    this.loading = true;
    this.loadFailed = false;
    this.allDashboards = [];
    if (!repo) {
      this.loading = false;
      return;
    }
    const errFn: ErrorCallback = response => {
      if (requestId !== this.requestId) return;
      this.loadFailed = true;
      firePageError(response);
    };
    try {
      const response = await this.restApiService.getRepoDashboards(repo, errFn);
      if (requestId !== this.requestId) return;
      if (!response) {
        this.loadFailed = true;
        return;
      }
      this.allDashboards = response
        .flat()
        .sort((a, b) =>
          a.ref < b.ref
            ? -1
            : a.ref > b.ref
            ? 1
            : a.id < b.id
            ? -1
            : a.id > b.id
            ? 1
            : 0
        );
    } catch {
      if (requestId === this.requestId) this.loadFailed = true;
    } finally {
      if (requestId === this.requestId) this.loading = false;
    }
  }

  private legacyRepoChanged(filter?: string, offset?: number) {
    const repo = this.repo;
    this.loading = true;

    if (!repo) {
      return Promise.resolve();
    }

    const errFn: ErrorCallback = response => {
      firePageError(response);
    };

    return this.restApiService
      .getRepoDashboards(repo, errFn)
      .then((res?: DashboardInfo[]) => {
        if (!res) {
          return;
        }

        let dashboards = res.concat
          .apply([], res)
          .sort((a, b) => (a.id < b.id ? -1 : 1));

        dashboards = dashboards
          .filter(item =>
            filter === undefined
              ? true
              : item.path.toLowerCase().includes(filter.toLowerCase())
          )
          .slice(offset ?? 0, (offset ?? 0) + this.itemsPerPage);

        const dashboardsByRef: Record<string, DashboardInfo[]> = {};
        dashboards.forEach(d => {
          if (!dashboardsByRef[d.ref]) {
            dashboardsByRef[d.ref] = [];
          }
          dashboardsByRef[d.ref].push(d);
        });

        const dashboardBuilder: DashboardRef[] = [];
        Object.keys(dashboardsByRef)
          .sort()
          .forEach(ref => {
            dashboardBuilder.push({
              section: ref,
              dashboards: dashboardsByRef[ref],
            });
          });

        this.legacyDashboards = dashboardBuilder;
        this.loading = false;
      });
  }

  private getUrl(project?: RepoName, dashboard?: DashboardId) {
    if (!project || !dashboard) return '';
    return createDashboardUrl({project, type: DashboardType.REPO, dashboard});
  }

  private computeInheritedFrom(project: RepoName, definingProject?: RepoName) {
    return project === definingProject ? undefined : definingProject;
  }

  private legacyComputeInheritedFrom(
    project: RepoName,
    definingProject: RepoName
  ) {
    return project === definingProject ? '' : definingProject;
  }

  private computeIsDefault(isDefault?: boolean) {
    return isDefault ? '✓' : '';
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gr-repo-dashboards': GrRepoDashboards;
  }
}
