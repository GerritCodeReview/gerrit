/**
 * @license
 * Copyright (C) 2024 The Android Open Source Project
 * SPDX-License-Identifier: Apache-2.0
 */
import {
  serverInfoLegacyStyles,
  serverInfoStyles,
} from './gr-server-info-styles';
import '../../shared/gr-icon/gr-icon';
import '../../shared/gr-list-view/gr-list-view';
import '@material/web/chips/assist-chip';
import '@material/web/chips/chip-set';
import {MetadataInfo, ServerInfo, WebLinkInfo} from '../../../types/common';
import {configModelToken} from '../../../models/config/config-model';
import {customElement, state} from 'lit/decorators.js';
import {html, LitElement, PropertyValues} from 'lit';
import {fireTitleChange} from '../../../utils/event-util';
import {getSafeAdminWebLinkUrl} from '../../../utils/admin-web-link-util';
import {resolve} from '../../../models/dependency';
import {sharedStyles} from '../../../styles/shared-styles';
import {subscribe} from '../../lit/subscription-controller';
import '../../shared/gr-weblink/gr-weblink';
import {map} from 'lit/directives/map.js';
import {tableStyles} from '../../../styles/gr-table-styles';
import {KnownExperimentId} from '../../../services/flags/flags';
import {getAppContext} from '../../../services/app-context';

@customElement('gr-server-info')
export class GrServerInfo extends LitElement {
  @state() serverInfo?: ServerInfo;

  @state() private filter = '';

  @state() private offset = 0;

  private readonly itemsPerPage = 25;

  private readonly getConfigModel = resolve(this, configModelToken);

  private get modernLayout() {
    return getAppContext().flagsService.isEnabled(
      KnownExperimentId.ADMIN_MODERN_LAYOUT
    );
  }

  constructor() {
    super();
    subscribe(
      this,
      () => this.getConfigModel().serverConfig$,
      serverInfo => {
        this.serverInfo = serverInfo;
      }
    );
  }

  static override get styles() {
    return [
      sharedStyles,
      tableStyles,
      serverInfoLegacyStyles,
      serverInfoStyles,
    ];
  }

  override connectedCallback() {
    this.toggleAttribute('modern-layout', this.modernLayout);
    super.connectedCallback();
    fireTitleChange('Server Info');
  }

  override willUpdate(changedProperties: PropertyValues) {
    if (changedProperties.has('serverInfo')) this.offset = 0;
  }

  override render() {
    return this.modernLayout
      ? this.renderModernLayout()
      : this.renderLegacyLayout();
  }

  private renderModernLayout() {
    const metadata = this.getFilteredMetadata();
    const offset = Math.min(
      this.offset,
      Math.max(0, Math.ceil(metadata.length / this.itemsPerPage) - 1) *
        this.itemsPerPage
    );

    return html`
      <gr-list-view
        ?modern-layout=${this.modernLayout}
        local-filter
        local-pagination
        .offset=${offset}
        .itemsPerPage=${this.itemsPerPage}
        .filterPlaceholder=${'Filter server information'}
        .filter=${this.filter}
        .items=${metadata}
        .loading=${!this.serverInfo}
        @local-filter-changed=${this.handleFilterChanged}
        @local-page-changed=${this.handlePageChanged}
      >
        ${this.renderHeading()}

        <div class="visuallyHidden" role="status">
          ${this.getEmptyMessage(metadata)}
        </div>

        ${this.renderTable(metadata.slice(offset, offset + this.itemsPerPage))}
      </gr-list-view>
    `;
  }

  private renderLegacyLayout() {
    return html`
      <main class="gr-form-styles read-only">
        <table id="list" class="genericList">
          <tbody>
            <tr class="headerRow">
              <th class="metadataName topHeader">Name</th>
              <th class="metadataValue topHeader">Value</th>
              <th class="metadataWebLinks topHeader">Links</th>
              <th class="metadataDescription topHeader">Description</th>
            </tr>
          </tbody>
          ${this.legacyRenderServerInfoTable()}
        </table>
      </main>
    `;
  }

  private renderHeading() {
    return html`
      <div class="pageHeading" slot="heading">
        <gr-icon icon="info" aria-hidden="true"></gr-icon>

        <h1>Server Info</h1>

        <p>View the server configuration and capabilities.</p>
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
          : this.renderEmptyState(this.getEmptyMessage(metadata))}
      </tbody>
    `;
  }

  private legacyRenderServerInfoTable() {
    return html`
      <tbody>
        ${map(this.legacyGetServerInfoAsMetadataInfos(), metadata =>
          this.legacyRenderServerInfo(metadata)
        )}
      </tbody>
    `;
  }

  private getEmptyMessage(metadata: MetadataInfo[]) {
    if (!this.serverInfo || metadata.length) return '';
    return this.filter.trim()
      ? 'No matching server settings found.'
      : 'No server information available.';
  }

  private renderEmptyState(message: string) {
    const hasFilter = !!this.filter.trim();

    return html`
      <tr class="emptyRow" role="row">
        <td colspan="4" role="cell">
          <div class="emptyState">
            <gr-icon
              icon=${hasFilter ? 'search' : 'info'}
              aria-hidden="true"
            ></gr-icon>

            <p>${message}</p>
          </div>
        </td>
      </tr>
    `;
  }

  private renderServerInfo(metadata: MetadataInfo) {
    const webLinks = this.getValidWebLinks(metadata);

    const hasValue =
      metadata.value !== undefined &&
      metadata.value !== null &&
      metadata.value !== '';

    return html`
      <tr class="table" role="row">
        <td class="metadataName" role="cell">
          <gr-icon
            class="settingIcon"
            icon="description"
            aria-hidden="true"
          ></gr-icon>
          <span class="settingName">${metadata.name}</span>
        </td>

        <td class="metadataValue" role="cell">
          <span class="fieldLabel" aria-hidden="true">Value</span>

          ${hasValue
            ? html`<code class="settingValue">${metadata.value}</code>`
            : html`<span class="placeholder">—</span>`}
        </td>

        <td
          class="metadataWebLinks"
          role="cell"
          ?data-empty=${!webLinks.length}
        >
          <span class="fieldLabel" aria-hidden="true">Links</span>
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
          <span class="fieldLabel" aria-hidden="true">Description</span>
          ${metadata.description
            ? html`<div class="descriptionText">${metadata.description}</div>`
            : html`<span class="placeholder">—</span>`}
        </td>
      </tr>
    `;
  }

  private legacyRenderServerInfo(metadata: MetadataInfo) {
    return html`
      <tr class="table">
        <td class="metadataName">${metadata.name}</td>
        <td class="metadataValue">
          ${metadata.value
            ? metadata.value
            : html`<span class="placeholder">--</span>`}
        </td>
        <td class="metadataWebLinks">
          ${metadata.web_links
            ? map(metadata.web_links, webLink =>
                this.legacyRenderWebLink(webLink)
              )
            : ''}
        </td>
        <td class="metadataDescription">
          ${metadata.description ? metadata.description : ''}
        </td>
      </tr>
    `;
  }

  private getValidWebLinks(metadata: MetadataInfo) {
    return (metadata.web_links ?? []).flatMap(info => {
      const name = info.name?.trim();
      const url = getSafeAdminWebLinkUrl(info.url);
      if (!name || !url) return [];
      return [{...info, name, url}];
    });
  }

  private renderWebLink(info: WebLinkInfo & {name: string; url: string}) {
    const imageUrl = getSafeAdminWebLinkUrl(info.image_url);

    return html`
      <md-assist-chip
        class="metadataChip"
        .href=${info.url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="${info.name} (opens in a new tab)"
        title=${info.tooltip ?? info.name}
        touch-target="none"
      >
        ${imageUrl
          ? html`<img slot="icon" src=${imageUrl} alt="" />`
          : html`
              <gr-icon
                slot="icon"
                icon="open_in_new"
                aria-hidden="true"
              ></gr-icon>
            `}
        ${info.name}
      </md-assist-chip>
    `;
  }

  private legacyRenderWebLink(info: WebLinkInfo) {
    return html`<p><gr-weblink imageAndText .info=${info}></gr-weblink></p>`;
  }

  private handleFilterChanged(e: CustomEvent<string>) {
    this.filter = e.detail;
    this.offset = 0;
  }

  private handlePageChanged(e: CustomEvent<number>) {
    this.offset = e.detail;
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
        ...this.getValidWebLinks(item).flatMap(link => [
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

  private getServerInfoAsMetadataInfos(): MetadataInfo[] {
    const visibility = this.createAccountVisibilityMetadata();

    return [
      ...(visibility ? [visibility] : []),
      ...(this.serverInfo?.metadata ?? []),
    ];
  }

  private legacyGetServerInfoAsMetadataInfos() {
    let metadataList = new Array<MetadataInfo>();

    const accountsVisibilityMetadata =
      this.legacyCreateAccountVisibilityMetadata();
    if (accountsVisibilityMetadata) {
      metadataList.push(accountsVisibilityMetadata);
    }

    if (this.serverInfo?.metadata) {
      metadataList = metadataList.concat(this.serverInfo.metadata);
    }

    return metadataList;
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

  private legacyCreateAccountVisibilityMetadata(): MetadataInfo | undefined {
    if (this.serverInfo?.accounts?.visibility) {
      const accountsVisibilityMetadata = {
        name: 'accounts.visibility',
        value: this.serverInfo.accounts.visibility,
        description:
          "Controls visibility of other users' dashboard pages and completion suggestions to web users.",
        web_links: new Array<WebLinkInfo>(),
      };
      if (this.serverInfo?.gerrit?.doc_url) {
        const docWebLink = {
          name: 'Documentation',
          url:
            this.serverInfo.gerrit.doc_url +
            'config-gerrit.html#accounts.visibility',
        };
        accountsVisibilityMetadata.web_links.push(docWebLink);
      }
      return accountsVisibilityMetadata;
    }
    return undefined;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gr-server-info': GrServerInfo;
  }
}
