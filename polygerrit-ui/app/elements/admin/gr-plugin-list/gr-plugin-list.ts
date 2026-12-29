/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {
  pluginListLegacyStyles,
  pluginListStyles,
} from './gr-plugin-list-styles';
import {ViewportLayoutController} from '../../lit/viewport-layout-controller';
import '../../shared/gr-icon/gr-icon';
import '../../shared/gr-list-view/gr-list-view';
import {PluginInfo} from '../../../types/common';
import {firePageError, fireTitleChange} from '../../../utils/event-util';
import {getAppContext} from '../../../services/app-context';
import {ErrorCallback} from '../../../api/rest';
import {encodeURL, getBaseUrl} from '../../../utils/url-util';
import {sharedStyles} from '../../../styles/shared-styles';
import {html, LitElement, nothing, PropertyValues} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {
  AdminChildView,
  AdminViewState,
  createAdminUrl,
} from '../../../models/views/admin';
import {tableStyles} from '../../../styles/gr-table-styles';
import {KnownExperimentId} from '../../../services/flags/flags';

// Exported for tests
export interface PluginInfoWithName extends PluginInfo {
  name: string;
}

@customElement('gr-plugin-list')
export class GrPluginList extends LitElement {
  /**
   * URL params passed from the router.
   */
  @property({type: Object})
  params?: AdminViewState;

  /**
   * Offset of currently visible query results.
   */
  @state() offset = 0;

  @state() plugins?: PluginInfoWithName[];

  @state() pluginsPerPage = 25;

  @state() loading = true;

  @state() filter = '';

  private pluginsRequestId = 0;

  private readonly restApiService = getAppContext().restApiService;

  private get modernLayout() {
    return getAppContext().flagsService.isEnabled(
      KnownExperimentId.ADMIN_MODERN_LAYOUT
    );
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
      pluginListLegacyStyles,
      pluginListStyles,
    ];
  }

  override connectedCallback() {
    this.toggleAttribute('modern-layout', this.modernLayout);
    super.connectedCallback();

    fireTitleChange('Plugins');
  }

  override disconnectedCallback() {
    ++this.pluginsRequestId;
    super.disconnectedCallback();
  }

  override willUpdate(changedProperties: PropertyValues) {
    if (changedProperties.has('params')) {
      this.paramsChanged();
    }
  }

  override render() {
    return this.modernLayout
      ? this.renderModernLayout()
      : this.renderLegacyLayout();
  }

  private renderModernLayout() {
    return html`
      <gr-list-view
        ?modern-layout=${this.modernLayout}
        .filterPlaceholder=${'Filter plugins'}
        .filter=${this.filter}
        .itemsPerPage=${this.pluginsPerPage}
        .items=${this.plugins}
        .loading=${this.loading}
        .offset=${this.offset}
        .path=${createAdminUrl({
          adminView: AdminChildView.PLUGINS,
        })}
      >
        ${this.renderHeading()}

        <slot name="admin-tabs" slot="after-heading"></slot>

        ${this.renderTable()}
      </gr-list-view>
    `;
  }

  private renderLegacyLayout() {
    return html`
      <gr-list-view
        .filter=${this.filter}
        .itemsPerPage=${this.pluginsPerPage}
        .items=${this.plugins}
        .loading=${this.loading}
        .offset=${this.offset}
        .path=${createAdminUrl({adminView: AdminChildView.PLUGINS})}
      >
        <table id="list" class="genericList">
          <tbody>
            <tr class="headerRow">
              <th class="name topHeader">Plugin Name</th>
              <th class="version topHeader">Version</th>
              <th class="apiVersion topHeader">API Version</th>
              <th class="status topHeader">Status</th>
            </tr>
            ${this.legacyRenderLoading()}
          </tbody>
          ${this.legacyRenderPluginListsTable()}
        </table>
      </gr-list-view>
    `;
  }

  private renderHeading() {
    return html`
      <div class="pageHeading" slot="heading">
        <gr-icon icon="extension" aria-hidden="true"></gr-icon>

        <h1>Plugins</h1>

        <p>Browse installed plugins and their versions.</p>
      </div>
    `;
  }

  private renderTable() {
    return html`
      <table
        id="list"
        class="genericList"
        role="table"
        aria-label="Plugins"
        aria-busy=${this.loading ? 'true' : 'false'}
      >
        <thead role="rowgroup">
          <tr class="headerRow" role="row">
            <th class="name topHeader" scope="col" role="columnheader">
              Plugin name
            </th>

            <th class="version topHeader" scope="col" role="columnheader">
              Version
            </th>

            <th class="apiVersion topHeader" scope="col" role="columnheader">
              API version
            </th>

            <th class="status topHeader" scope="col" role="columnheader">
              Status
            </th>
          </tr>
        </thead>

        ${this.renderLoading()} ${this.renderPluginListsTable()}
      </table>
    `;
  }

  private renderLoading() {
    if (!this.loading) return nothing;

    return html`
      <tbody role="rowgroup">
        <tr id="loading" class="loadingMsg loading" role="row">
          <td colspan="4" role="cell">Loading...</td>
        </tr>
      </tbody>
    `;
  }

  private legacyRenderLoading() {
    if (!this.loading) return;

    return html`
      <tr id="loading" class="loadingMsg loading">
        <td>Loading...</td>
      </tr>
    `;
  }

  private renderPluginListsTable() {
    if (this.loading) return nothing;

    return html`
      <tbody role="rowgroup">
        ${this.plugins
          ?.slice(0, this.pluginsPerPage)
          .map(plugin => this.renderPluginList(plugin))}
        ${!this.plugins?.length
          ? html`
              <tr class="emptyRow" role="row">
                <td colspan="4" role="cell">No matching plugins found.</td>
              </tr>
            `
          : nothing}
      </tbody>
    `;
  }

  private legacyRenderPluginListsTable() {
    if (this.loading) return;

    return html`
      <tbody>
        ${this.plugins
          ?.slice(0, this.pluginsPerPage)
          .map(plugin => this.legacyRenderPluginList(plugin))}
      </tbody>
    `;
  }

  private renderPluginList(plugin: PluginInfoWithName) {
    return html`
      <tr class="table ${plugin.index_url ? 'linked' : ''}" role="row">
        <td class="name" role="cell">
          <gr-icon
            class="pluginIcon"
            icon="extension"
            aria-hidden="true"
          ></gr-icon>
          ${this.renderPluginName(plugin)}
        </td>

        <td class="version" role="cell">
          ${this.renderVersion('Version', plugin.version)}
        </td>

        <td class="apiVersion" role="cell">
          ${this.renderVersion('API version', plugin.api_version)}
        </td>

        <td class="status" role="cell">${this.renderPluginStatus(plugin)}</td>
      </tr>
    `;
  }

  private legacyRenderPluginList(plugin: PluginInfoWithName) {
    return html`
      <tr class="table">
        <td class="name">
          ${plugin.index_url
            ? html`<a href=${this.computePluginUrl(plugin.index_url)}
                >${plugin.id}</a
              >`
            : plugin.id}
        </td>
        <td class="version">
          ${plugin.version
            ? plugin.version
            : html`<span class="placeholder">--</span>`}
        </td>
        <td class="apiVersion">
          ${plugin.api_version
            ? plugin.api_version
            : html`<span class="placeholder">--</span>`}
        </td>
        <td class="status">
          ${plugin.disabled === true ? 'Disabled' : 'Enabled'}
        </td>
      </tr>
    `;
  }

  private renderPluginName(plugin: PluginInfoWithName) {
    const name = plugin.id || plugin.name;

    if (!plugin.index_url) {
      return html` <span class="pluginName">${name}</span> `;
    }

    return html`
      <a class="pluginName" href=${this.computePluginUrl(plugin.index_url)}>
        ${name}

        <gr-icon
          class="pluginChevron"
          icon="chevron_right"
          aria-hidden="true"
        ></gr-icon>
      </a>
    `;
  }

  private renderVersion(label: string, version?: string) {
    return html`
      <span class="fieldLabel" aria-hidden="true"> ${label} </span>

      <span class="versionValue">
        ${version || html`<span class="placeholder">—</span>`}
      </span>
    `;
  }

  private renderPluginStatus(plugin: PluginInfoWithName) {
    return plugin.disabled === true
      ? html`
          <span class="adminStatus pluginStatus disabled" data-tone="neutral">
            <gr-icon
              class="adminStatusIcon"
              icon="close"
              aria-hidden="true"
            ></gr-icon>
            Disabled
          </span>
        `
      : html`
          <span class="adminStatus pluginStatus enabled" data-tone="positive">
            <gr-icon
              class="adminStatusIcon"
              icon="check"
              aria-hidden="true"
            ></gr-icon>
            Enabled
          </span>
        `;
  }

  // private but used in test
  paramsChanged() {
    this.loading = true;
    this.filter = this.params?.filter ?? '';
    this.offset = Number(this.params?.offset ?? 0);
    return this.getPlugins(this.filter, this.pluginsPerPage, this.offset);
  }

  private getPlugins(filter: string, pluginsPerPage: number, offset?: number) {
    const requestId = ++this.pluginsRequestId;
    if (this.modernLayout) {
      this.plugins = [];
      this.loading = true;
    }
    const errFn: ErrorCallback = response => {
      if (requestId === this.pluginsRequestId) {
        firePageError(response);
      }
    };
    return this.restApiService
      .getPlugins(filter, pluginsPerPage, offset, errFn)
      .then(plugins => {
        /*
         * Ignore outdated responses when the user changes
         * the search filter or navigates to another page.
         */
        if (requestId !== this.pluginsRequestId) return;
        if (!plugins) {
          this.plugins = [];
          return;
        }
        this.plugins = Object.keys(plugins).map(key => {
          return {
            ...plugins[key],
            name: key,
          };
        });
      })
      .finally(() => {
        if (requestId === this.pluginsRequestId) {
          this.loading = false;
        }
      });
  }

  private computePluginUrl(id: string) {
    return getBaseUrl() + '/' + encodeURL(id);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gr-plugin-list': GrPluginList;
  }
}
