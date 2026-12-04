/**
 * @license
 * Copyright 2018 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../shared/gr-icon/gr-icon';
import '../../shared/gr-button/gr-button';
import {navigationToken} from '../../core/gr-navigation/gr-navigation';
import {resolve} from '../../../models/dependency';
import '../../shared/gr-list-view/gr-list-view';
import {ListLayoutController} from '../../shared/gr-list-view/gr-list-view';
import {DashboardId, DashboardInfo, RepoName} from '../../../types/common';
import {firePageError} from '../../../utils/event-util';
import {getAppContext} from '../../../services/app-context';
import {ErrorCallback} from '../../../api/rest';
import {sharedStyles} from '../../../styles/shared-styles';
import {materialStyles} from '../../../styles/gr-material-styles';
import {css, html, LitElement, nothing, PropertyValues} from 'lit';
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

interface DashboardRef {
  section: string;
  dashboards: DashboardInfo[];
}

@customElement('gr-repo-dashboards')
export class GrRepoDashboards extends LitElement {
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

  private readonly getNavigation = resolve(this, navigationToken);

  constructor() {
    super();
    new ListLayoutController(this);
  }

  static override get styles() {
    return [
      sharedStyles,
      materialStyles,
      css`
        :host {
          --dashboard-inline-padding: 12px;
          --repo-list-inline-padding: var(--dashboard-inline-padding);
          --list-create-container-display: none;
          --dashboard-surface: var(--background-color-primary);
          --dashboard-divider: var(--border-color);
          --dashboard-header: color-mix(
            in srgb,
            var(--dashboard-surface) 94%,
            var(--primary-text-color)
          );
          --dashboard-shadow: 0 1px 3px
            color-mix(in srgb, var(--primary-text-color) 12%, transparent);
          box-sizing: border-box;
          display: block;
          min-width: 0;
          max-width: 100%;
          padding: 0 var(--dashboard-inline-padding) 16px;
        }
        .pageHeading {
          display: var(--admin-detail-heading-display, grid);
          grid-template-columns: auto minmax(0, 1fr);
          align-items: start;
          gap: 4px 12px;
          min-width: 0;
        }
        .pageHeading gr-icon {
          --gr-icon-size: 28px;
          grid-column: 1;
          grid-row: 1;
          margin-block-start: 3px;
          color: var(--primary-text-color);
        }
        .pageHeading h1,
        .pageHeading p {
          grid-column: 2;
          margin: 0;
          min-width: 0;
        }
        .pageHeading h1 {
          grid-row: 1;
          font-size: 26px;
          line-height: 34px;
          font-weight: var(--font-weight-bold, 700);
        }
        .pageHeading p {
          grid-row: 2;
          font-size: 14px;
          line-height: 20px;
          color: var(--deemphasized-text-color);
        }
        .resultsSummary {
          color: var(--deemphasized-text-color);
          font-size: 14px;
          line-height: 20px;
          margin: 0 0 16px;
        }
        #list {
          display: grid;
          gap: var(--list-card-gap);
          min-width: 0;
        }
        .dashboardGroup,
        .message {
          background: var(--dashboard-surface);
          border: 1px solid var(--dashboard-divider);
          border-radius: 12px;
          box-shadow: var(--dashboard-shadow);
          min-width: 0;
        }
        .groupHeader {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: var(--list-card-header-padding);
          background: var(--dashboard-header);
          border-radius: 11px 11px 0 0;
          border-block-end: 1px solid var(--dashboard-divider);
          min-width: 0;
        }
        .groupHeader > gr-icon {
          --gr-icon-size: 24px;
          --gr-icon-color: var(--primary-text-color);
          flex: 0 0 auto;
        }
        .groupName {
          flex: 1 1 0;
          min-width: 0;
        }
        .groupName h2 {
          font-size: 16px;
          line-height: 24px;
          font-weight: var(--font-weight-bold, 700);
          margin: 0;
          overflow-wrap: anywhere;
        }
        .referencePath {
          color: var(--deemphasized-text-color);
          font-size: 12px;
          line-height: 18px;
          overflow-wrap: anywhere;
        }
        .groupCount {
          color: var(--deemphasized-text-color);
          font-size: 13px;
          flex: 0 0 auto;
          white-space: nowrap;
        }
        .dashboardRow {
          display: grid;
          grid-template-columns: auto minmax(0, 1fr) auto;
          align-items: center;
          gap: 12px;
          padding: var(--list-card-body-padding);
          min-width: 0;
        }
        .dashboardRow + .dashboardRow {
          border-block-start: 1px solid var(--dashboard-divider);
        }
        .dashboardIcon {
          --gr-icon-size: 24px;
          --gr-icon-color: var(--primary-text-color);
          align-self: start;
          margin-block-start: 2px;
        }
        .dashboardDetails {
          display: grid;
          gap: 5px;
          min-width: 0;
        }
        .dashboardTitle {
          font-size: 16px;
          line-height: 22px;
          font-weight: var(--font-weight-bold, 700);
          margin: 0;
          overflow-wrap: anywhere;
        }
        .dashboardTitleLink,
        .dashboardTitleLink:visited {
          color: var(--primary-text-color);
          text-decoration: none;
          overflow-wrap: anywhere;
        }
        .dashboardTitleLink:hover {
          color: var(--primary-text-color);
          text-decoration: underline;
        }
        .dashboardTitleLink:focus-visible {
          outline: 2px solid var(--link-color);
          outline-offset: 3px;
          border-radius: 2px;
          text-decoration: underline;
        }
        .dashboardPath,
        .inheritedFrom {
          display: flex;
          align-items: flex-start;
          flex-wrap: wrap;
          gap: 6px;
          color: var(--deemphasized-text-color);
          font-size: 13px;
          line-height: 20px;
          min-width: 0;
        }
        .dashboardPath gr-icon,
        .repoLink gr-icon,
        .defaultStatus gr-icon {
          --gr-icon-size: 16px;
          --gr-icon-color: currentColor;
          flex: 0 0 auto;
          margin-block-start: 2px;
        }
        .dashboardPath span,
        .repoLink span {
          min-width: 0;
          overflow-wrap: anywhere;
        }
        .dashboardDescription {
          font-size: 14px;
          line-height: 21px;
          color: var(--deemphasized-text-color);
          margin: 0;
          overflow-wrap: anywhere;
          white-space: pre-wrap;
        }
        .repoLink {
          display: inline-flex;
          flex: 0 1 auto;
          align-items: flex-start;
          gap: 6px;
          width: fit-content;
          min-width: 0;
          max-width: 100%;
          color: var(--primary-text-color);
          text-decoration: none;
        }
        .repoLink:hover span {
          text-decoration: underline;
        }
        .defaultStatus {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          justify-self: start;
          color: var(--positive-green-text-color, var(--primary-text-color));
          font-size: 12px;
          font-weight: var(--font-weight-medium, 500);
        }
        .viewDashboard {
          --dashboard-button-height: 38px;
          --gr-button-text-color: var(--primary-text-color);
          --gr-button-padding: 0 14px;
          display: inline-flex;
          align-items: stretch;
          justify-content: center;
          box-sizing: border-box;
          min-height: var(--dashboard-button-height);
          min-width: 0;
          max-width: 100%;
          margin: 0;
          border: 1px solid var(--dashboard-divider);
          border-radius: 9px;
          background: var(--dashboard-surface);
          font-size: 13px;
          line-height: 20px;
          white-space: nowrap;
        }
        .viewDashboard::part(md-text-button) {
          --md-text-button-container-shape: 8px;
          --md-text-button-label-text-color: var(--primary-text-color);
          --md-text-button-hover-label-text-color: var(--primary-text-color);
          --md-text-button-focus-label-text-color: var(--primary-text-color);
          --md-text-button-pressed-label-text-color: var(--primary-text-color);
          --md-text-button-hover-state-layer-opacity: 0;
          background: transparent;
          border-radius: 8px;
          box-sizing: border-box;
          flex: 1 1 auto;
          min-height: calc(var(--dashboard-button-height) - 2px);
          width: 100%;
        }
        .viewDashboard:hover {
          border-color: var(--deemphasized-text-color);
        }
        .viewDashboard:hover::part(md-text-button) {
          background: color-mix(
            in srgb,
            var(--primary-text-color) 9%,
            transparent
          );
        }
        .viewDashboard:focus-visible {
          outline: 2px solid var(--link-color);
          outline-offset: 2px;
        }
        .viewDashboardContent {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
        }
        .viewDashboard gr-icon {
          --gr-icon-size: 18px;
          --gr-icon-font-size: 18px;
          --gr-icon-color: var(--primary-text-color);
          color: var(--primary-text-color);
          flex: none;
          width: 18px;
          height: 18px;
        }
        .repoLink:focus-visible {
          outline: 2px solid var(--link-color);
          outline-offset: 3px;
        }
        .message {
          padding: 40px 16px;
          text-align: center;
          color: var(--deemphasized-text-color);
          font-size: 14px;
        }
        .emptyTitle {
          color: var(--primary-text-color);
          font-weight: var(--font-weight-medium, 500);
          margin-block-end: 4px;
        }
        @media screen and (width > 53em) {
          :host {
            --dashboard-inline-padding: 28px;
            padding: 32px var(--dashboard-inline-padding) 24px;
          }
        }
        :host(:not([desktop-layout])) .resultsSummary {
          font-size: 13px;
          margin-block-end: 12px;
        }
        :host(:not([desktop-layout])) .groupHeader {
          padding: var(--list-card-padding);
          gap: 8px;
          flex-wrap: wrap;
        }
        :host(:not([desktop-layout])) .groupHeader > gr-icon {
          --gr-icon-size: 20px;
        }
        :host(:not([desktop-layout])) .groupName {
          flex: 1 1 120px;
        }
        :host(:not([desktop-layout])) .groupCount {
          font-size: 12px;
        }
        :host(:not([desktop-layout])) .dashboardRow {
          grid-template-columns: auto minmax(0, 1fr);
          padding: var(--list-card-padding);
          gap: 6px 8px;
        }
        :host(:not([desktop-layout])) .dashboardDetails {
          gap: 3px;
        }
        :host(:not([desktop-layout])) .dashboardGroup {
          box-shadow: 0 2px 6px
            color-mix(in srgb, var(--primary-text-color) 8%, transparent);
        }

        :host(:not([desktop-layout])) .dashboardIcon {
          --gr-icon-size: 22px;
        }
        :host(:not([desktop-layout])) .viewDashboard {
          grid-column: 1 / -1;
          --dashboard-button-height: 44px;
          width: 100%;
        }
      `,
    ];
  }

  override render() {
    const pageOffset = this.pageOffset;
    return html`
      <gr-list-view
        modern-layout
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

  private renderCards() {
    const groups = this.dashboards;
    const total = this.filteredDashboards.length;
    const refCount = new Set(this.filteredDashboards.map(info => info.ref))
      .size;
    return html`
      ${!this.loading && !this.loadFailed && total
        ? html`<p class="resultsSummary" role="status">
            ${total} ${total === 1 ? 'dashboard' : 'dashboards'} across
            ${refCount} ${refCount === 1 ? 'reference' : 'references'}
          </p>`
        : nothing}
      <div
        id="list"
        aria-label="Repository dashboards"
        aria-busy=${this.loading}
      >
        ${this.loading || this.loadFailed || !groups.length
          ? this.renderMessage()
          : groups.map((group, index) => this.renderGroup(group, index))}
      </div>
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
              ? html`<a class="dashboardTitleLink" href=${href}>${title}</a>`
              : title}
          </h3>
          <div class="dashboardPath">
            <gr-icon icon="description" aria-hidden="true"></gr-icon>
            <span>${name}</span>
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
            ? html`<span class="defaultStatus">
                <gr-icon icon="check" aria-hidden="true"></gr-icon>
                Default dashboard
              </span>`
            : nothing}
        </div>
        ${href
          ? html`<gr-button
              class="viewDashboard"
              link
              touch-target="none"
              aria-label=${`View dashboard ${title} (${info.ref}:${name})`}
              @click=${() => this.getNavigation().setUrl(href)}
            >
              <span class="viewDashboardContent">
                <span>View dashboard</span>
                <gr-icon icon="arrow_forward" aria-hidden="true"></gr-icon>
              </span>
            </gr-button>`
          : nothing}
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

  // Visible dashboard groups, derived after filtering and pagination.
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

  override willUpdate(changedProperties: PropertyValues) {
    if (changedProperties.has('params')) {
      this.paramsChanged();
    }
    if (changedProperties.has('repo')) {
      if (!changedProperties.has('params')) {
        this.filter = '';
        this.offset = 0;
      }
      void this.repoChanged();
    }
  }

  paramsChanged() {
    this.filter = this.params?.filter ?? '';
    const offset = Number(this.params?.offset ?? 0);
    this.offset = Number.isFinite(offset) ? Math.max(0, Math.floor(offset)) : 0;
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

  private getUrl(project?: RepoName, dashboard?: DashboardId) {
    if (!project || !dashboard) return '';
    return createDashboardUrl({project, type: DashboardType.REPO, dashboard});
  }

  private computeInheritedFrom(project: RepoName, definingProject?: RepoName) {
    return project === definingProject ? undefined : definingProject;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gr-repo-dashboards': GrRepoDashboards;
  }
}
