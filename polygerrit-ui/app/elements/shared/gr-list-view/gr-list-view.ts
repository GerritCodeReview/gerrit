/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../gr-icon/gr-icon';
import '@material/web/button/filled-button';
import '@material/web/button/outlined-button';
import '@material/web/iconbutton/icon-button';
import '@material/web/textfield/outlined-text-field';
import '@material/web/select/outlined-select';
import '@material/web/select/select-option';
import type {MdOutlinedSelect} from '@material/web/select/outlined-select';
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
import {RepoState} from '../../../constants/constants';
import {RepoListStatus} from '../../../services/gr-rest-api/gr-rest-api';

const REQUEST_DEBOUNCE_INTERVAL_MS = 200;
const REPO_FILTER_PREFIX = 'repo-status:';
const REPO_STATUS_OPTIONS: readonly {
  value: RepoListStatus;
  label: string;
  className: string;
}[] = [
  {value: 'all', label: 'All statuses', className: 'all'},
  {value: RepoState.ACTIVE, label: 'Active', className: 'active'},
  {value: RepoState.READ_ONLY, label: 'Read only', className: 'readOnly'},
  {value: RepoState.HIDDEN, label: 'Hidden', className: 'hidden'},
];
interface RepoListFilter {
  name: string;
  status: RepoListStatus;
}
function isRepoListStatus(value: unknown): value is RepoListStatus {
  return (
    value === 'all' ||
    value === RepoState.ACTIVE ||
    value === RepoState.READ_ONLY ||
    value === RepoState.HIDDEN
  );
}
export function parseRepoListFilter(filter = ''): RepoListFilter {
  if (filter.startsWith(REPO_FILTER_PREFIX)) {
    const value = filter.slice(REPO_FILTER_PREFIX.length);
    const separator = value.indexOf(':');
    if (separator !== -1) {
      const status = value.slice(0, separator);
      if (isRepoListStatus(status))
        return {name: value.slice(separator + 1), status};
    }
  }
  return {name: filter, status: 'all'};
}
function buildRepoListFilter(name: string, status: RepoListStatus): string {
  if (status === 'all' && !name.startsWith(REPO_FILTER_PREFIX)) return name;
  return `${REPO_FILTER_PREFIX}${status}:${name}`;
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

  constructor(private readonly host: LitElement) {
    host.addController(this);
  }

  hostConnected() {
    for (const {query} of this.mediaQueries)
      query.addEventListener('change', this.scheduleLayoutUpdate);
    window.addEventListener('resize', this.scheduleLayoutUpdate);
    this.updateLayout();
    this.scheduleLayoutUpdate();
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
    for (const {attribute, query} of this.mediaQueries) {
      this.host.toggleAttribute(
        attribute,
        window.matchMedia(query.media).matches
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
  @property({type: Boolean}) createNew?: boolean;

  @property({type: String}) createNewText = 'Create New';

  @property({type: String}) createNewIcon = 'add';

  @property({type: String}) filterPlaceholder = 'Filter';

  @property({type: Array}) items?: unknown[];

  @property({type: Number}) itemsPerPage = 25;

  @property({type: String}) filter?: string;

  @property({type: Number}) offset = 0;

  @property({type: Boolean}) loading?: boolean;

  /** Includes the base path. */
  @property({type: String}) path?: string;

  @property({type: Boolean}) repositoryStateFilter = false;

  @property({type: Boolean, reflect: true, attribute: 'local-filter'})
  localFilter = false;

  /** The caller supplies all filtered items and renders the current slice. */
  @property({type: Boolean, reflect: true, attribute: 'local-pagination'})
  localPagination = false;

  private reloadTask?: DelayedTask;

  private readonly getNavigation = resolve(this, navigationToken);

  constructor() {
    super();
    new ListLayoutController(this);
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
        :host {
          --list-surface: var(--background-color-primary);
          --list-accent: var(--link-color);
          --list-button-radius: 10px;
          --list-button-height: 44px;
          --list-filter-height: 48px;
          --list-status-active-color: #318653;
          --list-status-read-only-color: #b7842c;
          --list-status-hidden-color: var(--deemphasized-text-color);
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
        :host gr-icon {
          --gr-icon-size: 20px;
          color: inherit;
          font-size: 20px;
          margin: 0;
        }
        :host #topContainer {
          align-items: center;
          display: flex;
          justify-content: space-between;
          gap: var(--spacing-xl);
          height: auto;
          margin: 0 0 32px;
          min-width: 0;
        }
        :host .listHeading {
          flex: 1 1 0;
          min-width: 0;
        }
        .sharedListHeading {
          display: none;
        }
        :host #createNewContainer {
          align-items: center;
          display: var(--list-create-container-display, flex);
          flex: 0 0 auto;
          gap: var(--spacing-m);
          min-width: 0;
        }
        :host #createNew {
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
        :host #createNew gr-icon {
          color: var(--primary-button-text-color, white);
        }
        :host #createNew[hidden],
        :host .afterHeading {
          display: none;
        }
        :host .filterContainer {
          align-items: center;
          display: flex;
          gap: 12px;
          margin-block-end: 24px;
          max-width: 960px;
          min-width: 0;
          width: 100%;
        }
        :host md-outlined-text-field {
          --md-outlined-text-field-container-shape: var(--list-button-radius);
          --md-outlined-text-field-outline-color: var(--border-color);
          --md-outlined-text-field-hover-outline-color: var(
            --deemphasized-text-color
          );
          --md-outlined-text-field-focus-outline-color: var(--list-accent);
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
        :host md-outlined-text-field > gr-icon[slot='leading-icon'] {
          --gr-icon-size: 22px;
          color: var(--primary-text-color);
        }
        :host .clearFilterButton {
          --md-icon-button-icon-color: var(--deemphasized-text-color);
          --md-icon-button-hover-icon-color: var(--primary-text-color);
          --md-icon-button-focus-icon-color: var(--primary-text-color);
          --md-icon-button-pressed-icon-color: var(--primary-text-color);
          --md-icon-button-hover-state-layer-color: var(--primary-text-color);
          --md-icon-button-pressed-state-layer-color: var(--primary-text-color);
          --md-icon-button-icon-size: 20px;
          flex-shrink: 0;
        }
        :host .clearFilterButton gr-icon {
          --gr-icon-size: 20px;
          color: var(--deemphasized-text-color);
        }
        :host .statusFilter {
          --md-outlined-select-text-field-container-shape: var(
            --list-button-radius
          );
          --md-outlined-select-text-field-outline-color: var(--border-color);
          --md-outlined-select-text-field-hover-outline-color: var(
            --deemphasized-text-color
          );
          --md-outlined-select-text-field-focus-outline-color: var(
            --list-accent
          );
          --md-outlined-select-text-field-focus-outline-width: 2px;
          --md-outlined-select-text-field-input-text-color: var(
            --primary-text-color
          );
          --md-outlined-select-text-field-hover-input-text-color: var(
            --primary-text-color
          );
          --md-outlined-select-text-field-focus-input-text-color: var(
            --primary-text-color
          );
          --md-outlined-select-text-field-input-text-font: var(--font-family);
          --md-outlined-select-text-field-input-text-size: 14px;
          --md-outlined-select-text-field-input-text-line-height: 20px;
          --md-outlined-select-text-field-input-text-weight: var(
            --font-weight-normal,
            400
          );
          --md-outlined-select-text-field-trailing-icon-color: var(
            --primary-text-color
          );
          --md-outlined-select-text-field-hover-trailing-icon-color: var(
            --primary-text-color
          );
          --md-outlined-select-text-field-focus-trailing-icon-color: var(
            --list-accent
          );
          --md-outlined-select-text-field-trailing-icon-size: 20px;
          --md-outlined-field-top-space: calc(
            (var(--list-filter-height) - 20px) / 2
          );
          --md-outlined-field-bottom-space: calc(
            (var(--list-filter-height) - 20px) / 2
          );
          --md-outlined-field-leading-space: 12px;
          --md-outlined-field-content-space: 8px;
          --md-outlined-field-with-trailing-content-trailing-space: 10px;
          --md-sys-color-primary: var(--list-accent);
          --md-sys-color-on-surface: var(--primary-text-color);
          --md-sys-color-on-surface-variant: var(--deemphasized-text-color);
          --md-sys-color-surface: var(--list-surface);
          --md-sys-color-surface-container: var(--list-surface);
          --md-sys-color-secondary-container: var(--list-selected-surface);
          --md-sys-color-on-secondary-container: var(--list-accent);
          background-color: var(--list-surface);
          border-radius: var(--list-button-radius);
          box-sizing: border-box;
          flex: 0 0 auto;
          height: var(--list-filter-height);
          min-width: 0;
          width: 168px;
        }
        :host .statusFilter::part(field) {
          height: 100%;
        }
        :host .statusFilter[data-filtered] {
          --md-outlined-select-text-field-outline-color: var(--list-accent);
          --md-outlined-select-text-field-hover-outline-color: var(
            --list-accent
          );
          --md-outlined-select-text-field-input-text-color: var(--list-accent);
          --md-outlined-select-text-field-hover-input-text-color: var(
            --list-accent
          );
          --md-outlined-select-text-field-focus-input-text-color: var(
            --list-accent
          );
          --md-outlined-select-text-field-trailing-icon-color: var(
            --list-accent
          );
          --md-outlined-select-text-field-hover-trailing-icon-color: var(
            --list-accent
          );
          --md-outlined-select-text-field-input-text-weight: var(
            --font-weight-medium
          );
        }
        :host .statusFilter::part(menu) {
          --md-menu-container-color: var(--list-surface);
          --md-menu-container-shape: 10px;
        }
        :host md-select-option {
          --md-menu-item-label-text-color: var(--primary-text-color);
          --md-menu-item-label-text-font: var(--font-family);
          --md-menu-item-label-text-size: 13px;
          --md-menu-item-label-text-line-height: 20px;
          --md-menu-item-one-line-container-height: 44px;
        }
        :host .statusOption {
          align-items: center;
          display: flex;
          gap: 10px;
          white-space: nowrap;
        }
        :host .statusDot {
          background-color: var(--list-status-hidden-color);
          border-radius: 50%;
          flex: 0 0 auto;
          height: 8px;
          width: 8px;
        }
        :host .statusDot.active {
          background-color: var(--list-status-active-color);
        }
        :host .statusDot.readOnly {
          background-color: var(--list-status-read-only-color);
        }
        :host .statusDot.hidden {
          background-color: var(--list-status-hidden-color);
        }
        :host .statusDot.all {
          visibility: hidden;
        }
        :host .listSurface {
          background-color: var(--list-surface);
          border: 1px solid var(--border-color);
          border-radius: 14px;
          box-shadow: var(--list-shadow);
          box-sizing: border-box;
          max-width: 100%;
          min-width: 0;
          overflow: hidden;
        }
        :host .listContent {
          max-width: 100%;
          min-width: 0;
          overflow-x: auto;
        }
        /* Opt-in for lists which render their own separate card surfaces. */
        :host([separate-cards]) .listSurface {
          background: transparent;
          border: none;
          border-radius: 0;
          box-shadow: none;
          overflow: visible;
        }
        :host([separate-cards]) .listContent {
          overflow: visible;
        }

        :host nav.pagination {
          align-items: center;
          color: var(--deemphasized-text-color);
          display: flex;
          gap: var(--spacing-m);
          height: auto;
          justify-content: center;
          margin: 0;
          padding: 20px var(--spacing-l);
        }
        :host .paginationButton {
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
        :host .paginationButton[disabled] {
          box-shadow: none;
        }
        :host .paginationButton gr-icon {
          --gr-icon-size: 18px;
          color: inherit;
        }
        :host .currentPage {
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
        :host([local-filter]:not([local-pagination])) nav {
          display: none;
        }

        :host(:not([desktop-layout])) {
          --list-button-height: 40px;
          --list-filter-height: 44px;

          /* Separate repository detail lists from the shared mobile tabs. */
          padding-block-start: var(--admin-list-content-top-spacing, 0px);
        }
        /* Shared mobile repository headings: retain actions and filters. */
        :host(:not([desktop-layout])) .listHeading {
          display: var(--admin-detail-heading-display, block);
          flex: var(--admin-list-heading-flex, 1 1 0);
        }
        :host(:not([desktop-layout])) #topContainer {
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
            minmax(var(--repo-mobile-title-height, 44px), auto)
            auto;
          column-gap: var(--admin-list-header-column-gap, var(--spacing-m));
          row-gap: var(--admin-list-header-row-gap, var(--spacing-m));
          margin: var(
            --admin-list-header-margin,
            0 calc(-1 * var(--repo-list-inline-padding, 0px))
          );
          padding: var(
            --admin-list-header-padding,
            var(--admin-list-header-top-padding, 16px)
              var(--repo-list-inline-padding, 0px)
              var(--admin-list-header-bottom-padding, 16px)
          );
        }
        /* Do not leave an empty action row for users without create permission. */
        :host(:not([desktop-layout]))
          #topContainer:not(:has(#createNew:not([hidden]))) {
          display: var(--admin-list-empty-header-display, flex);
        }
        :host(:not([desktop-layout])) .sharedListHeading {
          display: var(--admin-list-shared-heading-display, none);
        }
        :host(:not([desktop-layout])) #createNewContainer {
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
        :host(:not([desktop-layout]))
          #createNewContainer:has(#createNew:not([hidden])) {
          margin: var(--admin-list-action-margin, 0);
        }
        :host(:not([desktop-layout])) #createNew {
          --md-filled-button-label-text-size: 12px;
          --md-filled-button-leading-space: 12px;
          --md-filled-button-trailing-space: 12px;
          --md-filled-button-with-icon-leading-space: 10px;
          --md-filled-button-icon-size: 18px;
          flex: 0 0 auto;
        }
        :host(:not([desktop-layout])) #createNew gr-icon {
          --gr-icon-size: 18px;
        }
        :host(:not([desktop-layout])) ::slotted([slot='createNewContainerTop']),
        :host(:not([desktop-layout]))
          ::slotted([slot='createNewContainerBottom']) {
          flex: 0 0 auto;
        }
        /* Add spacing only to actual actions, not to an empty action row. */
        :host(:not([desktop-layout])) #createNew,
        :host(:not([desktop-layout])) ::slotted([slot='createNewContainerTop']),
        :host(:not([desktop-layout]))
          ::slotted([slot='createNewContainerBottom']) {
          margin-block-start: var(--admin-list-action-top-spacing, 0px);
        }
        :host(:not([desktop-layout])) .afterHeading {
          display: var(
            --admin-list-tabs-display,
            var(--admin-detail-heading-display, block)
          );
          margin-inline: calc(-1 * var(--repo-list-inline-padding, 0px));
          margin-block-end: var(
            --admin-list-tabs-bottom-spacing,
            var(--spacing-m)
          );
        }
        :host(:not([desktop-layout])) .filterContainer {
          gap: 8px;
          margin-block-start: var(--admin-list-filter-top-spacing, 0px);
          margin-block-end: 12px;
          max-width: none;
        }
        :host(:not([desktop-layout])) md-outlined-text-field {
          --md-outlined-text-field-input-text-size: 13px;
        }
        :host(:not([desktop-layout])) .statusFilter {
          --md-outlined-select-text-field-input-text-size: 12px;
          --md-outlined-select-text-field-trailing-icon-size: 18px;
          --md-outlined-field-leading-space: 10px;
          --md-outlined-field-content-space: 6px;
          --md-outlined-field-with-trailing-content-trailing-space: 8px;
          width: 130px;
        }
        :host(:not([desktop-layout])) .listSurface {
          background-color: transparent;
          border: none;
          border-radius: 0;
          box-shadow: none;
          overflow: visible;
        }
        :host(:not([desktop-layout])) .listContent {
          overflow: visible;
        }
        :host(:not([desktop-layout])) nav.pagination {
          gap: var(--spacing-s);
          padding: var(--spacing-xl) 0;
        }
        :host(:not([desktop-layout])) .paginationButton {
          --md-outlined-button-container-height: 36px;
          --md-outlined-button-label-text-size: 12px;
          --md-outlined-button-leading-space: 12px;
          --md-outlined-button-trailing-space: 12px;
          min-width: 96px;
        }
        :host(:not([desktop-layout])) .currentPage {
          font-size: 12px;
          min-height: 36px;
          min-width: 36px;
        }
        :host([narrow-layout]) #createNew {
          --md-filled-button-label-text-size: 11px;
          --md-filled-button-leading-space: 8px;
          --md-filled-button-trailing-space: 8px;
          --md-filled-button-with-icon-leading-space: 8px;
        }
        :host([narrow-layout]) .statusFilter {
          width: 124px;
        }
        :host([narrow-layout]) .paginationButton {
          --md-outlined-button-leading-space: 8px;
          --md-outlined-button-trailing-space: 8px;
          min-width: 84px;
        }
        :host([very-narrow-layout]) .filterContainer {
          align-items: stretch;
          flex-direction: column;
        }
        :host([very-narrow-layout]) md-outlined-text-field {
          flex: 0 0 auto;
        }
        :host([very-narrow-layout]) .statusFilter {
          width: 100%;
        }
      `,
    ];
  }

  override render() {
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
    const useRepositoryFilter = this.repositoryStateFilter && !this.localFilter;
    const {name, status} = useRepositoryFilter
      ? parseRepoListFilter(this.filter)
      : {name: this.filter ?? '', status: 'all' as const};
    return html`
      <div class="filterContainer">
        <md-outlined-text-field
          id="filterInput"
          aria-label=${this.filterPlaceholder}
          placeholder=${this.filterPlaceholder}
          .value=${name}
          has-leading-icon
          ?has-trailing-icon=${!!name}
          @input=${this.handleFilterInput}
          @keydown=${this.handleFilterKeydown}
        >
          <gr-icon
            slot="leading-icon"
            icon="search"
            aria-hidden="true"
          ></gr-icon>
          ${name
            ? html`<md-icon-button
                class="clearFilterButton"
                slot="trailing-icon"
                aria-label="Clear filter"
                title="Clear filter"
                @click=${this.handleClearFilter}
                ><gr-icon icon="close" aria-hidden="true"></gr-icon
              ></md-icon-button>`
            : nothing}
        </md-outlined-text-field>
        ${useRepositoryFilter
          ? this.renderRepositoryStateFilter(status)
          : nothing}
      </div>
    `;
  }

  private renderRepositoryStateFilter(status: RepoListStatus) {
    return html`
      <md-outlined-select
        id="repositoryStateFilter"
        class="statusFilter"
        aria-label="Filter by repository status"
        ?data-filtered=${status !== 'all'}
        .value=${status}
        menu-positioning="fixed"
        menu-align="end"
        @change=${this.handleRepositoryStateChange}
      >
        ${REPO_STATUS_OPTIONS.map(
          option => html`<md-select-option
            .value=${option.value}
            .displayText=${option.label}
            .typeaheadText=${option.label}
            ?selected=${option.value === status}
          >
            <div slot="headline" class="statusOption">
              <span
                class="statusDot ${option.className}"
                aria-hidden="true"
              ></span
              >${option.label}
            </div>
          </md-select-option>`
        )}
      </md-outlined-select>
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
    </nav>`;
  }

  private changeLocalPage(direction: -1 | 1) {
    if (!this.localPagination || this.loading) return;
    const maxOffset =
      Math.max(
        0,
        Math.ceil((this.items?.length ?? 0) / this.itemsPerPage) - 1
      ) * this.itemsPerPage;
    const offset = Math.min(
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
    const value = (e.currentTarget as MdOutlinedTextField).value;
    if (this.localFilter || !this.repositoryStateFilter) {
      this.updateFilter(value);
      return;
    }
    const {status} = parseRepoListFilter(this.filter);
    this.updateFilter(buildRepoListFilter(value, status));
  }

  private handleRepositoryStateChange(e: Event) {
    if (this.localFilter) return;
    const target = e.currentTarget as MdOutlinedSelect;
    if (!isRepoListStatus(target.value)) return;
    const {name} = parseRepoListFilter(this.filter);
    this.updateFilter(buildRepoListFilter(name, target.value), true);
  }

  private handleFilterKeydown(e: KeyboardEvent) {
    if (e.key !== 'Enter' || e.isComposing) return;
    if (
      e
        .composedPath()
        .some(
          target =>
            target instanceof HTMLElement &&
            target.classList.contains('clearFilterButton')
        )
    )
      return;
    e.preventDefault();
    this.handleApplyFilter();
  }

  private handleClearFilter() {
    if (this.localFilter) this.updateFilter('');
    else if (this.repositoryStateFilter) {
      const {status} = parseRepoListFilter(this.filter);
      this.updateFilter(buildRepoListFilter('', status), true);
    } else this.updateFilter('', true);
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
    if (changedProperties.has('localFilter') && this.localFilter)
      this.reloadTask?.cancel();
  }

  private navigateToFilter(filter?: string) {
    if (this.localFilter || !this.isConnected || !this.path) return;
    this.getNavigation().setUrl(
      filter ? `${this.path}/q/filter:${encodeURL(filter)}` : this.path
    );
  }

  // Private but used in test.
  debounceReload(filter?: string) {
    if (this.localFilter) return;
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
    if (this.localPagination)
      return this.offset + this.itemsPerPage >= this.items.length;
    return this.items.length < this.itemsPerPage + 1;
  }

  // Private but used in test.
  computePage() {
    return this.offset / this.itemsPerPage + 1;
  }
}
