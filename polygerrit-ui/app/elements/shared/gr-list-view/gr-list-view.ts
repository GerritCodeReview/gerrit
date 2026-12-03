/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {listViewStyles} from './gr-list-view-styles';
import {observeViewportLayout} from '../../lit/viewport-layout-controller';
import '../gr-button/gr-button';
import '../gr-icon/gr-icon';
import '@material/web/button/filled-button';
import '@material/web/iconbutton/icon-button';
import '@material/web/textfield/outlined-text-field';
import type {MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import {encodeURL, getBaseUrl} from '../../../utils/url-util';
import {fire} from '../../../utils/event-util';
import {debounce, DelayedTask} from '../../../utils/async-util';
import {sharedStyles} from '../../../styles/shared-styles';
import {a11yStyles} from '../../../styles/gr-a11y-styles';
import {html, LitElement, nothing, PropertyValues} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {resolve} from '../../../models/dependency';
import {navigationToken} from '../../core/gr-navigation/gr-navigation';
import {formStyles} from '../../../styles/form-styles';
import {materialStyles} from '../../../styles/gr-material-styles';

const REQUEST_DEBOUNCE_INTERVAL_MS = 200;

/** Maps between the search text and the filter stored in the URL. */
export interface ListFilterCodec {
  decode(filter: string): string;
  encode(text: string, currentFilter: string): string;
}

declare global {
  interface HTMLElementTagNameMap {
    'gr-list-view': GrListView;
  }
  interface HTMLElementEventMap {
    'create-clicked': CustomEvent<{}>;
    'local-filter-changed': CustomEvent<string>;
    'local-page-changed': CustomEvent<number>;
  }
}
@customElement('gr-list-view')
export class GrListView extends LitElement {
  /** Temporary layout selector. Migrated pages bind this to the experiment. */
  @property({type: Boolean, reflect: true, attribute: 'modern-layout'})
  modernLayout = false;

  private stopObservingLayout?: () => void;

  @property({type: Boolean}) createNew?: boolean;

  @property({type: String}) createNewText = 'Create New';

  @property({type: String}) createNewIcon = 'add';

  @property({type: String}) filterPlaceholder = 'Filter';

  /** Optional documentation link shown when the search field is empty. */
  @property({attribute: false}) filterHelpUrl?: string;

  @property({type: Array}) items?: unknown[];

  @property({type: Number}) itemsPerPage = 25;

  @property({type: String}) filter?: string;

  @property({type: Number}) offset = 0;

  @property({type: Boolean}) loading?: boolean;

  /** Includes the base path. */
  /** Must include the base path. */
  @property({type: String}) path?: string;

  @property({attribute: false}) emptyFilterUrl?: string;

  @property({attribute: false}) filterCodec?: ListFilterCodec;

  @property({type: Boolean, reflect: true, attribute: 'local-filter'})
  localFilter = false;

  /** The caller supplies all filtered items and renders the current slice. */
  @property({type: Boolean, reflect: true, attribute: 'local-pagination'})
  localPagination = false;

  private reloadTask?: DelayedTask;

  private readonly getNavigation = resolve(this, navigationToken);

  static override get styles() {
    return [
      materialStyles,
      formStyles,
      sharedStyles,
      a11yStyles,
      listViewStyles,
    ];
  }

  override connectedCallback() {
    super.connectedCallback();
    if (this.modernLayout) {
      this.stopObservingLayout = observeViewportLayout(this);
    }
  }

  override disconnectedCallback() {
    this.reloadTask?.cancel();
    this.stopObservingLayout?.();
    this.stopObservingLayout = undefined;
    super.disconnectedCallback();
  }

  override willUpdate(changedProperties: PropertyValues) {
    if (!this.modernLayout) {
      // Keep the original programmatic-filter behavior for legacy callers.
      if (changedProperties.has('filter')) {
        const previous = changedProperties.get('filter') as string | undefined;
        // newFilter can be empty string and then !newFilter === true
        if (this.filter || previous) this.debounceReload(this.filter);
      }
      return;
    }
    if (changedProperties.has('localFilter') && this.localFilter)
      this.reloadTask?.cancel();
  }

  override render() {
    return this.modernLayout
      ? this.renderModernLayout()
      : this.renderLegacyLayout();
  }

  private renderModernLayout() {
    return html`
      <div id="topContainer">
        <div class="listHeading"><slot name="heading"></slot></div>
        <div class="sharedListHeading"><slot name="mobile-heading"></slot></div>
        ${this.renderCreateNewContainer()}
      </div>
      <div class="afterHeading"><slot name="after-heading"></slot></div>
      ${this.renderFilter()}
      <div class="listSurface">
        <div class="listContent"><slot></slot></div>
        ${this.localFilter && !this.localPagination
          ? nothing
          : this.renderPagination()}
      </div>
    `;
  }

  /** Preserve the original markup and filter lifecycle during migration. */
  private renderLegacyLayout() {
    return html`
      <div id="topContainer">
        <div class="filterContainer">
          <label>Filter:</label>
          <md-outlined-text-field
            .value=${this.filter ?? ''}
            @input=${(e: InputEvent) => {
              const target = e.target as HTMLInputElement;
              this.filter = target.value;
            }}
          ></md-outlined-text-field>
        </div>
        <div id="createNewContainer">
          <slot name="createNewContainerTop"></slot>
          <gr-button
            id="createNew"
            ?hidden=${!this.createNew}
            primary
            link
            @click=${() => this.createNewItem()}
          >
            ${this.createNewText}
          </gr-button>
          <slot name="createNewContainerBottom"></slot>
        </div>
      </div>
      <slot></slot>
      <nav>
        Page ${this.computePage()}
        <a
          id="prevArrow"
          href=${this.computeNavLink(-1)}
          ?hidden=${this.loading || this.offset === 0}
        >
          <gr-icon icon="chevron_left"></gr-icon>
        </a>
        <a
          id="nextArrow"
          href=${this.computeNavLink(1)}
          ?hidden=${this.hideNextArrow()}
        >
          <gr-icon icon="chevron_right"></gr-icon>
        </a>
      </nav>
    `;
  }

  private renderFilter() {
    const filter = this.filter ?? '';
    const text = this.filterCodec?.decode(filter) ?? filter;
    return html`
      <div class="filterContainer">
        <md-outlined-text-field
          id="filterInput"
          aria-label=${this.filterPlaceholder}
          placeholder=${this.filterPlaceholder}
          .value=${text}
          has-leading-icon
          ?has-trailing-icon=${!!(text || this.filterHelpUrl)}
          @input=${this.handleFilterInput}
          @keydown=${this.handleFilterKeydown}
        >
          <gr-icon
            slot="leading-icon"
            icon="search"
            aria-hidden="true"
          ></gr-icon>
          ${text
            ? html`<md-icon-button
                class="clearFilterButton"
                slot="trailing-icon"
                touch-target="none"
                type="button"
                aria-label="Clear filter"
                title="Clear filter"
                @click=${this.handleClearFilter}
                ><gr-icon icon="close" aria-hidden="true"></gr-icon
              ></md-icon-button>`
            : this.filterHelpUrl
            ? html`<md-icon-button
                class="filterHelpLink"
                slot="trailing-icon"
                touch-target="none"
                href=${this.filterHelpUrl}
                target="_blank"
                aria-label="Search help (opens in a new tab)"
                title="Search help"
              >
                <gr-icon icon="help" aria-hidden="true"></gr-icon>
              </md-icon-button>`
            : nothing}
        </md-outlined-text-field>
        <slot name="filter-controls"></slot>
      </div>
    `;
  }

  private renderCreateNewContainer() {
    return html`<div id="createNewContainer">
      <slot name="createNewContainerTop"></slot>
      <md-filled-button
        id="createNew"
        ?hidden=${!this.createNew}
        @click=${this.createNewItem}
      >
        <gr-icon
          slot="icon"
          icon=${this.createNewIcon}
          aria-hidden="true"
        ></gr-icon>
        ${this.createNewText}
      </md-filled-button>
      <slot name="createNewContainerBottom"></slot>
    </div>`;
  }

  private renderPagination() {
    const previousDisabled = !!this.loading || Number(this.offset) <= 0;
    const nextDisabled = this.hideNextArrow();
    return html`<nav class="pagination" aria-label="Pagination">
      ${this.localPagination
        ? html`<md-icon-button
            id="firstArrow"
            class="paginationJump"
            aria-label="First page"
            title="First page"
            touch-target="none"
            ?disabled=${previousDisabled}
            @click=${() => this.changeLocalPage('first')}
            ><gr-icon icon="first_page" aria-hidden="true"></gr-icon
          ></md-icon-button>`
        : nothing}
      <md-icon-button
        id="prevArrow"
        class="paginationButton"
        .href=${previousDisabled || this.localPagination
          ? ''
          : this.computeNavLink(-1)}
        @click=${() => this.changeLocalPage(-1)}
        ?disabled=${previousDisabled}
        aria-label="Previous page"
        title="Previous page"
        touch-target="none"
        ><gr-icon icon="chevron_left" aria-hidden="true"></gr-icon
      ></md-icon-button>
      <span class="currentPage" aria-current="page">
        <span class="assistive-tech-only">Page </span>${this.computePage()}
      </span>
      <md-icon-button
        id="nextArrow"
        class="paginationButton"
        .href=${nextDisabled || this.localPagination
          ? ''
          : this.computeNavLink(1)}
        @click=${() => this.changeLocalPage(1)}
        ?disabled=${nextDisabled}
        aria-label="Next page"
        title="Next page"
        touch-target="none"
        ><gr-icon icon="chevron_right" aria-hidden="true"></gr-icon
      ></md-icon-button>
      ${this.localPagination
        ? html`<md-icon-button
            id="lastArrow"
            class="paginationJump"
            aria-label="Last page"
            title="Last page"
            touch-target="none"
            ?disabled=${nextDisabled}
            @click=${() => this.changeLocalPage('last')}
            ><gr-icon icon="last_page" aria-hidden="true"></gr-icon
          ></md-icon-button>`
        : nothing}
    </nav>`;
  }

  private changeLocalPage(direction: -1 | 1 | 'first' | 'last') {
    if (!this.localPagination || this.loading) return;
    const maxOffset =
      Math.max(
        0,
        Math.ceil((this.items?.length ?? 0) / this.itemsPerPage) - 1
      ) * this.itemsPerPage;
    const offset =
      direction === 'first'
        ? 0
        : direction === 'last'
        ? maxOffset
        : Math.min(
            maxOffset,
            Math.max(0, this.offset + direction * this.itemsPerPage)
          );
    if (offset === this.offset) return;
    this.dispatchEvent(
      new CustomEvent<number>('local-page-changed', {
        detail: offset,
        bubbles: true,
        composed: true,
      })
    );
  }

  private handleFilterInput(e: Event) {
    const text = (e.currentTarget as MdOutlinedTextField).value;
    this.updateFilter(this.encodeFilterText(text));
  }

  private encodeFilterText(text: string) {
    return this.filterCodec?.encode(text, this.filter ?? '') ?? text;
  }

  /** Apply a filter immediately, for example from a slotted filter control. */
  applyFilter(filter: string) {
    if (!this.modernLayout) {
      this.filter = filter;
      return;
    }
    if (this.filter === filter) this.handleApplyFilter();
    else this.updateFilter(filter, true);
  }

  private handleFilterKeydown(e: KeyboardEvent) {
    if (e.key !== 'Enter' || e.isComposing) return;
    if (
      e
        .composedPath()
        .some(
          target =>
            target instanceof HTMLElement &&
            (target.classList.contains('clearFilterButton') ||
              target.classList.contains('filterHelpLink'))
        )
    )
      return;
    e.preventDefault();
    this.handleApplyFilter();
  }

  private handleClearFilter() {
    this.updateFilter(this.encodeFilterText(''), true);
    this.renderRoot.querySelector<MdOutlinedTextField>('#filterInput')?.focus();
  }

  private updateFilter(filter: string, immediate = false) {
    if (this.localFilter) {
      this.reloadTask?.cancel();
      this.filter = filter;
      this.dispatchEvent(
        new CustomEvent<string>('local-filter-changed', {
          detail: filter,
          bubbles: true,
          composed: true,
        })
      );
      return;
    }
    if (this.filter === filter) return;
    this.filter = filter;
    if (immediate) this.handleApplyFilter();
    else this.debounceReload(filter);
  }

  private handleApplyFilter() {
    this.reloadTask?.cancel();
    if (this.localFilter) return;
    this.navigateToFilter(this.filter);
  }

  private navigateToFilter(filter?: string) {
    if (
      (this.modernLayout && this.localFilter) ||
      !this.isConnected ||
      !this.path
    )
      return;
    this.getNavigation().setUrl(
      filter
        ? `${this.path}/q/filter:${encodeURL(filter)}`
        : this.emptyFilterUrl ?? this.path
    );
  }

  // Private but used in test.
  // private but used in test
  debounceReload(filter?: string) {
    if (this.modernLayout && this.localFilter) return;
    this.reloadTask = debounce(
      this.reloadTask,
      () => this.navigateToFilter(filter),
      REQUEST_DEBOUNCE_INTERVAL_MS
    );
  }

  private createNewItem() {
    fire(this, 'create-clicked', {});
  }

  // Private but used in test.
  computeNavLink(direction: number) {
    // Offset could be a string when passed from the router.
    const offset = +(this.offset || 0);
    const newOffset = Math.max(0, offset + this.itemsPerPage * direction);
    // Note that `this.path` already includes the base URL, if set and non-empty;
    let href = this.path || getBaseUrl();
    if (this.filter) href += '/q/filter:' + encodeURL(this.filter);
    if (newOffset > 0) href += `,${newOffset}`;
    return href;
  }

  // Private but used in test.
  hideNextArrow() {
    if (this.loading || !this.items?.length) return true;
    if (this.modernLayout && this.localPagination)
      return this.offset + this.itemsPerPage >= this.items.length;
    return this.items.length < this.itemsPerPage + 1;
  }

  // Private but used in test.
  // TODO: fix offset (including itemsPerPage)
  // to either support a decimal or make it go to the nearest
  // whole number (e.g 3).
  computePage() {
    return this.offset / this.itemsPerPage + 1;
  }
}
