/**
 * @license
 * Copyright 2018 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {documentationSearchStyles} from './gr-documentation-search-styles';
import '@material/web/button/outlined-button';
import '../../shared/gr-icon/gr-icon';
import '../../shared/gr-list-view/gr-list-view';
import {getBaseUrl, getDocUrl} from '../../../utils/url-util';
import {DocResult} from '../../../types/common';
import {fireTitleChange} from '../../../utils/event-util';
import {getAppContext} from '../../../services/app-context';
import {sharedStyles} from '../../../styles/shared-styles';
import {materialStyles} from '../../../styles/gr-material-styles';
import {html, LitElement} from 'lit';
import {customElement, state} from 'lit/decorators.js';
import {resolve} from '../../../models/dependency';
import {
  configModelToken,
  DOCS_BASE_PATH,
} from '../../../models/config/config-model';
import {subscribe} from '../../lit/subscription-controller';
import {
  createDocumentationUrl,
  documentationViewModelToken,
} from '../../../models/views/documentation';
import {tableStyles} from '../../../styles/gr-table-styles';
import {KnownExperimentId} from '../../../services/flags/flags';

const ITEMS_PER_PAGE = 12;

@customElement('gr-documentation-search')
export class GrDocumentationSearch extends LitElement {
  // private but used in test
  @state() documentationSearches?: DocResult[];

  @state() loading = true;

  @state() filter = '';

  @state() private offset = 0;

  @state() private loadError = false;

  @state() private docsBaseUrl = getBaseUrl() + DOCS_BASE_PATH;

  private requestId = 0;

  private readonly restApiService = getAppContext().restApiService;

  private readonly getViewModel = resolve(this, documentationViewModelToken);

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
      () => this.getViewModel().state$,
      x => {
        this.filter = x?.filter ?? '';
        if (x === undefined) return;
        if (this.modernLayout) {
          this.getDocumentationSearches();
        } else {
          this.legacyGetDocumentationSearches();
        }
      }
    );
    subscribe(
      this,
      () => this.getConfigModel().docsBaseUrl$,
      docsBaseUrl => (this.docsBaseUrl = docsBaseUrl)
    );
  }

  static override get styles() {
    return [
      sharedStyles,
      tableStyles,
      materialStyles,
      documentationSearchStyles,
    ];
  }

  override connectedCallback() {
    this.toggleAttribute('modern-layout', this.modernLayout);
    super.connectedCallback();
    fireTitleChange('Documentation Search');
  }

  override render() {
    return this.modernLayout
      ? this.renderModernLayout()
      : this.renderLegacyLayout();
  }

  private renderModernLayout() {
    const results = this.documentationSearches ?? [];
    const page = results.slice(this.offset, this.offset + ITEMS_PER_PAGE);
    const message = this.getEmptyStateMessage();
    const count =
      results.length === 1
        ? 'Showing 1 result'
        : `Showing ${this.offset + 1}–${this.offset + page.length} of ${
            results.length
          } results`;
    const error = this.loadError && !this.loading;

    return html`
      <gr-list-view
        ?modern-layout=${this.modernLayout}
        local-pagination
        .filterPlaceholder=${'Search documentation'}
        .filter=${this.filter}
        .items=${results}
        .itemsPerPage=${ITEMS_PER_PAGE}
        .offset=${this.offset}
        .loading=${this.loading}
        .path=${createDocumentationUrl()}
        .emptyFilterUrl=${`${createDocumentationUrl()}/q/filter:`}
        @local-page-changed=${this.handlePageChanged}
      >
        ${this.renderHeading()}
        <md-outlined-button
          class="documentationIndexLink"
          slot="filter-controls"
          href=${getDocUrl(this.docsBaseUrl, '/index.html')}
          target="_blank"
          aria-label="Open documentation index"
          title="Open documentation index"
        >
          <gr-icon slot="icon" icon="open_in_new" aria-hidden="true"></gr-icon>
          Documentation
        </md-outlined-button>

        <!-- Keep announcements outside the busy table and mounted. -->
        <div
          class=${message ? 'visuallyHidden' : 'resultCount'}
          role="status"
          aria-atomic="true"
        >
          ${error ? '' : message ?? count}
        </div>

        <table
          id="list"
          class="genericList"
          role="table"
          aria-label="Documentation search results"
          aria-busy=${this.loading ? 'true' : 'false'}
        >
          <thead role="rowgroup">
            <tr class="headerRow" role="row">
              <th class="name topHeader" scope="col" role="columnheader">
                Document name
              </th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            ${message
              ? this.renderMessage(
                  message,
                  this.loading ? 'hourglass_empty' : error ? 'error' : 'search'
                )
              : page.map(search => this.renderDocumentationList(search))}
          </tbody>
        </table>

        <div class="visuallyHidden" role="alert" aria-atomic="true">
          ${error ? message : ''}
        </div>
      </gr-list-view>
    `;
  }

  private renderLegacyLayout() {
    return html` <gr-list-view
      .filter=${this.filter}
      .offset=${0}
      .loading=${this.loading}
      .path=${createDocumentationUrl()}
    >
      <table id="list" class="genericList">
        <tbody>
          <tr class="headerRow">
            <th class="name topHeader">Name</th>
            <th class="name topHeader"></th>
            <th class="name topHeader"></th>
          </tr>
          <tr id="loading" class="loadingMsg ${this.loading ? 'loading' : ''}">
            <td>Loading...</td>
          </tr>
        </tbody>
        <tbody class=${this.loading ? 'loading' : ''}>
          ${this.documentationSearches?.map(search =>
            this.legacyRenderDocumentationList(search)
          )}
        </tbody>
      </table>
    </gr-list-view>`;
  }

  private renderHeading() {
    return html`
      <header class="pageHeading" slot="heading">
        <gr-icon icon="description" aria-hidden="true"></gr-icon>
        <h1>Documentation Search</h1>
        <p>Search and browse Gerrit documentation.</p>
      </header>
    `;
  }

  private getEmptyStateMessage() {
    if (this.loading) return 'Loading...';
    if (this.loadError) return 'Unable to load documentation.';
    if (!this.filter.trim()) {
      return 'Enter a search term to find documentation.';
    }
    if (!this.documentationSearches?.length) {
      return 'No matching documentation found.';
    }
    return undefined;
  }

  private renderMessage(message: string, icon: string) {
    return html`
      <tr id=${this.loading ? 'loading' : 'empty'} class="message" role="row">
        <td role="cell">
          <div class="emptyState">
            <gr-icon .icon=${icon} aria-hidden="true"></gr-icon>
            <span>${message}</span>
          </div>
        </td>
      </tr>
    `;
  }

  private renderDocumentationList(search: DocResult) {
    return html`
      <tr class="table" role="row">
        <td class="name" role="cell">
          <a
            class="documentationLink"
            href=${this.computeSearchUrl(search.url)}
          >
            <gr-icon icon="description" aria-hidden="true"></gr-icon>
            <span>
              ${search.title?.trim() || search.url || 'Untitled document'}
            </span>
            <gr-icon icon="chevron_right" aria-hidden="true"></gr-icon>
          </a>
        </td>
      </tr>
    `;
  }

  private legacyRenderDocumentationList(search: DocResult) {
    return html`
      <tr class="table">
        <td class="name">
          <a href=${this.computeSearchUrl(search.url)}>${search.title}</a>
        </td>
        <td></td>
        <td></td>
      </tr>
    `;
  }

  private handlePageChanged(e: CustomEvent<number>) {
    this.offset = e.detail;
  }

  getDocumentationSearches() {
    const filter = this.filter;
    const requestId = ++this.requestId;
    this.offset = 0;
    this.loadError = false;
    this.documentationSearches = [];

    if (!filter.trim()) {
      this.loading = false;
      return Promise.resolve();
    }

    this.loading = true;
    return this.restApiService
      .getDocumentationSearches(filter)
      .then(searches => {
        // Late response.
        if (requestId !== this.requestId || filter !== this.filter) {
          return;
        }
        if (!searches) {
          this.loadError = true;
          return;
        }
        this.documentationSearches = searches.filter(
          search => !!this.computeSearchUrl(search.url)
        );
      })
      .catch(() => {
        if (requestId === this.requestId && filter === this.filter) {
          this.loadError = true;
        }
      })
      .finally(() => {
        if (requestId === this.requestId && filter === this.filter) {
          this.loading = false;
        }
      });
  }

  legacyGetDocumentationSearches() {
    const filter = this.filter;
    this.loading = true;
    this.documentationSearches = [];
    return this.restApiService
      .getDocumentationSearches(filter)
      .then(searches => {
        // Late response.
        if (filter !== this.filter || !searches) {
          return;
        }
        this.documentationSearches = searches;
      })
      .finally(() => {
        this.loading = false;
      });
  }

  private computeSearchUrl(url?: string) {
    const relativeUrl = url?.trim().replace(/^\/+/, '');
    return relativeUrl ? `${getBaseUrl()}/${relativeUrl}` : '';
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gr-documentation-search': GrDocumentationSearch;
  }
}
