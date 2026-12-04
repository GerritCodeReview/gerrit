/**
 * @license
 * Copyright 2018 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../shared/gr-icon/gr-icon';
import '../../shared/gr-list-view/gr-list-view';
import '@material/web/iconbutton/icon-button';
import {getBaseUrl} from '../../../utils/url-util';
import {DocResult} from '../../../types/common';
import {fireTitleChange} from '../../../utils/event-util';
import {getAppContext} from '../../../services/app-context';
import {sharedStyles} from '../../../styles/shared-styles';
import {materialStyles} from '../../../styles/gr-material-styles';
import {css, html, LitElement} from 'lit';
import {customElement, state} from 'lit/decorators.js';
import {resolve} from '../../../models/dependency';
import {subscribe} from '../../lit/subscription-controller';
import {
  createDocumentationUrl,
  documentationViewModelToken,
} from '../../../models/views/documentation';

const ITEMS_PER_PAGE = 25;

@customElement('gr-documentation-search')
export class GrDocumentationSearch extends LitElement {
  // private but used in test
  @state() documentationSearches?: DocResult[];

  // private but used in test
  @state() loading = true;

  // private but used in test
  @state() filter = '';

  @state() private offset = 0;

  @state() private loadError = false;

  private requestId = 0;

  private readonly restApiService = getAppContext().restApiService;

  private readonly getViewModel = resolve(this, documentationViewModelToken);

  constructor() {
    super();
    subscribe(
      this,
      () => this.getViewModel().state$,
      x => {
        this.filter = x?.filter ?? '';
        if (x !== undefined) this.getDocumentationSearches();
      }
    );
  }

  override connectedCallback() {
    super.connectedCallback();
    fireTitleChange('Documentation Search');
  }

  static override get styles() {
    return [
      materialStyles,
      sharedStyles,
      css`
        :host {
          --documentation-surface: var(--background-color-primary);
          --documentation-divider: var(--border-color);
          --documentation-accent: var(--link-color);
          --documentation-inline-padding: 12px;
          --repo-list-inline-padding: var(--documentation-inline-padding);
          --list-create-container-display: none;
          --list-filter-max-width: 480px;
          --documentation-header-surface: color-mix(
            in srgb,
            var(--documentation-surface) 94%,
            var(--primary-text-color)
          );
          --documentation-hover-surface: color-mix(
            in srgb,
            var(--documentation-surface) 97%,
            var(--primary-text-color)
          );

          background-color: var(--documentation-hover-surface);
          box-sizing: border-box;
          display: block;
          min-width: 0;
          padding: 0 var(--documentation-inline-padding) 24px;
        }

        gr-list-view {
          margin-inline: auto;
          max-width: 1120px;
        }

        .pageHeading {
          align-items: start;
          display: grid;
          gap: 4px 10px;
          grid-template-columns: auto minmax(0, 1fr) auto;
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
          overflow-wrap: anywhere;
        }

        .pageHeading h1 {
          color: var(--primary-text-color);
          font-size: 24px;
          font-weight: var(--font-weight-bold, 700);
          line-height: 32px;
        }

        .pageHeading p {
          color: var(--deemphasized-text-color);
          font-size: 13px;
          line-height: 18px;
        }

        .documentationIndexLink {
          --md-icon-button-icon-color: var(--primary-text-color);
          --md-icon-button-state-layer-height: 48px;
          --md-icon-button-state-layer-width: 48px;

          align-self: center;
          grid-column: 3;
          grid-row: 1 / span 2;
        }

        .documentationIndexLink gr-icon {
          --gr-icon-size: 24px;
          color: inherit;
        }

        .genericList {
          border-collapse: collapse;
          border-spacing: 0;
          box-sizing: border-box;
          table-layout: fixed;
          width: 100%;
        }

        .genericList th {
          background-color: var(--documentation-header-surface);
          color: var(--primary-text-color);
          font-size: 13px;
          font-weight: var(--font-weight-medium);
          line-height: 20px;
          padding: var(--list-header-padding);
          text-align: start;
        }

        .genericList td {
          border-block-end: 1px solid var(--documentation-divider);
          padding: 0;
        }

        .documentationLink {
          align-items: center;
          box-sizing: border-box;
          color: var(--primary-text-color);
          display: flex;
          font-size: 14px;
          font-weight: var(--font-weight-medium);
          gap: 12px;
          line-height: 22px;
          min-width: 0;
          padding: var(--list-row-padding);
          text-decoration: none;
        }

        .documentationLink span {
          flex: 1;
          min-width: 0;
          overflow-wrap: anywhere;
        }

        .documentationLink gr-icon {
          --gr-icon-size: 20px;

          color: var(--deemphasized-text-color);
          flex: none;
        }

        .documentationLink:focus-visible {
          border-radius: 6px;
          outline: 2px solid var(--documentation-accent);
          outline-offset: -2px;
        }

        @media (hover: hover) and (pointer: fine) {
          .documentationLink:hover {
            background-color: var(--documentation-hover-surface);
          }

          .documentationLink:hover span {
            text-decoration: underline;
          }
        }

        .message td {
          padding: 40px 16px;
          text-align: center;
        }

        .emptyState {
          align-items: center;
          color: var(--deemphasized-text-color);
          display: flex;
          flex-direction: column;
          font-size: 14px;
          gap: 12px;
        }

        .emptyState gr-icon {
          --gr-icon-size: 32px;
        }

        .resultCount {
          color: var(--deemphasized-text-color);
          font-size: 12px;
          padding: 12px 16px 0;
          text-align: center;
        }

        @media screen and (width > 53em) {
          :host {
            --documentation-inline-padding: 24px;

            padding-block-start: 24px;
          }

          .pageHeading h1 {
            font-size: 26px;
            line-height: 34px;
          }
        }

        @media screen and (width <= 53em) {
          :host {
            --admin-list-tabs-display: none;
            --documentation-inline-padding: 18px;
            --admin-list-header-background: transparent;
            --admin-list-header-margin: 0;
            --admin-list-header-padding: 18px 0 24px;
          }

          .pageHeading {
            padding-inline: 12px;
            gap: 4px 12px;
          }

          .pageHeading > gr-icon {
            --gr-icon-size: 28px;
          }

          .pageHeading p {
            font-size: 15px;
            line-height: 20px;
          }

          #list.genericList,
          #list.genericList > tbody,
          #list.genericList > tbody > tr,
          #list.genericList > tbody > tr > td {
            box-sizing: border-box;
            display: block;
            width: 100%;
          }

          #list.genericList > thead {
            display: none;
          }

          #list.genericList {
            background-color: var(--documentation-surface);
            border: 1px solid var(--documentation-divider);
            border-radius: 12px;
            overflow: hidden;
          }

          #list.genericList > tbody > tr.table {
            background: none;
            border: 0;
            border-radius: 0;
            box-shadow: none;
            margin: 0;
            padding: 0;
          }

          #list.genericList > tbody > tr.table + tr.table {
            border-block-start: 1px solid var(--documentation-divider);
          }

          #list.genericList > tbody > tr.table > td.name {
            border: 0;
            margin: 0;
            padding: 0;
          }

          #list.genericList .documentationLink {
            display: grid;
            grid-template-columns: 22px minmax(0, 1fr) 18px;
            align-items: center;
            min-height: 44px;
            padding: var(--list-card-padding) 16px;
            gap: 12px;
            font-size: 16px;
            font-weight: 600;
            line-height: 22px;
          }

          #list.genericList .documentationLink gr-icon {
            --gr-icon-size: 22px;
            margin: 0;
          }

          #list.genericList .documentationLink gr-icon:last-child {
            --gr-icon-size: 18px;
            justify-self: end;
          }

          #list.genericList .documentationLink span {
            white-space: normal;
          }

          @media (max-width: 380px) {
            #list.genericList .documentationLink {
              padding-inline: 14px;
              column-gap: 12px;
            }
          }
        }
      `,
    ];
  }

  override render() {
    const results = this.documentationSearches ?? [];
    const page = results.slice(this.offset, this.offset + ITEMS_PER_PAGE);

    return html`
      <gr-list-view
        modern-layout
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
            ${this.renderResults(page)}
          </tbody>
        </table>

        ${!this.loading && !this.loadError && results.length
          ? html`
              <div class="resultCount" role="status">
                Showing ${this.offset + 1}–${this.offset + page.length} of
                ${results.length} results
              </div>
            `
          : ''}
      </gr-list-view>
    `;
  }

  private renderHeading() {
    return html`
      <header class="pageHeading" slot="heading">
        <gr-icon icon="description" aria-hidden="true"></gr-icon>
        <h1>Documentation Search</h1>
        <p>Search and browse Gerrit documentation.</p>
        <md-icon-button
          class="documentationIndexLink"
          href=${`${createDocumentationUrl()}/`}
          aria-label="Open documentation index"
          title="Open documentation index"
        >
          <gr-icon icon="list" aria-hidden="true"></gr-icon>
        </md-icon-button>
      </header>
    `;
  }

  private renderResults(results: DocResult[]) {
    if (this.loading) {
      return this.renderMessage('Loading...', 'hourglass_empty');
    }

    if (this.loadError) {
      return this.renderMessage('Unable to load documentation.', 'error');
    }

    if (!this.filter.trim()) {
      return this.renderMessage(
        'Enter a search term to find documentation.',
        'search'
      );
    }

    if (!results.length) {
      return this.renderMessage('No matching documentation found.', 'search');
    }

    return results.map(search => this.renderDocumentationList(search));
  }

  private renderMessage(message: string, icon: string) {
    return html`
      <tr id=${this.loading ? 'loading' : 'empty'} class="message" role="row">
        <td role="cell">
          <div class="emptyState" role="status">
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
          search => !!search.url?.trim()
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

  private computeSearchUrl(url?: string) {
    if (!url) return '';
    return `${getBaseUrl()}/${url}`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'gr-documentation-search': GrDocumentationSearch;
  }
}
