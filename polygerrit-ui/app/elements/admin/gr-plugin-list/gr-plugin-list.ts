/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../shared/gr-icon/gr-icon';
import '../../shared/gr-list-view/gr-list-view';
import {ListLayoutController} from '../../shared/gr-list-view/gr-list-view';
import {PluginInfo} from '../../../types/common';
import {firePageError, fireTitleChange} from '../../../utils/event-util';
import {getAppContext} from '../../../services/app-context';
import {ErrorCallback} from '../../../api/rest';
import {encodeURL, getBaseUrl} from '../../../utils/url-util';
import {sharedStyles} from '../../../styles/shared-styles';
import {materialStyles} from '../../../styles/gr-material-styles';
import {css, html, LitElement, nothing, PropertyValues} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {
  AdminChildView,
  AdminViewState,
  createAdminUrl,
} from '../../../models/views/admin';

// Exported for tests.
export interface PluginInfoWithName extends PluginInfo {
  name: string;
}

declare global {
  interface HTMLElementTagNameMap {
    'gr-plugin-list': GrPluginList;
  }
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

  constructor() {
    super();

    new ListLayoutController(this);
  }

  override connectedCallback() {
    super.connectedCallback();

    fireTitleChange('Plugins');
  }

  static override get styles() {
    return [
      materialStyles,
      sharedStyles,
      css`
        :host {
          --plugin-list-inline-padding: 12px;

          /*
           * Shared with gr-list-view to keep the mobile
           * heading and administration tabs aligned.
           */
          --repo-list-inline-padding: var(--plugin-list-inline-padding);

          /*
           * Plugins do not have a global Create button.
           */
          --list-create-container-display: none;

          --plugin-list-surface: var(--background-color-primary);
          --plugin-list-accent: var(--link-color);
          --plugin-list-divider: var(--border-color);
          --plugin-card-radius: 12px;

          --plugin-enabled-color: #318653;
          --plugin-disabled-color: var(--deemphasized-text-color);

          --plugin-list-header-surface: color-mix(
            in srgb,
            var(--plugin-list-surface) 94%,
            var(--primary-text-color)
          );

          --plugin-list-hover-surface: color-mix(
            in srgb,
            var(--plugin-list-surface) 97%,
            var(--primary-text-color)
          );

          --plugin-list-pressed-surface: color-mix(
            in srgb,
            var(--plugin-list-surface) 92%,
            var(--plugin-list-accent)
          );

          --plugin-list-shadow: 0 1px 3px
            color-mix(in srgb, var(--primary-text-color) 12%, transparent);

          box-sizing: border-box;
          display: block;
          max-width: 100%;
          min-width: 0;
          padding: 0 var(--plugin-list-inline-padding) 16px;
        }

        /* Page heading */

        .pageHeading {
          align-items: start;
          display: grid;
          gap: 4px 10px;
          grid-template-columns: auto minmax(0, 1fr);
          min-width: 0;
        }

        .pageHeading > gr-icon {
          --gr-icon-size: 24px;

          color: var(--primary-text-color);
          grid-column: 1;
          grid-row: 1;
          margin-block-start: 3px;
        }

        .pageHeading h1,
        .pageHeading p {
          grid-column: 2;
          margin: 0;
          min-width: 0;
        }

        .pageHeading h1 {
          color: var(--primary-text-color);
          font-size: 24px;
          font-weight: var(--font-weight-bold, 700);
          grid-row: 1;
          line-height: 32px;
        }

        .pageHeading p {
          color: var(--deemphasized-text-color);
          font-size: 13px;
          grid-row: 2;
          line-height: 18px;
        }

        /* Shared listing styles */

        .genericList {
          border-collapse: collapse;
          border-spacing: 0;
          box-sizing: border-box;
          max-width: 100%;
          min-width: 0;
          width: 100%;
        }

        .genericList th,
        .genericList td {
          box-sizing: border-box;
          min-width: 0;
          text-align: start;
          vertical-align: middle;
        }

        /* Plugin name */

        .pluginName {
          color: var(--primary-text-color);
          font-size: 14px;
          font-weight: var(--font-weight-medium);
          line-height: 22px;
          min-width: 0;
          overflow-wrap: anywhere;
          white-space: normal;
          word-break: normal;
        }

        a.pluginName {
          text-decoration: none;
        }

        a.pluginName:hover {
          text-decoration: underline;
        }

        a.pluginName:focus-visible {
          border-radius: 4px;
          outline: 2px solid var(--plugin-list-accent);
          outline-offset: 2px;
        }

        .pluginChevron {
          display: none;
        }

        /* Version information */

        .versionValue {
          color: var(--primary-text-color);
          font-size: 13px;
          line-height: 20px;
          min-width: 0;
          overflow-wrap: anywhere;
          white-space: normal;
          word-break: normal;
        }

        .fieldLabel {
          color: var(--deemphasized-text-color);
          display: none;
          font-size: 12px;
          line-height: 20px;
        }

        .placeholder {
          color: var(--deemphasized-text-color);
        }

        /* Plugin status */

        .pluginStatus {
          --plugin-status-color: var(--plugin-disabled-color);

          align-items: center;
          background-color: color-mix(
            in srgb,
            var(--plugin-status-color) 14%,
            var(--plugin-list-surface)
          );
          border-radius: 999px;
          color: var(--primary-text-color);
          display: inline-flex;
          font-size: 12px;
          font-weight: var(--font-weight-medium);
          gap: 5px;
          line-height: 20px;
          padding: 2px 7px;
          white-space: nowrap;
        }

        .pluginStatus::before {
          background-color: var(--plugin-status-color);
          border-radius: 50%;
          content: '';
          flex: 0 0 auto;
          height: 8px;
          width: 8px;
        }

        .pluginStatus.enabled {
          --plugin-status-color: var(--plugin-enabled-color);
        }

        .pluginStatus.disabled {
          --plugin-status-color: var(--plugin-disabled-color);
        }

        /* Loading and empty states */

        .genericList .loadingMsg td,
        .genericList .emptyRow td {
          color: var(--deemphasized-text-color);
          font-size: 14px;
          padding: 32px 16px;
          text-align: center;
        }

        /*
         * Mobile layout.
         *
         * Use the responsive controller's attributes instead
         * of width-based media queries inside the shadow root.
         */

        :host(:not([desktop-layout])) .genericList,
        :host(:not([desktop-layout])) .genericList tbody {
          background-color: transparent;
          display: block;
          max-width: 100%;
          min-width: 0;
          width: 100%;
        }

        :host(:not([desktop-layout])) .genericList thead {
          display: none;
        }

        /* Mobile plugin cards */

        :host(:not([desktop-layout])) .genericList tr.table {
          background-color: var(--plugin-list-surface);
          border: 1px solid var(--plugin-list-divider);
          border-radius: var(--plugin-card-radius);
          box-shadow: 0 2px 6px
            color-mix(in srgb, var(--primary-text-color) 8%, transparent);
          box-sizing: border-box;
          column-gap: 8px;
          display: grid;
          grid-template-columns: minmax(0, 1fr) auto;
          isolation: isolate;
          margin-block-end: var(--list-card-gap);
          max-width: 100%;
          min-width: 0;
          padding: var(--list-card-padding);
          position: relative;
          row-gap: 2px;
          width: 100%;
        }

        :host(:not([desktop-layout])) .genericList tr.table:last-child {
          margin-block-end: 0;
        }

        /*
         * Reserve space for a navigation chevron only
         * when the plugin has an index URL.
         */
        :host(:not([desktop-layout])) .genericList tr.table.linked {
          cursor: pointer;
          padding-inline-end: 32px;
          transition: background-color 120ms ease, border-color 120ms ease;
        }

        :host(:not([desktop-layout])) .genericList tr.table td {
          border: none;
          display: block;
          max-width: 100%;
          min-width: 0;
          padding: 0;
          text-align: start;
          white-space: normal;
          width: auto;
        }

        /* Mobile plugin name */

        :host(:not([desktop-layout])) .genericList tr.table td.name {
          grid-column: 1;
          grid-row: 1;
          position: static;
        }

        :host(:not([desktop-layout])) .pluginName {
          display: block;
          font-size: 15px;
          line-height: 20px;
          min-width: 0;
          overflow-wrap: anywhere;
          position: static;
        }

        /*
         * Stretch the native plugin link across the card.
         *
         * Plugins without an index URL use a span instead,
         * so they never receive a clickable overlay.
         */
        :host(:not([desktop-layout])) a.pluginName::after {
          border-radius: var(--plugin-card-radius);
          content: '';
          cursor: pointer;
          inset: 0;
          position: absolute;
          z-index: 1;
          -webkit-tap-highlight-color: transparent;
        }

        :host(:not([desktop-layout])) a.pluginName:hover {
          text-decoration: none;
        }

        :host(:not([desktop-layout])) a.pluginName:focus-visible {
          outline: none;
        }

        :host(:not([desktop-layout])) a.pluginName:focus-visible::after {
          outline: 2px solid var(--plugin-list-accent);
          outline-offset: -2px;
        }

        /* Mobile card pressed state */

        :host(:not([desktop-layout]))
          .genericList
          tr.table:has(a.pluginName:active) {
          background-color: var(--plugin-list-pressed-surface);
          border-color: var(--plugin-list-accent);
        }

        /* Mobile status */

        :host(:not([desktop-layout])) .genericList tr.table td.status {
          align-self: start;
          grid-column: 2;
          grid-row: 1;
          justify-self: end;
          padding-block-start: 1px;
        }

        :host(:not([desktop-layout])) .pluginStatus {
          font-size: 11px;
          gap: 5px;
          line-height: 18px;
        }

        :host(:not([desktop-layout])) .pluginStatus::before {
          height: 7px;
          width: 7px;
        }

        /* Mobile version information */

        :host(:not([desktop-layout])) .genericList tr.table td.version,
        :host(:not([desktop-layout])) .genericList tr.table td.apiVersion {
          align-items: start;
          column-gap: 12px;
          display: grid;
          grid-column: 1 / -1;
          grid-template-columns: 84px minmax(0, 1fr);
        }

        :host(:not([desktop-layout])) .genericList tr.table td.version {
          border-block-start: 1px solid var(--plugin-list-divider);
          grid-row: 2;
          margin-block-start: 2px;
          padding-block-start: 4px;
        }

        :host(:not([desktop-layout])) .genericList tr.table td.apiVersion {
          grid-row: 3;
        }

        :host(:not([desktop-layout])) .fieldLabel {
          display: block;
        }

        :host(:not([desktop-layout])) .versionValue {
          font-size: 12px;
          line-height: 18px;
        }

        /* Mobile navigation chevron */

        :host(:not([desktop-layout])) .pluginChevron {
          --gr-icon-size: 20px;

          color: var(--primary-text-color);
          display: block;
          inset-block-start: 50%;
          inset-inline-end: 8px;
          margin: 0;
          pointer-events: none;
          position: absolute;
          transform: translateY(-50%);
          z-index: 2;
        }

        :host(:not([desktop-layout]))
          .genericList
          tr.table:has(a.pluginName:active)
          .pluginChevron {
          color: var(--plugin-list-accent);
        }

        /* Mobile loading and empty states */

        :host(:not([desktop-layout])) .genericList .loadingMsg,
        :host(:not([desktop-layout])) .genericList .emptyRow,
        :host(:not([desktop-layout])) .genericList .loadingMsg td,
        :host(:not([desktop-layout])) .genericList .emptyRow td {
          display: block;
        }

        /* Narrow mobile layout */

        :host([narrow-layout]) {
          --plugin-list-inline-padding: 8px;
        }

        :host([narrow-layout]) .genericList tr.table {
          column-gap: 8px;
          padding: var(--list-card-padding);
        }

        :host([narrow-layout]) .genericList tr.table.linked {
          padding-inline-end: 32px;
        }

        :host([narrow-layout]) .pluginChevron {
          inset-inline-end: 8px;
        }

        :host([narrow-layout]) .genericList tr.table td.version,
        :host([narrow-layout]) .genericList tr.table td.apiVersion {
          column-gap: 8px;
          grid-template-columns: 76px minmax(0, 1fr);
        }

        /*
         * Exceptionally narrow screens.
         *
         * Give long plugin names the full card width and
         * move the status below the name.
         */
        :host([very-narrow-layout]) .genericList tr.table td.name {
          grid-column: 1 / -1;
          grid-row: 1;
        }

        :host([very-narrow-layout]) .genericList tr.table td.status {
          grid-column: 1 / -1;
          grid-row: 2;
          justify-self: start;
        }

        :host([very-narrow-layout]) .genericList tr.table td.version {
          grid-row: 3;
        }

        :host([very-narrow-layout]) .genericList tr.table td.apiVersion {
          grid-row: 4;
        }

        /* Desktop layout */

        :host([desktop-layout]) {
          --plugin-list-inline-padding: 28px;

          padding: 32px var(--plugin-list-inline-padding) 24px;
        }

        /* Desktop heading */

        :host([desktop-layout]) .pageHeading {
          column-gap: var(--spacing-m);
        }

        :host([desktop-layout]) .pageHeading > gr-icon {
          --gr-icon-size: 28px;
        }

        :host([desktop-layout]) .pageHeading h1 {
          font-size: 26px;
          line-height: 34px;
        }

        :host([desktop-layout]) .pageHeading p {
          font-size: 14px;
          line-height: 20px;
        }

        /* Desktop plugin table */

        :host([desktop-layout]) .genericList {
          background-color: var(--plugin-list-surface);
          display: table;
          table-layout: fixed;
        }

        :host([desktop-layout]) .genericList th,
        :host([desktop-layout]) .genericList td {
          padding: var(--list-row-padding);
          text-align: start;
          vertical-align: middle;
        }

        :host([desktop-layout]) .genericList th {
          background-color: var(--plugin-list-header-surface);
          color: var(--primary-text-color);
          font-size: 13px;
          font-weight: var(--font-weight-medium);
          line-height: 20px;
          overflow-wrap: anywhere;
          padding: var(--list-header-padding);
        }

        :host([desktop-layout]) .genericList td {
          border-block-end: 1px solid var(--plugin-list-divider);
          color: var(--primary-text-color);
          font-size: 14px;
          line-height: 20px;
          overflow-wrap: anywhere;
        }

        :host([desktop-layout]) .genericList th.name {
          width: 36%;
        }

        :host([desktop-layout]) .genericList th.version {
          width: 30%;
        }

        :host([desktop-layout]) .genericList th.status {
          width: 120px;
        }

        :host([desktop-layout]) .genericList tr.table:hover {
          background-color: var(--plugin-list-hover-surface);
        }

        /* Compact desktop layout */

        :host([compact-desktop-layout]) {
          --plugin-list-inline-padding: 16px;
        }

        :host([compact-desktop-layout]) .pageHeading h1 {
          font-size: 24px;
        }

        :host([compact-desktop-layout]) .genericList th,
        :host([compact-desktop-layout]) .genericList td {
          padding-inline: 10px;
        }

        :host([compact-desktop-layout]) .genericList th.status {
          width: 100px;
        }

        /*
         * Only apply mobile hover feedback on devices
         * with a mouse or trackpad.
         */
        @media (hover: hover) and (pointer: fine) {
          :host(:not([desktop-layout]))
            .genericList
            tr.table:has(a.pluginName:hover) {
            background-color: var(--plugin-list-hover-surface);
          }

          :host(:not([desktop-layout]))
            .genericList
            tr.table:has(a.pluginName:active) {
            background-color: var(--plugin-list-pressed-surface);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .genericList tr.table {
            transition: none;
          }
        }
      `,
    ];
  }

  override render() {
    return html`
      <gr-list-view
        modern-layout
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

  private renderPluginList(plugin: PluginInfoWithName) {
    return html`
      <tr class="table ${plugin.index_url ? 'linked' : ''}" role="row">
        <td class="name" role="cell">${this.renderPluginName(plugin)}</td>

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
      ? html` <span class="pluginStatus disabled"> Disabled </span> `
      : html` <span class="pluginStatus enabled"> Enabled </span> `;
  }

  override willUpdate(changedProperties: PropertyValues) {
    if (changedProperties.has('params')) {
      this.paramsChanged();
    }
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

    this.plugins = [];
    this.loading = true;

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
