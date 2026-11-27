/**
 * @license
 * Copyright (C) 2024 The Android Open Source Project
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../shared/gr-icon/gr-icon';
import '@material/web/chips/assist-chip';
import '@material/web/chips/chip-set';
import {ListLayoutController} from '../../shared/gr-list-view/gr-list-view';
import {MetadataInfo, ServerInfo, WebLinkInfo} from '../../../types/common';
import {configModelToken} from '../../../models/config/config-model';
import {customElement, state} from 'lit/decorators.js';
import {css, html, LitElement, nothing} from 'lit';
import {fireTitleChange} from '../../../utils/event-util';
import {resolve} from '../../../models/dependency';
import {sharedStyles} from '../../../styles/shared-styles';
import {materialStyles} from '../../../styles/gr-material-styles';
import {subscribe} from '../../lit/subscription-controller';

declare global {
  interface HTMLElementTagNameMap {
    'gr-server-info': GrServerInfo;
  }
}

@customElement('gr-server-info')
export class GrServerInfo extends LitElement {
  @state() serverInfo?: ServerInfo;

  @state() private filter = '';

  private readonly getConfigModel = resolve(this, configModelToken);

  constructor() {
    super();

    new ListLayoutController(this);

    subscribe(
      this,
      () => this.getConfigModel().serverConfig$,
      serverInfo => {
        this.serverInfo = serverInfo;
      }
    );
  }

  override connectedCallback() {
    super.connectedCallback();
    fireTitleChange('Server Info');
  }

  static override get styles() {
    return [
      materialStyles,
      sharedStyles,
      css`
        :host {
          --server-list-inline-padding: 12px;
          --repo-list-inline-padding: var(--server-list-inline-padding);
          --list-create-container-display: none;

          --server-list-surface: var(--background-color-primary);
          --server-list-accent: var(--link-color);
          --server-list-divider: var(--border-color);
          --server-card-radius: 12px;

          --server-list-header-surface: color-mix(
            in srgb,
            var(--server-list-surface) 94%,
            var(--primary-text-color)
          );

          --server-list-hover-surface: color-mix(
            in srgb,
            var(--server-list-surface) 97%,
            var(--primary-text-color)
          );

          --server-list-value-surface: color-mix(
            in srgb,
            var(--server-list-surface) 94%,
            var(--primary-text-color)
          );

          --server-list-shadow: 0 1px 3px
            color-mix(in srgb, var(--primary-text-color) 12%, transparent);

          box-sizing: border-box;
          display: block;
          max-width: 100%;
          min-width: 0;
          padding: 0 var(--server-list-inline-padding) 16px;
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

        /* Shared table styles */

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

        /* Configuration name */

        .settingName {
          color: var(--primary-text-color);
          font-size: 14px;
          font-weight: var(--font-weight-medium);
          line-height: 22px;
          overflow-wrap: anywhere;
          white-space: normal;
        }

        /* Configuration value */

        .settingValue {
          background-color: var(--server-list-value-surface);
          border-radius: 6px;
          box-sizing: border-box;
          color: var(--primary-text-color);
          display: inline-block;
          font-family: var(--monospace-font-family, monospace);
          font-size: 12px;
          line-height: 20px;
          margin: 0;
          max-width: 100%;
          min-width: 0;
          overflow-wrap: anywhere;
          padding: 3px 8px;
          text-align: start;
          white-space: normal;
          width: fit-content;
        }

        /* Configuration description */

        .descriptionText {
          color: var(--primary-text-color);
          font-size: 13px;
          line-height: 20px;
          margin: 0;
          overflow-wrap: anywhere;
          text-align: start;
          white-space: normal;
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

        /* Documentation and metadata links */

        .metadataChips {
          align-items: center;
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          max-width: 100%;
          min-width: 0;
        }

        .metadataChip {
          --md-assist-chip-container-height: 30px;
          --md-assist-chip-container-shape: 7px;

          --md-assist-chip-outline-color: var(--server-list-divider);
          --md-assist-chip-focus-outline-color: var(--server-list-accent);

          --md-assist-chip-label-text-color: var(--server-list-accent);
          --md-assist-chip-hover-label-text-color: var(--server-list-accent);
          --md-assist-chip-focus-label-text-color: var(--server-list-accent);
          --md-assist-chip-pressed-label-text-color: var(--server-list-accent);

          --md-assist-chip-leading-icon-color: var(--server-list-accent);
          --md-assist-chip-hover-leading-icon-color: var(--server-list-accent);
          --md-assist-chip-focus-leading-icon-color: var(--server-list-accent);
          --md-assist-chip-pressed-leading-icon-color: var(
            --server-list-accent
          );

          --md-assist-chip-hover-state-layer-color: var(--server-list-accent);
          --md-assist-chip-pressed-state-layer-color: var(--server-list-accent);

          --md-assist-chip-label-text-font: var(--font-family);
          --md-assist-chip-label-text-size: 12px;
          --md-assist-chip-label-text-weight: var(--font-weight-medium);
          --md-assist-chip-label-text-line-height: 18px;

          --md-assist-chip-icon-size: 16px;
          --md-assist-chip-icon-label-space: 5px;
          --md-assist-chip-leading-space: 10px;
          --md-assist-chip-trailing-space: 10px;
          --md-assist-chip-with-leading-icon-leading-space: 8px;

          --md-sys-color-secondary: var(--server-list-accent);

          background-color: var(--server-list-surface);
          border-radius: 7px;
          box-sizing: border-box;
          flex: 0 0 auto;
          max-width: 100%;
          min-width: 0;
        }

        .metadataChip gr-icon {
          --gr-icon-size: 16px;

          color: var(--server-list-accent);
          flex-shrink: 0;
        }

        .metadataChip img {
          flex-shrink: 0;
          height: 16px;
          object-fit: contain;
          width: 16px;
        }

        /* Loading and empty states */

        .genericList .loadingMsg td,
        .genericList .emptyRow td {
          color: var(--deemphasized-text-color);
          font-size: 14px;
          padding: 32px 16px;
          text-align: center;
        }

        .emptyState {
          align-items: center;
          display: flex;
          flex-direction: column;
          gap: var(--spacing-m);
          justify-content: center;
          min-width: 0;
        }

        .emptyState > gr-icon {
          --gr-icon-size: 28px;

          color: var(--deemphasized-text-color);
        }

        .emptyState p {
          margin: 0;
          overflow-wrap: anywhere;
        }

        /*
         * Mobile layout.
         *
         * Use ListLayoutController attributes to avoid
         * stale shadow-root media query evaluation.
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

        /* Mobile configuration cards */

        :host(:not([desktop-layout])) .genericList tr.table {
          background-color: var(--server-list-surface);
          border: 1px solid var(--server-list-divider);
          border-radius: var(--server-card-radius);
          box-shadow: var(--server-list-shadow);
          box-sizing: border-box;
          display: grid;
          grid-template-columns: minmax(0, 1fr);
          margin-block-end: var(--spacing-s);
          max-width: 100%;
          min-width: 0;
          padding: 12px;
          row-gap: 10px;
          width: 100%;
        }

        :host(:not([desktop-layout])) .genericList tr.table:last-child {
          margin-block-end: 0;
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

        /* Mobile setting name */

        :host(:not([desktop-layout])) .genericList tr.table td.metadataName {
          grid-row: 1;
        }

        :host(:not([desktop-layout])) .settingName {
          font-size: 15px;
          line-height: 22px;
        }

        /* Mobile configuration value */

        :host(:not([desktop-layout])) .genericList tr.table td.metadataValue {
          align-items: center;
          column-gap: 12px;
          display: grid;
          grid-row: 2;
          grid-template-columns: 76px minmax(0, 1fr);
        }

        :host(:not([desktop-layout])) .metadataValue .settingValue {
          justify-self: start;
        }

        :host(:not([desktop-layout])) .fieldLabel {
          display: block;
        }

        /* Mobile configuration description */

        :host(:not([desktop-layout]))
          .genericList
          tr.table
          td.metadataDescription {
          border-block-start: 1px solid var(--server-list-divider);
          grid-row: 3;
          padding-block-start: 10px;
        }

        :host(:not([desktop-layout])) .descriptionText {
          color: var(--deemphasized-text-color);
          font-size: 13px;
          line-height: 20px;
        }

        :host(:not([desktop-layout]))
          .genericList
          tr.table
          td.metadataDescription[data-empty] {
          display: none;
        }

        /* Mobile documentation links */

        :host(:not([desktop-layout]))
          .genericList
          tr.table
          td.metadataWebLinks {
          grid-row: 4;
        }

        :host(:not([desktop-layout]))
          .genericList
          tr.table
          td.metadataWebLinks[data-empty] {
          display: none;
        }

        :host(:not([desktop-layout])) .metadataChips {
          gap: 12px 6px;
          padding-block: 6px;
        }

        :host(:not([desktop-layout])) .metadataChip {
          --md-assist-chip-container-height: 36px;
          --md-assist-chip-label-text-size: 12px;
          --md-assist-chip-leading-space: 8px;
          --md-assist-chip-trailing-space: 8px;
        }

        /* Mobile loading and empty states */

        :host(:not([desktop-layout])) .genericList .loadingMsg,
        :host(:not([desktop-layout])) .genericList .emptyRow,
        :host(:not([desktop-layout])) .genericList .loadingMsg td,
        :host(:not([desktop-layout])) .genericList .emptyRow td {
          display: block;
        }

        :host(:not([desktop-layout])) .genericList .emptyRow {
          background-color: var(--server-list-surface);
          border: 1px solid var(--server-list-divider);
          border-radius: var(--server-card-radius);
          box-shadow: var(--server-list-shadow);
        }

        /* Narrow mobile layout */

        :host([narrow-layout]) {
          --server-list-inline-padding: 8px;
        }

        :host([narrow-layout]) .genericList tr.table {
          padding: 10px;
        }

        :host([narrow-layout]) .genericList tr.table td.metadataValue {
          column-gap: 8px;
          grid-template-columns: 64px minmax(0, 1fr);
        }

        /* Exceptionally narrow mobile layout */

        :host([very-narrow-layout]) .genericList tr.table td.metadataValue {
          grid-template-columns: minmax(0, 1fr);
          row-gap: 4px;
        }

        /* Desktop layout */

        :host([desktop-layout]) {
          --server-list-inline-padding: 28px;

          padding: 32px var(--server-list-inline-padding) 24px;
        }

        /* Desktop page heading */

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

        /* Desktop configuration table */

        :host([desktop-layout]) .genericList {
          background-color: var(--server-list-surface);
          display: table;
          table-layout: fixed;
        }

        :host([desktop-layout]) .genericList th,
        :host([desktop-layout]) .genericList td {
          padding: 12px 16px;
          text-align: start;
          vertical-align: middle;
        }

        :host([desktop-layout]) .genericList th {
          background-color: var(--server-list-header-surface);
          color: var(--primary-text-color);
          font-size: 13px;
          font-weight: var(--font-weight-medium);
          line-height: 20px;
          overflow-wrap: anywhere;
          padding-block: 14px;
        }

        :host([desktop-layout]) .genericList td {
          border-block-end: 1px solid var(--server-list-divider);
          color: var(--primary-text-color);
          font-size: 14px;
          line-height: 20px;
          overflow-wrap: anywhere;
        }

        :host([desktop-layout]) .genericList th.metadataName {
          width: 25%;
        }

        :host([desktop-layout]) .genericList th.metadataValue {
          width: 18%;
        }

        :host([desktop-layout]) .genericList th.metadataWebLinks {
          width: 18%;
        }

        :host([desktop-layout]) .genericList tbody tr:last-child td {
          border-block-end: none;
        }

        :host([desktop-layout]) .genericList tr.table:hover {
          background-color: var(--server-list-hover-surface);
        }

        :host([desktop-layout]) .genericList .emptyRow td,
        :host([desktop-layout]) .genericList .loadingMsg td {
          padding: 32px 16px;
          text-align: center;
        }

        /* Compact desktop layout */

        :host([compact-desktop-layout]) {
          --server-list-inline-padding: 16px;
        }

        :host([compact-desktop-layout]) .pageHeading h1 {
          font-size: 24px;
        }

        :host([compact-desktop-layout]) .genericList th,
        :host([compact-desktop-layout]) .genericList td {
          padding-inline: 10px;
        }
      `,
    ];
  }

  override render() {
    const metadata = this.getFilteredMetadata();

    return html`
      <gr-list-view
        modern-layout
        local-filter
        .filterPlaceholder=${'Filter server settings'}
        .filter=${this.filter}
        .items=${metadata}
        .loading=${!this.serverInfo}
        @local-filter-changed=${this.handleFilterChanged}
      >
        ${this.renderHeading()}

        <slot name="admin-tabs" slot="after-heading"></slot>

        ${this.renderTable(metadata)}
      </gr-list-view>
    `;
  }

  private renderHeading() {
    return html`
      <div class="pageHeading" slot="heading">
        <gr-icon icon="info" aria-hidden="true"></gr-icon>

        <h1>Server Info</h1>

        <p>View server configuration and information.</p>
      </div>
    `;
  }

  private renderTable(metadata: MetadataInfo[]) {
    return html`
      <table
        id="list"
        class="genericList"
        role="table"
        aria-label="Server information"
        aria-busy=${!this.serverInfo ? 'true' : 'false'}
      >
        <thead role="rowgroup">
          <tr class="headerRow" role="row">
            <th class="metadataName topHeader" scope="col" role="columnheader">
              Name
            </th>

            <th class="metadataValue topHeader" scope="col" role="columnheader">
              Value
            </th>

            <th
              class="metadataWebLinks topHeader"
              scope="col"
              role="columnheader"
            >
              Links
            </th>

            <th
              class="metadataDescription topHeader"
              scope="col"
              role="columnheader"
            >
              Description
            </th>
          </tr>
        </thead>

        ${this.renderServerInfoTable(metadata)}
      </table>
    `;
  }

  private renderServerInfoTable(metadata: MetadataInfo[]) {
    if (!this.serverInfo) {
      return html`
        <tbody role="rowgroup">
          <tr id="loading" class="loadingMsg loading" role="row">
            <td colspan="4" role="cell">Loading...</td>
          </tr>
        </tbody>
      `;
    }

    return html`
      <tbody role="rowgroup">
        ${metadata.length
          ? metadata.map(item => this.renderServerInfo(item))
          : this.renderEmptyState()}
      </tbody>
    `;
  }

  private renderEmptyState() {
    const hasFilter = !!this.filter.trim();

    return html`
      <tr class="emptyRow" role="row">
        <td colspan="4" role="cell">
          <div class="emptyState" role="status">
            <gr-icon
              icon=${hasFilter ? 'search' : 'info'}
              aria-hidden="true"
            ></gr-icon>

            <p>
              ${hasFilter
                ? 'No matching server settings found.'
                : 'No server information available.'}
            </p>
          </div>
        </td>
      </tr>
    `;
  }

  private renderServerInfo(metadata: MetadataInfo) {
    const webLinks = (metadata.web_links ?? []).filter(
      link => link.name && this.isValidWebLink(link.url)
    );

    const hasValue =
      metadata.value !== undefined &&
      metadata.value !== null &&
      metadata.value !== '';

    return html`
      <tr class="table" role="row">
        <td class="metadataName" role="cell">
          <span class="settingName">${metadata.name}</span>
        </td>

        <td class="metadataValue" role="cell">
          <span class="fieldLabel">Value</span>

          ${hasValue
            ? html`<code class="settingValue">${metadata.value}</code>`
            : html`<span class="placeholder">—</span>`}
        </td>

        <td
          class="metadataWebLinks"
          role="cell"
          ?data-empty=${!webLinks.length}
        >
          ${webLinks.length
            ? html`
                <md-chip-set
                  class="metadataChips"
                  aria-label="Links for ${metadata.name}"
                >
                  ${webLinks.map(link => this.renderWebLink(link))}
                </md-chip-set>
              `
            : html`<span class="placeholder">—</span>`}
        </td>

        <td
          class="metadataDescription"
          role="cell"
          ?data-empty=${!metadata.description}
        >
          ${metadata.description
            ? html`<div class="descriptionText">${metadata.description}</div>`
            : html`<span class="placeholder">—</span>`}
        </td>
      </tr>
    `;
  }

  private renderWebLink(info: WebLinkInfo) {
    if (!info.name || !this.isValidWebLink(info.url)) {
      return nothing;
    }

    return html`
      <md-assist-chip
        class="metadataChip"
        .label=${info.name}
        .href=${info.url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="${info.name} (opens in a new tab)"
        title=${info.tooltip ?? info.name}
        touch-target="wrapper"
      >
        ${info.image_url && this.isValidWebLink(info.image_url)
          ? html`<img slot="icon" src=${info.image_url} alt="" />`
          : html`
              <gr-icon
                slot="icon"
                icon="open_in_new"
                aria-hidden="true"
              ></gr-icon>
            `}
      </md-assist-chip>
    `;
  }

  private isValidWebLink(url?: string) {
    if (!url) return false;

    try {
      const parsed = new URL(url, document.baseURI);

      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      return false;
    }
  }

  /* Client-side filtering */

  private handleFilterChanged(e: CustomEvent<string>) {
    this.filter = e.detail;
  }

  private getFilteredMetadata(): MetadataInfo[] {
    const metadata = this.getServerInfoAsMetadataInfos();

    const terms = this.filter.trim().toLowerCase().split(/\s+/).filter(Boolean);

    if (!terms.length) {
      return metadata;
    }

    return metadata.filter(item => {
      const searchableText = [
        item.name,
        item.value,
        item.description,
        ...(item.web_links ?? []).flatMap(link => [
          link.name,
          link.url,
          link.tooltip,
        ]),
      ]
        .filter(value => value !== undefined && value !== null)
        .join(' ')
        .toLowerCase();

      return terms.every(term => searchableText.includes(term));
    });
  }

  /* Server configuration metadata */

  private getServerInfoAsMetadataInfos(): MetadataInfo[] {
    const visibility = this.createAccountVisibilityMetadata();

    return [
      ...(visibility ? [visibility] : []),
      ...(this.serverInfo?.metadata ?? []),
    ];
  }

  private createAccountVisibilityMetadata(): MetadataInfo | undefined {
    const visibility = this.serverInfo?.accounts?.visibility;

    if (!visibility) return undefined;

    const webLinks: WebLinkInfo[] = [];

    const documentationUrl = this.serverInfo?.gerrit?.doc_url;

    if (documentationUrl) {
      webLinks.push({
        name: 'Documentation',
        url: documentationUrl + 'config-gerrit.html#accounts.visibility',
      });
    }

    return {
      name: 'accounts.visibility',
      value: visibility,
      description:
        "Controls visibility of other users' dashboard pages and completion suggestions to web users.",
      web_links: webLinks,
    };
  }
}
