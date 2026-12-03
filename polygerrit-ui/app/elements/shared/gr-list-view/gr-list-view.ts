/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../gr-button/gr-button';
import '../gr-icon/gr-icon';
import '@material/web/button/filled-button';
import '@material/web/button/outlined-button';
import '@material/web/iconbutton/icon-button';
import '@material/web/textfield/outlined-text-field';
import type {MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import {encodeURL, getBaseUrl} from '../../../utils/url-util';
import {fire} from '../../../utils/event-util';
import {debounce, DelayedTask} from '../../../utils/async-util';
import {sharedStyles} from '../../../styles/shared-styles';
import {
  css,
  html,
  LitElement,
  nothing,
  PropertyValues,
  ReactiveController,
} from 'lit';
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

export class ListLayoutController implements ReactiveController {
  private readonly mediaQueries = [
    {
      attribute: 'desktop-layout',
      query: window.matchMedia('screen and (width > 53em)'),
    },
    {
      attribute: 'compact-desktop-layout',
      query: window.matchMedia('screen and (53em < width <= 70em)'),
    },
    {
      attribute: 'narrow-layout',
      query: window.matchMedia('screen and (max-width: 24em)'),
    },
    {
      attribute: 'very-narrow-layout',
      query: window.matchMedia('screen and (max-width: 20em)'),
    },
  ];

  private layoutFrame?: number;

  private wasEnabled = false;

  constructor(
    private readonly host: LitElement,
    private readonly enabled: () => boolean = () => true
  ) {
    host.addController(this);
  }

  hostConnected() {
    for (const {query} of this.mediaQueries)
      query.addEventListener('change', this.scheduleLayoutUpdate);
    window.addEventListener('resize', this.scheduleLayoutUpdate);
    this.updateLayout();
    this.scheduleLayoutUpdate();
  }

  hostUpdated() {
    if (this.wasEnabled !== this.enabled()) this.updateLayout();
  }

  hostDisconnected() {
    for (const {query} of this.mediaQueries)
      query.removeEventListener('change', this.scheduleLayoutUpdate);
    window.removeEventListener('resize', this.scheduleLayoutUpdate);
    if (this.layoutFrame !== undefined) {
      window.cancelAnimationFrame(this.layoutFrame);
      this.layoutFrame = undefined;
    }
  }

  private readonly scheduleLayoutUpdate = () => {
    if (this.layoutFrame !== undefined) return;
    // Recheck after the viewport and newly connected shadow roots settle.
    this.layoutFrame = window.requestAnimationFrame(() => {
      this.layoutFrame = undefined;
      if (this.host.isConnected) this.updateLayout();
    });
  };

  private updateLayout() {
    this.wasEnabled = this.enabled();
    for (const {attribute, query} of this.mediaQueries) {
      this.host.toggleAttribute(
        attribute,
        this.wasEnabled && window.matchMedia(query.media).matches
      );
    }
  }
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
  /** Temporary migration switch. Existing consumers retain their original UI. */
  @property({type: Boolean, reflect: true, attribute: 'modern-layout'})
  modernLayout = false;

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

  constructor() {
    super();
    new ListLayoutController(this, () => this.modernLayout);
  }

  override disconnectedCallback() {
    this.reloadTask?.cancel();
    super.disconnectedCallback();
  }

  static override get styles() {
    return [
      materialStyles,
      formStyles,
      sharedStyles,
      css`
        :host(:not([modern-layout])) #topContainer {
          align-items: center;
          display: flex;
          height: 3rem;
          justify-content: space-between;
          margin: 0 var(--spacing-l);
        }
        :host(:not([modern-layout])) .filterContainer {
          display: flex;
          align-items: center;
          gap: 4px;
        }
        :host(:not([modern-layout])) .filterContainer label {
          margin-bottom: 3px;
        }
        :host(:not([modern-layout])) a {
          color: var(--primary-text-color);
          text-decoration: none;
        }
        :host(:not([modern-layout])) a:hover {
          text-decoration: underline;
        }
        :host(:not([modern-layout])) nav {
          align-items: center;
          display: flex;
          height: 3rem;
          justify-content: flex-end;
          margin-right: 20px;
          color: var(--deemphasized-text-color);
        }
        :host(:not([modern-layout])) gr-icon {
          font-size: 1.85rem;
          margin-left: 16px;
        }
        :host(:not([modern-layout])) md-outlined-text-field {
          max-width: 25em;
        }
        :host(:not([modern-layout])) #createNew[hidden] {
          display: none;
        }

        :host([modern-layout]) {
          --list-surface: var(--background-color-primary);
          --list-accent: var(--link-color);
          --list-button-radius: 10px;
          --list-button-height: 44px;
          --list-filter-height: 48px;
          /* Preserve the existing layout hooks for current callers. */
          --list-resolved-inline-padding: var(
            --list-inline-padding,
            var(--repo-list-inline-padding, 0px)
          );
          --list-resolved-title-height: var(
            --list-header-title-height,
            var(--repo-mobile-title-height, 44px)
          );
          --list-selected-surface: color-mix(
            in srgb,
            var(--list-surface) 83%,
            var(--list-accent)
          );
          --list-shadow: 0 1px 3px
            color-mix(in srgb, var(--primary-text-color) 12%, transparent);
          box-sizing: border-box;
          display: block;
          max-width: 100%;
          min-width: 0;
        }
        :host([modern-layout]) gr-icon {
          --gr-icon-size: 20px;
          color: inherit;
          font-size: 20px;
          margin: 0;
        }
        :host([modern-layout]) #topContainer {
          align-items: center;
          display: flex;
          justify-content: space-between;
          gap: var(--spacing-xl);
          height: auto;
          margin: 0 0 32px;
          min-width: 0;
        }
        :host([modern-layout]) .listHeading {
          flex: 1 1 0;
          min-width: 0;
        }
        :host([modern-layout]) .sharedListHeading {
          display: none;
        }
        :host([modern-layout]) #createNewContainer {
          align-items: center;
          display: var(--list-create-container-display, flex);
          flex: 0 0 auto;
          gap: var(--spacing-m);
          min-width: 0;
        }
        :host([modern-layout]) #createNew {
          --md-filled-button-container-color: var(
            --primary-button-background-color
          );
          --md-filled-button-container-shape: var(--list-button-radius);
          --md-filled-button-container-height: var(--list-button-height);
          --md-filled-button-label-text-color: var(
            --primary-button-text-color,
            white
          );
          --md-filled-button-hover-label-text-color: var(
            --primary-button-text-color,
            white
          );
          --md-filled-button-focus-label-text-color: var(
            --primary-button-text-color,
            white
          );
          --md-filled-button-pressed-label-text-color: var(
            --primary-button-text-color,
            white
          );
          --md-filled-button-icon-color: var(
            --primary-button-text-color,
            white
          );
          --md-filled-button-hover-icon-color: var(
            --primary-button-text-color,
            white
          );
          --md-filled-button-focus-icon-color: var(
            --primary-button-text-color,
            white
          );
          --md-filled-button-pressed-icon-color: var(
            --primary-button-text-color,
            white
          );
          --md-filled-button-hover-state-layer-color: var(
            --primary-button-text-color,
            white
          );
          --md-filled-button-pressed-state-layer-color: var(
            --primary-button-text-color,
            white
          );
          --md-filled-button-label-text-font: var(--font-family);
          --md-filled-button-label-text-size: 14px;
          --md-filled-button-label-text-weight: var(--font-weight-medium);
          --md-filled-button-leading-space: 18px;
          --md-filled-button-trailing-space: 18px;
          --md-filled-button-with-icon-leading-space: 16px;
          --md-filled-button-icon-size: 20px;
          border-radius: var(--list-button-radius);
          box-shadow: var(--list-shadow);
          white-space: nowrap;
        }
        :host([modern-layout]) #createNew gr-icon {
          color: var(--primary-button-text-color, white);
        }
        :host([modern-layout]) #createNew[hidden],
        :host([modern-layout]) .afterHeading {
          display: none;
        }
        :host([modern-layout]) .filterContainer {
          align-items: center;
          display: flex;
          gap: 12px;
          margin-block-end: 24px;
          max-width: 960px;
          min-width: 0;
          width: 100%;
        }
        :host([modern-layout]) slot[name='filter-controls'] {
          display: contents;
        }
        :host([modern-layout]) md-outlined-text-field {
          --md-outlined-text-field-container-shape: var(--list-button-radius);
          --md-outlined-text-field-outline-color: var(--border-color);
          --md-outlined-text-field-hover-outline-color: var(
            --deemphasized-text-color
          );
          --md-outlined-text-field-focus-outline-color: var(--list-accent);
          --md-outlined-text-field-focus-outline-width: 2px;
          --md-outlined-text-field-input-text-color: var(--primary-text-color);
          --md-outlined-text-field-hover-input-text-color: var(
            --primary-text-color
          );
          --md-outlined-text-field-focus-input-text-color: var(
            --primary-text-color
          );
          --md-outlined-text-field-input-text-font: var(--font-family);
          --md-outlined-text-field-input-text-size: 14px;
          --md-outlined-text-field-input-text-line-height: 20px;
          --md-outlined-text-field-leading-icon-color: var(
            --primary-text-color
          );
          --md-outlined-text-field-leading-icon-size: 22px;
          --md-outlined-field-top-space: calc(
            (var(--list-filter-height) - 20px) / 2
          );
          --md-outlined-field-bottom-space: calc(
            (var(--list-filter-height) - 20px) / 2
          );
          background-color: var(--list-surface);
          border-radius: var(--list-button-radius);
          box-sizing: border-box;
          flex: 1 1 0;
          height: var(--list-filter-height);
          max-width: none;
          min-width: 0;
          width: 100%;
        }
        :host([modern-layout])
          md-outlined-text-field
          > gr-icon[slot='leading-icon'] {
          --gr-icon-size: 22px;
          color: var(--primary-text-color);
        }
        :host([modern-layout]) .clearFilterButton,
        :host([modern-layout]) .filterHelpLink {
          --md-icon-button-icon-size: 20px;
          flex-shrink: 0;
        }
        :host([modern-layout]) .clearFilterButton gr-icon,
        :host([modern-layout]) .filterHelpLink gr-icon {
          --gr-icon-size: 20px;
          color: inherit;
        }
        :host([modern-layout]) .listSurface {
          background-color: var(--list-surface);
          border: 1px solid var(--border-color);
          border-radius: 14px;
          box-shadow: var(--list-shadow);
          box-sizing: border-box;
          max-width: 100%;
          min-width: 0;
          overflow: var(--list-surface-overflow, hidden);
        }
        :host([modern-layout]) .listContent {
          max-width: 100%;
          min-width: 0;
          overflow: var(--list-content-overflow, auto);
        }
        /* Opt-in for lists which render their own separate card surfaces. */
        :host([modern-layout][separate-cards]) .listSurface {
          background: transparent;
          border: none;
          border-radius: 0;
          box-shadow: none;
          overflow: visible;
        }
        :host([modern-layout][separate-cards]) .listContent {
          overflow: visible;
        }

        :host([modern-layout]) nav.pagination {
          align-items: center;
          color: var(--deemphasized-text-color);
          display: flex;
          gap: var(--spacing-m);
          height: auto;
          justify-content: center;
          margin: 0;
          padding: 20px var(--spacing-l);
        }
        :host([modern-layout]) .paginationButton {
          --md-outlined-button-container-height: 38px;
          --md-outlined-button-container-shape: 9px;
          --md-outlined-button-outline-color: var(--border-color);
          --md-outlined-button-label-text-color: var(--list-accent);
          --md-outlined-button-hover-label-text-color: var(--list-accent);
          --md-outlined-button-focus-label-text-color: var(--list-accent);
          --md-outlined-button-pressed-label-text-color: var(--list-accent);
          --md-outlined-button-icon-color: var(--list-accent);
          --md-outlined-button-hover-icon-color: var(--list-accent);
          --md-outlined-button-focus-icon-color: var(--list-accent);
          --md-outlined-button-pressed-icon-color: var(--list-accent);
          --md-outlined-button-hover-state-layer-color: var(--list-accent);
          --md-outlined-button-pressed-state-layer-color: var(--list-accent);
          --md-outlined-button-label-text-font: var(--font-family);
          --md-outlined-button-label-text-size: 13px;
          --md-outlined-button-label-text-weight: var(--font-weight-medium);
          --md-outlined-button-icon-size: 18px;
          --md-outlined-button-leading-space: 16px;
          --md-outlined-button-trailing-space: 16px;
          background-color: var(--list-surface);
          border-radius: 9px;
          box-shadow: var(--list-shadow);
          min-width: 112px;
        }
        :host([modern-layout]) .paginationButton[disabled] {
          box-shadow: none;
        }
        :host([modern-layout]) .paginationButton gr-icon {
          --gr-icon-size: 18px;
          color: inherit;
        }
        :host([modern-layout]) .paginationJump {
          --md-icon-button-icon-size: 18px;
          --md-icon-button-icon-color: var(--list-accent);
          --md-icon-button-state-layer-size: 36px;
          background-color: var(--list-surface);
          border: 1px solid var(--border-color);
          border-radius: 9px;
          box-sizing: border-box;
          flex: none;
          height: 38px;
          width: 38px;
        }
        :host([modern-layout]) .paginationJump gr-icon {
          --gr-icon-size: 18px;
        }
        :host([modern-layout]) .currentPage {
          align-items: center;
          background-color: var(--list-selected-surface);
          border-radius: 9px;
          box-sizing: border-box;
          color: var(--list-accent);
          display: inline-flex;
          font-size: 13px;
          font-weight: var(--font-weight-medium);
          justify-content: center;
          min-height: 38px;
          min-width: 38px;
          padding-inline: var(--spacing-m);
        }
        :host([modern-layout][local-filter]:not([local-pagination])) nav {
          display: none;
        }

        :host([modern-layout][desktop-layout]) {
          --list-button-height: 40px;
          --list-filter-height: 40px;
        }
        :host([modern-layout][desktop-layout]) #topContainer {
          margin-block-end: 20px;
        }
        :host([modern-layout][desktop-layout]) .filterContainer {
          margin-block-end: 16px;
        }
        :host([modern-layout][desktop-layout]) nav.pagination {
          padding-block: 12px;
        }
        :host([modern-layout][desktop-layout]) .paginationButton {
          --md-outlined-button-container-height: 34px;
        }
        :host([modern-layout][desktop-layout]) .paginationJump {
          --md-icon-button-state-layer-size: 32px;
          height: 34px;
          width: 34px;
        }
        :host([modern-layout][desktop-layout]) .currentPage {
          min-height: 34px;
          min-width: 34px;
        }

        :host([modern-layout]:not([desktop-layout])) {
          --list-button-height: 40px;
          --list-filter-height: 44px;

          /* The admin page shares rows through the repository and list hosts. */
          display: var(--admin-page-display, block);
          grid-template-columns: minmax(0, 1fr);
          grid-template-rows: var(--admin-page-rows, none);
          grid-row: var(--admin-page-row, auto);
          align-self: var(--admin-page-align, auto);

          /* Optional spacing below shared mobile tabs. */
          padding-block-start: var(--admin-list-content-top-spacing, 0px);
        }
        /* Shared mobile headings: retain actions and filters. */
        :host([modern-layout]:not([desktop-layout])) .listHeading {
          display: var(--admin-detail-heading-display, block);
          flex: var(--admin-list-heading-flex, 1 1 0);
        }
        :host([modern-layout]:not([desktop-layout])) #topContainer {
          grid-row: 1;
          align-items: var(--admin-list-header-align, stretch);
          align-content: var(--admin-list-header-align-content, normal);
          min-height: var(--admin-list-header-min-height, 0);
          box-sizing: border-box;
          background-color: var(
            --admin-list-header-background,
            var(--list-surface)
          );
          display: var(--admin-list-header-display, flex);
          flex-direction: column;
          grid-template-columns: auto minmax(0, 1fr) auto;
          grid-template-rows:
            minmax(var(--list-resolved-title-height), auto)
            auto;
          column-gap: var(--admin-list-header-column-gap, var(--spacing-m));
          row-gap: var(--admin-list-header-row-gap, var(--spacing-m));
          margin: var(
            --admin-list-header-margin,
            0 calc(-1 * var(--list-resolved-inline-padding))
          );
          padding: var(
            --admin-list-header-padding,
            var(--admin-list-header-top-padding, 16px)
              var(--list-resolved-inline-padding)
              var(--admin-list-header-bottom-padding, 16px)
          );
        }
        /* Do not leave an empty action row for users without create permission. */
        :host([modern-layout]:not([desktop-layout]))
          #topContainer:not(:has(#createNew:not([hidden]))) {
          display: var(--admin-list-empty-header-display, flex);
        }
        :host([modern-layout]:not([desktop-layout])) .sharedListHeading {
          display: var(--admin-list-shared-heading-display, none);
        }
        :host([modern-layout]:not([desktop-layout])) #createNewContainer {
          grid-column: 3;
          grid-row: 1;
          justify-self: end;
          align-items: var(--admin-list-action-align, center);
          flex-direction: var(--admin-list-action-direction, row);
          flex-wrap: var(--admin-list-action-wrap, wrap);
          gap: var(--admin-list-action-gap, 12px);
          row-gap: var(
            --admin-list-action-row-gap,
            var(--admin-list-action-gap, 12px)
          );
          justify-content: var(--admin-list-action-justify, flex-start);
        }
        :host([modern-layout]:not([desktop-layout]))
          #createNewContainer:has(#createNew:not([hidden])) {
          margin: var(--admin-list-action-margin, 0);
        }
        :host([modern-layout]:not([desktop-layout])) #createNew {
          --md-filled-button-label-text-size: 12px;
          --md-filled-button-leading-space: 12px;
          --md-filled-button-trailing-space: 12px;
          --md-filled-button-with-icon-leading-space: 10px;
          --md-filled-button-icon-size: 18px;
          flex: 0 0 auto;
        }
        :host([modern-layout]:not([desktop-layout])) #createNew gr-icon {
          --gr-icon-size: 18px;
        }
        :host([modern-layout]:not([desktop-layout]))
          ::slotted([slot='createNewContainerTop']),
        :host([modern-layout]:not([desktop-layout]))
          ::slotted([slot='createNewContainerBottom']) {
          flex: 0 0 auto;
        }
        /* Add spacing only to actual actions, not to an empty action row. */
        :host([modern-layout]:not([desktop-layout])) #createNew,
        :host([modern-layout]:not([desktop-layout]))
          ::slotted([slot='createNewContainerTop']),
        :host([modern-layout]:not([desktop-layout]))
          ::slotted([slot='createNewContainerBottom']) {
          margin-block-start: var(--admin-list-action-top-spacing, 0px);
        }
        :host([modern-layout]:not([desktop-layout])) .afterHeading {
          display: var(
            --admin-list-tabs-display,
            var(--admin-detail-heading-display, block)
          );
          margin-inline: calc(-1 * var(--list-resolved-inline-padding));
          margin-block-end: var(
            --admin-list-tabs-bottom-spacing,
            var(--spacing-m)
          );
        }
        :host([modern-layout]:not([desktop-layout])) .filterContainer {
          grid-row: 3;
          gap: 8px;
          margin-block-start: var(--admin-list-filter-top-spacing, 0px);
          margin-block-end: 8px;
          max-width: none;
        }
        :host([modern-layout]:not([desktop-layout])) md-outlined-text-field {
          --md-outlined-text-field-input-text-size: 13px;
        }
        :host([modern-layout]:not([desktop-layout])) .listSurface {
          grid-row: 4;
          background-color: transparent;
          border: none;
          border-radius: 0;
          box-shadow: none;
          overflow: visible;
        }
        :host([modern-layout]:not([desktop-layout])) .listContent {
          overflow: visible;
        }
        :host([modern-layout]:not([desktop-layout])) nav.pagination {
          gap: var(--spacing-s);
          padding: var(--spacing-m) 0;
        }
        :host([modern-layout]:not([desktop-layout])) .paginationButton {
          --md-outlined-button-container-height: 36px;
          --md-outlined-button-label-text-size: 12px;
          --md-outlined-button-leading-space: 12px;
          --md-outlined-button-trailing-space: 12px;
          min-width: 96px;
        }
        :host([modern-layout]:not([desktop-layout])) .paginationJump {
          height: 36px;
          width: 36px;
        }
        :host([modern-layout]:not([desktop-layout])) .currentPage {
          font-size: 12px;
          min-height: 36px;
          min-width: 36px;
        }
        :host([modern-layout][narrow-layout]) #createNew {
          --md-filled-button-label-text-size: 11px;
          --md-filled-button-leading-space: 8px;
          --md-filled-button-trailing-space: 8px;
          --md-filled-button-with-icon-leading-space: 8px;
        }
        :host([modern-layout][narrow-layout]) .paginationButton {
          --md-outlined-button-leading-space: 8px;
          --md-outlined-button-trailing-space: 8px;
          min-width: 84px;
        }
        :host([modern-layout][narrow-layout][local-pagination]) nav.pagination {
          gap: 4px;
          flex-wrap: wrap;
        }
        :host([modern-layout][narrow-layout]) .paginationJump {
          --md-icon-button-state-layer-size: 32px;
          width: 32px;
        }
        :host([modern-layout][very-narrow-layout]) .filterContainer {
          align-items: stretch;
          flex-direction: column;
        }
        :host([modern-layout][very-narrow-layout]) md-outlined-text-field {
          flex: 0 0 auto;
        }
      `,
    ];
  }

  override render() {
    return this.modernLayout
      ? this.renderModernLayout()
      : this.renderLegacyLayout();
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
            ?disabled=${previousDisabled}
            @click=${() => this.changeLocalPage('first')}
            ><gr-icon icon="first_page" aria-hidden="true"></gr-icon
          ></md-icon-button>`
        : nothing}
      <md-outlined-button
        id="prevArrow"
        class="paginationButton"
        .href=${previousDisabled || this.localPagination
          ? ''
          : this.computeNavLink(-1)}
        @click=${() => this.changeLocalPage(-1)}
        ?disabled=${previousDisabled}
        aria-label="Previous page"
        ><gr-icon slot="icon" icon="chevron_left" aria-hidden="true"></gr-icon
        >Previous</md-outlined-button
      >
      <span
        class="currentPage"
        aria-current="page"
        aria-label="Page ${this.computePage()}"
        >${this.computePage()}</span
      >
      <md-outlined-button
        id="nextArrow"
        class="paginationButton"
        .href=${nextDisabled || this.localPagination
          ? ''
          : this.computeNavLink(1)}
        @click=${() => this.changeLocalPage(1)}
        ?disabled=${nextDisabled}
        trailing-icon
        aria-label="Next page"
        >Next<gr-icon
          slot="icon"
          icon="chevron_right"
          aria-hidden="true"
        ></gr-icon
      ></md-outlined-button>
      ${this.localPagination
        ? html`<md-icon-button
            id="lastArrow"
            class="paginationJump"
            aria-label="Last page"
            title="Last page"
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

  override willUpdate(changedProperties: PropertyValues) {
    if (changedProperties.has('modernLayout')) this.reloadTask?.cancel();
    if (!this.modernLayout) {
      // Keep the original programmatic-filter behavior until each caller opts in.
      if (changedProperties.has('filter')) {
        const previous = changedProperties.get('filter') as string | undefined;
        if (this.filter || previous) this.debounceReload(this.filter);
      }
      return;
    }
    if (changedProperties.has('localFilter') && this.localFilter)
      this.reloadTask?.cancel();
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
    const offset = +(this.offset || 0);
    const newOffset = Math.max(0, offset + this.itemsPerPage * direction);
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
  computePage() {
    return this.offset / this.itemsPerPage + 1;
  }
}
